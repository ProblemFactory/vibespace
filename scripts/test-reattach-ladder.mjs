#!/usr/bin/env node
// THE RE-ATTACH LADDER ENDS (主开发 r6507 / r6510, lane bl-chat-c) — fast, in process, no process spawned.
// A session whose dtach master was ended from outside (its socket file left behind) was re-attached about once a second FOR GOOD:
// every refused attach brought dtach's own refusal line as bytes, and any byte reset the attempt counter, so the five-try bound
// was never reached and the person was never told the session ended. src/server/session-stdout.js now judges each attach by
// the attach program's own fact — CONNECTED iff its first six bytes are dtach's post-connect preamble `\e[H\e[J` — and an attach
// that ended WITHOUT it, by its own exit, on a session of THIS machine, asks the restore's rungs (boot-restore's socketOwnedNow,
// stood in here through the same conversation-ops seam; its own legs: test-dead-socket-keeps-chat-meta §12). Five such attaches
// in a row refused by a GONE master end the session the boot's way (keepGoneStopped — stood in here). THE WORLD: the REAL
// session-stdout engine, the REAL daemonPtyShim and the REAL device client over an in-memory link that delivers each turn's
// writes as ONE read, a fake device that answers each open by a script (refused: its open, dtach's line and its end in one read;
// connected: its open and the preamble; a link's -1). The ladder's state before the fifth is SEEDED (four refused attaches are
// the same code path four times; the heavy leg — test-dead-bridge — walks all five on a real dead master).
//   §1 THE ATTACH's OWN FACT: a connected attach (the preamble) resets the ladder — its one owner; a refused one does not.
//      RED: a copy that reads ANY first bytes as connected (the release's «any byte resets») — the refusal line resets it.
//   §2 THE FIFTH GONE ENDS IT: «exited» (process_gone) once; the census's releases (the queued hand-back, the turn's flight,
//      the exit pairs, the live list) in the kill path's order; the record kept only AFTER the session left the live list;
//      nothing re-attached. RED: the same copy — the refusal line resets the count; no end.
//   §3 NEVER ENDED: an OWNED master, or NO answer, breaks the run (re-attach as the release); after five tries the release's
//      stop — the session stays, a send says why by name. A link's -1 and a session of another machine never ask the rungs.
//   §4 (h) A MESSAGE DURING THE LADDER is refused by NAME (nothing written); a line held from before is named at the end
//      (`unsent`), never dropped silently.
//   §5 (f) A LATER ATTACH THAT CONNECTS resets the count and lives.
//   §6 (r6587 (4)) A TERMINAL session through the ladder's end: «exited» (process_gone) told once, its record asked of the restore;
//      the terminal window is told the same words as the chat window (its own line, in the person's language).
//   §6b (row B-b79a) WHAT WAITED WITH THE WRAPPER is given back at the ladder's end, by the wrapper's own file, and the run's record says so: it stands
//      with the socket file for the hub's next start, which would give the same words back again. Not said before the drafts are on the disk.
//      RED: a copy that writes nothing into the record.
//   §7 (r6587 (4)) THE EXCLUSIONS, each with its red: an ssh session (`host`) and a daemon pipe session (`agentdPipe`) never ask this
//      machine's rungs; an attach ended BY A SIGNAL is not the attach program's own exit — never asked. REDS: a copy without each clause.
//   §8 (r6587 (2) / r6660) A RE-ATTACH THAT COULD NOT START is a FAILED attach of the run, never «gone» — its three ways, each counted
//      ONCE through the one next step, each with its red (a step that does not count — (a) the release's silent return, (b) and (c)
//      a catch that swallows: the mark stands for good): (a) the socket file
//      gone at the timer; (b) the local road's spawn THROWS (a placed fault at the attach's start, agentEnv); (c) the device road's OWN
//      local fallback fails to start (the device refuses the open, its fallback's start throws — attachToDtach's onNotStarted). Each
//      run is WALKED for real from its first try to its stop by name, never reaching «gone»: no rung is asked for a start that never
//      began. 主开发 r8251: the ladder's own re-attach steps are HELD (never armed) and the leg fires each one itself, only after its
//      way's fault is planted, waiting on the fault's own fact; the red is read after EXACTLY ONE fired step (not counted, no next step
//      scheduled). A CONTROL places the old race by a hold between the count and the plant (a step fired first): the red copy then
//      reads tries 2 — what the divided clock (×1/50, a 20 ms first step) let a loaded box do at b9537e8a9.
//   §9 (主开发 r16411) A DISK THAT ANSWERS WITH AN ERROR ENDS NOTHING: the bridge of a living conversation goes, and the look at its socket's
//      file meets EIO. The row stays, the ladder's next step is armed, and once the disk answers that step connects. Only «not there» ends
//      it. RED: the release's look, which says no for every error — «exited», the row gone.
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { scratch } = await import(path.join(REPO, 'scripts/scratch.mjs'));
const { mutantCopies } = await import(path.join(REPO, 'scripts/mutant-copy.mjs'));
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof n !== 'string') throw new Error('ok(name, cond): a swapped call'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + JSON.stringify(e).slice(0, 1200) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 3000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep(2); } return !!f(); };
const turns = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
function editAnchor(text, from, to, file) { const n = String(text).split(from).length - 1; if (n !== 1) ok(`ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`, false); return String(text).replace(from, to); }

const ROOT = scratch('reattach-ladder');
for (const d of ['buffers', 'meta', 'sockets']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });

const { Mux, PROTO_VERSION } = require(path.join(REPO, 'src/agentd/mux.js'));
const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const UI = require(path.join(REPO, 'src/server/user-input.js'));
const OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
const dial = require(path.join(REPO, 'src/server/dial-pairing.js')).create({
  rootDir: REPO, AGENTD_DIR: path.join(ROOT, 'agentd-dir'), agentdHostToken: () => 'vsht_test',
  getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null,
});
const MUT = mutantCopies('reattach-ladder', REPO);
const SSF = 'src/server/session-stdout.js';
// THE RELEASE's RULE, planted in ONE edit: any first bytes read as connected (the release reset the counter on any byte)
const anyByte = require(MUT.write(SSF, editAnchor(read(SSF), '    if (!connected) return;\n    connectedPtys.add(ptyProcess);\n', '    connectedPtys.add(ptyProcess);\n', SSF), 'any-byte-resets'));
const realSS = require(path.join(REPO, SSF));
const SSX = read(SSF);
const noHost = require(MUT.write(SSF, editAnchor(SSX, '!!session.socketPath && !session.host && !session._dialDeviceId', '!!session.socketPath && !session._dialDeviceId', SSF), 'no-host'));
const noPipe = require(MUT.write(SSF, editAnchor(SSX, ' && !session._dialDeviceId && !session.agentdPipe;', ' && !session._dialDeviceId;', SSF), 'no-pipe'));
const noSignal = require(MUT.write(SSF, editAnchor(SSX, ' && c !== -1 && !(ev && ev.signal) ? c : null;', ' && c !== -1 ? c : null;', SSF), 'no-signal'));
const noCountTimer = require(MUT.write(SSF, editAnchor(SSX, '{ try { attachToDtach(id, session.socketPath, session, { repaint: true, fence: goesOnFrom(id, session), onNotStarted: notStarted }); began = true; } catch { } }', '{ try { attachToDtach(id, session.socketPath, session, { repaint: true, fence: goesOnFrom(id, session), onNotStarted: notStarted }); began = true; } catch { began = true; } }', SSF), 'catch-not-counted'));
const noCountGone = require(MUT.write(SSF, editAnchor(SSX, '        if (!began) notStarted();\n', '        if (!began) return;   // the release\'s silent return\n', SSF), 'gone-not-counted'));
const noCountFallback = require(MUT.write(SSF, editAnchor(SSX, "try { localAttach(); } catch (e2) { if (typeof onNotStarted !== 'function') throw e2; console.warn(`[device] ${id}: the local pty fallback could not start (${e2.message})`); onNotStarted(e2); }", 'try { localAttach(); } catch (e2) { }', SSF), 'fallback-not-counted'));
/** 主开发 r8251: the ladder's OWN re-attach steps HELD, never armed — the leg fires each one itself (steps.fire()), so NO STEP CAN
 *  FIRE BEFORE THE LEG HAS PLANTED ITS FAULT. A step is known by its own callback (the re-attach that hands onNotStarted); every
 *  other whole-second timer of 1–5 s keeps the clock-scale fixture's way (×1/50), as before. Restored after. (Divided, the first
 *  step ran 20 ms after the run's first try by the wall clock, and a loaded box let it fire before the plant: a road with no fault
 *  ran and its end was counted — tries 2 where the red wants 1, 7 where the cure wants 6; tree:test-reattach-ladder at b9537e8a9.) */
const LADDER_STEP = 'onNotStarted: notStarted';
const heldLadder = async (fn, { scale = 50 } = {}) => {
  const real = globalThis.setTimeout, held = [];
  globalThis.setTimeout = (f, ms, ...a) => {
    const whole = Number.isInteger(ms) && ms >= 1000 && ms <= 5000 && ms % 1000 === 0;
    if (whole && typeof f === 'function' && String(f).includes(LADDER_STEP)) { held.push({ f, a, ms, fired: false }); return { ref() { return this; }, unref() { return this; }, hasRef: () => false }; }
    return real(f, whole ? ms / scale : ms, ...a);
  };
  const steps = {
    pending: () => held.filter((h) => !h.fired).length,
    fired: () => held.filter((h) => h.fired).length,
    /** fire the oldest held step NOW (its callback runs in this call), then six turns; false when none is held */
    fire: async () => { const h = held.find((x) => !x.fired); if (!h) return false; h.fired = true; h.f(...h.a); await turns(6); return true; },
  };
  try { return await fn(steps); } finally { globalThis.setTimeout = real; }
};
const PD = require(path.join(REPO, 'src/pty-duck.js'));
/** an attach-shaped duck the leg drives itself (no device, no process): its own bytes, then its own end */
const duckOf = () => { const data = PD.ptyListeners(), exits = PD.ptyListeners(); return { pid: noProcessPid(7777), onData: (cb) => data.on(cb), onExit: (cb) => exits.on(cb), write() { }, resize() { }, kill() { }, say: (x) => data.emit(x), end: (e) => exits.emit(e) }; };

const PREAMBLE = '\x1b[H\x1b[J', REFUSAL = 'dtach: /tmp/vs-sockets/cw-x: Connection refused\r\n';
const pair = () => {
  const a = new EventEmitter(), b = new EventEmitter();
  const side = (to) => { let q = [], sched = false; return (d) => { q.push(Buffer.from(d)); if (!sched) { sched = true; setImmediate(() => { sched = false; const all = Buffer.concat(q); q = []; to.emit('data', all); }); } return true; }; };
  a.write = side(b); b.write = side(a); return [a, b];
};
/** a fake device: each open answered by `dev.next()` — 'refuse' | 'connect' | 'link' — the whole answer in one turn (ONE read) */
async function deviceOf(script) {
  const [hubEnd, devEnd] = pair();
  const dev = { opens: 0, got: [], script: script.slice() };
  const D = new Mux(devEnd, {
    heartbeat: false,
    onControl: (m) => {
      if (m.op === 'hello') { D.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: 'fake-device', platform: 'linux', arch: 'x64', nodeVersion: process.version, capabilities: [] }); return; }
      if (m.op !== 'open-session') return;
      dev.opens++;
      const how = dev.script.length > 1 ? dev.script.shift() : dev.script[0];
      if (how !== 'error') D.control({ op: 'session-open', chan: m.chan, pid: 4600 + dev.opens });
      if (how === 'error') { D.control({ op: 'session-error', chan: m.chan, error: 'the device refused the open' }); return; }
      if (how === 'refuse') { D.data(m.chan, Buffer.from(REFUSAL)); D.control({ op: 'session-exit', chan: m.chan, code: 1 }); }
      else if (how === 'link') { D.control({ op: 'session-exit', chan: m.chan, code: -1 }); }
      else D.data(m.chan, Buffer.from(PREAMBLE + 'hello from a live session\r\n'));
    },
    onData: (c, b) => { dev.got.push(String(b)); },
  });
  const dm = new DeviceManager({ dataDir: fs.mkdtempSync(path.join(ROOT, 'dm-')), bundlePath: path.join(ROOT, 'no-bundle.js'), version: '0.0.0', transport: { kind: 'stream', getStream: () => hubEnd, hostToken: 'device-fixture-' + 'secret' }, log: () => { } });
  await dm.connect();
  return { dm, dev, end: () => { try { dm.stop?.(); } catch { } try { hubEnd.emit('close'); devEnd.emit('close'); } catch { } } };
}
/** One world: an engine of `mod` (the real module or the copy), the stood-in parts, a session on the device road. */
async function world(mod, { script, verdict = false, seed = null, session: extra = {}, rootDir = REPO, drafts = null }) {
  const D = await deviceOf(script);
  const ctl = { useDevice: true, failStart: false, failedStarts: 0 };   // §8: the road the timer's re-attach takes, and a placed fault at its start
  const frames = [], sessions = new Map(), events = [], judged = [], kept = [];
  OPS.provide({
    socketOwnedNow: async (sp) => { judged.push(sp); events.push('judge'); return typeof verdict === 'function' ? verdict(judged.length) : verdict; },
    keepGoneStopped: (x) => { events.push('keep'); kept.push({ id: x && x.id, liveAtKeep: sessions.has(x && x.id) }); return { kept: true }; },
  });
  const eng = mod.create({
    rootDir, BUFFERS_DIR: path.join(ROOT, 'buffers'), META_DIR: path.join(ROOT, 'meta'), DTACH_CMD: 'dtach-is-never-run-here', USAGE_SCANNER_PATH: '',
    CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: sessions, engine: {}, checkClaudeGoalStatus: () => { },
    broadcastToSession: (s, id, m) => { frames.push({ id, ...m }); if (m && m.type === 'exited') events.push('exited'); }, broadcastActiveSessions: () => { events.push('list'); },
    noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
    daemonPtyShim: dial.daemonPtyShim, agentEnv: () => { if (ctl.failStart) { ctl.failedStarts++; throw new Error('a placed fault: the attach could not start'); } return process.env; }, sbSeenFirst: () => { },
    getDeviceMgr: () => (ctl.useDevice ? D.dm : null), getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => null,
    getDeliver: () => ({ noteProcessGone: (cid) => events.push('handback:' + cid) }), getPages: () => null, getPermissionRules: () => null,
    getExitProxy: () => ({ onSessionEnd: (s, id) => events.push('exitpairs:' + id) }), getSyncStore: () => drafts,
  });
  const id = 'sess-ladder-' + Math.random().toString(36).slice(2, 8), sock = path.join(ROOT, 'sockets', 'cw-' + id);
  fs.writeFileSync(sock, '');   // the socket FILE still there (a master SIGKILLed): the detach road
  const session = { mode: 'chat', backend: 'vs-ladder', clients: new Map(), buffer: '', socketPath: sock, sockName: 'cw-' + id, cwd: ROOT, claudeSessionId: 'cid-' + id, ...extra };
  if (seed) Object.assign(session, seed(session));
  sessions.set(id, session);
  const adapterRegistry = { get: () => ({ formatChatInput: (t) => ({ stdinPayload: JSON.stringify({ type: 'user', text: t }), userMsg: null }) }) };
  const send = UI.createUserInputSender({ activeSessions: sessions, adapterRegistry, BUFFERS_DIR: path.join(ROOT, 'buffers'), broadcastToSession() { }, feedLive() { }, autoResume: null,
    reattachLocalPty: () => { }, ptyQuietSince: eng.ptyQuietSince, writeSessionInput: eng.writeSessionInput, log() { } }).send;
  const W = { D, ctl, eng, id, sock, session, sessions, frames, events, judged, kept, send };
  W.attach = () => eng.attachToDtach(id, sock, session);
  W.exited = () => frames.filter((f) => f.id === id && f.type === 'exited');
  W.end = () => { sessions.delete(id); D.end(); };
  return W;
}
const settled = async (W, f, ms = 3000) => { const r = await until(f, ms); await turns(6); return r; };

console.log('§1 THE ATTACH\'s OWN FACT — a connected attach resets the ladder (its one owner); a refused one does not');
{
  const W = await world(realSS, { script: ['connect'], seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 2 } }) });
  W.attach();
  await settled(W, () => W.session.pty && W.session._ladder === null);
  ok(`a CONNECTED attach (its first six bytes the preamble) resets the ladder: tries ${W.session._reattachAttempts}, ladder ${JSON.stringify(W.session._ladder)}`, W.session._reattachAttempts === 0 && W.session._ladder === null && !!W.session.pty && W.judged.length === 0, { tries: W.session._reattachAttempts, ladder: W.session._ladder });
  W.end();
  for (const [name, mod, want] of [['the ladder', realSS, true], ['RED CONTROL (a copy: ANY first bytes read as connected — the release\'s «any byte resets»)', anyByte, false]]) {
    const R = await world(mod, { script: ['refuse'], verdict: null, seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 2 } }) });
    R.attach();
    await settled(R, () => R.judged.length > 0 || (R.session._reattachAttempts === 1));
    const tries = R.session._reattachAttempts;
    if (want) ok(`${name}: a REFUSED attach (dtach's own line, no preamble) resets nothing — tries ${tries} (3 + this one), and it asked the rungs (${R.judged.length})`, tries === 4 && R.judged.length === 1, { tries, judged: R.judged.length });
    else ok(`${name}: the refusal line RESETS the count (tries ${tries}) and never asks — the ladder that never ends`, tries === 1 && R.judged.length === 0, { tries, judged: R.judged.length });
    R.end();
  }
}

console.log('§2 THE FIFTH GONE ENDS IT — the boot\'s road: recorded stopped, nothing started, the live holds released in the kill path\'s order');
for (const [name, mod, want] of [['the ladder', realSS, true], ['RED CONTROL (the copy: any byte resets)', anyByte, false]]) {
  const W = await world(mod, { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 4, _ladder: { gone: 4 }, _isStreaming: true }) });
  W.attach();
  await settled(W, () => W.exited().length > 0 || W.judged.length > 0 || W.session._reattachAttempts === 1, 3000);
  await settled(W, () => W.exited().length > 0, want ? 3000 : 300);
  const ex = W.exited(), ev = W.events.filter((e) => e !== 'judge');
  if (want) {
    const iEx = ev.indexOf('exited'), iPairs = ev.indexOf('exitpairs:' + W.id), iKeep = ev.indexOf('keep'), iHand = ev.indexOf('handback:cid-' + W.id);
    ok(`${name}: the fifth attach in a row refused by a GONE master ENDS it — «exited» once, reason ${ex[0] && ex[0].reason}`, ex.length === 1 && ex[0].reason === 'process_gone' && W.judged.length === 1, { ex, judged: W.judged.length });
    ok(`${name}: THE RELEASE CENSUS, in the kill path's order — the queued hand-back (${iHand}), «exited» (${iEx}), the exit pairs (${iPairs}), then the live list left, and only then the record kept (${iKeep}) — with the session already out of the live list (${W.kept[0] && W.kept[0].liveAtKeep === false})`,
      iHand >= 0 && iHand < iEx && iEx < iPairs && iPairs < iKeep && W.kept.length === 1 && W.kept[0].liveAtKeep === false && !W.sessions.has(W.id) && W.session._isStreaming === false, { ev, kept: W.kept });
    const opens = W.D.dev.opens;
    await sleep(1100);   // a re-attach of the release's ladder would have asked the device again by now (its 1 s step)
    ok(`${name}: NOTHING after the end — no re-attach asked of the device (${W.D.dev.opens} open, as before ${opens}), the ladder's counts cleared`, W.D.dev.opens === opens && W.session._ladder === null && W.session._reattachAttempts === 0, { opens: W.D.dev.opens });
  } else ok(`${name}: the refusal line resets the count — tries ${W.session._reattachAttempts}, no rung asked, NEVER «exited» (${ex.length}): one re-attach a second, for good`, ex.length === 0 && W.session._reattachAttempts === 1 && W.judged.length === 0, { tries: W.session._reattachAttempts, ex: ex.length });
  W.end();
}

console.log('§3 NEVER ENDED — an owned master or no answer breaks the run; a link\'s -1 and another machine\'s session never ask');
{
  for (const [label, verdict] of [['an OWNED master (the rungs name a holder)', true], ['NO answer from the rungs', null]]) {
    const W = await world(realSS, { script: ['refuse'], verdict, seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 4 } }) });
    W.attach();
    await settled(W, () => W.judged.length > 0 && W.session._ladder && W.session._ladder.gone === 0);
    ok(`${label}: the run of «gone» is BROKEN (gone ${W.session._ladder && W.session._ladder.gone}, was 4) and the session is never ended — the release's ladder goes on (tries ${W.session._reattachAttempts})`, W.exited().length === 0 && W.sessions.has(W.id) && W.session._ladder && W.session._ladder.gone === 0 && W.session._reattachAttempts === 4 && W.kept.length === 0, { ladder: W.session._ladder, tries: W.session._reattachAttempts });
    W.end();
  }
  const S = await world(realSS, { script: ['refuse'], verdict: true, seed: () => ({ _reattachAttempts: 5, _ladder: { gone: 0 } }) });
  S.attach();
  await settled(S, () => S.session._ladder && S.session._ladder.stopped);
  const r = S.send(S.id, 'is anybody there');
  ok(`after FIVE tries on a master that is not proven gone, the release's stop: the session STAYS (live ${S.sessions.has(S.id)}), its socket file stays, and a send says why BY NAME («${r.error}»)`,
    S.sessions.has(S.id) && fs.existsSync(S.sock) && S.exited().length === 0 && r.ok === false && r.code === 'attach_failed' && /could not be reconnected \(its process still owns its socket/.test(r.error || ''), { r, ladder: S.session._ladder });
  S.end();
  const L = await world(realSS, { script: ['link'], verdict: false, seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 4 } }) });
  L.attach();
  await settled(L, () => L.session._reattachAttempts === 4);
  ok(`a LINK's end (-1: the device link, never the attach program's own exit) never asks the rungs (${L.judged.length}) and is never ended`, L.judged.length === 0 && L.exited().length === 0 && L.session._ladder && L.session._ladder.gone === 0, { judged: L.judged.length, ladder: L.session._ladder });
  L.end();
  const M = await world(realSS, { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 4 } }), session: { _dialDeviceId: 'dev-other' } });
  M.attach();
  await settled(M, () => M.session._reattachAttempts === 4);
  ok(`a session of ANOTHER machine (a dialed device's) never reaches this machine's rungs (${M.judged.length}) — the release's ladder, unchanged`, M.judged.length === 0 && M.exited().length === 0, { judged: M.judged.length });
  M.end();
}

console.log('§4 (h) A MESSAGE DURING THE LADDER — refused by name, never written; a line held from before is named at the end');
{
  const W = await world(realSS, { script: ['refuse'], verdict: null, seed: () => ({ _reattachAttempts: 1, _ladder: { gone: 0 } }) });
  W.attach();
  await settled(W, () => W.judged.length > 0 && !W.session.pty);
  const got0 = W.D.dev.got.length, r = W.send(W.id, 'typed while it reconnects');
  ok(`a message typed while the ladder runs is REFUSED BY NAME («${r.error}», ${r.code}) — nothing is written to any attach (${W.D.dev.got.length - got0} bytes)`, r.ok === false && r.code === 'reconnecting' && W.D.dev.got.length === got0, r);
  W.end();
  const H = await world(realSS, { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 4, _ladder: { gone: 4 }, _bridgeHeldInputs: { pty: null, lines: ['{"type":"user","text":"typed before"}'], replaying: true } }) });
  H.attach();
  await settled(H, () => H.exited().length > 0);
  const ex = H.exited()[0] || {};
  ok(`a line held from BEFORE the ladder (typed into a bridge that never spoke) is NAMED at the end — the exited frame says ${ex.unsent} never reached it — never dropped silently`, ex.reason === 'process_gone' && ex.unsent === 1 && H.session._bridgeHeldInputs === null, ex);
  H.end();
}

console.log('§5 (f) A LATER ATTACH THAT CONNECTS resets the count and lives');
{
  const W = await world(realSS, { script: ['refuse', 'connect'], verdict: false, seed: () => ({ _reattachAttempts: 0, _ladder: null }) });
  W.attach();
  const re = await until(() => W.D.dev.opens >= 2 && W.session.pty && W.session._ladder === null, 4000);   // the ladder's own 1 s step re-attaches
  await turns(6);
  const r = W.send(W.id, 'hello again');
  ok(`a refused attach (gone 1), then the ladder's re-attach CONNECTS: the counts reset (tries ${W.session._reattachAttempts}, ladder ${JSON.stringify(W.session._ladder)}), the session lives and a message is sent (${r.ok})`,
    re && W.session._reattachAttempts === 0 && W.session._ladder === null && W.exited().length === 0 && r.ok === true, { opens: W.D.dev.opens, r });
  W.end();
}

console.log('§6 (r6587 (4)) A TERMINAL session through the ladder\'s end — told once, and the terminal window has its own line');
{
  const W = await world(realSS, { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 4, _ladder: { gone: 4 } }), session: { mode: 'terminal', backend: 'shell' } });
  W.attach();
  await settled(W, () => W.exited().length > 0);
  const ex = W.exited();
  ok(`a TERMINAL session's fifth gone attach ends it like a chat's: «exited» once (${ex[0] && ex[0].reason}), out of the live list, its record asked of the restore after it left (the restore keeps nothing for a shell — test-dead-socket-keeps-chat-meta §12)`,
    ex.length === 1 && ex[0].reason === 'process_gone' && !W.sessions.has(W.id) && W.kept.length === 1 && W.kept[0].liveAtKeep === false, { ex, kept: W.kept });
  W.end();
  const TJ = read('src/lib/terminal.js'), ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js'), KEY = 'Session ended — its process ended outside VibeSpace; it answered none of five reconnects.';
  ok('the TERMINAL window is told the same words as the chat window — its own line for reason process_gone, through t() (en / zh / ja)',
    TJ.includes("if (msg.reason === 'process_gone') this.terminal.write('\\r\\n\\x1b[33m' + t('" + KEY + "') + '\\x1b[0m');") && [ZH, JA].every((D) => D.includes(`  "${KEY}": "`)));
}

console.log('§6b (row B-b79a) WHAT WAITED WITH THE WRAPPER is given back at the ladder\'s end, and the run\'s own record says so for the hub\'s next start');
{
  const { SyncStore } = require(path.join(REPO, 'src/sync-store.js')), { leftWaitingOf, leftMark } = require(path.join(REPO, 'src/queue-putback.js'));
  const unsaid = require(MUT.write(SSF, editAnchor(SSX, '    keepMark(session, id);\n', '', SSF), 'waited-unsaid'));
  const once = require(MUT.write(SSF, editAnchor(SSX, '        if (session._ending || session._endState) { if (session._ending) setTimeout(() => ends(waited), 1000).unref?.(); return; }\n        endGone(', '        if (session._ending || session._endState) return;\n        endGone(', SSF), 'asked-once')), PBS = require(path.join(REPO, 'src/server/queue-putback.js'));
  const left = { type: 'queue_dropped', dropId: '7-end-0', by: 'exit', items: [{ id: 'own-1', msgId: 'm1', ts: 1, text: 'typed under another mode', cut: false, attachments: [] }], omitted: 0 };
  const end = async (mod, { waited = true, unread = false, onDisk = true, person = false } = {}) => {   // `person`: that one's own end begins while the wrapper's file is read, and breaks off
    const drafts = new SyncStore('drafts', null, { clients: new Set() }, { saveDelay: 60000 }); if (unread) { drafts.held = () => true; drafts.heldPutBack = () => 'kept'; } if (!onDisk) drafts.durable = async () => false;
    const W = await world(mod, { script: ['refuse'], verdict: false, drafts, seed: () => ({ _reattachAttempts: 4, _ladder: { gone: 4 } }) }), rec = () => W.eng.readSessionMeta(W.session.sockName) || {};
    fs.writeFileSync(path.join(ROOT, 'buffers', W.id + '.json'), JSON.stringify({ mode: 'chat', ...(waited ? { left } : {}) }));
    fs.writeFileSync(path.join(ROOT, 'meta', W.session.sockName + '.json'), JSON.stringify({ webuiSessionId: W.id, name: 'a chat', backend: 'vs-ladder', mode: 'chat', cwd: ROOT, claudeSessionId: 'cid-' + W.id, createdAt: 1 }));
    const read = PBS.leftOnFile, early = []; let its = null; if (person) PBS.leftOnFile = (...a) => { W.session._ending = { by: 'its person' }; return (its = read(...a)); };
    W.attach();
    if (person) { await until(() => W.session._ending); PBS.leftOnFile = read; await its; await sleep(100); early.push(W.exited().length); W.session._ending = null; }
    await settled(W, () => W.exited().length > 0, mod === once ? 1500 : 3000);
    await until(() => rec().waitedBack, mod === realSS && waited && !unread && onDisk ? 5000 : 400);
    const ex = W.exited()[0] || {}, r = { box: (drafts.get('chat:' + W.id) || '').trim(), n: ex.putBack ? ex.putBack.n : null, says: rec().waitedBack || null, name: rec().name, ...(person ? { early: early[0] } : {}) };
    W.end();
    return r;
  };
  const mark = leftMark(leftWaitingOf({ left })), all = { gone: await end(realSS), none: await end(realSS, { waited: false }), unread: await end(realSS, { unread: true }), owed: await end(realSS, { onDisk: false }), red: await end(unsaid), broke: await end(realSS, { person: true }), brokeRed: await end(once, { person: true }) };
  const is = (r, want) => JSON.stringify(r) === JSON.stringify({ box: 'typed under another mode', n: 1, says: null, name: 'a chat', ...want });
  ok('the fifth gone attach: the words stand in the box, the exited frame says how many, and the record that stays for the next start bears their mark', !!mark && is(all.gone, { says: mark }), all);
  ok('nothing waited: the box, the frame and the record say nothing', is(all.none, { box: '', n: null }), all);
  ok('the drafts cannot be read (the words are in memory only), or their file is not written yet: the record does not call them given back', is(all.unread, { box: '' }) && is(all.owed, {}), all);
  ok('RED CONTROL (a copy that writes nothing into the record): given back all the same, and the next start is told nothing', is(all.red, {}), all);
  ok('its person ends it while that file is read: the ladder says nothing beside that end, and where that one breaks off it says it then, with the words', all.broke.early === 0 && is({ ...all.broke, early: undefined }, { says: mark }), all.broke);
  ok('RED CONTROL (a copy that asks once): that end broke off and nobody says it', all.brokeRed.early === 0 && all.brokeRed.n === null && all.brokeRed.box === '', all.brokeRed);
  // …AND BEFORE ITS CONVERSATION IS LET GO (row B-0848, src/server/window-standing.js `ended`): a window that let its conversation go names none any more, and words that waited without one are said to be lost. Only a
  // terminal's window lets one go today and only a chat's wrapper keeps words, so they do not meet yet; each of the two roads by which a run ends keeps the order all the same
  const WS = require(path.join(REPO, 'src/server/window-standing.js')), lineOf = (...w) => { const l = SSX.split('\n').filter((x) => w.every((y) => x.includes(y))); if (l.length !== 1) ok(`ANCHOR (${SSF}): a line with ${w.join(' and ')} — found ${l.length} times, one meant`, false); return `${l[0]}\n`; };
  const GIVES = [lineOf('const left = giveBackLeft(waited);'), lineOf('const left = giveBackLeft(wrapperMeta')], LETS = [lineOf('.current().ended(id, session)', 'what its start still owed it'), lineOf('.current().ended(id, session, { mayReturn: !!mayRunMark })', 'as above')];
  const goneFirst = GIVES.map((g, i) => require(MUT.write(SSF, editAnchor(editAnchor(SSX, g, '', SSF), LETS[i], LETS[i] + g, SSF), `let-go-first-${i}`)));
  const lets = async (mod, itself) => {   // `itself`: the program ended and its socket's file went with it; else the ladder's fifth gone attach
    const drafts = new SyncStore('drafts', null, { clients: new Set() }, { saveDelay: 60000 }), rootDir = fs.mkdtempSync(path.join(ROOT, 'root-lets-')), stood = WS.current(); let asked = 0;
    const W = await world(mod, { rootDir, drafts, ...(itself ? { script: ['connect'], verdict: true } : { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 4, _ladder: { gone: 4 } }) }) });
    fs.writeFileSync(path.join(ROOT, 'buffers', W.id + '.json'), JSON.stringify({ mode: 'chat', left }));
    WS.install({ ...stood, ended: (id, s) => { if (id === W.id) { asked++; s.claudeSessionId = null; s.backendSessionId = null; } } });
    try { if (itself) { const d = duckOf(); W.eng.setupSessionPty(W.session, W.id, d); d.say(PREAMBLE + 'said while it lived\r\n'); fs.rmSync(W.sock); d.end({ exitCode: 0 }); } else W.attach(); await settled(W, () => W.exited().length > 0); } finally { WS.install(stood); }
    const put = (W.exited()[0] || {}).putBack || {}, r = [asked, put.n, put.lost === true, (drafts.get('chat:' + W.id) || '').trim()]; W.end(); return JSON.stringify(r);
  };
  const KEPT = JSON.stringify([1, 1, false, 'typed under another mode']), LOST = JSON.stringify([1, 1, true, 'typed under another mode']), byLadder = [await lets(realSS, false), await lets(goneFirst[0], false)], byItself = [await lets(realSS, true), await lets(goneFirst[1], true)];
  ok('its conversation is let go at the same end: the words that waited are given back first, on the ladder\'s road and where the program ended by itself', byLadder[0] === KEPT && byItself[0] === KEPT, { byLadder, byItself });
  ok('RED CONTROLS (let go first, each road): they are said to be lost', byLadder[1] === LOST && byItself[1] === LOST, { byLadder, byItself });
}

console.log('§7 (r6587 (4)) THE EXCLUSIONS — another machine\'s ssh session, a daemon pipe session, an attach ended by a signal: never asked (each with its red)');
for (const [label, extra, endEv, redMod, redLabel] of [
  ['an SSH session (its master is another machine\'s)', { host: 'h-ssh' }, { exitCode: 1 }, noHost, 'a copy without the `host` clause'],
  ['a daemon PIPE session (it has no socket of its own)', { agentdPipe: true }, { exitCode: 1 }, noPipe, 'a copy without the `agentdPipe` clause'],
  ['an attach ended BY A SIGNAL (not the attach program\'s own exit)', {}, { exitCode: 0, signal: 9 }, noSignal, 'a copy without the signal clause'],
]) {
  for (const [mod, want] of [[realSS, true], [redMod, false]]) {
    const W = await world(mod, { script: ['refuse'], verdict: false, seed: () => ({ _reattachAttempts: 3, _ladder: { gone: 4 } }), session: extra });
    const d = duckOf();
    W.eng.setupSessionPty(W.session, W.id, d);
    d.say(REFUSAL); d.end(endEv);
    // the FACT each way: ended (the red: asked, «nobody», the fifth gone) or the run broken and the ladder going on (never a bound sat out)
    await settled(W, () => W.exited().length > 0 || (W.session._reattachAttempts === 4 && !!(W.session._ladder && W.session._ladder.gone === 0)), 1000);
    if (want) ok(`${label}: never asks this machine's rungs (${W.judged.length}) and is never ended — its ladder goes on by the release's tries`, W.judged.length === 0 && W.exited().length === 0 && W.sessions.has(W.id), { judged: W.judged.length });
    else ok(`RED CONTROL (${redLabel}): ${label} ASKS the rungs (${W.judged.length}) — and, «nobody» answered, is ENDED (${W.exited().length}) though its master is not this machine's to judge`, W.judged.length === 1 && W.exited().length === 1, { judged: W.judged.length, exited: W.exited().length });
    W.end();
  }
}

console.log('§8 (r6587 (2) / r6660) A RE-ATTACH THAT COULD NOT START — its three ways, each counted once, each run walked for real to its stop by name');
// 主开发 r8251: each step of the ladder is HELD and fired by the leg, only after the way's fault is planted; the fault's own fact
// (the placed start thrown, or the step's callback itself for the missing socket file) is what each step waits on
const FAULT_SEEN = (W, k) => (W.ctl.failStart ? W.ctl.failedStarts >= k : true);
for (const [way, setup, redMod] of [
  ['(a) its socket file GONE when the timer fires', (W) => { W.ctl.useDevice = false; fs.rmSync(W.sock, { force: true }); }, noCountGone],
  ['(b) the local road\'s spawn THROWS (a placed fault at the attach\'s start)', (W) => { W.ctl.useDevice = false; W.ctl.failStart = true; }, noCountTimer],
  ['(c) the device road\'s OWN local fallback fails to start (the device refuses the open, the fallback throws)', (W) => { W.ctl.useDevice = true; W.ctl.failStart = true; }, noCountFallback],
]) {
  for (const [mod, want] of [[realSS, true], [redMod, false]]) {
    const W = await world(mod, { script: ['error'], verdict: true });
    let held = null;
    await heldLadder(async (steps) => {
      const d = duckOf();
      W.eng.setupSessionPty(W.session, W.id, d);
      d.say(REFUSAL); d.end({ exitCode: 1 });   // the run's FIRST try: an attach refused (its master owned: never gone)
      await settled(W, () => W.judged.length === 1 && W.session._reattachAttempts === 1 && steps.pending() === 1);   // counted, its next step HELD
      held = steps.pending();
      setup(W);   // the fault, planted while the step is held: no step has fired yet
      if (want) {   // the cure: fire each step and wait on its fault's fact, until the stop — bounded at six steps
        for (let k = 1; k <= 6 && !(W.session._ladder && W.session._ladder.stopped); k++) { if (!(await steps.fire())) break; await settled(W, () => FAULT_SEEN(W, k)); }
      } else {   // the red: EXACTLY ONE step fired, read once its fault's fact is in (never after a sleep)
        await steps.fire(); await settled(W, () => FAULT_SEEN(W, 1));
      }
      W.pendingAfter = steps.pending(); W.firedSteps = steps.fired();
    });
    const L = W.session._ladder, r = W.send(W.id, 'anyone there');
    const starts = W.ctl.failStart ? W.ctl.failedStarts : null;
    if (want) ok(`${way}: each failed start is ONE failed attach of the run (${starts === null ? 'its socket file absent at every step' : starts + ' starts thrown'}; tries ${W.session._reattachAttempts}; ${W.firedSteps} steps fired by the leg, the first held at the plant ${held}), the run walked to its STOP by name («${L && L.stopped}»), NEVER «gone» (no rung asked for a start that never began: ${W.judged.length} asked, ${W.exited().length} exited), and a send says why`,
      !!L && /could not start/.test(L.stopped || '') && W.session._reattachAttempts === 6 && W.firedSteps === 5 && held === 1 && (starts === null || starts === 5) && W.judged.length === 1 && W.exited().length === 0 && W.kept.length === 0 && r.code === 'attach_failed', { tries: W.session._reattachAttempts, fired: W.firedSteps, starts, ladder: L, r });
    else ok(`RED CONTROL (${mod === noCountGone ? 'the release\'s silent return at a missing socket file' : mod === noCountTimer ? 'the timer\'s catch that does not count' : 'the device fallback\'s catch that does not count'}) — ${way}: after ONE fired step the failed start is NOT counted (tries ${W.session._reattachAttempts}), no next step is scheduled (${W.pendingAfter}) and the mark STANDS for good: no stop, a send is answered «${r.code}»`,
      !!L && !L.stopped && W.session._reattachAttempts === 1 && W.firedSteps === 1 && W.pendingAfter === 0 && r.code === 'reconnecting', { tries: W.session._reattachAttempts, pending: W.pendingAfter, ladder: L, r });
    W.end();
  }
}
// THE OLD RACE, PLACED (r8251: never by load): a hold put BETWEEN the count and the plant — the leg fires the first step before it
// plants the fault. That step runs a road with no fault (the device's own refused attach) and its end is COUNTED: the red copy then
// reads tries 2 after its one faulted step, the misreading the divided clock produced on a loaded box. Held steps make it impossible.
{
  const W = await world(noCountFallback, { script: ['refuse', 'error'], verdict: true });
  await heldLadder(async (steps) => {
    const d = duckOf();
    W.eng.setupSessionPty(W.session, W.id, d);
    d.say(REFUSAL); d.end({ exitCode: 1 });
    await settled(W, () => W.judged.length === 1 && W.session._reattachAttempts === 1 && steps.pending() === 1);
    await steps.fire();   // THE PLACED HOLD: a step fired before the plant
    W.early = await settled(W, () => W.session._reattachAttempts === 2 && steps.pending() === 1);   // the early step's end, counted; its next step held
    W.ctl.useDevice = true; W.ctl.failStart = true;   // the plant, late
    await steps.fire(); await settled(W, () => FAULT_SEEN(W, 1));
  });
  ok(`CONTROL (the old race, by a hold PLACED between the count and the plant): a step fired before the fault runs a road with no fault, its end COUNTED (${W.early}), and the red copy reads tries ${W.session._reattachAttempts} after its one faulted step — never 1: the misreading a step before the plant makes, which the held steps above rule out`,
    W.early === true && W.session._reattachAttempts === 2 && W.ctl.failedStarts === 1, { tries: W.session._reattachAttempts, starts: W.ctl.failedStarts, opens: W.D.dev.opens });
  W.end();
}

console.log('§9 (r16411) A DISK THAT ANSWERS WITH AN ERROR ENDS NOTHING — only «not there» does');
{
  const anyError = require(MUT.write(SSF, editAnchor(SSX, 'if (cleanupOnExit && session.socketPath && !notThere(session.socketPath)) {', 'if (cleanupOnExit && session.socketPath && fs.existsSync(session.socketPath)) {', SSF), 'any-error-is-gone'));
  /** the two looks at ONE path as a disk with a fault answers them: stat throws the error, exists says no */
  const faulty = (p, code, fn) => {
    const stat = fs.statSync, exists = fs.existsSync, at = (x) => String(x) === p; let asked = 0;
    fs.statSync = (x, ...a) => { if (at(x)) { asked++; throw Object.assign(new Error(`${code}: a made-up disk`), { code }); } return stat(x, ...a); };
    fs.existsSync = (x) => { if (at(x)) { asked++; return false; } return exists(x); };
    try { fn(); return asked; } finally { fs.statSync = stat; fs.existsSync = exists; }
  };
  const run = async (mod, tag, how) => {
    const rootDir = path.join(ROOT, `root-${tag}`); fs.mkdirSync(rootDir, { recursive: true });   // an end writes its tomb under the root: never the repo's
    const W = await world(mod, { script: ['connect'], verdict: true, rootDir }), out = {};
    await heldLadder(async (steps) => {
      const d = duckOf();
      W.eng.setupSessionPty(W.session, W.id, d);
      d.say(PREAMBLE + 'said while it lived\r\n');
      if (how === 'not there') { fs.rmSync(W.sock); d.end({ exitCode: 0 }); out.asked = 1; } else out.asked = faulty(W.sock, how, () => d.end({ exitCode: 0 }));
      await turns(6);
      Object.assign(out, { exited: W.exited().length, live: W.sessions.has(W.id), tries: W.session._reattachAttempts || 0, armed: steps.pending(), opens: W.D.dev.opens });
      if (out.armed) { await steps.fire(); out.back = await settled(W, () => !!W.session.pty && W.session._ladder === null); out.sent = W.send(W.id, 'are you there').ok === true; }
    }, { scale: 1 });   // the device's own 5 s to answer an open stays whole: its step here must connect, however busy the machine
    W.end(); return out;
  };
  for (const code of ['EIO', 'ENOTCONN']) {
    const g = await run(realSS, code, code);
    ok(`${code} at the look: nothing is told, the row stays, the ladder's next step is armed; the disk answers, that step connects and a message goes`, g.asked === 1 && g.exited === 0 && g.live && g.tries === 1 && g.armed === 1 && g.opens === 0 && g.back === true && g.sent === true, g);
  }
  const n = await run(realSS, 'enoent', 'not there');
  ok('its socket\'s file is not there: it ended, told once, out of the live list, no step armed (as before)', n.exited === 1 && !n.live && n.armed === 0, n);
  const r = await run(anyError, 'red', 'EIO');
  ok('RED CONTROL (the release\'s look, no for every error): EIO ends a living conversation — told, its row gone, nothing connects again', r.asked >= 1 && r.exited === 1 && !r.live && r.armed === 0, r);
}

OPS.provide({ socketOwnedNow: undefined, keepGoneStopped: undefined });
ok('the copies live outside the tree', MUT.files.every((f) => !f.startsWith(REPO)));
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
