#!/usr/bin/env node
// test-jobs-panel — the Background Work TRIAGE panel end to end (docs/design-
// background-work.md §13, owner-approved 2026-09-14): a worktree server seeded
// with the NEUTRAL fixture (scripts/jobs-triage-fixture.mjs — 200 done, 36
// failed with mixed acknowledgement, a running + an awaiting-user row, three
// pre-archived records, six held notifications) opened in headless chrome at
// 1200×800 (the rail panel) AND 375×667 (the window fallback): the rail badge
// counts ONLY awaiting-user + unacknowledged failures, the Tasks section is a
// handful of fold groups instead of hundreds of rows, a group holding an
// unacknowledged failure is expanded by default while a done-only group is
// collapsed, collapsing a group persists across a reload (user state), a failed
// row shows its last log line, the summary names the held notifications, and
// the "Archived · N" row fetches the archive ONLY when clicked.
// SKIPs without chrome. Worktree-isolated (own data/, a scratch HOME,
// VIBESPACE_SKIP_AGENT_HOOKS=1), free ports, per-pid names.
// Run: node scripts/test-jobs-panel.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { makeFixture, writeAliveStamp } from './jobs-triage-fixture.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-jobs-panel'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const L = await import(path.join(repo, 'src/lib/jobs-layout.js'));

const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('jobs-panel-smoke');
const home = scratchHome('jobs-panel-home', fs);
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'scripts']) { execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// ── the fixture, seeded BEFORE the first boot ──
const T0 = Date.now();
const fx = makeFixture(T0);
fx.jobs.find((j) => j.id === fx.ids.cron).notifyUser = true;   // lane job-notify-user: the cron made with --notify-user (a task without)
fx.jobs.find((j) => j.id === fx.ids.service).notifyUser = true;   // r2: a service the agent POSTed with the flag — nothing tells at its end, so no row
{ const c = fx.jobs.find((j) => j.id === fx.ids.cron); fx.ids.notifyCron = 'jb-0ffe01'; fx.jobs.push({ ...c, id: fx.ids.notifyCron, name: 'standup-note', action: { type: 'notify', text: 'Standup notes are due at 10:00', urgency: 'normal' }, notifyUser: true, runs: [] }); }   // r2: a notify-cron made with --notify-user
{ const c = fx.jobs.find((j) => j.id === fx.ids.cron); fx.ids.atNone = 'jb-0ffe02'; fx.jobs.push({ ...c, id: fx.ids.atNone, name: 'deadline-note', schedule: { at: T0 + 3600e3 }, catchUp: 'none', action: { type: 'notify', text: 'The filing deadline is today', urgency: 'high' }, notifyUser: false, runs: [] }); }   // r3: an --at notify cron with catch-up OFF (the API's; the CLI never sends it)
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
const dataDir = path.join(wt, 'data');
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(dataDir, 'jobs.json'), JSON.stringify(fx.jobs.map(strip)));
fs.writeFileSync(path.join(dataDir, 'job-notifications.json'), JSON.stringify(fx.notifs));
// three pre-archived done records (the sweep's own shape) so the Archived row exists at boot
const archived = fx.jobs.filter((j) => j.kind === 'task' && j.state === 'done' && !j.cronParent).slice(0, 3).map((j) => ({ ...strip(j), id: j.id + 'a', name: j.name + '-old', archivedAt: T0 - 3600e3, archivedWhy: 'done' }));
fs.writeFileSync(path.join(dataDir, 'jobs-archive.json'), JSON.stringify(archived));
// the running / awaiting rows must be ADOPTED by the server (a live pid stamp)
const sleeper = spawn('sleep', ['3600'], { stdio: 'ignore' });
for (const id of [fx.ids.running, fx.ids.awaiting]) writeAliveStamp(fs, path, dataDir, fx.jobs.find((j) => j.id === id), sleeper.pid);
const unacked = fx.failedRows.filter((r) => ['stash', 'stranger', 'self'].includes(r.kind)).length;
const heldTotal = Object.values(fx.notifs).flat().length;
const expectBadge = `${unacked + 1}!`; // + the one awaiting-user row

const srvEnv = { ...driverEnv({ ...process.env, ...VNC_ENV, PORT: String(PORT), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1' }), TMPDIR: SCRUB_TMP };   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub, its own temp folder last
let srv = null;
const bootServer = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: 'ignore' }); return srv; };
bootServer();
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--disable-background-timer-throttling', '--window-size=1400,900', `--user-data-dir=${scratch('jobs-panel-chrome')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
// B-1279 / B-442c (主开发 r12761, slice K5): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const ROOTS = [wt, home, scratch('jobs-panel-chrome')];   // the worktree, its home, Chrome's profile (each its own root); the suite's own sleeper is ended by its handle
const cleanup = () => {
  endsOf(ROOTS);   // first: the roots' own
  try { chrome.kill('SIGKILL'); } catch { }
  try { srv?.kill('SIGKILL'); } catch { }
  try { sleeper.kill('SIGKILL'); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  try { fs.rmSync(scratch('jobs-panel-chrome'), { recursive: true, force: true }); } catch { }
  try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

const waitServer = async () => { for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
check('worktree server boots over the seeded fixture', verdictOf(await waitServer()));
// the engine boots ASYNCHRONOUSLY after /api/home answers (adopt-first boot + the single-engine lock):
// GET /api/jobs is 503 {error:'jobs engine starting'} until then — wait for the engine, not the http server. Its archived count is
// null (not known) until the archive's first read has landed (主开发 r16091; hosted run 51228988017 read 0 there): wait for a known one
const api = await (async () => { let last = null; for (let i = 0; i < 120; i++) { const r = await fetch(`http://127.0.0.1:${PORT}/api/jobs`); last = await r.json(); if (r.status === 200 && last.jobs && last.archivedCount !== null) return last; await sleep(250); } return markTimedOut(last, 120 * 250, 'GET /api/jobs'); })();
check('the jobs engine reports ready (GET /api/jobs answers 200 with jobs)', !!(api && api.jobs), api);
check(`the server serves every fixture record live (${api.jobs && api.jobs.length} = ${fx.jobs.length}; the boot sweep archived nothing)`, gateOf(api.jobs) && api.jobs.length === fx.jobs.length, api.jobs && api.jobs.length);
check(`…with ${archived.length} archived + ${heldTotal} held in the same answer`, api.archivedCount === archived.length && gateOf(api.held) && api.held.total === heldTotal, { archivedCount: api.archivedCount, held: api.held && api.held.total });
const layout = L.foldTasks(api.jobs.filter((j) => j.kind === 'task'), {});
const counts = L.badgeCounts(api.jobs);
check(`the PURE counter over the served list reads ${expectBadge} (attention = ${unacked} unacked + 1 awaiting)`, L.badgeText(counts).text === expectBadge, L.badgeText(counts));

const WebSocket = require('ws');
const cdpTargets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json());
const target = await until(async () => (await cdpTargets()).find((t) => t.type === 'page'), 20000, 250);
async function page(t) {
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails))); return r.result.value; };
  await cdp('Page.enable');
  return { ws, cdp, evalJs, close: () => { try { ws.close(); } catch { } } };
}
const p = await page(target);
const openPage = async () => { await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await p.cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(1500); await p.evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })' /* in-page poll (2.369.118): the heavy tier went red with "no app" in two chrome lanes at once — one probe 1.5 s after navigate is a bet on load speed */); };
// count the archive fetches from inside the page (the row must fetch ONLY on click)
const INSTRUMENT = `(() => { if (!window.__vsFetches) { window.__vsFetches = []; const f = window.fetch; window.fetch = function (u, ...a) { try { window.__vsFetches.push(String(u)); } catch {} return f.call(this, u, ...a); }; } return true; })()`;
const archiveFetches = () => p.evalJs(`(window.__vsFetches || []).filter((u) => u.includes('archived=1')).length`);
// the DOM facts of the rendered panel (rail or window), read in one shot
// the panel root mounts BEFORE the client's own /api/jobs fetch fills it — "rendered" = fold groups on screen
const panelReady = (sel) => until(async () => { const r = await p.evalJs(PANEL(sel)); return r && r.groups && r.groups.length ? r : null; }, 15000, 250);
const PANEL = (rootSel) => `(() => {
  const root = document.querySelector(${JSON.stringify(rootSel)}); if (!root) return null;
  const groups = [...root.querySelectorAll('.jobs-group:not(.jobs-archived-toggle)')].map((b) => {
    let cards = 0; let n = b.nextElementSibling; while (n && !n.classList.contains('jobs-group') && !n.classList.contains('jobs-sec-head') && !n.classList.contains('jobs-sess-head')) { if (n.classList.contains('jobs-card')) cards++; n = n.nextElementSibling; }
    return { key: b.dataset.group, expanded: b.getAttribute('aria-expanded'), attn: b.classList.contains('jobs-group-attn'), cards, text: b.textContent, tag: b.tagName };
  });
  const arc = root.querySelector('.jobs-archived-toggle');
  return { groups, cards: root.querySelectorAll('.jobs-card').length, lastLines: [...root.querySelectorAll('.jobs-lastline')].map((e) => e.textContent), summary: (root.closest('.rail-panel-jobs, .jobs-win') || root).querySelector('.jobs-summary')?.textContent || '',
    archived: arc ? { text: arc.textContent, expanded: arc.getAttribute('aria-expanded'), rows: root.querySelectorAll('.jobs-archived-list .jobs-card').length } : null, sessHeads: root.querySelectorAll('.jobs-sess-head').length };
})()`;

try {
  // ── 1200×800: the rail panel ──
  await p.cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
  await openPage();
  await p.evalJs(INSTRUMENT);
  const badge = await until(() => p.evalJs(`(() => { const b = document.querySelector('.rail-item[data-rail="jobs"]'); const t = b && b.querySelector('.rail-badge'); return t ? { text: t.textContent, danger: b.classList.contains('rail-danger'), title: b.title } : null; })()`), 15000, 250);
  check(`the rail badge reads ${expectBadge} — awaiting-user + UNACKNOWLEDGED failures only, never the 36 the incident showed`, gateOf(badge) && badge.text === expectBadge && badge.danger === true, badge);
  check('…and its tooltip names the held notifications and why they are held', gateOf(badge) && gateOf(/notifications held/.test(badge.title)) && verdictOf(/hourly ceiling \(12\)/.test(badge.title)), badge && badge.title);
  await p.evalJs('app.openJobs(); true');
  const rail = await panelReady('.rail-panel-jobs .jobs-rail-list');
  check('the Background Work rail panel renders fold groups', !!rail && rail.groups.length > 0, rail && rail.groups.length);
  const oneShots = api.jobs.filter((j) => j.kind === 'task').length;
  check(`EXIT: the Tasks section shows ${rail && rail.groups.length} group rows for ${oneShots} one-shots (= foldTasks over the served list: ${layout.groups.length})`, gateOf(rail) && rail.groups.length === layout.groups.length && rail.groups.length < oneShots / 5, { groups: rail && rail.groups.length, oneShots });
  check('every group row is a BUTTON with aria-expanded (keyboard-reachable)', gateOf(rail) && verdictOf(rail.groups.every((g) => g.tag === 'BUTTON' && (g.expanded === 'true' || g.expanded === 'false'))));
  const attn = rail && rail.groups.filter((g) => g.attn);
  check('a group holding an UNACKNOWLEDGED failure is expanded by default, with its cards under it', gateOf(attn) && attn.length > 0 && verdictOf(attn.every((g) => g.expanded === 'true' && g.cards > 0)), attn && attn.map((g) => ({ key: g.key, expanded: g.expanded, cards: g.cards })));
  const doneOnly = rail && rail.groups.filter((g) => !g.attn && !/running|awaiting you/.test(g.text));
  check('a done-only group is COLLAPSED by default (no cards under it)', gateOf(doneOnly) && doneOnly.length > 0 && verdictOf(doneOnly.every((g) => g.expanded === 'false' && g.cards === 0)), doneOnly && doneOnly.map((g) => ({ key: g.key, expanded: g.expanded, cards: g.cards })));
  check('the failed rows show their LAST LOG LINE', gateOf(rail) && rail.lastLines.length > 0 && verdictOf(rail.lastLines.every((l) => /failed to render/.test(l))), rail && rail.lastLines.slice(0, 3));
  check(`the summary names the failed/seen split and the ${heldTotal} held notifications`, gateOf(rail) && gateOf(new RegExp(`${counts.failed} failed · ${counts.ackedFailed} seen`).test(rail.summary)) && verdictOf(new RegExp(`${heldTotal} held`).test(rail.summary)), rail && rail.summary);
  check(`the "Archived · ${archived.length}" row is there, collapsed, and NOTHING has fetched the archive yet`, gateOf(rail) && gateOf(rail.archived) && gateOf(rail.archived.text.includes(`· ${archived.length}`)) && rail.archived.expanded === 'false' && (await archiveFetches()) === 0, rail && rail.archived);
  // click the Archived row ⇒ exactly one fetch, rows appear
  await p.evalJs(`document.querySelector('.rail-panel-jobs .jobs-archived-toggle').click(); true`);
  const arcRows = await until(() => p.evalJs(`document.querySelectorAll('.rail-panel-jobs .jobs-archived-list .jobs-card').length || null`), 10000, 200);
  check(`clicking it fetches the archive ONCE and renders its ${archived.length} rows`, arcRows === archived.length && (await archiveFetches()) === 1, { rows: arcRows, fetches: await archiveFetches() });
  check('an archived row carries only ✕ (no Start/Stop) and says "archived"', verdictOf(await p.evalJs(`(() => { const c = document.querySelector('.rail-panel-jobs .jobs-archived-list .jobs-card'); const btns = [...c.querySelectorAll('button.jobs-btn')].map((b) => b.textContent); return btns.length === 1 && btns[0] === '✕' && /archived/.test(c.querySelector('.jobs-state').textContent); })()`)));
  // collapse a default-expanded group ⇒ persisted ⇒ survives a reload
  const victim = attn[0].key;
  await p.evalJs(`document.querySelector('.rail-panel-jobs .jobs-group[data-group=' + ${JSON.stringify(JSON.stringify(victim))} + ']').click(); true`);
  const collapsedNow = await until(() => p.evalJs(`document.querySelector('.rail-panel-jobs .jobs-group[data-group=' + ${JSON.stringify(JSON.stringify(victim))} + ']')?.getAttribute('aria-expanded') === 'false' ? 'yes' : null`), 8000, 200);
  check('collapsing the expanded group folds it at once', collapsedNow === 'yes');
  const persisted = await until(async () => { const st = await (await fetch(`http://127.0.0.1:${PORT}/api/user-state`)).json(); return st.jobsPanelFolds && st.jobsPanelFolds[victim] === false ? st.jobsPanelFolds : null; }, 8000, 200);
  check('…and the fold is persisted in user state (jobsPanelFolds, merge-only)', !!persisted, persisted);
  await openPage();
  await p.evalJs(INSTRUMENT);
  await p.evalJs('app.openJobs(); true');
  const rail2 = await panelReady('.rail-panel-jobs .jobs-rail-list');
  const again = rail2 && rail2.groups.find((g) => g.key === victim);
  check('after a RELOAD the collapsed group stays collapsed (the persisted fold outranks the default)', gateOf(again) && again.expanded === 'false' && again.cards === 0, again);
  check('…while its siblings keep their defaults', gateOf(rail2) && verdictOf(rail2.groups.filter((g) => g.attn && g.key !== victim).every((g) => g.expanded === 'true')));
  check('a reload fetches the archive ZERO times until the row is clicked again', (await archiveFetches()) === 0);
  // lane job-notify-user: a job's detail says whether it ALSO tells you in For you, as what the flag DOES for its kind (r2:
  // a service has no such row — nothing tells at its end), and beside it what reaches you whatever the flag — only what the
  // engine does for THAT kind (r3: «Asks, missed times and parks always reach you» was drawn on every kind)
  const forYouRow = async (id) => {
    const card = `document.querySelector('.rail-panel-jobs .jobs-card[data-job=' + ${JSON.stringify(JSON.stringify(id))} + ']')`;
    await p.evalJs(`${card}.click(); true`);
    const aw = await until(() => p.evalJs(`${card}?.querySelector('.jobs-notify-always')?.textContent || null`), 10000, 200);
    const fu = await p.evalJs(`${card}?.querySelector('.jobs-notify-user')?.textContent || null`);
    await p.evalJs(`${card}.click(); true`);
    return { fu, aw };
  };
  const CAUGHT = 'A missed time is caught up when the server is back — never a notice';
  const fyCron = await forYouRow(fx.ids.cron), fyNote = await forYouRow(fx.ids.notifyCron), fyTask = await forYouRow(fx.ids.running), fySvc = await forYouRow(fx.ids.service), fyAt = await forYouRow(fx.ids.atNone);
  check('a job\'s detail says what --notify-user DOES for its kind: the scheduled run made with it «when each run ends: yes», the notify-cron «when it fires: yes», a task without it «when it ends: no»',
    fyCron.fu === 'Tells you in For you when each run ends: yes' && fyNote.fu === 'Tells you in For you when it fires: yes' && fyTask.fu === 'Tells you in For you when it ends: no', { fyCron, fyNote, fyTask });
  check('…a service has NO such row (nothing tells at its end), even one stored with the flag', fySvc.fu === null, fySvc);
  check('…and each kind says only what reaches you for THAT kind: a task its asks, a service its asks and a park, a scheduled run each run\'s asks and a caught-up missed time, a notify cron a caught-up missed time — an --at one with catch-up off a missed-time notice',
    fyTask.aw === 'Its asks reach you in For you' && fySvc.aw === 'Its asks and a park reach you in For you' && fyCron.aw === "Each run's asks reach you in For you · " + CAUGHT && fyNote.aw === CAUGHT && fyAt.aw === 'A missed time reaches you in For you', { fyCron, fyNote, fyTask, fySvc, fyAt });

  // 主开发 r18451: a memory bound typed in a job's card while ANOTHER job's news comes over the real socket: the list is drawn anew, the box stays under the hand
  const typedOver = await (async () => {
    const box = `.rail-panel-jobs .jobs-card[data-job="${fx.ids.service}"] .jobs-memory-input`, heads = '.rail-panel-jobs .jobs-sec-head';
    await p.evalJs(`document.querySelector('.rail-panel-jobs .jobs-card[data-job="${fx.ids.service}"]').click(); true`);
    if (!(await until(() => p.evalJs(`!!document.querySelector(${JSON.stringify(box)}) || null`), 10000, 200))) return null;
    await p.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(box)}); b.focus(); b.select(); b.dataset.was = '1'; return true; })()`); await p.cdp('Input.insertText', { text: '3' });
    await p.evalJs(`(() => { document.querySelectorAll('${heads}').forEach((h) => { h.dataset.was = '1'; }); window.__vsNews = 0; app.ws.onGlobal((m) => { if (m.type === 'jobs-updated') window.__vsNews++; }); return true; })()`);
    const put = await fetch(`http://127.0.0.1:${PORT}/api/jobs/${fx.ids.cron}/access`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lock: true }) });
    const drawn = await until(() => p.evalJs(`(window.__vsNews > 0 && !!document.querySelector('${heads}') && !document.querySelector('${heads}[data-was]')) || null`), 10000, 200);
    await p.cdp('Input.insertText', { text: 'G' });
    const at = await p.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(box)}); return { value: b.value, same: b.dataset.was === '1', used: b === document.activeElement, cards: document.querySelectorAll('.rail-panel-jobs .jobs-card[data-job="${fx.ids.service}"]').length }; })()`);
    await p.evalJs(`document.querySelector('.rail-panel-jobs .jobs-card[data-job="${fx.ids.service}"]').click(); true`);
    return { put: put.status, drawn: drawn === true, ...at };
  })();
  check('r18451: a bound half typed in the rail stands while another job\'s news draws the list anew — the same box, still in use, its card there once', gateOf(typedOver) && typedOver.put === 200 && gateOf(typedOver.drawn) && typedOver.value === '3G' && gateOf(typedOver.same) && gateOf(typedOver.used) && typedOver.cards === 1, typedOver);

  // 主开发 r16091: A COUNT THE HUB DOES NOT KNOW (null: its archive not read yet, or held after a read that failed) — the page's own fetch hands the
  // panel the hub's answer with the count (and, for the second scene, the jobs) this leg says, from the page's first moment (every form of the
  // list: the panel asks its heads, then what it draws whole — row B-9a2a)
  // (the panel that stands is drawn anew in place, row B-ae0a: what it shows is read when no answer is on its way any more)
  const railHanded = async (count, noJobs) => {
    const { identifier } = await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const f = window.fetch; window.fetch = async function (u, ...a) { if (String(u).split('?')[0] !== '/api/jobs') return f.call(this, u, ...a); window.__vsJobsOut = (window.__vsJobsOut || 0) + 1; try { const r = await f.call(this, u, ...a); if (r.status !== 200) return r; if (${count === 'no answer'}) { if (window.__vsBack) return r; throw new TypeError('no answer (made up)'); } const b = await r.json(); b.archivedCount = ${JSON.stringify(count)}; if (${!!noJobs}) b.jobs = []; return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }); } finally { window.__vsJobsOut--; } }; })()` });
    try { await openPage(); } finally { await p.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); }
    await p.evalJs('app.openJobs(); true');
    return until(() => p.evalJs(`(() => { const r = document.querySelector('.rail-panel-jobs .jobs-rail-list'); if (!r || !r.children.length || window.__vsJobsOut) return null; const a = r.querySelector('.jobs-archived-toggle .jobs-group-name'); return { archived: a ? a.textContent : null, groups: r.querySelectorAll('.jobs-group:not(.jobs-archived-toggle)').length, none: [...r.querySelectorAll('.jobs-empty')].some((e) => /No background jobs yet/.test(e.textContent)), said: [...r.querySelectorAll('.jobs-empty')].map((e) => e.textContent) }; })()`), 15000, 250);
  };
  const unkn = await railHanded(null, false), unknNone = await railHanded(null, true), nought = await railHanded(0, true), noughtJobs = await railHanded(0, false), silent = await railHanded('no answer', false);
  check('r16091: a count NOT KNOWN — the Archived row stands under the jobs, without a figure', gateOf(unkn) && unkn.archived === 'Archived' && unkn.groups === layout.groups.length, unkn);
  check('…and with no live job the panel does not say «No background jobs yet»: the Archived row is what it draws', gateOf(unknNone) && unknNone.archived === 'Archived' && unknNone.groups === 0 && unknNone.none === false, unknNone);
  check('CONTROL: handed a known 0 (what a page that took «not known» for nought would draw) the same page draws no Archived row under the jobs, and says «No background jobs yet» without them — the two above bite', gateOf(noughtJobs) && noughtJobs.archived === null && noughtJobs.groups === layout.groups.length && gateOf(nought) && nought.none === true && nought.archived === null, { noughtJobs, nought });
  check('r16091: NO ANSWER AT ALL is said as itself («VibeSpace did not answer») — never as «No background jobs yet»', gateOf(silent) && silent.none === false && silent.archived === null && silent.said.length === 1 && silent.said[0] === 'VibeSpace did not answer', silent);
  // 主开发 r16110 (d): …and the page asks once when its connection is back. CONTROL: with the answers back and the connection never gone, nothing asks
  const railSays = () => p.evalJs(`(() => { const r = document.querySelector('.rail-panel-jobs .jobs-rail-list'); return r ? { notKnown: !!r.querySelector('.jobs-not-known'), groups: r.querySelectorAll('.jobs-group:not(.jobs-archived-toggle)').length } : null; })()`);
  await p.evalJs(`window.__vsBack = true; window.__vsHeard = 0; app.ws.onGlobal((m) => { if (m.type === 'jobs-updated') window.__vsHeard++; }); true`); await sleep(1500);
  const still = { ...await railSays(), heard: await p.evalJs('window.__vsHeard') };   // an update of the hub's own in that moment would ask too: said, and the control is void then
  await p.evalJs(`app.ws.ws.close(); true`);
  const back = await until(async () => { const x = await railSays(); return x && x.groups ? x : null; }, 15000, 250);
  check('r16110: the panel that said «did not answer» draws the jobs once the connection is back (and not before: nothing else asks)', (still.heard > 0 || (still.notKnown === true && still.groups === 0)) && gateOf(back) && back.notKnown === false && back.groups === layout.groups.length, { still, back });

  // ── 375×667: the window fallback (no rail on mobile) ──
  await p.cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
  await openPage();
  await p.evalJs(INSTRUMENT);
  await p.evalJs('app.openJobs({ forceWindow: true }); true');
  const win = await panelReady('.jobs-win .jobs-body');
  check('375×667: the Background Work window renders the same fold groups', !!win && win.groups.length === layout.groups.length, win && win.groups.length);
  check('375×667: the persisted fold still holds; the attention groups are expanded', gateOf(win) && win.groups.find((g) => g.key === victim)?.expanded === 'false' && verdictOf(win.groups.filter((g) => g.attn && g.key !== victim).every((g) => g.expanded === 'true')));
  check('375×667: the failed rows show their last line; the archive is unfetched until clicked', gateOf(win) && gateOf(win.lastLines.some((l) => /failed to render/.test(l))) && gateOf(win.archived) && win.archived.expanded === 'false' && (await archiveFetches()) === 0, win && { lastLines: win.lastLines.length, archived: win.archived });
  check('375×667: no group row overflows the viewport width', verdictOf(await p.evalJs(`[...document.querySelectorAll('.jobs-win .jobs-group')].every((b) => b.getBoundingClientRect().right <= innerWidth + 1)`)));
  // 主开发 r16091 (a reader's find): ONE JOB'S ANSWER WHILE ITS ARCHIVE IS HELD (the hub's own 503, handed by the page's fetch) — the open card and the
  // Job input window (on a phone the For you tray opens it by the job's id) say the hold, never «Job not found» and never an empty card;
  // the next update asks again. The hub still knows the job: what the window says then is the hub's own answer
  const heldId = archived[0].id, otherId = archived[1].id, HOLD = 'The archived jobs cannot be read right now — jobs-archive.json';
  await p.evalJs(`(() => { window.__vsHeld = true; const f = window.fetch; window.fetch = async function (u, ...a) { if (window.__vsHeld && String(u).split('?')[0] === '/api/jobs/' + ${JSON.stringify(heldId)}) return new Response(JSON.stringify(window.__vsHeld === 'gone' ? { error: 'no such job' } : { error: 'held (made up)', code: 'records-unread', why: 'EIO', file: 'jobs-archive.json' }), { status: window.__vsHeld === 'gone' ? 404 : 503, headers: { 'Content-Type': 'application/json' } }); return f.call(this, u, ...a); }; return true; })()`);
  await p.evalJs(`document.querySelector('.jobs-win .jobs-archived-toggle').click(); true`);
  const cardSel = `document.querySelector('.jobs-win .jobs-archived-list .jobs-card[data-job=' + ${JSON.stringify(JSON.stringify(heldId))} + ']')`;
  await until(() => p.evalJs(`!!${cardSel}`), 10000, 200);
  await p.evalJs(`${cardSel}.click(); true`);
  const cardSays = await until(() => p.evalJs(`${cardSel}?.querySelector('.jobs-detail .jobs-empty')?.textContent || null`), 10000, 200);
  check('r16091: an archived job\'s open card says the hold, never an empty card', gateOf(cardSays) && cardSays.startsWith(HOLD), cardSays);
  await p.evalJs(`window.__vsHeld = 'gone'; ${cardSel}.click(); true`);   // folded, then opened again: the hub's own «no such job»
  await until(() => p.evalJs(`!${cardSel}.querySelector('.jobs-detail')`), 10000, 100);
  await p.evalJs(`${cardSel}.click(); true`);
  const goneSays = await until(() => p.evalJs(`${cardSel}?.querySelector('.jobs-detail .jobs-empty')?.textContent || null`), 10000, 200);
  check('r16110: …and one whose job is gone says «Job not found» there', goneSays === 'Job not found', goneSays);
  await p.evalJs(`window.__vsHeld = true; true`);
  await p.evalJs(`app.openJobInteract(${JSON.stringify(heldId)}, { forceWindow: true }); true`);
  const jobWin = `[...app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.action === 'openJobInteract')?.content.textContent || null`;
  const winHeld = await until(() => p.evalJs(jobWin), 10000, 200);
  check('r16091: the Job input window of an archived job says the hold — never «Job not found»', gateOf(winHeld) && winHeld.startsWith(HOLD), winHeld);
  await p.evalJs(`window.__vsHeld = false; true`);
  const rmOther = await (await fetch(`http://127.0.0.1:${PORT}/api/jobs/${otherId}/rm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json();   // an update that names ANOTHER job
  const winAfter = await until(async () => { const x = await p.evalJs(jobWin); return x && !x.startsWith(HOLD) ? x : null; }, 15000, 200);
  check('…and the next update asks again: the window says what the hub knows of the job', rmOther.success === true && winAfter === 'Nothing to answer — the job continues.', { rmOther, winAfter });
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  p.close();
}
{ // B-1279 / B-442c (主开发 r12761): what the hub started, ended by identity while the hub lives, judged
  const first = endsOf(ROOTS), again = endsOf(ROOTS);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(srv.pid) && again.length === 0);
}
console.log(failed ? `\n${failed} FAILED` : '\njobs panel test passed');
process.exit(failed ? 1 : 0);
