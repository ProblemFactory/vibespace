#!/usr/bin/env node
// ACP chat wrapper (S8 of docs/design-harness-plugins.md §2.3) — the GENERIC
// Agent Client Protocol v1 client that runs inside dtach exactly like
// codex-chat-wrapper.js: it OWNS the agent subprocess's stdio (`opencode acp`
// today; any ACP v1 agent tomorrow), speaks JSON-RPC 2.0 over the pipe,
// journals every protocol event as ONE JSON line to stdout AND the buffer
// file in the VibeSpace 'acp-events' record shape (below), keeps the sidecar
// meta the server reads (caps advert, streaming flag, session id, agent
// info/capabilities), and serves the WRAPPER CONTRACT stdin verbs.
//
//   argv: <bufferFile> <sidecarMetaFile> <agentCommand> [agentArgs…]
//   env:  ACP_WEBUI_CWD          working directory for session/new|load
//         ACP_WEBUI_MODEL        initial model (set_config_option 'model' category when offered)
//         ACP_WEBUI_MODE         initial agent mode (config 'mode' category → session/set_mode fallback)
//         ACP_WEBUI_MODE_ORDER   the order of its modes, «a < b = c < d», from the least leave to the most (the harness's capability row, `modeOrder`)
//         ACP_WEBUI_RESUME_ID    ACP session id to load (session/load when the agent adverts loadSession,
//                                session/resume when it adverts sessionCapabilities.resume, else LOUD notice + new)
//         ACP_WEBUI_SESSION_NAME VibeSpace session name (recorded only — ACP has no session naming)
//         ACP_WEBUI_BACKEND      harness id stamped into meta/records ('opencode')
//         ACP_WEBUI_OWN_WORD     the names under which the agent reads the word of the server it opens for itself (its descriptor's
//                                `ownWord`; the first is the one filled), ACP_WEBUI_OWN_WORD_SINCE the first version that speaks with it under one
//         VIBESPACE_API / VIBESPACE_SESSION_TOKEN — task-context prompt prefix + stop-time bookkeeping nudge
//
// 'acp-events' RECORD SHAPE (every line: {ts, type:'acp', kind, …}):
//   session             {sessionId, cwd, how:'new'|'load'|'resume', agentInfo, capabilities, protocolVersion,
//                        authMethods, configOptions, modes, models, model, mode}  — id adoption source
//   config              {configOptions, modes, models, model, mode, source}       — set_config_option/set_mode
//                        results and agent-side config_option_update/current_mode_update
//   user                {msgId, content:[{type:'text',text}|{type:'image',mediaType,data}], peer:{name,body}|null}
//   prompt_start        {promptId, begunBy}                                      — session/prompt sent (streaming on); begunBy = its message's id, a peer's `frame`, or 'reminder'
//   prompt_end          {promptId, stopReason, error:{message}|null}             — reply/error (streaming off)
//   update              {sessionId, update:<raw ACP SessionUpdate>, replay?:true} — every session/update verbatim
//   permission_request  {requestId, toolCall, options:[{optionId,name,kind}]}
//                        …or a QUESTION (`elicitation/create`, a form): {requestId, askId, message, questions, toolCall:{toolCallId}|null, options:[]}
//   permission_resolved {requestId, outcome:'selected'|'cancelled', optionId, optionKind}, of a question 'answered' (+ answers) | 'declined' | 'cancelled'
//   client_request      {requestId, method, replied:'unsupported'}               — fs/*, terminal/*, unknown
//   notification        {method, params}                                         — non-update notifications
//   notice              {level:'info'|'error', text, noticeKind}                 — loud wrapper-side outcomes
//   peer_result         {ok, mode, reason, text, fromName}                        — peer-message honesty
//   queued_input        {msg_id, turn_id}                                        — a send landed in the queue
//   queue_changed       {items:[{id,msgId,preview,ts,kind,from}], turn_id}       — the WHOLE queue, on every change
//   queue_op_result     {op, id, ok, reason, detail, msg_id}                     — queue-op honesty
//   queue_dropped       {dropId, by:'stop'|'mode'|'exit', items, omitted}        — the person's words that did not run: a Stop's, one whose mode
//                        the agent did not take, what waited as the agent ended (src/queue-putback.js); the sidecar's `left` says the last at any moment
//   plus the bare {type:'_stdin_ack', timestamp} line per stdin line (server broken-pty detector).
//
// STDIN VERBS: chat-input → session/prompt (queued while a prompt runs — ACP has
// no queue verb, so the queue is OURS: published as queue_changed, mutable
// through queue-op 'remove'; there is no steer, and backend-caps
// inputModes.steer=false stops one before it reaches this file);
// queue-op → remove a queued entry (a queued peer message goes back to the
// delivery ladder, exactly as Stop does); interrupt → session/cancel (+ every pending request_permission
// answered 'cancelled', per spec) AND the local queue is always dropped (a
// queued peer message goes back to the delivery ladder as peer_result ok:false);
// a prompt cancelled while it was still awaiting its context prefix is never
// dispatched (prompt_end 'cancelled'); permission-response → the pending
// request_permission reply (explicit optionId, else the option whose kind
// matches approved/alwaysAllow — a Deny with no reject-kind option FAILS CLOSED
// to {outcome:'cancelled'}, never an allow option); set-model/set-effort → set_config_option on the
// 'model'/'thought_level' category; set-mode/set-permission-mode → 'mode'
// category, else session/set_mode — a pick holds from the next message on (WHAT A
// MESSAGE RUNS UNDER below: a prompt that waits runs under what it was typed
// under; only a narrower mode is told at once); peer-message → a prompt prefixed
// 'Message from <name>:'; _frame_file; _stdin_ack per line.
//
// Program-use billing law: the agent runs its OWN interactive channel (its
// login / provider config) — this wrapper never holds a vendor secret and
// never calls a vendor API.

const fs = require('fs');
const path = require('path');
// B-bcb8 unit B: src/fd-close.js (renameSynced — a record synced before its name), required at the start as the other wrappers do;
// a tree without it: the SAME words inline (test-fd-close-census ⑥ pins the two spellings equal)
let FC = null; try { FC = require(path.join(__dirname, '..', '..', 'src', 'fd-close.js')); } catch { FC = null; }
// WHAT WAITS RUNS AS IT WAS TYPED: the rule and this program's row, one for every wrapper whose messages wait (row B-b79a). The modes are the agent's own names, with no order in the protocol: a name without a
// place in ACP_WEBUI_MODE_ORDER counts as WIDER, and nothing is known of it by the two ends either (a person's own config may make one that does more than the last, or less than the first)
const WT = require(path.join(__dirname, '..', '..', 'src', 'waits-as-typed.js'));
// THE FORM AN AGENT ASKS BY (主开发 r19496): its fields as the questions of the chat's card, the answers as its content again (PURE)
const FORM = require(path.join(__dirname, '..', '..', 'src', 'acp-form.js'));
const WAITS = WT.ruleOf(WT.WAITS.acp, WT.byName(process.env.ACP_WEBUI_MODE_ORDER || ''));
// ITS OWN BIRTH AND ITS CHILD'S, beside each pid (row B-b2d3's births follow, lane nl-starts, 主开发 r5032 / r5367 — chat-wrapper's form,
// B-03af / B-5ee1): proc-identity's startToken (the kernel's start ticks) + the boot id, in the write that already carries the pid — no new
// write. Taken only where /proc exists (no program is started for it); a failed require or read leaves the birth-less record, which the hub
// judges UNKNOWN and never signals. A child's birth is written WITH its pid at each spawn ('' when unread), never left from an older child.
let PI = null; try { PI = require(path.join(__dirname, '..', '..', 'src', 'proc-identity.js')); if (!PI.hasProc()) PI = null; } catch { PI = null; }
const birthOf = (pid) => { try { const r = PI && pid ? PI.startTokenOf(pid) : null; return r && r.token ? { start: r.token, boot: PI.bootToken() } : (r && r.unread ? { start: '', boot: '', unread: true } : null); } catch { return null; } };   // B-0bd4 U1: a birth the kernel could not give NOW is said (unread), never guessed
const renameSynced = FC && FC.renameSynced ? FC.renameSynced : (tmp, final, bytes, { mode, where, say, sync = true } = {}) => { const b = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes)); let fd = fs.openSync(tmp, 'w', mode === undefined ? 0o666 : mode), failed = null; try { for (let o = 0; o < b.length;) { const n = fs.writeSync(fd, b, o, b.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; } if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(e && e.code)) throw e; try { if (typeof say === 'function') say(`${where}: its file system does not do a sync (${e.code}) — its new bytes took their name unsynced`); } catch { } } } } catch (e) { failed = e; } try { fs.closeSync(fd); } catch (e) { if (!failed) failed = e; } fd = null; if (failed) { try { fs.unlinkSync(tmp); } catch { } throw failed; } try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; } };   // B-bcb8 unit B: src/fd-close.js renameSynced, the same words inline (test-fd-close-census ⑥)
const { spawn } = require('child_process');

const bufferFile = process.argv[2];
const metaFile = process.argv[3];
const cmd = process.argv[4];
const args = process.argv.slice(5);
const logFile = path.join(path.dirname(bufferFile || '/tmp/acp-wrapper'), 'acp-wrapper.log');

const HARNESS = process.env.ACP_WEBUI_BACKEND || 'acp';
const baseCwd = process.env.ACP_WEBUI_CWD || process.cwd();
const initialModel = process.env.ACP_WEBUI_MODEL || '';
const initialMode = process.env.ACP_WEBUI_MODE || '';
const resumeId = process.env.ACP_WEBUI_RESUME_ID || '';
const sessionName = process.env.ACP_WEBUI_SESSION_NAME || '';
const PROTOCOL_VERSION = 1;
const CLIENT_INFO = { name: 'vibespace', title: 'VibeSpace', version: process.env.ACP_WEBUI_CLIENT_VERSION || '2' };
const MAX_BUFFER = 800000;

function log(msg) {
  try {
    try { if (fs.statSync(logFile).size > 5242880) fs.renameSync(logFile, logFile + '.old'); } catch {}
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] [${HARNESS}] ${msg}\n`);
  } catch {}
}
function now() { return new Date().toISOString(); }
function safeJsonParse(text, fallback = null) { try { return JSON.parse(text); } catch { return fallback; } }
function asArray(v) { return Array.isArray(v) ? v : []; }
function clip(v, n = 4000) { const s = typeof v === 'string' ? v : JSON.stringify(v ?? null); return s && s.length > n ? s.slice(0, n) + '…' : s; }

if (!bufferFile || !metaFile || !cmd) {
  log('Missing required arguments (bufferFile, metaFile, agent command)');
  process.exit(1);
}
// THE EXECUTABLE (lane antigravity-spawn-argv, 2026-10-21 — the agy-wrapper contract, shared): argv[4] is ONE executable.
// It is the agent by its absolute path, or a name the PATH in this env resolves (the remote roads' `ssh`). The session's
// names ride the env (src/spawn/line.js). A command that resolves to nothing, or a launcher (`env`) in the agent's
// place, is refused by name before a spawn: the sentence is the session's error line, not «exited before ready».
function commandRefusal(c) {
  const id = HARNESS.toUpperCase().replace(/-/g, '_');
  const unresolved = `acp-wrapper: the command is not an executable: ${c} — the hub's ${HARNESS} path is unresolved; reinstall it or set ${id}_CMD`;
  if (path.basename(c) === 'env') return `acp-wrapper: the command is ${c}, a launcher, not the agent — the hub put an env prefix where the executable goes; update VibeSpace`;
  const runnable = (f) => { try { return fs.statSync(f).isFile() && (fs.accessSync(f, fs.constants.X_OK), true); } catch { return false; } };
  if (path.isAbsolute(c)) return runnable(c) ? null : unresolved;
  if (c.includes('/')) return unresolved;
  return String(process.env.PATH || '').split(':').some((d) => d && runnable(path.join(d, c))) ? null : unresolved;
}

// ── sidecar meta (the file THIS process writes; the server's capability gate
// reads caps from HERE — the 2.361.1/2.364.1 law) ──
// THE VERBS THIS BUILD SERVES (ACP v1 has no queue in the protocol, so the
// wrapper's own promptQueue is the queue and these are array ops). Read by the
// sidecar advert AND by every `queue_changed` publication — a remote wrapper's
// sidecar is not on the orchestrator's disk.
const ACP_QUEUE_VERBS = ['remove', 'reorder', 'edit'];

const meta = {
  pid: process.pid,
  startedAt: Date.now(),
  mode: 'chat',
  backend: HARNESS,
  cwd: baseCwd,
  sessionId: resumeId || null,
  sessionName: sessionName || null,
  streaming: false,
  activePromptId: null,
  model: '',
  agentMode: '',
  configOptions: [],
  modes: null,
  availableCommands: [],
  todos: [],
  usage: null,
  pendingRequests: {},
  acp: { agentInfo: null, capabilities: null, protocolVersion: null, authMethods: [] },
  // frameFile: >64KB chat frames may arrive as a _frame_file pointer.
  // peerMessage: false — the server's live lane stays 'stash-only' for ACP
  // harnesses (backend-caps peerDelivery); the verb below exists for direct
  // callers/tests and flips this advert when the lane is switched on.
  // inputQueue: ACP v1 has NO queue verb, so this wrapper's promptQueue IS the
  // queue — it publishes `queue_changed` and serves the `queue-op` stdin verb.
  // queueVerbs: remove / reorder / edit, which on a LOCAL ARRAY are three
  // splices. NOT steer (a running session/prompt cannot be injected into) and
  // NOT run-now/run-all (this queue only has entries WHILE a prompt runs — an
  // idle wrapper dispatches immediately — so "run it now" could only ever
  // answer busy). Declaring either would be the accept-and-ignore failure.
  // permissionRules: this wrapper SERVES the read-only `read-permission-rules`
  // verb — and its answer is that ACP v1 has no config-read method at all.
  // Advertising it is the point: a wrapper that adverts nothing is
  // indistinguishable from a wrapper too old to answer, and the ws layer would
  // refuse with the wrong reason ("your agent is old") for a harness that will
  // never have the method. It DOES report the session's live permission MODE
  // (session/set_mode + current_mode_update), which is the one permission fact
  // the protocol does carry.
  // queueResync: this wrapper serves `queue-resync` — "state your queue again,
  // out loud". `queue_changed` on stdout is the queue's ONLY channel to the
  // orchestrator and stdout is a RING here (MAX_BUFFER, head-dropped), so a
  // server that restarts rebuilds a normalizer that has never seen one and
  // reports an EMPTY queue it merely guessed. The per-PROCESS skew law again:
  // an older wrapper answers an unknown verb with a VISIBLE error notice
  // (`unknown-verb` below), so the server must not ask one.
  // peerAsk (主开发 r10175 (4)): this wrapper makes the PEER ASK (B-ea39 — a turn it did not get typed asks the hub for what waits:
  // fetchContextPrefix('peer')), so its conversation's notices ride the next turn of any origin; an older wrapper (no word) — typed turns only
  // modeFrom (row B-b79a): from when on a mode picked holds, by the process that keeps it
  caps: { frameFile: true, peerMessage: false, inputQueue: true, queueVerbs: ACP_QUEUE_VERBS, permissionRules: true, queueResync: true, receipts: true, peerAsk: true, modeFrom: WAITS.modeFrom },
  queue: [],
};
{ const b = birthOf(process.pid); if (b) { meta.pidStart = b.start; meta.pidBoot = b.boot; if (b.unread) meta.pidBirth = 'unread'; } }   // its own birth, in its first record

let buffer = '';
let writeTimer = null;
let metaTimer = null;
// THE SAID JOURNAL (row B-54e3, 主开发 r15182; src/said-journal.js says the law — the claude and codex wrappers' since r1132): every
// record this wrapper SAYS is APPENDED to the file before it is said, between the timer's whole rewrites. An ACP agent keeps no
// transcript here: a permission ask said while no hub was attached and not yet in the file was a card nobody drew, and the agent
// waited on an answer nobody could give; a kill of this process took its last second for good. A tree without the module keeps
// the timer alone, and adverts no fence.
let SJ = null; try { SJ = require(path.join(__dirname, '..', '..', 'src', 'said-journal.js')); } catch { SJ = null; }
const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => { if (writeTimer) { clearTimeout(writeTimer); } persistBuffer(); }, say: log }) : null;
const NUMBERS = SJ && SJ.createNumbers ? SJ.createNumbers({ file: bufferFile, say: log, gone: (why) => setImmediate(() => { notice('info', why === 'full' ? 'This conversation has grown past what VibeSpace keeps of one run (64 MB). What was said up to here is kept; what comes after stands in this window alone.' : 'The disk took nothing for a while: some of what was said here is not kept.', 'own-lines', { says: { code: why === 'full' ? 'own-lines-full' : 'own-lines-part' } }); if (why === 'full') NUMBERS.ends(); }) }) : null;   // row B-333c: every record is numbered (its field `n`, a name no kind of record may use), and what the ring lets go stands in a file beside it
if (NUMBERS) meta.run = NUMBERS.run;
if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION;   // a restoring hub asks this wrapper's fence (session-stdout's gate); a wrapper without the word is never asked — it would answer an unknown verb with an error on the person's page
// THE FENCE (the hub's half is src/server/session-stdout.js setupSessionPty `fence`): the answer to a restoring hub's `webui_fence` is in
// the file AT ITS PLACE before it is said; it rides the ring for FENCE_KEEP_MS, then leaves it (the reader takes `acp` records alone).
const FENCE_KEEP_MS = 10000;
function sayFence(id) {
  if (PIECES) PIECES.now();
  const line = SJ.fenceLine(id);
  buffer += `${line}\n`;
  JOURNAL.add(`${line}\n`); JOURNAL.flush();
  try { process.stdout.write(`${line}\n`); } catch {}
  const t = setTimeout(() => { const at = buffer.indexOf(`${line}\n`); if (at < 0) return; buffer = buffer.slice(0, at) + buffer.slice(at + line.length + 1); schedulePersist(true); }, FENCE_KEEP_MS);
  if (t && t.unref) t.unref();
}
// r4578 (主开发's ruling — a buffer is not a durable record): the buffer file asks no sync on any road
function persistBuffer() {
  writeTimer = null;
  // tmp + rename, as the claude and codex wrappers': a restarting hub that read this file between an in-place write's truncate and its
  // bytes restored an EMPTY or half history; the journal's descriptor named the file the rename replaced (`rewritten`)
  const tmp = `${bufferFile}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(bufferFile), { recursive: true });
    renameSynced(tmp, bufferFile, buffer, { where: 'the ACP buffer', say: log, sync: false });
    if (JOURNAL) JOURNAL.rewritten();
  } catch { try { fs.unlinkSync(tmp); } catch {} }
}
// replaced, never rewritten in place (ci358-reds item 7): a hub read between writeFileSync's truncate and its bytes saw an
// EMPTY sidecar (wrapperCaps 'no-sidecar') — the temp file is renamed over it, a reader sees the old record or the new
let metaText = '';   // the side file as this process wrote it last
function persistMeta() {
  metaTimer = null;
  const text = JSON.stringify(meta); if (text === metaText) return;   // nothing in it changed: nothing written, nothing synced (row B-f955)
  const tmp = `${metaFile}.${process.pid}.tmp`;
  try { fs.mkdirSync(path.dirname(metaFile), { recursive: true }); renameSynced(tmp, metaFile, text, { where: 'the session meta sidecar', say: log }); metaText = text; } catch { try { fs.unlinkSync(tmp); } catch {} }   // B-bcb8 unit B: synced before its name
}
/** the whole file, soon: where a line of the ring was `edited`, or the journal does not stand (src/said-journal.js `stands`: a line that was appended is in the file already) */
function schedulePersist(edited = false) { if (!edited && JOURNAL?.stands?.()) return; if (!writeTimer) writeTimer = setTimeout(persistBuffer, Date.now() - lastReceiptAt < FOLLOWED_MS ? 250 : 1000); }   // a person's CLI follows the buffer (it asked for a receipt lately): its replies land in 250 ms
/** THE RECEIPTS ROAD (lane human-cli r3): a receipt is the WRITER's, never a replayed record — the buffer is what a
 *  conversation replays to a person. The ack a frame asked for (`webui_receipt`: the person's CLI never stays attached)
 *  and a torn line's nack go to <id>.receipts beside the buffer (the last 50, rewritten whole; removed when this wrapper
 *  exits) — the CLI follows that file (src/local-index.js receiptsFileOf spells the same name). */
const receiptsFile = bufferFile ? String(bufferFile).replace(/\.buf$/, '') + '.receipts' : null;
const receiptLines = [];
var lastReceiptAt = 0;            // var: schedulePersist may run before this line (a record at boot) — undefined reads as «not followed»
const FOLLOWED_MS = 120000;       // a receipt asked for in the last 2 min = a person's CLI is following this buffer
function writeReceipt(rec) {
  if (!receiptsFile) return;
  if (rec.type === '_stdin_ack') lastReceiptAt = Date.now();   // r4: only an ack a frame ASKED for opens the 250 ms window (a person's CLI follows) — a torn line's nack alone never does
  receiptLines.push(JSON.stringify(rec));
  if (receiptLines.length > 50) receiptLines.shift();
  try { fs.writeFileSync(receiptsFile, receiptLines.join('\n') + '\n'); } catch {}
}
process.on('exit', () => { if (receiptLines.length) { try { fs.unlinkSync(receiptsFile); } catch {} } });
function scheduleMeta() { if (!metaTimer) metaTimer = setTimeout(persistMeta, 200); }
/** B-b79a: who waits is in the file the moment it changes (`left`, below): this process may be ended from outside the next */
function writeMetaNow() { if (metaTimer) clearTimeout(metaTimer); persistMeta(); }

const PIECES = SJ && SJ.createPieces ? SJ.createPieces({ write: putRecord, alone: true, clock: now }) : null;   // a text that grows, joined for a tenth of a second (row B-f955)
/** a line of its own: what is held of a text goes first, so the order stays the agent's */
function writeRecord(rec) { if (PIECES) PIECES.now(); putRecord(rec); }
function putRecord(rec) {
  const line = NUMBERS ? NUMBERS.put(JSON.stringify(rec)) : JSON.stringify(rec);
  buffer += `${line}\n`;
  if (JOURNAL) { JOURNAL.add(`${line}\n`); JOURNAL.flush(); }   // B-54e3: in the file (the said journal's append) before it is said
  if (rec.kind === 'prompt_end') JOURNAL?.rest?.(() => meta.streaming);   // the file is let go between turns (row B-f955)
  if (NUMBERS) buffer = NUMBERS.cut(buffer);
  else if (buffer.length > MAX_BUFFER) { const idx = buffer.indexOf('\n', buffer.length - MAX_BUFFER); if (idx > 0) buffer = buffer.slice(idx + 1); }
  try { process.stdout.write(`${line}\n`); } catch {}
  schedulePersist();
}
function record(kind, fields = {}) { writeRecord({ ts: now(), type: 'acp', kind, ...fields }); }
function notice(level, text, noticeKind = null, extra = null) {
  record('notice', { level, text, noticeKind, ...(extra || {}) });
  log(`${level}: ${text}`);
}

// ── JSON-RPC 2.0 over the child's stdio ──
let child = null;
let nextId = 1;
const pendingRequests = new Map();      // id → {resolve, reject, method}
const pendingPermissions = new Map();   // requestId(string) → {id, params}; a question's: {id, form, ask: the record that drew its card}
let shuttingDown = false;
let lineBufB = Buffer.alloc(0);

function send(payload) {
  if (!child?.stdin?.writable) { log(`drop outbound (${payload.method || 'reply ' + payload.id}) — child stdin not writable`); return false; }
  // 主开发 r8121: a failed write (the agent's input already gone: EPIPE) is said by its own callback and left to the agent's exit, which
  // follows — never the wrapper's own end with a stack
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...payload }) + '\n', (err) => { if (err) log(`child input: ${(err && (err.code || err.message)) || err} — left to the agent's exit`); });
  return true;
}
/** `at` is given the answer AT ITS PLACE among the agent's lines: what the agent says behind it, in the same piece of output, is newer (B-b79a) */
function request(method, params, timeoutMs = 30000, at = null) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    if (!send({ id, method, params })) { reject(new Error(`${method}: agent stdin closed`)); return; }
    const timer = timeoutMs > 0 ? setTimeout(() => { pendingRequests.delete(id); reject(new Error(`${method} timed out after ${timeoutMs}ms`)); }, timeoutMs) : null;
    pendingRequests.set(id, {
      method,
      resolve: (v) => { if (timer) clearTimeout(timer); try { if (at) at(v); } catch (e) { reject(e); return; } resolve(v); },
      reject: (e) => { if (timer) clearTimeout(timer); reject(e); },
    });
  });
}
function notify(method, params) { send({ method, params }); }
function reply(id, result) { send({ id, result }); }
function replyError(id, code, message, data) { send({ id, error: { code, message, ...(data !== undefined ? { data } : {}) } }); }

// ── config helpers (session config options; modes as the legacy fallback) ──
function flattenSelect(opt) {
  const out = [];
  for (const it of asArray(opt?.options)) {
    if (it && Array.isArray(it.options)) out.push(...it.options.filter(Boolean)); // grouped select
    else if (it) out.push(it);
  }
  return out;
}
function findOption(category, idGuess) {
  const list = asArray(meta.configOptions);
  return list.find((o) => o && o.category === category) || list.find((o) => o && o.id === idGuess) || null;
}
function modelsOffered() {
  const opt = findOption('model', 'model');
  return opt ? flattenSelect(opt).map((o) => ({ id: String(o.value), label: o.name || String(o.value) })) : [];
}
function modeValues() {
  const opt = findOption('mode', 'mode');
  if (opt) return flattenSelect(opt).map((o) => String(o.value));
  return asArray(meta.modes?.availableModes).map((m) => m.id);
}
function currentModelValue() { const o = findOption('model', 'model'); return o ? String(o.currentValue ?? '') : ''; }
function currentModeValue() { const o = findOption('mode', 'mode'); return o ? String(o.currentValue ?? '') : (meta.modes?.currentModeId || ''); }
const effortOption = () => findOption('thought_level', 'effort') || findOption('thought_level', 'reasoning') || findOption('thought_level', 'thinking');
function currentEffortValue() { const o = effortOption(); return o ? String(o.currentValue ?? '') : ''; }

// ── WHAT A MESSAGE RUNS UNDER (row B-b79a) ──
// A mode, a model and an effort are the SESSION's in this protocol: `session/prompt` names none of them. A message that waits here (ACP has no
// queue: promptQueue) runs later than it was typed, so what it was typed under is told to the agent right before it begins (`standAs`), and:
//   · `stands` = what the next message comes in under: the person's pick, else what the agent says. Every prompt takes a copy as it is read
//     (`opts.as`); the window's chip shows it (each `config` record's `model` / `mode`; its `configOptions` are the agent's own words). VibeSpace's
//     own reminder at a stop, which nobody typed, keeps none: it takes what stands as it BEGINS, and no mark or line speaks of it as sent;
//   · a pick made while something runs or waits is told as the first message typed behind it begins, or as soon as nothing runs and nothing waits
//     (`settle`). ONLY A NARROWER MODE IS TOLD AT ONCE (which one that is: `WAITS.noWider`);
//   · a message never runs where the agent may do more than in the mode it was typed under: a mode the agent refuses, or does not answer, is
//     judged by every mode it may be in now, and the message goes back to its person (`notRun`). A refused model or effort is said, and the
//     message runs on what is there;
//   · a refused mode stands no more: the last one that stood and was had does again (`took`). Where that is the very one it refuses now, asked to go back
//     to it behind a message of a wider mode, it goes on standing: the next message is judged by it, and none runs in the wider one unasked;
//   · what the agent moves by itself is followed: by `stands` where it had just that, and by the rows that wait for a model or an effort (it had to
//     leave one), never for a mode.
const KEYS = ['model', 'effort', 'mode'];
const has = { model: '', effort: '', mode: '' };      // what the agent says it has
const stands = { model: '', effort: '', mode: '' };   // `effort: null` = the one the agent gives with that model, not known before it is told
const unanswered = new Set();                         // modes that were asked for and never answered: the agent may be in any of them
let took = '', noMore = '';                           // the last mode that stood and was had · the one the agent did not go back to: asked again as the next message begins, not by itself
const unsure = new Set();                             // a model or an effort that was asked for and never answered: it may have that one, or the one it said last
const noMoreThan = (mode) => [has.mode, ...unanswered].every((m) => WAITS.noWider(m, mode));
let out = null;                                       // what is asked of the agent right now: 'model' | 'effort' | 'mode'
const waitingAs = () => [...(activePrompt && !activePrompt.dispatched ? [activePrompt] : []), ...promptQueue].map((q) => q.opts?.as).filter(Boolean);
/** the agent said what it has: the answer to what was asked, or a move of its own */
function agentHas(said) {
  const rows = waitingAs();
  for (const k of KEYS) {
    const v = said[k], was = has[k];
    if (v === undefined || v === was || (!v && k !== 'effort')) continue;
    has[k] = v;
    if (out === k || (out === 'model' && k === 'effort') || (k === 'mode' && unanswered.has(v))) continue;   // what was asked for, late or not: no move of its own
    if (stands[k] === was) stands[k] = v;
    if (k !== 'mode') for (const as of rows) if (as[k] === was && (k === 'model' || as.model === has.model)) as[k] = v;
  }
  for (const as of [stands, ...rows]) if (as.effort === null && as.model === has.model) as.effort = has.effort;
}
/** `modeRuns`: the mode the agent is still in, where another one stands: the turn that runs goes on in it, and the hub's own tools go no further for that turn (src/mode-reach.js) */
function configSnapshot() {
  return { modeRuns: has.mode === stands.mode ? '' : has.mode, configOptions: meta.configOptions, modes: meta.modes, models: modelsOffered(), modeValues: modeValues(), model: meta.model, mode: meta.agentMode };
}
function sayStands(source) {
  if (stands.mode === has.mode) { took = has.mode; noMore = ''; }
  meta.model = stands.model; meta.agentMode = stands.mode;
  record('config', { ...configSnapshot(), source });
  scheduleMeta();
  if (promptQueue.length && listedAsSent !== asSentIds()) publishQueue();
}
const agentConfig = () => ({ model: currentModelValue(), effort: currentEffortValue(), mode: currentModeValue() });
function applyConfigOptions(list, source, asked = null) {
  if (Array.isArray(list)) { meta.configOptions = list; unsure.clear(); }
  agentHas(agentConfig());
  if (asked) taken(asked.k, asked.v);
  sayStands(source);
}
/** …and it may name what it took in words of its own: those stand from then on */
function taken(k, v) { if (has[k] && has[k] !== v) for (const as of standFor(k)) if (as[k] === v) as[k] = has[k]; }
/** …which it may for a mode that is none of its own names (a conversation begins in one of ours). Where it has that name and answers with another, or with one that is known to do more, it is another mode */
const itsWordFor = (v, got) => got === v || (!offered('mode').includes(v) && !WAITS.narrower(v, got));
/** who stands for the same: what stands, and for a model or an effort the messages that wait as well (a mode is each message's own) */
const standFor = (k) => (k === 'mode' ? [stands] : [stands, ...waitingAs()].filter((as) => k === 'model' || (!unsure.has('model') && as.model === has.model)));   // (an effort is of its model: a message for another one keeps its own)
function agentModeIs(mode) {   // …by the road that names a mode alone
  meta.modes = { ...(meta.modes || {}), currentModeId: mode };
  const opt = findOption('mode', 'mode'); if (opt) opt.currentValue = mode;
  agentHas({ mode });
}
const atOnce = {};                                    // the last pick of each that does not wait (`pick`)
const LABELS = { model: 'Model', effort: 'Effort', mode: 'Mode' };
const optionOf = (k) => (k === 'effort' ? effortOption() : findOption(k, k));
const offered = (k) => (k === 'mode' ? modeValues() : flattenSelect(optionOf(k)).map((o) => String(o.value)));
const offeredWords = (k) => (k !== 'effort' && offered(k).length ? ` (${k === 'mode' ? 'available' : 'offered'}: ${offered(k).slice(0, 12).join(', ')})` : '');
/** what was asked for is not to be had: said, and nothing goes on standing for it but a mode the agent had before (`took`). `modeRefused`: the hub tells the window that pressed (src/server/stdout/acp-events.js) */
function refusedPick(k, v, text, noticeKind) {
  for (const as of standFor(k)) if (as[k] === v) as[k] = (k === 'mode' && took) || has[k];
  if (k === 'mode' && stands.mode === v) noMore = v;
  if (atOnce[k] === v) delete atOnce[k];   // (the same one pressed twice is asked once)
  notice('error', text, noticeKind, k === 'mode' ? { modeRefused: v } : null);
  if (meta.model !== stands.model || meta.agentMode !== stands.mode) sayStands('refused');
}
/** why it cannot even be asked for, or '' */
function notOffered(k, v) {
  if (optionOf(k) || (k === 'mode' && modeValues().includes(v))) return '';
  if (k === 'model') return `This agent offers no model selector — model "${v}" was not applied (the agent keeps its own default).`;
  if (k === 'effort') return `This agent offers no reasoning-effort option — effort "${v}" was not applied.`;
  return `This agent offers no mode "${v}"${offeredWords(k) || ' (no modes advertised)'} — mode was not applied.`;
}
/** ask the agent for one of the three; only ever in the line below. → what it took, in its own words, or false */
async function tell(k, v) {
  const opt = optionOf(k), no = notOffered(k, v);
  if (no) { refusedPick(k, v, no, 'unsupported'); return false; }
  if (k === 'mode') unanswered.add(v);
  out = k;
  let got = '';
  const had = (r) => {
    if (k === 'mode') unanswered.clear(); else unsure.delete(k);
    if (opt) {
      if (!Array.isArray(r?.configOptions)) { const o = optionOf(k); if (o) o.currentValue = v; }
      applyConfigOptions(r?.configOptions, `set:${opt.id}`, { k, v });
    } else { agentModeIs(v); sayStands('set_mode'); }
    got = has[k] || v;
    notice('info', `${LABELS[k]} → ${got}`, 'command_applied', { says: { code: 'acp-pick', what: k, value: got } });
    out = null;
  };
  try {
    if (opt) await request('session/set_config_option', { sessionId: meta.sessionId, configId: opt.id, value: v }, SET_ANSWER_MS, had);
    else await request('session/set_mode', { sessionId: meta.sessionId, modeId: v }, SET_ANSWER_MS, had);
    return got || v;
  } catch (e) {
    const words = `${LABELS[k]} "${v}" ${e.answered ? 'was rejected' : 'was not answered for'} by the agent: ${e.message}${k === 'model' ? offeredWords(k) : ''}`;
    if (e.answered) (k === 'mode' ? unanswered.delete(v) : unsure.delete(k));
    if (e.answered || k === 'mode') refusedPick(k, v, words, 'rejected');
    else if (!unsure.has(k) || v !== has[k]) { refusedPick(k, v, words, 'rejected'); unsure.add(k); }   // it may have it: what stands is told again before the next message
    else { notice('error', words, 'rejected'); unsure.delete(k); }   // …once: an agent that answers neither is not asked for ever
    return false;
  } finally { out = null; }
}
const SET_ANSWER_MS = Number(process.env.ACP_WEBUI_SET_ANSWER_MS) || 30000;   // (a suite's shorter bound)
/** ONE LINE for all that is asked: two asks never cross, and a message is told apart from the one before it */
let asks = Promise.resolve();
function inLine(fn) { const p = asks.then(fn); asks = p.catch((e) => log(`ask: ${e.message}`)); return p; }
const differs = (as, k) => !!as[k] && (as[k] !== has[k] || unsure.has(k) || (k === 'mode' && !noMoreThan(as.mode)));
/** before a message begins: the agent is told what it was typed under, unless a Stop took it back meanwhile. → may it run there */
const standAs = (as, q) => inLine(async () => {
  for (const k of KEYS) if (!q.cancelled && differs(as, k)) await tell(k, as[k]);
  if (as.mode && !noMoreThan(as.mode)) return false;
  if (as.mode && WAITS.noWider.knows(stands.mode) && !WAITS.noWider(has.mode, stands.mode)) {   // a mode without a place in the order counts as wider, and nothing is known of it: it is said so
    const known = WAITS.noWider.knows(has.mode);
    notice('info', `This message runs in the permission mode it was sent in, which ${known ? 'is wider' : 'may allow more'} than the one picked since. Stop ends it.`, 'runs-as-sent', known ? null : { mayAllowMore: true });
  }
  return true;
});
/** nothing runs and nothing waits: the agent is told what stands */
function settle() {   // …judged at its turn in the line: an ask that is still out may leave it in another
  inLine(async () => { for (const k of KEYS) if (!activePrompt && differs(stands, k) && !(k === 'mode' && noMore === stands.mode)) await tell(k, stands[k]); });
}
/** a mode that does no more than any the agent may be in now goes at once; all else waits while something runs or waits */
const mustWait = (k, v) => !!(activePrompt || promptQueue.length) && !(k === 'mode' && [has.mode, ...unanswered].every((m) => WAITS.noWider(v, m)));
/** a person's pick */
async function pick(k, v) {
  const waits = mustWait(k, v);
  const no = notOffered(k, v) || (waits && offered(k).length && !offered(k).includes(v) && !(k === 'effort' && stands.model !== has.model) ? `This agent offers no ${k} "${v}"${offeredWords(k)} — it was not applied.` : '');   // one that waits is asked for later: a wrong name is said now (an effort of a model that waits too is not listed yet)
  if (no) { refusedPick(k, v, no, 'unsupported'); return false; }
  if (k === 'model' && stands.effort === has.effort) stands.effort = null;   // what the agent has now is of the model it has now
  stands[k] = v;
  agentHas({});
  if (waits) { sayStands('pick'); return true; }
  atOnce[k] = v;
  return inLine(() => (atOnce[k] === v && !mustWait(k, v) ? tell(k, v) : false));   // (another such pick came meanwhile: that one is told, but none that waits is a reason to leave this one out; and a message that began before its turn in this line may run in a narrower one: it is not widened)
}
async function applyModel(model) { const m = String(model || ''); return m ? pick('model', m) : false; }
async function applyEffort(effort) {
  const v = String(effort || '');
  if (!v && effortOption()) { notice('info', 'Effort unchanged (the agent keeps its current thought level; ACP has no "default" value to reset to).', 'command_applied', { says: { code: 'acp-effort-kept' } }); return false; }
  return pick('effort', v || '(default)');
}
async function applyMode(mode) { const v = String(mode || ''); if (!v) return false; startMode = ''; return pick('mode', v); }
let startMode = '';                                   // the mode this session was to begin in, where the agent did not take it, or left it for a wider one: what was typed before that was known came in under it

// ── prompt lifecycle ──
let promptSeq = 0;
let activePrompt = null;          // {id, cancelled}
const promptQueue = [];           // [{blocks, meta}] — ACP has no queue verb; hold locally
let replaying = false;            // session/load replay window (records carry replay:true)
let nudgeTurnActive = false;
let stopEpoch = 0;                // bumped by every interrupt — see maybeStopNudge
let stopCheckAbort = null;        // the stop-check round trip currently in the air
let markReady = null, markReadyFailed = null;
const readyPromise = new Promise((resolve, reject) => { markReady = resolve; markReadyFailed = reject; });
readyPromise.catch(() => {});

// lane report-mark-on-ack: the hub moves an injection's marks (a group message «read by», a delta seen, a notice
// consumed) only when the turn CARRIED it — this wrapper returns the answer's delivery id once its own write put it there
let ctxDelivery = null;
function contextCarried(d) {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!d || !api || !token) return;
  fetch(api + '/api/agent/prompt-context/carried', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ delivery: d }), signal: AbortSignal.timeout(10000) })
    .catch((e) => log(`prompt-context confirm not sent: ${e.message} — the hub composes it again next turn`));
}
async function fetchContextPrefix(turn = '') {   // turn 'peer' = the peer ask (B-ea39): only what waits for the next turn
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  ctxDelivery = null;
  if (!api || !token) return '';
  try {
    const res = await fetch(api + '/api/agent/prompt-context' + (turn ? '?turn=' + turn : ''), { headers: { Authorization: 'Bearer ' + token, 'X-VibeSpace-Confirm': '1' }, signal: AbortSignal.timeout(3000) });
    if (!res.ok) return '';
    const data = await res.json();
    ctxDelivery = data && typeof data.delivery === 'string' && data.context ? data.delivery : null;
    return data && typeof data.context === 'string' ? data.context : '';
  } catch (e) { log(`prompt-context skipped: ${e.message}`); return ''; }
}
/** The stop-time bookkeeping nudge. It is OURS, not the user's — which decides
 *  both of its edges:
 *   · A Stop that lands INSIDE the stop-check round trip must not be followed
 *     by a nudge turn. The fetch resolves after the interrupt has finished
 *     (activePrompt is already null), so the old code walked straight into
 *     runPrompt and BILLED a turn the user had just asked to stop — and the
 *     only visible trace was a reminder appearing out of nowhere. The interrupt
 *     bumps `stopEpoch` and aborts the request; the answer is discarded when
 *     the epoch it started in is gone.
 *   · When it does queue behind a running turn it queues SILENTLY: a
 *     `queued_input` for an internal reminder painted a "Queued" system card
 *     the user never sent and cannot act on (peer messages already ride
 *     silentQueue for the same reason). */
async function maybeStopNudge() {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!api || !token || !meta.sessionId) return;
  const epoch = stopEpoch;
  const ac = new AbortController();
  stopCheckAbort = ac;
  const to = setTimeout(() => { try { ac.abort(new Error('stop-check timed out after 2500ms')); } catch { } }, 2500);
  try {
    const res = await fetch(api + '/api/agent/stop-check', { headers: { Authorization: 'Bearer ' + token }, signal: ac.signal });
    if (!res.ok) return;
    const d = await res.json();
    if (!d || !d.block || !d.reason) return;
    if (epoch !== stopEpoch) { log('stop nudge dropped: Stop landed while the stop-check was in flight'); return; }
    nudgeTurnActive = true;
    log('stop nudge: one bookkeeping turn');
    await runPrompt([{ type: 'text', text: '<vibespace-reminder>' + d.reason + '</vibespace-reminder>' }], { nudge: true, silentQueue: true });
  } catch (e) {
    nudgeTurnActive = false;
    log(epoch !== stopEpoch ? 'stop nudge dropped: Stop landed while the stop-check was in flight'
      : 'stop nudge skipped: ' + (e && e.message ? e.message : e));
  } finally { clearTimeout(to); if (stopCheckAbort === ac) stopCheckAbort = null; }
}

// ── THE INPUT QUEUE (remove / reorder / edit; no steer in ACP v1) ──
// promptQueue is the queue, so the wrapper is also its PUBLISHER: the client's
// queue strip and the bubble chips read `queue_changed`, exactly as they do for
// codex — the difference between the harnesses is a capability row, never a
// different client path.
let queueSeq = 0, frameSeq = 0;
function acpQueuePreview(blocks) {
  const parts = [];
  for (const b of asArray(blocks)) {
    if (b?.type === 'text' && b.text) parts.push(String(b.text));
    else if (b?.type === 'image') parts.push('[image]');
  }
  const text = String(parts.join(' ')).replace(/\s+/g, ' ').trim();
  return text.length > 120 ? text.slice(0, 119) + '…' : text;
}
/** The FULL text of a queued prompt (the codex wrapper's twin): the client's
 *  edit control opens THIS, never the 120-char preview — editing a truncated
 *  copy would silently delete the rest. Capped; an item with no `text` offers
 *  no edit control. */
const QUEUE_EDIT_MAX_CHARS = 20000;
function acpQueueFullText(blocks) {
  const parts = [];
  for (const b of asArray(blocks)) if (b?.type === 'text' && b.text) parts.push(String(b.text));
  return parts.join('\n');
}
/** STOP PUTS THE DROPPED QUEUE BACK (lane stop-refills-composer, owner 2026-10-24) — the `queue_dropped` record's payload.
 *  The BYTE-IDENTICAL inline twin of src/queue-putback.js droppedRecordFor (the record of this wrapper's end is written with that one: LEFT):
 *  test-queue-putback pins this text to that one and drives both on one fixture. */
function droppedRecordFor(rows, { dropId, turnId } = {}) {
  const ITEM_MAX = 1000000, TOTAL_MAX = 5000000;
  const items = []; let total = 0, omitted = 0;
  for (const r of Array.isArray(rows) ? rows : []) {
    if (!r || typeof r !== 'object') continue;
    const full = typeof r.text === 'string' ? r.text : '';
    let text = full.length > ITEM_MAX ? full.slice(0, ITEM_MAX) : full;
    if (text.length < full.length && /[\uD800-\uDBFF]$/.test(text)) text = text.slice(0, -1);
    if (total + text.length > TOTAL_MAX) { omitted++; continue; }
    total += text.length;
    const attachments = (Array.isArray(r.attachments) ? r.attachments : []).filter((a) => a && typeof a.type === 'string' && a.type).slice(0, 32)
      .map((a) => ({ type: a.type.slice(0, 32), mime: typeof a.mime === 'string' && a.mime ? a.mime.slice(0, 100) : null, name: typeof a.name === 'string' && a.name ? a.name.slice(0, 200) : null }));
    items.push({ id: String(r.id || ''), msgId: String(r.msgId || ''), ts: Number.isFinite(r.ts) ? r.ts : null, text, cut: text.length < full.length, attachments, ...(r.started === true ? { started: true } : {}) });
  }
  return { dropId: String(dropId || ''), by: 'stop', turnId: typeof turnId === 'string' && turnId ? turnId : null, items, omitted };
}
let dropSeq = 0;                  // the put-back record's id: `${pid}-${n}` — the server's idempotency key
/** is it the person's own? (a peer's frame, a nudge: their ladder takes them back) */
const theirs = (q) => !q.opts?.peer && !q.opts?.nudge && !q.opts?.retry && !q.opts?.silentQueue;
const droppedRow = (q) => ({ id: q.id, msgId: q.opts?.msgId || '', ts: q.ts || null, text: acpQueueFullText(q.blocks), attachments: asArray(q.blocks).filter((b) => b && b.type !== 'text').map((b) => ({ type: String(b.type || ''), mime: b.mimeType || null, name: b.name || null })) });
/** a peer's words that did not reach the agent go back to the delivery ladder (the acp-events consumer re-stashes on ok:false) */
const peerBack = (q, reason) => { if (q.opts?.peer && q.opts.peerText) record('peer_result', { ok: false, reason, text: q.opts.peerText, fromName: q.opts.peerFrom || null, peerKind: q.opts.peerKind || null }); };
/** ALL THAT WAITS WITH THIS WRAPPER, the oldest first: read before the session was there, claimed and not on its way to the agent yet, queued */
const early = new Set();
const waiting = () => [...early, ...(activePrompt && !activePrompt.dispatched && !(activePrompt.cancelled && theirs(activePrompt)) ? [activePrompt] : []), ...promptQueue];   // (the person's own went back with its Stop; a peer's goes when `runPrompt` sees it, or here)
/** …AND THE FILE SAYS THE PERSON'S WORDS AMONG THEM, whole, as the record this wrapper writes at the agent's end (`left`: src/waits-as-typed.js `leftIn`) */
let ended = false;
const LEFT = WT.leftIn(meta, { rows: () => (ended ? [] : waiting().filter(theirs).map(droppedRow)) });
/** the agent ended: what waited goes back, the person's into the box, a peer's to its ladder */
function allBack() {
  const rows = waiting(), queued = promptQueue.splice(0), own = rows.filter(theirs);
  for (const q of queued) record('queue_op_result', { op: 'remove', id: q.id, ok: true, msg_id: q.opts?.msgId || '', reason: 'stopped' });   // before the list without them (the Stop's order)
  ended = true;
  if (own.length) record('queue_dropped', LEFT.ends(own.map(droppedRow)));
  if (queued.length) publishQueue();
  for (const q of rows) peerBack(q, 'the agent ended before it was delivered');
  early.clear();
}
/** a message that may not run: the agent did not take the mode it was typed under, and in the one it is in it may do more */
function notRun(q) {
  if (theirs(q)) {
    notice('error', `This message was not sent: the agent did not take the mode it was typed in (${q.opts.as.mode}), and in the one it has it may do more. Its words are back in the input box.`, 'not-sent', { modeNotHad: q.opts.as.mode });   // worded by the page (src/lib/notice-words.js wrapperWords)
    record('queue_dropped', { ...droppedRecordFor([droppedRow(q)], { dropId: `${process.pid}-${++dropSeq}`, turnId: null }), by: 'mode' });
  }
  peerBack(q, 'the agent did not take the mode it came in under');
}

/** does it run under what it was sent in, and not under what stands now? */
const asSent = (q) => !!q.opts?.as && KEYS.some((k) => q.opts.as[k] && stands[k] && q.opts.as[k] !== stands[k]);
const asSentIds = () => promptQueue.filter(asSent).map((q) => q.id).join(' ');
let listedAsSent = '';
function publishQueue(claimed = false) {   // `claimed`: the first of them is about to begin, and the file is written as it does: between the two it would say that nobody has it
  const items = promptQueue.map((q) => ({
    id: q.id,
    msgId: q.opts?.msgId || '',
    preview: acpQueuePreview(q.blocks),
    ...(!q.opts?.peer && !q.opts?.nudge && acpQueueFullText(q.blocks) && acpQueueFullText(q.blocks).length <= QUEUE_EDIT_MAX_CHARS ? { text: acpQueueFullText(q.blocks) } : {}),
    ts: q.ts || null,
    kind: q.opts?.peer ? 'peer' : q.opts?.nudge ? 'system' : 'user',
    from: q.opts?.peerFrom || null,
    ...WAITS.listed({ mode: q.opts?.as?.mode, otherwise: asSent(q) }),   // B-b79a: it waits, and the strip's word where it runs under another thing than stands now
  }));
  listedAsSent = asSentIds();
  meta.queue = items;
  if (!claimed) writeMetaNow();
  // `verbs` rides every publication — the in-band twin of the sidecar advert
  // (a remote wrapper's sidecar is not on the orchestrator's disk).
  record('queue_changed', { items, turn_id: meta.activePromptId || null, verbs: ACP_QUEUE_VERBS, mode_from: WAITS.modeFrom });
}

function drainPromptQueue() {
  if (activePrompt) return;
  if (!promptQueue.length) { settle(); return; }
  const next = promptQueue.shift();
  publishQueue(true);
  runPrompt(next.blocks, next.opts).catch((e) => log('queued prompt failed: ' + e.message));
}

/** queue-op stdin verb — remove / reorder / edit (ACP_QUEUE_VERBS). The queue
 *  is a LOCAL ARRAY here, so all three are splices; the ws layer and the
 *  adapter already refuse steer / run-now / run-all with their reasons, and
 *  the arm below exists so a frame that somehow reaches us is REPORTED, never
 *  silently dropped.
 *  The RELATIVE `afterId` vocabulary is the codex one verbatim (afterId null =
 *  the front) — one client control, one meaning, whatever the harness. */
function handleQueueOp(msg) {
  const op = String(msg?.op || '');
  const id = String(msg?.id || '');
  if (!ACP_QUEUE_VERBS.includes(op)) {
    record('queue_op_result', {
      op, id, ok: false,
      reason: op === 'steer' || op === 'steer-all' ? 'not-steerable' : (op === 'run-now' || op === 'run-all' ? 'not-startable' : 'unknown-op'),
      detail: op === 'steer' || op === 'steer-all'
        ? 'this agent cannot inject into a running prompt — the message runs after it'
        : (op === 'run-now' || op === 'run-all'
          ? 'this agent runs one prompt at a time — a queued message only exists while one is running, and starts as soon as it ends'
          : `this agent has no queue action "${op}"`),
    });
    return;
  }
  const idx = promptQueue.findIndex((q) => q.id === id);
  if (idx < 0) { record('queue_op_result', { op, id, ok: false, reason: 'gone', detail: 'it is no longer queued' }); publishQueue(); return; }
  if (op === 'reorder') {
    const afterId = msg?.afterId === null || msg?.afterId === undefined ? null : String(msg.afterId);
    const [moved] = promptQueue.splice(idx, 1);
    if (afterId === null) promptQueue.unshift(moved);
    else {
      const at = promptQueue.findIndex((q) => q.id === afterId);
      if (at < 0) {
        // The anchor left the queue between the drag and the drop (it ran, or
        // Stop dropped it): put the item BACK where it was and say so.
        promptQueue.splice(idx, 0, moved);
        record('queue_op_result', { op, id, ok: false, reason: 'anchor-gone', detail: 'the message it was dropped after is no longer queued', msg_id: moved.opts?.msgId || '' });
        publishQueue();
        return;
      }
      promptQueue.splice(at + 1, 0, moved);
    }
    record('queue_op_result', { op, id, ok: true, msg_id: moved.opts?.msgId || '' });
    publishQueue();
    return;
  }
  if (op === 'edit') {
    const entry = promptQueue[idx];
    // Another agent's words are not ours to rewrite (the codex rule, same
    // sentence) — and a nudge entry is the server's own bookkeeping turn.
    if (entry.opts?.peer || entry.opts?.nudge) {
      record('queue_op_result', { op, id, ok: false, reason: 'not-editable', detail: entry.opts?.peer ? 'it was sent by another agent — you can remove it, but not rewrite it' : 'it is a VibeSpace bookkeeping message, not yours to rewrite', msg_id: entry.opts?.msgId || '' });
      return;
    }
    const text = typeof msg?.text === 'string' ? msg.text : '';
    if (!text.trim()) { record('queue_op_result', { op, id, ok: false, reason: 'empty-text', detail: 'an edited message needs some text — remove it instead', msg_id: entry.opts?.msgId || '' }); return; }
    // BY EXCLUSION, exactly like the codex wrapper: the first text block takes
    // the new words, every other block (image, audio, resource_link, …) stays
    // where it is — a whitelist would delete a future ACP content type.
    const blocks = asArray(entry.blocks);
    const out = []; let replaced = false;
    for (const b of blocks) {
      if (b && b.type === 'text') { if (!replaced) { replaced = true; out.push({ type: 'text', text }); } continue; }
      out.push(b);
    }
    if (!replaced) out.unshift({ type: 'text', text });
    entry.blocks = out;
    record('queue_op_result', { op, id, ok: true, msg_id: entry.opts?.msgId || '' });
    publishQueue();
    return;
  }
  const [dropped] = promptQueue.splice(idx, 1);
  // A queued PEER message was already reported delivered — removing it must
  // hand the text back to the delivery ladder (the Stop-drop rule).
  peerBack(dropped, 'removed from the queue before it was delivered');
  if (dropped.opts?.nudge) nudgeTurnActive = false;
  record('queue_op_result', { op, id, ok: true, msg_id: dropped.opts?.msgId || '' });
  publishQueue();
}

function endPrompt(mine, stopReason, error, opts) {
  record('prompt_end', { promptId: mine.id, stopReason, error: error || null, ...(mine.began === false ? { began: false } : {}) });   // `began`: it did not run for its mode (`notRun`), so nothing was interrupted
  if (activePrompt === mine) activePrompt = null;
  meta.streaming = false; meta.activePromptId = null;
  if (mine.dispatched) scheduleMeta(); else writeMetaNow();   // …one that never went: its words went back, and the file says no more that they wait
  if (nudgeTurnActive && opts.nudge) nudgeTurnActive = false;
  else if (stopReason === 'end_turn' && !opts.nudge && !nudgeTurnActive) maybeStopNudge().catch(() => {});
  drainPromptQueue();
}

/** → false: it never reached the agent (its words went back) */
async function runPrompt(blocks, opts = {}) {
  if (!meta.sessionId) throw new Error('no ACP session yet');
  if (!opts.as && !opts.nudge) opts.as = { ...stands };   // B-b79a: what it runs under
  if (activePrompt) {
    promptQueue.push({ id: `q${++queueSeq}-${process.pid}`, ts: Date.now(), blocks, opts });
    publishQueue();
    if (!opts.silentQueue) record('queued_input', { msg_id: opts.msgId || '', turn_id: meta.activePromptId || null });
    return;
  }
  const promptId = `p${++promptSeq}-${process.pid}`;
  const mine = { id: promptId, cancelled: false, dispatched: false, blocks, opts }; // blocks/opts: Stop puts an UNDISPATCHED prompt back into the composer (lane stop-refills-composer)
  activePrompt = mine;
  meta.streaming = true; meta.activePromptId = promptId; writeMetaNow();
  const prompt = [...blocks];
  let carriedId = null;
  // B-ea39 (主开发 r10064 (b), the twin of the agy wrapper's — its harness declares no hook either: src/harnesses/acp.js
  // hookEvents []): a turn of ANY origin carries what waits, a peer's frame by the PEER ASK; the stop-check nudge asks nothing
  if (!opts.nudge) {
    const ctx = await fetchContextPrefix(opts.peer ? 'peer' : '');
    carriedId = ctxDelivery; ctxDelivery = null;   // this turn's own (a prompt Stopped before dispatch confirms nothing)
    if (ctx) prompt.unshift({ type: 'text', text: '<vibespace-context>\n' + ctx + '\n</vibespace-context>' });
  }
  // The turn is CLAIMED synchronously (so a second message queues) but the
  // context prefix above is a real HTTP round trip: a Stop landing inside it
  // sees activePrompt and flips `cancelled` — dispatching afterwards put the
  // cancel BEFORE the prompt on the wire, and an agent that has not started the
  // turn ignores (or worse, LATCHES) that cancel, so Stop silently ran the whole
  // turn. Re-check after EVERY await before dispatching; a cancelled prompt ends
  // as 'cancelled' and never reaches the agent at all.
  if (mine.cancelled) { peerBack(mine, 'stopped before it was delivered'); endPrompt(mine, 'cancelled', null, opts); return false; }
  const fits = await standAs(opts.nudge ? stands : opts.as, mine);   // the last wait before it goes: nothing is asked between this and the prompt itself
  if (mine.cancelled || !fits) { if (mine.cancelled) peerBack(mine, 'stopped before it was delivered'); else { notRun(mine); mine.began = false; } endPrompt(mine, 'cancelled', null, opts); return false; }
  record('prompt_start', { promptId, blocks: prompt.length, begunBy: opts.nudge ? 'reminder' : opts.msgId || opts.frame || null });   // `begunBy`: which message it is, for the hub's turn log (the page places its bubbles by `msgId`, which this wrapper does not say)
  let stopReason = 'end_turn', error = null;
  try {
    mine.dispatched = true;
    const writable = !!child?.stdin?.writable;   // send()'s own test: the prompt carrying the context reaches the agent
    const pr = request('session/prompt', { sessionId: meta.sessionId, prompt }, 0);
    writeMetaNow();   // it waits no more
    if (writable && carriedId) contextCarried(carriedId);
    const r = await pr;
    stopReason = r?.stopReason || 'end_turn';
  } catch (e) {
    stopReason = mine.cancelled ? 'cancelled' : 'error';
    error = { message: e.message };
  }
  endPrompt(mine, stopReason, error, opts);
  return true;
}

// ── stdin verbs ──
function normalizeChatInput(rawText) {
  let text = typeof rawText === 'string' ? rawText : '';
  const images = [];
  const parsed = safeJsonParse(text);
  if (parsed?.type === 'user' && parsed.message) {
    text = '';
    for (const block of asArray(parsed.message.content)) {
      if (block.type === 'text' && block.text) text = block.text;
      if (block.type === 'image' && block.source?.data) images.push({ mediaType: block.source.media_type || 'image/png', data: block.source.data });
    }
  }
  return { text, images };
}
function promptBlocksFor({ text, images }) {
  const blocks = [];
  const imageOk = !!meta.acp.capabilities?.promptCapabilities?.image;
  for (const im of images) {
    if (imageOk) blocks.push({ type: 'image', mimeType: im.mediaType, data: im.data });
    else notice('error', 'This agent takes no images: the attached image was not sent, the text was.', 'unsupported', { says: { code: 'acp-no-pictures' } });
  }
  if (text) blocks.push({ type: 'text', text });
  return blocks;
}
/** a message read before the session is there, as a row of what waits (`waiting`); null for any other verb */
function earlyRow(msg) {
  if (msg.type === 'peer-message' && String(msg.text || '').trim()) return { ts: Date.now(), blocks: [{ type: 'text', text: String(msg.text) }], opts: { peer: true, peerText: String(msg.text), peerFrom: msg.fromName ? String(msg.fromName) : null, peerKind: msg.kind === 'notification' ? 'notification' : 'peer' } };
  if (msg.type !== 'chat-input') return null;
  const { text, images } = normalizeChatInput(msg.text || '');
  return text || images.length ? { ts: Date.now(), blocks: [...images.map((im) => ({ type: 'image', mimeType: im.mediaType })), ...(text ? [{ type: 'text', text }] : [])], opts: { msgId: msg.msgId || '' } } : null;
}
function loadFrameFile(msg) {
  const fp = typeof msg.path === 'string' ? msg.path : '';
  let body = null, err = null;
  try { body = fs.readFileSync(fp, 'utf8').trim(); } catch (e) { err = 'read failed: ' + e.message; }
  try { if (fp) fs.unlinkSync(fp); } catch {}
  let payload = null;
  if (!err) {
    payload = safeJsonParse(body);
    if (!payload || typeof payload !== 'object') err = `not ONE valid JSON frame (${body.length} bytes)`;
    else if (payload.type === '_frame_file') err = 'nested _frame_file pointer refused';
  }
  if (err) { notice('error', `Your message did not reach the agent: its frame file could not be delivered (${err}) — please send it again.`, 'lost-input', { says: { code: 'frame-lost', why: err } }); return null; }
  log(`frame-file ${path.basename(fp)} delivered (${body.length} bytes, type ${payload.type || '?'})`);
  return payload;
}
function rejectStdinLine(line) {
  const head = line.slice(0, 48).replace(/\s+/g, ' ');
  log(`stdin line unparseable (${line.length} bytes, starts ${JSON.stringify(head)}) — dropped`);
  const nack = { type: '_stdin_nack', timestamp: Date.now(), reason: 'torn', bytes: line.length };   // the sender's receipt (lane human-cli r3): its own road, never the replay buffer
  writeReceipt(nack);
  try { process.stdout.write(JSON.stringify(nack) + '\n'); } catch {}
  notice('error', `Your message did not reach the agent: the input line was corrupted in transit (${line.length} bytes, unparseable) — please send it again.`, 'lost-input', { webui_torn: true, says: { code: 'line-torn', bytes: String(line.length) } });
}

function resolvePermission(msg) {
  const key = String(msg.requestId);
  const p = pendingPermissions.get(key);
  if (!p) { log(`an answer to a request that is not open: ${msg.requestId}`); notice('error', 'Not sent: this question is over. It was answered elsewhere, or the agent went on.', 'stale', { says: { code: 'acp-ask-late' } }); return; }
  if (p.form) { resolveForm(msg, key, p); return; }
  const options = asArray(p.params?.options);
  let outcome, opt = null;
  if (msg.abort) outcome = { outcome: 'cancelled' };
  else {
    if (msg.optionId) opt = options.find((o) => o && o.optionId === msg.optionId) || null;
    if (!opt) {
      const want = msg.approved ? (msg.alwaysAllow ? ['allow_always', 'allow_once'] : ['allow_once', 'allow_always']) : ['reject_once', 'reject_always'];
      for (const k of want) { opt = options.find((o) => o && o.kind === k); if (opt) break; }
    }
    if (!opt) opt = options.find((o) => o && (msg.approved ? /^allow/.test(o.kind || '') : /^reject/.test(o.kind || ''))) || null;
    // FAIL CLOSED on a rejection. The old last-resort `options[options.length-1]`
    // picked the LAST option for a Deny — on an agent that offers only
    // [allow_once, allow_always] that is allow_always, so pressing Deny ran the
    // tool AND stood the permission down for the rest of the session. A Deny we
    // cannot express as a reject option is answered {outcome:'cancelled'} (ACP's
    // own no-answer outcome) and SAYS so; approvals keep the positional fallback.
    if (!opt && msg.approved) opt = options[0] || null;
    if (!opt && !msg.approved) notice('info', `This agent offered no "reject" option for that permission (${options.map((o) => o?.kind || '?').join(', ') || 'no options'}) — your Deny was answered with "cancelled": the tool did not run, but the agent may end the turn instead of continuing.`, 'deny-cancelled');
    outcome = opt ? { outcome: 'selected', optionId: opt.optionId } : { outcome: 'cancelled' };
  }
  reply(p.id, { outcome });
  record('permission_resolved', { requestId: p.id, outcome: outcome.outcome, optionId: outcome.optionId || null, optionKind: opt?.kind || null });
  pendingPermissions.delete(key);
  delete meta.pendingRequests[key];
  scheduleMeta();
}
/** A QUESTION'S ANSWER (主开发 r19496): what the person answered, as the form's content; what was left open is not in it. An answer that is none for its field sends nothing: the card is asked again and says which. Their Cancel
 *  is a «decline» (somebody said no), a Stop a «cancel» (nobody answered) */
function resolveForm(msg, key, p) {
  const done = (answer, outcome, answers = null) => { reply(p.id, answer); record('permission_resolved', { requestId: key, outcome, optionId: null, optionKind: null, ...(answers ? { answers } : {}) }); pendingPermissions.delete(key); delete meta.pendingRequests[key]; scheduleMeta(); };
  if (!msg.approved) { done({ action: msg.abort ? 'cancel' : 'decline' }, msg.abort ? 'cancelled' : 'declined'); return; }
  const r = FORM.contentOf(p.form, msg.answers);
  if (r.wrong.length || !Object.keys(r.content).length) {
    const what = (r.wrong[0] || '').slice(0, 200), need = r.needs[0];
    notice('error', what ? `Not sent: the answer to «${what}» does not fit what was asked. Wanted: ${FORM.needText(need)}.` : 'Not sent: nothing was answered. Pick or type an answer first.', 'ask-again', { says: { code: what ? 'acp-ask-wrong' : 'acp-ask-empty', ...(what ? { what, ...need } : {}) } });
    // …under an id of its own: the hub takes a second answer to one id for a late press; with what was answered, WHOLE, so that nobody types it twice and the next Submit sends what they wrote (the record of an accepted answer holds it whole as well)
    const nth = (p.nth || 1) + 1, again = `${p.id}.${nth}`; pendingPermissions.delete(key); pendingPermissions.set(again, { ...p, nth }); meta.pendingRequests[again] = meta.pendingRequests[key]; delete meta.pendingRequests[key];
    record('permission_request', { ...p.ask, requestId: again, ...(what ? { again: { what, answers: Object.fromEntries(p.form.questions.filter((q) => typeof (msg.answers || {})[q.question] === 'string').map((q) => [q.question, msg.answers[q.question]])) } } : {}) }); scheduleMeta(); return;
  }
  done({ action: 'accept', content: r.content }, 'answered', r.said);
}
/** …and the question itself: `elicitation/create`, a form. One that the card cannot draw whole is declined at once, and the chat says so: the agent goes on */
function askForm(id, params) {
  const key = String(id), form = FORM.formOf(params), call = typeof params.toolCallId === 'string' && params.toolCallId ? params.toolCallId : null;
  if (form.no) {
    reply(id, { action: 'decline' });
    const what = String(form.no).slice(0, 120); notice('error', `The agent asked something that this chat cannot show (${what}). The question was declined. If the agent has stopped, send it a message.`, 'ask-not-shown', { says: { code: 'acp-ask-not-shown', what } }); return;
  }
  const ask = { requestId: key, sessionId: params.sessionId || meta.sessionId, toolCall: call ? { toolCallId: call } : null, askId: `ask-${Date.now().toString(36)}-${key}`, message: form.message, questions: form.questions, options: [] };
  pendingPermissions.set(key, { id, form, ask }); meta.pendingRequests[key] = { id, method: 'elicitation/create', toolCallId: call, options: [] };
  record('permission_request', ask); scheduleMeta();
  if (activePrompt?.cancelled) cancelPendingPermissions('cancelled');
}
function cancelPendingPermissions(reason) {
  for (const [key, p] of pendingPermissions) {
    if (p.form) { reply(p.id, { action: 'cancel' }); record('permission_resolved', { requestId: key, outcome: 'cancelled', optionId: null, optionKind: null, reason }); delete meta.pendingRequests[key]; continue; }
    reply(p.id, { outcome: { outcome: 'cancelled' } });
    record('permission_resolved', { requestId: p.id, outcome: 'cancelled', optionId: null, optionKind: null, reason });
    delete meta.pendingRequests[key];
  }
  pendingPermissions.clear();
  scheduleMeta();
}

async function handleInput(msg) {
  if (!msg || typeof msg !== 'object') return;
  const row = markReadyDone ? null : earlyRow(msg);   // B-b79a: it waits for the session itself; the start may fail
  if (row) { early.add(row); writeMetaNow(); }
  await readyPromise;
  if (row) { early.delete(row); scheduleMeta(); }
  const as = { ...stands, ...(row && startMode ? { mode: startMode } : {}) };   // what it was typed under: taken here, before anything is waited for
  switch (msg.type) {
    case 'chat-input': {
      const norm = normalizeChatInput(msg.text || '');
      const content = [...norm.images.map((im) => ({ type: 'image', mediaType: im.mediaType, data: im.data })), ...(norm.text ? [{ type: 'text', text: norm.text }] : [])];
      if (!content.length) return;
      record('user', { msgId: msg.msgId || '', content, peer: null });
      const blocks = promptBlocksFor(norm);
      if (!blocks.length) return;
      // msgId rides the opts so a QUEUED entry can name the bubble it belongs
      // to (the chip join, same as codex's clientUserMessageId).
      await runPrompt(blocks, { msgId: msg.msgId || '', as });
      return;
    }
    case 'interrupt': {
      // A stop-check round trip in the air belongs to the turn the user just
      // stopped: record the Stop (epoch) and abort the request, so its answer
      // is discarded instead of dispatching a billed nudge turn afterwards.
      stopEpoch++;
      if (stopCheckAbort) { try { stopCheckAbort.abort(new Error('interrupted by Stop')); } catch { } }
      // Stop means stop: ALWAYS drop what the user queued behind the running
      // turn. ACP has no queue verb so the queue is OURS — clearing it only in
      // the "nothing is running" branch meant the cancelled turn's own
      // drainPromptQueue() dispatched the queued prompt the instant Stop
      // landed, i.e. the agent kept working after Stop.
      const dropped = promptQueue.splice(0, promptQueue.length);
      // Each dropped entry gets its OWN removal result BEFORE the republish.
      // Order is load-bearing: the normalizer clears the chip of any bubble
      // that left the queue without an explicit result (= "it ran"), so a bare
      // `queue_changed: []` here would tell the user their message RAN when
      // Stop threw it away. The result stamps 'removed' first, and the empty
      // republish then leaves those bubbles alone (round-1 review).
      for (const q of dropped) record('queue_op_result', { op: 'remove', id: q.id, ok: true, msg_id: q.opts?.msgId || '', reason: 'stopped' });
      // STOP PUTS THE DROPPED QUEUE BACK (owner 2026-10-24, amends 2026-09-07 — lane stop-refills-composer): still dropped,
      // nothing above runs, but what the PERSON queued comes back into the composer — ONE `queue_dropped` record, after
      // the per-item results and BEFORE the emptied republish (the order law: a composer editing a dropped row gets the
      // draft op while that edit is still open). The UNDISPATCHED active prompt (the drain claimed it, Stop landed inside
      // the context-prefix await — it never reached the agent) is the OLDEST row. Peer / nudge rows are not the person's:
      // their own ladder takes them back below. Nothing of the person's ⇒ no record.
      const putBack = [...(activePrompt && !activePrompt.dispatched && !activePrompt.cancelled && activePrompt.blocks && theirs(activePrompt) ? [activePrompt] : []), ...dropped.filter(theirs)];   // (a second Stop in the same wait: the first one put it back)
      if (putBack.length) {
        record('queue_dropped', droppedRecordFor(putBack.map(droppedRow), { dropId: `${process.pid}-${++dropSeq}`, turnId: meta.activePromptId || null }));
      }
      if (activePrompt) activePrompt.cancelled = true;   // first: the file says no more that what went back waits
      // Only cancel a turn the agent KNOWS about: a session/cancel for a
      // prompt we never dispatched is at best a no-op and at worst latched by
      // the agent, cancelling the NEXT turn instead (the mock agent does
      // exactly that). runPrompt drops the undispatched prompt itself.
      // …and the word goes before the file that says what waits is written and synced.
      if (activePrompt?.dispatched) {
        notify('session/cancel', { sessionId: meta.sessionId });
        log('session/cancel sent');
      }
      if (dropped.length) publishQueue();
      if (activePrompt && !activePrompt.dispatched) {
        writeMetaNow();
        log('interrupt before dispatch — the prompt is dropped, no session/cancel sent');
      }
      // Always: a Stop leaves no question hanging (per spec every pending
      // request_permission is answered 'cancelled'), including one left over
      // from a turn the agent abandoned.
      cancelPendingPermissions('cancelled');
      // A queued PEER message was already reported delivered (peer_result
      // ok/queued) — dropping it silently would lose a promised message, so it
      // goes back to the delivery ladder's stash (the acp-events consumer
      // re-stashes on ok:false).
      let droppedNudges = 0, droppedPeers = 0;
      for (const q of dropped) {
        if (q.opts?.peer) droppedPeers++;
        peerBack(q, 'dropped by Stop before it was delivered');
        // A dropped NUDGE takes its latch with it. `nudgeTurnActive` is cleared
        // by endPrompt for the nudge's OWN turn — a queue entry that never runs
        // never reaches endPrompt, so leaving the flag set silently disabled
        // the stop-time bookkeeping nudge for the REST OF THE SESSION (every
        // later end_turn took the `!nudgeTurnActive` branch and skipped
        // stop-check entirely). Per-turn state dies with the turn it belongs to.
        if (q.opts?.nudge) { droppedNudges++; nudgeTurnActive = false; }
      }
      // The `queue-cleared` notice («send them again») is RETIRED (lane stop-refills-composer): what the person queued is
      // back in their composer and the client's ONE toast says how many — the same words on every harness. The log line
      // still carries the true total.
      log(`interrupt: active=${!!activePrompt} dropped=${dropped.length} (nudges=${droppedNudges}, peers=${droppedPeers}, put back=${putBack.length})`);
      return;
    }
    case 'read-permission-rules': {
      // READ-ONLY, and honest about a real protocol gap. ACP v1 has NO
      // config-read method (verified against the 1.18.29 initialize reply and
      // the protocol's own method list): there is nothing here that could
      // enumerate an agent's permission rules or say which file they came
      // from. So this answers with a CODE the UI branches on, not silence —
      // the server then reads OpenCode's rules from the serve's v1 /config
      // instead. What the protocol DOES carry is the session's live mode, and
      // that travels with the refusal so the panel is not empty.
      record('permission_rules', {
        ok: false,
        requestId: typeof msg.requestId === 'string' ? msg.requestId : '',
        reason: 'unsupported-by-protocol',
        detail: 'ACP v1 has no config-read method — an ACP agent does not expose its permission rules over the protocol.',
        mode: stands.mode || null,
        modes: modeValues(),
      });
      return;
    }
    case 'queue-op': handleQueueOp(msg); return;
    // RE-STATE THE QUEUE (2026-09-09). `publishQueue` here has no fingerprint
    // dedup, so it is already a re-statement; an EMPTY answer is the point (a
    // rebuilt server's `queue: []` is a guess, and the client shows no rows
    // until this lands). No RPC: promptQueue IS the queue.
    case 'queue-resync': publishQueue(); return;
    case 'permission-response': resolvePermission(msg); return;
    case 'set-model': await applyModel(msg.model); return;
    case 'set-effort': await applyEffort(msg.effort); return;
    case 'set-mode':
    case 'set-permission-mode': await applyMode(msg.mode); return;
    case 'peer-message': {
      const text = String(msg.text || '');
      if (!text.trim()) return;
      const fromName = msg.fromName ? String(msg.fromName) : null;
      const cardText = typeof msg.cardText === 'string' && msg.cardText.trim() ? msg.cardText : null;
      // The delivery ladder types the frame ('notification' = VibeSpace itself
      // speaking, 'peer' = another session's message). On codex a BUSY
      // notification is STEERED into the running turn (turn/steer); ACP v1 has
      // NO steer method at all — `session/prompt` is one-at-a-time and there is
      // no verb to inject into a running prompt (backend-caps: opencode's
      // queueVerbs deliberately omit 'steer') — so a notification arriving mid
      // prompt QUEUES here like any other message. That is not accept-and-
      // ignore: the result SAYS the steer was unavailable, so the difference is
      // on the wire rather than only in this comment.
      const peerKind = msg.kind === 'notification' ? 'notification' : 'peer';
      // a CHANNEL notice's conversation (B-c127) — data only, sanitized by the normalizer (src/channel-ref.js refOf)
      const peerChannel = msg.channel && typeof msg.channel === 'object' ? { adapterId: msg.channel.adapterId == null ? null : String(msg.channel.adapterId), convId: String(msg.channel.convId || ''), name: String(msg.channel.name || ''), account: msg.channel.account == null ? null : String(msg.channel.account), vendor: msg.channel.vendor == null ? null : String(msg.channel.vendor) } : null;
      const body = `Message from ${fromName || 'another session'}:\n${text}`;
      try {
        const frame = `frame-${process.pid}-${++frameSeq}`;
        record('user', { msgId: '', frame, content: [{ type: 'text', text }], peer: { name: fromName, body: cardText, kind: peerKind, ...(peerChannel ? { channel: peerChannel } : {}) } }); // kind = the PATH (S3 verify F3); channel = B-c127
        const queued = !!activePrompt;
        // peerText/peerFrom ride the queue entry so a Stop that drops it can
        // hand the message back to the delivery ladder instead of losing it.
        if (await runPrompt([{ type: 'text', text: body }], { peer: true, silentQueue: true, peerText: text, peerFrom: fromName, peerKind, frame, as }) === false) return;   // handed back already
        record('peer_result', { ok: true, mode: queued ? 'queued' : 'turn', ...(peerKind === 'notification' && queued ? { steer: 'unsupported' } : {}) });
      } catch (e) {
        record('peer_result', { ok: false, reason: e.message, text, fromName, peerKind }); // peerKind = the PATH (never `kind`: that is the record's own type), so the re-stash drains it as what it was (S3 verify F3)
      }
      return;
    }
    default:
      notice('error', `Unknown stdin verb "${msg.type}" — ignored (ACP wrapper serves chat-input/interrupt/queue-op/queue-resync/permission-response/set-model/set-effort/set-mode/set-permission-mode/peer-message/read-permission-rules/_frame_file).`, 'unknown-verb');
  }
}

// ── agent → client traffic ──
/** a plain piece of the agent's text or thinking, which says nothing but its letters → which text it is of; null: a line of its own. One text at a time: a thought closes the text before it */
const pieceOf = (u) => { const c = u && u.content; return (u.sessionUpdate === 'agent_message_chunk' || u.sessionUpdate === 'agent_thought_chunk') && c && c.type === 'text' && typeof c.text === 'string' && Object.keys(c).length === 2 && Object.keys(u).every((k) => k === 'sessionUpdate' || k === 'messageId' || k === 'content') ? `${u.sessionUpdate}\n${u.messageId || ''}` : null; };
function handleUpdate(params) {
  const update = params?.update || {};
  const kind = update.sessionUpdate;
  const behind = kind === 'config_option_update' || (kind === 'current_mode_update' && !!update.modeId);   // a `config` record follows, with what the window shows (B-b79a: these are the agent's own words)
  const of = { sessionId: params?.sessionId || meta.sessionId }, more = replaying ? { replay: true } : {}, piece = PIECES ? pieceOf(update) : null;
  if (piece) PIECES.add(`${piece}\n${of.sessionId}\n${!!replaying}`, update.content.text, (text, came) => ({ ts: came, type: 'acp', kind: 'update', ...of, update: { ...update, content: { type: 'text', text } }, ...more }));
  else record('update', { ...of, update, ...more, ...(behind ? { configBehind: true } : {}) });
  if (kind === 'plan') {
    meta.todos = asArray(update.entries).map((e) => ({ content: String(e?.content || ''), status: e?.status === 'in_progress' ? 'in_progress' : e?.status === 'completed' ? 'completed' : 'pending', priority: e?.priority || null })).filter((t) => t.content);
    scheduleMeta();
  } else if (kind === 'available_commands_update') {
    meta.availableCommands = asArray(update.availableCommands).map((c) => ({ name: String(c?.name || ''), description: String(c?.description || ''), hint: c?.input?.hint || null })).filter((c) => c.name);
    scheduleMeta();
  } else if (kind === 'config_option_update') {
    applyConfigOptions(update.configOptions, 'agent');
  } else if (kind === 'current_mode_update') {
    if (update.modeId) { agentModeIs(String(update.modeId)); sayStands('agent_mode'); if (!activePrompt && stands.mode !== has.mode) settle(); }   // (a mode that was asked for and answered this late)
  } else if (kind === 'usage_update') {
    meta.usage = { used: update.used ?? null, size: update.size ?? null, cost: update.cost || null, at: Date.now() };
    scheduleMeta();
  } else if (kind === 'agent_message_chunk' || kind === 'agent_thought_chunk' || kind === 'tool_call') {
    if (!meta.streaming && activePrompt) { meta.streaming = true; scheduleMeta(); }
  }
}
function handleAgentRequest(id, method, params) {
  if (method === 'session/request_permission') {
    const key = String(id);
    pendingPermissions.set(key, { id, params: params || {} });
    meta.pendingRequests[key] = { id, method, toolCallId: params?.toolCall?.toolCallId || null, options: asArray(params?.options) };
    record('permission_request', { requestId: id, sessionId: params?.sessionId || meta.sessionId, toolCall: params?.toolCall || null, options: asArray(params?.options) });
    scheduleMeta();
    if (activePrompt?.cancelled) { cancelPendingPermissions('cancelled'); } // late request after cancel — spec: answer cancelled
    return;
  }
  if (method === 'elicitation/create' && params?.mode === 'form') { askForm(id, params); return; }
  // fs/*, terminal/*, an elicitation by a web page, anything else: we advertised none of it —
  // answer with a JSON-RPC error so the agent's call FAILS CLEANLY instead of
  // hanging (never crash on an unexpected request).
  record('client_request', { requestId: id, method, replied: 'unsupported', params: clip(params, 600) });
  replyError(id, -32601, `Method not found: VibeSpace's ACP client does not support ${method} (fs/terminal capabilities were not advertised)`);
}
function handleStdoutLine(line) {
  const msg = safeJsonParse(line);
  if (!msg || typeof msg !== 'object') { log(`agent stdout non-JSON: ${clip(line, 200)}`); return; }
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== null;
  if (hasId && !msg.method) {
    const p = pendingRequests.get(msg.id);
    if (!p) { log(`reply for unknown request id ${msg.id}`); return; }
    pendingRequests.delete(msg.id);
    if (msg.error) { const e = new Error(msg.error.message || `JSON-RPC ${p.method} failed`); e.code = msg.error.code; e.data = msg.error.data; e.answered = true; p.reject(e); }
    else p.resolve(msg.result);
    return;
  }
  if (hasId && msg.method) { handleAgentRequest(msg.id, msg.method, msg.params || {}); return; }
  if (msg.method === 'session/update') { handleUpdate(msg.params || {}); return; }
  if (msg.method) { record('notification', { method: msg.method, params: clip(msg.params, 2000) }); }
}

function finalizeExit(code, childEnd = null) {   // childEnd: the CHILD's own exit {code, signal} (its 'exit' event) — B-882d's wider gap
  shuttingDown = true;
  allBack();   // B-b79a: nothing that waited is lost in silence
  for (const [key, p] of pendingPermissions) record('permission_resolved', { requestId: p.form ? key : p.id, outcome: 'cancelled', optionId: null, optionKind: null, reason: 'ended' });   // nobody is there to be answered: a press on such a card would go nowhere
  pendingPermissions.clear(); meta.pendingRequests = {};
  meta.streaming = false; meta.activePromptId = null;
  // B-882d's wider gap (主开发 r9147 (3)): the pair the hub reads in the last record (src/exit-facts.js), as chat-wrapper writes it — the child's
  // own exit code and the signal that ended it (null = it exited by itself); none when no child ended (a spawn that failed, a refused start)
  if (childEnd) { meta.childExitCode = Number.isInteger(childEnd.code) ? childEnd.code : null; meta.childExitSignal = childEnd.signal || null; }
  if (PIECES) PIECES.now();
  if (writeTimer) clearTimeout(writeTimer);
  if (metaTimer) clearTimeout(metaTimer);
  persistBuffer(); persistMeta();
  log(`session ended code=${code}`);
  process.exit(code ?? 0);
}

// its own signal: what is held of a text goes into the file, then it ends as it ever did
for (const [sig, n] of [['SIGHUP', 1], ['SIGINT', 2], ['SIGTERM', 15]]) process.on(sig, () => { try { if (PIECES && fs.existsSync(bufferFile)) PIECES.now(); } catch { } process.exit(128 + n); });

// THE WORD OF THE SERVER AN AGENT OPENS FOR ITSELF: a program whose descriptor says that it serves its own conversation gets a long random word at each start, so that server answers this conversation alone. It stands in the
// child's environment and nowhere else: no line, no record and no file of ours holds it. The person's own one, by any of its names, stands. Not for a chat on another machine: there its shell makes it (src/remote-shell.js
// ownWordThere). A program older than the version its descriptor names cannot speak with its own server under a word: it says its version in its first answer, and is started once more as it always was
const OWN_WORD = String(process.env.ACP_WEBUI_OWN_WORD || '').split(' ').filter((n) => /^[A-Z][A-Z0-9_]*$/.test(n));
let wordGiven = false, withoutWord = false;
function ownWord() {
  const [name] = OWN_WORD, mark = process.env.VIBESPACE_HANDED;
  wordGiven = !!name && !withoutWord && !process.env[name] && !process.env.VIBESPACE_REMOTE_SID;
  if (!wordGiven) return {};
  return { [name]: OWN_WORD.map((n) => process.env[n]).find(Boolean) || require('crypto').randomBytes(32).toString('base64url'), ...(mark === undefined ? {} : { VIBESPACE_HANDED: [mark, name].filter(Boolean).join(',') }) };
}
/** older than the first version that knows the word; a version that names none (a build of one's own: 0.0.0, a word) is taken for a new one */
function beforeWord(version) {
  const of = (v) => (/^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v || '')) || []).slice(1).map(Number), a = of(version), b = of(process.env.ACP_WEBUI_OWN_WORD_SINCE);
  if (!OWN_WORD.length || !a.length || !b.length || a.every((n) => n === 0)) return false;
  const i = a.findIndex((n, k) => n !== b[k]); return i >= 0 && a[i] < b[i];
}
/** …started once more without: its input is closed, which ends it, and the next one begins when it is gone */
async function startWithoutWord() {
  const old = child, gone = new Promise((r) => old.once('exit', r)); child = null; withoutWord = true;
  try { old.stdin.end(); } catch { }
  const slow = [setTimeout(() => { try { old.kill(); } catch { } }, 3000), setTimeout(() => { try { old.kill('SIGKILL'); } catch { } }, 6000)];
  await gone; slow.forEach(clearTimeout);
  lineBufB = Buffer.alloc(0); startChild();
}

function startChild() {
  try {
    child = spawn(cmd, args, { cwd: baseCwd, env: { ...process.env, ...ownWord() }, stdio: ['pipe', 'pipe', 'pipe'] });
  } catch (err) { log(`failed to spawn ${cmd}: ${err.message}`); notice('error', `Could not start the agent (${cmd}): ${err.message}`, 'spawn-failed'); finalizeExit(1); return; }
  const me = child;
  child.stdin.on('error', () => { });   // 主开发 r8121: the agent's input has its error listener from the spawn (its write's callback says it)
  meta.childPid = child.pid;
  { const b = birthOf(child.pid); meta.childStart = b ? b.start : ''; meta.childBoot = b ? b.boot : ''; if (b && b.unread) meta.childBirth = 'unread'; else delete meta.childBirth; }   // its child's birth, with the pid
  scheduleMeta();
  log(`spawned ${cmd} ${args.join(' ')} pid=${child.pid}`);
  child.stdout.on('data', (chunk) => {
    if (child !== me) return;
    lineBufB = lineBufB.length ? Buffer.concat([lineBufB, chunk]) : chunk;
    let idx;
    while ((idx = lineBufB.indexOf(10)) !== -1) {
      const line = lineBufB.subarray(0, idx).toString('utf8').trim();
      lineBufB = lineBufB.subarray(idx + 1);
      if (line) handleStdoutLine(line);
    }
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { const t = chunk.trim(); if (t) log(`[stderr] ${clip(t, 2000)}`); });
  child.on('error', (err) => { log(`child error: ${err.message}`); notice('error', `Agent process error: ${err.message}`, 'child-error'); });
  child.on('exit', (code, signal) => {
    if (child !== me) return;   // the one that `startWithoutWord` ended
    for (const [, p] of pendingRequests) p.reject(new Error(`agent exited (${signal || code})`));
    pendingRequests.clear();
    if (!shuttingDown && activePrompt) record('prompt_end', { promptId: activePrompt.id, stopReason: 'error', error: { message: `agent exited (${signal || code})`, says: { code: 'acp-exited', exit: String(signal || code) } } });
    // ANY exit before the session is ready is a boot failure — including exit 0.
    // finalizeExit() calls process.exit() synchronously, so boot()'s catch (the
    // 'boot-failed' notice) never runs from here: gating this on code !== 0 left
    // an agent that quits 0 before answering initialize (a CLI that prints usage
    // and exits, an unauthenticated agent that gives up quietly) with ZERO
    // records — a blank chat window that never says why.
    if (!shuttingDown && !markReadyDone) notice('error', `The agent exited before the session was ready (${signal ? `signal ${signal}` : `exit code ${code}`}) — no ACP session was created. Check that "${cmd}" runs in ACP mode and is logged in (see acp-wrapper.log).`, 'agent-exited');
    finalizeExit(code ?? 0, { code, signal });
  });
}
let markReadyDone = false;

async function setupSession() {
  const greet = (more) => request('initialize', {
    protocolVersion: PROTOCOL_VERSION,
    clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false, ...more },
    clientInfo: CLIENT_INFO,
  }, 60000);
  // it may ask by a form (主开发 r19496): the chat draws it as a question card. An agent that refuses the word itself is greeted without it, as before
  const hello = () => greet({ elicitation: { form: {} } }).catch((e) => { if (!e || !e.answered) throw e; log(`initialize with the word for forms was refused (${e.code || 'no code'}): greeted without it`); return greet({}); });
  let init = await hello();
  if (beforeWord(init?.agentInfo?.version)) {
    const is = { name: String(init.agentInfo.name || HARNESS).slice(0, 60), version: String(init.agentInfo.version).slice(0, 40), since: process.env.ACP_WEBUI_OWN_WORD_SINCE };
    if (wordGiven) { await startWithoutWord(); init = await hello(); }
    notice('info', `This is ${is.name} ${is.version}. From ${is.since} on it can keep other programs of its machine out of this conversation: update it there.`, 'own-word-old', { says: { code: 'acp-own-word', ...is } });
  }
  meta.acp = {
    agentInfo: init?.agentInfo || null,
    capabilities: init?.agentCapabilities || {},
    protocolVersion: init?.protocolVersion ?? null,
    authMethods: asArray(init?.authMethods),
  };
  scheduleMeta();
  if (init?.protocolVersion !== PROTOCOL_VERSION) {
    throw new Error(`agent speaks ACP protocol version ${init?.protocolVersion} — this wrapper implements v${PROTOCOL_VERSION}`);
  }
  const caps = meta.acp.capabilities;
  let how = 'new', res = null;
  const params = { cwd: baseCwd, mcpServers: [] };
  const opened = (r) => {   // …and that is what stands
    replaying = false;
    if (r?.modes) meta.modes = r.modes;
    if (Array.isArray(r?.configOptions)) meta.configOptions = r.configOptions;
    agentHas(agentConfig());
  };
  if (resumeId) {
    if (caps.loadSession) {
      replaying = true;
      try { res = await request('session/load', { ...params, sessionId: resumeId }, 600000, opened); }
      finally { replaying = false; }
      how = 'load'; meta.sessionId = resumeId;
    } else if (caps.sessionCapabilities?.resume) {
      res = await request('session/resume', { ...params, sessionId: resumeId }, 120000, opened);
      how = 'resume'; meta.sessionId = resumeId;
    } else {
      notice('error', `This agent cannot load session ${resumeId} (no loadSession/resume capability) — a NEW session was started; the old conversation is not in this window.`, 'no-load', { says: { code: 'acp-no-load', id: String(resumeId) } });
    }
  }
  if (how === 'new') {
    try { res = await request('session/new', params, 120000, opened); }
    catch (e) {
      const auth = meta.acp.authMethods.map((m) => `${m.name || m.id}${m.description ? ` — ${m.description}` : ''}`).join('; ');
      throw new Error(`session/new failed: ${e.message}${auth ? ` (agent auth methods: ${auth})` : ''}`);
    }
    meta.sessionId = res?.sessionId || null;
    if (!meta.sessionId) throw new Error('session/new returned no sessionId');
  }
  meta.model = stands.model;
  meta.agentMode = stands.mode;
  record('session', {
    sessionId: meta.sessionId, cwd: baseCwd, how, sessionName: sessionName || null,
    agentInfo: meta.acp.agentInfo, capabilities: meta.acp.capabilities, protocolVersion: meta.acp.protocolVersion, authMethods: meta.acp.authMethods,
    ...configSnapshot(),
  });
  scheduleMeta();
  if (initialModel) await applyModel(initialModel);
  const took = initialMode && await applyMode(initialMode), begun = took && itsWordFor(initialMode, took) && took;
  if (initialMode && (!begun || !WAITS.noWider(stands.mode, begun))) startMode = begun || initialMode;
  // State the (empty) queue once, so a client attaching later starts from a
  // fact instead of from nothing — parity with the codex wrapper's baseline.
  publishQueue();
}

async function boot() {
  try { fs.mkdirSync(path.dirname(bufferFile), { recursive: true }); fs.mkdirSync(path.dirname(metaFile), { recursive: true }); } catch {}
  persistMeta();
  const refused = commandRefusal(cmd);
  if (refused) { notice('error', refused, 'spawn-failed'); finalizeExit(1); return; }
  startChild();
  if (process.stdin.isTTY) { process.stdin.setRawMode(true); try { process.stdout.write(JSON.stringify({ type: '_stdin_ack', timestamp: Date.now(), reads: true }) + '\n'); } catch { } }   // «it reads»: the hub writes nothing before this word (src/server/input-road.js starts)
  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  let stdinBuf = '';
  process.stdin.on('data', (chunk) => {
    stdinBuf += chunk;
    let idx;
    while ((idx = stdinBuf.indexOf('\n')) !== -1) {
      const line = stdinBuf.slice(0, idx).replace(/\r/g, '').trim();
      stdinBuf = stdinBuf.slice(idx + 1);
      if (!line) continue;
      // the ack: "the pipe is alive" (also for a line that is not valid) — naming its frame's msgId (lane human-cli r2); a
      // frame that asks for a RECEIPT (`webui_receipt`, the person's CLI) gets it in its receipts file (never the replay buffer)
      let msg = safeJsonParse(line);
      if (msg && typeof msg === 'object' && msg.type === 'webui_fence') { if (JOURNAL) sayFence(msg.id); continue; }   // B-54e3: a restoring hub's fence — never acked (the claude and codex wrappers' rule), never the agent's
      const receipt = !!(msg && typeof msg === 'object' && msg.webui_receipt === true);
      if (receipt) delete msg.webui_receipt;
      const ack = { type: '_stdin_ack', timestamp: Date.now(), ...(msg && typeof msg === 'object' && (msg.msgId || msg.webui_msg_id) ? { msg_id: String(msg.msgId || msg.webui_msg_id) } : {}) };
      if (receipt) writeReceipt(ack);
      try { process.stdout.write(JSON.stringify(ack) + '\n'); } catch {}
      if (!msg || typeof msg !== 'object') { rejectStdinLine(line); continue; }
      if (msg.type === '_frame_file') { msg = loadFrameFile(msg); if (!msg) continue; }
      handleInput(msg).catch((err) => { log(`stdin handler error: ${err.message}`); notice('error', err.message, 'handler-error'); });
    }
  });
  await setupSession();
  markReadyDone = true;
  markReady?.();
}

boot().catch((err) => {
  markReadyFailed?.(err);
  log(`boot failed: ${err.message}\n${err.stack || ''}`);
  notice('error', `ACP session could not start: ${err.message}`, 'boot-failed');
  try { child?.kill(); } catch {}
  finalizeExit(1);
});
