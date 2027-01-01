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
// process's PATH (its children inherit it), so every rescue here reads its own law, never this machine's tools (test-rescue-off-loop-real reads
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
  await until(() => (rcptText().match(/"_stdin_nack"/g) || []).length >= 2 && (wout.match(/"subtype":"informational"/g) || []).length >= 3);
  const nacks = rcptText().split('\n').filter((l) => /"_stdin_nack"/.test(l)).map((l) => JSON.parse(l));
  ok(capLines().length === n0 && nacks.length === 2 && gateOf(nacks.every((x) => x.reason === 'torn' && x.bytes > 0)) && (wout.match(/"_stdin_nack"/g) || []).length === 2,
    `a TORN line — the first half (starts with «{») AND the tail of the other frame (mid-JSON, ends with «}») — is refused with _stdin_nack (stdout + its receipts file), NEVER sent to Claude as a user message (${capLines().length - n0} new child line(s), ${nacks.length} nack(s))`);
  const said = wout.split('\n').filter((l) => /"subtype":"informational"/.test(l)).map((l) => JSON.parse(l.slice(l.indexOf('{')))), warns = said.filter((x) => x.webui_torn === true), lost = said.filter((x) => x.webui_torn !== true);
  const { wrapperWords } = await import(REPO + '/src/lib/notice-words.js'), EN = (k, v) => k.replace(/\{(\w+)\}/g, (x, name) => v?.[name] ?? x);   // (…in the reader's language: test-wrapper-words ⑧)
  ok(lost.length === 1 && lost[0].level === 'warning' && lost[0].webui_says.code === 'frame-lost' && !/xxxx|"type"/.test(lost[0].content) && [...warns, ...lost].every((x) => wrapperWords(x.webui_says, EN) === x.content),
    `the shredded file above is TOLD too (its message is lost, and the wrapper's log alone knew it), and quotes nothing of it: «${lost[0]?.content}»; each of the three goes as a code whose English is the record's own words`, lost);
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
  ok((bufText().match(/"subtype":"informational"/g) || []).length === 3 && !/"_stdin_ack"|"_stdin_nack"/.test(bufText()) && !fs.existsSync(rcptFile),
    'A RECEIPT IS NEVER A REPLAYED RECORD (r3): the buffer the wrapper leaves holds the two torn-line warnings and that of the shredded file (the chat\'s own records) and no _stdin_ack / _stdin_nack; its receipts file is removed when it exits');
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
  // fails mid-way, (5) a CR LF transcript and one with no final newline; each with its RED (a copy cut at a named anchor). 主开发 r10792 P1:
  // the rewrite runs on the rescue's OWN worker (src/transcript-rescue-worker.js `rewrite`) — so the reds cut THE WORKER, driven in place
  // through the rescue's `call` seam (the worker's op on this thread)
  const WSRC = fs.readFileSync(REPO + '/src/transcript-rescue-worker.js', 'utf8'), MR = mutantCopies('rescue-follow', REPO);
  const CJK_RULE = "    if (f.line.length <= 3 * maxLineBytes && line.length <= maxLineBytes) { put(Buffer.concat([f.line, NL])); return; }\n", CLEANUP = "    if (made) { try { fs.unlinkSync(tmp); } catch { } }\n";
  ok(verdictOf(WSRC.split(CJK_RULE).length === 2 && WSRC.split(CLEANUP).length === 2), 'B-54e3 follow control setup: the characters rule and the temp\'s removal on a fault are present ONCE each in src/transcript-rescue-worker.js');
  const inPlace = (m) => async (op, q) => m.runOp(op, q).result;
  const BytesOnly = inPlace(MR.load('src/transcript-rescue-worker.js', anchored(WSRC, CJK_RULE, '', 'bytes-only threshold'), 'bytes-only-threshold'));
  const NoCleanup = inPlace(MR.load('src/transcript-rescue-worker.js', anchored(WSRC, CLEANUP, '', 'temp left on a fault'), 'temp-left-on-fault'));
  const rescueWith = async (call, id, body, opt = {}) => {
    const f = path.join(proj, id + '.jsonl'); fs.writeFileSync(f, body);
    process.env.HOME = home;
    try { return { r: await svc.rescue({ sessionId: id, cwd: '/tmp/x', backend: 'claude' }, { ...(call ? { call } : {}), ...opt }), out: fs.readFileSync(f) }; } finally { process.env.HOME = HOME0; }
  };
  // (1) a record of 400 000 CJK characters (about 1.2 MB: over 1 MiB of bytes, under 1 Mi characters) beside a 3 MB monster
  const cjk = rec('w2', 'w1', '漢'.repeat(400 * 1000)), mon3 = rec('w3', 'w2', 'M'.repeat(3 * 1024 * 1024)), body5 = [rec('w1', null), cjk, mon3].join('\n') + '\n';
  const c5 = await rescueWith(null, '11111111-2222-3333-4444-555555555557', body5), c5r = await rescueWith(BytesOnly, '11111111-2222-3333-4444-555555555558', body5);
  const lines5 = c5.out.toString('utf8').split('\n').filter(Boolean);
  ok(Buffer.byteLength(cjk) > 1024 * 1024 && cjk.length < 1024 * 1024 && c5.r.replaced === 1 && lines5[1] === cjk && JSON.parse(lines5[2]).uuid === 'w3' && /rescued/.test(JSON.parse(lines5[2]).message.content[0].text)
    && c5r.r.replaced === 2 && c5r.out.toString('utf8').split('\n')[1] !== cjk,
    `B-54e3 follow (1): a record of 400 000 CJK characters (${(Buffer.byteLength(cjk) / 1048576).toFixed(2)} MiB of bytes, under 1 Mi characters) is written back byte for byte, as the release did; the 3 MiB monster stubbed as before — RED (the threshold in bytes only, the worker's copy): stubbed too (${c5r.r.replaced})`);
  // (5) CR LF kept byte for byte (readline dropped every CR), and a last line with no newline written whole with its line end
  const crlf = [rec('x1', null), rec('x2', 'x1'), rec('x3', 'x2', 'L'.repeat(2 * 1024 * 1024))].join('\r\n') + '\r\n';
  const c6 = await rescueWith(null, '11111111-2222-3333-4444-555555555559', crlf);
  const l6 = c6.out.toString('utf8').split('\n');
  const noNl = [rec('y1', null), rec('y2', 'y1')].join('\n'), mon7 = rec('y3', 'y2', 'N'.repeat(2 * 1024 * 1024));
  const c7 = await rescueWith(null, '11111111-2222-3333-4444-55555555555a', noNl + '\n' + mon7);
  const l7 = c7.out.toString('utf8');
  ok(c6.r.replaced === 1 && l6[0] === rec('x1', null) + '\r' && l6[1] === rec('x2', 'x1') + '\r' && /rescued/.test(l6[2]) && c7.r.replaced === 1 && c7.r.lines === 3 && l7.startsWith(noNl + '\n') && l7.endsWith('\n') && /rescued/.test(l7.split('\n')[2]),
    'B-54e3 follow (5): a CR LF transcript keeps every CR of the lines it writes back (byte for byte; the release\'s readline dropped them); a last record with no newline is read whole and ended by the file\'s end');
  // (4) a read that fails mid-way (EIO, the worker's own seam: past its first piece) — and r9801's write the disk refuses (ENOSPC): each said
  // by its own side, its temp removed, the transcript as it was, the backup kept
  const faulting = async (call, id, fault) => {
    const f = path.join(proj, id + '.jsonl'), body = [rec('z1', null), rec('z2', 'z1', 'Z'.repeat(2 * 1024 * 1024))].join('\n') + '\n';
    fs.writeFileSync(f, body);
    process.env.HOME = home;
    let err = null;
    try { await svc.rescue({ sessionId: id, cwd: '/tmp/x', backend: 'claude' }, { ...(call ? { call } : {}), fault }); } catch (e) { err = e; } finally { process.env.HOME = HOME0; }
    return { err, tmpLeft: fs.readdirSync(proj).some((n) => n.startsWith(id + '.jsonl.rescue-tmp')), same: fs.readFileSync(f, 'utf8') === body };
  };
  const READ_EIO = { side: 'read', at: 64 * 1024, code: 'EIO' }, WRITE_ENOSPC = { side: 'write', at: 100, code: 'ENOSPC' };   // past its first line (the whole rewrite here is ~550 bytes)
  const t8 = await faulting(null, '11111111-2222-3333-4444-55555555555b', READ_EIO), t8r = await faulting(NoCleanup, '11111111-2222-3333-4444-55555555555c', READ_EIO);
  ok(!!t8.err && /the transcript could not be read to its end \(EIO/.test(String(t8.err.message)) && !t8.tmpLeft && t8.same && !!t8r.err && t8r.tmpLeft,
    `B-54e3 follow (4): a read that fails mid-way is said (${t8.err && t8.err.code}), leaves no temp and the transcript as it was — RED (no removal, the worker's copy): the temp stays (${t8r.tmpLeft})`);
  // 主开发 r9799 / r9801 / r9884 — the temp writer's and the reader's errors. Since 主开发 r10792 P1 the rescue opens NO stream of the hub's
  // process on the transcript: its rewrite is the rescue worker's blocking calls, so no fault of it can reach the hub's uncaughtException
  // exit. The stall legs that formed that scene in a child (r9801's held write, r9884's read in flight) retire with the streams they
  // stalled. What stays is what the person is told: a write the disk refuses is said as a WRITE fault, the temp removed, the transcript as it was
  const t9 = await faulting(null, '11111111-2222-3333-4444-55555555555d', WRITE_ENOSPC);
  const TSB = fs.readFileSync(REPO + '/src/transcript-service.js', 'utf8'), rescueBody = TSB.slice(TSB.indexOf('  async function rescue(ref'), TSB.indexOf('  /** lane chat-attachments-persist (the cut)'));
  ok(!!t9.err && /the rewritten transcript could not be written \(ENOSPC/.test(t9.err.message) && /nothing was replaced, the transcript is as it was/.test(t9.err.message) && !t9.tmpLeft && t9.same && rescueBody.length > 2000 && !/create(Read|Write)Stream\(/.test(rescueBody),
    'r9801 / r9884 after r10792 P1: the rescue opens no stream of the hub\'s process on the transcript (none in its body); a write the disk refuses is said as a WRITE fault, the temp removed, the transcript as it was', t9.err && t9.err.message);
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
  const ownList = endPaths.filter(([f, v]) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8'); return !(t.includes(`removeWrapperFiles(BUFFERS_DIR, ${v});`) || t.includes(`removeWrapperFiles(BUFFERS_DIR, ${v}, { keepBuf: `) || t.includes(`removeWrapperFiles(BUFFERS_DIR, ${v}, { of: session });`)) || /\b(unlink|unlinkSync|rm|rmSync)\(path\.join\(BUFFERS_DIR, [\w.]+ \+ '\.(buf|json|receipts|img)'\)/.test(t); }).map(([f]) => f);
  ok(!ownList.length, `every end path removes THE ONE LIST and spells none of its own — the kill (ws-handler endSession), the exit teardown (session-stdout), a duplicate retired at boot (boot-restore retireDuplicate) (off: ${ownList.join(', ') || 'none'})`);
  {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cfg-wf-'));
    for (const k of [...kinds, 'other']) fs.writeFileSync(path.join(d, `sess-9-9.${k}`), '{}\n');
    fs.writeFileSync(path.join(d, 'sess-9-99.buf'), '');
    await WF.removeWrapperFiles(d, 'sess-9-9');
    const later = fs.readdirSync(d).sort().join(', ');
    fs.rmSync(d, { recursive: true, force: true });
    ok(later === 'sess-9-9.other, sess-9-99.buf',
      `removeWrapperFiles takes every kind of THE ONE LIST for that id, off the loop, and answers when they are gone — and nothing else (left: ${later})`);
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
  const ACK_SRC = "if \\(msg\\.type === '_stdin_ack' \\|\\| msg\\.type === '_stdin_nack'\\) \\{ acked\\(session, msg\\); continue; \\}";
  const perProto = Object.fromEntries(['claude-stream-json', 'codex-events', 'acp-events'].map((m) => [m, (fs.readFileSync(path.join(REPO, `src/server/stdout/${m}.js`), 'utf8').match(new RegExp(ACK_SRC, 'g')) || []).length]));
  ok(perProto['claude-stream-json'] === 1 && perProto['codex-events'] === 1 && perProto['acp-events'] === 1, `each stdout consumer (claude-stream-json / codex-events / acp-events) consumes _stdin_ack (and a torn line's _stdin_nack) exactly once (${JSON.stringify(perProto)})`);
  ok(verdictOf(/\nfunction acked\(session, msg\) \{\n  session\._stdinAckReceived = true;\n/.test(fs.readFileSync(path.join(REPO, 'src/server/input-road.js'), 'utf8'))), 'the one function the three hand it to sets the detector\'s fact first, for an ack and for a torn line\'s nack alike (src/server/input-road.js)');
  ok(!new RegExp(ACK_SRC).test(fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8')), 'session-stdout itself parses no records since S5 (registry dispatch only) — the codex wrapper ack lands in stdout/codex-events.js, not a dead emit');
  fs.rmSync(bufs, { recursive: true, force: true }); fs.rmSync(metaDir, { recursive: true, force: true });
}

// ── 4b. THE LANDING (B-574d «big message», lane bl-accounts): a frame over 64 KB has its file written OFF the hub's loop, BEFORE its send.
//      The REAL sender (src/server/user-input.js), the REAL claude adapter, a real folder — the disk's answer alone is the suite's: each
//      frame file's write waits for the leg's word (HOLD), fails (FAIL) or runs. Every law has its red: the same scene over a copy with
//      that rule cut. ⑧ drives it through the REAL page socket (src/ws-handler.js) ──
{
  const LD = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-landing-')), LB = path.join(LD, 'buffers'), LF = path.join(LD, 'frames');
  fs.mkdirSync(LB);
  const { ClaudeCodeAdapter } = require(REPO + '/src/adapters/claude-code.js');
  const ad = new ClaudeCodeAdapter({ buffersDir: LB });
  const UI_REL = 'src/server/user-input.js', UI = fs.readFileSync(path.join(REPO, UI_REL), 'utf8'), M = mutantCopies('frame-landing', REPO);
  const LIVE = require(path.join(REPO, UI_REL)), cut = (from, to, label) => M.load(UI_REL, anchored(UI, from, to, label), label.replace(/\W+/g, '-'));
  const wf0 = fs.promises.writeFile, sync0 = { writeFileSync: fs.writeFileSync, mkdirSync: fs.mkdirSync, appendFileSync: fs.appendFileSync };
  let mode = 'run', held = [], syncIn = 0;
  const inLF = (f) => String(f).startsWith(LF);
  fs.promises.writeFile = (f, ...a) => {
    if (!inLF(f) || mode === 'run') return wf0.call(fs.promises, f, ...a);
    if (mode === 'fail') return wf0.call(fs.promises, f, 'half a fr').then(() => { throw Object.assign(new Error('no space left'), { code: 'ENOSPC' }); });
    return new Promise((res, rej) => { held.push({ n: Number(/-(\d+)\.json$/.exec(String(f))[1]), go: () => wf0.call(fs.promises, f, ...a).then(res, rej) }); });
  };
  for (const k of Object.keys(sync0)) fs[k] = (f, ...a) => { if (inLF(f)) syncIn++; return sync0[k].call(fs, f, ...a); };
  const letGo = async () => { mode = 'run'; const h = held; held = []; await Promise.all(h.map((x) => x.go())); };
  const files = () => { try { return fs.readdirSync(LF); } catch { return []; } };
  const turns = async (n = 4) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  const asked = async (n) => { const end = Date.now() + 2000; while (held.length < n && syncIn === 0 && Date.now() < end) await new Promise((r) => setImmediate(r)); await turns(); };   // the n writes stand at the disk's door
  let seq = 0;
  const scene = (Mod, more = {}) => {
    const id = `sess-9-${++seq}`, lines = [], says = [];
    fs.writeFileSync(path.join(LB, id + '.json'), JSON.stringify({ pid: 4243, startedAt: 1787308555500, mode: 'chat', caps: { frameFile: true } }));
    const session = { pty: { write: (t) => lines.push(String(t)) }, mode: 'chat', backend: 'claude', buffer: '', agentdSession: true, clients: new Map(), name: 'landing' };
    const send = Mod.createUserInputSender({ activeSessions: new Map([[id, session]]), adapterRegistry: { get: () => ad }, BUFFERS_DIR: LB, broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (s, l) => lines.push(l), log: (...a) => says.push(a.join(' ')), framesDir: LF, ...more }).send;
    // a door as the three are: ask the landing, wait for it when there is one, send in that very step
    const door = (text, msgId) => { const l = send.landing(id, text, { msgId }), go = () => send(id, text, { msgId, origin: 'ws' }); return { waited: !!l, r: l ? l.then(go) : go() }; };
    return { id, session, lines, says, send, door };
  };
  const kindOf = (l) => { let j = null; try { j = JSON.parse(l); } catch { return 'unreadable'; } return j.type === '_frame_file' ? 'file:' + JSON.parse(fs.readFileSync(j.path, 'utf8')).webui_msg_id : 'line:' + j.webui_msg_id; };
  const BIG = 'x'.repeat(200 * 1024), HUGE = 'y'.repeat(1200 * 1024);
  try {
    // ① a small message with none before it: no wait, the same step, no file
    { const S = scene(LIVE), d = S.door('hello', 'm-small');
      ok(d.waited === false && d.r.ok === true && S.lines.length === 1 && kindOf(S.lines[0]) === 'line:m-small' && files().length === 0, '4b ① a small message with none before it waits for nothing: sent in the same step, no file', JSON.stringify({ waited: d.waited, n: S.lines.length })); }
    // ② a big one: nothing says it went before it went; its file is the very frame; nothing of it is written on the loop
    const two = async (Mod) => {
      const S = scene(Mod); mode = 'hold'; syncIn = 0;
      const d = S.door(BIG, 'm-big'); await asked(1);
      const before = { lines: S.lines.length, streaming: S.session._isStreaming === true, held: held.length };
      await letGo(); const r = await d.r, p = S.lines.length === 1 ? JSON.parse(S.lines[0]).path : null;
      const same = !!p && fs.existsSync(p) && fs.readFileSync(p, 'utf8') === ad.formatChatInput(BIG, 'm-big', {}).stdinPayload;
      if (p) fs.rmSync(p, { force: true });
      return { waited: d.waited, before, ok: r.ok, id: r.msgId, same, syncIn };
    };
    const b = await two(LIVE);
    ok(b.waited === true && b.before.lines === 0 && b.before.streaming === false && b.before.held === 1 && b.ok === true && b.id === 'm-big' && b.same === true && b.syncIn === 0,
      '4b ② a 200 KB message: while its file is being written nothing was typed and nothing says a turn runs; then one pointer line, its file the very frame the send writes; no synchronous call on the folder', JSON.stringify(b));
    const bR = await two(cut('      await fs.promises.writeFile(file, T.made.stdinPayload);', '      fs.writeFileSync(file, T.made.stdinPayload);', 'the file on the loop'));
    ok(bR.syncIn > 0 && bR.before.held === 0, 'RED (the file written on the loop): the synchronous call is counted', JSON.stringify({ syncIn: bR.syncIn }));
    // ③ order: a big one, a small one, a big one — asked in one step, the first one's file the last to stand
    const three = async (Mod) => {
      const S = scene(Mod); mode = 'hold'; syncIn = 0;
      const a = S.door(BIG, 'm-1'), c = S.door('and then', 'm-2'), e = S.door(BIG + 'z', 'm-3');
      await asked(2); const early = S.lines.length;
      const [h1, h3] = held.sort((p, q) => p.n - q.n); held = []; mode = 'run';
      await h3.go(); await turns();
      const third = S.lines.length; await h1.go();
      const rs = await Promise.all([a.r, c.r, e.r]); const order = S.lines.map(kindOf);
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      return { early, third, order: order.join(' '), oks: rs.every((r) => r.ok === true) };
    };
    const c3 = await three(LIVE);
    ok(c3.early === 0 && c3.third === 0 && c3.oks && c3.order === 'file:m-1 line:m-2 file:m-3', '4b ③ ORDER: a small message and a second big one wait behind the first, though the second one\'s file stood earlier — the three go in the order they came', JSON.stringify(c3));
    const c3R = await three(cut('    if (!made && !line && !out) return null;', '    if (!made && !out) return null;', 'a small one waits for nothing'));
    ok(c3R.early === 1 && c3R.order.startsWith('line:m-2'), 'RED (a small message waits for nothing): it passes the one sent before it', JSON.stringify(c3R));
    // ④ a Stop while the file is being written: at once, and nothing it met goes after it
    const four = async (Mod) => {
      const S = scene(Mod); mode = 'hold';
      const a = S.door(BIG, 'm-1'), c = S.door('and then', 'm-2'); await asked(1);
      const n = S.send.stopAsked(S.id), rs = await Promise.all([a.r, c.r]), typed = S.lines.length;   // the disk has not answered yet
      const after = S.door('a new thought', 'm-3');
      await turns(); const next = after.waited ? await after.r : after.r;
      await letGo(); await until(() => files().length === 0, 2000);
      return { n, codes: rs.map((r) => r.code || 'sent').join(' '), said: rs.every((r) => !!r.i18n && r.i18n.key === 'This was stopped before it went out.'), typed, next: next.ok === true, left: files().length };
    };
    const s4 = await four(LIVE);
    ok(s4.n === 2 && s4.codes === 'stopped_first stopped_first' && s4.said && s4.typed === 0 && s4.next && s4.left === 0, '4b ④ A STOP pressed while the file is being written waits for no disk: the big message and the one behind it are not sent, each said by name; a message after the Stop goes; the late file is removed', JSON.stringify(s4));
    const s4R = await four(cut("    if (T && T.stopped) return { ok: false, code: 'stopped_first'", "    if (false) return { ok: false, code: 'stopped_first'", 'the Stop not heeded'));
    ok(s4R.typed === 2, 'RED (the Stop not heeded): both are typed after it — a turn begins that the person stopped', JSON.stringify({ typed: s4R.typed, codes: s4R.codes }));
    // ⑤ a disk that does not take it: up to 1 MB the direct road as before, past it refused by name — never the road that breaks a frame
    const five = async (Mod) => {
      const S = scene(Mod); mode = 'fail';
      const a = await S.door(BIG, 'm-1').r, h = await S.door(HUGE, 'm-2').r; mode = 'run';
      await until(() => files().length === 0, 2000);
      return { a: a.ok, line: S.lines.length ? kindOf(S.lines[0]) : null, typed: S.lines.length, h: h.code || 'sent', words: !!(h.i18n && h.i18n.key), says: S.says.filter((x) => x.includes('ENOSPC')).length, left: files().length };
    };
    const d5 = await five(LIVE);
    ok(d5.a === true && d5.line === 'line:m-1' && d5.typed === 1 && d5.h === 'not_stored' && d5.words && d5.says === 2 && d5.left === 0, '4b ⑤ A FULL DISK: a 200 KB message takes the direct road, whole; a 1.2 MB one is refused by name with its words; both named in the journal by the code; the half files removed', JSON.stringify(d5));
    const d5R = await five(cut("          if (stdinPayload.length > 1024 * 1024) {\n            log(`[${sessionId}] chat-input REFUSED (${kb}KB", "          if (false) {\n            log(`[${sessionId}] chat-input REFUSED (${kb}KB", 'a big one on the direct road'));
    ok(d5R.typed === 2 && d5R.h === 'sent', 'RED (no refusal past 1 MB, the release\'s fallback): 1.2 MB go down the road that breaks a frame', JSON.stringify({ typed: d5R.typed, h: d5R.h }));
    // ⑥ a disk that does not answer: bounded, and the file it writes at last is removed
    { const S = scene(LIVE, { landBoundMs: 40 }); mode = 'hold';
      const t0 = Date.now(), r = await S.door(HUGE, 'm-late').r, ms = Date.now() - t0;
      await letGo(); await until(() => files().length === 0, 2000);
      ok(r.code === 'not_stored' && S.lines.length === 0 && ms >= 35 && files().length === 0, '4b ⑥ A DISK THAT DOES NOT ANSWER is waited for up to the bound (40 ms here, 10 s in the hub), then the message is refused by name; the file it writes at last is removed', JSON.stringify({ code: r.code, ms, left: files().length })); }
    // ⑦ the conversation begins to move to another account meanwhile: every question is asked again at the send, and the file goes
    const seven = async (Mod) => {
      const S = scene(Mod); mode = 'hold';
      const a = S.door(BIG, 'm-1'); await asked(1); S.session._moveHold = { to: 'x', at: 1 };
      await letGo(); const r = await a.r; await turns(); await until(() => files().length === 0, 300);
      const left = files().length; for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      return { code: r.code, typed: S.lines.length, left };
    };
    const g7 = await seven(LIVE);
    ok(g7.code === 'conversation_moving' && g7.typed === 0 && g7.left === 0, '4b ⑦ MOVED MEANWHILE: a hold set while the file was being written refuses the message at its send, by name; nothing typed, its file removed', JSON.stringify(g7));
    const g7R = await seven(cut('      if (T.file && !T.sent) dropFrame(T.file);', '      // (left)', 'the unread file left'));
    ok(g7R.left === 1, 'RED (the unread file left): it stays in the folder', JSON.stringify(g7R));
    // ⑧ the page's socket: what the page sends in one packet keeps its order, a Stop acts at once, a small one alone is typed before the
    //    handler returns
    const WS_REL = 'src/ws-handler.js', WS_SRC = fs.readFileSync(path.join(REPO, WS_REL), 'utf8');
    const page = (WSH, wrap = (send) => send, Mod = LIVE, more = {}) => {
      const S = scene(Mod, more), sessions = new Map([[S.id, S.session]]);
      const ctx = new Proxy({ activeSessions: sessions, WS_OPEN: 1, adapterRegistry: { get: () => ad }, BUFFERS_DIR: LB, SOCKETS_DIR: LD, fs, path, os, telemetry: { record() { } }, sendUserInput: wrap(S.send),
        serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { },
        readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } },
        { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
      const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
      WSH.registerWsHandler(wss, ctx);
      const join = () => {   // one more page of the same conversation, on a socket of its own
        const h = {}, mine = [], sock = { readyState: 1, bufferedAmount: 0, send: (t) => mine.push(JSON.parse(t)), on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
        wss.clients.add(sock); on.connection(sock); S.session.clients.set(sock, {});
        return { sock, frames: mine, say: (m) => h.message(JSON.stringify({ sessionId: S.id, ...m })), close: () => { sock.readyState = 3; S.session.clients.delete(sock); h.close(); } };
      };
      return { ...S, sessions, join, ...join() };
    };
    const eight = async (WSH) => {
      const P = page(WSH); mode = 'run'; const alone = P.say({ type: 'chat-input', text: 'one', msgId: 'p-0' }), atOnce = P.lines.length; await alone;
      mode = 'hold'; const x = P.say({ type: 'chat-input', text: BIG, msgId: 'p-1' }), y = P.say({ type: 'chat-input', text: 'two', msgId: 'p-2' });
      await asked(1); await letGo(); await Promise.all([x, y]); const order = P.lines.slice(1).map(kindOf).join(' ');
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      const Q = page(WSH); mode = 'hold'; const z = Q.say({ type: 'chat-input', text: BIG, msgId: 'q-1' }); await asked(1);
      const stop = Q.say({ type: 'interrupt' }); const typed = Q.lines.slice(); await Promise.all([z, stop]);
      const back = Q.frames.filter((f) => f.type === 'error' && f.msgId === 'q-1').map((f) => `${f.code}/${f.reason}/${f.scope}`).join(' ');
      await letGo(); await until(() => files().length === 0, 2000);
      return { atOnce, order, stopTyped: typed.length === 1 && typed[0].includes('interrupt'), after: Q.lines.length, back };
    };
    const w8 = await eight(require(path.join(REPO, WS_REL)));
    ok(w8.atOnce === 1 && w8.order === 'file:p-1 line:p-2' && w8.stopTyped && w8.after === 1 && w8.back === 'send-refused/stopped_first/action', '4b ⑧ THE PAGE\'S SOCKET: a small message alone is typed in the handler\'s own step; a big one and the next, sent in one packet, keep their order; a Stop meanwhile is written at once, and the message comes back by its id with the reason', JSON.stringify(w8));
    const w8R = await eight(M.load(WS_REL, anchored(WS_SRC, '          await landing;\n', '', 'the wait cut'), 'no-wait'));
    ok(w8R.order !== 'file:p-1 line:p-2' && w8R.after > 1, 'RED (the socket does not wait for the landing): the big one goes down the direct road at once, and the Stop has nothing left to hold', JSON.stringify({ order: w8R.order.slice(0, 60), after: w8R.after }));
    // ⑨ (主开发 r15279 (3)) two pages in one conversation stand in ONE line; each is told that the hub holds its message; a page closed
    //    meanwhile changes nothing, its message goes; what became of a held message reaches the conversation's other sockets by its id
    const SBR = require(path.join(REPO, 'src/server/session-broadcast.js')), T9 = Date.now(), ID9 = (n) => `${T9}-${n}`, name9 = (s) => s.split(`${T9}-`).join('');
    const waits9 = (q) => q.frames.filter((f) => f.type === 'send-wait').map((f) => `${name9(f.msgId)}:${f.waits}`).join(' ');
    const nine = async (WSH) => {
      const P = page(WSH), B = P.join(); mode = 'hold'; syncIn = 0;
      const x = P.say({ type: 'chat-input', text: BIG, msgId: ID9('a') }), y = B.say({ type: 'chat-input', text: 'from the other page', msgId: ID9('b') });
      await asked(1); const during = { a: waits9(P), b: waits9(B), typed: P.lines.length, its: SBR.takenAnswerOf(P.session, [ID9('a'), ID9('b'), ID9('zz')]).taken.map(name9).join() };
      P.close(); await letGo(); await Promise.all([x, y]); const order = name9(P.lines.map(kindOf).join(' '));
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      const Q = page(WSH), N = Q.join(); mode = 'hold'; const z = Q.say({ type: 'chat-input', text: BIG, msgId: ID9('c') }); await asked(1);
      Q.close(); const stop = N.say({ type: 'interrupt' }); await Promise.all([z, stop]);
      const back = N.frames.filter((f) => f.type === 'error' && f.msgId === ID9('c')).map((f) => `${f.code}/${f.reason}/${f.scope}`).join(' '), its = SBR.takenAnswerOf(Q.session, [ID9('c')]).taken.length;
      await letGo(); await until(() => files().length === 0, 2000);
      return { during, order, a: waits9(P), b: waits9(B), back, its };
    };
    const n9 = await nine(require(path.join(REPO, WS_REL)));
    ok(n9.during.typed === 0 && n9.order === 'file:a line:b', '4b ⑨ TWO PAGES, ONE LINE: a small message from another page waits behind the big one of the first; the first page CLOSED while its file was being written — its message goes, and before the other\'s', JSON.stringify(n9));
    ok(n9.during.a === 'a:true' && n9.during.b === 'b:true' && n9.during.its === 'a,b' && n9.a === 'a:true' && n9.b === 'b:true a:false b:false', '4b ⑨ each page is told that the hub HOLDS its message, and a page that comes back is answered that the hub has it; the end of each wait is told to the conversation\'s open sockets', JSON.stringify(n9));
    ok(n9.back === 'send-refused/stopped_first/action' && n9.its === 0, '4b ⑨ a held message refused after its page\'s socket closed (a Stop from another page): the refusal reaches the open one by the message\'s id, and the hub no longer says that it has it', JSON.stringify({ back: n9.back, its: n9.its }));
    const ENDS = 'if (held) sendHeldEnds(held, ws, data.sessionId, data.msgId, data.answered);';
    const n9R = await nine(M.load(WS_REL, anchored(WS_SRC, ENDS, '', 'the end not told'), 'no-end'));
    ok(n9R.back === '' && n9R.its === 1 && n9R.b === 'b:true', 'RED (the end of a wait told to nobody): the refusal is lost with the closed socket and the hub still says that it has the message', JSON.stringify({ back: n9R.back, its: n9R.its, b: n9R.b }));
    // ⑩ a held message whose send THROWS waits no more: the hub does not go on saying that it holds it. Thrown before the typed door took
    //    it, it is not the hub's (a page that comes back gets its words); thrown after the take, it may have gone — it stays taken
    const ten = async (WSH) => {
      const P = page(WSH, (send) => Object.assign(() => { throw new Error('planted: the send threw'); }, send)); mode = 'hold'; syncIn = 0;
      const x = P.say({ type: 'chat-input', text: BIG, msgId: ID9('t') }); await asked(1);
      const its = () => { const a = SBR.takenAnswerOf(P.session, [ID9('t')]); return `taken ${a.taken.length} waiting ${a.waiting.length}`; }, during = its();
      await letGo(); await x; await until(() => files().length === 0, 2000);
      return { during, after: its(), typed: P.lines.length, told: waits9(P), left: files().length };
    };
    const n10 = await ten(require(path.join(REPO, WS_REL)));
    const kept10 = (() => { const s = {}, sock = { readyState: 1, send() { } }, id = ID9('k'); SBR.sendHeld(s, sock, 'x', id); SBR.noteTaken(s, id, performance.now() + 5); SBR.sendHeldEnds(s, sock, 'x', id, null); const a = SBR.takenAnswerOf(s, [id]); return `taken ${a.taken.length} waiting ${a.waiting.length}`; })();
    ok(n10.during === 'taken 1 waiting 1' && n10.after === 'taken 0 waiting 0' && n10.typed === 0 && n10.told === 't:true' && n10.left === 0 && kept10 === 'taken 1 waiting 0', '4b ⑩ A SEND THAT THROWS: while its file is written the hub says it took the message and holds it; after the throw, neither — its page keeps the words; thrown after the take, it stays taken and waits no more', JSON.stringify({ n10, kept10 }));
    const n10R = await ten(M.load(WS_REL, anchored(WS_SRC, `        try { await handleMessage(data, nth); }\n        finally { ${ENDS} }`, `        await handleMessage(data, nth);\n        ${ENDS}`, 'no word after a throw'), 'no-finally'));   // stale-pins: kept — a red copy's older form
    ok(n10R.after === 'taken 1 waiting 1', 'RED (no word after a throw): the hub says for as long as it runs that it holds a message that is gone', JSON.stringify(n10R));
    // ⑪ (round 438) A CONVERSATION NOT YET RECONNECTED AFTER A HUB'S START is connected at its first use — the landing asks for that before it
    //    weighs, as the send does, or its first big message would take the direct road
    const eleven = async (Mod) => {
      const S = scene(Mod), pty = S.session.pty; let asks = 0; mode = 'run'; syncIn = 0;
      S.session.pty = null; S.session._attachPending = () => { asks++; S.session._attachPending = null; S.session.pty = pty; };
      const d = S.door(BIG, 'm-r'), r = await d.r, line = S.lines.map(kindOf).join(' ');
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      return { waited: d.waited, ok: r.ok, asks, line };
    };
    const e11 = await eleven(LIVE);
    ok(JSON.stringify(e11) === JSON.stringify({ waited: true, ok: true, asks: 1, line: 'file:m-r' }), '4b ⑪ A CONVERSATION NOT YET RECONNECTED after a hub\'s start: a 200 KB message connects it, once, and goes by its file', JSON.stringify(e11));
    const e11R = await eleven(cut('    if (!session.pty) session._attachPending?.();   // B-cd4b: its first use, as at send()\n', '', 'weighed without a connection'));
    ok(e11R.waited === false && e11R.line === 'line:m-r', 'RED (weighed without a connection): nothing is stored, 200 KB go down the direct road in one line', JSON.stringify(e11R));
    // ⑫ (round 438) «SEND AGAIN» on a message over 64 KB, by the page's socket: its one answer comes once the file stands and the send ran
    const twelve = async (WSH) => {
      const P = page(WSH); mode = 'hold'; syncIn = 0; P.sock._personPage = true; P.session._undeliveredActs = true;
      P.session._normalizer = { undeliveredOf: (id) => (id === 'u-1' ? { state: 'undelivered', words: BIG, pictures: 0, acts: 0 } : null) };
      const said = () => P.frames.filter((f) => f.type === 'undelivered-resend-result').map((f) => `${f.msgId} ${f.reqId} ${f.ok}`).join();
      const x = P.say({ type: 'undelivered-resend', msgId: 'u-1', reqId: 4 }); await asked(1);
      const during = { said: said(), typed: P.lines.length };
      await letGo(); await x; await until(() => P.lines.length === 1, 2000);
      const file = P.lines[0] ? JSON.parse(P.lines[0]).path : null, of = file ? JSON.parse(fs.readFileSync(file, 'utf8')).webui_resend_of : null;
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      return { during, said: said(), of };
    };
    const t12 = await twelve(require(path.join(REPO, WS_REL)));
    ok(JSON.stringify(t12) === JSON.stringify({ during: { said: '', typed: 0 }, said: 'u-1 4 true', of: 'u-1' }), '4b ⑫ «SEND AGAIN» on a 200 KB message: while its file is being written nothing is typed and nothing answered; then it goes by its file, naming the old message, and the page hears yes', JSON.stringify(t12));
    const t12R = await twelve(M.load(WS_REL, anchored(WS_SRC, 'await D.resend(', 'D.resend(', 'the answer not awaited'), 'resend-not-awaited'));
    ok(t12R.said === 'u-1 4 undefined' && t12R.of === 'u-1', 'RED (the answer not awaited): the page is answered at once with neither yes nor no, and the message goes all the same', JSON.stringify(t12R));
    // ⑬ (row B-b79a) what is PICKED behind a message that still lands goes to the program behind it; a mode known to be narrower waits for nothing, and
    //    one that still waits is not sent after it
    const nameOf = (l) => { const j = JSON.parse(l), r = j.request || {}; return { set_permission_mode: r.mode, set_model: r.model, apply_flag_settings: 'effort', interrupt: 'stop' }[r.subtype] || kindOf(l); };
    const thirteen = async (WSH, Mod, stands, ...says) => {
      const P = page(WSH, undefined, Mod), lines = () => P.lines.map(nameOf).join(' '); P.session._permissionMode = stands; mode = 'hold'; syncIn = 0;
      const all = [P.say({ type: 'chat-input', text: BIG, msgId: 'k-1' })]; await asked(1);
      for (const m of says) all.push(typeof m === 'function' ? m(P) : P.say(m));
      const during = lines(); await turns(); await letGo(); await Promise.all(all); const then = lines(); await until(() => files().length === (then.includes('file:') ? 1 : 0), 2000);
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true });
      return `${during} | ${then}`;
    };
    const WS13 = require(path.join(REPO, WS_REL)), to = (m) => ({ type: 'set-permission-mode', mode: m }), picks13 = [to('acceptEdits'), { type: 'set-model', model: 'claude-opus-4-6' }, { type: 'set-effort', effort: 'high' }, { type: 'chat-input', text: 'two', msgId: 'k-2' }];
    const p13 = await thirteen(WS13, LIVE, 'default', ...picks13), known13 = await thirteen(WS13, LIVE, 'default', to('new-one')), stop13 = await thirteen(WS13, LIVE, 'default', to('acceptEdits'), { type: 'interrupt' });
    ok(p13 === ' | file:k-1 acceptEdits claude-opus-4-6 effort line:k-2' && known13 === ' | file:k-1 new-one', '4b ⑬ WHAT IS PICKED BEHIND IT: a mode, a model and an effort, and a message after them, go in the order they came; so does a mode whose order is not known', JSON.stringify({ p13, known13 }));
    ok(stop13 === 'stop | stop acceptEdits', '4b ⑬ a Stop meanwhile: the message is not sent, what was picked behind it stands', JSON.stringify(stop13));
    const p13R = await thirteen(M.load(WS_REL, anchored(WS_SRC, '(!(await pick) || ', '(', 'a pick waits for nothing'), 'pick-at-once'), LIVE, 'default', ...picks13);
    ok(p13R === 'acceptEdits claude-opus-4-6 effort | acceptEdits claude-opus-4-6 effort file:k-1 line:k-2', 'RED (a pick waits for nothing): the message runs in a mode, a model and an effort that were picked after it', JSON.stringify(p13R));
    const n13 = (Mod) => thirteen(WS13, Mod, 'acceptEdits', to('bypassPermissions'), to('plan')), narrow13 = await n13(LIVE);
    ok(narrow13 === 'plan | plan file:k-1', '4b ⑬ A NARROWER MODE goes at once, in front of the message; the wider one picked before it and still waiting is not sent after it', JSON.stringify(narrow13));
    const n13R = await n13(cut('    if (mode && narrows(session, mode, wait.map((T) => T.mode))) {', '    if (false) {', 'a narrower one waits')), n13S = await n13(cut('      line.q = line.q.filter((T) => !wait.includes(T));\n      for (const T of wait) T.go(false);\n', '', 'the waiting one is sent'));
    ok(n13R === ' | file:k-1 bypassPermissions plan', 'RED (a narrower one waits too): the message runs in the wider mode', JSON.stringify(n13R));
    ok(n13S === 'plan | plan file:k-1 bypassPermissions', 'RED (the waiting one is sent after all): the conversation ends in a mode the person has left', JSON.stringify(n13S));
    // one whose place beside a waiting one nobody knows is no reason to go in front of what was typed under that one
    const u13 = (Mod) => thirteen(WS13, Mod, 'default', to('new-one'), { type: 'chat-input', text: 'two', msgId: 'k-2' }, to('plan')), unknown13 = await u13(LIVE), u13R = await u13(cut('narrows(session, mode, wait.map((T) => T.mode))', 'narrows(session, mode)', 'what waits is not asked'));
    ok(unknown13 === ' | file:k-1 new-one line:k-2 plan' && u13R === 'plan | plan file:k-1 line:k-2', '4b ⑬ a narrower mode picked behind one of an unknown name that still waits: each goes in its place; RED (only what stands is asked): the message between them runs in a mode nobody knows to be narrower than its own', JSON.stringify({ unknown13, u13R }));
    // a switch of the mode that was accepted on a card meanwhile is the later act; a conversation that moves or ends meanwhile takes nothing
    const IR13 = require(path.join(REPO, 'src/server/input-road.js')), card13 = (Mod) => thirteen(WS13, Mod, 'default', to('bypassPermissions'), (P) => IR13.modeSwitched(P.session, IR13.nthAct(), 'acceptEdits')), sw13 = await card13(LIVE), sw13R = await card13(cut('its && undone(session, mode, nth)', 'false', 'the card is not asked'));
    ok(sw13 === ' | file:k-1' && sw13R === ' | file:k-1 bypassPermissions', '4b ⑬ a mode that waits is not sent after a switch the person accepted on a card; RED (not asked): the conversation ends in the older act\'s mode', JSON.stringify({ sw13, sw13R }));
    //    …and one whose card is answered meanwhile and has not gone yet: the pick goes to the program's road with the number it came in with, so that it is the older act there too (test-press-mode-late)
    const PR13 = require(path.join(REPO, 'src/server/press-road.js')), press13 = PR13.pressMode, number13 = async (WSH) => { let card = 0, sent = null; PR13.pressMode = (...a) => { sent = a[5]?.nth ?? null; return press13(...a); }; try { await thirteen(WSH, LIVE, 'default', to('bypassPermissions'), () => { card = IR13.nthAct(); }); } finally { PR13.pressMode = press13; } return sent === null ? 'none' : sent < card ? 'before the card' : 'after it'; };
    const nu13 = await number13(WS13), nu13R = await number13(M.load(WS_REL, anchored(WS_SRC, '{ person: ws._personPage === true, nth });', '{ person: ws._personPage === true });', 'the number stays behind'), 'number-not-handed-on')), nu13L = await number13(M.load(WS_REL, anchored(WS_SRC, 'try { await handleMessage(data, nth); }', `try { await handleMessage(data, nth && require('./server/input-road.js').nthAct()); }`, 'counted as it is sent'), 'counted-as-it-goes'));
    ok(nu13 === 'before the card' && nu13R === 'none' && nu13L === 'after it', '4b ⑬ a pick is counted once, as it comes in; RED (the number is not handed on), RED (counted again as it goes): on the road to the program it is the later act', JSON.stringify({ nu13, nu13R, nu13L }));
    const left13 = async (WSH, then) => {
      const P = page(WSH); P.session._permissionMode = 'default'; mode = 'hold'; syncIn = 0; const all = [P.say({ type: 'chat-input', text: BIG, msgId: 'k-1' })]; await asked(1);
      all.push(P.say(picks13[0]), P.say(picks13[1])); then(P); await letGo(); await Promise.all(all); await until(() => files().length === 0, 2000);
      return `${P.lines.map(nameOf).join(' ')} | ${P.frames.filter((f) => f.type === 'error' && f.of).map((f) => `${f.code} ${f.of}`).join(', ')}`;
    };
    const moves13 = (P) => { P.session._moveHold = true; }, away13 = await left13(WS13, moves13), over13 = await left13(WS13, (P) => { P.session._ending = true; P.sessions.delete(P.id); }), ends13 = await left13(WS13, (P) => { P.session._ending = true; }), away13R = await left13(M.load(WS_REL, anchored(WS_SRC, ' || refusedUnread(data) || refusedMoving(data) || refusedOver(data)', '', 'not asked again'), 'pick-not-asked-again'), moves13);
    const ends13R = await left13(M.load(WS_REL, anchored(WS_SRC, 'if (s && !s._ending && !s._endState) return false;', 'if (s) return false;', 'an end under way is not asked'), 'pick-into-an-end'), (P) => { P.session._ending = true; });
    ok(ends13 === ' | conversation-over set-permission-mode, conversation-over set-model' && ends13R !== ends13, '4b ⑬ …and one that is being ended and still stands in the list: the same words; RED (only its place in the list is asked): the picks go to a program that is on its way out', JSON.stringify({ ends13, ends13R }));
    ok(away13 === ' | conversation-moving set-permission-mode, conversation-moving set-model' && over13 === ' | conversation-over set-permission-mode, conversation-over set-model' && away13R === 'acceptEdits claude-opus-4-6 | ', '4b ⑬ the conversation moves, or ends, while they wait: nothing goes to it, and the page is told by name; RED (not asked again): they go to a conversation that is being moved', JSON.stringify({ away13, over13, away13R }));
    // ⑭ (row B-fea9) a /goal typed behind it whose page is gone at its turn: its words are in the store of the boxes, where its page pinned them, or the box has something else by now
    const goal14 = async (WSH, stands, { there = false } = {}) => {
      const box = { v: stands }, P = page(WSH, undefined, LIVE, { unpin: (id, words, { stays = false } = {}) => { const it = box.v === words; if (it && !stays) box.v = ''; return it; } }); mode = 'hold'; syncIn = 0;
      const all = [P.say({ type: 'chat-input', text: BIG, msgId: 'k-1' })]; await asked(1); all.push(P.say({ type: 'set-goal', goal: 'be done', typed: '/goal be done' })); if (!there) P.close(); await letGo(); await Promise.all(all); await until(() => files().length === 1, 2000);
      for (const f of files()) fs.rmSync(path.join(LF, f), { force: true }); return `${P.lines.some((l) => l.includes('"set-goal"')) ? 'set' : 'not set'}, box «${box.v}»`;
    };
    const GOAL14 = '/goal be done', g14 = [await goal14(WS13, GOAL14), await goal14(WS13, 'a draft typed since'), await goal14(WS13, ''), await goal14(WS13, GOAL14, { there: true })];
    const g14R = await goal14(M.load(WS_REL, anchored(WS_SRC, ' && sendUserInput.pinStands?.(data.sessionId, String(data.typed))', '', 'the box is not asked'), 'goal-box-not-asked'), 'a draft typed since');
    ok(JSON.stringify(g14) === JSON.stringify([`not set, box «${GOAL14}»`, 'set, box «a draft typed since»', 'set, box «»', `set, box «${GOAL14}»`]), '4b ⑭ A /goal WHOSE PAGE IS GONE AT ITS TURN: its words stand in the box: it is not set as well; the box holds something else, or nothing: it is set; and as ever where its page is there', JSON.stringify(g14));
    ok(g14R === 'not set, box «a draft typed since»', 'RED (the box is not asked): no goal, no words, and nobody is told', g14R);
    // which of two modes is the narrower is judged in one place, for the hub and for the wrappers (src/waits-as-typed.js, scripts/test-waits-as-typed.mjs); Codex's wrapper reads its table, and the hub the names' order: they are held together here
    const { narrows } = require(path.join(REPO, 'src/server/press-road.js')), { orderOf } = require(path.join(REPO, 'src/mode-args.js')), nar = (backend, a, b) => narrows({ backend, _permissionMode: b }, a), CX = fs.readFileSync(path.join(REPO, 'data/bin/codex-chat-wrapper.js'), 'utf8');
    const fnOf = (name) => { const a = CX.indexOf(`function ${name}(`), z = CX.indexOf('\n}\n', a); if (a < 0 || z < 0) throw new Error(`not in the wrapper: ${name}`); return CX.slice(a, z + 2); }, lineOf = (name) => { const m = CX.match(new RegExp(`^const ${name} = .*;`, 'm')); if (!m) throw new Error(`not in the wrapper: ${name}`); return m[0]; };
    const cx = new Function('CP', 'WT', 'NET_OPEN', `${lineOf('PICK_APPROVALS')}\n${lineOf('SANDBOX_REACH')}\n${lineOf('NOT_READ')}\n${fnOf('permissionRow')}\n${fnOf('resolvePermissionMode')}\n${lineOf('noWider')}\nreturn (a, b) => noWider(resolvePermissionMode(a), resolvePermissionMode(b));`)(require(path.join(REPO, 'src/codex-permission-table.js')), require(path.join(REPO, 'src/waits-as-typed.js')), true), row = [...orderOf(require(path.join(REPO, 'src/backend-caps.js')).capsOf('codex').modeOrder).keys()];
    ok(row.length === 4 && row.every((a, i) => row.every((b, k) => cx(a, b) === (i <= k) && nar('codex', a, b) === (i < k))), '4b ⑬ Codex\'s four modes stand in the order its wrapper gives them', JSON.stringify(row));
    ok(nar('claude', 'plan', 'default') && nar('claude', 'manual', 'acceptEdits') && nar('claude', 'dontAsk', 'bypassPermissions') && !nar('claude', 'manual', 'default') && !nar('claude', 'default', 'default') && !nar('claude', 'new-one', 'bypassPermissions') && !nar('claude', 'plan', 'new-one') && nar('antigravity', 'accept-edits', 'auto') && !nar('no-such-harness', 'plan', 'default') && !nar('no-such-harness', 'plan', null),
      '4b ⑬ narrower is what the program\'s order says: never a name it does not have, two in one place, or the same');
    const codex13 = (more) => narrows({ backend: 'codex', _permissionMode: 'yolo', ...more }, 'default');
    ok(codex13({}) && !codex13({ _toolPick: { sandbox: 'read-only' } }) && !codex13({ _toolPick: { approval: 'never' } }) && nar('claude', 'plan', null) && !nar('claude', 'default', null) && nar('antigravity', 'plan', '') && nar('opencode', 'plan', 'build') && !nar('opencode', 'plan', null) && !nar('opencode', 'plan', 'mine') && narrows({ backend: 'claude', _permissionMode: 'default', _toolPick: { allow: ['Read'], deny: [] } }, 'plan'),
      '4b ⑬ a Codex conversation started with a sandbox or an approval of its own: a mode\'s name does not say that it is narrower; where the mode that stands is not known, only the narrowest one does, and none where a person\'s config may add modes (OpenCode)');
    for (const x of copiesCensus(M.files, M.dir, REPO, { minCopies: 6, label: '4b ' })) ok(verdictOf(x.pass), x.name + (x.pass ? '' : ' — ' + x.detail));
  } finally {
    fs.promises.writeFile = wf0; Object.assign(fs, sync0); fs.rmSync(LD, { recursive: true, force: true });
  }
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
  const scopedSet = /const SCOPED_REFUSAL_CODES = new Set\(\[([\s\S]*?)\]\);/.exec(fs.readFileSync(path.join(REPO, 'src/lib/ws.js'), 'utf8'))?.[1] || '';   // 主开发 r11325 G2: the ONE test lives in the socket's leaf; chat-view imports it
  ok(verdictOf(/'input-rejected'/.test(scopedSet)), 'chat-view renders coded input refusals in-chat (no read-only flip)');
  const errBody = /_onSessionError\(msg\) \{([\s\S]*?)\n  \}/.exec(cv)?.[1] || '';
  ok(!!errBody && errBody.indexOf('isScopedRefusal(msg)') >= 0 && errBody.indexOf('isScopedRefusal(msg)') < errBody.indexOf('_tryViewOnlyRescue'), 'refusal branch runs BEFORE the attach-failure rescue');
  const ir = fs.readFileSync(path.join(REPO, 'src/lib/incident-recorder.js'), 'utf8');
  ok(verdictOf(ir.includes('msg.message || msg.error')), 'incident ring captures error-field texts (the msg:"" forensic gap)');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
