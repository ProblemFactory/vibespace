#!/usr/bin/env node
// device-update unit 3 (主开发 r14890): THE OWNER's PRESS — one try now of one machine's agent update, the part both of the owner's forms
// share and no person sees yet. (1) DeviceManager.tryUpdateNow over a stand-in device on the REAL Mux, by a mark's own road: each closed
// refusal (UPDATE_PRESS_REFUSALS) with a RED copy without its check; «never over a busy link»; the record's moves (a try OUTSIDE the
// marks); the mark armed on the link cleared at the press. (2) THE DOOR, POST /api/hosts/:id/agent-update (src/server/exit-routes.js),
// driven through an in-process app: the person's verdict, each code's status; RED: a copy without the person's verdict. (3)
// hosts.updateAgentNow never starts a connect. A closed world on loopback: nothing real is started, no vendor, no machine.
// THE SUITE's ONE RULE FOR THE CLOCK (unit 1's, r14790): the stand-in clock `clock` moves only right before a timer is fired by hand.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const { DeviceManager, UPDATE_PRESS_REFUSALS } = require('../src/agentd/client.js');
const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
const SIG = require('../src/agentd-signature.js');
const W = require('../src/server/device-upgrade-watch.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(10); } return false; };
const CL = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
const MC = mutantCopies('updpress', REPO);
const copyOf = (from, to, tag) => MC.load('src/agentd/client.js', anchored(CL, from, to, tag), tag).DeviceManager;
const t3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-upd-press-'));
const KEY = SIG.generateKeyPair({ crypto });
const bundleAt = (file, { signed = true } = {}) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '/*' + 'x'.repeat(100000) + '*/\nmodule.exports = { VERSION: "9.9.9" };\n');
  if (signed) fs.writeFileSync(file.replace(/\.js$/, '') + '.manifest.json', JSON.stringify(SIG.sign(KEY.privateKeyPem, fs.readFileSync(file), '9.9.9', { crypto })));
  return file;
};
const SMALL = bundleAt(path.join(t3, 'signed', 'agentd.js'));
const UNSIGNED = bundleAt(path.join(t3, 'unsigned', 'agentd.js'), { signed: false });
// THE DEVICE STAND-IN: says hello at `helloV` (with its own allow list when `policy`), counts each push, and once every byte is credited
// answers `done` (then says hello at 9.9.9), an `uncoded` failure (landing-error), or nothing (`silent`: the try stays in flight)
const dmode = { helloV: '0.0.1', answer: 'done', policy: null };
let pushes = 0;
const dsrv = net.createServer((sock) => {
  let expect = 0, got = 0;
  const mux = new Mux(sock, {
    onControl: (m) => {
      if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: dmode.helloV, capabilities: [], platform: 'win32', ...(dmode.policy ? { policy: dmode.policy } : {}) });
      if (m.op === 'upgrade') { pushes++; expect = m.size; got = 0; }
    },
    onData: (chan, buf) => {
      mux.credit(chan, buf.length); got += buf.length;
      if (!expect || got < expect) return;
      expect = 0;
      if (dmode.answer === 'done') { mux.control({ op: 'upgrade-done' }); dmode.helloV = '9.9.9'; setTimeout(() => sock.destroy(), 30); }
      else if (dmode.answer === 'uncoded') mux.control({ op: 'upgrade-failed', error: 'EIO: i/o error, fsync' });
    },
    onDead: () => { },
  });
});
await new Promise((r) => dsrv.listen(0, '127.0.0.1', r));
let clock = 5000000; const timers = [];
const C = { now: () => clock, setTimeout: (fn, ms) => { const t = { fn, ms, unref() { } }; timers.push(t); return t; }, clearTimeout: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); } };
const B = { stallMs: 1e9, landingMs: 1e9, helloCeilingMs: 1e9, linkCeilingMs: 1e9, tickMs: 20 };   // no bound ends a try here: its end is the device's answer
const MARKS = [120000, 15 * 60000, 60 * 60000, 6 * 3600000, 24 * 3600000];
const journal = [];
const ledgerOf = (key) => W.ledgerFor('dev:' + key);
// a record a hello does NOT push on (a spaced version before its mark): the link opens, its mark armed
const WAITING = () => ({ tries: 1, spaced: true, mark: 0, nextAt: clock + MARKS[0], code: 'landing-silent' });
const open = async (key, { DM = DeviceManager, bundle = SMALL, actGate = null, rec = WAITING() } = {}) => {
  ledgerOf(key).set('9.9.9', rec);
  const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
  let live = s; s.on('close', () => { live = null; });
  const dm = new DM({ dataDir: t3, bundlePath: bundle, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => live }, upgradeLedger: ledgerOf(key), upgradeBounds: B, upgradeClock: C, ...(actGate ? { actGate } : {}) });
  await Promise.race([dm.connect().catch(() => null), sleep(3000)]);
  return { dm, s, close: () => { try { dm.stop(); } catch { } try { s.destroy(); } catch { } } };
};
const press = (dm) => { try { return dm.tryUpdateNow({ by: 'human:0123456789ab' }); } catch (e) { return { ok: false, code: 'threw', why: e && e.message }; } };
const reset = () => { dmode.helloV = '0.0.1'; dmode.answer = 'done'; dmode.policy = null; };
const ASK = { verdict: () => ({ verdict: 'ask' }), check: async () => ({ ok: false, code: 'hub_act_denied' }) };
const DENY = { verdict: () => ({ verdict: 'deny', code: 'hub_act_denied' }), check: async () => ({ ok: false, code: 'hub_act_denied' }) };
try {
  console.log('— device-update unit 3: the owner\'s press — its refusals, by closed code, each with its red —');
  ok(Array.isArray(UPDATE_PRESS_REFUSALS) && ['hub-own', 'not-connected', 'no-bundle', 'at-version', 'in-flight', 'downgrade', 'refused-by-signature', 'unsigned-build', 'not-allowed', 'asks-first', 'in-use'].every((c) => UPDATE_PRESS_REFUSALS.includes(c)) && UPDATE_PRESS_REFUSALS.length === 11, 'the press\'s refusals are ONE closed list (exported for its door)', UPDATE_PRESS_REFUSALS);
  // ONE LEG A REFUSAL: `scene(DM)` → the press's answer and the pushes it made; the red copy drops that one check
  const LINES = {
    'not-connected': "    if (this._stopped || !conn || !conn.mux || conn.mux._dead) return no('not-connected');\n",
    'no-bundle': "    if (!exists) return no('no-bundle');\n",
    'at-version': "    if (!from || from === expected) return no('at-version');\n",
    'in-flight': "    if (this._pushing || this._liveTries.size) return no('in-flight');\n",
    downgrade: "    if (SIG.compareVersions(expected, from) < 0) return no('downgrade');\n",
    'refused-by-signature': "    if (SIG.REFUSALS.includes(led.code)) return no(led.code === 'downgrade' ? 'downgrade' : 'refused-by-signature');\n",
    'unsigned-build': "    if (this._transport.kind !== 'local' && !this._releaseState().signed) return no('unsigned-build');\n",
    'not-allowed-own-list': "    if (!DP.allows(DP.reportOf(conn.info.policy), 'upgrade')) return no('not-allowed');\n",
    'not-allowed-gate': "    if (v && v.verdict && v.verdict !== 'allow') return no('not-allowed');\n",
    'asks-first': "    if (v && v.verdict === 'ask') return no('asks-first');\n",
    'in-use': "    if (this._holdsLive(conn)) return no('in-use');\n",
  };
  // A FACT, NEVER A WINDOW OF THE WALL: a press that started counts its try at once (the record's tries move after one turn of the loop:
  // _tryStart runs in the push's first step); a refused one moves nothing
  const triesOf = (k) => (ledgerOf(k).get('9.9.9') || {}).tries || 0;
  const pressed = async (x, k) => { const t0 = triesOf(k); const r = press(x.dm); await sleep(0); return { r, started: triesOf(k) !== t0 }; };
  const SCENES = {
    'not-connected': async (DM, k) => { ledgerOf(k).set('9.9.9', WAITING()); const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + k, upgradeLedger: ledgerOf(k), upgradeClock: C }); const out = await pressed({ dm }, k); try { dm.stop(); } catch { } return out; },
    'no-bundle': async (DM, k) => { const x = await open(k, { DM }); x.dm._bundlePath = path.join(t3, 'none', 'agentd.js'); const out = await pressed(x, k); x.close(); return out; },
    'at-version': async (DM, k) => { dmode.helloV = '9.9.9'; const x = await open(k, { DM }); const out = await pressed(x, k); x.close(); return out; },
    // the second press, while the first one's try is in flight (the device says nothing)
    'in-flight': async (DM, k) => { dmode.answer = 'silent'; const x = await open(k, { DM }); const p0 = pushes; press(x.dm); await waitFor(() => pushes > p0); const out = await pressed(x, k); x.close(); return out; },
    downgrade: async (DM, k) => { dmode.helloV = '99.0.0'; const x = await open(k, { DM }); const out = await pressed(x, k); x.close(); return out; },
    'refused-by-signature': async (DM, k) => { const x = await open(k, { DM, rec: { tries: 3, gaveUp: true, final: true, code: 'bad-signature' } }); const out = await pressed(x, k); x.close(); return out; },
    'unsigned-build': async (DM, k) => { const x = await open(k, { DM, bundle: UNSIGNED }); const out = await pressed(x, k); x.close(); return out; },
    'not-allowed-own-list': async (DM, k) => { dmode.policy = { allow: ['run'], source: 'install' }; const x = await open(k, { DM }); const out = await pressed(x, k); x.close(); return out; },
    'not-allowed-gate': async (DM, k) => { const x = await open(k, { DM, actGate: DENY }); const out = await pressed(x, k); x.close(); return out; },
    'asks-first': async (DM, k) => { const x = await open(k, { DM, actGate: ASK }); const out = await pressed(x, k); x.close(); return out; },
    'in-use': async (DM, k) => { const x = await open(k, { DM }); x.dm._conn.sessions.set(99, { onExit() { }, onClose() { } }); const out = await pressed(x, k); x.dm._conn && x.dm._conn.sessions.delete(99); x.close(); return out; },
  };
  const WANT = { 'not-allowed-own-list': 'not-allowed', 'not-allowed-gate': 'not-allowed' };
  let n = 0;
  for (const [leg, scene] of Object.entries(SCENES)) {
    const want = WANT[leg] || leg;
    reset(); const j0 = journal.length, g = await scene(DeviceManager, `p${++n}g`);
    const said = journal.slice(j0).filter((l) => l.includes("the owner's press refused")).map((l) => l.slice(l.lastIndexOf('— ') + 2));
    ok(g.r.ok === false && g.r.code === want && !g.started && said.length === 1 && said[0] === want, `${leg}: the press is refused «${want}» before anything is sent (no try counted), said in ONE journal line`, { r: g.r, started: g.started, said });
    reset(); const red = await scene(copyOf(LINES[leg], '', `no-${leg}`), `p${++n}r`);
    // the red copy without the check: the press goes on past it — another code, or the try it must never start
    ok(red.r.code !== want, `RED (${leg}'s check taken out): the press is no longer refused «${want}» (${red.r.code}${red.started ? ', a try started' : ''})`, red);
  }
  reset();
  // «NEVER OVER A BUSY LINK» — the red copy's press PUSHES over the link a person's terminal holds
  {
    const busy = async (DM, k) => { const x = await open(k, { DM }); x.dm._conn.sessions.set(7, { onExit() { }, onClose() { } }); const p0 = pushes; const out = await pressed(x, k); if (out.started) await waitFor(() => pushes > p0); const pushed = pushes - p0; x.dm._conn && x.dm._conn.sessions.delete(7); x.close(); return { code: out.r.code, started: out.started, pushed }; };
    const g = await busy(DeviceManager, 'busy-g'); reset();
    const red = await busy(copyOf(LINES['in-use'], '', 'busy-red'), 'busy-r'); reset();
    ok(g.code === 'in-use' && !g.started && g.pushed === 0 && red.code === 'started' && red.pushed === 1, `NEVER OVER A BUSY LINK: a link holding a person's terminal gets no push (RED without the look: ${red.pushed} push over it)`, { g, red });
  }

  console.log('— the press that goes: a mark\'s own road, the record\'s moves —');
  // A VERSION GIVEN UP is pushed for this one press; it lands: the record says done, the journal names the press
  {
    const k = 'p-land';
    const x = await open(k, { rec: { tries: 4, gaveUp: true, final: true, spaced: true, mark: 4, nextAt: clock - 1, code: 'landing-silent' } });
    const p0 = pushes, r = press(x.dm);
    await waitFor(() => timers.some((t) => t.ms === 700));   // the landed end armed its re-dial on the manager's clock (unit 1)
    const rec = ledgerOf(k).get('9.9.9') || {};
    const rd = timers.find((t) => t.ms === 700); if (rd) { timers.splice(timers.indexOf(rd), 1); rd.fn(); }
    const end = rd ? await r.done : null;   // the press settles at the dial that follows (fired by hand above)
    x.close(); reset();
    ok(r.code === 'started' && pushes - p0 === 1 && rec.code === 'done' && rec.tries === 5 && !!end && end.ok === true && journal.some((l) => l.includes(`of machine dev:${k}: the owner's press on an idle link — try 5`)), 'a version GIVEN UP is pushed for one press: one push, the record says done, the journal names the owner\'s press', { r: r.code, pushed: pushes - p0, rec, end });
  }
  // A FAILED PRESS keeps the mark it stood at and counts that mark's wait from now; a version given up stays given up
  const failed = async (DM, k, rec) => {
    dmode.answer = 'uncoded';
    const x = await open(k, { DM, rec });
    const r = press(x.dm);
    const end = r.done ? await r.done : null;   // a failed end settles at once (the device answers its failure)
    const after = ledgerOf(k).get('9.9.9') || {};
    x.close(); reset();
    return { code: r.code, end, after };
  };
  {
    const rec = () => ({ tries: 2, spaced: true, mark: 2, nextAt: clock + 999, code: 'link-lost' });
    const g = await failed(DeviceManager, 'p-fail-g', rec());
    const red = await failed(copyOf("    else if (press && led.spaced && SPACED_CODES.includes(code)) {", '    else if (false) {', 'press-advances'), 'p-fail-r', rec());
    ok(g.code === 'started' && !!g.end && g.end.ok === false && g.end.code === 'landing-error' && g.after.mark === 2 && g.after.nextAt === clock + MARKS[2] && g.after.tries === 3 && !g.after.final
      && journal.some((l) => l.includes("of machine dev:p-fail-g (the owner's press): landing-error")), 'a FAILED PRESS is a try outside the marks: counted, the mark it stood at kept (3 of 5), its wait counted from now — said «the owner\'s press»', g);
    ok(red.after.mark === 3, `RED (the press read as a mark): its failure spends mark 3 (${red.after.mark})`, red.after);
  }
  {
    const rec = () => ({ tries: 3, gaveUp: true, final: true, spaced: true, mark: 1, nextAt: clock + 777, code: 'link-lost' });
    const g = await failed(DeviceManager, 'p-final-g', rec());
    const red = await failed(copyOf("    else if (press && led.final) next = 'given up before the press: it stays given up';\n", '', 'press-unfinal'), 'p-final-r', rec());
    ok(g.code === 'started' && g.after.final === true && g.after.gaveUp === true && g.after.mark === 1 && g.after.nextAt === clock + 777 && g.after.tries === 4, 'a press on a version GIVEN UP that fails: it STAYS given up — nothing of its marks moves', g.after);
    ok(red.after.nextAt !== clock + 777, `RED (without the given-up rule): the failed press moves a given-up version's marks (nextAt ${red.after.nextAt})`, red.after);
  }
  // THE MARK ARMED ON THE LINK GOES AT THE PRESS: it would push a second time inside the press's one try
  {
    const twice = async (DM, k) => {
      dmode.answer = 'silent';
      const x = await open(k, { DM });   // its record waits for mark 1: the mark is armed on the link
      const armed = timers.some((t) => t.ms === MARKS[0]);
      const p0 = pushes, r = press(x.dm);
      await waitFor(() => pushes > p0);
      const left = timers.find((t) => t.ms === MARKS[0]);
      if (left) { timers.splice(timers.indexOf(left), 1); clock += MARKS[0]; left.fn(); }   // the clock moves only before a timer fired by hand
      await waitFor(() => pushes - p0 > 1, 600);
      const pushed = pushes - p0; x.close(); reset();
      return { armed, code: r.code, left: !!left, pushed };
    };
    const g = await twice(DeviceManager, 'p-mark-g');
    const red = await twice(copyOf("    this._clearMark();   // the press's own: its link's mark goes\n", '', 'keep-mark'), 'p-mark-r');
    ok(g.armed && g.code === 'started' && !g.left && g.pushed === 1, 'the press CLEARS the mark armed on its link: one try, one push', g);
    ok(red.left && red.pushed === 2, `RED (the mark kept): it fires inside the press's try and pushes again (${red.pushed} pushes)`, red);
  }

  console.log('— the door: POST /api/hosts/:id/agent-update (src/server/exit-routes.js) —');
  const express = require(path.join(REPO, 'node_modules/express'));
  const ERS = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8');
  const door = async (ER, { unread = null } = {}) => {
    const app = express(); app.use(express.json());
    const calls = [];
    const hosts = {
      list: () => [], get: () => null, keyInfo: () => ({ exists: false }), ...(unread ? { unreadWords: () => unread } : {}),
      updateAgentNow: (id, { by }) => { calls.push([id, by]); if (id === 'm-unknown') throw Object.assign(new Error('host not found'), { code: 'host_not_found' }); return id === 'm-go' ? { ok: true, code: 'started', done: Promise.resolve({ ok: true }) } : { ok: false, code: id.slice(2) }; },
    };
    let made = null;
    try { ER.create({ app, rootDir: REPO, AGENT_BIN_DIR: path.join(t3, 'no-bin'), activeSessions: new Map(), auth: { enabled: false, requestAuthed: () => true, checkToken: () => true }, wss: null, WS_OPEN: 1, bcastAll: () => { }, integrationEnabled: () => true, unpairDialDevice: () => { }, hosts, getExitProxy: () => null, getMounts: () => null, getPortForwards: () => null }); } catch (e) { made = e.message; }
    const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
    const post = (id, headers) => new Promise((res) => { const rq = http.request({ host: '127.0.0.1', port: srv.address().port, path: `/api/hosts/${id}/agent-update`, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': 2, ...headers } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } res({ status: r.statusCode, ...(j || {}) }); }); }); rq.end('{}'); });
    return { post, calls, made, close: () => new Promise((r) => srv.close(r)) };
  };
  const SAME = { 'sec-fetch-site': 'same-origin' };
  {
    const ER = require(path.join(REPO, 'src/server/exit-routes.js'));
    const d = await door(ER);
    const rows = { go: await d.post('m-go', SAME), unknown: await d.post('m-unknown', SAME), bearer: await d.post('m-go', { ...SAME, authorization: 'Bearer vsst_' + 'x'.repeat(20) }), cross: await d.post('m-go', { 'sec-fetch-site': 'cross-site', origin: 'https://elsewhere.example' }) };
    for (const c of UPDATE_PRESS_REFUSALS) rows[c] = await d.post('m-' + c, SAME);
    const calls = d.calls.map(([id]) => id);
    await d.close();
    const want = (c) => (c === 'not-allowed' || c === 'asks-first' ? 403 : c === 'hub-own' ? 400 : 409);
    ok(!d.made && rows.go.status === 202 && rows.go.code === 'started' && rows.unknown.status === 404 && rows.unknown.code === 'host_not_found'
      && UPDATE_PRESS_REFUSALS.every((c) => rows[c].status === want(c) && rows[c].code === c && rows[c].ok === false)
      && d.calls.every(([, by]) => by === 'human:local'), 'THE DOOR: a started try answers 202; each refusal its own code (403 its Hub automation or its own list, 409 a state, 400 the hub\'s own agent); an unknown machine 404; who pressed handed on', { rows, calls: d.calls });
    ok(rows.bearer.status === 403 && rows.bearer.code === 'human_only' && rows.cross.status === 403 && rows.cross.code === 'cross_site' && !calls.includes(undefined) && calls.filter((id) => id === 'm-go').length === 1, 'THE PERSON\'s DOOR: an agent\'s token is refused human_only, another site cross_site — neither reaches the machine', { bearer: rows.bearer, cross: rows.cross, calls });
    const held = await door(ER, { unread: 'hosts.json could not be read' });
    const h = await held.post('m-go', SAME); const heldCalls = held.calls.length; await held.close();
    ok(h.status === 503 && h.code === 'hosts-unread' && heldCalls === 0, 'a HELD machines list: the door answers 503 by name and presses nothing', { h, heldCalls });
    const ERR = MC.load('src/server/exit-routes.js', anchored(ERS, "  if (!who.ok) return res.status(403).json({ error: who.code === 'human_only' ? 'a person presses a machine\\'s agent update", "  if (false) return res.status(403).json({ error: who.code === 'human_only' ? 'a person presses a machine\\'s agent update", 'press-no-person'), 'press-no-person');
    const dr = await door(ERR);
    const rb = await dr.post('m-go', { ...SAME, authorization: 'Bearer vsst_' + 'x'.repeat(20) }); await dr.close();
    ok(rb.status === 202, `RED (the door without the person's verdict): an agent's token presses a machine's update (${rb.status})`, rb);
  }

  console.log('— hosts.updateAgentNow: the link it holds NOW, never a connect —');
  {
    const { HostManager } = require('../src/hosts.js');
    const dir = path.join(t3, 'hosts'); fs.mkdirSync(dir, { recursive: true });
    const H = new HostManager({ dataDir: dir });
    const id = H.add({ name: 'studio', host: 'studio.example', user: 'u' });
    let connects = 0; H.device = async () => { connects++; throw new Error('a press never connects'); };
    const own = H.updateAgentNow('local'), away = H.updateAgentNow(id);
    let unknown = null; try { H.updateAgentNow('no-such-machine'); } catch (e) { unknown = e.code; }
    ok(own.ok === false && own.code === 'hub-own' && away.ok === false && away.code === 'not-connected' && unknown === 'host_not_found' && connects === 0, 'hosts.updateAgentNow: the hub\'s own agent «hub-own»; a machine not connected «not-connected» with NO connect started; an unknown machine by its code', { own, away, unknown, connects });
  }
} catch (e) {
  ok(false, 'the suite ran to its end (a crash is a red leg by name)', String((e && e.stack) || e).slice(0, 1200));
} finally {
  try { dsrv.close(); } catch { }
  try { fs.rmSync(t3, { recursive: true, force: true }); } catch { }
}
report();
