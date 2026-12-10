#!/usr/bin/env node
// test-run-stream-end — r10878 part (2) (主开发 r10878 / r11197, lane bl-scratch): THE HUB ENDS ONE RUN-STREAM IT STARTED, by its
//   channel on its own link, through the handle its agent holds — and a program ENDED BY A SIGNAL is never a clean exit 0.
//   ① a REAL agent (data/bin, test-remoteapp-facts-op's form): the word stated; a program ended at once (143, its signal named, the
//      process gone); one that ignores SIGTERM ended at the grace (137); a channel with no stream answered by name while others run on;
//      THE LIMIT, read and said (r11199 R2): a shell's own child runs on after the end and the stream's exit waits for it; THE LINK LOST
//      between the end and the close (R4): the agent lives, the program is gone.
//   ② the laws of src/agentd/stream-end.js on this suite's own children, each with its RED in a copy of that file: the exit of a
//      signal (RED: the release's exit 0), the polite end (RED: no SIGTERM), the hard end (RED: no SIGKILL), the drain (RED: a paused
//      pipe never closes), the named channel (RED: the first stream ended in its place).
//   ③ the client against a stand-in agent, each with its RED in a copy of src/agentd/client.js: asked only of an agent that states
//      the word (RED: an older agent asked), sent only on the stream's own link (RED: sent on the newer link); an end while the stream
//      WAITS TO OPEN — inside the owner's ask, inside the connect (r11199 R1) — opens nothing (RED: the end read once at the first line,
//      it opens); an end that came while the open was out is asked once it opened; an end before anything opened opens nothing.
// Run: node scripts/test-run-stream-end.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchHome, endDaemonsOf, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
// 主开发 r10824: A SCENE THAT DID NOT FORM is said BY NAME (a skip line) and COUNTED in the closing line — never a pass, never a breach
const unformed = [];
const { ok, report } = checker({ log: (l) => console.log(unformed.length && /^\n(?:ALL PASS \(\d+|\d+ FAILED \(\d+ passed)\)$/.test(l) ? `${l.slice(0, -1)}, ${unformed.length} NOT FORMED: ${unformed.join('; ')})` : l) });
const notFormed = (tag, why) => { unformed.push(tag); console.log(`  - SKIP — NOT FORMED: ${tag}: ${why}`); };
const readRel = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const SE_REL = 'src/agentd/stream-end.js', SE_SRC = readRel(SE_REL), SE = require(path.join(REPO, SE_REL));
const CL_REL = 'src/agentd/client.js', CL_SRC = readRel(CL_REL);
const MX = require(path.join(REPO, 'src/agentd/mux.js'));
const { DeviceManager } = require(path.join(REPO, CL_REL));
const VERSION = require(path.join(REPO, 'package.json')).version;
const MC = mutantCopies('run-stream-end', REPO);

// every wait stands on its FACT under ONE generous bound; a bound reached reads false (said by the leg), never a last read handed on
const WAIT_MS = 30000;
const bound = () => new Promise((r) => { const t = setTimeout(r, WAIT_MS); if (t.unref) t.unref(); });
/** → true for the fact; false for the bound, or for `end` (a promise) settling first */
const factOr = (fact, end = null) => Promise.race([Promise.resolve(fact).then(() => true), ...(end ? [Promise.resolve(end).then(() => false, () => false)] : []), bound().then(() => false)]);
/** a fact of ANOTHER process (its end is no event of this one): looked at every 25 ms → true, or false at the bound (said by the leg) */
const until = async (fn) => { let timedOut = false; const b = bound().then(() => { timedOut = true; }); while (!timedOut) { if (fn()) return true; await Promise.race([new Promise((r) => setTimeout(r, 25)), b]); } return false; };

const home = scratchHome('run-stream-end', fs, ['.vibespace']), rootOf = (h) => path.join(h, 'agentd-root');
const held = [];   // the real agent's children, by the identity read while each stood: ended at the suite's end if a leg left one
const kids = [];   // this suite's own children
const devices = [];
process.on('exit', () => {
  for (const d of devices) { try { d.stop(); } catch { } }
  for (const id of held) { try { if (PI.aliveIdentity(id) === true) PI.signalIdentity(id, 'SIGKILL'); } catch { } }
  for (const c of kids) { try { if (c.exitCode == null && c.signalCode == null) c.kill('SIGKILL'); } catch { } }
  try { endDaemonsOf(rootOf(home)); } catch { }
  try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
});
const aliveOf = (id) => !!id && PI.aliveIdentity(id) === true;
const goneOf = (id) => !!id && PI.aliveIdentity(id) === false;

try {
  console.log('① a REAL agent (data/bin/vibespace-agentd.js): the hub ends one run-stream it started');
  {
    process.env.HOME = home; process.env.VIBESPACE_AGENTD_ROOT = rootOf(home);
    const dataDir = path.join(home, 'hub-data'); fs.mkdirSync(dataDir, { recursive: true });
    const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
    devices.push(dm);
    const conn = await dm.connect();
    const caps = (conn && conn.info && conn.info.capabilities) || [];
    ok(caps.includes('run-stream-end'), 'the agent states run-stream-end in its hello (the client asks only such an agent)', JSON.stringify(caps));
    /** a stream of `script` under sh: the first line it prints is its pid (`echo $$` before `exec`) — read with its identity, the fact the end waits on */
    const streamOf = (script) => {
      const ac = new AbortController(); let out = '', firstR = null, endR = null;
      const first = new Promise((r) => { firstR = r; }), ended = new Promise((r) => { endR = r; });
      const done = dm.runStream('sh', ['-c', script], { by: 'system:test', signal: ac.signal, onEnd: (a) => endR(a), onData: (b) => { out += b; if (out.includes('\n')) firstR(); } });
      const s = { ac, ended, done: done.catch((e) => ({ thrown: e && e.message })), id: null, pid: 0 };
      s.started = factOr(first, done).then((f) => {
        if (f) { const [a, b] = out.split('\n')[0].trim().split(/\s+/).map(Number); s.pid = a; s.id = PI.identityOf(a); if (s.id) held.push(s.id); if (b) { s.kidId = PI.identityOf(b); if (s.kidId) held.push(s.kidId); } }
        return f && !!s.id;
      });
      s.done.then(() => { s.settled = true; });
      return s;
    };
    const hard = streamOf("trap '' TERM; echo $$; exec sleep 600");   // ignores the polite end: ended at the grace
    const soft = streamOf('echo $$; exec sleep 600'), other = streamOf('echo $$; exec sleep 600');
    if (!(await Promise.all([hard.started, soft.started, other.started])).every(Boolean)) notFormed('① the agent\'s end', 'a stream never printed its pid, or the pid was not read as a process');
    else {
      const none = await dm._request({ op: 'run-stream-end', chan: 987654, timeoutMs: 10000 }).catch((e) => ({ thrown: e && e.message }));
      ok(none.ended === false && none.why === 'no-stream' && aliveOf(soft.id) && aliveOf(hard.id) && aliveOf(other.id),
        `a channel with no stream on this link is answered by name («${none.why}») and ends nothing: the three streams beside it run on`, JSON.stringify(none));
      soft.ac.abort(); hard.ac.abort();
      const rs = await soft.done, softEnd = (await factOr(soft.ended)) ? await soft.ended : null;
      ok(!!softEnd && softEnd.ended === true && rs.code === 143 && rs.signal === 'SIGTERM' && /ended by SIGTERM/.test(String(rs.error)) && goneOf(soft.id) && aliveOf(other.id),
        `ended at once by the hub's end: exit ${rs.code}, «${rs.error}», the process gone — never a clean exit 0; the stream beside it runs on`, JSON.stringify({ rs, softEnd }));
      const rh = await hard.done, hardEnd = (await factOr(hard.ended)) ? await hard.ended : null;
      ok(!!hardEnd && hardEnd.ended === true && rh.code === 137 && rh.signal === 'SIGKILL' && /ended by SIGKILL/.test(String(rh.error)) && goneOf(hard.id) && SE.END_GRACE_MS === 2000,
        `a program that ignores SIGTERM is ended ${SE.END_GRACE_MS} ms after it (SIGKILL): exit ${rh.code}, «${rh.error}», the process gone`, JSON.stringify({ rh, hardEnd }));
      other.ac.abort();
      const ro = await other.done;
      ok(ro.code === 143 && goneOf(other.id), `the stream beside them, ended by its own end (exit ${ro.code})`, JSON.stringify(ro));
    }
    // r11199 R2, READ AND SAID — not judged: the end ends THE ONE PROGRAM THE HUB STARTED, NOTHING THAT PROGRAM STARTED (the child
    // shares the agent's group). A shell that waits on a child of its own: after the end the shell is gone, its child runs on and holds
    // the pipe, and the stream's exit waits for it — a fact for whoever calls the op next (part (3): a caller that hands an end starts
    // its worker AS the handle's process)
    {
      const sh = streamOf('sleep 600 & echo $$ $!; wait');
      if (!(await sh.started) || !sh.kidId) notFormed('① R2 the limit', 'the shell never said its pid and its child\'s');
      else {
        sh.ac.abort();
        const shellGone = await until(() => goneOf(sh.id)), kidRuns = aliveOf(sh.kidId), exitCame = !!sh.settled;
        console.log(`  · READ (not judged), r11199 R2: the end asked of a shell that waits on its own child — the shell ${shellGone ? 'is gone' : 'still stands (the bound came first)'}; its child ${kidRuns ? 'RUNS ON' : 'is gone'} and holds the pipe; the stream's exit ${exitCame ? 'came' : 'has NOT come'}`);
        PI.signalIdentity(sh.kidId, 'SIGKILL');
        const r = (await factOr(sh.done)) ? await sh.done : null;
        console.log(`  · READ (not judged): the child ended by the suite, the pipe closed — only then the stream's exit (${r ? `exit ${r.code}, «${r.error}»` : 'still none: the bound came first'})`);
      }
    }
    // r11199 R4: THE LINK LOST BETWEEN THE END AND THE CLOSE — the end asked of a program that ignores SIGTERM, the link dropped inside
    // the grace; at the grace the program is ended and its close writes to a link that is gone (src/agentd/mux.js: a dead link writes
    // nothing and throws nothing): THE AGENT LIVES — the same process answers a new link — and the program is gone
    {
      const pidFile = path.join(rootOf(home), 'state', 'agentd.pid'), agentPid = Number(fs.readFileSync(pidFile, 'utf8').trim()), agentId = PI.identityOf(agentPid);
      const lost = streamOf("trap '' TERM; echo $$; exec sleep 600");
      if (!(await lost.started) || !agentId) notFormed('① R4 the link lost', 'the stream never said its pid, or the agent\'s pid was not read');
      else {
        lost.ac.abort();
        const answered = await factOr(lost.ended), ans = answered ? await lost.ended : null, inGrace = aliveOf(lost.id);
        dm.stop();   // the link dropped while the program still stands (inside the grace)
        const gone = await until(() => goneOf(lost.id));
        const dm2 = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
        devices.push(dm2);
        const c2 = await dm2.connect().catch((e) => ({ thrown: e && e.message }));
        let pidNow = 0; try { pidNow = Number(fs.readFileSync(pidFile, 'utf8').trim()); } catch { }
        ok(!!ans && ans.ended === true && inGrace && gone && !!c2 && !c2.thrown && pidNow === agentPid && aliveOf(agentId),
          `the link lost between the end and the close: the end answered, the link dropped inside the grace, the program ended at the grace (${gone ? 'gone' : 'still there'}) — THE AGENT LIVES: the same process (${pidNow === agentPid ? 'the same pid' : `pid ${pidNow}, was ${agentPid}`}) answers a new link`, JSON.stringify({ ans, inGrace, gone, c2: c2 && c2.thrown }));
        dm2.stop();
      }
    }
    dm.stop(); endDaemonsOf(rootOf(home));
  }

  console.log('② the laws of src/agentd/stream-end.js, each with its RED in a copy of the file (this suite\'s own children)');
  {
    const copyOf = (tag, anchor, to) => MC.load(SE_REL, anchored(SE_SRC, anchor, to, tag), tag.replace(/\W+/g, '-'));
    /** this suite's own child as the agent holds one ({ child, sink }), its stdout read as the agent reads it (a sink set = dropped) */
    const recOf = (script, { pause = false } = {}) => {
      const child = spawn('sh', ['-c', script], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(child);
      const rec = { child, sink: null, end: null, closedNow: false }; let firstR = null, closeR = null, exitR = null;
      rec.first = new Promise((r) => { firstR = r; }); rec.closed = new Promise((r) => { closeR = r; }); rec.exited = new Promise((r) => { exitR = r; });
      child.stdout.on('data', (d) => { if (rec.sink) { rec.sink(d); return; } firstR(); if (pause) child.stdout.pause(); });   // pause: the hub takes nothing more
      child.once('close', (code, signal) => { rec.end = { code, signal }; rec.closedNow = true; closeR(); });
      child.once('exit', () => exitR());
      return rec;
    };
    const standing = (rec) => rec.child.exitCode == null && rec.child.signalCode == null;
    const firstOf = async (...recs) => (await Promise.all(recs.map((r) => factOr(r.first, r.exited)))).every(Boolean);
    const one = (rec, chan = 1) => new Map([[chan, rec]]);

    // the exit of a program ended by a signal
    const t = SE.exitOf(null, 'SIGTERM'), k = SE.exitOf(null, 'SIGKILL'), z = SE.exitOf(0, null), n = SE.exitOf(3, null);
    const REL = copyOf('the release\'s exit', "  if (code == null && signal) return { code: 128 + (Number(signals[signal]) || 0), error: `the program was ended by ${signal}`, signal };\n", '');
    const r = REL.exitOf(null, 'SIGTERM');
    ok(t.code === 143 && /ended by SIGTERM/.test(String(t.error)) && t.signal === 'SIGTERM' && k.code === 137 && z.code === 0 && z.error === undefined && n.code === 3 && r.code === 0 && r.error === undefined,
      `a program ended by a signal is never a clean exit 0: SIGTERM ${t.code} «${t.error}», SIGKILL ${k.code}; a program's own exits stay (${z.code}, ${n.code}) — RED (the release's close, code ?? 0, in a copy): SIGTERM reads exit ${r.code} with no error`);

    // the polite end
    const NOTERM = copyOf('no SIGTERM', "  try { child.kill('SIGTERM'); } catch { }\n", '');
    const a = recOf('echo go; exec sleep 600'), ar = recOf('echo go; exec sleep 600');
    if (!(await firstOf(a, ar))) notFormed('② the polite end', 'a child never wrote its first line');
    else {
      const ea = SE.endStream(one(a), 1, { graceMs: WAIT_MS }); NOTERM.endStream(one(ar), 1, { graceMs: WAIT_MS });
      const closed = await factOr(a.closed);
      ok(ea.ended === true && closed && a.end.signal === 'SIGTERM' && standing(ar),
        `the end asks politely first: SIGTERM, the program closed at once (${closed ? a.end.signal : 'the bound came first'}) — RED (no SIGTERM, in a copy): the program stands after it`);
      ar.child.kill('SIGKILL');
    }

    // the hard end, past the grace
    const NOKILL = copyOf('no SIGKILL', "  const hard = setTimeout(() => { try { child.kill('SIGKILL'); } catch { } }, graceMs);\n  if (hard.unref) hard.unref();\n  child.once('close', () => clearTimeout(hard));\n", '');
    const b = recOf("trap '' TERM; echo go; exec sleep 600"), br = recOf("trap '' TERM; echo go; exec sleep 600");
    if (!(await firstOf(b, br))) notFormed('② the hard end', 'a child never wrote its first line');
    else {
      SE.endStream(one(b), 1, { graceMs: 200 }); NOKILL.endStream(one(br), 1, { graceMs: 200 });
      const closed = await factOr(b.closed);
      ok(closed && b.end.signal === 'SIGKILL' && standing(br),
        `a program that ignores SIGTERM is ended at the grace (${closed ? b.end.signal : 'the bound came first'}) — RED (no SIGKILL, in a copy): it stands after the grace`);
      br.child.kill('SIGKILL');
    }

    // the drain: a program that WRITES ON ITS WAY OUT (its SIGTERM trap says its last 1 MiB) is never held at a pipe the hub stopped
    // taking (paused). (Node itself drains a child's pipes once the child EXITS, so a program that dies at once closes either way;
    // the drain is for the one that must write before it can exit.)
    const NODRAIN = copyOf('no drain', "  try { child.stdout.resume(); } catch { }\n", '');
    const LAST = "trap 'head -c 1048576 /dev/zero; exit 0' TERM; echo go; while :; do sleep 0.05; done";
    const c = recOf(LAST, { pause: true }), cr = recOf(LAST, { pause: true });
    if (!(await firstOf(c, cr))) notFormed('② the drain', 'a child never wrote its first line');
    else {
      SE.endStream(one(c), 1, { graceMs: WAIT_MS }); NODRAIN.endStream(one(cr), 1, { graceMs: WAIT_MS });
      const closed = await factOr(c.closed), redHeld = closed && standing(cr) && cr.child.stdout.isPaused();   // read once the drained one ended
      ok(closed && c.end.code === 0 && c.end.signal === null && redHeld,
        `a program that writes on its way out is never held at a paused pipe: drained from the end on, it said its last 1 MiB and ended by itself (${closed ? `exit ${c.end.code}` : 'the bound came first'}) — RED (no drain, in a copy): its last words blocked on the paused pipe, it stands`);
      try { cr.child.stdout.destroy(); } catch { }   // its writer meets a closed pipe and ends; the shell's trap then ends it
      await factOr(cr.closed);
    }

    // the named channel only
    const FIRST = copyOf('the first stream', '  const rec = chans && chans.get(chan);\n', '  const rec = chans && (chans.get(chan) || [...chans.values()][0]);\n');
    const d1 = recOf('echo go; exec sleep 600'), d2 = recOf('echo go; exec sleep 600'), e1 = recOf('echo go; exec sleep 600'), e2 = recOf('echo go; exec sleep 600');
    if (!(await firstOf(d1, d2, e1, e2))) notFormed('② the named channel', 'a child never wrote its first line');
    else {
      const D = new Map([[3, d1], [4, d2]]);
      const none = SE.endStream(D, 9), noneLeft = standing(d1) && standing(d2);   // read at once: nothing was signalled
      const first = SE.endStream(D, 3), again = SE.endStream(D, 3);
      const closed = await factOr(d1.closed);
      const red = FIRST.endStream(new Map([[3, e1], [4, e2]]), 9), redClosed = await factOr(e1.closed);
      ok(none.ended === false && none.why === 'no-stream' && noneLeft
        && first.ended === true && again.ended === false && again.why === 'already-ending' && closed && standing(d2)
        && red.ended === true && redClosed,
        `only the named channel's stream is ended: a channel with no stream («${none.why}») ends nothing; a second end of one already ending says «${again.why}»; the stream beside it runs on — RED (the first stream found, in a copy): a channel with no stream ended another (${redClosed ? 'closed' : 'standing'})`);
      for (const x of [d2, e2]) x.child.kill('SIGKILL');
    }
  }

  console.log('③ the client against a stand-in agent: asked only of an agent stating the word, only on the stream\'s own link');
  {
    const CL_GATE = MC.load(CL_REL, anchored(CL_SRC, "      if (!conn.info?.capabilities?.includes?.('run-stream-end')) return told({ ended: false, why: 'not-asked' });\n", '', 'the capability gate'), 'client-gate');
    const CL_LINK = MC.load(CL_REL, anchored(CL_SRC, "    if (on && this._conn !== on) return Promise.reject(Object.assign(new Error(`${payload.op}: the link it belongs to is gone — not sent`), { code: 'link-gone', op: payload.op }));\n", '', 'the link check'), 'client-link');
    let seq = 0;
    const standIn = (DM, caps, { holdStart = false, holdHello = false, actGate = null } = {}) => {
      const hub = new EventEmitter(), dev = new EventEmitter();
      hub.write = (d) => { const b = Buffer.from(d); setImmediate(() => dev.emit('data', b)); return true; }; hub.destroy = () => { };
      dev.write = (d) => { const b = Buffer.from(d); setImmediate(() => hub.emit('data', b)); return true; }; dev.destroy = () => { };
      const seen = []; let startR = null, endR = null, releaseR = null, helloR = null;
      const sawStart = new Promise((r) => { startR = r; }), sawEnd = new Promise((r) => { endR = r; }), released = new Promise((r) => { releaseR = r; }), sawHello = new Promise((r) => { helloR = r; });
      const devMux = new MX.Mux(dev, { heartbeat: false, onControl: (m) => {
        seen.push(m.op);
        if (m.op === 'hello') { helloR(); const ack = () => devMux.control({ op: 'hello-ack', protoVersion: MX.PROTO_VERSION, daemonVersion: VERSION, platform: 'linux', capabilities: caps }); if (holdHello) released.then(ack); else ack(); return; }
        if (m.op === 'run-stream') { startR(m); const ack = () => { seen.push('(the start answered)'); devMux.control({ op: 'stream-start', id: m.id, chan: m.chan, pid: 4242 }); }; if (holdStart) released.then(ack); else ack(); return; }
        if (m.op === 'run-stream-end') { endR(m); devMux.control({ op: 'run-stream-end-result', id: m.id, ended: true }); devMux.control({ op: 'stream-exit', chan: m.chan, code: 143, error: 'the program was ended by SIGTERM', signal: 'SIGTERM', sent: 0 }); }
      } });
      const dataDir = path.join(home, `stand-in-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
      const dm = new DM({ dataDir, bundlePath: path.join(home, 'none.js'), version: VERSION, transport: { kind: 'stream', hostToken: () => 'vsht_ok', getStream: () => hub }, log: () => { }, machine: 'box-1', ...(actGate ? { actGate } : {}) });
      devices.push(dm);
      const exitOn = (chan) => devMux.control({ op: 'stream-exit', chan, code: 0, sent: 0 });
      return { dm, seen, sawStart, sawEnd, sawHello, release: () => releaseR(), exitOn };
    };
    const ended = async (S, { abortAt = 'started' } = {}) => {
      const ac = new AbortController(); let endR = null; const endP = new Promise((r) => { endR = r; });
      const p = S.dm.runStream('sh', ['-c', ':'], { by: 'system:test', signal: ac.signal, onEnd: (x) => endR(x) }).catch((e) => ({ thrown: e && e.message }));
      const started = await factOr(S.sawStart, p);
      if (!started) return { formed: false };
      const chan = (await S.sawStart).chan;
      if (abortAt === 'started') ac.abort();
      return { formed: true, ac, p, endP, chan };
    };

    // with the word: asked, on its channel
    const S = standIn(DeviceManager, ['run-stream-end']), x = await ended(S);
    if (!x.formed) notFormed('③ the end asked', 'the stand-in never saw the stream start');
    else {
      const asked = await factOr(S.sawEnd), r = await x.p, ans = (await factOr(x.endP)) ? await x.endP : null;
      ok(asked && (await S.sawEnd).chan === x.chan && !!ans && ans.ended === true && r.code === 143 && r.signal === 'SIGTERM',
        `an agent that states the word is asked the end of THAT channel (${x.chan}): its answer «ended» reaches the caller, the stream settles with the signal named (${r.signal})`, JSON.stringify({ r, ans }));
    }
    // an older agent: never asked — RED (the gate cut, in a copy): asked
    const O = standIn(DeviceManager, []), y = await ended(O), OR = standIn(CL_GATE.DeviceManager, []), yr = await ended(OR);
    if (!y.formed || !yr.formed) notFormed('③ an older agent', 'the stand-in never saw the stream start');
    else {
      const ans = (await factOr(y.endP)) ? await y.endP : null, redAsked = await factOr(OR.sawEnd);
      ok(!!ans && ans.ended === false && ans.why === 'not-asked' && !O.seen.includes('run-stream-end') && redAsked,
        `an agent without the word is never asked (an unknown op HANGS): the caller hears «${ans && ans.why}» — RED (the capability gate cut, in a copy): the older agent is asked`, JSON.stringify(O.seen));
      O.exitOn(y.chan); await y.p; await yr.p;
    }
    // an end that came while the stream was opening: asked once it opened
    const H = standIn(DeviceManager, ['run-stream-end'], { holdStart: true }), h = await ended(H);
    if (!h.formed) notFormed('③ the end while opening', 'the stand-in never saw the stream start');
    else {
      const before = H.seen.slice(); H.release();
      const asked = await factOr(H.sawEnd); await h.p;
      const at = H.seen.indexOf('(the start answered)'), endAt = H.seen.indexOf('run-stream-end');
      ok(asked && !before.includes('run-stream-end') && at >= 0 && endAt > at,
        `an end that came while the stream was being opened is asked once it opened — never before its start was answered (${H.seen.join(' → ')})`);
    }
    // an end before anything opened: nothing is opened
    const B = standIn(DeviceManager, ['run-stream-end']); await B.dm.connect();
    const pre = new AbortController(); pre.abort();
    let refused = null; try { await B.dm.runStream('sh', ['-c', ':'], { by: 'system:test', signal: pre.signal }); } catch (e) { refused = e; }
    ok(!!refused && refused.code === 'aborted' && !B.seen.includes('run-stream'), `an end before anything opened opens nothing: «${refused && refused.message}»`);
    // r11199 R1: AN END WHILE THE STREAM WAITS TO OPEN — inside the owner's ask (runStream), inside the connect (the usage scan's
    // road: _streamOp itself) — OPENS NOTHING. RED (this unit's first draft, in a copy: the end read once at the first line, its
    // listener added after both waits): the stream opens and nobody ends it
    const R1_LINE = "    if (signal && signal.aborted) { if (line) this._act(req, { ok: false, code: 'aborted', ms: Date.now() - t0, ...askFacts(asked) }); throw Object.assign(new Error(`${req.op}: ended before it was opened — nothing was opened`), { code: 'aborted', op: req.op }); }\n";
    const CL_ONCE = MC.load(CL_REL, anchored(CL_SRC, R1_LINE, '', 'the end read again before the open'), 'client-once');
    const waitOpen = async (DM, how) => {
      let gateR = null, askedR = null; const gateP = new Promise((r) => { gateR = r; }), askedP = new Promise((r) => { askedR = r; });
      const S = standIn(DM, ['run-stream-end'], how === 'ask' ? { actGate: { check: () => { askedR(); return gateP; } } } : { holdHello: true });
      const ac = new AbortController();
      const p = (how === 'ask' ? S.dm.runStream('sh', ['-c', ':'], { by: 'system:test', signal: ac.signal }) : S.dm._streamOp({ op: 'run-stream', cmd: 'sh', args: ['-c', ':'], by: 'system:test' }, { signal: ac.signal })).then((r) => ({ r }), (e) => ({ e }));
      if (!(await factOr(how === 'ask' ? askedP : S.sawHello, p))) return { formed: false };
      ac.abort(); if (how === 'ask') gateR({ ok: true }); else S.release();
      const opened = await factOr(S.sawStart, p);
      if (opened) { S.exitOn((await S.sawStart).chan); }
      const out = await p;
      return { formed: true, opened, out, seen: S.seen };
    };
    for (const how of ['ask', 'connect']) {
      const w = await waitOpen(DeviceManager, how), wr = await waitOpen(CL_ONCE.DeviceManager, how);
      if (!w.formed || !wr.formed) { notFormed(`③ an end inside the ${how}`, `the ${how === 'ask' ? 'owner\'s ask' : 'connect'} was never held`); continue; }
      ok(!w.opened && !!w.out.e && w.out.e.code === 'aborted' && !w.seen.includes('run-stream') && wr.opened && !wr.seen.includes('run-stream-end'),
        `an end that comes inside the ${how === 'ask' ? 'owner\'s ask' : 'connect'} opens nothing: «${w.out.e && w.out.e.message}» — RED (the end read once at the first line, in a copy): the stream opened and nobody ended it`, JSON.stringify({ seen: w.seen, red: wr.seen }));
    }
    // the stream's own link only — RED (the link check cut, in a copy): sent on the newer link
    const linkOf = (sent) => ({ nextId: 1, nextChan: 2, pending: new Map(), sessions: new Map(), info: { capabilities: ['run-stream-end'] }, mux: { control: (m) => { sent.push(m.op); } } });
    const sendOn = async (DM) => {
      const sentA = [], sentB = [], A = linkOf(sentA), Bl = linkOf(sentB);
      const d = new DM({ dataDir: path.join(home, `link-${++seq}`), bundlePath: path.join(home, 'none.js'), version: VERSION, transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null }, log: () => { } });
      d._conn = Bl;   // the link of the stream (A) is gone; a newer one (B) stands
      let e = null; try { await d._request({ op: 'run-stream-end', chan: 2, timeoutMs: 1 }, { audit: false, on: A }); } catch (err) { e = err; }
      return { e, sentA, sentB };
    };
    const L = await sendOn(DeviceManager), LR = await sendOn(CL_LINK.DeviceManager);
    ok(!!L.e && L.e.code === 'link-gone' && L.sentA.length === 0 && L.sentB.length === 0 && LR.sentB.includes('run-stream-end'),
      `an end is sent on the stream's own link only — that link gone, it is refused «${L.e && L.e.code}» and the newer link is never asked (a channel number there names another stream) — RED (the link check cut, in a copy): sent on the newer link`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
report();
