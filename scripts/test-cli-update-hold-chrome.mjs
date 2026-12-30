#!/usr/bin/env node
// AN «UPDATE» THAT WOULD LEAVE A POOL WITH NO ACCOUNT ASKS FIRST, IN THE TREE'S OWN CONFIRM DIALOG — WITH A REAL CHROME (B-27e2,
// 主开发 r8274, the owner's word «A»: an update of claude holds every account that stands on the long-lived-token file while the
// new build is checked; where that would leave a pool with none, the door's FIRST answer starts nothing and the page asks).
// HEAVY: a plain copy of this checkout (its bundle built through scripts/client-bundle.mjs, the product's own esbuild options)
// inside ONE root minted by THE suites' one hub boot (scripts/hub-boot.mjs mintRoot), booted there through startHub as a scratch
// hub whose SHELL is a scratch login shell (an sh script honouring -c; its PATH = a fake-bin dir + /usr/bin:/bin — never this
// machine's own shell). The fake-bin
// dir holds a stand-in `claude` that answers --version «2.1.335 (Claude Code)» (any other run is logged) and a stand-in
// `codex`, so Manage agents' Claude Code row is INSTALLED on this machine — the one condition of its «Update» button.
// THE DOOR'S ANSWER IS THE BROWSER'S (CDP Fetch on */api/cli-update, the Request stage): a POST with no confirmHold is
// fulfilled {ok:false, code:'would-empty-pool', held: Token A + Token B, emptied: Work pool, aboutMs 271000}; a POST with
// confirmHold:true {ok:true, started:true} (recorded); a GET goes through to the hub. The hub is never asked to update anything.
// Headless Chrome (started through the browser door, scripts/cdp-page-target.mjs startChrome) over raw CDP, four scenes —
// en / zh × desktop 1280×800 / phone 390×844 (mobile, scale 2, touch):
//   ① Manage agents (app._showAgentsFor — the road of the cli-missing dialog's «Open Manage agents») ⇒ a REAL press of the
//     Claude Code row's «Update» through THE still door (scratch.mjs stillPresser: only a target that holds still at its own
//     point, its landing checked — the mouse; a touch tap on the phone) ⇒ the dialog: «Update Claude Code now?»,
//     its one message line («about 5 minutes»), the two held accounts listed, the tail naming «Work pool», «Update anyway»
//     beside the shell's own Cancel; every text of it inside the viewport; ONE POST so far; its picture (its page brought to
//     the front first)
//   ② zh desktop: Cancel ⇒ the button reads «更新» again and nothing more is sent · en phone: «Update anyway» ⇒ the second
//     POST carries confirmHold:true and the page shows its «is updating» toast · the hub's own door ran nothing
//   ③ CONTROL (red): a second scratch hub from a copy whose page has its would-empty-pool branch cut (ONE exact anchor of
//     src/lib/manage-agents.js), en desktop: the same press opens NO dialog — the page words the answer as a refusal toast
// Every wait is on a fact, bounded by a count of asks; no verdict reads the clock. Each hub ends through the boot helper (hub.stop:
// the hub and everything it started, by identity — the first one alone, since the browser's HOME lies in the same root); the
// browser by its own handle, its HOME in the minted root (hub-boot.mjs rule nine). The helper removes the root, every scratch
// folder in it, at the exit.
// PNGs: the kit's shots folder $VS_UI_SHOTS_DIR/hold-{en,zh}-{desktop,phone}.png (unset: a scratch folder, printed, removed at the end)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, vncEnv, anchored, stillPresser, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE suites' one hub boot (test-architecture §57c)
import { buildClientBundle } from './client-bundle.mjs';   // a tree copy's bundle, built as the product builds its own (test-ci-gate §2q)
import { startChrome } from './cdp-page-target.mjs';
import { checker, gateOf } from './lib/check.mjs';
import { standInsOnly } from './lib/standin-reach.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-cli-update-hold-chrome'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
const { ok, report } = checker();
const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait on a FACT, bounded by a COUNT of asks (never a verdict on the clock): the first truthy answer, else null */
const until = async (fn, polls = 150, everyMs = 200) => { for (let i = 0; i < polls; i++) { let v = null; try { v = await fn(); } catch { v = null; } if (v) return v; if (i < polls - 1) await sleep(everyMs); } return null; };
const [PORT, PORT_RED, CDP_PORT] = await freePorts(3);
const VNC_ENV = await vncEnv();
// ONE root, minted by the boot helper before anything of the suite exists (hub-boot.mjs rule 1): the trees, the hubs' HOMEs, the
// fake-bin, the browser's profile and HOME all lie in it — the helper ends what carries its HOMEs and removes it at the exit
const ROOT = mintRoot('cli-update-hold');
const mkHome = (dir) => { for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(dir, d), { recursive: true }); return dir; };
const home = mkHome(path.join(ROOT, 'home')), homeRed = mkHome(path.join(ROOT, 'home-red'));
const chromeHome = path.join(ROOT, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine: the suite's own browser carries a HOME in the root
const PNG_KEPT = process.env.VS_UI_SHOTS_DIR || '';   // the kit's --shots (and the box row) hand VS_UI_SHOTS_DIR
const PNG_DIR = PNG_KEPT || path.join(ROOT, 'png');

// ── THE MACHINE: the person's login shell finds a stand-in claude (and a codex) in fake-bin ──
const BIN = path.join(ROOT, 'fake-bin');
fs.mkdirSync(BIN, { recursive: true });
const MARK = path.join(ROOT, 'ran.log');   // every run of the stand-in claude other than --version, its arguments a line
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\n[ "$1" = --version ] && { echo "2.1.335 (Claude Code)"; exit 0; }\necho "$*" >> '${MARK}'\nexit 0\n`, { mode: 0o755 });
fs.writeFileSync(path.join(BIN, 'codex'), '#!/bin/sh\n[ "$1" = --version ] && echo "codex-cli 0.99.0"\nexit 0\n', { mode: 0o755 });
const LOGIN_SH = path.join(ROOT, 'login-shell');
fs.writeFileSync(LOGIN_SH, `#!/bin/sh\necho "scratch rc banner"\nPATH='${BIN}':/usr/bin:/bin; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });

// ── THE TREES (in the root): a plain copy of this checkout (its bundle built here), and the red's copy (its page's branch cut) ──
const wt = path.join(ROOT, 'tree'), wtRed = path.join(ROOT, 'tree-red');
// node by itself: its own folder may hold a real claude or codex, npm lays programs beside it
const NODE_BIN = path.join(ROOT, 'node-bin'); fs.mkdirSync(NODE_BIN); fs.symlinkSync(process.execPath, path.join(NODE_BIN, 'node'));
const hubPath = (tree) => [BIN, path.join(tree, 'data/bin'), NODE_BIN, '/usr/bin', '/bin'].join(':');
// the hub's env starts from the helper's strippedEnv (hub-boot.mjs rule 8) + the per-run singleton-Desktop names (vncEnv — §57);
// startHub adds the PORT
const srvEnv = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN_SH, PATH: hubPath(wt), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CLAUDE_CMD', 'CODEX_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete srvEnv[k];
const redEnv = { ...srvEnv, HOME: homeRed, PATH: hubPath(wtRed) };
// no real claude or codex is in reach of either hub or of the login shell (r19540): asked before anything is started
standInsOnly({ names: ['claude', 'codex'], searchPath: [srvEnv.PATH, redEnv.PATH, `${BIN}:/usr/bin:/bin`], roots: [ROOT] });
function buildTree(dir, edit = null) {
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(dir, f), { recursive: true });
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(dir, 'node_modules'));
  fs.writeFileSync(path.join(dir, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
  if (edit) edit(dir);
  buildClientBundle({ repo, root: dir, outFile: path.join(dir, 'public/bundle.js') });   // package.json's own client options, through the one helper
}
// the red control's ONE edit: the page's would-empty-pool branch is never taken (the answer falls to the refusal toast)
const RED_ANCHOR = "if (r && r.code === 'would-empty-pool') {";

// ── THE PROCESSES: each hub through the boot helper (hub.stop — the hub and everything it started, by identity; never a group or
// a pattern), the browser by its OWN handle ──
const alive = (c) => !!c && c.exitCode === null && !c.signalCode;
/** `sig` by the handle, a counted wait for its exit, then SIGKILL by the handle → how it ended */
async function endByHandle(c, sig = 'SIGTERM') {
  if (!alive(c)) return 'already gone';
  try { c.kill(sig); } catch { }
  for (let i = 0; i < 40 && alive(c); i++) await sleep(250);
  if (!alive(c)) return sig;
  try { c.kill('SIGKILL'); } catch { }
  for (let i = 0; i < 20 && alive(c); i++) await sleep(250);
  return alive(c) ? 'still alive after SIGKILL' : 'SIGKILL';
}
/** a hub ended through the boot helper → what its end said (how many it signalled; anything left, by pid and why; a refusal by
 *  its words — said, never thrown out of the suite's finally, so the report still prints) */
const stopSaid = (h, opts = {}) => { let r = null; try { r = h.stop(opts) || {}; } catch (e) { return `its end refused: ${String((e && e.message) || e).slice(0, 300)}`; } const left = r.left || []; return `${(r.signalled || []).length} signalled${left.length ? `; left: ${left.map((x) => `${x.pid} (${x.why})`).join(', ')}` : ''}`; };
let chrome = null;
// at the exit the helper's end runs first (registered at the mint): each hub, everything carrying a HOME of the root (the browser by
// rule nine), then the root with every folder in it; the browser's kill by its handle after it is a no-op by then. No signal line of
// the suite's own (rule 3): the helper armed SIGTERM / SIGINT / SIGHUP at the mint, each ending in this same exit
process.on('exit', () => { if (chrome && alive(chrome.child)) { try { chrome.child.kill('SIGKILL'); } catch { } } });

// ── THE BROWSER'S ANSWER at the update door ──
const HOLD_ANSWER = { ok: false, code: 'would-empty-pool', held: [{ id: 'acct-0000000000a1', name: 'Token A' }, { id: 'acct-0000000000a2', name: 'Token B' }], emptied: [{ id: 'pool-000000000001', name: 'Work pool' }], aboutMs: 271000 };
const WORDS = {
  en: { upd: 'Update', updating: 'Updating…', title: 'Update Claude Code now?', about: 'about 5 minutes',
    message: 'While the new version of Claude Code is checked, for about 5 minutes, these accounts take no new conversation and no conversation moved from another account:',
    tail: 'In the pool Work pool, conversations that would move to another account wait until then.', confirm: 'Update anyway', cancel: 'Cancel',
    started: 'Claude Code is updating — the result shows here when it ends.', refused: 'could not be asked' },
  zh: { upd: '更新', updating: '正在更新…', title: '现在更新 Claude Code？', about: '约 5 分钟',
    message: '检查新版本 Claude Code 期间（约 5 分钟），这些账号不接新对话，也不接从其他账号转来的对话：',
    tail: '在账号池 Work pool 中，要换到其他账号的对话会等到那时。', confirm: '仍然更新', cancel: '取消',
    started: 'Claude Code 正在更新——结束后结果会显示在这里。', refused: null },
};

// ── THE PAGE'S READINGS ──
// what the page showed: every toast's words and every decision dialog's title (an overlay with no id), from its first node on
const SPY = `(() => { window.__toasts = []; window.__dialogs = []; const seen = new WeakSet();
  new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) { if (n.nodeType !== 1) continue;
    for (const el of n.matches('.global-toast') ? [n] : n.querySelectorAll('.global-toast')) { if (seen.has(el)) continue; seen.add(el); const b = el.querySelector('.global-toast-body'); window.__toasts.push((b || el).textContent || ''); }
    for (const o of n.matches('.dialog-overlay') ? [n] : n.querySelectorAll('.dialog-overlay')) { if (seen.has(o) || o.id) continue; seen.add(o); const h = o.querySelector('.dialog-header h3'); window.__dialogs.push(h ? h.textContent : ''); } } })
    .observe(document, { childList: true, subtree: true }); })();`;
const OPEN_AGENTS = "(() => { if (typeof app._showAgentsFor === 'function') app._showAgentsFor(null); else app._showAgentsDialog(); return true; })()";
const CLAUDE_ROW = `[...document.querySelectorAll('.agents-machine-sec[data-host=""] .ob-backend')].find((r) => { const b = r.querySelector(':scope > .ob-backend-id > b'); return !!b && b.textContent === 'Claude Code' && r.getClientRects().length > 0; })`;
// the row's «Update» — or, folded on a phone, the row's «…» that offers it
const UPD_FIND = (upd) => `() => { const row = ${CLAUDE_ROW}; if (!row) return null; const btn = [...row.querySelectorAll(':scope > .agent-actions > button')].find((x) => x.textContent === ${J(upd)}); if (!btn || btn.disabled) return null; return btn.classList.contains('bar-folded') ? row.querySelector(':scope > .agent-actions > .row-more') : btn; }`;
const MENU_ITEM = (label) => `() => [...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === ${J(label)}) || null`;
const ROWS_SEEN = `[...document.querySelectorAll('.ob-backend')].slice(0, 8).map((r) => ((r.querySelector('b') || {}).textContent || '?') + ': ' + [...r.querySelectorAll(':scope > .agent-actions > button')].map((b) => b.textContent + (b.disabled ? ' (off)' : '') + (b.classList.contains('bar-folded') ? ' (folded)' : '')).join(' · '))`;
// the hold's dialog: the tree's confirm (a decision overlay — no id) with a list in its body and its confirm button
const HOLD_EL = `[...document.querySelectorAll('.dialog-overlay:not([id])')].reverse().find((o) => !!o.querySelector('.dialog-footer .btn-create') && !!o.querySelector('.dialog-body > ul.dialog-list'))`;
const HOLD_READ = `(() => { const o = ${HOLD_EL}; if (!o) return null; const d = o.querySelector('.dialog') || o; const body = d.querySelector('.dialog-body');
  return { title: (d.querySelector('.dialog-header h3') || {}).textContent || '', ps: [...body.querySelectorAll(':scope > p')].map((p) => p.textContent),
    items: [...body.querySelectorAll(':scope > ul.dialog-list > li')].map((li) => li.textContent),
    ok: (d.querySelector('.dialog-footer .btn-create') || {}).textContent || '', cancel: (d.querySelector('.dialog-footer .btn-cancel') || {}).textContent || '' }; })()`;
const HOLD_SETTLED = `(() => { const o = ${HOLD_EL}; return !!o && o.getAnimations({ subtree: true }).every((a) => a.playState !== 'running'); })()`;
// every line box of every text of the dialog, against the viewport; the dialog's own sideways scroll
const FITS = `(() => { const o = ${HOLD_EL}; if (!o) return null; const d = o.querySelector('.dialog') || o; const W = innerWidth, H = innerHeight, out = []; let n = 0;
  const tw = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (!t.textContent.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(t);
    for (const r of rg.getClientRects()) { n++; if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) out.push({ text: t.textContent.slice(0, 40), left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) }); } }
  const dr = d.getBoundingClientRect(); return { W, H, rects: n, out, dlg: { left: Math.round(dr.left), right: Math.round(dr.right), scrollW: d.scrollWidth, clientW: d.clientWidth } }; })()`;
// a press target: scrolled into view, its centre, and that centre's hit test lands on it (else null)
const AIM = (find) => `(() => { const el = (${find})(); if (!el) return null; el.scrollIntoView({ block: 'center', inline: 'nearest' }); const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null;
  const x = r.left + r.width / 2, y = r.top + r.height / 2, at = document.elementFromPoint(x, y); if (!at || (at !== el && !el.contains(at))) return null;
  return { x, y, more: el.classList.contains('row-more'), text: (el.textContent || '').trim() }; })()`;

// ── THE CDP LINK ──
let cdp = null, seq = 0;
const pend = new Map(), pages = new Map();
const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); try { cdp.send(J({ id, method, params, ...(sessionId ? { sessionId } : {}) })); } catch (e) { pend.delete(id); r({ error: { message: String((e && e.message) || e) } }); } });
const bodyOf = (req) => (typeof req.postData === 'string' ? req.postData : (req.postDataEntries || []).map((e) => Buffer.from(e.bytes || '', 'base64').toString('utf8')).join(''));
/** a paused request of a page: a POST is answered HERE (the hold, or started for a confirmHold) and recorded; anything else goes on */
async function paused(sessionId, p) {
  const pg = pages.get(sessionId), req = (p && p.request) || {};
  const S = (m, q) => send(m, q, sessionId);
  try {
    if (!pg || req.method !== 'POST') { if (pg) pg.gets++; await S('Fetch.continueRequest', { requestId: p.requestId }); return; }
    let body = null; try { body = JSON.parse(bodyOf(req)); } catch { body = null; }
    const confirmHold = !!body && body.confirmHold === true;
    pg.posts.push({ backend: body ? body.backend : null, confirmHold, keys: body ? Object.keys(body) : null });
    const answer = confirmHold ? { ok: true, started: true, since: Date.now() } : HOLD_ANSWER;
    const r = await S('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }], body: Buffer.from(J(answer)).toString('base64') });
    if (r && r.error) pg.errs.push(r.error);
  } catch (e) { if (pg) pg.errs.push(String((e && e.message) || e)); }
}
/** a page of its own (a target, a flat session): its size, its touch, the Fetch pattern, the pre-sets, then the hub's page */
async function newPage({ lang, phone, port }) {
  const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const targetId = tg.result.targetId;
  const a = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = a.result.sessionId;
  const S = (m, q) => send(m, q, s);
  const pg = { lang, phone, posts: [], gets: 0, errs: [], lastErr: null, S };
  pages.set(s, pg);
  await S('Page.enable'); await S('Runtime.enable');
  await S('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  if (phone) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await S('Fetch.enable', { patterns: [{ urlPattern: '*/api/cli-update', requestStage: 'Request' }] });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
  await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
  await S('Page.navigate', { url: `http://127.0.0.1:${port}/` });
  pg.ev = async (expr) => {
    const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.error || (r.result && r.result.exceptionDetails)) { pg.lastErr = J(r.error || r.result.exceptionDetails).slice(0, 400); return null; }
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  pg.press = stillPresser({ evalJs: pg.ev, cdp: S });   // THE still door (B-8b8c, test-still-press ⑤), on this page's own session
  pg.ready = await until(() => pg.ev("!!(window.app && typeof app._showAgentsDialog === 'function') && !document.getElementById('loading-screen')"), 300, 200);
  pg.close = async () => { pages.delete(s); await send('Target.closeTarget', { targetId }); };
  return pg;
}
/** a REAL press through THE still door (scratch.mjs stillPresser): only on a target that holds still at its own point, then where
 *  it landed is checked (the pointerdown and the click on it) — the mouse; a touch tap on the phone → pressed? (a miss is said) */
async function pressAt(pg, find, tag, what) {
  const pressed = await pg.press(`JS:(${find})()`, { touch: !!pg.phone, timeoutMs: 5000 });
  ok(pressed, `${tag}: «${what}» pressed through the still door — it held still and the press landed on it${pg.phone ? ' (a touch tap)' : ''}`, pressed ? undefined : pg.press.last);
  return pressed;
}
/** the target, once it stands still (the same hit-testable centre on two asks in a row) */
async function aimAt(pg, find, polls = 400) {
  let last = null;
  return until(async () => { const a = await pg.ev(AIM(find)); const same = !!a && !!last && Math.abs(a.x - last.x) < 1 && Math.abs(a.y - last.y) < 1 && a.more === last.more; last = a; return same ? a : null; }, polls, 150);
}
/** Manage agents' Claude Code row: its «Update» pressed (through the row's «…» where a phone folded it) → pressed? */
async function pressUpdate(pg, W, tag) {
  const aim = await aimAt(pg, UPD_FIND(W.upd));
  ok(!!aim, `${tag}: Manage agents shows the Claude Code row with its «${W.upd}», pressable at its centre${aim && aim.more ? ' (folded into the row’s «…»)' : ''}`, aim ? undefined : { rows: await pg.ev(ROWS_SEEN), err: pg.lastErr });
  if (!aim) return false;
  if (!(await pressAt(pg, UPD_FIND(W.upd), tag, aim.more ? '…' : W.upd))) return false;
  if (!aim.more) return true;
  const item = await aimAt(pg, MENU_ITEM(W.upd), 60);
  ok(!!item, `${tag}: the row's «…» menu offers «${W.upd}»`);
  if (!item) return false;
  return pressAt(pg, MENU_ITEM(W.upd), tag, W.upd);
}
async function pressCancel(pg, W, tag) {
  const during = await pg.ev(`(() => { const row = ${CLAUDE_ROW}; const b = row && [...row.querySelectorAll(':scope > .agent-actions > button')].find((x) => x.textContent === ${J(W.updating)}); return b ? { text: b.textContent, off: b.disabled } : null; })()`);
  const find = `() => { const o = ${HOLD_EL}; return o ? o.querySelector('.dialog-footer .btn-cancel') : null; }`;
  const at = await aimAt(pg, find, 60);
  ok(!!at, `${tag}: «${W.cancel}» is pressable at its centre`);
  if (!at) return;
  if (!(await pressAt(pg, find, tag, W.cancel))) return;
  const back = await until(() => pg.ev(`(() => { if (${HOLD_EL}) return null; const row = ${CLAUDE_ROW}; const b = row && [...row.querySelectorAll(':scope > .agent-actions > button')].find((x) => x.textContent === ${J(W.upd)}); return b && !b.disabled ? { text: b.textContent } : null; })()`), 100, 100);
  ok(!!during && during.off === true && !!back && back.text === W.upd, `${tag}: «${W.cancel}» closes the dialog and the button reads «${W.upd}» again (it read «${during && during.text}» while the dialog stood)`, { during, back, rows: back ? undefined : await pg.ev(ROWS_SEEN) });
  ok(pg.posts.length === 1, `${tag}: …and nothing more was sent — one POST in all`, pg.posts);
}
async function pressConfirm(pg, W, tag) {
  const find = `() => { const o = ${HOLD_EL}; return o ? o.querySelector('.dialog-footer .btn-create') : null; }`;
  const at = await aimAt(pg, find, 60);
  ok(!!at, `${tag}: «${W.confirm}» is pressable at its centre`);
  if (!at) return;
  if (!(await pressAt(pg, find, tag, W.confirm))) return;
  const second = await until(() => (pg.posts.length >= 2 ? pg.posts[1] : null), 100, 100);
  ok(!!second && second.backend === 'claude' && second.confirmHold === true && pg.posts.length === 2, `${tag}: «${W.confirm}» sends the SECOND POST, {backend: claude, confirmHold: true} — the browser answers started`, { posts: pg.posts, errs: pg.errs });
  const toast = await until(() => pg.ev(`(window.__toasts || []).find((x) => x.includes(${J(W.started)})) || null`), 100, 100);
  ok(!!toast && (await pg.ev(`!(${HOLD_EL})`)) === true, `${tag}: the dialog is gone and the page shows its «started» toast — «${toast}»`, await pg.ev('window.__toasts'));
}
/** one scene: a page, Manage agents, the press, the dialog read whole, its picture — then its Cancel or its confirm */
async function scene({ lang, phone, then = null }) {
  const W = WORDS[lang], tag = `${lang} ${phone ? 'phone 390×844' : 'desktop 1280×800'}`;
  console.log(`\n① ${tag}`);
  const pg = await newPage({ lang, phone, port: PORT });
  try {
    ok(!!pg.ready && (await pg.ev('app.isMobile === true')) === phone, `${tag}: the page is up as a ${phone ? 'phone (app.isMobile)' : 'desktop'}`, { ready: pg.ready, err: pg.lastErr });
    if (!pg.ready) return;
    await pg.ev(OPEN_AGENTS);
    if (!(await pressUpdate(pg, W, tag))) return;
    const d = await until(() => pg.ev(HOLD_READ), 100, 100);
    const first = pg.posts.slice();
    ok(first.length === 1 && first[0].backend === 'claude' && first[0].confirmHold === false && J(first[0].keys) === J(['backend']), `${tag}: the press sent ONE POST /api/cli-update {backend: claude} with no confirmHold — the browser answered would-empty-pool`, { posts: first, gets: pg.gets, errs: pg.errs });
    ok(!!d && d.title === W.title, `${tag}: THE DIALOG — its title «${d && d.title}»`, d || { toasts: await pg.ev('window.__toasts'), dialogs: await pg.ev('window.__dialogs') });
    ok(!!d && d.ps.length === 2 && d.ps[0] === W.message && gateOf(d.ps[0].includes(W.about)), `${tag}: its one message line, for «${W.about}» — «${d && d.ps[0]}»`, d);
    ok(!!d && J(d.items) === J(['Token A', 'Token B']), `${tag}: the two held accounts listed — ${d && d.items.join(' · ')}`, d);
    ok(!!d && d.ps.length === 2 && d.ps[1] === W.tail && gateOf(d.ps[1].includes('Work pool')), `${tag}: the tail names the pool left with none — «${d && d.ps[d.ps.length - 1]}»`, d);
    ok(!!d && d.ok === W.confirm && d.cancel === W.cancel, `${tag}: the confirm reads «${W.confirm}», beside the shell's own «${W.cancel}»`, d);
    if (!d) return;
    await until(() => pg.ev(HOLD_SETTLED), 50, 100);
    const fit = await pg.ev(FITS);
    ok(!!fit && fit.rects > 0 && fit.out.length === 0 && fit.dlg.scrollW <= fit.dlg.clientW + 1, `${tag}: every text of the dialog lies inside the ${fit && fit.W}×${fit && fit.H} viewport (${fit && fit.rects} line boxes; no sideways overflow)`, fit);
    ok(pg.posts.length === 1, `${tag}: no second POST yet — the dialog waits for its answer`, pg.posts);
    const file = path.join(PNG_DIR, `hold-${lang}-${phone ? 'phone' : 'desktop'}.png`);
    let bytes = null;
    await pg.S('Page.bringToFront');   // a picture is of the page in front (test-ci-gate §2o): this page is brought there first
    try { const shot = await pg.S('Page.captureScreenshot', { format: 'png' }); bytes = Buffer.from(shot.result.data, 'base64'); fs.mkdirSync(PNG_DIR, { recursive: true }); fs.writeFileSync(file, bytes); } catch { bytes = null; }
    ok(!!bytes && bytes.length > 8 && bytes.subarray(1, 4).toString('latin1') === 'PNG', `${tag}: its picture ${path.basename(file)} (${bytes ? bytes.length : 0} bytes)`, file);
    if (then === 'cancel') await pressCancel(pg, W, tag);
    if (then === 'confirm') await pressConfirm(pg, W, tag);
  } finally { await pg.close(); }
}

let srv = null, srvRed = null;
try {
  console.log(`PNGs: ${PNG_DIR}${PNG_KEPT ? '' : ' (a scratch folder, removed at the end — the kit\'s --shots sets VS_UI_SHOTS_DIR to keep them)'}`);
  buildTree(wt);
  srv = startHub({ root: ROOT, tree: wt, port: PORT, env: srvEnv });   // its output: <root>/hub.log
  chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--disable-gpu', '--window-size=1280,800', `--user-data-dir=${path.join(ROOT, 'client')}`, 'about:blank'], { suite: 'test-cli-update-hold-chrome', wait: 'browser', polls: 120, everyMs: 250, env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });   // HOME: rule nine; B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
  const up = await srv.ready({ ms: 120000 });
  ok(up === true, 'the scratch hub answers (its SHELL a scratch login shell whose PATH finds the stand-in claude)', srv.notReady || srv.log().slice(-600));
  if (up !== true) throw new Error('no hub');
  let st = null; try { st = await (await fetch(`http://127.0.0.1:${PORT}/api/backend-status`, { signal: AbortSignal.timeout(60000) })).json(); } catch { st = null; }
  ok(!!st && !!st.claude && st.claude.installed === true && st.claude.cmdPath === path.join(BIN, 'claude'), `the hub's status: claude installed at the login shell's ${st && st.claude && st.claude.cmdPath} — the condition of the row's «Update»`, st && st.claude);
  ok(!!chrome.target && typeof chrome.target.webSocketDebuggerUrl === 'string', 'the browser door answered with the browser socket', chrome.target);
  cdp = new WebSocket(chrome.target.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  cdp.on('close', () => { for (const r of pend.values()) r({ error: { message: 'the DevTools socket closed' } }); pend.clear(); });
  cdp.on('message', (d) => { let m = null; try { m = JSON.parse(d); } catch { return; } if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Fetch.requestPaused') paused(m.sessionId, m.params); });

  for (const sc of [{ lang: 'en', phone: false }, { lang: 'zh', phone: false, then: 'cancel' }, { lang: 'en', phone: true, then: 'confirm' }, { lang: 'zh', phone: true }]) await scene(sc);

  console.log('\n② the hub itself');
  let door = null; try { door = await (await fetch(`http://127.0.0.1:${PORT}/api/cli-update`, { signal: AbortSignal.timeout(10000) })).json(); } catch { door = null; }
  const ran = fs.existsSync(MARK) ? fs.readFileSync(MARK, 'utf8') : '';
  ok(!!door && Array.isArray(door.running) && door.running.length === 0 && !!door.last && Object.keys(door.last).length === 0 && !/\b(?:update|install)\b/.test(ran), 'the hub was never asked to update: its door runs nothing and holds no last answer; the stand-in claude never ran an update', { door, ran: ran.split('\n').slice(-5) });
  console.log(`  · the first hub ended through the boot helper, the hub alone — the browser's HOME lies in the same root and outlives it (${stopSaid(srv, { hubOnly: true })})`);

  console.log('\n③ CONTROL (red): the page with its would-empty-pool branch cut');
  let built = null;
  try { buildTree(wtRed, (dir) => { const f = path.join(dir, 'src/lib/manage-agents.js'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), RED_ANCHOR, 'if (false) {', 'the would-empty-pool branch')); }); built = true; } catch (e) { built = String((e && e.message) || e).slice(0, 600); }
  ok(built === true, 'CONTROL: the red copy — its page\'s would-empty-pool branch cut at ONE exact anchor of src/lib/manage-agents.js — builds', built);
  if (built === true) {
    srvRed = startHub({ root: ROOT, tree: wtRed, port: PORT_RED, env: redEnv, log: 'hub-red' });   // its output: <root>/hub-red.log
    const upRed = await srvRed.ready({ ms: 120000 });
    ok(upRed === true, 'CONTROL: the red copy\'s scratch hub answers', srvRed.notReady || srvRed.log().slice(-600));
    if (upRed === true) {
      const W = WORDS.en, tag = 'CONTROL en desktop 1280×800';
      const pg = await newPage({ lang: 'en', phone: false, port: PORT_RED });
      try {
        ok(!!pg.ready, `${tag}: the red page is up`, pg.lastErr);
        if (pg.ready) {
          await pg.ev(OPEN_AGENTS);
          const before = await pg.ev('window.__dialogs.length');
          if (await pressUpdate(pg, W, tag)) {
            const fact = await until(() => pg.ev(`(() => { const t = (window.__toasts || []).find((x) => x.includes('Claude Code update')); return t || (${HOLD_EL} ? 'DIALOG' : null); })()`), 100, 100);
            const dialogs = await pg.ev('window.__dialogs');
            ok(pg.posts.length === 1 && pg.posts[0].confirmHold === false, `${tag}: the press sent its one POST and the browser answered would-empty-pool`, { posts: pg.posts, errs: pg.errs });
            ok(typeof fact === 'string' && fact !== 'DIALOG' && gateOf(fact.includes(W.refused)) && Array.isArray(dialogs) && dialogs.length === before && (await pg.ev(`!(${HOLD_EL})`)) === true, `${tag} (red): the same answer opens NO dialog — the page words it as a refusal toast «${fact}»`, { fact, before, dialogs });
          }
        }
      } finally { await pg.close(); }
    }
  }
} catch (e) {
  ok(false, 'the suite ran to its end', e && e.stack);
} finally {
  if (chrome && alive(chrome.child)) {
    try { if (cdp && cdp.readyState === 1) cdp.send(J({ id: ++seq, method: 'Browser.close' })); } catch { }
    for (let i = 0; i < 20 && alive(chrome.child); i++) await sleep(250);
    await endByHandle(chrome.child, 'SIGTERM');
  }
  // each hub not yet ended, through the boot helper: the hub and everything it started (the first hub's own children too)
  for (const h of [srv, srvRed]) if (h && !h.stopped) console.log(`  · ${h === srv ? 'the hub' : "the red copy's hub"} ended through the boot helper (${stopSaid(h)})`);
  report();
}
