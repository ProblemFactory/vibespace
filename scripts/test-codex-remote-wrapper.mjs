#!/usr/bin/env node
// E2E for codex-chat-wrapper's REMOTE MODE (2.139.0, B-0588): a minimal
// JSON-RPC app-server stub runs under the REAL vibespace-remote-keeper; the
// wrapper attaches through `keeper run <sid> __VS_OFFSET__ -- …` exactly like
// the ssh inner command. Verifies: handshake completes through the keeper,
// transport death → reconnect WITHOUT re-initializing (handshake-once — a
// re-init would fork the remote thread), byte-offset continuation, and the
// _remote_exit sentinel finalizing the wrapper.
// Run: node scripts/test-codex-remote-wrapper.mjs
import './scratch.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { PI, endId } from './lib/ends-by-identity.mjs';   // 主开发 r9023: the epipe scene's transport ended by identity
import { heldEnds, armEnds, recordedBirths } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16009): an end goes by the number AND the start, and its answer is read
const dir = path.dirname(fileURLToPath(import.meta.url));
const KEEPER = path.join(dir, '..', 'data', 'bin', 'vibespace-remote-keeper');
const WRAPPER = path.join(dir, '..', 'data', 'bin', 'codex-chat-wrapper.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cxrw-'));
const SID = 'cxtest-1';

// Minimal app-server: answers every request by id; counts initialize calls
// into a side file (handshake-once assertion); emits a notification per
// answered request; exits 9 on a {"method":"__quit__"} line.
const STUB = `
const fs = require('fs');
let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => {
  b += d;
  let i;
  while ((i = b.indexOf('\\n')) !== -1) {
    const line = b.slice(0, i); b = b.slice(i + 1);
    if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.method === '__quit__') process.exit(9);
    if (m.method === 'initialize') fs.appendFileSync('${tmp.replace(/\\/g, '/')}/initcount', 'x');
    if (m.id !== undefined && m.method) {
      const result = m.method === 'thread/start' ? { thread: { id: 'th-stub-1' } } : {};
      process.stdout.write(JSON.stringify({ id: m.id, result }) + '\\n');
    }
  }
});
setInterval(() => {}, 1e3);
`;

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { endKnown, endOwn, endRest } = heldEnds((name, answer) => check(name, false, JSON.stringify(answer)));
/** each wrapper of this suite, by its handle, with its side file (what it runs) and its keeper's record where it has one: once more on every road out (主开发 r16427) */
const WRAPPERS = [];
armEnds(() => { for (const [c, side, record] of WRAPPERS) { endOwn(c, 'a wrapper of this suite'); for (const [id, what] of [...recordedBirths(side, { child: 'what a wrapper runs' }), ...(record ? recordedBirths(record, { keeper: 'the keeper', child: 'the stand-in app-server' }) : [])]) endKnown(id, what); } });
const buf = path.join(tmp, 's.buf');
const metaF = path.join(tmp, 's.meta');
const readMeta = () => { try { return JSON.parse(fs.readFileSync(metaF, 'utf8')); } catch { return null; } };
const readBuf = () => { try { return fs.readFileSync(buf, 'utf8'); } catch { return ''; } };

console.log('— codex remote wrapper: handshake through the keeper —');
const w = spawn(process.execPath, [
  WRAPPER, buf, metaF,
  process.execPath, KEEPER, 'run', SID, '__VS_OFFSET__', '--', process.execPath, '-e', STUB,
], {
  env: {
    ...process.env,
    VIBESPACE_KEEPER_DIR: tmp,
    VIBESPACE_REMOTE_SID: SID,
    CODEX_WEBUI_CWD: '/definitely/not/a/local/path', // remote path — spawn must not use it locally
  },
  stdio: ['pipe', 'pipe', 'pipe'],
});
WRAPPERS.push([w, metaF, path.join(tmp, SID + '.json')]);
w.outText = '';
w.stdout.on('data', (d) => { w.outText += d; });
w.stderr.on('data', () => {});
let m1 = null; // poll: fixed sleeps flake under sweep load
for (let i = 0; i < 40 && !(m1?.threadId); i++) { await sleep(300); m1 = readMeta(); }
check('spawn survived the remote-only cwd (ENOENT trap)', w.exitCode === null, String(w.exitCode));
check('handshake completed (threadId adopted from thread/start)', gateOf(m1) && m1.threadId === 'th-stub-1', JSON.stringify(m1 && m1.threadId));
check('initialize sent exactly once', (fs.readFileSync(path.join(tmp, 'initcount'), 'utf8') || '').length === 1, '');
await sleep(1500); // the buffer persists on a 1s debounce — let it flush
check('_remote_state connected recorded', verdictOf(readBuf().includes('"_remote_state"')), '');

console.log('— transport death: reconnect, NO re-initialize —');
const km = JSON.parse(fs.readFileSync(path.join(tmp, SID + '.json'), 'utf8'));
// kill the wrapper's CHILD (the keeper-run attach = the "ssh"), daemon+stub live on
const mw = readMeta(), wrapperChild = mw.childPid;   // its record names that child by number, start and boot
const attachId = PI.identityFromToken(Number(mw.childPid), String(mw.childStart || ''), String(mw.childBoot || ''));
const farOf = (who) => PI.identityFromToken(Number(km[`${who}Pid`]), String(km[`${who}Start`] || ''), String(km.bootId || ''));   // the keeper's record: itself and the stand-in it runs
const HELD = [[attachId, "the wrapper's first attach"], [farOf('keeper'), 'the keeper'], [farOf('child'), 'the stand-in app-server']];
endKnown(attachId, "the wrapper's first attach");
await sleep(3500); // backoff #1 = 1s, respawn, reattach
const m2 = readMeta(); HELD.push(...recordedBirths(metaF, { child: "the wrapper's second attach" }));
check('reconnected (fresh attach child)', m2.childPid !== wrapperChild && m2.childPid > 0, JSON.stringify({ was: wrapperChild, now: m2.childPid }));
check('stub app-server untouched by the pipe death', verdictOf((() => { try { process.kill(km.childPid, 0); return true; } catch { return false; } })()), '');
check('STILL exactly one initialize (handshake-once)', (fs.readFileSync(path.join(tmp, 'initcount'), 'utf8') || '').length === 1, '');

console.log('— remote end: sentinel finalizes the wrapper —');
w.stdin.write(JSON.stringify({ type: 'chat-input' }) + '\n'); // no-op poke (ignored shape)
// tell the stub to exit via a direct socket write (the wrapper path would need a real turn)
const net = await import('node:net');
const sock = net.connect(path.join(tmp, SID + '.sock'));
await new Promise((r) => sock.on('connect', r));
sock.write(JSON.stringify({ method: '__quit__' }) + '\n');
await sleep(2500);
check('wrapper exited with the remote exit code', w.exitCode === 9, String(w.exitCode));
const m3 = readMeta();
check('meta not streaming after finalize', gateOf(m3) && m3.streaming === false, JSON.stringify(m3 && m3.streaming));

try { sock.destroy(); } catch {}

// ── 主开发 r7736 (lane bl-chat-c): A TRANSPORT WHOSE INPUT IS GONE WHILE IT STILL RUNS. The wrapper's write into it fails (EPIPE); with
//    no listener on the transport's input that stream error ended the whole wrapper with 1, where its reconnect road was meant. Here
//    a stand-in transport answers the handshake, then CLOSES its input and lives 1.5 s more; a user turn is written to the wrapper only
//    once that close is a fact (a marker file, under a counted expiry). The write fails, the wrapper lives, the transport's end takes
//    the reconnect road, and the turn's line — queued again by the write's own callback — reaches the NEXT transport.
//    RED: the release's wrapper (no listener on the transport's input) ends 1 on that write, before any reconnect.
console.log('— a transport whose input is gone while it still runs: the failed write takes the reconnect road, never the wrapper\'s end (r7736) —');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const REPO = path.join(dir, '..');
  const epScene = async (wrapperFile, tag) => {
    const d = fs.mkdtempSync(path.join(tmp, 'epipe-' + tag + '-'));
    const EP = `
const fs = require('fs');
const D = ${JSON.stringify(d)};
const run = (() => { let n = 0; try { n = fs.readFileSync(D + '/runs', 'utf8').length; } catch {} fs.appendFileSync(D + '/runs', 'x'); return n; })();
process.stderr.write('[keeper] attached offset=0\\n');   // it says that it attached, as the keeper does (B-a134: a line is written to a transport that stands)
let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (x) => {
  b += x;
  let i;
  while ((i = b.indexOf('\\n')) !== -1) {
    const line = b.slice(0, i); b = b.slice(i + 1);
    if (!line.trim()) continue;
    fs.appendFileSync(D + '/in.' + run, line + '\\n');
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (m.id !== undefined && m.method) {
      const result = m.method === 'thread/start' ? { thread: { id: 'th-ep-1' } } : {};
      process.stdout.write(JSON.stringify({ id: m.id, result }) + '\\n');
      if (run === 0 && m.method === 'thread/start') setTimeout(() => process.exit(0), 100);   // the responder ENDS; the shell around it closes the input
    }
  }
});
process.stdin.on('end', () => process.exit(0));
setInterval(() => {}, 1e3);
`;
    // the TRANSPORT is a shell around that responder: once the responder ended (run 0) the shell CLOSES ITS INPUT FOR REAL (exec 0<&-:
    // no process holds the pipe's read end any more — Node keeps a process's own standard input open, so a responder that «destroyed»
    // its stdin left the write landing in the pipe: the box's first read, NOT FORMED) and lives 1.5 s more; the close is a marker file
    const SH = '"$EP_NODE" -e "$EP_SRC"; exec 0<&-; : > "$EP_DIR/closed"; sleep 1.5; exit 4';
    const w = spawn(process.execPath, [wrapperFile, path.join(d, 'e.buf'), path.join(d, 'e.meta'), 'sh', '-c', SH],
      { env: { ...process.env, VIBESPACE_REMOTE_SID: 'cxtest-epipe-' + tag, CODEX_WEBUI_CWD: '/definitely/not/a/local/path', EP_NODE: process.execPath, EP_SRC: EP, EP_DIR: d }, stdio: ['pipe', 'pipe', 'pipe'] });
    WRAPPERS.push([w, path.join(d, 'e.meta')]); w.stdout.on('data', () => { }); w.stderr.on('data', () => { });
    const ended = new Promise((r) => w.on('exit', (c) => r(c)));
    let closed = false;
    for (let i = 0; i < 150 && !closed; i++) { closed = fs.existsSync(path.join(d, 'closed')); if (!closed) await sleep(100); }   // the close, a FACT (15 s)
    let delivered = false, code = null;
    if (closed) {
      w.stdin.write(JSON.stringify({ type: 'chat-input', text: 'a turn written after the transport closed its input', msgId: 'ep-1' }) + '\n');
      const t0 = Date.now();
      while (Date.now() - t0 < 10000) {   // the turn's line at the NEXT transport, or the wrapper's end (a counted expiry: 10 s)
        try { delivered = /"method":"turn\/start"/.test(fs.readFileSync(path.join(d, 'in.1'), 'utf8')); } catch { }
        if (delivered || w.exitCode !== null) break;
        await sleep(100);
      }
      code = w.exitCode;
    }
    let journal = ''; try { journal = fs.readFileSync(path.join(d, 'codex-chat-wrapper.log'), 'utf8'); } catch { }
    // THE SCENE's END (主开发 r9023, the train's second hosted run: ENOTEMPTY at this suite's removal of epipe-real's folder): what writes
    // into the folder is the wrapper's TRANSPORT — the shell around the stand-in responder, and the responder — the wrapper's OWN children,
    // which the wrapper's end does not reach: they outlive it, the responder reads the dead wrapper's end of input and ends, and the shell
    // then writes its `closed` marker HERE (and lives 1.5 s more). So they are named by their identities while the wrapper still runs, ended
    // by identity after it, and the scene returns only once each is gone — the folder is removed after what writes into it has ended
    const wid = w.exitCode === null ? PI.identityOf(w.pid) : null;
    const transport = wid ? PI.treeOf([w.pid], { since: Number(wid.starttime) || 0 }).filter((m) => m && Number(m.pid) !== Number(w.pid)) : [];
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }   // this suite's own wrapper, by its handle
    for (const id of transport) endId(id, 'SIGKILL');
    for (let i = 0; i < 100 && transport.some((id) => PI.aliveIdentity(id) === true); i++) await sleep(30);   // each gone, by identity (3 s at most)
    let runs = 0; try { runs = fs.readFileSync(path.join(d, 'runs'), 'utf8').length; } catch { }
    return { closed, delivered, code, runs, said: /transport input: EPIPE — the line is queued for the reconnect/.test(journal), tail: journal.slice(-300) };
  };
  const wsrc = fs.readFileSync(WRAPPER, 'utf8');
  const RELEASE = mutantCopies('codex-epipe', REPO).write('data/bin/codex-chat-wrapper.js', anchored(wsrc, "  child.stdin.on('error', () => { });\n", '', 'the transport input without its listener'), 'no-input-listener');
  const [ep, epR] = await Promise.all([epScene(WRAPPER, 'real'), epScene(RELEASE, 'red')]);
  // the scene FORMED only if the write into the closed input FAILED in one copy at least (the real one says it in its journal, the
  // release's ends 1): a write that landed somewhere is ONE «NOT FORMED» line with what each copy saw, never three reds
  const failedWrite = ep.said || epR.code === 1;
  if (!ep.closed || !epR.closed) check(`NOT FORMED: a stand-in transport never answered the handshake and closed its input (15 s) (the real ${ep.closed}, the red ${epR.closed})`, false, ep.tail);
  else if (!failedWrite) check('NOT FORMED: the write into the closed input did not fail in either copy (no EPIPE said, the release copy did not end) — nothing of the cure is judged', false, JSON.stringify({ real: ep, red: epR }));
  else {
    check(`the write into a transport whose input is gone does not end the wrapper (it lived: code ${ep.code}), and says so in its journal`, ep.code === null && ep.said, ep.tail);
    check(`…the transport's end took the reconnect road (${ep.runs} runs) and the turn's line, queued again by the failed write, reached the NEXT transport`, ep.runs >= 2 && ep.delivered, JSON.stringify(ep));
  }
  if (ep.closed && epR.closed && failedWrite) check(`RED: the release's wrapper (no listener on the transport's input) ENDS ${epR.code} on that write, before any reconnect (${epR.runs} run)`, epR.code === 1 && !epR.delivered && epR.runs === 1, JSON.stringify(epR));
}

{ const rest = await endRest([...HELD, [w, 'the first wrapper']]); check(`B-a2fc: the ${rest.held} processes of the first conversation are over, each read by its number and its start, the wrapper by its handle`, rest.ok, JSON.stringify(rest)); }
fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall codex-remote-wrapper tests passed');
process.exit(0);
