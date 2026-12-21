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
// Run: node scripts/test-wrapper-input-gone.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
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
  const i0 = cwSrc.indexOf("    // 主开发 r8121: the write's OWN callback says a failed write"), i1 = cwSrc.indexOf("    }); return; } catch {}\n", i0);
  if (i0 < 0 || i1 < 0) throw new Error('ANCHOR GONE: the chat wrapper\'s write block — move the RED with the product lines (B-0d3e)');
  const WRITE_BLOCK = cwSrc.slice(i0, i1 + "    }); return; } catch {}\n".length);
  const RELEASE = anchored(anchored(cwSrc, WRITE_BLOCK, "    try { child.stdin.write(line + '\\n'); return; } catch {}\n", 'the release\'s write'), "  child.stdin.on('error', () => { });\n", '', 'the release: no input listener');   // stale-pins: kept (the release's write, planted back)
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
  const BOUND_LINE = "    if (inputQueue.length >= HELD_MAX) { refuseLine(line, 'held'); return; }   // r14953 (item 5): the NEW line refused and said — an older held line is never dropped\n    inputQueue.push(line);\n";
  const RED_SHIFT = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, BOUND_LINE, '    inputQueue.push(line);\n    if (inputQueue.length > 200) inputQueue.shift();\n', 'the release\'s bound: the oldest dropped'), 'held-shift');
  const RED_OPEN = MM.write('data/bin/chat-wrapper.js', anchored(cwSrc, '    if (opensTurn(o)) { turnBusy = false; awaitingStart = false; }\n', '', 'the refused turn left open'), 'held-open');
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
        try { w.stdin.write([...Array.from({ length: 199 }, (_, i) => relay(i + 1)), said('ig-p1', heldText), relay(200)].join('\n') + '\n'); } catch { }   // ONE chunk
        formed = await until(() => handledBeforeFlush(journal()) >= 201, 5000);   // every line of the chunk met the gone transport, before the next one's flush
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
  const [rr, rd, b0, bS, bO] = await Promise.all([remote(CW), remote(RED), bound(CW), bound(RED_SHIFT), bound(RED_OPEN)]);
  if (!rr.closed || !rd.closed || !rr.up || !rd.up) ok(`NOT FORMED (the claude chat wrapper, remote): a transport never closed its input, or the next transport never started (runs ${rr.runs} / ${rd.runs})`, false, { rr, rd });
  else if (!rr.said && !rd.uncaught) ok('NOT FORMED (the claude chat wrapper, remote): the write into the closed transport failed in neither copy', false, { rr, rd });
  else {
    ok(`the claude chat wrapper, remote: the turn written into a transport whose input is gone is QUEUED by the write's callback and reaches the NEXT transport (${rr.runs} runs)`, rr.delivered && rr.said && !rr.uncaught, rr);
    ok('RED (the claude chat wrapper, remote): the release\'s write LOSES that turn — never at the next transport, an «Uncaught» stack in its place', !rd.delivered && rd.uncaught, rd);
  }
  const want = Array.from({ length: 200 }, (_, i) => `ig-c${i}`);
  if (![b0, bS, bO].every((s) => s.closed && s.queued && s.formed && s.flushed && s.later)) ok('NOT FORMED (the claude chat wrapper, the held bound): a transport never closed its input, the first write never failed, the chunk did not meet the gone transport whole, or the next transport never took the held lines', false, [b0, bS, bO].map(brief));
  else {
    const d0 = b0.dropped[0], a0 = b0.answered[0];
    ok('r14953 (item 5), remote: 200 lines held through a reconnect — every one reaches the NEXT transport in its order, never one dropped; the person\'s message past the bound is REFUSED and PUT BACK (one queue_dropped, its cause «held», its words whole), said in the journal',
      b0.ids.length === 200 && b0.ids.every((x, i) => x === want[i]) && !b0.heldAt && b0.dropped.length === 1 && d0.by === 'held' && d0.items.length === 1 && d0.items[0].msgId === 'ig-p1' && d0.items[0].text === heldText && b0.saidPerson, brief(b0));
    ok('…the relay past the bound is ANSWERED as failed by its own control_response (an error naming the bound), never written', b0.answered.length === 1 && a0.response.subtype === 'error' && /held input is at its bound of 200/.test(a0.response.error || '') && !b0.ids.includes('ig-c200'), b0.answered);
    ok('…and the turn the refused message would have opened is not running: the person\'s next message after the reconnect reaches the CLI, never held', b0.laterAt && !b0.laterHeld, brief(b0));
    ok('RED (the release\'s bound — the oldest held line dropped, in a copy): ig-c0 and ig-c1 never reach the next transport and NOTHING says it — the message past the bound is written in their place, nothing put back, no answer',
      !bS.ids.includes('ig-c0') && !bS.ids.includes('ig-c1') && bS.heldAt && bS.ids.includes('ig-c200') && !bS.dropped.length && !bS.answered.length, brief(bS));
    ok('RED CONTROL (the refused turn left open, in a copy; its message put back as in the real one): the person\'s next message is HELD behind a turn that never started',
      bO.dropped.length === 1 && bO.laterHeld && !bO.laterAt, brief(bO));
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
