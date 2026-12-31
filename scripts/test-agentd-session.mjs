#!/usr/bin/env node
// M1 e2e: a real pty session runs INSIDE vibespace-agentd and relays through
// the mux to the server-side DeviceManager (docs/design-remote-cs.md M1 — the
// session layer). Proves: open-session spawns a device-side pty, stdout bytes
// arrive on the byte channel, stdin flows back, resize + exit propagate, and a
// dtach-attach session SURVIVES the connection dropping (invariant #1). Runs
// against a THROWAWAY agentd root; uses the repo's node-pty via
// VIBESPACE_NODE_MODULES. Run: node scripts/test-agentd-session.mjs
// lane device-node-version (the Node.js security releases of 2026-10-21): the hello-ack says the node the daemon runs on —
// `nodeVersion` (every daemon since M0), `openssl`, `nodeOwn` (its root's own <root>/node) — and the hub's client hands it
// to its construction site (onRuntime); a daemon started from <root>/node/bin/node says own = true; an OLDER daemon (a
// bundle without the three fields) ⇒ every field not said ⇒ the floor table's `unknown` (no chip).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir, REHOMED, anchored } from './scratch.mjs';
import { endAgent, endId, idOf, PI } from './lib/ends-by-identity.mjs';   // B-0bd4 U1 (r6740): a device agent ended by its own birth record
import { agentdBundle, buildPlan, stampPlugin } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A2 (主开发 r15040, slice A1's form): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end
// is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — the dtach session's shell first, by its identity read
// at its first word (an agent's end leaves a dtach session standing, by design), then every agent under the WHOLE root — each leg's own
// folder too — by its own birth record (endDaemonsAndWait), then the root
const tmp = scratchDir('agentd-sess');
let dtachShell = null;
process.on('exit', () => { try { if (dtachShell) endId(dtachShell, 'SIGKILL'); } catch { } try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_NODE_MODULES = path.join(repo, 'node_modules');
const dataDir = path.join(tmp, 'data');
fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// build the daemon bundle (real version stamp)
const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const runtimes = [];   // lane device-node-version: what each hello-ack said of the daemon's node (onRuntime)
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {}, onRuntime: (rt) => runtimes.push(rt) });
dm.installLocal();
await dm.connect();

console.log('— M1: a pty session runs in the daemon, bytes relay both ways —');
{
  let out = '';
  const h = await dm.openSession({ cmd: '/bin/sh', args: ['-i'], cols: 80, rows: 24 });
  h.onData = (buf) => { out += buf.toString('utf-8'); };
  const ready = await h.ready;
  check('session-open returned a device-side pid', ready.pid > 0, JSON.stringify(ready));
  await sleep(300);
  h.write('echo hello_from_daemon_$((6*7))\n');
  await sleep(600);
  check('stdout relayed through the mux (command output)', verdictOf(out.includes('hello_from_daemon_42')), JSON.stringify(out.slice(-120)));
  let exitCode = null;
  h.onExit = (c) => { exitCode = c; };
  h.write('exit\n');
  await sleep(600);
  check('session-exit propagated to the server', exitCode !== null, String(exitCode));
}

console.log('— R6 pipe session: the exit sentinel names a signal death (B-3052 r2) —');
{
  // node hands the daemon's waiter `code null` + the signal for a killed CLI;
  // the sentinel keeps `code: code ?? 0` (every reader's exit) and ADDS
  // `signal`, so chat-wrapper can record the kill instead of a clean 0.
  const sentinelOf = async (sid, script) => {
    let out = '';
    const p = await dm.openPipeSession({ sid, cmd: '/bin/sh', args: ['-c', script], cwd: tmp, env: {} });
    p.onData = (b) => { out += b.toString('utf-8'); };
    await p.ready;
    const t0 = Date.now();
    while (!out.includes('"_remote_exit"') && Date.now() - t0 < 5000) await sleep(50);
    const line = out.split('\n').find((l) => l.includes('"_remote_exit"'));
    try { return JSON.parse(line); } catch { return { raw: out.slice(-200) }; }
  };
  const killed = await sentinelOf('exit-signal-term', 'echo PIPE_UP; kill -TERM $$');
  check('a CLI killed by SIGTERM: sentinel {code: 0, signal: "SIGTERM"}', killed.code === 0 && killed.signal === 'SIGTERM', JSON.stringify(killed));
  const clean = await sentinelOf('exit-signal-clean', 'echo PIPE_UP; exit 4');
  check('a CLI that exits 4: sentinel {code: 4} with no signal field (the shape older readers know)', clean.code === 4 && !('signal' in clean), JSON.stringify(clean));
}

console.log('— M1: resize reaches the device pty (stty reports new size) —');
{
  let out = '';
  const h = await dm.openSession({ cmd: '/bin/sh', args: ['-i'], cols: 80, rows: 24 });
  h.onData = (buf) => { out += buf.toString('utf-8'); };
  await h.ready;
  await sleep(300);
  h.resize(132, 40);
  await sleep(300);
  out = '';
  h.write('stty size\n');
  await sleep(600);
  check('device pty saw the resize (40 132)', verdictOf(/40\s+132/.test(out)), JSON.stringify(out.slice(-120)));
  h.kill();
  await sleep(300);
}

console.log('— M1: dtach session SURVIVES a dropped connection (invariant #1) —');
{
  // start a dtach session THROUGH the daemon; drop the whole connection; the
  // dtach session must still be alive to reattach (like restoreSessions).
  const hasDtach = (() => { try { execSync('command -v dtach', { stdio: 'ignore' }); return true; } catch { return false; } })();
  if (!hasDtach) { console.log('  · SKIP (informational): dtach not installed'); }
  else {
    const sock = path.join(tmp, 'dtach.sock');
    // dtach -c creates+attaches; run a marker shell that stays alive — it says its own pid ($$, kept through the exec), whose start is read at once
    const h = await dm.openSession({ cmd: 'dtach', args: ['-c', sock, '-E', '/bin/sh', '-c', 'echo DTACH_UP $$; exec sleep 60'], cols: 80, rows: 24 });
    let out = '';
    h.onData = (buf) => { out += buf.toString('utf-8'); };
    await h.ready;
    await sleep(700);
    dtachShell = idOf((out.match(/DTACH_UP (\d+)/) || [])[1]);
    check('dtach session created (marker seen)', verdictOf(out.includes('DTACH_UP')), JSON.stringify(out.slice(-80)));
    // drop the connection entirely — the daemon detaches the attach pty
    dm.stop();
    await sleep(600);
    check('dtach socket still exists after drop (session survived)', verdictOf(fs.existsSync(sock)), '');
    // reconnect + reattach proves the survival is usable
    const dm2 = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
    const h2 = await dm2.openSession({ cmd: 'dtach', args: ['-a', sock, '-r', 'winch'], cols: 80, rows: 24 });
    await h2.ready;
    let out2 = '';
    h2.onData = (buf) => { out2 += buf.toString('utf-8'); };
    await sleep(500);
    check('reattached to the surviving dtach session', !!h2, '');
    h2.kill();
    // B-a2fc slice A2: ended by its own identity (its number AND its start), never by a pattern over the machine's command lines
    const ended = endId(dtachShell, 'SIGTERM');
    for (const t0 = Date.now(); dtachShell && PI.aliveIdentity(dtachShell) && Date.now() - t0 < 3000;) await sleep(50);
    check('the dtach session is ended by its shell\'s own identity, and it is gone', gateOf(ended.ok) && !PI.aliveIdentity(dtachShell), JSON.stringify({ ended, dtachShell }));
    dm2.stop();
  }
}

console.log('— daemon death fires onExit on open session handles (attach self-heal) —');
{
  const dm3 = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
  const h3 = await dm3.openSession({ cmd: 'sh', args: ['-c', 'sleep 60'], cols: 80, rows: 24 });
  await h3.ready;
  let exited = false;
  h3.onExit = () => { exited = true; };
  // kill the daemon out from under the live session channel (= a self-upgrade
  // re-exec severing attaches — real report: frozen/blank local terminals)
  const dpid = Number(fs.readFileSync(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state', 'agentd.pid'), 'utf8'));
  endAgent(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state'), 'SIGKILL');   // B-0bd4 U1: by its own birth record, never the pid file's number
  const t0 = Date.now();
  while (!exited && Date.now() - t0 < 5000) await sleep(100);
  check('mux death fired onExit on the pty handle (reattach path can heal)', verdictOf(exited), '');
  dm3.stop();
}

// ── A PAIRED MACHINE'S TERMINAL OUTLIVES ITS LINK (row B-fb3d, 主开发 r15048): the product's own holder texts (src/spawn/dial-hold.js)
// through a REAL agent, its real pty and the REAL dtach — what scripts/test-dial-terminal-hold.mjs proves over a stand-in holder. One start;
// the connection dropped, then the agent itself killed and a new one started: the same program, by pid and birth; what is typed after
// reaches it, Ctrl+\ and Ctrl+Z included (-E -z: neither key is dtach's); the start line sent a second time attaches; the end asked for by
// its record ends it. AND THE THREAD (B-7e2d met, 主开发 r15109): in the window that started it the agent finds the held CLI's own thread
// below its pty, through the holder; a way back goes out without the conversation's id, and the agent says «not held», never «none».
// AND THE AGENT'S OWN UPDATE, its real update on the local road (主开发 r15437; the dialled road's signed verdict is not walked here): the bundle streamed and landed, the successor started, the old agent's exit
console.log('— B-fb3d: a held terminal outlives the link and the agent; its start line ran once; its end is asked by record —');
{
  const hasDtach = (() => { try { execSync('command -v dtach', { stdio: 'ignore' }); return true; } catch { return false; } })();
  check('the scene: dtach is on this machine (a machine without it runs the line unheld — the fast suite\'s leg)', hasDtach);
  if (hasDtach) {
    const HOLD = require('../src/spawn/dial-hold.js'), PI = require('../src/proc-identity.js');
    const sid = `heldterm-${process.pid}`, HOME = path.join(tmp, 'held-home'), S = `/tmp/vs-${sid}`, mark = path.join(HOME, '.vibespace/hold', sid), ran = path.join(HOME, 'ran');
    fs.mkdirSync(HOME, { recursive: true });
    // a run that ends between a start and its end (a throw; a stop, where this suite makes it its exit) leaves no held program: at the exit, before this root goes,
    // each one on record there is ended by its own birth (its holder ends with it) and its socket taken away — every id of these scenes carries this run's pid
    const homes = [HOME];
    process.prependListener('exit', () => { for (const at of homes.map((x) => path.join(x, '.vibespace/hold'))) { let ids = []; try { ids = fs.readdirSync(at); } catch { continue; }
      for (const s of ids.filter((x) => x.endsWith(`-${process.pid}`))) { try { const [pid, birth, boot] = fs.readFileSync(path.join(at, s, 'p'), 'utf8').split('\n'); endId(PI.identityFromToken(Number(pid), birth, boot), 'SIGKILL'); fs.rmSync(`/tmp/vs-${s}`, { force: true }); } catch { } } } });
    // the held program: a raw terminal that says what it is given, by its bytes — this node under a codex's name (never a real one), holding
    // a planted rollout open below the agent's own home, as that CLI does
    if (!REHOMED && !['/tmp/', '/var/tmp/'].some((t) => os.homedir().startsWith(t))) throw new Error('this suite was not re-homed — nothing is planted in a person\'s home');
    const conv = `heldconv-${process.pid}`, TID = 'fb3d0000-0000-4000-8000-000000000001', day = path.join(os.homedir(), '.codex/sessions/2026/12/21'), roll = path.join(day, `rollout-2026-12-21T09-00-01-${TID}.jsonl`);
    fs.mkdirSync(day, { recursive: true }); fs.writeFileSync(roll, JSON.stringify({ type: 'session_meta', payload: { id: TID, cwd: HOME, timestamp: '2026-12-21T09:00:00Z', source: 'cli' } }) + '\n');
    const bin = path.join(tmp, 'held-bin'), codex = path.join(bin, 'codex'); fs.mkdirSync(bin); fs.symlinkSync(process.execPath, codex);
    const prog = path.join(tmp, 'held.cjs');
    fs.writeFileSync(prog, `require('fs').openSync(${JSON.stringify(roll)}, 'r'); require('fs').appendFileSync(${JSON.stringify(ran)}, process.pid + '\\n'); process.stdin.setRawMode(true); console.log('HELD_UP'); process.stdin.on('data', (d) => console.log('GOT_' + d.toString('hex')));`);
    const command = `exec '${codex}' '${prog}'`, by = { by: 'system:test' };
    const until = async (f, looks = 120) => { for (let i = 0; i < looks; i++) { if (f()) return true; await sleep(50); } return !!f(); };
    const ranOf = () => { try { return fs.readFileSync(ran, 'utf8').trim().split('\n'); } catch { return []; } };
    const open = async (m, spec) => { const h = await m.openSession({ ...spec, sid: conv, cols: 80, rows: 24, cwd: HOME, env: { HOME } }), o = { h, out: '', code: null }; h.onData = (b) => { o.out += b.toString('utf-8'); }; o.ready = await h.ready; h.onExit = (c) => { o.code = c; }; return o; };
    /** a key typed until the program says it has it: what is typed before the holder's client took the terminal reaches nobody */
    const typed = (o, key, hex) => until(() => { if (new RegExp(`GOT_[0-9a-f]*${hex}`).test(o.out)) return true; o.h.write(key); return false; });
    const dmA = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
    const a = await open(dmA, HOLD.startSpec({ sid, conversationId: '', command }));
    const up = await until(() => a.out.includes('HELD_UP') && fs.existsSync(path.join(mark, 'p')));
    const pid = Number(ranOf()[0]) || 0, id0 = pid ? PI.identityOf(pid) : null;
    check('one start: the program is up, its own pid on record', up && !!id0 && fs.readFileSync(path.join(mark, 'p'), 'utf8').split('\n')[0] === String(pid), JSON.stringify({ out: a.out.slice(-200), pid }));
    // beside it the REAL dtach's master, which alone tells a living socket from one whose holder died: by pid and birth
    const rec = (() => { try { return fs.readFileSync(path.join(mark, 'p'), 'utf8').split('\n'); } catch { return []; } })(), master = Number(rec[3]) || 0, masterLine = (() => { try { return fs.readFileSync(`/proc/${master}/cmdline`, 'latin1').split('\0'); } catch { return []; } })();
    check('and its holder\'s: the fourth and fifth line are the real dtach master\'s pid and birth, the program\'s own parent', master > 1 && /(^|\/)dtach$/.test(masterLine[0] || '') && masterLine.includes(S) && rec[4] === PI.startTokenOf(master).token, JSON.stringify({ rec: rec.slice(0, 5), masterLine: masterLine.slice(0, 4) }));
    const own = await dmA.codexOwnThread(conv);
    check('the held CLI\'s own thread is found below the pty that started it, through the holder (B-7e2d\'s question, by the conversation\'s id alone)', !!own && own.state === 'own' && own.threadId === TID && a.ready.existing === undefined, JSON.stringify(own));
    const beside = PI.identityOf(a.ready.pid); dmA.stop(); await until(() => PI.aliveIdentity(beside) !== true);   // the agent ended what ran on that pty: the shell beside the holder's client
    const afterDrop = !!id0 && PI.aliveIdentity(id0) === true;
    const agent = endAgent(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state'), 'SIGKILL'); await until(() => !fs.existsSync(`/proc/${agent.target}`));   // the agent's own end (an update, its service's restart): by its birth record
    check('the connection dropped, then the agent itself ended: the same program lives, by pid and birth', afterDrop && !!beside && agent.ok === true && !!id0 && PI.aliveIdentity(id0) === true);
    const dmB = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
    const b = await open(dmB, { ...HOLD.againSpec({ sid }), kept: HOLD.HELD_WORD });
    const keys = await typed(b, 'a', '61') && await typed(b, '\x1c', '1c') && await typed(b, '\x1a', '1a'), later = await dmB.codexOwnThread(conv);
    check('the way back answers `existing` at the holder\'s own word, and the agent holds nothing under the conversation\'s id for it: «not held», never «none»', b.ready.existing === true && !!later && later.state === 'not-held', JSON.stringify({ ready: b.ready, later }));
    // row B-9a0f, step three: a hub that asks who stands in front is told of it as well, for its way back names the holder, whose mark names the program (this stand-in keeps no lock, so which one is in front nobody can tell; that it is ITS program is what counts here)
    // (the agent looks for that mark in its own home, which is the one its terminals run in; the program of this scene was given another)
    const holds = path.join(os.homedir(), '.vibespace/hold'); fs.mkdirSync(holds, { recursive: true }); fs.symlinkSync(mark, path.join(holds, sid));
    const named = await open(dmB, { ...HOLD.againSpec({ sid }), kept: HOLD.HELD_WORD, holder: sid }), knows = await dmB.codexOwnThread(conv, { front: true }), plainly = await dmB.codexOwnThread(conv);
    check('…and with its holder named, a hub that asks for the one in front hears of the held program\'s own conversation, a hub from before «not held» still', named.ready.existing === true && knows.state === 'own' && knows.threadId === TID && !!knows.front && knows.front.state === 'no-front' && knows.openedAt > 0 && plainly.state === 'not-held' && !('front' in plainly), JSON.stringify({ knows, plainly }));
    const c = await open(dmB, HOLD.startSpec({ sid, conversationId: '', command }));
    const second = await typed(c, 'b', '62');
    check('a new agent, the way back: what is typed reaches it, Ctrl+\\ and Ctrl+Z too, and the start line sent a second time attaches — the program was started ONCE', keys && second && ranOf().length === 1 && b.code === null, JSON.stringify({ b: b.out.slice(-200), c: c.out.slice(-200), ran: ranOf() }));
    const st = HOLD.stopSpec({ sid }), r = await dmB.runCmd(st.cmd, [...st.args], { timeoutMs: 20000, env: { HOME }, ...by }), ans = HOLD.parseStop(r && r.stdout);
    const ended = await until(() => !!id0 && PI.aliveIdentity(id0) !== true && b.code !== null && c.code !== null);
    check('the end asked for by its record: ENDED, the program gone, both windows over by the holder\'s own word (75), its mark and its socket gone', !!ans && ans.answer === 'ENDED' && ended && b.code === HOLD.EXIT_ENDED && c.code === HOLD.EXIT_ENDED && !fs.existsSync(mark) && !fs.existsSync(S), JSON.stringify({ ans, stdout: String(r && r.stdout).slice(-200), b: b.code, c: c.code }));
    const gone = await dmB.openSession({ ...HOLD.againSpec({ sid }), kept: HOLD.HELD_WORD, sid: conv, cols: 80, rows: 24, cwd: HOME, env: { HOME } }), why = await gone.ready.then((r) => ({ answered: r }), (e) => ({ code: e.code, word: e.word }));
    check('a way back whose holder is gone is never answered `existing`: it ends by name, with the number of the holder\'s own sentence («no program of this window was found»), and starts nothing', why.code === 'holder-gone' && why.word === HOLD.OVER.gone && ranOf().length === 1, JSON.stringify(why));

    // WHAT ITS SNAPSHOT TELLS THE CARDS (主开发 r16717, src/discovery-facts.js heldProgramsOf): one more on the agent's OWN home (re-homed), started to resume
    // that conversation: its holder is named off the mark and the socket's real name, on both roads of the listing, and no more once it is over
    const MINE = os.homedir(), cardProg = path.join(tmp, 'held-card.cjs'), sidC = `heldcard-${process.pid}`, markC = path.join(MINE, '.vibespace/hold', sidC, 'p'); homes.push(MINE);
    fs.writeFileSync(cardProg, `require('fs').openSync(${JSON.stringify(roll)}, 'r'); process.stdin.setRawMode(true); process.stdin.resume(); console.log('HELD_UP');`);
    const hc = await dmB.openSession({ ...HOLD.startSpec({ sid: sidC, conversationId: TID, command: `exec '${codex}' '${cardProg}'` }), sid: sidC, cols: 80, rows: 24, cwd: MINE, env: { HOME: MINE } }); let outC = ''; hc.onData = (b) => { outC += b.toString('utf-8'); }; await hc.ready;
    const upC = await until(() => outC.includes('HELD_UP') && fs.existsSync(markC)), recC = upC ? fs.readFileSync(markC, 'utf8').split('\n') : [], listed = async () => { const s = await dmB.discoverySnapshot(), r = await dmB.discoveryClaims({ hostId: 'm-1', hostName: 'desk' }); return { holds: s.holds, chats: s.chats, card: (r.sessions || []).find((x) => x.sessionId === TID) || null }; };
    const on = await listed(), sc = HOLD.stopSpec({ sid: sidC }), rc = await dmB.runCmd(sc.cmd, [...sc.args], { timeoutMs: 20000, env: { HOME: MINE }, ...by }), off = await listed();
    check('a real agent\'s snapshot names the program it holds, by its pid, its birth and its conversation, and the card of that conversation, running there, names its holder', upC && JSON.stringify(on.holds) === JSON.stringify([{ sid: sidC, pid: Number(recC[0]), start: recC[1], conv: TID }]) && !!on.card && on.card.status === 'remote-running' && on.card.heldSid === sidC && !on.card.keeperSid, JSON.stringify({ out: outC.slice(-200), recC, on }));
    check('…and its plain answer hands on the chats of its own records beside them, a list even where none lives (an older hub reads them there)', Array.isArray(on.chats), JSON.stringify({ chats: on.chats }));
    check('…and once it is over, neither does', (HOLD.parseStop(rc && rc.stdout) || {}).answer === 'ENDED' && JSON.stringify(off.holds) === '[]' && !!off.card && off.card.status === 'remote-stopped' && !('heldSid' in off.card), JSON.stringify({ stdout: String(rc && rc.stdout).slice(-200), off }));

    // WHICH CONVERSATION RUNS IN IT ONCE ITS WINDOW CAME BACK (row B-8656, 主开发 r17919). The link is lost before anybody asked, the way back is an attach, and the program is not below that one: the agent finds it by the mark its holder wrote.
    // Then the person goes on there with an older conversation, and that is told as well. The program is a stand-in `claude` (this node under that name, never a real one) that writes the lock file such a program keeps of itself
    const claude = path.join(bin, 'claude'), sidL = `heldlock-${process.pid}`, winL = `heldlockwin-${process.pid}`, locks = path.join(MINE, '.claude/sessions'), markL = path.join(MINE, '.vibespace/hold', sidL, 'p'), cidL = (k) => `8656feed-0000-4000-8000-${String(k).padStart(12, '0')}`, lockProg = path.join(tmp, 'held-lock.cjs');
    fs.symlinkSync(process.execPath, claude);
    fs.writeFileSync(lockProg, `const fs = require('fs'), dir = ${JSON.stringify(locks)}, born = Date.now(), t = fs.readFileSync('/proc/self/stat', 'utf8'), start = t.slice(t.lastIndexOf(')') + 2).split(' ')[19]; fs.mkdirSync(dir, { recursive: true });
const says = (id, more) => { const f = dir + '/' + process.pid; fs.writeFileSync(f + '.t', JSON.stringify({ pid: process.pid, sessionId: id, cwd: ${JSON.stringify(MINE)}, startedAt: born, procStart: start, ...more })); fs.renameSync(f + '.t', f + '.json'); };
says(${JSON.stringify(cidL(1))}); process.stdin.setRawMode(true); process.stdin.on('data', () => { says(${JSON.stringify(cidL(2))}, { sessionSince: Date.now() }); console.log('WENT_ON'); }); console.log('HELD_UP');`);
    const winOf = async (m, spec) => { const h = await m.openSession({ sid: winL, ...spec, cols: 80, rows: 24, cwd: MINE, env: { HOME: MINE } }), o = { h, out: '' }; h.onData = (b) => { o.out += b.toString('utf-8'); }; o.ready = await h.ready; return o; };
    const l1 = await winOf(dmB, HOLD.startSpec({ sid: sidL, conversationId: '', command: `exec '${claude}' '${lockProg}'` })), upL = await until(() => l1.out.includes('HELD_UP') && fs.existsSync(markL));
    dmB.stop();
    const dmC = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} }), AGAIN = { ...HOLD.againSpec({ sid: sidL }), kept: HOLD.HELD_WORD }, l2 = await winOf(dmC, { ...AGAIN, holder: sidL }), firstL = await dmC.claudeOwnConversation(winL), codexL = await dmC.codexOwnThread(winL);
    check('a window that came back to its Claude, the link lost before anybody asked: the agent names its conversation, by the mark of its holder, begun there, with the moment that program was started; and it holds no Codex thread for it', upL && l2.ready.existing === true && firstL.state === 'own' && firstL.cid === cidL(1) && firstL.began === true && firstL.openedAt > 0 && firstL.openedAt <= firstL.readAt && codexL.state === 'not-held', JSON.stringify({ out: l1.out.slice(-200), ready: l2.ready, firstL, codexL }));
    const onL = await until(() => { if (l2.out.includes('WENT_ON')) return true; l2.h.write('g'); return false; }), thenL = await dmC.claudeOwnConversation(winL, { after: firstL.readAt }), l3 = await winOf(dmC, { ...AGAIN, sid: winL + 'b' }), blindL = await dmC.claudeOwnConversation(winL + 'b');
    check('…and as the person goes on there with another conversation, that one, and since when; RED CONTROL: a way back that does not name its holder, as before this row: not held', onL && thenL.state === 'own' && thenL.cid === cidL(2) && thenL.since > firstL.openedAt && thenL.readAt > firstL.readAt && l3.ready.existing === true && blindL.state === 'not-held', JSON.stringify({ onL, thenL, blindL }));
    const sl = HOLD.stopSpec({ sid: sidL }), rl = await dmC.runCmd(sl.cmd, [...sl.args], { timeoutMs: 20000, env: { HOME: MINE }, ...by }), overL = await dmC.claudeOwnConversation(winL, { after: thenL.readAt }); fs.rmSync(locks, { recursive: true, force: true });
    check('…and once that program is over, none', (HOLD.parseStop(rl && rl.stdout) || {}).answer === 'ENDED' && overL.cid === null && ['none', 'not-held', 'unread'].includes(overL.state), JSON.stringify({ stdout: String(rl && rl.stdout).slice(-200), overL }));
    dmC.stop();

    // THE AGENT'S REAL UPDATE ON THE LOCAL ROAD, no kill in it: an OLDER agent on a root of its own holds the window; this hub's client meets another version,
    // streams its bundle, and the agent lands it, lets its address go, starts its successor and exits (src/agentd/reexec.js handOver).
    // THE RED COPY stands beside it on the same agent: the very same program by the start of before the hold (the line run in the agent's
    // own pty, no holder) — asked the same question after the same update, it is gone
    const rootWas = process.env.VIBESPACE_AGENTD_ROOT, rootU = path.join(tmp, 'held-update'), dataU = path.join(tmp, 'data-update'), OLDER = '2.369.1', olderBundle = path.join(tmp, 'agentd-older.js');
    const sidU = `heldup-${process.pid}`, markU = path.join(HOME, '.vibespace/hold', sidU), inState = (f) => { try { return fs.readFileSync(path.join(rootU, 'state', f), 'utf8'); } catch { return ''; } };
    const agentId = () => { try { const b = JSON.parse(inState('agentd.birth')); return PI.identityFromToken(Number(b.pid), String(b.start), String(b.boot || '')); } catch { return null; } };
    await agentdBundle({ version: OLDER, outfile: olderBundle }); fs.mkdirSync(dataU);
    process.env.VIBESPACE_AGENTD_ROOT = rootU;
    let dmOld = null, dmNew = null, heldId = null, unheldId = null;   // ended below on every road, a throw's too
    try {
      dmOld = new DeviceManager({ dataDir: dataU, bundlePath: olderBundle, version: OLDER, log: () => {} });
      const d = await open(dmOld, HOLD.startSpec({ sid: sidU, conversationId: '', command })), upU = await until(() => d.out.includes('HELD_UP') && ranOf().length === 2 && fs.existsSync(path.join(markU, 'p')));
      const unheld = await open(dmOld, { cmd: 'sh', args: ['-lc', command] }), upR = await until(() => unheld.out.includes('HELD_UP') && ranOf().length === 3);
      heldId = upU ? PI.identityOf(Number(ranOf()[1])) : null; unheldId = upR ? PI.identityOf(Number(ranOf()[2])) : null;
      const before = agentId(), lives = (id) => !!id && PI.aliveIdentity(id) === true;
      check('the scene: an older agent runs, one held program and the same one unheld under it', lives(heldId) && lives(unheldId) && lives(before), JSON.stringify({ out: d.out.slice(-200), ran: ranOf() }));
      dmNew = new DeviceManager({ dataDir: dataU, bundlePath: bundle, version, log: () => {} });   // the older one is not stopped before this link stands: a stop would end both windows itself
      const link = await dmNew.connect(), after = agentId(), log = inState('agentd.log');
      const oldGone = await until(() => !!before && PI.aliveIdentity(before) !== true);
      check('the agent\'s real update on the local road: landed, its successor started, another process at the shipped version, the old one gone', link.info.daemonVersion === version && verdictOf(/upgrade to [\d.]+ landed — re-exec/.test(log)) && verdictOf(/starting the successor/.test(log)) && !!after && !!before && String(after.pid) !== String(before.pid) && lives(after) && oldGone, log.split('\n').filter((l) => /upgrade|hand-over|starting/.test(l)).join('\n    '));
      const cut = await until(() => d.code !== null && unheld.code !== null && !lives(unheldId));
      check('RED CONTROL: started without the holder, as before this row, the same program is gone after that very update', cut && !!unheldId && !lives(unheldId), JSON.stringify({ code: unheld.code, unheld: unheldId }));
      check('over it the held program lives, the same pid and birth, though its window\'s link was cut', d.code !== null && lives(heldId), JSON.stringify({ code: d.code, held: heldId }));
      const e = await open(dmNew, { ...HOLD.againSpec({ sid: sidU }), kept: HOLD.HELD_WORD }), reached = await typed(e, 'k', '6b');
      check('the way back through the updated agent: `existing`, what is typed reaches the program, and its start line ran once', e.ready.existing === true && reached && ranOf().length === 3, JSON.stringify({ ready: e.ready, out: e.out.slice(-200), ran: ranOf() }));
      const su = HOLD.stopSpec({ sid: sidU }), ru = await dmNew.runCmd(su.cmd, [...su.args], { timeoutMs: 20000, env: { HOME }, ...by }), au = HOLD.parseStop(ru && ru.stdout);
      check('and its end asked for by its record through the updated agent: ENDED', !!au && au.answer === 'ENDED' && await until(() => !!heldId && !lives(heldId)), JSON.stringify(au));
    } finally {
      for (const m of [dmOld, dmNew]) { try { m?.stop(); } catch { } }
      endAgent(path.join(rootU, 'state'), 'SIGTERM'); for (const id of [heldId, unheldId]) endId(id, 'SIGKILL');   // by birth: what has ended is not signalled; the holder ends with its program
      process.env.VIBESPACE_AGENTD_ROOT = rootWas;
    }

    // WHAT AN AGENT LEAVES OPEN (主开发 r15737). node-pty's end of a terminal carries no close-on-exec: what the agent starts after it keeps that
    // terminal open, so an agent that went without ending its terminals left the window's client on one nobody reads (docs/kb-bugfix-invariants.md,
    // the dead bridge). Four scenes and beside each its red copy, judged by what lives:
    // (a) the agent's update ends its terminals, held clients and unheld programs alike; (b) a drop while the window reads nothing ends the
    // client too, though a later window keeps its terminal open; (c) an agent KILLED could end nothing: the way back ends the client it left, by its birth; (v) a successor that does not
    // start: nothing is ended, the agent stays and its windows go on
    console.log('— B-fb3d: an agent that leaves ends the terminals it holds; what a killed one left, the way back ends —');
    const talk = path.join(tmp, 'talk.cjs'), rd = (f) => { try { return fs.readFileSync(f, 'latin1'); } catch { return ''; } }, n = (f) => Number(rd(f + '.n')) || 0, lives = (id) => !!id && PI.aliveIdentity(id) === true;
    fs.writeFileSync(talk, `const fs = require('fs'), f = process.argv[2]; fs.writeFileSync(f + '.pid', String(process.pid)); let n = 0; process.stdin.setRawMode(true); fs.writeSync(1, 'HELD_UP\\n');
process.stdin.on('data', (d) => { fs.writeSync(1, 'GOT_' + d.toString('hex') + '\\n'); if (d.includes(66)) setInterval(() => { for (let i = 0; i < 40; i++) fs.writeSync(1, 'L' + (++n) + ' ' + '.'.repeat(200) + '\\n'); fs.writeFileSync(f + '.t', String(n)); fs.renameSync(f + '.t', f + '.n'); }, 5); });`);
    const clientOf = (pid) => { const kid = rd(`/proc/${pid}/task/${pid}/children`).trim().split(/\s+/).find((p) => rd(`/proc/${p}/comm`).trim() === 'dtach'); return kid ? PI.identityOf(Number(kid)) : null; };
    const older = fs.readFileSync(olderBundle, 'utf8'), copyOf = (name, text) => { const f = path.join(tmp, name + '.js'); fs.writeFileSync(f, text); return f; };
    let rooms = 0;
    /** one agent on a root of its own: `fn` gets its hub and a way to make another; every process found is ended by its birth */
    const room = async (first, v, fn) => { const tag = 'left-' + (++rooms), root = path.join(tmp, tag), data = path.join(tmp, tag + '-data'), hubs = [], found = []; fs.mkdirSync(data); process.env.VIBESPACE_AGENTD_ROOT = root;
      const hub = (b, ver) => { const m = new DeviceManager({ dataDir: data, bundlePath: b, version: ver, log: () => {} }); hubs.push(m); return m; };
      const win = async (m, spec) => { const h = await m.openSession({ ...spec, cols: 80, rows: 24, cwd: HOME, env: { HOME } }), w = { h, out: '', last: 0, code: null, reads: true };
        h.onData = (b) => { const t = b.toString('utf8'); w.out = (w.out + t).slice(-4000); for (const x of t.matchAll(/L(\d+) /g)) w.last = Math.max(w.last, Number(x[1])); if (spec.manualCredit && w.reads) h.credit(b.length); }; w.ready = await h.ready; h.onExit = (c) => { w.code = c; }; return w; };
      const up = async (m, k, unheld, more) => { const f = path.join(HOME, tag + k), sid = `${tag}${k}-${process.pid}`, line = `exec '${process.execPath}' '${talk}' '${f}'`, w = await win(m, { ...(unheld ? { cmd: 'sh', args: ['-lc', line] } : HOLD.startSpec({ sid, conversationId: '', command: line })), ...more });
        w.f = f; w.sid = sid; await until(() => w.out.includes('HELD_UP') && (unheld || (fs.existsSync(path.join(HOME, '.vibespace/hold', w.sid, 'p')) && !!clientOf(w.ready.pid)))); w.prog = PI.identityOf(Number(rd(f + '.pid')) || 0); w.client = unheld ? null : clientOf(w.ready.pid); found.push(w.prog, w.client); return w; };
      const busy = (w) => { w.h.write('B'); return until(() => w.last > 400); };
      const agent = () => { try { const b = JSON.parse(rd(path.join(root, 'state/agentd.birth'))); return PI.identityFromToken(Number(b.pid), String(b.start), String(b.boot || '')); } catch { return null; } };
      /** the way back, and whether it shows what the program writes from here on */
      const back = async (m, w, spec = HOLD.againSpec({ sid: w.sid })) => { const at = n(w.f), e = await win(m, { ...spec, kept: HOLD.HELD_WORD }); e.shows = await until(() => e.last > at + 400); found.push(clientOf(e.ready.pid)); return e; };
      try { return await fn({ root, hub, m: hub(first, v), up, busy, agent, back }); }
      finally { for (const m of hubs) { try { m.stop(); } catch { } } endAgent(path.join(root, 'state'), 'SIGTERM'); for (const id of found) endId(id, 'SIGKILL'); process.env.VIBESPACE_AGENTD_ROOT = rootWas; } };

    const update = (first) => room(first, OLDER, async ({ hub, m, up, busy, agent, back }) => {
      const p = await up(m, 'p'), u = await up(m, 'u', true), was = agent(), scene = await busy(p) && lives(p.client) && lives(u.prog) && lives(was), next = hub(bundle, version), link = await next.connect();
      const updated = link.info.daemonVersion === version && await until(() => !lives(was)), client = await until(() => !lives(p.client), 40) ? 'gone' : 'left', unheld = await until(() => !lives(u.prog), 40) ? 'gone' : 'left', at = n(p.f), writes = await until(() => n(p.f) > at + 2000);
      await until(() => p.code !== null && u.code !== null, 40); return { scene, updated, held: lives(p.prog), client, unheld, writes, codes: [p.code, u.code], shows: (await back(next, p)).shows }; });
    const a1 = await update(olderBundle);
    check('(a) the agent\'s update, a held program writing and an unheld one beside it: the old window\'s client is gone and so is the unheld program, the held one writes on with no window, and the way back shows it', a1.scene && a1.updated && a1.held && a1.client === 'gone' && a1.unheld === 'gone' && a1.writes && a1.shows, JSON.stringify(a1));
    const a0 = await update(copyOf('agentd-older-leaves', anchored(older, /TERMS\d*\.endAll\(\)/, 'null', 'an exit that ends no terminal', { count: 2 })));
    check('RED (an agent that leaves without ending its terminals, a copy): after the same update the client and the unheld program are left', a0.scene && a0.updated && a0.client === 'left' && a0.unheld === 'left', JSON.stringify(a0));
    // …and neither end is told as a program's own: each window meets a lost link (-1) and asks the way back what became of it
    check('(a) both windows meet a lost link, no exit of a program', a1.codes.join() === '-1,-1', JSON.stringify(a1.codes));
    const a2 = await update(copyOf('agentd-older-tells', anchored(anchored(older, /if \(!TERMS\d*\.leaving\)(?=\s*mux\d*\.control\(\{ op: ["']session-exit["'])/, '', 'an exit told by an agent that leaves'), /\bwaitMs = 400\b/, 'waitMs = 8000', 'time enough to hear it')));
    check('RED (a leaving agent that tells it, a copy): a window reads its program as over', a2.scene && a2.updated && a2.codes.some((c) => c !== -1 && c !== null), JSON.stringify(a2));

    const drop = (first) => room(first, version, async ({ hub, m, up, busy, back }) => {
      const p = await up(m, 'p', false, { manualCredit: true }), q = await up(m, 'q'), scene = await busy(p) && lives(p.client) && lives(q.client); p.reads = false; let last = -1, same = 0; const full = await until(() => { const now = n(p.f); same = now === last ? same + 1 : 0; last = now; return same >= 10; });
      m.stop(); const client = await until(() => !lives(p.client), 40) ? 'gone' : 'left', at = n(p.f), writes = await until(() => n(p.f) > at + 2000);
      return { scene, full, held: lives(p.prog), client, writes, shows: (await back(hub(bundle, version), p)).shows }; });
    const b1 = await drop(bundle);
    check('(b) the link drops while the window reads nothing (its terminal paused): the client is gone, the held program writes on, and the way back shows it', b1.scene && b1.full && b1.held && b1.client === 'gone' && b1.writes && b1.shows, JSON.stringify(b1));

    const b0 = await drop(copyOf('agentd-drop-unread', anchored(fs.readFileSync(bundle, 'utf8'), /\bs\d*\.out\.end\(\);/, '', 'a paused terminal not read on as it is ended')));
    check('RED (not read on as it is ended, a copy): the client is left, in a write that nobody takes', b0.scene && b0.full && b0.client === 'left', JSON.stringify(b0));

    const killed = (spec) => room(bundle, version, async ({ root, hub, m, up, busy, agent, back }) => {
      const p = await up(m, 'p'), q = await up(m, 'q'), was = agent(), scene = await busy(p) && lives(q.client); endAgent(path.join(root, 'state'), 'SIGKILL'); const over = await until(() => !lives(was)); m.stop(); await sleep(500);
      const left = lives(p.client), e = await back(hub(bundle, version), p, spec && spec(p.sid)); return { scene, over, left, held: lives(p.prog), client: lives(p.client) ? 'left' : 'gone', shows: e.shows, existing: e.ready.existing === true }; });
    const c1 = await killed();
    check('(c) an agent KILLED with a later window open leaves the first one\'s client: the way back ends it, by its birth, and shows what the program writes', c1.scene && c1.over && c1.left && c1.held && c1.client === 'gone' && c1.shows && c1.existing, JSON.stringify(c1));
    const c0 = await killed((sid) => { const s = HOLD.againSpec({ sid }); return { ...s, args: s.args.map((x) => (x === HOLD._texts.AGAIN ? anchored(x, 'vs_hold_left; vs_hold_state; ', 'LU=; ', 'a way back that ends no client') : x)) }; });
    check('RED (a way back that ends no client, a copy): the client is still there', c0.scene && c0.over && c0.left && c0.client === 'left', JSON.stringify(c0));

    // (v) the agent runs from a node of its own, taken away before the update: its successor cannot start
    const stayNode = path.join(tmp, 'stay-node'); fs.copyFileSync(fs.realpathSync(process.execPath), stayNode); fs.chmodSync(stayNode, 0o755);
    const stays = (first) => room(first, OLDER, async ({ root, hub, m, up, agent }) => {
      const { spawn } = await import('node:child_process'), own = root + '-node'; fs.linkSync(stayNode, own); m._ensureLocalToken();
      spawn(own, [first], { detached: true, stdio: 'ignore', env: { ...process.env, VIBESPACE_AGENTD_ROOT: root } }).unref(); await until(() => fs.existsSync(path.join(root, 'state/agentd.sock')) && !!agent());
      const p = await up(m, 'p'), u = await up(m, 'u', true), was = agent(), scene = lives(p.client) && lives(u.prog) && lives(was); fs.unlinkSync(own);
      const next = hub(bundle, version); next.connect().catch(() => {}); const said = await until(() => rd(path.join(root, 'state/agentd.log')).includes('upgrade hand-over: the successor did not start') || !lives(was), 200);
      const typedIn = async (w) => { w.out = ''; w.h.write('k'); return until(() => w.out.includes('GOT_6b'), 40); };
      const agentLeft = await until(() => !lives(was), 20);   // a leaving agent has 400 ms for its terminals
      return { scene, said, agent: !agentLeft, client: lives(p.client), unheld: lives(u.prog), codes: [p.code, u.code], typed: lives(was) ? [await typedIn(p), await typedIn(u)] : null }; });
    const v1 = await stays(olderBundle);
    check('(v) an update whose successor does not start: the same agent stays, nothing is ended, and what is typed reaches the held program and the unheld one in their own windows', v1.scene && v1.said && v1.agent && v1.client && v1.unheld && v1.codes.every((x) => x === null) && !!v1.typed && v1.typed.every(Boolean), JSON.stringify(v1));
    const v0 = await stays(copyOf('agentd-older-early', anchored(older, /(\n\s*)let started = false;(\s*try \{\s*started = spawnNext\(\) !== false;)/, '$1exit(0); return;$1let started = false;$2', 'an exit before the start is asked')));
    check('RED (an agent that leaves before it asks for the start, a copy): that agent and the unheld program are gone', v0.scene && !v0.agent && !v0.unheld, JSON.stringify(v0));
  }
}

// ── THE DAEMON IS A SECOND HOLDER OF THE SERVER ENV (2026-09-14, the P0b
// round-1 verifier's HIGH) ────────────────────────────────────────────────
// `DeviceManager._spawnLocal` used to spawn the daemon with `{...process.env}`
// and `agentd.spawnEnv()` laid the server's sanitized session env OVER the
// daemon's `process.env` — so a pipe-session claude's /proc/<pid>/environ
// carried the full cluster integration secret a PREVIOUS server life had
// handed the daemon (measured on a worktree server; the daemon survives
// restarts by design, so a WITHDRAWN default kept flowing into new sessions).
// Two layers, each with its own control: ① the daemon is BORN sanitized
// (src/agent-env.js `daemonEnv`), ② every daemon child spawn merges over a
// sanitized base whatever the daemon itself holds — proved on a daemon
// spawned BY HAND with the secret (a previous-life daemon), with a PRE-FIX
// copy of the bundle (the raw `process.env` base) as the control that hands
// it down.
console.log('— the daemon is a second holder: a cluster secret in the server env reaches neither the daemon nor its children —');
if (!fs.existsSync('/proc/self/environ')) {
  console.log('  · SKIP: no /proc — the environ assertions need procfs (Linux only)');
} else {
  const { spawn } = await import('node:child_process');
  const { agentEnv, daemonEnv, DAEMON_ENV_KEEP, AGENT_ENV_KEEP } = require('../src/agent-env.js');
  const SECRET = 'CLUSTERSECRET-fk-' + 'Q7f3'.repeat(5) + 'ZZ9';   // 40 chars, unmistakable
  check('the synthetic secret is 40 chars', SECRET.length === 40, String(SECRET.length));
  const PROBE = 'env | grep -c -e VIBESPACE_INTEGRATION -e CLUSTERSECRET; env | grep -c VS_CANARY_KEEP; echo PROBE_DONE; sleep 1';
  const countsOf = (out) => { const m = out.match(/^(\d+)\r?\n(\d+)\r?\nPROBE_DONE/m); return m ? { secret: Number(m[1]), canary: Number(m[2]) } : null; };
  const readPid = (root) => Number(fs.readFileSync(path.join(root, 'state', 'agentd.pid'), 'utf8'));
  const waitFor = async (pred, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(100); } return pred(); };
  const spawnProbe = async (dmX, label) => {
    let out = '';
    const h = await dmX.openSession({ cmd: '/bin/sh', args: ['-c', PROBE], cols: 80, rows: 24, env: { ...agentEnv(process.env), TERM: 'xterm' } });
    h.onData = (b) => { out += b.toString('utf-8'); };
    await h.ready;
    await waitFor(() => /PROBE_DONE/.test(out), 4000);
    const c = countsOf(out);
    check(`${label}: the probe child ran and reported (raw ${JSON.stringify(out.slice(0, 40))})`, !!c, out.slice(0, 200));
    try { h.kill(); } catch {}
    return c || { secret: -1, canary: -1 };
  };
  // the server env for this leg: the secret in BOTH cluster forms + a canary
  // that MUST survive the strip (a zero that comes from a probe that saw
  // nothing proves nothing)
  process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY = SECRET;
  process.env.VIBESPACE_INTEGRATIONS = JSON.stringify([{ id: 'fake', values: { apiKey: SECRET } }]);
  process.env.VS_CANARY_KEEP = 'canary-1';
  check('CONTROL: the server env really carries the secret before the strip', process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY === SECRET && verdictOf(JSON.stringify(process.env).includes(SECRET)));
  check('agentEnv() drops both cluster forms and keeps the canary (the orchestrator half)', !('VIBESPACE_INTEGRATION_FAKE_APIKEY' in agentEnv(process.env)) && !('VIBESPACE_INTEGRATIONS' in agentEnv(process.env)) && agentEnv(process.env).VS_CANARY_KEEP === 'canary-1');
  const d = daemonEnv(process.env);
  check('daemonEnv() drops them too and keeps exactly the daemon tier\'s own names on top of the agent set', !('VIBESPACE_INTEGRATION_FAKE_APIKEY' in d) && !('VIBESPACE_INTEGRATIONS' in d) && d.VIBESPACE_NODE_MODULES === process.env.VIBESPACE_NODE_MODULES && d.VIBESPACE_AGENTD_ROOT === process.env.VIBESPACE_AGENTD_ROOT && d.VS_CANARY_KEEP === 'canary-1');
  // the keep set is DERIVED from the daemon tier's own reads — a name it reads but the set omits would break the daemon loudly, a name it keeps but nothing reads is a holder for nothing
  // r4210 / r4217 (主开发, the hosted run of 2.369.419): THE DAEMON TIER IS THE DEVICE AGENT'S REAL CLOSURE — every source file the
  // build bundles into it: the bundle's OWN input list (esbuild's metafile, built by build:agentd's own plan — scripts/agentd-bundle.mjs
  // buildPlan — with the same stamp; nothing written), not the folder src/agentd: the fs worker's ops (src/dir-ops.js, required at
  // agentd.js) read VIBESPACE_DIROPS_TEST, and a walk of the folder alone called that kept name «extra». The folder's files the
  // agent does not require (attach-cli, chan-duplex, chan-socket, client: the hub's and the session's sides) are not walked
  const planD = buildPlan(JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8')).scripts);
  const metaD = await require('esbuild').build({ entryPoints: [path.join(repo, planD.entry)], absWorkingDir: repo, write: false, metafile: true, logLevel: 'error', plugins: [stampPlugin(version)], ...planD.options });
  const daemonFiles = Object.keys(metaD.metafile.inputs).map((k) => k.split(path.sep).join('/')).filter((k) => !/(^|\/)node_modules\//.test(k) && /\.[cm]?js$/.test(k) && fs.existsSync(path.join(repo, k)));
  check(`the daemon tier's files are the bundle's own input list (${daemonFiles.length} source files): the entry, the fs worker's ops outside src/agentd, and none of the folder's files the agent does not require`, gateOf(daemonFiles.includes('src/agentd/agentd.js')) && gateOf(daemonFiles.includes('src/dir-ops.js')) && !daemonFiles.includes('src/agentd/attach-cli.js') && !daemonFiles.includes('src/agentd/client.js'), daemonFiles.filter((f) => !f.startsWith('src/agentd/')).slice(0, 12).join(', '));
  const readByDaemonTier = new Set();
  for (const f of daemonFiles) {
    for (const m of fs.readFileSync(path.join(repo, f), 'utf8').matchAll(/process\.env\.(VIBESPACE_[A-Z_]+)/g)) readByDaemonTier.add(m[1]);
  }
  // THE SET-ASIDE TABLE: names the closure READS that are never kept, each with its own law below (the keep set lacks it, the daemon's
  // environment builder drops it); r4217 (5): a name set aside must be READ by the closure — set aside and not read is red
  const setAside = [];
  const aside = (n) => { setAside.push([n, readByDaemonTier.has(n)]); readByDaemonTier.delete(n); };
  // lane pairing (verify-r3 B-inst, the .197 integration): the installer's pairing tokens reach a daemon through ITS OWN
  // environment ONCE — agentd.js reads and deletes them at boot. They are read but NEVER kept: a server-spawned daemon
  // must never inherit a token, so they leave the derived set here and the keep set is asserted to lack them
  for (const n of ['VIBESPACE_DIAL_TOKEN', 'VIBESPACE_HOST_TOKEN']) aside(n);
  // lane win-device-boot-hidden: the console self-heal's mark is ONE hop — the successor is spawned WITH it explicitly
  // (startSuccessor's env), so it is read but never kept: no session and no later re-exec inherits it
  aside('VIBESPACE_AGENTD_HIDDEN');
  // B-43ba (主开发 r10388): the installer's mark that a SUPERVISOR starts this agent again (its unit's line) — read from the agent's OWN
  // environment, NEVER kept: a successor, a session, or the hub's own local agent (born of a hub under run.sh, whose environment holds
  // the hub's VIBESPACE_SUPERVISED=1) must never read it as theirs — a wrong «supervised» is an agent that exits with nobody to start it
  aside('VIBESPACE_SUPERVISED');
  check('the supervisor mark VIBESPACE_SUPERVISED is in neither keep set and daemonEnv drops it: it never reaches a successor, a session or the hub\'s local agent', !DAEMON_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !AGENT_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !('VIBESPACE_SUPERVISED' in daemonEnv({ ...process.env, VIBESPACE_SUPERVISED: '1' })));
  check('the console self-heal\'s mark VIBESPACE_AGENTD_HIDDEN is NOT in DAEMON_ENV_KEEP and daemonEnv drops it (one hop)', !DAEMON_ENV_KEEP.has('VIBESPACE_AGENTD_HIDDEN') && !('VIBESPACE_AGENTD_HIDDEN' in daemonEnv({ ...process.env, VIBESPACE_AGENTD_HIDDEN: '1' })));
  check('the pairing tokens the daemon reads ONCE from its own environment are NEVER in DAEMON_ENV_KEEP (a server-spawned daemon never inherits one)', !DAEMON_ENV_KEEP.has('VIBESPACE_DIAL_TOKEN') && !DAEMON_ENV_KEEP.has('VIBESPACE_HOST_TOKEN') && !('VIBESPACE_DIAL_TOKEN' in daemonEnv({ ...process.env, VIBESPACE_DIAL_TOKEN: 'x', VIBESPACE_HOST_TOKEN: 'y' })) && !('VIBESPACE_HOST_TOKEN' in daemonEnv({ ...process.env, VIBESPACE_DIAL_TOKEN: 'x', VIBESPACE_HOST_TOKEN: 'y' })));
  // r4217 (主开发, ruling on this train — TESTS ONLY): two more names the closure reads, READ NEVER KEPT, each row asserting the
  // opposite law (the keep set LACKS it, daemonEnv DROPS it) with its reason: a name added to the keep set without changing its row
  // and its reason goes red here — never a name exempted by hand
  const READ_NEVER_KEPT = [
    ['VIBESPACE_APP_SYSTEM', "the chart's app system switch (src/app-system-serve.js, reached through desktop-serve.js and app-serve.js): a device agent never turns the app system on from a name it inherited"],
    ['VIBESPACE_USAGE_CURSOR', "the usage cursor file's place (src/usage-walker.js): a suite's own seam for the walker run in the suite's process; an agent keeps its cursor in its own place"],
  ];
  for (const [n, why] of READ_NEVER_KEPT) {
    check(`${n} is READ by the agent's closure and NEVER kept: DAEMON_ENV_KEEP lacks it and daemonEnv drops it — ${why}`, gateOf(readByDaemonTier.has(n)) && !DAEMON_ENV_KEEP.has(n) && !AGENT_ENV_KEEP.has(n) && !(n in daemonEnv({ ...process.env, [n]: '1' })), `read ${readByDaemonTier.has(n)} · kept ${DAEMON_ENV_KEEP.has(n)} · handed down ${n in daemonEnv({ ...process.env, [n]: '1' })}`);
    aside(n);
  }
  check(`every name the set-aside table holds is READ by the agent's closure (${setAside.map(([n]) => n).join(', ')}) — a row for a name nothing reads is a row for nothing`, setAside.length === 6 /* B-43ba: + VIBESPACE_SUPERVISED, the product's mark (read by supervisorOf, never handed on) */ && verdictOf(setAside.every(([, r]) => r)), setAside.filter(([, r]) => !r).map(([n]) => n).join(',') || `${setAside.length} rows`);
  const missing = [...readByDaemonTier].filter((n) => !DAEMON_ENV_KEEP.has(n));
  const extra = [...DAEMON_ENV_KEEP].filter((n) => !AGENT_ENV_KEEP.has(n) && !readByDaemonTier.has(n));
  check(`DAEMON_ENV_KEEP = AGENT_ENV_KEEP ∪ every VIBESPACE_* the daemon tier reads (${[...readByDaemonTier].sort().join(', ')})`, !missing.length && !extra.length, `missing: ${missing.join(',') || '-'} extra: ${extra.join(',') || '-'}`);

  // ① a daemon born from the REAL _spawnLocal under that env
  const root1 = path.join(tmp, 'holder-1');
  process.env.VIBESPACE_AGENTD_ROOT = root1;
  const dm4 = new DeviceManager({ dataDir, bundlePath: bundle, version, nodeModules: path.join(repo, 'node_modules'), log: () => {} });
  dm4.installLocal();
  await dm4.connect();
  const pid1 = readPid(root1);
  const denv1 = fs.readFileSync(`/proc/${pid1}/environ`, 'latin1');
  check('POSITIVE CONTROL: the daemon environ is readable and carries the canary', verdictOf(denv1.includes('VS_CANARY_KEEP=canary-1')));
  check('①  the daemon\'s OWN environ carries neither the name nor the secret (born sanitized)', !denv1.includes('VIBESPACE_INTEGRATION') && !denv1.includes(SECRET));
  check('①  …and still carries what the daemon tier reads (root + node_modules)', gateOf(denv1.includes('VIBESPACE_AGENTD_ROOT=')) && verdictOf(denv1.includes('VIBESPACE_NODE_MODULES=')));
  const c1 = await spawnProbe(dm4, '① pty child of the born-sanitized daemon');
  check('①  a pty session child sees 0 secret lines and the canary', c1.secret === 0 && c1.canary === 1, JSON.stringify(c1));
  let pout = '';
  const p1 = await dm4.openPipeSession({ sid: 'holder-pipe-1', cmd: '/bin/sh', args: ['-c', PROBE.replace('; sleep 1', '')], cwd: tmp, env: agentEnv(process.env) });
  p1.onData = (b) => { pout += b.toString('utf-8'); };
  await p1.ready; await waitFor(() => /PROBE_DONE/.test(pout), 4000);
  const cp = countsOf(pout);
  check('①  a PIPE-session child (the R6 final form) sees 0 secret lines and the canary', gateOf(cp) && cp.secret === 0 && cp.canary === 1, JSON.stringify(cp) + ' raw ' + JSON.stringify(pout.slice(0, 80)));
  dm4.stop();

  // ② a daemon from a PREVIOUS LIFE that HOLDS the secret: spawned by hand
  //    with it in its env (what every daemon born under the old client.js is),
  //    the NEW bundle's spawnEnv() still refuses to hand it down
  const bootHeld = async (tag, bundlePath) => {
    const root = path.join(tmp, tag);
    process.env.VIBESPACE_AGENTD_ROOT = root;
    const dmX = new DeviceManager({ dataDir, bundlePath, version, nodeModules: path.join(repo, 'node_modules'), log: () => {} });
    dmX._ensureLocalToken();                 // the daemon reads the token file fresh on every hello
    const child = spawn(process.execPath, [bundlePath], { detached: true, stdio: 'ignore', env: { ...process.env, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_INTEGRATION_FAKE_APIKEY: SECRET } });
    child.unref();
    const up = await waitFor(() => fs.existsSync(path.join(root, 'state', 'agentd.sock')) && fs.existsSync(path.join(root, 'state', 'agentd.pid')), 8000);
    check(`${tag}: the hand-spawned daemon came up`, verdictOf(up));
    await dmX.connect();
    const pid = readPid(root);
    const denv = fs.readFileSync(`/proc/${pid}/environ`, 'latin1');
    check(`${tag}: FIXTURE CONTROL — this daemon really HOLDS the secret in its own environ`, verdictOf(denv.includes(`VIBESPACE_INTEGRATION_FAKE_APIKEY=${SECRET}`)));
    return dmX;
  };
  const dm5 = await bootHeld('holder-2-held', bundle);
  const c2 = await spawnProbe(dm5, '② child of a previous-life daemon (fixed spawnEnv)');
  check('②  the FIXED spawnEnv hands a HELD secret to no child (0 secret lines, canary intact)', c2.secret === 0 && c2.canary === 1, JSON.stringify(c2));
  dm5.stop();

  // ③ CONTROL: the PRE-FIX base (`...process.env` under the server env) on
  //    the same held daemon hands it straight down — the leg can go red
  const bundleSrc = fs.readFileSync(bundle, 'utf8');
  // esbuild re-spells the source line (`...(extra || {})` loses its parens), so
  // the anchor is a regex over the BUNDLE and the source pin (its ANCHOR, in the
  // fast scripts/test-agentd-session-pins.mjs since B-94d3) keeps the source
  // spelling; both must hit exactly once
  const BUNDLE_RE = /const merged = \{ \.\.\.daemonEnv\(process\.env\), \.\.\.\(?extra \|\| \{\}\)? \};/g;
  check('the built bundle carries the sanitized spawnEnv base exactly once (patch anchor)', (bundleSrc.match(BUNDLE_RE) || []).length === 1, String((bundleSrc.match(BUNDLE_RE) || []).length));
  const preBundle = path.join(tmp, 'agentd-prefix.js');
  fs.writeFileSync(preBundle, bundleSrc.replace(BUNDLE_RE, 'const merged = { ...process.env, ...(extra || {}) };'));
  const dm6 = await bootHeld('holder-3-prefix', preBundle);
  const c3 = await spawnProbe(dm6, '③ child of a previous-life daemon (PRE-FIX spawnEnv)');
  check('③  PRE-FIX CONTROL: the raw `process.env` base hands the held secret to the child (≥ 1 secret line) — the shape the verifier measured on a real claude', c3.secret >= 1, JSON.stringify(c3));
  dm6.stop();

  // (the daemon tier's wiring pins — MOVED to the fast scripts/test-agentd-session-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  delete process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY; delete process.env.VIBESPACE_INTEGRATIONS; delete process.env.VS_CANARY_KEEP;
}

console.log('— lane device-node-version: the hello says the node the daemon runs on —');
{
  const { spawn } = await import('node:child_process');
  const DR = require('../src/device-runtime.js');
  const waitFor = async (pred, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(100); } return pred(); };
  const rt0 = runtimes[0];
  check('the hello-ack\'s runtime reached the construction site: node = the daemon\'s process.version, openssl = its process.versions.openssl, its platform',
    !!rt0 && rt0.node === process.version && rt0.openssl === process.versions.openssl && rt0.platform === (['darwin', 'linux', 'win32'].includes(process.platform) ? process.platform : null), JSON.stringify(rt0));
  check('…own = false: this daemon runs this box\'s node, not its root\'s <root>/node (the installer never replaces such a node)', !!rt0 && rt0.own === false, JSON.stringify(rt0));
  // a daemon on the installer's OWN node: this node copied to <root>/node/bin/node, the daemon started from it
  const boot = async (tag, bundlePath, nodeBin) => {
    const root = path.join(tmp, tag);
    process.env.VIBESPACE_AGENTD_ROOT = root;
    const seen = [];
    const dmX = new DeviceManager({ dataDir, bundlePath, version, nodeModules: path.join(repo, 'node_modules'), log: () => {}, onRuntime: (rt) => seen.push(rt) });
    dmX._ensureLocalToken();
    const child = spawn(nodeBin, [bundlePath], { detached: true, stdio: 'ignore', env: { ...process.env, VIBESPACE_AGENTD_ROOT: root } });
    child.unref();
    const up = await waitFor(() => fs.existsSync(path.join(root, 'state', 'agentd.sock')) && fs.existsSync(path.join(root, 'state', 'agentd.pid')), 8000);
    check(`${tag}: the daemon came up`, verdictOf(up));
    await dmX.connect();
    await waitFor(() => seen.length > 0, 3000);
    dmX.stop();
    return seen[0] || null;
  };
  const ownRoot = path.join(tmp, 'own-node');
  fs.mkdirSync(path.join(ownRoot, 'node', 'bin'), { recursive: true });
  const ownNode = path.join(ownRoot, 'node', 'bin', 'node');
  fs.copyFileSync(fs.realpathSync(process.execPath), ownNode); fs.chmodSync(ownNode, 0o755);
  const rtOwn = await boot('own-node', bundle, ownNode);
  check('a daemon started from its root\'s <root>/node/bin/node says own = true (the installer\'s own node — re-running it replaces that one)', !!rtOwn && rtOwn.own === true && rtOwn.node === process.version, JSON.stringify(rtOwn));
  // AN OLDER DAEMON: the same bundle without the three fields (a daemon from before them — or before nodeVersion)
  const bsrc = fs.readFileSync(bundle, 'utf8');
  const FIELDS = /nodeVersion: process\.version,\s*openssl: process\.versions\.openssl,\s*nodeOwn: nodeOwn\(\),/g;
  check('the built bundle carries the hello-ack\'s three runtime fields exactly once (patch anchor)', (bsrc.match(FIELDS) || []).length === 1, String((bsrc.match(FIELDS) || []).length));
  const oldBundle = path.join(tmp, 'agentd-no-runtime.js');
  fs.writeFileSync(oldBundle, bsrc.replace(FIELDS, ''));
  const rtOld = await boot('old-daemon', oldBundle, process.execPath);
  const vOld = DR.runtimeVerdict(rtOld || {});
  check('an OLDER daemon (no runtime fields): the client still calls the door, every field not said ⇒ the floor table\'s `unknown` — no chip',
    !!rtOld && rtOld.node === null && rtOld.openssl === null && rtOld.own === null && vOld.state === 'unknown' && vOld.fix === null, JSON.stringify({ rtOld, vOld }));
}

// restore version stamp + cleanup
endDaemonsAndWait(tmp);   // B-a2fc slice A2: the WHOLE root — each leg's own agent too, each by its own birth record, waited until it is gone
// the daemon just got SIGTERM and may still be writing its state files while
// the recursive rm walks the tree — ENOTEMPTY blocked a push (2.369.109);
// rmSync retries on ENOTEMPTY/EBUSY when asked to
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall agentd M1 session tests passed');
process.exit(0);
