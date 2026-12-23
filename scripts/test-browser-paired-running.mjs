#!/usr/bin/env node
// A PAIRED MACHINE's BROWSER THAT RUNS, OVER A START OF VIBESPACE AND OVER A START OF THE PROFILE (主开发 r15261 / r15288 / r15305 /
// r15328 / r15335, lane bl-tests-chrome; the essay is docs/kb-bugfix-invariants.md «THE FIRST START OF VIBESPACE AFTER A PAIRED
// MACHINE's BROWSER WAS OPENED CLOSED IT»). The same browser is there after a start of the hub; a start of the profile over a browser
// that runs joins it, no page opened over the person's; a refused start has a way out; a start waits for its profile's stop in flight.
//
// The fault (in the release through 2.369.453): the driver compares the idle time of an ask with the one its own process was started
// with, «none» against a number included; another one ⇒ it starts itself again, its Chrome is closed, a new one opened, and the ask is
// answered WELL with the new browser's address (published source of 0.38.1 and 0.38.2, cli/src/connection.rs
// daemon_config_fingerprint). The hub started a paired machine's browser with 0 and asked its address with none at each of its own
// starts: the first one after the browser was opened closed it (the driver it left runs with none; the next such ask agrees with it).
// THE STAND-IN DRIVER keeps that one rule and nothing else. Its daemon = a `sleep` this suite starts with the environment the driver
// would give its own (so the number, the start time and the idle time are READ as on a machine); its Chrome = one loopback endpoint
// that states the browser's id of the moment. Everything between is the product's: the keeper, the access layer with its forward, the
// machine's op table, the runtime. The red controls are copies of the product with one rule taken out each.
//
// No browser and no driver is started, port 0 everywhere, scratch dirs only; the process table is empty here, so no process of anybody
// else is read; every `sleep` is ended by the handle it was started with, on every way out.
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const S = require('../src/browser-serve.js');
const A = require('../src/server/browser-access.js');
const K = require('../src/server/browser-keeper.js');
const T = require('../src/browser-trace.js');
const WIN = require('../src/browser-windows.js');
const LIMITS = require('../src/keeper-limits.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

// ── scratch world ──
const ROOT = scratchDir('browser-paired-running');   // minted AND stamped with this run's record
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nif (process.argv[2] === '--version') { console.log('agent-browser 0.38.2'); process.exit(0); }\nprocess.exit(1);\n`, { mode: 0o755 });   // first on PATH: whoever looks for the driver's program meets this one, which starts nothing
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
process.env.HOME = HOME;
const localEnv = { PATH: PATH_ENV, HOME };
const settings = { 'browser.idleTimeoutMs': 60000 };
const servers = new Set(), kids = [];
function cleanup() {
  for (const c of kids) endChild(c);   // by the handle each was started with
  for (const s of servers) { try { s.close(); } catch { /* gone */ } }
  fs.rmSync(ROOT, { recursive: true, force: true });
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });
// the machine's loopback, one connection a call (the device link's own shape)
const tcpForward = async (port) => {
  const up = net.connect({ host: '127.0.0.1', port });
  const handle = { onData: null, onClose: null, write: (b) => { try { up.write(b); } catch { /* gone */ } }, close: () => { try { up.destroy(); } catch { /* gone */ } } };
  await new Promise((resolve, reject) => { up.once('connect', resolve); up.once('error', reject); });
  up.on('data', (b) => handle.onData?.(b)); up.on('close', () => handle.onClose?.()); up.on('error', () => handle.onClose?.());
  return handle;
};

console.log('— a start of VibeSpace leaves a paired machine\'s browser as it is (the driver is asked only where the browser cannot be proven)');
{
  const MA = mutantCopies('browser-paired-running', REPO);
  const KF = 'src/server/browser-keeper.js', SF = 'src/browser-serve.js';
  const kText = fs.readFileSync(path.join(REPO, KF), 'utf8'), sText = fs.readFileSync(path.join(REPO, SF), 'utf8');
  const IDLE = 'AGENT_BROWSER_IDLE_TIMEOUT_MS', KEY_P = 'bk-0000a0b1', HOST = 'dev-9';
  const HMK = require('../src/hub-mark.js'), F = require('../src/browser-facts.js'), tableOf = F.daemonRows; F.daemonRows = async () => [];   // read at call time by the keeper and the op table, copies included; given back below
  let seq = 0;
  // one machine: its driver, its Chrome's endpoint, its agent (a module of the op table)
  const machine = async (agent) => {
    const m = { daemon: null, asks: [], restarts: 0, closes: 0, answer: 'own', say: null, fail: null, deaf: null, mute: false, shut: false, late: false, line: '', gate: null, onLook: null, stop: null };
    const chrome = http.createServer(async (req, res) => {
      if (m.onLook) { const f = m.onLook; m.onLook = null; await f().catch(() => { }); }   // its own error is the scene's to tell (m.stop)
      const own = `ws://${req.headers.host}/devtools/browser/${m.daemon ? m.daemon.id : 'none'}`;
      if (m.answer === 'silent') return;
      if (m.answer === 'cut') { res.writeHead(200, { 'Content-Length': 4000 }); res.write('{"Browser":'); setTimeout(() => res.destroy(), 20); return; }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ Browser: 'Fake/9.0', ...(m.answer === 'unnamed' ? {} : { webSocketDebuggerUrl: m.answer === 'another' ? own.replace(/[^/]+$/, 'somebody-elses') : own }) }));
    });
    servers.add(chrome);
    m.port = await new Promise((r) => chrome.listen(0, '127.0.0.1', () => r(chrome.address().port)));
    const start = (env) => { const child = spawn('sleep', ['600'], { stdio: 'ignore', env }); kids.push(child); m.daemon = { child, idle: typeof env[IDLE] === 'string' ? env[IDLE] : null, id: `browser-${++seq}` }; };
    const end = () => { if (m.daemon) endChild(m.daemon.child); m.daemon = null; };
    const driver = (bin, args, opts, cb) => {
      const idle = typeof opts.env[IDLE] === 'string' ? opts.env[IDLE] : null, verb = args.slice(0, 2).join(' ');
      const say = (data) => setImmediate(() => cb(null, JSON.stringify({ success: true, data }), ''));
      const quiet = () => setImmediate(() => cb(Object.assign(new Error('Command failed'), { killed: true, signal: 'SIGTERM' }), '', m.late ? m.line : ''));   // no answer in the bound (`line`: what it had written before that)
      if (verb === 'session info') return m.mute ? quiet() : say({ active: m.daemon !== null, pid: m.daemon ? m.daemon.child.pid : null, socketDir: ROOT, version: '0.38.2' });   // starts nothing, compares nothing
      if (verb === 'close --all') { if (m.shut) return quiet(); m.closes++; end(); return say({ closed: true }); }   // nor does this
      m.asks.push({ verb, idle });
      if (verb === 'get cdp-url' && m.daemon && m.deaf === m.daemon.id) return quiet();   // this browser never states its address
      if (m.fail && verb === 'get cdp-url') { const how = m.fail; m.fail = null; return setImmediate(() => cb(Object.assign(new Error('Command failed'), how === 'silent' ? { killed: true, signal: 'SIGTERM' } : { code: 1 }), '', how === 'silent' ? '' : m.words || 'Chrome not found')); }
      if (m.late && verb === 'open about:blank') { if (m.late !== 'none') start(opts.env); return m.gate ? m.gate.then(quiet) : quiet(); }   // no word within our bound; its browser comes up all the same («none»: no driver stands)
      if (m.daemon && m.daemon.idle !== idle) { end(); m.restarts++; }
      if (!m.daemon) start(opts.env);
      return say(verb === 'get cdp-url' ? { cdpUrl: `ws://127.0.0.1:${m.port}/devtools/browser/${m.daemon.id}` } : { url: args[1] });
    };
    const home = path.join(ROOT, `ah${++seq}`); fs.mkdirSync(home, { recursive: true });
    m.runs = (Mod) => { const bs = m.bs = Mod.install({ env: { PATH: PATH_ENV, HOME: home }, homeDir: home, execFileImpl: driver }); m.agent = async (action, params) => { const r = await Mod.runBrowserServeOp(bs, action, params); return m.say ? m.say(action, r) : r; }; };
    m.runs(agent);
    m.hosts = { isLocal: (id) => !id || id === 'local', get: (id) => ({ id }), deviceBounded: async () => ({ browserServe: (action, params) => m.agent(action, params), tcpForward }) };
    return m;
  };
  // one life of the hub over that machine (`data` is kept from one life to the next); on the hub's own machine no driver answers.
  // The bound of a browser's own answer is wide (a busy machine is no fault of the product) but in the scene that waits for it
  const noDriver = (bin, args, opts, cb) => setImmediate(() => (args[0] === '--version' ? cb(null, 'agent-browser 0.38.2\n', '') : cb(Object.assign(new Error('no driver on the hub here'), { code: 1 }), '', '')));
  const hubLife = (Mod, m, data, extra = {}) => {
    const acc = A.create({ hosts: m.hosts, env: () => localEnv, homeDir: HOME, install: false, log: { log: () => { }, warn: () => { } } });
    const k = Mod.create({ dataDir: data, homeDir: HOME, env: () => localEnv, broadcast: () => { }, serverSetting: (x) => settings[x], serverNotice: () => { }, getTelemetry: () => null,
      runtime: F.createBrowserRuntime({ env: localEnv, execFileImpl: noDriver }), facts: F.createBrowserFacts({ env: localEnv, execFileImpl: noDriver }),
      liveKeys: () => new Set([KEY_P]), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log: { log: () => { }, warn: () => { }, error: () => { } }, tickMs: 3600e3, install: false, access: acc, hostKnown: () => true, answerAskMs: 8000, ...extra });
    return { k, acc, end: () => { k.shutdown(); acc.shutdown(); } };
  };
  // THE SCENE: a hub starts the browser on the machine and ends; each next life is a START of VibeSpace over it.
  // `lives` = [[the hub's module, the agent's module], …]; `before` = what is changed before the last start, `after` = what is done after it
  const scene = async (lives, before = null, extra = {}, after = null) => {
    const m = await machine(lives[0][1]), data = path.join(ROOT, `ad${++seq}`); fs.mkdirSync(data, { recursive: true });
    let h = hubLife(lives[0][0], m, data, extra);
    const p = h.k.createProfile({ label: 'On the other machine', host: HOST }, { owner: { kind: 'session', id: KEY_P } });
    await h.k.attach({ profileId: p.id, browserKey: KEY_P, sessionId: 'sess-p' });
    const first = { ...h.k.browserOf(p.id) }, firstId = m.daemon.id, points = [];
    for (const [i, [hubMod, agentMod]] of lives.slice(1).entries()) {
      h.end();
      m.runs(agentMod); m.asks.length = 0; points.length = 0;
      h = hubLife(hubMod, m, data, { mediator: { available: () => true, port: () => null, list: () => [], repoint: (id, url) => points.push({ id, url }) }, ...extra });
      h.k.list();   // the registry read
      if (before && i === lives.length - 2) before(m, h.k._reg().browsers[p.id], h.k, p.id);
      await h.k.boot();
    }
    if (m.stop) await m.stop;
    const did = after ? await after(m, h.k, p.id) : null;
    const rec = { ...h.k.browserOf(p.id) }, d = m.daemon;
    const out = { restarts: m.restarts, closes: m.closes, asks: m.asks.map((a) => a.idle), verbs: m.asks.map((a) => a.verb).join(' · '), after: did, same: d !== null && d.id === firstId, state: rec.state, first, rec, forwards: h.acc.forwards().map((f) => f.refs), points: [...points], id: p.id, now: { id: d ? d.id : null, pid: d ? d.child.pid : null } };
    h.end();
    return out;
  };
  const seen = (o) => JSON.stringify({ restarts: o.restarts, closes: o.closes, asks: o.asks, verbs: o.verbs, same: o.same, state: o.state, forwards: o.forwards, recorded: o.rec.pid === o.now.pid, error: o.rec.lastError || null });
  const edits = (text, file, pairs) => pairs.reduce((t, [from, to, mode]) => editAnchor(t, from, to, file, mode), text);

  // THE RELEASE's TWO HALVES, put back in copies: the op names no idle time and says none; the hub always asks the driver, says
  // nothing of the idle time, keeps none, and records the driver's number as it read it BEFORE the ask
  const wasText = edits(sText, SF, [
    ["  const idle = idleEnvOf(pid, hubs), said = idle[IDLE_ENV];\n  const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: { ...(viewEnvOf(bs, ns) || {}), ...idle } });", '  const cdp = await bs.runtime.cdpUrl(ns, { dir, extraEnv: viewEnvOf(bs, ns) });'],
    [", idleMs: /^\\d+$/.test(said || '') ? Number(said) : null };", ' };']]);
  const agentWas = MA.load(SF, wasText, 'agent-of-the-release');
  const AFTER = "        try { const after = await machineCall(rec.hostId, 'status', { profileId: rec.profileId }); if (after.active) st = after; } catch { /* the number before it stands */ }\n";
  const hubWas = MA.load(KF, edits(kText, KF, [['      let fwd = await keptForward(rec, st);', '      let fwd = null;'], ['profileId: rec.profileId, idleMs: idle });', 'profileId: rec.profileId });'], [AFTER, ''], [' rec.driverIdle = idle;', '']]), 'hub-of-the-release');

  const cured = await scene([[K, S], [K, S]]);
  ok(cured.restarts === 0 && cured.same === true && cured.asks.length === 0 && cured.state === 'ready', 'r15261 (1): VibeSpace starts again over a paired machine\'s running browser: the SAME browser is there and its driver was asked nothing (the browser itself states the kept address, its id included)', seen(cured));
  ok(cured.rec.pid === cured.first.pid && cured.rec.starttime === cured.first.starttime && cured.rec.remoteCdpUrl === cured.first.remoteCdpUrl && cured.rec.cdpUrl === `ws://127.0.0.1:${cured.rec.forward.localPort}/devtools/browser/${cured.now.id}` && cured.forwards.length === 1 && cured.forwards[0] === 1, '…its record as it was, over ONE new forward held once', JSON.stringify({ forward: cured.rec.forward, forwards: cured.forwards }));
  ok(cured.points.length === 1 && cured.points[0].id === cured.id && cured.points[0].url === cured.rec.cdpUrl, '…and the mediator is pointed at the new forward on this road as on the other', JSON.stringify(cured.points.length));
  const was = await scene([[hubWas, agentWas], [hubWas, agentWas]]);
  ok(was.restarts === 1 && was.same === false && was.asks.length === 1 && was.asks[0] === null && was.state === 'ready' && was.rec.remoteCdpUrl === `${was.first.remoteCdpUrl.replace(/[^/]+$/, '')}${was.now.id}`, 'r15261 RED (the release\'s two halves, copies): the same start asks the address with NO idle time, the driver starts itself again, the person\'s browser is closed and another stands in its place — and the record reads ready, nobody is told', seen(was));

  const oldAgent = await scene([[K, agentWas], [K, agentWas]]);
  ok(oldAgent.restarts === 0 && oldAgent.same === true && oldAgent.asks.length === 0 && oldAgent.state === 'ready', 'r15261 (4): the hub\'s half ALONE is enough where the browser is proven: an agent of the release on the machine, its op as it was — no restart', seen(oldAgent));
  const oldHub = await scene([[hubWas, S], [hubWas, S]]);
  ok(oldHub.restarts === 0 && oldHub.same === true && oldHub.asks.length === 1 && oldHub.asks[0] === '0' && oldHub.state === 'ready', 'r15261 (2): the agent\'s half ALONE is enough: a hub of the release, which always asks the driver, is answered under the idle time that driver was started with (0) — no restart', seen(oldHub));

  // THE BROWSER'S OWN ID IS THE PROOF, whatever the record knows of its driver — over an agent of the release here, whose ask would close it.
  // The record names the driver that runs from then on; what an unknown one runs with is not known
  const KEPT_RULE = '    if (st.pid !== rec.pid && st.daemon && st.daemon.chrome === false) return null;   // the browser that answers there would not be its own';
  const compared = MA.load(KF, editAnchor(kText, KEPT_RULE, '    if (!Number.isInteger(st.pid) || st.pid !== rec.pid || st.starttime == null || st.starttime !== rec.starttime) return null;', KF), 'number-and-start-compared');
  const DRIVER = {
    'another number in the record (what a release wrote that read it before its ask)': (m, rec) => { rec.pid += 1; },
    'another start time in the record': (m, rec) => { rec.starttime += 1; },
    'no start time on either side (a machine with no /proc)': (m, rec) => { rec.starttime = null; m.say = (action, r) => (action === 'status' ? { ...r, starttime: null } : r); },
  };
  for (const [name, change] of Object.entries(DRIVER)) {
    const o = await scene([[K, agentWas], [K, agentWas]], change), red = await scene([[K, agentWas], [compared, agentWas]], change);
    ok(o.asks.length === 0 && o.same === true && o.state === 'ready' && o.forwards.length === 1 && o.forwards[0] === 1 && o.rec.pid === o.now.pid && o.rec.driverIdle === (/another number/.test(name) ? null : 0), `r15261 (1): ${name}: the browser states the kept address, its id included ⇒ it is the recorded one, its driver is asked nothing`, seen(o));
    ok(red.asks.length === 1 && red.asks[0] === null && red.restarts === 1 && red.same === false, '…RED (the driver\'s number and start time asked to agree, a copy): not proven, the driver is asked, the person\'s browser is closed', seen(red));
  }

  // WHERE THE BROWSER IS NOT PROVEN THE RECORDED ONE THE DRIVER IS ASKED — once, under its own idle time; the look's forward is let go
  const CHANGED = {
    noAddress: (m, rec) => { rec.remoteCdpUrl = null; },
    noId: (m, rec) => { rec.remoteCdpUrl = `ws://127.0.0.1:${m.port}/`; },
    another: (m) => { m.answer = 'another'; }, unnamed: (m) => { m.answer = 'unnamed'; }, cut: (m) => { m.answer = 'cut'; }, silent: (m) => { m.answer = 'silent'; },
    empty: (m, rec) => { rec.pid += 1; m.say = (action, r) => (action === 'status' ? { ...r, daemon: { pid: r.pid, starttime: r.starttime, startedAt: null, chrome: false } } : r); },
  };
  const NAMES = { noAddress: 'no kept address', noId: 'a kept address with no browser id', another: 'another browser answers on that port', unnamed: 'a browser that states no address', cut: 'an answer cut mid-way', silent: 'no answer in the bound', empty: 'another driver, with no Chrome under it' };
  for (const key of Object.keys(CHANGED)) {
    const o = await scene([[K, S], [K, S]], CHANGED[key], key === 'silent' ? { answerAskMs: 400 } : {});
    ok(o.asks.length === 1 && o.asks[0] === '0' && o.restarts === 0 && o.state === 'ready' && o.forwards.length === 1 && o.forwards[0] === 1 && o.points.length === 1, `r15261 (1): ${NAMES[key]} ⇒ the driver is asked, once, and nothing starts again; ONE forward is left, held once`, seen(o));
  }
  // THE THREE RULES CUT, in one copy; each scene below meets one of them alone (the two others hold in it whether cut or not)
  const loose = MA.load(KF, edits(kText, KF, [[KEPT_RULE + '\n', ''],
    ['      same = said.ok && (said.url === fwd.url || said.url === kept);', '      same = said.ok;'],
    ['    if (!same && fwd) { try { fwd.close(); } catch { /* none */ } }\n', '']]), 'three-rules-cut');
  const redEmpty = await scene([[K, S], [loose, S]], CHANGED.empty);
  ok(redEmpty.asks.length === 0 && redEmpty.state === 'ready', 'r15261 RED (whether that driver holds a browser is not looked at, a copy): a browser that is not its own is recorded as its', seen(redEmpty));
  const redId = await scene([[K, S], [loose, S]], CHANGED.another);
  ok(redId.asks.length === 0 && redId.state === 'ready', 'r15261 RED (any answer on the port taken, the same copy): another browser is taken for the recorded one', seen(redId));
  const redLook = await scene([[K, S], [loose, S]], CHANGED.cut);
  ok(redLook.asks.length === 1 && redLook.forwards.length === 1 && redLook.forwards[0] === 2, 'r15261 RED (the look\'s forward never let go, the same copy): the machine\'s port is held twice, and one Stop would not close it', seen(redLook));

  // THE ASK ITSELF MAY START THE DRIVER AGAIN (an agent of the release, a browser that could not be proven: the limit that stays): the
  // record names the driver that runs NOW, never the one before the ask. A STOP PRESSED WHILE THE HUB LOOKS: nothing more is asked — the
  // ask would open the browser the person has just closed
  const bare = MA.load(KF, edits(kText, KF, [[AFTER, ''], ['    const stopped = () => stopping.has(rec.profileId) || !B.isLiveBrowser(rec) || reg.browsers[rec.profileId] !== rec;', '    const stopped = () => false;']]), 'no-second-look');
  const again = await scene([[K, S], [K, agentWas]], CHANGED.another), redAgain = await scene([[K, S], [bare, agentWas]], CHANGED.another);
  ok(again.restarts === 1 && again.asks.length === 1 && again.asks[0] === null && again.state === 'ready' && again.rec.pid === again.now.pid && again.rec.driverIdle === null, 'r15261: a browser that cannot be proven, over an agent of the release: its ask names no idle time and the driver starts again (that agent\'s fault, not cured from here) — the record names the driver that runs now, and that it runs with none', seen(again));
  ok(redAgain.restarts === 1 && redAgain.rec.pid !== redAgain.now.pid, 'r15261 RED (the number as it was read before the ask, a copy): the record names a driver that is gone', seen(redAgain));
  const pressed = (m, rec, k, id) => { m.answer = 'another'; m.onLook = () => (m.stop = k.stop(id)); };
  const stop = await scene([[K, S], [K, S]], pressed), redStop = await scene([[K, S], [bare, S]], pressed);
  ok(stop.asks.length === 0 && stop.now.id === null && stop.state === 'stopped' && !stop.rec.lastError && stop.points.every((x) => x.url === null), 'r15261: a Stop pressed while the hub looks at the browser: it is stopped, the driver is asked nothing after it, no browser stands there', seen(stop));
  ok(redStop.asks.length === 1 && redStop.now.id !== null, 'r15261 RED (no look at the record after a wait, the same copy): the ask opens a new browser on the machine after the Stop', seen(redStop));

  // THE UPDATE THAT BRINGS THE CURE: the machine's agent is updated before the new hub's first ask (src/agentd/client.js: the push goes
  // before the hello's ok). A browser that lived through ONE start of the release was opened again by its ask: its driver runs with no
  // idle time; the record names the driver BEFORE it, beside the address of the browser that runs — so it is proven, and asked nothing.
  // Where it cannot be proven its driver is asked, and 0 named to it would close the browser once more
  const ONCE = [[hubWas, agentWas], [hubWas, agentWas]];
  const update = await scene([...ONCE, [K, S]]);
  ok(update.restarts === 1 && update.asks.length === 0 && update.state === 'ready' && update.first.pid !== update.now.pid && update.rec.pid === update.now.pid && update.rec.driverIdle === null, 'r15261: the update itself — a browser the release opened again at an earlier start (that one restart) is NOT closed at this one: it is proven by its id, and the record names its driver from here on', seen(update));
  const updateAsked = await scene([...ONCE, [K, S]], CHANGED.another);
  ok(updateAsked.restarts === 1 && updateAsked.asks.length === 1 && updateAsked.asks[0] === null && updateAsked.state === 'ready' && updateAsked.rec.pid === updateAsked.now.pid, '…nor where it cannot be proven: its driver is asked under what IT was started with, none', seen(updateAsked));
  // …AND THE MACHINE'S OWNER (row B-456e) MEETS THAT UPDATE: the release's agent kept no owner, so the new one gives a running browser's address, or
  // closes it, only to the VibeSpace whose record names its driver — and the release's record names the driver BEFORE its ask. The browser's own
  // id proves it, the adoption writes the driver that runs, and from then on the machine knows the browser as this VibeSpace's
  const agentNone = MA.load(SF, editAnchor(wasText, 'hub = p.hub == null ? null : String(p.hub), take', 'hub = null, take', SF), 'agent-that-keeps-no-owner');
  const ownerIn = (m, id) => S.ownerOf(S.placeOf(m.bs, id).dir).state;
  const stopsIt = async (m, k, id) => {
    const at = { state: k.browserOf(id).state, asked: m.asks.length, restarts: m.restarts, owner: ownerIn(m, id) };
    await k.stop(id); at.gone = m.daemon === null; at.known = ownerIn(m, id);
    await k.attach({ profileId: id, browserKey: KEY_P, sessionId: 'sess-p' }); at.next = k.browserOf(id).state; return at;
  };
  const owned = await scene([[hubWas, agentNone], [hubWas, agentNone], [K, S]], null, {}, stopsIt), redOwned = await scene([[hubWas, agentNone], [hubWas, agentNone], [compared, S]]);
  ok(JSON.stringify(owned.after) === JSON.stringify({ state: 'ready', asked: 0, restarts: 1, owner: 'none', gone: true, known: 'named', next: 'ready' }), 'row B-4112 beside B-456e: a browser of the release, opened again by it once, no owner on its machine: the update shows it (its driver asked nothing), its Stop is accepted and names the owner, the next use starts it', JSON.stringify(owned.after));
  ok(redOwned.state === 'stopped' && redOwned.rec.elsewhere && redOwned.rec.elsewhere.state === 'unknown' && redOwned.now.id !== null && redOwned.asks.length === 0, '…RED (the driver\'s number and start asked to agree, the same copy): the machine refuses this VibeSpace its own person\'s browser, whose it is «unknown»', JSON.stringify({ seen: JSON.parse(seen(redOwned)), elsewhere: redOwned.rec.elsewhere || null }));

  // r15288 (3): THE RECORD READS «stopped» OVER A BROWSER THAT RUNS — its machine was silent at a start of VibeSpace. The next use of the
  // profile JOINS it as it stands: nothing is opened over the person's active tab, whatever its driver was started with
  const silent = (m) => { m.say = () => { throw new Error('the machine did not answer'); }; };
  const used = async (m, k, id) => { const at = k.browserOf(id).state; m.say = null; m.asks.length = 0; await k.attach({ profileId: id, browserKey: KEY_P, sessionId: 'sess-p' }); return at; };
  const Opens = MA.load(SF, editAnchor(sText, '    if (at.runs) {', '    if (false) {', SF), 'a-start-always-opens');
  const joined = await scene([[K, S], [K, S]], silent, {}, used), redJoin = await scene([[K, S], [K, Opens]], silent, {}, used);
  ok(joined.after === 'stopped' && joined.verbs === 'get cdp-url' && joined.asks[0] === '0' && joined.restarts === 0 && joined.same === true && joined.state === 'ready' && joined.forwards.length === 1 && joined.forwards[0] === 1, 'r15288 (3): a machine silent at a start of VibeSpace, its browser running: the next use joins that browser — its address is read, no page is opened', seen(joined));
  ok(joined.rec.display !== null && JSON.stringify(joined.rec.display) === JSON.stringify(joined.first.display) && joined.rec.driverIdle === 0, '…and the record keeps how that browser was launched', JSON.stringify({ display: joined.rec.display, first: joined.first.display, idle: joined.rec.driverIdle }));
  ok(redJoin.verbs === 'open about:blank · get cdp-url' && redJoin.same === true, 'r15288 RED (a start that always opens, a copy): the same browser, an empty page opened over the person\'s active tab', seen(redJoin));
  const joinedOnce = await scene([...ONCE, [K, S]], silent, {}, used), redOnce = await scene([...ONCE, [K, Opens]], silent, {}, used);
  ok(joinedOnce.verbs === 'get cdp-url' && joinedOnce.asks[0] === null && joinedOnce.restarts === 1 && joinedOnce.state === 'ready' && joinedOnce.rec.driverIdle === null, '…one the release had opened again at an earlier start (that one restart) is joined too, its driver asked under what IT was started with, none', seen(joinedOnce));
  ok(redOnce.restarts === 2, '…RED (the same copy): the start names its own idle time, and that browser is closed once more', seen(redOnce));
  // r15305: A PERSON's RESTART OVER A RECORD THAT IS NOT LIVE HERE ends the browser that runs there first. A browser that does not state its
  // address refuses every start, and its record reads «failed»; one whose machine was silent at a start of VibeSpace reads «stopped». The
  // red is the keeper before it: the stop of such a record asked its machine nothing. (`restart` = the two steps of the route)
  const restart = async (k, id) => { try { await k.stop(id, { why: 'user' }); return (await k.start(id, { why: 'restarted by the user' })).state; } catch (e) { return e.code; } };
  const tryStart = (k, id) => k.start(id, { why: 'attach' }).then((b) => b.state, (e) => e.code);
  const unasked = MA.load(KF, editAnchor(kText, "        if (why === 'user' && p0 && rec.hostId && !rec.external && !keepsFolderOf(profileId)) {", '        if (false) {', KF), 'a-stop-not-live-asks-nothing');
  const refusedThen = async (m, k, id) => { m.say = null; m.deaf = m.daemon.id; const code = await tryStart(k, id), b = { ...k.browserOf(id) }; m.asks.length = 0; return { code, state: b.state, mark: b.joinRefused || null, said: b.lastError, then: await restart(k, id) }; };
  const wayOut = await scene([[K, S], [K, S]], silent, {}, refusedThen), redWayOut = await scene([[K, S], [unasked, S]], silent, {}, refusedThen);
  ok(wayOut.after.code === 'no_cdp' && wayOut.after.state === 'failed' && wayOut.after.mark === 'no_cdp' && /did not state its address — no page was opened; the user presses Restart on its row .*\(no CDP url/.test(wayOut.after.said), 'r15305: a start over a browser that does not state its address is refused, no page opened; the record keeps that refusal for its row, whose sentence names Restart', wayOut.after);
  ok(wayOut.after.then === 'ready' && wayOut.closes === 1 && wayOut.same === false && wayOut.verbs === 'open about:blank · get cdp-url' && wayOut.state === 'ready' && !wayOut.rec.joinRefused && !wayOut.rec.lastError && wayOut.forwards.length === 1, '…Restart asks its machine\'s stop, once, and a fresh browser runs there', seen(wayOut));
  ok(redWayOut.after.then === 'no_cdp' && redWayOut.closes === 0 && redWayOut.same === true && redWayOut.state === 'failed', 'r15305 RED (that stop asks nothing, a copy): Restart is refused as the start was — the person has no way out', seen(redWayOut));
  const pressedOn = async (m, k, id) => { const at = k.browserOf(id).state; m.say = null; m.asks.length = 0; return { at, then: await restart(k, id) }; };
  const fresh = await scene([[K, S], [K, S]], silent, {}, pressedOn), redFresh = await scene([[K, S], [unasked, S]], silent, {}, pressedOn);
  ok(fresh.after.at === 'stopped' && fresh.after.then === 'ready' && fresh.closes === 1 && fresh.same === false && fresh.verbs === 'open about:blank · get cdp-url', 'r15305: a machine silent at a start of VibeSpace, its record «stopped»: Restart is a fresh browser there too', seen(fresh));
  ok(redFresh.after.then === 'ready' && redFresh.closes === 0 && redFresh.same === true && redFresh.verbs === 'get cdp-url', 'r15305 RED (the same copy): the person pressed Restart for a fresh browser, and the old one is joined', seen(redFresh));
  // …asked by a person's press alone; a machine that cannot be asked is said on the record, once however often it is pressed
  const away = (m) => { const real = m.agent; m.agent = async () => { throw new Error('the machine did not answer'); }; return () => { m.agent = real; }; };
  const unreached = async (m, k, id) => { const back = away(m); await k.stop(id, { why: 'user' }); await k.stop(id, { why: 'user' }); back(); m.say = null; await k.stop(id, { why: 'idle' }); return String(k.browserOf(id).lastError).split('could not be asked to stop it').length - 1; };
  const said1 = await scene([[K, S], [K, S]], silent, {}, unreached);
  ok(said1.after === 1 && said1.closes === 0 && said1.same === true && said1.state === 'stopped', 'r15305: a machine that cannot be asked: the record says that the browser may still run there; the idle clock\'s own stop asks nothing', seen(said1));
  // r15335: what the panel's judge reads in the records this keeper really writes: these say that the browser may still run, and the row never «stopped»
  const told = { notAsked: T.mayRunText(said1.rec), silent: T.mayRunText((await scene([[K, S], [K, S]], silent)).rec), refused: T.mayRunText(redWayOut.rec), stopped: T.mayRunText(stop.rec), runs: T.mayRunText(cured.rec) };
  ok(/could not be asked to stop it/.test(told.notAsked || '') && /^dev-9 could not be asked/.test(told.silent || '') && /did not state its address/.test(told.refused || '') && told.stopped === null && told.runs === null, 'r15335: a Stop its machine never got, a machine silent at a start, a refused start: each record says that its browser may still run; one stopped clean, and one that runs, do not', told);
  // 主开发 r15352: A START THERE THAT WE STOPPED WAITING FOR. Its record says that the browser may still run, through a next start whose answer was
  // lost too, until one joins that very browser, or a Stop closes it
  const lateThere = async (Mod, { stop = false, beside = false, none = false, line = '', agent = S } = {}) => {
    const m = await machine(agent), data = path.join(ROOT, `ad${++seq}`); fs.mkdirSync(data, { recursive: true });
    const h = hubLife(Mod, m, data), p = h.k.createProfile({ label: 'On the other machine', host: HOST }, { owner: { kind: 'session', id: KEY_P } }), said = () => { const b = h.k.browserOf(p.id); return { state: b.state, late: b.openLeft ? b.openLeft.what : null, told: T.mayRunText(b) }; };
    if (beside) {   // the Stop is pressed while that start still waits
      let open = null; m.late = true; m.gate = new Promise((r) => { open = r; }); const start = tryStart(h.k, p.id);
      for (let i = 0; i < 1600 && !m.daemon; i++) await new Promise((r) => setTimeout(r, 5));
      const at = h.k.browserOf(p.id).state, stop = h.k.stop(p.id, { why: 'user' }); await new Promise((r) => setImmediate(r)); open();
      const code = await start; await stop; const o = { at, code, then: said(), runs: m.daemon !== null }; h.end(); return o;
    }
    if (none) { m.late = 'none'; const code = await tryStart(h.k, p.id), o = { code, cut: said() }; h.end(); return o; }
    m.line = line; m.late = true; const code = await tryStart(h.k, p.id), cut = said(), id = m.daemon.id; m.late = false;
    if (stop) { await h.k.stop(p.id, { why: 'user' }); const o = { code, cut, then: said(), runs: m.daemon !== null }; h.end(); return o; }
    m.say = () => { throw new Error('the link is down'); }; const lost = await tryStart(h.k, p.id), kept = said(); m.say = null;
    const next = await tryStart(h.k, p.id), o = { code, cut, lost, kept, next, then: said(), same: m.daemon !== null && m.daemon.id === id }; h.end(); return o;
  };
  // these scenes run AT ONCE, and so do the groups below: each has its own machine, its own hub and its own data folder
  const stopText = 'delete rec.driverIdle; delete rec.adoptedAt; forgetOpen(rec); }   // r15305';
  const [there, thereStop, redThere, redCarry, midStop, noneCame, redBeside, redNone, lined, redLined] = await Promise.all([
    lateThere(K),
    lateThere(K, { stop: true }),
    lateThere(MA.load(KF, editAnchor(kText, 'rec.joinRefused = e.code; openThere(rec, e);', 'rec.joinRefused = e.code;', KF), 'a-cut-start-says-nothing')),
    lateThere(MA.load(KF, editAnchor(kText, '      if (prevRec && prevRec.openUnresolved) {', '      if (false) {', KF), 'a-lost-answer-forgets')),
    lateThere(K, { beside: true }),
    lateThere(K, { none: true }),
    lateThere(MA.load(KF, editAnchor(kText, stopText, 'delete rec.driverIdle; delete rec.adoptedAt; }   // r15305', KF), 'a-stop-beside-keeps-the-words'), { beside: true }),
    lateThere(K, { none: true, agent: MA.load(SF, editAnchor(sText, 'late = cut && (now.runs === undefined || !!now.info);', 'late = cut;', SF), 'no-driver-may-run') }),
    lateThere(K, { line: 'warning: one other line of the driver' }),
    lateThere(MA.load(KF, editAnchor(kText, 'if (e && e.late === true) {', 'if (e && e.said === B.START_NO_ANSWER) {', KF), 'late-by-the-sentence'), { line: 'warning: one other line of the driver' }),
  ]);
  ok(there.code === 'launch_failed' && there.cut.late === 'late' && /did not start in time/.test(there.cut.told || '') && there.lost !== 'ready' && there.kept.state === 'failed' && there.kept.late === 'late' && there.next === 'ready' && there.same && there.then.late === null && there.then.told === null, 'r15352: a start on a paired machine cut at our own bound: the record says that its browser may still run, also after a next start whose answer was lost, and the start that joins that browser takes the words away', there);
  ok(thereStop.cut.late === 'late' && thereStop.then.late === null && thereStop.then.told === null && !thereStop.runs, '…and so does a Stop that closed it', thereStop);
  ok(redThere.code === 'launch_failed' && redThere.cut.told === null && redCarry.cut.late === 'late' && redCarry.kept.late === null, 'r15352 RED (two copies: the cut start says nothing; the record after it starts empty): the row reads «its browser is stopped» over one that is coming up', { redThere: redThere.cut, redCarry: redCarry.kept });
  // …a Stop pressed while that start still waits closes what came up; a machine that gave the folder back had no driver standing: nothing can come up
  ok(midStop.at === 'starting' && midStop.code === 'launch_failed' && midStop.then.state === 'stopped' && midStop.then.late === null && midStop.then.told === null && !midStop.runs, 'r15352: a Stop pressed while that start still waits: the browser that came up is closed, and the row does not go on saying that it may run', midStop);
  ok(noneCame.code === 'launch_failed' && noneCame.cut.late === null && noneCame.cut.told === null, 'r15352: the same cut where no driver stands on the machine: nothing can come up, and the row says no such thing', noneCame);
  ok(redBeside.then.told !== null && !redBeside.runs && redNone.cut.told !== null, 'r15352 RED (two copies: that Stop leaves the words; the folder given back is not read): «may still be running» stands over a browser that is not there', { redBeside: redBeside.then, redNone: redNone.cut });
  // …that it was cut is the machine's own fact (`late`), whatever the driver had written before the cut
  ok(lined.code === 'launch_failed' && lined.cut.late === 'late' && lined.cut.told !== null && lined.next === 'ready' && lined.same && lined.then.told === null, 'r15357: the same start where the driver had written another line before the cut: the row says that its browser may still run, and the next start joins it', lined);
  ok(redLined.code === 'launch_failed' && redLined.cut.late === null && redLined.cut.told === null, 'r15357 RED (read from the driver\'s sentence, a copy): the row reads «its browser is stopped» over one that is coming up', redLined.cut);
  // …and VibeSpace ending in the middle of the next start: at its own start the machine says whether it runs, and either answer ends the words
  const cutStart = (gone) => (m, rec) => { Object.assign(rec, { state: 'starting', pid: null, starttime: null, remoteCdpUrl: null, openUnresolved: true, openLeft: { what: 'late', kind: 'named', at: 1 } }); if (gone) { endChild(m.daemon.child); m.daemon = null; } };
  const noWord = MA.load(KF, editAnchor(kText, '      if (!st.unread) forgetOpen(rec);', '', KF), 'the-machine-is-not-heard');
  const [came, went, redWent] = await Promise.all([
    scene([[K, S], [K, S]], cutStart(false)),
    scene([[K, S], [K, S]], cutStart(true)),
    scene([[K, S], [noWord, S]], cutStart(true)),
  ]);
  ok(came.state === 'ready' && came.same === true && !came.rec.openLeft && went.state === 'stopped' && !went.rec.openLeft && T.mayRunText(went.rec) === null, 'r15352: a start of VibeSpace over such a record: the browser that came up is taken back, one that did not is said to be gone, and neither row says «may still be running»', { came: seen(came), went: seen(went) });
  ok(redWent.state === 'stopped' && T.mayRunText(redWent.rec) !== null, 'r15352 RED (the machine\'s answer not heard, a copy): the words stand over a browser that is gone', seen(redWent));
  // 主开发 r15371: …and where the machine says that another VibeSpace uses the profile now, in its answer or by a refusal: that browser is no longer this record's
  const OTHER = { state: 'another', name: 'desk-two', at: 1 }, taken = (refused) => (m, rec) => { cutStart(false)(m, rec); m.say = (action, r) => (refused ? { ok: false, code: 'another_hub', error: 'another VibeSpace uses this browser profile', owner: OTHER } : action === 'status' ? { ...r, owner: OTHER } : r); };
  const LEFT_A = MA.load(KF, editAnchor(kText, "runsThere(st)); forgetOpen(rec); return ended(", 'runsThere(st)); return ended(', KF), 'taken-by-its-answer'), LEFT_B = MA.load(KF, editAnchor(kText, 'if (w) { rec.elsewhere = w; forgetOpen(rec); } ended(w ?', 'if (w) rec.elsewhere = w; ended(w ?', KF), 'taken-by-a-refusal');   // stale-pins: kept — the reds' planted forms are the lines r15371 replaced
  const isOver = (o) => o.state === 'stopped' && (o.rec.elsewhere || {}).state === 'another';
  const [ta, tb, tar, tbr] = await Promise.all([
    scene([[K, S], [K, S]], taken(false)),
    scene([[K, S], [K, S]], taken(true)),
    scene([[K, S], [LEFT_A, S]], taken(false)),
    scene([[K, S], [LEFT_B, S]], taken(true)),
  ]);
  ok(isOver(ta) && isOver(tb) && T.mayRunText(ta.rec) === null && T.mayRunText(tb.rec) === null, 'r15371: a start of VibeSpace over such a record whose profile another VibeSpace has taken: the row says whose it is, and no more that its own browser may still run', { answer: seen(ta), refusal: seen(tb) });
  ok(isOver(tar) && isOver(tbr) && T.mayRunText(tar.rec) !== null && T.mayRunText(tbr.rec) !== null, 'r15371 RED (two copies: the words left at either end): «may still be running» stands beside «another VibeSpace uses it»', { answer: T.mayRunText(tar.rec), refusal: T.mayRunText(tbr.rec) });
  // …and never where that machine's folder is not proven this VibeSpace's (keepsFolderOf): a folder known a copy, its record another one's.
  // The record is set by hand after the look at the folder: here such a record is held, and a held one is answered before
  const othersBrowser = async (Mod) => {
    const m = await machine(S), data = path.join(ROOT, `ad${++seq}`); fs.mkdirSync(data, { recursive: true });
    let h = hubLife(K, m, data);
    const p = h.k.createProfile({ label: 'On the other machine', host: HOST }, { owner: { kind: 'session', id: KEY_P } });
    await h.k.start(p.id, { why: 'attach' }); h.end();
    const mark = path.join(data, 'browser-env', HMK.ID_FILE), prior = HMK.mintHubId(); fs.writeFileSync(mark, JSON.stringify({ ...JSON.parse(fs.readFileSync(mark, 'utf8')), prior }));
    h = hubLife(Mod, m, data); h.k.list();
    const rec = h.k._reg().browsers[p.id], held = !!rec.held; Object.assign(rec, { hub: prior, state: 'stopped' });
    const view = await h.k.stop(p.id, { why: 'user' }); h.end();
    return { held, closes: m.closes, runs: m.daemon !== null, state: view.state };
  };
  const others = await othersBrowser(K), redOthers = await othersBrowser(MA.load(KF, editAnchor(kText, " && !rec.external && !keepsFolderOf(profileId)) {", ' && !rec.external) {', KF), 'a-folder-not-proven-asked'));
  ok(!others.held && others.closes === 0 && others.runs && others.state === 'stopped' && !redOthers.held && redOthers.closes === 1 && !redOthers.runs, 'r15328: a record that may stand for another VibeSpace\'s browser: nothing is asked of its machine, and that browser runs on (RED, a copy without the condition: it is closed)', { others, redOthers });
  // r15335: A START WAITS FOR ITS PROFILE's STOP IN FLIGHT. That stop can take long (the machine's driver is asked, closed, looked for again);
  // a second press of Restart, or an agent's retry, came meanwhile. The stop is held on its way to the machine until the retry was answered,
  // or had every turn it needs to be sent. The red is the keeper without that wait
  const beside = async (m, k, id) => {
    const real = m.agent, acts = [], turns = async (done) => { for (let i = 0; i < 200 && !done(); i++) await new Promise((r) => setImmediate(r)); };
    let open, early = false; const held = new Promise((r) => { open = r; });
    m.say = null; m.asks.length = 0;
    m.agent = async (action, params) => { if (action === 'start' || action === 'stop') acts.push(action); if (action === 'stop') await held; return real(action, params); };
    const press = restart(k, id); await turns(() => acts.length > 0);
    const retry = tryStart(k, id); retry.then(() => { early = true; });
    await turns(() => early || acts.length > 1); if (acts.length > 1) await retry;
    const before = { early, acts: acts.join() }; open();
    return { ...before, both: [await press, await retry].join(), all: acts.join() };
  };
  const BESIDE = MA.load(KF, editAnchor(kText, '    while (stopsNow.has(profileId)) await stopsNow.get(profileId);', '', KF), 'a-start-beside-a-stop');
  const waits = await scene([[K, S], [K, S]], silent, {}, beside), redWaits = await scene([[K, S], [BESIDE, S]], silent, {}, beside), ALL = JSON.stringify({ early: false, acts: 'stop', both: 'ready,ready', all: 'stop,start' });
  ok(JSON.stringify(waits.after) === ALL && waits.closes === 1 && waits.verbs === 'open about:blank · get cdp-url' && waits.same === false && waits.state === 'ready' && waits.now.id !== null && waits.rec.pid === waits.now.pid, 'r15335 (a): a start asked while the stop of its profile is on its way to the machine waits for it: one stop, then one start for both, and a fresh browser runs', { ...waits.after, seen: seen(waits) });
  ok(redWaits.after.early && redWaits.after.acts === 'stop,start' && redWaits.state === 'ready' && redWaits.now.id === null, 'r15335 RED (that wait taken out, a copy): the start joins the very browser the stop then closes: «ready», and nothing runs', { ...redWaits.after, seen: seen(redWaits) });
  const live1 = await scene([[K, S]], null, {}, beside), redLive1 = await scene([[BESIDE, S]], null, {}, beside);
  ok(JSON.stringify(live1.after) === ALL && live1.closes === 1 && live1.now.id !== null && live1.rec.pid === live1.now.pid && redLive1.after.early && redLive1.after.acts === 'stop', 'r15335 (a): …the stop of a live record too (RED, the same copy: the retry is told «ready» of the browser that is being closed)', { live1: live1.after, red: redLive1.after });

  // 主开发 r15357 (a): THE WINDOWS OF A BROWSER THAT IS JOINED STILL STAND IN IT — the start that joins it writes a record of its own, and a lease's
  // window goes by the browser's instant: read off the new record, every holder was told that its tab had gone with the browser
  const windows = (how) => async (m, k, id) => {
    const rec = () => k._reg().browsers[id], lease = () => k._reg().leases.find((l) => l.profileId === id); if (!lease()) return { formed: false };
    lease().windowIn = WIN.instanceOf(rec()); const was = rec().startedAt;
    if (how === 'lost') { await tryStart(k, id); }   // a start whose answer is lost, in between
    m.say = null; if (how === 'anew') await k.stop(id, { why: 'user' });
    const at = await tryStart(k, id); return { formed: at === 'ready' && rec().startedAt !== was, own: WIN.hasOwnWindow(lease(), WIN.instanceOf(rec())), shown: 'runWas' in JSON.parse(JSON.stringify(k.list().browsers[id])) };
  };
  const [wj, wl, wa, wjr, war] = await Promise.all([
    scene([[K, S], [K, S]], silent, {}, windows('join')),
    scene([[K, S], [K, S]], silent, {}, windows('lost')),
    scene([[K, S], [K, S]], silent, {}, windows('anew')),
    scene([[K, S], [MA.load(KF, editAnchor(kText, 'if (was) rec.runWas = was; }', '}', KF), 'a-join-with-its-own-instant'), S]], silent, {}, windows('join')),
    scene([[K, S], [MA.load(KF, editAnchor(kText, 'if (rec.runWas && rec.runWas.id !== browserPathOf(r.cdpUrl)) delete rec.runWas;', '', KF), 'any-browser-is-the-old-one'), S]], silent, {}, windows('anew')),
  ]);
  ok(wj.after.formed && wj.same && wj.after.own && !wj.after.shown && wl.after.formed && wl.same && wl.after.own, 'r15357 (a): a start that joins the running browser, also after one whose answer was lost: its holder\'s window is still its own, and nobody is told that a tab is gone', { join: wj.after, lost: wl.after });
  ok(wa.after.formed && !wa.same && !wa.after.own, '…a start that opened another browser: none of the old windows are in it', wa.after);
  ok(wjr.after.formed && wjr.same && !wjr.after.own, 'r15357 RED (the join\'s own instant, a copy): the very browser, and its holder\'s window reads as one of an earlier run', wjr.after);
  ok(war.after.formed && !war.same && war.after.own, 'r15357 RED (the browser\'s id not compared, a copy): a window of a browser that is closed reads as the holder\'s own', war.after);
  // …and a start of VibeSpace whose ask starts that driver again (an older agent's) finds another browser: the instant of the one before goes with it
  const moved = (m, rec, k, id) => { const l = k._reg().leases.find((x) => x.profileId === id); if (l) l.windowIn = WIN.instanceOf(rec); m.answer = 'unnamed'; }, readOff = async (m, k, id) => { const l = k._reg().leases.find((x) => x.profileId === id); return { formed: !!l, own: !!l && WIN.hasOwnWindow(l, WIN.instanceOf(k._reg().browsers[id])) }; };
  const [wm, wmr] = await Promise.all([
    scene([[K, agentWas], [K, agentWas]], moved, {}, readOff),
    scene([[K, agentWas], [MA.load(KF, editAnchor(kText, 'delete rec.runWas; rec.startedAt = now(); if (used !== null)', 'if (false)', KF), 'another-browser-at-the-old-instant'), agentWas]], moved, {}, readOff),
  ]);
  ok(wm.restarts === 1 && !wm.same && wm.state === 'ready' && wm.after.formed && !wm.after.own, 'r15357 (a): …a browser that the hub\'s own start replaced: none of the old windows are in the new one', { ...wm.after, seen: seen(wm) });
  ok(wmr.restarts === 1 && !wmr.same && wmr.after.formed && wmr.after.own, 'r15357 RED (the instant of the one before kept, a copy): a window of a browser that is gone reads as the holder\'s own', wmr.after);
  // …and that is no use of it (r15032, the keeper's own relaunch): thirty hours unused before that start, the lease holds it no more after it either
  const longUnused = (m, rec, k, id) => { const at = Date.now() - 30 * 3600e3, reg = k._reg(); moved(m, rec, k, id); Object.assign(reg.profiles.find((x) => x.id === id), { agentUsedAt: at, lastUsedAt: at }); for (const l of reg.leases) if (l.profileId === id) l.since = at; rec.startedAt = m.startedWas = at; };
  const heldBy = async (m, k, id) => ({ leases: k._reg().leases.filter((x) => x.profileId === id).length, holders: k._idleHoldersOf(id).length, again: k._reg().browsers[id].startedAt > m.startedWas });
  // …and an agent's use AFTER that start counts as ever (round 618): the clock that goes on is the start's alone
  const usedSince = async (m, k, id) => { const before = k._idleHoldersOf(id).length; k.audit({ browserKey: k._reg().leases.find((x) => x.profileId === id).browserKey, profileId: id, verb: 'snapshot' }); return { ...await heldBy(m, k, id), before }; };
  const [wn, wnr, wu, wur] = await Promise.all([
    scene([[K, agentWas], [K, agentWas]], longUnused, {}, usedSince),
    scene([[K, agentWas], [MA.load(KF, editAnchor(kText, 'return healed ? Math.max(at, Number(healed.at) || 0) : at;', 'return healed ? Number(healed.at) || 0 : at;', KF), 'the-old-clock-for-good'), agentWas]], longUnused, {}, usedSince),
    scene([[K, agentWas], [K, agentWas]], longUnused, {}, heldBy),
    scene([[K, agentWas], [MA.load(KF, editAnchor(kText, 'if (used !== null) rec.healedClock = ', 'if (false) rec.healedClock = ', KF), 'a-start-of-ours-is-a-use'), agentWas]], longUnused, {}, heldBy),
  ]);
  ok(wu.restarts === 1 && wu.after.again && wu.after.leases === 1 && wu.after.holders === 0, 'r15032 on this road: a browser that nobody used for thirty hours, replaced by a start of VibeSpace: its clock goes on, and the lease does not hold it', wu.after);
  ok(wur.restarts === 1 && wur.after.again && wur.after.leases === 1 && wur.after.holders === 1, 'RED (that start read as a use, a copy): the lease holds it for another day, at every start of VibeSpace', wur.after);
  ok(wn.restarts === 1 && wn.after.again && wn.after.before === 0 && wn.after.holders === 1, 'an agent\'s command after that start of VibeSpace: the browser is in use again, and the lease holds it', wn.after);
  ok(wnr.restarts === 1 && wnr.after.before === 0 && wnr.after.holders === 0, 'RED (the clock that went on is kept over a later use, a copy): the lease does not hold a browser that an agent has just used', wnr.after);
  // 主开发 r15396 (a): …the same over a record that VibeSpace's own end cut in its start: no address yet, only the mark of the browser before it
  const cutOver = (other) => (m, rec, k, id) => { const l = k._reg().leases.find((x) => x.profileId === id), at = Number(rec.startedAt); if (l) l.windowIn = String(at); cutStart(false)(m, rec); rec.runWas = { id: `/devtools/browser/${other ? 'the-one-before' : m.daemon.id}`, at }; rec.startedAt = at + 1; };
  const [co, cs, cor] = await Promise.all([
    scene([[K, S], [K, S]], cutOver(true), {}, readOff),
    scene([[K, S], [K, S]], cutOver(false), {}, readOff),
    scene([[K, S], [MA.load(KF, editAnchor(kText, ': rec.runWas ? rec.runWas.id : undefined;', ': undefined;', KF), 'no-address-no-look'), S]], cutOver(true), {}, readOff),
  ]);
  ok(co.state === 'ready' && co.same && co.after.formed && !co.after.own && !co.rec.runWas && cs.state === 'ready' && cs.same && cs.after.formed && cs.after.own, 'r15396 (a): a start cut by VibeSpace\'s own end, whose mark names the browser before it: where the machine names another, none of the old windows are in it; where it names that very one, they are the holder\'s own', { other: co.after, same: cs.after, seen: seen(co) });
  ok(cor.state === 'ready' && cor.same && cor.after.formed && cor.after.own, 'r15396 RED (a record with no address not looked at, a copy): a window of the browser before reads as the holder\'s own in another one', cor.after);

  // 主开发 r15357 (c): THE MACHINE ANSWERS THAT NOTHING RUNS THERE: no older clause of the record goes on saying that something may
  const over = (cause) => async (m, k, id) => {
    m.say = null; endChild(m.daemon.child); m.daemon = null;   // it ended by itself meanwhile
    if (cause) { m.late = 'none'; await tryStart(k, id); m.late = false; m.say = () => { throw new Error('the link is down'); }; await k.stop(id, { why: 'user' }); m.say = null; }   // a start that failed by itself, and a Stop its machine never got
    const was = T.mayRunText(k.browserOf(id)); await k.stop(id, { why: 'user' }); const b = k.browserOf(id); return { was, state: b.state, said: b.lastError, told: T.mayRunText(b) };
  };
  const STAYS = MA.load(KF, editAnchor(kText, 'rec.lastError ? TR.withoutMayRun(rec.lastError) : null;', 'rec.lastError;', KF), 'the-older-words-stay');
  const [ov, ovc, ovr] = await Promise.all([
    scene([[K, S], [K, S]], silent, {}, over(false)),
    scene([[K, S], [K, S]], silent, {}, over(true)),
    scene([[K, S], [STAYS, S]], silent, {}, over(false)),
  ]);
  ok(ov.after.was !== null && ov.after.state === 'stopped' && ov.after.said === null && ov.after.told === null, 'r15357 (c): a person\'s Stop that the machine answers with «nothing ran there»: the row reads stopped, and says no more that the browser may still run', ov.after);
  ok(ovc.after.was !== null && ovc.after.state === 'failed' && /did not start in time/.test(ovc.after.said || '') && !/could not be asked/.test(ovc.after.said) && ovc.after.told === null, '…and why its last start failed stays on it', ovc.after);
  ok(ovr.after.was !== null && ovr.after.told !== null, 'r15357 RED (the older words left, a copy): «may still be running» stands over a browser the machine says is not there', ovr.after);

  // r15305: SILENCE IS NOT «NOTHING RUNS» — `session info` that ran out its bound (a page's dialog can hold the driver), in the three places
  const took = MA.load(SF, edits(sText, SF, [[", ...(info.ok === false ? { unread: true, ...(own.hub && !cliFact(bs).found ? { step: stepFor('browser_cli_missing', bs.platform || process.platform) } : {}) } : {}) };", ' };'], ['    if (at.silent) return ', '    if (false) return '], ['!(before.active || noAnswer(before))', '!before.active']]), 'silence-taken-for-nothing-runs');
  const mute = (m) => { m.mute = true; }, spoken = async (m, k, id) => { const b = k.browserOf(id), at = `${b.state}: ${b.lastError}`, code = await tryStart(k, id), mark = k.browserOf(id).joinRefused || null, verbs = m.asks.map((a) => a.verb).join(' · '); m.mute = false; return { at, code, mark, verbs, then: await used(m, k, id) }; };
  const heard = await scene([[K, S], [K, S]], mute, {}, spoken), redHeard = await scene([[K, S], [K, took]], mute, {}, spoken);
  ok(/^stopped: whether its browser still runs on dev-9 could not be read/.test(heard.after.at) && heard.after.code === 'browser_unread' && heard.after.mark === 'browser_unread' && heard.after.verbs === '' && heard.after.then === 'failed' && heard.verbs === 'get cdp-url' && heard.same === true && heard.state === 'ready', 'r15305: a driver that does not answer: the adoption says that it could not be read, the start is refused by name and opens nothing, and the browser is joined once it answers', { ...heard.after, seen: seen(heard) });
  ok(/reports the browser daemon gone/.test(redHeard.after.at) && /^open about:blank/.test(redHeard.after.verbs), 'r15305 RED (silence taken for «nothing runs», a copy): recorded as gone, and an empty page opened over the person\'s active tab', redHeard.after);
  const shutUp = async (agentMod) => { const m = await machine(agentMod); await m.agent('start', { profileId: 'bp-0000a0b7', idleMs: 0 }); m.mute = true; m.shut = true; const r = await m.agent('stop', { profileId: 'bp-0000a0b7' }); return { code: r.ok ? 'ok' : r.code, runs: m.daemon !== null }; };   // ok first: the op sends a code beside ok:true too
  const shut = await shutUp(S), redShut = await shutUp(took);
  ok(shut.code === 'stop_failed' && shut.runs && redShut.code === 'ok' && redShut.runs, 'r15305: a stop its driver answers nothing to failed, by name (RED, the same copy: «nothing ran», and the browser runs on)', { shut, redShut });

  // WHAT COUNTS AS A BROWSER THAT RUNS: the driver and a Chrome under it; where no table names the driver, its own answer decides
  const m5 = await machine(S), said5 = {};
  const start5 = async (k, { rows = 0, fail = null, mute = false } = {}) => {
    const pid = m5.daemon ? m5.daemon.child.pid : 0;   // the table as the scene has it: nobody's process is read
    F.daemonRows = async () => (rows ? [{ pid, ppid: 1, starttime: null, argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1' } }, ...(rows > 1 ? [{ pid: pid + 1, ppid: pid, starttime: null, argv: ['chrome'] }] : [])] : []);
    m5.asks.length = 0; m5.fail = fail; m5.mute = mute;
    const r = await m5.agent('start', { profileId: 'bp-0000a0b5', idleMs: 0 }); F.daemonRows = async () => [];
    said5[k] = `${r.ok ? (r.joined ? 'joined' : 'launched') : r.code}: ${m5.asks.map((a) => a.verb).join(' · ')}`; return r;
  };
  await start5('nothing runs'); await start5('a Chrome under it', { rows: 2 }); await start5('no Chrome under it', { rows: 1 }); await start5('no table, it answers');
  await start5('no table, it refuses', { fail: 'refuses' }); const mute5 = await start5('no table, it is silent', { fail: 'silent' }), deaf5 = await start5('a Chrome under it, it refuses', { rows: 2, fail: 'refuses' }), dumb5 = await start5('its driver does not answer', { rows: 2, mute: true });
  const OPENED = 'launched: open about:blank · get cdp-url';
  ok(JSON.stringify(said5) === JSON.stringify({ 'nothing runs': OPENED, 'a Chrome under it': 'joined: get cdp-url', 'no Chrome under it': OPENED, 'no table, it answers': 'joined: get cdp-url', 'no table, it refuses': 'launched: get cdp-url · open about:blank · get cdp-url', 'no table, it is silent': 'no_cdp: get cdp-url', 'a Chrome under it, it refuses': 'no_cdp: get cdp-url', 'its driver does not answer': 'browser_unread: ' }) && [mute5, deaf5, dumb5].every((r) => /(no page was opened|nothing was started).*presses Restart on its row/.test(r.error)),
    'r15288 (3): what a start joins: a driver with a Chrome under it, or one no table names that states an address; a driver alone is launched into; a browser that does not state its address, or a driver that does not answer, is refused by name, no page opened over it', said5);
  // r15335: …AND THE WAY OUT STANDS BEFORE THE DRIVER's WORDS, which can be long: the hub cuts the whole sentence at 600
  const wordy = async (agentMod) => {
    const m = await machine(agentMod), id = 'bp-0000a0b4'; await m.agent('start', { profileId: id, idleMs: 0 });
    const pid = m.daemon.child.pid; F.daemonRows = async () => [{ pid, ppid: 1, starttime: null, argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1' } }, { pid: pid + 1, ppid: pid, starttime: null, argv: ['chrome'] }];
    m.fail = 'refuses'; m.words = 'the driver goes on '.repeat(60);
    const r = await m.agent('start', { profileId: id, idleMs: 0 }); F.daemonRows = async () => [];
    return { code: r.code, long: r.error.length > 1000, kept: r.error.slice(0, 600).includes('presses Restart on its row') };
  };
  const cut5 = await wordy(S), redCut5 = await wordy(MA.load(SF, editAnchor(sText, 'no page was opened; ${RESTART_IT} (${a.error})`', 'no page was opened (${a.error}); ${RESTART_IT}`', SF), 'the-way-out-last'));
  ok(cut5.code === 'no_cdp' && cut5.long && cut5.kept && redCut5.code === 'no_cdp' && redCut5.long && !redCut5.kept, 'r15335 (c): over a driver of many words the refusal still names Restart within the first 600 characters (RED, a copy with the words first: it is cut away)', { cut5, redCut5 });

  // A MACHINE WHOSE PROCESSES CANNOT BE READ (no /proc, a Mac): the browser is proven by its id there too. Where it is not, the driver's
  // environment cannot be read, so WHAT THE HUB KEEPS of it (driverIdle) is what the ask names. (`another` = not proven at the last start)
  const OWN = '  const own = pid ? F.procEnvOf(pid, [IDLE_ENV]) : null;', NO_START = [['F.procStart(info.pid)', 'null', 'all'], ['F.procStart(i.pid)', 'null'], ['F.procStart(on.pid)', 'null']];
  const macText = edits(sText, SF, [[OWN, '  const own = null;'], ...NO_START]);
  const agentMac = MA.load(SF, macText, 'no-proc'), agentWasMac = MA.load(SF, edits(wasText, SF, NO_START), 'agent-of-the-release-no-proc');
  const macLate = await scene([[K, agentWasMac], [K, agentWasMac]]), redLate = await scene([[K, agentWasMac], [compared, agentWasMac]]);
  ok(macLate.restarts === 0 && macLate.same === true && macLate.asks.length === 0 && macLate.state === 'ready' && macLate.rec.starttime === null, 'r15261 (no /proc): over an agent of the release too the browser is left as it is, its driver asked nothing', seen(macLate));
  ok(redLate.restarts === 1 && redLate.same === false, '…RED (the start time asked to agree, the same copy): no start time there, so nothing is ever proven — the first start after the browser was opened closes it', seen(redLate));
  const macNew = await scene([[K, agentMac], [K, agentMac], [K, agentMac]], CHANGED.another);
  ok(macNew.restarts === 0 && macNew.same === true && macNew.asks.length === 1 && macNew.asks[0] === '0' && macNew.state === 'ready' && macNew.rec.driverIdle === 0, 'r15261 (no /proc): a browser this hub opened there, not proven at a later start: its driver is asked under 0, what it was started with — the same browser', seen(macNew));
  const macUpdate = await scene([...ONCE, [K, agentMac], [K, agentMac]], CHANGED.another);
  ok(macUpdate.restarts === 1 && macUpdate.asks.length === 1 && macUpdate.asks[0] === null && macUpdate.state === 'ready' && macUpdate.rec.pid === macUpdate.now.pid && macUpdate.rec.driverIdle === null, 'r15261 (no /proc): the update, then one start more where it is not proven: what a driver under another number ran with was not known to this hub, that is kept, and none is named — nothing starts again after the release\'s one restart', seen(macUpdate));
  const macOlder = await scene([...ONCE, [hubWas, agentWas], [K, agentMac]], CHANGED.another);
  ok(macOlder.restarts === 1 && macOlder.asks.length === 1 && macOlder.asks[0] === null && macOlder.state === 'ready', '…and a record the release adopted twice names the right driver, not what it runs with: an adopted record without that word reads none, what the release\'s ask left', seen(macOlder));
  const macSame = await scene([[hubWas, agentMac], [hubWas, agentMac]]);
  ok(macSame.restarts === 0 && macSame.asks.length === 1 && macSame.asks[0] === '0' && macSame.state === 'ready', '…and there a hub of the release, which says nothing, is answered under the 0 every hub starts with', seen(macSame));
  const keptZero = MA.load(KF, editAnchor(kText, '  const driverIdleOf = (rec) => (rec.driverIdle !== undefined ? rec.driverIdle : rec.adoptedAt ? null : 0);', '  const driverIdleOf = () => 0;', KF), 'zero-for-every-record');
  const redKept = await scene([...ONCE, [keptZero, agentMac], [keptZero, agentMac]], CHANGED.another);
  ok(redKept.restarts === 2 && redKept.asks.length === 1 && redKept.asks[0] === '0', 'r15261 RED (0 taken for every record, a copy): the start after the update closes the browser once more', seen(redKept));
  const agentZero = MA.load(SF, editAnchor(macText, '  return hubs === null ? {} : ', '  return ', SF), 'zero-whatever');
  const redUpdate = await scene([...ONCE, [K, agentZero]], CHANGED.another);
  ok(redUpdate.restarts === 2 && redUpdate.asks.length === 1 && redUpdate.asks[0] === '0', 'r15261 RED (0 named whatever the driver was started with, a copy): the update that brings the cure closes the browser once more', seen(redUpdate));
  // r15305: WHAT THE HUB KNOWS OF THAT DRIVER rides the start that may join it, and a start that failed in between loses nothing of it
  const between = async (m, k, id) => { const back = away(m); await tryStart(k, id); back(); return used(m, k, id); };
  const kept = await scene([...ONCE, [K, agentMac]], silent, {}, between);
  ok(kept.after === 'failed' && kept.verbs === 'get cdp-url' && kept.asks[0] === null && kept.restarts === 1 && kept.state === 'ready' && kept.rec.driverIdle === null && kept.rec.adoptedAt > 0 && kept.rec.display !== null && JSON.stringify(kept.rec.display) === JSON.stringify(kept.first.display), 'r15305 (no /proc): a start its machine did not answer, then the next use: the join\'s ask names what the hub knew before it (none) — the same browser, and its record keeps how it was launched', seen(kept));
  // NOT KNOWN IS NEVER 0 (r15328; the real driver's reading: either word closes a browser that runs with the other): a driver that runs with 0
  // is named 0 after a failed start, one that runs with none is named none, and so is one this hub has no record of
  const zero = await scene([[K, agentMac], [K, agentMac]], silent, {}, between);
  ok(zero.after === 'failed' && zero.verbs === 'get cdp-url' && zero.asks[0] === '0' && zero.restarts === 0 && zero.same === true && zero.rec.driverIdle === 0, 'r15305 (no /proc): …and a driver this hub started is named the 0 it runs with, over a start that failed in between', seen(zero));
  const unknown = async (m, k, id) => { delete k._reg().browsers[id]; m.say = null; m.asks.length = 0; return tryStart(k, id); };
  const blank = await scene([...ONCE, [K, agentMac]], silent, {}, unknown);
  ok(blank.after === 'ready' && blank.verbs === 'get cdp-url' && blank.asks[0] === null && blank.restarts === 1 && blank.rec.driverIdle === null, 'r15328 (no /proc): a browser this hub has no record of: the start says that it does not know, the ask names none, and nothing starts again', seen(blank));
  const NOTHING_CARRIED = MA.load(KF, editAnchor(kText, 'rec.driverIdle = idleKnownOf(was); }', 'rec.driverIdle = idleKnownOf(null); }', KF), 'nothing-carried'), OWN_ALONE = MA.load(KF, editAnchor(kText, ' runsIdle: rec.driverIdle,', '', KF), 'its-own-idle-time-alone'), UNKNOWN_ZERO = MA.load(KF, editAnchor(kText, 'rec.remoteCdpUrl) ? driverIdleOf(rec) : null);', 'rec.remoteCdpUrl) ? driverIdleOf(rec) : 0);', KF), 'not-known-is-zero');
  const redZero = await scene([[K, agentMac], [NOTHING_CARRIED, agentMac]], silent, {}, between), redKeptNone = await scene([...ONCE, [OWN_ALONE, agentMac]], silent, {}, between), redBlank = await scene([...ONCE, [UNKNOWN_ZERO, agentMac]], silent, {}, unknown);
  ok(redZero.asks[0] === null && redZero.restarts === 1 && redKeptNone.asks[0] === '0' && redKeptNone.restarts === 2 && redBlank.asks[0] === '0' && redBlank.restarts === 2, 'r15305 / r15328 RED (three copies: nothing carried to the new record; the start names its own idle time alone; not known written as 0): each closes the person\'s browser once more', [redZero, redKeptNone, redBlank].map(seen));
  // r15335: …AND A START THAT FAILED AFTER ITS LAUNCH KEEPS THE DRIVER IT STARTED (here the machine reported no address): what that one runs with is known, 0
  const noAddressOnce = async (m, k, id) => { await k.stop(id, { why: 'user' }); m.say = (action, r) => (action === 'start' ? { ...r, cdpPort: null } : r); const code = await tryStart(k, id), launched = m.daemon.id, named = k.browserOf(id).pid === m.daemon.child.pid, then = await used(m, k, id); return { code, named, then, stands: m.daemon.id === launched }; };
  const DRIVER_LATE = MA.load(KF, edits(kText, KF, [['        rec.pid = r.pid; rec.starttime = r.starttime;   // r15335', '        // r15335'], ['        rec.socketDir = r.socketDir; rec.dir = r.dir || null; rec.remoteCdpUrl = r.cdpUrl;', '        rec.pid = r.pid; rec.starttime = r.starttime; rec.socketDir = r.socketDir; rec.dir = r.dir || null; rec.remoteCdpUrl = r.cdpUrl;']]), 'its-driver-written-last');
  const launched = await scene([[K, agentMac]], null, {}, noAddressOnce), redLaunched = await scene([[DRIVER_LATE, agentMac]], null, {}, noAddressOnce);
  ok(JSON.stringify(launched.after) === JSON.stringify({ code: 'launch_failed', named: true, then: 'failed', stands: true }) && launched.verbs === 'get cdp-url' && launched.asks[0] === '0' && launched.restarts === 0 && launched.state === 'ready' && launched.rec.pid === launched.now.pid, 'r15335 (b) (no /proc): a start that failed after its launch names the driver it started, and the next use joins that browser under the 0 it runs with', { ...launched.after, seen: seen(launched) });
  ok(redLaunched.after.code === 'launch_failed' && !redLaunched.after.named && !redLaunched.after.stands && redLaunched.asks[0] === null && redLaunched.restarts === 1, 'r15335 RED (its driver written last, a copy): the record names none, the join says «not known», and the browser just started is closed', { ...redLaunched.after, seen: seen(redLaunched) });
  // …and the driver a join names is the one that runs AFTER its ask, which may have started it again
  const joinTwice = async (agentMod) => { const m = await machine(agentMod), id = 'bp-0000a0b6'; await m.agent('start', { profileId: id, idleMs: 0 }); const r = await m.agent('start', { profileId: id, idleMs: 0, runsIdle: null }); return { joined: r.joined === true, restarts: m.restarts, named: r.pid === m.daemon.child.pid, idle: r.idleMs }; };
  const late = await joinTwice(agentMac), redLateJoin = await joinTwice(MA.load(SF, editAnchor(macText, 'on = after.active ? after : at.info;', 'on = at.info;', SF), 'the-number-before-the-ask'));
  ok(late.joined && late.restarts === 1 && late.named && late.idle === null && redLateJoin.restarts === 1 && !redLateJoin.named, 'r15305 (no /proc): a join whose ask started the driver again names the driver that runs now (RED, a copy: the one before the ask, gone)', { late, redLateJoin });
  for (const r of copiesCensus(MA.files, MA.dir, REPO, { minCopies: 10 })) ok(verdictOf(r.pass), r.name, r.detail);
  F.daemonRows = tableOf;
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
