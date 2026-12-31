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
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));   // B-a2fc slice C (主开发 r12020 A1): the end on all three signals — each exits, the exit hook above ends the agent
const aliveOf = (id) => !!id && PI.aliveIdentity(id) === true;
const goneOf = (id) => !!id && PI.aliveIdentity(id) === false;

try {
  console.log('① a REAL agent (data/bin/vibespace-agentd.js): the hub ends one run-stream it started');
  {
    process.env.HOME = home; process.env.VIBESPACE_AGENTD_ROOT = rootOf(home);
    const dataDir = path.join(home, 'hub-data'); fs.mkdirSync(dataDir, { recursive: true });
    const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
    devices.push(dm);
    // r10878 (3) P6: THE AGENT THIS SUITE RUNS IS BUILT FROM ITS OWN TREE — the bundle holds this tree's own end and its exit of a signal
    const bundleText = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-agentd.js'), 'utf8');
    // what the bundle must hold is READ FROM THIS TREE's sources: the end module's own answers by name and its signal exit's words, the
    // agent's answer op — none of them written here
    const needles = [...SE_SRC.matchAll(/why: '([a-z-]+)'/g)].map((m) => m[1]).concat((/error: `([^`$]+)\$\{/.exec(SE_SRC) || [])[1] || [])
      .concat([...readRel('src/agentd/agentd.js').matchAll(/op: '(run-stream-end-result)'/g)].map((m) => m[1]).slice(0, 1));
    const inBundle = (txt, n) => txt.includes(`"${n}"`) || txt.includes(`'${n}'`) || txt.includes('`' + n);
    const freshOf = (txt) => needles.length === 4 && needles.every((n) => inBundle(txt, n));
    const cutOne = (txt, n) => txt.split(`"${n}"`).join('').split(`'${n}'`).join('');
    ok(freshOf(bundleText) && !freshOf(cutOne(bundleText, needles[1] || '')), `the agent this suite runs is built from its own tree: its bundle holds what this tree's sources say (${needles.join(' · ')}) — RED (one of them cut from its text): read as not this tree's`, JSON.stringify(needles));
    // r10878 (3) P6: THE HELLO's CAPABILITY LIST, WHOLE, pinned in a FAST suite (the word's place before cli-level; test-desktop-remote keeps its own)
    const CAPS_WHOLE = ["probe", "transcript-op", "transcript-picture", "pipe-detach", "pipe-attach-end", "device-key", "hub-key", "answer-bounds", "producer-bounds", "probe-sandbox", "kill-result", "usage-scan", "usage-scan-hub-cursor", "discovery-claims", "discovery-pid-start", "place-secret", "quota-refresh", "quota-refresh-bearer-law", "settings-reveal", "usage-events", "pool-orders", "sysinfo", "dir-collect", "design-fs", "session-events", "proc-list", "left-behind", "left-behind-end", "settings-merge", "peer-post", "opencode-serve", "opencode-serve-word", "browser-serve", "browser-builds", "browser-remove", "browser-end-daemon", "browser-stop-facts", "browser-owner", "desktop-serve", "picture-file", "window-track", "window-pin", "dial-status", "run-shell", "app-install", "fs-portable", "fs-write-stream", "read-range-counted", "desktop-apps-list", "display-facts", "remoteapp-facts", "codex-own-thread" /* B-7e2d (主开发 r14696 / r14710) */, "run-stream-end", "claude-own-conversation" /* row B-8656 */, "claude-terminals-say" /* row B-1c52 */, "locale-facts" /* row B-1c15 */, "socks-reach" /* row B-1c15 */, "codex-front" /* row B-9a0f */, "probe-programs" /* row B-6631 */, "program-act" /* row B-6631 */, "cli-level", "dtach-fact" /* B-fb3d (主开发 r15441 3) */, "transcript-folds", "gap-snap", "gap-results", "gap-parts" /* 主开发 r16099 */, "read-once" /* 主开发 r16307 */, "peer-state", "folder-secret", "input-lost" /* B-4f35 */, "peer-post-wait", "sent-rows", "stream-offer", "input-events", "stream-facts", "stream-screen", "stream-mac", "stream-window", "stream-windows", "settings-open", "desktop-grab", "desktop-input", "stream-mic", "stream-audio"];
    const capsSrc = (() => { const t = readRel('src/agentd/agentd.js'), line = t.split('\n').find((l) => l.includes("capabilities: ['probe'")) || ''; const m = /capabilities: \[(.*?)\]/.exec(line.replace(/\/\*.*?\*\//g, '')); return m ? [...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]) : []; })();
    ok(JSON.stringify(capsSrc) === JSON.stringify(CAPS_WHOLE), `the hello's capability list stands WHOLE as pinned (${capsSrc.length} words, run-stream-end at ${capsSrc.indexOf('run-stream-end') + 1}, just before cli-level)`, JSON.stringify(capsSrc));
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
    // r10878 (3) THE ZIP IS THE HANDLE's OWN PROCESS: the paired machine's zip command AS src/remote-fs.js builds it, run by this real agent
    // (its pid said first) — the process the agent holds IS the archiver (`exec`), so the end reaches it: its exit is its own answer to the
    // polite signal (inside the grace: past it the agent sends SIGKILL), the process gone, nothing the stream started left running. READ AND SAID, not
    // judged: the release's form (no `exec`) on THIS machine's sh — a shell that execs the last command itself (dash) hands the archiver
    // too; another sh keeps the shell as the handle and the archiver its child: the `exec` makes it hold on every sh
    {
      const RFS_REL = 'src/remote-fs.js', RFS_SRC = readRel(RFS_REL), { RemoteFs } = require(path.join(REPO, RFS_REL));
      const NoExec = MC.load(RFS_REL, anchored(RFS_SRC, "['-c', `cd ${shq(parent)} && exec zip -r -nw - ${shq('./' + base)}`]", "['-c', `cd ${shq(parent)} && zip -r -nw - ${shq('./' + base)}`]", 'the zip not exec\'d'), 'zip-no-exec').RemoteFs;
      const ZD = path.join(home, 'zip src'); fs.mkdirSync(path.join(ZD, 'x'), { recursive: true }); fs.writeFileSync(path.join(ZD, 'x', 'noise.bin'), require('node:crypto').randomBytes(4 * 1048576));
      const commandOf = async (Cls) => {   // the road's own command, caught at its runStream
        let args = null;
        const cap = { runStream: async (cmd, a) => { args = a; return { code: 0 }; }, status: () => ({ info: { platform: 'linux', capabilities: [] } }) };
        const rf = new Cls({ get: (id) => ({ id, name: 'box', transport: 'dial' }), dataPlaneOn: () => false, deviceBounded: async () => cap });
        const res = Object.assign(new EventEmitter(), { headersSent: false, destroyed: false, setHeader() { }, removeHeader() { }, status() { return res; }, json() { return res; }, write() { return true; }, end() { }, destroy() { } });
        rf.downloadZipTo('m1', path.join(ZD, 'x'), res);
        return (await until(() => !!args)) ? args[1] : '';
      };
      const handleOf = async (script) => {
        if (!script) return { formed: false, why: 'the road\'s command was not caught' };
        const ac = new AbortController(); let text = '', past = 0, pidR = null, endR = null, gone = false;
        const pidP = new Promise((r) => { pidR = r; }), endP = new Promise((r) => { endR = r; }), holds = [];
        // the pid's line taken; from the archiver's first bytes on, every piece HELD (the agent's window fills and the archiver waits on its
        // output) — until the end: then every piece is taken at once, as the download's own take does once its reply has closed
        const hold = () => (gone ? true : new Promise((r) => holds.push(r)));
        const take = (b) => { if (gone) return true; if (!text.includes('\n')) { text += b.toString('latin1'); if (!text.includes('\n')) return true; past += text.length - text.indexOf('\n') - 1; pidR(Number(text.split('\n')[0])); return past > 0 ? hold() : true; } past += b.length; return hold(); };
        const done = dm.runStream('sh', ['-c', `echo $$; ${script}`], { by: 'system:test', signal: ac.signal, onEnd: (a) => endR(a), paced: { take, silenceMs: 30000, takerMs: 30000 } }).catch((e) => ({ thrown: e && e.message }));
        if (!(await factOr(pidP, done))) return { formed: false, why: 'the stream never said its pid' };
        const pid = await pidP, id = PI.identityOf(pid); if (id) held.push(id);
        if (!id || !(await until(() => past > 0))) return { formed: false, why: 'the archiver\'s first bytes never came' };   // any exec was made before them
        let comm = null; try { comm = fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { }
        ac.abort(); gone = true; for (const r of holds.splice(0)) r();   // the reply closed
        const r = (await factOr(done)) ? await done : null, ans = (await factOr(endP)) ? await endP : null, ended = await until(() => goneOf(id));
        return comm !== null ? { formed: true, comm, r, ans, gone: ended } : { formed: false, why: 'its process name could not be read (/proc)' };
      };
      const z = await handleOf(await commandOf(RemoteFs));
      if (!z.formed) notFormed('① the zip as the handle', z.why);
      // its exit is the ARCHIVER's own answer to the polite signal — zip ends itself on SIGTERM with its 9 («interrupted»); a program with no
      // handler would say 143 — inside the grace: never the grace's SIGKILL (137); and the stream settled at that exit (no bound reached)
      else ok(z.comm === 'zip' && !!z.r && !z.r.thrown && !z.r.untaken && !z.r.silent && z.r.signal !== 'SIGKILL' && (z.r.code === 9 || (z.r.code === 143 && z.r.signal === 'SIGTERM')) && !!z.ans && z.ans.ended === true && z.gone,
        `the paired machine's zip command, run by a real agent: the process it holds IS the archiver («${z.comm}»), its end answered «ended», its exit the archiver's own answer to the polite signal inside the grace (exit ${z.r && z.r.code}${z.r && z.r.signal ? ', ' + z.r.signal : ''}), the process gone — nothing the stream started runs on`, JSON.stringify(z));
      const zr = await handleOf(await commandOf(NoExec));
      console.log(`  · READ (not judged): the release's form (no exec) on this machine's sh — the process the agent holds is «${zr.formed ? zr.comm : 'not read: ' + zr.why}»${zr.formed && zr.comm === 'zip' ? ' (this sh execs the last command itself; another sh keeps the shell)' : ''}; its end: ${zr.r ? `exit ${zr.r.code}, ${zr.r.signal}` : 'none read'}`);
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
    const NOW_EXIT = "  if (code == null && signal) { const n = Number(signals[signal]) || 0; return { code: n > 0 ? 128 + n : 1, error: `the program was ended by ${signal}${n > 0 ? '' : ' (a signal this platform does not number)'}`, signal }; }\n";
    const REL = copyOf('the release\'s exit', NOW_EXIT, '');
    const r = REL.exitOf(null, 'SIGTERM');
    ok(t.code === 143 && /ended by SIGTERM/.test(String(t.error)) && t.signal === 'SIGTERM' && k.code === 137 && z.code === 0 && z.error === undefined && n.code === 3 && r.code === 0 && r.error === undefined,
      `a program ended by a signal is never a clean exit 0: SIGTERM ${t.code} «${t.error}», SIGKILL ${k.code}; a program's own exits stay (${z.code}, ${n.code}) — RED (the release's close, code ?? 0, in a copy): SIGTERM reads exit ${r.code} with no error`);
    // r13949 (round 310 point 4): a signal this platform's table does not number answers 1 (a failure) and says so — never a bare 128
    // («signal 0»); a numbered one keeps 128 + n. RED: a copy with the 128 floor (the release before the cure)
    const u = SE.exitOf(null, 'SIGFAKE', { SIGTERM: 15 }), u15 = SE.exitOf(null, 'SIGTERM', { SIGTERM: 15 });
    const FLOOR = copyOf('the 128 floor', NOW_EXIT, "  if (code == null && signal) return { code: 128 + (Number(signals[signal]) || 0), error: `the program was ended by ${signal}`, signal };\n");   // stale-pins: kept — the 128 floor put back in a copy (this leg's red), on purpose
    const uf = FLOOR.exitOf(null, 'SIGFAKE', { SIGTERM: 15 });
    ok(u.code === 1 && /ended by SIGFAKE/.test(String(u.error)) && /does not number/.test(String(u.error)) && u.signal === 'SIGFAKE' && u15.code === 143 && uf.code === 128,
      `a signal the platform's table does not number: exit ${u.code} «${u.error}» (a numbered one keeps 128 + n: ${u15.code}) — RED (the 128 floor, in a copy): exit ${uf.code}`);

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
    const CL_LINK = MC.load(CL_REL, anchored(anchored(CL_SRC, "    if (on && this._conn !== on) return Promise.reject(Object.assign(new Error(`${payload.op}: the link it belongs to is gone — not sent`), { code: 'link-gone', op: payload.op }));\n", '', 'the link check'),
      "    if (on && conn !== on) return Promise.reject(Object.assign(new Error(`${payload.op}: its link changed while it waited — not sent`), { code: 'link-gone', op: payload.op }));", '', 'the link check after the connect (r10878 (3) P4)'), 'client-link');   // the release: neither check
    let seq = 0;
    const standIn = (DM, caps, { holdStart = false, holdHello = false, actGate = null, startError = false, exitFirst = false, script = null, dropOnEnd = false } = {}) => {
      const hub = new EventEmitter(), dev = new EventEmitter();
      hub.write = (d) => { const b = Buffer.from(d); setImmediate(() => dev.emit('data', b)); return true; }; hub.destroy = () => { };
      dev.write = (d) => { const b = Buffer.from(d); setImmediate(() => hub.emit('data', b)); return true; }; dev.destroy = () => { };
      const seen = []; let startR = null, endR = null, releaseR = null, helloR = null;
      const sawStart = new Promise((r) => { startR = r; }), sawEnd = new Promise((r) => { endR = r; }), released = new Promise((r) => { releaseR = r; }), sawHello = new Promise((r) => { helloR = r; });
      const devMux = new MX.Mux(dev, { heartbeat: false, onControl: (m) => {
        seen.push(m.op);
        if (m.op === 'hello') { helloR(); const ack = () => devMux.control({ op: 'hello-ack', protoVersion: MX.PROTO_VERSION, daemonVersion: VERSION, platform: 'linux', capabilities: caps }); if (holdHello) released.then(ack); else ack(); return; }
        if (m.op === 'run-stream') {
          startR(m);
          const ack = () => { seen.push('(the start answered)'); devMux.control(startError ? { op: 'stream-start', id: m.id, chan: m.chan, error: 'the program could not be started' } : { op: 'stream-start', id: m.id, chan: m.chan, pid: 4242 }); if (script) script(m, devMux); };
          if (exitFirst) devMux.control({ op: 'stream-exit', chan: m.chan, code: 0, sent: 0 });   // an exit that comes before the start is answered
          if (holdStart) released.then(ack); else ack();
          return;
        }
        if (m.op === 'run-stream-end' && dropOnEnd) { endR(m); setImmediate(() => hub.emit('close')); return; }   // r11638 Z1: the link drops before the end is answered
        if (m.op === 'run-stream-end') { endR(m); devMux.control({ op: 'run-stream-end-result', id: m.id, ended: true }); devMux.control({ op: 'stream-exit', chan: m.chan, code: 143, error: 'the program was ended by SIGTERM', signal: 'SIGTERM', sent: 0 }); }
      } });
      const dataDir = path.join(home, `stand-in-${++seq}`); fs.mkdirSync(dataDir, { recursive: true });
      const dm = new DM({ dataDir, bundlePath: path.join(home, 'none.js'), version: VERSION, transport: { kind: 'stream', hostToken: () => 'vsht_ok', getStream: () => hub }, log: () => { }, machine: 'box-1', ...(actGate ? { actGate } : {}) });
      devices.push(dm);
      const exitOn = (chan) => devMux.control({ op: 'stream-exit', chan, code: 0, sent: 0 });
      return { dm, seen, sawStart, sawEnd, sawHello, release: () => releaseR(), exitOn, devMux, hub };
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
      `an end is sent on the stream's own link only — that link gone, it is refused «${L.e && L.e.code}» and the newer link is never asked (a channel number there names another stream) — RED (both link checks cut, the release's, in a copy): sent on the newer link`);
    // ── r10878 (3) — 主开发 r11240 P3 P4 P5 P6, r11443: the end's wire, its link after the connect, its one answer, the one rule ──
    const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
    // «NEVER ASKED» READ ON A FACT: a mark written on the link after every ask the hub could have made (the turns let any pending send
    // reach the wire) — the link keeps its order, so once the stand-in saw the mark it saw every ask before it
    let marks = 0;
    const drained = async (S) => { await turns(); const tag = `mark-${++marks}`; S.dm._conn.mux.control({ op: tag }); return until(() => S.seen.includes(tag)); };
    const cl = (anchor, to, tag) => MC.load(CL_REL, anchored(CL_SRC, anchor, to, tag), tag.replace(/\W+/g, '-')).DeviceManager;
    const ACK_LINE = '    acked = true; if (signal && wantedNow() && !endAsked) { endAsked = true; askEnd(); }';
    const OPEN_TIMEOUT = "if (signal && !endAsked && e && e.code === 'request-timeout') { endAsked = true; askEnd(); } else ", OPEN_REFUSED = "if (signal && wantedNow() && !endAsked) { endAsked = true; told({ ended: false, why: 'not-opened' }); }";
    const P3_RED = cl("      this._request({ op: 'run-stream-end', chan }, { audit: false, on: conn, bound: END_ANSWER_MS })\n", "      this._request({ op: 'run-stream-end', chan, timeoutMs: END_ANSWER_MS }, { audit: false, on: conn })\n", 'P3 the bound on the wire');
    const P4_RED = cl("    if (on && conn !== on) return Promise.reject(Object.assign(new Error(`${payload.op}: its link changed while it waited — not sent`), { code: 'link-gone', op: payload.op }));", '', 'P4 the test after the connect');
    const REFUSED_RED = cl(OPEN_TIMEOUT + OPEN_REFUSED, OPEN_TIMEOUT.replace(/ else $/, ''), 'P5 a refused open tells nothing');
    const LATE_RED = cl(OPEN_TIMEOUT + OPEN_REFUSED, OPEN_REFUSED, 'P5 a timed-out open is told not-opened');
    const UNWANTED_RED = cl(OPEN_TIMEOUT, "if (signal && wantedNow() && !endAsked && e && e.code === 'request-timeout') { endAsked = true; askEnd(); } else ", 'Z4 a timed-out open asks only a wanted end');
    const LINKLOST_RED = cl("m.linkLost ? { code: 'link_lost' } : {}, ", '', 'Z1 the lost link without its code');   // replyError: the reply shape's linkLost read as its code
    const RULE_RED = cl(ACK_LINE, '    acked = true; if (endWanted && !endAsked) { endAsked = true; askEnd(); }', 'r11443 the ack exit reads endWanted alone');
    const DEFER_RED = cl(ACK_LINE, '    acked = true;', 'P6 the deferred end never asked');
    const BOUND_RED = cl('    const atBound = (extra) => { if (signal && !endAsked) { endWanted = true; if (acked) endIt(); } settle(extra); };', '    const atBound = (extra) => settle(extra);', 'the bound asks no end');
    const N2_RED = cl("      if (typeof exitMsg.sent !== 'number' && paced) {   // r10878 (3) N2: NO count at its exit — clean only once nothing is held and nothing more came for a quiet spell\n        clearTimeout(stall); if (held > 0) return;\n        clearTimeout(clock);   // the exit said: the quiet spell is the one clock now (the silence's own, as long or shorter, would win the race)\n        stall = setTimeout(() => settle({ uncounted: true }), Math.min(UNCOUNTED_QUIET_MS, paced.silenceMs)); return;\n      }\n", '', 'N2 the quiet spell cut');
    const CLOCK_RED = cl("        clearTimeout(clock);   // the exit said: the quiet spell is the one clock now (the silence's own, as long or shorter, would win the race)\n", '', 'N2 the silence clock left running');
    const EXITS_RED = cl("    catch (e) { settled = true; clearTimeout(deadline); clearTimeout(clock); conn.sessions.delete(chan); if (signal) signal.removeEventListener('abort', onAbort);", "    catch (e) { settled = true; clearTimeout(deadline); clearTimeout(clock); conn.sessions.delete(chan);", 'P6 a failed open keeps its listener');
    const runOf = async (S, { paced = null, timeoutMs, viaOp = false, waitMs = 0, abortAt = 'started', spy = null } = {}) => {
      const ac = new AbortController(); let endR = null, told = null; const endP = new Promise((r) => { endR = r; });
      if (spy) spy(ac.signal);
      const opts = { signal: ac.signal, onEnd: (x) => { told = x; endR(x); }, ...(paced ? { paced } : {}), ...(timeoutMs ? { timeoutMs } : {}) };
      const p = (viaOp ? S.dm._streamOp({ op: 'run-stream', cmd: 'sh', args: ['-c', ':'], by: 'system:test', ...(waitMs ? { waitMs } : {}) }, opts) : S.dm.runStream('sh', ['-c', ':'], { by: 'system:test', ...opts })).then((r) => ({ r }), (e) => ({ e }));
      const started = await factOr(S.sawStart, p);
      if (!started) return { formed: false };
      const chan = (await S.sawStart).chan;
      if (abortAt === 'started') ac.abort();
      return { formed: true, ac, p, endP, chan, told: () => told };
    };
    // P3: the end's payload is op and chan (the hub's bound stays the hub's) — RED (the bound on the wire, a copy)
    {
      const S = standIn(DeviceManager, ['run-stream-end']), x = await runOf(S), R = standIn(P3_RED, ['run-stream-end']), xr = await runOf(R);
      if (!x.formed || !xr.formed) notFormed('③ P3 the end\'s wire', 'the stand-in never saw the stream start');
      else {
        const asked = await factOr(S.sawEnd), redAsked = await factOr(R.sawEnd);
        const keys = asked ? Object.keys(await S.sawEnd).sort().join(',') : '', redKeys = redAsked ? Object.keys(await R.sawEnd).sort().join(',') : '';
        ok(keys === 'chan,id,op' && /timeoutMs/.test(redKeys), `P3: the end travels as op and chan only (${keys}); its answer waits on the hub's own bound — RED (the bound on the wire, a copy): ${redKeys}`);
        await x.p; await xr.p;
      }
    }
    // P4: the link test made again after the connect — RED (that line cut, a copy): sent on the link the connect handed
    {
      const sendSwap = async (DM) => {
        const sentA = [], sentB = [], A = linkOf(sentA), Bl = linkOf(sentB);
        const d = new DM({ dataDir: path.join(home, `swap-${++seq}`), bundlePath: path.join(home, 'none.js'), version: VERSION, transport: { kind: 'stream', hostToken: () => 'x', getStream: () => null }, log: () => { } });
        d._conn = A; d.connect = async () => { d._conn = Bl; return Bl; };   // the stream's link (A) stands at the first look; the connect hands a newer one (B)
        let e = null; try { await d._request({ op: 'run-stream-end', chan: 2 }, { audit: false, on: A, bound: 1 }); } catch (err) { e = err; }
        return { e, sentA, sentB };
      };
      const L4 = await sendSwap(DeviceManager), L4R = await sendSwap(P4_RED);
      ok(!!L4.e && L4.e.code === 'link-gone' && L4.sentA.length === 0 && L4.sentB.length === 0 && L4R.sentB.includes('run-stream-end'),
        `P4: a link that changed while the request waited is caught AFTER the connect too (${L4.e && L4.e.code}; nothing sent on either) — RED (that test cut, a copy): sent on the newer link`);
    }
    // r11638 Z1: THE LINK LOST WHILE THE END's ANSWER WAS AWAITED is said as itself («link_lost»: whether it was ended is not known) — the
    // word is the CODE the client's replyError gives a reply whose shape says linkLost (src/agentd/client.js: every request pending when
    // the link drops is answered {error: 'device link lost', linkLost: true}). RED (that code cut from replyError, a copy): said «error»
    {
      const S = standIn(DeviceManager, ['run-stream-end'], { dropOnEnd: true }), x = await runOf(S);
      const R = standIn(LINKLOST_RED, ['run-stream-end'], { dropOnEnd: true }), xr = await runOf(R);
      if (!x.formed || !xr.formed) notFormed('③ Z1 the link lost before the end was answered', 'the stand-in never saw the stream start');
      else {
        const out = await x.p, outR = await xr.p, a = (await factOr(x.endP)) ? await x.endP : null, ar = (await factOr(xr.endP)) ? await xr.endP : null;
        ok(!!a && a.ended === false && a.why === 'link_lost' && !!out.r && out.r.error === 'device link lost' && !!ar && ar.why === 'error' && !!outR.r,
          `r11638 Z1: the end asked, then the link lost before its answer: the caller hears «${a && a.why}» (the stream settled «${out.r && out.r.error}») — RED (replyError without the lost link's code, a copy): «${ar && ar.why}»`);
      }
    }
    // P5: a refused open tells a wanted end «not-opened» — RED (a copy that tells nothing there): the caller never hears
    {
      const S = standIn(DeviceManager, ['run-stream-end'], { holdStart: true, startError: true }), x = await runOf(S);
      const R = standIn(REFUSED_RED, ['run-stream-end'], { holdStart: true, startError: true }), xr = await runOf(R);
      if (!x.formed || !xr.formed) notFormed('③ P5 a refused open', 'the stand-in never saw the stream start');
      else {
        S.release(); R.release();
        const out = await x.p, outR = await xr.p, ans = x.told(), quiet = (await drained(S)) && (await drained(R));
        ok(quiet && !!out.e && !!ans && ans.ended === false && ans.why === 'not-opened' && !S.seen.includes('run-stream-end') && !!outR.e && xr.told() === null,
          `P5: an end wanted while the open was out, the open REFUSED: the caller hears «${ans && ans.why}», nothing asked of the agent — RED (a copy that tells nothing there): the caller never hears`);
      }
    }
    // P5: an open whose own bound passed (the agent may open it late) still has its wanted end asked, of that channel — RED (told «not-opened», a copy)
    {
      const S = standIn(DeviceManager, ['run-stream-end'], { holdStart: true }), x = await runOf(S, { viaOp: true, waitMs: 300 });
      const R = standIn(LATE_RED, ['run-stream-end'], { holdStart: true }), xr = await runOf(R, { viaOp: true, waitMs: 300 });
      // r11638 Z4: the same timed-out open where the caller handed an end it has NOT used — the end is asked all the same (the machine may
      // open it late: unasked it would run with no reader) — RED (the earlier form, a copy: a timed-out open asks only a wanted end)
      const Z = standIn(DeviceManager, ['run-stream-end'], { holdStart: true }), z = await runOf(Z, { viaOp: true, waitMs: 300, abortAt: 'never' });
      const ZR = standIn(UNWANTED_RED, ['run-stream-end'], { holdStart: true }), zr = await runOf(ZR, { viaOp: true, waitMs: 300, abortAt: 'never' });
      if (!z.formed || !zr.formed) notFormed('③ Z4 an unused end after a timed-out open', 'the stand-in never saw the stream start');
      else {
        const asked = await factOr(Z.sawEnd), endChan = asked ? (await Z.sawEnd).chan : null, outZ = await z.p, outZR = await zr.p, quiet = await drained(ZR);
        ok(asked && endChan === z.chan && !!outZ.e && outZ.e.code === 'request-timeout' && quiet && !ZR.seen.includes('run-stream-end') && !!outZR.e,
          `r11638 Z4: an open that timed out where the caller handed an end it had not used: the end asked all the same, of THAT channel (${endChan}) — RED (a timed-out open asks only a wanted end, a copy): nothing asked`);
      }
      if (!x.formed || !xr.formed) notFormed('③ P5 a late open', 'the stand-in never saw the stream start');
      else {
        const asked = await factOr(S.sawEnd), endChan = asked ? (await S.sawEnd).chan : null;
        const outR = await xr.p, quiet = await drained(R);
        ok(quiet && asked && endChan === x.chan && xr.told() && xr.told().why === 'not-opened' && !R.seen.includes('run-stream-end') && !!outR.e,
          `P5: an open whose bound passed still has its wanted end asked, of THAT channel (${endChan}) — RED (a copy that tells «not-opened» instead): nothing asked, the machine's command would run on`);
        await x.p;
      }
    }
    // r11443 ONE RULE AT BOTH EXITS: the stream settled before its open was acknowledged (its exit came first), THEN the caller ended it (no
    // listener left), THEN the open was acknowledged: the end is asked — RED (this tip before the rule: the ack exit read endWanted alone)
    {
      const scene = async (DM) => {
        const S = standIn(DM, ['run-stream-end'], { holdStart: true, exitFirst: true }), x = await runOf(S, { abortAt: 'never' });
        if (!x.formed) return { formed: false };
        const settledFirst = await until(() => !!S.dm._conn && !S.dm._conn.sessions.has(x.chan));   // the exit settled it (its session gone)
        x.ac.abort(); S.release();
        const out = await x.p, quiet = await drained(S);
        return { formed: settledFirst && quiet, asked: S.seen.includes('run-stream-end'), out };
      };
      const a = await scene(DeviceManager), b = await scene(RULE_RED);
      if (!a.formed || !b.formed) notFormed('③ r11443 the one rule', 'the exit never settled the stream before its acknowledgement');
      else ok(a.asked === true && b.asked === false,
        `r11443: an end that came after an exit settled the stream, before its late acknowledgement, is asked once the open is acknowledged (${a.asked}) — RED (the ack exit reading endWanted alone, a copy): not asked (${b.asked})`);
    }
    // P6: the deferred end — an end that came while the open was out is asked once it opened — RED (that ask cut, a copy): never asked
    {
      const S = standIn(DEFER_RED, ['run-stream-end'], { holdStart: true }), x = await runOf(S);
      if (!x.formed) notFormed('③ P6 the deferred end', 'the stand-in never saw the stream start');
      else {
        S.release(); await turns(); S.exitOn(x.chan); await x.p;
        ok((await drained(S)) && !S.seen.includes('run-stream-end'), 'P6 RED (the deferred end\'s ask cut, a copy): an end that came while the open was out is never asked — the leg above (the real client) asks it once the start is answered');
      }
    }
    // the end AT A PACED BOUND: the machine silent past its bound — the handed end is asked first, then the stream settles — RED (a copy that settles only)
    {
      const PACED = { take: () => true, silenceMs: 250, takerMs: 5000 };
      const S = standIn(DeviceManager, ['run-stream-end']), x = await runOf(S, { paced: PACED, abortAt: 'never' });
      const R = standIn(BOUND_RED, ['run-stream-end']), xr = await runOf(R, { paced: PACED, abortAt: 'never' });
      if (!x.formed || !xr.formed) notFormed('③ the end at a bound', 'the stand-in never saw the stream start');
      else {
        const out = await x.p, outR = await xr.p, asked = await factOr(S.sawEnd), quiet = await drained(R);
        ok(asked && quiet && !!out.r && out.r.silent === true && !!outR.r && outR.r.silent === true && !R.seen.includes('run-stream-end'),
          `the silence bound passed: the handed end is asked (${S.seen.includes('run-stream-end')}) and the stream settles «${out.r && out.r.error}» — RED (a copy that settles only): the machine's command is never asked to end`);
      }
    }
    // N2: an agent that says NO count at its exit: its tail that came after the exit is taken, and the end is clean only after a quiet spell
    // — RED (the quiet spell cut, a copy): settled at the exit, the tail lost
    {
      const tail = (m, mux) => { mux.data(m.chan, Buffer.from('the head ')); mux.control({ op: 'stream-exit', chan: m.chan, code: 0 }); setTimeout(() => mux.data(m.chan, Buffer.from('and its tail')), 120); };
      const run2 = async (DM) => {
        const got = []; const S = standIn(DM, ['run-stream-end'], { script: tail });
        const x = await runOf(S, { paced: { take: (b) => { got.push(b); return true; }, silenceMs: 600, takerMs: 5000 }, abortAt: 'never' });
        if (!x.formed) return { formed: false };
        const out = await x.p; return { formed: true, out, text: Buffer.concat(got).toString() };
      };
      const [a, b, k] = await Promise.all([run2(DeviceManager), run2(N2_RED), run2(CLOCK_RED)]);
      if (!a.formed || !b.formed || !k.formed) notFormed('③ N2 no count', 'the stand-in never saw the stream start');
      else {
        ok(a.text === 'the head and its tail' && a.out.r && a.out.r.uncounted === true && !a.out.r.error && !a.out.r.silent && b.text === 'the head ',
          `N2: an agent with no count at its exit — its tail taken, the end clean after a quiet spell («${a.text}», uncounted) — RED (that spell cut, a copy): settled at the exit, «${b.text}»`, JSON.stringify(a.out));
        ok(k.out.r && k.out.r.silent === true && !!k.out.r.error,
          `N2: the quiet spell is the one clock after such an exit (a silence bound of 600 ms, the spell as long) — RED (the silence clock left running, a copy): the clean end read as «${k.out.r && k.out.r.error}»`, JSON.stringify(k.out));
      }
    }
    // 主开发 r11542 (the round of record 3788's form, asked of part three): THE END AND THE PACED FORM TOGETHER, on every exit — (i) an end
    // that arrives DURING A PACED WAIT (the reply holds a piece: the taker's clock runs): asked once, of its channel; at its exit the
    // stream settles, the held bytes credited back to the machine, the abort listener taken off; past both bounds nothing more is asked
    // or told. (ii) A LINK THAT DROPS WHILE BOTH ARE ARMED (a piece held, the caller's end handed, not yet used): settled «device link
    // lost», the listener off, the held bytes credited back (the dead link's write caught), no end asked; a later abort asks nothing and
    // tells nothing. RED (a copy whose settle credits nothing back, B-a1c5 L3's line cut): the held bytes never returned. RED (a copy whose
    // settle leaves the abort listener): the caller's signal keeps it
    {
      const CREDIT_RED = cl("      if (paced) { clearTimeout(clock); if (held > 0) { try { conn.mux.credit(chan, held); } catch { } held = 0; } }   // B-a1c5 L3\n", "      if (paced) { clearTimeout(clock); }\n", 'the settle credits nothing back');
      const LISTEN_RED = cl("      clearTimeout(stall); conn.sessions.delete(chan); if (signal && onAbort) signal.removeEventListener('abort', onAbort);\n", "      clearTimeout(stall); conn.sessions.delete(chan);\n", 'the settle keeps the abort listener');
      const BOUNDS2 = { silenceMs: 400, takerMs: 600 }, PIECE2 = 1000;
      const both = async (DM, how) => {
        const box = { added: 0, removed: 0 }, credited = { n: 0 }, told = []; let took = 0;
        const S = standIn(DM, ['run-stream-end'], { script: (m, mux) => mux.data(m.chan, Buffer.alloc(PIECE2, 7)) });
        const ac = new AbortController(), sig = ac.signal, add = sig.addEventListener.bind(sig), rem = sig.removeEventListener.bind(sig);
        sig.addEventListener = (...a) => { if (a[0] === 'abort') box.added++; return add(...a); };
        sig.removeEventListener = (...a) => { if (a[0] === 'abort') box.removed++; return rem(...a); };
        const p = S.dm.runStream('sh', ['-c', ':'], { by: 'system:test', signal: sig, onEnd: (x) => told.push(x), paced: { take: (b) => { took += b.length; return new Promise(() => { }); }, ...BOUNDS2 } }).then((r) => ({ r }), (e) => ({ e }));
        if (!(await factOr(S.sawStart, p))) return { formed: false };
        const chan = (await S.sawStart).chan;
        if (!(await until(() => !!S.dm._conn))) return { formed: false };
        const mux = S.dm._conn.mux, credit = mux.credit.bind(mux);
        mux.credit = (c, n) => { if (c === chan) credited.n += n; try { return credit(c, n); } catch (e) { throw e; } };   // the hub's credits on its own link, counted
        if (!(await until(() => took >= PIECE2))) return { formed: false };   // the piece HELD: the taker's clock runs
        if (how === 'end') ac.abort(); else S.hub.emit('close');   // the end during the paced wait — or the link drops
        const out = await p;
        await new Promise((r) => setTimeout(r, BOUNDS2.takerMs + 300));   // past both bounds
        if (how === 'drop') { ac.abort(); await turns(); }   // a later abort
        return { formed: true, out, box, credited: credited.n, took, told, asks: S.seen.filter((o) => o === 'run-stream-end').length };
      };
      const [e1, d1, ce, cd, le, ld] = await Promise.all([both(DeviceManager, 'end'), both(DeviceManager, 'drop'), both(CREDIT_RED, 'end'), both(CREDIT_RED, 'drop'), both(LISTEN_RED, 'end'), both(LISTEN_RED, 'drop')]);
      if (![e1, d1, ce, cd, le, ld].every((x) => x.formed)) notFormed('③ the end and the paced form together', 'the piece was never held');
      else {
        ok(!!e1.out.r && e1.out.r.code === 143 && e1.out.r.signal === 'SIGTERM' && e1.asks === 1 && e1.told.length === 1 && e1.told[0].ended === true && e1.credited === PIECE2 && e1.box.added === 1 && e1.box.removed === 1
          && ce.credited === 0 && le.box.removed === 0,
          `r11542 (i) an end DURING A PACED WAIT (${PIECE2} bytes held, the taker's clock running): asked once, answered once («ended»), the stream settled at its exit (${e1.out.r && e1.out.r.code}), the held bytes credited back (${e1.credited}), the listener off (${e1.box.removed}), nothing more past both bounds — RED (no credit back at the settle, a copy): ${ce.credited}; RED (the listener kept, a copy): ${le.box.removed} taken off`, JSON.stringify({ e1, ce: ce.credited, le: le.box }));
        ok(!!d1.out.r && d1.out.r.error === 'device link lost' && d1.asks === 0 && d1.told.length === 0 && d1.credited === PIECE2 && d1.box.added === 1 && d1.box.removed === 1
          && cd.credited === 0 && ld.box.removed === 0,
          `r11542 (ii) the LINK DROPS while both are armed: settled «${d1.out.r && d1.out.r.error}», no end asked, the held bytes credited back (${d1.credited}), the listener off — a later abort asks nothing and tells nothing (${d1.asks} asked, ${d1.told.length} told) — RED (no credit back, a copy): ${cd.credited}; RED (the listener kept, a copy): ${ld.box.removed} taken off`, JSON.stringify({ d1, cd: cd.credited, ld: ld.box }));
      }
    }
    // P6: a failed open takes its abort listener off — RED (a copy that keeps it): the caller's signal holds a listener for a stream that never was
    {
      const spyOf = (box) => (sig) => { const add = sig.addEventListener.bind(sig), rem = sig.removeEventListener.bind(sig); sig.addEventListener = (...a) => { if (a[0] === 'abort') box.added++; return add(...a); }; sig.removeEventListener = (...a) => { if (a[0] === 'abort') box.removed++; return rem(...a); }; };
      const run3 = async (DM) => { const box = { added: 0, removed: 0 }; const S = standIn(DM, ['run-stream-end'], { startError: true }); const x = await runOf(S, { abortAt: 'never', spy: spyOf(box) }); if (!x.formed) return { formed: false }; await x.p; return { formed: true, box }; };
      const a = await run3(DeviceManager), b = await run3(EXITS_RED);
      if (!a.formed || !b.formed) notFormed('③ P6 the failed open\'s listener', 'the stand-in never saw the stream start');
      else ok(a.box.added === 1 && a.box.removed === 1 && b.box.added === 1 && b.box.removed === 0,
        `P6: a refused open takes its abort listener off (${a.box.added} laid, ${a.box.removed} taken off) — RED (a copy that keeps it): ${b.box.removed} taken off`);
    }

  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
report();
