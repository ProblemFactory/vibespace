#!/usr/bin/env node
// test-pool-pin-all-chrome — B-2083 unit B (lane lg-recovery, 主开发 r5166 / r5177): THE MEMBER ROW's ONE PRESS in a REAL Chrome. The REAL
// «Members & placement…» dialog (an esbuild bundle of src/lib/manage-agents.js — its pool-priority-model.js rows and words), the REAL
// pool engine (src/server/usage-pool-engine.js) over the REAL AccountManager with a stand-in pool of three members (made-up credentials
// and readings: no real account, no vendor program, nothing asked of a vendor), and the hub's two pin-all routes AS WRITTEN — the text of
// src/server/account-usage-routes.js from `const pinAllPerson` to the POST route's end, compiled and mounted as it stands. Legs, en then zh:
//   §0 THE PAINTED START: the dialog open on screen, three member rows, each row's ⋯ (its existing action place) hit-tested where it is drawn
//   §1 the row's menu: the press on every member; «Back to automatic (1 pinned here)» only on the member a conversation is pinned to
//   §2 a member that cannot serve (C, out of quota): the confirm SAYS first — 6 wait, by its plain why; 2 were pinned elsewhere — no code
//      name; Cancel writes nothing (the plan's read reached the hub, no press did)
//   §3 B: the confirm's counts (5 now · 1 pinned elsewhere · 1 already here) → «Move them» → every conversation pinned to B through the
//      one writer, ONE notice, the toast says the same counts
//   §4 «Back to automatic (6 pinned here)» → every pin to B cleared, the toast says so; B's menu has no «Back to automatic» after it
//   §5 zh: the menu, the confirm and the toast in the page's language — the zh dictionary's own rows
//   §6 a bearer's read of the plan (an agent's, a job's) is refused by name (human_only) and never reaches the engine; the page's own read answers
//   §8 (r5539) THE PRESSING PAGE SAYS ITS PRESS ONCE: its own reply toast, never the pool's notice of the same press; a SECOND page
//      hears that notice (head + only the parts that hold a conversation); §9 its red copy (the press sent unmarked: two toasts)
//   §7 RED COPY of manage-agents.js (ONE anchored edit: the press falls through to the order move) — judged only on its plant's witness
//      (the copy's line ran at the press): no plan asked, no confirm shown; without the witness it is a named SKIP, never a red
//   §10 (row B-6f71) TWO PAGES, ONE POOL, a pool of its own: the dialog is open, the SECOND page takes B out, the person unticks C and presses Save ⇒
//      refused by name, nothing written; the dialog opens again on what stands with the person's own tick laid on it (B stays out, C unticked) and,
//      beside it, what is saved now; Save again ⇒ taken.
//      Through the hub's PATCH route AS WRITTEN (its text, compiled). §11 its red copy (the hand let go: no such line, the stored ticks) on its witness
//   §12 (r17233) ONE SAVE AT A TIME, ITS ANSWER LOST: the Save lands and its answer never comes; the button is dead meanwhile and a second press sends
//      nothing; the page says that it may have been saved; pressed again it is taken, no «changed on another page» · §13 a dialog closed while the pool
//      is read again after a refusal stays closed: the refusal is said, what was let go does not come back in a new dialog
//   B-ca30 unit 2 (lane bl-accounts, 主开发 r9539 / r9542): THE PICTURES of the terminal notice's press. Its OWN world: a pool «Team T» of
//   two — D (its reading says paid overage IN USE) and Q (within its quota) — the REAL engine over the REAL AccountManager with the hub's
//   restart road standing, the REAL For-you store (src/user-todos.js) over a scratch folder, ONE terminal conversation on D that no page
//   shows, whose wait files the notice; the press's two routes AS WRITTEN (their text, compiled), the engine behind a counter; the page:
//   the REAL row renderer (src/lib/user-todos-row.js), the REAL For-you model and its one press door, the REAL confirm, one bundle:
//   §P1 the For-you row of the notice: its words, its ONE declared button «Move now…» hit-tested where it is drawn
//   §P2 the press opens the confirm on the hub's plan: the target named; it ends the conversation and resumes it there; nothing is sent
//       into it, so the move bills no turn; whatever runs in its terminal is stopped; «It stops billing paid overage on Member D» (Q bills
//       none) — en, then zh (the zh dictionary's own rows); Cancel writes nothing (no press reached the engine, nothing restarted)
//   §P3 AT THE CAP (Q's hour of restarts filled through the ceiling's own note): a person's «Move now» GOES (the owner's A, B-ca30, 主开发 r13566: a press is never counted nor refused by the ceiling) — its restart runs on the page, the hour count does not move
//       the notice stays until the pass sees it moved (a call with no press is still refused: test-pool-never-bill-engine ③)
//   §P4 a PHONE (382×580, touch): the confirm inside the screen, its two buttons on top where they are drawn
//   §P5 RED COPY of src/pool-terminal-move.js (ONE anchored edit: «It stops billing» said whatever the target bills), on a target that
//       bills paid overage too (the real confirm, the control, says Q bills too) — judged only on its plant's witness (the copy's line
//       ran at the confirm); without the witness it is named and not judged, never a red
//   PNGs: ca30-notice-row, ca30-confirm-en, ca30-confirm-zh, ca30-cap-moved, ca30-confirm-phone.
//   B-ca30 unit 2's FOLLOW (主开发 r9719, the round wf_3c3ae8fc-743): Q's own reading STATES its overage refused (the one positive «bills
//       nothing» — a reading silent on overage is «not known», never «stops billing»), so §P2 / §P4 still read the stopping sentence
//   §P2b THE CONFIRM's SUCCESS BRANCH, driven: «Move now» pressed in the REAL confirm — ONE press answered ok, its restart naming t1 on
//       Team T (its mode terminal); the page runs exactly that ONE restart; the toast «Moving "Nightly build" onto Member Q…»; the dialog
//       gone. Its RED COPY of src/lib/pool-terminal-move-dialog.js (ONE anchored edit: the restart read as r.affected) restarts nothing —
//       judged only on its plant's witness (the copy's line ran at a press the hub accepted)
//   §P2 / §P3 read their absences only after a positive marker (the dialog gone AND its door settled); §P5 runs with the owner's overage
//       setting ON for its leg only (with it off the plan refuses a paying target by name, Close only); its red copy hands moveLines
//       «bills nothing» whatever the target pays
//   §P6 THE DOORS: the plan's GET and the press's POST asked with an agent's, a job's and an automation key's sign-in (a Bearer; a token
//       in the query or the body) are refused human_only, from another site cross_site — none reaching the engine; the page's own read
//       answers and its own POST is refused only by its arguments
//   PNG: ca30-moved.
// The Chrome's own version is printed first and in the closing lines. PNGs only into $PIN_ALL_PNG_DIR (none kept without it).
import { freePort, ONBOARDED_SOURCE, CHROME_QUIET, CHROME_STORE, anchored, stillPresser } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { waitPageList } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { pathToFileURL } from 'node:url';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 5 (主开发 r11406, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 5 (主开发 r11406, lane bl-ci): the start's own temp folder
// B-1279 slice 5 (主开发 r11406, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-pool-pin-all-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const ZH = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('⊘ SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})'); process.exit(0); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pinall-'));
const PNG = process.env.PIN_ALL_PNG_DIR || process.env.VS_UI_SHOTS_DIR || null;   // the pictures are kept only where they are asked for (B-ca30 unit 2: the kit's --shots folder too)
const express = require(path.join(REPO, 'node_modules/express'));
const WS = require(path.join(REPO, 'node_modules/ws'));
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const engMod = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const fill = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m));

// ── the world: a hot pool «Team» of three — A (current, 20 %), B (10 %), C (100 %: out of quota) — and six conversations on it ──
const dataDir = path.join(dir, 'data');
const am = new AccountManager({ dataDir });
const CREDS = (id) => J({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r-' + id, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const A = am.createSubscription({ name: 'Member A' }).id, B = am.createSubscription({ name: 'Member B' }).id, C = am.createSubscription({ name: 'Member C' }).id;
for (const x of [A, B, C]) fs.writeFileSync(path.join(am.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
const P = am.createPool({ name: 'Team' }).id;
am.setPoolTarget(P, A); am.updatePool(P, { auto: true, hot: true });
const cacheDir = path.join(dataDir, 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
const nowS = Math.floor(Date.now() / 1000);
const reading = (five) => J({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: five, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.3, resetsAt: nowS + 3 * 86400 } });
fs.writeFileSync(path.join(cacheDir, A + '.json'), reading(0.2));
fs.writeFileSync(path.join(cacheDir, B + '.json'), reading(0.1));
fs.writeFileSync(path.join(cacheDir, C + '.json'), reading(1.0));
const sessions = new Map(), notices = [], writes = [];
let NOTICE_WS = null;   // the pages' notice road (r5539): the hub's own frame, to every page connected
const eng = engMod.create({
  app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: dir, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
  wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t, o) => { notices.push(String(t)); const f = JSON.stringify({ type: 'server-notice', key: k, text: t, level: (o && o.level) || 1, ...(o && o.i18n && o.i18n.key ? { i18n: o.i18n } : {}) }); if (NOTICE_WS) for (const c of NOTICE_WS.clients) { try { if (c.readyState === 1) c.send(f); } catch { } } }, serverSetting: () => undefined, getAccounts: () => am,
  getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
  getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
  getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
  getQuotaProbe: () => null, getSessionMetaStore: () => null,
});
const SIDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
for (const sid of SIDS) {
  sessions.set(sid, { backend: 'claude', mode: 'chat', host: null, _webuiId: sid, claudeSessionId: 'cid-' + sid, _accountId: P, name: sid, cwd: dir, sockName: 'cw-' + sid, buffer: '', createdAt: Date.now(),
    pty: { write: (d) => writes.push([sid, String(d)]), kill: () => writes.push([sid, 'KILL']) }, _spawnModel: 'claude-fable-5-1', _lastPtyDataAt: Date.now() - 60e3, _lastRequestAt: Date.now() - 60e3, _isStreaming: false, _turnState: 'idle' });
  am.ensureSessionPoolLink(P, sid, A, { why: 'spawn' });
}
const pinOf = (sid) => ((sessions.get(sid) || {})._poolPin || {}).memberId || null;
const pins = () => SIDS.map((sid) => pinOf(sid) || '-').join(',');
const earlierPins = () => { eng.setConversationPin('c3', B, { by: 'user' }); eng.setConversationPin('c4', A, { by: 'user' }); };   // through the ONE writer, as a person's earlier presses
earlierPins();

// ── the hub's two routes AS WRITTEN (their text, compiled), the engine behind a counter of what reached it ──
const ROUTES_FILE = path.join(REPO, 'src/server/account-usage-routes.js');
const RSRC = fs.readFileSync(ROUTES_FILE, 'utf8');
const R0 = RSRC.indexOf('const pinAllPerson = (req, res) => {'), R1 = RSRC.indexOf('// ── Long-lived token (oat01, B-211a)');
const once = (s) => RSRC.split(s).length === 2;
ok(R0 > 0 && R1 > R0 && once('const pinAllPerson = (req, res) => {') && once("app.post('/api/accounts/:poolId/pin-all'"), 'the routes\' text is found once in account-usage-routes.js', { R0, R1 });
const hits = { plan: 0, press: 0, clear: 0 };
const counted = { pinAllPlan: (...a) => { hits.plan++; return eng.pinAllPlan(...a); }, pinAll: (...a) => { hits.press++; return eng.pinAll(...a); }, clearPinsTo: (...a) => { hits.clear++; return eng.clearPinsTo(...a); } };
const app = express(); app.use(express.json());
app.get('/api/accounts', (req, res) => res.json(am.list()));
// the sessions payload's two facts the dialog reads (server.js activeSessionsPayload: accountId + poolPinFactOf)
app.get('/api/test-sessions', (req, res) => res.json([...sessions.values()].map((s) => ({ webuiId: s._webuiId, name: s.name, backend: s.backend, accountId: s._accountId || null,
  poolPin: s._poolPin && s._poolPin.memberId ? { memberId: s._poolPin.memberId, name: (am.get(s._poolPin.memberId) || {}).name || s._poolPin.memberId, at: s._poolPin.at || null } : null }))));
vm.runInThisContext('(function (app, engine, broadcastActiveSessions, require) {\n' + RSRC.slice(R0, R1) + '\n})', { filename: ROUTES_FILE })(app, counted, () => { }, createRequire(ROUTES_FILE));
// §10 (row B-6f71): the pool's PATCH route AS WRITTEN, with the lines it answers by, each as the file has it — over a pool of its own, which no conversation uses
const E0 = RSRC.indexOf("app.patch('/api/accounts/pool/:id', async (req, res) => {"), E1 = RSRC.indexOf('\n});\n', E0) + 4, lineOf = (head) => { const i = RSRC.indexOf('\n' + head) + 1; return i > 0 ? RSRC.slice(i, RSRC.indexOf('\n', i)) : ''; };
const FAIL_LINE = lineOf('const failAcct = '), BEARER_LINE = lineOf('const isAgentBearer = '), NAMED_LINE = lineOf('const { refusedByName } = '), HOT_LINE = lineOf('  const hotPool = '), WHO_LINE = lineOf('const whoSets = ');
ok(E0 > 0 && E1 > E0 && once("app.patch('/api/accounts/pool/:id'") && ['\nconst failAcct = ', '\nconst isAgentBearer = ', '\nconst { refusedByName } = ', '\n  const hotPool = ', '\nconst whoSets = '].every(once) && [FAIL_LINE, BEARER_LINE, NAMED_LINE, HOT_LINE, WHO_LINE].every(Boolean), '§10 the PATCH route\'s text and its five lines are found once in account-usage-routes.js', { E0, E1 });
vm.runInThisContext('(function (app, engine, accounts, fs, activeSessions, claimRestarts, recordUsageAttribution, notDurable, require) {\n' + [NAMED_LINE, FAIL_LINE, BEARER_LINE, HOT_LINE, WHO_LINE].join('\n') + '\n' + RSRC.slice(E0, E1) + '\n})', { filename: ROUTES_FILE })(app, eng, am, fs, sessions, (x) => x, () => { }, (res) => res.status(503).json({ error: 'not durable' }), createRequire(ROUTES_FILE));

// ── B-ca30 unit 2 (lane bl-accounts, 主开发 r9539 / r9542): THE TERMINAL WORLD — its own pool «Team T» of two, D (its reading says paid
// overage IN USE) and Q (within its quota, nothing billed past it), its own data folder; the REAL engine over the REAL AccountManager with
// the hub's restart road standing (a terminal conversation never takes it — with no road at all its wait files nothing), the REAL For-you
// store (src/user-todos.js) over a scratch folder handed as getUserTodos; ONE terminal conversation on D by its own link, no page showing
// it, its wait asked once (sendColdRestart, as test-pool-never-bill-engine's waitOnce): the notice files, carrying its press ──
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
const PTM = require(path.join(REPO, 'src/pool-terminal-move.js'));   // the confirm's words (PURE): what the page must say for the hub's plan
const rootT = path.join(dir, 'ca30'), dataT = path.join(rootT, 'data'), cacheT = path.join(dataT, 'usage-cache'), todosDirT = path.join(rootT, 'todos');
const amT = new AccountManager({ dataDir: dataT });
const D = amT.createSubscription({ name: 'Member D' }).id, Q = amT.createSubscription({ name: 'Member Q' }).id;
for (const x of [D, Q]) fs.writeFileSync(path.join(amT.subDir(x), '.credentials.json'), CREDS(x), { mode: 0o600 });
const PT = amT.createPool({ name: 'Team T', members: [D, Q] }).id;
amT.setPoolTarget(PT, D); amT.updatePool(PT, { auto: true, hot: true }); amT.updatePool(PT, { hot: false });   // a COLD pool (test-pool-never-bill-engine cold()): a move is a restart
fs.mkdirSync(cacheT, { recursive: true }); fs.mkdirSync(todosDirT, { recursive: true });
const readingT = (paying) => J({ fetchedAt: Date.now() - 60000, source: 'on-demand', fiveHour: { utilization: 0.1, resetsAt: nowS + 7200 }, sevenDay: { utilization: 0.4, resetsAt: nowS + 4 * 86400 }, scopedWeekly: [],
  ...(paying ? { overage: { inUse: true, asOf: Date.now() - 60000, status: 'allowed' } } : { overage: { inUse: false, asOf: Date.now() - 60000, status: 'rejected', disabledReason: 'org_level_disabled' } }) });   // paying = the producer's stated paid overage IN USE (test-pool-never-bill-engine PAYING / LIVE); else the vendor's stated REFUSAL of overage (主开发 r9719 (1)): the one positive «bills nothing» (spend-authorizer pinPaysOf null) — a reading silent on overage is «not known», never «stops billing»
fs.writeFileSync(path.join(cacheT, D + '.json'), readingT(true));
fs.writeFileSync(path.join(cacheT, Q + '.json'), readingT(false));
const sessionsT = new Map(), noticesT = [], wroteT = [];
const todosT = new UserTodoManager({ dataDir: todosDirT, expirySweepMs: 0 });
const roadT = { submitted: [], ended: [], reopened: [] };   // the hub's restart road, standing: what it is asked is counted (a terminal conversation asks nothing of it)
roadT.line = { submit: (e) => { roadT.submitted.push((e && e.target) || '?'); return { ok: false, code: 'not-in-this-world' }; } };
roadT.end = async (t) => { roadT.ended.push((t && t.sessionId) || '?'); return { ok: false }; };
roadT.reopen = async (item) => { roadT.reopened.push((item && item.sessionKey) || '?'); return { ok: false }; };
const appT = { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
let overageTurnsT = false;   // the owner's «Allow unattended turns while an account bills paid overage» (spend.allowOverageTurns) in this world: OFF, as the tree ships it; §P5 turns it ON for its leg only (主开发 r9719 (c): with it off the plan refuses a paying target by name)
// THE ENGINE's OWN PASS IS KEPT OUT OF THIS WORLD, by its name: every thirty seconds it decides each pool anew, and here it points t1's link at Member Q, which bills nothing — its rule, and right. The scenes of §P read
// t1 on D. A run that is over sooner never meets it; one on a slow machine, or behind a red that waited its toasts out, did (主开发 r17438)
const every = globalThis.setInterval; let passesHeld = 0;
globalThis.setInterval = (f, ...a) => { if (f && f.name === 'poolPass') { passesHeld++; return null; } return every(f, ...a); };
const engT = engMod.create({
  app: appT, rootDir: rootT, USAGE_CACHE_DIR: cacheT, activeSessions: sessionsT,
  wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (k, t) => noticesT.push({ key: k, text: String(t) }), serverSetting: (k) => (k === 'spend.allowOverageTurns' ? overageTurnsT : undefined), getAccounts: () => amT,
  getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
  getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
  getAutoResume: () => ({ armIfEnabled() { }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { } }),
  getQuotaProbe: () => null, getSessionMetaStore: () => null,
  getRestartRoad: () => roadT, restartExitWaitMs: 300, restartSettleMs: 0, getUserTodos: () => todosT,
});
globalThis.setInterval = every;
ok(passesHeld === 1, '§P the terminal world has no timed pass: the engine\'s one timer for it was held back, by its name', { passesHeld });
// …and none for the past readings of its members: they are read off the loop at the first ask, the pool reads both members raw until they are home, and is then decided once
// more (B-f8f8). This world begins behind that: D and Q have none on the disk
for (let i = 0; appT.locals.usageEstimator && appT.locals.usageEstimator.basisRaw([D, Q]) && i < 2500; i++) await sleep(2);
ok(!!appT.locals.usageEstimator && appT.locals.usageEstimator.basisRaw([D, Q]) === false, '§P …and no pass comes behind the first read of its members\' past readings: they are home before anything is asked');
if (appT.locals.usageEstimator) appT.locals.usageEstimator.predictVerdict = () => ({ state: 'off', n: 0 });   // the raw readings: no estimate in the way (test-pool-never-bill-engine world())
const SIDT = 't1', KEYT = 'claude:cid-t1';   // the item's key: the conversation's own (its backend : its id)
const sessT = { _webuiId: SIDT, name: 'Nightly build', backend: 'claude', mode: 'terminal', host: null, _accountId: PT, claudeSessionId: 'cid-t1', cwd: rootT, clients: new Map(),   // a TERMINAL window no page has open (no viewer)
  pty: { write: (d) => wroteT.push(String(d)), kill: () => wroteT.push('KILL') }, _isStreaming: false, _turnState: 'idle' };
sessionsT.set(SIDT, sessT);
amT.ensureSessionPoolLink(PT, SIDT, D, { why: 'spawn' });   // its OWN link, on D (an automatic pool: the words of kind «pass»)
const waitT = engT.sendColdRestart(PT, [{ serverId: SIDT, backend: 'claude', backendSessionId: 'cid-t1', cwd: rootT, name: 'Nightly build', host: null, to: Q }]);
const itemT = () => todosT.openItems().find((i) => i.sessionKey === KEYT && i.action && i.action.type === 'pool-terminal-move') || null;
{ const it0 = itemT();
  ok(waitT.waits.length === 1 && waitT.waits[0].why === 'terminal' && !!it0 && it0.action.poolId === PT && it0.action.member === D && it0.action.kind === 'pass' && roadT.submitted.length === 0 && roadT.ended.length === 0 && wroteT.length === 0,
    '§P the terminal world: its wait (no page shows it; the hub\'s road restarts no terminal) files ONE For-you notice carrying its press (pool-terminal-move: its pool, D, kind pass) — the real engine into the real store', { waits: waitT.waits, item: it0 && { text: it0.text, action: it0.action }, submitted: roadT.submitted, wrote: wroteT }); }
// the press's two routes AS WRITTEN (their text, compiled: the GET route's head through the POST route's end), the engine behind a counter;
// a page's own fetch passes their personVerdict as it passes the pin-all routes' (§6: same origin, no bearer)
const TP0 = 'const terminalPlan = (req, res) => {', TP1 = "app.post('/api/accounts/pool-terminal/move', (req, res) => {";
const T0 = RSRC.indexOf(TP0), T1 = RSRC.indexOf(TP1) < 0 ? -1 : RSRC.indexOf('\n});\n', RSRC.indexOf(TP1)) + 4;
ok(T0 > 0 && once(TP0) && once(TP1) && RSRC.indexOf(TP1) > T0 && T1 > RSRC.indexOf(TP1), '§P the terminal press\'s two routes\' text is found once in account-usage-routes.js', { T0, T1 });
const thits = { plan: 0, press: 0, last: null };
const countedT = { terminalMovePlan: (...a) => { thits.plan++; return engT.terminalMovePlan(...a); }, pressTerminalMove: (...a) => { thits.press++; const r = engT.pressTerminalMove(...a); thits.last = r; return r; } };
vm.runInThisContext('(function (app, engine, require) {\n' + RSRC.slice(T0, T1) + '\n})', { filename: ROUTES_FILE })(app, countedT, createRequire(ROUTES_FILE));
app.get('/api/user-todos', (req, res) => res.json({ todos: { ...todosT.snapshot(), now: Date.now() } }));   // the For-you list as server.js answers it (the snapshot + the hub's clock)

// ── the page: the REAL manage-agents bundle (and its red copy) ──
const MA_FILE = path.join(REPO, 'src/lib/manage-agents.js');
const MA_SRC = fs.readFileSync(MA_FILE, 'utf8');
const RED_SRC = anchored(MA_SRC, "            if (ac.act === 'pin-all') { close(); this._poolPinAll(poolId, row.id, row.name, a?.name || ''); return; }   // B-2083 unit B\n",
  "            if (ac.act === 'pin-all') { window.__plantPinAll = (window.__plantPinAll || 0) + 1; }   // RED COPY: the press falls through to the order move\n", 'press falls through');
const stub = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const RED_MARK_SRC = anchored(MA_SRC, "    const press = newPressMark('pa'); markOwnNotice('pool-pin-all-' + press);   // marked BEFORE the press: its notice may come first\n",
  "    const press = newPressMark('pa'); window.__plantNoMark = (window.__plantNoMark || 0) + 1;   // RED COPY: the press is sent unmarked\n", 'press sent unmarked');
const redMark = { name: 'red-mark-manage-agents', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]manage-agents\.js$/ }, () => ({ contents: RED_MARK_SRC, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
const RED_HAND_SRC = anchored(MA_SRC, "this._poolMembersDialog(poolId, a, refresh, poolHandOf(st, {", "this._poolMembersDialog(poolId, a, refresh, (window.__plantNoHand = 1, null) && poolHandOf(st, {", 'the hand let go');   // §11
const redHand = { name: 'red-hand-manage-agents', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]manage-agents\.js$/ }, () => ({ contents: RED_HAND_SRC, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
const redCopy = { name: 'red-manage-agents', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]manage-agents\.js$/ }, () => ({ contents: RED_SRC, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
const entry = `import { installManageAgents } from './manage-agents.js';
import { showToast } from './utils.js';
import { t } from './i18n.js';
import { noticeWords, takeOwnNotice } from './notice-words.js';
class App {}
installManageAgents(App, {});
const app = new App();
app.ws = { onGlobal() { return () => { }; } };
app.sidebar = { _webuiSessions: [] };
window.rowOf = async (id) => (await (await fetch('/api/accounts')).json()).accounts.find((a) => a.id === id);
window.openMembers = async (poolId) => { app.sidebar._webuiSessions = await (await fetch('/api/test-sessions')).json(); const r = await window.rowOf(poolId); await app._poolMembersDialog(poolId, r, () => { }); return true; };
// the page's notice door, as src/lib/app.js holds it (its two calls pinned by test-pool-placement-ui): every notice in this page's words,
// the notice of this page's own press skipped (its mark taken)
window.connectNotices = () => new Promise((res) => { const ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/ws'); window.__noticeKeys = [];
  ws.onopen = () => res(true); ws.onerror = () => res(false);
  ws.onmessage = (e) => { let msg = null; try { msg = JSON.parse(e.data); } catch { return; } if (msg && msg.type === 'server-notice' && msg.text) { window.__noticeKeys.push(msg.key); if (!takeOwnNotice(msg.key)) showToast(noticeWords(msg, t), { type: msg.level >= 2 ? 'error' : undefined }); } }; });
window.ready = true;`;
fs.mkdirSync(path.join(dir, 'www'), { recursive: true });
for (const [out, plugins] of [['door.js', [stub]], ['door-red.js', [stub, redCopy]], ['door-red-mark.js', [stub, redMark]], ['door-red-hand.js', [stub, redHand]]]) {
  await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'pin-all-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'www', out), logLevel: 'silent', loader: { '.css': 'text' }, plugins });
}
ok(fs.readFileSync(path.join(dir, 'www/door-red.js'), 'utf8').includes('__plantPinAll') && !fs.readFileSync(path.join(dir, 'www/door.js'), 'utf8').includes('__plantPinAll'), 'the red copy is in its own bundle only');
fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'www/style.css'));
const page = (bundle) => '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body>'
  + '<script>localStorage.setItem("vibespace.lang", new URLSearchParams(location.search).get("lang") || "en")</' + 'script><script src="/' + bundle + '"></' + 'script></body></html>';
fs.writeFileSync(path.join(dir, 'www/index.html'), page('door.js'));
fs.writeFileSync(path.join(dir, 'www/red.html'), page('door-red.js'));
fs.writeFileSync(path.join(dir, 'www/red-mark.html'), page('door-red-mark.js'));
fs.writeFileSync(path.join(dir, 'www/red-hand.html'), page('door-red-hand.js'));
// ── B-ca30 unit 2: the terminal notice's page — the REAL row renderer (src/lib/user-todos-row.js), the REAL For-you model (its row context
// and its ONE press door: src/lib/user-todos-actions.js runAction → the declared button's door → src/lib/pool-terminal-move-dialog.js),
// one bundle; its red copy of src/pool-terminal-move.js (ONE anchored edit: «It stops billing» said whatever the target bills) in its own ──
const PTM_FILE = path.join(REPO, 'src/pool-terminal-move.js');
const RED_PTM_SRC = anchored(fs.readFileSync(PTM_FILE, 'utf8'), "function moveLines(p) {\n",   // 主开发 r9719: the money branch is chosen by p.toPays — the copy's ONE edit at the function's head, so it holds whatever that branch's spelling
  "function moveLines(p) {\n  globalThis.__plantStopsBilling = (globalThis.__plantStopsBilling || 0) + 1; p = p && typeof p === 'object' ? { ...p, toPays: null, toBillsOverage: false } : p;   // RED COPY: the money branch told «bills nothing» whatever the target pays — «It stops billing» said for every toPays (the release's old rule)\n", 'stops billing whatever the target pays');
const redPtm = { name: 'red-pool-terminal-move', setup(b) { b.onLoad({ filter: /src[\\/]pool-terminal-move\.js$/ }, () => ({ contents: RED_PTM_SRC, loader: 'js', resolveDir: path.join(REPO, 'src') })); } };
// B-ca30 unit 2's follow (主开发 r9719 MUST 2): the RED COPY of the confirm (src/lib/pool-terminal-move-dialog.js, ONE anchored edit: the
// hub's restart read as r.affected, the wrong field) in its own bundle — a press the hub accepts then restarts nothing
const PTMD_FILE = path.join(REPO, 'src/lib/pool-terminal-move-dialog.js');
const RED_PTMD_SRC = anchored(fs.readFileSync(PTMD_FILE, 'utf8'), "          for (const sess of r.restart.affected) { try { app._poolColdRestart(sess, r.restart.poolId); } catch { } }\n",
  "          window.__plantAffected = (window.__plantAffected || 0) + 1; for (const sess of (r.affected || [])) { try { app._poolColdRestart(sess, r.restart.poolId); } catch { } }   // RED COPY: the hub's restart read as r.affected (the wrong field)\n", 'restart read as r.affected');
const redPtmd = { name: 'red-pool-terminal-move-dialog', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]pool-terminal-move-dialog\.js$/ }, () => ({ contents: RED_PTMD_SRC, loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } };
const entryT = `import { renderRow } from './user-todos-row.js';
import { inboxModel } from './user-todos-actions.js';
import { stampAt } from './page-time.js';
class App {}
const app = new App();
app.ws = { onGlobal() { return () => { }; }, onStateChange() { } };
app.sidebar = { _allSessions: [] };
window.__cold = []; window.__presses = [];
app._poolColdRestart = (sess, poolId) => { window.__cold.push({ sid: sess && sess.serverId, poolId, mode: (sess && sess.mode) || null }); };   // the page road's restart of a moved conversation: counted with the mode it was handed (the hub's restart carries the conversation's own, r9719 (a)), never run here
const model = inboxModel(app);   // THE For-you model: the row context every surface passes, and its ONE press door (runAction)
const pop = document.createElement('div'); pop.id = 'user-todos-popup'; pop.className = 'usage-popup ut-popup'; Object.assign(pop.style, { top: '16px', left: '16px', right: 'auto', bottom: 'auto' });
const flat = document.createElement('div'); flat.id = 'ut-flat'; flat.style.padding = '8px';
document.body.append(pop, flat);
// the notice drawn from the hub's list (GET /api/user-todos) by THE row renderer — in the tray, or flat on a phone page — and its press as
// the panel makes it (src/lib/user-todos-panel.js: a .ut-action-exit pressed → model.runAction(the item, its answer))
window.drawNotice = async (where) => {
  const d = await (await fetch('/api/user-todos')).json();
  const it = ((d && d.todos && d.todos.open) || []).find((i) => i && i.action && i.action.type === 'pool-terminal-move');
  pop.replaceChildren(); flat.replaceChildren(); pop.style.display = where === 'flat' ? 'none' : '';
  if (!it) return null;
  const row = renderRow({ item: it }, model.rowCtx);
  (where === 'flat' ? flat : pop).append(row);
  row.addEventListener('click', (e) => { const b = e.target.closest('.ut-action-exit'); if (!b) return; b.disabled = true; Promise.resolve(model.runAction(it, b.dataset.answer)).then((v) => { window.__presses.push(v); }).finally(() => { b.disabled = false; }); });
  return it.id;
};
window.whenOf = (ms) => stampAt(new Date(Number(ms)), { full: true });   // the confirm's own clock words (pool-terminal-move-dialog fmtTime)
window.ready = true;`;
for (const [out, plugins] of [['ca30.js', [stub]], ['ca30-red.js', [stub, redPtm]], ['ca30-red-go.js', [stub, redPtmd]]]) {
  await esbuild.build({ stdin: { contents: entryT, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'ca30-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'www', out), logLevel: 'silent', loader: { '.css': 'text' }, plugins });
}
ok(fs.readFileSync(path.join(dir, 'www/ca30-red.js'), 'utf8').includes('__plantStopsBilling') && !fs.readFileSync(path.join(dir, 'www/ca30.js'), 'utf8').includes('__plantStopsBilling'), '§P the red copy of pool-terminal-move.js is in its own bundle only');
fs.writeFileSync(path.join(dir, 'www/ca30.html'), page('ca30.js'));
fs.writeFileSync(path.join(dir, 'www/ca30-red.html'), page('ca30-red.js'));
ok(fs.readFileSync(path.join(dir, 'www/ca30-red-go.js'), 'utf8').includes('__plantAffected') && !fs.readFileSync(path.join(dir, 'www/ca30.js'), 'utf8').includes('__plantAffected'), '§P the red copy of pool-terminal-move-dialog.js is in its own bundle only');
fs.writeFileSync(path.join(dir, 'www/ca30-red-go.html'), page('ca30-red-go.js'));
app.use(express.static(path.join(dir, 'www')));

let chrome = null, srv = null, sock = null, sock2 = null, version = '(not read)', skipped = 0;
try {
  srv = http.createServer(app);
  NOTICE_WS = new WS.Server({ server: srv, path: '/ws' });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const ORIGIN = 'http://127.0.0.1:' + srv.address().port;
  const CDP_PORT = await freePort();
  const home = path.join(dir, 'home'), xdg = path.join(dir, 'xdg'); fs.mkdirSync(home); fs.mkdirSync(xdg, { mode: 0o700 });
  // B-1279 slice 5 (主开发 r11406, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder; the scrub drops
  // the session names (DISPLAY, WAYLAND_DISPLAY, the bus), so the suite's own deletes went. Still carried after it:
  // HOME (its own home in its folder) and XDG_RUNTIME_DIR (its own runtime folder, 0700 — the scrub drops the session's)
  const env = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home, XDG_RUNTIME_DIR: xdg };
  chrome = spawn(CHROME, [...CHROME_QUIET, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', ...CHROME_STORE, '--window-size=1280,860', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env });
  const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
  const list = await waitPageList(CDP_PORT, { polls: 80, everyMs: 200 });
  if (!list) throw new Error('chrome never came up on the devtools port');
  const target = list.find((t) => t.type === 'page');
  sock = new WS(target.webSocketDebuggerUrl);
  await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
  let seq = 0; const pend = new Map(); const errors = [];
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
  const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
  const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
  const waitFor = async (e, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(e)) return true; await sleep(60); } return false; };
  const shot = async (file) => { if (!PNG) return; await cdp('Page.bringToFront'); const s = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(PNG, { recursive: true }); fs.writeFileSync(path.join(PNG, file), Buffer.from(s.data, 'base64')); };
  version = ((await cdp('Browser.getVersion')) || {}).product || '(no product)';
  console.log('Chrome: ' + version + ' (' + CHROME + ')');
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });

  // a person's click through THE still door (scripts/scratch.mjs stillPresser): the element the page expression names, pressed only
  // when it is still, on top under its own point, and the click landed on it
  const press = stillPresser({ evalJs: ev, cdp, sleep });
  const clickEl = async (expr, what) => {
    await ev(`(() => { const el = (${expr}); if (el) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); return !!el; })()`);   // a person scrolls the dialog to the row first
    if (!(await press('JS:' + expr))) throw new Error('not pressed: ' + what + ' ' + J(press.last && { verdict: press.last.verdict, landed: press.last.landed, under: press.last.look && press.last.look.under }));
  };
  const DLG = (title) => `[...document.querySelectorAll('.dialog')].find((d) => (d.textContent || '').includes(${J(title)}))`;
  const menuBtn = (id) => `document.querySelector('.pool-prio-menu[data-id=' + ${J(J(id))} + ']')`;
  const menuItems = () => ev(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => (e.textContent || '').trim())`);
  const menuItem = (text) => `[...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => (e.textContent || '').trim() === ${J(text)})`;
  const dropMenu = () => ev(`document.querySelectorAll('.context-menu').forEach((p) => p.remove()); true`);   // the next read starts with no menu open (not a person's act)
  const confirmOf = (title) => ev(`(() => { const d = ${DLG(title)}; if (!d) return null; return { hint: [...d.querySelectorAll('.dialog-hint')].map((p) => p.textContent).join(' '), ok: (d.querySelector('.btn-create') || {}).textContent || '', shown: d.getClientRects().length > 0 }; })()`);
  const toastsNow = () => ev(`[...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent || '')`);
  const waitToast = async (head, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const t = (await toastsNow()).find((x) => x.startsWith(head)); if (t) return t; await sleep(60); } return { none: head, seen: await toastsNow() }; };
  const open = async (url) => {
    if (url) { await cdp('Page.navigate', { url: ORIGIN + url }); await waitFor('window.ready === true'); }
    await ev(`openMembers(${J(P)})`);
    return waitFor(`(() => { const b = document.querySelectorAll('.pool-prio-menu'); if (b.length !== 3) return false; const d = b[0].closest('.dialog'); return !!d && d.getClientRects().length > 0; })()`);
  };
  const W = {
    press: 'Move every conversation of this pool here now', back: (n) => fill('Back to automatic ({n} pinned here)', { n }),
    title: (name) => fill('Move every conversation of “{pool}” to “{name}”?', { pool: 'Team', name }),
  };

  console.log('§0 THE PAINTED START — the dialog on screen, each member row\'s ⋯ where it is drawn');
  const opened = await open('/?lang=en');
  const painted = await ev(`[${J(A)}, ${J(B)}, ${J(C)}].map((id) => { const el = document.querySelector('.pool-prio-menu[data-id=' + JSON.stringify(id) + ']'); if (!el) return false;
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); const b = el.getBoundingClientRect();
    const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.width > 0 && !!top && (top === el || el.contains(top)); })`);
  ok(opened === true && Array.isArray(painted) && painted.every((x) => x === true), '§0 the members dialog is open and painted; the ⋯ of A, B and C each on top where it is drawn once scrolled to (a person can press it)', painted);
  await shot('0-members-en.png');

  console.log('§1 the row\'s menu');
  await clickEl(menuBtn(B), 'B ⋯');
  await waitFor(`document.querySelectorAll('.context-menu .context-menu-item').length > 0`);
  const itemsB = await menuItems();
  await shot('1-menu-b-en.png');
  await dropMenu();
  await clickEl(menuBtn(C), 'C ⋯');
  await waitFor(`document.querySelectorAll('.context-menu .context-menu-item').length > 0`);
  const itemsC = await menuItems();
  await dropMenu();
  ok(itemsB.includes(W.press) && itemsB.includes(W.back(1)) && itemsC.includes(W.press) && !itemsC.some((x) => x.startsWith('Back to automatic')),
    '§1 the press on B and on C; «Back to automatic (1 pinned here)» only on B (c3 is pinned there), none on C', { itemsB, itemsC });

  console.log('§2 C cannot serve — the confirm says first; Cancel writes nothing');
  const pins0 = pins(), n0 = notices.length, h0 = { ...hits };
  await clickEl(menuBtn(C), 'C ⋯');
  await waitFor(`!!(${menuItem(W.press)})`);
  await clickEl(menuItem(W.press), 'the press on C');
  const sawC = await waitFor(`!!(${DLG(W.title('Member C'))})`);
  const cC = await confirmOf(W.title('Member C'));
  await shot('2-confirm-c-en.png');
  ok(sawC && !!cC && cC.shown === true && /\b6 wait until it can serve them: [a-z][a-z ]+\./.test(cC.hint) && /\b2 of them were pinned to another member/.test(cC.hint) && !/\bpin-[a-z]|_/.test(cC.hint) && hits.plan === h0.plan + 1,
    '§2 the confirm names C, says 6 wait and why in plain words (no code name), and that 2 were pinned elsewhere — read from the hub\'s plan', { cC, hits });
  await clickEl(`(${DLG(W.title('Member C'))}).querySelector('.btn-cancel')`, 'Cancel');
  await waitFor(`!(${DLG(W.title('Member C'))})`);
  await sleep(300);
  ok(pins() === pins0 && notices.length === n0 && hits.press === h0.press && hits.clear === h0.clear, '§2 Cancel: no press reached the hub, every pin as it was, no notice', { before: pins0, after: pins(), hits });

  console.log('§3 B — the counts, then «Move them»');
  await open();
  const n3 = notices.length, h3 = { ...hits };
  await clickEl(menuBtn(B), 'B ⋯');
  await waitFor(`!!(${menuItem(W.press)})`);
  await clickEl(menuItem(W.press), 'the press on B');
  await waitFor(`!!(${DLG(W.title('Member B'))})`);
  const cB = await confirmOf(W.title('Member B'));
  await shot('3-confirm-b-en.png');
  ok(!!cB && cB.shown === true && cB.hint.startsWith('It is not known yet whether Member B bills past its quota — these conversations may be billed there.') && cB.hint.includes('5 move there now.') && cB.hint.endsWith('From then on they stay with it; another account steps in only while it is used up.') && cB.hint.includes('1 of them were pinned to another member — «Back to automatic» will not bring that pin back.') && cB.hint.includes('1 already pinned here.') && cB.ok === 'Move them',
    '§3 the confirm: the money FIRST (B\'s reading says nothing of overage: not known yet) · 5 move there now · 1 was pinned to another member (said apart) · 1 already here; its button «Move them»', cB);
  await clickEl(`(${DLG(W.title('Member B'))}).querySelector('.btn-create')`, 'Move them');
  const toast3 = await waitToast('5 conversation(s) of “Team” moved to “Member B”.');
  await shot('3-pinned-b-en.png');
  ok(SIDS.every((sid) => pinOf(sid) === B) && hits.press === h3.press + 1 && writes.length === 0, '§3 every conversation of the pool is pinned to B, by ONE press through the hub; nothing written to or killed', { pins: pins(), hits, writes });
  ok(notices.length - n3 === 1 && /5 conversation\(s\) pinned to Member B by one press/.test(notices[notices.length - 1] || ''), '§3 ONE notice for the press', notices.slice(n3));
  ok(typeof toast3 === 'string' && toast3.startsWith('5 conversation(s) of “Team” moved to “Member B”.') && !toast3.includes('move there now') && toast3.includes('1 of them were pinned to another member'), '§3 the toast says what was done, in the same counts', toast3);

  console.log('§4 «Back to automatic»');
  await open();
  await clickEl(menuBtn(B), 'B ⋯');
  await waitFor(`!!(${menuItem(W.back(6))})`);
  const items4 = await menuItems();
  await shot('4-menu-b-pinned-en.png');
  const n4 = notices.length;
  await clickEl(menuItem(W.back(6)), 'Back to automatic');
  const toast4 = await waitToast('6 conversation(s) of “Team” are placed');
  await shot('4-cleared-en.png');
  ok(items4.includes(W.back(6)) && SIDS.every((sid) => pinOf(sid) === null) && notices.length - n4 === 1 && toast4 === '6 conversation(s) of “Team” are placed automatically again.',
    '§4 B\'s menu said «Back to automatic (6 pinned here)»; one press cleared the six pins, one notice, the toast says so', { items4, pins: pins(), toast4 });
  await open();
  await clickEl(menuBtn(B), 'B ⋯');
  await waitFor(`document.querySelectorAll('.context-menu .context-menu-item').length > 0`);
  const items4b = await menuItems();
  await dropMenu();
  ok(items4b.includes(W.press) && !items4b.some((x) => x.startsWith('Back to automatic')), '§4 after it, B\'s menu has the press and no «Back to automatic»', items4b);

  console.log('§5 zh — the page\'s language');
  earlierPins();
  const zhOk = ['Move every conversation of this pool here now', 'Back to automatic ({n} pinned here)', 'Move every conversation of “{pool}” to “{name}”?', '{n} move there now.', 'Move them', '{n} conversation(s) of “{pool}” moved to “{name}”.'].every((k) => typeof ZH[k] === 'string' && ZH[k] !== k);
  await open('/?lang=zh');
  await clickEl(menuBtn(B), 'B ⋯');
  await waitFor(`!!(${menuItem(ZH['Move every conversation of this pool here now'])})`);
  const itemsZh = await menuItems();
  await shot('5-menu-b-zh.png');
  await clickEl(menuItem(ZH['Move every conversation of this pool here now']), 'the press (zh)');
  const titleZh = fill(ZH['Move every conversation of “{pool}” to “{name}”?'], { pool: 'Team', name: 'Member B' });
  await waitFor(`!!(${DLG(titleZh)})`);
  const cZh = await confirmOf(titleZh);
  await shot('5-confirm-b-zh.png');
  await clickEl(`(${DLG(titleZh)}).querySelector('.btn-create')`, 'the confirm (zh)');
  const toastZh = await waitToast(fill(ZH['{n} conversation(s) of “{pool}” moved to “{name}”.'], { n: 5, pool: 'Team', name: 'Member B' }));
  await shot('5-pinned-b-zh.png');
  ok(zhOk && itemsZh.includes(ZH['Move every conversation of this pool here now']) && itemsZh.includes(fill(ZH['Back to automatic ({n} pinned here)'], { n: 1 }))
    && !!cZh && cZh.hint.includes(fill(ZH['{n} move there now.'], { n: 5 })) && cZh.ok === ZH['Move them']
    && typeof toastZh === 'string' && toastZh.startsWith(fill(ZH['{n} conversation(s) of “{pool}” moved to “{name}”.'], { n: 5, pool: 'Team', name: 'Member B' })),
  '§5 zh: the menu, the confirm and the toast are the zh dictionary\'s own rows', { itemsZh, cZh, toastZh });

  console.log('§6 a bearer\'s read is refused by name; the page\'s own read answers');
  const h6 = { ...hits };
  const asks = await ev(`(async () => { const at = '/api/accounts/' + ${J(P)} + '/pin-all/read', body = JSON.stringify({ memberId: ${J(B)} });
    const one = async (h) => { const r = await fetch(at, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body }); let b = null; try { b = await r.json(); } catch { } return { status: r.status, code: b && b.code, ok: b && b.ok }; };
    return { agent: await one({ Authorization: 'Bearer ' + ['vs', 'st_'].join('') + 'z'.repeat(24) }), job: await one({ Authorization: 'Bearer ' + ['jb', 't_'].join('') + 'z'.repeat(24) }), page: await one({}) }; })()`);
  ok(asks.agent.status === 403 && asks.agent.code === 'human_only' && asks.job.status === 403 && asks.job.code === 'human_only' && asks.page.status === 200 && asks.page.ok === true && hits.plan === h6.plan + 1,
    '§6 an agent\'s and a job\'s sign-in are refused by name and never reach the engine; the page\'s own read reaches it once', { asks, hits });

  console.log('§7 RED COPY — the press falls through to the order move');
  const h7 = { ...hits };
  await open('/red.html?lang=en');
  await clickEl(menuBtn(B), 'B ⋯ (red copy)');
  await waitFor(`!!(${menuItem(W.press)})`);
  await clickEl(menuItem(W.press), 'the press (red copy)');
  await sleep(1500);
  const red = await ev(`({ plant: window.__plantPinAll || 0, confirm: !!(${DLG(W.title('Member B'))}) })`);
  if (red.plant !== 1) { skipped++; console.log('  ⊘ SKIP §7 — the copy\'s line never ran at the press (witness ' + J(red) + '): no red judged'); }
  else ok(red.confirm === false && hits.plan === h7.plan && hits.press === h7.press, 'RED (witness: the copy\'s line ran at the press): no plan was asked, no confirm shown — the legs above read the press, not the menu alone', { red, hits });

  console.log('§8 THE PRESSING PAGE SAYS ITS PRESS ONCE (r5539) — its own reply; the pool\'s notice is for every OTHER page');
  const t8 = Date.now();
  // a SECOND page: its own tab of the same Chrome, its own devtools socket
  const t2 = await (await fetch('http://127.0.0.1:' + CDP_PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  sock2 = new WS(t2.webSocketDebuggerUrl);
  await race(new Promise((res, rej) => { sock2.on('open', res); sock2.on('error', rej); }), 15000, 'the second page\'s devtools socket');
  let seq2 = 0; const pend2 = new Map();
  sock2.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend2.has(m.id)) { pend2.get(m.id)(m); pend2.delete(m.id); } });
  const cdp2 = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq2; pend2.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock2.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP2 ' + method);
  const ev2 = async (e) => { const r = await cdp2('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
  const waitFor2 = async (e, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev2(e)) return true; await sleep(60); } return false; };
  await cdp2('Page.enable'); await cdp2('Runtime.enable');
  await cdp2('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp2('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  const resetPins = () => { for (const sid of SIDS) if (pinOf(sid)) eng.setConversationPin(sid, null, { by: 'user', quiet: true }); earlierPins(); };
  const pressB = async (tag) => {
    await cdp('Page.bringToFront');   // the pressing page IN FRONT (the second page opened after it: a tab behind runs its timers slowly)
    await clickEl(menuBtn(B), 'B ⋯ ' + tag);
    await waitFor(`!!(${menuItem(W.press)})`);
    await clickEl(menuItem(W.press), 'the press ' + tag);
    await waitFor(`!!(${DLG(W.title('Member B'))})`);
    await clickEl(`(${DLG(W.title('Member B'))}).querySelector('.btn-create')`, 'Move them ' + tag);
  };
  const toastsOf = (evf) => evf(`[...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent || '')`);
  resetPins();
  await open('/?lang=en');
  const c1 = await ev('connectNotices()');
  await cdp2('Page.navigate', { url: ORIGIN + '/?lang=en' }); await waitFor2('window.ready === true');
  const c2 = await ev2('connectNotices()');
  await pressB('(§8)');
  const reply8 = await waitToast('5 conversation(s) of “Team” moved to “Member B”.');
  const heard2 = await waitFor2(`[...document.querySelectorAll('.global-toast .global-toast-body')].some((e) => (e.textContent || '').startsWith('Pool "Team": 5 conversation(s) pinned to Member B by one press.'))`, 10000);
  await sleep(800);   // a notice that would come late has had its time (the frame went out before the reply)
  const t1 = await toastsOf(ev), t2s = await toastsOf(ev2), keys1 = await ev('window.__noticeKeys || []');
  const n2 = t2s.find((x) => x.startsWith('Pool "Team":')) || '';
  ok(c1 === true && c2 === true && typeof reply8 === 'string' && keys1.some((k) => /^pool-pin-all-pa/.test(k)) && t1.filter((x) => x.includes('Member B')).length === 1 && !t1.some((x) => x.startsWith('Pool "Team":')),
    '§8 the witness: the pool\'s notice of the press REACHED the pressing page (its key among the frames it read) — and that page shows ONE toast for its press, its own reply, never the notice', { t1, keys1 });
  ok(heard2 === true && /^Pool "Team": 5 conversation\(s\) pinned to Member B by one press\. 5 move there now\.$/.test(n2) && !/\b0 (move|wait)/.test(n2),
    '§8 the SECOND page hears the notice: the head, then only the parts that hold a conversation (no «0 at their next restart, 0 waiting»)', { t2s });

  console.log(`    (§8 took ${Date.now() - t8} ms)`);
  console.log('§9 RED COPY — the press sent unmarked: the pressing page shows two toasts for one press');
  const t9 = Date.now();
  resetPins();
  await open('/red-mark.html?lang=en');
  await ev('connectNotices()');
  await pressB('(§9 red copy)');
  await waitToast('5 conversation(s) of “Team” moved to “Member B”.');
  await waitFor(`[...document.querySelectorAll('.global-toast .global-toast-body')].some((e) => (e.textContent || '').startsWith('Pool "Team":'))`, 5000);
  const red9 = await ev(`({ plant: window.__plantNoMark || 0, toasts: [...document.querySelectorAll('.global-toast .global-toast-body')].map((e) => e.textContent || '').filter((x) => x.includes('Member B')) })`);
  if (red9.plant !== 1) { skipped++; console.log('  ⊘ SKIP §9 — the copy\'s line never ran at the press (witness ' + J(red9) + '): no red judged'); }
  else ok(red9.toasts.length === 2 && red9.toasts.some((x) => x.startsWith('Pool "Team":')), 'RED (witness: the copy\'s unmarked press ran): the pressing page shows the notice beside its own reply — two toasts for one press', red9);

  console.log(`    (§9 took ${Date.now() - t9} ms)`);
  // §10 / §11 (row B-6f71): one pool of A, B and C; `two` = the second page (its own tab)
  const stale10 = async (url, tag, png) => {
    const PX = am.createPool({ name: 'Team ' + tag, members: [A, B, C] }).id, inPool = () => (am.get(PX).members || []).map((x) => (am.get(x) || {}).name).join(', ');
    const ticks = () => ev(`[...document.querySelectorAll('#pool-members-dialog .pool-mem-cb')].filter((c) => c.checked).map((c) => c.closest('.pool-prio-row').querySelector('.pool-prio-name').firstChild.textContent.trim()).join(', ')`);
    const box = (id) => `document.querySelector('#pool-members-dialog .pool-mem-cb[data-id=' + ${J(J(id))} + ']')`, SAVE = `document.querySelector('#pool-members-dialog #pool-mem-save')`;
    await cdp('Page.bringToFront'); await cdp('Page.navigate', { url: ORIGIN + url }); await waitFor('window.ready === true');
    await ev(`openMembers(${J(PX)})`); await waitFor(`document.querySelectorAll('#pool-members-dialog .pool-mem-cb').length === 3`);
    const other = await ev2(`(async () => (await fetch('/api/accounts/pool/' + ${J(PX)}, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ withoutMember: ${J(B)} }) })).status)()`), after = inPool();
    await clickEl(box(C), 'untick C ' + tag); await clickEl(SAVE, 'Save ' + tag);
    const said = await waitToast('«Pool members or their order» was changed on another page — nothing was saved.');
    await waitFor(`!!(${SAVE}) && !!document.querySelector('#pool-members-dialog .pool-mem-cb')`); await waitFor(`!!document.querySelector('.pool-saved-now')`, 1500);
    const out = { other, after, said, kept: await ticks(), beside: await ev(`[...document.querySelectorAll('#pool-members-dialog .pool-saved-now')].map((e) => e.textContent).join(' | ')`), stood: inPool(), plant: await ev('window.__plantNoHand || 0') };
    if (png) { await ev(`(() => { const e = document.querySelector('.pool-saved-now'); if (e) e.scrollIntoView({ block: 'center', behavior: 'instant' }); return true; })()`); await shot(png); }
    if (!png) return out;
    await clickEl(SAVE, 'Save again ' + tag);
    out.again = await waitToast('Pool members updated (1 selected)'); out.end = inPool(); out.closed = await waitFor(`!document.getElementById('pool-members-dialog')`, 4000);
    return out;
  };
  console.log('§10 TWO PAGES, ONE POOL (B-6f71) — another page takes B out while this dialog is open; the person unticks C and saves');
  const t10 = Date.now(), r10 = await stale10('/?lang=en', '10', '10-refused-en.png');
  ok(r10.other === 200 && r10.after === 'Member A, Member C' && typeof r10.said === 'string' && r10.stood === 'Member A, Member C', '§10 refused by name, nothing written: B is not back, C is still in', r10);
  ok(r10.kept === 'Member A' && r10.beside === 'Saved now: Member A, Member C. Save replaces it with your choice. Save takes out: Member C.', '§10 the dialog opens again on what stands, B out, with the person\'s own tick laid on it, C out, and beside it what is saved now and whom the next Save takes out', r10);
  ok(typeof r10.again === 'string' && r10.end === 'Member A' && r10.closed === true, '§10 …the person saves what is shown: taken, the dialog closes', r10);
  console.log('§11 RED COPY — the hand let go over the refusal');
  const r11 = await stale10('/red-hand.html?lang=en', '11', null);
  if (r11.plant !== 1) { skipped++; console.log('  ⊘ SKIP §11 — the copy\'s line never ran at the refusal (witness ' + J(r11) + '): no red judged'); }
  else ok(r11.kept === 'Member A, Member C' && r11.beside === '' && r11.stood === 'Member A, Member C', 'RED (witness: the copy\'s line ran at the refusal): the dialog opens on the stored ticks, the person\'s own are gone and nothing says so', r11);
  console.log(`    (§10 and §11 took ${Date.now() - t10} ms)`);
  const t12 = Date.now(), SAVE12 = `document.querySelector('#pool-members-dialog #pool-mem-save')`;
  /** a pool of A, B and C, its dialog open, C unticked → its name for the hub's side */
  const opened12 = async (tag) => {
    const PX = am.createPool({ name: 'Team ' + tag, members: [A, B, C] }).id;
    await cdp('Page.bringToFront'); await cdp('Page.navigate', { url: ORIGIN + '/?lang=en' }); await waitFor('window.ready === true');
    await ev(`openMembers(${J(PX)})`); await waitFor(`document.querySelectorAll('#pool-members-dialog .pool-mem-cb').length === 3`);
    await clickEl(`document.querySelector('#pool-members-dialog .pool-mem-cb[data-id=' + ${J(J(C))} + ']')`, 'untick C ' + tag);
    return { PX, inPool: () => (am.get(PX).members || []).map((x) => (am.get(x) || {}).name).join(', ') };
  };
  console.log('§12 ONE SAVE AT A TIME, ITS ANSWER LOST (r17233) — the first Save lands, its answer never comes');
  const w12 = await opened12('12');
  await ev(`(() => { const f0 = window.fetch; window.__patches = []; window.fetch = async (u, o) => { if (!o || o.method !== 'PATCH') return f0(u, o); const r = await f0(u, o); window.__patches.push(r.status);
    if (window.__patches.length > 1) return r; await new Promise((z) => { window.__lose = z; }); throw new TypeError('Failed to fetch'); }; return true; })()`);
  await clickEl(SAVE12, 'Save 12'); await waitFor(`typeof window.__lose === 'function'`);
  const mid12 = await ev(`(() => { const b = ${SAVE12}, dead = b.disabled; b.click(); return { dead, sent: window.__patches.slice() }; })()`), landed12 = w12.inPool();
  await ev('window.__lose(); true');
  const lost12 = await waitToast('The server did not answer. What you changed may have been saved all the same'), alive12 = await waitFor(`${SAVE12}.disabled === false`, 3000), sent12 = await ev('window.__patches.length');
  await clickEl(SAVE12, 'Save again 12');
  const again12 = await waitToast('Pool members updated (2 selected)'), closed12 = await waitFor(`!document.getElementById('pool-members-dialog')`, 4000), all12 = await ev('window.__patches'), toasts12 = await toastsNow();
  ok(mid12.dead === true && J(mid12.sent) === J([200]) && landed12 === 'Member A, Member B' && sent12 === 1, '§12 while a Save is out its button is dead: a second press sends nothing', { mid12, landed12, sent12 });
  ok(typeof lost12 === 'string' && alive12 === true && typeof again12 === 'string' && J(all12) === J([200, 200]) && closed12 === true && w12.inPool() === 'Member A, Member B' && !toasts12.some((x) => x.includes('was changed on another page')), '§12 the answer lost: the page says it may have been saved, and Save pressed again is taken, not refused as another page\'s change', { lost12, alive12, again12, all12, toasts12 });
  console.log('§13 CLOSED WHILE THE POOL IS READ AGAIN (r17233) — a refused Save, the dialog closed and its changes let go before the answer');
  const w13 = await opened12('13');
  await ev2(`(async () => (await fetch('/api/accounts/pool/' + ${J(w13.PX)}, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ withoutMember: ${J(B)} }) })).status)()`);
  await ev(`(() => { const f0 = window.fetch; window.fetch = async (u, o) => { if (String(u) === '/api/accounts') await new Promise((z) => { window.__goOn = z; }); return f0(u, o); }; return true; })()`);
  await clickEl(SAVE12, 'Save 13'); const held13 = await waitFor(`typeof window.__goOn === 'function'`);
  await clickEl(`document.querySelector('#pool-members-dialog .dialog-close')`, 'close 13'); await waitFor(`!!document.querySelector('#pool-members-dialog .dialog-unsaved-discard')`);
  await clickEl(`document.querySelector('#pool-members-dialog .dialog-unsaved-discard')`, 'Discard 13'); const gone13 = await waitFor(`!document.getElementById('pool-members-dialog')`, 4000);
  await ev('window.__goOn(); true');
  const said13 = await waitToast('«Pool members or their order» was changed on another page — nothing was saved.');
  await sleep(600);   // a dialog that would open again has had its time
  const back13 = await ev(`!!document.getElementById('pool-members-dialog')`);
  ok(held13 && gone13 && said13 === '«Pool members or their order» was changed on another page — nothing was saved.' && back13 === false && w13.inPool() === 'Member A, Member C', '§13 the refusal is said, and no dialog opens again with what the person let go', { held13, gone13, said13, back13, stood: w13.inPool() });
  console.log(`    (§12 and §13 took ${Date.now() - t12} ms)`);
  // ── B-ca30 unit 2 (lane bl-accounts, 主开发 r9539 / r9542): THE PICTURES of the terminal notice's press ──
  console.log('§P1 B-ca30 unit 2 — the For-you row of the terminal notice (the REAL row renderer); its «Move now…» where it is drawn');
  const tP = Date.now();
  const ROW_MOVE = (where) => `document.querySelector('${where} .ut-item .ut-row-buttons .ut-action-exit[data-answer="move"]')`;
  const DLG_T = `document.querySelector('#pool-terminal-move-dialog .dialog')`;
  const confirmT = () => ev(`(() => { const d = ${DLG_T}; if (!d) return null; return { title: ((d.querySelector('.dialog-header h3') || {}).textContent) || '', lines: [...d.querySelectorAll('.pool-terminal-move-line')].map((e) => e.textContent),
    refusal: [...d.querySelectorAll('.pool-terminal-move-refusal')].map((e) => e.textContent), go: ((d.querySelector('.pool-terminal-move-confirm') || {}).textContent) || '', cancel: ((d.querySelector('.btn-cancel') || {}).textContent) || '', shown: d.getClientRects().length > 0 }; })()`);
  const openT = async (lang, file = 'ca30', where = '#user-todos-popup') => { await cdp('Page.navigate', { url: ORIGIN + '/' + file + '.html?lang=' + lang }); const up = await waitFor('window.ready === true'); const id = up ? await ev(`drawNotice(${J(where === '#ut-flat' ? 'flat' : 'popup')})`) : null; return typeof id === 'string' ? id : null; };
  const pressMove = async (where, what) => { await clickEl(ROW_MOVE(where), what); return waitFor(`!!document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`); };
  const cancelT = async (what) => { await clickEl(`document.querySelector('#pool-terminal-move-dialog .btn-cancel')`, what); return waitFor(`!document.getElementById('pool-terminal-move-dialog')`); };
  const quietT = () => ({ submitted: roadT.submitted.length, ended: roadT.ended.length, wrote: wroteT.length, stamp: Number(sessT._heldRestartAskedAt) || 0 });   // what a restart would have touched
  await cdp('Page.bringToFront');   // this page in front (§8 opened a second tab after it)
  const drawn = await openT('en');
  const it1 = itemT() || {};
  const row1 = await ev(`(() => { const r = document.querySelector('#user-todos-popup .ut-item'); if (!r) return null; const bs = [...r.querySelectorAll('.ut-row-buttons .ut-action-exit')];
    const b = bs[0] || null; let top = false;
    if (b) { b.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); const q = b.getBoundingClientRect(); const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); top = q.width > 0 && q.height > 0 && !!h && (h === b || b.contains(h)); }
    return { id: r.dataset.id, text: ((r.querySelector('.ut-text') || {}).textContent) || '', detail: ((r.querySelector('.ut-detail') || {}).textContent) || '', buttons: bs.map((x) => [x.dataset.answer, (x.textContent || '').trim(), x.title]), top }; })()`);
  await shot('ca30-notice-row.png');
  ok(!!drawn && drawn === it1.id && !!row1 && row1.id === it1.id && row1.text === it1.text && /^Pool "Team T": conversation ".+" stays on Member D, which is billing paid overage — it runs in a terminal window that no page has open, so the pool cannot move it$/.test(row1.text)
    && row1.detail.startsWith('Open it to move it: once its terminal window is open in a page') && row1.detail.includes('Until then it bills paid overage on Member D.')
    && J(row1.buttons) === J([['move', 'Move now…', 'Move this conversation now: you see where it goes first']]) && row1.top === true,
    '§P1 the notice\'s row, drawn by the REAL renderer from the hub\'s list: its words (Member D bills paid overage; a terminal no page has open), its detail (open it to move it), and ONE declared button «Move now…» on top where it is drawn (a person can press it)', { row1, item: { id: it1.id, text: it1.text } });

  console.log('§P2 the press opens the REAL confirm on the hub\'s plan — en, then zh; Cancel writes nothing');
  const planT = engT.terminalMovePlan(KEYT);   // read-only: what the confirm must say (asked of the engine itself, not counted)
  const wantEn = planT && planT.ok ? PTM.moveLines(planT).map((l) => fill(l.key, l.params)) : [];
  const hEn = { ...thits }, qEn = quietT();
  const sawEn = await pressMove('#user-todos-popup', 'Move now… on the notice');
  const cEn = await confirmT();
  await shot('ca30-confirm-en.png');
  ok(sawEn && !!cEn && cEn.shown === true && planT.ok === true && planT.to === Q && planT.toBillsOverage === false && planT.toPays === null && thits.plan === hEn.plan + 1
    && cEn.title === 'Move this conversation now' && J(cEn.lines) === J(wantEn) && cEn.go === 'Move now' && cEn.cancel === 'Cancel' && cEn.refusal.length === 0
    && cEn.lines.some((x) => x.includes(' onto Member Q now? It ends the conversation and resumes it there') && x.endsWith('nothing is sent into it, so the move bills no turn.'))
    && cEn.lines.some((x) => x.includes('whatever runs in its terminal is stopped')) && cEn.lines.includes('It stops billing paid overage on Member D.'),
    '§P2 «Move now…» opens the REAL confirm on the hub\'s plan (ONE read reached the engine): the target named (Member Q); it ends the conversation and resumes it there; nothing is sent into it, so the move bills no turn; whatever runs in its terminal is stopped; and — the target billing none (its reading states overage refused: the plan\'s toPays null, the one positive «bills nothing») — «It stops billing paid overage on Member D.»', { cEn, plan: planT, hits: thits });
  const goneEn = await cancelT('Cancel (the confirm)');
  const settledEn = await waitFor('window.__presses.length === 1');   // (g, 主开发 r9719) a POSITIVE marker first — the dialog gone AND its door settled (runAction answered) — only then the absences are read
  const pressedEn = await ev('window.__presses'), coldEn = await ev('window.__cold.length');
  ok(goneEn && settledEn && J(pressedEn) === J([false]) && thits.press === hEn.press && coldEn === 0 && !!itemT() && sessionsT.has(SIDT) && J(quietT()) === J(qEn),
    '§P2 Cancel: the confirm closes and its door answers «not moved»; no press reached the hub, nothing restarted (the page ran no restart, the hub\'s road was asked nothing, nothing written to the terminal, no restart stamped), the notice stays open', { pressedEn, coldEn, hits: thits, quiet: quietT() });
  const zhKeysT = [...(planT && planT.ok ? PTM.moveLines(planT).map((l) => l.key) : ['(no plan)']), 'Move this conversation now', 'Move now', 'Move now…'];
  const zhOkT = zhKeysT.every((k) => typeof ZH[k] === 'string' && ZH[k] !== k);
  const wantZh = planT && planT.ok ? PTM.moveLines(planT).map((l) => fill(ZH[l.key] || l.key, l.params)) : [];
  await openT('zh');
  const btnZh = await ev(`((${ROW_MOVE('#user-todos-popup')}) || {}).textContent || ''`);
  const sawZh = await pressMove('#user-todos-popup', 'Move now… (zh)');
  const cZhT = await confirmT();
  await shot('ca30-confirm-zh.png');
  ok(zhOkT && btnZh.trim() === ZH['Move now…'] && sawZh && !!cZhT && cZhT.title === ZH['Move this conversation now'] && J(cZhT.lines) === J(wantZh) && cZhT.go === ZH['Move now']
    && cZhT.lines.some((x) => x.includes('Member Q')) && cZhT.lines.includes(fill(ZH['It stops billing paid overage on {member}.'] || '?', { member: 'Member D' })),
    '§P2 zh: the row\'s button, the confirm\'s title, its lines and its «Move now» are the zh dictionary\'s own rows (the target and the member by name)', { btnZh, cZhT });
  await cancelT('Cancel (zh)');

  console.log('§P2b THE CONFIRM\'s SUCCESS BRANCH (主开发 r9719 MUST 2) — «Move now» pressed in the REAL confirm: the hub\'s ONE restart handed to this page, and run by it');
  const hGo = { ...thits };
  await openT('en');
  const sawGo = await pressMove('#user-todos-popup', 'Move now… (the success branch)');
  await clickEl(`document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`, 'Move now (the confirm, the success branch)');
  const toastGo = await waitToast('Moving "Nightly build" onto Member Q');
  await shot('ca30-moved.png');
  const goneGo = await waitFor(`!document.getElementById('pool-terminal-move-dialog')`);
  const settledGo = await waitFor('window.__presses.length === 1');   // its door answered (runAction settled)
  const pageGo = await ev(`({ cold: window.__cold, presses: window.__presses })`);
  const ansGo = thits.press > hGo.press ? thits.last : null;
  const affGo = ansGo && ansGo.restart && Array.isArray(ansGo.restart.affected) ? ansGo.restart.affected : [];
  const stampGo = Number(sessT._heldRestartAskedAt) || 0;
  ok(sawGo && thits.plan === hGo.plan + 1 && thits.press === hGo.press + 1 && !!ansGo && ansGo.ok === true && ansGo.restart.poolId === PT && affGo.length === 1 && affGo[0].serverId === SIDT && affGo[0].to === Q && affGo[0].mode === 'terminal'
    && J(pageGo.cold) === J([{ sid: SIDT, poolId: PT, mode: 'terminal' }]) && typeof toastGo === 'string' && toastGo.startsWith('Moving "Nightly build" onto Member Q') && goneGo && settledGo && J(pageGo.presses) === J([true])
    && stampGo > 0 && !!itemT() && sessionsT.has(SIDT),
    '§P2b «Move now» in the REAL confirm: ONE press reached the hub and was answered ok, its restart naming t1 on Team T onto Member Q (its mode terminal); the page ran exactly that ONE restart (t1, the pool, terminal); the toast says «Moving "Nightly build" onto Member Q…»; the dialog is gone and its door answered «moved»; the hub stamped it in flight and the notice stays (the pool\'s pass closes it once it moved)', { ansGo, pageGo, toastGo, stampGo });
  sessT._heldRestartAskedAt = 0;   // the world for what follows: this accepted press's in-flight stamp lifted (no pass runs here; its one count stays in Q's hour, which §P3 fills anyway)
  console.log('§P2b RED COPY of pool-terminal-move-dialog.js — the hub\'s restart read as r.affected: a press the hub accepts restarts nothing');
  const hGoR = { ...thits };
  await openT('en', 'ca30-red-go');
  await pressMove('#user-todos-popup', 'Move now… (red copy of the confirm)');
  await clickEl(`document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`, 'Move now (red copy of the confirm)');
  await waitFor(`!document.getElementById('pool-terminal-move-dialog')`);
  await waitFor('window.__presses.length === 1');   // the positive marker first: its door answered
  const redGo = await ev(`({ plant: window.__plantAffected || 0, cold: window.__cold.length, presses: window.__presses })`);
  const ansGoR = thits.press > hGoR.press ? thits.last : null;
  sessT._heldRestartAskedAt = 0;   // the same for §P3: this accepted press's in-flight stamp lifted
  if (redGo.plant !== 1 || !ansGoR || ansGoR.ok !== true) { skipped++; console.log('  ⊘ SKIP §P2b red — the copy\'s line never ran at a press the hub accepted (witness ' + J({ redGo, ok: ansGoR && ansGoR.ok, code: ansGoR && ansGoR.code }) + '): no red judged'); }
  else ok(redGo.cold === 0, 'RED (witness: the copy\'s line ran at a press the hub accepted): the copy restarts nothing — the leg above reads the page\'s own restart, never the hub\'s answer alone', { redGo, restart: ansGoR.restart });

  console.log('§P2c AN ANSWER THAT NEVER CAME (主开发 r9868 (c)) — the press\'s POST held by the page\'s own fetch, then dropped: the dialog says the no-answer sentence and promises no restart');
  const hNa = { ...thits };
  await openT('en');
  await ev(`(() => { const f0 = window.fetch; window.__naFetch = 0; window.fetch = (u, o) => (String(u).includes('/api/accounts/pool-terminal/move') ? (window.__naFetch++, new Promise((_, rej) => setTimeout(() => rej(new TypeError('Failed to fetch')), 200))) : f0(u, o)); return true; })()`);
  const sawNa = await pressMove('#user-todos-popup', 'Move now… (an answer that never came)');
  await clickEl(`document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`, 'Move now (an answer that never came)');
  const toastNa = await waitToast('No answer came from the hub');
  const goneNa = await waitFor(`!document.getElementById('pool-terminal-move-dialog')`);
  const settledNa = await waitFor('window.__presses.length === 1');   // the positive marker first: its door answered
  const pageNa = await ev(`({ fetched: window.__naFetch, cold: window.__cold.length })`);
  ok(sawNa && typeof toastNa === 'string' && /nothing restarts from here: the conversation stays where it is/.test(toastNa) && !/restarts on this page/.test(toastNa) && goneNa && settledNa && pageNa.fetched === 1 && pageNa.cold === 0 && thits.press === hNa.press,
    '§P2c an answer that never came (the POST held, then dropped): the dialog says «No answer came from the hub … nothing restarts from here …» and promises no restart; the page ran none, and no press reached the hub', { toastNa, pageNa });

  console.log('§P3 AT THE CAP — Member Q\'s hour of restarts filled: a person\'s «Move now» GOES (the owner\'s A, B-ca30, 主开发 r13566): its restart runs on this page; the hour count does not move');
  const hourOf = (key) => { const v = engT.spendGuard.authorize({ reason: 'pool-restart', session: null, identity: { key, name: key }, hold: false }); return v && v.counts ? v.counts.hour : -1; };
  for (let i = 0; i < 400 && hourOf(Q) < 30; i++) engT.spendGuard.note({ reason: 'pool-restart', session: null, identity: { key: Q, name: 'Member Q' }, hold: null });   // test-pool-never-bill-engine fillCap: through the ceiling's own note
  const hCap = { ...thits }, c0Cap = hourOf(Q);
  await openT('en');
  const sawCap = await pressMove('#user-todos-popup', 'Move now… (at the cap)');
  await clickEl(`document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`, 'Move now (the confirm, at the cap)');
  const toastCap = await waitToast('Moving "Nightly build" onto Member Q');
  const goneCap = await waitFor(`!document.getElementById('pool-terminal-move-dialog')`);
  await shot('ca30-cap-moved.png');
  const settledCap = await waitFor('window.__presses.length === 1');   // (g, 主开发 r9719) a POSITIVE marker first — the door answered
  const capAns = thits.press > hCap.press ? thits.last : null;
  const pageCap = await ev(`({ cold: window.__cold, presses: window.__presses })`);
  ok(sawCap && c0Cap >= 30 && !!capAns && capAns.ok === true && !!capAns.restart && capAns.restart.affected.length === 1 && capAns.restart.affected[0].serverId === SIDT
    && J(pageCap.cold) === J([{ sid: SIDT, poolId: PT, mode: 'terminal' }]) && J(pageCap.presses) === J([true]) && typeof toastCap === 'string' && goneCap && settledCap
    && hourOf(Q) === c0Cap && thits.press === hCap.press + 1 && !!itemT() && sessionsT.has(SIDT),
    '§P3 AT THE CAP (Member Q\'s hour full) a person\'s «Move now» GOES — the owner\'s A: ONE press reached the hub, answered ok; its ONE restart ran on this page (t1, terminal); the hour count did not move; the notice stays until the pass sees it moved', { capAns, pageCap, c0Cap, c1: hourOf(Q) });
  sessT._heldRestartAskedAt = 0;   // the world for what follows: this accepted press's in-flight stamp lifted (as after §P2b)

  console.log('§P4 a PHONE (382×580, touch) — the confirm on a phone page');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 382, height: 580, deviceScaleFactor: 2.75, mobile: true });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  const tapEl = async (expr, what) => {   // a finger through THE still door (scripts/scratch.mjs stillPresser, touch)
    await ev(`(() => { const el = (${expr}); if (el) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); return !!el; })()`);
    if (!(await press('JS:' + expr, { touch: true }))) throw new Error('not tapped: ' + what + ' ' + J(press.last && { verdict: press.last.verdict, landed: press.last.landed, under: press.last.look && press.last.look.under }));
  };
  const hPh = { ...thits };
  const drawnPh = await openT('en', 'ca30', '#ut-flat');
  await tapEl(ROW_MOVE('#ut-flat'), 'Move now… (phone)');
  const sawPh = await waitFor(`!!document.querySelector('#pool-terminal-move-dialog .pool-terminal-move-confirm')`);
  const cPh = await ev(`(() => { const d = ${DLG_T}; if (!d) return null; const r = d.getBoundingClientRect();
    const onTop = (e) => { if (!e) return false; e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); const q = e.getBoundingClientRect(); const h = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.width > 0 && q.left >= 0 && q.right <= innerWidth + 0.5 && !!h && (h === e || e.contains(h)); };
    return { vw: innerWidth, vh: innerHeight, left: r.left, right: r.right, lines: [...d.querySelectorAll('.pool-terminal-move-line')].map((e) => e.textContent), go: onTop(d.querySelector('.pool-terminal-move-confirm')), cancel: onTop(d.querySelector('.btn-cancel')) }; })()`);
  await shot('ca30-confirm-phone.png');
  ok(!!drawnPh && sawPh && !!cPh && cPh.vw === 382 && cPh.left >= 0 && cPh.right <= cPh.vw + 0.5 && J(cPh.lines) === J(wantEn) && cPh.go === true && cPh.cancel === true && thits.plan === hPh.plan + 1,
    '§P4 a PHONE (382×580, touch): the notice\'s «Move now…» tapped opens the confirm inside the screen\'s width, its lines whole, «Move now» and «Cancel» each on top where it is drawn', cPh);
  await tapEl(`document.querySelector('#pool-terminal-move-dialog .btn-cancel')`, 'Cancel (phone)');
  await waitFor(`!document.getElementById('pool-terminal-move-dialog')`);
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: false });
  await cdp('Emulation.setEmulatedMedia', { features: [] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });

  console.log('§P5 RED COPY of pool-terminal-move.js — «It stops billing» said whatever the target bills; on a target that bills paid overage too');
  overageTurnsT = true;   // 主开发 r9719 (c): the owner's overage setting ON for this leg only — with it off the plan refuses a paying target by name (overage-in-use, Close only) and neither the control nor its red copy draws a money line
  fs.writeFileSync(path.join(cacheT, Q + '.json'), readingT(true));   // Q bills paid overage too now (its raw reading: overage IN USE)
  const planBoth = engT.terminalMovePlan(KEYT);
  await openT('en');
  await pressMove('#user-todos-popup', 'Move now… (Q bills too)');
  const cBoth = await confirmT();
  await cancelT('Cancel (Q bills too)');
  ok(!!planBoth && planBoth.ok === true && planBoth.toPays === 'overage' && planBoth.toBillsOverage === true && !!cBoth && cBoth.go === 'Move now' && !cBoth.lines.some((x) => /stops billing/.test(x)) && cBoth.lines.includes('Member Q bills paid overage too: its turns go on billing paid overage there.'),
    '§P5 the control: on a target that bills paid overage too the REAL confirm never says «stops billing» — it says Member Q bills paid overage too', { planBoth, cBoth });
  await openT('en', 'ca30-red');
  await pressMove('#user-todos-popup', 'Move now… (red copy)');
  const redT = await ev(`({ plant: globalThis.__plantStopsBilling || 0, lines: [...document.querySelectorAll('#pool-terminal-move-dialog .pool-terminal-move-line')].map((e) => e.textContent) })`);
  await cancelT('Cancel (red copy)');
  fs.writeFileSync(path.join(cacheT, Q + '.json'), readingT(false));   // Q as it was
  overageTurnsT = false;   // the setting as it was
  if (redT.plant !== 1) { skipped++; console.log('  ⊘ SKIP §P5 — the copy\'s line never ran at the confirm (witness ' + J(redT) + '): no red judged'); }
  else ok(redT.lines.includes('It stops billing paid overage on Member D.') && !redT.lines.some((x) => /bills paid overage too/.test(x)), 'RED (witness: the copy\'s line ran at the confirm): on a target that bills paid overage too the copy says «It stops billing paid overage on Member D.» — the legs above read the plan\'s own words, never a fixed sentence', redT);
  console.log('§P6 THE DOORS (主开发 r9719 (e)) — the plan\'s GET and the press\'s POST: a caller that is not a person, and another site, refused by name; none reaches the engine');
  const h6T = { ...thits };
  const SIGNINS = { agent: ['vs', 'st_'].join('') + 'z'.repeat(24), job: ['jb', 't_'].join('') + 'z'.repeat(24), automation: ['vs', 'ak_'].join('') + 'z'.repeat(43) };   // the three kinds that are not a person (routes/vault.js isAnyBearer), built at run time
  const PLAN_AT = '/api/accounts/pool-terminal/plan?key=' + encodeURIComponent(KEYT), MOVE_AT = '/api/accounts/pool-terminal/move';
  const doorAsks = await ev(`(async () => { const S = ${J(SIGNINS)}, plan = ${J(PLAN_AT)}, move = ${J(MOVE_AT)}, body = ${J({ key: KEYT, expectTo: Q })};
    const one = async (at, init) => { const r = await fetch(at, init); let b = null; try { b = await r.json(); } catch { } return { status: r.status, code: (b && b.code) || null }; };
    const post = (h, extra) => one(move, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify({ ...body, ...(extra || {}) }) });
    const out = {};
    for (const k of Object.keys(S)) { out['get-' + k] = await one(plan, { headers: { Authorization: 'Bearer ' + S[k] } }); out['read-' + k] = await one(${J('/api/accounts/pool-terminal/plan/read')}, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S[k] }, body: JSON.stringify({ key: body.key }) }); out['post-' + k] = await post({ Authorization: 'Bearer ' + S[k] }); }
    out['get-query-token'] = await one(plan + '&token=' + S.agent, {}); out['post-body-token'] = await post({}, { token: S.agent });
    return out; })()`);
  const fromElsewhere = (method, at, body) => race(new Promise((res) => {   // ANOTHER SITE: a browser that says the request comes from elsewhere (its Origin and Sec-Fetch-Site), no sign-in carried
    const rq = http.request(ORIGIN + at, { method, headers: { Origin: 'https://elsewhere.example', 'Sec-Fetch-Site': 'cross-site', ...(body ? { 'Content-Type': 'application/json' } : {}) } }, (r) => { let d = ''; r.setEncoding('utf8'); r.on('data', (c) => { d += c; }); r.on('end', () => { let b = null; try { b = JSON.parse(d); } catch { } res({ status: r.statusCode, code: (b && b.code) || null }); }); });
    rq.on('error', (e) => res({ status: 0, code: 'request failed: ' + e.message })); rq.end(body ? J(body) : undefined); }), 10000, 'a request from another site');
  const elsewhere = { get: await fromElsewhere('GET', PLAN_AT), post: await fromElsewhere('POST', MOVE_AT, { key: KEYT, expectTo: Q }) };
  const h6R = { ...thits };
  const refusedAs = (a, code) => !!a && a.status === 403 && a.code === code;
  ok(Object.keys(SIGNINS).every((k) => refusedAs(doorAsks['get-' + k], 'human_only') && refusedAs(doorAsks['read-' + k], 'human_only') && refusedAs(doorAsks['post-' + k], 'human_only')) && refusedAs(doorAsks['get-query-token'], 'human_only') && refusedAs(doorAsks['post-body-token'], 'human_only')
    && refusedAs(elsewhere.get, 'cross_site') && refusedAs(elsewhere.post, 'cross_site') && h6R.plan === h6T.plan && h6R.press === h6T.press,
    '§P6 the plan\'s GET and the press\'s POST, asked with an agent\'s, a job\'s and an automation key\'s sign-in (a Bearer; a token in the query or the body too), are each refused human_only; asked from another site, cross_site — none reached the engine (no plan read, no press)', { doorAsks, elsewhere, hits: thits });
  const ownAsks = await ev(`(async () => { const one = async (at, init) => { const r = await fetch(at, init); let b = null; try { b = await r.json(); } catch { } return { status: r.status, code: (b && b.code) || null }; };
    return { get: await one(${J(PLAN_AT)}, {}), postNoTarget: await one(${J(MOVE_AT)}, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(${J({ key: KEYT })}) }) }; })()`);
  ok(ownAsks.get.status === 200 && ownAsks.postNoTarget.status === 400 && ownAsks.postNoTarget.code === 'bad_args' && thits.plan === h6R.plan + 1 && thits.press === h6R.press,
    '§P6 the control: the page\'s own read reaches the engine (one plan read); the page\'s own POST passes the person verdict and is refused only by its arguments (bad_args: no target named) — the refusals above are the person verdict\'s, not a door that answers nobody', { ownAsks, hits: thits });
  console.log(`    (§P1–§P6 took ${Date.now() - tP} ms)`);
  ok(errors.length === 0, 'no page exceptions', errors);
} catch (e) { ok(false, 'the run: ' + String((e && e.stack) || e).slice(0, 600)); }
finally {
  try { sock && sock.close(); } catch { }
  try { sock2 && sock2.close(); } catch { }
  try { NOTICE_WS && NOTICE_WS.close(); } catch { }
  try { chrome && chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.close(); } catch { }
  try { am.close(); } catch { }
  try { todosT.stop(); } catch { }
  try { amT.close(); } catch { }
  await sleep(200);
  console.log(PNG ? 'PNGs: ' + PNG : 'PNGs: not kept (set PIN_ALL_PNG_DIR to keep them)');
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log('Chrome: ' + version + (skipped ? ' · ' + skipped + ' skipped (named above)' : ''));
report();
