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
import './scratch.mjs';   // FIRST (B-ba47): a temp home of its own before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';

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
      D.control({ op: 'session-open', chan: m.chan, pid: 4600 + dev.opens });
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
async function world(mod, { script, verdict = false, seed = null, session: extra = {} }) {
  const D = await deviceOf(script);
  const frames = [], sessions = new Map(), events = [], judged = [], kept = [];
  OPS.provide({
    socketOwnedNow: async (sp) => { judged.push(sp); events.push('judge'); return typeof verdict === 'function' ? verdict(judged.length) : verdict; },
    keepGoneStopped: (x) => { events.push('keep'); kept.push({ id: x && x.id, liveAtKeep: sessions.has(x && x.id) }); return { kept: true }; },
  });
  const eng = mod.create({
    rootDir: REPO, BUFFERS_DIR: path.join(ROOT, 'buffers'), META_DIR: path.join(ROOT, 'meta'), DTACH_CMD: 'dtach-is-never-run-here', USAGE_SCANNER_PATH: '',
    CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: sessions, engine: {}, checkClaudeGoalStatus: () => { },
    broadcastToSession: (s, id, m) => { frames.push({ id, ...m }); if (m && m.type === 'exited') events.push('exited'); }, broadcastActiveSessions: () => { events.push('list'); },
    noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
    daemonPtyShim: dial.daemonPtyShim, agentEnv: () => process.env, sbSeenFirst: () => { },
    getDeviceMgr: () => D.dm, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => null,
    getDeliver: () => ({ noteProcessGone: (cid) => events.push('handback:' + cid) }), getPages: () => null, getPermissionRules: () => null,
    getExitProxy: () => ({ onSessionEnd: (s, id) => events.push('exitpairs:' + id) }),
  });
  const id = 'sess-ladder-' + Math.random().toString(36).slice(2, 8), sock = path.join(ROOT, 'sockets', 'cw-' + id);
  fs.writeFileSync(sock, '');   // the socket FILE still there (a master SIGKILLed): the detach road
  const session = { mode: 'chat', backend: 'vs-ladder', clients: new Map(), buffer: '', socketPath: sock, sockName: 'cw-' + id, cwd: ROOT, claudeSessionId: 'cid-' + id, ...extra };
  if (seed) Object.assign(session, seed(session));
  sessions.set(id, session);
  const adapterRegistry = { get: () => ({ formatChatInput: (t) => ({ stdinPayload: JSON.stringify({ type: 'user', text: t }), userMsg: null }) }) };
  const send = UI.createUserInputSender({ activeSessions: sessions, adapterRegistry, BUFFERS_DIR: path.join(ROOT, 'buffers'), broadcastToSession() { }, feedLive() { }, autoResume: null,
    reattachLocalPty: () => { }, ptyQuietSince: eng.ptyQuietSince, writeSessionInput: eng.writeSessionInput, log() { } }).send;
  const W = { D, eng, id, sock, session, sessions, frames, events, judged, kept, send };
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

OPS.provide({ socketOwnedNow: undefined, keepGoneStopped: undefined });
ok('the copies live outside the tree', MUT.files.every((f) => !f.startsWith(REPO)));
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
