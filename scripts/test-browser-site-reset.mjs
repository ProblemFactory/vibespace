#!/usr/bin/env node
// LANE SITE-RESET (2026-09-30 — userW's pod: a stale login looped a bank's sign-in page and its app, every verb timed out):
// A PAGE THAT WILL NOT SETTLE IS A NAMED FACT, AND ONE SITE'S STORED LOGIN CAN BE CLEARED — by the agent in its own
// browser, by the user's Approve on a shared one. Fast tier, in-process on a scratch world: the REAL keeper over a fake
// agent-browser (scripts/fixtures/fake-agent-browser.mjs) whose browsers are a FAKE CDP endpoint (tabs, a cookie jar,
// the storage calls — shaped as measured on 0.38.1's Chrome), the REAL dialog watch, the REAL routes on port 0, the REAL
// proposal runner (lane browser-propose's, with this lane's `site-reset` kind) + the REAL clearer the wiring uses, the
// REAL handback announcer's tell over a fake ladder, a REAL For-you store, a REAL normalizer per conversation, the shipped
// CLI (zero vendor calls, no real browser, scratch dirs /tmp/vs-sreset-<pid>).
//   ① THE LOOP through the watch: the MEASURED event shape replayed on a tab ⇒ the long-poll of a verb in flight is
//      answered BY THE EVENT (loop=1); a navigation verb only by a loop that began after its own start; the fact carries it
//   ② the CLI while it stands: a page-waiting verb answers the loop at once without spawning the browser CLI; `stop`,
//      a bare `tab close`, `screenshot` go DIRECT (Page.stopLoading / Target.closeTarget / a bounded capture) — never the
//      browser CLI's queue; a picture that never comes is [no_picture] by name
//   ③ `site-reset` in the conversation's OWN browser: exactly the cookies that reach the host (host-only + parent domain;
//      never a sibling's, never another site's), its origins' storage ON A PAGE'S SESSION, session storage of its tabs;
//      the answer counts and names them; the refusals by name (remote_session, host_not_current + the --host way, bad-host)
//   ④ on a SHARED profile: ONE proposal — ONE card op, ONE For-you item (the card's words line for line + the digest), the
//      same card on a second ask; nothing cleared by the ask; the owner-only doors (an agent's bearer 403, a wrong digest
//      409, none 400); Approve runs EXACTLY the frozen (profile, host): the browser started when it did not run, the jar
//      cleared, the card patched in place to done, the agent told (noWake), the live views told once, the item answered
//   ⑤ Reject: the agent hears it once at its next navigation to the host; more holders than the card said ⇒
//      proposal_stale, nothing cleared
//   ⑤b verify r1: a shared browser nobody's live view shows — an unattributed conversation acts on NO tab, reads no address, and a
//      verb of its that times out beside a looping tab is told THAT much (a kind, never an address) with the way out
//   ⑤c verify r1: gates for the parts a revert left green (the takeover refusal of a direct stop, a cut verb is not a
//      timeout, loop-cleared on a tab close, the boot drop of a gone conversation's proposal, the quiet clock)
//   ⑥ SEVEN patched-copy controls (scripts/mutant-copy.mjs) — each reddens a row above
//   ⑦ B-fad2 (主开发 r14015): `open … --size WxH` in the conversation's own managed browser takes that size the FIRST time (the
//      stand-in's set viewport), never [not_attached]; RED: the release's open (its size asked for the browser by its record's id)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { socketPlaces } from './lib/keeper-record-ends.mjs';   // 主开发 r9818 (B-1279): every keeper of this suite on the run's own short socket folder
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const B = require('../src/browser-profiles.js');
const SW = require('../src/browser-switch.js');
const K = require('../src/server/browser-keeper.js');
const D = require('../src/server/browser-dialogs.js');
const PR = require('../src/server/browser-propose.js');
const HB = require('../src/server/browser-handback.js');
const N = require('../src/normalizers.js');
const RT = require('../src/routes/browser.js');
const BS = require('../src/server/browser-stream.js');   // B-fad2 (主开发 r14015): the size route's seam is the live view bridge's setFixed
const { UserTodoManager } = require('../src/user-todos.js');
const express = require('express');
const { WebSocketServer } = require('ws');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 5000, every = 10) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await pred(); if (v) return v; await sleep(every); } return pred(); };
const quiet = { log() {}, warn() {}, error() {} };

const ROOT = scratch('sreset');
function cliTmpOf(root) { const d = path.join(root, 'cli-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; } // B-2241 (主开发 r5680): the shipped CLI's TMPDIR is this suite's own, so its run directory <TMPDIR>/vibespace-browser-cwd-<uid> is never the machine-shared /tmp one
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin');
const AB = path.join(ROOT, 'ab-state');
const fake = writeFakeAgentBrowser(BIN, AB);
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
const servers = new Set();
process.on('exit', () => { fake.reap(); for (const s of servers) { try { s.close(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
const MUT = mutantCopies('sreset', REPO);
const FIX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/navigation-loop-0.38.1.json'), 'utf8'));

// ═══ THE FAKE CDP BROWSERS — one per ws path (a profile's browser), shaped as measured on 0.38.1's Chrome ═══
function fakeChromes() {
  const browsers = new Map(); // ws path → {targets: Map, jar: [], calls: [], sessions: Map}
  const of = (p) => { if (!browsers.has(p)) browsers.set(p, { targets: new Map(), jar: [], calls: [], sessions: new Map(), clients: new Set(), shotHang: false, n: 0, win: new Map(), nextWin: 1, focusWin: 1 }); return browsers.get(p); };
  const wss = new WebSocketServer({ noServer: true });
  const srv = http.createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ Browser: 'Chrome/146.0.7000.1' })); });
  srv.on('upgrade', (req, sock, head) => wss.handleUpgrade(req, sock, head, (ws) => { ws._bpath = new URL(req.url, 'http://x').pathname; wss.emit('connection', ws); }));
  const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  wss.on('connection', (ws) => {
    ws._at = Date.now();   // r4596: when this client (a world's dialogs watch) connected — watchedTab counts the CURRENT world's sessions only
    const b = of(ws._bpath); b.clients.add(ws); ws.on('close', () => b.clients.delete(ws));
    ws.on('message', (d) => {
      const m = JSON.parse(d); const reply = (o) => send(ws, { id: m.id, ...(m.sessionId ? { sessionId: m.sessionId } : {}), ...o });
      const s = m.sessionId ? b.sessions.get(m.sessionId) : null;
      b.calls.push({ method: m.method, params: m.params || {}, sessionId: m.sessionId || null, targetId: s ? s.targetId : null, at: Date.now() });
      switch (m.method) {
        case 'Target.getTargets': return reply({ result: { targetInfos: [...b.targets.values()].map((t) => t.info) } });
        case 'Target.attachToTarget': { if (!b.targets.has(m.params.targetId)) return reply({ error: { code: -32602, message: 'No target' } }); const sid = `S-${m.params.targetId}-${++b.n}`; b.sessions.set(sid, { targetId: m.params.targetId, ws, enabled: false }); return reply({ result: { sessionId: sid } }); }
        case 'Page.enable': if (s && api.holdEnable && api.holdEnable.targetId === s.targetId) { api.holdEnable.p.then(() => { s.enabled = true; reply({ result: {} }); }); return; } if (s) s.enabled = true; return reply({ result: {} });   // r4456: an enable a leg HOLDS (its placed race)
        case 'Page.stopLoading': { if (b.stopRefuse > 0) { b.stopRefuse--; return reply({ error: { code: -32000, message: 'Not attached to an active page' } }); } const t = s && b.targets.get(s.targetId); if (t && t.replay) { clearTimeout(t.replay); t.replay = null; } return reply({ result: {} }); } // verify r4 #5: Chrome's transient refusal, N times
        // lane site-reset-windows: THE WINDOW MODEL lane browser-windows measured (src/browser-windows.js WINDOWS_PROOF) — a `newWindow`
        // create opens a new window (`focus:false` leaves the focus where it was), a plain create lands in the LAST ACTIVATED window,
        // `Target.activateTarget` activates its tab's window, `Browser.getWindowForTarget` answers a live tab's window (a dead id: refused)
        case 'Target.createTarget': { const tid = 'N' + (++b.n); const cp = m.params || {}; const wid = cp.newWindow ? ++b.nextWin : b.focusWin; if (cp.newWindow && cp.focus !== false) b.focusWin = wid; api.addTab(ws._bpath, tid, cp.url || 'about:blank', { windowId: wid }); return reply({ result: { targetId: tid } }); }
        case 'Target.activateTarget': { if (!b.targets.has(m.params.targetId)) return reply({ error: { code: -32602, message: 'No target with given id found' } }); b.focusWin = b.win.get(m.params.targetId) || b.focusWin; return reply({ result: {} }); }
        case 'Browser.getWindowForTarget': { if (!b.targets.has(m.params.targetId) || !b.win.has(m.params.targetId)) return reply({ error: { code: -32602, message: 'No target with given id found' } }); return reply({ result: { windowId: b.win.get(m.params.targetId), bounds: { windowState: 'normal' } } }); }
        case 'Target.closeTarget': { const t = b.targets.get(m.params.targetId); if (!t) return reply({ error: { code: -32602, message: 'No target with given id found' } }); if (t.replay) clearTimeout(t.replay); b.targets.delete(m.params.targetId); for (const c of b.clients) send(c, { method: 'Target.targetDestroyed', params: { targetId: m.params.targetId } }); return reply({ result: { success: true } }); }
        case 'Page.captureScreenshot': if (b.shotHang) return undefined; return reply({ result: { data: Buffer.from('fake-png-' + (s ? s.targetId : '?')).toString('base64') } }); // a page that never draws: no answer at all (measured)
        case 'Storage.getCookies': return reply({ result: { cookies: b.jar.map((c) => ({ ...c })) } });
        case 'Network.deleteCookies': { if (!s) return reply({ error: { code: -32601, message: '\'Network.deleteCookies\' wasn\'t found' } }); const p = m.params; b.jar = b.jar.filter((c) => !(c.name === p.name && c.domain === p.domain && c.path === p.path)); return reply({ result: {} }); }
        case 'Storage.clearDataForOrigin': if (!s) return reply({ error: { code: -32603, message: 'Internal error' } }); return reply({ result: {} }); // measured: the browser endpoint answers "Internal error"; a page's session clears
        default: return reply({ result: {} });
      }
    });
  });
  const api = {
    holdEnable: null,   // r4456: { targetId, p } — that tab's Page.enable answered only when p settles
    srv, of, windowOf: (bpath, id) => (of(bpath).win.has(id) ? of(bpath).win.get(id) : null),
    addTab(bpath, targetId, url, { windowId = null } = {}) { const b = of(bpath); b.win.set(targetId, windowId == null ? b.focusWin : windowId); b.targets.set(targetId, { info: { targetId, type: 'page', url, title: 'T ' + targetId, attached: false }, replay: null }); for (const c of b.clients) send(c, { method: 'Target.targetCreated', params: { targetInfo: b.targets.get(targetId).info } }); },
    removeTab(bpath, targetId) { const b = of(bpath); const t = b.targets.get(targetId); if (!t) return; if (t.replay) clearTimeout(t.replay); b.targets.delete(targetId); for (const c of b.clients) send(c, { method: 'Target.targetDestroyed', params: { targetId } }); },
    pageEvent(bpath, targetId, method, params) { const b = of(bpath); for (const [sid, s] of b.sessions) if (s.targetId === targetId && s.enabled && s.ws.readyState === 1) s.ws.send(JSON.stringify({ sessionId: sid, method, params })); },
    /** replay a MEASURED event shape on a tab (its own timing; the port placeholder → the fixture host). → a promise at its end. */
    replay(bpath, targetId, events, { host = 'http://127.0.0.1:8080', onCommit = null, speed = 8 } = {}) { // the measured gaps ÷ speed (the verdict counts hops in 30 s — the order and the reasons are the shape)
      const b = of(bpath); const t = b.targets.get(targetId);
      return new Promise((resolve) => {
        let i = 0; const t0 = Date.now();
        const step = () => {
          if (!b.targets.has(targetId)) return resolve({ stopped: true, i });
          if (i >= events.length) { t.replay = null; return resolve({ i }); }
          const e = events[i++];
          const url = String(e.url || '').replace(/^http:\/\/127\.0\.0\.1:<P>/, host);
          if (e.method === 'frameRequestedNavigation') api.pageEvent(bpath, targetId, 'Page.frameRequestedNavigation', { frameId: targetId, reason: e.type, url, disposition: 'currentTab' });
          else if (e.method === 'frameStartedNavigating') api.pageEvent(bpath, targetId, 'Page.frameStartedNavigating', { frameId: targetId, url, navigationType: e.type || 'differentDocument', loaderId: 'L' + i });
          else if (e.method === 'frameNavigated') { t.info.url = url; api.pageEvent(bpath, targetId, 'Page.frameNavigated', { frame: { id: targetId, url, loaderId: 'L' + i } }); if (onCommit) onCommit(url); }
          else if (e.method === 'frameStoppedLoading') api.pageEvent(bpath, targetId, 'Page.frameStoppedLoading', { frameId: targetId });
          const next = events[i];
          t.replay = setTimeout(step, next ? Math.max(0, (next.at - e.at) / speed) : 0);
          void t0;
        };
        t.replay = setTimeout(step, 0);
      });
    },
    async listen() { const p = await new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port))); this.port = p; return this; },
  };
  return api;
}
const chrome = await fakeChromes().listen();
// r4456: A TAB THE HUB's DIALOGS WATCH HAS ATTACHED AND ENABLED (the fake sends its page events only to such a session): the wait is on that
// fact, never a fixed 80 ms after the tab was added; its expiry is said by THE ONE MARK
let worldAt = 0;   // r4596: when the CURRENT world began (swap() builds a new one; an older world's watch stays connected, never counted)
// r4665: its EXPIRY IS A FAILING LINE at every site (twelve): three of them are followed by a judge that reads an ABSENCE of the tab
// (S11 «nobody's after A's audit», the two-verbs tab «nobody's before B's ack», the NEGATIVE CONTROL's «nobody's with no ack») — a
// tab the watch never had is absent from every scope, so those would go green for no reason; the other nine judges read the tab
// the watch has and go red without it. `judge` is the suite's ok; ITS RED below hands its own to read the line
const watchedTab = async (bpath, id, ms = 10000, judge = ok) => { const on = () => [...chrome.of(bpath).sessions.values()].some((s) => s.targetId === id && s.enabled && s.ws && (s.ws._at || 0) >= worldAt); const w = await until(on, ms); if (w) return true; markTimedOut(false, ms, `the hub's watch enabling tab ${id}`); judge(false, `SETUP (r4665): the hub's watch enables tab ${id} before the judge after it reads that tab — it did not in ${ms / 1000} s (a judge reading the tab's absence would be green over a tab the watch never had)`); return false; };
servers.add(chrome.srv);

// ═══ the scratch world: the REAL keeper, watch, runner, routes; three conversations ═══
const settings = {};
const active = new Map();
const opsOf = new Map();
function mkSession(id, bk, name, extra = {}) {
  const mm = N.createMessageManager('claude', id);
  const ops = []; mm.onOp((op) => ops.push(op)); opsOf.set(id, ops);
  const s = { agentToken: 'vsst_' + id.replace(/[^a-z0-9]/g, '').padEnd(24, 'x').slice(0, 24), _browserKey: bk, _browserVariant: 'D', name, webuiName: name, mode: 'chat', claudeSessionId: 'c0ffee00-0000-4000-8000-' + bk.slice(3).padStart(12, '0'), _normalizer: mm, _historyLoaded: true, backend: 'claude', cwd: ROOT, ...extra };
  active.set(id, s);
  return s;
}
const sA = mkSession('sess-a', 'bk-0000a1a1', 'Bank work');
const sB = mkSession('sess-b', 'bk-0000b2b2', 'Statements');
const sC = mkSession('sess-c', 'bk-0000c3c3', 'Third one');
const sR = mkSession('sess-r', 'bk-0000d4d4', 'Remote one', { hostId: 'dev-1' });
const cardOps = (sid, id) => opsOf.get(sid).filter((o) => (o.op === 'create' && o.message && o.message.id === `${sid}:bp:${id}`) || (o.op === 'edit' && o.id === `${sid}:bp:${id}`));
const keeper = K.create({ ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(chrome.port) }), serverSetting: (k) => settings[k], liveKeys: () => new Set([...active.values()].map((s) => s._browserKey)), install: false, log: quiet, hostKnown: () => false, driveHoldMs: 200 }); // one driver at a time (owner ruling A): the claim lapses after 0.2 s quiet here, 90 s in the product
const holdersOf = (profileId) => { const out = (keeper.list().leases || []).filter((l) => l && l.profileId === profileId && l.browserKey).map((l) => ({ browserKey: l.browserKey, sessionId: l.sessionId || null, ephemeral: !!l.ephemeral })); return out; };
let worldQuietMs; // verify r1: one block shortens the watch's quiet rule (the product's 8 s) — every other row keeps it
const bridges = []; // B-fad2: one live view bridge a world (its setFixed is the size route's seam, as mounts-plugins-wiring hands it), shut at the end
const agentTabSeen = []; // row B-1202 (r7948): what the route hands the live view's bridge (production: mounts-plugins-wiring → noteAgentTab)
function mkWorld({ Dmod = D, PRmod = PR, RTmod = RT } = {}) {
  const dialogs = Dmod.create({ keeper, log: quiet, holdersOf, leaseCountOf: (pid) => new Set(holdersOf(pid).map((h) => h.browserKey)).size, captureTimeoutMs: 800, ...(worldQuietMs ? { quietMs: worldQuietMs } : {}) }); // the product's 4 s bound, shortened for the fast tier (the heavy suite runs it at 4 s)
  keeper.setStuckSource((bk) => dialogs.stuckForKey(bk));
  const tdir = path.join(DATA, 'todos-' + Math.random().toString(16).slice(2, 8)); fs.mkdirSync(tdir, { recursive: true });
  const todos = new UserTodoManager({ dataDir: tdir, expirySweepMs: 0 });
  const sessionKeyFor = (s) => 'claude:' + s.claudeSessionId;
  const ladder = { calls: [], stash: [] };
  const deliver = {
    async deliverToConversation(cid, text, opts) { ladder.calls.push({ cid, text, opts }); return opts && opts.noWake ? { ok: false, refused: 'no-wake', reason: 'no free lane' } : { ok: true, lane: 'message' }; },
    stashFor(cid, env) { ladder.stash.push({ cid, ...env }); return { stored: true, why: null }; },
  };
  const hb = HB.create({ keeper, deliver, activeSessions: active, userTodos: todos, sessionKeyFor: (s) => sessionKeyFor(s), log: quiet });
  const broadcasts = [];
  const runner = PRmod.create({ keeper, activeSessions: active, userTodos: todos, sessionKeyFor: (s) => sessionKeyFor(s), serverSetting: (k) => settings[k],
    feedCard: (session, block) => N.feedProposalCard(session, block), tell: (o) => hb.tellProposal(o), broadcast: (m) => broadcasts.push(m), log: quiet,
    clearSite: PRmod.siteResetClearer({ dialogs, keeper }) });
  N.setProposalCardSource(({ session = null } = {}) => (session && session._browserKey ? runner.cardsFor(session._browserKey) : []));
  const app = express(); app.use(express.json());
  const bridge = BS.create({ keeper, activeSessions: active, requestAuthed: () => true, log: quiet }); bridges.push(bridge);
  RTmod.setup({ keeper, activeSessions: active, dialogs, browserEnv: () => null, tasksForSession: () => [], persistPin: () => {}, notice: () => {}, browserFixed: (q) => bridge.setFixed(q), agentTab: (q) => { agentTabSeen.push({ ...q }); },
    proposals: { filed: (r) => runner.filed(r), approve: (id, o) => runner.approve(id, o), reject: (id, o) => runner.reject(id, o), rejectionFor: (q) => runner.rejectionFor(q) },
    siteResets: { propose: ({ f, t, host, url }) => runner.fileSiteReset({ profileId: t.profileId, host, url, browserKey: f.browserKey, sessionId: f.sessionId }) } });
  app.use(RTmod.router);
  return { dialogs, todos, ladder, broadcasts, runner, app };
}
let W = mkWorld();
let srv = await new Promise((r) => { const s = W.app.listen(0, '127.0.0.1', () => r(s)); });
servers.add(srv);
let API = `http://127.0.0.1:${srv.address().port}`;
const j = async (method, p, body, headers = {}) => { const res = await fetch(API + p, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
const as = (s) => ({ Authorization: 'Bearer ' + s.agentToken });
const PASSWD = path.join(ROOT, 'passwd.cjs'); fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(HOME)} });\n`);
function cli(s, args, { bin = path.join(REPO, 'data/bin/vibespace-browser'), timeoutMs = 30000 } = {}) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const c = spawn(process.execPath, ['--require', PASSWD, bin, ...args], { env: { TMPDIR: cliTmpOf(ROOT), HOME, PATH: PATH_ENV, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(chrome.port), VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s.agentToken, VIBESPACE_SESSION_CWD: ROOT }, cwd: ROOT });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => c.kill('SIGKILL'), timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err, ms: Date.now() - t0 }); });
  });
}

// the profiles: OWN = only conversation A may use it (nobody else holds it); SHARED = every conversation (A and B hold it)
const own = keeper.createProfile({ label: 'Bank own' }, { owner: { kind: 'only', who: [{ kind: 'session', id: sA._browserKey }] } });
const shared = keeper.createProfile({ label: 'Bank shared' }, { owner: { kind: 'instance', id: null } });
await keeper.attach({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', by: 'user' });
const OWNP = new URL(keeper.browserOf(own.id).cdpUrl).pathname;
chrome.addTab(OWNP, 'T1', 'https://app.bank.test/home');
const LOOP = FIX.shapes.pendingLogin300ms;

// ═══ row B-b134 (主开发 r15565): WHOSE TAB A REPORT NAMES, WHAT THE HUB REMEMBERS AFTER A FENCED TAB VERB, WHAT THE ASK'S CARD NAMES ═══
// The real watch, keeper, routes and the shipped CLI on the shared profile; the view's own opening is test-browser-take-agent-tab.
// `idF` = the tab B's fenced `tab new` opened a moment ago; `foreign` = a tab there that is nobody's / A's.
async function agentTabLegs({ SP, idF, foreign }) {
  const tB = { ok: true, profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false };
  const up = (x) => String(x || '').toUpperCase();
  const cliSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8'), rtSrc = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8');
  await sleep(250); await watchedTab(SP, idF); // A's drive claim lapses (200 ms here); the watch has the tab
  const last = agentTabSeen[agentTabSeen.length - 1] || {};
  ok(!!idF && up(last.targetId) === up(idF) && last.browserKey === sB._browserKey && last.profileId === shared.id && up(W.dialogs.rememberedTabOf(tB)) === up(idF),
    'row B-b134 (a): the FENCED `tab new` hands its tab over in its audit — the live view\'s bridge is told, and the hub remembers it as this conversation\'s tab', { last, remembered: W.dialogs.rememberedTabOf(tB), idF });
  let r = await cli(sB, ['tab', 'list']);
  ok(r.code === 0 && up(W.dialogs.rememberedTabOf(tB)) === up(idF), 'row B-b134 (a): a `tab list` moves no tab — the hub still remembers it (its audit carries the command as typed)', { code: r.code, err: r.err.slice(0, 200), remembered: W.dialogs.rememberedTabOf(tB) });
  // RED: the release's CLI — a fenced audit with neither the command nor the tab: every tab verb here made the hub forget, a listing too
  const ARGV = ' tabArgv: rest.slice(0, 12).map(String), ...(ok && tabNow ? { tab: tabNow } : {}),';
  const binOld = MUT.write('data/bin/vibespace-browser', editAnchor(cliSrc, ARGV, '', 'data/bin/vibespace-browser'), 'b134-audit-without-tab', { esm: false });
  const n0 = agentTabSeen.length; r = await cli(sB, ['tab', 'list'], { bin: binOld });
  ok(r.code === 0 && W.dialogs.rememberedTabOf(tB) === null && agentTabSeen.length === n0, 'RED (the release\'s audit of a fenced tab verb): after a mere listing the hub does not know this conversation\'s tab — a person\'s view would open on whatever tab the driver shows', { code: r.code, remembered: W.dialogs.rememberedTabOf(tB) });
  // a switch: the shipped CLI over a hub that answers the tab verb (this fake browser's ids are no target ids a `tab <id>` could name), every
  // other call handed on to the real one — the audit the CLI writes is the real route's
  const swapped = []; const real = API;
  const px = http.createServer((q, z) => { const b = []; q.on('data', (d) => b.push(d)); q.on('end', async () => { const body = Buffer.concat(b).toString('utf8'); if (q.url === '/api/agent/browser/tab') { z.writeHead(200, { 'Content-Type': 'application/json' }); z.end(JSON.stringify({ ok: true, profileId: shared.id, switched: { targetId: idF }, view: { tabs: [], others: 0 }, lines: [] })); return; } if (q.url === '/api/agent/browser/audit') swapped.push(JSON.parse(body)); const x = await fetch(real + q.url, { method: q.method, headers: { 'Content-Type': 'application/json', Authorization: q.headers.authorization || '' }, ...(body ? { body } : {}) }); z.writeHead(x.status, { 'Content-Type': 'application/json' }); z.end(await x.text()); }); });
  await new Promise((z) => px.listen(0, '127.0.0.1', z)); servers.add(px);
  API = `http://127.0.0.1:${px.address().port}`;
  try { r = await cli(sB, ['tab', 't2']); } finally { API = real; }
  ok(r.code === 0 && /switched/.test(r.out) && swapped.length === 1 && swapped[0].tab && swapped[0].tab.switched === true && swapped[0].tab.targetId === idF && JSON.stringify(swapped[0].tabArgv) === '["tab","t2"]' && up(W.dialogs.rememberedTabOf(tB)) === up(idF) && agentTabSeen.length === n0 + 1 && up(agentTabSeen[n0].targetId) === up(idF),
    'row B-b134 (a): the fenced switch `tab <ref>` hands the tab it switched to — remembered again, and the view told once', { code: r.code, out: r.out.slice(0, 200), err: r.err.slice(0, 300), swapped, remembered: W.dialogs.rememberedTabOf(tB), told: agentTabSeen.slice(n0) });
  // (2) A TAB OF ANOTHER CONVERSATION IS NAMED TO NOBODY: a report that names it reaches neither the view nor a line of the journal
  chrome.addTab(SP, 'S14', 'https://app.bank.test/of-a'); await watchedTab(SP, 'S14'); W.dialogs.bindTab({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false }, 'S14');
  W.dialogs.noteActiveTab(tB, idF);
  const report = async (post, id) => { const seen = agentTabSeen.length, said = [], log0 = console.log; console.log = (...a) => { said.push(a.join(' ')); }; let x; try { x = await post({ profile: shared.id, verb: 'tab', ok: true, tabArgv: ['tab', id], tab: { switched: true, targetId: id } }); } finally { console.log = log0; } return { x, told: agentTabSeen.slice(seen), said }; };
  const viaW = (b) => j('POST', '/api/agent/browser/audit', b, as(sB));
  const f1 = await report(viaW, 'S14'), f2 = await report(viaW, foreign);
  ok(f1.x.status === 200 && f1.told.length === 0 && f2.told.length === 0 && [...f1.said, ...f2.said].length >= 2 && ![...f1.said, ...f2.said, JSON.stringify(f1.x.json), JSON.stringify(f2.x.json)].some((l) => l.includes('S14') || l.includes(foreign)) && f1.said.some((l) => /not one of its own by the hub's table/.test(l)),
    'row B-b134 (2): B reports a tab that is A\'s, then one that is nobody\'s — the live view is not told, and neither the reply nor the journal names it', { f1, f2 });
  ok(![up('S14'), up(foreign)].includes(up(W.dialogs.rememberedTabOf(tB))), '…nor does the hub remember it as B\'s tab', W.dialogs.rememberedTabOf(tB));
  const f3 = await report(viaW, idF);
  ok(f3.told.length === 1 && up(f3.told[0].targetId) === up(idF), 'CONTROL: the same report of B\'s own tab is told', f3.told);
  // the second world of one more app: the routes with one line changed (the RED), and the routes as they are with the REAL bridge behind the card
  const appOf = async (Rm, more) => { const app = express(); app.use(express.json()); Rm.setup({ keeper, activeSessions: active, dialogs: W.dialogs, browserEnv: () => null, tasksForSession: () => [], persistPin: () => {}, notice: () => {}, agentTab: (q) => { agentTabSeen.push({ ...q }); }, ...more }); app.use(Rm.router); const s = await new Promise((z) => { const x = app.listen(0, '127.0.0.1', () => z(x)); }); servers.add(s); return (method, p, body) => fetch(`http://127.0.0.1:${s.address().port}${p}`, { method, headers: { 'Content-Type': 'application/json', ...as(sB) }, body: JSON.stringify(body) }).then(async (x) => ({ status: x.status, json: await x.json() })); };
  const Rred = MUT.load('src/routes/browser.js', editAnchor(rtSrc, 'if (ownsReportedTab(k, t, tabTid, { opened: tabObj.new === true })) ctx.agentTab(', 'if (true) ctx.agentTab(', 'src/routes/browser.js'), 'b134-any-tab');
  const askRed = await appOf(Rred, {});
  const g = await report((b) => askRed('POST', '/api/agent/browser/audit', b), 'S14');
  ok(g.told.length === 1 && g.told[0].targetId === 'S14', 'RED (the report told as it comes): B\'s live view is handed A\'s tab', g.told);
  // …ALSO WHILE B'S VIEW SHOWS IT: production adds the tab a live view shows to its conversation's scope (setTabsOf's union), so the watch's own
  // table would call it B's — the other holders are asked first (the keeper's record of A's tabs)
  chrome.addTab(SP, 'S16', 'https://app.bank.test/of-a-too'); await watchedTab(SP, 'S16'); const filedA = keeper.noteOwnTab(shared.id, sA._browserKey, 'S16');
  W.dialogs.setTabsOf((q) => [...(keeper.holderTabs(q.profileId, q.browserKey) || []), ...(q.browserKey === sB._browserKey ? ['S16'] : [])]);
  const shown = W.dialogs.ownTabs(tB).some((x) => x.targetId === 'S16'), g2 = await report(viaW, 'S16');
  ok(filedA && shown && g2.told.length === 0 && g2.said.length > 0 && ![...g2.said, JSON.stringify(g2.x.json)].some((l) => l.includes('S16')), 'row B-b134 (2): A\'s tab that B\'s own live view shows (it stands in B\'s scope then) — still A\'s: not told, not named', { filedA, shown, told: g2.told, said: g2.said });
  const askFirst = await appOf(MUT.load('src/routes/browser.js', editAnchor(rtSrc, '  if (anotherHolds(k, t, id)) return false;\n', '', 'src/routes/browser.js'), 'b134-scope-first'), {});
  const g3 = await report((b) => askFirst('POST', '/api/agent/browser/audit', b), 'S16');
  ok(g3.told.length === 1 && g3.told[0].targetId === 'S16', 'RED (the watch\'s scope asked alone): the tab on show counts as B\'s — its view would be brought to A\'s tab', g3.told);
  // …AND THE CARD NAMES NO PAGE OF A'S: the tab B's view stands on is in B's scope, and still A's
  const cardOf = async (Rm) => { const c = await appOf(Rm, { viewTab: () => 'S16' }), x = await c('POST', '/api/agent/browser/takeover-request', { text: 'Sign in, please', handle: shared.id }), rec = x.json.request ? keeper.takeoverRequest(x.json.request.id) : null; await c('POST', '/api/agent/browser/takeover-request', { withdraw: true, handle: shared.id }); return { status: x.status, url: rec && rec.url, title: rec && rec.title }; };
  const own1 = await cardOf(MUT.load('src/routes/browser.js', rtSrc, 'b134-card-own', { same: true })), any1 = await cardOf(MUT.load('src/routes/browser.js', editAnchor(rtSrc, 'const e = id && !anotherHolds(k, t, id) ? ', 'const e = id ? ', 'src/routes/browser.js'), 'b134-card-any'));
  ok(own1.status === 200 && own1.url === '' && own1.title === '', 'row B-b134 (2): an ask made while B\'s view stands on A\'s tab names no page — A\'s address and title are in no record of B\'s', own1);
  ok(any1.status === 200 && any1.url === 'https://app.bank.test/of-a-too', 'RED (the other holders not asked): B\'s card names A\'s page', any1);
  W.dialogs.setTabsOf(null); chrome.removeTab(SP, 'S14'); chrome.removeTab(SP, 'S16'); await sleep(60);
  // A TAB ITS CLI OPENED A MOMENT AGO, which the watch has not seen yet: nobody else names it ⇒ told; the same tab as a SWITCH is not
  const isNew = (id) => (b) => j('POST', '/api/agent/browser/audit', { ...b, tab: { new: true, targetId: id } }, as(sB));
  const g4 = await report(viaW, 'S17'), g5 = await report(isNew('S17'), 'S17');
  ok(g4.told.length === 0 && g5.told.length === 1 && g5.told[0].targetId === 'S17', 'row B-b134 (2): a tab the watch does not list yet is told when its CLI has just OPENED it — as a switch it is not (nobody knows whose it is)', { asSwitch: g4.told, asNew: g5.told });
  const askOpen = await appOf(MUT.load('src/routes/browser.js', editAnchor(rtSrc, 'if (ownsReportedTab(k, t, tabTid, { opened: tabObj.new === true })) ctx.agentTab(', 'if (ownsReportedTab(k, t, tabTid)) ctx.agentTab(', 'src/routes/browser.js'), 'b134-not-opened'), {});
  const g6 = await report((b) => askOpen('POST', '/api/agent/browser/audit', { ...b, tab: { new: true, targetId: 'S17' } }), 'S17'); // the very tab the green above was told of
  ok(g6.x.status === 200 && g6.said.some((l) => /not one of its own by the hub's table/.test(l)) && g6.told.length === 0, 'RED (the opening not said): a new window\'s tab is held back from its own conversation\'s view until the watch has it', g6.told);
  // A HELPER'S OWN BROWSER: its live view stands under the HELPER's key, so its report is handed on under that key, never its parent's
  const HP = 'eph-0000b134', helper = `${sB._browserKey}.2`, kH = Object.create(keeper, { profile: { value: (id) => (id === HP ? { id: HP, ephemeral: true, owner: { kind: 'conversation', id: helper }, label: 'helper' } : keeper.profile(id)) } });
  const byHelper = async (Rm) => { const c = await appOf(Rm, { keeper: kH }), r = await report((b) => c('POST', '/api/agent/browser/audit', { ...b, profile: HP, tabArgv: ['tab', 'new'], tab: { new: true, targetId: 'S19' } }), 'S19'); return { status: r.x.status, told: r.told.map((x) => `${x.browserKey}|${x.profileId}|${x.targetId}`).join() }; };
  const h1 = await byHelper(MUT.load('src/routes/browser.js', rtSrc, 'b134-helper', { same: true })), h2 = await byHelper(MUT.load('src/routes/browser.js', editAnchor(rtSrc, 'browserKey: t.browserKey, profileId, targetId: tabTid });', 'browserKey: f.browserKey, profileId, targetId: tabTid });', 'src/routes/browser.js'), 'b134-helper-parent'));
  ok(h1.status === 200 && h1.told === `${helper}|${HP}|S19`, 'row B-b134: a tab a HELPER opened in its own browser is told under the helper\'s browser id — the view of that browser follows, its parent\'s stays', h1);
  ok(h2.status === 200 && h2.told === `${sB._browserKey}|${HP}|S19`, 'RED (the release\'s id, the conversation\'s own): the helper\'s view hears nothing of it', h2);
  // (3) THE CARD AND THE VIEW NAME ONE PAGE: the REAL bridge's viewTabFor behind the ask's route, over this watch and keeper
  const view = BS.create({ keeper, dialogs: W.dialogs, activeSessions: active, requestAuthed: () => true, log: quiet }); bridges.push(view);
  const Rcard = MUT.load('src/routes/browser.js', rtSrc, 'b134-card', { same: true }); // the routes as they are, in a copy of their own: one setup each
  const ask = await appOf(Rcard, { viewTab: (q) => view.viewTabFor(q) });
  const pageOf = async (words) => { const x = await ask('POST', '/api/agent/browser/takeover-request', { text: words, handle: shared.id }); const rec = x.json.request ? keeper.takeoverRequest(x.json.request.id) : null; return { status: x.status, code: x.json.code || null, id: rec && rec.id, url: rec && rec.url, title: rec && rec.title, tab: rec && rec.targetId, said: JSON.stringify([x.json, keeper.takeoverRequests()]), line: String(x.json.line || '') }; };
  // two tabs of B's own: the one it works in (a target id as the browser's own are), and one that navigated after it
  const WORK = 'B134' + 'C'.repeat(28), work = 'https://app.bank.test/sign-in';
  for (const [id, url] of [[WORK, work], ['S15', 'https://app.bank.test/newer']]) { chrome.addTab(SP, id, url); await watchedTab(SP, id); W.dialogs.bindTab(tB, id); }
  chrome.pageEvent(SP, 'S15', 'Page.frameStartedNavigating', { frameId: 'S15', url: 'https://app.bank.test/newer', navigationType: 'differentDocument', loaderId: 'L15' });
  await until(() => (W.dialogs.ownTabs(tB)[0] || {}).targetId === 'S15', 3000);
  W.dialogs.noteActiveTab(tB, WORK);
  const newest = (W.dialogs.ownTabs(tB)[0] || {}).targetId;
  const c1 = await pageOf('Sign in, please');
  ok(c1.status === 200 && newest === 'S15' && c1.url === work && c1.title === 'T ' + WORK && view.viewTabFor({ sessionId: 'sess-b', browserKey: sB._browserKey, profileId: shared.id, ephemeral: false }) === WORK,
    'row B-b134 (3): the ask\'s card names the page the live view opens on — the tab the agent works in, not the one of its tabs that navigated last', { c1, newest });
  ok(c1.tab === WORK && !c1.said.split('T ' + WORK).join('') /* this fake browser's title of a tab spells its id */.includes(WORK) && !/names no page/.test(c1.line), 'row B-b134 (r15595): the request keeps the TAB itself, for the view to open on — in the keeper\'s record alone: neither the answer nor the rows every client is handed carry its id', { tab: c1.tab, line: c1.line });
  // the page leaves the request when the person does not see it: the record names none, every client and the For-you item hear it once
  const heard = [], off = keeper.onTakeoverRequest((ev) => heard.push(ev.kind)), d1 = keeper.dropRequestPage(c1.id), d2 = keeper.dropRequestPage(c1.id), r1 = keeper.takeoverRequest(c1.id); if (typeof off === 'function') off();
  ok(d1 === true && d2 === false && heard.join() === 'page' && r1.state === 'waiting' && r1.url === '' && r1.title === '' && r1.targetId === '' && !keeper.dropRequestPage('tr-00000000'), 'row B-b134 (3): dropRequestPage — the request stands, its page gone, said once; nothing to drop says nothing', { d1, d2, heard, r1 });
  W.dialogs.moveTab('page-born', { profileId: shared.id }); // the hub no longer knows which of B's two tabs it is on
  const c2 = await pageOf('Sign in, please, once more');
  const TQ = require('../src/browser-takeover-request.js'), item = c2.id ? TQ.itemOf(keeper.takeoverRequest(c2.id)) : { detail: '' };
  ok(c2.id === c1.id && c2.url === '' && c2.title === '' && c2.tab === '' && item.detail.includes(TQ.PAGE_UNKNOWN) && /names no page/.test(c2.line), 'row B-b134 (3): the hub does not know the tab ⇒ the same request, asked again, names no page, the card says that it does not know, and the agent is told so', { c2, detail: item.detail });
  // RED: the release's card — the tab that navigated last, else the lease's last address
  const Rguess = MUT.load('src/routes/browser.js', editAnchor(rtSrc, "const e = id && !anotherHolds(k, t, id) ? D.ownTabs(t).find((x) => String(x.targetId).toUpperCase() === id) : null;", 'const e = D.ownTabs(t)[0] || null;', 'src/routes/browser.js'), 'b134-card-guess');
  const askG = await appOf(Rguess, { viewTab: (q) => view.viewTabFor(q) });
  const x3 = await askG('POST', '/api/agent/browser/takeover-request', { text: 'Sign in, a third time', handle: shared.id }), c3 = x3.json.request ? keeper.takeoverRequest(x3.json.request.id) : {};
  ok(c3.url === (W.dialogs.ownTabs(tB)[0] || {}).url && c3.url !== '', 'RED (the release\'s guess): a page is named where the hub knows none', { url: c3.url });
  const wd = await ask('POST', '/api/agent/browser/takeover-request', { withdraw: true, handle: shared.id });
  ok(wd.status === 200, 'the ask is withdrawn — the rows below find this browser as they did', wd.json);
  chrome.removeTab(SP, 'S15'); chrome.removeTab(SP, WORK); await sleep(60);
}
const HEAD = 'The page keeps navigating by itself and will not settle — ';

try {
  // ═══ ① THE LOOP through the watch ═══
  console.log('— ① the measured loop replayed on a tab: the verb in flight is answered BY THE EVENT');
  await j('POST', '/api/agent/browser/resolve', { handle: '', argv: ['open', 'https://app.bank.test/'], wrapper: true }, as(sA)); // arms the watch (a /resolve's own act)
  ok(W.dialogs.stats().some((x) => x.profileId === own.id && x.state === 'open' && x.tabs >= 1), 'the /resolve armed the watch on the conversation\'s browser (one socket, every tab)', W.dialogs.stats());
  let seventh = 0, n = 0;
  const poll = j('GET', `/api/agent/browser/dialog?profile=${own.id}&wait=15000&loop=1&after=0`, undefined, as(sA)).then((r) => ({ ...r, at: Date.now() }));
  const rp = chrome.replay(OWNP, 'T1', LOOP, { onCommit: () => { n++; if (n === 7) seventh = Date.now(); } });
  const pr = await poll;
  ok(pr.status === 200 && pr.json.loop && pr.json.via === 'event' && pr.json.loop.urls.length === 2 && pr.json.loop.hops === 6 && /^The page keeps navigating by itself/.test(pr.json.loop.text), 'the long-poll of a verb in flight (loop=1) is answered by the loop — the cycle, the hops, THE sentence', pr.json);
  ok(seventh > 0 && pr.at - seventh >= 0 && pr.at - seventh < 300, `…by the event: ${pr.at - seventh} ms after the 7th commit (the 6th page hop) — never a clock`, { at: pr.at, seventh });
  const nav = await j('GET', `/api/agent/browser/dialog?profile=${own.id}&wait=300&loop=1&after=${Date.now()}`, undefined, as(sA));
  ok(nav.status === 200 && !nav.json.loop, 'a NAVIGATION verb (after = its own start) is not woken by the loop that stood before it', nav.json);
  const fct = keeper.factFor({ browserKey: sA._browserKey, sessionId: 'sess-a', variant: 'D', remote: false, active: null });
  ok(fct && fct.stuck && fct.stuck.state === 'loop' && fct.stuck.loop.urls.every((u) => !/[?#]/.test(u)), 'the conversation\'s browser fact carries the loop (the chip, the live view)', fct && fct.stuck);
  await rp;

  // the live view's banner (src/lib/browser-loop-banner.js over a minimal document): the cycle's addresses, KEYED, patched in place
  {
    const { pathToFileURL } = await import('node:url');
    const LB = await import(pathToFileURL(path.join(REPO, 'src/lib/browser-loop-banner.js')).href);
    class Nd { constructor(tag) { this.tagName = tag; this.children = []; this._t = ''; this.className = ''; this.style = {}; this.attrs = {}; this.writes = 0; } appendChild(n) { this.children.push(n); n.parent = this; return n; } remove() { const p = this.parent; if (p) p.children.splice(p.children.indexOf(this), 1); } setAttribute(k, v) { this.attrs[k] = v; } set textContent(v) { this.writes++; this.children = []; this._t = String(v); } get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); } set innerHTML(v) { throw new Error('innerHTML: ' + v); } }
    const doc = { createElement: (t) => new Nd(t) };
    const bn = LB.createLoopBanner(doc);
    const loop = pr.json.loop;
    bn.render(loop, null);
    const lis0 = [...bn.parts.cycle.children];
    const w0 = bn.parts.line.writes;
    ok(bn.el.style.display === '' && lis0.length === 2 && lis0.map((x) => x.textContent).join(' ') === loop.urls.join(' ') && / ↔ /.test(bn.parts.line.textContent) && bn.parts.title.textContent === 'Navigation loop', 'the live view\'s banner shows the loop with its cycle — one row per address (textContent only)', { line: bn.parts.line.textContent, rows: lis0.map((x) => x.textContent) });
    bn.render({ ...loop, hops: loop.hops + 5, sinceMs: loop.sinceMs + 4000 }, null);
    ok([...bn.parts.cycle.children].every((x, i) => x === lis0[i]) && bn.parts.line.writes === w0 && lis0.every((x) => x.writes === 1), 'a fact push with the same cycle PATCHES in place — the same row elements, the line not rewritten (never a rebuilt banner under the pointer)');
    bn.render({ ...loop, urls: [loop.urls[0]] }, null);
    ok(bn.parts.cycle.children.length === 1 && bn.parts.cycle.children[0] === lis0[0] && /keeps reloading/.test(bn.parts.line.textContent), '…a shorter cycle drops the extra row only');
    bn.render(null, null);
    ok(bn.el.style.display === 'none', '…and the banner hides when the loop is over');
  }

  // ═══ ② the CLI while it stands ═══
  console.log('— ② the CLI: a page-waiting verb answers the loop at once; the ways out go direct');
  const opens0 = fake.opens().length;
  let r = await cli(sA, ['snapshot']);
  ok(r.code === 1 && r.out.startsWith(HEAD) && /\[navigation_loop\]/.test(r.err) && !/unknown verb/.test(r.out + r.err) && fake.opens().length === opens0, '`snapshot` while it loops ⇒ [navigation_loop], THE sentence first, the browser CLI never spawned for it', r);
  r = await cli(sA, ['--json', 'click', '@e1']);
  let jr = null; try { jr = JSON.parse(r.out); } catch { jr = null; }
  ok(r.code === 1 && jr && jr.code === 'navigation_loop' && jr.loop && jr.loop.urls.length === 2 && jr.error.startsWith(HEAD), '--json: ONE object {code: navigation_loop, loop, error: the sentence}', r.out);
  const calls0 = chrome.of(OWNP).calls.length;
  r = await cli(sA, ['screenshot', path.join(ROOT, 'loop.png')]);
  const shotCall = chrome.of(OWNP).calls.slice(calls0).find((c) => c.method === 'Page.captureScreenshot');
  ok(r.code === 0 && fs.existsSync(path.join(ROOT, 'loop.png')) && fs.readFileSync(path.join(ROOT, 'loop.png'), 'utf8') === 'fake-png-T1' && shotCall && shotCall.targetId === 'T1' && /\[navigation_loop\]/.test(r.err), '`screenshot` while it loops goes DIRECT (a capture on the looping tab through VibeSpace\'s socket) — the file written where the agent asked; the loop said beside it', r);
  chrome.of(OWNP).shotHang = true;
  r = await cli(sA, ['screenshot', path.join(ROOT, 'loop2.png')]);
  ok(r.code === 1 && /\[no_picture\]/.test(r.err) && /^no picture: the page never drew a frame within 4 s/.test(r.out) && r.ms < 800 + 2500 && !fs.existsSync(path.join(ROOT, 'loop2.png')), `a page that never draws: [no_picture] by name in ${r.ms} ms (the capture bounded — never the browser CLI's 30 s)`, r);
  // lane fleet-image-2 (the fleet e2e's site-reset ③ on a pod's chromium 154, where the loop never painted within 4 s): the
  // answer WITHOUT a picture tells the loop exactly as the answer with one does — the agent screenshotting a looping page
  // learns it loops either way
  ok(/note: .*\[navigation_loop\]/.test(r.err) && r.err.indexOf('[no_picture]') < r.err.indexOf('[navigation_loop]'), '…and the loop is said beside it (`note: … [navigation_loop]`, after [no_picture]) — as the answer with a picture says it', r.err);
  chrome.of(OWNP).shotHang = false;
  r = await cli(sA, ['stop']);
  const stopCall = chrome.of(OWNP).calls.find((c) => c.method === 'Page.stopLoading');
  ok(r.code === 0 && /^stopped the page \(it was in a navigation loop\) — "T T1" — https:\/\/app\.bank\.test|^stopped the page \(it was in a navigation loop\)/.test(r.out) && stopCall && stopCall.targetId === 'T1' && r.ms < 5000, '`stop` ⇒ Page.stopLoading on the looping tab\'s own session (direct), "stopped the page (it was in a navigation loop)"', r);
  const f2 = keeper.factFor({ browserKey: sA._browserKey, sessionId: 'sess-a', variant: 'D', remote: false, active: null });
  ok(!(f2 && f2.stuck), '…and the loop is over at once (the stop marker ends the run)', f2 && f2.stuck);
  r = await cli(sA, ['stop']);
  ok(r.code === 0 && /^nothing of yours was loading — no page was stopped\./.test(r.out), '`stop` with nothing loading says so (no act)', r);
  // verify r4 #5 (LOW, seen twice on the real 0.38.1): Chrome's "Not attached to an active page" to a Page.stopLoading on a page
  // mid-swap made `stop` fail outright (stop_failed) — a transient; the watch asks again briefly, a refusal that stands is still said
  {
    await chrome.replay(OWNP, 'T1', LOOP, { speed: 32 });
    chrome.of(OWNP).stopRefuse = 2;
    const n0 = chrome.of(OWNP).calls.filter((c) => c.method === 'Page.stopLoading').length;
    r = await cli(sA, ['stop']);
    const asked = chrome.of(OWNP).calls.filter((c) => c.method === 'Page.stopLoading').length - n0;
    ok(r.code === 0 && /^stopped the page \(it was in a navigation loop\)/.test(r.out) && asked === 3, `verify r4 #5: a stop Chrome refuses twice as "Not attached to an active page" is asked again and lands (${asked} asks; before: stop_failed at the first)`, { r, asked });
    await chrome.replay(OWNP, 'T1', LOOP, { speed: 32 });
    chrome.of(OWNP).stopRefuse = 99;
    r = await cli(sA, ['stop']);
    ok(r.code === 1 && /Not attached to an active page \[stop_failed\]/.test(r.err) && chrome.of(OWNP).stopRefuse === 99 - 4, 'verify r4 #5: …a refusal that stands through the retries is still said by name (4 asks, ≤ 0.5 s)', { r, left: chrome.of(OWNP).stopRefuse });
    chrome.of(OWNP).stopRefuse = 0;
    const dsrc5 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
    const n5 = "      if (!(r && r.error && /not attached to an active page/i.test(String(r.error.message || '')))) break;";
    ok(dsrc5.includes(n5), 'control setup: the retry rule is found in src/server/browser-dialogs.js');
    const D5 = MUT.load('src/server/browser-dialogs.js', editAnchor(dsrc5, n5, '      break;', "src/server/browser-dialogs.js"), 'r4-no-stop-retry');
    const d5 = D5.create({ keeper, log: quiet, holdersOf, leaseCountOf: (pid) => new Set(holdersOf(pid).map((h) => h.browserKey)).size }); // a bare patched watch over the same keeper (never a rebuilt world: the routes stay on W)
    await d5.arm(own.id);
    await chrome.replay(OWNP, 'T1', LOOP, { speed: 32 });
    chrome.of(OWNP).stopRefuse = 1;
    const st5 = await d5.stopTab({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: true });
    ok(st5.ok === false && st5.code === 'stop_failed', 'CONTROL: a watch that never asks again fails the stop at Chrome\'s first transient refusal — the row above reddens on it', st5);
    chrome.of(OWNP).stopRefuse = 0; d5.shutdown();
    await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
  }
  await chrome.replay(OWNP, 'T1', LOOP);
  // lane site-reset-windows (2.369.202, lane browser-windows): the keeper opens the conversation's tab in a WINDOW OF ITS OWN at
  // attach, so the looping T1 is no longer the browser's only page — the close is the looping tab's alone, no blank one. The
  // only-page rule (a browser left with no page is one the CLI cannot drive again) is judged where it applies, below
  let cmark = chrome.of(OWNP).calls.length;
  r = await cli(sA, ['tab', 'close']);
  let closeCalls = chrome.of(OWNP).calls.slice(cmark).filter((c) => c.method === 'Target.closeTarget' || c.method === 'Target.createTarget');
  ok(r.code === 0 && /^closed the looping tab/.test(r.out) && !/only tab/.test(r.out) && closeCalls.map((c) => c.method).join() === 'Target.closeTarget' && closeCalls[0].params.targetId === 'T1' && chrome.of(OWNP).targets.size >= 1, 'lane site-reset-windows: a bare `tab close` while it loops goes DIRECT — Target.closeTarget on the looping tab alone: the conversation\'s own-window tab (opened at attach) stands beside it, so no blank tab is opened', { r, closeCalls, pages: [...chrome.of(OWNP).targets.keys()] });
  for (const id of [...chrome.of(OWNP).targets.keys()]) chrome.removeTab(OWNP, id);
  chrome.addTab(OWNP, 'T1B', 'https://app.bank.test/login'); await watchedTab(OWNP, 'T1B');
  await chrome.replay(OWNP, 'T1B', LOOP);
  cmark = chrome.of(OWNP).calls.length;
  r = await cli(sA, ['tab', 'close']);
  closeCalls = chrome.of(OWNP).calls.slice(cmark).filter((c) => c.method === 'Target.closeTarget' || c.method === 'Target.createTarget');
  ok(r.code === 0 && /^closed the looping tab/.test(r.out) && /It was the browser's only tab, so a blank one was opened in its place/.test(r.out) && closeCalls.map((c) => c.method).join() === 'Target.createTarget,Target.closeTarget' && closeCalls[1].params.targetId === 'T1B', 'a bare `tab close` while it loops goes DIRECT: a blank tab first (it was the only one), then Target.closeTarget on the looping tab', { r, closeCalls });
  chrome.addTab(OWNP, 'T2', 'https://app.bank.test/home');
  await watchedTab(OWNP, 'T2');   // r4596: the ninth-shape site — the watch enabled it, never a fixed 100 ms
  // the agent MOVED ON (another tab of its appeared after the loop began): a bare `tab close` / a `screenshot` are its
  // current tab's again — the browser CLI's own verbs (the direct route answers no_loop), never the looping tab by surprise
  await chrome.replay(OWNP, 'T2', LOOP);
  chrome.addTab(OWNP, 'T3', 'https://elsewhere.test/'); await watchedTab(OWNP, 'T3');
  r = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'close' }, as(sA));
  const r2 = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'screenshot' }, as(sA));
  const rs2 = await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
  const f3 = keeper.factFor({ browserKey: sA._browserKey, sessionId: 'sess-a', variant: 'D', remote: false, active: null });
  ok(rs2.status === 200 && rs2.json.dialog && rs2.json.dialog.loop === null && f3 && f3.stuck && f3.stuck.state === 'loop', 'the agent moved on to another tab ⇒ its verbs are that tab\'s (the resolve carries no loop — a snapshot runs), while the chip / live view still show the looping tab', { d: rs2.json && rs2.json.dialog, f: f3 && f3.stuck });
  await j('POST', '/api/agent/browser/audit', { profile: own.id, verb: 'snapshot', ok: true }, as(sA));
  const st2 = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
  ok(r.status === 409 && r.json.code === 'no_loop' && r2.status === 409 && r2.json.code === 'no_loop' && chrome.of(OWNP).targets.has('T2') && st2.status === 200 && /^stopped the page \(it was in a navigation loop\)/.test(st2.json.text), 'the agent moved on to another tab ⇒ `tab close` / `screenshot` are its current tab\'s again (no_loop: the browser CLI\'s own verbs) — the looping tab is never closed by surprise; `stop` still stops the loop', { r: r.json, r2: r2.json, st2: st2.json });
  chrome.removeTab(OWNP, 'T3'); await sleep(80);
  // verify r4 #4 (reproduced on the real 0.38.1): a READABLE loop (its pages load between hops — a dashboard refreshing itself)
  // had every reading verb refused with the loop sentence. Now a reading verb RUNS (the browser CLI spawned) with the loop
  // told beside its answer; an acting verb is still answered with the loop at once
  {
    await sleep(330); // the quiet rule (300 ms here) ends T2's replayed loop
    const hop = async (tid, url) => { chrome.pageEvent(OWNP, tid, 'Page.frameRequestedNavigation', { frameId: tid, reason: 'metaTagRefresh', url, disposition: 'currentTab' }); chrome.pageEvent(OWNP, tid, 'Page.frameStartedNavigating', { frameId: tid, url, navigationType: 'differentDocument', loaderId: 'L' }); chrome.pageEvent(OWNP, tid, 'Page.frameNavigated', { frame: { id: tid, url, loaderId: 'L' } }); await sleep(8); chrome.pageEvent(OWNP, tid, 'Page.frameStoppedLoading', { frameId: tid }); await sleep(20); };
    for (let i = 0; i < 7; i++) await hop('T2', 'https://ops.test/dash');
    const fr = keeper.factFor({ browserKey: sA._browserKey, sessionId: 'sess-a', variant: 'D', remote: false, active: null });
    ok(fr && fr.stuck && fr.stuck.state === 'loop' && fr.stuck.loop && fr.stuck.loop.readable === true, 'setup: a loop whose pages load (a dashboard refreshing itself) stands on the conversation\'s tab — readable', fr && fr.stuck);
    r = await cli(sA, ['snapshot']);
    ok(r.code !== 0 && /unknown verb[^\n]*snapshot/.test(r.out + r.err) && /\[navigation_loop\]/.test(r.err) && !r.out.startsWith(HEAD), 'verify r4 #4: `snapshot` on a READABLE loop RUNS (the browser CLI spawned — the fake answers it as unknown) and the loop is told beside its answer, never instead of it', r);
    r = await cli(sA, ['click', '@e1']);
    ok(r.code === 1 && r.out.startsWith(HEAD) && /\[navigation_loop\]/.test(r.err), 'verify r4 #4: …while an ACTING verb is still answered with the loop at once (it would wait for the page to settle)', r);
    await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
    await sleep(100);
  }

  // ═══ ③ site-reset in the conversation's OWN browser ═══
  console.log('— ③ `site-reset` in the conversation\'s own browser: exactly the site\'s cookies and storage');
  const jarA = () => chrome.of(OWNP).jar;
  chrome.of(OWNP).jar = [
    { name: 'sess', value: 'x', domain: 'app.bank.test', path: '/', secure: true },
    { name: 'sso', value: 'x', domain: '.bank.test', path: '/', secure: true },
    { name: 'pref', value: 'x', domain: 'login.bank.test', path: '/', secure: true },
    { name: 'other', value: 'x', domain: '.other.test', path: '/', secure: true },
    { name: 'mail', value: 'x', domain: 'mail.example.test', path: '/', secure: true },
  ];
  r = await j('POST', '/api/agent/browser/site-reset', { profile: own.id, host: 'other.test' }, as(sA));
  ok(r.status === 409 && r.json.code === 'host_not_current' && /site-reset --host other\.test/.test(r.json.remedy) && jarA().length === 5, 'a host none of its tabs is on ⇒ host_not_current, the explicit `--host` named — nothing cleared', r.json);
  r = await j('POST', '/api/agent/browser/site-reset', { profile: own.id, host: 'bad host;' }, as(sA));
  ok(r.status === 400 && r.json.code === 'bad-host', 'a word that is not a host ⇒ bad-host', r.json);
  r = await j('POST', '/api/agent/browser/site-reset', { profile: null, host: 'app.bank.test' }, as(sR));
  ok(r.status === 409 && r.json.code === 'remote_session', 'a conversation on another machine ⇒ remote_session (its browser is that machine\'s)', r.json);
  const calls1 = chrome.of(OWNP).calls.length;
  r = await cli(sA, ['site-reset', 'app.bank.test']);
  const cc = chrome.of(OWNP).calls.slice(calls1);
  const dels = cc.filter((c) => c.method === 'Network.deleteCookies');
  const clears = cc.filter((c) => c.method === 'Storage.clearDataForOrigin');
  ok(r.code === 0 && /^cleared app\.bank\.test's stored login: 2 cookies \(app\.bank\.test: 1, \.bank\.test: 1\)/.test(r.out) && /HTTP cache is shared by every site and was left/.test(r.out), 'the agent\'s `site-reset app.bank.test` answers what it cleared: 2 cookies, named by domain; the HTTP cache said to be left', r);
  ok(jarA().map((c) => c.name).sort().join() === 'mail,other,pref' && dels.length === 2 && dels.every((c) => c.sessionId), 'EXACTLY the cookies the host receives went (its host-only one + the parent domain\'s), each on a page\'s session — a sibling\'s host-only cookie, another site\'s, untouched', { jar: jarA(), dels });
  ok(clears.length >= 2 && clears.every((c) => c.sessionId && /local_storage/.test(c.params.storageTypes) && !/cookies/.test(c.params.storageTypes)) && clears.some((c) => c.params.origin === 'https://app.bank.test'), 'its origins\' storage cleared ON A PAGE\'S SESSION (the browser endpoint answers Internal error — measured)', clears);
  ok(cc.some((c) => c.method === 'DOMStorage.clear' && c.targetId === 'T2' && c.params.storageId.securityOrigin === 'https://app.bank.test' && c.params.storageId.isLocalStorage === false) && !cc.some((c) => /clearBrowserCookies|Storage\.clearCookies/.test(c.method)), 'session storage of its open tab at that origin; never a whole-browser clear', cc.map((c) => c.method));

  // ═══ ④ a SHARED profile: ONE proposal, the user's Approve ═══
  console.log('— ④ a shared profile: `site-reset` files ONE proposal; the user\'s Approve runs exactly the frozen pair');
  await keeper.attach({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', by: 'user' });
  await keeper.attach({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', by: 'user' });
  keeper.tell(sA._browserKey); keeper.tell(sB._browserKey); // what each was told of its set (the one-time profile_changed is §3.8's own suite)
  const SHP = new URL(keeper.browserOf(shared.id).cdpUrl).pathname;
  chrome.addTab(SHP, 'S1', 'https://app.bank.test/login');
  chrome.of(SHP).jar = [{ name: 'sess', value: 'old', domain: 'app.bank.test', path: '/', secure: true }, { name: 'keep', value: 'x', domain: 'mail.example.test', path: '/', secure: true }];
  r = await cli(sA, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']);
  const pid = (/\(proposal (sr-[0-9a-f]{8})\)/.exec(r.out) || [])[1];
  const e0 = pid ? keeper.proposalEntry(pid) : null;
  ok(r.code === 0 && pid && e0 && e0.proposal.kind === 'site-reset' && e0.proposal.state === 'open' && e0.proposal.holders === 2 && e0.proposal.site === 'app.bank.test' && e0.proposal.profileId === shared.id && /Tell the user in ONE sentence that the card waits — then stop: do NOT clear it another way/.test(r.out), 'on a shared profile the verb files ONE proposal (2 conversations named) and tells the agent to say so and stop', { out: r.out, err: r.err, p: e0 && e0.proposal });
  ok(chrome.of(SHP).jar.length === 2, '…and clears NOTHING itself');
  const ops0 = cardOps('sess-a', pid);
  const card0 = ops0[0] && ops0[0].message && ops0[0].message.content[0];
  const L = SW.proposalLines(card0 || {});
  ok(ops0.length === 1 && ops0[0].op === 'create' && card0.type === 'browser_proposal' && card0.kind === 'site-reset' && card0.digest === e0.proposal.digest && SW.lineText(L.claim) === 'The agent proposes clearing app.bank.test\'s login and stored data in the profile "Bank shared".' && L.plan.map(SW.lineText).includes('Every conversation using this profile (2) will be signed out of app.bank.test — and so will you when you browse in it.'), 'ONE card op in the chat: the owner\'s words (what, where, who is signed out), the digest of every word it prints', { card0, words: [L.claim, ...L.plan].map(SW.lineText) });
  const item = W.todos.get(e0.proposal.itemId || keeper.proposalEntry(pid).proposal.itemId || '');
  ok(item && item.origin === 'browser' && item.action.type === 'browser-proposal' && item.action.id === pid && item.action.shown === e0.proposal.digest && item.i18n.detail.length === 1 + L.plan.length, 'ONE For-you item: the same words line for line, its Approve names the proposal + the digest', item);
  r = await cli(sA, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']);
  ok(r.code === 0 && new RegExp(`the same card still waits for the user \\(proposal ${pid}`).test(r.out) && cardOps('sess-a', pid).length === 1, 'asking again while it stands: the SAME card (no second op, no second item)', r.out);
  for (const [m, p] of [['POST', `/api/browser/proposals/${pid}/approve`], ['POST', `/api/browser/proposals/${pid}/reject`], ['GET', `/api/browser/proposals/${pid}`]]) {
    const x = await j(m, p, m === 'POST' ? { shown: e0.proposal.digest } : undefined, as(sA));
    ok(x.status === 403 && x.json.code === 'agent_forbidden', `${m} ${p.replace(pid, ':id')} with an agent's bearer ⇒ 403 agent_forbidden`, x);
  }
  r = await j('POST', `/api/browser/proposals/${pid}/approve`, { shown: 'pd-00000000' });
  ok(r.status === 409 && r.json.code === 'proposal_changed' && keeper.proposalEntry(pid).proposal.state === 'open', 'an Approve naming another card\'s digest ⇒ 409 proposal_changed, nothing ran', r.json);
  r = await j('POST', `/api/browser/proposals/${pid}/approve`, {});
  ok(r.status === 400 && r.json.code === 'shown_required', 'an Approve naming no card ⇒ 400 shown_required');
  // the browser does not run when the user presses Approve: the clearer starts it (said on the card), then clears
  // verify r3 #2: a persisted witness (a tab the watch attributed to a lease) dies with the browser — the stop prunes it
  const prunedBefore = keeper.noteOwnTab(shared.id, sB._browserKey, 'PRUNE1') && keeper.holderTabs(shared.id, sB._browserKey).includes('PRUNE1');
  await keeper.stop(shared.id, { why: 'test: stopped before the Approve' }).catch(() => {});
  ok(prunedBefore && !keeper.holderTabs(shared.id, sB._browserKey).includes('PRUNE1') && keeper.noteOwnTab(own.id, sA._browserKey, 'X') === true && keeper.noteOwnTab(shared.id, 'bk-nobody', 'X') === false, 'verify r3 #2: a witnessed tab written on a lease (noteOwnTab) is dropped when its browser STOPS; a key with no lease records nothing', { prunedBefore, after: keeper.holderTabs(shared.id, sB._browserKey) });
  keeper.forgetOwnTab(own.id, sA._browserKey, 'X');
  await W.dialogs.disarm(shared.id);
  // THE CARD SHOWS A STEP ONCE IT IS ON DISK (the keeper's cardOnLanding), and then what stands by that time: a step that the next one overtakes is never shown. A browser that starts sooner than the disk writes left no
  // «starting the browser» on it (one hosted run of 2.369.464, first try). So the start waits here until the card has said it; and `done`, too, is on the card a moment behind the record
  const start0 = keeper.start, onCard = (is) => until(() => { const c = cardOps('sess-a', pid).at(-1); return !!c && !!c.fields && is(c.fields.content[0]); }, 8000); let saidFirst = null;
  keeper.start = async (...a) => { saidFirst = await onCard((c) => !!c.progress && c.progress.step === 'start'); return start0(...a); };
  r = await j('POST', `/api/browser/proposals/${pid}/approve`, { shown: e0.proposal.digest });
  const SHP2 = await until(() => { const b = keeper.browserOf(shared.id); return b && b.state === 'ready' && b.cdpUrl ? new URL(b.cdpUrl).pathname : null; }, 13000);
  if (SHP2 && SHP2 !== SHP) { chrome.addTab(SHP2, 'S1', 'https://app.bank.test/login'); chrome.of(SHP2).jar = chrome.of(SHP).jar; }
  const done = await until(() => { const e = keeper.proposalEntry(pid); return e && ['done', 'failed'].includes(e.proposal.state) ? e : null; }, 8000); keeper.start = start0;
  const jarS = chrome.of(SHP2 || SHP).jar;
  ok(r.status === 200 && done && done.proposal.state === 'done' && done.proposal.outcome.code === 'cleared' && done.proposal.outcome.cookies === 1 && jarS.map((c) => c.name).join() === 'keep', 'the user\'s Approve ran EXACTLY the frozen pair: app.bank.test\'s cookie gone from "Bank shared", another site\'s kept', { r: r.json, p: done && done.proposal, jarS });
  await onCard((c) => c.state === 'done'); const opsP = cardOps('sess-a', pid);
  ok(saidFirst === true && opsP.filter((o) => o.op === 'create').length === 1 && opsP.slice(1).every((o) => o.op === 'edit' && Object.keys(o.fields).join() === 'content') && opsP.some((o) => o.op === 'edit' && o.fields.content[0].progress && o.fields.content[0].progress.step === 'start') && opsP.at(-1).fields.content[0].state === 'done', 'THE CARD: created once, every change an in-place edit — "starting the browser" (it did not run), before it starts, then done', opsP.map((o) => o.op + ':' + (o.fields ? o.fields.content[0].state + '/' + (o.fields.content[0].progress ? o.fields.content[0].progress.step : '') : '')));
  const tellCall = W.ladder.calls.find((c) => /^Approved: app\.bank\.test's stored login was cleared in the profile "Bank shared" \(1 cookie/.test(c.text));
  ok(tellCall && tellCall.opts.noWake === true && tellCall.cid === sA.claudeSessionId && W.ladder.stash.some((s) => /stored login was cleared/.test(s.text)), 'the agent told for free (noWake — its next turn), never a wake', { calls: W.ladder.calls.map((c) => c.text.slice(0, 80)), stash: W.ladder.stash.length });
  ok(W.broadcasts.some((m) => m.type === 'browser-site-reset' && m.profileId === shared.id && m.host === 'app.bank.test' && m.cookies === 1), 'the holders\' live views get ONE notice (browser-site-reset for this profile)', W.broadcasts.map((m) => m.type));
  ok(W.todos.get(item.id).status === 'done', 'the For-you item is answered');

  // ═══ ⑤ Reject; a stale card ═══
  console.log('— ⑤ Reject is said once at the next navigation; more holders than the card said runs nothing');
  await sleep(300); // A goes quiet: B may drive the shared browser now
  r = await cli(sB, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']);
  const pid2 = (/\(proposal (sr-[0-9a-f]{8})\)/.exec(r.out) || [])[1];
  ok(!!pid2, 'the other conversation on the shared profile asks too: its own card', r);
  r = await j('POST', `/api/browser/proposals/${pid2}/reject`, {});
  ok(r.status === 200 && keeper.proposalEntry(pid2).proposal.state === 'rejected', 'the user\'s Reject', r.json);
  let au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, profile: shared.id, url: 'https://app.bank.test/login' }, as(sB));
  ok(au.status === 200 && au.json.proposalRejected && /^the user rejected clearing app\.bank\.test's stored login in the profile "Bank shared"/.test(au.json.proposalRejected.text), 'the agent hears it at its next navigation to the host', au.json);
  au = await j('POST', '/api/agent/browser/audit', { verb: 'open', ok: true, profile: shared.id, url: 'https://app.bank.test/login' }, as(sB));
  ok(au.status === 200 && !au.json.proposalRejected, '…once');
  chrome.of(SHP2 || SHP).jar.push({ name: 'sess', value: 'again', domain: 'app.bank.test', path: '/', secure: true });
  r = await cli(sB, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']);
  const pid3 = (/\(proposal (sr-[0-9a-f]{8})\)/.exec(r.out) || [])[1];
  ok(pid3 && pid3 !== pid2, 'after a told rejection the next ask is a NEW card', r.out);
  await keeper.attach({ profileId: shared.id, browserKey: sC._browserKey, sessionId: 'sess-c', by: 'user' });
  keeper.tell(sC._browserKey);
  const e3 = keeper.proposalEntry(pid3);
  r = await j('POST', `/api/browser/proposals/${pid3}/approve`, { shown: e3.proposal.digest });
  const d3 = await until(() => { const e = keeper.proposalEntry(pid3); return e && ['done', 'failed'].includes(e.proposal.state) ? e : null; }, 5000);
  ok(d3 && d3.proposal.state === 'failed' && d3.proposal.outcome.code === 'proposal_stale' && /3 conversations use "Bank shared" now — this card said 2; nothing was cleared/.test(d3.proposal.outcome.error) && chrome.of(SHP2 || SHP).jar.some((c) => c.value === 'again'), 'a third conversation joined before the press ⇒ proposal_stale, NOTHING cleared (the card never named it)', d3 && d3.proposal);

  // ═══ ⑤b verify r1: a SHARED browser nobody's live view shows — no stranger's tab is acted on, nothing of theirs is read ═══
  console.log('— ⑤b verify r1: on a shared browser with no live view open, a conversation acts on NO tab it cannot prove its own');
  {
    const SP = SHP2 || SHP;
    chrome.addTab(SP, 'S9', 'https://app.bank.test/login');
    await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['snapshot'], wrapper: true }, as(sA)); // arms the watch
    await watchedTab(SP, 'S9');
    await chrome.replay(SP, 'S9', LOOP, { speed: 32 });
    const stops0 = chrome.of(SP).calls.filter((c) => c.method === 'Page.stopLoading').length;
    r = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sB));
    ok(r.status === 409 && r.json.code === 'not_watched' && r.json.why === 'unattributed' && /does not know which tab of this shared browser is yours/.test(r.json.error) && /tab close/.test(r.json.remedy) && chrome.of(SP).calls.filter((c) => c.method === 'Page.stopLoading').length === stops0, 'conversation B\'s `stop` on the shared browser (nobody\'s live view open, no tab pinned): REFUSED by name with the way out — Page.stopLoading never sent to the looping tab (before: it stopped whatever looped or loaded, another conversation\'s page or the user\'s own)', r.json);
    r = await j('POST', '/api/agent/browser/site-reset', { profile: shared.id, host: 'app.bank.test' }, as(sA));
    ok(r.status === 409 && r.json.code === 'host_not_current' && /could not read your current tab's address/.test(r.json.error) && !/\(app\.bank\.test\)/.test(r.json.error) && /--host app\.bank\.test/.test(r.json.remedy), 'the bare `site-reset <host>` there: the current-tab check reads NO stranger\'s address (before: every tab of the browser was "yours") — refused with the --host way', r.json);
    const fA = W.dialogs.factFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false });
    ok(fA.unattributed === true && fA.loop === null && fA.loopAny === null && fA.loopShared === true, 'the loop on the unattributed tab is nobody\'s fact (a page\'s addresses are its content — never another conversation\'s) — but THAT a tab of the browser loops is said (`loopShared`, a kind only)', { u: fA.unattributed, l: fA.loop, s: fA.loopShared });
    // verify r1 (the silent incident): a verb of A that TIMED OUT there is told, without an address, with the way out
    const auA = await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'snapshot', ok: false, timedOut: true }, as(sA));
    ok(auA.status === 200 && auA.json.dialog && auA.json.dialog.loopShared === true && auA.json.dialog.loop === null && !/bank\.test/.test(JSON.stringify(auA.json.dialog)), 'the audit of a timed-out verb on the unattributed shared browser says `loopShared` and carries NO address', auA.json.dialog);
    // (the CLI's shared-loop sentence pin of data/bin/vibespace-browser: MOVED to the fast scripts/test-browser-site-reset-pins.mjs — lane lg-text-legs-2, B-94d3: a leg that reads only source text runs in every lane's gate)
    // attribution from the keeper's own knowledge (the production wiring unions it with a live view's active target)
    const ht = keeper.holderTabs(shared.id, sA._browserKey);
    const leaseA = keeper.leasesFor(sA._browserKey).find((l) => l.profileId === shared.id);
    ok(Array.isArray(ht) && ht.every((x) => typeof x === 'string') && (!leaseA || !leaseA.targetId || ht.includes(String(leaseA.targetId))) && keeper.holderTabs(shared.id, 'bk-nobody').length === 0, 'keeper.holderTabs: a holder\'s pinned tab (strings; nothing for an unknown key)', { ht, lease: leaseA && leaseA.targetId });
    // verify r2 (the revert table): the row above was vacuous without a pinned tab — pin one through the keeper's own re-open
    const pinned = await keeper.openInLease({ profileId: shared.id, browserKey: sB._browserKey, url: 'https://app.bank.test/pinned' });
    const htB = keeper.holderTabs(shared.id, sB._browserKey);
    W.dialogs.setTabsOf((q) => keeper.holderTabs(q && q.profileId, q && q.browserKey) || []); // the production wiring's shape (src/server/mounts-plugins-wiring.js)
    const scPin = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
    W.dialogs.setTabsOf(null);
    ok(pinned.ok && pinned.targetId && htB.length === 1 && htB[0] === String(pinned.targetId) && scPin instanceof Set && scPin.has(String(pinned.targetId)) && !keeper.holderTabs(shared.id, sA._browserKey).includes(String(pinned.targetId)), 'verify r2: a lease\'s pinned tab (the keeper\'s own `tab new` under its session) is in holderTabs and in its scope — and in no other holder\'s', { pinned, htB, scope: [...(scPin || [])] });
    W.dialogs.setTabsOf((q) => (q.browserKey === sA._browserKey ? ['S9'] : []));
    r = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sB));
    const rA = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sA));
    ok(r.status === 409 && r.json.why === 'unattributed' && rA.status === 200 && /^stopped the page \(it was in a navigation loop\)/.test(rA.json.text) && chrome.of(SP).calls.filter((c) => c.method === 'Page.stopLoading').length === stops0 + 1, 'with the tab ATTRIBUTED to A (its live view / pinned tab / mediated lease): A\'s `stop` stops it, B\'s is still refused', { b: r.json, a: rA.json });
    W.dialogs.setTabsOf(null);
    chrome.removeTab(SP, 'S9'); await sleep(80);
    // verify r2 (reproduced on the real 0.38.1): the conversation's OWN tab — the one its `tab new` opened between its /resolve
    // and its /audit — was nobody's here, so its own loop was never its fact (its `snapshot` answered "(empty page)", its `stop`
    // was refused). THE CREATION WITNESS through the routes: A's verb in flight, a tab appears ⇒ A's; its loop cuts A's verb
    await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['tab', 'new', 'https://app.bank.test/login'], wrapper: true }, as(sA));
    chrome.addTab(SP, 'S10', 'https://app.bank.test/login'); await watchedTab(SP, 'S10');
    await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'tab', ok: true }, as(sA));
    const scA = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false }), scB = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
    ok(scA instanceof Set && scA.has('S10') && scB instanceof Set && !scB.has('S10'), 'verify r2: a tab that appeared between A\'s /resolve and /audit (its `tab new`) is A\'s — in its scope, never B\'s', { a: [...(scA || [])], b: [...(scB || [])] });
    await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['snapshot'], wrapper: true }, as(sA));
    const wake = fetch(API + `/api/agent/browser/dialog?profile=${shared.id}&wait=6000&loop=1&after=0`, { headers: as(sA) }).then((x) => x.json());
    await chrome.replay(SP, 'S10', LOOP, { speed: 32 });
    const wk = await wake;
    ok(wk && wk.loop && wk.via === 'event' && /pd\/|bank\.test/.test(JSON.stringify(wk.loop.urls)), 'verify r2: the loop on its witnessed tab WAKES its verb in flight (the long-poll answers at the event, never the 25 s timeout)', wk);
    const auW = await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'snapshot', ok: false, loop: 'cut' }, as(sA));
    ok(auW.json.dialog && auW.json.dialog.loop && auW.json.dialog.unattributed === false && auW.json.dialog.loopShared === false, 'verify r2: …and the audit names it as A\'s own loop (not `unattributed`, not `loopShared`)', auW.json.dialog);
    r = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sB));
    const rA2 = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sA));
    ok(r.status === 409 && r.json.why === 'unattributed' && rA2.status === 200 && /^stopped the page \(it was in a navigation loop\)/.test(rA2.json.text), 'verify r2: A\'s `stop` lands on its own tab; B\'s is still refused by name', { b: r.json, a: rA2.json });
    // a tab born AFTER A's audit (no verb of anybody in flight on this browser) is nobody's — the audit ends the witness window
    // on THIS browser (the route hands the profile to verbEnded; A's verbs on its own browser are no witness here)
    await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
    chrome.addTab(SP, 'S11', 'https://app.bank.test/late'); await watchedTab(SP, 'S11');
    await j('POST', '/api/agent/browser/audit', { profile: own.id, verb: 'snapshot', ok: true }, as(sA));
    const scA2 = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
    ok(scA2 instanceof Set && !scA2.has('S11') && scA2.has('S10'), 'verify r2: a tab born after A\'s audit on the shared browser (A\'s verb then runs on its OWN browser) is nobody\'s — the witness window is per browser and ends at the audit', [...(scA2 || [])]);
    // verify r3 #2 (reproduced on the real 0.38.1): the witness lived in memory per watch — a VibeSpace restart mid-loop made A's
    // own tab nobody's again (`stop` refused `unattributed`, its loop `loopShared`; the user restarts on every Update). THE
    // PERSISTED WITNESS: the watch writes it on the lease record (`l.tabs`, the keeper's registry on disk); a keeper + watch
    // rebuilt from that disk attribute the tab at once, through the production wiring's `tabsOf` (holderTabs)
    const htA3 = keeper.holderTabs(shared.id, sA._browserKey), htB3 = keeper.holderTabs(shared.id, sB._browserKey);
    ok(htA3.includes('S10') && !htB3.includes('S10') && !htA3.includes('S11') && (keeper.list().leases.find((l) => l.profileId === shared.id && l.browserKey === sA._browserKey) || {}).tabs?.includes('S10'), 'verify r3 #2: the witnessed tab is WRITTEN on A\'s lease record (holderTabs names it; never on B\'s; a nobody\'s tab on neither)', { htA3, htB3 });
    const rebuilt = async (Kmod) => {
      const k2 = Kmod.create({ ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(chrome.port) }), serverSetting: (k) => settings[k], liveKeys: () => new Set([...active.values()].map((s) => s._browserKey)), install: false, log: quiet, hostKnown: () => false, driveHoldMs: 200 });
      const h2 = (pid) => (k2.list().leases || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => ({ browserKey: l.browserKey, sessionId: l.sessionId || null, ephemeral: !!l.ephemeral }));
      const d2 = D.create({ keeper: k2, log: quiet, holdersOf: h2, leaseCountOf: (pid) => new Set(h2(pid).map((h) => h.browserKey)).size, tabsOf: (q) => k2.holderTabs(q && q.profileId, q && q.browserKey) || [] });
      const armed = await d2.arm(shared.id);
      const sc = d2.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
      const ownB = d2.ownsTab({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false }, 'S10');
      await chrome.replay(SP, 'S10', LOOP, { speed: 32 }); // Chrome kept looping through the restart: the rebuilt watch records the hops afresh
      const fA = d2.factFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false });
      const st = await d2.stopTab({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
      d2.shutdown(); k2.shutdown();
      return { armed: armed.ok, a: sc instanceof Set ? [...sc] : sc, ownB: ownB.code || 'ok', loop: !!(fA.loop && fA.loop.targetId === 'S10'), unattributed: fA.unattributed, loopShared: fA.loopShared, st: st.ok ? (st.targetId === 'S10' ? 'stopped' : 'nothing') : st.code + ':' + st.why };
    };
    const rb = await rebuilt(K);
    ok(rb.armed && rb.a.includes('S10') && rb.ownB === 'not_your_tab' && rb.loop && rb.unattributed === false && rb.loopShared === false && rb.st === 'stopped', 'verify r3 #2: a keeper + watch REBUILT FROM DISK (the restart) still hold A\'s tab as A\'s — in its scope, refused to B, its loop its own fact, its `stop` lands (before: nobody\'s — `stop` refused unattributed, the loop `loopShared`)', rb);
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const kNeedle = '{ if (l.targetId) out.add(String(l.targetId)); for (const t of (Array.isArray(l.tabs) ? l.tabs : [])) if (t) out.add(String(t)); }';
    ok(ksrc.includes(kNeedle), 'control setup: the persisted witness read is found in src/server/browser-keeper.js holderTabs');
    const cb = await rebuilt(MUT.load('src/server/browser-keeper.js', editAnchor(ksrc, kNeedle, '{ if (l.targetId) out.add(String(l.targetId)); }', "src/server/browser-keeper.js"), 'r3-no-persisted-witness'));
    ok(cb.armed && !cb.a.includes('S10') && cb.ownB === 'ok' && cb.loop === false && cb.st !== 'stopped', 'CONTROL: a keeper whose holderTabs reads no persisted witness leaves the rebuilt watch blind to A\'s tab (the r2 shape after a restart) — the row above reddens on it', cb);
    chrome.removeTab(SP, 'S10'); chrome.removeTab(SP, 'S11'); await sleep(80);
    const gone = await (async () => { for (let i = 0; i < 50; i++) { if (!keeper.holderTabs(shared.id, sA._browserKey).includes('S10')) return true; await sleep(20); } return false; })();
    ok(gone, 'verify r3 #2: the persisted witness goes with the tab (the watch forgets it on Target.targetDestroyed)', keeper.holderTabs(shared.id, sA._browserKey));
    // verify r4 #3 (reproduced on the real 0.38.1): a HEALED browser (Chrome killed, relaunched by its daemon: new target ids) kept
    // the dead ids on every lease — no lease event fires on a relaunch and the dead socket sends no targetDestroyed — so a
    // ghost-only scope read as attributed: `stop` said "nothing of yours was loading" while the conversation had no tab at all.
    // A watch's first look at its browser prunes the witness to the tabs the browser HAS; the keeper's replacement drops it whole
    {
      chrome.addTab(SP, 'S12', 'https://app.bank.test/live'); await watchedTab(SP, 'S12');
      keeper.noteOwnTab(shared.id, sA._browserKey, 'GHOST1'); keeper.noteOwnTab(shared.id, sA._browserKey, 'S12'); keeper.noteOwnTab(shared.id, sB._browserKey, 'GHOST2');
      const before = { a: keeper.holderTabs(shared.id, sA._browserKey), b: keeper.holderTabs(shared.id, sB._browserKey) };
      // (主开发 r183/r215: a RESTART states its stop — the store as the running keeper left it LANDS first, never left to the next keeper's load)
      { const r0 = require('../src/store-writer.js').storeWriter().flushSync(); if (r0.deferred || (r0.left && r0.left.length)) throw new Error('the registry did not land before the restart: ' + JSON.stringify(r0.left)); }
      const k3 = K.create({ ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(chrome.port) }), serverSetting: (k) => settings[k], liveKeys: () => new Set([...active.values()].map((s) => s._browserKey)), install: false, log: quiet, hostKnown: () => false, driveHoldMs: 200 });
      const h3 = (pid) => (k3.list().leases || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => ({ browserKey: l.browserKey, sessionId: l.sessionId || null, ephemeral: !!l.ephemeral }));
      const d3 = D.create({ keeper: k3, log: quiet, holdersOf: h3, leaseCountOf: (pid) => new Set(h3(pid).map((h) => h.browserKey)).size, tabsOf: (q) => k3.holderTabs(q && q.profileId, q && q.browserKey) || [] });
      const armed3 = await d3.arm(shared.id, { budgetMs: 3000 });
      const after = { a: k3.holderTabs(shared.id, sA._browserKey), b: k3.holderTabs(shared.id, sB._browserKey) };
      ok(armed3.ok && before.a.includes('GHOST1') && before.a.includes('S12') && before.b.includes('GHOST2') && !after.a.includes('GHOST1') && after.a.includes('S12') && !after.b.includes('GHOST2') && k3.pruneOwnTabs(shared.id, ['S12']) === 0, 'verify r4 #3: a watch\'s first look (a restart, a healed browser) prunes every lease\'s persisted witness to the tabs the browser has — the live tab kept, the ghosts gone from both leases, nothing to prune twice', { before, after });
      d3.shutdown(); k3.shutdown();
      const ksrc3 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
      const pn = "      const kept = l.tabs.filter((t) => live.has(String(t)));";
      ok(ksrc3.includes(pn), 'control setup: the prune is found in src/server/browser-keeper.js pruneOwnTabs');
      const Kc3 = MUT.load('src/server/browser-keeper.js', editAnchor(ksrc3, pn, '      const kept = l.tabs;', "src/server/browser-keeper.js"), 'r4-no-prune');
      keeper.noteOwnTab(shared.id, sA._browserKey, 'GHOST3');
      { const r0 = require('../src/store-writer.js').storeWriter().flushSync(); if (r0.deferred || (r0.left && r0.left.length)) throw new Error('the registry did not land before the restart: ' + JSON.stringify(r0.left)); }
      const kc = Kc3.create({ ...socketPlaces(), dataDir: DATA, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: AB, FAKE_AB_CDP_PORT: String(chrome.port) }), serverSetting: (k) => settings[k], liveKeys: () => new Set([...active.values()].map((s) => s._browserKey)), install: false, log: quiet, hostKnown: () => false, driveHoldMs: 200 });
      const hc = (pid) => (kc.list().leases || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => ({ browserKey: l.browserKey, sessionId: l.sessionId || null, ephemeral: !!l.ephemeral }));
      const dc = D.create({ keeper: kc, log: quiet, holdersOf: hc, leaseCountOf: (pid) => new Set(hc(pid).map((h) => h.browserKey)).size, tabsOf: (q) => kc.holderTabs(q && q.profileId, q && q.browserKey) || [] });
      await dc.arm(shared.id, { budgetMs: 3000 });
      const scC = dc.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
      ok(kc.holderTabs(shared.id, sA._browserKey).includes('GHOST3') && scC instanceof Set && scC.has('GHOST3'), 'CONTROL: a keeper that keeps the ghosts leaves a dead id in the conversation\'s scope after the connect — the row above reddens on it', { tabs: kc.holderTabs(shared.id, sA._browserKey) });
      dc.shutdown(); kc.shutdown();
      keeper.forgetOwnTab(shared.id, sA._browserKey, 'GHOST3'); keeper.forgetOwnTab(shared.id, sA._browserKey, 'S12'); chrome.removeTab(SP, 'S12'); await sleep(60);
    }
    // verify r4 #1 (reproduced on the real 0.38.1): B's `tab new` while A's verb was in flight ⇒ TWO in flight ⇒ nobody's (B never
    // told of a loop there, its `stop` found nothing). THE ACK BINDS through the shipped CLI: the audit carries the id the binary's
    // ack named (text form: `tab list --json`'s active tab; `--json`: data.targetId) and the route binds it
    {
      const binds = []; const origBind = W.dialogs.bindTab; W.dialogs.bindTab = (t, id) => { binds.push({ bk: t.browserKey, id }); return origBind(t, id); };
      // lane site-reset-windows (2.369.202, lane browser-windows): this shared profile's `tab new` is FENCED — the keeper opens it in
      // the holder's own window over CDP (the last row of this block); the binary's ack (text form / --json) serves the UNFENCED path
      // (own browser, mediated, remote), so these rows drive a CLI copy without the fence — the path that ack exists for
      const cliSrcU = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
      ok(cliSrcU.includes("const tabFenced = r.kind === 'attachment' && !r.mediated;"), 'control setup: the tab fence is found in data/bin/vibespace-browser (the unfenced copy)');
      const binU = MUT.write('data/bin/vibespace-browser', editAnchor(cliSrcU, "const tabFenced = r.kind === 'attachment' && !r.mediated;", 'const tabFenced = false;', "data/bin/vibespace-browser"), 'r4-unfenced', { esm: false });
      await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['open', 'https://app.bank.test/slow'], wrapper: true }, as(sA)); // A in flight (no audit yet)
      await sleep(215); // the suite's 200 ms drive hold lapses (one driver at a time); A's verb is still IN FLIGHT for the witness (no audit)
      const opens0 = fake.opens().length;
      let rb = await cli(sB, ['tab', 'new', 'https://app.bank.test/b-own'], { bin: binU });
      const ob = fake.opens().slice(opens0).find((o) => o.verb === 'tab new');
      const nb = fake.opens().slice(opens0).length;
      ok(rb.code === 0 && ob && binds.length === 1 && binds[0].bk === sB._browserKey && binds[0].id === ob.targetId && nb === 1, 'verify r4 #1 (the unfenced path): a `tab new` in text form — the CLI asks the session\'s `tab list --json` for the active tab and the audit binds that id to B (one tab opened, one bind, B\'s key)', { rb: rb.code, err: rb.err.slice(0, 300), ob, binds, nb });
      rb = await cli(sB, ['tab', 'new', 'https://app.bank.test/b-two', '--json'], { bin: binU }); // (the fake reads its verb positionally; the CLI reads --json anywhere)
      const ob2 = fake.opens().slice(-1)[0];
      ok(rb.code === 0 && binds.length === 2 && binds[1].id === ob2.targetId && binds[1].bk === sB._browserKey, 'verify r4 #1: …and in `--json` form the binary\'s own ack (data.targetId) is read — no second spawn', { rb: rb.code, err: rb.err.slice(0, 300), out: rb.out.slice(0, 200), ob2, binds });
      // the watch binds a tab it HAS: the fake chrome gets the next id the fake binary will print, then B's `tab new` during A's verb
      const nsOf = ob.ns, nNext = Number(ob2.targetId.split('-').pop()) + 1;
      chrome.addTab(SP, `t-${nsOf}-${nNext}`, 'https://app.bank.test/b-three'); await watchedTab(SP, `t-${nsOf}-${nNext}`);   // r4596: the watch HAS the tab before B's ack binds it
      const scN0 = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
      rb = await cli(sB, ['tab', 'new', 'https://app.bank.test/b-three'], { bin: binU });
      const scN = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
      const scNA = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
      ok(rb.code === 0 && !scN0.has(`t-${nsOf}-${nNext}`) && scN.has(`t-${nsOf}-${nNext}`) && !scNA.has(`t-${nsOf}-${nNext}`) && (keeper.list().leases.find((l) => l.profileId === shared.id && l.browserKey === sB._browserKey) || {}).tabs?.includes(`t-${nsOf}-${nNext}`), 'verify r4 #1: a tab born while TWO verbs were in flight (nobody\'s by the witness) is B\'s once B\'s ack names it — in B\'s scope, never A\'s, on B\'s lease record', { before: [...scN0], after: [...scN], a: [...scNA] });
      await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'open', ok: true }, as(sA));
      W.dialogs.bindTab = origBind;
      // CONTROL: a CLI copy that hands no ack over — the tab stays nobody's under two verbs in flight
      const cliSrc0 = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
      const ackNeedle = "...(tabAck ? { tab: { new: true, targetId: tabAck.targetId } } : {}),";
      ok(cliSrc0.includes(ackNeedle), 'control setup: the ack field is found in data/bin/vibespace-browser');
      // 2.369.199 integration: a shared profile's `tab new` is the SERVER's since lane browser-resume C (the route binds the binary's
      // ack itself) — the CLI's own ack serves the unfenced path, so the copy takes the fence off too and hands no ack over
      const fenceNeedle = "const tabFenced = r.kind === 'attachment' && !r.mediated;";
      ok(cliSrc0.includes(fenceNeedle), 'control setup: the tab fence is found in data/bin/vibespace-browser');
      const binC = MUT.write('data/bin/vibespace-browser', editAnchor(editAnchor(cliSrc0, ackNeedle, '', "data/bin/vibespace-browser"), fenceNeedle, 'const tabFenced = false;', "data/bin/vibespace-browser"), 'r4-no-ack', { esm: false });
      await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['open', 'https://app.bank.test/slow'], wrapper: true }, as(sA));
      await sleep(215);
      const nC = nNext + 1; chrome.addTab(SP, `t-${nsOf}-${nC}`, 'https://app.bank.test/b-four'); await watchedTab(SP, `t-${nsOf}-${nC}`);   // r4596: the NEGATIVE CONTROL below reads a tab the watch HAS (a slow watch made it green for no reason)
      rb = await cli(sB, ['tab', 'new', 'https://app.bank.test/b-four'], { bin: binC });
      const scC = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
      ok(rb.code === 0 && !scC.has(`t-${nsOf}-${nC}`), 'CONTROL: a CLI that hands no ack over leaves the tab born under two verbs nobody\'s — the row above reddens on it', { scope: [...scC] });
      await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'open', ok: true }, as(sA));
      // r4665: ITS RED — watchedTab's expiry is a FAILING line (the control above reads an absence): S13's Page.enable HELD past a
      // short bound (the placed hold, never a clock) ⇒ the helper hands its judge a red; the same tab once the hold is let go ⇒ no red
      { const seenX = []; let letGoX = null; chrome.holdEnable = { targetId: 'S13', p: new Promise((r) => { letGoX = r; }) };
        chrome.addTab(SP, 'S13', 'https://app.bank.test/held');
        const wX = await watchedTab(SP, 'S13', 600, (c, n) => seenX.push({ c: !!c, n }));
        letGoX(); chrome.holdEnable = null;
        const wX2 = await watchedTab(SP, 'S13', 10000, (c, n) => seenX.push({ c: !!c, n }));
        chrome.removeTab(SP, 'S13');
        ok(wX === false && seenX.length === 1 && seenX[0].c === false && /did not in 0\.6 s/.test(seenX[0].n) && wX2 === true, 'ITS RED (r4665): a tab whose enable the watch never got (S13\'s Page.enable held) — watchedTab\'s expiry is a FAILING line (its judge handed one red), and once the hold is let go the same wait is green with no line', { wX, wX2, seenX }); }
      // row B-1202 (主开发 r7715, the window measure): `window new --json` — the driver answers a tab LABEL only (0.38.2: data.tabId, no
      // targetId); its tab IS the driver's active tab (measured), so the CLI reads the active tab back, and the audit RECORDS it as the
      // conversation's tab (the dialog watch's note: the vault fill's aim) and BINDS it to B. Each call has spies of its own (the block
      // above put its bind spy back at its end — 8a5c3f7f5's read saw nothing for that reason, ac92ef94a's facts placed it)
      { const spyW = () => {
          const seen = { binds: [], noted: [] }; const b0 = W.dialogs.bindTab, n0 = W.dialogs.noteActiveTab;
          W.dialogs.bindTab = (t, id) => { seen.binds.push({ bk: t.browserKey, id: String(id) }); return b0.call(W.dialogs, t, id); };
          W.dialogs.noteActiveTab = (t, id) => { seen.noted.push(String(id)); return n0.call(W.dialogs, t, id); };
          return { seen, done: () => { W.dialogs.bindTab = b0; W.dialogs.noteActiveTab = n0; } };
        };
        // row B-b134: the view is told of a tab of B's OWN only — so the watch has the window's tab, as a real browser's watch does
        const idWin = `t-${nsOf}-${nC + 1}`; chrome.addTab(SP, idWin, 'about:blank'); await watchedTab(SP, idWin);
        const o0W = fake.opens().length, a0W = agentTabSeen.length; const s1 = spyW();
        rb = await cli(sB, ['window', 'new', 'https://app.bank.test/b-win', '--json'], { bin: binU });
        s1.done();
        const oW = fake.opens().slice(o0W), handed = agentTabSeen.slice(a0W);
        ok(rb.code === 0 && oW.length === 1 && oW[0].verb === 'window new' && oW[0].targetId === idWin && s1.seen.noted.length === 1 && s1.seen.noted[0] === oW[0].targetId && s1.seen.binds.length === 1 && s1.seen.binds[0].id === oW[0].targetId && s1.seen.binds[0].bk === sB._browserKey
          && handed.length === 1 && handed[0].targetId === oW[0].targetId && handed[0].browserKey === sB._browserKey
          && rb.err.includes("note: a new blank window is open and is this session's tab now; the address was not opened: run `vibespace-browser open https://app.bank.test/b-win` [window_new_blank]"),
          'row B-1202: `window new --json` (the driver answers a tab label only and opens a BLANK window, as 0.38.2 does) — the CLI reads the active tab back; the audit records THAT tab as the conversation\'s (the vault fill\'s aim), binds it to B, and HANDS it to the live view\'s bridge (r7948: the route\'s own hand); the reply tells the agent the address was not opened (r7964)', { rb: rb.code, err: rb.err.slice(0, 300), out: rb.out.slice(0, 200), oW, seen: s1.seen, handed });
        // r7964, THE OTHER ANSWER: a driver that DOES load the address in the new window — the read-back shows it, nothing is added to the reply
        fs.writeFileSync(path.join(AB, 'window-new-loads'), '');
        const rbL = await cli(sB, ['window', 'new', 'https://app.bank.test/b-win-loads', '--json'], { bin: binU });
        fs.rmSync(path.join(AB, 'window-new-loads'), { force: true });
        ok(rbL.code === 0 && !rbL.err.includes('[window_new_blank]'), 'row B-1202 (r7964): `window new` whose read-back shows the address LOADED — nothing is added to the reply (judged by the read-back, never assumed of the driver)', { code: rbL.code, err: rbL.err.slice(0, 300) });
        // ITS RED: the release's JSON road (the answer's targetId, else nothing) — `window new`'s tab is never reported: nothing recorded, nothing bound
        const JSON_ROAD = "  if (wantsJson) { const hit = lastJson(outText, (j) => (j && j.data && idOf(j.data.targetId) ? { targetId: idOf(j.data.targetId), url: typeof j.data.url === 'string' ? j.data.url : null } : null)); if (hit) return Promise.resolve({ ...hit, via: 'json' }); }\n"; // r7964: the read-back carries the tab's address too
        const binW = MUT.write('data/bin/vibespace-browser', editAnchor(editAnchor(cliSrcU, "const tabFenced = r.kind === 'attachment' && !r.mediated;", 'const tabFenced = false;', 'data/bin/vibespace-browser'), JSON_ROAD, "  if (wantsJson) return Promise.resolve(lastJson(outText, (j) => idOf(j && j.data && j.data.targetId)) ? { targetId: lastJson(outText, (j) => idOf(j && j.data && j.data.targetId)), via: 'json' } : null);\n", 'data/bin/vibespace-browser'), 'b1202-json-no-readback', { esm: false });
        const o1W = fake.opens().length, a1W = agentTabSeen.length; const s2 = spyW();
        rb = await cli(sB, ['window', 'new', 'https://app.bank.test/b-win2', '--json'], { bin: binW });
        s2.done();
        const oW2 = fake.opens().slice(o1W);
        ok(rb.code === 0 && oW2.length === 1 && oW2[0].verb === 'window new' && s2.seen.noted.length === 0 && s2.seen.binds.length === 0 && agentTabSeen.length === a1W,
          'CONTROL (row B-1202): a CLI that reads only the answer\'s targetId reports no tab for `window new --json` (the driver DID open it) — nothing recorded, nothing bound, nothing handed to the bridge; the row above reddens on it', { rb: rb.code, oW2, seen: s2.seen }); }
      // lane site-reset-windows: the FENCED path (this shared profile, the shipped CLI) — B's `tab new` is the KEEPER's: ONE tab in B's
      // OWN window over CDP (rung 2 of lane browser-windows on the fake window model), B's session bound to it, navigated; the binary's
      // `tab new` never runs. Born while A's verb is in flight, it is B's (its root + the route's bind of the keeper's ack), never A's
      await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['open', 'https://app.bank.test/slow'], wrapper: true }, as(sA));
      await sleep(215);
      W.dialogs.bindTab = (t, id) => { binds.push({ bk: t.browserKey, id }); return origBind(t, id); };
      const c0F = chrome.of(SP).calls.length, o0F = fake.opens().length, t0F = new Set(chrome.of(SP).targets.keys()), b0F = binds.length;
      rb = await cli(sB, ['tab', 'new', 'https://app.bank.test/b-five']);
      W.dialogs.bindTab = origBind;
      const bornF = [...chrome.of(SP).targets.keys()].filter((id) => !t0F.has(id)), idF = bornF[0] || null, bF = binds.slice(b0F);
      const createsF = chrome.of(SP).calls.slice(c0F).filter((c) => c.method === 'Target.createTarget').length;
      const tabNewsF = fake.opens().slice(o0F).filter((o) => o.verb === 'tab new').length;
      const lF = keeper._reg().leases.find((l) => l.profileId === shared.id && l.browserKey === sB._browserKey) || {};
      const scF = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false });
      const scFA = W.dialogs.scopeFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false });
      ok(rb.code === 0 && bornF.length === 1 && createsF === 1 && tabNewsF === 0 && bF.length === 2 && bF.every((b) => b.bk === sB._browserKey && String(b.id).toUpperCase() === String(idF).toUpperCase()) /* the verb's own bind, and its audit's (row B-b134) */ && lF.windowId != null && chrome.windowOf(SP, idF) === lF.windowId && scF.has(idF) && !scFA.has(idF), 'lane site-reset-windows: the FENCED `tab new` (this shared profile) opens ONE tab in B\'s OWN window over CDP — never the binary\'s `tab new` — and while A\'s verb is in flight it is B\'s (bound, in its scope), never A\'s', { rb: rb.code, err: rb.err.slice(0, 300), bornF, createsF, tabNewsF, bF, win: idF && chrome.windowOf(SP, idF), leaseWin: lF.windowId, b: [...scF], a: [...scFA] });
      await j('POST', '/api/agent/browser/audit', { profile: shared.id, verb: 'open', ok: true }, as(sA));
      await agentTabLegs({ SP, idF, foreign: `t-${nsOf}-${nC}` });
    }
  }

  // ═══ ⑤c verify r1: five parts the revert table found no gate for ═══
  console.log('— ⑤c verify r1: gates for the parts a revert left green');
  {
    const SP = SHP2 || SHP;
    const evs = []; const unsub = W.dialogs.onChange((e) => evs.push(e));
    // (a) a direct `stop` while the user drives this conversation's browser is refused (browser_interrupted); allowed again after the handback
    chrome.addTab(OWNP, 'T5', 'https://app.bank.test/login');
    await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
    await watchedTab(OWNP, 'T5');
    await chrome.replay(OWNP, 'T5', LOOP, { speed: 32 });
    const tk = keeper.takeover({ browserKey: sA._browserKey, profileId: own.id, viewerId: 'view-1', sessionId: 'sess-a' });
    ok(tk && tk.ok !== false && keeper.inputStateFor(sA._browserKey, own.id).input === 'user', 'setup: the user takes over the conversation\'s browser', tk);
    const n0 = chrome.of(OWNP).calls.filter((c) => c.method === 'Page.stopLoading').length;
    r = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
    ok(r.status === 409 && r.json.code === 'browser_interrupted' && chrome.of(OWNP).calls.filter((c) => c.method === 'Page.stopLoading').length === n0, 'a direct `stop` while the user drives is refused (browser_interrupted) — Page.stopLoading not sent', r.json);
    keeper.handback({ browserKey: sA._browserKey, profileId: own.id, viewerId: 'view-1', sessionId: 'sess-a' });
    r = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
    ok(r.status === 200 && /^stopped the page \(it was in a navigation loop\)/.test(r.json.text), '…after the handback the same `stop` runs', r.json);
    // (b) a verb the loop CUT is a loop outcome, never a timeout: three cuts do not make the page "not responding"
    await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
    await chrome.replay(OWNP, 'T5', LOOP, { speed: 32 });
    for (let i = 0; i < 3; i++) await j('POST', '/api/agent/browser/audit', { profile: own.id, verb: 'snapshot', ok: false, loop: 'cut', since: Date.now() - 100 }, as(sA));
    const fCut = W.dialogs.factFor({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false });
    await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'stop' }, as(sA));
    const fAfter = W.dialogs.factFor({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false });
    ok(fCut.stuck === null && !!fCut.loop && fAfter.stuck === null && !fAfter.loop, 'three verbs cut by the loop (the audit\'s loop: cut — the shipped CLI never sends timedOut beside it) never read as three timeouts — no "not responding" verdict beside the loop, nor after the stop', { stuck: fCut.stuck, loop: !!fCut.loop, after: fAfter.stuck });
    // (c) the loop-cleared event when the looping tab is closed through the direct route
    await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
    await chrome.replay(OWNP, 'T5', LOOP, { speed: 32 });
    const e0 = evs.length;
    r = await j('POST', '/api/agent/browser/direct', { profile: own.id, action: 'close' }, as(sA));
    await until(() => evs.slice(e0).some((e) => e.kind === 'loop-cleared'), 1500);
    ok(r.status === 200 && evs.slice(e0).some((e) => e.kind === 'loop-cleared' && e.targetId === 'T5' && e.why === 'tab-closed'), 'closing the looping tab emits loop-cleared (why: tab-closed) — the digest re-publishes, the chip clears', evs.slice(e0).map((e) => e.kind));
    unsub();
    // (d) a site-reset proposal of a conversation whose key is no longer live is dropped at the boot reconcile; a live one stays
    r = await cli(sC, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']);
    const pidC = (/\(proposal (sr-[0-9a-f]{8})\)/.exec(r.out) || [])[1];
    ok(!!pidC && !!keeper.proposalEntry(pidC), 'setup: conversation C filed a proposal on the shared profile', r.out);
    active.delete('sess-c');
    keeper.reconcile();
    ok(keeper.proposalEntry(pidC) === null && !!keeper.proposalEntry(pid3), 'the boot reconcile drops the proposal of a conversation that is gone and keeps a live one\'s', { gone: keeper.proposalEntry(pidC), kept: !!keeper.proposalEntry(pid3) });
  }

  // ═══ ⑦ B-fad2 (主开发 r14015): `open … --size WxH` in the conversation's OWN managed browser takes that size the FIRST time ═══
  // (the agent's report, fb-cffe6edb76: «open --size 390x844 returned not_attached, the window 500 wide; size 390x844 alone then
  // right»). The release asked the size for the browser named by its RECORD's id — no name the size route knows (it knows the
  // conversation's own browser unnamed, or as ~ephemeral) — so every first try was refused [not_attached] and the page kept its own
  // width; `size` alone names none and worked. A conversation with its own spawn pairs (its managed browser), the shipped CLI.
  console.log('— ⑦ B-fad2: `open --size` in the conversation\'s own browser takes the size the first time');
  {
    const pairsOf = (bk) => [`AGENT_BROWSER_SESSION=vs-${bk}`, `AGENT_BROWSER_NAMESPACE=vs-${bk}`];
    const setsIn = (bk, w, h) => fake.sets().filter((x) => x.ns === `vs-${bk}` && x.w === w && x.h === h).length;
    const bkZ = 'bk-0000e5e5', sZ = mkSession('sess-z', bkZ, 'Phone size', { _browserEnv: pairsOf(bkZ) });
    const o = await cli(sZ, ['open', 'https://phone.test/', '--size', '390x844']);
    ok(o.code === 0 && /picture size fixed at 390×844/.test(o.out) && !/not_attached/.test(o.out + o.err) && setsIn(bkZ, 390, 844) >= 1,
      `⑦ \`open https://phone.test/ --size 390x844\` in the conversation's own browser: exit ${o.code}, the size fixed at 390×844 and SET on its browser (the stand-in's set viewport 390 844, ${setsIn(bkZ, 390, 844)} time(s)) — no [not_attached]`,
      { code: o.code, out: o.out.slice(-300), err: o.err.slice(-300), sets: fake.sets().filter((x) => x.ns === `vs-${bkZ}`) });
    // RED: the release's open — its size asked for the browser named by the record's id (that one line back, a patched copy of the CLI)
    const SRC_CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-browser'), 'utf8');
    const releaseOpen = anchored(SRC_CLI, 'applySize(cls.size, sizeRefOf(r, profileId, handle), { waitMs: OPEN_SIZE_WAIT_MS })', 'applySize(cls.size, profileId || handle || null)', 'B-fad2: the release\'s open --size');
    const binR = MUT.write('data/bin/vibespace-browser', releaseOpen, 'fad2-release');
    const bkY = 'bk-0000f6f6', sY = mkSession('sess-y', bkY, 'Phone size, the release', { _browserEnv: pairsOf(bkY) });
    const r0 = await cli(sY, ['open', 'https://phone.test/', '--size', '414x896'], { bin: binR });
    ok(r0.code !== 0 && /\[not_attached\]/.test(r0.err) && setsIn(bkY, 414, 896) === 0,
      `RED ⑦ (the release's open --size): exit ${r0.code}, refused [not_attached] and no size set on its browser (${setsIn(bkY, 414, 896)}) — the page keeps its own width`,
      { code: r0.code, out: r0.out.slice(-300), err: r0.err.slice(-300) });
  }

  // ═══ ⑥ CONTROLS (a patched copy each) ═══
  console.log('— ⑥ controls: each rule removed alone reddens its row');
  const rel = (p) => fs.readFileSync(path.join(REPO, p), 'utf8');
  const swap = async (Dmod, PRmod, RTmod, fn) => { try { srv.close(); } catch { } worldAt = Date.now(); W = mkWorld({ Dmod, PRmod, RTmod }); srv = await new Promise((r2) => { const s = W.app.listen(0, '127.0.0.1', () => r2(s)); }); servers.add(srv); API = `http://127.0.0.1:${srv.address().port}`; try { return await fn(); } finally { try { srv.close(); } catch { } } };
  // ⑤c (e) — placed here because it uses the swap helper
  // (e) the quiet rule: a loop whose page stops hopping by itself clears without a stop (a world with the quiet clock at 300 ms)
  worldQuietMs = 300;
  const q = await swap(D, PR, RT, async () => {
    chrome.addTab(OWNP, 'T6', 'https://app.bank.test/login');
    await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA));
    await watchedTab(OWNP, 'T6');
    const ev2 = []; const un2 = W.dialogs.onChange((e) => ev2.push(e));
    await chrome.replay(OWNP, 'T6', LOOP, { speed: 32 });
    const during = !!W.dialogs.factFor({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false }).loopAny;
    const t0 = Date.now();
    await until(() => ev2.some((e) => e.kind === 'loop-cleared' && e.targetId === 'T6'), 2000);
    const ms = Date.now() - t0;
    const after = !!W.dialogs.factFor({ profileId: own.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false }).loopAny;
    un2(); chrome.removeTab(OWNP, 'T6');
    return { during, after, ms, cleared: ev2.some((e) => e.kind === 'loop-cleared' && e.targetId === 'T6') };
  });
  worldQuietMs = undefined;
  ok(q.during && q.cleared && !q.after && q.ms < 1500, `a loop with no further hop clears by the quiet clock alone (loop-cleared ${q.ms} ms after the last hop at a 300 ms quiet rule) — the chip never outlives the loop`, q);
  // C1: the clearer without the cookieReaches filter — every cookie of the browser goes
  { const src = rel('src/server/browser-dialogs.js'); const nd = "const hits = (all.result.cookies || []).filter((c) => ST.cookieReaches(c, h));"; ok(src.includes(nd), 'control setup C1');
    const Dm = MUT.load('src/server/browser-dialogs.js', src.replace(nd, 'const hits = (all.result.cookies || []);'), 'c1-all-cookies');
    const res = await swap(Dm, PR, RT, async () => { chrome.of(OWNP).jar = [{ name: 'a', domain: 'app.bank.test', path: '/' }, { name: 'b', domain: 'mail.example.test', path: '/' }]; await j('POST', '/api/agent/browser/site-reset', { profile: own.id, host: 'app.bank.test', explicit: true }, as(sA)); return chrome.of(OWNP).jar.length; });
    ok(res === 0, 'CONTROL C1: a clearer without the "reaches the host" filter deletes ANOTHER site\'s login too (the jar emptied) — the ③ row reddens on it', res); }
  // C2: clearDataForOrigin on the browser endpoint (the measured "Internal error") — storage never cleared
  { const src = rel('src/server/browser-dialogs.js'); const nd = "storageTypes: 'local_storage,indexeddb,cache_storage,service_workers,file_systems' }, tabSid, 5000);"; ok(src.includes(nd), 'control setup C2');
    const Dm = MUT.load('src/server/browser-dialogs.js', src.replace(nd, "storageTypes: 'local_storage,indexeddb,cache_storage,service_workers,file_systems' }, null, 5000);"), 'c2-browser-endpoint');
    const res = await swap(Dm, PR, RT, async () => { const x = await j('POST', '/api/agent/browser/site-reset', { profile: own.id, host: 'app.bank.test', explicit: true }, as(sA)); return x.json; });
    ok(res && res.cleared && res.cleared.origins.length === 0 && res.cleared.storageFailed.length >= 2 && /could not be cleared/.test(res.text), 'CONTROL C2: storage cleared on the BROWSER endpoint fails (Internal error, as measured) — and the answer SAYS so; the ③ storage row reddens', res); }
  // C3: the route without the shared check — the agent clears a shared profile itself (no proposal)
  { const src = rel('src/routes/browser.js'); const nd = "const v = ST.siteResetVerdict({ host, explicit, current: tabs.map((x) => x.url), remote: !!f.remote, watched: !!t.ok, shared: !own });"; ok(src.includes(nd), 'control setup C3');
    const Rm = MUT.load('src/routes/browser.js', src.replace(nd, "const v = ST.siteResetVerdict({ host, explicit, current: tabs.map((x) => x.url), remote: !!f.remote, watched: !!t.ok, shared: false });"), 'c3-no-shared');
    const res = await swap(D, PR, Rm, async () => { chrome.of(SHP2 || SHP).jar = [{ name: 'sess', domain: 'app.bank.test', path: '/' }]; const x = await j('POST', '/api/agent/browser/site-reset', { profile: shared.id, host: 'app.bank.test', explicit: true }, as(sA)); return { x: x.json, jar: chrome.of(SHP2 || SHP).jar.length }; });
    ok(res.jar === 0 && res.x && res.x.cleared, 'CONTROL C3: without the shared check the AGENT clears a profile two conversations use (every one signed out, no Approve) — the ④ rows redden', res); }
  // C4: the runner without the holders re-check — a card that said 2 clears with 3
  { const src = rel('src/server/browser-propose.js'); const nd = "if (Number(who.holders) > Number(p.holders)) return fail("; ok(src.includes(nd), 'control setup C4');
    const Pm = MUT.load('src/server/browser-propose.js', src.replace(nd, "if (false) return fail("), 'c4-no-stale');
    const res = await swap(D, Pm, RT, async () => { chrome.of(SHP2 || SHP).jar = [{ name: 'sess', domain: 'app.bank.test', path: '/' }]; await sleep(300); const x = await cli(sA, ['--profile', shared.id, 'site-reset', '--host', 'app.bank.test']); const id = (/\(proposal (sr-[0-9a-f]{8})\)/.exec(x.out) || [])[1]; const e = id && keeper.proposalEntry(id); if (!e) return { x }; const holders = e.proposal.holders; try { keeper.detach({ profileId: shared.id, browserKey: sC._browserKey, by: 'user' }); } catch { /* not attached */ } const e2 = keeper.proposalEntry(id); await j('POST', `/api/browser/proposals/${id}/approve`, { shown: e2.proposal.digest }); await keeper.attach({ profileId: shared.id, browserKey: sC._browserKey, sessionId: 'sess-c', by: 'user' }); const d = await until(() => { const q = keeper.proposalEntry(id); return q && ['done', 'failed'].includes(q.proposal.state) ? q : null; }, 5000); return { holders, state: d && d.proposal.state, jar: chrome.of(SHP2 || SHP).jar.length }; });
    ok(res && res.state === 'done' && res.jar === 0, 'CONTROL C4: a runner that does not re-count the holders clears for a conversation the card never named — the ⑤ stale row reddens', res); }
  // C5: the CLI without the standing-loop refusal — `snapshot` runs the browser CLI behind a page that will not settle
  { const src = rel('data/bin/vibespace-browser'); const nd = "if (loopStand && !loopPass(words0[0] || '') && !(loopStand.readable && loopRead(words0[0] || ''))) {"; ok(src.includes(nd), 'control setup C5'); // verify r4 #4: the line gained the readable-loop clause
    const bin = MUT.write('data/bin/vibespace-browser', src.replace(nd, 'if (false) {'), 'c5-no-loop-refusal', { esm: false });
    const x = await swap(D, PR, RT, async () => { await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA)); await chrome.replay(OWNP, 'T2', LOOP); const y0 = await cli(sA, ['--profile', own.id, 'snapshot']); const y = await cli(sA, ['--profile', own.id, 'snapshot'], { bin }); return { ...y, shipped: y0 }; });
    ok(x.shipped.out.startsWith(HEAD) && !/session_busy/.test(x.shipped.err) && /\[session_busy\]/.test(x.err), 'CONTROL C5: a CLI without the standing-loop answer hands `snapshot` to the browser CLI behind the loop — it must then be CUT, and the session\'s daemon is left finishing it (0.38.1: up to 25 s of queue); the shipped CLI never reaches the browser CLI — the ② row reddens', x); }
  // C6: the watch that wakes nobody at a loop — the verb in flight sits out the browser CLI's own timeout
  { const src = rel('src/server/browser-dialogs.js'); const nd = "for (const x of [...waiters]) if (x.profileId === w.profileId && x.loop && inScope(x.scope(), e.targetId) && Number(e.loop.runStart) >= Number(x.loop.after || 0) && !movedOn(w, x.scope(), e)) { waiters.delete(x); x.resolve({ loop: e.loop, via: 'event', at: t }); }"; ok(src.includes(nd), 'control setup C6');
    const Dm = MUT.load('src/server/browser-dialogs.js', src.replace(nd, ''), 'c6-no-wake');
    const res = await swap(Dm, PR, RT, async () => { await j('POST', '/api/agent/browser/resolve', { handle: own.id, argv: ['snapshot'], wrapper: true }, as(sA)); await cli(sA, ['--profile', own.id, 'stop']); const t0 = Date.now(); const p = j('GET', `/api/agent/browser/dialog?profile=${own.id}&wait=1200&loop=1&after=0`, undefined, as(sA)); await chrome.replay(OWNP, 'T2', LOOP); const x = await p; return { loop: !!(x.json && x.json.loop), via: x.json && x.json.via, ms: Date.now() - t0 }; });
    ok(res && res.via !== 'event' && res.ms >= 1100, 'CONTROL C6: a watch whose judgement wakes no waiter leaves the verb in flight to its own timeout — the ① event row reddens', res); }
  // C7 (verify r1): the watch that admits every tab to an unattributed conversation — B's `stop` lands on a stranger's page
  { const src = rel('src/server/browser-dialogs.js'); const nd = "(t.ephemeral || scope === null || (scope instanceof Set && scope.has(e.targetId))) && ownsTab(t, e.targetId).ok"; ok(src.split(nd).length === 3, 'control setup C7 (pickTab + ownTabs)');
    const Dm = MUT.load('src/server/browser-dialogs.js', src.split(nd).join("(t.ephemeral || scope === null || (scope instanceof Set && (scope.size === 0 || scope.has(e.targetId)))) && ownsTab(t, e.targetId).ok"), 'c7-admit-all');
    // r4456: the waits are ON THE FACTS this control judges — the watch enabled S8 (its page events reach the hub only then), and the hub
    // saw the loop on it — never a fixed 80 ms after the tab was added. `oldWait` keeps the old fixed 80 ms (the placed race below)
    const c7 = (oldWait) => swap(Dm, PR, RT, async () => { const SP = SHP2 || SHP; chrome.addTab(SP, 'S8', 'https://app.bank.test/login'); if (oldWait) await sleep(80); await j('POST', '/api/agent/browser/resolve', { handle: shared.id, argv: ['snapshot'], wrapper: true }, as(sA)); if (!oldWait) await watchedTab(SP, 'S8'); await chrome.replay(SP, 'S8', LOOP, { speed: 32 }); if (!oldWait) { const looped = await until(() => !!(W.dialogs.factFor({ profileId: shared.id, browserKey: sA._browserKey, sessionId: 'sess-a', ephemeral: false, consume: false }).loopAny || W.dialogs.factFor({ profileId: shared.id, browserKey: sB._browserKey, sessionId: 'sess-b', ephemeral: false, consume: false }).loopAny), 10000); if (!looped) markTimedOut(false, 10000, 'C7: the hub seeing the loop on S8'); } const n0 = chrome.of(SP).calls.filter((c) => c.method === 'Page.stopLoading').length; const x = await j('POST', '/api/agent/browser/direct', { profile: shared.id, action: 'stop' }, as(sB)); const landed = chrome.of(SP).calls.filter((c) => c.method === 'Page.stopLoading').length - n0; chrome.removeTab(SP, 'S8'); return { x: x.json, landed }; });
    const res = await c7(false);
    ok(res.x && res.x.ok && res.landed === 1, 'CONTROL C7: a watch admitting every tab to an unattributed conversation lets B stop a page it cannot prove its own — the ⑤b rows redden on it', res);
    // r4456 (law 3): THE RACE PLACED — the same control with S8's Page.enable HELD (the watch's attach, the late thing): under the OLD fixed 80 ms
    // the loop replays to nobody, the hub sees no loop and B's stop lands nothing — the control red with nothing wrong, at will; with the waits on
    // the facts (the hold let go while the control waits) it lands
    let letGo = null; chrome.holdEnable = { targetId: 'S8', p: new Promise((r) => { letGo = r; }) };
    const heldOld = await c7(true);
    letGo();
    let letGo2 = null; chrome.holdEnable = { targetId: 'S8', p: new Promise((r) => { letGo2 = r; }) };
    setTimeout(() => letGo2(), 400);
    const heldNew = await c7(false);
    chrome.holdEnable = null;
    ok(heldOld.landed === 0 && heldNew.x && heldNew.x.ok && heldNew.landed === 1, `PLACED (law 3): S8's enable held — the old fixed 80 ms wait lands ${heldOld.landed} stop(s) (the control would go red with nothing wrong); the waits on the facts land ${heldNew.landed} once the hold is let go`, { heldOld, heldNew }); }
  for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 7, label: 'mutant copies: ' })) ok(row.pass, row.name, row.detail);
} finally { fake.reap(); for (const b of bridges) { try { b.shutdown(); } catch { } } for (const s of servers) { try { s.close(); } catch { } } }
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
