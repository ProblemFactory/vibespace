// vibespace-agentd-attach — the LOCAL-side session bridge (CS refactor M2
// wiring). Drop-in replacement for `vibespace-remote-keeper run` with the SAME
// contract, so chat-wrapper's remote machinery works unchanged:
//   • stdout carries ONLY raw session bytes (the wrapper counts them for the
//     next offset); diagnostics go to stderr.
//   • own stdin → the session's stdin.
//   • the {type:'_remote_exit'} sentinel rides the byte stream (the daemon's
//     pipe-session appends it to the buffer).
//   • exits non-zero on transport death → the wrapper reconnects with a fresh
//     byte offset (substituted into __VS_OFFSET__ by chat-wrapper).
// Difference from the keeper: this process runs LOCALLY and reaches the
// STANDING remote agentd over its own ssh stdio bridge — the daemon owns the
// session (persistent pipe session), this bridge is disposable.
//
// Usage (assembled by ws-handler, spawned by chat-wrapper as its child):
//   node vibespace-agentd-attach.js --config <json-file> --offset <n>
// The 0600 config file carries { sshBin, sshArgs, remoteCmd, sid, hub: {port},
// spawn?: {cmd, args, cwd, env} } — nothing secret in argv (2.126.0 law), and
// since lane vault-e2e-password-fix-r2 NO TOKEN in the file either: the device
// link token is asked of the hub at every (re)start (askLinkToken below).
'use strict';

const fs = require('fs');
const { spawn } = require('child_process');
require('../loopback-share.js').install();   // B-4893: a program of its own on the hub's machine, and its connection to the hub's door of a dialled-in device stands as long as the conversation is attached: the number it is given stays open to a program that must listen there (rclone's fixed sign-in port)
const { Mux, PROTO_VERSION } = require('./mux.js');
const { AGENT_REACH, AGENT_NONE } = require('../remote-shell.js');   // row B-0577: the way to an agent that runs, which starts none
const AR = require('./attach-roads.js'); // B-beaf: both roads under the link's credit (the device credited for what stdout took; stdin paused on a held link)

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
const configPath = arg('--config');
const offset = Math.max(0, Number(arg('--offset')) || 0);
let cfg = null, lastSaid = '', opened = false, given = 0, unsent = () => 0;
const log = (m) => { lastSaid = m; try { process.stderr.write('[agentd-attach] ' + m + '\n'); } catch { } };
// B-4f35: A CHAT'S ATTACH READS ITS INPUT FROM THE OPEN ON (takeInput, below), not before: until then nobody on the way had a conversation to hand it
// to, and each dropped it as taken — a message given while the link came back was gone without a word, and every later byte was counted wrong. And
// AT ITS END, wherever that is (no config, no link token yet, the vault locked, no road, the link gone), it says how many bytes of its input went on
// the link: none before the open; what still lay in its own pipe, or waited here for a link that held it, did not go. The wrapper gives the lines
// wholly past that byte to the next one (data/bin/chat-wrapper.js TOOK). Why it ended is said once more after it: a wrapper started before this shows
// the last line. (A signal that ends it lets it say nothing.)
process.on('exit', () => { if (cfg && cfg.pty) return; const why = lastSaid; log(`took ${given - unsent()} bytes of its input`); if (why) log(why); });
if (!configPath) { log('--config <file> required'); process.exit(2); }
try { cfg = JSON.parse(fs.readFileSync(configPath, 'utf-8')); } catch (e) { log('bad config: ' + e.message); process.exit(2); }
// ROW B-4816: THIS ATTACH's NAME AND THOSE BEFORE IT, as its wrapper gives them (VIBESPACE_INPUT_NAMES: its own first, then the ones asked for; data/bin/chat-wrapper.js
// oldFeeds). They go with the open; what that machine knows of the asked ones is said on one line each, BEFORE the line that says that this attach stands: from
// that line on the wrapper gives it input, and what did not arrive goes first. The same line comes once more where a program refuses later what was waiting
// for it. A machine that knows none of them, or an older agent there, says nothing of them, and neither does this
const INPUT_NAMES = String(process.env.VIBESPACE_INPUT_NAMES || '').split(' ').filter(Boolean);
const inputNames = () => (INPUT_NAMES.length ? { input: { name: INPUT_NAMES[0], asks: INPUT_NAMES.slice(1) } } : {});
const sayEarlier = (earlier) => { if (earlier && typeof earlier === 'object') log(`earlier input ${String(earlier.name).slice(0, 64)}: ${Number(earlier.arrived) || 0} bytes arrived, ${Number(earlier.taken) || 0} taken${earlier.code ? ` (${String(earlier.code).slice(0, 40)})` : ''}`); };
const STDIN = require('./stdin-held.js').createStdinHold({ log });   // 主开发 r10041 line 8, r12140: the transport's stdin holds its error

// ── THE LINK TOKEN (lane vault-e2e-password-fix-r2, design q-042 D1) — THE ONE ROAD: the config carries NO token (not in the
// file, the argv or the env). The hub hands it over loopback to THIS session's attach — its own session token
// (VIBESPACE_SESSION_TOKEN, already in this process's env) proves which session asks — and it lives in this process's
// memory only. A LOCKED vault answers 423 `vault_locked`: said on stderr (the wrapper's reconnect line shows it) and exit 7
// — the wrapper retries, and the session reattaches once a person unlocks. ──
function askLinkToken() {
  return new Promise((resolve) => {
    const port = Number((cfg.hub && cfg.hub.port) || process.env.CLAUDE_WEBUI_PORT) || 0;
    const session = String(process.env.VIBESPACE_SESSION_TOKEN || '');
    if (!port || !session) return resolve({ ok: false, code: 'no-hub', why: 'this process holds no hub port or session token — it cannot ask for the link token' });
    const req = require('http').get({ host: '127.0.0.1', port, path: '/api/agent/vault/link-token', headers: { Authorization: 'Bearer ' + session }, timeout: 15000 }, (res) => {
      let b = '';
      res.setEncoding('utf8');
      res.on('data', (d) => { if (b.length < 65536) b += d; });
      res.on('end', () => {
        let j = null; try { j = JSON.parse(b); } catch { }
        if (res.statusCode === 200 && j && typeof j.token === 'string' && j.token) resolve({ ok: true, token: j.token, hubPub: typeof j.hubPub === 'string' ? j.hubPub : null, reach: j.reach === true, unread: j.unread === true });
        else resolve({ ok: false, status: res.statusCode, code: (j && j.code) || `http-${res.statusCode}`, why: (j && j.error) || `the hub answered ${res.statusCode}` });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timed out')));
    req.on('error', (e) => resolve({ ok: false, code: 'hub-unreachable', why: e.message }));
  });
}
// ── A TERMINAL (cfg.pty): THE START LINE IS SENT ONCE (B-fb3d, 主开发 r15048): on the machine dtach holds the program (src/spawn/dial-hold.js), so a respawned
// attach comes BACK to it and never starts it again — a repeated start line is a turn nobody typed. `cfg.pty` is the start; `cfg.again`
// only attaches and holds no start command. The wrapper's word decides: VIBESPACE_REMOTE_ATTEMPT unset = this window's first child,
// «0» = a respawn before anything was sent; ANY other value = the start may have been sent. A config with no `again` was written
// before this update: its program ran unheld and ended with its link — said, and nothing is asked of anyone.
// THE EXIT CODES the wrapper reads: 0 the window is over · 1 the way to the program was lost while the program lives (its client ended, the
// machine could not attach just now; a crash of this process reads 1 too) · 4 the hub answers and gives this window no road just now (its
// bridge does not listen, or another process does; its key does not read; or its hello was refused) · 5 the hub does not answer · 6 the hub
// refuses this session's sign-in · 7 the vault is locked · 8 the link was lost after the open was sent · 9 the machine is not connected. On 4, 5, 6, 7 and 9
// NOTHING WAS SENT to the machine; on any other the start may have been. ──
const PTY_EXIT = { NOT_ATTACHED: 1, NO_ROAD: 4, HUB_AWAY: 5, HUB_REFUSED: 6, VAULT: 7, LINK_LOST: 8, MACHINE_AWAY: 9 };
const HOLD_OVER = [75, 77];   // = dial-hold.js EXIT_ENDED, EXIT_NO_ROAD: the holder's own words that this window is over (pinned there too)
const ENDED_WORDS = 'the program in this window ended while its machine was not connected; nothing was started again. A conversation can be resumed from the sidebar.';   // = dial-hold.js WORDS.ended (pinned: test-dial-terminal-hold)
// print once, then exit 0. The message must FLUSH before exit (a pipe write + immediate exit can truncate), so print then exit on
// the write callback
const bail = (text, logMsg) => { log(logMsg); try { process.stdout.write('\r\n[vibespace] ' + text + '\r\n', () => process.exit(0)); } catch { process.exit(0); } setTimeout(() => process.exit(0), 200); };
let ptySent = false;   // the open left for the hub's bridge: from then on no end of this process may read «nothing was sent»
// a terminal's stderr IS its window: a wait the wrapper words by its code is not said a second time here
const waitLog = (m) => { if (!cfg.pty) log(m); };
const attempt = String(process.env.VIBESPACE_REMOTE_ATTEMPT || '0');
const spec = attempt === '0' ? cfg.pty : cfg.again;
if (cfg.pty && !spec) bail(ENDED_WORDS, 'a respawn with no way back in its config (opened before the holder): nothing asked, nothing started');
else askLinkToken().then((r) => {
  // 7 = THE VAULT WAIT (data/bin/pty-wrapper.js never counts it toward its cap; the chat-wrapper retries every 30 s anyway)
  // B-f276 (r4721's round): a link token HELD unread (the hub reads its file again by itself) waits as the locked vault does
  // B-fb3d (主开发 r15048, Q1): a terminal's 5 is a hub that does not answer (waited for, never counted); the hub REFUSING this session's
  // own sign-in is 6, which its wrapper counts. A chat's wrapper counts neither: its code stays 5
  const refusedHere = !!cfg.pty && !r.ok && (r.code === 'no-hub' || (r.status >= 400 && r.status < 500));   // by the hub's status, never by the word in its answer (a 5xx names a code too)
  if (!r.ok) { (r.code === 'hub-unreachable' ? waitLog : log)(`no link token (${r.code}): ${r.why}`); process.exit(r.code === 'vault_locked' || r.code === 'link_token_unread' ? 7 : refusedHere ? PTY_EXIT.HUB_REFUSED : 5); }
  main(r.token, r.hubPub, r.reach, r.unread);
});

function main(hostToken, hubPub = null, reach = false, unread = false) {
// lane lg-remote-hardening (B-7f0b — design q-042 D3 half b): THIS child holds no hub key. Its hello names the hub's PUBLIC key
// (the link-token door's answer) with a fresh nonce; a device that pins this hub answers with its own nonce, and the hub's
// SIGNING DOOR (POST /api/agent/vault/link-sign, this child's session token) signs THE ONE SHAPE over that device's key and
// nonce — the `ok` carrying it goes before any op. A device too old to ask (no nonceD) is never asked for anything.
const MA = require('../mutual-auth.js');
const nonceH = MA.newNonce({ crypto: require('crypto') });
const helloOf = () => ({ op: 'hello', protoVersion: PROTO_VERSION, hostToken, serverVersion: cfg.version || '0', nonceH, ...(hubPub ? { hubPub } : {}) });
function proveHub(ack) {
  return new Promise((resolve) => {
    if (!hubPub || !MA.isNonce(ack && ack.nonceD)) return resolve({ ok: true });
    const port = Number((cfg.hub && cfg.hub.port) || process.env.CLAUDE_WEBUI_PORT) || 0;
    const session = String(process.env.VIBESPACE_SESSION_TOKEN || '');
    const body = JSON.stringify({ devPub: ack.devPub, nonceD: ack.nonceD });
    const req = require('http').request({ host: '127.0.0.1', port, method: 'POST', path: '/api/agent/vault/link-sign', headers: { Authorization: 'Bearer ' + session, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, timeout: 15000 }, (res) => {
      let b = ''; res.setEncoding('utf8');
      res.on('data', (d) => { if (b.length < 65536) b += d; });
      res.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { } if (res.statusCode === 200 && j && typeof j.sigH === 'string') resolve({ ok: true, sigH: j.sigH }); else resolve({ ok: false, code: (j && j.code) || `http-${res.statusCode}`, why: (j && j.error) || `the hub answered ${res.statusCode}` }); });
    });
    req.on('timeout', () => req.destroy(new Error('timed out')));
    req.on('error', (e) => resolve({ ok: false, code: 'hub-unreachable', why: e.message }));
    req.end(body);
  });
}
const afterProof = (mux, ack, go) => proveHub(ack).then((p) => {
  if (!p.ok && p.code === 'vault_locked') { log(`the hub's signature waits for the vault (${p.code}): ${p.why}`); process.exit(7); } // the reader: the link-token branch's wait
  if (!p.ok && p.code === 'not_this_machine') { log(`the hub has not learned this device's key yet — waiting for its own link to the machine (${p.code})`); process.exit(4); } // retried by the wrapper
  if (!p.ok) { log(`the hub's signature for this device was refused (${p.code}): ${p.why}`); process.exit(4); }
  if (p.sigH) mux.control({ op: 'ok', sigH: p.sigH });
  go();
});

// ── transport: ssh stdio bridge to the standing remote daemon, OR a loopback
// TCP bridge for DIAL devices (graduation B.2: the dialed-in ws link lives
// inside the SERVER process — this disposable attach can't reach it directly,
// so the server exposes a per-device mux PROXY on 127.0.0.1 and we speak the
// exact same protocol to it). cfg.tcp = { port } selects this mode. ──
let stream, onTransportReady;
if (cfg.tcp && cfg.tcp.port) {
  const net = require('net');
  const sock = net.connect(Number(cfg.tcp.port), '127.0.0.1');
  // a reset of the open loopback (the hub gone) arrives here too. Before the open is sent a terminal's is «no road», not «the hub is away»: this
  // hub answered a moment ago, and who holds that port now is not known
  sock.on('error', (e) => { waitLog('bridge connect failed: ' + e.message); process.exit(ptySent ? PTY_EXIT.LINK_LOST : cfg.pty ? PTY_EXIT.NO_ROAD : PTY_EXIT.HUB_AWAY); });
  stream = {
    write: (d) => { try { return sock.write(d); } catch { return false; } },
    on: (ev, fn) => {
      if (ev === 'data') sock.on('data', fn);
      else if (ev === 'close') sock.on('close', fn);
      else if (ev === 'error') sock.on('error', fn);
    },
    destroy: () => { try { sock.destroy(); } catch { } },
  };
  onTransportReady = (fn) => sock.on('connect', fn);
} else {
  const child = spawn(cfg.sshBin || 'ssh', [...(cfg.sshArgs || []), '--', reach ? AGENT_REACH : cfg.remoteCmd], {
    stdio: ['pipe', 'pipe', 'inherit'], // ssh stderr → our stderr (diagnostics only)
  });
  child.on('error', (e) => { log('transport spawn failed: ' + e.message); process.exit(5); });
  STDIN.hold(child, 'attach-transport');   // r10041 line 8: ssh gone, a frame written breaks the pipe — its close ends this command as said, never an uncaught stack
  stream = {
    write: (d) => { try { return child.stdin.write(d); } catch { return false; } },
    on: (ev, fn) => {
      if (ev === 'data') child.stdout.on('data', fn);
      // row B-0577: none runs there, and that machine's Hub automation does not let the hub start one: said as that, for it is no broken link (src/server/input-road.js AGENT_HELD). With the hub's own
      // list of machines unread that no is nobody's: told as what it is, and tried again
      else if (ev === 'close' && reach) child.on('close', (exit) => { if (exit === AGENT_NONE) { if (unread) log('no device agent runs there now; the hub cannot read its list of machines, so it starts none by itself until it reads'); else log('no device agent runs there now, and that machine\'s Hub automation does not let VibeSpace start one by itself'); process.exit(5); } fn(exit); });
      else if (ev === 'close') { child.on('close', fn); child.stdout.on('close', fn); }
      else if (ev === 'error') child.on('error', fn);
    },
    destroy: () => { try { child.kill(); } catch { } },
  };
  onTransportReady = (fn) => child.on('spawn', fn);
}

const CHAN = 2;
let exiting = false;
let tail = Buffer.alloc(0); // sentinel scan window

// ── PTY / TERMINAL mode (B-0d70 terminal-on-dial): cfg.pty = {cmd, args, cwd,
// env, cols, rows} opens a device-side node-pty via `open-session` instead of
// a buffered pipe session. This runs UNDER pty-wrapper (dtach → pty-wrapper →
// this) — mirroring `ssh -t`: we make OUR controlling tty raw (so claude's TUI
// bytes pass through unmangled, both directions) and forward SIGWINCH resize.
// A pty stream is LIVE (no byte offset / replay) — pty-wrapper's REMOTE_RETRY
// respawns us on transport death; what a respawn may send is decided above (THE
// START LINE IS SENT ONCE). ──
if (cfg.pty) {
  // full-raw the controlling tty (OPOST off too — setRawMode is input-only).
  try { require('child_process').execFileSync('stty', ['raw', '-echo'], { stdio: ['inherit', 'inherit', 'ignore'] }); } catch { }
  try { if (process.stdin.isTTY) process.stdin.setRawMode(true); } catch { }
  const size = () => ({ cols: process.stdout.columns || cfg.pty.cols || 120, rows: process.stdout.rows || cfg.pty.rows || 30 });
  let roads = null;
  const mux = new Mux(stream, {
    onControl(msg) {
      if (msg.op === 'hello-ack') {
        afterProof(mux, msg, () => {
          const s = size(); ptySent = true;
          mux.control({ op: 'open-session', chan: CHAN, cmd: spec.cmd, args: spec.args, cwd: spec.cwd, env: spec.env, cols: s.cols, rows: s.rows,
            ...(cfg.hold ? { hold: { sid: cfg.hold.sid, resumable: cfg.hold.resumable, again: attempt !== '0' || cfg.hold.kept === true } } : {}) });
        });
        return;
      }
      if (msg.op === 'session-open') { opened = true; log(`pty session open pid=${msg.pid}${msg.existing ? ' (attached to the program the machine held)' : ''}`); return; }
      // A device-session END (clean OR crash) means the terminal is OVER —
      // exit 0 so pty-wrapper FINALIZES instead of respawning. pty-wrapper's
      // REMOTE_RETRY respawns on ANY nonzero exit, which turned a claude that
      // exited (missing binary → sh 127, user `exit 1`, crash) into a 120×
      // reconnect loop that never showed the real cause (review finding).
      // Only a TRANSPORT death (onDead) exits nonzero → a real reconnect — and,
      // where the machine HOLDS the program (cfg.hold), every end that is not
      // the holder's own word (HOLD_OVER): its client ended, a signal's end
      // reads 0 there, the program lives or its fate is asked — attach again.
      if (msg.op === 'session-exit') { log('pty session exit code=' + msg.code); process.exit(!cfg.hold || HOLD_OVER.includes(msg.code) ? 0 : PTY_EXIT.NOT_ATTACHED); }
      // Permanent failures likewise must NOT loop — print once, exit 0 (`bail`).
      if (msg.op === 'auth-fail') { return bail('device auth failed (re-pair the device).', 'auth failed — host token mismatch'); }
      if (msg.op === 'proto-mismatch') { return bail('device/server version mismatch — update the device daemon.', 'protocol mismatch'); }
      // THE BRIDGE SAYS WHICH FAILURE IS A WAIT (dial-session-bridge.js, THE TERMINAL ROAD): the wrapper waits and comes back
      // (the hello's own answer on a locked vault carries no `wait`: its code says it)
      if (msg.op === 'session-error' && (msg.wait || msg.code === 'vault_locked')) {
        process.exit(msg.code === 'vault_locked' ? PTY_EXIT.VAULT : msg.code === 'link-lost' ? PTY_EXIT.LINK_LOST : msg.code === 'not-attached' ? PTY_EXIT.NOT_ATTACHED : msg.code === 'not-linked' ? PTY_EXIT.NO_ROAD : PTY_EXIT.MACHINE_AWAY);
      }
      if (msg.op === 'session-error') { return bail(msg.error || 'session error', 'session error: ' + msg.error); }
    },
    onData(chan, buf) { if (chan !== CHAN) return; roads.out(buf); },   // B-beaf: credited when the terminal took it
    onWritable(chan) { if (roads) roads.writable(chan); },              // B-beaf: the link took the queued input — read stdin again
    onDead() { process.exit(ptySent ? PTY_EXIT.LINK_LOST : PTY_EXIT.NO_ROAD); },
  });
  roads = AR.attachRoads({ mux, chan: CHAN, stdin: process.stdin, stdout: process.stdout });
  onTransportReady(() => mux.control(helloOf()));
  process.stdin.on('data', (d) => { roads.in(d); });   // B-beaf: a held link pauses stdin (it never queues here without bound)
  process.stdin.resume();
  // DEFER the size read: on SIGWINCH, Node's OWN listener refreshes
  // process.stdout.columns/rows — reading them synchronously in our handler
  // races that refresh and forwards the STALE size (verified: pty-wrapper
  // resized to 100×40 but a sync read still saw 120×30). setImmediate runs
  // after Node's refresh, so we forward the true new size to the device pty.
  process.on('SIGWINCH', () => setImmediate(() => { const s = size(); try { mux.control({ op: 'resize-session', chan: CHAN, cols: s.cols, rows: s.rows }); } catch { } }));
} else {
  let roads = null;
  const mux = new Mux(stream, {
    onControl(msg) {
      if (msg.op === 'hello-ack') {
        const spawnSpec = cfg.spawn || null;
        afterProof(mux, msg, () => mux.control(spawnSpec
          ? { op: 'open-pipe-session', chan: CHAN, sid: cfg.sid, cmd: spawnSpec.cmd, args: spawnSpec.args, cwd: spawnSpec.cwd, env: spawnSpec.env, offset, ...inputNames() }
          : { op: 'attach-pipe-session', chan: CHAN, sid: cfg.sid, offset, ...inputNames() }));
        return;
      }
      if (msg.op === 'earlier-input-lost') { sayEarlier(msg); return; }   // B-4816: of an attach before this one; this one goes on
      if (msg.op === 'pipe-session-open') { opened = true; for (const r of Array.isArray(msg.inputs) ? msg.inputs : []) sayEarlier(r); const ended = msg.exited === undefined ? '' : ' exited=' + msg.exited; log(`attached sid=${cfg.sid} pid=${msg.pid} existing=${!!msg.existing} offset=${offset}${ended}`); if (msg.exited === undefined) takeInput(); return; }   // B-4f35: an ended conversation's last output is read; there is nobody to give anything to
      if (msg.op === 'auth-fail') { log(msg.code ? `refused by the device (${msg.code}): ${String(msg.error || '').slice(0, 200)}` : 'auth failed — host token mismatch'); process.exit(4); }
      if (msg.op === 'proto-mismatch') { log('protocol mismatch'); process.exit(4); }
      // B-a89e: that machine cannot tell whether this conversation's program still runs, and started nothing: neither «ended» nor a link to try again.
      // Said as the keeper says it (its mark, which the wrapper reads: data/bin/chat-wrapper.js endMayRun), so the row says «may still run there» and a person's Resume begins anew
      if (msg.op === 'session-error' && msg.code === 'record-unread') { log('session error: ' + msg.error); process.stdout.write('\n' + JSON.stringify({ type: '_remote_mayrun', pid: null, why: 'unread' }) + '\n', () => process.exit(6)); return; }
      if (msg.op === 'session-error') { log('session error: ' + msg.error); process.exit(6); }
      // B-4f35: that machine could not hand the program what came after byte N. The first line is the wrapper's (it puts those words back:
      // data/bin/chat-wrapper.js INPUT_LOST). A program that is over: its last output is still read here, to its own last line. One that lives: the
      // last line is why the wrapper attaches again (the page says it in its own words: src/lib/chat-status-bar.js INPUT_SHUT, INPUT_LATE)
      if (msg.op === 'input-lost') {
        log(`input lost after byte ${Number(msg.taken) || 0} (${msg.over ? 'over' : String(msg.code || 'unknown').slice(0, 40)})`);
        if (msg.over) return;
        log(msg.code === 'input-full' ? 'the program there did not read in time what was sent to it. It still runs'
          : `the program there no longer takes what is sent to it (${msg.code}). It still runs: end the conversation and resume it to go on`);
        process.exit(6);
      }
    },
    onData(chan, buf) {
      if (chan !== CHAN) return;
      roads.out(buf); // RAW bytes only — the wrapper's offset contract; B-beaf: the device credited when stdout took them
      // keeper exit semantics: after forwarding the _remote_exit sentinel, exit 3
      // (drain done) — the wrapper finalizes on child-exit + remoteExited set.
      // Rolling tail scan only; the passthrough above is untouched.
      tail = Buffer.concat([tail, buf]).subarray(-4096);
      if (!exiting && tail.includes('"_remote_exit"')) {
        exiting = true;
        log('exit sentinel seen — draining');
        setTimeout(() => process.exit(3), 300);
      }
    },
    onWritable(chan) { if (roads) roads.writable(chan); },   // B-beaf: the link took the queued input — read stdin again
    onDead(reason, left) {
      const kept = (left && left.get(CHAN)) || 0; unsent = () => kept;
      log('transport dead: ' + reason);
      process.exit(opened ? 3 : 5); // wrapper reconnects with a fresh offset
    },
  });
  roads = AR.attachRoads({ mux, chan: CHAN, stdin: process.stdin, stdout: process.stdout });
  unsent = () => mux.queued(CHAN);
  onTransportReady(() => {
    mux.control(helloOf());
  });

  function takeInput() {   // B-4f35: at the open, never before it
    process.stdin.on('data', (d) => { given += d.length; roads.in(d); });   // B-beaf: a held link pauses stdin
    process.stdin.on('end', () => { /* dtach/pipe closed — keep relaying until killed */ });
    process.stdin.resume();
  }
}
}
