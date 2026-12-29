#!/usr/bin/env node
// test-wrapper-input-gone — 主开发 r8121 (lane bl-chat-c; the class of r7736's find, cured for the codex wrapper in record 3043): a
// wrapper's write into its CHILD's input that is already gone (EPIPE) had no listener. The ACP wrapper ENDED with 1 and a stack before
// the child's own end; the chat wrapper's last-resort handler wrote «Uncaught: write EPIPE» with its stack and, remote (the child is the
// transport), the turn was LOST. data/bin/chat-wrapper.js and data/bin/acp-wrapper.js now carry a listener from the spawn, and the
// write's own callback says a failed write (the chat wrapper, remote, queues the line again for the reconnect).
// Each scene: a stand-in child — a SHELL that closes its input FOR REAL (exec 0<&-: Node keeps a process's own standard input open, so
// a node stand-in that «destroys» its stdin never makes the write fail) and lives 1.5 s more; a user turn is written to the wrapper
// once that close is a FACT (a marker file, under a counted expiry of 15 s). Legs: the chat wrapper local and remote, the ACP wrapper,
// each with its RED, the release's write planted back in a copy. A scene where the write failed in neither copy is ONE «NOT FORMED»
// line, never reds. The two wrappers' sections run at once.
// (3) 主开发 r14953 (item 5): the input that waits for the next transport holds 200 lines; past it the NEW line is refused and said by
// its kind (a person's message put back, cause «held»; a control request answered as failed) — REDs: the release's bound (the oldest
// dropped unsaid) and the refused turn left open. Its three wrappers run beside the remote pair.
// (7) row B-4f35 (主开发 r16949): the agent on another machine LIVES and takes nothing more. Its attach says after which byte (`input lost after
// byte N`) and ends: every line past that byte is said by its kind, its cause «unread», and none before it; one that does not read at all holds
// HELD_MAX lines here and no more. REDs: nothing said at that end; every line put back, the taken one too; no bound. What waited behind a message that
// comes back goes on, or, where that input is closed for good, comes back with it in the same record; after a Stop beside it the next message still goes;
// an answer that was not taken is counted, the hub's own clear of a goal is not; a line it took is not sent again where the write it left with failed.
// At its end an attach says how many bytes went on the link (`took N bytes of its input`): the lines past them wait for the next one, none is given
// twice; one that ended with no byte and no word from there took nothing, one that stood may have handed its lines on. A conversation that ENDED there gives back what it did not take, its cause «exit», with the wrapper's own end, and what was held behind a
// turn that had begun; one that MAY still run there is not said to have ended. A line that went whole but for its own end is not said: the next attach
// gives that end first, and again where too much waited there. Each with its RED.
// (8) row B-a134: a message that opened a turn and never reached that machine comes back, by a Stop pressed while the link is down or because the agent
// there takes nothing more: its turn is over, and no CLI says so. The wrapper's own records go through the hub's REAL reader
// (src/server/stdout/claude-stream-json.js): the conversation is marked running no more, the Stop is settled, and nobody asks that machine what a turn
// that ran nothing left behind. REDs: the state word not said, at either place; the hub asks all the same.
// Run: node scripts/test-wrapper-input-gone.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { mutantCopies } = await import('./mutant-copy.mjs');
let pass = 0, fail = 0;
// each section keeps its own lines (the two run at once) and prints them whole when both have ended
const okInto = (lines) => (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; lines.push([false, `  ✓ ${n}`]); } else { fail++; lines.push([true, `  ✗ ${n}${e === undefined ? '' : ' — ' + (typeof e === 'string' ? e : JSON.stringify(e))}`]); } };
const printOf = (lines) => () => { for (const [isErr, t] of lines) (isErr ? console.error : console.log)(t); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// the agent env stripped: the wrapper never calls the real prompt-context / stop-check API
const CLEAN_ENV = { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
for (const k of Object.keys(CLEAN_ENV)) if (/^ACP_WEBUI_|^CLAUDE_CODE_|^VIBESPACE_(?!SKIP_AGENT_HOOKS)/.test(k)) delete CLEAN_ENV[k];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-input-gone-'));
const CLOSE_TAIL = 'exec 0<&-; : > "$IG_DIR/closed"; sleep 1.5; : > "$IG_DIR/child-ended"; exit 0';

/** one wrapper over its stand-in child: the close a fact, then the turn; → what the wrapper did */
const scene = async ({ wrapper, child, env = {}, turn, logName }) => {
  const d = fs.mkdtempSync(path.join(tmp, 'w-'));
  const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', child], { env: { ...CLEAN_ENV, ...env, IG_DIR: d }, stdio: ['pipe', 'pipe', 'pipe'] });
  let err = ''; w.stderr.on('data', (x) => { err += x; }); w.stdout.on('data', () => { }); w.stdin.on('error', () => { });
  let childEndedAtExit = null;
  const ended = new Promise((r) => w.on('exit', (code) => { childEndedAtExit = fs.existsSync(path.join(d, 'child-ended')); r(code); }));
  let closed = false;
  for (let i = 0; i < 150 && !closed && w.exitCode === null; i++) { closed = fs.existsSync(path.join(d, 'closed')); if (!closed) await sleep(100); }   // the close, a FACT (15 s)
  let code = w.exitCode;
  if (closed && w.exitCode === null) { try { w.stdin.write(turn + '\n'); } catch { } code = await Promise.race([ended, sleep(10000).then(() => 'running')]); }   // the wrapper's end, or a counted 10 s
  if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }   // this suite's own wrapper, by its handle
  let journal = ''; try { journal = fs.readFileSync(path.join(d, logName), 'utf8'); } catch { }
  return { closed, code, childEndedAtExit, said: /child input: EPIPE/.test(journal), stack: /EPIPE[\s\S]*\n\s+at /.test(err), journal, tail: journal.slice(-240) + ' | ' + err.slice(-240) };
};
const judge = (ok, label, real, red) => {
  const failed = real.said || red.code === 1;
  if (!real.closed || !red.closed) return ok(`NOT FORMED (${label}): a stand-in child never closed its input (15 s) (the real ${real.closed}, the red ${red.closed})`, false, real.tail);
  if (!failed) return ok(`NOT FORMED (${label}): the write into the closed input failed in neither copy — nothing of the cure is judged`, false, { real, red });
  ok(`${label}: the write into a child's input that is gone does not end the wrapper — it says it in its journal and ends with the CHILD's end (code ${real.code}, the child ended first ${real.childEndedAtExit})`,
    real.said && real.code === 0 && real.childEndedAtExit === true && !real.stack, real);
  ok(`RED (${label}): the release's wrapper (no listener on the child's input) ends ${red.code} on that write, BEFORE the child's end, a stack on its stderr`,
    red.code === 1 && red.childEndedAtExit === false && red.stack, red);
};

const MM = mutantCopies('wrapper-input-gone', REPO);

// the two wrappers' scenes run AT ONCE (each judged on its own facts; the fast tier's time): their lines print as each section ends
const chatSection = (async () => {
  const lines = [], ok = okInto(lines);
  // THE RELEASE's chat wrapper keeps a last-resort handler (process.on('uncaughtException') logs «Uncaught: …» with its stack and the
  // wrapper lives): the unheard write did not END it, but the failure was a stack in its journal, never the child input's own words,
  // and — remote — the turn's line was LOST (never queued for the reconnect). The RED copy plants the release's write line back and
  // takes the listener away; a local leg and a remote leg, each judged on what differs
  const CW = path.join(REPO, 'data/bin/chat-wrapper.js'), cwSrc = fs.readFileSync(CW, 'utf8');
  const i0 = cwSrc.indexOf("    // 主开发 r8121: the write's OWN callback says a failed write"), i1 = cwSrc.indexOf("    }); return true; } catch {}\n", i0);
  if (i0 < 0 || i1 < 0) throw new Error('ANCHOR GONE: the chat wrapper\'s write block — move the RED with the product lines (B-0d3e)');
  const WRITE_BLOCK = cwSrc.slice(i0, i1 + "    }); return true; } catch {}\n".length);
  const RELEASE = anchored(anchored(cwSrc, WRITE_BLOCK, "    try { child.stdin.write(line + '\\n'); return true; } catch {}\n", 'the release\'s write'), "  child.stdin.on('error', () => { });\n", '', 'the release: no input listener');   // stale-pins: kept (the release's write, planted back; it answers «taken» as every write does now)
  const RED = MM.write('data/bin/chat-wrapper.js', RELEASE, 'release-write');
  const turnText = 'a turn written after the child closed its input';
  const turn = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: turnText }] } });
  // (1) LOCAL: the wrapper lives either way; the real one says the failed write as the child input's, never an «Uncaught» stack
  const [real, red] = await Promise.all([scene({ wrapper: CW, child: CLOSE_TAIL, turn, logName: 'chat-wrapper.log' }), scene({ wrapper: RED, child: CLOSE_TAIL, turn, logName: 'chat-wrapper.log' })]);
  if (!real.closed || !red.closed) ok(`NOT FORMED (the claude chat wrapper, local): a stand-in child never closed its input (15 s)`, false, real.tail);
  else if (!real.said && !/Uncaught: write EPIPE/.test(red.journal)) ok('NOT FORMED (the claude chat wrapper, local): the write failed in neither copy', false, { real, red });
  else {
    ok(`the claude chat wrapper, local: the failed write is SAID as the child input's (never an «Uncaught» stack) and the wrapper ends with the CHILD's end (code ${real.code})`,
      real.said && !/Uncaught: write EPIPE/.test(real.journal) && real.code === 0 && real.childEndedAtExit === true, real);
    ok('RED (the claude chat wrapper, local): the release\'s write — the failure reached the last-resort handler, «Uncaught: write EPIPE» with its stack in the journal, never said as the child input\'s', /Uncaught: write EPIPE/.test(red.journal) && !red.said, red);
  }
  // (2) REMOTE (a paired machine's transport): the transport closes its input and ends (a drop); the turn written then must reach the
  // NEXT transport — the real wrapper queues it again from the write's callback; the release's loses it
  const REMOTE = 'n=$(cat "$IG_DIR/runs" 2>/dev/null | wc -c); printf x >> "$IG_DIR/runs"; if [ "$n" -eq 0 ]; then exec 0<&-; : > "$IG_DIR/closed"; sleep 1.5; exit 4; else exec "$IG_NODE" -e "$IG_LOG"; fi';
  const LOGGER = "require('fs').writeFileSync(process.env.IG_DIR + '/up.1', ''); process.stdin.on('data', (x) => require('fs').appendFileSync(process.env.IG_DIR + '/in.1', x)); setInterval(() => { }, 1e3);";
  const remote = async (wrapper) => {
    const d = fs.mkdtempSync(path.join(tmp, 'r-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', REMOTE], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-remote-1', IG_DIR: d, IG_NODE: process.execPath, IG_LOG: LOGGER }, stdio: ['pipe', 'pipe', 'pipe'] });
    w.stdout.on('data', () => { }); w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r));
    let closed = false; for (let k = 0; k < 150 && !closed && w.exitCode === null; k++) { closed = fs.existsSync(path.join(d, 'closed')); if (!closed) await sleep(100); }
    let delivered = false;
    if (closed && w.exitCode === null) {
      try { w.stdin.write(turn + '\n'); } catch { }
      // the NEXT transport's start is a FACT (its «up» mark, a counted 10 s); the wrapper writes its queue AT that spawn, so the line has
      // a counted 2 s more to land — a release that never queued it is judged then, not after a flat 10 s
      let up = false, t0 = Date.now();
      for (; Date.now() - t0 < 10000 && !up && w.exitCode === null; await sleep(100)) up = fs.existsSync(path.join(d, 'up.1'));
      t0 = Date.now();
      while (up && Date.now() - t0 < 2000 && !delivered && w.exitCode === null) { try { delivered = fs.readFileSync(path.join(d, 'in.1'), 'utf8').includes(turnText); } catch { } if (!delivered) await sleep(100); }
    }
    let runs = 0; try { runs = fs.readFileSync(path.join(d, 'runs'), 'utf8').length; } catch { }
    let journal = ''; try { journal = fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { }
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }   // this suite's own wrapper, by its handle
    const up = fs.existsSync(path.join(d, 'up.1'));
    return { closed, up, delivered, runs, said: /child input: EPIPE — the line is queued for the reconnect/.test(journal), uncaught: /Uncaught: write EPIPE/.test(journal), tail: journal.slice(-240) };
  };
  // (3) r14953 (item 5): THE BOUND OF THE INPUT THAT WAITS (remote: a transport gone, 200 lines held for the next one) — past it the NEW
  // line is refused and SAID by its kind, an older held line is never dropped: a person's message by the put-back (one queue_dropped,
  // its cause «held»), a relay (a control request) by its own control_response, an error; the turn the refused message would have
  // opened is not running (the person's next message after the reconnect reaches the CLI). Placed by FACT: the first relay's write
  // failed and was queued (the input is gone, the stream ended), then ONE chunk — 199 relays, the person's message, one relay more —
  // formed when the journal says 200 pending. REDs: the release's bound (the oldest dropped unsaid) and the refused turn left open
  const heldText = 'a message past the held bound', laterText = 'a message after the reconnect';
  const BOUND_LINE = "  if (inputQueue.length >= HELD_MAX) { refuseLine(line, 'held'); return false; }   // r14953 (item 5): the NEW line refused and said — an older held line is never dropped\n  inputQueue.push(line);\n";
  const RED_SHIFT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, BOUND_LINE, '  inputQueue.push(line);\n  if (inputQueue.length > 200) inputQueue.shift();\n', 'the release\'s bound: the oldest dropped'), 'held-shift');
  const UNDO_LINE = "  if (takeOpeningBack(line) && why !== 'exit') { openedBack = true; if (!refusedFlush) refusedFlush = setImmediate(flushRefused); }   // C1; the CLI's own end is the end of its turn\n";
  const RED_OPEN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, UNDO_LINE, '', 'the refused turn left open'), 'held-open');
  const relay = (i) => JSON.stringify({ type: 'control_request', request_id: `ig-c${i}`, request: { subtype: 'mcp_status' } });
  const said = (id, text) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: id });
  // the chunk's lines the wrapper took while the transport was gone: each one's journal line between the first write's failure and the flush
  const handledBeforeFlush = (j) => { const i0 = j.indexOf('the line is queued for the reconnect'); if (i0 < 0) return 0; const i1 = j.indexOf('flushing ', i0); return (j.slice(i0, i1 < 0 ? j.length : i1).match(/queued input while disconnected|input refused/g) || []).length; };
  const bound = async (wrapper) => {
    const d = fs.mkdtempSync(path.join(tmp, 'b-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', REMOTE], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-bound-1', IG_DIR: d, IG_NODE: process.execPath, IG_LOG: LOGGER }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r));
    const journal = () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
    const got = () => { try { return fs.readFileSync(path.join(d, 'in.1'), 'utf8').split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
    const until = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms && w.exitCode === null; await sleep(50)) if (f()) return true; return !!f(); };   // a fact, under a counted expiry
    const closed = await until(() => fs.existsSync(path.join(d, 'closed')), 15000);
    let queued = false, formed = false, flushed = false, later = false;
    if (closed) {
      try { w.stdin.write(relay(0) + '\n'); } catch { }
      queued = await until(() => /child input: EPIPE — the line is queued for the reconnect/.test(journal()), 5000);
      if (queued) {
        try { w.stdin.write([...Array.from({ length: 199 }, (_, i) => relay(i + 1)), said('ig-p1', heldText), relay(200), ANSWER].join('\n') + '\n'); } catch { }   // ONE chunk
        formed = await until(() => handledBeforeFlush(journal()) >= 202, 5000);   // every line of the chunk met the gone transport, before the next one's flush
        flushed = await until(() => fs.existsSync(path.join(d, 'up.1')) && got().some((x) => x.request_id === 'ig-c199'), 12000);
        if (flushed) {
          try { w.stdin.write(said('ig-p2', laterText) + '\n'); } catch { }
          later = await until(() => got().some((x) => JSON.stringify(x).includes(laterText)) || recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-p2'), 5000);
        }
      }
    }
    const cap = got(), j = journal();
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }   // this suite's own wrapper, by its handle
    return { closed, queued, formed, flushed, later, ids: cap.filter((x) => x.type === 'control_request').map((x) => x.request_id),
      heldAt: cap.some((x) => JSON.stringify(x).includes(heldText)), laterAt: cap.some((x) => JSON.stringify(x).includes(laterText)),
      dropped: recs.filter((r) => r.type === 'queue_dropped'), answered: recs.filter((r) => r.type === 'control_response' && r.response && r.response.request_id === 'ig-c200'),
      laterHeld: recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-p2'), saidPerson: /input refused \(the held input is at its bound of 200\): the person's message ig-p1 put back/.test(j), tail: j.slice(-300) };
  };
  const brief = (s) => ({ ...s, ids: `${s.ids.length}: ${s.ids.slice(0, 2).join(',')}…${s.ids.slice(-2).join(',')}` });
  // ── 主开发 r14967 (round 399) C5: the cures' legs, each with its RED ──
  // the release's callback (a failed write: requeued remote under the bound, else «left to the child's exit», said by nothing)
  const c0 = cwSrc.indexOf('      const waits = (OFFSET_MODE || jumpRestart) && !shuttingDown;\n'), c1 = cwSrc.indexOf("      else if (!shuttingDown) refuseLine(line, waits ? 'held' : 'exit');\n", c0);
  if (c0 < 0 || c1 < 0) throw new Error('ANCHOR GONE: the chat wrapper\'s write callback — move the RED with the product lines (B-0d3e)');
  const CB_BLOCK = cwSrc.slice(c0, c1 + "      else if (!shuttingDown) refuseLine(line, waits ? 'held' : 'exit');\n".length);
  const NOT_BACK = anchored(cwSrc, '  if (!OFFSET_MODE) openerBack();\n', '', 'what opens a turn that never began comes back at the end (row B-2f5a)');   // …the release had no such road either
  const RED_CB = MM.write('data/bin/chat-wrapper.js', anchored(NOT_BACK, CB_BLOCK, "      const requeue = OFFSET_MODE && !shuttingDown && inputQueue.length < 200;\n      log(`child input: ${(err && (err.code || err.message)) || err} — ${requeue ? 'the line is queued for the reconnect' : 'left to the child\\'s exit'}`);\n      if (requeue) inputQueue.push(line);\n", 'the release\'s callback'), 'held-callback');
  const RED_SIB = MM.write('data/bin/chat-wrapper.js', anchored(NOT_BACK, "  refuseLine(line, 'exit');   // r14953 (item 5)'s sibling", "  log('dropped input: child stdin not writable'); //", 'the release\'s else: a log line only'), 'held-sibling');
  const RED_JUMP = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, '|| at(writingJump) ', '', 'the frame being written not matched'), "    if (!entry.handedBack) answer('turn', { did: 'ran' });", "    answer('turn', { did: 'ran' });", 'the «ran» answer whatever happened'), 'held-jump');
  const RED_C1 = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, UNDO_LINE, '  if (o && opensTurn(o)) { turnBusy = false; awaitingStart = false; }\n', 'the undo for any turn frame (f81f3d608)'),
    "  if (!sendChild(line)) return;   // r14967 C1: refused (said by its kind, put back) — never counted handed, never a history line\n", '  sendChild(line);\n', 'the hand-over counted whatever the write'), 'held-c1');
  // (4) THE WRITE's CALLBACK AT THE BOUND (remote): ONE chunk of 201 relays meets the gone transport — the first write fails (its callback
  // comes after the chunk is taken), the other 200 are held; that failed line is refused at the bound and answered as failed. Formed when
  // the journal says the failure AFTER «200 pending» (a copy-free fact). RED: the release's callback (the line left unsaid)
  const cbBound = async (wrapper) => {
    const d = fs.mkdtempSync(path.join(tmp, 'k-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', REMOTE], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-cb-1', IG_DIR: d, IG_NODE: process.execPath, IG_LOG: LOGGER }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r));
    const journal = () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
    const got = () => { try { return fs.readFileSync(path.join(d, 'in.1'), 'utf8').split('\n').map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return []; } };
    const until = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms && w.exitCode === null; await sleep(50)) if (f()) return true; return !!f(); };
    const closed = await until(() => fs.existsSync(path.join(d, 'closed')), 15000);
    let formed = false, flushed = false;
    if (closed) {
      try { w.stdin.write(Array.from({ length: 201 }, (_, i) => relay(i)).join('\n') + '\n'); } catch { }   // ONE chunk
      formed = await until(() => { const j = journal(), a = j.indexOf('queued input while disconnected (200 pending)'), b = j.indexOf('child input: EPIPE'); return a >= 0 && b > a; }, 5000);
      flushed = formed && await until(() => fs.existsSync(path.join(d, 'up.1')) && got().some((x) => x.request_id === 'ig-c200'), 12000);
    }
    const cap = got();
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }
    return { closed, formed, flushed, ids: cap.filter((x) => x.type === 'control_request').map((x) => x.request_id), answered: recs.filter((r) => r.type === 'control_response' && r.response && r.response.request_id === 'ig-c0'), tail: journal().slice(-300) };
  };
  // (5) / (6) LOCAL — a CLI whose input is gone while it lives on (until the leg's own release: its «go» file, by construction); (6) the
  // CLI said a running turn first (its state word and its init)
  const LOCAL = `[ -n "$IG_BUSY" ] && printf '%s\\n%s\\n' "$IG_STATE" "$IG_INIT"; exec 0<&-; : > "$IG_DIR/closed"; i=0; while [ ! -f "$IG_DIR/go" ] && [ "$i" -lt 300 ]; do sleep 0.05; i=$((i+1)); done; exit 0`;
  const STATE = JSON.stringify({ type: 'system', subtype: 'session_state_changed', state: 'running' });
  const INIT = JSON.stringify({ type: 'system', subtype: 'init', session_id: 'ig-local-1', cwd: tmp, model: 'stand-in', tools: [], permissionMode: 'default' });
  const JUMP_TEXT = 'a jump written into a gone input';
  const local = async (wrapper, busy) => {
    const d = fs.mkdtempSync(path.join(tmp, 'l-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', LOCAL], { env: { ...CLEAN_ENV, IG_DIR: d, IG_BUSY: busy ? '1' : '', IG_STATE: STATE, IG_INIT: INIT }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r));
    const journal = () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
    const until = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms && w.exitCode === null; await sleep(50)) if (f()) return true; return !!f(); };
    const f = {};
    f.closed = await until(() => fs.existsSync(path.join(d, 'closed')) && (!busy || recs.some((r) => r.type === 'system' && r.subtype === 'init')), 15000);
    if (f.closed && !busy) {
      try { w.stdin.write(said('ig-l1', 'L1 written into a gone input') + '\n'); } catch { }
      f.failed = await until(() => /child input: EPIPE/.test(journal()), 5000);
      if (f.failed) {
        try { w.stdin.write([said('ig-l2', 'L2 after the input is gone'), said('ig-l3', 'L3 after the input is gone')].join('\n') + '\n'); } catch { }   // ONE chunk
        try { w.stdin.write(JSON.stringify({ type: 'peer-message', text: JUMP_TEXT, fromName: 'ig-peer', cardText: null, kind: 'peer', jump: 'now', jumpId: 'ig-j1' }) + '\n'); } catch { }
        f.jumped = await until(() => recs.some((r) => r.type === 'peer_result'), 5000);   // the jump frame was taken — and the chunk before it
      }
    }
    if (f.closed && busy) {
      try { w.stdin.write(relay('k0') + '\n'); } catch { }
      f.failed = await until(() => /child input: EPIPE/.test(journal()), 5000);
      if (f.failed) {
        try { w.stdin.write([JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'S1 a steer into the running turn' }] }, webui_msg_id: 'ig-s1', webui_steer: true }), said('ig-p4', 'P4 a message after it')].join('\n') + '\n'); } catch { }   // ONE chunk
        try { w.stdin.write(relay('k1') + '\n'); } catch { }
        f.after = await until(() => recs.some((r) => r.type === 'control_response' && r.response && r.response.request_id === 'ig-ck1'), 5000);   // taken after the chunk
      }
    }
    fs.writeFileSync(path.join(d, 'go'), '');   // the leg's release: the CLI ends; the wrapper ends with it
    const code = await Promise.race([ended, sleep(10000).then(() => 'running')]);
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }
    f.ended = code === 0;
    const items = (r) => (r.items || []).map((it) => it.msgId);
    return { f, recs, dropped: recs.filter((r) => r.type === 'queue_dropped').map((r) => ({ by: r.by, ids: items(r) })), tail: journal().slice(-300) };
  };
  // (7) B-4f35 — a stand-in attach that says it is attached; `takes`: it has the FIRST line taken (the CLI's running word and its init follow it);
  // at its `after`-th line it says after which byte nothing was taken any more, and ends 6, as src/agentd/attach-cli.js does. Its successor writes down
  // what it is handed. Both end with their input
  const WHY = "const why = process.env.IG_CODE === 'input-full' ? 'the program there did not read in time what was sent to it. It still runs' : 'the program there no longer takes what is sent to it (ENXIO). It still runs';";
  const ATT = WHY + "const fs = require('fs'), say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'); say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), taken = 0;"
    + " process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); const n = b.toString('latin1').split('\\n').length - 1;"
    + " const T = Number(process.env.IG_TAKES) || 0; if (T && !taken && n >= T) { for (let i = 0; i < T; i++) taken = b.indexOf(10, taken) + 1; if (process.env.IG_STATE) process.stdout.write(process.env.IG_STATE + '\\n' + process.env.IG_INIT + '\\n'); }"
    + " if (n >= Number(process.env.IG_AFTER)) { process.stdin.pause(); say('input lost after byte ' + taken + ' (' + (process.env.IG_CODE || 'ENXIO') + ')'); say(why); say('took ' + b.length + ' bytes of its input'); say(why); process.exit(6); } });";
  const NEXT = "const fs = require('fs'), d = process.env.IG_DIR; fs.writeFileSync(d + '/in.1', ''); fs.writeFileSync(d + '/up.1', ''); process.stderr.write('[agentd-attach] attached sid=x pid=1 existing=true offset=0\\n'); process.stdin.on('data', (x) => fs.appendFileSync(d + '/in.1', x)); process.stdin.on('end', () => process.exit(0));";
  // …one whose link goes: of the lines it read the first IG_TAKES went on it. …and one whose conversation ends there with the first IG_TAKES taken: its last line comes, then the attach ends
  const lined = (then) => "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'); say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = false; process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (d) => { b = Buffer.concat([b, d]);"
    + " if (did || b.toString('latin1').split('\\n').length - 1 < Number(process.env.IG_AFTER)) return; did = true; let taken = 0; for (let i = 0; i < Number(process.env.IG_TAKES); i++) taken = b.indexOf(10, taken) + 1; " + then + " });";
  const DROP = lined("say('transport dead: x'); say('took ' + taken + ' bytes of its input'); say('transport dead: x'); process.exit(3);");
  const OVER = lined("say('input lost after byte ' + taken + ' (over)'); process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); setTimeout(() => { say('took ' + b.length + ' bytes of its input'); process.exit(3); }, 200);");
  const FAR = 'if [ -e "$IG_DIR/runs" ]; then exec "$IG_NODE" -e "$IG_NEXT"; fi; : > "$IG_DIR/runs"; exec "$IG_NODE" -e "$IG_ATT"';
  const deep = (o, id) => { if (!o || typeof o !== 'object') return null; if (o.msgId === id && o.state) return o.state; for (const v of Object.values(o)) { const r = deep(v, id); if (r) return r; } return null; };
  const ANSWER = JSON.stringify({ type: 'control_response', response: { subtype: 'success', request_id: 'ig-ask', response: { behavior: 'allow' } } });   // the person's answer to a permission card
  const unread = async (wrapper, takes) => {
    const d = fs.mkdtempSync(path.join(tmp, 'u-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', FAR], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-unread-1', IG_DIR: d, IG_NODE: process.execPath, IG_ATT: ATT, IG_NEXT: NEXT, IG_TAKES: takes ? '1' : '', IG_AFTER: takes ? '4' : '1', IG_STATE: STATE, IG_INIT: INIT }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r));
    const until = async (f, ms) => { for (const t0 = Date.now(); Date.now() - t0 < ms && w.exitCode === null; await sleep(50)) if (f()) return true; return !!f(); };
    const got = () => { try { return fs.readFileSync(path.join(d, 'in.1'), 'utf8'); } catch { return ''; } };
    const f = {};
    try { w.stdin.write(said('ig-u1', 'U1 the first message') + '\n'); } catch { }
    if (takes) {
      f.began = await until(() => recs.some((r) => r.type === 'system' && r.subtype === 'init'), 10000);
      try { w.stdin.write([JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'U2 into the running turn' }] }, webui_msg_id: 'ig-u2', webui_steer: true }), relay('u'), ANSWER].join('\n') + '\n'); } catch { }   // ONE chunk
    }
    f.next = await until(() => fs.existsSync(path.join(d, 'up.1')), 10000);
    try { w.stdin.write(said('ig-u3', 'U3 after it came back') + '\n'); } catch { }
    f.last = await until(() => got().includes('U3 after') || recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-u3'), 5000);
    let kept = null; try { for (const n of fs.readdirSync(path.join(d, 'handed'))) kept = kept || deep(JSON.parse(fs.readFileSync(path.join(d, 'handed', n), 'utf8')), 'ig-u2'); } catch { }
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }   // this suite's own wrapper, by its handle: its attach ends with its input
    let j = ''; try { j = fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { }
    return { f, recs, got: got(), kept, acts: recs.filter((r) => r.type === 'queue_dropped').map((r) => r.acts || 0), dropped: recs.filter((r) => r.type === 'queue_dropped').map((r) => ({ by: r.by, ids: (r.items || []).map((it) => it.msgId), texts: (r.items || []).map((it) => it.text) })),
      answered: recs.filter((r) => r.type === 'control_response' && r.response && r.response.request_id === 'ig-cu').map((r) => r.response.error), held: recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-u3'), tail: j.slice(-400) };
  };
  // …the same stand-ins, one chunk given and nothing after it: `first` = the first attach's own program, `lines` = the chunk; → what the NEXT one is handed
  const once = async (wrapper, { att = ATT, road = FAR, env = {}, options = [], lines, tell = null, late = null, stop = null, seen = null, after = '', ends = false, last, ms }) => {
    const d = fs.mkdtempSync(path.join(tmp, 'o-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', road, ...options], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-once-1', IG_DIR: d, IG_NODE: process.execPath, IG_ATT: att, IG_NEXT: NEXT, IG_TAKES: '', IG_AFTER: '1', IG_STATE: '', IG_INIT: '', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('close', r)), f = {};
    const until = async (fn, n) => { for (const t0 = Date.now(); Date.now() - t0 < n && w.exitCode === null; await sleep(50)) if (fn()) return true; return !!fn(); };
    const got = () => { try { return fs.readFileSync(path.join(d, 'in.1'), 'utf8'); } catch { return ''; } };
    try { if (lines.length) w.stdin.write(lines.join('\n') + '\n'); } catch { }
    const journal = () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } };
    if (late) { f.when = await until(() => late.when(recs, journal()), 10000); try { w.stdin.write(late.line + '\n'); } catch { } }
    if (tell) { f.given = await until(() => tell(recs), 10000); fs.writeFileSync(path.join(d, 'go'), ''); }
    if (stop) { f.stopped = await until(() => stop(journal()), 10000); try { w.stdin.write(STOP + '\n'); } catch { } }
    if (ends) f.ended = await Promise.race([ended.then((c) => c === 0), sleep(15000).then(() => false)]);
    else f.next = await until(() => fs.existsSync(path.join(d, 'up.1')), 15000);
    if (after) { try { w.stdin.write(after + '\n'); } catch { } }
    const came = !ends && await until(() => (seen ? seen(journal()) : typeof last === 'function' ? last(got(), recs) : got().includes(last)), ms); if (!ends) await sleep(200);
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }
    const j = journal(), rec = {}; try { for (const n of fs.readdirSync(path.join(d, 'handed'))) { const o = JSON.parse(fs.readFileSync(path.join(d, 'handed', n), 'utf8')); for (const id of ['ig-s2']) rec[id] = rec[id] || deep(o, id); } } catch { }
    const q0 = j.indexOf('the line is queued for the reconnect'), t0 = j.search(/took \d+ bytes of its input/);   // (the number: the wrapper's first line quotes the stand-in's own text, which carries none)
    return { f, came, rec, holds: Number((/or for ([\d.]+) s/.exec(j) || [])[1]) || 0, at: [...j.matchAll(/Spawned child PID=\d+ offset=(\d+)/g)].map((m) => m[1]).join(), failedFirst: q0 >= 0 && t0 > q0, waits: [...j.matchAll(/reconnect #(\d+) in/g)].map((m) => m[1]).join(), got: got(), dropped: recs.filter((r) => r.type === 'queue_dropped').map((r) => ({ by: r.by, ids: (r.items || []).map((it) => it.msgId) })), acts: recs.filter((r) => r.type === 'queue_dropped').map((r) => r.acts || 0), taken: recs.filter((r) => r.type === 'queue_op_result' && r.op === 'remove').map((r) => r.msg_id), refused: recs.filter((r) => r.type === 'control_response' && r.response?.subtype === 'error').map((r) => r.response.request_id), tail: j.slice(-400), recs: () => recs };
  };
  // an attach that never opens: it reads nothing, and once the leg has said that a line was given it says so and ends
  const SHUT = "const fs = require('fs'), say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'), g = process.env.IG_DIR + '/go', p = process.ppid; setInterval(() => { if (process.ppid !== p) process.exit(0); if (!fs.existsSync(g)) return; say('no link token (hub-unreachable): x'); say('took 0 bytes of its input'); say('no link token (hub-unreachable): x'); process.exit(5); }, 50);";
  // …and an ssh that never reaches that machine: it reads nothing, says why in its own words and ends
  const NOROAD = SHUT.replace(/say\('no link token.*?process\.exit\(5\);/, "process.stderr.write('ssh: connect to host x port 22: Connection timed out\\n'); process.exit(255);");
  // …and an attach that stood, read the line and went without a count of it: its word came before its end, or nothing but a line of that program's output, read after it
  const WENT = (first, then) => `const g = process.env.IG_DIR + '/go'; ${first} process.stdin.once('data', () => { const t = setInterval(() => { if (!require('fs').existsSync(g)) return; clearInterval(t); ${then} process.exit(255); }, 20); });`;
  const STOOD = WENT("process.stderr.write('[keeper] attached offset=0\\n');", '');
  const AFTER = WENT('', "require('child_process').spawn('sh', ['-c', 'n=0; until grep -q \"Child exited\" \"$IG_DIR/chat-wrapper.log\" || [ $n -ge 500 ]; do n=$((n+1)); sleep 0.02; done; echo {}'], { stdio: ['ignore', 'inherit', 'ignore'] });");
  const pad = (id, n) => JSON.stringify({ type: 'control_request', request_id: id, request: { subtype: 'mcp_status', pad: 'x'.repeat(n) } });
  const behind = (wrapper, ms, code = 'input-full') => once(wrapper, { env: { IG_CODE: code }, lines: [said('ig-b1', 'B1 opens a turn'), said('ig-b2', 'B2 waits behind it')], last: 'B2 waits', ms });
  const STOP = JSON.stringify({ type: 'control_request', request_id: 'ig-stop', request: { subtype: 'interrupt' } });
  const stopped = (wrapper, ms) => once(wrapper, { env: { IG_AFTER: '2' }, lines: [said('ig-t1', 'T1 opens a turn'), STOP], after: said('ig-t2', 'T2 after the Stop'), last: 'T2 after', ms });
  const dropped = (wrapper, ms = 10000) => once(wrapper, { att: DROP, env: { IG_TAKES: '1', IG_AFTER: '2' }, lines: [relay('d0'), said('ig-d1', 'D1 behind the held link')], last: 'D1 behind', ms });
  const overThere = (wrapper) => once(wrapper, { att: OVER, env: { IG_TAKES: '1', IG_AFTER: '2' }, lines: [relay('e0'), said('ig-e1', 'E1 never taken'), said('ig-e2', 'E2 waits behind it')], ends: true });
  const goals = (wrapper) => once(wrapper, { env: { IG_AFTER: '3' }, lines: [JSON.stringify({ type: 'set-goal', goal: 'G1' }), JSON.stringify({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }), JSON.stringify({ type: 'set-goal', goal: 'G2' })], last: '/goal', ms: 500 });
  // a link that goes in the middle of the second line it was given
  const CUT = lined("say('transport dead: x'); say('took ' + (taken + 9) + ' bytes of its input'); say('transport dead: x'); process.exit(3);");
  const inTwo = (wrapper) => once(wrapper, { att: CUT, env: { IG_TAKES: '1', IG_AFTER: '2' }, lines: [relay('t0'), said('ig-x1', 'X1 cut in two'), said('ig-x2', 'X2 waits behind it')], last: 'X2 waits', ms: 4000 });
  // its last line, then more of its input for as long as it stands: it ends once the leg says so and it has read a second line, or 1.5 s later
  const LASTS = "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'), g = process.env.IG_DIR + '/go', p = process.ppid; say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = false, t = 0; const n = () => b.toString('latin1').split('\\n').length - 1;"
    + " process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); if (!did && n() >= 1) { did = true; process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); } });"
    + " setInterval(() => { if (process.ppid !== p) process.exit(0); if (!require('fs').existsSync(g)) return; t = t || Date.now(); if (n() < 2 && Date.now() - t < 1500) return; say('took ' + b.length + ' bytes of its input'); process.exit(3); }, 20);";
  const tooLate = (wrapper) => once(wrapper, { att: LASTS, lines: [relay('l0')], late: { when: (r, j) => /remote session exited on host/.test(j), line: said('ig-l9', 'L9 after its last line') }, tell: (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'ig-l9'), ends: true });
  // …the write that failed with a line in it that went, by the attach's own count: at a link's end, and at the conversation's
  const COUNTS = (last) => `const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'), g = setInterval(() => { if (!require('fs').existsSync(process.env.IG_DIR + '/go')) return; clearInterval(g); say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = false; process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); if (did || b.toString('latin1').split('\\n').length - 1 < 2) return; did = true; process.stdin.pause(); ${last ? "process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); " : ''}say('took ' + b.length + ' bytes of its input'); setTimeout(() => process.exit(3), 50); }); }, 20);`;
  const failed = (wrapper, last) => once(wrapper, { att: COUNTS(last), lines: [pad('ig-w0', 3 * WMEM), relay('w1'), pad('ig-w2', 15 * WMEM)], tell: (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'ig-w2'), ends: last, last: 'ig-cw1', ms: 1500 });
  // a message handed into a running turn, and that program ends without it
  const STEERS = "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'); say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = 0, first = 0; process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); const n = b.toString('latin1').split('\\n').length - 1;"
    + " if (!did && n >= 1) { did = 1; first = b.indexOf(10) + 1; process.stdout.write(process.env.IG_STATE + '\\n' + process.env.IG_INIT + '\\n'); } if (did === 1 && n >= 2) { did = 2; setTimeout(() => { say('input lost after byte ' + first + ' (over)'); process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); setTimeout(() => { say('took ' + b.length + ' bytes of its input'); process.exit(3); }, 200); }, 200); } });";
  const steerLost = (wrapper) => once(wrapper, { att: STEERS, env: { IG_STATE: STATE, IG_INIT: INIT }, lines: [said('ig-s0', 'S0 opens a turn')], late: { when: (recs) => recs.some((r) => r.type === 'system' && r.subtype === 'init'), line: JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'S2 into the running turn' }] }, webui_msg_id: 'ig-s2', webui_steer: true }) }, ends: true });
  // an attach of a conversation that has ended: it reads nothing, its last line comes, it says so and ends; its words may come after its own end
  const ENDS = (after) => "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'); say('attached sid=x pid=1 existing=true offset=0'); setTimeout(() => { process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); "
    + (after ? "require('child_process').spawn('/bin/sh', ['-c', 'sleep 0.5; echo \"[agentd-attach] took 0 bytes of its input\" >&2'], { stdio: ['ignore', 'ignore', 'inherit'] }); " : "say('took 0 bytes of its input'); ") + "setTimeout(() => process.exit(3), 50); }, 300);";
  const wordsAfter = (wrapper) => once(wrapper, { att: ENDS(true), lines: [said('ig-a1', 'A1 to an ended one')], ends: true });
  const HELD_OVER = lined("say('transport dead: x'); say('took 0 bytes of its input'); say('transport dead: x'); process.exit(3);"), OVER_DROP = lined("say('input lost after byte ' + taken + ' (over)'); say('transport dead: x'); say('took ' + b.length + ' bytes of its input'); say('transport dead: x'); process.exit(3);");
  const thenEnded = (wrapper) => once(wrapper, { att: HELD_OVER, env: { IG_NEXT: ENDS(false) }, lines: [said('ig-n1', 'N1 given again to an ended one')], ends: true });
  const overDropped = (wrapper) => once(wrapper, { att: OVER_DROP, env: { IG_NEXT: ENDS(false) }, lines: [said('ig-v1', 'V1 never taken'), said('ig-v2', 'V2 waits behind it')], ends: true });
  // …and the same loss twice, no output between: how long the wrapper waits each time
  const twice = (wrapper) => once(wrapper, { env: { IG_NEXT: "require('fs').writeFileSync(process.env.IG_DIR + '/up.1', ''); " + ATT }, lines: [said('ig-r1', 'R1 lost')], after: said('ig-r2', 'R2 lost too'), seen: (j) => (j.match(/reconnect #\d+ in/g) || []).length >= 2, ms: 10000 });
  // a link that goes with all of the second line on it but its line end; what the next attach is handed first is that end. …and the conversation that has ended by then
  const BARE = lined("say('transport dead: x'); say('took ' + (taken - 1) + ' bytes of its input'); say('transport dead: x'); process.exit(3);");
  const endMissing = (wrapper) => once(wrapper, { att: BARE, env: { IG_TAKES: '2', IG_AFTER: '3' }, lines: [relay('f0'), said('ig-f1', 'F1 lacks its line end'), relay('f3')], after: said('ig-f2', 'F2 after it'), last: 'ig-cf3', ms: 4000 });
  // …and that end turned away once, by a machine where too much waits already: the line waits there too, and will run
  const FULL = "const m = process.env.IG_DIR + '/full'; if (!require('fs').existsSync(m)) { require('fs').writeFileSync(m, ''); const say = (x) => process.stderr.write('[agentd-attach] ' + x + '\\n'); say('attached sid=x pid=1 existing=false offset=0'); process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (x) => { process.stdin.pause(); say('input lost after byte 0 (input-full)'); say('took ' + x.length + ' bytes of its input'); process.exit(6); }); } else { " + NEXT + ' }';
  const endFull = (wrapper, ms) => once(wrapper, { att: BARE, env: { IG_TAKES: '2', IG_AFTER: '2', IG_NEXT: FULL }, lines: [relay('f0'), said('ig-f1', 'F1 lacks its line end')], last: '\n', ms });
  const endNever = (wrapper) => once(wrapper, { att: BARE, env: { IG_TAKES: '2', IG_AFTER: '2', IG_NEXT: ENDS(false) }, lines: [relay('f0'), said('ig-f1', 'F1 lacks its line end')], ends: true });
  // a turn that runs; a message waits behind it, an answer is given into it; its program ends and has taken neither
  const quitting = (need, then) => "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'), g = process.env.IG_DIR + '/go', p = process.ppid; say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = false; const n = () => b.toString('latin1').split('\\n').length - 1;"
    + " process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); if (!did && n() >= 1) { did = true; process.stdout.write(process.env.IG_STATE + '\\n' + process.env.IG_INIT + '\\n'); } });"
    + " const t = setInterval(() => { if (process.ppid !== p) process.exit(0); if (n() < " + need + " || !require('fs').existsSync(g)) return; clearInterval(t); " + then + " }, 20);";
  const GONE = "say('input lost after byte ' + (b.indexOf(10) + 1) + ' (over)'); ", QUITS = quitting(2, GONE + "process.stdout.write(JSON.stringify({ type: '_remote_exit', code: 0 }) + '\\n'); setTimeout(() => { say('took ' + b.length + ' bytes of its input'); process.exit(3); }, 200);");
  const quits = (wrapper, other = {}) => once(wrapper, { att: QUITS, env: { IG_STATE: STATE, IG_INIT: INIT }, lines: [said('ig-q1', 'Q1 opens a turn')], late: { when: (recs) => recs.some((r) => r.type === 'system' && r.subtype === 'init'), line: said('ig-q2', 'Q2 waits behind it') + '\n' + ANSWER }, tell: (recs) => recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-q2'), ends: true, ...other });
  // …the same end, the link gone before its last line: said while the wrapper still asks for that machine. …and one that MAY still run there: the link goes with the turn running, and the next
  // attach is handed an answer, reads nothing and says so: not said to have ended. A message that carries no id waits too, and one of VibeSpace's own
  const quitsCut = (wrapper) => quits(wrapper, { att: quitting(2, GONE + "say('transport dead: x'); say('took ' + b.length + ' bytes of its input'); say('transport dead: x'); process.exit(3);"), ends: false, last: 'Q2 waits', ms: 300 });
  const NOID = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'Q3 carries no id' }] } });
  const MAY = "process.stdout.write(JSON.stringify({ type: '_remote_mayrun', pid: 4321, why: 'unread' }) + '\\n'); setTimeout(() => process.exit(4), 400);", OWN = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'Q4 is VibeSpace\'s own' }] }, webui_origin: 'dispatch' });
  // (its first attach never said that it stood: the next one is given its lines at once)
  const mayRun = (wrapper) => quits(wrapper, { att: anchored(quitting(2, "say('transport dead: x'); say('took ' + (b.indexOf(10) + 1) + ' bytes of its input'); say('transport dead: x'); process.exit(3);"), "say('attached sid=x pid=1 existing=false offset=0'); ", '', 'an attach without its word'), env: { IG_STATE: STATE, IG_INIT: INIT, IG_NEXT: MAY }, late: { when: (recs) => recs.some((r) => r.type === 'system' && r.subtype === 'init'), line: [said('ig-q2', 'Q2 waits behind it'), NOID, OWN, ANSWER].join('\n') }, tell: (recs) => recs.filter((r) => r.type === 'queued_input').length === 3 });
  // ON THIS MACHINE (主开发 r17161): a turn runs, a message waits behind it with one of VibeSpace's own, and the program ends
  const endsHere = (wrapper) => quits(wrapper, { att: quitting(1, 'process.exit(0);'), env: { IG_STATE: STATE, IG_INIT: INIT, VIBESPACE_REMOTE_SID: '' }, late: { when: (recs) => recs.some((r) => r.type === 'system' && r.subtype === 'init'), line: [said('ig-q2', 'Q2 waits behind it'), OWN].join('\n') }, tell: (recs) => recs.filter((r) => r.type === 'queued_input').length === 2 });
  // the hub's own clear of a goal, then the person's: the same words
  const clears = (wrapper) => once(wrapper, { env: { IG_AFTER: '2' }, lines: [JSON.stringify({ type: 'set-goal', goal: null, webui_origin: 'goal-sync' }), JSON.stringify({ type: 'set-goal', goal: null })], last: '/goal', ms: 500 });
  let WMEM = 212992; try { WMEM = Math.max(WMEM, Number(fs.readFileSync('/proc/sys/net/core/wmem_default', 'utf8')) || 0); } catch { }   // what a child's input holds unread on this machine: «wider than every pipe» is told from it
  // three lines in one chunk: the first leaves alone, the other two in ONE write that the attach's end cuts off in the last; it took the first two
  const LATE = `const g = setInterval(() => { if (!require('fs').existsSync(process.env.IG_DIR + '/go')) return; clearInterval(g); ${ATT} }, 20);`;   // it reads once this wrapper has all three
  const cutOff = (wrapper) => once(wrapper, { att: LATE, env: { IG_TAKES: '2', IG_AFTER: '2' }, lines: [pad('ig-w0', 3 * WMEM), relay('w1'), pad('ig-w2', 15 * WMEM)], tell: (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'ig-w2'), last: 'ig-cw1', ms: 1500 });
  // …the write that fails BEFORE the attach says how much went: a shell whose own reader has read two lines closes that input for real, and says the count half a second later
  const READS = "const g = setInterval(() => { if (!require('fs').existsSync(process.env.IG_DIR + '/go')) return; clearInterval(g); let b = Buffer.alloc(0), did = false; process.stdin.on('data', (d) => { if (did) return; b = Buffer.concat([b, d]); if (b.toString('latin1').split('\\n').length - 1 < 2) return; did = true; process.stdin.pause(); process.stdout.write(String(b.length), () => process.exit(0)); }); }, 20);";
  const SHUTS = 'if [ -e "$IG_DIR/runs" ]; then exec "$IG_NODE" -e "$IG_NEXT"; fi; : > "$IG_DIR/runs"; echo "[agentd-attach] attached sid=x pid=1 existing=false offset=0" >&2; n=$("$IG_NODE" -e "$IG_ATT"); exec 0<&-; sleep 0.5; echo "[agentd-attach] took $n bytes of its input" >&2; exit 3';
  const failedBefore = (wrapper) => once(wrapper, { att: READS, road: SHUTS, lines: [pad('ig-w0', 3 * WMEM), relay('w1'), pad('ig-w2', 15 * WMEM)], tell: (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'ig-w2'), last: 'ig-cw1', ms: 1500 });
  const notOpen = (wrapper, ms, att = SHUT) => once(wrapper, { att, lines: [said('ig-o1', 'O1 given before it opened')], tell: (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === 'ig-o1'), last: 'O1 given', ms });
  // …and an attach whose machine does not read: one line wider than every pipe, then 200 more; the last thing sent is an ask the wrapper answers itself
  const silent = async (wrapper) => {
    const d = fs.mkdtempSync(path.join(tmp, 'n-'));
    const w = spawn(process.execPath, [wrapper, path.join(d, 's.buf'), path.join(d, 's.json'), 'sh', '-c', 'exec "$IG_NODE" -e "$IG_DEAF"'], { env: { ...CLEAN_ENV, VIBESPACE_REMOTE_SID: 'ig-silent-1', IG_DIR: d, IG_NODE: process.execPath, IG_DEAF: "process.stderr.write('[agentd-attach] attached sid=x pid=1 existing=false offset=0\\n'); const p = process.ppid; setInterval(() => { if (process.ppid !== p) process.exit(0); }, 50);" }, stdio: ['pipe', 'pipe', 'pipe'] });
    const recs = []; let out = '';
    w.stdout.on('data', (x) => { out += x; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
    w.stderr.on('data', () => { }); w.stdin.on('error', () => { });
    const ended = new Promise((r) => w.on('exit', r)), f = {};
    const wide = JSON.stringify({ type: 'control_request', request_id: 'ig-cwide', request: { subtype: 'mcp_status', pad: 'x'.repeat(2 * WMEM) } });
    f.stands = false; for (const t0 = Date.now(); Date.now() - t0 < 10000 && !(f.stands = /attached sid=x/.test((() => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } })())); await sleep(50)) { }
    try { w.stdin.write([wide, ...Array.from({ length: 200 }, (_, i) => relay('n' + i)), JSON.stringify({ type: 'queue-op', op: 'remove', id: 'none' })].join('\n') + '\n'); } catch { }
    for (const t0 = Date.now(); Date.now() - t0 < 10000 && !(f.taken = recs.some((r) => r.type === 'queue_op_result')); await sleep(50)) { }
    if (w.exitCode === null) { try { w.kill('SIGKILL'); } catch { } await ended; }
    return { f, refused: recs.filter((r) => r.type === 'control_response').map((r) => [r.response.request_id, r.response.error]) };
  };
  const RED_MUTE = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, '      if (me === child) lostThere(feed);   // B-4f35\n', '', 'nothing said at that end'), ' if (childDead && remoteExited === null) lostThere(feed); }', ' }', 'nor after it'), 'unread-mute');
  const RED_ALL = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'f.rows.filter((r) => r.end > f.lostAfter)', 'f.rows.slice()', 'every line put back'), 'unread-all');
  const RED_GROWS = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "    if (OFFSET_MODE && f.wait >= HELD_MAX) { refuseLine(line, f.stood ? 'unread' : 'held'); return false; }", '    ', 'no bound'), 'unread-grows');
  const RED_STUCK = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'function goOn() { armBound(); drainPromptQueue(); }', 'function goOn() { armBound(); }', 'what waited behind it left waiting'), 'unread-stuck');
  const RED_QUIET = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "  if (act) { lostActs[why === 'held' || why === 'unread' ? why : 'exit']++; if (!refusedFlush) refusedFlush = setImmediate(flushRefused); }\n", '', 'an answer not counted'), 'unread-quiet');
  const RED_TWICE = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, "      if (f.said !== null) { if (end > f.said) { notTaken(f, line, end); if (f.why === 'unread') goOn(); } return; }", '      ', 'the callback after the word'), 'if (OFFSET_MODE) f.again.push({ line, end, size }); }', '}', 'the lines queued again not known'), 'unread-twice');
  const RED_GONE = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '    if (took) giveAgain(feed, Number(took[1]));\n', '', 'how much of its input went not heard'), 'unread-gone');
  const NEVER = '{ neverStood(feed); ', RED_SILENT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, NEVER, '{ ', 'an attach that said nothing at all'), 'unread-silent');
  const RED_DEAF = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, NEVER, '{ ', 'an attach that said nothing at all'), '    if (took) giveAgain(feed, Number(took[1]));\n', '', 'nor how much of its input went'), 'unread-deaf');
  const RED_GIVEN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '    giveAgain(feed, 0);   // B-4f35: the keeper', '    // B-4f35: the keeper', 'what the last attach was given'), 'unread-given');
  const RED_OWN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'promptQueue.filter((q) => !q.origin && !q.jump);', 'promptQueue.filter((q) => !q.jump);', "VibeSpace's own too"), 'unread-own');
  const RED_STOOD = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'if (!f.stood && f.took === null', 'if (f.took === null', 'whether it stood not asked'), 'unread-stood');
  const RED_AFTER = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  if (from === child) feed.stood = true;', '  if (from === child && !childDead) feed.stood = true;', 'what is read after its end not counted'), 'unread-after');
  const RED_AGAIN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'const rows = f.rows.concat(failed.filter(outOfLine)).filter(whole),', 'const rows = f.rows.concat(failed.filter(outOfLine)),', 'every line given again'), 'unread-again');
  const RED_LEFT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, " if (f.code !== 'input-full') takeHeldBack('unread');", '', 'what waited behind it handed on'), 'unread-left');
  const RED_WINDOW = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'function goOn() { armBound(); drainPromptQueue(); }', 'function goOn() { drainPromptQueue(); }', "the Stop's window without its bound"), 'unread-window');
  const RED_ENDED = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "for (const f of oldFeeds.splice(0).concat(feed)) sayUnread(f, why, true); for (const l of inputQueue.splice(0, inputQueue.length)) refuseLine(l, why); takeHeldBack(why); }", '}', 'nothing said at the end'), 'unread-ended');
  const RED_CLEAR = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, ", ...(typeof parsed.webui_origin === 'string' && parsed.webui_origin ? { webui_origin: parsed.webui_origin.slice(0, 40) } : {}) };", ' };', "the hub's own clear counted"), 'unread-clear');
  const RED_CUT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  for (const r of torn) sayCut(r.line, r.end - took);\n', '', 'a line cut in two said'), 'unread-cut');
  const RED_FAILED = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, 'failed = f.again.splice(0);', 'failed = [];', 'the lines whose write failed judged by that count'), '      if (OFFSET_MODE && f.took !== null && f.lostAfter === null && end - size < f.took) {', '      if (false) {', 'nor one whose failure comes after it'), 'unread-failed');
  const RED_LATE = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  if (OFFSET_MODE && remoteExited !== null && inputQueue.length < HELD_MAX) {', '  if (false) {', 'nothing given after the last line'), 'unread-late');
  const RED_RECORD = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "if (f.by === 'unread' || f.by === 'exit') for", "if (f.by === 'unread') for", 'its record ended at an end too'), 'unread-record');
  const RED_HEARD = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "const heard = OFFSET_MODE || unbegun() || ownTurn.length ? new Promise((r) => me.once('close', r)) : null;", 'const heard = null;', 'its last words waited for'), 'unread-heard');
  const RED_OVER = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "if (f.code !== 'over') { sayUnread(f); return; }", '{ sayUnread(f); return; }', 'an end said as an end'), 'unread-over');
  const RED_SLOW = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'if (refusedRows.unread.length) { reconnectAttempts = 0; if', 'if (refusedRows.unread.length) { if', 'the wait short again'), 'unread-slow');
  const RED_HELD = MM.write('data/bin/chat-wrapper.js', anchored(anchored(cwSrc, 'refuseLine(l, why); takeHeldBack(why); }', 'refuseLine(l, why); if (refusedRows[why].length) takeHeldBack(why); }', 'what waits at an end back only beside a message'), 'const act = OFFSET_MODE && ', "const act = why === 'unread' && ", 'an answer counted of a program that lives alone'), 'unread-held');
  const RED_BARE = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "  if (left === 1 && why === 'unread') { endOwed = line; inputQueue.unshift(''); return; }", '', 'a line that lacks its end alone'), 'unread-bare');
  const RED_NEVER = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "  if (line === '' && endOwed !== null) { line = endOwed; endOwed = null; }", '', 'whose end it was'), 'unread-never');
  const RED_SAME = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'const act = OFFSET_MODE && ', "const act = OFFSET_MODE && !line.includes('/goal clear') && ", 'a clear known by its words'), 'unread-same');
  const RED_CUTEND = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "sayUnread(f, 'exit'); takeHeldBack('exit'); }", "sayUnread(f, 'exit'); if (refusedRows.exit.length) takeHeldBack('exit'); }", 'what waits back at once'), 'unread-cutend');
  const RED_MAYRUN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "const why = remoteMayRun && remoteExited === null ? 'unread' : 'exit'; for (const f of oldFeeds", "const why = 'exit'; for (const f of oldFeeds", 'one that may run said as ended'), 'unread-mayrun');
  const RED_NOID = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'promptQueue.filter((q) => !q.origin && !q.jump);', 'promptQueue.filter((q) => !q.origin && !q.jump && q.msgId);', 'a message without an id'), 'unread-noid');
  const RED_BEHIND = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "{ endOwed = line; inputQueue.unshift(''); return; }", "{ endOwed = line; inputQueue.push(''); return; }", 'the end first'), 'unread-behind');
  const RED_HERE = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "  else takeHeldBack('exit');   // …and on this machine: a message that waits behind a turn never ran\n", '', 'what waits here'), 'held-here');
  const RED_FULL = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "  if (f.code === 'input-full' && !last && f.why === 'unread' && (line === '' || end - f.said === 1)) { if (line !== '') endOwed = line; inputQueue.unshift(''); return; }\n", '', 'the end turned away given again'), 'unread-full');
  // NOTHING IS HANDED OVER BEFORE THE LINK STANDS (主开发 r17161): the first attach says that it stands and goes; a message comes; the next one writes down what it is handed, and beside it WORD as it
  // says that it stands, by its word or by its first byte. It says so once it was handed a line, or after half a second. …one that goes again before it said so, and a third. …and one that never does
  const GOES = "process.stderr.write('[keeper] attached offset=0\\n', () => process.exit(255));";
  const NOTES = "const fs = require('fs'), d = process.env.IG_DIR, put = (x) => fs.appendFileSync(d + '/in.1', x); let got = 0; process.stdin.on('data', (x) => { got = 1; put(x); }); process.stdin.on('end', () => process.exit(0)); const then = (fn) => { const t0 = Date.now(), t = setInterval(() => { if (!got && Date.now() - t0 < 500) return; clearInterval(t); fn(); }, 20); };";
  const UP = " fs.writeFileSync(d + '/up.1', '');", WORD = " put('WORD\\n'); process.stderr.write('[keeper] attached offset=0\\n');", BYTE = " put('WORD\\n'); process.stdout.write('{}\\n');";
  const AGAIN = NOTES + " if (fs.existsSync(d + '/second')) {" + UP + WORD + " } else { fs.writeFileSync(d + '/second', ''); then(() => { put('GONE\\n'); process.exit(255); }); }";
  const HUB = [...fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8').matchAll(/'-o', '(ServerAlive(?:Interval|CountMax)=(\d+))'/g)], ssh = HUB.flatMap((m) => ['-o', m[1]]);   // what the hub's own ssh commands name
  const waited = (wrapper, next, other = {}) => once(wrapper, { att: GOES, options: ssh, env: { IG_NEXT: next }, lines: [], late: { when: (r, j) => /Child exited with code 255/.test(j), line: said('ig-h1', 'H1 while the link is away') }, last: 'H1 while', ms: 10000, ...other });
  // …for the copy that hands its line over at the start: there the next one says nothing until it HAS that line. By its half second, on a busy machine, it said its word first, and the red proved nothing
  const ONCE_HANDED = (next) => anchored(next, 'if (!got && Date.now() - t0 < 500) return;', 'if (!got) return;', 'its word waits for the line alone');
  const older = (wrapper, ms) => waited(wrapper, NOTES + UP, { options: ['-o', 'ServerAliveInterval=0.25', '-o', 'ServerAliveCountMax=1'], late: { when: (r, j) => /Child exited with code 255/.test(j), line: [said('ig-h1', 'H1 while the link is away'), ...Array.from({ length: 200 }, (_, i) => relay('h' + i))].join('\n') }, last: 'ig-ch198', ms });
  // …and a line that machine took but for its own end, turned away because too much waits there
  const LACKS = anchored(ATT, "say('input lost after byte ' + taken +", "say('input lost after byte ' + (b.length - 1) +", 'all of it but its end'), lacks = (wrapper, ms) => once(wrapper, { att: LACKS, env: { IG_CODE: 'input-full' }, lines: [said('ig-g1', 'G1 lacks its line end there')], last: '\n', ms });
  const RED_EAGER = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  if (attachSaid) holdFeed();\n', '', 'given before the link stands'), 'unread-eager');
  const RED_NOBYTE = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'if (feed.asks.size) setImmediate(() => { if (me === child) openFeed(); }); else openFeed();', '', 'the first byte not taken for the word'), 'unread-nobyte');
  const RED_FOREVER = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'openFeed(true); }, SILENT_MS);', '}, SILENT_MS);', 'one that never says it waited for'), 'unread-forever');
  const RED_SHORT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "(sshNumber('ServerAliveCountMax', 4) + 2)", "sshNumber('ServerAliveCountMax', 4)", 'no longer than ssh gives a dead link'), 'unread-short');
  const RED_LACKS = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "(line === '' || end - f.said === 1)", "line === ''", 'an end refused with its line'), 'unread-lacks');
  // (8) A TURN THAT IS OVER BEFORE IT REACHED THAT MACHINE. The CLI there has said that it is idle; then a message, and a Stop behind it while the link is down; or a message that the agent there does not take
  const IDLE = STATE.replace('running', 'idle'), isIdle = (r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle';
  const stopHere = (wrapper, word = IDLE) => waited(wrapper, NOTES + UP + ' then(() => {' + WORD + ' });', { att: "process.stdout.write(process.env.IG_IDLE + '\\n', () => { " + GOES + ' });', env: { IG_IDLE: word, IG_NEXT: NOTES + UP + ' then(() => {' + WORD + ' });' }, late: { when: (r, j) => /Child exited with code 255/.test(j), line: said('ig-h1', 'H1 while the link is away') + '\n' + STOP }, last: 'ig-stop' });
  const notThere = (wrapper) => once(wrapper, { att: "process.stdout.write(process.env.IG_IDLE + '\\n'); " + ATT, env: { IG_IDLE: IDLE }, lines: [], late: { when: (r) => r.some(isIdle), line: said('ig-n1', 'N1 is not taken there') }, seen: (j) => /ig-n1 put back into the input box/.test(j), ms: 15000 });
  // …the same where a turn has ended there and a helper of it works on, or asks for a permission: the CLI's own last word is no idle
  const DONE = JSON.stringify({ type: 'result', subtype: 'success', is_error: false, session_id: 'ig-local-1', result: 'done', usage: { input_tokens: 1, output_tokens: 1 } }), ON = [STATE, INIT, DONE].join('\n'), ASKS = [ON, STATE.replace('running', 'requires_action')].join('\n');
  // A STOP THAT COUNTED A MESSAGE AS THE CLI'S, AND THE MESSAGE COMES BACK. One opens a turn, one is handed over behind it, a Stop: then the agent says that it took neither; or the link is known to be gone with both,
  // and a second Stop. …and one handed into a turn that the CLI ended by itself: that Stop is over when the agent says that the message never arrived, and the next turn is answered
  const both = [said('ig-k1', 'K1 opens a turn'), JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'K2 behind it' }] }, webui_msg_id: 'ig-k2', webui_steer: true }), STOP].join('\n');
  const K3 = said('ig-k3', 'K3 after the Stop'), idleThen = (att) => "process.stdout.write(process.env.IG_IDLE + '\\n'); " + att, atIdle = { when: (r) => r.some(isIdle), line: both };
  const tookNone = (wrapper, ms) => once(wrapper, { att: idleThen(ATT), env: { IG_IDLE: IDLE, IG_AFTER: '3' }, lines: [], late: atIdle, after: K3, last: 'K3 after', ms });
  const secondStop = (wrapper, ms) => once(wrapper, { att: idleThen(DROP), env: { IG_IDLE: IDLE, IG_TAKES: '0', IG_AFTER: '3' }, lines: [], late: atIdle, stop: (j) => /took 0 bytes of its input/.test(j) && /Child exited with code/.test(j), after: K3, last: 'K3 after', ms });
  const ENDS_IT = "const say = (m) => process.stderr.write('[agentd-attach] ' + m + '\\n'); say('attached sid=x pid=1 existing=false offset=0'); let b = Buffer.alloc(0), did = 0; process.stdin.on('end', () => process.exit(0)); process.stdin.on('data', (d) => { b = Buffer.concat([b, d]); const n = b.toString('latin1').split('\\n').length - 1, first = b.indexOf(10) + 1;"
    + " if (!did && n >= 1) { did = 1; process.stdout.write(process.env.IG_STATE + '\\n' + process.env.IG_INIT + '\\n'); } if (did === 1 && n >= 3) { did = 2; process.stdin.pause(); process.stdout.write(process.env.IG_DONE + '\\n' + process.env.IG_IDLE + '\\n'); setTimeout(() => { say('input lost after byte ' + first + ' (ENXIO)'); say('took ' + b.length + ' bytes of its input'); process.exit(6); }, 300); } });";
  const ANSWERS = NEXT + " let told = false; process.stdin.on('data', (x) => { if (told || !String(x).includes('K3 after')) return; told = true; process.stdout.write([process.env.IG_STATE, process.env.IG_INIT, process.env.IG_DONE, process.env.IG_IDLE].join('\\n') + '\\n'); });";
  const overBefore = (wrapper) => once(wrapper, { att: ENDS_IT, env: { IG_STATE: STATE, IG_INIT: INIT, IG_DONE: DONE, IG_IDLE: IDLE, IG_NEXT: ANSWERS }, lines: [said('ig-k1', 'K1 opens a turn')], late: { when: (r) => r.some((x) => x.type === 'system' && x.subtype === 'init'), line: both.split('\n').slice(1).join('\n') }, after: K3, last: (g, recs) => recs.filter(isIdle).length > 1, ms: 9000 });   // …the next turn's own end
  // …A STOP BEHIND A MESSAGE WHOSE WRITE FAILED, that attach still alive: it says how much of its input went once the Stop was done, and the message is cut in two; or that machine had said before the Stop that
  // the program took it. …and a Stop behind the end of an attach that said nothing yet: its last word comes after it (another process holds that output), and the message went
  const AT_STOP = 'i=0; until grep -q "interrupt: [d]ropped" "$IG_DIR/chat-wrapper.log" || [ $i -ge 500 ]; do i=$((i+1)); sleep 0.02; done; ', acked = (id) => (recs) => recs.some((r) => r.type === '_stdin_ack' && r.msg_id === id), FAILS = /the line is queued for the reconnect/;
  const cutAtStop = (wrapper) => once(wrapper, { att: READS, road: anchored(SHUTS, 'sleep 0.5; ', AT_STOP, 'its count behind the Stop'), lines: [pad('ig-w0', 3 * WMEM), relay('w1'), said('ig-w3', 'W3 ' + 'x'.repeat(15 * WMEM))], tell: acked('ig-w3'), stop: (j) => FAILS.test(j), last: 'ig-stop', ms: 5000 });
  const tookAtStop = (wrapper) => once(wrapper, { att: READS, road: anchored(SHUTS, 'sleep 0.5; ', 'echo "[agentd-attach] input lost after byte $n (ENXIO)" >&2; ' + AT_STOP, 'what that program took, then the Stop'), lines: [pad('ig-w0', 3 * WMEM), said('ig-w1', 'W1 went there'), pad('ig-w2', 15 * WMEM)], tell: acked('ig-w2'), stop: (j) => FAILS.test(j) && /input lost after byte \d/.test(j), last: 'ig-stop', ms: 5000 });
  const ENDS_FIRST = "process.stdin.once('data', (x) => { const t = setInterval(() => { if (!require('fs').existsSync(process.env.IG_DIR + '/go')) return; clearInterval(t); require('child_process').spawn('sh', ['-c', process.env.IG_LAST], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, N: String(x.length) } }); process.exit(255); }, 20); });";
  const wordAtStop = (wrapper) => once(wrapper, { att: ENDS_FIRST, env: { IG_LAST: AT_STOP + 'echo "[agentd-attach] took $N bytes of its input" >&2' }, lines: [said('ig-n5', 'N5 went there')], tell: acked('ig-n5'), stop: (j) => /Child exited with code 255/.test(j), last: 'ig-stop', ms: 9000 });
  const RED_TWOFOLD = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, 'failed = at < 0 ? null : feed.again.splice(at, 1)[0];', 'failed = at < 0 ? null : feed.again[at];', 'what a Stop gave back still judged by the count'), 'stop-twofold');
  const RED_TOOK = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "    if (failed && staysThere(feed, failed, known, feed.lostAfter !== null && feed.code !== 'input-full')) continue;", '', 'one that was taken given back'), 'stop-took');
  const LONG = anchored(cwSrc, 'const delay = [1000,', 'const delay = [4000,', 'the next try behind the Stop, on a slow machine too'), CW_LONG = MM.write('data/bin/chat-wrapper.js', LONG, 'stop-long');
  const RED_UNHEARD = MM.write('data/bin/chat-wrapper.js', anchored(LONG, 'if (feed.heard && remoteExited === null) neverStood(feed);', 'if (childDead && remoteExited === null) neverStood(feed);', 'its last words not waited for'), 'stop-unheard');
  const RED_UNSAID = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "is_error: true, session_id: convId });\n  saysIdle();\n", "is_error: true, session_id: convId });\n", 'the result alone'), 'stop-unsaid');
  const RED_BACK = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  if (over) saysIdle();\n', '', 'nothing said of its turn'), 'refused-unsaid');
  const RED_BUSY = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, "if (stateProven && cliState !== 'running' && cliState !== 'requires_action') record(", 'if (stateProven) record(', "the CLI's own last word not asked"), 'idle-busy');
  const COUNTED = '  for (const ids of stopping ? [stopping.kept, stopping.riding] : []) { const at = (ids || []).indexOf(id); if (at >= 0) { ids.splice(at, 1); stopping.held = Math.max(0, stopping.held - 1); was = true; } }\n';
  const RED_COUNTED = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, COUNTED, '', 'still counted by that Stop'), 'stop-counted'), RED_COUNTED2 = MM.write('data/bin/chat-wrapper.js', anchored(LONG, COUNTED, '', 'still counted by that Stop'), 'stop-counted-2');
  const RED_READ = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '  const ui = unreadKept.indexOf(id); if (ui >= 0) { unreadKept.splice(ui, 1); was = true; }\n', '', 'said read behind the next answer'), 'stop-read');
  const formedAll = (s) => Object.values(s.f).every(Boolean);
  const far = Promise.all([unread(CW, true), unread(CW, false), unread(RED_MUTE, false), unread(RED_ALL, true), silent(CW), silent(RED_GROWS)]);
  const more = Promise.all([unread(RED_QUIET, true), behind(CW, 15000), behind(RED_STUCK, 1500), cutOff(CW), cutOff(RED_TWICE), notOpen(CW, 15000), notOpen(RED_DEAF, 1500),
    behind(CW, 1500, 'ENXIO'), behind(RED_LEFT, 15000, 'ENXIO'), stopped(CW, 15000), stopped(RED_WINDOW, 3500), dropped(CW), dropped(RED_AGAIN), overThere(CW), overThere(RED_ENDED), goals(CW), goals(RED_CLEAR),
    dropped(RED_GONE, 1500), notOpen(CW, 15000, NOROAD), notOpen(RED_SILENT, 1500, NOROAD),
    notOpen(CW, 1500, STOOD), notOpen(RED_STOOD, 15000, STOOD), notOpen(CW, 1500, AFTER), notOpen(RED_AFTER, 15000, AFTER)]);
  const lastOnes = Promise.all([inTwo(CW), inTwo(RED_CUT), tooLate(CW), tooLate(RED_LATE), failed(CW, false), failed(RED_FAILED, false), failed(CW, true), failed(RED_FAILED, true), steerLost(CW), steerLost(RED_RECORD),
    wordsAfter(CW), wordsAfter(RED_HEARD), thenEnded(CW), thenEnded(RED_ENDED), overDropped(CW), overDropped(RED_OVER), twice(CW), twice(RED_SLOW),
    quits(CW), quits(RED_HELD), endMissing(CW), endMissing(RED_BARE), endNever(CW), endNever(RED_NEVER), failedBefore(CW), failedBefore(RED_FAILED), clears(CW), clears(RED_SAME),
    quitsCut(CW), quitsCut(RED_CUTEND), mayRun(CW), mayRun(RED_MAYRUN), mayRun(RED_NOID), mayRun(RED_OWN), mayRun(RED_GIVEN), endMissing(RED_BEHIND), endFull(CW, 4000), endFull(RED_FULL, 800)]);
  const stand = Promise.all([waited(CW, NOTES + UP + ' then(() => {' + WORD + ' });'), waited(RED_EAGER, ONCE_HANDED(NOTES + UP + ' then(() => {' + WORD + ' });'), { last: (g) => g.includes('H1 while') && g.includes('WORD') }), waited(CW, NOTES + UP + ' then(() => {' + BYTE + ' });'), waited(RED_NOBYTE, NOTES + UP + ' then(() => {' + BYTE + ' });', { ms: 1500 }),
    waited(CW, AGAIN), waited(RED_EAGER, ONCE_HANDED(AGAIN), { last: (g) => g.split('H1 while').length > 2 }), older(CW, 10000), older(RED_FOREVER, 2500), waited(RED_SHORT, NOTES + UP + ' then(() => {' + WORD + ' });'), lacks(CW, 10000), lacks(RED_LACKS, 800), endsHere(CW), endsHere(RED_HERE)]);
  const over = Promise.all([stopHere(CW), stopHere(RED_UNSAID), notThere(CW), notThere(RED_BACK)]), busy = Promise.all([stopHere(CW, ON), stopHere(CW, ASKS), stopHere(RED_BUSY, ON)]);
  const counted = Promise.all([tookNone(CW, 9000), tookNone(RED_COUNTED, 4000), secondStop(CW_LONG, 9000), secondStop(RED_COUNTED2, 2500), overBefore(CW), overBefore(RED_READ)]);
  const byStop = Promise.all([cutAtStop(CW), cutAtStop(RED_TWOFOLD), tookAtStop(CW), tookAtStop(RED_TOOK), wordAtStop(CW_LONG), wordAtStop(RED_UNHEARD)]);
  const [rr, rd, b0, bS, bO, bQ, k0, kR, l0, lCB, lSIB, lJ, s0, sR] = await Promise.all([remote(CW), remote(RED), bound(CW), bound(RED_SHIFT), bound(RED_OPEN), bound(RED_QUIET),
    cbBound(CW), cbBound(RED_CB), local(CW, false), local(RED_CB, false), local(RED_SIB, false), local(RED_JUMP, false), local(CW, true), local(RED_C1, true)]);
  if (!rr.closed || !rd.closed || !rr.up || !rd.up) ok(`NOT FORMED (the claude chat wrapper, remote): a transport never closed its input, or the next transport never started (runs ${rr.runs} / ${rd.runs})`, false, { rr, rd });
  else if (!rr.said && !rd.uncaught) ok('NOT FORMED (the claude chat wrapper, remote): the write into the closed transport failed in neither copy', false, { rr, rd });
  else {
    ok(`the claude chat wrapper, remote: the turn written into a transport whose input is gone is QUEUED by the write's callback and reaches the NEXT transport (${rr.runs} runs)`, rr.delivered && rr.said && !rr.uncaught, rr);
    ok('RED (the claude chat wrapper, remote): the release\'s write LOSES that turn — never at the next transport, an «Uncaught» stack in its place', !rd.delivered && rd.uncaught, rd);
  }
  const want = Array.from({ length: 200 }, (_, i) => `ig-c${i}`);
  if (![b0, bS, bO, bQ].every((s) => s.closed && s.queued && s.formed && s.flushed && s.later)) ok('NOT FORMED (the claude chat wrapper, the held bound): a transport never closed its input, the first write never failed, the chunk did not meet the gone transport whole, or the next transport never took the held lines', false, [b0, bS, bO, bQ].map(brief));
  else {
    const d0 = b0.dropped[0], a0 = b0.answered[0];
    ok('r14953 (item 5), remote: 200 lines held through a reconnect — every one reaches the NEXT transport in its order, never one dropped; the person\'s message past the bound is REFUSED and PUT BACK (one queue_dropped, its cause «held», its words whole), said in the journal',
      b0.ids.length === 200 && b0.ids.every((x, i) => x === want[i]) && !b0.heldAt && b0.dropped.length === 1 && d0.by === 'held' && d0.items.length === 1 && d0.items[0].msgId === 'ig-p1' && d0.items[0].text === heldText && b0.saidPerson, brief(b0));
    ok('…the relay past the bound is ANSWERED as failed by its own control_response (an error in plain words), never written', b0.answered.length === 1 && a0.response.subtype === 'error' && /could not hold this request/.test(a0.response.error || '') && !b0.ids.includes('ig-c200'), b0.answered);
    ok('…and the turn the refused message would have opened is not running: the person\'s next message after the reconnect reaches the CLI, never held', b0.laterAt && !b0.laterHeld, brief(b0));
    ok('RED (the release\'s bound — the oldest held line dropped, in a copy): ig-c0 and ig-c1 never reach the next transport and NOTHING says it — the message past the bound is written in their place, nothing put back, no answer',
      !bS.ids.includes('ig-c0') && !bS.ids.includes('ig-c1') && bS.heldAt && bS.ids.includes('ig-c200') && !bS.dropped.length && !bS.answered.length, brief(bS));
    ok('RED CONTROL (the refused turn left open, in a copy; its message put back as in the real one): the person\'s next message is HELD behind a turn that never started',
      bO.dropped.length === 1 && bO.laterHeld && !bO.laterAt, brief(bO));
    ok('B-4f35: an answer to a permission card past that bound is counted in the same record: it has no words to go back', !!d0 && d0.acts === 1, brief(b0));
    ok('RED (not counted, in a copy): it is gone without a word', bQ.dropped.length === 1 && !bQ.dropped[0].acts, brief(bQ));
  }
  // (4) r14967 C5: the write's callback at the bound
  const want1 = Array.from({ length: 200 }, (_, i) => `ig-c${i + 1}`);
  if (![k0, kR].every((s) => s.closed && s.formed && s.flushed)) ok('NOT FORMED (the claude chat wrapper, the callback at the bound): the first write\'s failure did not come after «200 pending», or the next transport never took the held lines', false, [k0, kR].map(brief));
  else {
    ok('r14967 C5, remote: a write that fails when 200 lines are already held is REFUSED at the bound by its own callback — the relay answered as failed in plain words, the 200 held lines reach the next transport in order',
      k0.answered.length === 1 && k0.answered[0].response.subtype === 'error' && /could not hold this request/.test(k0.answered[0].response.error || '') && !k0.ids.includes('ig-c0') && k0.ids.length === 200 && k0.ids.every((x, i) => x === want1[i]), brief(k0));
    ok('RED (the release\'s callback, in a copy): that failed line is LEFT to the child\'s exit — never answered, never at the next transport, said by nothing', !kR.answered.length && !kR.ids.includes('ig-c0') && kR.ids.length === 200, brief(kR));
  }
  // (5) LOCAL, the CLI's input gone: C3 (the failed write), the «exit» sibling (ONE record for the lines refused together), C2 (a jump)
  const has = (s, id, by = 'exit') => s.dropped.some((r) => r.by === by && r.ids.includes(id));
  const lb = (s) => ({ f: s.f, dropped: s.dropped, peer: s.recs.filter((r) => r.type === 'peer_result'), tail: s.tail });
  if (![l0, lCB, lSIB, lJ].every(formedAll)) ok('NOT FORMED (the claude chat wrapper, local, the input gone): a CLI never closed its input, the first write never failed, the jump frame was never taken, or a wrapper did not end with its CLI', false, [l0, lCB, lSIB, lJ].map(lb));
  else {
    ok('r14967 C3, local: a write that FAILS after it was accepted (the CLI\'s input gone, no restart, no remote) is refused «exit» — the person\'s message put back by its own record', has(l0, 'ig-l1'), lb(l0));
    ok('RED (the release\'s callback, in a copy): that message is «left to the child\'s exit» — put back by nothing', !lCB.dropped.some((r) => r.ids.includes('ig-l1')), lb(lCB));
    const both = l0.dropped.filter((r) => r.ids.includes('ig-l2') || r.ids.includes('ig-l3'));
    ok('r14967 C4 + the «exit» sibling: two messages written after the input is gone are refused «exit» and put back in ONE record (one toast)', both.length === 1 && both[0].by === 'exit' && both[0].ids.length === 2 && both[0].ids.includes('ig-l2') && both[0].ids.includes('ig-l3'), lb(l0));
    ok('RED (the release\'s else, in a copy): a line written after the input is gone is dropped with a log line only — nothing put back', !lSIB.dropped.some((r) => r.ids.includes('ig-l2')), lb(lSIB));
    const jb = (s) => s.recs.filter((r) => r.type === 'peer_result');
    ok('r14967 C2, local: a jump\'s frame an idle process writes into the gone input goes BACK to its sender (its words, the CLI ended before it was written) — never answered «ran»',
      jb(l0).some((r) => r.ok === false && r.text === JUMP_TEXT && /ended before it was written/.test(r.reason || '')) && !jb(l0).some((r) => r.ok === true), lb(l0));
    ok('RED (the frame being written not matched, «ran» answered whatever happened, in a copy): the jump is answered «ran» and its words never go back', jb(lJ).some((r) => r.ok === true && r.mode === 'turn') && !jb(lJ).some((r) => r.ok === false), lb(lJ));
  }
  // (6) LOCAL, a running turn: C1 — a steer handed into the running turn, refused, opened no turn: that turn runs on
  if (![s0, sR].every(formedAll)) ok('NOT FORMED (the claude chat wrapper, local, a running turn): the CLI never said its turn, its input never failed, or the relay after the chunk was never taken', false, [s0, sR].map(lb));
  else {
    const handedS = (s) => s.recs.some((r) => r.type === 'input_handover' && r.state === 'handed' && (r.msg_ids || []).includes('ig-s1'));
    const queuedP = (s) => s.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'ig-p4');
    ok('r14967 C1, local: a steer handed into a RUNNING turn and refused is put back — never counted handed — and the turn runs on: the next message is HELD behind it, not refused; the program\'s end gives that one back, once, by a record of its own (主开发 r17161)',
      has(s0, 'ig-s1') && s0.dropped.filter((r) => r.ids.includes('ig-p4')).map((r) => r.ids.join()).join() === 'ig-p4' && !handedS(s0) && queuedP(s0), lb(s0));
    ok('RED (f81f3d608\'s undo for any turn frame and the hand-over counted whatever the write, in a copy): the refused steer is said handed and marks the running turn not running — the next message is forwarded and refused too',
      handedS(sR) && sR.dropped.some((r) => r.ids.includes('ig-p4')) && !queuedP(sR), lb(sR));
  }
  // (7) B-4f35: the agent on another machine takes nothing more
  const [u1, u0, uM, uA, n0, nG] = await far, ub = ({ recs, ...s }) => s;
  if (![u1, u0, uM, uA, n0, nG].every(formedAll)) ok("NOT FORMED (the claude chat wrapper, an agent that takes nothing more): its attach never said its first turn, the next one never came, or the last line was never taken", false, [u1, u0, uM, uA].map(ub).concat([n0.f, nG.f]));
  else {
    ok('B-4f35, remote: the line the agent took stays; the message after it goes BACK INTO THE BOX with its words whole (one queue_dropped, its cause «unread»), its record ended, and is not sent again', u1.dropped.length === 1 && u1.dropped[0].by === 'unread' && u1.dropped[0].ids.join() === 'ig-u2' && u1.dropped[0].texts[0] === 'U2 into the running turn' && u1.kept === 'dismissed' && !u1.got.includes('U2 into') && !u1.got.includes('U1 the'), ub(u1));
    ok('…and the relay after it is answered as failed, in plain words', u1.answered.length === 1 && /did not take it in/.test(u1.answered[0]), ub(u1));
    ok('…the turn the agent began runs on: the next message waits behind it', u1.held && !u1.got.includes('U3 after'), ub(u1));
    ok('B-4f35: a message that was to open a turn and never arrived goes back too, and that turn is not running: the next message reaches the agent', u0.dropped.length === 1 && u0.dropped[0].by === 'unread' && u0.dropped[0].ids.join() === 'ig-u1' && u0.got.includes('U3 after') && !u0.held, ub(u0));
    ok('RED (nothing said at that end, in a copy): the message is gone without a word, and the next one waits behind a turn that never began', !uM.dropped.length && uM.held && !uM.got.includes('U3 after') && !uM.got.includes('U1 the'), ub(uM));
    ok('RED (every line put back, in a copy): the message the agent TOOK comes back into the box as well', uA.dropped.some((r) => r.ids.includes('ig-u1')), ub(uA));
    ok('B-4f35: an agent that does not read: 200 lines wait here, the next one is refused by name and nothing before it is', n0.refused.length === 1 && n0.refused[0][0] === 'ig-cn199' && /did not take it in/.test(n0.refused[0][1]), n0.refused);
    ok('RED (no bound, in a copy): it waits as well, and nothing says so', !nG.refused.length, nG.refused);
    ok('B-4f35: the answer to a permission card after that byte is counted in the same record (one toast): it has no text to go back into the box', u1.acts.join() === '1', ub(u1));
  }
  const [uQ, h1, hS, cut, cutT, o1, oG, x1, xL, t1, tW, d1, dA, e1, eN, g1, gC, dG, nr1, nr0, sd1, sd0, af1, af0] = await more, whole = [uQ, h1, hS, cut, cutT, o1, oG, x1, xL, t1, tW, d1, dA, e1, eN, g1, gC, dG, nr1, nr0, sd1, sd0, af1, af0];
  if (!whole.every(formedAll)) ok('NOT FORMED (the claude chat wrapper, an agent that takes nothing more, further): the next attach never came, the line was never handed over, or a wrapper did not end with its conversation', false, whole.map((s) => ({ f: s.f, got: s.got.slice(0, 120), tail: String(s.tail || '').slice(-160) })));
  else {
    ok('RED (not counted, in a copy): that answer is gone without a word', uQ.acts.join() === '0', ub(uQ));
    const hb = (s) => ({ ...s, got: s.got.slice(0, 300) });
    ok('B-4f35: a message that waited behind one that comes back goes on by itself: the next attach is handed it, and it alone', h1.came && h1.dropped.length === 1 && h1.dropped[0].ids.join() === 'ig-b1' && !h1.got.includes('B1 opens'), hb(h1));
    ok('RED (left waiting, in a copy): nothing hands it on', !hS.came && hS.dropped.length === 1, hb(hS));
    ok('B-4f35: a write that failed with a line in it the agent TOOK: that line is not sent a second time, and the one after it is answered as failed', !cut.came && cut.refused.join() === 'ig-w2', hb(cut));
    ok('RED (the write failed whole, in a copy): it is sent again', cutT.came, hb(cutT));
    ok('B-4f35: an attach that never opened took nothing: the message it was given reaches the next one, once, nothing put back', o1.came && o1.got.split('O1 given').length === 2 && !o1.dropped.length, hb(o1));
    ok('RED (its word not heard, in a copy): that message is gone without a word', !oG.came && !oG.dropped.length, hb(oG));
    ok('B-4f35: an ssh that never reached that machine took nothing either, and says nothing of it: the message reaches the next one, once', nr1.came && nr1.got.split('O1 given').length === 2 && !nr1.dropped.length, hb(nr1));
    ok('RED (not asked, in a copy): that message is gone without a word', !nr0.came && !nr0.dropped.length, hb(nr0));
    ok('B-4f35: an attach that stood and went without a count may have handed its line on: the next one is not given it again', !sd1.came && !sd1.dropped.length, hb(sd1));
    ok('RED (whether it stood not asked, in a copy): the message goes twice', sd0.came, hb(sd0));
    if (af1.at !== '0,3' || af0.at !== '0,3') ok('NOT FORMED (the claude chat wrapper, what is read after its end): that line was not read between the two attaches (the offsets they began at)', false, { real: af1.at, red: af0.at });
    ok('B-4f35: so has one whose first line of output is read after its end', !af1.came && !af1.dropped.length, hb(af1));
    ok('RED (what is read after its end not counted, in a copy): that message goes twice', af0.came, hb(af0));
    ok('B-4f35: where that input is closed for good, what waited behind the message comes back with it: one record, the oldest first, nothing handed on', !x1.came && x1.dropped.length === 1 && x1.dropped[0].by === 'unread' && x1.dropped[0].ids.join() === 'ig-b1,ig-b2' && x1.taken.join() === 'ig-b2', hb(x1));
    ok('RED (handed on, in a copy): the later message goes to an input that is closed, and comes back a round later, to stand before the first', xL.came && xL.dropped.length === 1 && xL.dropped[0].ids.join() === 'ig-b1', hb(xL));
    ok('B-4f35: a Stop beside a message that comes back: its window closes by its bound, and the next message reaches the agent', t1.came && t1.dropped.length === 1 && t1.dropped[0].ids.join() === 'ig-t1', hb(t1));
    ok('RED (no bound for that window, in a copy): the next message is held for good', !tW.came && tW.dropped.length === 1 && /held a mid-turn frame/.test(tW.tail), hb(tW));
    ok('B-4f35: a link that went with one of two lines on it: the other one reaches the next attach, once, and the first is not given again', d1.came && d1.got.split('D1 behind').length === 2 && !d1.got.includes('ig-cd0') && !d1.dropped.length, hb(d1));
    ok('RED (that count not heard, in a copy): the other one is gone without a word', !dG.came && !dG.dropped.length, hb(dG));
    ok('RED (every line given again, in a copy): the first one goes twice', dA.came && dA.got.includes('ig-cd0'), hb(dA));
    ok('B-4f35: a conversation that ended there without taking a message: it and the one behind it are back in the box, one record, its cause «exit», before the wrapper ends', e1.dropped.length === 1 && e1.dropped[0].by === 'exit' && e1.dropped[0].ids.join() === 'ig-e1,ig-e2' && !e1.refused.includes('ig-ce0'), hb(e1));
    ok('RED (nothing said at that end, in a copy): both are gone without a word', !eN.dropped.length, hb(eN));
    ok("B-4f35: two goals the person set that never arrived are counted; the hub's own clear of one, between them, is not", g1.acts.join() === '2' && g1.dropped.every((r) => !r.ids.length), hb(g1));
    ok('RED (that clear counted, in a copy): three', gC.acts.join() === '3', hb(gC));
  }
  // …and the ends of a link and of a conversation, line by line
  const E = await lastOnes, [z1, z0, y1, y0, wf1, wf0, we1, we0, st1, st0, wa1, wa0, te1, te0, od1, od0, tw1, tw0, qu1, qu0, em1, em0, en1, en0, fb1, fb0, cl1, cl0, qc1, qc0, mr1, mr0, mrN, mrO, mrG, emB, ef1, ef0] = E, eb = (s) => ({ ...s, got: s.got.slice(0, 200) });
  if (!E.every(formedAll)) ok('NOT FORMED (the claude chat wrapper, the ends of a link and of a conversation): the next attach never came, a line was never handed over, or a wrapper did not end with its conversation', false, E.map((s, i) => ({ i, f: s.f, dropped: s.dropped, tail: String(s.tail || '').slice(-200) })));
  else {
    const back = (s, by, ids) => s.dropped.length === 1 && s.dropped[0].by === by && s.dropped[0].ids.join() === ids;
    ok('B-4f35: a message the link\'s end cut in two is back in the box, once, and what waited behind it goes on to the next attach', back(z1, 'unread', 'ig-x1') && z1.came && !z1.got.includes('X1 cut') && !z1.got.includes('ig-ct0'), eb(z1));
    ok('RED (not said, in a copy): it is gone without a word, and the next one waits behind it', !z0.dropped.length && !z0.came, eb(z0));
    ok('B-4f35: a message given after that program\'s last line, while its attach still stands, is back in the box at the wrapper\'s end', back(y1, 'exit', 'ig-l9'), eb(y1));
    ok('RED (handed to that attach, in a copy): it reads it, and the message is gone without a word', !y0.dropped.length, eb(y0));
    ok('B-4f35: a write that failed with its link: the line of it that went is not sent a second time, the one cut in two is answered as failed', !wf1.came && wf1.refused.join() === 'ig-w2', eb(wf1));
    ok('RED (that count not asked, in a copy): both are sent again', wf0.came && !wf0.refused.length, eb(wf0));
    ok('…and at that conversation\'s end the line that went is not told as failed', we1.refused.join() === 'ig-w2', eb(we1));
    ok('RED (that count not asked, in a copy): it is', we0.refused.join() === 'ig-cw1,ig-w2', eb(we0));
    ok('B-4f35: a message handed into a turn, whose program ends without it: back in the box, and its record ended with it', back(st1, 'exit', 'ig-s2') && st1.rec['ig-s2'] === 'dismissed', eb(st1));
    ok('RED (its record left, in a copy): a conversation resumed later would draw it as not confirmed beside the words in the box', back(st0, 'exit', 'ig-s2') && st0.rec['ig-s2'] && st0.rec['ig-s2'] !== 'dismissed', eb(st0));
    ok('B-4f35: what an attach says of its input may be read after its own end: the wrapper hears it before it ends', back(wa1, 'exit', 'ig-a1'), eb(wa1));
    ok('RED (not waited for, in a copy): that message is gone without a word', !wa0.dropped.length, eb(wa0));
    ok('B-4f35: a message given again to a conversation that has ended meanwhile is back in the box', back(te1, 'exit', 'ig-n1'), eb(te1));
    ok('RED (nothing said at that end, in a copy): gone without a word', !te0.dropped.length, eb(te0));
    ok('B-4f35: a program that is over, its link gone before its last line: its end is what the person is told, the message and the one behind it back', back(od1, 'exit', 'ig-v1,ig-v2'), eb(od1));
    ok('RED (said as of a program that lives, in a copy)', od0.dropped.length >= 1 && od0.dropped[0].by === 'unread', eb(od0));
    ok('B-4f35: after a message that came back the wait for the next attach is short again', tw1.came && tw1.waits === '1,1', eb(tw1));
    ok('RED (it grows on, in a copy)', tw0.came && tw0.waits === '1,2', eb(tw0));
    ok('B-4f35: a turn that runs when its program ends: the message that waited behind it is back in the box, and the answer it did not take is counted, one record, its cause «exit»', back(qu1, 'exit', 'ig-q2') && qu1.acts.join() === '1', eb(qu1));
    ok('B-4f35: the same end where the link goes before its last line: both are said at once, in one record, while the wrapper still asks for that machine', back(qc1, 'exit', 'ig-q2') && qc1.acts.join() === '1' && !qc1.came, eb(qc1));
    ok('RED (what waits left for later, in a copy): the answer alone is said', qc0.dropped.length === 1 && !qc0.dropped[0].ids.length && qc0.acts.join() === '1', eb(qc0));
    ok('B-4f35: a program that MAY still run there has not ended: what waited behind its turn is back in the box, one that carries no id too, VibeSpace\'s own not, its cause «unread», and the answer its last attach was handed is counted with it', back(mr1, 'unread', 'ig-q2,') && mr1.acts.join() === '1', eb(mr1));
    ok('RED (said as an end, in a copy)', back(mr0, 'exit', 'ig-q2,'), eb(mr0));
    ok('RED (those with an id alone, in a copy): the other one is gone without a word', back(mrN, 'unread', 'ig-q2'), eb(mrN));
    ok('RED (VibeSpace\'s own too, in a copy): words nobody typed come into the box', back(mrO, 'unread', 'ig-q2,,'), eb(mrO));
    ok('RED (what that attach was handed not given back, in a copy): the answer is gone without a word', back(mrG, 'unread', 'ig-q2,') && mrG.acts.join() === '0', eb(mrG));
    ok('RED (taken back only beside a message that was given, counted only of a program that lives, in a copy): both are gone without a word', !qu0.dropped.length && !qu0.taken.length, eb(qu0));
    ok('B-4f35: a line that went whole but for its own end is not said: the next attach gives that end first, before the line that waited behind it', em1.came && em1.got === '\n' + relay('f3') + '\n' && !em1.dropped.length, eb(em1));
    ok('RED (given after what waited, in a copy): the next line joins the one that lacks its end', emB.got.startsWith('{') && !emB.dropped.length, eb(emB));
    ok('B-4f35: that end turned away because too much waits there is given again, and the line is not said: it waits there too', ef1.came && ef1.got === '\n' && !ef1.dropped.length, eb(ef1));
    ok('RED (said, in a copy): its words are in the box, and the line will run as well', back(ef0, 'unread', 'ig-f1') && !ef0.got, eb(ef0));
    ok('RED (said as one cut in two, in a copy): its words are in the box, and the next line that comes ends it: it runs as well', back(em0, 'unread', 'ig-f1') && em0.got.startsWith('{'), eb(em0));
    ok('…and where that conversation has ended by then, it never ran: it is back in the box', back(en1, 'exit', 'ig-f1'), eb(en1));
    ok('RED (whose end it was not known, in a copy): gone without a word', !en0.dropped.length, eb(en0));
    if (!fb1.failedFirst || !fb0.failedFirst) ok('NOT FORMED (B-4f35, a write that fails before its attach says how much went): the count came first', false, [fb1, fb0].map(eb));
    ok('B-4f35: the same where the write fails before the attach has said how much went: the line that went is taken out of the queue again, the one cut in two is answered as failed', !fb1.came && fb1.refused.join() === 'ig-w2', eb(fb1));
    ok('RED (the queue not judged by that count, in a copy): both are sent again', fb0.came && !fb0.refused.length, eb(fb0));
    ok("B-4f35: the hub's own clear of a goal beside the person's, the same words: the person's is counted, and it alone", cl1.acts.join() === '1', eb(cl1));
    ok('RED (a clear known by its words, in a copy): the person\'s is gone without a word', !cl0.dropped.length, eb(cl0));
  }
  const S = await stand, [ws1, ws0, wb1, wb0, ag1, ag0, ol1, ol0, sh0, lk1, lk0, eh1, eh0] = S, sb = (s) => ({ ...s, got: s.got.slice(0, 160) }), times = (s) => s.got.split('H1 while').length - 1;
  if (HUB.length !== 2 || !S.every(formedAll)) ok("NOT FORMED (the claude chat wrapper, before the link stands): the hub's ssh options are not two, the first attach never ended, or the next one never came", false, S.map((s, i) => ({ i, f: s.f, tail: String(s.tail || '').slice(-200) })));
  else {
    const dead = Number(HUB.find((m) => m[1].startsWith('ServerAliveInterval'))[2]) * (Number(HUB.find((m) => m[1].startsWith('ServerAliveCountMax'))[2]) + 1);   // the longest a dead ssh lives on after its last byte
    ok('B-4f35: a message given while the link is away is handed to the next attach once that has said that it stands, not before', ws1.came && ws1.got.startsWith('WORD\n') && times(ws1) === 1, sb(ws1));
    ok('RED (given at its start, in a copy): the message is on that link before the word', ws0.came && ws0.got.indexOf('H1 while') < ws0.got.indexOf('WORD'), sb(ws0));
    ok('…a first byte of that program says it too', wb1.came && wb1.got.startsWith('WORD\n') && times(wb1) === 1, sb(wb1));
    ok('RED (the byte not taken for it, in a copy): the message waits on', !wb0.came && wb0.got === 'WORD\n', sb(wb0));
    ok('B-4f35: a link that goes again before that word was handed nothing: the message runs once', ag1.came && ag1.got.startsWith('GONE\nWORD\n') && times(ag1) === 1, sb(ag1));
    ok('RED (given at its start, in a copy): it is handed to both, and runs twice', ag0.came && times(ag0) === 2, sb(ag0));
    ok('B-4f35: an attach that lives and never says it (the keeper of an older VibeSpace, put back there) is given what waits in the end, the 200 lines that the queue holds; the one past them is answered as failed', ol1.came && times(ol1) === 1 && ol1.refused.join() === 'ig-ch199' && ol1.holds === 0.75, sb(ol1));
    ok('RED (waited for, in a copy): nothing is ever given', !ol0.came && !ol0.got, sb(ol0));
    ok(`…after a wait told from the command's own ssh options, longer than the ${dead} s after which a dead link is ended by ssh`, ws1.holds > dead, { dead, holds: ws1.holds });
    ok('RED (as long as the alive words alone, in a copy): shorter than that', sh0.holds > 0 && sh0.holds < dead, { dead, holds: sh0.holds });
    ok('B-4f35: a line that machine took but for its own end, turned away because too much waits there: the next attach is given that end, and the line is not said: it will run', lk1.came && lk1.got === '\n' && !lk1.dropped.length, sb(lk1));
    ok('RED (said, in a copy): its words are in the box, and the line will run as well', lk0.dropped.length === 1 && lk0.dropped[0].by === 'unread' && lk0.dropped[0].ids.join() === 'ig-g1', sb(lk0));
    ok("ON THIS MACHINE: a turn runs and its program ends: the person's message that waited behind it is back in the box, once, its cause «exit»; one of VibeSpace's own is not", eh1.dropped.length === 1 && eh1.dropped[0].by === 'exit' && eh1.dropped[0].ids.join() === 'ig-q2' && eh1.taken.join() === 'ig-q2', sb(eh1));
    ok('RED (the release, in a copy): it is gone without a word', !eh0.dropped.length && !eh0.taken.length, sb(eh0));
  }
  // …what the hub makes of it: its own reader is given the wrapper's records; behind the idle word a message was sent (src/server/user-input.js sets the flag), and a Stop pressed
  const HUBS = 'src/server/stdout/claude-stream-json.js', hubSrc = fs.readFileSync(path.join(REPO, HUBS), 'utf8'), req = createRequire(import.meta.url), LEFT = req(path.join(REPO, 'src/server/left-behind-door.js'));
  const hubAfter = (reader, s, stop, behind = isIdle) => {
    const { MessageManager } = req(path.join(REPO, 'src/message-manager.js')), N = req(path.join(REPO, 'src/normalizers.js')), none = () => { };
    const engine = { _vsuPending: new Map(), resolveUsageKey: () => '__global__', usageEstimator: { noteLive() { } }, modelsMatch: () => false, servedDefinesModel: () => false, rerouteAnnouncedBy: () => null };
    for (const part of (/const \{([^}]*)\} = engine;/.exec(hubSrc) || ['', ''])[1].split(',')) { const name = part.split(':')[0].replace(/\/\/.*$/, '').trim(); if (/^[A-Za-z_$][\w$]*$/.test(name) && !(name in engine)) engine[name] = none; }
    const id = 'ig-hub', c = { mode: 'chat', backend: 'claude', name: 'ig', cwd: tmp, host: null, claudeSessionId: null, backendSessionId: null, sockName: 'cw-ig', buffer: '', createdAt: Date.now(), _webuiId: id, _taskRecords: {}, _normalizer: new MessageManager(id) };
    const { attach } = reader.create({ activeSessions: new Map([[id, c]]), engine, CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'queue_changed', 'queued_input', 'command_lifecycle', 'input_handover']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: path.join(tmp, 'none'), checkClaudeGoalStatus() { }, noteModelSeen() { }, sbSeenFirst: () => true, hosts: null, usageHistory: null, pagesRef: { current: null } });
    let feed = null, sent = false, looks = 0; const real = LEFT.afterStop, { warn, log } = console; LEFT.afterStop = async () => { looks++; }; console.warn = console.log = none;
    try { attach(c, id, { onData(cb) { feed = cb; }, onExit() { } }, { feedLive: N.feedLive, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { }, applyTaskToolUpdate() { }, emitTaskListTodos() { } });
      for (const r of s.recs()) { feed(JSON.stringify(r) + '\n'); if (!sent && behind(r)) { sent = true; c._isStreaming = true; if (stop) c._stopAskedAt = Date.now(); } } } finally { LEFT.afterStop = real; console.warn = warn; console.log = log; }
    return { sent, runs: c._isStreaming === true, stopOpen: !!c._stopAskedAt, looks };
  };
  const V = await over, [sh1, shR, nt1, ntR] = V, hubReads = req(path.join(REPO, HUBS)), looksOn = MM.load(HUBS, anchored(hubSrc, 'if (msg.webui_unsent !== true) ', '', 'asked of a turn that ran nothing'), 'looks-on');
  if (!V.every((s) => formedAll(s) && s.came)) ok('NOT FORMED (the claude chat wrapper, a turn that never reached its machine): the CLI was never idle, the first attach never ended, or the message was not given back', false, V.map((s, i) => ({ i, f: s.f, came: s.came, tail: String(s.tail || '').slice(-200) })));
  else {
    const at = (x) => JSON.stringify(x), OVER_NOW = at({ sent: true, runs: false, stopOpen: false, looks: 0 }), h1 = hubAfter(hubReads, sh1, true), hR = hubAfter(hubReads, shR, true), hL = hubAfter(looksOn, sh1, true), n1 = hubAfter(hubReads, nt1, false), nR = hubAfter(hubReads, ntR, false);
    ok('B-a134: a message and then a Stop, both while the link is down: the message is back in the box, and the hub marks the conversation running no more; the Stop is settled, and that machine is not asked what it left running', sh1.dropped.length === 1 && sh1.dropped[0].ids.join() === 'ig-h1' && !sh1.got.includes('H1 while') && at(h1) === OVER_NOW, { hub: h1, ...sb(sh1) });
    ok('RED (the result alone, in a copy): the conversation is marked running, with nothing that would end it, and the Stop stays open', hR.sent && hR.runs && hR.stopOpen, hR);
    ok('RED (the hub, in a copy): it asks for what a turn that ran nothing left behind', hL.looks === 1 && !hL.runs, hL);
    ok('…a message that the agent there does not take: it is back in the box, and the conversation is marked running no more', nt1.dropped.length === 1 && nt1.dropped[0].by === 'unread' && nt1.dropped[0].ids.join() === 'ig-n1' && at(n1) === OVER_NOW, { hub: n1, ...sb(nt1) });
    ok('RED (nothing said of its turn, in a copy): it is marked running', nR.sent && nR.runs, nR);
  }
  const B = await busy, [by1, by2, byR] = B, isDone = (r) => r.type === 'result';
  if (!B.every((s) => formedAll(s) && s.came)) ok("NOT FORMED (the claude chat wrapper, a Stop while a helper works there): the first attach never ended, or the message was not given back", false, B.map((s, i) => ({ i, f: s.f, came: s.came, tail: String(s.tail || '').slice(-200) })));
  else {
    const [w1, w2, wR] = [by1, by2, byR].map((s) => hubAfter(hubReads, s, true, isDone)), back = (s) => s.dropped.map((x) => x.ids.join('+')).join();
    ok("B-a134: the same message and Stop while a helper of an earlier turn still works there, or asks for a permission: the message is back in the box, and the conversation goes on being marked as running, for the CLI's own word ends that", [by1, by2].every((s) => back(s) === 'ig-h1') && [w1, w2].every((w) => w.sent && w.runs && !w.looks), { w1, w2, ...sb(by1) });
    ok("RED (the CLI's own last word not asked, in a copy): it is marked as over while the helper works", wR.sent && !wR.runs, wR);
  }
  const K = await counted, [no1, noR, se1, seR, ov1, ovR] = K, puts = (s) => s.dropped.flatMap((x) => x.ids).sort().join(), landed = (s) => s.recs().filter((r) => r.type === 'input_handover' && r.state === 'landed').flatMap((r) => r.msg_ids || []).join(), idles = (s) => s.recs().filter((r) => isIdle(r) && r.webui_unsent).length;
  if (!K.every(formedAll) || ![no1, se1, ov1, ovR].every((s) => s.came)) ok('NOT FORMED (the claude chat wrapper, a Stop that counted a message that comes back): the CLI was never idle, the first attach never ended, or what is typed next never went', false, K.map((s, i) => ({ i, f: s.f, came: s.came, tail: String(s.tail || '').slice(-200) })));
  else {
    ok('B-a134: two messages and a Stop behind them, and the agent took none of it: both are back in the box, the turn is over in the hub\'s eyes, and what is typed next goes at once', puts(no1) === 'ig-k1,ig-k2' && idles(no1) === 1, sb(no1));
    ok('RED (still counted by that Stop, in a copy): no word ends the turn, and what is typed next waits for one that never comes', puts(noR) === 'ig-k1,ig-k2' && idles(noR) === 0 && !noR.came, sb(noR));
    ok('…the link was gone with both, and a second Stop gives them back: the same', puts(se1) === 'ig-k1,ig-k2' && idles(se1) === 1, sb(se1));
    ok('RED (still counted by the first Stop, in a copy): what is typed next waits', puts(seR) === 'ig-k1,ig-k2' && !seR.came, sb(seR));
    ok('…one handed into a turn that ended by itself, and never arrived: its words are in the box, and the next answer does not say it read', puts(ov1) === 'ig-k2' && !landed(ov1).includes('ig-k2'), { landed: landed(ov1), ...sb(ov1) });
    ok('RED (not taken off that Stop\'s list, in a copy): it is in the box, and said read', puts(ovR) === 'ig-k2' && landed(ovR).includes('ig-k2'), { landed: landed(ovR), ...sb(ovR) });
  }
  const P = await byStop, [ct1, ct0, tk1, tk0, wd1, wd0] = P, gave = (s) => s.dropped.map((x) => (x.by || 'stop') + ' ' + x.ids.join('+')).join();
  if (!P.every((s) => formedAll(s) && s.came)) ok('NOT FORMED (the claude chat wrapper, a Stop beside the end of a link): the write never failed, the attach never ended, or the Stop never came to the next one', false, P.map((s, i) => ({ i, ...sb(s) })));
  else {
    ok('B-a134: a Stop behind a message whose write failed: it is back in the box once, also where the attach says afterwards that the link cut it in two', gave(ct1) === 'stop ig-w3', sb(ct1));
    ok('RED (judged by that count as well, in a copy): it is put back twice', gave(ct0) === 'stop ig-w3,unread ig-w3', sb(ct0));
    ok('…a message that the program there took, by its own count, is not put back, and not sent again', gave(tk1) === '' && !tk1.got.includes('W1 went'), sb(tk1));
    ok('RED (the count not asked, in a copy): its words are in the box, and it ran', gave(tk0) === 'stop ig-w1', sb(tk0));
    ok('…nor is one whose attach has ended and says only then that it went', gave(wd1) === '' && !wd1.got.includes('N5 went'), sb(wd1));
    ok('RED (its last words not waited for, in a copy): its words are in the box, and it went', gave(wd0) === 'stop ig-n5', sb(wd0));
  }
  return printOf(lines);
})();

const acpSection = (async () => {
  const lines = [], ok = okInto(lines);
  const AW = path.join(REPO, 'data/bin/acp-wrapper.js');
  const RED = MM.write('data/bin/acp-wrapper.js', anchored(fs.readFileSync(AW, 'utf8'), "  child.stdin.on('error', () => { });   // 主开发 r8121: the agent's input has its error listener from the spawn (its write's callback says it)\n", '', 'the ACP wrapper without its input listener'), 'no-input-listener');
  // the agent: a node responder that answers initialize and session/new, then ENDS; the shell around it closes the input for real
  const RESP = `let b = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (x) => { b += x; let i; while ((i = b.indexOf('\\n')) !== -1) { const l = b.slice(0, i); b = b.slice(i + 1); let m = null; try { m = JSON.parse(l); } catch { continue; }
  if (m.id === undefined || !m.method) continue;
  const result = m.method === 'initialize' ? { protocolVersion: 1, agentCapabilities: {} } : m.method === 'session/new' ? { sessionId: 'ig-1' } : {};
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: m.id, result }) + '\\n');
  if (m.method === 'session/new') setTimeout(() => process.exit(0), 150); } });
process.stdin.on('end', () => process.exit(0));
setInterval(() => { }, 1e3);`;
  const child = '"$IG_NODE" -e "$IG_SRC"; ' + CLOSE_TAIL;
  const env = { ACP_WEBUI_BACKEND: 'opencode', IG_NODE: process.execPath, IG_SRC: RESP };
  const turn = JSON.stringify({ type: 'chat-input', text: 'a turn written after the agent closed its input', msgId: 'ig-u1' });
  const scenes = ['real', 'red'].map(async (k) => { const s = await scene({ wrapper: k === 'real' ? AW : RED, child, env: { ...env, ACP_WEBUI_CWD: tmp }, turn, logName: 'acp-wrapper.log' }); return s; });
  const [real, red] = await Promise.all(scenes);
  judge(ok, 'the ACP wrapper', real, red);
  return printOf(lines);
})();
const [chatOut, acpOut] = await Promise.all([chatSection, acpSection]);
console.log('— the claude chat wrapper: a child whose input is gone (r8121) —'); chatOut();
console.log('— the ACP wrapper: an agent whose input is gone after its session opened (r8121) —'); acpOut();

fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
