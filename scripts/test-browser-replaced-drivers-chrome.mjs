#!/usr/bin/env node
// 主开发 r15380 (4) / r15887: A REPLACED DRIVER IS ENDED — ON THE REAL DRIVER AND A REAL CHROME (heavy, handed to the driver: ONE box row). The fast
// suite (test-browser-replaced-drivers) drives the verdict and the census over planted rows and stand-ins; this reads the same census over two
// REAL drivers of one session, attached to a profile's living browser through a scope grant, as a shared profile's sessions are:
//   ①  the second census in a row ends the replaced one; the browser is the same process, every tab stands, none was loaded again and what was
//      typed is there; the present driver, its files and the page its next command answers on are as they were
//   ②  one a command is out in is kept, then one a live view alone stands on; when both let go it is ended
//   ③  RED (a copy of the keeper that signals softly first): the present driver's files go with the replaced one, and the session's next command
//      starts a third
//   ④  WHERE NO DRIVER STANDS — a session whose drivers are all ended and whose files are still there, and one that never had a driver — the
//      census reads nobody and its reading of who serves tells nobody; neither leaves a driver behind
// Over all of it the keeper starts NO program: who serves is read off the kernel, by who takes a connection to the session's socket.
// HOW TWO COME TO STAND here: the session's first driver's socket file is taken away, and its next command starts another. How they come to stand
// on a person's machine is not measured (docs/kb-bugfix-invariants.md).
// THE FENCE. One Chrome, the suite's own, through the browser door (scripts/cdp-page-target.mjs), headless, its folder under this run's root, its
// port on the loopback; every driver call names a grant over that Chrome, read to be a loopback address before the session's first one (a call with
// none is not made: the driver would launch a browser of its own), so none launches a browser. The keeper is the product's,
// over a data folder of the run's: its record names that Chrome as the profile's browser, its process table is read over what the run HOLDS and
// nothing else, its clock and its age are moved by hand between two censuses. NOTHING STARTS before the driver itself has named a socket folder under the root.
// Every driver ends by itself after three minutes; one is signalled only by its number AND its start. A RUNNER KILLED HARD half way leaves this run's
// one headless Chrome until the processes rooted in the run's folder are ended. No hub, no vendor, no outside name. The whole
// run is capped at three minutes by its own clock (no driver call of a scene is given more than what is left of them; a question of who serves has its own 15 s, ③'s soft end 10); the verdict of the end is the last leg. SKIP by name with no driver or no Chrome.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { execFile, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, driverHome, freePort, CHROME_QUIET, CHROME_STORE, endRootedProcesses } from './scratch.mjs';
import { launchChrome, waitBrowserTarget } from './cdp-page-target.mjs';   // the ONE browser door (test-architecture §47h)
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { idOf, endId } from './lib/ends-by-identity.mjs';
import { createHeld, askDriverDaemon, holdSocketDaemons, socketPlaces, endHeld, heldTable, verdict, verdictJudged, driverEnv, nameRoad, tiedUnder, armSignalEnd, sameProcess } from './lib/keeper-record-ends.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const F = require('../src/browser-facts.js'), B = require('../src/browser-profiles.js'), S = require('../src/browser-stream.js'), M = require('../src/browser-mediation.js');
const K = require('../src/server/browser-keeper.js'), MED = require('../src/server/cdp-mediator.js');
const { WebSocket } = require('ws');
const { ok, report } = checker();
const Js = JSON.stringify, MIN = 60000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(step); } return !!(await fn()); };
const T0 = Date.now(), CAP_MS = 3 * MIN, left = () => CAP_MS - (Date.now() - T0);
const IDLE_MS = 180000, CALL_MS = 20000, SCENE_MS = 40000, HOLD_MS = 15000;

const ROOT = scratch('rdreal');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true, mode: 0o700 });
const HOME = path.join(ROOT, 'h'), XDG = path.join(ROOT, 'x'), TMP = path.join(ROOT, 't'), CWD = path.join(ROOT, 'c'), SOCK = path.join(ROOT, 's');
for (const d of [HOME, XDG, TMP, CWD, SOCK]) fs.mkdirSync(d, { mode: 0o700 });
driverHome(HOME);
const ENV = driverEnv(process.env, { roots: [ROOT], tmp: TMP, xdg: XDG, home: HOME, runnerNames: false });
const held = createHeld();
held.ownName('bp-0000d155');   // the one profile this run makes
const ROAD = nameRoad(held, "its own Chrome by its handle and each session's drivers by the driver's own word, every socket under the run's root");

const REAL_AB = (() => { try { return F.binaryResolver('agent-browser', ENV)(); } catch { return null; } })();
let ver = null;
try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: ENV }).trim() : null; } catch { ver = null; }
if (!ver) { console.log(`\nSKIP: ${DRIVER.skip} no real agent-browser resolves on PATH past the shim — no leg ran on this machine`); process.exit(0); }
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('\nSKIP: no Chrome on this machine — no leg ran on this machine'); process.exit(0); }
console.log(`agent-browser: ${ver}`);

// ── the end: what the run holds, by number and start; then the shared end over the root ──
let chrome = null, ended = null;
const keepers = [];
const holdChrome = () => { const id = chrome && chrome.exitCode === null && chrome.signalCode === null ? idOf(chrome.pid) : null; if (id) { held.add(id, "the suite's own Chrome", 'its handle'); held.addTree(id, "the suite's own Chrome", 'its handle'); } return id; };
const theEnd = () => {
  if (ended) return ended;
  for (const k of keepers.splice(0)) { try { k.shutdown(); } catch { /* shut */ } }
  try { holdChrome(); } catch (e) { console.error(`  its Chrome: ${e && e.message}`); }
  try { holdSocketDaemons(held, { bin: REAL_AB, env: ENV, roots: [ROOT] }); } catch (e) { console.error(`  the ask by socket: ${e && e.message}`); }
  ROAD.ran();
  const r = endHeld(held);
  try { endRootedProcesses(ROOT); } catch (e) { console.error(`  the shared end: ${e && e.message}`); }
  ended = { signalled: r.signalled.length, hard: r.hard.length, v: verdict(held) };
  return ended;
};
process.on('exit', () => { try { theEnd(); } catch { /* said by its own lines */ } });
armSignalEnd(theEnd);

// ── a session of the shared profile, as the product names it: the profile's ONE namespace, its own address of the browser, the keeper's plain file ──
const PROFILE = 'bp-0000d155', NS = B.sessionNameFor(PROFILE);
const keyOf = (n) => `bk-0000d2${n}`;
const session = (n, h = null) => ({ key: keyOf(n), name: B.sessionNameFor(keyOf(n)), url: null, plain: h ? h.plain : null });
const leaseOf = (s) => ({ AGENT_BROWSER_SOCKET_DIR: SOCK, AGENT_BROWSER_NAMESPACE: NS, AGENT_BROWSER_SESSION: s.name, ...(s.url ? { AGENT_BROWSER_CDP: s.url } : {}), ...(s.plain ? { AGENT_BROWSER_CONFIG: s.plain } : {}), AGENT_BROWSER_IDLE_TIMEOUT_MS: String(IDLE_MS), AGENT_BROWSER_JSON: '1' });
const envOf = (s) => ({ ...ENV, ...leaseOf(s) });
/** who serves the session, by the driver's own launch-free word — held the moment it is named → { pid, starttime } or null */
const who = (s, saw = null) => askDriverDaemon(held, { bin: REAL_AB, env: envOf(s), roots: [ROOT], what: `session ${s.name}`, saw });
const same = (id) => !!id && sameProcess(id);
const said = (id) => (id ? `${id.pid}@${id.starttime}` : null);
const pathIn = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const lastJson = (out) => { try { return JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop()); } catch { return null; } };
const ADDRESS = /^ws:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+\//;
const call = (s, args) => new Promise((resolve) => {
  if (!ADDRESS.test(String(s.url || ''))) { resolve({ ok: false, ms: 0, data: null, why: 'NOT CALLED: its session has no address of the browser' }); return; }   // …else the driver would launch one of its own
  const t0 = Date.now();
  execFile(REAL_AB, args, { encoding: 'utf8', timeout: Math.max(1000, Math.min(CALL_MS, left())), killSignal: 'SIGKILL', cwd: CWD, maxBuffer: 4 * 1024 * 1024, env: { ...ENV, ...leaseOf(s) } }, (err, out, errOut) => {
    const j = lastJson(out);
    resolve({ ok: !err && !!(j && j.success), ms: Date.now() - t0, data: (j && j.data) || null, why: err || !j || !j.success ? String((j && j.error) || errOut || (err && err.message) || '').slice(0, 200) : null });
  });
});
let RUN_DIR = null;   // the session folder the driver itself named, read under the root before anything started
const fileOf = (s, x) => path.join(RUN_DIR, `${s.name}.${x}`);
const filesOf = (s) => ['sock', 'pid', 'version', 'stream', 'config'].filter((x) => { try { fs.lstatSync(fileOf(s, x)); return true; } catch { return false; } });
const streamPort = (s) => { try { return Number(fs.readFileSync(fileOf(s, 'stream'), 'utf8').trim()) || null; } catch { return null; } };
/** who stands on each of these drivers, off the kernel → [{ read, streams, taken, loose }] */
const tiesOf = async (...ids) => { const t = await F.driverTies(ids.map((i) => i.pid)); return ids.map((i) => { const x = t.get(i.pid); return { read: x.read, streams: x.streams, taken: x.taken.length, loose: x.loose }; }); };
const free = (x) => x.read && !x.streams && !x.taken && !x.loose;
const quiet = (...ids) => until(async () => (await tiesOf(...ids)).every(free), 5000);   // the last call's connection is let go a moment after its answer
const answersAt = (sock) => new Promise((r) => { const c = net.connect(sock); const end = (v) => { try { c.destroy(); } catch { /* */ } r(v); }; c.on('error', () => end(false)); c.once('connect', () => end(true)); setTimeout(() => end(false), 1000); });

// ── THE FENCE: the driver names its folder before anything starts ──
const S0 = session('00'), sawFirst = {};
const none = who(S0, sawFirst);
const place = sawFirst.socketDir ? path.resolve(sawFirst.socketDir) : '';
const inside = place.startsWith(SOCK + path.sep) && !none && !sawFirst.active;
ok(inside, "THE FENCE: the driver itself names a session folder under this run's root, and no driver stands — only then is anything started", { inside, active: !!sawFirst.active, answered: !!sawFirst.answered });

const servers = [], sockets = [];
const COPIES = mutantCopies('browser-replaced-drivers-chrome', REPO), KEEPER = 'src/server/browser-keeper.js';
let med = null;
try {
  if (inside) {
    RUN_DIR = place;
    // ── one loopback page: each load has its own birth mark and one box to type in ──
    const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html><title>${q.url}</title><input id="i"><script>window.__born = Math.random().toString(36).slice(2);</script>`); });
    const PORT = await freePort();
    await new Promise((r, e) => { srv.once('error', e); srv.listen(PORT, '127.0.0.1', r); }); servers.push(srv);
    const PAGE = (n) => `http://127.0.0.1:${PORT}/${n}`;
    // ── one Chrome, the suite's own (the handle is held by this run's end from the spawn on) ──
    const CDP = await freePort(), CTMP = path.join(ROOT, 'ct'), CHOME = path.join(ROOT, 'ch'), PROF = path.join(ROOT, 'p');
    for (const d of [CTMP, CHOME]) fs.mkdirSync(d, { mode: 0o700 });
    chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${PROF}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(ENV, { roots: [ROOT], tmp: CTMP, home: CHOME, runnerNames: false }) });
    chrome.on('error', () => { /* said by the leg below */ });
    const up = await waitBrowserTarget(CDP, { child: chrome, polls: 100, everyMs: 200, deadlineMs: 20000 });   // a leg was judged above (the fence): a miss is said by the door, and this run's own leg and end follow
    const RAW = (up && up.webSocketDebuggerUrl) || null, chromeId = holdChrome();
    ok(!!RAW && !!chromeId, "the suite's ONE Chrome answers on the loopback (headless, its own folder under the root)");
    const opened = (url, more = {}) => new Promise((r) => { const ws = new WebSocket(url, { maxPayload: 32 * 1024 * 1024, ...more }); ws.on('error', () => r(null)); ws.once('open', () => r(ws)); });
    const ask = (ws, method, params = {}) => new Promise((r) => { const id = (ws.n = (ws.n || 0) + 1), t = setTimeout(() => { ws.off('message', on); r(null); }, 5000); const on = (d) => { let m = null; try { m = JSON.parse(d); } catch { return; } if (m.id !== id) return; clearTimeout(t); ws.off('message', on); r(m.result || null); }; ws.on('message', on); try { ws.send(Js({ id, method, params })); } catch { clearTimeout(t); r(null); } });
    const bws = RAW ? await opened(RAW) : null; if (bws) sockets.push(bws);
    /** the browser's OWN list, and each page's own state: { id: { url, born, typed } } */
    const pages = async () => {
      const l = bws ? await ask(bws, 'Target.getTargets') : null, out = {};
      for (const t of ((l && l.targetInfos) || []).filter((x) => x.type === 'page')) {
        const ws = await opened(`ws://127.0.0.1:${CDP}/devtools/page/${t.targetId}`);
        const r = ws ? await ask(ws, 'Runtime.evaluate', { returnByValue: true, expression: "[window.__born || null, (document.getElementById('i') || {}).value || null, innerWidth + 'x' + innerHeight]" }) : null;
        const v = r && r.result && Array.isArray(r.result.value) ? r.result.value : [];
        out[String(t.targetId).toUpperCase()] = { url: pathIn(t.url), born: v[0] || null, typed: v[1] || null, size: v[2] || null };
        if (ws) ws.close();
      }
      return out;
    };
    const typeIn = async (id, text) => { const ws = await opened(`ws://127.0.0.1:${CDP}/devtools/page/${id}`); if (ws) { await ask(ws, 'Runtime.evaluate', { expression: `document.getElementById('i').value = ${Js(text)}` }); ws.close(); } };
    const kept = (a, b) => { const x = Object.keys(a); return x.length === Object.keys(b).length && x.every((id) => b[id] && b[id].born === a[id].born && b[id].typed === a[id].typed); };
    const active = async (s) => { const r = await call(s, ['tab', 'list']); const t = r.data && Array.isArray(r.data.tabs) ? r.data.tabs.find((x) => x.active) : null; return t ? pathIn(t.url) : (r.why || null); };

    med = MED.create({ log: { log: () => { }, warn: () => { } } });
    const scoped = async (s) => {
      const g = await med.grantFor({ profileId: PROFILE, browserKey: s.key, upstream: RAW, mode: M.SCOPE_MODE, paused: () => false });
      s.url = (g && g.url) || null;
      ok(ADDRESS.test(String(s.url || '')), `THE FENCE: the grant of session ${s.name} is an address on the loopback, before its first command`, { answered: !!g, address: String(s.url || '').replace(/^(\w+:\/\/[^/]+).*/, '$1/…') });
      return s;
    };
    const attached = (s) => { const g = med.list().find((x) => x.browserKey === s.key); return g ? g.connections : 0; };

    // ── THE KEEPER: the product's, over a data folder of the run's; the profile's record names the suite's Chrome ──
    const hub = (Kmod, tag) => {
      const dataDir = path.join(ROOT, `d-${tag}`); fs.mkdirSync(dataDir, { mode: 0o700 });
      const h = { programs: [], told: [], lines: [], table: [] }, born = Date.now(); let skew = 0;
      const log = { log: (l) => h.lines.push(String(l)), warn: (l) => h.lines.push(String(l)), error: (l) => h.lines.push(String(l)) }, now = () => Date.now() + skew;
      const runtime = F.createBrowserRuntime({ env: ENV, tmpDir: TMP, socketDir: SOCK, daemonCwd: () => ({ ok: true, dir: CWD }), cmd: REAL_AB, execFileImpl: (bin, args, opts, cb) => { h.programs.push(args.map(String).join(' ')); return execFile(bin, args, { ...opts, env: driverEnv(opts.env, { roots: [ROOT], tmp: TMP, xdg: XDG }) }, cb); } });
      const k = Kmod.create({ dataDir, homeDir: HOME, env: () => ENV, liveKeys: () => new Set(['01', '02', '03'].map(keyOf)), install: false, log, now, hubUp: () => now() - born, tickMs: 3600e3, runtime, ...socketPlaces(),
        whoServes: async (qs) => { const t0 = Date.now(), r = await F.whoServes(qs); h.told.push({ who: r.map((x) => x && x.pid), ms: Date.now() - t0 }); return r; },   // the product's own, its answers kept
        daemonTable: async () => { const own = new Set([chromeId, ...h.table].map((i) => i.pid)); return (await heldTable(held)()).filter((x) => own.has(x.pid)); } });   // the run's OWN table (what it holds, each read again by its start): the browser and this scene's two, never the machine's
      keepers.push(k);
      k.createProfile({ label: 'the suite' }, { owner: { kind: 'instance', id: null }, id: PROFILE });
      k.reshapeStore((reg) => {
        reg.browsers[PROFILE] = { profileId: PROFILE, ns: NS, launch: 'attach', pid: chromeId.pid, starttime: chromeId.starttime, socketDir: SOCK, cdpUrl: RAW, state: 'ready', startedAt: now(), hostId: null, external: false, browser: { pid: chromeId.pid, starttime: chromeId.starttime, dir: PROF } };
        for (const n of ['01', '02', '03']) reg.leases.push({ profileId: PROFILE, browserKey: keyOf(n), sessionId: `sess-${n}`, targetId: null, since: now(), input: 'agent', viewers: 0, carrierLostAt: null, alias: 'suite' });
      });
      h.plain = k.machineConfigFile();
      h.census = async () => { skew += 2 * MIN; const n = h.told.length, t0 = Date.now(), o = await k.orphanCensus('the suite', now(), { force: true }); return { ended: o.ended.map((x) => x.pid), told: h.told.slice(n), ms: Date.now() - t0 }; };
      h.said = () => h.lines.filter((l) => /replaced driver/.test(l));
      return h;
    };

    // ── THE SCENE: two drivers of ONE session, both alive; `hold` = the first has a command out in it when the second comes ──
    const two = async (n, h, tag, hold = false) => {
      const s = await scoped(session(n, h)), r = [await call(s, ['tab', 'new', PAGE(`${tag}-a`)])];
      if (!hold) r.push(await call(s, ['tab', 'new', PAGE(`${tag}-b`)]), await call(s, ['set', 'viewport', '900', '700']));   // …and a page size set through the first
      const first = who(s), port = streamPort(s), sock = fileOf(s, 'sock');
      const out = hold ? { ended: null } : null;
      if (hold) { out.done = call(s, ['wait', String(HOLD_MS)]).then((x) => { out.ended = x; }); // the command itself, not one of the client's short looks before it: eight readings in a row over a second
        let row = 0; out.seen = !!first && await until(async () => { row = (await tiesOf(first))[0].taken > 0 ? row + 1 : 0; return row >= 8; }, 6000, 150); }
      const mine = !!first && filesOf(s).includes('sock') && tiedUnder(sock, ROOT) && fs.lstatSync(sock).isSocket();
      if (mine) fs.unlinkSync(sock);   // the run's own session file, looked at: a socket under this run's root, through no link
      r.push(await call(s, ['--pin-tab', 'tab', 'new', PAGE(`${tag}-c`)]));
      const second = who(s);
      h.table = [first, second].filter(Boolean);
      const formed = mine && r.every((x) => x.ok) && !!second && said(second) !== said(first) && same(first) && same(second) && attached(s) === 2 && (!hold || (out.seen && out.ended === null));
      return { s, first, second, port, out, formed, facts: { first: said(first), second: said(second), attached: attached(s), calls: r.map((x) => x.why), ...(hold ? { 'a command is out in it': !!out.seen } : {}) } };
    };
    const room = (what) => { if (!RAW) return false; if (left() >= SCENE_MS) return true; ok(false, `${what}: NOT RUN — less than ${SCENE_MS / 1000} s of the run's own three minutes were left`); return false; };
    const H = RAW ? hub(K, 'real') : null;

    // ── ① THE CENSUS ENDS THE REPLACED ONE ──
    if (room('①')) {
      const { s, first, second, formed, facts } = await two('01', H, 'one');
      const mineOf = (p) => Object.entries(p).filter(([, x]) => x.url.startsWith('/one-'));
      const loaded = await until(async () => { const l = mineOf(await pages()); return l.length === 3 && l.every(([, x]) => x.born); }, 8000, 150);   // `tab new` answers before its page is loaded
      for (const [id, p] of mineOf(await pages())) await typeIn(id, `typed in ${p.url}`);
      const before = await pages(), activeBefore = await active(s), filesBefore = filesOf(s), ties = formed ? (await quiet(first, second), await tiesOf(first, second)) : [], stood = loaded && mineOf(before).length === 3 && mineOf(before).every(([, p]) => p.born && p.typed === `typed in ${p.url}`);
      ok(formed && stood && ties.length === 2 && ties.every(free), '① the scene stands: two real drivers of ONE session on the living browser, three tabs of its own loaded and typed in, nobody standing on either (read off the kernel)', { ...facts, loaded, stood, ties });
      if (formed && stood) {
        const c1 = await H.census(), stands1 = same(first), c2 = await H.census();
        const gone = await until(() => !same(first), 3000); await sleep(500);
        const after = await pages(), filesAfter = filesOf(s), next = await call(s, ['get', 'url']), third = who(s), activeAfter = await active(s), still = await pages(), c3 = await H.census();
        const sizes = (p) => Object.fromEntries(mineOf(p).map(([, x]) => [x.url, x.size]));
        Object.assign(facts, { census: [c1, c2, c3].map((c) => ({ ended: c.ended.length, told: c.told, ms: c.ms })), stands1, gone, 'the browser is the same process': same(chromeId), 'every tab as it was': kept(before, after), 'and after the next command': kept(before, still), 'the present one stands': same(second), filesBefore, filesAfter, next: { ok: next.ok, ms: next.ms, url: next.data && next.data.url ? pathIn(next.data.url) : null, why: next.why }, 'who answers now': said(third), activeBefore, activeAfter, 'attached now': attached(s), said: H.said().map((l) => l.replace(/^\[browser\] /, '')) });
        console.log(`REPLACED DRIVER MEASURE ${Js(facts)}`);
        console.log(`REPLACED DRIVER MEASURE the page sizes (900x700 was set through the first, on one-b): before ${Js(sizes(before))} · after its end ${Js(sizes(after))}`);   // read, not judged: a set size keeps a driver (the fast suite's leg)
        ok(Js(c1.ended) === '[]' && stands1 && Js(c2.ended) === Js([first.pid]) && gone, '① the first census ends nothing, the second ends the replaced one', facts);
        ok(same(chromeId) && kept(before, after) && kept(before, still), '① the browser is the same process, every tab stands, none was loaded again, what was typed is there', { before, after, still });
        ok(same(second) && Js(filesAfter) === Js(filesBefore) && next.ok && said(third) === said(second) && activeAfter === activeBefore && attached(s) === 1, "① the present driver stands with every file of its session, and the session's next command is answered by it, on the same tab", facts);
        ok(Js([c1, c2, c3].map((c) => c.told.map((x) => x.who))) === Js([[[second.pid]], [[second.pid]], []]), '① who serves is told of the present driver at both censuses, the same one the driver names of itself, and is not read any more once one stands', facts.census);
        ok(H.said().length === 1 && H.said()[0].includes(`the replaced driver pid ${first.pid} of session ${s.name}: another driver serves its session now — ended`), '① one line in the journal: the number, the session, the reason', H.said());
      }
    }

    // ── ② A COMMAND OUT IN IT, THEN A LIVE VIEW ALONE ON IT ──
    if (room('②')) {
      const { s, first, second, port, out, formed, facts } = await two('02', H, 'two', true);
      const t1 = formed ? await tiesOf(first, second) : [];
      ok(formed && t1.length === 2 && t1[0].read && t1[0].taken > 0 && !t1[0].streams && free({ ...t1[1], loose: 0 }), '② the scene stands: a command is out in the replaced driver, nobody watches it (read off the kernel)', { ...facts, ties: t1 });
      if (formed) {
        const a = [await H.census(), await H.census()], t2 = await tiesOf(first, second), outStill = out.ended === null && t2[0].taken > 0;
        const view = port ? await opened(`ws://127.0.0.1:${port}`, { headers: { Origin: S.originHeaderFor(port) } }) : null; if (view) sockets.push(view);
        await out.done; const letGo = await until(async () => { const t = await tiesOf(first, second); return t.every((x) => x.read && !x.taken && !x.loose) && t[0].streams > 0; }, 5000);
        const b = [await H.census(), await H.census()], t3 = await tiesOf(first, second), stood = same(first);
        if (view) view.close(); const closed = await until(async () => (await tiesOf(first))[0].streams === 0, 5000);
        const c = [await H.census(), await H.census()], gone = await until(() => !same(first), 3000), third = who(s);
        const f = { 'the command alone': a.map((x) => x.ended.length), outStill, 'its command ended': out.ended && out.ended.ok, view: !!view, letGo, 'the view alone': b.map((x) => x.ended.length), ties: [t1, t2, t3], stood, closed, 'nobody on it': c.map((x) => x.ended.length), gone, 'the present one stands': same(second), 'and serves': said(third) === said(second), 'the browser is the same process': same(chromeId), ms: [...a, ...b, ...c].map((x) => x.ms) };
        console.log(`REPLACED DRIVER MEASURE held ${Js(f)}`);
        ok(outStill && Js(f['the command alone']) === '[0,0]' && !!out.ended && out.ended.ok, '② kept over two censuses while a command alone is out in it, and the command answers', f);
        ok(!!view && letGo && t3[0].streams > 0 && Js(f['the view alone']) === '[0,0]' && stood, '② its command over, the live view alone keeps it', f);
        ok(closed && Js(c.map((x) => x.ended)) === Js([[], [first.pid]]) && gone && same(second) && said(third) === said(second) && same(chromeId), '② the view closed: the second census after ends it; the present one stands and serves', f);
      }
    }

    // ── ③ RED: a soft signal first ──
    if (room('③')) {
      const src = fs.readFileSync(path.join(REPO, KEEPER), 'utf8'), from = "{ hard: true, site: 'the keeper: a replaced driver'", once = src.split(from).length - 1;
      ok(once === 1, `③ the red's anchor stands once in the keeper (${once})`);
      const R = hub(COPIES.load(KEEPER, src.replace(from, () => "{ hard: false, termMs: 10000, site: 'the keeper: a replaced driver'"), 'soft-first'), 'soft');
      const { s, first, second, formed, facts } = await two('03', R, 'red');
      if (formed) await quiet(first, second);
      const c1 = formed ? await R.census() : null, c2 = formed ? await R.census() : null, files = filesOf(s), next = formed ? await call(s, ['get', 'url']) : null, third = who(s);
      ok(formed && Js([c1.ended, c2.ended]) === Js([[], [first.pid]]) && !files.includes('sock') && !files.includes('pid') && !!third && said(third) !== said(second) && same(second),
        "③ RED (a copy that signals softly first): the present driver's files go with the replaced one, the session's next command starts a third, and the present one is left behind", { ...facts, files, next: next && next.why, third: said(third) });
    }

    // ── ④ WHERE NO DRIVER STANDS ──
    if (H && room('④')) {
      const stands = async (s) => { const at = fs.existsSync(fileOf(s, 'sock')) ? await answersAt(fileOf(s, 'sock')) : false; const h = holdSocketDaemons(held, { bin: REAL_AB, env: ENV, roots: [ROOT], onlyNew: true }); return { answersOnItsSocket: at, newlyHeld: (h.fresh || []).map((x) => x.session) }; };
      const one = session('01', H), never = session('09', H), present = who(one);
      H.table = [present].filter(Boolean);
      const sees = await stands(one);   // the control: the same measure sees a driver that stands
      const end = present ? endId(present, 'SIGKILL') : { ok: false }; await until(() => !same(present), 3000);
      const filesLeft = filesOf(one), c = [await H.census(), await H.census()], told = await F.whoServes([one, never].map((s) => ({ at: fileOf(s, 'sock'), pids: [] }))), filesThen = [filesOf(one), filesOf(never)];   // (read before the suite's own question below: its client takes a dead session's files away)
      await sleep(3000);   // a driver any of it had started would have made its socket by now
      const f = { sees, ended: !!end.ok, filesLeft, census: c.map((x) => [x.ended.length, x.told.length]), told, after: { 'files left': await stands(one), 'never one': await stands(never) }, files: filesThen };
      console.log(`REPLACED DRIVER MEASURE none stands ${Js(f)}`);
      ok(sees.answersOnItsSocket && f.ended && filesLeft.includes('sock') && filesLeft.includes('pid'), "④ the scene stands: the session's last driver is ended and its files are still there (while it stood, the same measure saw it)", f);
      ok(Js(f.census) === '[[0,0],[0,0]]' && Js(told) === '[null,null]' && Object.values(f.after).every((x) => !x.answersOnItsSocket && !x.newlyHeld.length) && Js(f.files) === Js([filesLeft, []]), '④ where no driver stands the census reads nobody, the reading of who serves tells nobody, and none is left behind: neither for the session whose files stand nor for one that never had a driver', f);
    }
    if (H) ok(H.programs.length === 0, '④ over every census of this run the keeper started no program', H.programs);
  }
} finally {
  for (const x of sockets) { try { x.close(); } catch { /* */ } }
  try { if (med) med.shutdown(); } catch { /* */ }
  for (const x of servers) { try { x.closeAllConnections(); x.close(); } catch { /* */ } }
}
const e = theEnd(), v = verdictJudged(e.v, { ranDriver: inside });
console.log(`the end: ${e.signalled} process(es) the run held were ended by number and start time (${e.hard} by the hard signal), ${Math.round((Date.now() - T0) / 1000)} s in all`);
ok(v.pass, v.text);
if (inside) for (const r of copiesCensus(COPIES.files, COPIES.dir, REPO, { minCopies: 1 })) ok(r.pass === true, r.name, r.detail);
report();
