#!/usr/bin/env node
// test-agy-pool-pages-chrome — B-4373 unit C (lane bl-accounts, 主开发 r7362 (b), r7403): THE ANTIGRAVITY POOL's PAGES, PICTURED BY THE
// UNIT's OWN SUITE. A scratch hub (scripts/hub-boot.mjs startHub: its own tree, data folder and HOME) holding Google accounts in pairs,
// each pair a pool («Team» the first), planted by THE PLANT (scripts/agy-pool-plant.mjs — the same recipe its fast twin,
// test-manage-agents ⑦, walks in-process). The door reads an account once a minute (cli-usage-door PACE_MS, a person's press too): a
// scene whose readings differ from those already read reads them on a pair the door has not read — the scenes are separated by WHICH
// accounts the door has read, never by a wait (主开发 r7868 / r7871: on a fast machine the scenes are less than a minute apart).
// Each scene's readings reach the hub through the product's OWN door: the fake agy (scripts/fixtures/antigravity-agy, AGY_STUB_USAGE =
// file:<the scene's envelope>) answers `-p /usage`, and a person's press on the page (POST /api/accounts/home-subscription/:id/usage —
// the ⋯ Re-check road) reads it. No vendor, no real login, no turn. Headless Chrome over CDP; English and Chinese; 1280 px and a 390 px phone.
//   ① THE LINE AFTER A CREATE, its five variants, each by a real create on the pool through the page's own road (app.createSession, the
//      New Session form's): unread (nothing read yet) · read (Gemini 70 % / 40 % left) · tightest (no model named) · lifted-unread (a reset
//      that passed) · all-at-limit (both spent: the first to lift) — the toast says it in the page's words
//   ② the conversation's Session Properties › Billing: «This run» says «{login} — Team → {member}», the same line under it; the «Pool»
//      row selects Team, «Stay on this account» beside it
//   ③ the chips: the title chip «Team → Personal Ultra» (and «Team C → Work C» for the all-at-limit conversation, on its own pair's
//      pool); the status bar's billing pill is the PHONE's (the app feeds it there alone): ⑧ reads it in «⚙ Conversation settings»
//   ④ the roster: Manage agents › Antigravity CLI — «+ Add pooled account…», the pool's row (what it does — never «no target» — and each
//      member's reading in its cell)
//   ⑤ «Members & placement…»: the members alone (no placement radio, no keys section, no per-member move) but for the ONE row
//      B-4373 step 2 adds («When a conversation reaches its limit», «Ask me first» chosen), «All Google accounts» off
//      and «Team»'s pair ticked
//   ⑥ the New Session form: the pool's option «Team — the account with the most room»
//   then Chinese at 1280 (④ ⑤ ⑥ ② ③) and the phone in Chinese and English (② ③).
// A SKIP by name while Antigravity's caps say no pool (src/backend-caps.js — the unit's last commit turns it on). PNGs only into
// $VS_UI_SHOTS_DIR — THE SHOTS FLAG (r7403 (1)): the kit's `tb gate … --heavy-own test-agy-pool-pages-chrome --shots` hands it, a folder
// of the run's own carried back (主开发 r7094); one PNG per scene, language and width.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, withoutVendorKeys } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r10109): THE ONE SCRUB of the Chrome this suite starts
import { armWatchdog } from './suite-watchdog.mjs';
import { mintRoot, startHub } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c): the tree and the home live in its root
import { startChrome } from './cdp-page-target.mjs';   // THE CHROME DOOR (test-architecture §47h): the launch and its wait in one
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!require(path.join(repo, 'src/backend-caps.js')).capsOf('antigravity').pool) { console.log('⊘ SKIP: Antigravity\'s caps say no pool (src/backend-caps.js) — there is no pool page to picture'); process.exit(0); }
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('⊘ SKIP: no chrome for the client'); process.exit(0); }
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const PL = await import(pathToFileURL(path.join(repo, 'scripts/agy-pool-plant.mjs')).href);
const WW = await import(pathToFileURL(path.join(repo, 'src/lib/account-wall-words.js')).href);
const ZH = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
const tOf = (dict) => (k, p) => { let s = (dict && Object.prototype.hasOwnProperty.call(dict, k) && dict[k]) || k; if (p) s = s.replace(/\{(\w+)\}/g, (m, x) => (p[x] !== undefined ? String(p[x]) : m)); return s; };
const tEn = tOf(null), tZh = tOf(ZH);
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new Error('check(name, cond): the name comes first'); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 250) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const SHOTS = process.env.VS_UI_SHOTS_DIR || null;   // THE SHOTS FLAG (the kit's own name, remote/heavy-run.sh)
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const root = mintRoot('agy-pool-pages');   // at exit the helper ends the hub and everything rooted here, removes the worktree, then the root
const wt = path.join(root, 't');
const fakeHome = path.join(root, 'home');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);
const { fixtureLitter } = require(path.join(repo, 'src/fixture-guard.js'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const T0 = Date.now();
const tPlus = () => `(t+${Math.round((Date.now() - T0) / 1000)} s)`;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const DATA = path.join(wt, 'data');
// THE PLANT (named, the product's own AccountManager), under the HOME the hub runs with — for the plant alone: hub-boot refuses a root
// that holds the process's own HOME, so the suite's HOME is put back before the hub starts
const HOME0 = process.env.HOME;
process.env.HOME = fakeHome;
const { am: plantAm, ids } = await PL.plantAccounts(DATA);
try { plantAm.close(); } catch { }   // its writes are on disk (persisted); from here the hub's own AccountManager is the one writer of that folder
process.env.HOME = HOME0;
const nameOf = (key, pair = 0) => PL.memberName(key, pair);   // member `key`'s account in pair `pair` (PL.PAIRS)

// the stand-in CLIs: the fake agy (its usage answer = the scene's envelope file) and a claude that only answers its version
const FAKE_BIN = path.join(fakeHome, 'fake-bin'); fs.mkdirSync(FAKE_BIN, { recursive: true });
const AGY = path.join(FAKE_BIN, 'agy');
fs.writeFileSync(AGY, `#!${process.execPath}\nrequire(${JSON.stringify(path.join(repo, 'scripts/fixtures/antigravity-agy'))});\n`, { mode: 0o755 });
const CLAUDE = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(CLAUDE, `#!${process.execPath}\nif (process.argv.includes('--version')) { console.log('2.1.300 (Claude Code) stand-in'); process.exit(0); }\nprocess.exit(1);\n`, { mode: 0o755 });
const ENVELOPE = path.join(fakeHome, 'usage-envelope.json');
// 主开发 r10031 R7: THE STAND-IN's OWN LOG (scripts/fixtures/antigravity-agy appends every argv to $AGY_STUB_LOG) — a usage ask is a run whose
// argv says «/usage»: counted around each create, it must not move (the pick reads the readings the hub already holds)
const AGY_LOG = path.join(fakeHome, 'agy-runs.ndjson');
const usageAsks = () => { let n = 0; try { for (const l of fs.readFileSync(AGY_LOG, 'utf8').split('\n')) { if (!l) continue; try { const o = JSON.parse(l); if (Array.isArray(o.argv) && o.argv.includes('/usage')) n++; } catch { } } } catch { } return n; };
fs.writeFileSync(ENVELOPE, JSON.stringify(PL.envelope({}, Date.now())));
const CWD = path.join(fakeHome, 'work', 'pool'); fs.mkdirSync(CWD, { recursive: true });

const baseEnv = { ...process.env }; delete baseEnv.DISPLAY; delete baseEnv.WAYLAND_DISPLAY; delete baseEnv.DBUS_SESSION_BUS_ADDRESS; delete baseEnv.ANTHROPIC_API_KEY;
const srvEnv = { ...baseEnv, ...VNC_ENV, HOME: fakeHome, XDG_RUNTIME_DIR: RUNTIME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', CLAUDE_CMD: CLAUDE, ANTIGRAVITY_CMD: AGY, AGY_STUB_USAGE: 'file:' + ENVELOPE, AGY_STUB_LOG: AGY_LOG, PATH: FAKE_BIN + ':' + (process.env.PATH || '') };
const hub = startHub({ root, tree: wt, port: PORT, env: { ...srvEnv, HOME: fakeHome }, log: 'agy-pool-hub' });   // the HOME named in startHub's own env (test-fixture-isolation)
// 主开发 r10109 (B-1279's form, as lane bl-tests-a's browser slice starts its Chrome): THE CHROME THROUGH THE ONE SCRUB — keeper-record-ends
// driverEnv over the vendor-key scrub: the run's root, its own TMPDIR and runtime folder, the session names dropped; its HOME under the run's root
const RUN_TMP = path.join(root, 'tmp'), RUN_XDG = path.join(root, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
// B-f2f0 (主开发 r10156): the runner's own names (VIBESPACE_ / AGENT_BROWSER_) dropped BEFORE driverEnv, as test-browser-profiles-ui does —
// one scrub form, not two
const chromeEnv = driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')))), { roots: [root], tmp: RUN_TMP, xdg: RUN_XDG, home: path.join(root, 'chrome-home') });
const { child: client } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1280,860', `--user-data-dir=${scratch('agy-pool-client')}`, 'about:blank'], { env: chromeEnv, wait: 'browser', suite: 'test-agy-pool-pages-chrome' });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { client.kill('SIGKILL'); } catch { }
  try { hub.stop(); } catch { }   // the root itself (tree, home, worktree) goes with the helper's own exit hook
};
process.on('exit', cleanup);
const CDP_WAITING = new Map();
const WD = armWatchdog({ exit: (code) => { cleanup(); process.exit(code); }, pending: () => [...CDP_WAITING.values()].map((w) => `CDP ${w.method} (${((Date.now() - w.at) / 1000).toFixed(1)} s)`) });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

try {
  const up = await until(async () => { if (hub.child.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check(`the scratch hub answers, the plant in its data folder (${PL.PAIRS.length} pairs of Google accounts signed in, each its pool — «Team» the first)`, up === 'up', hub.log().slice(-600));
  if (up !== 'up') throw new Error('no server');
  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map(); const pageErrors = [];
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); });
  const CDP_MS = 60000;
  const send = (method, params = {}, sessionId) => new Promise((r, rej) => { const id = ++seq; const t = setTimeout(() => { pend.delete(id); CDP_WAITING.delete(id); rej(new Error(`the debugging door: ${method} got no answer in ${CDP_MS / 1000} s ${tPlus()}`)); }, CDP_MS); CDP_WAITING.set(id, { method, at: Date.now() }); pend.set(id, (m) => { clearTimeout(t); CDP_WAITING.delete(id); r(m); }); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const TOASTS = `(() => { window.__toasts = []; new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) if (n.nodeType === 1 && /global-toast/.test(n.className || '')) window.__toasts.push(n); }).observe(document, { childList: true, subtree: true }); window.__toastTexts = () => window.__toasts.map((n) => ((n.querySelector('.global-toast-body') || n).textContent || '').replace(/\\s+/g, ' ').trim()); })()`;
  async function newPage(w, h, mobile, lang) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); localStorage.setItem('vibespace.agentsTab', 'accounts'); } catch {}` });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: TOASTS });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : null; };
    const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.sidebar) && !document.getElementById('loading-screen')"), 60000, 300);
    return { S, ev, ready, lang, mobile };
  }
  const shot = async (pg, f) => { if (!SHOTS) return null; const r = await pg.S('Page.captureScreenshot', { format: 'png' }); if (!r.result) return null; fs.mkdirSync(SHOTS, { recursive: true }); const out = path.join(SHOTS, f); fs.writeFileSync(out, Buffer.from(r.result.data, 'base64')); return out; };
  const shots = [];
  const keep = (p) => { if (p) shots.push(path.basename(p)); };

  // a scene's readings, through the product's door: the envelope file the fake agy answers, then a person's press on the page per member
  const readScene = async (pg, sc) => {
    const out = {};
    if (sc.readBy) return out;   // these readings stand: the scene `readBy` read them on this pair (the door would refuse a second read inside its minute)
    for (const m of PL.MEMBERS) {
      const spec = sc.readings && sc.readings[m.key];
      if (!spec) continue;
      fs.writeFileSync(ENVELOPE, JSON.stringify(PL.envelope(spec, Date.now())));
      out[m.key] = await pg.ev(`fetch('/api/accounts/home-subscription/' + encodeURIComponent(${JSON.stringify(ids.pairs[sc.pair][m.key])}) + '/usage', { method: 'POST' }).then((r) => r.json()).catch((e) => ({ error: String(e) }))`);
    }
    return out;
  };
  // a create on the pool through the page's own road; → the new conversation's server id
  const createOn = async (pg, name, model, poolId = ids.pool) => {
    const before = await pg.ev(`[...app.sessions.values()].filter((v) => v && v._messageList).map((v) => v.sessionId)`);
    await pg.ev(`(document.querySelectorAll('.global-toast').forEach((n) => n.remove()), window.__toasts && (window.__toasts.length = 0), app.createSession(${JSON.stringify({ cwd: CWD, name, mode: 'chat', backend: 'antigravity', accountId: poolId, ...(model ? { model } : {}) })}), true)`);
    return until(() => pg.ev(`(() => { const b = ${JSON.stringify(before)}; const v = [...app.sessions.values()].find((x) => x && x._messageList && !b.includes(x.sessionId)); return v ? v.sessionId : null; })()`), 30000, 250);
  };
  const lineToast = (pg) => until(() => pg.ev(`(window.__toastTexts ? window.__toastTexts() : []).find((s) => /^(Started on|Every account of)|^从 |的每个账号/.test(s)) || null`), 20000, 200);
  // the sentence a toast must say — THE REAL words function (account-wall-words boundPickWords) over the page's dictionary, its age and
  // its clock left free (they move with the run): the dictionary's template with those two words as wildcards
  const wantLine = (sc, t, { member, pool = PL.POOL_NAME } = {}) => {
    const fake = { basis: sc.want.basis, pct: sc.want.pct, readAt: Date.now(), group: sc.model ? PL.GEMINI : null, liftsAt: Math.floor(Date.now() / 1000) + 1800 };
    const tt = (k, p) => t(k, p ? { ...p, ...('age' in p ? { age: '\u0001' } : {}), ...('time' in p ? { time: '\u0002' } : {}) } : p);
    return WW.boundPickWords(fake, { t: tt, member, pool, now: Date.now() });
  };
  const lineRe = (sc, t, member, pool = PL.PAIRS[sc.pair].pool) => new RegExp('^' + wantLine(sc, t, { member, pool }).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\u0001\u0002]/g, '.+?') + '$');

  // ── the desktop page, English ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const D = await newPage(1280, 860, false, 'en');
  check('the page is up (1280 px, English)', !!D.ready);
  WD.section?.('① the line after a create');
  console.log('① THE LINE AFTER A CREATE — five variants, each a real create on the pool (the New Session form\'s road)');
  const convs = {};
  for (const sc of PL.SCENES) {
    const asks0 = usageAsks();
    const r = await readScene(D, sc);
    const asks1 = usageAsks();
    const readOk = Object.values(r).every((x) => x && x.ok === true);
    if (sc.readings && !sc.readBy) check(`«${sc.key}»: the readings reached the hub through the product's door (a person's press on ${PL.PAIRS[sc.pair].pool}'s two, the fake agy's envelope)`, readOk, r);
    const okReads = Object.values(r).filter((x) => x && x.ok === true).length;
    if (okReads) check(`«${sc.key}»: CONTROL (R7) — the stand-in's log counts the door's reads: each person's press that read is one usage ask (${okReads} read, ${asks1 - asks0} asked)`, asks1 - asks0 === okReads, { asks0, asks1, okReads });
    const sid = await createOn(D, 'pool-' + sc.key, sc.model, ids.pairs[sc.pair].pool);
    convs[sc.key] = sid;
    const toast = sid ? await lineToast(D) : null;
    check(`«${sc.key}»: the create asked the stand-in for NO usage reading (R7: the pick reads the readings the hub holds) — asks ${asks1} before, ${usageAsks()} after the line`, usageAsks() === asks1, { before: asks1, after: usageAsks() });
    const member = nameOf(sc.want.member, sc.pair), pool = PL.PAIRS[sc.pair].pool;
    check(`«${sc.key}»: the create on ${pool} starts on ${member} and the toast says it — «${toast || '(none)'}»`, !!sid && !!toast && lineRe(sc, tEn, member).test(toast), { sid, toast, want: wantLine(sc, tEn, { member, pool }) });
    keep(await shot(D, `line-${sc.key}-en-1280.png`));
  }

  WD.section?.('② Session Properties › Billing');
  console.log('② SESSION PROPERTIES › BILLING — «This run», the line under it, the «Pool» row');
  // Session Properties opens on the SIDEBAR's row of the conversation (app.openSessionProps(row) — the road every card and menu takes; a
  // bare server id is no row key): a conversation created a moment ago reaches the sidebar's list at its next poll, so the open is
  // asked until its row is there
  const billing = (pg, sid) => pg.ev(`(async () => {
    let opened = false;
    for (let i = 0; i < 80; i++) {
      if (!opened) { const row = (app.sidebar._allSessions || []).find((x) => x && x.webuiId === ${JSON.stringify(sid)}); if (row) { app.openSessionProps(row); opened = true; } }
      const roots = [...document.querySelectorAll('.session-props')];
      const r = roots[roots.length - 1];
      const rows = r ? [...r.querySelectorAll('.session-detail-row')] : [];
      const at = rows.findIndex((x) => /^(This run|本次运行)$/.test(((x.querySelector('.session-detail-label') || {}).textContent || '').trim()));
      if (at >= 0) {
        const txt = (x) => (x ? x.textContent.replace(/\\s+/g, ' ').trim() : null);
        const pool = rows.find((x) => /^(Pool|池)$/.test(((x.querySelector('.session-detail-label') || {}).textContent || '').trim()));
        const sel = pool ? pool.querySelector('select') : null;
        rows[at].scrollIntoView({ block: 'center' });
        return { run: txt(rows[at]), next: txt(rows[at + 1]), pool: sel ? { value: sel.value, options: [...sel.options].map((o) => o.textContent) } : null };
      }
      await new Promise((x) => setTimeout(x, 150));
    }
    return null;
  })()`);
  {
    const asksBil = usageAsks();
    const b = await billing(D, convs.read);
    const member = nameOf('P');
    check('② opening Billing (This run, the line, the Pool row) asked the stand-in for NO usage reading (R7, 主开发 r10091 (3))', usageAsks() === asksBil, { before: asksBil, after: usageAsks() });
    check('«This run» says the pool and the account it is bound to — «… Team → Personal Ultra»', !!b && !!b.run && b.run.includes('Team → ' + member), b);
    check('…the line after the create stands under it (a phone has no hover, r7362 (2))', !!b && lineRe(PL.SCENES[1], tEn, member).test(String(b.next || '').trim()), b && b.next);
    check('the «Pool» row selects Team, «Stay on this account» beside it', !!b && !!b.pool && b.pool.value === ids.pool && b.pool.options.join('|') === PL.POOL_NAME + '|Stay on this account', b && b.pool);
    keep(await shot(D, 'props-billing-en-1280.png'));
  }

  WD.section?.('③ the chips');
  console.log('③ THE CHIPS — the title chips say «pool → member»');
  const chips = (pg) => pg.ev(`(() => ({ titles: [...document.querySelectorAll('.win-auth-badge')].map((e) => ((e.querySelector('.wab-name') || {}).textContent || '') + ((e.querySelector('.wab-pool-tgt') || {}).textContent || '')),
    pills: [...app.sessions.values()].filter((v) => v && v._statusBar && v._statusBar.element).map((v) => v._statusBar.element.textContent.replace(/\\s+/g, ' ')) }))()`);
  {
    const atLimit = PL.PAIRS[2].pool + ' → ' + nameOf('W', 2);   // the all-at-limit conversation, on its own pair's pool
    const c = await until(async () => { const x = await chips(D); return x && x.titles.includes('Team → Personal Ultra') && x.titles.includes(atLimit) ? x : null; }, 15000);
    check(`a title chip says «Team → Personal Ultra», the all-at-limit conversation's «${atLimit}»`, !!c, c || await chips(D));
    // the status bar's billing pill is the PHONE's (app feeds it there alone — chat-status-bar «only rendered when fed»): read in ⑧
    keep(await shot(D, 'chips-en-1280.png'));
  }

  // 主开发 r10031 (the round's must): EVERY pool row's ⋯ (the only door to Members & placement…, Rename, Remove) and each member's reading
  // sit inside the roster at its default width. RED: a copy of each row laid out as unit C's first cut (the members' cell on the row's
  // line beside its actions, names that never shrink), measured beside it in the same list — the measure must catch it
  const poolFit = (pg, width = 0) => pg.ev(`(async () => {
    // 主开发 r10091 (2): a width > 0 narrows each roster list (its own container) to that width — the rung under 172 px moves the star
    // and the ⋯ to line 2 — measures there, then puts the list back
    const width = ${Number(width) || 0}, kept = [];
    for (let i = 0; i < 50 && document.querySelectorAll('.acct-key-row[data-pooled="1"]').length < 3; i++) await new Promise((x) => setTimeout(x, 100));
    const fits = (row) => {
      const rr = row.getBoundingClientRect(), list = row.closest('.acct-list') || row.parentElement, box = list.getBoundingClientRect();
      const right = Math.min(rr.right, box.right), m = row.querySelector('.acct-menu'), mr = m && m.getBoundingClientRect();
      const menuIn = !!mr && mr.width > 0 && mr.right <= right + 0.5 && mr.left >= rr.left - 0.5;
      const cells = [...row.querySelectorAll('.acct-pool-mem-use .acct-usage-cell')];
      const cellsIn = cells.length > 0 && cells.every((c) => { const b = c.getBoundingClientRect(); return b.width > 0 && b.right <= right + 0.5 && c.scrollWidth <= c.clientWidth + 1; });
      return { name: ((row.querySelector('.acct-key-name') || {}).textContent || '').trim(), menuIn, cellsIn, menuRight: mr ? Math.round(mr.right) : null, right: Math.round(right) };
    };
    const rows = [...document.querySelectorAll('.acct-key-row[data-pooled="1"]')];
    if (width) { for (const l of new Set(rows.map((r) => r.closest('.acct-list')).filter(Boolean))) { kept.push([l, l.style.width, l.style.maxWidth]); l.style.width = width + 'px'; l.style.maxWidth = width + 'px'; } await new Promise((x) => requestAnimationFrame(() => requestAnimationFrame(x))); }
    const rung = rows.length ? (() => { const n = rows[0].querySelector('.acct-key-name'), m = rows[0].querySelector('.acct-menu'); const nr = n && n.getBoundingClientRect(), mr = m && m.getBoundingClientRect(); return { listWidth: Math.round((rows[0].closest('.acct-list') || rows[0]).getBoundingClientRect().width), menuBelowName: !!(nr && mr && mr.top >= nr.bottom - 1) }; })() : null;
    const now = rows.map(fits);
    if (!document.getElementById('vs-red-first-cut')) { const st = document.createElement('style'); st.id = 'vs-red-first-cut'; st.textContent = '.vs-red-first-cut .acct-usage-cell.acct-pool-usage { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; } .vs-red-first-cut .acct-pool-mem-use { display: flex; align-items: center; gap: 6px; min-width: auto; } .vs-red-first-cut .acct-pool-mem-name { white-space: nowrap; overflow: visible; text-overflow: clip; flex: none; min-width: auto; }'; document.head.appendChild(st); }
    const red = rows.map((row) => {
      const c = row.cloneNode(true); c.classList.add('vs-red-first-cut'); c.removeAttribute('data-id');
      const mem = c.querySelector('.acct-pool-members'), act = c.querySelector('.acct-key-actions');
      if (mem && act) { const cell = document.createElement('span'); cell.className = 'acct-usage-cell acct-pool-usage'; while (mem.firstChild) cell.appendChild(mem.firstChild); mem.remove(); c.insertBefore(cell, act); }
      row.parentElement.appendChild(c); const f = fits(c); c.remove(); return f;
    });
    for (const [l, w0, m0] of kept) { l.style.width = w0; l.style.maxWidth = m0; }
    return { rows: now, red, rung };
  })()`);
  WD.section?.('④ the roster');
  console.log('④ THE ROSTER — Manage agents › Antigravity CLI: the add control, the pool\'s row');
  const roster = (pg) => pg.ev(`(async () => {
    app._showAgentsDialog();
    for (let i = 0; i < 100; i++) {
      const row = document.querySelector('.acct-key-row[data-pooled="1"][data-id=${JSON.stringify(JSON.stringify(ids.pool)).slice(1, -1)}]');
      // the row, and its members' usage cells FILLED (the page fills them from its own read of the usage after the dialog opens): the
      // FACT waited for — the evaluator returned at the row alone and read the cells empty on a fast machine (the box, f01026478)
      const filled = row && [...row.querySelectorAll('.acct-pool-mem-use .acct-usage-cell')].every((c) => !!c.innerHTML);
      if (row && (filled || i === 99)) {
        row.scrollIntoView({ block: 'center' });
        const head = row.closest('.ob-backend') && row.closest('.ob-backend').querySelector('.acct-roster-head');
        return { text: row.textContent.replace(/\\s+/g, ' ').trim(), cells: [...row.querySelectorAll('.acct-pool-mem-use')].map((u) => ({ name: (u.querySelector('.acct-pool-mem-name') || {}).textContent, key: (u.querySelector('.acct-usage-cell') || { dataset: {} }).dataset.usageKey, drawn: !!(u.querySelector('.acct-usage-cell') || {}).innerHTML })),
          buttons: head ? [...head.querySelectorAll('button')].map((b) => b.textContent.trim()) : [] };
      }
      await new Promise((x) => setTimeout(x, 200));
    }
    return null;
  })()`);
  {
    const asksRo = usageAsks();
    const ro = await roster(D);
    check('④ opening the roster (its rows, its members\' readings filled) asked the stand-in for NO usage reading (R7, 主开发 r10091 (3))', usageAsks() === asksRo, { before: asksRo, after: usageAsks() });
    check('the roster draws «+ Add pooled account…» beside «+ Add Google account…»', !!ro && ro.buttons.includes('+ Add pooled account…') && ro.buttons.some((s) => /Add Google account/.test(s)), ro && ro.buttons);
    check('the pool\'s row says what it does — «starts each conversation on the account with the most room» — never «no target»', !!ro && ro.text.includes('starts each conversation on the account with the most room') && !/no target/.test(ro.text), ro && ro.text);
    check('…its usage cell lists each member by name, each its own cell (the member\'s key), both read', !!ro && ro.cells.length === 2 && ro.cells.map((x) => x.name).join('|') === nameOf('P') + '|' + nameOf('W') && ro.cells.every((x, i) => x.key === ids[PL.MEMBERS[i].key] && x.drawn), ro && ro.cells);
    const fiten = await poolFit(D);
    check('en: every pool row keeps its ⋯ and each member\'s reading inside the roster at 1280 (r10031: the members under the name line)', !!fiten && fiten.rows.length >= 3 && fiten.rows.every((x) => x.menuIn && x.cellsIn), fiten && fiten.rows);
    check('en: RED (r10031) — the same rows laid out as unit C\'s first cut lose a ⋯ or a reading past the roster\'s edge: the measure catches it', !!fiten && fiten.red.some((x) => !x.menuIn || !x.cellsIn), fiten && fiten.red);
    keep(await shot(D, 'roster-en-1280.png'));
    const fitNarrow = await poolFit(D, 160);
    check('en, the roster narrowed to 160 px (主开发 r10091 (2): the rung under 172 px, where the star and the ⋯ move to line 2): every pool row keeps its ⋯ and each member\'s reading inside the roster', !!fitNarrow && !!fitNarrow.rung && fitNarrow.rung.menuBelowName && fitNarrow.rows.length >= 3 && fitNarrow.rows.every((x) => x.menuIn && x.cellsIn), fitNarrow);
  }

  WD.section?.('⑤ Members & placement…');
  console.log('⑤ «MEMBERS & PLACEMENT…» — the members alone');
  const members = (pg) => pg.ev(`(async () => {
    const a = (app._accounts && app._accounts.accounts || []).find((x) => x.id === ${JSON.stringify(ids.pool)});
    app._poolMembersDialog(${JSON.stringify(ids.pool)}, a, () => {});
    for (let i = 0; i < 80; i++) {
      const list = [...document.querySelectorAll('.pool-mem-list')].pop();   // the dialog's OWN list: its title's id («…-title») shares the dialog's prefix
      const d = list && (list.closest('[id^="pool-members-dialog"]') || list.parentElement);
      // B-4373 step 2 (r13915): the ONE row a member-bound pool's dialog adds (src/lib/manage-agents.js boundMoveRowHtml) is drawn in the
      // house's section / radio row classes — it is read on its own, and the placement radio / keys section are the others
      if (d) return { radio: !!d.querySelector('.pool-place-row:not(.pool-bound-switch)'), keys: !!d.querySelector('.pool-fb-section:not(.pool-bound-section)'),
        bound: { n: d.querySelectorAll('.pool-bound-section').length, head: ((d.querySelector('.pool-bound-section .pool-fb-head') || {}).textContent || '').trim(), ask: !!(d.querySelector('.pool-bound-switch input[value="ask"]') || {}).checked }, all: ((d.querySelector('.pool-mem-all b') || {}).textContent || '').trim(),
        allOn: !!(d.querySelector('#pool-mem-all') || {}).checked, checked: [...d.querySelectorAll('.pool-mem-cb:checked')].map((x) => x.dataset.id),
        rows: [...d.querySelectorAll('.pool-prio-row')].map((r) => ({ id: r.dataset.id, text: r.textContent.replace(/\\s+/g, ' ').trim() })), menus: d.querySelectorAll('.pool-prio-menu').length, head: ((d.querySelector('.usage-note') || {}).textContent || '').trim() };
      await new Promise((x) => setTimeout(x, 150));
    }
    return null;
  })()`);
  const closeMembers = (pg) => pg.ev(`(() => { const l = [...document.querySelectorAll('.pool-mem-list')].pop(); const d = l && l.closest('[id^="pool-members-dialog"]'); const x = d && (d.querySelector('.dialog-close') || (d.parentElement && d.parentElement.querySelector('.dialog-close'))); if (x) x.click(); return !!x; })()`);
  {
    const asksMem = usageAsks();
    const m = await members(D);
    check('⑤ opening a pool\'s «Members & placement…» asked the stand-in for NO usage reading (R7, 主开发 r10091 (3))', usageAsks() === asksMem, { before: asksMem, after: usageAsks() });
    check('no placement radio, no keys section, no per-member ⋯ (gather / pin) — the members alone, and the ONE row B-4373 step 2 adds: «When a conversation reaches its limit», «Ask me first» chosen (the default)', !!m && !m.radio && !m.keys && m.menus === 0 && m.bound.n === 1 && m.bound.head === 'When a conversation reaches its limit' && m.bound.ask, m);
    const two = [ids.P, ids.W];   // «Team» lists its own pair (the plant's PAIRS): «All Google accounts» off, its two ticked, each signed in
    check('«All Google accounts» (off: «Team» lists its pair) and both members ticked, each signed in («logged in»)', !!m && m.all === 'All Google accounts' && !m.allOn && m.checked.slice().sort().join() === two.slice().sort().join() && two.every((id) => m.rows.some((r) => r.id === id && /logged in/.test(r.text))), m);
    check('…its head says how the pool behaves (r7362 (a))', !!m && m.head === 'A new conversation starts on whichever of your Google accounts has the most room; each conversation stays on the account it started on until it reaches a limit there.', m && m.head);
    keep(await shot(D, 'members-en-1280.png'));
    await closeMembers(D);
  }

  WD.section?.('⑥ the New Session form');
  console.log('⑥ THE NEW SESSION FORM — the pool\'s option');
  const form = (pg) => pg.ev(`(async () => {
    app.showNewSessionDialog({ cwd: ${JSON.stringify(CWD)}, backend: 'antigravity' });
    for (let i = 0; i < 80; i++) {
      const sel = document.getElementById('input-account');
      const o = sel ? [...sel.options].find((x) => x.value === ${JSON.stringify(ids.pool)}) : null;
      if (o) { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); sel.scrollIntoView({ block: 'center' }); return { text: o.textContent, chosen: sel.value }; }
      await new Promise((x) => setTimeout(x, 150));
    }
    return null;
  })()`);
  const closeForm = (pg) => pg.ev(`((document.querySelector('#dialog-new-session .btn-cancel') || { click() {} }).click(), true)`);
  {
    const f = await form(D);
    check('the account field offers «Team — the account with the most room» (Create picks the member)', !!f && f.text === 'Team — the account with the most room' && f.chosen === ids.pool, f);
    keep(await shot(D, 'form-en-1280.png'));
    await closeForm(D);
  }

  // ── Chinese at 1280, and the phone (390) in Chinese and English ────────────────────────────────────────────────────────────────────
  WD.section?.('the Chinese page');
  console.log('⑦ CHINESE AT 1280 — the roster, the members, the form, Billing and the chips in the page\'s words');
  const Z = await newPage(1280, 860, false, 'zh');
  check('the page is up (1280 px, Chinese)', !!Z.ready);
  {
    const ro = await roster(Z);
    check('zh: the pool\'s row says what it does in Chinese', !!ro && ro.text.includes(tZh('starts each conversation on the account with the most room')) && ro.buttons.includes('+ ' + tZh('Add pooled account…')), ro);
    const fitzh = await poolFit(Z);
    check('zh: every pool row keeps its ⋯ and each member\'s reading inside the roster at 1280 (r10031: the members under the name line)', !!fitzh && fitzh.rows.length >= 3 && fitzh.rows.every((x) => x.menuIn && x.cellsIn), fitzh && fitzh.rows);
    check('zh: RED (r10031) — the same rows laid out as unit C\'s first cut lose a ⋯ or a reading past the roster\'s edge: the measure catches it', !!fitzh && fitzh.red.some((x) => !x.menuIn || !x.cellsIn), fitzh && fitzh.red);
    keep(await shot(Z, 'roster-zh-1280.png'));
    const m = await members(Z);
    check('zh: «所有 Google 账号», the members alone and the one row at a limit in Chinese', !!m && m.all === tZh('All {login} accounts', { login: tZh('Google') }) && !m.radio && !m.keys && m.menus === 0 && m.bound.n === 1 && m.bound.head === tZh('When a conversation reaches its limit') && m.bound.head !== 'When a conversation reaches its limit' && m.bound.ask, m);
    keep(await shot(Z, 'members-zh-1280.png'));
    await closeMembers(Z);
    const f = await form(Z);
    check('zh: the form\'s option in Chinese', !!f && f.text === tZh('{pool} — the account with the most room', { pool: PL.POOL_NAME }), f);
    keep(await shot(Z, 'form-zh-1280.png'));
    await closeForm(Z);
    await Z.ev(`(app.attachSession(${JSON.stringify(convs.read)}, 'pool-read', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }), true)`);
    const b = await billing(Z, convs.read);
    check('zh: Billing › 本次运行 says the pool and the member, the line under it in Chinese', !!b && String(b.run).includes('Team → ' + nameOf('P')) && lineRe(PL.SCENES[1], tZh, nameOf('P')).test(String(b.next || '').trim()), b);
    keep(await shot(Z, 'props-billing-zh-1280.png'));
  }
  {
    WD.section?.('the Japanese roster');
    console.log('⑦b THE JAPANESE ROSTER AT 1280 — the fit measured in a third language (主开发 r10091 (2))');
    const J = await newPage(1280, 860, false, 'ja');
    check('the page is up (1280 px, Japanese)', !!J.ready);
    const roj = await roster(J);
    const fitja = await poolFit(J);
    check('ja: every pool row keeps its ⋯ and each member\'s reading inside the roster at 1280 (r10091 (2): measured in Japanese)', !!roj && !!fitja && fitja.rows.length >= 3 && fitja.rows.every((x) => x.menuIn && x.cellsIn), fitja && fitja.rows);
    keep(await shot(J, 'roster-ja-1280.png'));
  }
  for (const lang of ['zh', 'en']) {
    WD.section?.('the phone ' + lang);
    console.log(`⑧ THE PHONE (390 px, ${lang}) — Billing, the chip and the billing pill, where a phone has no hover`);
    const M = await newPage(390, 844, true, lang);
    check(`the phone page is up (${lang})`, !!M.ready);
    await M.ev(`(app.attachSession(${JSON.stringify(convs.read)}, 'pool-read', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }), true)`);
    const c = await until(async () => { const x = await chips(M); return x && (x.titles.includes('Team → Personal Ultra') || x.pills.some((s) => s.includes('Team → Personal Ultra'))) ? x : null; }, 15000);
    check(`phone ${lang}: the conversation's chip names «Team → Personal Ultra»`, !!c, await chips(M));
    keep(await shot(M, `chips-${lang}-390.png`));
    // THE STATUS BAR's BILLING PILL, the phone's (lane phone-chip B-e5ff): the «Who pays» row of «⚙ Conversation settings», the door pressed
    const pill = await until(() => M.ev(`(() => { document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove());
      const v = [...app.sessions.values()].find((x) => x && x.sessionId === ${JSON.stringify(convs.read)} && x._statusBar && x._statusBar.element);
      const door = v && v._statusBar.element.querySelector('.chat-status-settings'); if (!door) return null; door.click();
      const val = document.querySelector('.chat-status-dropdown .chat-status-settings-row[data-row="billing"] .chat-status-settings-value');
      return val ? val.textContent.replace(/\\s*›$/, '').trim() : null; })()`), 15000);
    check(`phone ${lang}: «Conversation settings» › the billing row says «⣿ Team → ${nameOf('P')}»`, !!pill && pill.includes('⣿ Team → ' + nameOf('P')), pill);
    keep(await shot(M, `pill-${lang}-390.png`));
    await M.ev(`(document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()), true)`);
    const b = await billing(M, convs.read);
    const t = lang === 'zh' ? tZh : tEn;
    check(`phone ${lang}: Billing says the pool and the member, the line after the create under it`, !!b && String(b.run).includes('Team → ' + nameOf('P')) && lineRe(PL.SCENES[1], t, nameOf('P')).test(String(b.next || '').trim()), b);
    keep(await shot(M, `props-billing-${lang}-390.png`));
  }
  // 主开发 r10091 (4): AN OPEN PROPERTIES WINDOW FOLLOWS ITS OWN POOL CHANGE — the LAST scene (it moves «pool-read» out of its pool, and every
  // read of that conversation's Billing comes before it): the route broadcasts the conversations, the window repaints on
  // the broadcast: «This run» stops naming the pool and the line after the create goes with it (the pick belongs to the pool it was made in)
  {
    const b0 = await billing(D, convs.read);
    const moved = await D.ev(`(async () => {
      const last = () => { const r = [...document.querySelectorAll('.session-props')].pop(); return r ? [...r.querySelectorAll('.session-detail-row')] : []; };
      const runOf = () => { const rows = last(), at = rows.findIndex((x) => /^This run$/.test(((x.querySelector('.session-detail-label') || {}).textContent || '').trim())); return at < 0 ? null : { run: rows[at].textContent.replace(/\\s+/g, ' ').trim(), next: rows[at + 1] ? rows[at + 1].textContent.replace(/\\s+/g, ' ').trim() : null }; };
      const before = runOf();
      const poolRow = last().find((x) => /^Pool$/.test(((x.querySelector('.session-detail-label') || {}).textContent || '').trim()));
      const sel = poolRow && poolRow.querySelector('select');
      if (!sel) return { before, after: null, why: 'no Pool select' };
      sel.value = ''; sel.dispatchEvent(new Event('change', { bubbles: true }));
      for (let i = 0; i < 60; i++) { await new Promise((x) => setTimeout(x, 150)); const now = runOf(); if (now && before && now.run !== before.run) return { before, after: now }; }
      return { before, after: runOf(), why: 'no repaint in 9 s' };
    })()`);
    check('r10091 (4): the open Properties window repaints after its own Pool change worked — «This run» no longer names the pool («Stay on this account»), and the line after the create goes with it', !!b0 && !!moved && !!moved.before && /Team →/.test(moved.before.run) && !!moved.after && !/→/.test(moved.after.run) && !/^(Started on|Every account of)/.test(String(moved.after.next || '')), { b0, moved });
  }
  check('no page threw', pageErrors.length === 0, pageErrors.slice(0, 3));
  if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + (e && e.stack || e));
} finally {
  if (failed) console.error(hub.log().slice(-2500));
  cleanup();
}
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
}
console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
