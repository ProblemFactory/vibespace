#!/usr/bin/env node
// test-history-search-chrome — E5 UNIT 1, COMMIT 3: THE CHAT's SEARCH IN A LONG CONVERSATION, IN A REAL PAGE, WITH PICTURES (lane bl-chat-c;
// 主开发 r9267's last line: «its heavy suite with pictures of the search (en, zh) and of a result landing on its card deep in a long
// conversation»). A THROWAWAY server in a git worktree (the tree's src/ and public/, its own bundle through scripts/client-bundle.mjs, a scratch HOME) and a headless
// chrome over raw CDP — test-mayrun-chrome's skeleton (scripts/hub-boot.mjs, scripts/cdp-page-target.mjs startChrome, scripts/suite-watchdog.mjs).
// PLANT, said: ONE made-up claude conversation of about 38 MiB (scripts/lib/history-search-plant.mjs; its fast twin, scripts/test-history-search.mjs
// ⑯, judges the same file's shape without a browser), written under the hub's scratch HOME before it starts. Everything after is the product's:
// the page opens it read-only as a person's View does, the hub reads it, the page searches it through the route's page ask.
//   ① en, 1280×900: the chat's search for the English word — the page's own status says the count («1/N», N the planted cards), the hits
//      newest first (the one landed first is the newest). Picture.
//   ② A click on ▲ from the newest hit goes to the OLDEST: the deep hit, more than 4 MiB in the 300 lines before it (E4's jump read keeps
//      a 4 MiB page from its start, 300 lines above the hit — the hard landing). It lands on ITS card: the card whose data-card-id equals the
//      hit's id (its record part) sits in the chat's viewport, the search's current mark inside it. Picture.
//      THE LANDING IS BY LINE AND AN ID COMPARE (主开发 r9267 (9)): landing by id stands on lane bl-chat-a's E7 step one (lined, not yet
//      taken). A landing the 4 MiB page misses is RED here: the product's to cure, never this suite's to bend.
//   ③ zh: the page in Chinese (the page's language set before a reload, as test-mayrun-chrome sets it): the Chinese phrase found, its cards
//      newest first, every status word the search said Chinese, the box's own words Chinese. Picture.
//   ④ a quote and a backslash inside a call's result, typed as the page draws them (the file's line holds them JSON-escaped: the
//      release's raw pre-filter missed them): found, its one card.
//   ⑤ the map's «not known» is NOT pictured: no product knob plants an unjudged line on a hub run (the line bound and a fold's deadline
//      have in-process seams only), and a real line past the 64 MiB bound would make the file past 100 MiB — judged nothing here; the
//      fast tier judges the map (test-history-search ⑮).
// THE FOLLOW (主开发 r9484: «a picture of the searching-older state and of a not-searched line»):
//   ⑥ «… — searching older…»: the plant's MANY word (60 cards in the old part, past one page's 50 hits) — the page's SECOND page ask is
//      HELD by CDP Fetch at its request (Fetch.enable on the history route's search asks, Fetch.requestPaused), so the state stands while
//      its picture is taken; let go after it, the search ends with every card. Picture.
//   ⑦ «Not searched: …»: ONE page ask answered through Fetch.fulfillRequest — the hub's REAL answer with ONE notSearched span PLANTED
//      here (a line past the bound the hub never met); every word the page says of it is the page's own. Picture.
// Every leg is judged by the DOM: a bounded wait on a named condition, never a sleep; each bound is named after its mechanism (below).
// THE ENDS, in a finally: chrome by its handle (its exit awaited), the hub and everything it started (hub-boot's stop, by identity), the
// planted HOME and chrome's folders removed; the worktree and the root go at exit through hub-boot's own end (through git).
// --shots <dir> (or VS_UI_SHOTS_DIR): history-search-found-en.png, history-search-landing-en.png, history-search-searching-older-en.png,
// history-search-not-searched-en.png, history-search-found-zh.png (1280×900).
// Requires google-chrome (SKIP without). Run: node scripts/test-history-search-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, fixtureSid, realClicker } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a suite's client is built as the product builds its own
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (test-start-scrub-debt's two laws): the browser starts through THE ONE SCRUB, with a temp folder of its own
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { plantHistorySearch } from './lib/history-search-plant.mjs';

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-history-search-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// THE BOUNDS, each named after its mechanism
const BOOT_MS = 120000;     // the throwaway hub answers /api/home (hub.ready's own default)
const APP_MS = 20000;       // the page's app object after a load (test-mayrun-chrome's own)
const PROBE_MS = 130000;    // the view's first cards and its map: the attach converts the 32 MiB resident; the fold's userTurns op runs under its 120 s deadline
const SEARCH_MS = 60000;    // one search's pages: each ask bounded at 10 s by the op (src/transcript-search.js), this file in one or two
const LAND_MS = 30000;      // a landing past the window: E4's jump read (its range cards waited at most half a second an ask, PAGE_WAIT_MS, then E1's slab), the reveal's 750 ms settle
const EXIT_MS = 5000;       // chrome's exit after its kill

const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : J(e)).slice(0, 1200) : ''}`); } return c; };

// ── the root, the hub's scratch HOME and THE PLANT (said above) ──
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('history-search-chrome'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile'), fakeHome = path.join(root, 'home'), CWD = path.join(root, 'work');
const chromeTmp = path.join(root, 'chrome-tmp');   // the browser's own temp folder (B-1279's second law), 0700, removed with the run
fs.mkdirSync(chromeTmp, { recursive: true, mode: 0o700 });
for (const d of [chromeHome, profile, CWD, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
const SID = fixtureSid('e5c3');
// THE REAL HOME (test-fixture-isolation's per-suite census; the rule: test-chat-paging §5): read before the plant, judged at the end
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const { fixtureLitter } = require('../src/fixture-guard.js');
const P = plantHistorySearch(path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${SID}.jsonl`), { sessionId: SID });
const W = P.words;
console.log(`  the plant: ${P.totalLines} records, ${(P.size / 1048576).toFixed(1)} MiB, made up (the deep hit at line ${P.deep.at})`);

// ── the throwaway server in a worktree (the tree's src/ + public/, its own bundle; the copy list ends with server.js: test-fixture-isolation reads a
//    hub-boot suite's server there, as its own control spells it) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });   // the worktree's own client, as the product builds it
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });

let chrome = null, target = null, sock = null, cleaned = false;
const pend = new Map();
const cleanup = () => { if (cleaned) return; cleaned = true; try { sock && sock.close(); } catch { } try { chrome && chrome.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
armWatchdog({ capMs: 420e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });

// ── the page's own reads (installed after each load): the view of the planted conversation, its search, a card by its id ──
const KIT = `window.__hs = {
  view() { const all = window.app && window.app.sessions && typeof window.app.sessions.values === 'function' ? [...window.app.sessions.values()] : [];
    return all.find((v) => v && v._search && v._messageList && typeof v._getSessionIds === 'function' && (v._getSessionIds() || {}).backendSessionId === ${J(SID)}) || null; },
  ready() { const v = this.view(); return !!v && v._gapMinimapActive === true && v._messageList.querySelectorAll('.chat-msg').length > 0; },
  keyOf(id) { const s = String(id == null ? '' : id), i = s.indexOf(':'); return i < 0 ? '' : s.slice(i + 1); },
  open() {
    const cs = this.view()._search, n = cs._searchStatus;
    cs._input.value = ''; cs._clearSearch();   // the close button's own clearing (the bar kept): an earlier search's state never reads as this one's
    window.__hsSaid = [];
    if (window.__hsObs) window.__hsObs.disconnect();
    window.__hsObs = new MutationObserver(() => window.__hsSaid.push(n.textContent));
    window.__hsObs.observe(n, { childList: true, characterData: true, subtree: true });
    cs.open();   // what Ctrl+F does
    return document.activeElement === cs._input;
  },
  done() { const cs = this.view()._search; return !cs._searching && !!cs._pages && !cs._pages.going && /^\\d+\\/\\d+/.test(cs._searchStatus.textContent); },
  state() { const cs = this.view()._search; return { status: cs._searchStatus.textContent, said: (window.__hsSaid || []).slice(), at: cs._searchResultIdx, placeholder: cs._input.placeholder,
    hits: cs._serverSearchResults.map((h) => ({ key: this.keyOf(h.id), line: h.line, index: Number.isFinite(h.index) ? h.index : null })) }; },
  nav(i) { const b = this.view()._search._bar.querySelectorAll('.chat-search-nav')[i]; if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, words: b.textContent }; },
  landed(key) {
    const list = this.view()._messageList;
    const card = [...list.querySelectorAll('[data-card-id], [data-msg-id]')].find((e) => this.keyOf(e.dataset.cardId || e.dataset.msgId) === key) || null;
    if (!card) return { card: false };
    const a = card.getBoundingClientRect(), b = list.getBoundingClientRect();
    const cur = window.CSS && CSS.highlights ? CSS.highlights.get('chat-search-current') : null;
    return { card: true, inView: a.height > 0 && a.bottom > b.top && a.top < b.bottom, marked: !!cur && [...cur].some((x) => card.contains(x.startContainer)), top: Math.round(a.top - b.top), h: Math.round(a.height), vh: Math.round(b.height) };
  },
  drawn() { const v = this.view(), els = [...v._messageList.querySelectorAll('[data-card-id]')], lines = els.map((e) => Number(e.dataset.line)).filter(Number.isFinite);
    return { teleported: !!v._teleported, n: els.length, from: lines.length ? Math.min(...lines) : null, to: lines.length ? Math.max(...lines) : null, first: els.slice(0, 2).map((e) => e.dataset.cardId), last: els.slice(-2).map((e) => e.dataset.cardId) }; },
}; true`;

let shots = [];
try {
  // the browser first, before any leg is judged (the door's law: a browser that never came up on a run that judged nothing is its whole-run word)
  ({ child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
    '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, 'about:blank'], { env: driverEnv(process.env, { roots: [root], home: chromeHome, tmp: chromeTmp, runnerNames: false }), suite: 'test-history-search-chrome' }));
  if (!target) throw new Error('chrome never exposed a CDP page target');
  check('the throwaway hub answered (hub.ready)', await hub.ready({ ms: BOOT_MS }), hub.log().slice(-600));
  const WebSocket = require('ws');
  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
  let seq = 0; const pageErrors = [];
  let onPaused = null;   // ⑥ ⑦: a page ask paused by CDP Fetch (its request held, or its answer replaced)
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Fetch.requestPaused' && onPaused) { try { onPaused(m.params); } catch { } }
    if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch { } }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000);
    pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); });
    sock.send(J({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const RC = realClicker({ evalJs, cdp });   // THE still door (scripts/scratch.mjs): a trusted press, measured, its landing checked
  /** a bounded poll on a named condition (never a sleep judged): true once it holds, false at its bound */
  const waitFor = async (expr, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(200); } try { return !!(await evalJs(expr)); } catch { return false; } };
  const shot = async (name) => { if (!SHOTS) return null; const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); return f; };
  /** a load in `lang` (the page's language stored before it boots), the app's ready awaited, the kit installed */
  const openPage = async (lang) => {
    await evalJs('(window.__hsGone = 1, true)').catch(() => false);   // the page being left: its app never reads as the new one's
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('vibespace.lang', ${J(lang)})}catch{}` });
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const up = await waitFor('!window.__hsGone && !!(window.app && window.app.ready && typeof window.app.viewSession === "function")', APP_MS);
    if (up) await evalJs('Promise.resolve(window.app.ready).then(() => true)');
    if (up) await evalJs(KIT);
    return up;
  };
  /** the planted conversation opened read-only (a person's View), its first cards drawn and its map answered */
  const openView = async () => {
    await evalJs(`(window.__hs.view() || window.app.viewSession(${J(SID)}, ${J(CWD)}, 'History search (planted)'), true)`);
    return waitFor('!!(window.__hs && window.__hs.ready())', PROBE_MS);
  };
  /** the search bar opened as Ctrl+F opens it, the words typed (trusted input), the search's pages waited to their end */
  const search = async (words) => {
    const focused = await evalJs('window.__hs.open()');
    await cdp('Input.insertText', { text: words });
    const done = await waitFor('window.__hs.done()', SEARCH_MS);
    return { focused, done, ...(await evalJs('window.__hs.state()')) };
  };

  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });   // a headless page is never focused: the search box must really hold the focus
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  console.log('① ② en, 1280×900: the search newest first, and a click on the oldest hit');
  const viewEn = (await openPage('en')) && (await openView());
  check(`the page (en) opened the planted conversation read-only, its cards drawn and its map answered (bound ${PROBE_MS / 1000} s: the attach and the fold)`, viewEn === true, await evalJs('(() => { const v = window.__hs && window.__hs.view(); return v ? { map: v._gapMinimapActive, cards: v._messageList.querySelectorAll(".chat-msg").length, failed: v._gapProbeFailed } : { view: false }; })()').catch((e) => String(e)));
  const wantEn = [...P.hits.en].reverse().map((h) => h.key);
  const s1 = await search(W.en);
  const lines1 = s1.hits.map((h) => h.line);
  check(`① «${W.en}»: the page says «${s1.status}» — ${wantEn.length} found, the planted count; newest first (lines ${lines1.join(', ')}), the first landed the newest; its words the page's own (${s1.said.filter(Boolean).map((x) => '«' + x + '»').join(' → ')})`,
    s1.done === true && s1.status === `1/${wantEn.length}` && J(s1.hits.map((h) => h.key)) === J(wantEn) && lines1.every((l, i) => i === 0 || l < lines1[i - 1]) && s1.at === 0 && s1.said.includes('Searching...'), s1);
  await shot('history-search-found-en.png');

  const up = await evalJs('window.__hs.nav(0)');   // ▲ (Previous): the bar's first nav button
  const pressed = !!up && up.w > 0 && (await RC("(window.__hs.view()._search._bar.querySelectorAll('.chat-search-nav')[0])")) === true;   // realClicker's EXPRESSION form: a string that starts with «(»
  const landedOk = await waitFor(`(() => { const x = window.__hs.landed(${J(P.deep.key)}); return x.card && x.inView && x.marked; })()`, LAND_MS);
  const land = await evalJs(`window.__hs.landed(${J(P.deep.key)})`), drawn = await evalJs('window.__hs.drawn()'), s2 = await evalJs('window.__hs.state()');
  await shot('history-search-landing-en.png');
  check(`② a click on ▲ goes to hit ${wantEn.length}/${wantEn.length}, the deep one (line ${P.deep.at}: the 300 lines above it hold more than 4 MiB) — its OWN card (${P.deep.key}) in the chat's viewport, the search's mark inside it (by line and an id compare; E7's landing by id not yet taken)`,
    pressed && s2.at === wantEn.length - 1 && (s2.hits[wantEn.length - 1] || {}).key === P.deep.key && landedOk === true,
    { button: up, at: s2.at, status: s2.status, land, drawn, deep: { line: P.deep.at, key: P.deep.key } });
  if (!landedOk) console.log(`  · ② the jump read drew lines ${drawn.from}–${drawn.to} (${drawn.n} cards${drawn.teleported ? ', the view teleported' : ''}): the deep hit's line ${P.deep.at} ${drawn.to != null && drawn.to < P.deep.at ? 'lies past the page it kept (the 4 MiB page from its start) — the product\'s to cure' : 'is inside what it drew, its card not found by its id'}`);

  console.log('⑥ ⑦ en: the search still paging, and a part not searched (主开发 r9484)');
  const ASKS = '*/api/session-history-gap*search=*';   // the route's page asks only (a jump read carries no search=)
  const wantMany = [...P.hits.many].reverse().map((h) => h.key);
  const held = [];
  onPaused = (p) => { if (/[?&]before=\d+/.test(p.request.url)) held.push(p.requestId); else cdp('Fetch.continueRequest', { requestId: p.requestId }).catch(() => { }); };   // the first page passes; an older page's ask is held
  await cdp('Fetch.enable', { patterns: [{ urlPattern: ASKS, requestStage: 'Request' }] });
  let older = false, s6 = null, heldAt = 0;
  try {
    await evalJs('window.__hs.open()');
    await cdp('Input.insertText', { text: W.many });
    older = await waitFor(`(() => { const cs = window.__hs.view()._search, n = cs._serverSearchResults.length; return !!cs._searching && !!cs._pages && cs._pages.going === true && n > 0 && n < ${wantMany.length} && /— searching older…/.test(cs._searchStatus.textContent); })()`, SEARCH_MS);
    s6 = await evalJs('window.__hs.state()'); heldAt = held.length;
    await shot('history-search-searching-older-en.png');
  } finally {
    for (const id of held.splice(0)) await cdp('Fetch.continueRequest', { requestId: id }).catch(() => { });   // let go: the search goes on to its end
    await cdp('Fetch.disable').catch(() => { }); onPaused = null;
  }
  const done6 = await waitFor('window.__hs.done()', SEARCH_MS), s6end = await evalJs('window.__hs.state()');
  check(`⑥ «${W.many}» (${wantMany.length} cards, past one page): while its second page's ask is held the page says «${s6 && s6.status}» — the first page's ${s6 && s6.hits.length} found, the search still going (pictured); let go, it ends at «${s6end.status}» with every card newest first`,
    older === true && heldAt === 1 && /^\d+\/\d+ for «/.test(s6.status) && s6.hits.length < wantMany.length && J(s6.hits.map((h) => h.key)) === J(wantMany.slice(0, s6.hits.length))
      && done6 === true && s6end.status === `1/${wantMany.length}` && J(s6end.hits.map((h) => h.key)) === J(wantMany), { held: heldAt, s6, end: { status: s6end.status, n: s6end.hits.length } });

  // ⑦ the span is PLANTED (the hub never met such a line here); the page's words about it are the page's own
  const PLANTED = { from: 12, to: 13, why: 'line-bound', bytes: 70 * 1048576 };
  let planted = 0;
  onPaused = (p) => { (async () => {
    const b = await cdp('Fetch.getResponseBody', { requestId: p.requestId });
    let body = b.base64Encoded ? Buffer.from(b.body, 'base64').toString('utf8') : b.body;
    if (!planted && (p.responseStatusCode || 200) === 200) { const j = JSON.parse(body); if (Array.isArray(j.notSearched)) { j.notSearched.push(PLANTED); body = J(j); planted++; } }
    await cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: p.responseStatusCode || 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }], body: Buffer.from(body).toString('base64') });
  })().catch(() => { cdp('Fetch.continueRequest', { requestId: p.requestId }).catch(() => { }); }); };
  await cdp('Fetch.enable', { patterns: [{ urlPattern: ASKS, requestStage: 'Response' }] });
  let s7 = null;
  try { s7 = await search(W.en); await shot('history-search-not-searched-en.png'); } finally { await cdp('Fetch.disable').catch(() => { }); onPaused = null; }
  const NS = 'Not searched: lines 13–13 (too long to read)';
  check(`⑦ «${W.en}» with ONE span planted in the hub's real answer (line 13, past the bound — planted, the page's words its own): the page says «${s7.status}» — the count and «${NS}» beside it`,
    planted === 1 && s7.done === true && s7.status === `1/${wantEn.length} · ${NS}` && J(s7.hits.map((h) => h.key)) === J(wantEn), { planted, s7 });

  console.log('③ ④ zh: the page in Chinese');
  const viewZh = (await openPage('zh')) && (await openView());
  check('the page (zh) reloaded in Chinese and opened the planted conversation again, its map answered', viewZh === true);
  const wantZh = [...P.hits.zh].reverse().map((h) => h.key);
  const s3 = await search(W.zh);
  const latin = (x) => /[A-Za-z]/.test(String(x));
  check(`③ 中文: «${W.zh}» found — ${wantZh.length} cards newest first («${s3.status}»); every status word the search said Chinese (${s3.said.filter(Boolean).map((x) => '«' + x + '»').join(' → ')}), the box «${s3.placeholder}»`,
    s3.done === true && s3.status === `1/${wantZh.length}` && J(s3.hits.map((h) => h.key)) === J(wantZh) && s3.said.some((x) => /[一-鿿]/.test(x)) && !s3.said.some(latin) && !latin(s3.placeholder), s3);
  await shot('history-search-found-zh.png');
  const s4 = await search(W.tool);
  check(`④ a quote and a backslash inside a call's result, typed as drawn («${W.tool}»): found, its one card («${s4.status}»)`,
    s4.done === true && s4.status === '1/1' && s4.hits.length === 1 && s4.hits[0].key === P.hits.tool[0].key, s4);

  console.log("  · ⑤ the map's «not known»: no unjudged line is planted (no product knob sets the line bound or a fold's deadline on a hub run; a line past the 64 MiB bound would make the file past 100 MiB) — judged nothing here; test-history-search ⑮ judges the map");
  if (SHOTS) check(`the pictures are written: ${SHOTS}`, shots.length === 5 && shots.every((f) => fs.existsSync(f) && fs.statSync(f).size > 1000), shots);
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + ((e && e.stack) || e));
} finally {
  // THE ENDS: chrome by its handle, its exit awaited (bound EXIT_MS); the hub and everything it started, by identity; the folders removed
  try { sock && sock.close(); } catch { }
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const gone = new Promise((r) => chrome.once('exit', () => r(true)));
    try { chrome.kill('SIGKILL'); } catch { }
    if (!(await Promise.race([gone, sleep(EXIT_MS).then(() => false)]))) console.log(`  · chrome (pid ${chrome.pid}) had not exited ${EXIT_MS / 1000} s after its kill — hub-boot's end at exit reads it again`);
  }
  try { const st = hub.stop(); if (st && st.left && st.left.length) console.log(`  · the hub's stop left ${st.left.length}: ${J(st.left).slice(0, 300)}`); } catch (e) { console.log(`  · the hub's stop: ${(e && e.message) || e}`); }
  for (const d of [fakeHome, profile, chromeHome, chromeTmp, CWD]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
  cleaned = true;
}
{   // THE REAL HOME IS UNTOUCHED: the hub ran under its own scratch HOME, so the real ~/.claude/projects gained no fixture entry
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, lit.offenders.slice(0, 3));
}
if (failed) { try { const L = hub.log().split('\n').filter((l) => /search|gap|history|transcript/i.test(l)); console.error(`the hub's log: ${L.length} lines on the search and the history (the last 20)\n${L.slice(-20).map((l) => '    ' + l.slice(0, 300)).join('\n')}`); } catch { } }
if (SHOTS) console.log(`\nshots: ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
