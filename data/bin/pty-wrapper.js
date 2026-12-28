#!/usr/bin/env node
// PTY wrapper — runs inside dtach, spawns claude with a PTY, tees output to a buffer file.
// Survives server restarts (dtach keeps this process alive).
// Usage: node pty-wrapper.js <buffer-file> <meta-file> <command> [args...]

const fs = require('fs');
const path = require('path');
// B-15ac (lane lg-store-writes): the ONE close of a written file — src/fd-close.js, required at the start as kept-copies.js is (the
// build this wrapper shipped with); a tree without it: the SAME words inline (test-fd-close-census ⑤ pins the two spellings equal)
let FC = null; try { FC = require(path.join(__dirname, '..', '..', 'src', 'fd-close.js')); } catch { FC = null; }
// ITS OWN BIRTH AND ITS CHILD'S, beside each pid (row B-b2d3's births follow, lane nl-starts, 主开发 r5032 / r5367 — chat-wrapper's form,
// B-03af / B-5ee1): proc-identity's startToken (the kernel's start ticks) + the boot id, in the write that already carries the pid — no new
// write. Taken only where /proc exists (no program is started for it); a failed require or read leaves the birth-less record, which the hub
// judges UNKNOWN and never signals. A child's birth is written WITH its pid at each spawn ('' when unread), never left from an older child.
let PI = null; try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); if (!PI.hasProc()) PI = null; } catch { PI = null; }
const birthOf = (pid) => { try { const r = PI && pid ? PI.startTokenOf(pid) : null; return r && r.token ? { start: r.token, boot: PI.bootToken() } : (r && r.unread ? { start: '', boot: '', unread: true } : null); } catch { return null; } };   // B-0bd4 U1: a birth the kernel could not give NOW is said (unread), never guessed
const closeWritten = FC ? FC.closeWritten : (fd, where, say) => { if (fd === null || fd === undefined) return null; try { fs.closeSync(fd); } catch (e) { try { say(`${where}: the file could not be closed (${(e && e.code) || 'error'}) — what was written may not be on disk`); } catch { } } return null; };
const os = require('os');
// WHAT ITS PROGRAM TELLS THE TERMINAL OF ITSELF (row B-1c52, unit 3: src/terminal-word.js) is kept in this record, `told`: this process hears every byte and outlives the hub, and the program says each state once. ONLY FOR A
// WINDOW WHOSE OWN PROGRAM DOES SO: the hub's create says it with this mark (src/backend-caps.js `terminalWord`), which no program inside ever sees. Without it, and in a tree without the file, nothing is loaded, searched, kept
// or written, and the record has no such field, as that of a wrapper from before; null: it listens, and nothing was said yet
let TW = null; if (process.env.VIBESPACE_TERMINAL_WORD) try { TW = require(path.join(__dirname, '..', '..', 'src', 'terminal-word.js')); } catch { TW = null; }
delete process.env.VIBESPACE_TERMINAL_WORD;

// Debug log to file (since stdout goes to dtach PTY, errors are invisible)
const logFile = path.join(path.dirname(process.argv[2] || '/tmp/pty-wrapper'), 'pty-wrapper.log');
// Rotate at 5MB (shared by all sessions' wrappers, grew without bound)
function log(msg) {
  try {
    try { if (fs.statSync(logFile).size > 5242880) fs.renameSync(logFile, logFile + '.old'); } catch {}
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
  } catch {}
}

let pty;
try {
  pty = require(path.join(__dirname, '../../node_modules/node-pty'));
} catch (err) {
  log(`Failed to load node-pty: ${err.message}`);
  process.exit(1);
}

const bufferFile = process.argv[2];
const metaFile = process.argv[3];
const cmd = process.argv[4];
const args = process.argv.slice(5);

log(`Starting: cmd=${cmd} args=${JSON.stringify(args.slice(0, 3))}... cwd=${process.cwd()}`);

if (!bufferFile || !cmd) {
  log('Missing arguments');
  process.exit(1);
}

// Write initial metadata
try { fs.mkdirSync(path.dirname(metaFile), { recursive: true }); } catch {}
const meta = { pid: process.pid, startedAt: Date.now() };
if (TW) meta.told = null;
{ const b = birthOf(process.pid); if (b) { meta.pidStart = b.start; meta.pidBoot = b.boot; if (b.unread) meta.pidBirth = 'unread'; } }   // its own birth, in its first record
try { fs.writeFileSync(metaFile, JSON.stringify(meta)); } catch (e) { log(`meta write failed: ${e.message}`); }

// REMOTE RETRY (2.124.0, env VIBESPACE_REMOTE_RETRY set by the server for
// remote TERMINAL sessions): the child is `ssh -t … dtach -A /tmp/vs-<id>` —
// the remote dtach already keeps the CLI alive across drops, but an ssh death
// used to kill THIS pipeline and flip the session to exited. Now we respawn
// the same ssh command with backoff (the remote dtach -A reattaches) until a
// CLEAN exit (code 0 = the user actually ended the remote session).
const REMOTE_RETRY = !!process.env.VIBESPACE_REMOTE_RETRY;
let retries = 0;       // delay-ladder index — reset only when a child LIVED (see onChildExit)
let totalAttempts = 0; // monotonic cap: ssh's own stderr ("Connection refused") arrives as pty DATA,
                       // and resetting the ladder on any bytes made a dead host retry every 1s forever (B-b87b)
let spawnedAt = 0;
// THE VAULT WAIT (lane vault-e2e-password-fix-r2, verify RED-2): the device-link attach (src/agentd/attach-cli.js) exits 7
// when the hub's vault is LOCKED (its link-token ask answered 423). That is a WAIT for a person, not a failure: it never
// counts toward the 120-attempt cap (a locked boot used to end a dial terminal ~58 min in), and the ladder parks at its
// longest rung (30 s) until the hub answers anything else. Only the attach's 7 — an ssh child's code is the remote's own.
const VAULT_WAIT_EXIT = 7;
const ATTACH_CHILD = [cmd, ...args].some((a) => /vibespace-agentd-attach/.test(String(a)));
// THE PAIRED MACHINE'S WAITS (B-fb3d, 主开发 r15048): on that machine dtach holds the terminal's program (src/spawn/dial-hold.js), so a lost
// link, a machine not dialed in, a hub that does not answer and an attach that ended any other way are waited out — 1, 2, 5, 10, 30 s,
// never counted, as the chat's wrapper does: the program lives there. What stays counted: the hub refusing this session's sign-in (6), an
// ssh child's any code. 0 is the window's end.
const HUB_REFUSED_EXIT = 6;
const NO_ROAD_WORDS = 'this window has no connection to its program';
const ATTACH_WAITS = {
  5: 'VibeSpace is not answering',
  8: 'the connection to the machine was lost',
  9: 'the machine is not connected — waiting for it',
};
// WHETHER THE START WAS SENT: the attach's codes that say nothing reached the machine (src/agentd/attach-cli.js PTY_EXIT; 4 = its hello was
// refused; 255 = this wrapper's own word that it could not start the attach). Any other end, a signal's too, counts as sent — and a start
// that was sent is never sent again (a turn nobody typed)
const NOTHING_SENT = [4, 5, 6, 7, 9, 255];
let startSent = false;
let lastWaitLine = '';   // the same words again are not written again: a wait of days leaves a few lines, not thousands
if (REMOTE_RETRY) delete process.env.VIBESPACE_REMOTE_ATTEMPT;   // this window's own count alone: one inherited from the hub's environment is another's

// Spawn child with PTY
let child;
let childDead = true;
let childExit = null;  // {code, signal} of the LAST child exit (the wrapper-signal record says what it knew)
function spawnChild() {
  spawnedAt = Date.now();
  child = pty.spawn(cmd, args, {
    name: process.env.TERM || 'xterm-256color',
    cols: process.stdout.columns || 120,
    rows: process.stdout.rows || 30,
    cwd: process.cwd(),
    env: process.env,
  });
  childDead = false;
  log(`Spawned child PID=${child.pid}${REMOTE_RETRY ? ` retry=${retries}` : ''}`);
  // Update metadata with child PID — server reads this for direct PID matching
  meta.childPid = child.pid;
  { const b = birthOf(child.pid); meta.childStart = b ? b.start : ''; meta.childBoot = b ? b.boot : ''; if (b && b.unread) meta.childBirth = 'unread'; else delete meta.childBirth; }   // its child's birth, with the pid
  try { fs.writeFileSync(metaFile, JSON.stringify(meta)); } catch { if (meta.told) keepTold(0); }   // (a later try, whose record holds what was said: it is written again)
  child.onData(onChildData);
  child.onExit(onChildExit);
}
try {
  spawnChild();
} catch (err) {
  log(`Failed to spawn: ${err.message}\ncmd=${cmd}\nargs=${JSON.stringify(args)}`);
  process.exit(1);
}

// Buffer management
let buffer = '';
const MAX_BUFFER = 50000;
let writeTimer = null;

function persistBuffer() {
  writeTimer = null;
  try { fs.writeFileSync(bufferFile, buffer); } catch {}
}

// row B-1c52: THE BYTES GO FIRST. What was said in them goes into the record behind them, by a timer: never in the turn of the output, which waits for no storage. (No asynchronous write: one that is still out as the program
// ends could land over its exit record.) One write in TOLD_MS however many words are said: the hub reads later than that, and again where the record is behind what it heard. One that failed is written again until it stands
const TOLD_MS = 250, TOLD_AGAIN_MS = [5000, 5000, 5000, 60000];
let ear = TW && TW.reader(), toldAt = 0, toldTimer = null, toldFails = 0;
function keepTold(ms) { if (!toldTimer) toldTimer = setTimeout(writeTold, ms); }
function writeTold() {
  toldTimer = null; toldAt = Date.now(); let why = '';
  try { if (!overwriteIfPresent(metaFile, JSON.stringify(meta), { pad: true, sure: true })) why = 'it did not open, or not all of it was taken'; } catch (e) { why = (e && e.code) || 'error'; }
  if (!why) { toldFails = 0; return; }
  if (!toldFails) log(`what the program says of itself was not written (${why}); it is written again`);
  keepTold(TOLD_AGAIN_MS[Math.min(toldFails++, TOLD_AGAIN_MS.length - 1)]);
}
function toldNow(told) {
  meta.told = told; const wait = toldAt + TOLD_MS - Date.now();
  if (toldFails && toldTimer) { clearTimeout(toldTimer); toldTimer = null; }   // (a new word waits for no pause of a write that failed)
  keepTold(wait > 0 && wait <= TOLD_MS ? wait : 0);
}
function hear(data) {
  try { const told = TW.takeAll(meta.told, ear.feed(data), Date.now()); if (told !== meta.told) toldNow(told); }
  catch (e) { ear = TW.reader(); log(`what the program says of itself was not read (${(e && e.message) || e})`); }   // (the terminal's output goes on)
}
/** The road to a program on another machine was cut (src/terminal-word.js cutOff): what is taken back is said in the output too, which no terminal draws, for the hub knows of the cut by nothing else. It breaks no line of the
 *  program's: that one ended with its road, and this wrapper's own words about the link stand here as well */
function toldCut() {
  if (!TW) return;
  const told = meta.told || [], stands = TW.cutOff(told); if (stands === told) return;
  toldNow(stands);
  const gone = told.filter((x) => !stands.some((y) => y.app === x.app && y.id === x.id)); if (gone.length) try { process.stdout.write(gone.map((x) => TW.lineOf(TW.over(x))).join('')); } catch {}
}

// Child output → stdout (dtach PTY) + buffer file
function onChildData(data) {
  // NOTE: deliberately no ladder reset here — the child is ssh, whose own
  // stderr diagnostics are pty data; the reset lives in onChildExit, gated on
  // the child having LIVED (uptime), which bytes can't fake.
  try { process.stdout.write(data); } catch {}
  if (TW) hear(data);   // (behind the bytes)
  lastWaitLine = '';
  buffer = (buffer + data).slice(-MAX_BUFFER);
  if (!writeTimer) writeTimer = setTimeout(persistBuffer, 2000);
}

// stdin (dtach PTY) → child
try {
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.resume();
  process.stdin.on('data', (data) => { try { child.write(data); } catch {} });
} catch (err) {
  log(`stdin setup failed: ${err.message}`);
}

// Propagate SIGWINCH to child PTY
process.on('SIGWINCH', () => {
  try { child.resize(process.stdout.columns || 120, process.stdout.rows || 30); } catch {}
});

// Child exit → persist final buffer and exit. Remote terminals with a
// NON-zero exit (ssh dropped / network died) respawn instead — the remote
// dtach -A reattaches the surviving CLI (a paired machine: the attach's own
// road back, `dtach -a`). Clean exit 0 = the session really ended (user
// exited the shell/CLI remotely).
// node-pty's onExit carries {exitCode, signal}: a signal death is exitCode 0
// + signal N (a NUMBER, 0 = none) — reading only exitCode made a killed CLI
// look like a clean exit (B-3052). The name is what the meta records.
function signalName(n) {
  if (!n) return null;
  if (typeof n === 'string') return n;
  for (const [name, no] of Object.entries(os.constants.signals)) if (no === n) return name;
  return 'SIG' + n;
}
function onChildExit({ exitCode, signal }) {
  const sigName = signalName(signal);
  childDead = true;
  childExit = { code: exitCode ?? null, signal: sigName };
  log(`Child exited with code ${exitCode} signal ${sigName}`);
  const vaultWait = REMOTE_RETRY && ATTACH_CHILD && exitCode === VAULT_WAIT_EXIT;
  const attachKilled = ATTACH_CHILD && !!sigName;   // a signal's end reads exitCode 0: the attach died, not the program it reached
  const nothingSent = ATTACH_CHILD && !attachKilled && NOTHING_SENT.includes(exitCode);
  const roadWait = REMOTE_RETRY && ATTACH_CHILD && !vaultWait && (attachKilled || (exitCode !== 0 && exitCode !== HUB_REFUSED_EXIT)) ? (!attachKilled && ATTACH_WAITS[exitCode]) || NO_ROAD_WORDS : '';
  if (ATTACH_CHILD && !nothingSent) startSent = true;
  if (REMOTE_RETRY && (exitCode !== 0 || attachKilled) && (vaultWait || roadWait || totalAttempts < 120)) {
    toldCut();
    // a child that survived a while = the link genuinely worked — restart the
    // DELAY ladder (but never the monotonic attempt cap). An attach that never
    // reached its machine proves nothing by its age: the hub's own connect may take most of a minute
    if (Date.now() - spawnedAt > 30000 && !(roadWait && nothingSent)) retries = 0;
    if (vaultWait) retries = Math.max(retries, 5);   // parked at the 30 s rung; NOT counted (a wait, not a failure)
    else if (roadWait) retries++;                    // climbs; NOT counted
    else { retries++; totalAttempts++; }
    // What the respawned attach may send (attach-cli.js, THE START LINE IS SENT ONCE): «0» = nothing was sent yet, it may start;
    // anything else = it only attaches to the program its machine still holds
    process.env.VIBESPACE_REMOTE_ATTEMPT = ATTACH_CHILD && !startSent ? '0' : String(retries);
    const delay = [1000, 2000, 5000, 10000, 30000][Math.min(4, retries - 1)];
    if (roadWait) {
      const line = `${roadWait}, ${delay >= 30000 ? 'trying again every 30s' : `next try in ${Math.round(delay / 1000)}s`}…`;
      if (line !== lastWaitLine) { try { process.stdout.write(`\r\n\x1b[33m[vibespace] ${line}\x1b[0m\r\n`); } catch {} }
      lastWaitLine = line;
    } else try { process.stdout.write(vaultWait ? `\r\n\x1b[33m[vibespace] waiting for the vault to be unlocked — retrying in ${Math.round(delay / 1000)}s… (the owner has been told: For you names what is waiting on it; Unlock… at the top of this instance's page)\x1b[0m\r\n` : `\r\n\x1b[33m[vibespace] connection lost — reconnecting in ${Math.round(delay / 1000)}s (attempt ${retries})…\x1b[0m\r\n`); } catch {}
    setTimeout(() => {
      try { spawnChild(); } catch (err) {
        log(`respawn failed: ${err.message}`);
        setTimeout(() => onChildExit({ exitCode: 255 }), 1000);
      }
    }, delay);
    return;
  }
  if (writeTimer) { clearTimeout(writeTimer); persistBuffer(); }
  // Post-mortem breadcrumb (2.207.0): keep the final meta WITH the child's
  // exit code — the server reads it at teardown (lifecycle log/telemetry)
  // and unlinks it itself. Unlinking here left crash exits evidence-free.
  try {
    const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
    m.childExitCode = exitCode ?? null;
    m.childExitSignal = sigName;   // B-3052: which signal ended the child (null = it exited by itself)
    fs.writeFileSync(metaFile, JSON.stringify(m));
  } catch {}
  process.exit(exitCode);
}

// WRAPPER SIGNAL RECORD (B-3052) — the chat-wrapper.js twin: a wrapper killed
// by SIGTERM/SIGHUP/SIGINT used to die by the default action with no log line
// and no exit record. The handler RECORDS and still dies: synchronous writes
// only (no awaits/timers/streams), the child handed nothing (no forwarding, no
// new kill — the pty child still gets the kernel's SIGHUP when this process's
// pty master closes, exactly as under the default action), exit status
// 128+signo (what a shell reports for the signal death). SIGKILL is
// uncatchable — the server line says wrapper=unfinalized then.
// THE RECORD NEVER CREATES A FILE (B-3052 r2, see chat-wrapper.js): the kill
// path unlinks <id>.json/<id>.buf in the tick it SIGTERMs the dtach master and
// this handler runs a few ms later on the pty hangup — so the meta is written
// only into a file that still exists ('r+'), a pending buffer only into an
// existing .buf or while the meta still exists.
// r4: a META is overwritten in ONE write at offset 0, padded with spaces to the
// old length (JSON.parse ignores trailing whitespace) and never truncated — a
// reader never sees the empty or half-written file an ftruncate-then-write
// left readable between two syscalls (measured torn on the FUSE workspace).
// A buffer (`pad` off) may legitimately shrink and keeps the truncating form.
// `sure` (row B-1c52: what the program says of itself, which is written again until it stands): true only where all of it was
// taken and the close said nothing; a full quota on a network folder is often told at the close alone.
function overwriteIfPresent(file, data, { pad = false, sure = false } = {}) {
  let fd, whole = true;
  try { fd = fs.openSync(file, 'r+'); } catch { return false; }
  try {
    let b = Buffer.from(data);
    if (pad) {
      const old = fs.fstatSync(fd).size;
      if (b.length < old) b = Buffer.concat([b, Buffer.alloc(old - b.length, 0x20)]);
    } else fs.ftruncateSync(fd, 0);
    whole = fs.writeSync(fd, b, 0, b.length, 0) === b.length;
  } finally { fd = closeWritten(fd, `${path.basename(file)} (rewritten in place)`, (l) => { whole = false; log(l); }); }   // B-15ac: a failed close SAID in this wrapper's log, the number forgotten
  return whole || !sure;
}
const WRAPPER_SIGNO = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
function onWrapperSignal(sig) {
  try {
    // THE RECORD FIRST (r4): the meta is written before the buffer flush and
    // before the log line — the server's teardown is racing this handler (the
    // dtach master's death EOFs its attach client and SIGHUPs us at once), and
    // on the FUSE workspace a log append alone is ~3.5 ms, an 800 KB buffer
    // flush up to ~200 ms. The record lands first, everything else after.
    let m = meta;
    try { m = JSON.parse(fs.readFileSync(metaFile, 'utf8')); } catch {}
    m.wrapperSignal = sig;
    m.wrapperSignalAt = Date.now();
    if (childDead && childExit) {
      if (m.childExitCode === undefined) m.childExitCode = childExit.code;
      if (m.childExitSignal === undefined) m.childExitSignal = childExit.signal;
    }
    const recorded = overwriteIfPresent(metaFile, JSON.stringify(m), { pad: true });
    if (writeTimer) {
      clearTimeout(writeTimer); writeTimer = null;
      if (!overwriteIfPresent(bufferFile, buffer) && fs.existsSync(metaFile)) persistBuffer();
    }
    log(`wrapper received ${sig} (child pid ${child ? child.pid : null}, childDead=${childDead})`);
    if (!recorded) log(`wrapper record skipped: ${path.basename(metaFile)} is gone (the server tore the session down first)`);
  } catch {}
  process.exit(128 + WRAPPER_SIGNO[sig]);
}
for (const sig of Object.keys(WRAPPER_SIGNO)) process.on(sig, () => onWrapperSignal(sig));

process.on('uncaughtException', (err) => { log(`Uncaught: ${err.message}\n${err.stack}`); });
