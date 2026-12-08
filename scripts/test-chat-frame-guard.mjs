#!/usr/bin/env node
// The 79928a2b 38MB poisoning trio (2.360.0):
// 1. POISON GUARD — a huge shredded frame must THROW in formatChatInput,
//    never be wrapped as text into the conversation.
// 2. FRAME FILE BYPASS — chat-wrapper's `_frame_file` pointer line reads the
//    payload from disk, validates it as ONE frame, forwards to the child and
//    unlinks; an invalid/shredded file is DROPPED, never wrapped.
// 3. RESCUE — transcripts.rescue stubs oversized records in place (chain,
//    order, count untouched), keeps a byte-preserved backup, atomic swap.
// 4. CAPABILITY GATE (2.361.1 → fixed 2.364.1): the server decides "does this
//    wrapper understand pointer lines" from the wrapper's OWN sidecar through
//    the canonical resolver — behaviorally, against the real wrapper's file,
//    never a text pin (the 2.361.1 reader pointed at data/session-meta, which
//    never carries caps; the text pins stayed green while every paste >1MB
//    was refused for two releases).
// 5. CODEX PARITY (design-harness-plugins §1 P1): the bypass used to exclude
//    codex BY BACKEND ID — the codex wrapper had no `_frame_file` verb, so a
//    multi-image paste rode raw pty stdin (shreddable, the 79928a2b class) and
//    an unparseable line was a silent `continue` (message lost, nobody told).
//    Now: the REAL codex-chat-wrapper against a stub app-server — pointer line
//    → intact turn/start input; caps.frameFile advertised in its sidecar and
//    read by wrapperCaps; shredded/missing/nested frame files and unparseable
//    raw lines all produce a task_failed event (LOUD), never a silent drop;
//    and the ws-handler gate is transport + capability only.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
// 主开发 r10125 (lane bl-scratch): the rescue asks fuser through the hub's starter — a stand-in answering «nobody» (fuser's own exit 1) leads this
// process's PATH (its children inherit it), so every rescue here reads its own law, never this machine's tools (test-rescue-off-loop reads
// the holder check itself, every answer)
{ const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-fuser-nobody-')); fs.writeFileSync(path.join(bin, 'fuser'), '#!/bin/sh\nexit 1\n', { mode: 0o755 }); process.env.PATH = `${bin}${path.delimiter}${process.env.PATH || ''}`; process.on('exit', () => { try { fs.rmSync(bin, { recursive: true, force: true }); } catch { } }); }

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// THE WAITS ARE ON EFFECTS (lane fast-tier-ratchet): each leg waits for the thing it then asserts (the sidecar written, the line
// forwarded, the failure event, the debounced persist) — ≤ 5 s, polled every 25 ms — never a fixed sleep that assumed it had
// happened (6.2 s of the suite's 7.4 were those sleeps). A regression still times out into the same assertion, red.
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(25); } return fn(); };

// ── 1. poison guard ──
{
  const { ClaudeCodeAdapter } = require(REPO + '/src/adapters/claude-code.js');
  const ad = new ClaudeCodeAdapter({ buffersDir: '/tmp' });
  const good = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'hi' }] } });
  // 2.369.354 (lane claude-wrapper-queue): the frame names its message for the wrapper's queue row — spliced in FRONT of
  // the client's first key, never re-serialized (the CLI strips the unknown key: measured on 2.1.308)
  ok(ad.formatChatInput(good, 'm1').stdinPayload === '{"webui_msg_id":"m1",' + good.slice(1), 'valid frame passes through, only its msgId spliced in front (never re-encoded)');
  ok(JSON.parse(ad.formatChatInput(good, 'm1', { origin: 'auto-resume' }).stdinPayload).webui_origin === 'auto-resume' && JSON.parse(ad.formatChatInput('typed', 'm4').stdinPayload).webui_msg_id === 'm4', 'a frame VibeSpace typed names its origin; a typed text frame names its msgId');
  const shred = '{"type":"user","message":{"role":"user","content":[{"type":"image","source":{"data":"' + 'A'.repeat(600 * 1024) + '{"type":"user","message":{}}';
  let threw = null; try { ad.formatChatInput(shred, 'm2'); } catch (e) { threw = e.message; }
  ok(verdictOf(/corrupted in transit/.test(threw || '')), 'shredded 600KB frame THROWS instead of poisoning', threw);
  const small = '{"broken json but small';
  ok(verdictOf(ad.formatChatInput(small, 'm3').stdinPayload.includes('"text"')), 'small non-JSON text still wraps normally');
}

// ── 2. wrapper frame-file bypass (real chat-wrapper against a cat child) ──
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-framefile-'));
  const SID = 'sess-9-1700000000000'; // wrapper files follow <BUFFERS_DIR>/<id>.{buf,json}
  const buf = path.join(dir, SID + '.buf'), meta = path.join(dir, SID + '.json');
  // fake claude: echo stdin lines to a capture file — and END each turn as the real CLI does (every frame ends in a
  // `result`, measured on 2.1.308): since 2.369.354 the wrapper HOLDS a user frame that arrives while a turn runs
  const cap = path.join(dir, 'child-got.txt');
  const fake = path.join(dir, 'fake-claude.sh');
  fs.writeFileSync(fake, `#!/bin/bash\nwhile IFS= read -r l; do printf '%s\\n' "$l" >> ${cap}; printf '{"type":"result","subtype":"success"}\\n'; done\n`, { mode: 0o755 });
  const w = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), buf, meta, fake], { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, VIBESPACE_SKIP_AGENT_HOOKS: '1' } });
  // A LINE COUNTS ONCE ITS NEWLINE HAS LANDED (int402, the .402 prep mirror's fast red: «… INTACT as one line (176128 bytes)» on a
  // runner ×1.40 slow). The stand-in's printf writes a 205 KB line as 4096-byte writes; a poll between the first and the last read
  // a PARTIAL line, and every wait below («>= 1», «>= 2», «>= n0 + 1») counted it. Made red on the box by slowing the child's writes
  // (strace -f -e inject=write:delay_exit=2000): 3 of 3 before this reader, on 2.369.401 too; the product's write is whole.
  const capLines = () => { const t = fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8') : ''; const nl = t.lastIndexOf('\n'); return nl < 0 ? [] : t.slice(0, nl).split('\n').filter(Boolean); };
  await until(() => fs.existsSync(meta));   // the wrapper's boot sidecar (written before it reads stdin)
  const frame = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'BIG:' + 'x'.repeat(200 * 1024) }] } });
  const fp = path.join(dir, 'frame.json');
  fs.writeFileSync(fp, frame);
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: fp }) + '\n');
  await until(() => capLines().length >= 1);
  const got = capLines();
  ok(got.length === 1 && got[0] === frame, `frame-file payload reaches the child INTACT as one line (${got[0]?.length || 0} bytes)`);
  ok(!fs.existsSync(fp), 'frame file unlinked after forwarding');
  // 2.361.1 skew gate: the wrapper ADVERTISES frame-file support in its boot
  // meta — the server only sends pointer lines to wrappers that do (a
  // pre-2.360.0 wrapper forwarded pointers verbatim to claude = silent loss;
  // the c1206711 lost-image incident).
  try {
    const m = JSON.parse(fs.readFileSync(meta, 'utf8'));
    ok(m?.caps?.frameFile === true, 'wrapper boot meta advertises caps.frameFile');
  } catch (e) { ok(false, 'wrapper boot meta advertises caps.frameFile', e.message); }
  // PARITY (2.364.1): the server's reader must see what the REAL wrapper wrote,
  // by the file convention the spawn uses — not a fixture of our own making.
  const { wrapperCaps } = require(REPO + '/src/server/wrapper-files.js');
  const seen = wrapperCaps(dir, SID, null);
  ok(seen.frameFile === true && seen.reason === 'ok' && seen.pid === w.pid, `server-side wrapperCaps reads the REAL wrapper's sidecar (${JSON.stringify(seen)})`);
  // shredded file must be dropped, never wrapped
  const bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, frame.slice(0, 1000) + frame); // concatenated shred
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: bad }) + '\n');
  // a SENTINEL line after it: the wrapper handles stdin in order and a frame file synchronously (read → parse → forward →
  // unlink), so once the sentinel reached the child, the shredded pointer's turn is over — nothing of it may sit before it
  const SENTINEL = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'sentinel after the shred' }] } });
  w.stdin.write(SENTINEL + '\n');
  await until(() => capLines().length >= 2);
  const got2 = capLines();
  ok(got2.length === 2 && got2[1] === SENTINEL, 'shredded frame file DROPPED (child got nothing new before the next line)');
  ok(!fs.existsSync(bad), 'shredded file still cleaned up');
  // ── THE ONE PARSE + RECEIPTS (lane human-cli r2): two writers on one socket (the hub's bridge + the person's CLI) interleave
  //    at dtach's 8-byte packets — measured 11 of 12 trials through the real hub, and this wrapper's plain-text branch sent
  //    the shreds to Claude as a billed turn nobody typed. A torn line is refused (`_stdin_nack` + a warning the chat shows);
  //    an ack names its frame; a frame that asks (`webui_receipt`: the CLI reads this buffer, never the live stream) gets
  //    its ack in the buffer, the key stripped before Claude sees the frame.
  let wout = ''; w.stdout.on('data', (d) => { wout += d; });
  const bufText = () => (fs.existsSync(buf) ? fs.readFileSync(buf, 'utf8') : '');
  // r3: a receipt rides its OWN file beside the buffer (<id>.receipts) — never the buffer a conversation replays
  const rcptFile = buf.replace(/\.buf$/, '') + '.receipts';
  const rcptText = () => (fs.existsSync(rcptFile) ? fs.readFileSync(rcptFile, 'utf8') : '');
  const n0 = capLines().length;
  const torn = '{"type":"user","message":{"role":"user","content":[{"type":"text","text":"half a fr{"type":"user","mess';
  const tail = 'ame"}]},"webui_msg_id":"web-7"}';
  w.stdin.write(torn + '\n' + tail + '\n');
  await until(() => (rcptText().match(/"_stdin_nack"/g) || []).length >= 2 && (wout.match(/"subtype":"informational"/g) || []).length >= 2);
  const nacks = rcptText().split('\n').filter((l) => /"_stdin_nack"/.test(l)).map((l) => JSON.parse(l));
  ok(capLines().length === n0 && nacks.length === 2 && gateOf(nacks.every((x) => x.reason === 'torn' && x.bytes > 0)) && (wout.match(/"_stdin_nack"/g) || []).length === 2,
    `a TORN line — the first half (starts with «{») AND the tail of the other frame (mid-JSON, ends with «}») — is refused with _stdin_nack (stdout + its receipts file), NEVER sent to Claude as a user message (${capLines().length - n0} new child line(s), ${nacks.length} nack(s))`);
  const warns = wout.split('\n').filter((l) => /"subtype":"informational"/.test(l)).map((l) => JSON.parse(l.slice(l.indexOf('{'))));
  ok(warns.length === 2 && gateOf(warns.every((x) => x.type === 'system' && x.level === 'warning' && /did not reach Claude/.test(x.content) && /send it again/.test(x.content))) && !/half a fr/.test(warns.map((x) => x.content).join('')),
    'both senders are TOLD: each torn line leaves a warning the chat renders (a system/informational record — the normalizer\'s own notice road), never the payload');
  w.stdin.write('plain words typed into a raw dtach attach\n');
  await until(() => capLines().length >= n0 + 1);
  ok(capLines().length === n0 + 1 && verdictOf(/"text":"plain words typed into a raw dtach attach"/.test(capLines()[n0])), 'a line with NO JSON in it is still taken as typed text (the raw-attach door is unchanged)');
  const rf = { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'from the person\'s CLI' }] }, webui_msg_id: 'vs-cli-77', webui_receipt: true };
  w.stdin.write(JSON.stringify(rf) + '\n');
  // the wait names everything the leg asserts — the wrapper writes the receipts file BEFORE the stdout ack, so a starved test
  // that waited on the file alone asserted the ack before its pipe was read (the .363 CI mirror's red, one core: ~1 in 10)
  await until(() => capLines().length >= n0 + 2 && /"msg_id":"vs-cli-77"/.test(rcptText()) && /"type":"_stdin_ack"[^\n]*"msg_id":"vs-cli-77"/.test(wout));
  const fwd = capLines()[n0 + 1] || '';
  ok(gateOf(/"msg_id":"vs-cli-77"/.test(rcptText())) && gateOf(/"type":"_stdin_ack"[^\n]*"msg_id":"vs-cli-77"/.test(wout)) && gateOf(/from the person's CLI/.test(fwd)) && !/webui_receipt/.test(fwd) && verdictOf(/"webui_msg_id":"vs-cli-77"/.test(fwd)),
    `a RECEIPT: the ack names the frame (msg_id) on stdout AND in the receipts file; Claude gets the frame without the receipt key (${fwd.slice(0, 120)})`);
  w.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'from the web' }] }, webui_msg_id: 'web-8' }) + '\n');
  await until(() => /"msg_id":"web-8"/.test(wout));
  await sleep(100);   // a persist that would carry it (the receipt road's is 50 ms)
  ok(gateOf(/"type":"_stdin_ack"[^\n]*"msg_id":"web-8"/.test(wout)) && !rcptText().split('\n').some((l) => /web-8/.test(l)), 'a frame that asks for no receipt is acked by id on stdout only (no receipts-file line either) — the replay road — gains no ack record)');
  try { ok(JSON.parse(fs.readFileSync(meta, 'utf8')).caps.receipts === true, 'the wrapper advertises caps.receipts (the CLI reads it before it asks for one: an older wrapper is said, never waited on)'); } catch (e) { ok(false, 'the wrapper advertises caps.receipts', e.message); }
  // the wrapper ends (SIGTERM: its handler flushes the pending buffer write) — what it leaves is what a restart replays
  const ended = new Promise((r) => w.once('exit', r));
  w.kill('SIGTERM'); await ended;
  ok((bufText().match(/"subtype":"informational"/g) || []).length === 2 && !/"_stdin_ack"|"_stdin_nack"/.test(bufText()) && !fs.existsSync(rcptFile),
    'A RECEIPT IS NEVER A REPLAYED RECORD (r3): the buffer the wrapper leaves holds the two torn-line warnings (the chat\'s own records) and no _stdin_ack / _stdin_nack; its receipts file is removed when it exits');
}

// ── 2b. CODEX wrapper frame-file bypass (real codex-chat-wrapper against a
//        stub app-server; the stub records every JSON-RPC request it gets) ──
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cxframe-'));
  const SID = 'sess-7-1700000000007';
  const buf = path.join(dir, SID + '.buf'), meta = path.join(dir, SID + '.json');
  const rpcLog = path.join(dir, 'rpc.jsonl');
  // Minimal app-server: answers every request by id (thread/start → thread id,
  // turn/start → turn id), appends each request line to rpc.jsonl.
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
    if (m.id !== undefined && m.method) {
      fs.appendFileSync(${JSON.stringify(rpcLog)}, line + '\\n');
      const result = m.method === 'thread/start' ? { thread: { id: 'th-frame-1' } }
        : m.method === 'turn/start' ? { turn: { id: 'turn-' + m.id } } : {};
      process.stdout.write(JSON.stringify({ id: m.id, result }) + '\\n');
      // end every turn at once: since 2.369.20 a chat-input during an ACTIVE turn is
      // QUEUED (thread/queue/add) — this stub is about frame delivery, not queueing
      if (m.method === 'turn/start') process.stdout.write(JSON.stringify({ method: 'turn/completed', params: { turn: { id: result.turn.id }, status: 'completed' } }) + '\\n');
    }
  }
});
// it ends with its stdin — the wrapper's pipe: the leg SIGKILLs the wrapper, and a stub held by its timer alone outlived
// every direct run of this suite (lane human-cli r6: 12 orphans under a lane's TMPDIR, where no scratch reaper looks)
process.stdin.on('end', () => process.exit(0));
setInterval(() => {}, 1e3);
`;
  const w = spawn(process.execPath, [path.join(REPO, 'data/bin/codex-chat-wrapper.js'), buf, meta, process.execPath, '-e', STUB], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, CODEX_WEBUI_CWD: dir, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1' },
  });
  let out = ''; w.stdout.on('data', (d) => { out += d; }); w.stderr.on('data', () => {});
  const readMeta = () => { try { return JSON.parse(fs.readFileSync(meta, 'utf8')); } catch { return null; } };
  const rpc = () => { try { return fs.readFileSync(rpcLog, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const turns = () => rpc().filter((m) => m.method === 'turn/start');
  const failures = () => out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter((r) => r && r.type === 'event_msg' && r.payload?.type === 'task_failed').map((r) => r.payload.error || '');
  let m1 = null;
  for (let i = 0; i < 50 && !(m1?.threadId); i++) { await sleep(200); m1 = readMeta(); }
  ok(m1?.threadId === 'th-frame-1', 'codex wrapper handshake completed against the stub app-server');
  ok(m1?.caps?.frameFile === true && m1?.caps?.peerMessage === true, `codex wrapper boot meta advertises caps.frameFile (and keeps peerMessage) — ${JSON.stringify(m1?.caps)}`);
  const { wrapperCaps } = require(REPO + '/src/server/wrapper-files.js');
  const seen = wrapperCaps(dir, SID, null);
  ok(seen.frameFile === true && seen.reason === 'ok' && seen.pid === w.pid, `server-side wrapperCaps reads the REAL codex wrapper's sidecar (${JSON.stringify(seen)})`);

  // The frame = EXACTLY what ws-handler writes into the file: the codex
  // adapter's stdinPayload for the client's image-paste shape (a claude-style
  // {type:'user'} frame with a base64 image block — chat-input.js sends the
  // same shape to every backend).
  const { CodexAdapter } = require(REPO + '/src/adapters/codex.js');
  const ad = new CodexAdapter({ codexCmd: 'codex', chatWrapper: '/x', ptyWrapper: '/y' });
  const IMG = 'A'.repeat(200 * 1024);
  const clientText = JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: IMG } }, { type: 'text', text: 'what is in this screenshot' }] } });
  const { stdinPayload } = ad.formatChatInput(clientText, 'm-frame-1');
  ok(stdinPayload.length > 64 * 1024, `fixture is a real >64KB codex stdin frame (${stdinPayload.length} bytes)`);
  const fp = path.join(dir, `${SID}-${Date.now()}.json`);
  fs.writeFileSync(fp, stdinPayload);
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: fp }) + '\n');
  let t = [];
  for (let i = 0; i < 40 && !t.length; i++) { await sleep(150); t = turns(); }
  const input = t[0]?.params?.input || [];
  const img = input.find((x) => x.type === 'image');
  const txt = input.find((x) => x.type === 'text');
  ok(t.length === 1 && img?.url === `data:image/png;base64,${IMG}` && txt?.text === 'what is in this screenshot',
    `frame-file payload reaches the app-server INTACT as one turn/start (image ${img?.url?.length || 0} bytes + text)`);
  ok(!fs.existsSync(fp), 'codex frame file unlinked after delivery');
  // buffer (1 s) + meta (500 ms) persist on debounces — wait for both to land
  await until(() => readMeta()?.activeTurnId === null && readMeta()?.streaming === false && (fs.existsSync(buf) ? fs.readFileSync(buf, 'utf8') : '').includes('"webui_msg_id":"m-frame-1"'));
  // the stub completes every turn at once (2.369.20 queue-while-busy semantics): the turn
  // was adopted through the normal chat-input path (turn/start above) and is RELEASED by
  // turn/completed — activeTurnId must be null, not a stale id (the startTurn-vs-completed
  // ordering race guarded in the wrapper); live adoption is pinned by test-codex-p2-wrapper
  ok(readMeta()?.activeTurnId === null && readMeta()?.streaming === false, `turn adopted then released on turn/completed (no stale active turn): ${readMeta()?.activeTurnId}`);
  const bufText = fs.existsSync(buf) ? fs.readFileSync(buf, 'utf8') : '';
  ok(gateOf(bufText.includes('"webui_msg_id":"m-frame-1"')) && verdictOf(bufText.includes('"input_image"')), 'the user message is recorded in the wrapper buffer with its msgId (history survives a restart)');
  ok(failures().length === 0, 'no failure event for the good frame');
  // stdin ACK (design-harness-plugins §1 P2 "stdin ack", pulled in because it
  // now guards frame delivery): the server's broken-pty detector re-sends the
  // line after 5s without an ack — a re-sent pointer finds its file already
  // consumed. The wrapper must ack on stdout the moment a line arrives.
  ok(verdictOf(/"type":"_stdin_ack"/.test(out)), 'codex wrapper emits _stdin_ack on stdout for a received stdin line (no 5s re-send of a consumed pointer)');
  ok(!bufText.includes('_stdin_ack'), 'the ack is stdout-only, never recorded into the history buffer');

  // shredded (concatenated) frame file → dropped, LOUD, unlinked, no turn
  const bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, stdinPayload.slice(0, 1000) + stdinPayload);
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: bad }) + '\n');
  await until(() => failures().length >= 1 && !fs.existsSync(bad));
  ok(turns().length === 1, 'shredded codex frame file DROPPED (no new turn/start)');
  ok(!fs.existsSync(bad), 'shredded codex frame file still unlinked');
  ok(failures().length === 1 && gateOf(/frame file/.test(failures()[0])) && verdictOf(/send it again/.test(failures()[0])), `shredded frame → task_failed event the user can see (${JSON.stringify(failures()[0])})`);
  // missing file → LOUD
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: path.join(dir, 'never-written.json') }) + '\n');
  await until(() => failures().length >= 2);
  ok(failures().length === 2 && verdictOf(/read failed/.test(failures()[1])), 'missing frame file → task_failed with the reason');
  // nested pointer inside a frame file → refused (no recursion / arbitrary reads)
  const nest = path.join(dir, 'nest.json');
  fs.writeFileSync(nest, JSON.stringify({ type: '_frame_file', path: '/etc/hostname' }));
  w.stdin.write(JSON.stringify({ type: '_frame_file', path: nest }) + '\n');
  await until(() => failures().length >= 3);
  ok(failures().length === 3 && gateOf(/nested/.test(failures()[2])) && turns().length === 1, 'nested _frame_file pointer refused (loud, no turn)');
  // unparseable RAW stdin line (the shredded-in-transit shape) → LOUD, wrapper alive
  w.stdin.write('{"type":"chat-input","text":"' + 'B'.repeat(300) + '\n');
  await until(() => failures().length >= 4);
  ok(failures().length === 4 && gateOf(/corrupted in transit/.test(failures()[3])) && verdictOf(/send it again/.test(failures()[3])), `unparseable stdin line → task_failed (was a silent continue): ${JSON.stringify(failures()[3].slice(0, 80))}`);
  ok(!/BBBB/.test(failures()[3]) && !/BBBB/.test(out), 'the rejection quotes at most a short prefix (never the payload)');
  ok(w.exitCode === null, 'wrapper survives every rejection');
  // …and a normal small line still works afterwards (the stream is not poisoned)
  w.stdin.write(ad.formatChatInput('plain follow-up', 'm-2').stdinPayload + '\n');
  let t2 = [];
  for (let i = 0; i < 30 && t2.length < 2; i++) { await sleep(150); t2 = turns(); }
  ok(t2.length === 2 && t2[1].params.input[0]?.text === 'plain follow-up', 'a normal chat-input after the rejections still starts a turn');
  // lane human-cli r2: the codex wrapper's receipts — its nack beside the task_failed, an ack naming its frame
  const cxIn = JSON.parse(ad.formatChatInput('from the person\'s CLI CXR', 'vs-cli-cx').stdinPayload);
  w.stdin.write(JSON.stringify({ ...cxIn, webui_receipt: true }) + '\n');
  let t3 = [];
  for (let i = 0; i < 30 && t3.length < 3; i++) { await sleep(150); t3 = turns(); }
  const cxRcpt = buf.replace(/\.buf$/, '') + '.receipts';
  await until(() => fs.existsSync(cxRcpt) && /"msg_id":"vs-cli-cx"/.test(fs.readFileSync(cxRcpt, 'utf8')) && /"_stdin_nack"/.test(fs.readFileSync(cxRcpt, 'utf8')), 3000);
  const cxR = fs.existsSync(cxRcpt) ? fs.readFileSync(cxRcpt, 'utf8') : '';
  const cxBuf = fs.existsSync(buf) ? fs.readFileSync(buf, 'utf8') : '';
  ok(gateOf(/"type":"_stdin_nack"[^\n]*"reason":"torn"/.test(cxR)) && gateOf(/"type":"_stdin_ack"[^\n]*"msg_id":"vs-cli-cx"/.test(cxR)) && !/_stdin_ack|_stdin_nack/.test(cxBuf) && gateOf(/"msg_id":"m-2"/.test(out)) && t3.length === 3 && !JSON.stringify(t3[2]).includes('webui_receipt'),
    'codex: the torn raw line left a _stdin_nack in the receipts file beside its task_failed; an ack names its frame (stdout), a receipt lands in the receipts file — the replay buffer holds neither; the app-server never sees the receipt key');
  w.kill('SIGKILL');
  fs.rmSync(dir, { recursive: true, force: true });
}

// ── 3. rescue ──
{
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-rescue-'));
  const proj = path.join(home, '.claude', 'projects', '-tmp-x');
  fs.mkdirSync(proj, { recursive: true });
  const cid = '11111111-2222-3333-4444-555555555555';
  const fp = path.join(proj, cid + '.jsonl');
  const rec = (u, p, extra) => JSON.stringify({ type: 'user', uuid: u, parentUuid: p, sessionId: cid, message: { role: 'user', content: [{ type: 'text', text: extra || 'ok' }] } });
  const monster = rec('u2', 'u1', 'M'.repeat(3 * 1024 * 1024));
  fs.writeFileSync(fp, [rec('u1', null), monster, rec('u3', 'u2')].join('\n') + '\n');
  const HOME0 = process.env.HOME;
  process.env.HOME = home; // findSessionJsonlPath scans $HOME/.claude/projects
  const { createTranscriptService } = require(REPO + '/src/transcript-service.js');
  const svc = createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
  const r = await svc.rescue({ sessionId: cid, cwd: '/tmp/x', backend: 'claude' });
  process.env.HOME = HOME0;
  ok(r.replaced === 1 && r.lines === 3, `rescue stubbed exactly the monster (${JSON.stringify({ replaced: r.replaced, lines: r.lines })})`);
  ok(r.sizeBefore > 3 * 1024 * 1024 && r.sizeAfter < 4096, 'file shrank to sane size');
  ok(gateOf(fs.existsSync(r.backup)) && fs.statSync(r.backup).size === r.sizeBefore, 'byte-preserved backup exists');
  const lines = fs.readFileSync(fp, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(lines.length === 3 && lines[1].uuid === 'u2' && lines[1].parentUuid === 'u1', 'chain + order + count untouched');
  ok(verdictOf(/rescued/.test(lines[1].message.content[0].text)), 'stub carries the rescue note');
  ok(lines[2].parentUuid === 'u2', 'child still parents onto the stubbed uuid');
  // idempotent second pass
  process.env.HOME = home;
  const r2 = await svc.rescue({ sessionId: cid, cwd: '/tmp/x', backend: 'claude' });
  process.env.HOME = HOME0;
  ok(r2.replaced === 0 && r2.backup === null, 'second pass finds nothing (no backup litter)');
  // row B-54e3 (主开发 r9237 (c)): THE LINE BOUND — a record past it is REMOVED WHOLE, never held whole or parsed, and the reply says
  // it; a line under maxLineBytes is written back byte for byte (never decoded); one between is stubbed as before. The suite's small
  // bound (64 KiB) through the module's own seam; the largest record here 200 KiB
  const TSM = require(REPO + '/src/transcript-service.js');
  const cid2 = '11111111-2222-3333-4444-555555555556', fp2 = path.join(proj, cid2 + '.jsonl');
  const small = rec('v1', null, 'ünïcode «ok»'), mid = rec('v2', 'v1', 'K'.repeat(40 * 1024)), past = rec('v3', 'v2', 'P'.repeat(200 * 1024)), last = rec('v4', 'v3');
  const rescueOf = async (bound) => {
    fs.writeFileSync(fp2, [small, mid, past, last].join('\n') + '\n');
    TSM._setRescueLineBoundForTest(bound);
    process.env.HOME = home;
    try { return await svc.rescue({ sessionId: cid2, cwd: '/tmp/x', backend: 'claude' }, { maxLineBytes: 16 * 1024 }); } finally { process.env.HOME = HOME0; TSM._setRescueLineBoundForTest(null); }
  };
  const r3 = await rescueOf(64 * 1024);
  const out3 = fs.readFileSync(fp2, 'utf8').split('\n').filter(Boolean);
  const r3r = await rescueOf(null);
  ok(r3.replaced === 1 && r3.skipped === 0 && r3.notRead && r3.notRead.records === 1 && r3.notRead.bytes === Buffer.byteLength(past) && r3.lines === 4
    && out3.length === 3 && out3[0] === small && JSON.parse(out3[1]).uuid === 'v2' && /rescued/.test(JSON.parse(out3[1]).message.content[0].text) && out3[2] === last
    && r3r.replaced === 2 && r3r.notRead.records === 0,
    `B-54e3: a ${Math.round(Buffer.byteLength(past) / 1024)} KiB record past a 64 KiB line bound is removed whole, never parsed — the reply says it (${JSON.stringify(r3.notRead)}); the 40 KiB one stubbed as before, the small lines written back byte for byte — RED (the bound off): it is parsed and stubbed (${r3r.replaced} stubbed)`, JSON.stringify({ r3: { replaced: r3.replaced, skipped: r3.skipped, notRead: r3.notRead, lines: r3.lines }, out: out3.map((l) => l.length) }));
  ok(gateOf(r3.backup && fs.existsSync(r3.backup)) && fs.statSync(r3.backup).size === r3.sizeBefore, 'B-54e3: the backup stays — byte for byte the file before');
  // 主开发 r9291 — the follow: (1) THE THRESHOLD KEEPS ITS OLD MEANING (characters, as readline counted), (4) no temp left by a read that
  // throws mid-stream, (5) a CR LF transcript and one with no final newline; each with its RED (a copy of the product, cut at a named anchor)
  const TSRC = fs.readFileSync(REPO + '/src/transcript-service.js', 'utf8'), MR = mutantCopies('rescue-follow', REPO);
  const CJK_RULE = "      if (f.line.length <= 3 * maxLineBytes && line.length <= maxLineBytes) { await put(Buffer.concat([f.line, NL])); return; }\n", CLEANUP = "      try { out.destroy(); } catch { }\n      await fs.promises.unlink(tmp).catch(() => { });\n";
  ok(verdictOf(TSRC.split(CJK_RULE).length === 2 && TSRC.split(CLEANUP).length === 2), 'B-54e3 follow control setup: the characters rule and the temp\'s removal are present ONCE each in src/transcript-service.js');
  const BytesOnly = MR.load('src/transcript-service.js', anchored(TSRC, CJK_RULE, '', 'bytes-only threshold'), 'bytes-only-threshold');
  const NoCleanup = MR.load('src/transcript-service.js', anchored(TSRC, CLEANUP, '', 'temp left on a throw'), 'temp-left-on-throw');
  const rescueWith = async (mod, id, body) => {
    const f = path.join(proj, id + '.jsonl'); fs.writeFileSync(f, body);
    const s2 = mod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
    process.env.HOME = home;
    try { return { r: await s2.rescue({ sessionId: id, cwd: '/tmp/x', backend: 'claude' }), out: fs.readFileSync(f) }; } finally { process.env.HOME = HOME0; }
  };
  // (1) a record of 400 000 CJK characters (about 1.2 MB: over 1 MiB of bytes, under 1 Mi characters) beside a 3 MB monster
  const cjk = rec('w2', 'w1', '漢'.repeat(400 * 1000)), mon3 = rec('w3', 'w2', 'M'.repeat(3 * 1024 * 1024)), body5 = [rec('w1', null), cjk, mon3].join('\n') + '\n';
  const c5 = await rescueWith(TSM, '11111111-2222-3333-4444-555555555557', body5), c5r = await rescueWith(BytesOnly, '11111111-2222-3333-4444-555555555558', body5);
  const lines5 = c5.out.toString('utf8').split('\n').filter(Boolean);
  ok(Buffer.byteLength(cjk) > 1024 * 1024 && cjk.length < 1024 * 1024 && c5.r.replaced === 1 && lines5[1] === cjk && JSON.parse(lines5[2]).uuid === 'w3' && /rescued/.test(JSON.parse(lines5[2]).message.content[0].text)
    && c5r.r.replaced === 2 && c5r.out.toString('utf8').split('\n')[1] !== cjk,
    `B-54e3 follow (1): a record of 400 000 CJK characters (${(Buffer.byteLength(cjk) / 1048576).toFixed(2)} MiB of bytes, under 1 Mi characters) is written back byte for byte, as the release did; the 3 MiB monster stubbed as before — RED (the threshold in bytes only): stubbed too (${c5r.r.replaced})`);
  // (5) CR LF kept byte for byte (readline dropped every CR), and a last line with no newline written whole with its line end
  const crlf = [rec('x1', null), rec('x2', 'x1'), rec('x3', 'x2', 'L'.repeat(2 * 1024 * 1024))].join('\r\n') + '\r\n';
  const c6 = await rescueWith(TSM, '11111111-2222-3333-4444-555555555559', crlf);
  const l6 = c6.out.toString('utf8').split('\n');
  const noNl = [rec('y1', null), rec('y2', 'y1')].join('\n'), mon7 = rec('y3', 'y2', 'N'.repeat(2 * 1024 * 1024));
  const c7 = await rescueWith(TSM, '11111111-2222-3333-4444-55555555555a', noNl + '\n' + mon7);
  const l7 = c7.out.toString('utf8');
  ok(c6.r.replaced === 1 && l6[0] === rec('x1', null) + '\r' && l6[1] === rec('x2', 'x1') + '\r' && /rescued/.test(l6[2]) && c7.r.replaced === 1 && c7.r.lines === 3 && l7.startsWith(noNl + '\n') && l7.endsWith('\n') && /rescued/.test(l7.split('\n')[2]),
    'B-54e3 follow (5): a CR LF transcript keeps every CR of the lines it writes back (byte for byte; the release\'s readline dropped them); a last record with no newline is read whole and ended by the file\'s end');
  // (4) a read that throws mid-stream: the temp removed, the transcript as it was, the backup kept, the failure said
  const realCRS = fs.createReadStream;
  const throwing = async (mod, id) => {
    const f = path.join(proj, id + '.jsonl'), body = [rec('z1', null), rec('z2', 'z1', 'Z'.repeat(2 * 1024 * 1024))].join('\n') + '\n';
    fs.writeFileSync(f, body);
    const { Readable } = require('node:stream');
    fs.createReadStream = (p, o) => {
      if (p !== f) return realCRS(p, o);
      const rs = new Readable({ read() {} }); rs.bytesRead = 0;
      setTimeout(() => { rs.push(Buffer.from(rec('z1', null) + '\n')); setTimeout(() => rs.destroy(Object.assign(new Error('the disk stopped mid-read (this leg)'), { code: 'EIO' })), 20); }, 20);
      return rs;
    };
    const s2 = mod.createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });
    process.env.HOME = home;
    let err = null;
    try { await s2.rescue({ sessionId: id, cwd: '/tmp/x', backend: 'claude' }); } catch (e) { err = e; } finally { process.env.HOME = HOME0; fs.createReadStream = realCRS; }
    await new Promise((r) => setTimeout(r, 50));
    return { err, tmpLeft: fs.existsSync(f + '.rescue-tmp'), same: fs.readFileSync(f, 'utf8') === body };
  };
  const t8 = await throwing(TSM, '11111111-2222-3333-4444-55555555555b'), t8r = await throwing(NoCleanup, '11111111-2222-3333-4444-55555555555c');
  ok(!!t8.err && /mid-read/.test(String(t8.err.message)) && !t8.tmpLeft && t8.same && !!t8r.err && t8r.tmpLeft,
    `B-54e3 follow (4): a read that throws mid-stream is said (${t8.err && t8.err.code}), leaves no temp and the transcript as it was — RED (no removal): the temp stays (${t8r.tmpLeft})`);
  // 主开发 r9799 / r9801 (a hotfix — one person's Rescue took the whole hub down): THE TEMP WRITER's ERRORS ARE HELD FROM ITS CREATION.
  // Judged in a CHILD, so its red can die: (a) the first write HELD IN FLIGHT by a placed stall (its completion kept) until the read has
  // thrown mid-stream (EIO) and the rescue has ended the stream — then it completes into the ended stream; (b) the held write completes
  // with the disk's refusal (ENOSPC). Each: the rescue says it, the temp is removed, the transcript stands as it was, the child lives.
  // RED: the listener cut — the child dies on the error no one hears
  const MRW = mutantCopies('rescue-writer', REPO);   // the writer's and the reader's reds (TSRC: the file read above)
  const LISTENER = " out.on('error', (e) => { outFault = outFault || e; });";   // the listener alone: its fault's holder stays declared
  const DEAF = MRW.write('src/transcript-service.js', anchored(TSRC, LISTENER, '', 'the writer\'s errors held'), 'writer-deaf');
  const CHILD = path.join(home, 'stall-child.cjs');
  fs.writeFileSync(CHILD, "'use strict';\n// the stall leg's child (test-chat-frame-guard, 主开发 r9801): THE PLACED STALL holds every fs.write's COMPLETION (the write itself is done)\n// until the leg releases it — the order is formed by the stall, never by the machine's load\nconst fs = require('fs'), path = require('path'), { Readable } = require('stream');\nconst [mod, home, id, how, rule = 'count', order = 'free'] = process.argv.slice(2);\n// 主开发 r10723: (c)'s READ IS HELD BY THE READER's OWN COUNT (its third read, whenever the temp opens) — `rule` 'open' is the old condition (held only after the\n// temp's open event: an order the stall did not place — at load the open came after the third read and the scene could not form); `order` 'openlate'\n// PLACES that red try's order: the temp's open is held until the reader has ISSUED its third read\nprocess.env.HOME = home;\nconst f = path.join(home, '.claude', 'projects', '-tmp-x', id + '.jsonl');\nconst realWrite = fs.write, realRead = fs.read, realCRS = fs.createReadStream, held = [], heldReads = [];\nlet holding = true, inDone = 0, readHeld = false, inFd = null, outFd = null, inIssued = 0, inFlight = 0, outWs = null, openGo = null;\n// (c) only the rescue's OWN two streams are touched — the transcript's reader and the temp's writer, by their descriptors (finding the transcript reads other files)\nconst realCWS = fs.createWriteStream;\n// the transcript is opened first by its LOOKUP too (its descriptor then reused): each open of it starts its count again\nif (how === 'readlate') { fs.createReadStream = (q, o) => { const rs = realCRS(q, o); if (q === f) rs.once('open', (fd) => { inFd = fd; inDone = 0; inIssued = 0; inFlight = 0; }); return rs; }; fs.createWriteStream = (q, o) => { const ws = realCWS(q, o); if (String(q).endsWith('.rescue-tmp')) { outWs = ws; ws.once('open', (fd) => { outFd = fd; mark('the temp opened'); }); } return ws; }; }\nconst realOpen = fs.open;\nif (how === 'readlate' && order === 'openlate') fs.open = function (...a) { if (String(a[0]).endsWith('.rescue-tmp')) { const cb = a[a.length - 1]; mark('the open of the temp held'); a[a.length - 1] = (...r) => { if (inIssued >= 3) cb(...r); else openGo = () => cb(...r); }; } return realOpen.apply(this, a); };\nfs.write = function (...a) { const cb = a[a.length - 1]; if (holding && typeof cb === 'function') a[a.length - 1] = (...r) => held.push((fault) => (fault ? cb(fault) : cb(...r))); return realWrite.apply(this, a); };\n// (c) the SECOND read held in flight (the first gave the rescue its lines), and the first write completed at once with the disk's refusal\n// (c) the THIRD read of the rescue's own reader held in flight: by then two chunks of lines stand behind the held write, past the writer's mark — the loop waits in its write\nfs.read = function (...a) { const cb = a[a.length - 1]; if (how === 'readlate' && typeof cb === 'function' && inFd !== null && a[0] === inFd) { inIssued++; inFlight++; const third = rule === 'open' ? (outFd !== null && inDone >= 2) : inIssued === 3; if (!readHeld && third) { readHeld = true; mark('a read held'); a[a.length - 1] = (...r) => heldReads.push((fault) => (fault ? cb(fault) : cb(...r))); } else a[a.length - 1] = (...r) => { inDone++; inFlight--; cb(...r); }; if (inIssued >= 3 && openGo) { const g = openGo; openGo = null; mark('the open of the temp released'); setImmediate(g); } } return realRead.apply(this, a); };\n// (c) many writes buffered before the file opened go out in ONE writev: the first of either completes with the disk's refusal\nconst realWritev = fs.writev;\nfs.writev = function (...a) { const cb = a[a.length - 1]; if (holding && typeof cb === 'function') a[a.length - 1] = (...r) => held.push((fault) => (fault ? cb(fault) : cb(...r))); return realWritev.apply(this, a); };   // a flush of several chunks is one writev: held as a write\nlet printed = false; process.on('exit', () => { if (!printed) try { fs.writeSync(2, '[stall] exited before its answer (nothing left pending)\\n'); } catch { } });\nconst tick = () => new Promise((r) => setImmediate(r));\nlet settled = false; const mark = (s) => { try { fs.writeSync(2, `[stall] ${s}\\n`); } catch { } };\nconst heldOne = async () => { while (!held.length && !settled) await tick(); return held.length > 0; };\n// (b) BY ORDER (主开发 r10051): the refused write lands only once the rescue's OWN read stream has ended — every put behind the loop, which then\n// waits in its end alone; were it still writing, a put waiting on the ended stream hears the fault itself and the red copy lives by luck of time\nlet readEnded = false;\nif (how === 'write') fs.createReadStream = (q, o) => { const rs = realCRS(q, o); if (q === f) { readEnded = false; rs.once('end', () => { readEnded = true; }); } return rs; };   // the lookup opens the transcript first: each open starts again\nif (how === 'read') fs.createReadStream = (q, o) => { if (q !== f) return realCRS(q, o); const rs = new Readable({ read() {} }); rs.bytesRead = 0; (async () => { rs.push(Buffer.from(fs.readFileSync(f, 'utf8').split('\\n')[0] + '\\n')); await heldOne(); rs.destroy(Object.assign(new Error('the disk stopped mid-read (the stall leg)'), { code: 'EIO' })); })(); return rs; };\n(async () => {\n  const { createTranscriptService } = require(mod);\n  const s = createTranscriptService({ activeSessions: new Map(), createSessionMessages: () => null, hosts: null });\n  mark('loaded');\n  const p = s.rescue({ sessionId: id, cwd: path.join('/tmp', 'x'), backend: 'claude' }).then((r) => ({ ok: true, replaced: r.replaced }), (e) => ({ err: String(e && e.message), code: (e && e.code) || null })).finally(() => { settled = true; mark('settled'); });\n  let out;\n  // (a) the write held in flight is still in flight when the rescue ends its stream; it then completes with the disk's own fault (EIO) —\n  // an 'error' on every runtime (one whose write completes WHOLE into an ended stream raised it on Node 22: the tier's first try)\n  if (how === 'readlate') {\n    // (c) the first write held, the loop waiting in its write, a read in flight: the write fails (ENOSPC), the rescue ends BOTH streams; then that read completes with the disk's fault\n    // r10723: A SCENE THAT CANNOT FORM IS SAID, NEVER WAITED ON — the loop waits in its write (its completion held: no drain can come), no read\n    // in flight and none held: nothing can move again, so the child says «not formed» with its marks (the leg's 20 s wall stays the last belt only)\n    const cannotForm = () => !!outWs && outWs.writableNeedDrain === true && held.length > 0 && heldReads.length === 0 && inFlight === 0;\n    while (!(held.length && heldReads.length) && !settled && !cannotForm()) await tick();\n    if (!(held.length && heldReads.length) && !settled) { mark('not formed: the loop waits in its held write, no read in flight and none held'); printed = true; process.stdout.write(JSON.stringify({ notFormed: true }) + '\\n'); process.exit(0); }\n    mark(`held ${held.length} write(s), ${heldReads.length} read(s)`); holding = false;\n    const refusedC = Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }); for (const go of held.splice(0)) go(refusedC);\n    out = await p; mark(`settled with ${heldReads.length} read(s) held`); const failed = Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); for (const go of heldReads.splice(0)) go(failed); mark('read released');\n  } else if (how === 'read') { out = await p; const n = held.length; holding = false; const failed = Object.assign(new Error('EIO: i/o error, write'), { code: 'EIO' }); for (const go of held.splice(0)) go(failed); mark(`released ${n}`); }\n  else { const had = await heldOne(); while (!readEnded && !settled) await tick(); for (let i = 0; i < 5; i++) await tick(); mark(had ? (readEnded ? 'held, its read ended' : 'held') : 'no write held'); holding = false; const refused = Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }); for (const go of held.splice(0)) go(refused); out = await p; }\n  for (let i = 0; i < 20; i++) await tick();\n  printed = true; process.stdout.write(JSON.stringify(out) + '\\n');\n})();\n");
  let stallSeq = 0;
  const stalled = (mod, how, rule = 'count', order = 'free') => new Promise((resolve) => {
    const id = `11111111-2222-3333-4444-5555555556${String(++stallSeq).padStart(2, '0')}`, f = path.join(proj, id + '.jsonl');
    const body = how === 'readlate' ? Array.from({ length: 2000 }, (_, i) => rec(`r${i}`, i ? `r${i - 1}` : null, 'x'.repeat(60))).join('\n') + '\n' : [rec('s1', null), rec('s2', 's1', 'S'.repeat(2 * 1024 * 1024)), rec('s3', 's2')].join('\n') + '\n';   // (c): short lines over more than one read — the writes back up past the writer's mark while the second read is in flight
    fs.writeFileSync(f, body);
    const c = spawn(process.execPath, [CHILD, mod, home, id, how, rule, order], { stdio: ['ignore', 'pipe', 'pipe'] });
    let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
    let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 20000);
    c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/ERR_STREAM_DESTROYED|EIO: i\/o error, (write|read)|ENOSPC/) || [''])[0], marks: (se.match(/\[stall\] [^\n]*/g) || []).join(' · '), tail: se.slice(-240), tmpLeft: fs.existsSync(f + '.rescue-tmp'), same: fs.readFileSync(f, 'utf8') === body }); });
  });
  const sa = await stalled(REPO + '/src/transcript-service.js', 'read'), sb = await stalled(REPO + '/src/transcript-service.js', 'write'), sar = await stalled(DEAF, 'read'), sbr = await stalled(DEAF, 'write');
  ok(sa.code === 0 && !!sa.v && /could not be read to its end/.test(sa.v.err || '') && /nothing was replaced/.test(sa.v.err || '') && !sa.tmpLeft && sa.same
    && sb.code === 0 && !!sb.v && /could not be written \(ENOSPC/.test(sb.v.err || '') && !sb.tmpLeft && sb.same
    && !sar.hung && sar.code !== 0 && !!sar.why && !sbr.hung && sbr.code !== 0 && sbr.why === 'ENOSPC',
    `r9801: the rescue's temp writer holds its errors — a write held in flight while the read throws (${sa.code === 0 ? 'said' : 'the child DIED'}), a write the disk refuses (${sb.code === 0 ? 'said' : 'the child DIED'}): the temp removed, the transcript as it was — RED (the listener cut): the child dies (${sar.hung ? 'HUNG' : sar.why || sar.code}; ${sbr.hung ? 'HUNG' : sbr.why || sbr.code}) — the refusal lands after the rescue's read has ended, by order`, JSON.stringify({ sar: { code: sar.code, hung: sar.hung, marks: sar.marks, tail: sar.tail }, sbr: { code: sbr.code, hung: sbr.hung, marks: sbr.marks, tail: sbr.tail }, sa: { code: sa.code, marks: sa.marks }, sb: { code: sb.code, marks: sb.marks } }).slice(0, 1200));
  // 主开发 r9884 (1) + (2): (c) THE READ SIDE HOLDS ITS ERRORS TOO — the write fails (ENOSPC) while a read is in flight (both held by the stall):
  // the rescue ends both streams, then that read completes with the disk's fault (EIO) into the ended read stream. Green: said as a WRITE fault
  // (the words follow the error the catch received), the temp removed, the child lives. The copy without the read stream's listener is run
  // and said (below: in this shape its red does not form). The race (2) names — the end's callback before the writer's listener — is Node's
  // own order: not formed here; (b) and (c) read the words from the received error
  const READ_HELD = ["    input.on('error', () => { });"];   // the train's rescue iterates the read stream itself (no line reader)
  const DEAF_READ = MRW.write('src/transcript-service.js', READ_HELD.reduce((s, l) => anchored(s, l, '    ;', 'the read side\'s errors held'), TSRC), 'reader-deaf');
  const sc = await stalled(REPO + '/src/transcript-service.js', 'readlate'), scr = await stalled(DEAF_READ, 'readlate');
  // ON THE TRAIN's SHAPE the red is NOT FORMED: B-54e3's loop iterates the read stream itself, and that iterator keeps its own end-of-stream
  // listener, which hears the late read fault even with the listener cut (the red copy lives — said below, never judged as a red). On the
  // release's shape (a line reader) the same red DIES (run c9dc00dff-20261207190620-both). The listener stays: it is the law, not the iterator's luck
  ok(sc.code === 0 && !!sc.v && /could not be written \(ENOSPC/.test(sc.v.err || '') && !sc.tmpLeft && sc.same && !scr.hung && /read released/.test(sc.marks),
    `r9884: a read in flight when the rescue ends its streams completes with the disk's fault — ${sc.v && sc.v.notFormed ? `NOT FORMED (${sc.marks})` : sc.code === 0 ? 'heard' : 'the child DIED'}, the rescue said as a write fault, the temp removed (its red not formed in this shape: the copy without the listener ${scr.code === 0 ? 'lives — the iterator hears it' : `dies (${scr.why || scr.code})`})`, JSON.stringify({ sc: { code: sc.code, v: sc.v, marks: sc.marks, tail: sc.tail }, scr: { code: scr.code, hung: scr.hung, marks: scr.marks, tail: scr.tail } }).slice(0, 1200));
  // 主开发 r10723 — THE PLACED ORDER (the red try's of 12-09, at load 68 and 40: the temp's open came AFTER the reader's third read, so the old
  // condition held no read and the child waited to the leg's wall): the child holds the temp's open until the reader has ISSUED its third read.
  // The third read held by the reader's own count forms the scene there; RED: the old condition (held only after the temp's open) — no read
  // is held, and the child SAYS «not formed» by name (never waited on: the wall is the last belt only)
  const so1 = await stalled(REPO + '/src/transcript-service.js', 'readlate', 'count', 'openlate'), so0 = await stalled(REPO + '/src/transcript-service.js', 'readlate', 'open', 'openlate');
  ok(so1.code === 0 && !!so1.v && /could not be written \(ENOSPC/.test(so1.v.err || '') && !so1.tmpLeft && so1.same && /the open of the temp held/.test(so1.marks) && /a read held/.test(so1.marks) && /read released/.test(so1.marks)
    && !so0.hung && so0.code === 0 && !!so0.v && so0.v.notFormed === true && !/a read held/.test(so0.marks) && /the open of the temp held/.test(so0.marks),
    `r10723: THE PLACED ORDER (the temp's open held until the reader's third read was issued): the third read held by the reader's own count — the scene forms (${so1.v && so1.v.notFormed ? 'NOT FORMED' : so1.code === 0 ? 'heard, said as a write fault' : 'the child DIED'}) — RED (the old condition, held only after the temp's open): ${so0.v && so0.v.notFormed ? '«not formed», said by name' : so0.hung ? 'HUNG to the wall' : 'formed'} (${so0.marks})`,
    JSON.stringify({ so1: { code: so1.code, v: so1.v, marks: so1.marks, tail: so1.tail }, so0: { code: so0.code, hung: so0.hung, v: so0.v, marks: so0.marks } }).slice(0, 1200));
  for (const x of copiesCensus(MRW.files, MRW.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  fs.rmSync(home, { recursive: true, force: true });   // 主开发 r9884 (3): the section's rescue home (its transcripts, backups and the stall leg's) removed at its end
}

// ── 4. server-side capability gate (the c1206711 skew incident: a
//      capability-less wrapper must NEVER be sent a pointer line; 2.364.1: and a
//      capable one must never be REFUSED — the reader targets the wrapper's
//      sidecar, is stateless, and the refusal carries evidence) ──
{
  const { wrapperCaps } = require(REPO + '/src/server/wrapper-files.js');
  const bufs = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-caps-bufs-'));
  const metaDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-caps-meta-'));
  const id = 'sess-4-1700000000001';
  // absent sidecar (wrapper still booting a huge resume)
  let c = wrapperCaps(bufs, id, null);
  ok(c.frameFile === false && c.reason === 'no-sidecar', 'no sidecar yet → not capable, reason no-sidecar');
  // pre-2.360.0 wrapper shape: pid/startedAt/mode/tasks/todos, NO caps
  fs.writeFileSync(path.join(bufs, id + '.json'), JSON.stringify({ pid: 4242, startedAt: 1786704676294, mode: 'chat', tasks: {}, todos: [] }));
  c = wrapperCaps(bufs, id, null);
  ok(c.frameFile === false && c.reason === 'no-caps' && c.startedAt === 1786704676294 && c.pid === 4242, 'old wrapper sidecar → not capable, startedAt/pid carried as evidence');
  // statelessness: the SAME id becomes capable once the sidecar says so
  fs.writeFileSync(path.join(bufs, id + '.json'), JSON.stringify({ pid: 4243, startedAt: 1787308555500, mode: 'chat', tasks: {}, todos: [], caps: { frameFile: true } }));
  c = wrapperCaps(bufs, id, null);
  ok(c.frameFile === true && c.reason === 'ok', 'a later read sees the capable sidecar (no negative verdict is baked into the reader)');
  // NEGATIVE CONTROL — the exact 2.361.1 bug: a SERVER session-meta record for
  // the same id (webuiSessionId/claudeSessionId…, never caps) must play no part.
  fs.writeFileSync(path.join(metaDir, id.replace(/^sess-/, 'cw-') + '.json'), JSON.stringify({ webuiSessionId: id, claudeSessionId: '11111111-1111-1111-1111-111111111111', mode: 'chat' }));
  c = wrapperCaps(bufs, id, null);
  ok(c.frameFile === true, 'verdict comes from the wrapper sidecar alone (a caps-less server meta beside it changes nothing)');
  // wiring pins: the gate calls the sidecar reader, caches only TRUE, refuses with evidence
  // THE typing path moved out of the ws case into src/server/user-input.js
  // (design-user-inbox-reply D1.1: ONE sender shared with the For-you reply
  // route) — the gate lives there now, verbatim; the ws case is a thin caller.
  const ws = fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8');
  ok(verdictOf(/sendUserInput\(data\.sessionId, data\.text/.test(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'))), 'the ws chat-input case sends through THE sender (the gate below is the only one)');
  ok(verdictOf(ws.includes('wrapperCaps(BUFFERS_DIR, sessionId, session.socketPath)')), 'chat-input gate reads capability through wrapperCaps (sidecar + collision-aware resolver)');
  ok(!/readSessionMeta\([^)]*\)\?\.caps/.test(ws), 'NEGATIVE: the gate no longer consults data/session-meta for caps (the 2.361.1 wrong-file read)');
  ok(gateOf(/session\._wrapperFrameFile !== true\)/.test(ws)) && verdictOf(/if \(session\._wrapperFrameFile === true\) \{/.test(ws)), 'only a POSITIVE verdict is cached; pointer line only to capability-advertising wrappers');
  ok(gateOf(/1024 \* 1024\)/.test(ws)) && gateOf(ws.includes('it was NOT sent')) && gateOf(ws.includes('Terminate + Resume')) && verdictOf(ws.includes('wait a moment')), 'oversized + incapable → VISIBLE refusal with the evidenced reason (old wrapper vs still-starting)');
  ok(verdictOf(ws.includes('chat-input REFUSED')), 'every refusal leaves a server-side journal line (the 2.364.1 forensics gap: nothing in the journal)');
  const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(gateOf(sv.includes("'chat-frames'")) && verdictOf(sv.includes('48 * 3600 * 1000')), 'orphaned chat-frames swept age-based (old wrappers never unlink)');
  // lane human-cli r4 → r5: a wrapper killed past its exit handler leaves <id>.receipts — THE ONE LIST of a wrapper's files
  // (src/server/wrapper-files.js WRAPPER_FILE_KINDS) is what the age sweep's pattern AND every end path read (r4 hand-added
  // .receipts to two end paths and missed boot-restore's retireDuplicate)
  const wfSrc = fs.readFileSync(path.join(REPO, 'src/server/wrapper-files.js'), 'utf8');
  const WF = require(path.join(REPO, 'src/server/wrapper-files.js'));
  const kinds = WF.WRAPPER_FILE_KINDS || [];
  ok(gateOf(kinds.includes('receipts')) && !!WF.AGED_WRAPPER_FILE && gateOf(kinds.every((k) => WF.AGED_WRAPPER_FILE.test(`sess-1-2.${k}`))) && !WF.AGED_WRAPPER_FILE.test('sess-1-2.bufx'),
    `the age sweep's pattern is THE ONE LIST's — every kind matches, <id>.receipts among them (${kinds.join(', ') || 'no list'} · ${WF.AGED_WRAPPER_FILE})`);
  ok(!/\/\^\(\.\+\)\\\.\(buf\|/.test(sv) && !/AGED_WRAPPER_FILE = \//.test(wfSrc), 'no sweep spells a pattern of its own (server.js reads the list\'s; wrapper-files builds it from the list)');
  const endPaths = [['src/ws-handler.js', 'data.sessionId'], ['src/server/session-stdout.js', 'id'], ['src/server/boot-restore.js', 'id']];
  const ownList = endPaths.filter(([f, v]) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8'); return !(t.includes(`removeWrapperFiles(BUFFERS_DIR, ${v});`) || t.includes(`removeWrapperFiles(BUFFERS_DIR, ${v}, { keepBuf: `)) || /\b(unlink|unlinkSync|rm|rmSync)\(path\.join\(BUFFERS_DIR, [\w.]+ \+ '\.(buf|json|receipts|img)'\)/.test(t); }).map(([f]) => f);
  ok(!ownList.length, `every end path removes THE ONE LIST and spells none of its own — the kill (ws-handler endSession), the exit teardown (session-stdout), a duplicate retired at boot (boot-restore retireDuplicate) (off: ${ownList.join(', ') || 'none'})`);
  {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cfg-wf-'));
    for (const k of [...kinds, 'other']) fs.writeFileSync(path.join(d, `sess-9-9.${k}`), '{}\n');
    fs.writeFileSync(path.join(d, 'sess-9-99.buf'), '');
    WF.removeWrapperFiles(d, 'sess-9-9');
    const atOnce = fs.readdirSync(d);
    await until(() => fs.readdirSync(d).length === 2, 2000);
    const later = fs.readdirSync(d).sort().join(', ');
    fs.rmSync(d, { recursive: true, force: true });
    ok(!atOnce.includes('sess-9-9.buf') && !atOnce.includes('sess-9-9.json') && later === 'sess-9-9.other, sess-9-99.buf',
      `removeWrapperFiles takes every kind of THE ONE LIST for that id — the buffer and the sidecar at once (as every end path did), the rest off the loop — and nothing else (left: ${later})`);
  }
  // lane human-cli r5: a PLACEHOLDER uuid is never a record's id — src/message-manager.js recordKey's rule, MIRRORED in the
  // person's CLI (its realUuid + its follower child, which hold no hub module): the three spellings are one
  const mmSrc = fs.readFileSync(path.join(REPO, 'src/message-manager.js'), 'utf8'), cliSrc = fs.readFileSync(path.join(REPO, 'data/bin/vibespace'), 'utf8');
  const rkRe = (/if \(u && !(\/[^/\n]+\/)\.test\(u\)\) return 'u:'/.exec(mmSrc) || [])[1], cliRe = (/const PLACEHOLDER_UUID = (\/[^/\n]+\/);/.exec(cliSrc) || [])[1], childRe = (/&& !(\/[^/\n]+\/)\.test\(o\.uuid\)\) return 'uuid\|'/.exec(cliSrc) || [])[1];
  ok(!!rkRe && rkRe === cliRe && rkRe === childRe, `the placeholder rule is recordKey's, spelled once more in the CLI and once in its follower child — the same (${rkRe} · ${cliRe} · ${childRe})`);
  // ONE receipts grammar across the FOUR chat wrappers: advertised, a torn line nacked, the 250 ms window opened only by an ack asked for
  const four = ['chat-wrapper.js', 'codex-chat-wrapper.js', 'acp-wrapper.js', 'agy-wrapper.js'].map((f) => [f, fs.readFileSync(path.join(REPO, 'data/bin', f), 'utf8')]);
  const offGrammar = four.filter(([, s]) => !(/receipts(: | = )true/.test(s) && s.includes("type: '_stdin_nack'") && s.includes("if (rec.type === '_stdin_ack') lastReceiptAt = Date.now();") && !/^\s*lastReceiptAt = Date\.now\(\);/m.test(s))).map(([f]) => f);
  ok(!offGrammar.length, `the four chat wrappers speak one receipts grammar — caps.receipts, the torn line's _stdin_nack, the window opened only by an asked-for ack (off: ${offGrammar.join(', ') || 'none'})`);
  // CAPABILITY-ONLY GATE (design-harness-plugins §1 P1): the bypass condition is
  // size + local transport; the wrapper's advertised capability decides the
  // rest. A backend-id exclusion is exactly what kept the shredding class open
  // for codex while its wrapper had no _frame_file verb.
  ok(!ws.includes("session.backend !== 'codex'") && !/stdinPayload\.length > 64 \* 1024[^\n]*session\.backend/.test(ws), "NEGATIVE: the chat-input bypass carries no backend-id exclusion (codex is gated by its wrapper's caps like everyone else)");
  ok(verdictOf(/stdinPayload\.length > 64 \* 1024 && !session\.host && \(session\.socketPath \|\| session\.agentdSession\)\) \{/.test(ws)), 'bypass condition = size + local transport only (a local dtach socket, or a local R6 pipe — whose socketPath is null since B-b675); capability decides pointer-vs-raw-vs-refuse');
  // the codex wrapper side of the contract
  const cw = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
  // the caps object GROWS (threadScoped joined it in B-7473) — pin the two the
  // bypass gates on, not the literal object
  ok(gateOf(/caps: \{[^}]*peerMessage: true[^}]*\}/.test(cw)) && verdictOf(/caps: \{[^}]*frameFile: true[^}]*\}/.test(cw)), 'codex-chat-wrapper advertises caps.frameFile (+ peerMessage) in its boot meta');
  ok(verdictOf(/if \(msg\.type === '_frame_file'\) \{ msg = loadFrameFile\(msg\);/.test(cw)), 'codex-chat-wrapper resolves _frame_file pointers on the stdin path (before the ready gate)');
  ok(gateOf(/if \(!msg \|\| typeof msg !== 'object'\) \{ rejectStdinLine\(line\); continue; \}/.test(cw)) && !/const msg = safeJsonParse\(line\);\n\s*if \(!msg\) continue;/.test(cw), 'NEGATIVE: an unparseable stdin line is no longer a silent continue');
  // the ack has a consumer in EVERY stdout consumer module (S5: src/server/stdout/<protocol>.js, one per declared protocol)
  // lane human-cli r2: a torn line's `_stdin_nack` proves the pipe too (and is no record of anyone's) — consumed beside the ack
  const ACK_SRC = "if \\(msg\\.type === '_stdin_ack' \\|\\| msg\\.type === '_stdin_nack'\\) \\{ session\\._stdinAckReceived = true; continue; \\}";
  const perProto = Object.fromEntries(['claude-stream-json', 'codex-events', 'acp-events'].map((m) => [m, (fs.readFileSync(path.join(REPO, `src/server/stdout/${m}.js`), 'utf8').match(new RegExp(ACK_SRC, 'g')) || []).length]));
  ok(perProto['claude-stream-json'] === 1 && perProto['codex-events'] === 1 && perProto['acp-events'] === 1, `each stdout consumer (claude-stream-json / codex-events / acp-events) consumes _stdin_ack (and a torn line's _stdin_nack) exactly once (${JSON.stringify(perProto)})`);
  ok(!new RegExp(ACK_SRC).test(fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8')), 'session-stdout itself parses no records since S5 (registry dispatch only) — the codex wrapper ack lands in stdout/codex-events.js, not a dead emit');
  fs.rmSync(bufs, { recursive: true, force: true }); fs.rmSync(metaDir, { recursive: true, force: true });
}

// ── 5. send-refusal presentation pins (inc-mt2arppw, userW: every refusal
//      flipped the LIVE window into the Resume bar with no reason — the
//      client's error handler read ALL per-session errors as attach failures,
//      and the refusal text rode msg.error which it never read) ──
{
  const ws = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const ui = fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8');
  ok((ws.match(/code: 'input-rejected'/g) || []).length === 1 && gateOf(/r\.code === 'input_rejected' \|\| r\.code === 'too_large'/.test(ws)) && gateOf(/code: 'input_rejected'/.test(ui)) && verdictOf(/code: 'too_large'/.test(ui)), "both chat-input refusals (the sender's input_rejected + too_large) reach the socket as code:input-rejected");
  ok(verdictOf(/code: 'input-rejected',[^\n]*message:/.test(ws.replace(/\n\s*/g, ' '))), 'refusals carry the text in the message field the client reads');
  const cv = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  // The rule is now an EXPLICIT set of scoped codes rather than a single
  // literal (2026-09-06: "any coded error is scoped" would have swallowed
  // 'ended-during-attach', whose session really is gone — test-queue-steer ⑦
  // drives both meanings functionally). Order is asserted INSIDE the handler:
  // position in the file is meaningless for class methods.
  const scopedSet = /const SCOPED_REFUSAL_CODES = new Set\(\[([\s\S]*?)\]\);/.exec(cv)?.[1] || '';
  ok(verdictOf(/'input-rejected'/.test(scopedSet)), 'chat-view renders coded input refusals in-chat (no read-only flip)');
  const errBody = /_onSessionError\(msg\) \{([\s\S]*?)\n  \}/.exec(cv)?.[1] || '';
  ok(!!errBody && errBody.indexOf('isScopedRefusal(msg)') >= 0 && errBody.indexOf('isScopedRefusal(msg)') < errBody.indexOf('_tryViewOnlyRescue'), 'refusal branch runs BEFORE the attach-failure rescue');
  const ir = fs.readFileSync(path.join(REPO, 'src/lib/incident-recorder.js'), 'utf8');
  ok(verdictOf(ir.includes('msg.message || msg.error')), 'incident ring captures error-field texts (the msg:"" forensic gap)');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
