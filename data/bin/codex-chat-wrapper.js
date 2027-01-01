#!/usr/bin/env node
// Codex chat wrapper — runs inside dtach, spawns `codex app-server`,
// persists a line-oriented event stream compatible with Codex session JSONL,
// and bridges stdin commands from the WebUI to JSON-RPC requests.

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
const renameSynced = FC && FC.renameSynced ? FC.renameSynced : (tmp, final, bytes, { mode, where, say, sync = true } = {}) => { const b = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes)); let fd = fs.openSync(tmp, 'w', mode === undefined ? 0o666 : mode), failed = null; try { for (let o = 0; o < b.length;) { const n = fs.writeSync(fd, b, o, b.length - o); if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += n; } if (sync) { try { fs.fsyncSync(fd); } catch (e) { if (!['EINVAL', 'ENOTSUP', 'EOPNOTSUPP', 'ENOSYS'].includes(e && e.code)) throw e; try { if (typeof say === 'function') say(`${where}: its file system does not do a sync (${e.code}) — its new bytes took their name unsynced`); } catch { } } } } catch (e) { failed = e; } try { fs.closeSync(fd); } catch (e) { if (!failed) failed = e; } fd = null; if (failed) { try { fs.unlinkSync(tmp); } catch { } throw failed; } try { fs.renameSync(tmp, final); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; } };   // B-bcb8 unit B: src/fd-close.js renameSynced, the same words inline (test-fd-close-census ⑥)
const { spawn } = require('child_process');

const bufferFile = process.argv[2];
const metaFile = process.argv[3];
const cmd = process.argv[4];
const args = process.argv.slice(5);
const logFile = path.join(path.dirname(bufferFile || '/tmp/codex-chat-wrapper'), 'codex-chat-wrapper.log');

function log(msg) {
  try {
    // Rotate at 5MB (shared by all sessions' wrappers, grew without bound)
    try { if (fs.statSync(logFile).size > 5242880) fs.renameSync(logFile, logFile + '.old'); } catch {}
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${msg}\n`);
  } catch {}
}

/** a line of its own: what is held of an answer goes first (PIECES), so the order stays the program's */
function writeRecord(record) { if (PIECES) PIECES.now(); putRecord(record); }
function putRecord(record) {
  const line = JSON.stringify(record);
  buffer += `${line}\n`;
  if (JOURNAL) { JOURNAL.add(`${line}\n`); JOURNAL.flush(); }   // B-cd4b: in the file (the said journal's append) before it is said
  if (buffer.length > MAX_BUFFER) {
    const idx = buffer.indexOf('\n', buffer.length - MAX_BUFFER);
    if (idx > 0) buffer = buffer.slice(idx + 1);
  }
  try { process.stdout.write(`${line}\n`); } catch {}
  schedulePersist();
}

function now() {
  return new Date().toISOString();
}

function asString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function oneLine(text = '') {
  return String(text).replace(/\s+/g, ' ').trim();
}

function safeJsonParse(text, fallback = null) {
  try { return JSON.parse(text); } catch { return fallback; }
}

// A stdin line the wrapper cannot parse is a LOST USER MESSAGE (the pty/dtach
// channel shreds multi-hundred-KB single lines — mid-line bytes and the
// newline drop, the remains glue onto the next send). It used to be a silent
// `continue`; the user saw nothing and codex never got the text. Log it AND
// surface a task_failed event (rendered as a system error card by
// CodexMessageManager, same channel as every other stdin-handler failure).
// Only a short prefix is quoted: the line may carry base64 image data.
function rejectStdinLine(line) {
  const head = line.slice(0, 48).replace(/\s+/g, ' ');
  log(`stdin line unparseable (${line.length} bytes, starts ${JSON.stringify(head)}) — dropped, NOT sent to codex`);
  const nack = { type: '_stdin_nack', timestamp: Date.now(), reason: 'torn', bytes: line.length };   // the sender's receipt (lane human-cli r3): its own road, never the replay buffer
  writeReceipt(nack);
  try { process.stdout.write(JSON.stringify(nack) + '\n'); } catch {}
  record('event_msg', {
    type: 'task_failed', webui_torn: true,
    error: `Your message did not reach codex: the input line was corrupted in transit (${line.length} bytes, unparseable) — please send it again.`,
    webui_says: { code: 'line-torn', to: 'codex', bytes: String(line.length) },
  });
}

// `_frame_file` (mirrors data/bin/chat-wrapper.js): the server writes a big
// frame (>64KB — image pastes) to data/chat-frames/<id>-<ts>.json and sends
// only {type:'_frame_file', path} on stdin; the file holds EXACTLY the JSON
// line the server would otherwise have written on stdin (a 'chat-input'
// frame from CodexAdapter.formatChatInput today, any stdin verb in principle).
// Read → unlink (always, even on failure — never leave orphans) → must parse
// as ONE object → dispatched as if it had arrived on stdin. A nested pointer
// is refused (no recursion, no arbitrary-file reads). Any failure is LOUD.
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
  if (err) {
    log(`frame-file ${path.basename(fp || '(no path)')} ${err} — dropped, NOT sent to codex`);
    record('event_msg', {
      type: 'task_failed',
      error: `Your message did not reach codex: its frame file could not be delivered (${err}) — please send it again.`,
      webui_says: { code: 'frame-lost', to: 'codex', why: err },
    });
    return null;
  }
  log(`frame-file ${path.basename(fp)} delivered (${body.length} bytes, type ${payload.type || '?'})`);
  return payload;
}

// {<question id>: {answers: [string]}} — the ToolRequestUserInputResponse shape
// (and the source of an elicitation's typed content). TWO things it must do
// that the 2.369.53 version did not, both of which silently ATE the answer:
//   · the unified AskUserQuestion UI sends ONE PLAIN STRING per question (the
//     chosen label / the typed text). A non-array, non-{answers} value used to
//     be skipped, the map came out EMPTY and the caller then reported "the user
//     answered nothing" — an answered question vanished.
//   · that UI keys its map by the question TEXT (it never sees the id), while
//     codex routes by question ID. `questions` (the request's own params) is
//     the dictionary back.
function normalizeNestedAnswers(value, questions = []) {
  const source = value && typeof value === 'object' ? value : {};
  const byKey = new Map();
  for (const q of Array.isArray(questions) ? questions : []) {
    if (!q || typeof q !== 'object') continue;
    const id = String(q.id ?? q.question ?? '');
    if (!id) continue;
    if (q.question) byKey.set(String(q.question), id);
    byKey.set(id, id);
  }
  const answers = {};
  for (const [key, entry] of Object.entries(source)) {
    const id = byKey.get(String(key)) || String(key);
    let list = null;
    if (Array.isArray(entry)) list = entry;
    else if (entry && typeof entry === 'object' && Array.isArray(entry.answers)) list = entry.answers;
    else if (typeof entry === 'string' || typeof entry === 'number' || typeof entry === 'boolean') list = [entry];
    if (!list) continue;
    const vals = list.map((item) => String(item)).filter((item) => item !== '');
    if (vals.length) answers[id] = { answers: vals };
  }
  return answers;
}

// A one-word label for the RESULT we actually sent — per method, because the
// five reply schemas do not share a field, let alone a vocabulary. Purely for
// the transcript record + the resolved card ("Allowed"/"Denied"); the wire
// value is the untouched result object.
function describeServerRequestDecision(result) {
  if (!result || typeof result !== 'object') return 'decline';
  if ('action' in result) return String(result.action || 'decline');          // elicitation
  if ('permissions' in result) {
    // The DENY reply is the one we build with both keys explicitly null; every
    // other grant (including one that echoes an empty requested profile) is an
    // approval. Sniffing "does it look non-empty" reported an approved empty
    // profile as Denied.
    const p = result.permissions || {};
    const denied = 'fileSystem' in p && 'network' in p && p.fileSystem === null && p.network === null;
    return denied ? 'decline' : 'granted';
  }
  if ('answers' in result && !('decision' in result)) {                       // requestUserInput
    return Object.keys(result.answers || {}).length ? 'accept' : 'cancel';
  }
  const decision = result.decision;
  if (typeof decision === 'string') return decision;
  if (decision && typeof decision === 'object') {
    if (decision.acceptWithExecpolicyAmendment) return 'acceptWithExecpolicyAmendment';
    if (decision.applyNetworkPolicyAmendment) return 'applyNetworkPolicyAmendment';
    if (decision.approved_execpolicy_amendment) return 'approved_execpolicy_amendment';
    if (decision.network_policy_amendment) return 'network_policy_amendment';
    if (decision.denied) return 'denied';
  }
  return 'decline';
}

function encodeUserInput(text, attachments) {
  const items = [];
  if (text) items.push({ type: 'text', text });
  for (const item of attachments || []) {
    if (item?.type === 'input_image' && item.image_url) items.push({ type: 'image', url: item.image_url });
    if (item?.type === 'local_image' && item.path) items.push({ type: 'localImage', path: item.path });
    if (item?.type === 'skill' && item.path && item.name) items.push({ type: 'skill', path: item.path, name: item.name });
    if (item?.type === 'mention' && item.path && item.name) items.push({ type: 'mention', path: item.path, name: item.name });
  }
  return items;
}

function normalizeChatInput(rawText) {
  let text = typeof rawText === 'string' ? rawText : '';
  const attachments = [];
  const parsed = safeJsonParse(text);
  if (parsed?.type === 'user' && parsed.message) {
    text = '';
    for (const block of parsed.message.content || []) {
      if (block.type === 'text' && block.text) text = block.text;
      if (block.type === 'image' && block.source?.data) {
        attachments.push({
          type: 'input_image',
          image_url: `data:${block.source.media_type || 'image/png'};base64,${block.source.data}`,
        });
      }
    }
  }
  return { text, attachments };
}

// LOOPBACK MUST STAY OPEN (2.369.17, P0 of docs/design-harness-plugins.md §1):
// codex's sandbox network policy defaults to networkAccess:false, which the
// seccomp filter enforces on 127.0.0.1 too (measured: connect → EPERM,
// CODEX_SANDBOX_NETWORK_DISABLED=1; AF_UNIX is blocked as well). Every
// vibespace-* agent tool POSTs to VIBESPACE_API on loopback, so without this
// flag the agent is taught tools that cannot run and the Stop nudge keeps
// asking for bookkeeping it cannot do. Filesystem sandboxing is unchanged;
// only network egress from the sandboxed process is opened, and only when
// the VibeSpace integration is on (VIBESPACE_API set by the spawner).
const NET_OPEN = !!process.env.VIBESPACE_API;
// WHAT EACH PERMISSION MODE IS: src/codex-permission-table.js, the ONE table (主开发 r16113, lane bl-design): what this wrapper sends is what a chat
// conversation runs under, and the adapter and the page say it from the same rows. A tree without the file starts at the strictest row, never at a guess,
// and says so in the chat once, at the start (round 617 C1: the mode a person picked still stands on the page, and nothing else would tell why no file changes).
let noModeTable = '';
let CP = null; try { CP = require(path.join(__dirname, '..', '..', 'src', 'codex-permission-table.js')); } catch (e) { CP = null; noModeTable = (e && e.code) || 'an error'; log(`the table of the permission modes could not be loaded (${(e && e.code) || 'an error'}): this conversation runs read-only and asks nothing, whatever its mode says`); }
function permissionRow(approvalPolicy, sandbox) {
  return { approvalPolicy, sandbox, sandboxPolicy: CP ? CP.codexPolicyOf(sandbox, CP.codexNetworkOf(sandbox, { hubTools: NET_OPEN })) : { type: 'readOnly', networkAccess: NET_OPEN } };
}
function resolvePermissionMode(mode) {
  const row = CP ? CP.codexPermissionOf(mode) : { approval: 'never', sandbox: 'read-only' };
  return { ...permissionRow(row.approval, row.sandbox), mode: CP ? CP.codexModeOf(mode) : 'read-only' };   // `mode`: its name, for the row that waits under it (listedRows)
}

// THE 「可用工具」 PICK (lane new-session-form): the New Session form's codex sandbox / approval over the mode's default
// (CODEX_WEBUI_TOOLS_PICK, one JSON row) — judged by the server (src/backend-caps.js toolAllowlistArgs) and re-checked
// here against the same closed words; anything else leaves the mode's own answer. A live permission change later
// (setPermissionMode) re-resolves from the mode alone: the user's newer choice wins.
function withToolsPick(perm, raw) {
  let p = null;
  try { p = raw ? JSON.parse(raw) : null; } catch { p = null; }
  if (!CP || !p || typeof p !== 'object' || Array.isArray(p)) return perm;
  return permissionRow(CP.CODEX_APPROVALS.includes(p.approval) ? p.approval : perm.approvalPolicy, CP.codexPolicyOf(p.sandbox) ? p.sandbox : perm.sandbox);
}

// WHAT WAITS RUNS AS IT WAS TYPED: the rule and this program's row are src/waits-as-typed.js's, one for every wrapper whose messages wait (row B-b79a)
const WT = require(path.join(__dirname, '..', '..', 'src', 'waits-as-typed.js'));
// ON HOLD (src/program-hold.js): what this program begins by itself waits. The hub goes by the advert (`caps.hold`): a wrapper without it is never sent the frame. The word a wrapper is started with is ours alone, the program gets none of it
let PH = null; try { PH = require(path.join(__dirname, '..', '..', 'src', 'program-hold.js')); } catch { PH = null; }
const HOLD_AT_START = PH ? PH.holdOf(process.env.VIBESPACE_HOLD || '') : null;
delete process.env.VIBESPACE_HOLD;
// the two scales a policy is judged by, the strictest first: the table's own (without the table there is its strictest row alone)
const PICK_APPROVALS = CP ? CP.CODEX_APPROVALS : ['never'];
const SANDBOX_REACH = CP ? Object.values(CP.CODEX_POLICY_TYPES) : ['readOnly'], sandboxWord = (type) => (CP ? Object.keys(CP.CODEX_POLICY_TYPES)[SANDBOX_REACH.indexOf(type)] : 'read-only');   // (…and that sandbox by the name a mode's row has)
/** THE POLICY OF A RUN THIS WINDOW WENT BACK INTO (`asItRuns`, B-a69b): nobody here has read it. It names neither half, and JSON leaves such a field out: a
 *  request that carries it puts nothing on that run */
const NOT_READ = Object.freeze({ approvalPolicy: undefined, sandbox: undefined, sandboxPolicy: undefined });
/** does policy `a` let a turn do no more than `b`? Its sandbox first; within one, how seldom it asks (PICK_APPROVALS). Of one that nobody read this much is
 *  known: a read-only sandbox does no more than it, and it does no more than the widest there is; of all else the answer is no */
const noWider = WT.noWiderBy([WT.halfOf((p) => p.sandboxPolicy?.type, SANDBOX_REACH), WT.halfOf((p) => p.approvalPolicy, PICK_APPROVALS)], { least: () => true, most: () => !!CP });
const WAITS = WT.ruleOf(WT.WAITS.codex, noWider);

function formatToolName(name) {
  if (name === 'spawnAgent') return 'spawn_agent';
  if (name === 'sendInput') return 'send_input';
  if (name === 'resumeAgent') return 'resume_agent';
  if (name === 'wait') return 'wait_agent';
  if (name === 'closeAgent') return 'close_agent';
  // 0.153 multi-agent v2 CollabAgentTool names (bindings: sendMessage /
  // followupTask / interruptAgent / listAgents) — recorded in the rollout's
  // snake_case so the live twin and the rollout twin classify identically.
  if (name === 'sendMessage') return 'send_message';
  if (name === 'followupTask') return 'followup_task';
  if (name === 'interruptAgent') return 'interrupt_agent';
  if (name === 'listAgents') return 'list_agents';
  return name || 'tool';
}

// The inter-agent envelope codex 0.153 puts in front of every sub-agent ↔ root
// message ("Message Type: FINAL_ANSWER\nTask name: /root\nSender: /root/x\n
// Payload:\n…"). An OWN-thread agentMessage that starts with it is a message
// the model wrote FOR ANOTHER AGENT, never a reply to the user — it must not
// become a root assistant bubble (the owner's "根本没区分出这是subagent消息").
// Mirrored in src/codex-message-manager.js (parseAgentEnvelope); the wrapper is
// a shipped single file and cannot require it.
const AGENT_ENVELOPE_RE = /^Message Type:[ \t]*([A-Z_]+)\r?\n(?:Task name:[ \t]*(\S*)\r?\n)?Sender:[ \t]*(\S+)\r?\n/;
function parseAgentEnvelope(text) {
  const m = AGENT_ENVELOPE_RE.exec(String(text || ''));
  return m ? { msgType: m[1], taskName: m[2] || '', sender: m[3] } : null;
}

function itemContentText(item) {
  return asArray(item.content)
    .filter((entry) => entry && (entry.type === 'output_text' || entry.type === 'text' || entry.type === 'input_text'))
    .map((entry) => entry.text || '')
    .join('');
}

function normalizeOutput(value) {
  if (typeof value === 'string') return value;
  if (value == null) return '';
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

if (!bufferFile || !metaFile || !cmd) {
  log('Missing required arguments');
  process.exit(1);
}

const clientInfo = {
  name: 'claude-code-webui',
  title: 'Claude Code WebUI',
  version: '2.0.0',
};

const sessionName = process.env.CODEX_WEBUI_SESSION_NAME || '';
const resumeId = process.env.CODEX_WEBUI_RESUME_ID || '';
const model = process.env.CODEX_WEBUI_MODEL || '';
// meta.modelPinned (2.369.32): set when the spawn carried a model or set-model ran — see updateMetaFromThread
let effort = process.env.CODEX_WEBUI_EFFORT || ''; // mutable: set-effort updates it mid-session — the COMMANDED effort for the NEXT turn, never a statement about the running one
// ── THE EFFORT A TURN IS RUNNING AT (2.369.62, owner's "调成了 ultra 但 metadata 显示 xhigh") ──
// turn_context is the record every reader takes a turn's reasoning effort from
// (the message-meta popup bakes it onto each message of the turn). OURS is
// SYNTHESIZED at `turn/started`, and the 0.153.4 schema settles where the value
// can come from: TurnStartedNotification = {threadId, turn:{id,status,startedAt,
// items,…}} — no effort, no model. So it can only come from our own bookkeeping,
// and the two turn origins have DIFFERENT answers:
//   • a turn WE start runs at the effort we put on turn/start (TurnStartParams.
//     effort, documented "Override the reasoning effort for this turn and
//     SUBSEQUENT turns" ⇒ commanding one also re-points the thread);
//   • a turn the APP-SERVER starts — a queue drain, a resume auto-continue, a
//     goal continuation — runs at the THREAD's effort and never sees our
//     pending value. Printing `effort` there is how a conversation codex ran at
//     'ultra' (its own rollout turn_context, 21/21) got labelled 'xhigh' from a
//     stale spawn env, permanently: the merge fingerprint is `turn_context:<turn
//     id>` and ours is the EARLIER of the twins, so it also suppressed codex's.
// `threadEffort` = the app-server's own word for this thread (thread/start |
// resume | fork reply `reasoningEffort`, `thread/settings/updated`, and our own
// accepted commands). `turnEffort` = what the ACTIVE turn is running at.
let threadEffort = '';
let turnEffort = '';
let turnStartsInFlight = 0; // our own turn/start calls awaiting a reply (= the next turn/started is OURS)
let activeTurnOwned = false;
const backendPermissionMode = process.env.CODEX_WEBUI_PERMISSION_MODE || 'default';
// ── RESPONSE STYLE / PERSONALITY (2.369.58) ──
// codex's `Personality` enum, read out of `codex app-server
// generate-json-schema --experimental` on 0.153.4: exactly none | friendly |
// pragmatic. THE UNSET RULE: an EMPTY value means the user made no choice and
// the key is then NEVER put on thread/start | thread/resume | turn/start — the
// agent keeps whatever ~/.codex/config.toml says. (Until 2.369.58 the wrapper
// hardcoded 'pragmatic' into both calls and silently overrode every user's own
// config; 'none' is a REAL codex value meaning "no persona", so it can only
// ever arrive from an explicit pick.) Mutable: `set-response-style` applies it
// LIVE through thread/settings/update.
const PERSONALITY_VALUES = ['none', 'friendly', 'pragmatic'];
let personality = PERSONALITY_VALUES.includes(process.env.CODEX_WEBUI_PERSONALITY || '')
  ? process.env.CODEX_WEBUI_PERSONALITY : '';
let styleTaken = personality, styleBefore = '';   // the last one the program took; …and what the thread had as the first of those that are out went
const isFork = process.env.CODEX_WEBUI_FORK === '1';
const forkedFromEnv = process.env.CODEX_WEBUI_FORKED_FROM || '';
const forkedFrom = forkedFromEnv ? forkedFromEnv.split(',').filter(Boolean) : [];
const baseCwd = process.env.CODEX_WEBUI_CWD || process.cwd();
// ── REMOTE MODE (2.139.0, B-0588 — mirrors chat-wrapper.js 2.124.0) ──
// env VIBESPACE_REMOTE_SID set by the server for remote codex chat: the child
// is `ssh → vibespace-remote-keeper run <sid> __VS_OFFSET__ -- codex app-server`.
// The keeper is a content-agnostic byte pipe, so bidirectional JSON-RPC rides
// it fine; byte-offset replay redelivers missed responses/server-requests
// exactly once. The HANDSHAKE (initialize/startThread) runs ONCE per wrapper
// lifetime — a transport reconnect respawns ssh only, never re-initializes
// (the remote app-server keeps its state; re-running thread/start would fork).
const REMOTE_SID = process.env.VIBESPACE_REMOTE_SID || '';
let remoteOffset = 0;      // bytes consumed from the keeper buffer (byte-exact)
let remoteExited = null;   // set by the _remote_exit sentinel = codex REALLY ended
let remoteMayRun = null;   // B-0bd4 U2: {pid, why} from the keeper's _remote_mayrun mark — codex MAY still run on the host
let remoteExitSignal = null; // the sentinel's `signal` (B-3052 r3): the app-server's signal death ON THE HOST
let reconnectAttempts = 0;
let reconnectTimer = null;
let shuttingDown = false;
const outQueue = [];       // outbound JSON-RPC lines queued while the pipe is down
let permissionMode = backendPermissionMode;
// BACK INTO A RUN THAT STOOD THERE ALREADY (B-a69b, the create's `heldSid`): what it runs with is its own, and nobody here has read it. So neither its resume nor a turn
// carries an approval, a sandbox or a name of this window's (each would be put on that run at the person's next message, a read-only one widened), and none is told as
// its own, until a person sets a mode in this window
let asItRuns = process.env.CODEX_WEBUI_AS_IT_RUNS === '1';
const intoARun = asItRuns;   // …and it was so as this window went back into it, whatever is picked since
let currentPermission = asItRuns ? NOT_READ : withToolsPick(resolvePermissionMode(permissionMode), process.env.CODEX_WEBUI_TOOLS_PICK || '');

// THE VERBS THIS BUILD SERVES — one list, read by the sidecar advert (what a
// LOCAL server reads) and by every `queue_changed` publication (what a REMOTE
// server reads: the sidecar lives on this machine, not on the orchestrator).
// It mirrors backend-caps `inputModes.queueVerbs` for codex; a wrapper older
// than a verb simply never names it, and the server refuses that verb for it.
const QUEUE_VERBS_SERVED = ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'];
// B-b79a: FROM WHEN ON A MODE PICKED HOLDS, said by the process that keeps it (round 772): this one runs the next message in it. A wrapper of an older build lives on over an update and
// does not, so the menu's sentence stands only where this word was said: in the side file (the attach) and with each list of the queue (a page that was there before the file)
const MODE_FROM = WAITS.modeFrom;

// THE PERMISSION-BEARING CONFIG KEYS this wrapper reports for the READ-ONLY
// "where does this rule come from" view (owner ruling 10). Mirrors
// CODEX_PERMISSION_KEYS in src/permission-rules.js — a list of its own
// here (written when this file had to run with no checkout beside it), which
// is exactly how the usage scanner drifted twice; the parity is pinned by
// scripts/test-codex-p2-wrapper.mjs.
// WHY THE SESSION'S OWN WRAPPER AND NOT A FRESH CHILD: `config/read` resolves
// a `sessionFlags` LAYER — the `-c` overrides this session was spawned with.
// A bounded `codex app-server` child started later cannot see them, so it
// would answer a different question than "what rules is THIS session under".
const PERMISSION_CONFIG_KEYS = ['approval_policy', 'approvals_reviewer', 'sandbox_mode', 'sandbox_workspace_write',
  'permissions', 'default_permissions', 'include_permissions_instructions'];
// Hard ceiling on the emitted record. A real store answered `config/read` with
// 378 origin keys (hundreds of them other projects' trust levels); this record
// rides the same journal every message does, so it is capped and SAYS when it
// was capped rather than growing without bound (2.369.50's byte-limit law).
const PERMISSION_RULES_MAX_BYTES = 32 * 1024;

const meta = {
  pid: process.pid,
  startedAt: Date.now(),
  mode: 'chat',
  backend: 'codex',
  cwd: baseCwd,
  threadId: resumeId || null,
  threadName: sessionName || null,
  activeTurnId: null,
  streaming: false,
  model: model || '',
  modelProvider: 'openai',
  permissionMode: asItRuns ? '' : permissionMode,
  approvalPolicy: asItRuns ? '' : currentPermission.approvalPolicy,
  sandbox: asItRuns ? '' : currentPermission.sandbox,
  // THREE effort facts, never one (2.369.62): `effort` = the LIVE turn's (what
  // the popup must show for its messages), `effortNext` = the commanded value
  // the next turn will use, `threadEffort` = the app-server's own word for the
  // thread. They differ exactly when a user re-picks mid-turn — which is the
  // moment the old single field lied.
  effort: effort || '',
  effortNext: effort || '',
  threadEffort: '',
  tasks: {},
  pendingRequests: {},
  subagentMetas: [],
  // 0.153 multi-agent v2: agentPath → agentThreadId learned from this thread's
  // own subAgentActivity items (the ONLY live carrier of the child thread id;
  // the rollout persists the same fact as item_completed/SubAgentActivity).
  subagents: {},
  helpersOn: 0,   // row B-5418: how many of them work now (sayHelpers): what a hub that starts anew knows of them
  // THREAD GATE (B-7473): the app-server relays notifications for EVERY thread
  // it hosts — a sub-agent's agentMessage arrived here with the child's
  // threadId and was recorded as a ROOT assistant message (owner report: a
  // sub-agent's FINAL_ANSWER rendered as an ordinary reply, twice). Foreign-
  // thread notifications are dropped and COUNTED here; only a child's
  // agentMessage is kept, as an agent_message record attributed to the child.
  foreignDrops: { total: 0, threads: {} },
  // Capability advert (the 2.361.1/2.364.1 law: features gate on what THIS
  // process declares in the file THIS process writes, never on version guesses).
  // frameFile: the server may hand >64KB chat frames over as a `_frame_file`
  // pointer line (design-harness-plugins §1 P1 — the bypass used to exclude
  // codex BY BACKEND ID, so a multi-image paste rode raw pty stdin and could
  // be shredded exactly like the 79928a2b claude poisoning, silently).
  // threadScoped: every recorded item carries thread_id/turn_id and foreign
  // threads never become root messages (B-7473).
  // inputQueue: this wrapper OWNS the app-server's input queue — it publishes
  // `queue_changed` on every change and serves the `queue-op` stdin verb.
  // queueVerbs: WHICH verbs this build serves (the verb table of
  // backend-caps `inputModes.queueVerbs`). backend-caps says what the HARNESS
  // can do; this advert is the per-PROCESS truth for a long-lived wrapper that
  // predates a verb (the 2.361.1/2.364.1 law) — a server reading `inputQueue`
  // with no list must assume the pre-verb-table set, never the current one.
  // responseStyle: this wrapper serves `set-response-style` and applies it
  // LIVE (thread/settings/update). backend-caps `responseStyle.live` is what
  // the ws layer + the chip gate on; this advert is the per-PROCESS truth for
  // a wrapper spawned before the feature existed.
  // permissionRules: this wrapper serves the READ-ONLY `read-permission-rules`
  // stdin verb (config/read layers+origins). Per-PROCESS truth, same skew law
  // as responseStyle/inputQueue — an older wrapper never adverts it and the ws
  // layer refuses the verb for that session with a reason instead of writing a
  // frame it would drop silently.
  // queueResync: this wrapper serves `queue-resync` — "state your queue again,
  // out loud". The queue's ONLY channel to the orchestrator is `queue_changed`
  // on stdout, and stdout is an 800KB RING here (MAX_BUFFER, head-dropped), so
  // a server that restarts hours later rebuilds a normalizer that has never
  // seen one and reports an EMPTY queue it merely guessed. Same per-PROCESS
  // skew law as the adverts above: a wrapper spawned before this verb would
  // drop the frame silently and the server must not ask it.
  // resetCreditKey (lane reset-path): `codex-reset-credit` sends the server's idempotencyKey AND
  // reports `reset_credit_sent` when the consume leaves — the server hands a person's press only to
  // a wrapper that says so (an older one goes to the helper process instead)
  // resetCreditReadFirst (lane reset-path verify r8 T0, the owner's yes on ut-cdaa01aff0): `codex-reset-credit
  // {readFirst:true}` takes ONE account/rateLimits/read BEFORE the consume, pushes it as `rate_limits_updated
  // {beforeReset, idempotencyKey}` and consumes only on the server's `codex-reset-credit-go {go:true}` — a wrapper
  // without this advert ignores the flag and consumes at once (the server's dialog says which it will do)
  // peerThere (row B-60a0, r19526): …and for a program on another machine too: what comes while the link is down waits in the one line of B-a134. The hub writes no message to one that does not say it
  caps: { peerMessage: true, peerThere: true, frameFile: true, threadScoped: true, inputQueue: true, queueVerbs: QUEUE_VERBS_SERVED, responseStyle: true, permissionRules: true, queueResync: true, resetCreditKey: true, resetCreditReadFirst: true, receipts: true, modeFrom: MODE_FROM, ...(PH ? { hold: PH.HOLD_VERSION } : {}) },   // hold: src/program-hold.js
  // The response style (codex Personality) this session actually runs with.
  // '' = the user made no choice ⇒ the key is never sent and ~/.codex/config.toml
  // decides. Reported so Session Properties can name the EFFECTIVE value.
  personality,
  // The queue as last read from thread/queue/list (sidecar mirror; the live
  // consumer is the queue_changed event).
  queue: [],
};
{ const b = birthOf(process.pid); if (b) { meta.pidStart = b.start; meta.pidBoot = b.boot; if (b.unread) meta.pidBirth = 'unread'; } }   // its own birth, in its first record

let buffer = '';
const MAX_BUFFER = 800000;
let writeTimer = null;
// THE SAID JOURNAL (row B-cd4b, the wrapper's hold — 主开发 r1132; src/said-journal.js says the law): every record this wrapper SAYS
// is APPENDED to the file before it is said, between the timer's whole rewrites — a hub that restarts, or a kill of this process,
// never beats it. A tree without the module keeps the timer alone, and adverts no fence.
let SJ = null; try { SJ = require(path.join(__dirname, '..', '..', 'src', 'said-journal.js')); } catch { SJ = null; }
const JOURNAL = SJ ? SJ.create({ file: bufferFile, rewrite: () => { if (writeTimer) { clearTimeout(writeTimer); } persistBuffer(); }, say: log }) : null;
if (JOURNAL) meta.caps.fence = SJ.FENCE_VERSION;   // a restoring hub asks this wrapper's fence (session-stdout's gate)
const PIECES = SJ && SJ.createPieces ? SJ.createPieces({ write: putRecord, clock: now }) : null;   // a text that grows, joined for a tenth of a second (row B-f955)
// B-60a0 U4 (主开发 r14060): A MESSAGE THAT JUMPS THE QUEUE — the agent's head line, the words and the one kill road are src/jump-kill.js
// (PURE, every wrapper's); the advert names the levels this wrapper serves (U2's contract: the hub reads it). For a program on another
// machine «now» alone (r19526): each step of it is an ask that Codex answers, and its interrupt names the turn it means, so one that
// arrives late stops no other. By force there is not built: that needs an act of that machine's agent.
let JK = null; try { JK = require(path.join(__dirname, '..', '..', 'src', 'jump-kill.js')); } catch { JK = null; }
const JUMP_SERVED = !JK || typeof JK.jumpHead !== 'function' || typeof JK.jumpNoticeText !== 'function' ? [] : typeof JK.killWithDescendants === 'function' && !REMOTE_SID ? ['now', 'kill'] : ['now'];   // r14085 (5): «kill» — the one kill road is in the file
if (JUMP_SERVED.length) meta.caps.jumpLevels = JUMP_SERVED;
// THE FENCE (row B-cd4b — src/said-journal.js; the hub's half is src/server/session-stdout.js setupSessionPty `fence`): the answer to
// a restoring hub's `webui_fence` is in the file AT ITS PLACE before it is said; it rides the ring for FENCE_KEEP_MS, then leaves it
// (src/codex-message-manager.js skips the record).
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
let metaTimer = null, metaText = '';   // metaText: what this process wrote last
let nextId = 1;
let pendingRequests = new Map();
let pendingServerRequests = new Map();
let child = null;
let childExit = null;      // {code, signal} of the LAST child exit, null while a child runs (B-3052 r3)
let stdoutBuf = '';
let stdinBuf = '';
let currentTurnId = null;
let lastReasoningByItem = new Map();
let itemState = new Map();
let markReady = null;
let markReadyFailed = null;
const readyPromise = new Promise((resolve, reject) => {
  markReady = resolve;
  markReadyFailed = reject;
});

// r4563 + r4578 (主开发's rulings — A BUFFER IS NOT A DURABLE RECORD): the buffer file asks NO sync on any road — the timer's (where
// the journal does not stand: schedulePersist), the exit flushes and the journal's rewrite (the buffer too). Every road's write and close are judged
function persistBuffer() {
  writeTimer = null;
  // B-cd4b (ALSO CURED): tmp + rename, as the claude wrapper's — a restarting hub that read this file between an in-place write's
  // truncate and its bytes restored an EMPTY or half history; the said journal's descriptor named the file the rename replaced
  const tmp = `${bufferFile}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(bufferFile), { recursive: true });
    renameSynced(tmp, bufferFile, buffer, { where: 'the codex buffer', say: log, sync: false });   // B-bcb8 unit B; r4578: a buffer asks no sync, its write and close judged
    if (JOURNAL) JOURNAL.rewritten();
  } catch { try { fs.unlinkSync(tmp); } catch {} }
}

// replaced, never rewritten in place (ci358-reds item 7): a hub read between writeFileSync's truncate and its bytes saw an
// EMPTY sidecar (wrapperCaps 'no-sidecar') — the temp file is renamed over it, a reader sees the old record or the new
function persistMeta() {
  metaTimer = null;
  const text = JSON.stringify(meta); if (text === metaText) return;   // nothing in it changed: nothing written, nothing synced (row B-f955)
  const tmp = `${metaFile}.${process.pid}.tmp`;
  try {
    fs.mkdirSync(path.dirname(metaFile), { recursive: true });
    renameSynced(tmp, metaFile, text, { where: 'the session meta sidecar', say: log });   // B-bcb8 unit B: synced before its name
    metaText = text;
  } catch { try { fs.unlinkSync(tmp); } catch {} }
}

/** the whole file, soon: where a line of the ring was `edited`, or the journal does not stand (src/said-journal.js `stands`: a line that was appended is in the file already) */
function schedulePersist(edited = false) {
  if (!edited && JOURNAL?.stands?.()) return;   // (an older src/said-journal.js, in the middle of an update, knows no such word: its timer writes)
  if (!writeTimer) writeTimer = setTimeout(persistBuffer, Date.now() - lastReceiptAt < FOLLOWED_MS ? 250 : 1000);   // a person's CLI follows the buffer (it asked for a receipt lately): its replies land in 250 ms
}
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

function scheduleMeta() {
  if (!metaTimer) metaTimer = setTimeout(persistMeta, 200);
}
/** …at once: what the hub gives back from this file if this process is ended in the next instant (`left`) */
function writeMetaNow() { if (metaTimer) clearTimeout(metaTimer); persistMeta(); }

function send(payload) {
  const line = JSON.stringify(payload);
  if (!child?.stdin?.writable || !linkTakes) {
    // remote: the ssh pipe is down — queue and flush after reconnect (the old
    // silent drop lost approvals/turn starts). Local: preserve old behavior.
    if (REMOTE_SID && !shuttingDown && outQueue.length < 200) outQueue.push(line);
    return;
  }
  writeLine(line);
}
/** ONE line into the transport (主开发 r7736). Its write's ERROR — a transport gone before or while the line went (EPIPE) — is never the
 *  wrapper's end: remote, the line goes back to the queue the reconnect flushes (the road a pipe found down already takes); local, the
 *  child's exit, which follows, says it as before. (The transport's input carries an error listener from its spawn, startChild: an
 *  input stream's error with no listener ended the whole wrapper with 1, before its reconnect.) */
function writeLine(line) {
  const given = { line, back: false };
  if (REMOTE_SID && !linkHeard) unheard.push(given);   // B-a134: it goes back if this try ends before it answered (scheduleReconnect)
  child.stdin.write(`${line}\n`, (err) => {
    if (!err || given.back) return;
    given.back = true;
    const requeue = REMOTE_SID && !shuttingDown && outQueue.length < 200;
    log(`transport input: ${(err && (err.code || err.message)) || err} — ${requeue ? 'the line is queued for the reconnect' : 'left to the child\'s exit'}`);
    if (requeue) outQueue.push(line);
  });
}

// the reset-credit consume's per-try answer budget (a suite shortens it to
// drive the one same-key retry without waiting 30 s)
const RESET_CREDIT_CONSUME_TIMEOUT_MS = Math.max(50, Number(process.env.VIBESPACE_CODEX_RESET_TIMEOUT_MS) || 30000);
// the wait for the server's verdict on the read taken BEFORE a consume (verify r8 T0): no verdict in time ⇒ NO consume
// (`reset_credit_result {skipped, why:'no-verdict'}`) — a press nobody judged never spends; a suite shortens it
const RESET_CREDIT_GO_TIMEOUT_MS = Math.max(50, Number(process.env.VIBESPACE_CODEX_RESET_GO_TIMEOUT_MS) || 25000);
// THE MINUTE OF A PRESS THAT READS FIRST (2026-12-23, 主开发 r15968 — money): a read fails within 20 s and a verdict is waited for 25 s, so
// a wrapper that comes to its consume later than this STOOD on the way (its process, its own record file's disk). By then the server may
// have said «never sent, nothing was spent» and the person pressed again: sent now it is a SECOND credit. So it sends nothing and says so
// (`skipped`, why `read-late`). The belt under the server's own yes (r15989), and the whole rule where an older server is not asked after a
// failed read. This process's own clock, both of its hands (a machine that slept moves one of them); a suite shortens it
const RESET_CREDIT_LATE_MS = Math.max(50, Number(process.env.VIBESPACE_CODEX_RESET_LATE_MS) || 60000);
const resetCreditGoWaiters = new Map(); // idempotencyKey → resolve({go, why})
// timeoutMs null (r12881 law 1): NO DEADLINE OF OURS — the ask is answered by the app-server, or ended by its exit / a person's cancel
// r14869: THE THREAD ASKS — the reply's thread id is taken AT THE REPLY's OWN LINE (takeChildLine's reply branch, takeThreadAtReply),
// before the next line of its chunk is judged; the ask's own continuation then adopts the whole reply (the same id, its other values).
// A reply that meets no waiting ask takes nothing: an ask whose bound expired (its entry deleted below), a resume whose load ended
// (endResumeLoad drops its entry: a superseded ask), a line of a process the kill ended (its listeners removed, jumpRestartGo)
const THREAD_ASKS = new Set(['thread/start', 'thread/resume', 'thread/fork']);
// r14879 (2): when the reply CHANGES the held id (a fork; a resume that answers another id; the first start, none held), the record that
// re-points the hub (updateMetaFromThread's session_meta + wrapper_meta) goes out HERE, before any follower of the chunk is filed — a
// program build that sends no announcement after a fork's reply would otherwise have the fork's lines (a usage count among them) filed
// under the parent's key. The ask's continuation writes it again with the same values
const effortTaken = new WeakSet();   // replies whose effort was taken at their own line: what stands behind them in the same piece is newer than they are
function takeThreadAtReply(result) {
  const tid = asString(result?.thread?.id);
  if (!tid) return;
  const changed = tid !== meta.threadId;
  meta.threadId = tid;
  if (changed) updateMetaFromThread(result);
  if (asString(result.reasoningEffort)) { meta.threadEffort = threadEffort = result.reasoningEffort; levelDoubt = false; }
  effortTaken.add(result);
}
/** `over`, where there is one, hears the answer AT ITS OWN LINE (the error, or none and what was answered): what the promise begins runs a step later, behind every line that came in the same piece */
function request(method, params, timeoutMs = 30000, over = null) {
  if (method === 'thread/settings/update') tells++;   // B-b79a (mayQueue)
  const id = nextId++, ask = { id, method, params };
  const heard = (err, value) => { if (over) try { over(err, value); } catch (e) { log(`${method}: what hears its answer failed: ${(e && e.message) || 'error'}`); } };   // …and the promise ends all the same: a throw here would end the reading of the program's lines
  if (method !== 'turn/interrupt' || linkTakes) send(ask);   // B-a134: a Stop's ask waits for no link: once it is read the turn it names is asked anew, where it still runs (linkReadOn, stopAgain)
  const asked = new Promise((resolve, reject) => {
    const timeout = timeoutMs == null ? null : setTimeout(() => {
      pendingRequests.delete(id);
      if (outQueue.length || unheard.length) {   // B-a134: it waited for the link the whole time; what is said to have failed is never done later
        const line = JSON.stringify(ask), at = outQueue.indexOf(line); if (at >= 0) outQueue.splice(at, 1);
        for (const g of unheard) if (g.line === line) g.back = true;
      }
      const late = Object.assign(new Error(`${method} timed out after ${timeoutMs}ms`), { unanswered: method });
      heard(late);
      reject(late);
    }, timeoutMs);
    pendingRequests.set(id, {
      method,
      resolve: (value) => {
        clearTimeout(timeout);
        heard(null, value);
        resolve(value);
      },
      reject: (err) => {
        clearTimeout(timeout);
        heard(err);
        reject(err);
      },
    });
  });
  asked.askId = id;   // r14869: the ask's own entry, for a superseded ask to be dropped by (endResumeLoad)
  return asked;
}
/** MONEY (B-6b6b): a start, or a place in the program's own queue, that was asked for and NOT ANSWERED: whether the message runs is not known, so its words go back as what may be a repeat and
 *  its unit stays counted. What the program refuses bears a code, and did not run */
const mayRun = (e) => ['turn/start', 'thread/queue/add'].includes(e.unanswered) || undefined;

function notify(method, params) {
  send({ method, params });
}

function record(type, payload) {
  writeRecord({ timestamp: now(), type, payload });
}

function resolveThreadName(payload = {}) {
  return asString(
    payload?.thread?.name
    || payload?.name
    || payload?.threadName
    || payload?.session_name
    || payload?.sessionName,
  );
}

function updateMetaFromThread(resp) {
  const thread = resp?.thread || {};
  const threadId = thread.id || meta.threadId;
  const threadSource = thread.source || 'appServer';
  const threadName = resolveThreadName(resp) || resolveThreadName(thread) || meta.threadName || sessionName;
  meta.threadId = threadId;
  meta.threadName = threadName || null;
  // a model the USER chose (spawn env or set-model) is pinned: the app-server's
  // thread.model is the thread's START model and must not silently revert a
  // mid-conversation switch on resume/rename (2.369.32, owner report)
  meta.model = meta.modelPinned ? (meta.model || resp?.model || thread.model || '') : (resp?.model || thread.model || meta.model);
  meta.modelProvider = resp?.modelProvider || thread.modelProvider || meta.modelProvider;
  meta.cwd = resp?.cwd || thread.cwd || meta.cwd;
  meta.approvalPolicy = typeof resp?.approvalPolicy === 'string' ? resp.approvalPolicy : meta.approvalPolicy;
  // THIS thread's own agent path — the reference point that makes an
  // agentMessage inbound or outbound (meta.agentPath is read in the agentMessage
  // and foreign-thread paths; it was READ but never assigned until B-7473 integration 2026-09-06).
  // 0.153.4's Thread struct carries agentNickname / agentRole / parentThreadId
  // but NO agentPath (checked against the installed binary's serde field list),
  // so this only fills in if a later version adds it — the reads keep their
  // '/root' default, which is what a VibeSpace-spawned thread always is (we
  // never spawn a sub-agent thread ourselves; a RESUMED sub-agent conversation
  // gets the real path from codex's own session_meta at line 0 of its rollout).
  if (asString(thread.historyMode)) meta.historyMode = asString(thread.historyMode);   // B-437e unit 3a: thread/revert serves a paginated thread alone — the thread's own word
  const replyAgentPath = asString(resp?.agentPath || resp?.agent_path || thread.agentPath || thread.agent_path);
  if (replyAgentPath) meta.agentPath = replyAgentPath;
  if (!asItRuns) meta.permissionMode = permissionMode;   // B-a69b: back in a run that stood there, this window's own is not what that one runs with
  // THE APP-SERVER'S OWN WORD for this thread's effort (Thread.reasoningEffort /
  // ThreadResumeResponse.reasoningEffort, 0.153.4). It is the effort every turn
  // the APP-SERVER starts will run at — not necessarily the one we would send.
  if (typeof resp?.reasoningEffort === 'string' && resp.reasoningEffort && !effortTaken.has(resp)) {
    threadEffort = resp.reasoningEffort;
    meta.threadEffort = threadEffort;
  }
  // EXPLICIT EFFORT ON EVERY TURN (B-21e4 item 4, the effort twin of the
  // modelPinned rule): with no COMMANDED effort (spawn env / set-effort) adopt
  // the thread's own current effort from the start/resume/fork response
  // (`reasoningEffort`, 0.153.4 bindings) so every turn/start carries an
  // explicit `effort` — the app-server's per-thread defaults can then never
  // flip a resumed conversation (0.153.4: gpt-6-astra defaults to LOW when
  // config.toml names no model). A later set-effort still wins (it rewrites
  // `effort`); a set-effort back to '' deliberately hands the choice back.
  if (!effort && typeof resp?.reasoningEffort === 'string' && resp.reasoningEffort) { effort = resp.reasoningEffort; meta.effortAdopted = effort; }
  meta.effortNext = effort || threadEffort || '';
  // LIVE-TWIN CORRECTION (2.369.62): the resume reply can land AFTER the
  // app-server has already pushed `turn/started` for a turn it auto-continued —
  // that is the incident's exact stdout order (goal_cleared, turn/started, then
  // the thread/resume reply, all inside one millisecond). The turn_context we
  // synthesized a moment ago could only quote the spawn env; now we know what
  // the thread actually runs at, so re-state THIS turn's context. Same turn id
  // ⇒ no new turn for any reader (the normalizer bumps turnIndex on a CHANGED
  // id, the merge folds a repeat into the first copy).
  // Only by a reply that SAYS an effort (row B-34c7): a new name comes through here too, and by then the thread may have been told another
  // one, picked for what comes next; the turn that runs keeps the one it began at.
  if (asString(resp?.reasoningEffort) && threadEffort && meta.activeTurnId && !activeTurnOwned && turnEffort !== threadEffort) {
    noteTurnEffort(threadEffort, 'thread-reply');
  }
  record('session_meta', {
    id: threadId,
    timestamp: now(),
    cwd: meta.cwd,
    originator: 'webui',
    cli_version: process.env.CODEX_WEBUI_CLI_VERSION || null,
    source: threadSource,
    model: meta.model,
    model_provider: meta.modelProvider,
    session_name: meta.threadName,
    permissionMode: meta.permissionMode,
    // Newer codex resumes keep the SAME thread id (no fork) — the env chain
    // built at spawn assumed a fork and includes the resume target, so drop
    // our own id to avoid a self-referencing fork chain (it made discovery
    // hide the thread from the session list after termination)
    forked_from: (() => { const c = [...new Set(forkedFrom)].filter((id) => id !== meta.threadId); return c.length ? c : undefined; })(),
    // codex's OWN fork parent (thread/fork → Thread.forkedFromId in the 0.153.4
    // bindings), echoed so the wrapper's copy of the meta names it too. The
    // fork BOUNDARY ordinal is not on the wire — the rollout's own session_meta
    // (history_base / forked_from_ordinal_exclusive) is its only source and
    // extractCodexThreadMeta reads it from the file.
    forked_from_id: thread.forkedFromId || thread.forked_from_id || undefined,
    agent_role: thread.agentRole || null,
    agent_nickname: thread.agentNickname || null,
    // only when the server actually told us (never a guessed '/root': the
    // normalizer's FIRST session_meta wins, and a wrong one would flip every
    // inbound message to outbound)
    agent_path: meta.agentPath || undefined,
  });
  recordWrapperMeta();
  scheduleMeta();
}

/** The wrapper's own status record — emitted on every thread reply AND whenever
 *  a per-session knob changes (set-effort / set-model), because it is the only
 *  live carrier of facts the app-server never repeats. `activeTurnId` rides it
 *  deliberately: the merge fingerprint is `wrapper_meta:<thread>:<activeTurnId>`,
 *  so a per-turn refresh survives a history rebuild instead of collapsing onto
 *  the boot copy. */
function recordWrapperMeta() {
  // The SIDECAR's `effort` is read as "what this session is running at"
  // (codex-session-store.chatStatus) — keep it on the same one definition as
  // the record below, or a resumed session with no turn yet reports the spawn
  // env forever (updateMetaFromThread used to assign the thread's own
  // reasoningEffort straight into meta.effort; that assignment now lives here,
  // where `threadEffort` is one of the three ranked facts).
  meta.effort = liveTurnEffort();
  record('wrapper_meta', {
    threadId: meta.threadId,
    threadName: meta.threadName,
    model: meta.model,
    permissionMode: meta.permissionMode,
    approvalPolicy: meta.approvalPolicy,
    sandbox: meta.sandbox,
    contextWindow: meta.contextWindow || 0,
    activeTurnId: meta.activeTurnId || null,
    slashCommands: SLASH_COMMANDS, // the wrapper-served commands (chat-input autocomplete)
    // TWO honest effort facts (2.369.62): what the live turn RUNS at, and what
    // the next one WILL run at. A client attaching mid-turn reads both from
    // this record — no rollout re-read, no waiting for the next turn_context.
    effort: liveTurnEffort() || null,
    effortNext: effort || threadEffort || null,
    ...(meta.threadId ? { historyMode: historyWord() } : {}),
  });
}

/** The effort the ACTIVE (or most recent) turn is running at — the value the
 *  message-meta popup must show for that turn's messages. */
function liveTurnEffort() {
  return turnEffort || (turnUnder ? '' : threadEffort || effort || '');
}

function buildTurnContext(turnId) {
  const under = turnUnder || { ...threadUnder(), ...(itsOwn.id === turnId ? { permission: itsOwn.permission } : {}) };   // THE ONE BOOK of what a turn runs under. A turn of ours: what its message came in under (`standing`), whatever was picked since; one the program began: what the thread was told, its mode as it stood when the turn began (this record may be written again while it runs, and a mode told since is the next one's)
  return {
    turn_id: turnId,
    cwd: meta.cwd,
    approval_policy: under.permission === NOT_READ && asItRuns ? meta.approvalPolicy : under.permission.approvalPolicy,
    sandbox_policy: under.permission.sandboxPolicy,
    ...(under.permission === NOT_READ ? {} : { told: { approvalPolicy: under.permission.approvalPolicy, sandbox: under.permission.sandbox } }),   // …the same for the hub's own doors (src/mode-reach.js codexHears), which read this one alone: a wrapper of an older start names in those two the mode PICKED. None where nobody read it (NOT_READ)
    model: under.model || under.on || model || '',
    modelPinned: !!model,
    wrapper: true, // this copy is SYNTHESIZED — codex's own turn_context outranks it (merge fold)
    // THIS TURN's effort, never the pending one (2.369.62). `effort_next` is
    // stated only when a re-pick is waiting for the next turn — a reader that
    // sees both can say "running at X, switching to Y" instead of guessing.
    effort: liveTurnEffort() || null,
    ...(effort && effort !== liveTurnEffort() ? { effort_next: effort } : {}),
    summary: 'none',
  };
}

/** Restate the ACTIVE turn's context because we learned its real effort late
 *  (the resume-reply race) — same turn id, so no reader sees a new turn. */
function noteTurnEffort(next, why) {
  const value = String(next || '');
  if (!meta.activeTurnId || value === turnEffort) return;
  const prev = turnEffort;
  turnEffort = value;
  meta.effort = turnEffort;
  record('turn_context', buildTurnContext(meta.activeTurnId));
  recordWrapperMeta();
  scheduleMeta();
  log(`turn ${meta.activeTurnId} effort corrected ${prev || '(none)'} → ${turnEffort} (${why})`);
}

/** B-437e unit 3a: what kind of thread this is («paginated»: it can be taken back; 'unsaid': the program names none). Every record that names the
 *  thread says it: one without it is an older wrapper's. And a turn's end does: this output is a ring, and the end of the last turn stays in it */
const historyWord = () => meta.historyMode || 'unsaid', TURN_ENDS = new Set(['task_complete', 'turn_aborted', 'task_failed']);
function emitTaskEvent(type, payload = {}) {
  record('event_msg', { type, ...payload, ...(TURN_ENDS.has(type) ? { webui_history_mode: historyWord() } : {}) });
  if (TURN_ENDS.has(type)) { JOURNAL?.rest?.(() => !!meta.activeTurnId); schedulePersist(); }   // the file is let go between turns (row B-f955); where that was refused, and the whole write behind it too, the timer writes
}

/** a piece of a text that grows (an answer, its thinking, a command's output): `at` = the item it is of. Joined with those right behind it (src/said-journal.js createPieces) */
function emitPiece(type, at, delta) {
  const make = (text, came) => ({ timestamp: came, type: 'event_msg', payload: { type, ...at, delta: text } });
  if (PIECES) PIECES.add(`${type}\n${Object.values(at)[0]}`, delta, make); else writeRecord(make(delta, now()));
}

function trackTask(callId, patch) {
  if (!callId) return;
  const next = { ...(meta.tasks[callId] || {}), ...patch };
  // Completed/failed tasks are dropped (mirrors chat-wrapper, which deletes on
  // task_notification) — meta is re-serialized to disk on every change, so a
  // monotonically growing tasks map made each write larger forever
  if (next.status === 'completed' || next.status === 'failed') delete meta.tasks[callId];
  else meta.tasks[callId] = next;
  scheduleMeta();
}

// ── Item context + thread gate (B-7473) ──
// Every item notification names its thread + turn (ItemStartedNotification /
// ItemCompletedNotification = {item, threadId, turnId, …} in the 0.153.4
// bindings); the handlers below run synchronously, so the current item's
// context rides a module variable and lands on every record as thread_id /
// turn_id (stripped from the merge fingerprint + record key by the readers).
let itemCtx = { threadId: null, turnId: null };
function recordItem(payload) {
  const ctx = {};
  if (itemCtx.threadId) ctx.thread_id = itemCtx.threadId;
  if (itemCtx.turnId) ctx.turn_id = itemCtx.turnId;
  record('response_item', { ...payload, ...ctx });
}
// THE GATE IS INVERTED (B-7473 integration 2026-09-06): the app-server relays notifications for
// EVERY thread it hosts, so the question is not "is this method in my list of
// thread-scoped methods" (a list is a whitelist that goes stale — `error`,
// `thread/compacted`, `thread/queue/changed` and `turn/diff/updated` all carry
// threadId in the 0.153.4 bindings and were all MISSING from the first cut, so
// a CHILD's error became the ROOT's task_failed + system card + turn_complete).
// The question is: does THIS notification name a thread, and is it mine?
//   params.threadId present && !== meta.threadId  ⇒ FOREIGN (unless allowlisted)
//   no threadId, or equal, or meta.threadId not known yet (the thread/start
//   reply is still in flight)                     ⇒ ours, handled as before.
// A child's agentMessage is KEPT as an attributed agent_message record and a
// child's error becomes a collab activity row; everything else is dropped +
// counted in meta.foreignDrops.
// Allowlist: methods whose threadId names something OTHER than the conversation
// scope and must be processed anyway. thread/started + thread/resumed are NOT
// here: they are judged ABOVE the gate by their own rule (r14864 — they update
// the meta only for the thread held; the replies to our own asks teach the id).
// Empty today; a new method goes in here only with a reason.
const THREAD_ID_NOT_SCOPE = new Set([]);
function foreignThreadOf(params) {
  const tid = asString(params?.threadId || params?.thread_id);
  return tid && meta.threadId && tid !== meta.threadId ? tid : null;
}
const foreignLogged = new Set();
function agentPathForThread(tid) {
  for (const [p, id] of Object.entries(meta.subagents || {})) if (id === tid) return p;
  return null;
}
function noteForeignDrop(method, tid, what) {
  const fd = meta.foreignDrops || (meta.foreignDrops = { total: 0, threads: {} });
  fd.total++;
  const t = fd.threads[tid] || (fd.threads[tid] = { dropped: 0, agentMessages: 0, agentPath: null });
  if (what === 'agent_message') t.agentMessages++; else t.dropped++;
  if (!t.agentPath) t.agentPath = agentPathForThread(tid);
  if (!foreignLogged.has(tid)) {
    foreignLogged.add(tid);
    log(`notification from another thread ${tid}${t.agentPath ? ` (${t.agentPath})` : ''} via ${method}${what ? ' / ' + what : ''} — not this conversation; gated (later ones only counted in meta.foreignDrops)`);
  }
  scheduleMeta();
}
function noteSubagent(item) {
  const p = asString(item.agentPath || item.agent_path), tid = asString(item.agentThreadId || item.agent_thread_id);
  if (!p || !tid) return;
  const kind = asString(item.kind); if (kind === 'started') helperIs(tid, true); else if (HELPER_ENDS.has(kind)) helperIs(tid, false);   // (a message to one begins no turn of it by itself: its own line says that)
  if (meta.subagents[p] === tid) return;
  meta.subagents[p] = tid;
  scheduleMeta(); sayHelpers();
}
/** WHICH OF ITS HELPERS WORK NOW (row B-5418), by the program's own word: a helper is a thread, its turn begins and ends, and it says so to whoever holds the one that started it; beside that its spawn, a message to it and its end stand in this conversation as
 *  activity. The whole list is said each time it is another (as Claude says its own), so nobody has to add up begins and ends, and a hub that starts anew reads the last one. Only threads that were named as helpers of this conversation are in it */
const HELPER_ENDS = new Set(['completed', 'interrupted', 'errored', 'closed', 'shutdown']), helpersOn = new Set(); let helpersSaid = '[]';
function helperIs(tid, on) { if (on === helpersOn.has(tid)) return; if (on) helpersOn.add(tid); else helpersOn.delete(tid); sayHelpers(); }
function sayHelpers() {
  const threads = Object.entries(meta.subagents || {}).filter(([, tid]) => helpersOn.has(tid)).map(([p, tid]) => ({ id: tid, path: p })), line = JSON.stringify(threads);
  if (line === helpersSaid) return; helpersSaid = line; meta.helpersOn = threads.length; scheduleMeta(); record('event_msg', { type: 'webui_helpers', threads });
}
/** …by one line of another thread: does its turn run from here on (true), or no more (false)? null: it tells nothing of that */
function helperRuns(method, params) {
  if (method === 'turn/started') return true; if (method === 'turn/completed' || method === 'thread/closed') return false;
  if (method !== 'thread/status/changed') return null; const t = asString(params?.status?.type); return t === 'active' ? true : t ? false : null;
}
// The agent_message record — the rollout's own shape for sub-agent ↔ root
// chatter ({author, recipient, content:[input_text envelope]}) plus the fields
// only the live side knows: the item id (dedup against the rollout twin), the
// author's thread, and msg_type/phase (a child's final_answer IS the
// FINAL_ANSWER the rollout later stores in plaintext; commentary = MESSAGE).
function recordAgentMessage({ id, threadId, turnId, author, recipient, text, phase, delivery, envelope }) {
  record('response_item', {
    type: 'agent_message',
    id,
    thread_id: threadId || null,
    turn_id: turnId || null,
    author,
    recipient,
    content: [{ type: envelope ? 'input_text' : 'output_text', text }],
    phase: phase || null,
    delivery: delivery || null,
    msg_type: envelope ? envelope.msgType : (phase === 'final_answer' ? 'FINAL_ANSWER' : 'MESSAGE'),
  });
}
// Monotonic suffix for the synthesized foreign-error id: `Date.now()` alone is
// NOT unique (two child failures inside one millisecond shared an id, and any
// id-keyed dedupe downstream would then swallow the second — round-5).
let foreignErrorSeq = 0;
function handleForeignThreadNotification(method, params, tid) {
  const item = params?.item, runs = helperRuns(method, params); if (runs !== null) helperIs(tid, runs);
  // A CHILD's failure is the CHILD's: it must never become this conversation's
  // task_failed (which the client renders as a failed turn + a system card and
  // which ends the root's streaming state). It is recorded as a collab activity
  // row instead — the agent errored, with the message on the row's hover.
  if (method === 'error') {
    const msg = asString(params?.message || params?.error?.message) || 'error';
    record('event_msg', {
      type: 'sub_agent_activity',
      event_id: `foreign-error-${tid}-${Date.now()}-${++foreignErrorSeq}`,
      occurred_at_ms: Date.now(),
      agent_thread_id: tid,
      agent_path: agentPathForThread(tid) || '',
      kind: 'errored',
      detail: msg.slice(0, 300),
      thread_id: meta.threadId || null,
    });
    noteForeignDrop(method, tid, 'error');
    return;
  }
  if (method === 'item/completed' && item?.type === 'agentMessage') {
    const text = asString(item.text) || itemContentText(item);
    if (text) {
      recordAgentMessage({
        id: item.id, threadId: tid, turnId: params?.turnId || null,
        author: agentPathForThread(tid) || tid, recipient: meta.agentPath || '/root',
        text, phase: item.phase, delivery: item.delivery, envelope: null,
      });
      noteForeignDrop(method, tid, 'agent_message');
      return;
    }
  }
  if (item?.type === 'subAgentActivity') noteSubagent(item); // a grandchild's path→thread is still worth knowing
  noteForeignDrop(method, tid, item?.type || null);
}

function handleItemStarted(item, itemId) {
  const type = item.type;
  itemState.set(itemId, { type, item, startedAt: Date.now(), turnId: itemCtx.turnId || currentTurnId || null });   // r14303: the turn it began in (a command still open at a «now» stop)
  if (type === 'reasoning') { record('event_msg', { type: 'webui_reasons', on: true, item_id: itemId }); return; }   // row B-5418: a thought of which no word is said is seen by this alone
  if (type === 'commandExecution') {
    const command = asString(item.command) || asArray(item.command).join(' ');
    const input = { command, cwd: item.cwd || meta.cwd };
    recordItem({
      type: 'function_call',
      name: 'exec_command',
      arguments: JSON.stringify(input),
      call_id: itemId,
    });
    emitTaskEvent('exec_command_begin', { call_id: itemId, command, cwd: item.cwd || meta.cwd });
    return;
  }
  if (type === 'fileChange') {
    const input = { reason: item.reason || '', changes: item.changes || null, grantRoot: item.grantRoot || null };
    recordItem({
      type: 'function_call',
      name: 'apply_patch',
      arguments: JSON.stringify(input),
      call_id: itemId,
    });
    emitTaskEvent('patch_apply_begin', { call_id: itemId, reason: item.reason || '' });
    return;
  }
  if (type === 'subAgentActivity') {
    // learn agentPath → agentThreadId as early as possible (a child's
    // agentMessage may arrive before this item's completed notification)
    noteSubagent(item);
    return;
  }
  if (type === 'collabAgentToolCall') {
    const tool = formatToolName(item.tool);
    // v2 CollabAgentToolCall carries prompt/model/reasoningEffort/receiverThreadIds
    // (no `input`); older shapes had input.description. The prompt is plaintext
    // here (the rollout stores it encrypted) — kept, it is what the user asked
    // the sub-agent to do.
    const input = { ...(item.input || {}), receiverThreadIds: item.receiverThreadIds || [] };
    if (item.prompt) input.prompt = item.prompt;
    if (item.model) input.model = item.model;
    if (item.reasoningEffort) input.reasoningEffort = item.reasoningEffort;
    recordItem({
      type: 'function_call',
      name: tool,
      namespace: 'collaboration',
      arguments: JSON.stringify(input),
      call_id: itemId,
    });
    emitTaskEvent('collab_agent_begin', {
      call_id: itemId,
      tool,
      description: item.agentNickname || item.agentRole || oneLine(item.input?.description || item.prompt || '').slice(0, 160),
      receiver_thread_ids: item.receiverThreadIds || [],
      agent_role: item.agentRole || '',
      agent_nickname: item.agentNickname || '',
    });
    if (tool === 'spawn_agent') {
      const metas = (item.receiverThreadIds || []).map((threadId) => ({
        threadId,
        description: item.input?.description || item.agentNickname || oneLine(item.prompt || '').slice(0, 120) || 'Agent',
        agentNickname: item.agentNickname || '',
        agentRole: item.agentRole || '',
      }));
      if (metas.length) {
        meta.subagentMetas = [...meta.subagentMetas.filter((entry) => !metas.some((m) => m.threadId === entry.threadId)), ...metas];
        scheduleMeta();
      }
    }
    trackTask(itemId, {
      id: itemId,
      type: 'agent',
      description: item.input?.description || item.agentNickname || item.agentRole || oneLine(item.prompt || '').slice(0, 120) || 'Agent',
      status: 'running',
      receiverThreadIds: item.receiverThreadIds || [],
    });
    return;
  }
  // LIVE VISIBILITY (P2): MCP / dynamic / web-search / image-view items were
  // only known from the rollout merge on re-attach — a live turn showed
  // minutes of "thinking…" while an MCP call ran. Record them as the
  // function_call / function_call_output twins the normalizer already
  // renders (names chosen so collapseKindOf lands in the right fold kind).
  if (type === 'mcpToolCall') {
    recordItem({ type: 'function_call', name: `mcp__${item.server || 'mcp'}__${item.tool || 'tool'}`, arguments: JSON.stringify(item.arguments ?? {}), call_id: itemId });
    emitTaskEvent('mcp_tool_call_begin', { call_id: itemId, server: item.server || '', tool: item.tool || '' });
    return;
  }
  if (type === 'dynamicToolCall') {
    recordItem({ type: 'function_call', name: item.namespace ? `${item.namespace}.${item.tool || 'tool'}` : (item.tool || 'dynamic_tool'), arguments: JSON.stringify(item.arguments ?? {}), call_id: itemId });
    return;
  }
  if (type === 'webSearch') {
    recordItem({ type: 'function_call', name: 'web_search', arguments: JSON.stringify({ query: item.query || '', action: item.action || null }), call_id: itemId });
    return;
  }
  // MEDIA + SLEEP (2.369.58): a generated image was INVISIBLE while streaming
  // (it only appeared after a re-attach merged the rollout) and a `sleep` had no
  // branch anywhere — a 20-minute deliberate wait read as a hang. Both open a
  // PENDING card here with the same input keys their completion carries, so the
  // live card and a rollout-only rebuild are the same object.
  if (type === 'imageGeneration') {
    recordItem({ type: 'function_call', name: 'image_gen', arguments: JSON.stringify({ prompt: asString(item.revisedPrompt), path: asString(item.savedPath) }), call_id: itemId });
    return;
  }
  if (type === 'sleep') {
    recordItem({ type: 'function_call', name: 'sleep', arguments: JSON.stringify({ durationMs: Number(item.durationMs) || 0 }), call_id: itemId });
    return;
  }
  if (type === 'enteredReviewMode') {
    emitTaskEvent('entered_review_mode', { item_id: itemId });
    return;
  }
  if (type === 'exitedReviewMode') {
    emitTaskEvent('exited_review_mode', { item_id: itemId });
  }
}

function handleItemCompleted(item, itemId) {
  try { _handleItemCompletedInner(item, itemId); } finally {
    // Per-item state would otherwise accumulate for the wrapper's lifetime
    itemState.delete(itemId);
    lastReasoningByItem.delete(itemId);
  }
}

function _handleItemCompletedInner(item, itemId) {
  const state = itemState.get(itemId) || {};
  const type = state.type || item.type;
  if (item.type === 'subAgentActivity' && type !== item.type) noteSubagent(item);   // (its id is that of the call that caused it: whose helper it is, and that it began, is heard all the same)
  // A USER MESSAGE ENTERING THE TURN (owner 2026-09-07: "我刚才在那个codex session
  // 里全给插入了，但是我只能看到我最后插入的一条消息"). `UserMessageThreadItem`
  // {type:'userMessage', id, clientId, content:UserInput[]} (0.153.4
  // generate-json-schema) is the app-server's OWN carrier for "this submission
  // is now part of the turn", and the ONLY live record of one we did not type:
  // the queue belongs to the THREAD, so a resumed thread inherits every queued
  // submission while this wrapper's queueMeta — and every bubble — starts
  // empty. Until now the kind fell off the end of this function with no branch
  // and no breadcrumb, so steering 25 inherited items produced 25 turns' worth
  // of work and ZERO bubbles.
  //   clientId ABSENT ⇒ the submission came through our own `turn/start` for
  //   words no page sent (a nudge, a peer's), or through somebody else's
  //   client — nothing to add. Same for one whose id we already recorded:
  //   handleInput wrote its bubble before the RPC.
  //   This notification is the LATE producer: the app-server has already
  //   persisted its own copy of the message when it sends it, so the record
  //   below is marked 'drained' and the reader lets it yield to that copy
  //   instead of doubling the bubble (a steer, which lands ~42s earlier, is
  //   marked 'steered' and never yields).
  if (type === 'userMessage') {
    recordInboundUserMessage(asString(item.clientId || item.client_id), userInputToContent(item.content), 'drained');
    return;
  }
  if (type === 'webSearch') {
    if (!state.type) handleItemStarted(item, itemId); // completed without a started (short call)
    // The v2 WebSearchItem is EMPTY at item/started (query '', action null) and
    // only complete here — so the completion is recorded in codex's OWN rollout
    // shape, `event_msg web_search_end {call_id, query, action, results}`, and
    // the normalizer renders it (query/action merged into the pending card's
    // input, results rendered as title — url / snippet). One renderer for the
    // live record and the rollout twin; key order mirrors codex-rs so the two
    // copies dedupe by fingerprint on re-attach. `results` is omitted when the
    // item has none (codex skips a None), `error` only when the item carries one.
    const ev = { call_id: itemId, query: asString(item.query), action: item.action && typeof item.action === 'object' ? item.action : null };
    if (Array.isArray(item.results)) ev.results = item.results;
    if (item.error) ev.error = typeof item.error === 'string' ? item.error : (item.error.message || JSON.stringify(item.error));
    emitTaskEvent('web_search_end', ev);
    return;
  }
  if (type === 'mcpToolCall' || type === 'dynamicToolCall') {
    if (!state.type) handleItemStarted(item, itemId); // completed without a started (rollout merge / short call)
    const failed = !!item.error || item.status === 'failed' || item.success === false;
    const out = item.error ? (item.error.message || JSON.stringify(item.error)) : (item.result ?? item.contentItems ?? item.results ?? '');
    recordItem({ type: 'function_call_output', call_id: itemId, output: typeof out === 'string' ? out : JSON.stringify(out), is_error: failed });
    return;
  }
  if (type === 'imageView') {
    // the rollout's own ImageView item carries a file:// URL and the normalizer
    // strips it — the live copy must render the SAME text or the one card
    // (same item id) rewrites itself on re-attach
    const p = String(item.path || '').replace(/^file:\/\//, '');
    recordItem({ type: 'function_call', name: 'view_image', arguments: JSON.stringify({ path: p }), call_id: itemId });
    recordItem({ type: 'function_call_output', call_id: itemId, output: `viewed ${p || 'image'}`, is_error: false });
    return;
  }
  if (type === 'imageGeneration' || type === 'sleep') {
    // Recorded in codex's OWN rollout spelling (`item_completed` with an
    // `Extension` item) — the same record the rollout persists and the same one
    // codex-thread-read synthesizes, so all three producers hit ONE card path
    // and the live copy converges with the rollout copy on the item id.
    // `item.result` — the 3 MB base64 PNG — is deliberately NOT carried: the
    // card names savedPath and the browser draws the file (2.369.35 law).
    const payload = type === 'imageGeneration'
      ? { type: 'Extension', kind: 'image_gen.generation', id: itemId, status: asString(item.status), revisedPrompt: asString(item.revisedPrompt), savedPath: asString(item.savedPath), failure: item.failure ?? null }
      : { type: 'Extension', kind: 'clock.sleep', id: itemId, durationMs: Number(item.durationMs) || 0 };
    record('event_msg', { type: 'item_completed', item: payload });
    return;
  }
  if (type === 'contextCompaction') {
    emitTaskEvent('context_compacted', { item_id: itemId, source: 'item' });
    return;
  }
  if (type === 'subAgentActivity') {
    // Own-thread sub-agent lifecycle (0.153 v2: {id, kind, agentThreadId,
    // agentPath}) → the live sub_agent_activity event the normalizer already
    // renders (same shape the 0.149 rollouts persisted; 0.153 rollouts carry
    // it as item_completed/SubAgentActivity — the normalizer routes both to
    // ONE card path). The path→thread map is what makes the child clickable.
    noteSubagent(item);
    record('event_msg', {
      type: 'sub_agent_activity',
      event_id: itemId,
      occurred_at_ms: Date.now(),
      agent_thread_id: asString(item.agentThreadId || item.agent_thread_id),
      agent_path: asString(item.agentPath || item.agent_path),
      kind: asString(item.kind),
      thread_id: itemCtx.threadId || meta.threadId || null,
    });
    return;
  }
  if (type === 'agentMessage') {
    const text = asString(item.text) || itemContentText(item);
    if (text) {
      const envelope = parseAgentEnvelope(text);
      // The ENVELOPE is the verified signal that this text was written FOR
      // another agent. `delivery === 'async'` is NOT (B-7473 integration 2026-09-06): on an
      // OWN-thread agentMessage it marks a question/async reply the user is
      // meant to read, and treating it as inter-agent DROPPED the text from the
      // transcript entirely (an asked question simply vanished).
      if (envelope) {
        // Written FOR another agent (inter-agent envelope) — an agent_message
        // record, never a root assistant message.
        recordAgentMessage({
          id: itemId, threadId: itemCtx.threadId || meta.threadId, turnId: itemCtx.turnId,
          author: envelope ? envelope.sender : (meta.agentPath || '/root'),
          recipient: envelope ? (envelope.taskName || meta.agentPath || '/root') : '',
          text, phase: item.phase, delivery: item.delivery, envelope,
        });
      } else {
        recordItem({
          type: 'message',
          role: 'assistant',
          content: [{ type: 'output_text', text }],
          phase: item.phase || null,
          item_id: itemId,
        });
      }
    }
    return;   // (a message that is over ends no turn: `streaming` goes down with the turn alone, 主开发 r19887)
  }
  if (type === 'reasoning') {
    record('event_msg', { type: 'webui_reasons', on: false, item_id: itemId });
    const reasoningText = lastReasoningByItem.get(itemId) || '';
    if (reasoningText) {
      recordItem({
        type: 'reasoning',
        summary: [{ type: 'summary_text', text: reasoningText }],
        content: null,
        item_id: itemId,
      });
    }
    return;
  }
  if (type === 'commandExecution') {
    const output = normalizeOutput(item.aggregatedOutput || item.output || item.result || '');
    recordItem({
      type: 'function_call_output',
      call_id: itemId,
      output,
      is_error: (item.status && item.status !== 'completed') || !!item.error,
    });
    emitTaskEvent('exec_command_end', {
      call_id: itemId,
      output,
      error: item.error || null,
      status: item.status || '',
      exit_code: item.exitCode ?? item.exit_code ?? null,
    });
    return;
  }
  if (type === 'fileChange') {
    const output = normalizeOutput(item.aggregatedOutput || item.output || item.result || '');
    recordItem({
      type: 'function_call_output',
      call_id: itemId,
      output,
      is_error: item.success === false || !!item.error || (!!item.status && item.status !== 'completed'),   // (a change that failed or was declined says it by its status alone)
    });
    emitTaskEvent('patch_apply_end', {
      call_id: itemId,
      output,
      success: item.success !== false,
      changes: item.changes || null,
      error: item.error || null,
      status: item.status || '',
    });
    return;
  }
  if (type === 'collabAgentToolCall') {
    if (!state.type) handleItemStarted(item, itemId); // completed without a started (short spawn)
    // v2 carries agentsStates {threadId: state} — the closest thing to the
    // rollout's {"task_name": "/root/x"} output; never a message body.
    const output = normalizeOutput(item.output || item.result || item.message || (item.agentsStates && Object.keys(item.agentsStates).length ? item.agentsStates : ''));
    recordItem({
      type: 'function_call_output',
      call_id: itemId,
      output,
      is_error: item.status === 'failed' || !!item.error,
    });
    emitTaskEvent('collab_agent_end', {
      call_id: itemId,
      output,
      status: item.status || '',
      receiver_thread_ids: item.receiverThreadIds || [],
    });
    trackTask(itemId, { status: item.status === 'failed' ? 'failed' : 'completed', resultText: output });
    return;
  }
  noteUnhandledItem(type);
}

// NO SILENT DROPS ON THE LIVE SIDE EITHER. The normalizer keeps an allowlist
// plus a `codex-unknown-record` breadcrumb for every item kind it declines to
// render; the wrapper — the OTHER allowlist, and the only place an app-server
// item can still become a record — had neither, so a whole ThreadItem kind
// could go missing with nothing to grep for. That is exactly how `userMessage`
// stayed lost. Deliberate no-ops are NAMED here; anything else is logged once
// per kind and counted in the sidecar so the shape is visible after the fact.
// The 19 ThreadItem kinds of 0.153.4 (`generate-json-schema`) minus the twelve
// routed above; each name here is a DECISION, not an oversight.
const NO_RENDER_COMPLETED_ITEMS = new Set([
  'hookPrompt',            // the hooks/context developer message — never a bubble
  'enteredReviewMode', 'exitedReviewMode', // their notices are emitted at item/started
  'functionCallOutput',    // the tool item's own completion carries the output
  'plan',                  // turn/plan/updated is the carrier we relay (plan_updated)
]);
const unhandledItemsLogged = new Set();
function noteUnhandledItem(type) {
  const kind = asString(type) || '(untyped)';
  if (NO_RENDER_COMPLETED_ITEMS.has(kind)) return;
  const u = meta.unhandledItems || (meta.unhandledItems = {});
  u[kind] = (u[kind] || 0) + 1;
  scheduleMeta();
  if (unhandledItemsLogged.has(kind)) return;
  unhandledItemsLogged.add(kind);
  log(`item/completed carries an unhandled item kind "${kind}" — nothing was recorded for it (later ones are only counted in meta.unhandledItems)`);
}

function handleNotification(method, params) {
  if (holdCut && !holdCut.spoke && (method === 'thread/tokenUsage/updated' || (/^item\//.test(method) && params?.item?.type !== 'userMessage')) && (params?.turnId || params?.turn?.id) === holdCut.id) holdCut.spoke = true;   // on hold: its request had left before the cut
  // r14863 / r14864: A CONVERSATION IS BOUND TO ITS THREAD ONLY BY A REPLY TO ITS OWN ASK (startThread's thread/start | resume | fork,
  // the kill's restart resume), NEVER BY AN ANNOUNCEMENT. The program BROADCASTS thread/started to every connection of its process (its
  // source at rust-v0.177.3 builds it after its own thread/start and thread/fork replies alone), so an announcement updates the meta ONLY
  // for the thread this wrapper holds; any other (a held id that differs, or none held yet) is counted (meta.foreignDrops) and changes
  // nothing. It is judged AT ONCE (r14869): the reply of a thread ask took its id at its own line (takeThreadAtReply), so a fork's own
  // announcement and every line of the fork's thread after its reply already meet the fork's id
  if (method === 'thread/started' || method === 'thread/resumed') {
    const announced = asString(params?.thread?.id);
    if (announced && meta.threadId && announced === meta.threadId) updateMetaFromThread(params || {});
    else noteForeignDrop(method, announced || '(no thread id)', 'announcement');
    return;
  }
  // THREAD GATE (B-7473, inverted B-7473 integration 2026-09-06): anything that NAMES another thread
  // is not this conversation — see handleForeignThreadNotification.
  if (!THREAD_ID_NOT_SCOPE.has(method)) {
    const foreign = foreignThreadOf(params);
    if (foreign) { handleForeignThreadNotification(method, params, foreign); return; }
  }
  if (method === 'thread/status/changed') return;
  if (method === 'thread/reverted') { noteReverted(); return; }   // B-437e unit 3a: a take-back, ours or somebody else's
  // The app-server's own queue-mutation signal (add / delete / drain at turn
  // end). It carries NO items — the list call is the truth (0.153.4:
  // ThreadQueueChangedNotification = {threadId}).
  if (method === 'thread/queue/changed') { dueByGoal = false; refreshQueue(); return; }
  if (method === 'thread/goal/updated') {
    const goal = params?.goal;
    if (goalOlder(params)) return;
    goalIs({ goal: goal?.objective || null, goalStatus: goal?.status || null, ...goalTimes(goal) });
    goalOver();
    scheduleMeta();
    record('event_msg', { type: 'goal_updated', goal });
    return;
  }
  if (method === 'thread/goal/cleared') {
    goalIs({ goal: null, goalStatus: null, goalElapsed: 0 });
    scheduleMeta();
    record('event_msg', { type: 'goal_cleared', threadId: params?.threadId });
    return;
  }
  if (method === 'thread/settings/updated') {
    // The app-server's OWN confirmation of the thread's settings
    // (ThreadSettingsUpdatedNotification = {threadId, threadSettings}, 0.153.4).
    // It is the authority for what a turn the APP-SERVER starts will run at —
    // including changes made outside this wrapper (the codex TUI, another
    // client). Recorded in codex's OWN rollout shape (`thread_settings_applied`
    // with snake_case `reasoning_effort`) so the live twin and the rebuilt
    // history feed the normalizer the same record — but MARKED `wrapper: true`
    // (r2 review), because the record is still one WE wrote: codex's own
    // rollout copy carries 9 thread_settings keys (model_provider_id,
    // approvals_reviewer, collaboration_mode, permission_profile…) to our 5, so
    // the two never share a fingerprint and a rebuilt history would otherwise
    // hold an unattributable twin. mergeCodexRecords folds ours into codex's.
    const s = params?.threadSettings || params?.thread_settings || {};
    const level = typeof s.effort === 'string' && s.effort ? s.effort : s.effort === null ? '' : undefined;
    if (level !== undefined) {
      const old = effortsTold.older(threadEffort, level);   // while a start of ours that names one is on its way, the one that stood before it is no news…
      if (!effortsTold.hears(level)) levelDoubt = false; else if (level !== threadEffort) tells++;   // …but whether another client's word came before ours or behind it nobody can tell: what is typed next has a start of its own, which names the effort
      if (!old) { threadEffort = level; meta.threadEffort = threadEffort; }
    }
    if (!stylesOut && (typeof s.personality === 'string' || s.personality === null)) { const told = personality === threadStyle; threadStyle = s.personality || ''; if (told) meta.personality = styleTaken = personality = threadStyle; }   // while a style of ours is on its way this is about the one before it; one the thread was not told yet (a fork's) is still to come
    if (!effort) meta.effortNext = threadEffort || '';
    // …and a permission mode that is not the one we told it (another program on the same conversation): it is the thread's until one of ours is taken. A WIDER one: nothing of ours goes into the program's queue until a start of ours has named one again.
    // While one of ours is on its way nobody can tell whether it came before ours or behind it: for the record a narrower one alone counts then (`theirPolicy`); for what may go into the program's queue, or into a turn, the widest that was heard (`theirWide`), and it stands behind a yes too. Behind a no the last one that was heard is the thread's (`toldInOrder`)
    if (threadPolicy && SANDBOX_REACH.includes(s.sandboxPolicy?.type) && PICK_APPROVALS.includes(s.approvalPolicy)) {
      const said = { approvalPolicy: s.approvalPolicy, sandbox: sandboxWord(s.sandboxPolicy.type), sandboxPolicy: s.sandboxPolicy }, wide = !noWider(said, threadPolicy);
      if (wide) { tells++; modeTaken = null; }
      if (!modesTold.hears(said)) theirPolicy = theirWide = wide || (threadPolicy !== NOT_READ && !samePolicy(said, threadPolicy)) ? said : null;
      else {
        theirWide = wider(theirWide, said);
        if (threadPolicy !== NOT_READ && !noWider(theirPolicy || threadPolicy, said)) theirPolicy = said;
      }
    }
    record('event_msg', {
      type: 'thread_settings_applied',
      thread_id: params?.threadId || meta.threadId,
      wrapper: true,
      thread_settings: {
        model: s.model || meta.model || '',
        approval_policy: s.approvalPolicy || meta.approvalPolicy || '',
        cwd: s.cwd || meta.cwd || '',
        reasoning_effort: (typeof s.effort === 'string' && s.effort) ? s.effort : null,
        personality: (typeof s.personality === 'string' && s.personality) ? s.personality : null,
      },
    });
    scheduleMeta();
    return;
  }
  if (method === 'thread/name/updated') {
    // r14869 (2) / r14879 (1): a rename applies when an id is HELD and the rename names it or names none (the release applied a rename
    // naming no thread to the held one); while none is held — the gate above cannot judge it, and the release took «the id it names, else
    // the held one» (another connection's rename before the first reply set the id and the name, and the name could stick) — or when it
    // names another, it is counted and changes nothing
    const named = asString(params?.threadId);
    if (meta.threadId && (!named || named === meta.threadId)) updateMetaFromThread({ thread: { id: meta.threadId, name: resolveThreadName(params) } });
    else noteForeignDrop(method, named || '(no thread id)', 'rename');
    return;
  }
  if (method === 'turn/plan/updated') {
    // Codex's plan tool (update_plan) — the analog of Claude's TodoWrite.
    // Forward as plan_updated so the TODO display above the input works for
    // Codex too; persist in meta for attach-time restore.
    const plan = Array.isArray(params?.plan) ? params.plan : [];
    meta.plan = plan;
    scheduleMeta();
    emitTaskEvent('plan_updated', { explanation: params?.explanation || null, plan });
    return;
  }
  if (method === 'account/rateLimits/updated') {
    // This is the ONLY notification that carries rate limits (the old code
    // looked for them on thread/tokenUsage/updated, which has no such field —
    // meta.rateLimits never populated and the taskbar's live path was dead)
    if (params?.rateLimits) {
      meta.rateLimits = params.rateLimits;
      meta.rateLimitsFetchedAt = Date.now();
      scheduleMeta();
      // …and RELAY to the server (P2): the sidecar is display-only — the pool
      // auto-switch / auto-resume engine consumes this stdout event.
      emitTaskEvent('rate_limits_updated', { rateLimits: params.rateLimits });
    }
    return;
  }
  if (method === 'thread/tokenUsage/updated') {
    // v2 protocol shape: { threadId, turnId, tokenUsage: { total, last, modelContextWindow } }
    // (the old code read tokenUsage.last_token_usage — a field that doesn't
    // exist — so lastTokenUsage was always null and live context% never updated)
    const tokenUsage = params?.tokenUsage || params?.token_usage || params || {};
    const last = tokenUsage.last || tokenUsage.last_token_usage || tokenUsage.lastTokenUsage || null;
    const total = tokenUsage.total || tokenUsage.total_token_usage || tokenUsage.totalTokenUsage || null;
    meta.lastTokenUsage = last || meta.lastTokenUsage || null;
    meta.totalTokenUsage = total || meta.totalTokenUsage || null;
    meta.contextWindow = tokenUsage.modelContextWindow || tokenUsage.model_context_window || meta.contextWindow || 0;
    // Emit in the rollout-native snake_case shape that all consumers
    // (codex-message-manager, CodexSessionMessages.chatStatus) already parse
    emitTaskEvent('token_count', { info: {
      last_token_usage: last,
      total_token_usage: total,
      model_context_window: meta.contextWindow || null,
    } });
    scheduleMeta();
    return;
  }
  if (method === 'turn/started') {
    currentTurnId = params?.turn?.id || params?.turnId || params?.id || currentTurnId;
    meta.activeTurnId = currentTurnId;
    meta.streaming = true;
    if (restartWatch && currentTurnId) { restartTurnCount++; restartTurnIds.push(currentTurnId); if (restartTurnIds.length > 50) restartTurnIds.shift(); jumpFactNews(); }   // B-60a0 U5: a turn of a kill's new process (the row proof tells apart before its list and after)
    // WHOSE turn is this, and what does it run at (2.369.62)? A turn/start of
    // ours is in flight ⇒ ours, at the effort we just sent (which also became
    // the thread's). Otherwise the app-server started it (drain / auto-continue)
    // ⇒ the THREAD's effort. `effort` is only the last-resort guess, and the
    // resume race that made it wrong is repaired by noteTurnEffort().
    const answered = startAnswered && startAnswered.id === currentTurnId ? startAnswered.under : null;   // the answer may come first
    activeTurnOwned = turnStartsInFlight > 0 || !!answered;
    turnUnder = answered || (activeTurnOwned ? startUnder : null);
    if (!turnUnder) itsOwn = { id: currentTurnId, permission: threadsMode() };
    turnPolicy = turnUnder ? turnUnder.permission : widestTold();
    turnEffort = turnUnder ? turnUnder.level || turnUnder.threadEffort || '' : threadEffort || effort || '';
    meta.effort = turnEffort;
    noteTurnBegun(currentTurnId);
    record('turn_context', buildTurnContext(currentTurnId));
    if (otherwise(turnUnder || { ...threadUnder(), permission: itsOwn.permission }, standing())) recordWrapperMeta();   // …and what stands for the next one is said again behind it
    emitTaskEvent('task_started', { turn_id: currentTurnId, model_context_window: meta.contextWindow || 0 });
    if (onHold()) holdMeets(currentTurnId);
    rowsSeen = '';
    if (turnUnder && !nudgeTurnActive && !noWider(turnUnder.permission, currentPermission) && (turnUnder.permission !== NOT_READ || noWider(currentPermission, NOT_READ))) says('runs-as-sent');   // the mode was narrowed since its message was typed, as far as is known (the stop nudge is nobody's)
    // Re-publish the queue with the NEW turn id: a client attaching mid-turn
    // replays the buffer, and the last queue_changed may have scrolled out of
    // it during a long turn. Cheap (no RPC) and self-correcting.
    if (meta.queue?.length) publishQueue(programRows, { force: true });
    readAtLast();
    scheduleMeta();
    return;
  }
  if (method === 'turn/completed') {
    { const kd = params?.turn?.id || params?.turnId || null; if (kd && jumpKilledTurns.has(kd)) { log(`turn/completed for ${kd} read after the kill's made-up end — no second end record (r14151)`); return; } }   // B-60a0 U4: a turn the kill ended ends ONCE
    const status = params?.status || params?.turn?.status || 'completed';
    { const doneId = params?.turn?.id || params?.turnId || currentTurnId; if (doneId) { completedTurns.add(doneId); if (completedTurns.size > 50) completedTurns.delete(completedTurns.values().next().value); jumpFactNews(); } }   // B-60a0 U5 (r14364 A (3)): a turn's end is a fact the row proof waits on
    const jumpDone = params?.turn?.id || params?.turnId || currentTurnId;
    const jumpStopped = [jumpMeantEnded(jumpDone), jumpStops.delete(jumpDone)].some(Boolean);   // B-60a0 U4 (r14081 R1 / r14090 Q2): a turn a jump interrupted — however late its end
    const normalEnd = status === 'completed' || status === 'success' || !status;
    meta.activeTurnId = null;
    if (nextTurnDue()) beginDue();   // B-437e unit 3b: no take-back between this end and the begin of the next
    dueByGoal = (status === 'failed' || status === 'error') && goalAlone();
    if (dueByGoal && listRead < listsAsked) refreshQueue();   // an earlier list was not read, and nothing else asks again
    tellMode();   // where it was not taken: a goal's next turn is to have it; behind the line above, for that turn may have begun without it
    meta.streaming = false;
    activeTurnOwned = false; // the next turn/started decides its own ownership
    const heldTurn = holdCutOver(params?.turn?.id || params?.turnId || currentTurnId);
    if (status === 'interrupted' || status === 'cancelled' || status === 'canceled') emitTaskEvent('turn_aborted', { turn_id: currentTurnId, ...(heldTurn ? { hold: heldTurn } : {}), ...(jumpStopped ? { jump: { level: jumpRestart && jumpRestart.meant === jumpDone ? 'kill' : 'now' } } : {}) });   // B-60a0 U4 (r14080 (ii)): a jump stopped it — the page draws no cancel of the person's, the hub continues nothing
    // THE ERROR LIVES ON THE TURN, NOT ON THE PARAMS (measured 2026-09-08 against
    // the 0.153.4 schema: TurnCompletedNotification is {threadId, turn} and
    // Turn.error — "Only populated when the Turn's status is failed" — is the
    // TurnError {message, codexErrorInfo, additionalDetails}). `params.error`
    // does not exist, so this branch shipped `{error: ''}` with NO typed enum
    // and the quota classifier dropped every one of them: a usage-limit turn
    // ended, the pool never switched and auto-resume never armed. Forward the
    // same shape the `error` notification below already forwards, so ONE
    // classifier (src/harnesses/codex-quota.js signalFromStream) reads both.
    else if (status === 'failed' || status === 'error') {
      const te = params?.turn?.error || params?.error || null;
      emitTaskEvent('task_failed', {
        turn_id: currentTurnId,
        error: (typeof te === 'string' ? te : te?.message) || params?.message || '',
        codexErrorInfo: te?.codexErrorInfo ?? te?.codex_error_info ?? null,
        resetsAt: te?.resetsAt ?? te?.resets_at ?? null,
        rateLimits: te?.rateLimits ?? te?.rate_limits ?? null,
      });
    }
    else emitTaskEvent('task_complete', { turn_id: currentTurnId, last_agent_message: '' });
    currentTurnId = null;
    // Drop server requests the turn ended without resolving (interrupt/abort) —
    // they can never be answered now, but used to persist in meta forever and
    // resurface as stale permission prompts on attach
    for (const [rid] of pendingServerRequests) {
      record('server_request_resolved', { id: rid, decision: 'stale_turn_end', answers: null });
      delete meta.pendingRequests[String(rid)];
    }
    pendingServerRequests.clear();
    scheduleMeta();

    // Stop-equivalent bookkeeping nudge (codex has no blockable Stop hook in
    // JSON-RPC mode — the wrapper's turn/completed IS the stop point). The
    // server gates by status freshness + a 30min cooldown; the nudge turn
    // itself must never re-nudge (nudgeTurnActive).
    if (nudgeTurnActive) { nudgeTurnActive = false; }
    else if (normalEnd && !onHold()) maybeStopNudge();
    if (normalEnd) holdGoalBack();
    // Refresh goal state after each turn (time_used_seconds updated in DB)
    if (meta.goal && meta.threadId) {
      request('thread/goal/get', { threadId: meta.threadId }, 5000, (_e, resp) => {   // at the answer's own line (goalIs)
        const g = resp?.goal;
        if (g) {
          goalIs({ goalStatus: g.status || meta.goalStatus, ...goalTimes(g), ...(g.status === 'complete' || g.status === 'blocked' ? { goal: null } : {}) });
          scheduleMeta();
          record('event_msg', { type: 'goal_updated', goal: g });
        }
      }).catch(() => {});
    }
    return;
  }
  if (method === 'item/agentMessage/delta') {
    const itemId = params?.itemId || params?.item_id || params?.id || 'agent';
    const delta = asString(params?.delta || params?.text || params?.message);
    if (!delta) return;
    emitPiece('agent_message_delta', { item_id: itemId }, delta);
    if (!meta.streaming && meta.activeTurnId) { meta.streaming = true; scheduleMeta(); }
    return;
  }
  if (method === 'item/reasoning/textDelta' || method === 'item/reasoning/summaryTextDelta') {
    const itemId = params?.itemId || params?.item_id || params?.id || 'reasoning';
    const delta = asString(params?.delta || params?.text || params?.message);
    if (!delta) return;
    lastReasoningByItem.set(itemId, (lastReasoningByItem.get(itemId) || '') + delta);
    emitPiece('agent_reasoning_delta', { item_id: itemId }, delta);
    return;
  }
  if (method === 'item/reasoning/summaryPartAdded') {
    const itemId = params?.itemId || params?.item_id || params?.id || 'reasoning';
    emitTaskEvent('agent_reasoning_section_break', { item_id: itemId });
    return;
  }
  if (method === 'item/commandExecution/outputDelta') {
    const itemId = params?.itemId || params?.item_id || params?.id;
    const delta = asString(params?.delta || params?.output || params?.stdout);
    if (!itemId || !delta) return;
    emitPiece('exec_command_output_delta', { call_id: itemId }, delta);
    return;
  }
  if (method === 'item/started' || method === 'item/completed') {
    const item = params?.item || params || {};
    const itemId = params?.itemId || params?.item_id || item.id;
    if (!itemId) return;
    itemCtx = { threadId: asString(params?.threadId || params?.thread_id) || meta.threadId || null, turnId: asString(params?.turnId || params?.turn_id) || currentTurnId || null };
    noteTurnFirst(itemCtx.turnId, item.type);   // r14364 A (2): each turn's first item of any kind
    if (item.type === 'userMessage') noteTurnUser(itemCtx.turnId, item.clientId || item.client_id);   // B-60a0 U5: which message each turn carries — told BEFORE its witness (the measure's yes / no; the witness may end the watch)
    if (item.type === 'userMessage') noteCidTurn(item.clientId || item.client_id, itemCtx.turnId);   // the turn a drained submission entered (the Stop sweep's witness)
    if (item.type === 'userMessage') sayUserTurn(item.clientId || item.client_id, itemCtx.turnId);   // B-437e unit 3a
    noteCommandTurn(item.type, itemCtx.turnId);
    try {
      if (method === 'item/started') handleItemStarted(item, itemId);
      else handleItemCompleted(item, itemId);
    } finally { itemCtx = { threadId: null, turnId: null }; }
    return;
  }
  if (method === 'error') {
    // The typed enum (codex_error_info: usage_limit_reached / quota_exceeded /
    // unauthorized / …) used to be DROPPED here — it is the exhaustion signal
    // the pool auto-switch gates on (P2). Both casings, defensively; the
    // UsageLimitReachedError family also carries resets_at + a rate_limits
    // snapshot — forward whatever is present.
    emitTaskEvent('task_failed', {
      error: params?.message || params?.error?.message || 'Unknown error',
      codexErrorInfo: params?.codexErrorInfo ?? params?.codex_error_info ?? params?.error?.codexErrorInfo ?? params?.error?.codex_error_info ?? null,
      resetsAt: params?.resetsAt ?? params?.resets_at ?? params?.error?.resetsAt ?? params?.error?.resets_at ?? null,
      rateLimits: params?.rateLimits ?? params?.rate_limits ?? params?.error?.rateLimits ?? null,
      // (its turn, and whether the program tries again by itself, where the notification says so. Never as `turn_id`: that word is a turn's own end)
      ...(params?.turnId ? { in_turn: String(params.turnId) } : {}), ...(typeof params?.willRetry === 'boolean' ? { will_retry: params.willRetry } : {}),
    });
  }
}

// Proactive quota read: one JSON-RPC on the EXISTING app-server child — the
// official client makes the fetch (§ban-safety: same class as claude's ⟳
// get_usage; runs once at startup + on explicit request, never a timer).
// Response carries rate limits AND rateLimitResetCredits.availableCount —
// the ONLY channel the stored-reset count arrives on (the passive
// account/rateLimits/updated push has no credits field).
async function readAccountLimits(onDemand = false) {
  try {
    const r = await request('account/rateLimits/read', {}, 20000);
    const rl = r?.rateLimits || r?.rate_limits || null;
    const credits = r?.rateLimitResetCredits || r?.rate_limit_reset_credits || null;
    if (rl) { meta.rateLimits = rl; meta.rateLimitsFetchedAt = Date.now(); }
    if (credits) meta.rateLimitResetCredits = credits;
    scheduleMeta();
    emitTaskEvent('rate_limits_updated', { rateLimits: rl, resetCredits: credits, onDemand });
  } catch (e) { if (onDemand) emitTaskEvent('rate_limits_updated', { error: String(e.message || e), onDemand: true }); }
}

// A RESUME THAT LOADS (r12881 / 主开发 r12883): thread/resume and thread/fork load the conversation's whole history inside the
// app-server, which says nothing while it does (no progress notification in any measured protocol table). So:
//   · NO DEADLINE OF OURS for them while the app-server lives — the ask ends by its reply, by the app-server's exit, or by a person's
//     cancel, which is the CONVERSATION's OWN END (the page's line presses the hub's kill road: here and on a paired machine alike —
//     主开发 r12897 B1/B2); every frame that arrives while it loads, an interrupt included, waits at the ready gate as before;
//     thread/start keeps its two minutes;
//   · the person is TOLD: one `_resume_loading` record when it begins (the history file's bytes — the hub names the file it knows,
//     CODEX_WEBUI_RESUME_FILE, read here with one stat; none ⇒ unknown — and the start time; the page counts the seconds), one when
//     it lands, one when it ends (why: the app-server's exit / an answer too large to read) — never a bare timed-out line;
//   · NOTHING IS STARTED by it: the frames a person sent meanwhile wait at the ready gate as before.
const THREAD_START_TIMEOUT_MS = Math.max(50, Number(process.env.VIBESPACE_CODEX_START_TIMEOUT_MS) || 120000);   // a suite shortens it
let resumeLoad = null;   // { startedAt, bytes, done, reject } while a resume / fork loads
const atGate = new Set();   // …the messages themselves (row B-fea9): an app-server that ends before it is ready took none of them
let heldMessages = 0, readySettled = false;   // r12958 (5): chat messages waiting at the ready gate; the gate's own settling
function resumeLoadRecord(state, extra = {}) {
  if (!resumeLoad) return;
  record('event_msg', { type: '_resume_loading', state, fork: !!isFork, bytes: resumeLoad.bytes, startedAt: resumeLoad.startedAt, excludeTurns: !!resumeLoad.asked, ...extra });
  // THE TRAIN FORM's cure (主开发 r12958, named): the loading fact also stands in the wrapper's META while the load does — a hub that
  // restarts in the middle of a load reads it back (src/server/boot-restore.js) and draws the line and its Cancel again
  if (state === 'loading') meta.resumeLoading = { bytes: resumeLoad.bytes, startedAt: resumeLoad.startedAt, fork: !!isFork };
  else delete meta.resumeLoading;
  scheduleMeta();
}
/** row B-449d: did the app-server refuse for another program's lock on that conversation? (its code is that of any bad request: the words tell) */
const heldElsewhere = (e) => !!e && e.rpcCode === -32600 && /already has an active writer/i.test(String(e.message || ''));
/** …ONE SUCH REFUSAL MAY BE OVER IN A MOMENT: the program that has it open is just ending (this very chat's own of before, moved to another account; one that the look before the start had ended). Asked again for three seconds: what is held then is held by a living one */
const OPEN_ASKS = 6, OPEN_AGAIN_MS = 500;
function askedAgain(asked, params, left = OPEN_ASKS) {
  return asked.catch(async (e) => {
    if (!heldElsewhere(e) || left <= 0) throw e;
    await new Promise((r) => setTimeout(r, OPEN_AGAIN_MS)); if (resumeLoad.done) throw e;   // (it is over meanwhile: its app-server went)
    const again = request('thread/resume', { ...params, threadId: params.threadId }, null, (e2, has) => { if (!e2) threadTaken(params, has); }); resumeLoad.askId = again.askId;   // (the id by its name: scripts/codex-protocol-census.mjs reads off each request what it always sends)
    return askedAgain(again, params, left - 1);
  });
}
/** the resume ENDS before it landed: said once (why), its ask answered so boot ends without a raw error line */
function endResumeLoad(why, extra = {}) {
  if (!resumeLoad || resumeLoad.done) return false;
  resumeLoad.done = true;
  resumeLoadRecord('ended', { why, ms: Date.now() - resumeLoad.startedAt, unsent: heldMessages, ...extra });
  const err = new Error(`resume ended: ${why}`); err.resumeEnded = why;
  if (resumeLoad.askId != null) pendingRequests.delete(resumeLoad.askId);   // r14869: the ask is superseded — a late reply of it takes no thread
  try { resumeLoad.reject && resumeLoad.reject(err); } catch { }
  return true;
}
/** a line of the app-server's that the runtime cannot decode: named with its size; a resume loading ends there (that try) */
function lineTooLarge(bytes) {
  log(`an app-server line of ${bytes} bytes is too large to decode — dropped`);
  if (resumeLoad && !resumeLoad.done) { endResumeLoad('too-large', { lineBytes: bytes }); return; }
  record('event_msg', { type: '_line_too_large', bytes });
}
/** excludeTurns (主开发 r12883: BUILT IN, ITS USE RESTS ON THE MEASURE): the resume asks the reply WITHOUT the thread's turns (the
 *  wrapper reads none of them) only from the oldest version the offline resume measure proved it on. MEASURED (主开发 r12916, the
 *  coordinator's run of scripts/measure-codex-resume.mjs, 2026-12-16, codex 0.177.3): accepted; every field the wrapper reads kept;
 *  the reply 1946 bytes at every size (361 MB without it, for an 825 MB history whose bulk is in the messages). R1: that version and
 *  nothing older (a param LISTED in an older table is not proven there). A CLI whose initialize reply states no version is never asked. */
const EXCLUDE_TURNS_FROM = '0.177.3';
let cliVersion = null;   // the app-server's own version, from its initialize reply's userAgent («…/0.177.3 …»), or null
const versionAtLeast = (v, floor) => { const a = String(v).split('.').map(Number), b = String(floor).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return true; };
function asksExcludeTurns(from = EXCLUDE_TURNS_FROM) { return !!from && !!cliVersion && versionAtLeast(cliVersion, from); }
async function resumeFileBytes() {
  const fp = process.env.CODEX_WEBUI_RESUME_FILE || '';
  const hold = Number(process.env.VIBESPACE_CODEX_SIZE_READ_HOLD_MS) || 0;   // a suite's stand-in for a stalled mount (r12958 (3)'s leg)
  if (hold > 0) await new Promise((r) => setTimeout(r, hold));
  if (!fp || fp.endsWith('.zst')) return null;   // no file named, or a compressed one (its size is not what is loaded)
  try { const st = await fs.promises.stat(fp); return st.isFile() ? st.size : null; } catch { return null; }
}

/** WHAT THIS CHAT WAS GIVEN AS THE WORD ABOUT ITS FOLDER (src/server/folder-door.js `trust`: { is: 'trusted' | 'untrusted', dirs }), as the config of a request → { projects } | null, nobody has said anything. It counts for the threads of this process, over
 *  what the person's own file says, and is written nowhere (measured on 0.177.3: a start, a resume and a fork each want it). EVERY request that opens a thread carries it: scripts/test-folder-opens.mjs counts them */
const folderTrust = (() => {
  let v = null; try { v = JSON.parse(process.env.CODEX_WEBUI_FOLDER || 'null'); } catch { return null; }
  const dirs = v && ['trusted', 'untrusted'].includes(v.is) && Array.isArray(v.dirs) ? v.dirs.filter((d) => typeof d === 'string' && d) : []; return dirs.length ? { projects: Object.fromEntries(dirs.map((d) => [d, { trust_level: v.is }])) } : null;
})();

/** …and who answers what this chat asks: 'user', the person, where an automation key opened it (src/adapters/codex.js) · null: whoever the config.toml names */
const reviewer = process.env.CODEX_WEBUI_REVIEWER === 'user' ? 'user' : null;

async function startThread() {
  const picked = intoARun ? NOT_READ : currentPermission;   // one picked before the resume went is for what is typed behind it: named here it would reach the message before it, which names none
  const perm = resumeId || intoARun || picked.sandbox === 'read-only' || folderTrust ? picked : permissionRow(picked.approvalPolicy, 'read-only');   // a new thread that carries no word about its folder: tellFirst
  const params = {
    cwd: baseCwd,
    approvalPolicy: perm.approvalPolicy,
    sandbox: perm.sandbox,
  };
  // ONLY when the user chose one (see PERSONALITY_VALUES above). thread/fork
  // has no `personality` field at all in the 0.153.4 schema — the fork
  // inherits its parent's, and a live `set-response-style` re-points it.
  if (personality && !(resumeId && isFork)) params.personality = threadStyle = personality;
  if (model) params.model = model;
  if (sessionName && !intoARun) params.config = { 'thread.name': sessionName };
  if (folderTrust) params.config = { ...params.config, ...folderTrust };
  if (reviewer) params.approvalsReviewer = reviewer;
  const method = resumeId ? (isFork ? 'thread/fork' : 'thread/resume') : 'thread/start';
  if (resumeId) params.threadId = resumeId;
  let resp;
  if (resumeId) {
    if (!isFork && asksExcludeTurns()) params.excludeTurns = true;   // r12958 (2): measured for thread/resume alone — never asked of a fork
    // r12958 (3): THE LOADING RECORD FIRST, the size unknown; the size follows in a second record when its read settles — a history
    // file on a stalled mount never means no line, no Cancel and no ask
    resumeLoad = { startedAt: Date.now(), bytes: null, done: false, reject: null, asked: params.excludeTurns === true };
    resumeLoadRecord('loading');
    const loadOf = resumeLoad;
    resumeFileBytes().then((b) => { if (loadOf === resumeLoad && !loadOf.done && Number.isFinite(b)) { loadOf.bytes = b; resumeLoadRecord('loading'); } }, () => { });
  }
  // ONE ask (the vendor-whitelist's shape census: startThread's closed ternary is the wrapper's one non-literal method): a resume / fork
  // with NO deadline of ours, a start with its own
  threadPolicy = perm;
  const asked = request(method, params, resumeId ? null : THREAD_START_TIMEOUT_MS, (e, has) => { if (!e) threadTaken(params, has); });
  if (resumeLoad) resumeLoad.askId = asked.askId;   // r14869: the load's own ask — an ended load drops it (endResumeLoad)
  if (resumeId) {
    resp = await new Promise((resolve, reject) => { resumeLoad.reject = reject; (isFork ? asked : askedAgain(asked, params)).then(resolve, reject); })
      // r13238 (4): THE APP-SERVER REFUSED THE RESUME — the load ended, by its cause, before the rethrow (the stream's last word and the
      // meta say it); the refusal's own words stay the boot's (no resumeEnded mark: its task_failed is said as today)
      // row B-449d: …but for ONE refusal that is an answer to the person: another program has this conversation open (its lock; the words are Codex's own, 0.177.3, with -32600). It is said by the end's record, in the page's words with the two ways on, and never by Codex's
      .catch((e) => { const open = heldElsewhere(e); if (!resumeLoad.done) { resumeLoad.done = true; resumeLoadRecord('ended', { why: open ? 'open-elsewhere' : 'refused', ms: Date.now() - resumeLoad.startedAt, unsent: heldMessages }); if (open) e.resumeEnded = 'open-elsewhere'; } throw e; });
    if (!resumeLoad.done) { resumeLoad.done = true; resumeLoadRecord('loaded', { ms: Date.now() - resumeLoad.startedAt }); }
  } else resp = await asked;
  updateMetaFromThread(resp || {});
  if (perm !== picked) tellFirst(); else tellMode();   // one picked meanwhile

  // Query goal state from app-server (authoritative source)
  if (meta.threadId) {
    try {
      await request('thread/goal/get', { threadId: meta.threadId }, 10000, (e, goalResp) => {   // at the answer's own line (goalIs): the program may say the goal by itself right behind it
        if (e) return;
        const goal = goalResp?.goal;
        if (goal) {
          goalIs({ goal: goal.objective || null, goalStatus: goal.status || null, ...goalTimes(goal) });
          log(`Goal from thread/goal/get: status=${meta.goalStatus} elapsed=${meta.goalElapsed}ms tokens=${meta.goalTokensUsed} objective=${(meta.goal || '').substring(0, 60)}`);
          // Emit immediately so the server learns the restored goal NOW.
          // Resuming a thread with an active goal auto-continues (Codex design)
          // — without this event the status bar stayed empty for the entire
          // first turn (the only other emit happens at turn/completed), leaving
          // the user looking at a silently-running goal.
          record('event_msg', { type: 'goal_updated', goal });
        } else goalIs({ goal: null, goalStatus: null, goalElapsed: 0 });
        scheduleMeta();
      });
    } catch (e) { log(`thread/goal/get failed: ${e.message}`); }
  }
}

// VibeSpace task context for Codex — Codex's app-server does NOT inject hook
// additionalContext (empirically confirmed), so we deliver it natively via
// `thread/inject_items` (a first-class app-server method that appends a
// developer-role message to the thread's model-visible history WITHOUT starting
// a user turn — verified). Called before each turn: the server's
// /api/agent/prompt-context returns the shared context of every Task Group this
// session belongs to on the first turn and a refresh whenever any of them changed
// since the session last saw it, plus any status-override notice. Group belonging
// is resolved SERVER-SIDE from the token (live — a UI bind reaches the agent on
// its next turn with no respawn), so we do NOT gate on a task-id env var; we call
// every turn and let the server decide (it returns '' when there's nothing new).
// Best-effort — never blocks or breaks a turn.
// lane report-mark-on-ack: the hub moves an injection's marks (a group message «read by», a delta seen, a notice
// consumed) only when the turn CARRIED it — this wrapper returns the answer's delivery id once its own write put it there
let ctxDelivery = null;
function contextCarried(d) {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!d || !api || !token) return;
  fetch(api + '/api/agent/prompt-context/carried', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ delivery: d }), signal: AbortSignal.timeout(10000) })
    .catch((e) => log(`prompt-context confirm not sent: ${e.message} — the hub composes it again next turn`));
}
async function injectTaskContextForTurn() {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN;
  if (!api || !token || !meta.threadId) return;
  try {
    const res = await fetch(api + '/api/agent/prompt-context', {
      headers: { Authorization: 'Bearer ' + token, 'X-VibeSpace-Confirm': '1' }, signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.context) {
      await request('thread/inject_items', {
        threadId: meta.threadId,
        items: [{ type: 'message', role: 'developer', content: [{ type: 'input_text', text: data.context }] }],
      }, 10000);
      log(`injected task context (${data.context.length} chars) via thread/inject_items`);
      if (typeof data.delivery === 'string') contextCarried(data.delivery);   // lane report-mark-on-ack: the thread holds it
    }
  } catch (e) { log(`task context inject skipped: ${e.message}`); }
}

let nudgeTurnActive = false;
let takeBacksCount = 0;   // take-backs that went out, ours and those of Codex's own terminal
async function maybeStopNudge() {
  const api = process.env.VIBESPACE_API, token = process.env.VIBESPACE_SESSION_TOKEN, before = takeBacksCount;
  if (!api || !token || !meta.threadId) return;
  try {
    const res = await fetch(api + '/api/agent/stop-check', {
      headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return;
    const d = await res.json();
    if (!d || !d.block || !d.reason) return;
    const as = standing();
    const first = () => linkRead || linkLast || meta.activeTurnId || rowsWait() || startOtherwise(ALONE);
    if (first()) { log('stop nudge dropped: a message goes first'); return; }
    const id = await starting(async (own) => {
      // B-437e unit 3b: a take-back went out while the hub was asked, or while this waited: the answer it is about may be gone, and nobody is owed a turn about it
      if (takeBacksCount !== before) { log('stop nudge dropped: a rewind came meanwhile'); return false; }
      log('stop nudge: starting one bookkeeping turn');
      return beginTurn('<vibespace-reminder>' + d.reason + '</vibespace-reminder>', [], '', as, () => { startsOut.delete(own); const goes = !first(); startsOut.add(own); if (goes) nudgeTurnActive = own.apart = true; else log('stop nudge dropped: a message goes first'); return goes; });   // …asked again once its context is in; `apart`: from then on nothing typed goes into its turn, whatever it came in under
    }, as);
    if (id) record('event_msg', { type: 'reminder_turn', turn_id: id });   // B-437e unit 3b: nobody's message began it, and nothing else in these records says so
  } catch (e) { nudgeTurnActive = false; log('stop nudge skipped: ' + e.message); }
}

const SLASH_COMMANDS = ['compact', 'review', 'model', 'effort'];
const SLASH_COMMAND_RE = /^\/(compact|review|model|effort)(?:\s+(.*))?$/s;
/** Does this text end HERE — answered by the wrapper, never sent to the
 *  app-server as a user message? ONE definition: handleInput gates BOTH the
 *  retraction of the bubble's twin claim and the call to applySlashCommand on
 *  it (round 4 collapsed the two gates into one — a second spelling of this
 *  rule would drift, and a record that claims a twin it will never get deletes
 *  an unrelated message later). */
function isWrapperSlashCommand(text) {
  return SLASH_COMMAND_RE.test(String(text || '').trim());
}
/** Wrapper-served slash commands (see chat-input) → whether it asked for a turn (`starting`). */
async function applySlashCommand(text, msgId = '', under = currentPermission) {
  const m = SLASH_COMMAND_RE.exec(String(text || '').trim());
  if (!m) return false;
  let asked = m[1] === 'compact' || m[1] === 'review';
  const [, cmd, argRaw] = m;
  if (msgId && (cmd === 'compact' || cmd === 'review')) commandOut.set(cmd, { msgId, until: Date.now() + 600000 });
  const arg = (argRaw || '').trim();
  if (!meta.threadId) throw new Error(`No threadId available for /${cmd}`);
  try {
    if (cmd === 'compact') {
      emitTaskEvent('compact_started', { turn_id: meta.activeTurnId || null });
      // The answer says that it was asked for, not that it is done (0.177.3 hands the request on and answers at once): the item of the turn it runs as
      // says that, and nothing is said here (row B-18d9: this line stood beside it, a minute early)
      await request('thread/compact/start', { threadId: meta.threadId }, 300000);
    } else if (cmd === 'review') {
      if (await handleInput({ type: 'review-start', target: { type: 'uncommittedChanges' } }, false, under) === false) asked = false;
    } else if (cmd === 'model') {
      await handleInput({ type: 'set-model', model: arg });
      emitTaskEvent('command_applied', { command: cmd, value: arg || '(default)' });
    } else if (cmd === 'effort') {
      await handleInput({ type: 'set-effort', effort: arg });
      emitTaskEvent('command_applied', { command: cmd, value: arg || '(default)' });
    }
  } catch (e) {
    asked = asked && e.rpcCode === undefined;   // no answer at all: it may run yet
    commandOut.delete(cmd);
    emitTaskEvent('task_failed', { error: `/${cmd} failed: ${e.message}` });
    log(`/${cmd} failed: ${e.message}`);
  }
  return asked;
}
/** B-437e unit 3a: /compact and /review run as a turn of the program's own, and its own item says which: a message that waited may go first. A review
 *  the page's own door asked for is one too, with no message to name (`msgId` '') */
const commandOut = new Map(), COMMAND_ITEMS = { contextCompaction: 'compact', enteredReviewMode: 'review' };
function noteCommandTurn(itemType, turnId) {
  const cmd = COMMAND_ITEMS[itemType], c = commandOut.get(cmd);
  if (!c) return;
  commandOut.delete(cmd);
  if (c.msgId && Date.now() < c.until) { keepIn(steeredIds, c.msgId, 500); sayUserTurn(c.msgId, turnId); }
}

/** B-437e unit 3a: A START AND A TAKE-BACK NEVER CROSS. A take-back ends the turn that runs, so nothing begins one while it is out; and a start counts
 *  from its first line (its context goes in before it) to its answer, so no take-back begins meanwhile. Whoever asks «does a turn run» and then starts
 *  waits only where one IS out: a wait for nothing lets a press in between the two */
let turnStartsAsked = 0;
/** a Stop meanwhile ends the wait at once: what waited does not begin (thrown, so each road says so as at any refusal) */
function gate() { let open = null; const promise = new Promise((r) => { open = () => r(true); }); return { promise, open }; }
let stopGate = gate();
function stopPressed() { heldBack(); const g = stopGate; stopGate = gate(); g.open(); }
async function takeBackOver() {
  const stop = stopGate.promise;
  while (revertOut) if (await Promise.race([revertOut.promise, stop])) throw Object.assign(new Error('stopped while it waited for a rewind'), { stopped: true });
}
/** …AND ON TO THE TURN'S OWN BEGIN (unit 3b): the program may answer first and say the begin afterwards (a compaction, a goal set active, a row
 *  started by hand), and at a turn's end, or as it takes a thread up again, it may have taken what comes next and not begun it yet. Until a turn
 *  begins one is DUE, BEGIN_DUE_MS at the longest (RESUME_DUE_MS after a resume, which begins its own at once): where none comes after all, a press
 *  is refused for that long (behind one that failed while a goal was active: till the program says that the goal goes on no more, goalOver). `begin` answers false where it asked for no turn; one refused by the program has none due, one that got no answer has */
const BEGIN_DUE_MS = 5000, RESUME_DUE_MS = 3000;
let turnsBegunCount = 0, beginDueBy = 0, dueByGoal = false, dueTurn = null;   // `dueTurn`: { as: what that turn runs under, theirs }; `theirs`: one the program begins by itself, under what the thread was told by then
const theirTurn = () => ({ as: threadUnder(), theirs: true, was: modeOut });
function beginDue(ms = BEGIN_DUE_MS, as = null) { beginDueBy = Date.now() + ms; dueByGoal = false; dueTurn = as || theirTurn(); }
async function starting(begin, as = null) {
  const out = { ...(as ? { as } : theirTurn()), ...gate() };
  startsOut.add(out);
  try {
    if (revertOut) await takeBackOver();
    const before = turnsBegunCount;
    let due = true;
    turnStartsAsked++;
    try { const r = await begin(out); due = r !== false; return r; } catch (e) { due = e.rpcCode === undefined; throw e; } finally { if (due && turnsBegunCount === before) beginDue(BEGIN_DUE_MS, out); turnStartsAsked--; }
  } finally { startsOut.delete(out); out.open(); }
}
/** WHAT A MESSAGE THAT BEGINS A TURN RUNS UNDER (the permission mode, the model, the effort, the response style) IS WHAT STOOD WHEN IT CAME IN: read
 *  there, once, and carried to its turn's start, however long that takes (its conversation still loads, its context goes in first, a rewind, the link
 *  or a message before it is waited for). So nothing picked behind a message reaches it. `threadEffort`: what the thread runs at by then, for a
 *  message that came in with no effort picked (`effortSaid`: an effort of ours that is on its way to the thread); `styles`: how many styles were picked
 *  by then, for one the program itself names of its thread is no pick, and a message that came in before that word takes nothing away; `threadModel`: the thread's model by then, for one
 *  that came in with none picked; `byDefault`: the default effort stands and the thread still has the one we named last (`effortNamed`): no effort of the thread's is what it was sent under */
let effortSaid = null, effortNamed = '', stylesPicked = 0;
const standing = (permission = currentPermission) => {
  const byDefault = !effort && !!effortNamed;
  return { permission, model: meta.model, threadModel, effort, threadEffort: byDefault ? '' : effortSaid === null ? threadEffort : effortSaid, byDefault, personality, styles: stylesPicked };
};
const samePolicy = (a, b) => a.approvalPolicy === b.approvalPolicy && a.sandboxPolicy?.type === b.sandboxPolicy?.type;
const effortOf = (as) => as.effort || (as.byDefault ? (effortNamed ? '' : threadEffort) : as.threadEffort) || '', modelOf = (as) => as.model || as.threadModel || '';
const otherwise = (a, b) => !samePolicy(a.permission, b.permission) || modelOf(a) !== modelOf(b) || effortOf(a) !== effortOf(b) || a.personality !== b.personality;
/** …A MESSAGE THAT CAME IN UNDER SOMETHING ELSE than a start that is out (`startsOut`; a command's or a goal's runs under what the thread was told), or
 *  than a turn that is due, is no second start: it waits until that turn has begun, in the one line (linkOver), so what is typed behind it waits behind it.
 *  A goal, a review and a compaction wait for ANY start before them (ALONE): they go out at once, and a message whose context still goes in would enter their turn */
const startsOut = new Set(), ALONE = { alone: true }, TURN_OF_ITS_OWN = /^\/(?:compact|review)(?:\s|$)/;
const differs = (s, as) => as.alone || s.apart || otherwise(s.as, as) || (s.theirs && (otherwise(threadUnder(), as) || (s.was && !samePolicy(s.was, as.permission))));   // …the program's own: what the thread was told as it was asked for, or since (perhaps not taken), or before a mode that was not answered by then (`was`)
const startOtherwise = (as) => [...startsOut].find((s) => differs(s, as)) || (!meta.activeTurnId && Date.now() < beginDueBy && differs(dueTurn, as) ? { promise: new Promise((r) => setTimeout(r, 50)) } : null);
/** THE ONE LINE IS A CHAIN: each frame that waits has its place behind the one that stood last (`before`). A place is over once its frame is done AND every place before it is over: one that
 *  is taken out of the middle, or was the last, lets nobody past those that still wait before it, and the line is empty (`linkLast`) only when nobody waits */
function lineUp(frame) {
  const g = gate();
  g.before = linkLast;
  if (linkLast) linkLast.next = g;
  return frame.linkTurn = linkLast = g;
}
function placeOver(g) {
  g.done = true;
  if (g.before) return;
  if (linkLast === g) linkLast = null;
  g.open();
  if (g.next) { g.next.before = null; if (g.next.done) placeOver(g.next); }
}
const lineBefore = (frame) => linkRead || (frame.linkTurn ? frame.linkTurn.before : linkLast);   // does it have to wait for the link, or for one sent before it?
/** A NARROWER PERMISSION MODE IS TOLD TO THE PROGRAM AS IT IS PICKED, for the turns it begins by itself; the turn that runs is not reached. A wider one
 *  goes with the next start of ours alone. `threadPolicy`, `threadModel`, `threadStyle`: what the thread was told last, in the order it was sent (a
 *  model that is picked goes with the next start too; an effort and a style are told as they are picked; one the wrapper began with is no pick, and
 *  the thread hears of that effort with the first start: until then it runs at its own) */
let threadPolicy = null, theirPolicy = null, theirWide = null, threadModel = null, threadStyle = '', modeOut = null, modesOut = 0, modeTold = false, modeTaken = null;   // `theirPolicy`: another one that another client of the conversation set since the last of ours that was taken, and `theirWide` the widest it may be; `modeOut`: while one that was told is not answered, the widest that the thread may still have; `modeTold`: this pick was said to be not taken; `modeTaken`: the mode the program itself said yes to last (null: nobody knows)
/** WHAT THE THREAD WAS TOLD AND NOBODY HAS ANSWERED YET, IN THE ORDER SENT: A REFUSAL TAKES BACK ITS OWN WORD ALONE (主开发 r17094). A mode, a model and an
 *  effort have a row each: a start's, and one told by itself. An effort told by itself is written once it is taken (`later`: in its place in the row, it counts for nothing until then). One that is taken stands,
 *  and none before it counts any more. One that is refused is gone: what stood before it and what was told behind it stand as they are, whichever is refused
 *  first. One over as 'unanswered' counts by `either`; an effort, and a model told by itself, are taken back then too. Another value that was written from
 *  elsewhere since (the program's own word, a new process) stands: nothing in the row takes it back. WHAT THE PROGRAM SAID WHILE ONE OF OURS WAS OUT is another client's where that one is not taken: the `last` it said stands then, not
 *  what stood before both; where another of ours was answered since, by a yes or by nothing, it may be that one's instead (`unsure`) */
function toldInOrder(either, meets) {
  let out = [], stood = null, comesTo;
  return {
    tell(now, word, later = false) { if (!out.length || now !== comesTo) { out = out.filter((o) => o.later); stood = now; } const told = { word, later }; out.push(told); comesTo = later ? now : word; return told; },
    over(now, told, how) {   // 'taken', 'refused' or 'unanswered' → what the thread stands at
      const at = out.indexOf(told), heard = at >= 0 && how !== 'taken' && 'last' in told;
      if (at >= 0 && how !== 'refused') for (const o of out) if (o !== told && 'last' in o) { o.last = either(told.word, o.last); o.unsure = true; }
      if (heard) stood = told.last; else if (at < 0 || now !== comesTo) { if (at >= 0) out.splice(at, 1); return now; }
      if (how === 'taken') { stood = told.word; out.splice(0, at + 1); } else if (how === 'refused' && (heard || stood !== null)) out.splice(at, 1); else told.lost = true;   // refused where nobody knows what the thread had: the word is all there is
      while (out.length && out[0].lost) stood = either(stood, out.shift().word);
      return comesTo = out.reduce((p, o) => (o.later ? p : o.lost ? either(p, o.word) : o.word), stood);
    },
    has: (told) => out.includes(told), open: () => out.some((o) => !o.lost),
    /** the program says a value: each one of ours that is out keeps what it met (`meets`: its own word, what it met before, this one) → is one out? */
    hears(word) { const open = out.filter((o) => !o.lost); for (const o of open) { o.met = meets(o.word, o.met, word); o.last = word; o.unsure = false; } return open.length > 0; },
    older(now, word) {   // did it stand before the last one that is out?
      const last = out.reduce((k, o, i) => (o.later || o.lost ? k : i), -1);
      return last >= 0 && now === comesTo && word !== out[last].word && (word === stood || out.slice(0, last).some((o) => o.word === word));
    },
  };
}
const wider = (had, word) => (had === null || noWider(had, word) ? word : had), latest = (had, word) => word;   // the wider of two modes, for it may have been taken
const metWider = (own, had, word) => (noWider(word, had || own) ? had : word), metOther = (own, had, word) => had || word !== own;
const modesTold = toldInOrder(wider, metWider), startsTold = toldInOrder(wider), modelsTold = toldInOrder(latest), effortsTold = toldInOrder(latest, metOther), namesTold = toldInOrder(latest);
/** `effortNamed` moves as the effort goes out, and back where it is not taken: a start's, the default's, and one told by itself → how that word was answered */
function nameEffort(v) { const now = effortNamed, told = namesTold.tell(now, v); effortNamed = v; return (how) => { effortNamed = namesTold.over(effortNamed, told, how === 'taken' ? how : 'refused'); }; }
/** an effort told by itself → how that was answered. Taken, it is the thread's, unless a start behind it named another one: refused, that start leaves this one standing */
let levelsNamed = 0, levelDoubt = false;   // the starts of ours that named an effort; nobody knows which one the thread has: the program said another one while the last of ours that it took was out, or never answered one of ours
const howOver = (e) => (!e ? 'taken' : e.rpcCode === undefined ? 'unanswered' : 'refused'), levelOver = (told, how, counts = true) => { if (how !== 'taken') levelDoubt ||= how === 'unanswered' || !!told.unsure; else if (counts) levelDoubt = !!told.met; };
function effortAsked(v) { const told = effortsTold.tell(threadEffort, v, true), starts = levelsNamed; return (how) => { const last = effortsTold.has(told) && starts === levelsNamed, now = effortsTold.over(threadEffort, told, how === 'taken' ? how : 'refused'); meta.threadEffort = threadEffort = how === 'taken' && last ? v : now; levelOver(told, how, last); }; }
const threadUnder = () => ({ ...standing(threadPolicy || currentPermission), effort: '', threadEffort: effortSaid === null ? threadEffort : effortSaid, byDefault: false, personality: threadStyle, ...(threadModel === null ? {} : { model: threadModel }) });
/** the mode the thread stands at, for the record of a turn the program begins: what another client set since ours was taken, else what we told it. While one of ours is not answered it may be either: the NARROWER is written, for by that word
 *  the hub's own doors open (src/mode-reach.js); what may go INTO that turn is judged by the widest (`turnPolicy`) */
const threadsMode = () => { const ours = threadUnder().permission; return ours !== NOT_READ && theirPolicy && (!modesOut || noWider(theirPolicy, ours)) ? theirPolicy : ours; };
/** a thread taken up: what it was asked to run by, or says itself; the turn that is due on it runs under that */
function threadTaken(params, resp) { toldAt = tells; theirPolicy = theirWide = modeTaken = null; startPolicy = threadPolicy; threadModel = params.model || resp?.model || resp?.thread?.model || meta.model || ''; if (Date.now() < beginDueBy) dueTurn = theirTurn(); }
/** a mode of ours is answered (`want`: the one it named). Behind a yes what another client set counts no more, but for a wider one that it met; behind a no our own row holds what was heard last */
function modeOver(told, how, want) {
  if (how === 'unanswered' || (how === 'refused' && told && told.last)) modeTaken = null;
  if (!told) return;   // (it did not go out)
  threadPolicy = modesTold.over(threadPolicy, told, how);
  if (how === 'taken') { theirPolicy = null; theirWide = told.met || null; if (want !== NOT_READ) modeTaken = told.met ? null : want; }
  else if (how === 'refused' && told.last && !modesTold.open()) theirPolicy = theirWide = null;
}
function modeAsked(want) {   // → once the program has answered; it throws where that is no yes
  const had = threadPolicy || NOT_READ, told = modesTold.tell(had, want);
  threadPolicy = want; modesOut++;
  if (!modeOut || noWider(modeOut, had)) modeOut = had;
  return request('thread/settings/update', { threadId: meta.threadId, approvalPolicy: want.approvalPolicy, sandboxPolicy: want.sandboxPolicy }, LINK_READ_MS, (e) => {
    modeOver(told, howOver(e), want);
    if (!--modesOut) modeOut = null;
    jumpFactNews();
  });
}
function tellMode() {
  const want = currentPermission, had = threadPolicy;
  if (!meta.threadId || !had || jumpRestartHold || (resumeLoad && !resumeLoad.done) || samePolicy(want, had) || !noWider(want, had)) return;
  modeAsked(want).catch((e) => {   // said again with the next pick, start, link or turn's end; the person hears of it once a pick, and not of a link that is down
    log('the permission mode was not taken for the turns the program begins by itself: ' + codeOf(e));
    if (samePolicy(want, currentPermission) && !modeTold && !linkRead && !jumpRestartHold && !shuttingDown) { modeTold = true; says('mode-not-taken'); }
  });
}
/** A NEW THREAD IS ASKED FOR READ-ONLY, WHATEVER MODE IS PICKED, and is told the picked one right behind the answer, before anything else goes to it. The program keeps a word about the folder by what its `thread/start` may do
 *  there (its source, 0.120.0 to 0.177.3), and that word is the person's to give; no later request of ours writes one. A message names its mode by itself; a goal and a review wait until this is answered (`firstMode`,
 *  pickFirst). Where it is not taken (before 0.133.0 the program has no such request) the thread may only read until the first message, and a goal or a review before that says so */
let firstMode = null, onlyReads = null;   // `onlyReads`: what the thread was started with, where the picked mode was not taken
function tellFirst() {
  const want = currentPermission, had = startPolicy;
  if (!meta.threadId || want === NOT_READ || samePolicy(want, threadPolicy)) return;
  const asked = modeAsked(want), at = tells;
  firstMode = asked.then(() => { if (tells === at) toldAt = at; }, (e) => { onlyReads = had; log('the thread did not take the permission mode it was opened for: ' + codeOf(e)); }).then(() => { firstMode = null; });   // (taken, it is what the thread was opened with: `mayQueue`)
}
/** A GOAL AND A REVIEW NAME NO MODE: the program runs them in the thread's. Of a run that stood there before (`intoARun`) nobody here has read that one. So they go at once only in a mode that
 *  the program itself has said yes to since (`modeTaken`), no wider than the one picked before them, and with no other one asked for behind it; what we told it and what we believe is not enough. Else the picked one is told first, and
 *  they go once it is taken. Where it is not, or a Stop comes first, or a row waits in the program's queue that it might widen, they do not go, and that is said (`why`) */
function pickFirst(picked, out, go) {
  const not = (why) => { throw Object.assign(new Error(`it was not sent (${why})`), { why, rpcCode: 0 }); };   // (no turn is due)
  const goes = () => { if (onlyReads && startPolicy === onlyReads) says('starts-read-only'); return go(); };
  if (firstMode) return Promise.race([firstMode, stopGate.promise.then(() => 'stop')]).then((why) => { if (why) not(why); out.as = threadUnder(); return goes(); });
  if (!intoARun || picked === NOT_READ || (!modesOut && modeTaken && samePolicy(modeTaken, threadPolicy) && noWider(modeTaken, picked))) return goes();   // …in this very step, as any start
  if (rowsWait() && !noWider(picked, modeTaken || NOT_READ)) not('waits');
  const told = modeAsked(picked).then(() => (modeTaken ? '' : 'mode'), (e) => { log('the permission mode was not taken: ' + codeOf(e)); return 'mode'; });
  return Promise.race([told, stopGate.promise.then(() => 'stop')]).then((why) => { if (why) not(why); out.as = threadUnder(); return go(); });
}
/** at a turn's end: a message waits (listed, or its add is out or just answered), a goal goes on by itself, or a command of ours has not run yet
 *  (a message that waits may go before it; else counted at ONE end: one that never runs holds no press for good) */
function nextTurnDue() {
  if (programRows.length || rowTaken() || (meta.goal && meta.goalStatus === 'active')) return true;
  const commands = [...commandOut.values()].filter((c) => !c.counted); for (const c of commands) c.counted = true;
  return commands.length > 0;
}
/** a row of ours is on its way into the program's queue, or went a moment ago: the program may have taken it and not begun it yet */
const rowTaken = () => [...queueMeta.values()].some((k) => k.over === null || Date.now() - k.ts < 10000);
/** WHAT IS KNOWN OF THE GOAL HAS ONE WRITER, and what is told to the hub of it goes out beside it (row B-0f81): the program's word is taken at its own line, and what it answers about the goal at that
 *  answer's own line (`over`, request), so both stand in the order the program said them. What an answer's promise begins runs behind every line that came in the same piece: written there, an older
 *  «active» stood over the word «paused» behind it, and what was typed waited for a turn that does not come; or a goal that was cleared came back. LEANED ON: an answer is no older than a word before it */
const goalIs = (now) => { const had = meta.goal; if ('goal' in now) meta.goal = now.goal; if ('goalStatus' in now) meta.goalStatus = now.goalStatus; if ('goalElapsed' in now) meta.goalElapsed = now.goalElapsed; if ('goalTokensUsed' in now) meta.goalTokensUsed = now.goalTokensUsed; if (meta.goalStatus !== 'paused' || meta.goal !== had || now.goalAt > goalAt) pausesOver++; if (now.goalAt > goalAt) goalAt = now.goalAt; };
const goalTimes = (g) => ({ goalElapsed: (g?.timeUsedSeconds || g?.time_used_seconds || 0) * 1000, goalTokensUsed: g?.tokensUsed || g?.tokens_used || 0, goalAt: g?.updatedAt || g?.updated_at || 0 });
/** A PAUSE OF OURS (for what waits, goalWaits; a kill's) IS OURS UNTIL THE GOAL IS SAID TO BE ANYTHING BUT PAUSED, or another one, or PAUSED ANEW (row B-8262): somebody else set it going then, or paused it
 *  over ours, and that pause is theirs. The program names with each word and answer when its goal was set last (`updatedAt`, whole seconds), and nothing but a set moves that while it stands paused. So ours is let go at that word: it is not given back over a pause of the person's (its turns are paid), and what still waits has a goal that goes on paused anew.
 *  `pausesOver` counts those words, whoever's they are; a pause notes the count at the program's yes to it (`at`). A goal that the program refuses with a code is no word of it: it has the one it had, and so has the file (goalStays, row B-97a6). NOT TOLD APART: a pause that somebody else sets in the same second as ours, or while ours is on its way */
let pausesOver = 0, goalAt = 0;   // `goalAt`: when the program says that its goal was set last
/** A WORD MAY BE OLDER THAN THE ANSWER BEFORE IT, one way: the program books what the running turn used before it takes a set, and that word («active», with the turn's name) goes another way than the yes. A set's
 *  own word names no turn, and comes first where somebody sets the goal going. So behind «paused» such a word is no news: taken as one, our pause was let go for nothing, and the goal stood still for good. LEANED ON
 *  (the program's source, 0.177.3); left is the same booking between two turns of the goal, which names none: our pause is let go then, and what waits is told how the goal stands (goalEnds) */
const goalOlder = (word) => !!word?.turnId && word.goal?.status === 'active' && meta.goalStatus === 'paused' && !(goalTimes(word.goal).goalAt > goalAt);
const stillOurs = (p) => !!p && p.at === pausesOver;
let killPause = null; const killHolds = () => stillOurs(killPause) && !killPause.over;   // the pause of the last kill, until its act has given it back or said it
/** what hears the answer to a question that decides something (a pause, its giving back, what a new process holds): taken like the program's word, and told to the hub where it is news, for no word came with it. The
 *  decision itself is made in the step that sends, by what is known then: a word may stand behind the answer in the same piece */
function goalHeard(err, got) {
  if (err) return;
  const g = got?.goal || null, stood = () => `${meta.goal || null} ${meta.goalStatus || null}`, had = stood();   // (nothing read yet is no goal)
  goalIs({ goal: g?.objective || null, goalStatus: g?.status || null, ...goalTimes(g) });
  if (stood() === had) return;
  scheduleMeta();
  record('event_msg', g ? { type: 'goal_updated', goal: g } : { type: 'goal_cleared', threadId: meta.threadId });
}
/** WHERE THE GOAL IS ALL THAT COULD BEGIN THE NEXT TURN, that wait ends as the program says that the goal goes on no more (row B-0f81): a turn that FAILED leaves it blocked, or at its
 *  limit, and that word may come behind the turn's end. Behind any other end the wait stands, whatever is said of the goal: a client may say it too, a moment after the program began the
 *  goal's next turn, and what is typed then would go into that turn and run under its mode. `paused` and `complete` are no such word. A command of ours that did not run yet (and that no end before counted) keeps the wait as well,
 *  and so does the program's queue: a row there, anybody's, one of ours just added, any change of it since the turn's end (a row may have been taken), and one that could not be read */
const goalAlone = () => !!meta.goal && meta.goalStatus === 'active' && ![...commandOut.values()].some((c) => !c.counted);
function goalOver() {
  if (!dueByGoal || !['blocked', 'usageLimited', 'budgetLimited'].includes(meta.goalStatus) || rowsWait() || rowTaken() || (listRead < listsAsked && !listRefused)) return;
  beginDueBy = 0; dueByGoal = false; jumpFactNews();
}
/** A MESSAGE THAT WAITS RUNS AS IT WAS TYPED (row B-b79a). The program keeps a queue of its own and begins the next row itself as a turn ends, under what the thread was told last: a row
 *  names no mode, no model, no effort and no style. So a message goes into that queue ONLY where the two are the same thing (`mayQueue`): it came in under what the thread has, and
 *  nothing was told to the program since our last start said so (`tells`, `toldAt`). EVERY OTHER ONE WAITS WITH US (`frame.apart`), and all that is typed behind it does, in the one line
 *  (linkOver): it begins when no turn runs and none is due and the program's own queue was read empty since (gapOver), by our own start, which names everything it came in under. It goes
 *  before nothing that was typed earlier, and nothing typed later goes before it: a row from another page in that very instant stands behind it in this line, never in the program's queue.
 *  A row in the program's queue is never reached by a pick either: a narrower mode is told at once (tellMode: it may run narrower than it was typed, never wider), an effort and a style
 *  only once no row is there (`owed`), a model goes with a start of ours alone. `startPolicy`: what our last start, or the thread as it was taken up, named; `turnPolicy`: what the turn
 *  that runs may do; `programRows`: the program's queue as it was read last; `rowsRead`: the adds of ours that list knew of, so one that is out, or answered since, counts as a row */
let tells = 0, toldAt = -1, startPolicy = null, turnPolicy = null, owed = false, programRows = [], rowsRead = 0, listsAsked = 0, listRead = 0, listFailed = 0, listRefused = false;
const mayQueue = (as) => toldAt === tells && !otherwise(threadUnder(), as);
const rowsWait = () => programRows.length > 0 || [...queueMeta.values()].some((k) => k.over === null || k.over > rowsRead);
const widestOf = (...more) => more.reduce((had, p) => (p && !noWider(p, had) ? p : had), threadPolicy || currentPermission), widestTold = () => widestOf(modeOut, theirWide);
const apartRows = () => heldRows.filter((r) => r.frame && r.frame.apart && !r.begins);
/** nothing runs, is asked for or is due, by us or by the program. `own`: the start that asks */
const idle = (own = 0) => !meta.activeTurnId && turnStartsAsked <= own && startsOut.size <= own && Date.now() >= beginDueBy && !linkRead && !revertOut && !jumpAct && !jumpRestart && !jumpRestartHold && !sweepOwns();
const gapStands = (frame, own = 0) => idle(own) && frame.clear === turnsBegunCount && !rowsWait();   // …and the program's queue was read empty since the last turn began
/** must this one wait with us? While a turn runs: where the program's queue is not the same thing (`steers`: it goes INTO that turn). With none running: where rows wait in that queue and
 *  a start that names something else would reach them. Once it waits it goes on waiting till the gap is its own */
function turnBefore(frame, as) {
  if (!meta.threadId || (as.alone && !frame.apart)) return false;
  if (!frame.apart) {
    if (meta.activeTurnId ? (frame.steers && frame.steers()) || mayQueue(as) : !rowsWait() || !otherwise(threadUnder(), as)) return false;
    frame.apart = true;
    if (!frame.linkTurn) lineUp(frame);
  }
  return !(frame.steers && frame.steers()) && !gapStands(frame);
}
/** THE GAP. It is asked for a second at a time, or as a turn begins or ends. A goal that goes on by itself would begin its next turn at each end: it is paused for as long as anything waits
 *  with us (goalWaits). A row still in the program's queue was typed before this one: where the program does not begin it by itself in the time it has (beginDue), it is begun by hand */
async function gapOver(frame, row) {
  const live = () => heldRows.includes(row), until = (test, ms) => awaitJumpFact(() => test() || !live(), Date.now() + ms);
  let unreadLists = 0, refused = 0, unheard = 0;
  while (live() && !jumpNoProcess) {
    if (frame.steers && frame.steers()) return;   // MONEY: a notification that waits, with nothing before it in our own line any more, goes into the first turn that may do no more than its own mode lets it, so ten behind a narrower pick are one turn
    await goalWaits(row);
    if (!(await until(idle, 1000)) || !live()) continue;
    const want = listsAsked + 1, begun = turnsBegunCount;
    refreshQueue();
    await until(() => listRead >= want || listFailed >= want, 20000);
    if (listRead < want && !(listRefused && !programRows.length)) { if (++unreadLists === 3) says('waits-unanswered'); await until(() => false, 1000); continue; }   // not read: asked again, and said once. A program that has no such queue refuses the question: nothing waits there
    if (listRead < want) rowsRead = queueAddsOver;
    if (!rowsWait()) frame.clear = begun;
    else if (idle() && begun === turnsBegunCount && programRows.length) await starting(() => request('thread/queue/start', { threadId: meta.threadId, queuedSubmissionId: programRows[0].id }, 15000)).then(() => { refused = unheard = 0; }, (e) => { log(`the queued message before it could not be begun: ${codeOf(e)}`); if (e.rpcCode === undefined && ++unheard === 3) says('waits-unanswered'); if (e.rpcCode !== undefined && ++refused === 3) says('row-refused'); return until(() => turnsBegunCount !== begun, BEGIN_DUE_MS); });
    if (gapStands(frame)) return;
    await until(() => turnsBegunCount !== begun, 200);
  }
}
/** may it act NOW? Asked again by each road in the very step that acts: a frame that came in the same instant is judged in between wherever something is awaited after the last look, and
 *  two of them would both find nothing before them. Where this says no, itsTurn waits for the thing itself, and it is asked again */
const mayAct = (frame, as) => !jumpNoProcess && !revertOut && !lineBefore(frame) && !startOtherwise(as) && !turnBefore(frame, as);
/** its place in the line → false: it went back meanwhile. `as`: what it came in under */
async function itsTurn(frame, row, as) {
  if (revertOut && !frame.linkTurn) lineUp(frame);   // …it stands in the line from here on, until its turn is asked for
  if (revertOut && !(await heldByTakeBack(row))) return false;   // B-437e unit 3b: before anything is asked of it — «does a turn run» too, one may have begun by the time it is over
  for (;;) {
    if (jumpNoProcess) jumpDeadCheck();
    while (lineBefore(frame) || startOtherwise(as)) if (!(await heldByTakeBack(row, frame, as))) return false;   // …and one before it came in under something else
    if (!turnBefore(frame, as)) return true;
    if (!(await heldByTakeBack(row, frame, as, () => gapOver(frame, row)))) return false;
  }
}
/** …and its own start → true: it began, or it went back; false: something came between, it waits on. Its words are read once its context is in, for they may be changed until then; from
 *  there on (`begins`) it is no row that waits, and it leaves the list once its turn is known to have begun */
async function ownStart(frame, row, id, as) {
  if (!encodeUserInput(row.text, row.files).length) { rowLeaves(row); goalGoesOn(); return true; }   // no words, no picture: nothing begins, and nothing is asked again
  let back = false;   // another conversation's, or a notice, that could not begin: its words go back first, then the list without it (its caller): the hub takes a row that left the list for one that ran
  const goes = () => { if (!heldRows.includes(row) || !gapStands(frame, 1)) return false; itBegins(row); return encodeUserInput(row.text, row.files); };   // …and once its turn began the file says of it no more that it waits (`left`)
  try {
    const turn = await Promise.race([startTurn(row.text, row.files, id, as, goes), row.out.promise.then(() => null)]);
    if (turn && row.begins) await awaitJumpFact(() => turnsBegun.has(turn) || completedTurns.has(turn), Date.now() + 2000);
  } catch (e) { if (row.begins || heldRows.includes(row)) { back = !!row.peer; throw e; } } finally { if (row.begins && !back) { rowLeaves(row); goalGoesOn(); } }
  return row.begins || !heldRows.includes(row);
}
/** from here on nobody knows from outside whether it ran: the file and the list say so BEFORE its start goes out (`waits` in listedRows), and a list that says that it waits is certain */
function itBegins(row) { row.begins = true; row.begun = turnsBegunCount; writeMetaNow(); sayRow(row); }
/** the pause for what waits with us, the same act as a kill's (jumpGoalPause / jumpGoalBack: read first, a goal the person changed is not touched): given back once the last of them has begun or
 *  was taken out. A Stop and the program's end leave it paused, and say so: nothing is to run on by itself behind a Stop */
let goalPaused = null, goalTried = -1, goalAnew = -1, goalRefused = 0, goalReturns = null, goalTold = 0;   // `goalRefused`: how often in a row it could not be paused; `goalReturns`: the giving back that is out; `goalAnew`: the turn in which it was paused anew; `goalTold`: 1 while a wait has it paused, 2 once the person was told that it goes on by itself after that
async function goalWaits(row) {
  while (goalReturns) await goalReturns.promise;
  if (goalPaused && !stillOurs(goalPaused)) {   // another client set it going: paused anew at once, or its next turn goes first. Once a turn, so a client that does so by itself each time is not fought over
    if (goalAnew !== turnsBegunCount) { goalAnew = turnsBegunCount; goalTried = -1; }
    goalPaused = null;
  }
  if (!heldRows.includes(row) || goalPaused || !meta.goal || meta.goalStatus !== 'active' || goalTried === turnsBegunCount) return;
  goalTried = turnsBegunCount;
  try { goalPaused = await jumpGoalPause('for what waits'); goalRefused = 0; if (goalPaused && !goalTold) goalTold = 1; if (stillOurs(goalPaused)) { writeMetaNow(); if (goalTold < 2 && apartRows().length) { goalTold = 2; says('goal-waits'); } } } catch (e) { log(`the goal could not be paused for what waits: ${codeOf(e)}`); if (heldRows.includes(row) && ++goalRefused === 3) says('goal-not-paused'); }
  if (goalPaused && !apartRows().length) { if (row.stopped) goalKept(); else goalGoesOn(); }   // it went back meanwhile
}
function goalGoesOn() {
  if (apartRows().length) return;
  if (holdGoalDue) holdGoalBack();   // (the hold is over, and its goal waited for what waited here)
  if (onHold() && stillOurs(goalPaused) && HOLD.aside(meta.goal || '')) { holdPause = goalPaused; goalPaused = null; goalTold = 0; return; }   // …it is paused all the same, and comes back when the hold is over
  goalRefused = 0;   // nothing waits any more: what waits next is counted anew
  if (!stillOurs(goalPaused)) { if (goalPaused) goalTried = -1; goalPaused = null; if (!goalReturns) goalEnds(); return; }   // …and so does what waits after one that was let go
  const entry = goalReturns = { paused: goalPaused, ...gate() }; goalPaused = null; goalTried = -1;   // …and what waits after it pauses it again, in the same turn too
  jumpGoalBack(entry).then((active) => {
    if (!active && entry.goalStuck) goalSaid('goal-not-resumed'); else if (!active) goalEnds();
    goalTold = 0;
  }).finally(() => { goalReturns = null; writeMetaNow(); entry.open(); });
}
function goalKept() {
  goalRefused = 0; goalPaused = null;
  if (goalReturns && goalReturns.went) return;   // …its answer says how it stands
  if (goalReturns) goalReturns.kept = true;   // it is being given back and that is not asked yet: it is not asked any more
  goalEnds();
}
// ── ON HOLD (src/program-hold.js says the laws; data/bin/chat-wrapper.js is Claude's half) ──
// What Codex begins by itself is two things: a goal's next turn, and the next row of its own queue. THE GOAL is paused, which touches no turn that runs, and it is the program that keeps it, over the end of this process too: what is ours
// alone is WHOSE that pause is, so it stands in the side file and with the hub (`goal: aside`), and whoever holds the conversation then gives it back. A pause that this process made is given back by `stillOurs`; one that was made before it, where
// the goal has the same words and stands paused. Else somebody set another word since: that one stands, and ours is dropped, said. THE QUEUE: what is not the person's is taken out of it as the hold begins. Another agent's words go back
// to the hub, which keeps them behind its gate; a row of VibeSpace's own goes with the sum (`kept`). The person's rows go on, and end the hold. A turn that begins all the same, and that nobody's row began, is interrupted at its first word.
const HOLD_CUTS = 3;   // a goal that cannot be paused would begin a turn at each cut, and each may be paid: after so many of them it is let run, and that is said
let holdPause = null, holdGoalDue = false, holdBusy = null, holdCut = null, holdCutsInVain = 0, rowsSeen = '', goalAfterRow = false;   // `rowsSeen`: whose rows the program's queue has held since a turn last began: 'person', 'ours' or none · `holdCut`: the turn that was cut, until it is over
const HOLD = PH ? PH.createHold({
  say: (f) => record('event_msg', { type: 'webui_hold', ...f }),
  keep: (f) => { if (f) meta.hold = f; else delete meta.hold; writeMetaNow(); },
}) : null;
const onHold = () => !!HOLD && HOLD.stands(), flat = (t) => String(t || '').replace(/\s+/g, ' ').trim();
function takeHold(o) {
  const want = HOLD && PH.holdOf(o);
  if (!want) { log('a hold that is not whole: nothing is held for it'); return; }
  if (want.on) { holdGoalDue = false; holdCutsInVain = 0; HOLD.begin(want, 'hub'); holdTakes(); return; }
  if (HOLD.lift(want.id)) holdGoalDue = true;
  holdGoalBack();
}
/** the person writes: that ends it, and a goal that is aside comes back behind their turn, unless they name one themselves */
function personWrites(msg = null) {
  if (HOLD.person()) log('on hold no longer: the person writes');
  if (msg && /^\s*\/goal\b/.test(asString(msg.text))) { HOLD.drop(); holdPause = null; }
  if (HOLD.goal()) holdGoalDue = true;
}
/** what a hold does as it begins, once the thread stands: one at a time, and again where a turn began all the same */
function holdTakes() {
  if (!onHold() || !readySettledThread()) return;
  holdBusy = (holdBusy || Promise.resolve()).then(async () => { if (!onHold()) return; await holdTakesGoal(); if (onHold()) await holdTakesRows(); }).catch((e) => log(`on hold: ${codeOf(e)}`));
}
const readySettledThread = () => !!meta.threadId;
async function holdTakesGoal() {
  if (goalReturns) await goalReturns.promise;
  if (stillOurs(goalPaused)) { if (HOLD.aside(meta.goal || '')) { holdPause = goalPaused; goalPaused = null; } return; }   // (one too long to be kept stays the wait's, which gives it back: it runs on, and that is said)
  if (!meta.goal) await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard).catch((e) => log(`on hold: which goal it has was not read (${codeOf(e)})`));   // none is known: it was not read yet, or the reading failed as it started
  if (!meta.goal || meta.goalStatus !== 'active') return;
  if (meta.goal.length > PH.GOAL_MAX) { HOLD.aside(meta.goal); return; }   // it runs on, and that is said
  const p = await jumpGoalPause('on hold'); if (!stillOurs(p)) return;
  holdPause = p; holdCutsInVain = 0;
  if (HOLD.aside(meta.goal)) return;
  const back = { paused: p }; holdPause = null; await jumpGoalBack(back);   // the hold was over before the pause was there
}
async function holdTakesRows() {
  for (const row of heldRows.filter((r) => (r.peer || r.from) && !r.begins)) holdTakesOut(row);
  await refreshQueue();
  for (const r of programRows.filter((x) => x.kind !== 'user' || autoRow(x))) {
    if (!onHold()) return;
    const known = autoRow(r);
    const out = await handleQueueOp({ type: 'queue-op', op: 'remove', id: r.id });   // the road of a row that is taken out by hand: another agent's words go back to the hub
    if (known && out) HOLD.keepRow(known.text, known.auto);   // (one that ran already, or could not be taken out and runs yet, is no word that is owed)
  }
}
/** …whose rows these are, for holdMeets: 'person' where one of them is the person's, 'ours', or '' for none */
const whoseRows = (items) => (items.some((r) => r.kind === 'user' && !autoRow(r)) ? 'person' : items.length ? 'ours' : '');
/** a row that VibeSpace typed by itself (a continue), in the program's queue under a message's name → what is known of it */
const autoRow = (r) => [...queueMeta.values()].find((k) => k.auto && k.msgId && k.msgId === r.msgId) || null;
/** one that waits with us and is not the person's */
function holdTakesOut(row) {
  retractUserRecord(row.msgId || row.cid, 'on hold: taken out before it ran');
  if (row.peer) peerBack(row, 'the conversation is on hold'); else HOLD.keepRow(row.text, row.from);
  if (row.id) emitTaskEvent('queue_op_result', { op: 'remove', id: row.id, ok: true, msg_id: row.msgId, reason: 'hold' });
  row.removed = true; rowLeaves(row); row.out.open();
}
/** a turn begins while it stands. Ours: a press, or what the hub let through. A row's: the person's, from before, which ends the hold, or one that came by a press since. A command's that is out (`commandOut`): the person's press for a review, which ends no hold. Nobody's: the goal's, whose pause came too late or was undone, or one nobody can name */
function holdMeets(id) {
  if (activeTurnOwned || nudgeTurnActive) return;
  if (rowsSeen) { if (rowsSeen === 'person') personWrites(); return; }
  const asked = [...commandOut.values()].find((c) => !c.met && Date.now() < c.until); if (asked) { asked.met = true; return; }   // a review that the person pressed for, or a command typed before the hold: it runs as a turn of the program's own, and that one turn goes
  const by = meta.goal || HOLD.goal() ? 'goal' : 'other';
  if (holdCutsInVain >= HOLD_CUTS) { HOLD.runsOn({ refused: true }); return; }
  holdCutsInVain++;
  holdCut = { id, by, hold: HOLD.id(), spoke: false };
  log(`on hold: the program began a turn by itself (${by}) — interrupted at its first word`);
  interruptTurn(id); HOLD.cut(by); holdTakes();
}
/** …and it is over → what its end says of it, or null */
function holdCutOver(id) {
  if (!holdCut || holdCut.id !== id) return null;
  const { by, hold, spoke } = holdCut; holdCut = null; if (spoke) HOLD.paid();
  return { id: hold, by, ...(spoke ? { late: true } : {}) };
}
/** THE GOAL COMES BACK at the hub's word, or behind the person's turn: never while their words still wait. Read first: only the goal that was set aside, paused as we left it */
async function holdGoalBack() {
  if (!holdGoalDue || onHold() || !HOLD.goal() || !meta.threadId || heldRows.length || rowsWait()) return;
  holdGoalDue = false;
  const words = HOLD.goal(), pause = holdPause;
  try {
    await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard);
    const mine = () => flat(meta.goal) === flat(words) && meta.goalStatus === 'paused' && (!pause || stillOurs(pause));
    const went = await starting(() => (onHold() || !mine() ? false : request('thread/goal/set', { threadId: meta.threadId, status: 'active' }, 15000, (e, now) => { if (!e) goalIs({ goalStatus: now?.goal?.status || 'active' }); })));
    if (went === false && onHold()) return;   // on hold again: it stays aside
    holdPause = null;
    if (went === false) { log('the goal has another word since it was set aside: that one stands'); HOLD.drop(); } else HOLD.back();
  } catch (e) { holdGoalDue = true; log(`the goal that was set aside could not be set active again (${codeOf(e)}): asked again behind the next turn`); }
}
/** the wait is over and we do not set the goal going: where it was paused for that wait and stands so, by us or by somebody else over ours, that is said (a kill gives its own pause back, or says it) */
function goalEnds() { if (goalTold && meta.goalStatus === 'paused' && !killHolds()) goalSaid('goal-left-paused'); goalTold = 0; }
function goalSaid(code) { if (!meta.goal) return; says(code); record('event_msg', { type: 'goal_updated', goal: { objective: meta.goal, status: 'paused', timeUsedSeconds: Math.round((meta.goalElapsed || 0) / 1000) }, unchanged: true }); }
/** what was picked while rows waited in the program's queue is told once none is there, for the turns the program begins by itself */
function tellOwed() { if (owed && meta.threadId && !rowsWait()) { owed = false; tellSince({ ...threadUnder(), effort: null, styles: -1 }); } }
function startTurn(text, attachments = [], msgId = '', as = standing(), goes = null) { return starting(() => beginTurn(text, attachments, msgId, as, goes), as); }
/** …AND WHAT IS SENT WHILE THE LINK IS DOWN (row B-a134) waits in the same way until the transport stands (linkOpens) and until what the other
 *  machine said meanwhile is read (`linkRead`): that is still on its way then, behind the word that opens the link, and what is typed at that moment
 *  waits as well. The program answers in order, so once it has answered a list of ours all of it was read, and «does a turn run» is answered by what
 *  is true now. ONE AT A TIME, IN THE ORDER SENT (`linkLast`: the last one's end, said by the input loop once its frame is done): the second of two
 *  messages is judged by the turn the first began — a command's too, which the program may begin a moment after its answer (beginDue). A Stop ends
 *  this wait at once. IN_PLACE: a goal and a review wait in the same line; no Stop drops them. (What is PICKED waits for no message: each carries what it came
 *  in under, `standing`; a model, an effort and a style wait for the link alone, `readIn`, a permission mode for nothing.) A message that waits for a start before it (startOtherwise) stands in this line too, on a link that never was down. A STOP's OWN WAIT is the same (FOR_STOP; no Stop ends it), for STOP MEANS STOP: asked
 *  now it would name a turn that may be over, and the one that runs once the link is back would go on. The messages before it have gone back; a goal
 *  or a review before it has not, and the turn it begins is one this Stop is for. What is typed after a Stop that waits here waits for it, so the
 *  turn it stops is never that one. Never a dead button either: on a link that stands `quietMs` without a byte end its wait, and so do `quietMs`
 *  after all was read, whatever stands before it: it goes out by what is known here */
const LINK_READ_MS = 120000;   // as long as a turn's own start is waited for
const IN_PLACE = new Set(['set-goal', 'review-start']), PICKS = new Set(['set-model', 'set-effort', 'set-response-style']);
/** read once what the other machine said meanwhile is read, and in the order the frames came: each waits for the same promise, from the moment it came */
async function readIn(read) { while (linkRead) await linkRead.promise; return read(); }
let linkSpokeAt = 0, linkReadAt = 0;
/** …AND NO MORE THAN HELD_MAX OF THEM WAIT, the messages and what stands in their line (`inPlace`): the next one is refused, never an older one, and
 *  that is said — a message goes back into the box, one from elsewhere to its sender, a goal, a review and a pick in a sentence (notDone) */
const HELD_MAX = 200, inPlace = new Set();
const heldFull = () => heldRows.length + heldPeers.size + inPlace.size >= HELD_MAX;
/** A SENTENCE FOR THE PERSON GOES AS A CODE: the hub's reader draws it, the page words it in its reader's language (src/lib/notice-words.js) */
const says = (code, facts = {}) => record('event_msg', { type: 'wrapper_says', code, ...facts });
/** …by its code, else its name: a caught error's own words may quote what was sent */
const codeOf = (e) => String((e && (e.rpcCode ?? e.code ?? e.name)) ?? 'unknown');
function notDone(msg, why) {   // `why`: 'stop' | 'end' | 'full' | 'unanswered' | 'mode' | 'waits'
  if (msg.type === 'set-goal') goalStays(why); else if (msg.type === 'review-start') says('review-not-started', { why }); else says('pick-not-told', { why, what: msg.type.slice(4) });
}
async function linkOver(frame, { stop = stopGate.promise, stopIf = null, quietMs = 0, as = null } = {}) {   // `as`: what it came in under, for one that begins a turn; `stopIf`: does a Stop still end this wait?
  const quiet = gate(), began = Date.now();
  let due = false, before = frame.linkTurn ? (quietMs ? null : frame.linkTurn.before) : lineUp(frame).before;   // a Stop the link went under has its place already (linkShuts), and waits for nobody in it
  const watch = quietMs ? setInterval(() => { const over = (at) => Date.now() - Math.max(began, at) >= quietMs; if (linkTakes && (over(linkSpokeAt) || (!linkRead && over(linkReadAt)))) quiet.open(); }, 200) : null;
  if (quietMs) log('interrupt: it waits for the link to its machine and what was said meanwhile, or for what was sent before it');
  try {
    for (;;) {
      const out = as && startOtherwise(as), w = linkRead || before || out || (as && revertOut) || (due && !meta.activeTurnId && Date.now() < beginDueBy ? { promise: new Promise((r) => setTimeout(r, 50)) } : null);
      if (!w) return;
      const by = await Promise.race([w.promise.then(() => ''), quiet.promise.then(() => 'quiet'), ...(stop ? [stop.then(() => 'stop')] : [])]);
      if (by === 'stop' && stopIf && !stopIf()) { stop = null; continue; }
      if (by === 'stop') throw Object.assign(new Error('stopped while it waited for ' + (revertOut ? 'a rewind' : before ? 'the message before it' : linkRead ? 'the link to its machine' : 'the turn before it')), { stopped: true });
      if (by === 'quiet') { log(`interrupt: ${quietMs}ms on a link that stands ${linkRead ? 'without a byte' : 'and is read'} — it goes out now`); return; }
      if (w === before) { before = null; due = true; }
    }
  } finally { clearInterval(watch); }
}
function linkTurnOver(frame) { if (frame && frame.linkTurn) placeOver(frame.linkTurn); }
/** A STOP THE LINK WENT UNDER (`stopsOut`: those at work; `linkCuts`: how often a link that stood went): its ask may never have arrived, and where it
 *  was still at its sweep, what that read is not what is there now. So a sweep cut short is done again as a whole on the next link; behind a whole
 *  one the interrupt alone is asked again (linkReadOn), and all of it only where its time was over before that. A turn that began meanwhile is
 *  another message's, typed behind it, and runs on (`meant`: the turn a sweep named that had read what waits; without that, it may be a row's that waited). It keeps its place in the line: linkShuts gives it one,
 *  so what is typed from then on waits behind it.
 *  Where nobody answered it on a link that STANDS it is over, and owed (`stopOwed`): that link may be dead and not say so for a minute, and the
 *  next one is asked for that very turn. What waits behind it goes on once the end of its turn is read too, for a while: the program may answer first */
const stopsOut = new Set();
// {q, known}: the row a sweep's delete is out for (_clearQueueForStop); the one whose delete the link went under, until it is known what became of it.
// And the person's rows a sweep took out, until their words are given back at its end; and the rows the program had begun by the time of their delete,
// until it is judged whether this Stop cut their turn off (where the link went meanwhile: by the next sweep). `sweepMeant`: the turn the Stop at work named (`meant`)
let deleting = null, cutRow = null, takenOut = [], sweepMeant = null;
const drainedRows = [];
let linkCuts = 0, stopOwed = '', unheardStop = '';   // unheardStop: the turn whose interrupt nobody answered in time
const turnEnds = async (turnId) => { for (const until = Date.now() + STOP_SWEEP_RPC_MS; turnId && meta.activeTurnId === turnId && Date.now() < until;) await new Promise((r) => setTimeout(r, 50)); };
async function stopAgain(frame, cuts, turnId) {   // `turnId`: the turn it stopped, '' where none ran; null: the link went under the sweep
  const cut = cuts !== linkCuts, unheard = !!turnId && unheardStop === turnId;
  if (cut && (turnId === null || unheard)) return true;
  if (unheard && !cut && REMOTE_SID) stopOwed = turnId;
  if (frame.linkTurn && !unheard) await turnEnds(turnId);
  stopsOut.delete(frame);
  return false;
}
/** that list, asked once a link, whether something waits or not: what is typed an hour later finds it answered. An interrupt the link cut, or one
 *  that is owed, is asked anew behind it where its turn still runs, before anything that waits goes on; its answer is the first one's too, where that is still
 *  waited for. It is owed until somebody answers: the link may go, or say nothing, under this one as well */
function linkReadOn(from) {
  const here = () => linkTakes && from === child;   // …else the link went again: its next one is read on
  listQueueAll({ timeoutMs: LINK_READ_MS }).catch((e) => log(`what was said while the link was down: ${codeOf(e)}`)).then(() => {
    const cut = interruptInFlight, owed = cut ? cut.turnId : stopOwed;
    if (!here() || !owed) return;
    interruptInFlight = null;
    return Promise.resolve(owed === meta.activeTurnId ? interruptTurn(owed) : true).then((answered) => { stopOwed = answered || unheardStop !== owed ? '' : owed; if (cut) cut.over(answered); if (answered) return turnEnds(owed); });
  }).then(() => { if (here()) linkIsRead(); });
}
function linkIsRead() { const g = linkRead; linkRead = null; jumpBounds(); linkReadAt = Date.now(); tellMode(); if (g) g.open(); }
/** WHAT WAITS HERE: one row a message, a person's or another conversation's (`peer`: how it is said to its sender), in the order they came. Its bubble says that it waits (publishQueue says
 *  it again with each list) → false: it went back, it goes nowhere. `from`: who sent it where that is no person (another conversation's dispatch types /compact).
 *  B-b79a: FROM THE FIRST ONE THAT WAITS FOR ITS OWN MODE ON EVERY ROW IS LISTED, behind the program's (listedRows): the strip is what runs next, on every page. A listed row has an id of its
 *  own (`own-…`), keeps it, and begins by our own start alone, so none ever turns into a row of the program's queue under another id. It is edited and taken out here (ownRowOp) */
let rowN = 0;
const rowOf = (frame, facts) => frame.row || (frame.row = { id: '', n: ++rowN, wait: '', msgId: '', from: '', ts: Date.now(), attachments: attachmentDescriptors(encodeUserInput(facts.text, facts.files)), frame, out: gate(), begins: false, peer: null, cid: '', ...facts });
const sayRow = (row) => { if (!row.peer || row.id || row.frame.apart) publishQueue(programRows, { force: true }); };   // (another conversation's message that waits for a moment is in no list: nothing to say)
function rowLeaves(row) {
  const at = heldRows.indexOf(row);
  if (at < 0) return false;
  heldRows.splice(at, 1); writeMetaNow(); sayRow(row); jumpFactNews();
  return true;
}
function heldRefused(text, attachments, msgId, from) {   // HELD_MAX wait: said as `full` (`held` is the Claude wrapper's word: its agent restarts or reconnects, here the link may stand)
  retractUserRecord(msgId, `${HELD_MAX} wait already`);
  if (from === 'dispatch') says('command-not-run', { why: 'full' }); else if (from) says('automatic-not-run', { why: 'full' });   // (`task_failed` would end the turn that runs, in the hub's eyes)
  else emitTaskEvent('queue_dropped', { ...droppedRecordFor([{ id: '', msgId: asString(msgId), ts: Date.now(), text, attachments: attachmentDescriptors(encodeUserInput(text, attachments)) }], { dropId: `${process.pid}-${++dropSeq}`, turnId: null }), by: 'full' });
}
function listedRows() {
  const from = heldRows.findIndex((r) => r.frame && r.frame.apart);
  return from < 0 ? [] : heldRows.slice(from).filter((r) => r.frame).map((r) => {
    if (!r.id) { r.id = `own-${process.pid}-${r.n}`; r.frame.apart = true; if (r.peer) r.peer.listed(r); }
    const input = encodeUserInput(r.text, r.files), kind = r.peer ? 'peer' : r.from ? 'system' : 'user', full = queuedFullText(input), under = r.as ? r.as.permission : isOwnCommand(r) ? null : r.under;   // (`under`: known as the frame came, the rest of `as` once the link to its machine is read)
    return { id: r.id, msgId: r.msgId, preview: queuePreview(input), ...(kind === 'user' && full && full.length <= QUEUE_EDIT_MAX_CHARS && !isOwnCommand(r) ? { text: full } : {}), ...(r.attachments.length ? { attachments: r.attachments } : {}), ts: r.ts, kind, from: r.peer ? r.peer.fromName : null, ...WAITS.listed({ mode: (under && (under.mode || under.sandbox)) || '', begins: r.begins }) };
  });
}
const isOwnCommand = (r) => !r.peer && !r.files.length && isWrapperSlashCommand(r.text);
const peerBack = ({ text, cid, peer: c }, reason, maybe, mode = cid ? undefined : 'undelivered') => emitTaskEvent('peer_message_result', { ok: false, reason, text, fromName: c.fromName, kind: c.kind, maybe, mode });   // `maybe`: whether it ran is not known; `mode`: where it is the frame's first answer (one that was listed has a `cid`, and was told «queued» then)
const heldRows = [], waitWord = (link) => (revertOut ? 'a rewind' : linkRead ? 'the link to its machine' : (link && link.linkTurn ? link.linkTurn.before : linkLast) ? 'the message before it' : 'the turn before it'), waitOver = (link, as) => (link ? linkOver(link, { as }) : takeBackOver());
async function heldByTakeBack(row, link = null, as = null, wait = () => waitOver(link, as)) {   // `link`: the frame that waits in the line (linkOver), `as`: …and what it came in under; none: it waits for a take-back. `wait`: …for something else (gapOver)
  row.wait = waitWord(link);
  if (!heldRows.includes(row)) {
    const next = heldRows.findIndex((r) => r.n > row.n);
    heldRows.splice(next < 0 ? heldRows.length : next, 0, row); if (heldRows.some((r) => r.frame && r.frame.apart)) row.frame.apart = true; writeMetaNow(); sayRow(row);
  }
  try { await Promise.race([wait(), row.out.promise]); } catch (e) { log(`${row.peer ? 'peer-message' : 'chat-input'}: ${e.message}`); }
  if (!heldRows.includes(row)) return false;
  if (!row.frame.apart) rowLeaves(row);   // it waits no more; one that is listed stays till it begins
  return true;
}
/** a message that jumps the queue waits as well, in no list, and so does a notice on its way into the turn that runs (`maybe`): a Stop hands it back by the throw, or as the program answers, the program's end by `heldBack` */
const heldPeers = new Set();
/** …AND THE FILE SAYS THE PERSON'S WORDS THAT WAIT, whole, as the record this wrapper would write at its end (`left`: src/waits-as-typed.js `leftIn`). A row whose start is out while no turn began since: a Stop leaves it to its interrupt, but the end cannot know that the program took it. Its words go back too, said as started (its bubble stays) */
const askedOnly = (r) => r.begins && r.begun === turnsBegunCount;
const LEFT = WT.leftIn(meta, {
  rows: () => [...takenOut, ...heldRows.filter((r) => (!r.begins || askedOnly(r)) && !r.from && !r.peer).map((r) => (r.begins ? { ...r, started: true } : r))],   // …and what a Stop has taken out of the program's queue and not given back yet
  goal: () => stillOurs(goalPaused),
});
async function peerHeldByTakeBack(frame, link = null, as = null) { frame.wait = waitWord(link); heldPeers.add(frame); try { await waitOver(link, as); } finally { heldPeers.delete(frame); } }
/** …THE PERSON'S WORDS THAT WAIT GO BACK INTO THE BOX, in one record, the oldest first: at a Stop — no turn began for them, and the hub counts one from
 *  each send on, so its end is said too — and as the program ends (`exit`), where nothing else holds them. What nobody typed here is never put into
 *  the person's box: it is dropped, and the conversation says so by a code, with why (`command-not-run`, `automatic-not-run`; `task_failed` would end the turn
 *  that runs, in the hub's eyes). No sender waits for that word: a dispatch waits for the compaction's own end, at most its bound (src/server/worker-dispatch.js) */
function heldBack(exit = false) {
  if (exit) for (const c of heldPeers) if (c.card) c.card();
  if (exit) for (const c of heldPeers) emitTaskEvent('peer_message_result', { ok: false, reason: 'the agent ended while it waited for ' + c.wait, text: c.text, fromName: c.fromName, kind: c.peerKind, maybe: c.maybe, mode: c.card ? 'undelivered' : undefined });   // (`mode`: a notice on its way has had no answer yet, and this is it)
  if (exit) heldPeers.clear();
  if (exit) for (const m of inPlace) notDone(m, 'end');
  if (exit) for (const m of atGate) { const n = normalizeChatInput(m.text || ''); heldRows.push(rowOf(m, { text: n.text || '', files: [...n.attachments, ...(m.attachments || [])], msgId: asString(m.msgId), from: asString(m.origin), under: currentPermission })); }   // row B-fea9: they stood in the chat as if they had gone
  // …and the words of what a Stop had taken out and not given back yet, and of a row whose turn it was to end, unless that turn is over
  if (exit) for (const d of drainedRows.splice(0).reverse()) if (d.row && !completedTurns.has(cidTurns.get(d.cid))) takenOut.splice(d.at, 0, { ...d.row, started: true });
  const out = exit ? takenOut.splice(0) : [];
  heldRows.unshift(...out);
  const asked = cutRow || deleting, begun = cidTurns.get(asString(asked?.q?.clientUserMessageId));   // B-a134: taken out or not, nobody can be asked any more
  if (exit && asked && !(begun && completedTurns.has(begun))) {
    const { q, known } = asked, cid = asString(q?.clientUserMessageId);
    if (known ? known.kind !== 'peer' : !AGENT_ROW_CID.test(cid)) heldRows.splice(out.length, 0, { id: asString(q?.id), msgId: known?.msgId || cid, ts: known?.ts || null, text: queuedFullText(q?.input), attachments: attachmentDescriptors(q?.input), ...(begun ? { started: true } : {}) });
    else if (known?.text && !begun) emitTaskEvent('peer_message_result', { ok: false, reason: 'the agent ended while a Stop took it back', text: known.text, fromName: known.from || null, kind: known.via || null, maybe: true });   // B-698b: nobody said that it is out, so the next process may run it
  }
  const all = heldRows.splice(0), back = (r) => !r.begins || (exit && (r.into || askedOnly(r))), rows = all.filter(back), own = rows.filter((r) => !r.from && !r.peer), others = rows.filter((r) => r.from), peers = rows.filter((r) => r.peer), listed = rows.filter((r) => r.frame && r.id);
  heldRows.push(...all.filter((r) => !back(r)));   // its start went out: the interrupt is for its turn
  const goal = stillOurs(goalPaused);
  goalKept();
  if (!rows.length) return;
  for (const r of rows) {
    if (r.frame) { r.stopped = true; r.out.open(); }
    if (r.begins) { r.started = true; r.wait = r.into ? 'an answer to turn/steer' : 'its turn to begin'; }
    if (!r.started) retractUserRecord(r.msgId || r.cid, `given back by ${exit ? 'the end' : 'Stop'} before it ran`);
  }
  for (const r of listed) emitTaskEvent('queue_op_result', { op: 'remove', id: r.id, ok: true, msg_id: r.msgId, reason: 'stopped' });   // before the list without them (the sweep's rule (b))
  for (const r of peers) peerBack(r, exit ? 'the agent ended while it waited for ' + r.wait : 'stopped while it waited for ' + r.wait, r.begins || undefined);   // (asked for and not answered: nobody knows)
  if (others.length && !listed.length) publishQueue(programRows, { force: true });   // their bubbles wait no more
  if (own.length) emitTaskEvent('queue_dropped', exit ? LEFT.ends(own, goal) : droppedRecordFor(own, { dropId: `${process.pid}-${++dropSeq}`, turnId: null }));   // (its goal: goalKept said it)
  for (const r of others) says(r.from === 'dispatch' ? 'command-not-run' : 'automatic-not-run', { why: exit ? 'end' : 'stop' });
  if (listed.length) publishQueue(programRows, { force: true });
  if (!exit && !meta.activeTurnId && rows.length > peers.length) emitTaskEvent('turn_aborted', { turn_id: null });
  if (!exit) writeMetaNow();   // (an end writes it as its last act)
  jumpFactNews();
}
/** a turn begun with another conversation's message → the id its record bears: the turn it went into is said of it as of a person's */
const newPeerCid = () => { const cid = `peer-${process.pid}-${nextId++}`; noteRecordedUserCid(cid); return cid; };
async function startPeerTurn(text, as) {
  const cid = newPeerCid();
  await startTurn(text, [], cid, as);
  return cid;
}
/** what of ours names a style (a pick, a start, what is told behind one) and is not answered yet. Taken: the thread has it; not taken, or not
 *  answered at all: it has what it had before. Until the last one is answered the thread counts as told of what that one names */
let stylesOut = 0;
function styleAsked(v) { if (!stylesOut++) styleBefore = threadStyle; threadStyle = v; }
function styleAnswered(v, taken) { stylesOut--; if (taken) styleBefore = v; if (!stylesOut) threadStyle = styleBefore; }
let startUnder = null, startAnswered = null, turnUnder = null, itsOwn = { id: null, permission: null };   // what our start that is out goes under; {id, under} of the last one answered; what the turn it began runs under (none: the program began it); the last turn that the program began, and the mode the thread stood at then
async function beginTurn(text, attachments, msgId, as = standing(), goes = null) {
  if (!meta.threadId) throw new Error('No threadId available for turn/start');
  let input = encodeUserInput(text, attachments);
  if (!input.length) return false;
  await injectTaskContextForTurn(); // deliver task context/updates before the turn
  const go = goes ? goes() : true;   // (one that waited hands its words as they are by now)
  if (!go) return false;
  if (go !== true) input = go;
  if (as.permission === NOT_READ && threadPolicy) as = { ...as, permission: threadPolicy };   // it came in where nobody had read the mode: what the thread was told since is a read-only one, or nothing (what is typed goes in its order, and no window on another machine's run serves a jump)
  // COMMANDING an effort re-points the THREAD too (TurnStartParams.effort:
  // "Override the reasoning effort for this turn and subsequent turns",
  // 0.153.4) — so our belief about the thread moves the moment we send it, and
  // the turn_context synthesized when `turn/started` comes back (usually BEFORE
  // this reply resolves) quotes the value this turn really runs at. Reverted if
  // the call is refused, so a rejected command never relabels a later turn.
  const level = as.effort || (levelDoubt || as.threadEffort !== threadEffort || as.effort !== effort ? as.threadEffort : ''), told = { effort: level ? effortsTold.tell(threadEffort, level) : null };
  const byName = as.model || (as.threadModel && as.threadModel !== threadModel ? as.threadModel : '');   // the model it came in under; none picked: the thread's by then, where that is another one now
  const over = (how) => {   // of an effort that nobody answered the one before counts
    modeOver(told.mode, how, as.permission); threadModel = modelsTold.over(threadModel, told.model, how); startPolicy = startsTold.over(startPolicy, told.start, how);
    meta.threadEffort = threadEffort = effortsTold.over(threadEffort, told.effort, how === 'taken' ? how : 'refused'); if (told.effort) levelOver(told.effort, how); if (told.named) told.named(how);
  };
  if (level) { threadEffort = level; meta.threadEffort = threadEffort; levelsNamed++; if (as.effort) told.named = nameEffort(level); }
  else if (levelDoubt || as.effort !== effort || (as.byDefault && effortNamed)) {   // it came in at the default, which has no name, and one was picked since, or the thread was not told of the default yet, or may not have it
    const word = nameEffort(''), level0 = effortAsked('');
    request('thread/settings/update', { threadId: meta.threadId, effort: null }, LINK_READ_MS, (e) => { const how = howOver(e); word(how); level0(how); }).catch((e) => log('the default effort was not taken: ' + codeOf(e)));
  }
  const on = byName || threadModel || '';   // the model it runs on, a start that names none too
  if (!turnStartsInFlight++) startUnder = { ...as, level, on };
  const at = tells, stood = toldAt === at, named = !!(as.personality || threadStyle !== personality || as.styles !== stylesPicked);   // is its style named?
  let resp, isOver = false;
  const settle = (e) => {   // at the answer's own line
    if (isOver) return;
    isOver = true;
    if (e && toldAt === at && (e.rpcCode === undefined || !stood)) toldAt = -1;   // not answered, or refused behind something told: nobody knows that the thread stands as it was started
    over(howOver(e));
    if (named) styleAnswered(as.personality, !e);
  };
  if (named) styleAsked(as.personality);
  try {
    const asked = request('turn/start', {
      threadId: meta.threadId,
      input,
      clientUserMessageId: msgId || undefined,   // B-437e unit 3a: its item names it, as a queued message's does — the one witness of the turn it went into (this start may be steered into a running one)
      cwd: meta.cwd,
      approvalPolicy: as.permission.approvalPolicy,
      sandboxPolicy: as.permission.sandboxPolicy,
      model: byName || undefined,
      effort: level || undefined,
      // unset ⇒ absent (never `null`: a null CLEARS the thread's personality,
      // which is not the same as "leave the agent's own config alone") — but
      // where one was picked since, or the thread still has one that was taken away: that is cleared
      ...(named ? { personality: as.personality || null } : {}),
    }, 120000, settle);
    told.mode = modesTold.tell(threadPolicy, as.permission); told.start = startsTold.tell(startPolicy, as.permission); threadPolicy = startPolicy = as.permission; toldAt = at;
    if (byName) { told.model = modelsTold.tell(threadModel, byName); threadModel = byName; }
    tellSince(as);
    resp = await asked;
  } catch (e) {
    settle(e);   // (it did not go out at all)
    tellMode();
    throw e;
  } finally {
    turnStartsInFlight--;
  }
  const startedId = resp?.turn?.id || currentTurnId;
  startAnswered = { id: startedId, under: { ...as, level, on } };
  // B-437e unit 3a: two starts at once, and the program put this one INTO the turn that runs: the id it answers with begins no turn
  if (meta.activeTurnId && turnsBegun.has(meta.activeTurnId) && !turnsBegun.has(startedId)) return false;   // no turn of its own is due
  // The turn/completed notification can be processed BEFORE this reply's
  // promise resolves (same stdout chunk; notifications are handled
  // synchronously, replies on a microtask) — a turn that already ended must
  // not be re-marked active, or every later chat-input would queue forever.
  if (completedTurns.has(startedId)) { completedTurns.delete(startedId); return startedId; }
  if (!turnsBegun.has(startedId)) turnPolicy = as.permission;   // answered before it is said to have begun: what it may do is known by now
  currentTurnId = startedId;
  meta.activeTurnId = currentTurnId;
  meta.streaming = true;
  scheduleMeta();
  return startedId;
}
/** …AND WHAT WAS PICKED BEFORE THAT START LEFT IS FOR WHAT COMES BEHIND: a start sets the thread to what its message came in under («this turn and
 *  subsequent turns»), so the program is told right behind it what stands now, for the turns it begins by itself: each by itself, for one it does not
 *  take is no reason to miss another. A WIDER permission mode is not told (tellMode) */
function tellSince(as) {
  const now = standing(), since = {};
  tellMode();
  if (rowsWait()) { owed = true; return; }   // B-b79a: it would reach rows that were typed before it (tellOwed)
  if (now.model !== as.model && now.model) since.model = now.model;
  if (now.effort !== as.effort) since.effort = now.effort || null;
  if (now.styles !== as.styles && now.personality !== as.personality) since.personality = now.personality || null;
  for (const [k, v] of Object.entries(since)) {
    const styled = k === 'personality', told = k === 'model' ? modelsTold.tell(threadModel, v) : null, named = k === 'effort' ? nameEffort(v || '') : null, level = k === 'effort' ? effortAsked(v || '') : null;
    const over = (how) => { threadModel = modelsTold.over(threadModel, told, how === 'taken' ? how : 'refused'); if (named) { named(how); level(how); if (effortSaid === (v || '')) effortSaid = null; } if (styled) styleAnswered(v || '', how === 'taken'); };
    if (k === 'model') threadModel = v; else if (styled) styleAsked(v || ''); else effortSaid = v || '';
    request('thread/settings/update', { threadId: meta.threadId, [k]: v }, LINK_READ_MS, (e) => over(howOver(e))).catch((e) => log(`the ${k} picked behind a message was not taken by the program: ${codeOf(e)}`));
  }
}
const completedTurns = new Set();

// ── THE INPUT QUEUE (queue + steer, design-harness-plugins §1 P2 follow-up) ──
// The app-server OWNS the queue; we do not keep a shadow copy of it. Measured
// against a live 0.153.4 `codex app-server` (scripts/test-codex-p2-wrapper
// mirrors every shape):
//   thread/queue/add     {threadId, input, clientUserMessageId}
//                        → {queuedSubmission:{id, input, clientUserMessageId}}
//   thread/queue/list    {threadId, cursor?, limit?}
//                        → {data:[QueuedSubmission], nextCursor:string|null}
//   thread/queue/delete  {threadId, queuedSubmissionId} → {deleted:boolean}
//   thread/queue/update  {threadId, queuedSubmissionId, input}   // input REQUIRED
//                        → {queuedSubmission}
//   thread/queue/reorder {threadId, queuedSubmissionIds:[string]} → {}  // FULL ORDER
//   thread/queue/start   {threadId, queuedSubmissionId?:string|null} → {turn}
//                        // …with NO id = "run the whole queue now"
//   turn/steer           {threadId, input, expectedTurnId, clientUserMessageId?}
//                        → {turnId}
// There is NO `thread/queue/remove` on 0.153.4 — the removal verb is
// `delete` and its field is `queuedSubmissionId`. Shapes above are from the
// 0.153.4 schema dump (`codex app-server generate-json-schema`), not guesses.
// THE TWO DISCIPLINES OF THE FULL-ORDER VERB (design-harness-features §2.1):
//   (a) `reorder` replaces the ENTIRE order, so the list it is computed from
//       must be paged to the END — a truncated page + a full-order replace
//       DELETES every queued item we never read. listQueueAll() is the only
//       reader allowed to feed it, and it reports `complete` honestly.
//   (b) the order is computed from a FRESH list at landing time, never from
//       what the client had on screen: the peer lane (backend-caps
//       peerDelivery 'rpc-queue') can `queue/add` between the render and the
//       drop, and those unknown ids keep their server-side place simply
//       because they are IN that fresh list. The ws frame therefore speaks
//       RELATIVE (`afterId`, null = front) and the absolute array is born
//       here, one RPC before it is sent.
// Two measured facts drive the steer implementation:
//   (1) turn/steer does NOT dequeue the item, not even when the steer carries
//      the queued item's own clientUserMessageId => we delete it ourselves, or
//      the message runs twice.
//   (2) several turn/steer calls inside ONE turn are accepted => "steer all" is
//      sequential steers in queue order, each keeping its own input (images and
//      per-message ids survive), not one concatenated blob.
// ORDER: steer FIRST, delete on success. A steer failing is a DESIGNED path
// (review/compact turns answer ActiveTurnNotSteerable, and a turn can end
// between the click and the RPC), and on that path the item must simply stay
// queued in its original position — which delete-first could not restore.
const queueMeta = new Map();   // clientUserMessageId → {kind:'user'|'peer', msgId, ts, from, over}
// WHICH LIST MAY SAY A ROW HAS LEFT (主开发 r15148): `over` = the number of the row's add, given when that add was answered (or failed), null
// until then. A list asked before that knows nothing of the row, and its answer can come after the row was noted: it once dropped such a
// note, so a Stop named no bubble, and an agent's message it dropped was not handed back.
let queueAddsOver = 0;
let queueFingerprint = null;
let queueRefreshInFlight = false, queueRefreshAgain = false;
// Stop is emptying the queue: hold every publish until the sweep has emitted
// its per-item removal results (see clearQueueForStop — a republish that
// overtakes a result tells the user the message RAN). The latch lives on
// publishQueue, the ONE choke point, because refreshQueue is NOT the only
// publisher: `turn/started` re-publishes meta.queue with no RPC at all, and
// mid-sweep that cached list is stale — it resurrected bubbles the sweep had
// already reported as removed, with their real msgIds (round-2 review).
// queueSweepSeq additionally invalidates a list that was already IN FLIGHT
// when the sweep began: it answers after the latch drops, with pre-sweep rows.
let queueSweepActive = false;
let queueSweepSeq = 0;
// A `queue-resync` that arrived while the sweep held the latch. The sweep's
// closing refresh is fingerprint-deduped against what WE last published, so it
// cannot be the answer to "state it again" — the owed re-statement is FORCED
// after it (see resyncQueue).
let queueResyncOwed = false;
// Stop is a SAFETY CONTROL: it must not sit behind a wedged app-server. Every
// RPC the sweep makes is budgeted, the whole sweep is capped, and whatever is
// left when the cap expires is REPORTED (ok:false) instead of delaying the
// interrupt (round-2 review: 15s per RPC × N items before the user's Stop).
const STOP_SWEEP_RPC_MS = 2500;
const STOP_SWEEP_TOTAL_MS = 6000;
const FOR_STOP = { stop: null, quietMs: STOP_SWEEP_TOTAL_MS };   // B-a134: …and as long it waits on a link that stands (linkOver)
// …and inside that cap, how long the sweep waits for the app-server to NAME the turn a drained row entered (its
// `userMessage` item) before judging that row (lane codex-interrupted-putback). No name in time ⇒ `gone`, as before.
const STOP_DRAIN_WITNESS_MS = 1000;

// ── WHO WROTE THE BUBBLE (owner 2026-09-07) ──────────────────────────────
// A user message gets its bubble from the record THIS wrapper writes as the
// text passes through it (handleInput's chat-input / peer-message lanes). The
// app-server's QUEUE, however, belongs to the THREAD and outlives us: a
// resumed thread hands the new wrapper a queue it never filled (measured on
// the owner's session: `queue_changed n=25` two seconds after boot, every
// `clientUserMessageId` minted by the wrapper this one replaced). Steering
// that queue put 25 messages into the turn and produced ONE bubble — the one
// typed after the resume.
// So every client id whose bubble we have ALREADY written is remembered here,
// and anything entering the turn under an id we do not know gets a record.
// An entry is only load-bearing between a submission's SEND and its commit —
// at most one turn's worth of queued messages (the owner's outlier was 25) —
// so the FIFO cap is about a long session's memory, not about correctness.
const recordedUserCids = new Set();
function noteRecordedUserCid(cid) {
  if (!cid) return;
  recordedUserCids.add(String(cid));
  if (recordedUserCids.size > 500) recordedUserCids.delete(recordedUserCids.keys().next().value);
}

/** A user record we ALREADY wrote will never be committed by the app-server
 *  AS WRITTEN. Our copy is written before the submission is accepted (the
 *  bubble has to appear when the user presses Enter, not when an RPC returns),
 *  so this is usually learned AFTER the fact: the send threw, the queued item
 *  was removed by Stop / by the user before it ran, or its TEXT was rewritten
 *  while it waited (the `edit` verb — the submission still runs, but not with
 *  the words our record claims). It is ALSO how the one case we
 *  know in advance speaks (a wrapper-served slash command, round 4) — because
 *  the record itself is not ours alone: the SERVER writes a preview copy of the
 *  same submission under the same id and it lands FIRST, so a marker on OUR
 *  record is never the copy the merge reads. An out-of-line event that names
 *  the ID reaches whichever copy survived. The record STAYS — the user really did
 *  send that text and the bubble is the truth — but the reader must not let it
 *  CLAIM a codex twin, because no twin will ever come and a leaked claim
 *  deletes an unrelated codex-only record of the same text later (round-2
 *  finding ④'s second back door).
 *  It names the record by IDENTITY, never by content: an attachment's data URL
 *  can be megabytes, and re-deriving the reader's content key here would be a
 *  second copy of that algorithm, free to drift. A record with no identity
 *  (`webui_msg_id: ''` — a client frame that carried no msgId) cannot be
 *  retracted; it also never keys by id, so it is the one shape this cannot
 *  cover, and the chat-input path never produces it (ws-handler mints a msgId
 *  for every frame that carries none). */
function retractUserRecord(id, reason) {
  const msgId = asString(id);
  if (!msgId || !recordedUserCids.has(msgId)) return false;
  record('event_msg', { type: 'webui_user_retracted', msg_id: msgId, reason: String(reason || '') });
  log(`retracted the user record for ${msgId}: ${reason} — it never reached the app-server, so it claims no twin`);
  return true;
}

/** `UserInput[]` (the wire shape queue rows and steers carry) → the
 *  `response_item` content blocks a user record uses. The exact inverse of
 *  encodeUserInput, and — for text and data-URL images — BYTE-IDENTICAL to
 *  codex's own rollout copy of the same message (verified against 3/3 typed
 *  messages in the owner's rollout), which is what makes the two copies
 *  collapse into one bubble on rebuild (mergeCodexRecords).
 *  A localImage/skill/mention block has no faithful rollout spelling, so it is
 *  rendered as the same bracketed marker the queue strip shows rather than
 *  guessed at — such a message can still double after a reload.
 *  SINCE ROUND 3 THIS IS ALSO THE CHAT-INPUT PRODUCER's spelling: handleInput
 *  used to hand-roll `[...attachments, text]`, which reversed codex's own
 *  order (measured: 0 of 5489 user records in the local corpus begin with an
 *  `input_image`) and so could never collapse. One function, one order, both
 *  producers — and the SERVER's preview record (CodexAdapter._buildUserPreview,
 *  which wins the fingerprint because it is written first) matches it too;
 *  test-codex-p2-wrapper ⑦ compares those two byte for byte. */
function userInputToContent(input) {
  const content = [];
  for (const item of asArray(input)) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === 'text' && item.text) content.push({ type: 'input_text', text: String(item.text) });
    else if (item.type === 'image' && item.url) content.push({ type: 'input_image', image_url: String(item.url) });
    else if (item.type === 'localImage' && item.path) content.push({ type: 'input_text', text: '[image]' });
    else if (item.type === 'skill' && item.name) content.push({ type: 'input_text', text: `[skill ${item.name}]` });
    else if (item.type === 'mention' && item.name) content.push({ type: 'input_text', text: `[@${item.name}]` });
  }
  return content;
}

/** Write the user bubble for a message entering the turn that this wrapper
 *  never typed (an INHERITED queue item — steered by us, drained by the
 *  app-server, or steered by a second attached client). Returns true when a
 *  record was written.
 *  `webui_queue_id` is an OUT-OF-BAND marker — the app-server's own
 *  clientUserMessageId — that both readers strip from the message-id hash
 *  (exactly like `webui_peer`), so the live and rebuilt bubbles share one id,
 *  while the merge keys the record BY it: the cid names one submission, and two
 *  inherited items with the same text are two messages (round 2 — keying that
 *  bubble on its content deleted the second one on reload). codex's own copy of
 *  the message is retired against ours by the merge's content CLAIM.
 *  `webui_queue_via` says which producer wrote it — forensics for a buffer dump
 *  ('steered' = the instant `turn/steer` landed, ~42s BEFORE the app-server
 *  commits the message, measured on the owner's session; 'drained' = the
 *  app-server ran the item itself and its `item/completed` twin was the only
 *  notice) — while `webui_after_commit` is the READER's contract, set by every
 *  producer of ours that writes AFTER the app-server has already persisted its
 *  own copy of the submission (here and the idle peer path). Ours normally
 *  comes first, so the merge lets codex's later copy consume our claim; a
 *  record that comes LAST has to yield to the copy already on screen instead,
 *  or one message renders twice. One reader-facing marker for that fact, so a
 *  new producer answers ONE question: had the app-server committed it yet?
 *  The markers ride LAST so the stable payload stays {type, role, content}. */
const INBOUND_USER_VIA = { steered: 'steered', drained: 'drained' };
function recordInboundUserMessage(cid, content, via) {
  const id = asString(cid);
  const kind = INBOUND_USER_VIA[via] || 'steered';   // an unnamed producer is treated as EARLY: it may never delete a bubble
  if (!id || recordedUserCids.has(id)) return false;   // ours already, or the app-server's own turn/start commit
  const blocks = asArray(content);
  if (!blocks.length) {
    // A submission we do not know, entering the turn, that we cannot render:
    // say so rather than drop it the way `userMessage` itself was dropped.
    log(`queued submission ${id} (${kind}) entered the turn with no renderable content — no bubble written`);
    return false;
  }
  noteRecordedUserCid(id);
  record('response_item', {
    type: 'message', role: 'user', content: blocks, webui_queue_id: id, webui_queue_via: kind,
    ...(kind === 'drained' ? { webui_after_commit: true } : {}),
  });
  log(`recorded the user bubble for queued submission ${id} (${kind}) — this wrapper never typed it`);
  return true;
}

function noteQueued(clientUserMessageId, info) {
  if (!clientUserMessageId) return;
  queueMeta.set(String(clientUserMessageId), { kind: 'user', msgId: '', ts: Date.now(), from: null, over: null, ...info });
  if (queueMeta.size > 200) queueMeta.delete(queueMeta.keys().next().value);
}
/** the row's add is over, answered or failed: every list asked from now on may say the row has left the queue */
function queueAddOver(cid) { const k = queueMeta.get(String(cid)); if (k) k.over = ++queueAddsOver; }
/** a row THIS wrapper holds no note of (one it inherited): an agent's or a notification's by the id its writer gave it, never the person's */
const AGENT_ROW_CID = /^(peer|notif|jump)-\d+-\d+$/;
/** What a listed row IS: as its note says. An agent's row with no note is 'system': never the person's (no edit, no steer), and not 'peer'
 *  either — the hub binds a frame it waits for to a 'peer' row (src/server/queued-wakes.js bindNew), and this one is not a frame of ours. */
const rowKind = (known, cid) => (known ? known.kind : AGENT_ROW_CID.test(cid) ? 'system' : 'user');
/** What is known of a row that is taken out unrun. Another conversation's message, or a notice, that an EARLIER process put into the program's queue is not
 *  in `queueMeta`, and its words went nowhere (B-698b): the row itself has them, and the hub knows by them whose they are */
const knownRow = (q) => { const cid = asString(q?.clientUserMessageId); return queueMeta.get(cid) || (AGENT_ROW_CID.test(cid) ? { kind: 'peer', msgId: '', from: null, text: headOff(queuedFullText(q?.input)) } : null); }, headOff = (text) => (JK && typeof JK.jumpHeadOff === 'function' ? JK.jumpHeadOff(text) : text);   // (a jump's head line is ours)

/** <=120 chars of what this queued submission will actually send. */
function queuePreview(input) {
  const parts = [];
  for (const item of asArray(input)) {
    if (item?.type === 'text' && item.text) parts.push(String(item.text));
    else if (item?.type === 'image' || item?.type === 'localImage') parts.push('[image]');
    else if (item?.type === 'audio' || item?.type === 'localAudio') parts.push('[audio]');
    else if (item?.type === 'skill' && item.name) parts.push(`[skill ${item.name}]`);
    else if (item?.type === 'mention' && item.name) parts.push(`[@${item.name}]`);
  }
  const text = oneLine(parts.join(' '));
  return text.length > 120 ? text.slice(0, 119) + '…' : text;
}

/** The FULL text of a queued submission (its text elements, joined). The
 *  client's edit control opens THIS, never the 120-char `preview`: editing a
 *  truncated copy and sending it back would silently delete the rest of the
 *  message. Capped — a megabyte paste is not something to ship on every
 *  `queue_changed`, and an item with no `text` field simply offers no edit
 *  control (an honest absence beats a lossy editor). */
const QUEUE_EDIT_MAX_CHARS = 20000;
function queuedFullText(input) {
  const parts = [];
  for (const item of asArray(input)) if (item?.type === 'text' && item.text) parts.push(String(item.text));
  return parts.join('\n');
}
/** A queued input's attachments as the put-back's DESCRIPTORS (type / mime / name) — never bytes, a data URL or a path. */
function attachmentDescriptors(input) {
  return asArray(input).filter((e) => e && e.type !== 'text').map((e) => ({ type: String(e.type || ''), mime: /^data:([^;,]+)/.exec(typeof e.url === 'string' ? e.url : '')?.[1] || null, name: typeof e.name === 'string' ? e.name : null }));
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
let dropSeq = 0;   // the put-back record's id: `${pid}-${n}` — the server's idempotency key

/** The BYTE-IDENTICAL inline twin of src/queue-putback.js drainedWasStopped (lane codex-interrupted-putback): a row the
 *  app-server drained under the Stop sweep was STOPPED iff the turn it entered is the turn Stop interrupts and has not
 *  ended. test-queue-putback pins this text to that one. */
function drainedWasStopped({ turnId, stopTurnId, ended } = {}) {
  return typeof turnId === 'string' && turnId !== '' && turnId === stopTurnId && ended !== true;
}

/** WHICH TURN a queued submission entered (lane codex-interrupted-putback): the app-server's own witness — its
 *  `userMessage` item carries the submission's clientId, its notification the turnId. The Stop sweep reads it for a
 *  row drained under it; bounded FIFO (one turn's worth matters, like recordedUserCids). */
const cidTurns = new Map();   // clientUserMessageId → turnId
let cidTurnWaiters = [];
function noteCidTurn(cid, turnId) {
  const c = asString(cid), t = asString(turnId);
  if (!c || !t) return;
  cidTurns.delete(c); cidTurns.set(c, t);
  if (jumpsQueued.includes(c)) jumpWritten(c);   // B-60a0 U4: a jump's message is the turn's now — its act ends
  if (cidTurns.size > 200) cidTurns.delete(cidTurns.keys().next().value);
  for (const w of cidTurnWaiters.splice(0)) w();
  jumpFactNews();
}
/** B-60a0 U5 (主开发 r14361 / r14363): WHICH MESSAGE EACH TURN CARRIES — the clientId of its FIRST userMessage item ('' when it names
 *  none: a goal's turn); bounded. And the turns begun on a kill's NEW process from its resume on (a count, and the last ids): the row
 *  proof tells apart what began before its list answered and after. */
const turnUserCid = new Map();   // turnId → the clientId its first userMessage item names ('' none)
const turnFirstKind = new Map();   // turnId → the type of its FIRST item of any kind (r14364 A (2))
function noteTurnFirst(turnId, type) { const t = asString(turnId); if (!t || turnFirstKind.has(t)) return; turnFirstKind.set(t, asString(type)); if (restartWatch && restartTurnIds.includes(t)) log(`jump kill: a turn of the new process (${t.slice(-8)}) — its first item: ${asString(type) || '?'}`); if (turnFirstKind.size > 200) turnFirstKind.delete(turnFirstKind.keys().next().value); jumpFactNews(); }
let restartWatch = false, restartTurnCount = 0, restartCid = '';   // restartCid: the kill's message on the new process (the measure's yes / no)
const restartTurnIds = [];
function noteTurnUser(turnId, cid) {
  const t = asString(turnId); if (!t || turnUserCid.has(t)) return;
  const c = asString(cid);
  turnUserCid.set(t, c);
  if (turnUserCid.size > 200) turnUserCid.delete(turnUserCid.keys().next().value);
  if (restartWatch && restartCid && restartTurnIds.includes(t)) log(`jump kill: a turn of the new process (${t.slice(-8)}) — its first user item names the message: ${c === restartCid ? 'yes' : 'no'}`);   // r14382 SMALL 2: yes / no only
  const ke = jumpAct && jumpAct.entry;   // r14363 line 7: the goal resumed and ANOTHER turn went first — the notice says so at that fact, never «runs now»
  if (ke && ke.level === 'kill' && ke.goalResumed && !ke.told && !ke.left && !ke.ending && ke.proof && ke.proof.state === 'held' && restartTurnIds.includes(t) && c !== ke.cid) { ke.stayed = 'queued'; sayJump(ke); }
  jumpFactNews();
}
/** B-437e unit 3a: WHICH TURN A MESSAGE BELONGS TO — one `user_turn` record a message ({ msg_id: the id it was sent under, turn_id, began }),
 *  written when the program shows it as an item of a turn. `began`: it is what its turn began with, so a take-back may name that turn by it;
 *  one that joined a turn (steered) is no place to go back to, since the program takes a turn whole — also where it is the first message of a
 *  turn that began with none (a goal's), and where it is a command (/compact, /review), whose turn holds no message at all. Not said of a turn
 *  whose begin this wrapper did not read: that is not known */
const turnsBegun = new Set(), turnsSaid = new Set(), steeredIds = new Set();
let turnBegunLast = '';
function keepIn(set, v, max) { set.add(v); if (set.size > max) set.delete(set.values().next().value); }
function noteTurnBegun(turnId) {
  const t = asString(turnId);
  if (!t || turnsBegun.has(t)) return;
  keepIn(turnsBegun, t, 200); turnBegunLast = t;
  turnsBegunCount++; beginDueBy = 0;
  jumpFactNews();
}
function sayUserTurn(msgId, turnId) {
  const id = asString(msgId), t = asString(turnId);
  if (!id || !t || turnsSaid.has(id)) return;
  keepIn(turnsSaid, id, 500);
  const began = steeredIds.has(id) ? false : turnsBegun.has(t) ? turnFirstKind.get(t) === 'userMessage' && turnUserCid.get(t) === id : null;
  record('event_msg', { type: 'user_turn', msg_id: id, turn_id: t, ...(began === null ? {} : { began }) });
}
/** B-437e unit 3a: THE TAKE-BACK — thread/revert { threadId, beforeTurnId }: that turn and every later one leave the conversation, no file
 *  is touched (measured at 0.177.3: 15 to 26 ms; the reply names the new file; then `thread/reverted` goes to every client, the id alone).
 *  THE PROGRAM REFUSES NEITHER of two things a press must not do: it ends a turn that runs, and a message that waits goes by itself onto
 *  the shortened conversation within ten seconds. This wrapper is the last to know of both, so it asks again here, whatever the hub read.
 *  `rewind_out` is written before the ask and `rewind_answer` after it, so a hub that restarts between them knows one is out.
 *  AN ERROR DOES NOT SAY THAT NOTHING WENT (the program may cut, then fail to load what is left; no answer at all says less still): the turns
 *  that stand are read after any of them. */
const REVERT_ANSWER_MS = 45000, REVERT_TOLD_MS = 10000;   // with the queue's ten seconds under the minute after which the page that pressed gives up
let revertOut = null;      // the one that is out: { promise, sent, told }
let revertTellBy = 0;      // answered, its own `thread/reverted` still to come: until when that line is ours
async function takeRevertFrame(msg) {
  const requestId = asString(msg.requestId).slice(0, 80), before = asString(msg.beforeTurnId).slice(0, 80);
  if (!requestId) { log('rewind-thread without a request id — ignored'); return; }
  const say = (reply) => record('event_msg', { type: 'rewind_answer', request_id: requestId, before_turn_id: before, ...reply });
  if (!before) return say({ refused: 'no-target-id' });
  if (!meta.threadId) return say({ refused: 'stopped' });
  if (revertOut) return say({ refused: 'pending' });
  const held = () => (meta.activeTurnId ? 'turn-running' : turnStartsAsked > 0 || Date.now() < beginDueBy ? 'turn-due' : '');   // none runs yet, and one is about to: said as such
  let open = null;
  const answer = (reply) => { mine.answered = true; say(reply); };
  const mine = revertOut = { promise: new Promise((r) => { open = r; }), sent: false, told: false, answered: false, answer };
  try {
    let why = held();
    if (why) return answer({ refused: why });
    let waiting = null;
    try { const listed = await listQueueAll({ timeoutMs: 10000 }); waiting = listed.complete ? listed.rows.length + apartRows().length : null; } catch (e) { log(`rewind-thread: the queue could not be read (${e.message}) — nothing is taken back`); }
    if (waiting !== 0) return answer({ refused: waiting ? 'queued' : 'queue-unread' });
    if ((why = held())) return answer({ refused: why });
    record('event_msg', { type: 'rewind_out', request_id: requestId, before_turn_id: before, at: Date.now() });
    mine.sent = true; takeBacksCount++;
    const last = turnBegunLast, at = Date.now();   // none runs now: what begins from here on (a goal's next turn) begins once the program has cut
    let reply;
    try { reply = await request('thread/revert', { threadId: meta.threadId, beforeTurnId: before }, REVERT_ANSWER_MS); } catch (e) {
      answer(e.rpcCode === undefined ? { refused: 'unanswered' } : { error: { message: asString(e.message).slice(0, 400) } });
      const unsure = !mine.told; mine.sent = false;   // its word that some went, should it still come, is news
      return await sayStanding(unsure, last);
    }
    if (!mine.told) revertTellBy = Date.now() + REVERT_TOLD_MS;
    answer({ result: { path: asString(reply?.thread?.path) || null }, ...noFurther(last, at) });
  } finally { revertOut = null; open(); }
}
/** WHAT A TAKE-BACK CANNOT HAVE TAKEN: the turns begun after it. `through_turn_id` = the last turn begun by then (`last`), so that a later one
 *  stands wherever its begin is read (the program's file and this buffer keep two clocks); where this wrapper had read none by then:
 *  `begun_since`, the ones begun by now, and `since_at`, the moment, for one whose begin is read later still (its id says when it began) */
const begunAfter = (last) => { const all = [...turnsBegun]; return all.slice(all.indexOf(last) + 1); };
const noFurther = (last, at) => (last ? { through_turn_id: last } : { since_at: at, ...(begunAfter('').length ? { begun_since: begunAfter('') } : {}) });
/** `thread/reverted` names no turn and no asker: ours while our ask is out, or just answered; else SOMEBODY ELSE took the conversation back
 *  (Codex's own terminal on the same program) */
function noteReverted() {
  if (revertOut && revertOut.sent && !revertOut.told) { revertOut.told = true; return; }
  if (Date.now() < revertTellBy) { revertTellBy = 0; return; }
  takeBacksCount++;
  sayStanding(false);
}
/** …and says no more than that some turns went: the program's own list (the newest first) says which stand. Written as `thread_reverted`
 *  { after_turn_id: the last one that stands (null: none), and what it cannot have taken (noFurther) }; without after_turn_id the list could not
 *  be read. `unsure`: after an ask of ours that failed — perhaps nothing went. A second one told while the list is on its way is read with it
 *  and said once: the list is asked again, and what began before it may have gone with it. Never rejects */
let standingAsked = null;
async function sayStanding(unsure, last = turnBegunLast) {
  const at = Date.now(), out = standingAsked;
  if (out) { Object.assign(out, { again: true, at, unsure: out.unsure && unsure, last: begunAfter(out.last).includes(last) ? last : out.last }); return; }
  const mine = standingAsked = { again: false, unsure, last, at };
  let ids = null;
  do {
    mine.again = false;
    try {
      const r = await request('thread/turns/list', { threadId: meta.threadId, itemsView: 'notLoaded' }, 15000);
      ids = Array.isArray(r?.data) ? r.data.map((t) => asString(t?.id)) : null;
      if (!ids || ids.includes('')) throw new Error('its answer is no list of turns');
    } catch (e) { ids = null; log(`the turns that stand after a take-back could not be read: ${e.message}`); }
  } while (mine.again);
  standingAsked = null;
  const since = begunAfter(mine.last), standing = ids ? { after_turn_id: ids.find((t) => !since.includes(t)) || null, ...noFurther(mine.last, mine.at) } : {};
  record('event_msg', { type: 'thread_reverted', thread_id: meta.threadId, at: Date.now(), ...standing, ...(mine.unsure ? { unsure: true } : {}) });
}
let jumpFactWaiters = [];
function jumpFactNews() { for (const w of jumpFactWaiters.splice(0)) w(); }
/** resolves when `test()` holds or at `until` (epoch ms) — woken by a turn begun, a turn's message item, a message's witness. Never rejects. */
async function awaitJumpFact(test, until) {
  while (!test() && Date.now() < until) {
    await new Promise((res) => {
      const w = () => { clearTimeout(timer); res(); };
      const timer = setTimeout(() => { jumpFactWaiters = jumpFactWaiters.filter((x) => x !== w); res(); }, Math.max(0, until - Date.now()));
      jumpFactWaiters.push(w);
    });
  }
  return test();
}
/** Resolves when every cid has a witnessed turn, or at `until` (epoch ms), whichever comes first. Never rejects. */
async function awaitCidTurns(cids, until) {
  while (cids.some((c) => !cidTurns.has(c)) && Date.now() < until) {
    await new Promise((res) => {
      const w = () => { clearTimeout(timer); res(); };
      const timer = setTimeout(() => { cidTurnWaiters = cidTurnWaiters.filter((x) => x !== w); res(); }, Math.max(0, until - Date.now()));
      cidTurnWaiters.push(w);
    });
  }
}

function queueItemsFrom(data) {
  return asArray(data).map((q) => {
    const cid = asString(q?.clientUserMessageId);
    const known = queueMeta.get(cid) || null;
    const full = queuedFullText(q?.input), kind = rowKind(known, cid);
    return {
      id: asString(q?.id),
      // An item WE queued joins its bubble through the webui msgId we minted.
      // An INHERITED one (queued by the wrapper this session replaced — the
      // queue belongs to the thread, not to us) has no such id, so the row
      // carries the app-server's own clientUserMessageId: that is what the
      // bubble we write when it enters the turn is stamped with, so the strip
      // row and the bubble's chip still join.
      msgId: known ? (known.msgId || '') : cid,
      preview: queuePreview(q?.input),
      ...(kind === 'user' && full && full.length <= QUEUE_EDIT_MAX_CHARS ? { text: full } : {}),
      ts: known?.ts || null,
      // 'user' = typed here; 'peer' = an agent-to-agent / job message riding
      // the SAME lane (peerDelivery 'rpc-queue'). Hiding peers would make the
      // strip lie about what runs next, so they are listed and labelled.
      kind,
      from: known?.from || null,
    };
  }).filter((it) => it.id);
}

/** Publish the queue to every consumer (client strip, attach replay, sidecar). */
function publishQueue(items, { force = false, fresh = false } = {}) {
  // THE LATCH (see queueSweepActive): while Stop empties the queue the only
  // truthful publish is the one the sweep itself makes when it is done. Every
  // other publisher — a per-delete queue/changed refresh, the turn/started
  // republish of the CACHED list — would list items the user has already been
  // told were removed.
  if (queueSweepActive) return;
  programRows = items; items = [...items, ...listedRows()];   // B-b79a: what waits with us stands behind what the program has
  const fp = JSON.stringify([fresh || Number.isFinite(meta.queueReadAt), items.map((it) => [it.id, it.msgId, it.kind])]);   // B-698b: the first list that was READ is said also where it is the empty one this process began with
  // THE ONE END RECORD (主开发 2026-11-17 14:51Z): the sidecar's queue starts as an EMPTY list before any read — `queueReadAt` (when a
  // FRESH, complete thread/queue/list answered; an unchanged answer too — piece 4's reader's name) says the list was really read, so a
  // record never «states» a zero it merely began with. Written with the next sidecar write; the first one schedules it
  if (fresh) { const first = !Number.isFinite(meta.queueReadAt); meta.queueReadAt = Date.now(); if (first) scheduleMeta(); }
  if (!force && fp === queueFingerprint) return;
  queueFingerprint = fp;
  meta.queue = items;
  scheduleMeta();
  // `verbs` rides EVERY publication: for a REMOTE session the orchestrator
  // cannot read this machine's sidecar, so the in-band list is the only advert
  // it will ever see (a publication with no `verbs` = a pre-verb-table build).
  // `fresh` (lane queued-is-not-woke round 4): THIS listing is a real thread/queue/list read, made now — the hub may date it
  // after the turn start it saw; a re-statement of the cached list (the turn-start republish, a resync) is no such evidence
  emitTaskEvent('queue_changed', { items, turn_id: meta.activeTurnId || null, verbs: QUEUE_VERBS_SERVED, mode_from: MODE_FROM, ...(fresh ? { fresh: true } : {}), ...(Number.isFinite(meta.queueReadAt) ? { read: true } : {}) });   // `read` (B-698b): this process has read that queue, now or before; it did not merely begin with an empty list
  for (const r of heldRows) if (r.msgId) emitTaskEvent('queued_input', { msg_id: r.msgId, turn_id: null });   // B-437e unit 3b: they wait too, for a take-back
}

/** RE-STATE THE QUEUE, EVEN IF IT HAS NOT CHANGED (`queue-resync`, 2026-09-09).
 *  The orchestrator's ONLY channel to this queue is `queue_changed` on stdout,
 *  and stdout is a RING (MAX_BUFFER, head-dropped): a server that restarts an
 *  hour later rebuilds its normalizer from a tail that carries no queue record
 *  at all, so its `queue: []` is a GUESS — byte-identical whether this queue is
 *  empty or holds 25 items. It asks; this answers, and an EMPTY answer is the
 *  whole point (the incident's strip showed a row that had left the queue 58
 *  minutes and one restart earlier, and clicking it only painted it red).
 *
 *  NO RPC. `meta.queue` IS what this wrapper believes — every app-server
 *  mutation arrives as `thread/queue/changed` and refreshes it — so the answer
 *  cannot fail, cannot hang behind a wedged app-server and costs the attach
 *  path nothing (the 2.369.16 law about work inside the attach handler).
 *  `force` is required: `publishQueue` dedups on ITS OWN fingerprint, which is
 *  exactly what makes a re-statement of an unchanged queue impossible without
 *  it — the reason the incident's `refreshQueue()` after the 'gone' verdict
 *  corrected nothing.
 *
 *  HONEST BOUNDARY: this is the wrapper's BELIEF, not a fresh read. It is the
 *  best knowledge the process that owns the queue has (every
 *  `thread/queue/changed` refreshes it with a real `thread/queue/list`), and an
 *  item the app-server drained without notifying is corrected the moment the
 *  user acts on the row — `queue-op` re-lists first and answers 'gone', which
 *  REMOVES it. Trading that residual staleness for an RPC on the attach path
 *  would put a wedged app-server between the user and their own history. */
/** B-698b: the first read failed, and nothing else asks again: the hub waits for one, for what the process before this one left in that queue */
const readAtLast = () => { if (!Number.isFinite(meta.queueReadAt) && !listRefused) refreshQueue(); };
function resyncQueue() {
  // The Stop sweep owns the publish while it runs (a re-statement mid-sweep
  // lists items the user has already been told were removed). Owe it instead.
  if (sweepOwns()) { queueResyncOwed = true; log('queue resync deferred: a Stop sweep owns the publish'); return; }
  queueResyncOwed = false;
  publishQueue(programRows, { force: true });
  readAtLast();
  log(`queue resync: re-stated ${(meta.queue || []).length} queued item(s)`);
}

/** THE FULL QUEUE, paged to the END (`nextCursor`). Returns
 *  {rows, complete} — `complete:false` means the walk stopped early (budget /
 *  a server that keeps handing out cursors), and the caller must decide:
 *  publishing a partial list is a degraded but honest view, computing a FULL
 *  ORDER from one would silently delete the unread tail. Never collapse the
 *  two — the pre-verb-table `refreshQueue` read page 1 and threw the cursor away,
 *  which was harmless only because nothing consumed the order.
 *  A cursor that repeats (or a page that never ends) stops the walk as
 *  INCOMPLETE rather than looping forever. */
const QUEUE_LIST_MAX_PAGES = 50;
async function listQueueAll({ timeoutMs = 15000, budgetMs = null, deadline = null } = {}) {
  const rows = [];
  let cursor = null, pages = 0, complete = true;
  const seen = new Set();
  for (;;) {
    if (deadline && Date.now() >= deadline) { complete = false; log(`thread/queue/list: out of budget after ${pages} page(s) — the queue was read PARTIALLY`); break; }
    const params = { threadId: meta.threadId };
    if (cursor) params.cursor = cursor;
    const timeout = budgetMs ? budgetMs() : timeoutMs;
    const resp = await request('thread/queue/list', params, timeout);
    rows.push(...asArray(resp?.data || resp?.items));
    const next = resp?.nextCursor;
    if (next === undefined || next === null || next === '') break;
    cursor = String(next);
    if (seen.has(cursor)) { complete = false; log(`thread/queue/list: the app-server repeated cursor ${cursor} — stopping, the queue was read PARTIALLY`); break; }
    seen.add(cursor);
    if (++pages >= QUEUE_LIST_MAX_PAGES) { complete = false; log(`thread/queue/list: ${QUEUE_LIST_MAX_PAGES} pages without an end — stopping, the queue was read PARTIALLY`); break; }
  }
  return { rows, complete };
}

/** Who owns the publish: a Stop's sweep, and one the link went under goes on owning it until it is done again, never past its Stop (B-a134): a list without the row it
 *  was at, or one whose turn is not judged yet, would say that it ran */
const sweepOwns = () => queueSweepActive || (stopsOut.size > 0 && (!!cutRow || drainedRows.length > 0));
/** a program that has no queue of its own refuses the question itself: nothing waits there */
const noQueueDoor = (e) => e.rpcCode === -32601 || (e.rpcCode === -32600 && /unknown variant|unknown method|method not found/i.test(String(e.message || '')));
/** Re-read the authoritative queue. Single-flight + coalescing: the app-server
 *  fires thread/queue/changed per mutation and a steer-all makes several.
 *  Pages to the end: a queue longer than one page used to publish (and mirror
 *  into the sidecar) as if the tail did not exist. */
async function refreshQueue({ timeoutMs = 15000 } = {}) {
  if (!meta.threadId) return;
  // The deletes a Stop sweep makes each fire thread/queue/changed; listing
  // mid-sweep is pure waste (publishQueue is latched anyway) and on a wedged
  // app-server it piles hanging RPCs behind the user's Stop. The sweep always
  // ends with its own refresh, so nothing is lost by dropping these.
  if (sweepOwns()) return;
  if (queueRefreshInFlight) { queueRefreshAgain = true; return; }
  queueRefreshInFlight = true;
  try {
    do {
      queueRefreshAgain = false;
      const gen = queueSweepSeq, asked = queueAddsOver, mine = ++listsAsked;   // `asked`: the adds that were over when this list was asked
      const listed = await listQueueAll({ timeoutMs });
      // A sweep OWNS the publish while it runs — drop this answer, prune
      // nothing (the sweep ends with its own refresh).
      if (sweepOwns()) return;
      // A sweep that STARTED and FINISHED while this list was in flight makes
      // the answer stale: it enumerates rows Stop has since dropped. Re-list
      // instead of returning — the sweep's own closing refresh coalesced into
      // this call (single-flight), so returning here would publish NOTHING and
      // leave the strip showing the removed items.
      if (gen !== queueSweepSeq) { queueRefreshAgain = true; continue; }
      const rows = listed.rows;
      const items = queueItemsFrom(rows);
      // PRUNE ONLY ON A COMPLETE READ: a partial list would evict the meta
      // (kind 'peer', the bubble's msgId) of every item on the pages we never
      // reached, and those items are still queued.
      if (listed.complete) {
        const live = new Set(rows.map((q) => asString(q?.clientUserMessageId)));
        for (const [cid, k] of [...queueMeta]) if (!live.has(cid) && k.over !== null && k.over <= asked) queueMeta.delete(cid);
      }
      if (listed.complete) { listRead = mine; rowsRead = asked; }
      if (items.length) rowsSeen = items.some((r) => r.kind === 'user' && !autoRow(r)) ? 'person' : rowsSeen || 'ours';   // on hold: who may have begun the next turn (holdMeets)
      if (listed.complete !== true && meta.queueReadAt !== undefined) { delete meta.queueReadAt; scheduleMeta(); }   // THE ONE END RECORD: a PARTIAL read is no read — «read» always means a complete read
      publishQueue(items, { fresh: listed.complete === true });   // a complete real read = fresh evidence (round 4)
      if (goalAfterRow && listed.complete && !items.length) { goalAfterRow = false; if (!turnStartsAsked && !startsOut.size) holdGoalBack(); }   // a goal that waited for the turn of a row that was taken out waits for nobody now (one whose turn is being begun brings it at its end)
    } while (queueRefreshAgain);
  } catch (e) {
    // A degrade path that logs the message VERBATIM (the 2.284.2 lesson):
    // an unreadable queue must never masquerade as an empty one.
    log('thread/queue/list failed: ' + e.message);
    listRefused = noQueueDoor(e);
  } finally { queueRefreshInFlight = false; if (listRead < listsAsked) listFailed = listsAsked; jumpFactNews(); tellOwed(); goalOver(); }   // B-b79a: gapOver waits for it; B-0f81: the program's word on its goal may have come while this list was out
}

/** Classify a turn/steer rejection into something the USER can act on. The
 *  0.153.4 wire carries only {code:-32600, message} — the typed CodexErrorInfo
 *  variants (NoActiveTurn / ExpectedTurnMismatch / ActiveTurnNotSteerable) never
 *  reach the client — so the message text is the only discriminator we have. */
/** Classify a queue-MUTATION rejection. Measured against a live 0.153.4
 *  app-server (logged-out isolated CODEX_HOME — the queue verbs are server-side
 *  bookkeeping and need no API):
 *    update/delete on an id the server has drained →
 *      "queued submission not found: <id>"        ⇒ reason 'gone' (it RAN)
 *    reorder with an array that is not the whole queue →
 *      "queue reorder must include every queued submission exactly once"
 *                                                 ⇒ reason 'stale-order'
 *      (measured 2026-09-07: a truncated full order is REFUSED, it does NOT
 *      silently delete the missing items — which is why paging to the end
 *      matters for the op to WORK, not to avoid data loss.)
 *  Everything else keeps the server's own words in `detail`. */
function classifyQueueMutationFailure(message) {
  const m = String(message || '');
  if (/not found/i.test(m)) return { reason: 'gone' };
  if (/every queued submission exactly once/i.test(m)) return { reason: 'stale-order' };
  return { reason: 'error' };
}

function classifySteerFailure(message) {
  const m = String(message || '');
  if (/cannot steer a (review|compact) turn/i.test(m)) return { reason: 'not-steerable', kind: /review/i.test(m) ? 'review' : 'compact' };
  if (/expected active turn id/i.test(m)) return { reason: 'turn-mismatch' };
  if (/no active turn to steer/i.test(m)) return { reason: 'no-active-turn' };
  if (/only user input can steer/i.test(m)) return { reason: 'not-steerable' };
  return { reason: 'error' };
}

/** THE ONE turn/steer CALL. Injects `input` into the RUNNING turn and NOTHING
 *  else — TUI parity, which is the whole reason a notification may take this
 *  lane: codex's own `turn/steer` maps `params.input` into a single
 *  TurnInput::UserInput (codex-rs app-server/src/request_processors/
 *  turn_processor.rs:1023-1039) and core drains every pending steer wholesale
 *  before the next model request (core/src/session/turn.rs:312-323 →
 *  session/input_queue.rs `get_pending_input`, `pending_input.items.split_off(0)`),
 *  so consecutive steers merge by themselves. The QUEUE is neither read nor
 *  written here — callers that also want the queued copy gone delete it
 *  themselves (steerOne).
 *  HONESTY about what `ok` means: it is the app-server's `Steered` verdict,
 *  i.e. the input was ACCEPTED into the turn's pending set. If that turn has
 *  already emitted its visible final answer, core has flipped its
 *  MailboxDeliveryPhase to NextTurn (state/turn.rs:50-57) and the item waits
 *  for a later request instead — upstream behaviour, identical for the queue
 *  `steer` verb, and not something the RPC reports back to us.
 *  @returns {Promise<{ok:true}|{ok:false, reason:string, kind?:string, detail?:string}>} */
async function steerInput(input, clientUserMessageId) {
  if (!meta.activeTurnId) return { ok: false, reason: 'no-active-turn' };
  if (clientUserMessageId) keepIn(steeredIds, clientUserMessageId, 500);   // B-437e unit 3a: before the ask, its item may come with the answer
  try {
    await request('turn/steer', {
      threadId: meta.threadId,
      input,
      expectedTurnId: meta.activeTurnId,
      clientUserMessageId: clientUserMessageId || undefined,
    }, 30000);
    return { ok: true };
  } catch (e) {
    steeredIds.delete(clientUserMessageId);   // it goes on waiting, and may begin a turn yet
    return { ok: false, unsure: e.rpcCode === undefined, detail: e.message, ...classifySteerFailure(e.message) };   // `unsure`: no answer at all, it may have gone in
  }
}

async function steerOne(item) {
  const cid = asString(item?.clientUserMessageId);
  const known = queueMeta.get(cid) || null;
  const base = { op: 'steer', id: asString(item?.id), msg_id: known ? (known.msgId || '') : cid };
  const { unsure, ...st } = await steerInput(item.input, cid);   // (not answered: its row stays in the program's queue)
  if (!st.ok) {
    if (st.detail) log(`turn/steer rejected for ${base.id}: ${st.detail}`);
    return { ...base, ...st };
  }
  // THE STEER LANDED ⇒ the bubble exists NOW, in queue order, built from the
  // input the queue itself carries — not when the app-server later commits the
  // item (measured on the owner's session: the `item/completed` twins arrived
  // 42s after the steers' replies, at the model's next turn boundary). A
  // message that went in has to be visible the moment it went in, and the
  // `queue_op_result` emitted right after this call needs the bubble to exist
  // in order to chip it `Steered`. A steer that FAILED records nothing: that
  // message is still queued. An item we typed ourselves is skipped by cid.
  recordInboundUserMessage(cid, userInputToContent(item.input), 'steered');
  // The steer landed: the message is now IN the turn, so the queued copy must
  // go or it runs a second time (measured: steer never dequeues). The delete's
  // VERDICT is read here exactly as the Stop sweep reads it (round-3 review):
  // `{deleted:false}` is not an error, it means the app-server had already
  // DRAINED the item — so it is running as its own turn AND it was just
  // injected into the current one, i.e. the double run this delete exists to
  // prevent already happened. Returning a bare ok:true there was the silent
  // half of the very failure `steered-not-dequeued` was invented to announce.
  let dequeued;
  try {
    dequeued = await deleteQueuedItem(base.id);
  } catch (e) {
    log(`steered ${base.id} but thread/queue/delete failed (${e.message}) — it may run a SECOND time`);
    return { ...base, ok: true, reason: 'steered-not-dequeued', detail: e.message };
  }
  if (!dequeued) {
    log(`steered ${base.id} but the app-server had already drained it (deleted:false) — it may run a SECOND time`);
    return { ...base, ok: true, reason: 'steered-not-dequeued', detail: 'it had already left the queue (it may run a second time)' };
  }
  queueMeta.delete(cid);
  return { ...base, ok: true };
}

/** `thread/queue/delete` WITH the app-server's own verdict. `{deleted:false}`
 *  is a real outcome, not an error: the item left the queue between our list
 *  and this call, and since the app-server DRAINS its own queue, "left the
 *  queue" means it RAN. Ignoring the flag chips a `Removed` on a message that
 *  is running right now, and hands an already-delivered peer message back to
 *  the delivery ladder for a SECOND delivery (round-2 review).
 *  @returns {Promise<boolean>} true = we removed it; false = it was already gone.
 *  An app-server that omits the flag ACKED the delete — only an explicit
 *  `false` is a refusal. */
async function deleteQueuedItem(id, timeoutMs = 15000) {
  const resp = await request('thread/queue/delete', { threadId: meta.threadId, queuedSubmissionId: id }, timeoutMs);
  // B-a134: it is known now what became of that row, whoever asked, also while a Stop's own delete of it is out yet: no Stop gives it back a second time
  if (cutRow && asString(cutRow.q?.id) === id) cutRow = null;
  if (deleting && asString(deleting.q?.id) === id) deleting = null;
  return resp?.deleted !== false;
}

/** STOP CLEARS THE QUEUE (owner decision 2026-09-07 — every harness now, the
 *  ACP wrapper already did). The app-server DRAINS its own queue when a turn
 *  ends, including a turn ended by turn/interrupt (measured on 0.153.4: the drained item
 *  starts a turn with no turn/start from us; the vendor's source at 0.177.3 says the queue starts nothing after an interrupt —
 *  r14081 Q2, not measured here: the sweep's order is harmless under both), so a Stop used to be followed
 *  instantly by whatever was queued behind it. Two orderings are load-bearing:
 *   (a) the deletes run BEFORE turn/interrupt, or the drain wins the race;
 *   (b) each removal result is emitted BEFORE the emptied republish, because
 *       the normalizer clears the chip of anything that left the queue with no
 *       explicit result (= "it ran") — a bare empty queue_changed would tell
 *       the user their message RAN when Stop threw it away (the ACP round-1
 *       review lesson, same frame, same reason).
 *   (c) the app-server's OWN verdict decides what we claim: {deleted:false}
 *       means it drained the item first, so that message is RUNNING — it is
 *       reported ok:false reason 'gone', never a `Removed` chip, and a peer
 *       entry on that path is NOT handed back to the delivery ladder. If its
 *       turn is the one this Stop interrupts, the person's row comes back
 *       into the composer too (`started: true`, lane codex-interrupted-putback);
 *       a row whose turn already ENDED ran, and stays `gone` — judged by the
 *       turn (the app-server's `userMessage` witness), never by a clock;
 *   (d) the sweep is BUDGETED (per-RPC + overall): Stop is a safety control,
 *       so a wedged app-server gets the interrupt anyway and whatever is still
 *       queued is REPORTED instead of the button hanging (round-2 review).
 *  Nothing here is silent: a failed delete reports queue_op_result ok:false
 *  (the item is still queued and WILL run) and lands in the wrapper journal.
 *
 *  SINGLE-FLIGHT (round-3 review), because a second Stop is NORMAL: stdin
 *  dispatches `handleInput` WITHOUT awaiting it, so a double-click — or a
 *  second attached client's Stop, which nothing on this machine coordinates —
 *  used to start a second sweep on top of the running one. The second sweep
 *  listed the queue the first was still deleting and then reported those very
 *  items `gone` ("it already ran"), which is the exact falsehood this round
 *  exists to delete, and on that verdict a queued peer entry is deliberately
 *  NOT re-stashed — so the duplicate sweep also lost a promised message.
 *  A second Stop therefore RIDES the running sweep. What it clears is what
 *  that sweep LISTED; anything queued after that list is not silently
 *  swallowed — the sweep's closing publish still lists it, truthfully.
 *  @returns {Promise<number>} how many items left the queue. */
let sweepSaw = false;   // B-a134: did the last sweep read what waits
let stopSweepInFlight = null;
async function clearQueueForStop() {
  if (stopSweepInFlight) return stopSweepInFlight;
  stopSweepInFlight = _clearQueueForStop();
  try { return await stopSweepInFlight; } finally { stopSweepInFlight = null; }
}

async function _clearQueueForStop() {
  if (!meta.threadId) return 0;
  // THE BUDGET (round-2 review): Stop is a safety control. Every RPC below is
  // short-fused and the whole sweep is capped, so a wedged app-server costs
  // the user seconds, not 15s per item, before `turn/interrupt` goes out.
  const deadline = Date.now() + STOP_SWEEP_TOTAL_MS;
  // B-a134: did the link go under it (stopAgain) · the row under whose delete it went, the last time · what this one took out · the turn the Stop named before · the rows whose turn is still to be judged, the last sweep's first
  const cuts = linkCuts, left = cutRow, out = new Set(), meant = sweepMeant, drained = drainedRows;
  for (const d of drained) d.at = 0;
  const rpcBudget = () => Math.min(STOP_SWEEP_RPC_MS, Math.max(250, deadline - Date.now()));
  // B-a134: …and where nobody can say what became of that row, that is said of it, by its message
  const unknown = () => { const untold = cutRow && cutRow === left; cutRow = null; if (untold) emitTaskEvent('queue_op_result', { op: 'remove', id: asString(left.q?.id), ok: false, reason: 'removed-or-queued', msg_id: left.known?.msgId || '' }); };
  let data = [], listComplete = true;
  sweepSaw = false;
  try {
    // Paged like every other reader, inside the SAME budget: a queue longer
    // than one page used to leave its tail untouched by Stop, silently.
    const listed = await listQueueAll({ budgetMs: rpcBudget, deadline });
    sweepSaw = true;
    data = listed.rows; listComplete = listed.complete;
  } catch (e) {
    if (cuts !== linkCuts) { log('interrupt: the link went under the queue sweep — done again on the next one'); return 0; }   // B-a134 (stopAgain)
    // The degrade path logs the message VERBATIM (2.284.2) and SPEAKS: an
    // unreadable queue means Stop could not clear it, which the user must know.
    log('interrupt: thread/queue/list failed: ' + e.message + ' — the queue was NOT cleared');
    emitTaskEvent('queue_op_result', { op: 'remove', id: '', ok: false, reason: 'error', detail: e.message });
    unknown();
    for (const d of drained.splice(0)) emitTaskEvent('queue_op_result', { op: 'remove', id: d.id, ok: false, reason: 'stopped-or-not', msg_id: d.msgId });
    return 0;
  }
  const there = left && data.some((r) => asString(r?.id) === asString(left.q?.id));
  if (!listComplete) {
    // Whatever we DID read is still deleted below — but the user must not be
    // told the queue was cleared when part of it was never even enumerated.
    log(`interrupt: the queue could not be read to the end (${data.length} item(s) enumerated) — anything beyond that stays queued and will run`);
    emitTaskEvent('queue_op_result', { op: 'remove', id: '', ok: false, reason: 'incomplete', detail: 'the queue could not be read to the end — anything Stop did not enumerate is still queued and will run' });
    if (!there) unknown();
  }
  // B-a134: that delete's answer is lost, and its act may not be. No longer listed, the row was taken out by it, or it began a turn meanwhile, which its message then names
  const gone = left && cutRow === left && listComplete && !there ? left.q : null;   // (null: another road took it out meanwhile, deleteQueuedItem)
  if (gone) data = [gone, ...data]; else cutRow = null;
  if (!data.length && !drained.length) return 0;
  queueSweepSeq++;
  queueSweepActive = true;
  let removed = 0;
  const putBack = takenOut = [];   // lane stop-refills-composer: the person's rows this sweep REALLY deleted (deleted:true) — they come back into the composer
  let stopTurn = null;  // the turn this Stop interrupts, as the record names it
  try {
    for (let i = 0; i < data.length; i++) {
      const q = data[i];
      const id = asString(q?.id);
      const cid = asString(q?.clientUserMessageId);
      const known = (q === gone ? left.known : knownRow(q)) || null;
      // OUT OF BUDGET: report everything still queued (it WILL run) and let the
      // interrupt go out NOW. A Stop that waits on a dead app-server is a dead
      // button — the one failure mode this control may never have.
      if (q !== gone && Date.now() >= deadline) {   // (that one asks nobody: B-a134)
        const left = data.slice(i);
        log(`interrupt: queue sweep out of budget (${STOP_SWEEP_TOTAL_MS}ms) with ${left.length} item(s) still queued — they stay queued and will run`);
        for (const r of left) {
          const rknown = queueMeta.get(asString(r?.clientUserMessageId)) || null;
          emitTaskEvent('queue_op_result', { op: 'remove', id: asString(r?.id), ok: false, reason: 'timeout', detail: `the app-server did not answer within ${STOP_SWEEP_TOTAL_MS}ms — Stop did not wait`, msg_id: rknown?.msgId || '' });
        }
        break;
      }
      let ours = false;
      try {
        if (q === gone) {   // …a turn that has named no message yet may be its own
          if (meta.activeTurnId && ![...cidTurns.values()].includes(meta.activeTurnId)) await awaitCidTurns([cid], Math.min(deadline, Date.now() + 1500));   // (the real program named one 1.4 s after its begin: r14406)
          if (cuts !== linkCuts && !cidTurns.has(cid)) break;   // the link went meanwhile: the next one says whether it began a turn
          ours = !cidTurns.has(cid); cutRow = null;
        } else { deleting = { q, known }; ours = await deleteQueuedItem(id, rpcBudget()); }   // (it may be answered on the next link)
      } catch (e) {
        if (cuts !== linkCuts) { cutRow = deleting; log(`interrupt: the link went under the delete of ${id} — the sweep is done again on the next one`); break; }   // B-a134: also where it went before this delete was asked
        log(`interrupt: thread/queue/delete failed for ${id} (${e.message}) — ${e.rpcCode === undefined ? 'it was removed, or it' : 'it'} stays queued and will run`);
        const noAnswer = e.rpcCode === undefined;   // B-a134: the link may be dead and not say so yet
        emitTaskEvent('queue_op_result', { op: 'remove', id, ok: false, reason: noAnswer ? 'removal-unanswered' : 'error', ...(noAnswer ? {} : { detail: e.message }), msg_id: known?.msgId || '' });
        continue;
      } finally { deleting = null; }
      queueMeta.delete(cid);
      if (!ours) {
        // {deleted:false}: the app-server drained it between our list and this
        // call, so it is RUNNING (or already ran). `gone` renders "no longer
        // queued — it already ran"; a `Removed` chip here would be a lie, and
        // re-stashing a peer message that really ran would deliver it a second
        // time. Its result waits for the loop's end: whether Stop is about to
        // cut its turn off is that turn's state (below).
        log(`interrupt: ${id} had already left the queue (deleted:false) — the app-server drained it`);
        drained.push({ id, cid, msgId: known?.msgId || '', at: putBack.length,
          row: (known ? known.kind !== 'peer' : !AGENT_ROW_CID.test(cid)) ? { id, msgId: known?.msgId || cid, ts: known?.ts || null, text: queuedFullText(q?.input), attachments: attachmentDescriptors(q?.input) } : null });
        continue;
      }
      removed++; out.add(id);
      retractUserRecord(cid, 'dropped by Stop before it ran');   // same rule as the explicit remove above
      emitTaskEvent('queue_op_result', { op: 'remove', id, ok: true, msg_id: known?.msgId || '', reason: 'stopped' });
      // The PERSON's row only: a peer / job row goes back through its own ladder (below). An INHERITED row (queued by the
      // wrapper this one replaced — no queueMeta) is judged by this wrapper's own cid convention, the only witness: a
      // `peer-<pid>-<n>` / `notif-<pid>-<n>` / `jump-<pid>-<n>` submission is never put into the owner's composer.
      if (known ? known.kind !== 'peer' : !AGENT_ROW_CID.test(cid)) {
        putBack.push({ id, msgId: known?.msgId || cid, ts: known?.ts || null, text: queuedFullText(q?.input), attachments: attachmentDescriptors(q?.input) });
        writeMetaNow();   // no queue holds it now: the file does (`left`)
      }
      // A queued PEER/job message was already reported delivered (peer_message_result
      // ok:'queued'), so dropping it silently would lose a promised message —
      // ok:false hands the text back to the delivery ladder, which re-stashes it
      // for next-turn injection (the explicit `remove` path's rule, verbatim).
      if (known?.kind === 'peer' && known.text) emitTaskEvent('peer_message_result', { ok: false, reason: 'dropped by Stop before it was delivered', text: known.text, fromName: known.from || null, kind: known.via || null });
      if (known?.jump) jumpLeft(known.jump, 'a Stop dropped it before it ran', 'stop');   // B-60a0 U4: said once; a told one, one more line
    }
    // THE DRAINED ROWS (lane codex-interrupted-putback — the owner, 2026-10-25 «可以 按照你推荐来»): a row the app-server
    // drained opened its own turn. If that turn is the one this Stop interrupts, the person's message was cut off before
    // it answered — it comes back into the composer like a deleted row (`started: true`; a duplicate send is cheaper than
    // a lost message). If its turn already ENDED it ran, and stays `gone`. The TURN decides (the app-server's
    // `userMessage` witness, waited for inside the budget, latch still held), never a clock; no witness ⇒ `gone`.
    // B-a134: where the link went meanwhile nothing is said of them yet: that turn may have ended by the time the Stop is done again, or have named no
    // message before it went. And a turn this Stop leaves alone (`meant`) cuts nobody off.
    const mine = drained.filter((d) => d.row).map((d) => d.cid);
    if (mine.some((c) => !cidTurns.has(c))) await awaitCidTurns(mine, Math.min(deadline, Date.now() + STOP_DRAIN_WITNESS_MS));
    if (drained.length && cuts === linkCuts) {
      stopTurn = meant && meta.activeTurnId !== meant ? null : meta.activeTurnId || null;
      const stopped = drained.map((d) => !!d.row && drainedWasStopped({ turnId: cidTurns.get(d.cid) || null, stopTurnId: stopTurn, ended: completedTurns.has(cidTurns.get(d.cid)) }));
      drained.forEach((d, k) => {
        out.add(d.id);
        if (stopped[k]) {
          log(`interrupt: ${d.id} had started turn ${stopTurn}, which this Stop interrupts — its words go back into the composer`);
          emitTaskEvent('queue_op_result', { op: 'remove', id: d.id, ok: false, reason: 'gone', started: true, detail: 'it had started and was stopped — put back', msg_id: d.msgId });
        } else {
          log(`interrupt: ${d.id} ${cidTurns.has(d.cid) ? `ran in turn ${cidTurns.get(d.cid)}` : 'never named its turn'} — it is not put back`);
          emitTaskEvent('queue_op_result', { op: 'remove', id: d.id, ok: false, reason: 'gone', msg_id: d.msgId });
        }
      });
      for (let k = drained.length - 1; k >= 0; k--) if (stopped[k]) putBack.splice(drained[k].at, 0, { ...drained[k].row, started: true });   // queue order, oldest first
      drained.length = 0;
    }
  } finally { queueSweepActive = false; }
  if (cuts === linkCuts) cutRow = null;
  programRows = programRows.filter((r) => !out.has(r.id));
  if (out.size) meta.queue = (meta.queue || []).filter((r) => !out.has(r.id));   // B-a134: where the link goes before the list is read again, this one is what the page is told meanwhile
  // STOP PUTS THE DROPPED QUEUE BACK (owner 2026-10-24, amends 2026-09-07 — lane stop-refills-composer): ONE record of
  // what the sweep deleted for the person, after every result and BEFORE the republish (the order law). Built locally
  // (no RPC — the budget is untouched); emitTaskEvent is not publishQueue, so the latch never swallows it. A `timeout` /
  // `error` row is STILL queued and a `gone` row whose turn ended RAN — never put back; a drained row whose turn this Stop
  // interrupts is (above, `started: true`).
  if (putBack.length) emitTaskEvent('queue_dropped', droppedRecordFor(putBack, { dropId: `${process.pid}-${++dropSeq}`, turnId: stopTurn || meta.activeTurnId || null }));
  takenOut = []; writeMetaNow();
  // The republish comes AFTER every result above — the truth, not an assumed
  // empty: an item whose delete failed is still there and must still be listed.
  // Budgeted like the rest of the sweep: `turn/interrupt` is the caller's very
  // next statement and must not wait on this list.
  await refreshQueue({ timeoutMs: rpcBudget() });
  // …and an ASK that landed mid-sweep is still owed: the refresh above dedups
  // on our own fingerprint, so it is not a re-statement (resyncQueue).
  if (queueResyncOwed) resyncQueue();
  return removed;
}

/** `turn/interrupt`, at most ONE in flight per turn (round-3 review, the twin
 *  of the sweep's single-flight). A duplicate Stop frame that arrives while the
 *  interrupt RPC is still unanswered is the SAME stop, so it rides that call.
 *  The key is the TURN plus a live RPC — never a time window (the "identify an
 *  action by what defines it" rule): once the RPC has answered and the turn is
 *  somehow STILL running, a further Stop is a genuine retry and goes out. A
 *  duplicate that slips through anyway is harmless — the app-server rejects an
 *  interrupt for a finished turn and the rejection is logged, not surfaced. */
let interruptInFlight = null;   // {turnId, promise}
function interruptTurn(turnId) {
  if (interruptInFlight && interruptInFlight.turnId === turnId) {
    log(`interrupt: a turn/interrupt for ${turnId} is already in flight — this Stop rides it`);
    return interruptInFlight.promise;
  }
  const entry = { turnId, promise: null };
  entry.promise = request('turn/interrupt', { threadId: meta.threadId, turnId }, 30000)
    .then(() => true, (e) => { log(`turn/interrupt failed for ${turnId}: ${e.message}`); if (e.rpcCode === undefined && interruptInFlight === entry && actWaits(turnId)) { entry.waits = true; return new Promise(() => { }); } if (e.rpcCode === undefined && interruptInFlight === entry) unheardStop = turnId; return false; })   // B-60a0 U4 (r14080 M1): → whether it was answered (a jump's act reads it; a Stop does not)
    .then((answered) => { if (interruptInFlight === entry) interruptInFlight = null; return answered; });
  entry.promise = Promise.race([entry.promise, new Promise((r) => { entry.over = r; })]);   // B-a134: …or the same ask on the next link is answered (linkReadOn)
  if (unheardStop === turnId) unheardStop = '';
  interruptInFlight = entry;
  return entry.promise;
}

// ── B-60a0 U4 (主开发 r14060 / r14067 / r14080 / r14081): «NOW» — CODEX's WRAPPER ──
// U2's contract: the answer says what really happened (peer_message_result {ok, mode, jump:{level, did}}); the receiver reads ONE notice
// (jump_notice, the words of src/jump-kill.js, cliName 'Codex'); a jump it was told about that does not run gets ONE more line. Codex's
// queue is the APP-SERVER's own. Whether it starts its head after a turn ended BY AN INTERRUPT differs by version: the Stop's comment
// above measured a drain on 0.153.4; the vendor's source at 0.177.3 says no (r14081 Q2: the queue's idle hook returns on the cause
// «Interrupted»). «Now» holds under both (r14081 R1).
// «Now» is: the message queued with the agent's head line and moved to the queue's head (behind the jumps already there); ONLY a message
// that stands first stops anything (r14080 M4: a reorder that fails, a list not read to its end — nothing is stopped, the head line
// leaves, the answer says it runs in its place); then the turn interrupted — NEVER the person's Stop's sweep (the person's queued rows
// stay, behind it). THE INTERRUPT NAMES THE TURN IT MEANT (r14067 (1)): that turn over by itself first, none is sent. ONCE THE ANSWER
// «stopped» WENT (r14080 M1) the act ends by ONE road, exactly once: the message's own turn begins (the app-server's witness: its
// userMessage item names the cid), or THE ACT's END (jumpEnd) — the queued row KNOWN GONE first (M2: our delete answered; or, the delete
// failed, a fresh full list lacks it while no turn could have taken it), then ONE hand-back and the ONE more line; a row that left by the
// drain ran (nothing goes back); one that cannot be taken back stays, said (jump_result kept). THE ACT NEVER OUTLIVES ITS CAUSE (M3 / R1):
// the turn it meant over, the message's turn begins by the drain within JUMP_RUN_BOUND_MS, or the wrapper starts its own row
// (thread/queue/start with its id — never beside a drain that began); a refusal is the act's end. A refused interrupt is too. The jump
// frames are taken ONE AT A TIME to their end (r14080 (i): stdin frames are not awaited one by one). The goal: «now» does nothing to it
// (r14081 R5 (a): an interrupt changes no goal and starts no goal turn).
const CLI_NAME = 'Codex';   // the notice names the program as data, never an id it compares
const JUMP_STOP_BOUND_MS = Math.max(50, Number(process.env.CODEX_WEBUI_JUMP_STOP_MS) || 10000);
const JUMP_RUN_BOUND_MS = Math.max(50, Number(process.env.CODEX_WEBUI_JUMP_RUN_MS) || 2000);   // r14081 R1: the drain's own chance after the stop
let jumpSeq = 0;
const jumpsQueued = [];   // the cids of the jumps this wrapper placed at the queue's head, in arrival order — until their turn starts or they go back
let jumpAct = null;       // a «now» acting: { entry, turnId (the turn it meant), ended (that turn is over), bound }
let jumpTurnstile = Promise.resolve();   // r14080 (i): ONE jump frame at a time, to its end
const jumpStops = new Set();   // r14090 Q2: the turns a jump interrupted — a late end (past the act) is still a jump's stop; bounded
const jumpKilledTurns = new Set();   // r14151: the turns a kill's made-up end already ended — a completed record of one read later writes no second end; bounded
function noteJumpStop(turnId) { if (!turnId) return; jumpStops.add(turnId); if (jumpStops.size > 50) jumpStops.delete(jumpStops.values().next().value); }
/** r14303 (the owner's «A 先写明一句», 主开发 r14302): a command THIS turn began and has not ended — its commandExecution item started,
 *  never completed (the vendor's interrupt ends the turn, not its command: measured twice, r14262 / r14301) */
const commandOpenIn = (turnId) => !!turnId && [...itemState.values()].some((s) => s && s.type === 'commandExecution' && s.turnId === turnId);
function sayJump(entry) {
  entry.told = true;   // the receiver was told it runs now: if it then does not, the page says so too
  const j = { level: entry.level, sender: entry.sender, cliName: CLI_NAME, ...(entry.kill && entry.kill.noList ? { noList: true } : {}), ...(entry.goalStuck ? { back: ['goal-paused'] } : entry.goalKept ? { back: ['goal-kept'] } : entry.goalResumed ? { back: ['goal-resumed'] } : {}), ...(entry.held ? { held: true } : {}), ...(entry.stayed ? { stayed: entry.stayed } : {}), ...(entry.cmdRunning ? { cmdRunning: true } : {}) };   // a kill's facts (r14081 R5 (b); r14198 F1 held: nothing was ended; F2 stayed: where the message stays)
  record('event_msg', { type: 'jump_notice', jump: j, text: JK.jumpNoticeText(j) });
}
function actOff(entry) { if (jumpAct && jumpAct.entry === entry) { clearTimeout(jumpAct.bound); jumpAct = null; } }
/** row B-60a0: AN ACT THAT ENDS BEFORE ITS TURN DOES ASKS FOR NO STOP ANY MORE. Its message goes back or stays in the queue; where the link to its machine goes then, an interrupt that nobody answered would be asked again on the next one (linkReadOn),
 *  and stop that turn for nobody. Not where a person's Stop is at work: that one rides on the same ask (interruptTurn) */
function stopOff(entry) {
  if (!REMOTE_SID || !jumpAct || jumpAct.entry !== entry || jumpAct.ended || stopsOut.size || interruptInFlight?.turnId !== jumpAct.turnId) return;
  const it = interruptInFlight; interruptInFlight = null; if (it.waits) it.over(false);   // (who waits for that answer goes on)
}
/** …AND ONE WHOSE STOP NOBODY ANSWERED IN ITS TIME, WHILE THE LINK IS AWAY, WAITS ON (r19549): that is no refusal, and whether it arrived is not known. The next link knows it: what was said meanwhile is read, and the stop is asked again where its turn still runs (linkReadOn: its answer is this one's) */
const actWaits = (turnId) => !!jumpAct && jumpAct.turnId === turnId && !jumpAct.ended && !stopsOut.size && linkAway();
/** B-60a0 U5 (r14364 C5; r14382 M1): THE RESTART WATCH ENDS WHEN THE END OF THE ACT IS OVER — after jumpEnd's verdict (its finally), at
 *  the message's witness, at the kept end of the run bound, at a person's Stop or removal (jumpLeft) — never at actOff: jumpEnd calls it
 *  BEFORE jumpRowGone reads the count of turns begun after the proof */
function restartWatchEnd(entry) { if (entry && entry.level === 'kill' && restartCid === entry.cid) { restartWatch = false; restartCid = ''; } }   // r14389: only the act whose watch it is ends it
/** A waiting jump leaves unrun (a person's Stop or remove — whose own road already handed its words back —, or the act's end): its act
 *  ends, it is said once (jump_result lost) and, where the receiver was told, ONE more line (by its code). */
function jumpLeft(entry, why, code) {
  const i = jumpsQueued.indexOf(entry.cid); if (i >= 0) jumpsQueued.splice(i, 1);
  stopOff(entry); actOff(entry);
  if (entry.left) return;
  if (entry.level === 'kill' && !entry.settled && (jumpKillEntries.has(entry.cid) || entry.paused)) { jumpKillSettle(entry, { ended: jumpKillEntries.has(entry.cid), unrun: true, keepPause: code === 'stop' || code === 'removed' }).then(() => jumpLeft(entry, why, code), () => jumpLeft(entry, why, code)); return; }   // r14241 M-B: a person's Stop or removal keeps the pause, said; (4): a row removed before the kill settles too   // r14198 F1: the pause given back or said, the notice once, then the one more line
  entry.left = true;
  restartWatchEnd(entry);   // r14382 M1: a Stop's or a removal's end of the act (it reads no count)
  emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'lost', why: String(why), at: Date.now() });
  if (entry.told) { const n = { level: entry.level, sender: entry.sender, cliName: CLI_NAME, lost: Object.prototype.hasOwnProperty.call(JK.JUMP_LOST, code) ? code : 'ended' }; record('event_msg', { type: 'jump_notice', jump: n, text: JK.jumpLostText(n) }); }
}
/** The jump's message entered a turn (the app-server's witness: its userMessage item names the cid): its act ends. */
function jumpWritten(cid) {
  const i = jumpsQueued.indexOf(cid); if (i >= 0) jumpsQueued.splice(i, 1);
  if (jumpAct && jumpAct.entry.cid === cid) actOff(jumpAct.entry);
  { const ke = jumpKillEntries.get(cid); if (ke) { restartWatchEnd(ke); jumpKillRan(ke); } }   // a kill's message began: the pause given back, then its notice — whether or not its act still stood (r14198 F1)
}
/** The jump at the queue's head, behind the jumps already there — the order computed from a FRESH full list (the reorder's discipline:
 *  a list read to its end, or nothing is moved). → true ONLY when the message stands first behind earlier jumps alone (r14080 M4); a
 *  reorder that fails throws (the caller: not placed). */
async function jumpToHead(entry) {
  const { rows, complete } = await listQueueAll({ timeoutMs: 15000 });
  if (!complete) { log('jump: the queue could not be read to its end — the message stays where the app-server placed it'); return false; }
  const ids = rows.map((q) => asString(q?.id)).filter(Boolean);
  const byCid = new Map(rows.map((q) => [asString(q?.clientUserMessageId), asString(q?.id)]));
  const head = jumpsQueued.map((c) => byCid.get(c)).filter(Boolean);
  if (!head.includes(byCid.get(entry.cid))) { log(`jump: ${entry.cid} is not in the queue the app-server listed — nothing is moved`); return false; }
  const order = [...head, ...ids.filter((id) => !head.includes(id))];
  if (order.join('\n') !== ids.join('\n')) await request('thread/queue/reorder', { threadId: meta.threadId, queuedSubmissionIds: order }, 15000);
  return true;
}
/** IS THE QUEUED ROW KNOWN GONE (r14080 M2)? 'gone' — our delete answered (it never ran: the remove road's own verdict), or the delete
 *  failed and a FRESH full list lacks it while no turn could have taken it (none of its own witnessed, none begun but the one it meant);
 *  'left' — it left the queue by the drain ({deleted:false}: it ran — deleteQueuedItem's verdict), or the list lacks it while a turn could
 *  have taken it: nothing goes back; 'kept' — it could not be taken back: it stays where it is. */
async function jumpRowGone(entry, meant) {
  const pr = entry.proof || null;   // B-60a0 U5 (r14363 / r14364 C1): a kill's proof list on its new process — «left, it ran» by inference ONLY where that list HELD the row and a turn began after it; otherwise only the message's own witness
  const own = () => !!pr && restartCid === entry.cid;   // r14389: a watch passed to another kill's restart is NOT this act's count — not known
  const afterProof = () => !!pr && pr.state === 'held' && own() && restartTurnCount > pr.turnsAt;
  let unheardOf = !entry.qid;   // (nobody answered what became of it: over a link both asks may arrive yet)
  if (entry.qid) {
    try {
      if (await deleteQueuedItem(entry.qid)) return 'gone';
      if (pr && !afterProof() && !cidTurns.has(entry.cid)) { pr.lostTrack = true; log(`jump: thread/queue/delete said deleted:false for ${entry.qid} — ${!own() ? 'its watch passed to another kill' : pr.state === 'held' ? 'no turn began on the new process after its proof list' : pr.state === 'unread' ? 'its proof list was not read' : 'its proof list did not hold it'}: where it went cannot be told`); return 'kept'; }
      log(`jump: thread/queue/delete said deleted:false for ${entry.qid} — it left the queue (it ran)`);
      return 'left';
    } catch (e) { log(`jump: thread/queue/delete failed for ${entry.qid} (${(e && (e.code || e.message)) || 'error'}) — a fresh list says where it is`); unheardOf = !!e && e.rpcCode === undefined; }
  }
  try {
    const { rows, complete } = await listQueueAll({ timeoutMs: 15000 });
    if (!complete || rows.some((q) => asString(q?.clientUserMessageId) === entry.cid || (!!entry.qid && asString(q?.id) === entry.qid))) return 'kept';
    if (pr) return cidTurns.has(entry.cid) || afterProof() ? 'left' : pr.state === 'held' && own() ? 'gone' : 'kept';   // U5 (r14364 C1; r14389): after a restart — no other inference; a watch passed to another: not known
    return cidTurns.has(entry.cid) || (!!meta.activeTurnId && meta.activeTurnId !== meant) ? 'left' : 'gone';
  } catch (e) { log(`jump: thread/queue/list failed (${(e && (e.code || e.message)) || 'error'}) — where the message is cannot be told`); return REMOTE_SID && unheardOf && e && e.rpcCode === undefined ? 'unknown' : 'kept'; }
}
/** THE ACT's END (r14080 M1 / M2): once the answer went, a jump that will not run as said ends HERE, exactly once — the row KNOWN GONE
 *  first, then ONE hand-back and the ONE more line (by its code); a row that left by the drain ran (nothing goes back); one that cannot
 *  be taken back stays where it is, said (jump_result kept). */
async function jumpEnd(entry, meant, why, code, given = null) {   // `given`: a verdict already known (U5: known gone at a restart — no delete, no second list)
  if (entry.ending || entry.left) return;
  entry.ending = true;
  try { await jumpEndOf(entry, meant, why, code, given); } finally { restartWatchEnd(entry); }   // r14382 M1: the watch ends AFTER the verdict
}
async function jumpEndOf(entry, meant, why, code, given) {
  stopOff(entry); actOff(entry);
  if (cidTurns.has(entry.cid)) return;   // its own turn began meanwhile: it runs
  if (entry.level === 'kill' && entry.proof && entry.proof.state !== 'held' && !entry.stayed) entry.stayed = 'unrun';   // B-60a0 U5 (r14363): no proof its row is held — the notice claims no run
  if (entry.level === 'kill') await jumpKillSettle(entry);   // a kill's end: the pause given back or said, its ONE notice before its one more line (r14198 F1)
  const verdict = given || await jumpRowGone(entry, meant);
  if (verdict === 'gone' && !cidTurns.has(entry.cid) && !entry.left) {
    queueMeta.delete(entry.cid);
    retractUserRecord(entry.cid, why);   // it never reaches the app-server: its bubble claims no twin (the remove road's rule)
    emitTaskEvent('peer_message_result', { ok: false, reason: why, text: entry.text, fromName: entry.fromName, kind: 'peer' });
    jumpLeft(entry, why, code);
  } else if (verdict === 'kept') {
    const st = entry.proof ? (entry.proof.untold ? 'untold' : entry.proof.state === 'held' && entry.proof.lostTrack ? 'absent' : entry.proof.state) : 'held';   // B-60a0 U5 (r14364 A / C1): the words true of each road
    log(st === 'held' ? `jump: ${why} — the queued message could not be taken back: it stays where it is and runs when the queue reaches it` : `jump: ${why} — kept: nothing handed back, nothing claimed of where it is`);
    emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'kept', why: st === 'untold' ? why : st === 'unread' ? `${why}; ${JUMP_KEPT_UNREAD}` : st === 'absent' ? `${why}; ${JUMP_KEPT_ABSENT}` : `${why}; it could not be taken back from the queue — it stays there and runs when the queue reaches it`, at: Date.now() });
  } else if (verdict === 'unknown') {   // row B-60a0 (r19549): NOBODY CAN SAY WHERE IT IS (the network stood still behind the stop: both asks may be done there yet). Never «it stays there», and it is not sent again (r18712): its sender is told by the hub, its receiver by one line
    const i = jumpsQueued.indexOf(entry.cid); if (i >= 0) jumpsQueued.splice(i, 1);
    entry.left = true; log(`jump: ${why} — and nobody answered what became of the message: not known, not sent again`);
    const told = `${why}, and nobody answered what became of the message`;
    emitTaskEvent('peer_message_result', { ok: false, maybe: true, reason: told, text: entry.text, fromName: entry.fromName, kind: 'peer' });
    emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'unknown', why: String(why), at: Date.now() });
    const n = { level: entry.level, sender: entry.sender, cliName: CLI_NAME, unsure: true }; record('event_msg', { type: 'jump_notice', jump: n, text: JK.jumpUnsureText(n) });
  } else if (verdict === 'left') {
    const i = jumpsQueued.indexOf(entry.cid); if (i >= 0) jumpsQueued.splice(i, 1);
    log(`jump: ${why} — the queued message already left the queue (it ran): nothing goes back`);
  }
  refreshQueue();
}
/** the stop's bound: the turn it meant never ended after the interrupt — the act's end */
function jumpStopBound(entry) {
  if (!jumpAct || jumpAct.entry !== entry || jumpAct.ended || linkAway()) return;   // (linkIsRead begins it anew)
  log(`jump now: the running turn did not end within ${JUMP_STOP_BOUND_MS} ms of the interrupt — the act ends (the message back where it can be taken back)`);
  jumpEnd(entry, jumpAct.turnId, `the running turn did not stop within ${JUMP_STOP_BOUND_MS} ms of the interrupt`, 'bound');
}
/** The turn the jump meant is over (r14081 R1): the message's own turn begins by the app-server's drain within JUMP_RUN_BOUND_MS, or the
 *  wrapper starts its row. → true when it was the act's turn (its record carries the jump: the page and the hub read it) */
function jumpMeantEnded(turnId) {
  if (jumpRestart && turnId && turnId === jumpRestart.meant) return true;   // a kill's turn: its end is the restart's (jumpEndKilledTurn)
  if (!jumpAct || jumpAct.ended || !turnId || turnId !== jumpAct.turnId) return false;
  const entry = jumpAct.entry;
  jumpAct.ended = true;
  jumpBounds();
  return true;
}
/** …AND BOTH BOUNDS OF THE ACT STAND STILL WHILE THE LINK TO ITS MACHINE IS DOWN, or what was said there meanwhile is not read (row B-60a0): nobody can answer then. They begin anew once it is read (linkIsRead), where its interrupt was asked again already (linkReadOn). An act
 *  that ended before that would have given the message back, and that interrupt, asked behind it, would stop the turn for nobody */
const linkAway = () => !linkTakes || !!linkRead;
function jumpBounds() {
  if (!jumpAct) return;
  const { entry, ended } = jumpAct;
  clearTimeout(jumpAct.bound);
  jumpAct.bound = setTimeout(() => { if (ended) jumpRunBound(entry); else jumpStopBound(entry); }, ended ? JUMP_RUN_BOUND_MS : JUMP_STOP_BOUND_MS);
  if (jumpAct.bound.unref) jumpAct.bound.unref();
}
async function jumpRunBound(entry) {
  if (!jumpAct || jumpAct.entry !== entry || cidTurns.has(entry.cid) || linkAway()) return;
  const meant = jumpAct.turnId;
  if (meta.activeTurnId) {   // a turn began — its own witness may still be on its way: never a second start beside a drain that began
    await awaitCidTurns([entry.cid], Date.now() + JUMP_RUN_BOUND_MS);
    if (cidTurns.has(entry.cid) || !jumpAct || jumpAct.entry !== entry || linkAway()) return;   // (r19549: the link went meanwhile: judged anew once it is read)
    actOff(entry);
    if (entry.proof && entry.proof.state !== 'held') {   // B-60a0 U5 (r14363): its proof list was not read — nothing is claimed of where it is
      log(`jump now: the turn ${meant} ended and another turn began before the message's own — where the message is cannot be told (its proof list was not read)`);
      emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'kept', why: JUMP_KEPT_UNREAD, at: Date.now() });
    } else {
      log(`jump now: the turn ${meant} ended and another turn began before the message's own — it waits at the queue's head`);
      emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'kept', why: 'another turn began before its own after the stop — it waits at the head of the queue', at: Date.now() });
    }
    if (entry.goalResumed && !entry.told) { entry.stayed = entry.proof && entry.proof.state === 'held' ? 'queued' : 'unrun'; sayJump(entry); }   // r14363 line 7: another turn went first — never «runs now»
    restartWatchEnd(entry);   // r14382 M1: the kept end of the run bound
    return;
  }
  if (!entry.qid) { await jumpEnd(entry, meant, 'the app-server named no queued row of it to start after the stop', 'unstarted'); return; }
  log(`jump now: the turn ${meant} ended ${JUMP_RUN_BOUND_MS} ms ago and the app-server started nothing — the wrapper starts the message's row (r14081 R1)`);
  let r = null;
  try { r = await starting(() => request('thread/queue/start', { threadId: meta.threadId, queuedSubmissionId: entry.qid }, JUMP_STOP_BOUND_MS)); }
  catch (e) { if (e && e.rpcCode === undefined && linkAway()) return; if (!cidTurns.has(entry.cid) && jumpAct && jumpAct.entry === entry) await jumpEnd(entry, meant, `the app-server did not start it after the stop (${(e && e.message) || 'error'})`, 'unstarted'); return; }   // r14581 (a): the act retold at its use after the await
  // r14090 Q5: THE START's SUCCESS IS ITS TURN's WITNESS (the answer's shape is not established): no turn of it within the bound ⇒ the act's end
  if (!cidTurns.has(entry.cid)) await awaitCidTurns([entry.cid], Date.now() + JUMP_RUN_BOUND_MS);
  if (cidTurns.has(entry.cid) || !jumpAct || jumpAct.entry !== entry || linkAway()) return;
  await jumpEnd(entry, meant, `its turn did not begin after the wrapper's start`, 'unstarted');
}
/** THE FRAME → the answer, with what it did: ran (no turn of its own to stop: an idle conversation runs it now; another jump acting:
 *  behind it; the turn it meant already over, or the message not first: in its place) · stopped. `c.answered` once the answer went. */
async function takeJumpFrame(msg, c, metHold = null) {
  // r14583 (1): THE LATEST HOLD WINS — the hold this frame meets HERE, at the turnstile, first (no newer hold can begin while it holds the
  // turnstile: only a frame begins one); the hold it MET in handleInput (read before that wait) only when none stands here. r14408 / r14581:
  // a frame held through a kill's restart goes BEHIND that kill's message
  const heldFor = (jumpRestartHold ? jumpRestartHold.entry : null) || metHold;
  while (jumpRestartHold) await jumpRestartHold.promise;   // a kill's new process first (one start, one child)
  if (revertOut) await peerHeldByTakeBack({ text: c.text, fromName: c.fromName, peerKind: c.peerKind });   // B-437e unit 3a: as a person's message
  while (startOtherwise(c.as)) await peerHeldByTakeBack({ text: c.text, fromName: c.fromName, peerKind: c.peerKind }, { linkTurn: gate() }, c.as);   // in no line: it goes before what waits
  jumpDeadCheck();   // r14198 F3: no process holds the conversation — refused by name (its words back)
  const level = String(msg.jump).slice(0, 12);
  const refuse = (reason) => emitTaskEvent('peer_message_result', { ok: false, mode: 'undelivered', reason, text: c.text, fromName: c.fromName, kind: c.peerKind });
  if (c.peerKind !== 'peer' || !JUMP_SERVED.includes(level)) { refuse(`this agent's wrapper serves no «${level}» jump`); return; }
  if (!meta.threadId) { refuse('its conversation has not started yet'); return; }
  if (linkAway()) { refuse(linkTakes ? 'the connection to its machine is just coming back' : 'the connection to its machine is down'); return; }   // r18753: a jump has to be given at once; its words go the ordinary way
  if (heldFor) { const at = meta.activeTurnId; log(`jump ${level}: held through a kill's restart — taken while ${at ? `the turn ${at} runs${cidTurns.get(heldFor.cid) === at ? ", the kill's own message" : ''}` : 'no turn runs'}, the kill's act ${jumpAct ? 'standing' : 'ended'}`); }   // r14581: the take's own fact — r14583 (2): after the two refusals, a served level only
  const sender = c.fromName || 'another session';
  const entry = { level, jumpId: typeof msg.jumpId === 'string' && msg.jumpId ? msg.jumpId.slice(0, 80) : null, sender, fromName: c.fromName, text: c.text, n: ++jumpSeq, cid: '', qid: '', told: false, left: false, ending: false, under: c.as.permission };
  if (!meta.activeTurnId && !jumpAct) {   // no turn runs: the wake it is, its level unused
    const has = widestOf(modeOut), told = startPolicy && startPolicy !== NOT_READ && noWider(startPolicy, has) ? startPolicy : has, narrower = rowsWait() && !noWider(c.as.permission, told);   // B-b79a: rows of the program's queue run behind it, under what it leaves: never wider than our last start, by which they went into it (what another client set since is none of theirs)
    c.record(true, await startPeerTurn(c.text, narrower ? { ...c.as, permission: told } : c.as), c.text);
    c.answered = true;
    emitTaskEvent('peer_message_result', { ok: true, mode: 'turn', jump: { level, did: 'ran' } });
    return;
  }
  const meant = jumpAct || (heldFor && meta.activeTurnId && cidTurns.get(heldFor.cid) === meta.activeTurnId) ? null : meta.activeTurnId;   // another jump acting: this one waits behind it — nothing more to stop; r14408: never the turn of the kill's message it waited for (the absent road opens the frames after that act's witness)
  const behindKill = !meant && !jumpAct && !!heldFor && !!meta.activeTurnId && cidTurns.get(heldFor.cid) === meta.activeTurnId;   // r14583 (3): none meant because the frame was held behind the kill's own message — its closing words say so
  // B-b79a: …AND THE PROGRAM BEGINS IT BY ITSELF, under what the thread has. Where that lets a turn do more than its sender's mode did as it came in, it goes on as any message that waits, and is answered so.
  // (a kill's names the mode anew as the new process takes the thread up; what our last start named counts for the others, for that a mode told since holds for a queued row is not measured)
  // Of the model, the effort and the style it runs at the thread's own, though another was picked since: nobody picked one for it, and to wait for that would be no jump
  if (modesOut) await awaitJumpFact(() => !modesOut, Date.now() + 10000);
  if ([threadPolicy, modeOut, ...(level === 'kill' && meant ? [] : [startPolicy, theirWide])].some((p) => p && !noWider(p, c.as.permission))) { c.waits = { jump: { level, did: 'ran', first: false } }; log(`jump ${level}: the thread may do more than its message came in under — it waits for a start of its own`); return; }
  if (level === 'kill' && meant) {   // r14081 R5 (b): an Active goal paused on the old process first — refused ⇒ the kill does not go on
    try { entry.paused = await jumpGoalPause(); }
    catch (e) { refuse(`its running goal could not be paused before its process was ended (${(e && e.message) || 'error'}) — nothing was ended`); return; }
  }
  entry.cid = `jump-${process.pid}-${nextId++}`;
  noteQueued(entry.cid, { kind: 'peer', msgId: '', from: c.fromName, text: c.text, via: 'peer', jump: entry });
  noteRecordedUserCid(entry.cid);
  let added = null;
  // r14090 Q4: THE PLAIN WORDS FIRST — the head line (it says a turn was stopped) is set only once the row stands first, right before the
  // interrupt: a turn that ends by itself during the add, the list or the reorder drains a row that claims nothing
  try { added = await request('thread/queue/add', { threadId: meta.threadId, input: encodeUserInput(c.text, []), clientUserMessageId: entry.cid }, 30000); }
  catch (e) { queueMeta.delete(entry.cid); recordedUserCids.delete(entry.cid); if (entry.paused) await jumpKillSettle(entry, { ended: false }); throw e; }   // r14080: a refused add leaves no noted cid behind (its words go back: the caller); a kill's pause goes back
  queueAddOver(entry.cid);
  entry.qid = asString(added?.queuedSubmission?.id);
  jumpsQueued.push(entry.cid);
  let placed = false;
  try { placed = await jumpToHead(entry); } catch (e) { log(`jump: thread/queue/reorder failed (${(e && (e.code || e.message)) || 'error'}) — the message does not stand first: nothing is stopped`); }
  if (!placed) { const i = jumpsQueued.indexOf(entry.cid); if (i >= 0) jumpsQueued.splice(i, 1); }   // r14090 Q3: not placed — no later jump moves it to the head either
  const runs = () => !!meant && meta.activeTurnId === meant && !completedTurns.has(meant);
  const headed = `${JK.jumpHead(level, sender)}\n${c.text}`;
  let lined = false;
  if (placed && entry.qid && runs()) {   // r14090 Q4: one call more on the stop road — the line only on a row that stands first, the turn it meant still running
    try { await request('thread/queue/update', { threadId: meta.threadId, queuedSubmissionId: entry.qid, input: encodeUserInput(headed, []) }, 15000); lined = true; }
    catch (e) { log(`jump: the head line could not be set on the queued text (${(e && (e.code || e.message)) || 'error'}) — nothing is stopped`); }
    if (lined && !runs()) {   // the turn it meant ended during the update: the line leaves again while it can (a row drained meanwhile ran with it: named)
      lined = false;
      try { await request('thread/queue/update', { threadId: meta.threadId, queuedSubmissionId: entry.qid, input: encodeUserInput(c.text, []) }, 15000); } catch (e) { log(`jump: the head line could not leave the queued text (${(e && (e.code || e.message)) || 'error'}) — it already ran`); }
    }
  }
  if (lined) {
    c.record(false, entry.cid, headed);
    if (level === 'kill') { jumpKill(entry, meant, c); return; }   // the line set, the message first: the process ends (the new one's resume refreshes the queue)
    jumpAct = { entry, turnId: meant, ended: false, bound: null };
    jumpBounds();
    if (commandOpenIn(meant)) entry.cmdRunning = true;   // r14303: «now» only (a kill ends the command, measured): the turn it stops has a command still running
    sayJump(entry);
    c.answered = true;
    emitTaskEvent('peer_message_result', { ok: true, mode: 'queued', jump: { level, did: 'stopped' } });
    log(`jump now: the turn ${meant} is interrupted — the message runs first when it ends (the queue kept behind it)`);
    noteJumpStop(meant);   // r14090 Q2: its end, whenever it comes, is a jump's stop
    if (!(await interruptTurn(meant))) { jumpStops.delete(meant); if (jumpAct && jumpAct.entry === entry && !jumpAct.ended) await jumpEnd(entry, meant, unheardStop === meant ? 'nobody answered the stop' : 'the running turn refused the interrupt', 'bound'); }   // r14102: a refused interrupt stopped nothing — a later Stop of that turn is the person's own
    refreshQueue();
    return;
  }
  // r14067 (1) / r14080 M4 / r14090 Q3: THE TURN IT MEANT IS OVER, THE MESSAGE NOT FIRST, or another jump acts: no interrupt — the message
  // runs where it stands, its plain words; the answer says whether that is first (a placed one stays first: it runs next)
  if (entry.paused) await jumpKillSettle(entry, { ended: false });   // nothing was ended: the pause this act made goes back at once, or is said (r14198 F1)
  c.record(false, entry.cid, c.text);
  c.answered = true;
  emitTaskEvent('peer_message_result', { ok: true, mode: 'queued', jump: { level, did: 'ran', first: placed } });
  log(`jump now: ${!meant ? (behindKill ? "held through the kill's restart — it goes behind that kill's own message, whose turn is not stopped" : 'another jump is acting') : !placed ? 'the message could not be placed first — none sent' : `the turn it meant (${meant}) ended by itself before the interrupt — none sent`}; the message runs ${placed ? 'first' : 'in its place'} in the queue`);
  refreshQueue();
}

// ── B-60a0 U4 KILL (主开发 r14060 / r14085 (5); the vendor quotes r14081 R3-R6) ──
// «Kill», the last resort: the app-server ended by the one kill road (src/jump-kill.js killWithDescendants: what it started listed
// first, it by its handle, the listed by identity), ONE new one through the ordinary start (startChild: the same program, arguments,
// folder and environment), the thread resumed with the CURRENT settings (the permission, the model, the style: never wider), and the
// message — placed at the queue's head BEFORE the end, as «now» places it (the queue belongs to the thread and outlives the process:
// measured, «A user message gets its bubble» above; a resume starts its head: r14081 Q4) — runs first on it, by the app-server's own
// start or, past JUMP_RUN_BOUND_MS, the wrapper's (R1). R5 (b): a resume continues an Active goal at once, before the message — so the goal
// is PAUSED on the old process first (thread/goal/set paused: refused ⇒ the kill does not go on, nothing ended) and the very pause this act
// made is GIVEN BACK once the message's turn has begun (read first: a goal the person changed meanwhile is never set again); a give-back
// that fails is the notice's goal fact («goal-paused»). The notice is said once its facts are known — the message's turn begun — or at the
// act's end, before its one more line. Every frame that arrives meanwhile waits for the new process (one start, one child). R3: the
// notice promises nothing of a command still running; R4: nothing of the record's last item.
let jumpRestart = null;       // { old (the ended process), entry, meant, started } from the kill until the new process holds the thread
let jumpRestartHold = null;   // { promise, open } — every frame waits on it while the process is replaced
const JUMP_RESTART_BOUND_MS = Math.max(50, Number(process.env.CODEX_WEBUI_JUMP_RESTART_MS) || 60000);   // the new process's resume, at most
const JUMP_EXIT_BOUND_MS = Math.max(50, Number(process.env.CODEX_WEBUI_JUMP_EXIT_MS) || 10000);   // r14144: the ended process's exit, at most — no frame waits for ever
/** r14144 K1 / r14150: AN APP-SERVER WITH NO GOAL DOOR (the boot's own read treats the call's failure as a log line: the wrapper serves CLIs
 *  on which no goal can be Active). At the READ, -32600 with (a) the words «goals feature is disabled» — the goals switch off: QUOTED at
 *  rust-v0.177.3 (thread_goal_processor.rs) — or (b) the unknown-method answer of a CLI older than the goal methods (absent before 0.128.0):
 *  «Invalid request: …» naming the method or saying unknown variant — INFERRED from the source's request parser (message_processor.rs /
 *  common.rs), its text not seen. -32601 is kept, never the ground (the source answers it for one other thing). NOTHING MEASURED on a
 *  running CLI. «Nothing to pause»: the kill goes on. Every other refusal of the read, and any failure of the pause, refuses as built. */
const noGoalDoor = (e) => !!e && (noGoalCall(e) || (e.rpcCode === -32600 && /goals feature is disabled/i.test(String(e.message || ''))));
/** …(b) alone: it is older than goals are */
const noGoalCall = (e) => { const w = String(e.message || ''); return e.rpcCode === -32601 || (e.rpcCode === -32600 && /^Invalid request: /.test(w) && (/unknown variant/i.test(w) || w.includes('thread/goal/'))); };
function holdForRestart(entry = null) { let open = null; const promise = new Promise((r) => { open = r; }); jumpRestartHold = { promise, open, entry, under: (entry && entry.under) || currentPermission }; }   // r14408: the hold knows the kill it is for, and the mode its message came in under
function openAfterRestart() { const h = jumpRestartHold; jumpRestartHold = null; if (h) h.open(); tellMode(); }
/** R5 (b): an Active goal is paused on the old process before the end → the pause this act made (`at`: stillOurs), or null (none Active) */
async function jumpGoalPause(by = '') {   // `by`: not the kill's (goalWaits), for the log
  try { await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard); }
  catch (e) { if (noGoalDoor(e)) { log(`${by || 'jump kill'}: this app-server has no goal door (${codeOf(e)}) — nothing to pause, ${by ? 'what waits' : 'the kill'} goes on`); return null; } throw e; }
  if (!meta.goal || meta.goalStatus !== 'active') return null;
  let at = -1;
  await request('thread/goal/set', { threadId: meta.threadId, status: 'paused' }, 15000, (e, now) => { if (!e) { goalAt = goalTimes(now?.goal).goalAt || goalAt; goalIs({ goalStatus: now?.goal?.status || 'paused' }); if (meta.goalStatus === 'paused') at = pausesOver; } });
  log(by ? `the running goal is paused ${by}` : 'jump kill: the running goal is paused for the message (a resume would continue it first)');
  const p = { at, back: false, over: false }; if (!by) killPause = p;
  return p;
}
/** R5 (b): THE PAUSE THIS ACT MADE, GIVEN BACK — read first: only a goal that has stood paused since, of the same objective, is set active again (on a
 *  busy thread that starts nothing; the goal goes on at the next idle). A failure is the notice's goal fact. */
async function jumpGoalBack(entry) {
  const p = entry.paused;
  if (!p || p.back) return;
  p.back = true;
  try {
    await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard);
    const went = await starting(() => {   // B-437e unit 3a: through the door of every starter. Asked in the step that sends, a take-back may have been waited for
      if (!stillOurs(p)) { log('jump kill: the goal changed since the pause this act made — it is not set again'); return false; }
      if (entry.kept) return false;   // a Stop came meanwhile (goalKept)
      entry.went = true;
      return request('thread/goal/set', { threadId: meta.threadId, status: 'active' }, 15000, (e, now) => { if (!e) goalIs({ goalStatus: now?.goal?.status || 'active' }); });
    });
    if (went === false) return;
    log('jump kill: the goal paused for the message is active again');
    return true;
  } catch (e) { if (stillOurs(p) && !entry.kept) entry.goalStuck = true; log(`jump kill: the goal paused for the message could not be set active again (${(e && e.message) || 'error'})`); }
}
/** the kill's message entered its turn: the pause given back, then the ONE notice (its facts known now) */
async function jumpKillRan(entry) { await jumpKillSettle(entry); }
/** r14198 F1: AT EVERY END OF A KILL ACT — the pause this act made given back once (read first, never over a goal the person changed), and
 *  a pause that stays SAID once (the notice's goal fact); the notice itself said once. `ended` false: nothing was ended (the frame not
 *  placed, its add refused) — only a pause that stays is said, alone (held). `noProcess`: none to ask — the pause stays, said. */
async function jumpKillSettle(entry, { ended = true, noProcess = false, keepPause = false, unrun = false } = {}) {
  if (entry.settled) return;
  entry.settled = true;
  if (stillOurs(entry.paused) && !entry.paused.back) {
    if (noProcess) { entry.paused.back = true; entry.goalStuck = true; }
    else if (keepPause) { entry.paused.back = true; entry.goalKept = true; }   // r14241 M-B: a person's Stop or removal — the pause STAYS (a goal set active on the idle thread would start a goal turn), said
    else await jumpGoalBack(entry);
  }
  if (entry.paused) entry.paused.over = true;
  if (entry.told) return;
  const goalWord = !!(entry.goalStuck || entry.goalKept);
  if (entry.left) { if (goalWord) { entry.held = true; sayJump(entry); } return; }   // r14241 (4): left meanwhile — a pause that stays is still said, alone
  if (ended) { if (unrun && !entry.stayed) entry.stayed = 'unrun'; sayJump(entry); }   // r14243: the row left (a person's Stop or removal) after the process was ended — the message does not run now: the first sentence ends at what stays
  else if (goalWord) { entry.held = true; sayJump(entry); }
}
const jumpKillEntries = new Map();   // r14198 F1: cid → the kill act's entry, so its message's witness settles it whether or not the act still stands; bounded
let jumpNoProcess = false;           // r14198 F3: a kill's failure road ran — no process holds the conversation; every frame refuses by name
function jumpDeadCheck() { if (jumpNoProcess) throw new Error('not delivered: the agent\'s process was ended for a message that jumped the queue, and no process holds the conversation now'); }
/** THE KILL — the message already first in the queue, the goal paused: the process ended, its frames held, its answer «killed». */
function jumpKill(entry, meant, c) {
  const old = child;
  jumpAct = { entry, turnId: meant, ended: false, bound: null };
  jumpRestart = { old, entry, meant, started: false };
  jumpKillEntries.set(entry.cid, entry); if (jumpKillEntries.size > 50) jumpKillEntries.delete(jumpKillEntries.keys().next().value);
  holdForRestart(entry);
  const k = JK.killWithDescendants(old, { PI, log });
  entry.kill = k;
  const rr = jumpRestart;
  rr.exitBound = setTimeout(() => { jumpRestartNoExit(rr); }, JUMP_EXIT_BOUND_MS);   // r14144: an exit that never comes ends the act by its failure road
  if (rr.exitBound.unref) rr.exitBound.unref();
  c.answered = true;
  emitTaskEvent('peer_message_result', { ok: true, mode: 'queued', jump: { level: 'kill', did: 'killed', kill: { listed: k.listed, ended: k.ended, stale: k.stale || 0, unknown: k.unknown || 0, refused: k.refused || 0, noList: !!k.noList, cut: !!k.cut } } });   // r14301 (3): what the road already returns
  try { old.stdin.destroy(); } catch { }
  for (const [id, p] of pendingRequests) { pendingRequests.delete(id); try { p.reject(Object.assign(new Error('the app-server was ended by a jump'), { unanswered: p.method })); } catch { } }   // nothing waits on the ended process
  log(`jump kill: the app-server ended by its handle (${k.killed ? 'signalled' : 'it had already ended'}); ${k.noList ? 'no process list on this machine: only the app-server' : `${k.listed} it started listed, ${k.ended} ended by identity, ${k.stale || 0} gone or another process at the act, ${k.unknown || 0} not judged, ${k.refused || 0} not ours to signal`} — one new process follows`);
}
/** fence 3: the killed turn's made-up end — no money in it; its asks can never be answered now (the turn end's own sweep) */
function jumpEndKilledTurn(meant) {
  if (meant) { jumpKilledTurns.add(meant); if (jumpKilledTurns.size > 50) jumpKilledTurns.delete(jumpKilledTurns.values().next().value); }
  if (meant && !completedTurns.has(meant)) {
    completedTurns.add(meant);
    emitTaskEvent('turn_aborted', { turn_id: meant, jump: { level: 'kill' } });   // r14080 (ii): the page draws no cancel of the person's, the hub continues nothing
  }
  meta.activeTurnId = null;
  meta.streaming = false;
  activeTurnOwned = nudgeTurnActive = false;   // the reminder's turn too: the next one's end is asked about again
  currentTurnId = null;
  for (const [rid] of pendingServerRequests) { record('server_request_resolved', { id: rid, decision: 'stale_turn_end', answers: null }); delete meta.pendingRequests[String(rid)]; }
  pendingServerRequests.clear();
  scheduleMeta();
}
/** A SUITE's HOLD (as the Claude wrapper's): $CODEX_WEBUI_JUMP_RESTART_HOLD naming a file — the new process waits until it exists (polled
 *  every 20 ms, 60 s at most), so what arrives meanwhile meets the window by fact. Unset: at once. */
function restartHeldThen(fn) {
  const f = process.env.CODEX_WEBUI_JUMP_RESTART_HOLD || '';
  if (!f) { fn(); return; }
  const until = Date.now() + 60000;
  const poll = () => { if (fs.existsSync(f) || Date.now() > until || shuttingDown) fn(); else { const t = setTimeout(poll, 20); if (t.unref) t.unref(); } };
  poll();
}
/** fence 1 + 5: the ended process's exit → ONE new process through the ordinary start, the thread resumed with the current settings */
function jumpRestartExited(old) {
  const r = jumpRestart;
  if (!r || r.old !== old || r.started) return;
  r.started = true;
  clearTimeout(r.exitBound);
  jumpEndKilledTurn(r.meant);
  // its pipes read to their end first (its last lines are the killed turn's — never the new process's first), never waited on for ever
  let went = false;
  const go = () => { if (went) return; went = true; restartHeldThen(() => { jumpRestartGo(r).catch((e) => jumpRestartFailed(r, e)); }); };
  old.once('close', go);
  const t = setTimeout(go, 1000); if (t.unref) t.unref();
}
async function jumpRestartGo(r) {
  if (shuttingDown) return;
  lineParts = []; lineLen = 0; lineOver = false;   // the ended process's cut last line is never the new one's first
  try { r.old.stdout.removeAllListeners('data'); r.old.stderr.removeAllListeners('data'); } catch { }   // r14198 F6: a surviving descendant's bytes never splice into the new lines
  helpersOn.clear(); sayHelpers();   // (row B-5418: they ran in the process that ended)
  startChild(); persistMeta();   // the ONE new process; its number and birth are what every reader of the side file reads from now on
  await request('initialize', { clientInfo, capabilities: { experimentalApi: true } }, 30000);
  notify('initialized');
  const held = jumpRestartHold && jumpRestartHold.under, perm = held && !noWider(currentPermission, held) ? held : currentPermission;   // a wider mode picked since is not for the message the kill is for
  const params = { cwd: baseCwd, approvalPolicy: perm.approvalPolicy, sandbox: perm.sandbox, threadId: meta.threadId };   // the CURRENT settings — never wider; none where nobody read them (NOT_READ)
  if (threadPolicy && !noWider(perm, threadPolicy) && programRows.some((q) => !r.entry || q.id !== r.entry.qid)) { params.approvalPolicy = threadPolicy.approvalPolicy; params.sandbox = threadPolicy.sandbox; } else threadPolicy = perm;   // B-b79a: …nor for a row that was typed before it
  if (personality) params.personality = threadStyle = personality;
  { const pinned = meta.modelPinned === false ? null : (meta.model || model); if (pinned) params.model = pinned; }   // r14198 F6: a model only where one is pinned now (the person's «no model» passes none)
  if (asksExcludeTurns()) params.excludeTurns = true;
  if (folderTrust) params.config = folderTrust;
  if (reviewer) params.approvalsReviewer = reviewer;
  restartWatch = true; restartTurnCount = 0; restartTurnIds.length = 0; restartCid = r.entry ? r.entry.cid : '';   // B-60a0 U5: the new process's turns, from its resume on
  const resp = await request('thread/resume', params, JUMP_RESTART_BOUND_MS, (e, has) => { if (!e) threadTaken(params, has); });
  updateMetaFromThread(resp || {});
  if (jumpRestart === r) jumpRestart = null;
  record('event_msg', { type: 'jump_restart', at: Date.now() });
  log(`jump kill: one new app-server (pid ${child && child.pid}) holds the conversation — the message's row is proven on it first (r14361)`);
  const entry = r.entry;
  await jumpRowProof(entry);   // B-60a0 U5 (r14361 / r14363): BEFORE the held frames open and before the run bound
  // r14363 line 7: the goal resumed, the proof HELD the row, and a turn of the new process already showed a first user item naming another
  // message (or none) while the list was read — another turn went first: the notice is said now, never «runs now» (noteTurnUser says it
  // where that item comes later)
  if (entry.goalResumed && !entry.told && entry.proof && entry.proof.state === 'held' && restartTurnIds.some((t) => turnUserCid.has(t) && turnUserCid.get(t) !== entry.cid)) { entry.stayed = 'queued'; sayJump(entry); }
  const holdAbsent = !!(entry.proof && entry.proof.state === 'absent' && jumpAct && jumpAct.entry === entry && !cidTurns.has(entry.cid));   // r14364 B: the absent road holds the frames through the drain's chance
  if (!holdAbsent) openAfterRestart();   // the held and the not-read roads open them at once, as built
  if (jumpAct && jumpAct.entry === entry && !cidTurns.has(entry.cid)) {   // R1: the app-server's own start of its head, else the wrapper's
    jumpAct.ended = true;
    if (holdAbsent) jumpProofAbsent(entry, r.meant).catch((e) => { openAfterRestart(); log(`jump kill: the known-gone verdict failed (${(e && e.message) || 'error'})`); });   // the drain's own chance first (r14363 ADDITION ONE); the frames open in its finally
    else { jumpAct.bound = setTimeout(() => { jumpRunBound(entry); }, JUMP_RUN_BOUND_MS); if (jumpAct.bound.unref) jumpAct.bound.unref(); }
  }
  refreshQueue();
}
// ── B-60a0 U5 (主开发 r14361; the design accepted r14363): THE KILL PROVES ITS ROW ON THE NEW PROCESS. Right after the resume answered,
// before the held frames open and before the run bound: where this act paused a goal, ONE thread/goal/get (Active again ⇒ the pause is
// LOST: never set again, said); then ONE thread/queue/list read to its end. The row there: as today. Read to its end WITHOUT the row:
// KNOWN GONE once the drain's own chance is over (ADDITION ONE: the resumed process starts its head by itself within milliseconds, so a
// row it just took is absent from a list that answers before that turn's start reaches here) — no turn began on the new process within
// the run bound counted from the list's answer, or every turn that began carries another message (its first user item, awaited); then
// the act's end by the road that exists, the verdict given: ONE hand-back, the ONE more line («restart»), never a second add. Not read
// to its end, or the read failed: NOT KNOWN — nothing is claimed of it later (said kept, never «left, it ran», never handed back).
// THE BOUNDS (ADDITION TWO): the held frames wait for the goal read (10 s at most) and the list (JUMP_PROOF_BOUND_MS at most); the
// list's bound met is ONE log line, then not known and the frames open. NOT MEASURED on the real program (ADDITION THREE): what the
// app-server lists right after a resume while its drain is in flight, and whether a row it holds can be missing from that list.
const JUMP_PROOF_BOUND_MS = Math.max(50, Number(process.env.CODEX_WEBUI_JUMP_PROOF_MS) || 15000);
const JUMP_GONE_AT_RESTART = 'the agent\'s process was ended for it, and the new process did not hold it in its queue — it did not run';   // r14363 (b): the hand-back's reason, which the sender's agent reads
const JUMP_KEPT_UNREAD = 'the new process\'s queue could not be read to its end — where the message is cannot be told; it runs if the queue still holds it';   // r14363 (e)
const JUMP_UNTOLD_AT_RESTART = 'the new process\'s queue, read to its end, did not hold it, and a turn that began on it could not be told apart from its own within the bound — where the message is cannot be told';   // r14364 A: not known — the jump_result kept's reason
const JUMP_KEPT_ABSENT = 'the new process\'s queue does not hold it, and nothing shows that it ran — where the message is cannot be told';   // r14364 C1: a kept end where the queue does not hold it and no witness says it ran
async function jumpRowProof(entry) {
  if (entry.paused && !entry.paused.back) {
    try {
      const got = await request('thread/goal/get', { threadId: meta.threadId }, 10000, goalHeard);
      if (got && got.goal && got.goal.status === 'active') { entry.paused.back = true; entry.goalResumed = true; log('jump kill: the new process holds the goal this act paused ACTIVE again — the pause is lost: it is said, never set again'); }
    } catch (e) { log(`jump kill: the goal could not be read on the new process (${(e && e.message) || 'error'}) — nothing is claimed of it`); }
  }
  const deadline = Date.now() + JUMP_PROOF_BOUND_MS;
  try {
    const { rows, complete } = await listQueueAll({ deadline, budgetMs: () => Math.max(50, deadline - Date.now()) });
    const held = rows.some((q) => asString(q?.clientUserMessageId) === entry.cid || (!!entry.qid && asString(q?.id) === entry.qid));
    entry.proof = { state: held ? 'held' : complete ? 'absent' : 'unread', turnsAt: restartTurnCount, at: Date.now() };
    if (!held && !complete) log(`jump kill: the new process's queue was not read to its end within ${JUMP_PROOF_BOUND_MS} ms — where the message is cannot be told (not known); the held frames open`);
    else log(`jump kill: the new process's queue read${complete ? ' to its end' : ''} — the message ${held ? 'is there' : 'is NOT there'}`);
  } catch (e) {
    entry.proof = { state: 'unread', turnsAt: restartTurnCount, at: Date.now() };
    log(`jump kill: the new process's queue could not be read (${(e && (e.code || e.message)) || 'error'}) — where the message is cannot be told (not known); the held frames open`);
  }
}
/** r14363 ADDITION ONE — THE DRAIN IN FLIGHT: the proof list read to its end WITHOUT the row. The drain's own chance first: the message's
 *  own turn, or a turn begun on the new process AFTER the list, within the run bound counted from the list's answer; then every turn
 *  begun since the resume, its first user item awaited — one carrying the message: it runs (its witness ended the act). Else KNOWN GONE. */
async function jumpProofAbsent(entry, meant) {
  const cid = entry.cid;
  // r14364 B: on the absent road ONLY the held frames stay held through the drain's own chance — no turn of the wrapper's own begins in
  // it, so a turn that begins is the program's (the drain's, or a goal's); opened in a finally, whatever the wait ends by
  try {
    const began = await awaitJumpFact(() => cidTurns.has(cid) || restartTurnCount > entry.proof.turnsAt, entry.proof.at + JUMP_RUN_BOUND_MS);
    if (!began) log(`jump kill: no turn began on the new process within ${JUMP_RUN_BOUND_MS} ms of its list — the held frames open`);
  } finally { openAfterRestart(); }
  const turns = restartTurnIds.slice();
  // r14364 A: a turn begun since the resume is NOT the message's only by a FACT — its first user item names another message (or none); its
  // first item of any kind is no user item; or it ended with no witness of the message. A turn that showed none of the three may be its own
  const notIt = (t) => (turnUserCid.has(t) && turnUserCid.get(t) !== cid) || (turnFirstKind.has(t) && turnFirstKind.get(t) !== 'userMessage') || completedTurns.has(t);
  if (!cidTurns.has(cid) && turns.length) await awaitJumpFact(() => cidTurns.has(cid) || turns.every(notIt), Date.now() + JUMP_PROOF_BOUND_MS);   // r14406 (4): the real program showed the user item 1.4 s after its turn's start — the proof bound, not the run bound
  if (cidTurns.has(cid) || !jumpAct || jumpAct.entry !== entry || entry.left || entry.ending) return;
  const untold = turns.filter((t) => !notIt(t));
  if (untold.length) {   // NOT KNOWN: no hand-back, no «did not run» line; kept with the words true of this road (the list WAS read to its end)
    log(`jump kill: the message is not in the new process's queue (read to its end), and ${untold.length} turn(s) that began showed nothing that tells them apart from its own within ${JUMP_PROOF_BOUND_MS} ms — NOT KNOWN: kept, nothing handed back`);
    entry.proof.untold = true;
    await jumpEnd(entry, meant, JUMP_UNTOLD_AT_RESTART, 'restart', 'kept');
    return;
  }
  const said = turns.map((t) => (turnUserCid.has(t) ? 'its user item names another message' : turnFirstKind.has(t) && turnFirstKind.get(t) !== 'userMessage' ? `its first item is no user item (${turnFirstKind.get(t)})` : 'it ended with no witness of the message'));
  log(`jump kill: the message is not in the new process's queue (read to its end) and no turn of it began — ${turns.length ? `the ${turns.length} turn(s) that began: ${said.join('; ')}` : `none began within ${JUMP_RUN_BOUND_MS} ms of the list`}: KNOWN GONE — handed back once, never added again`);
  entry.stayed = 'unrun';
  await jumpEnd(entry, meant, JUMP_GONE_AT_RESTART, 'restart', 'gone');
}
/** r14144: the ended process never exited within the bound — no new process can be started beside it (one start, one child): the act's
 *  failure road, with no process to ask (its row stays in the thread's queue, said), then the wrapper ends */
function jumpRestartNoExit(r) {
  if (jumpRestart !== r || r.started) return;
  r.started = true;
  log(`jump kill: the ended app-server did not exit within ${JUMP_EXIT_BOUND_MS} ms — no second process beside it; the wrapper ends`);
  jumpEndKilledTurn(r.meant);
  jumpRestartFailed(r, new Error(`the ended process did not exit within ${JUMP_EXIT_BOUND_MS} ms`), { noProcess: true });
}
/** the new process could not take the conversation: the act ends by its one road on whatever answers, then the wrapper ends as at a
 *  failed boot (what cannot be known gone stays where it is, said) */
async function jumpRestartFailed(r, e, { noProcess = false } = {}) {
  log(`jump kill: ${noProcess ? 'the ended app-server did not exit' : 'the new app-server could not take the conversation'} (${(e && e.message) || 'error'})`);
  if (jumpRestart === r) jumpRestart = null;
  jumpNoProcess = true;   // r14198 F3: set BEFORE the hold opens — a held frame refuses by name, never reaches a child that cannot take it
  heldBack(true);   // B-b79a: what waited with us goes back as at any end
  openAfterRestart();
  r.entry.stayed = noProcess ? 'no-exit' : 'no-resume';   // r14198 F2: the notice says what holds the message (none)
  if (noProcess) {   // nothing answers: the pause said, the notice, and the row said kept where it is (it runs at the conversation's next start)
    const entry = r.entry;
    if (jumpAct && jumpAct.entry === entry) actOff(entry);
    await jumpKillSettle(entry, { noProcess: true });   // r14198 F1 a
    emitTaskEvent('jump_result', { jumpId: entry.jumpId, level: entry.level, did: 'kept', why: `${(e && e.message) || 'error'}; no process could take it back from the queue — it runs at the conversation's next start`, at: Date.now() });
  } else try { await jumpEnd(r.entry, r.meant, `the new process could not take the conversation (${(e && e.message) || 'error'})`, 'ended'); } catch { }
  record('event_msg', { type: 'task_failed', error: noProcess   // r14198 F2: the words by road
    ? `the agent's process did not exit after a message that jumped the queue ended it — the conversation ends here; the message stays queued and runs at its next start (${(e && e.message) || 'error'})`
    : `the agent's process was ended for a message that jumped the queue, and the new process could not take the conversation — it ends here (${(e && e.message) || 'error'})` });
  persistBuffer();
  persistMeta();
  endChildThen(() => process.exit(1));   // as at a failed boot (the boot catch's own line stays its one spelling)
}

/** EDIT BY EXCLUSION (design-harness-features §2.1 / owner decision 1): the
 *  new text replaces the FIRST `text` element and every other element is
 *  carried over UNTOUCHED, IN PLACE — image / localImage / audio / localAudio /
 *  skill / mention, and whatever an eighth UserInput variant turns out to be.
 *  A whitelist ("keep the kinds I know") deletes attachments the day the
 *  protocol grows, which is exactly what `queuePreview`'s [image] / [skill …] /
 *  [@…] markers are telling the user is in there.
 *  `text_elements` on the replaced element is CLEARED: those byteRanges index
 *  the OLD text buffer, so keeping them would describe spans of a string that
 *  no longer exists. Further text elements are dropped (their content is what
 *  the user just rewrote); an input with no text element at all gets one at
 *  index 0, matching encodeUserInput's own order (text first, attachments
 *  after).
 *  @returns {Array} the full replacement `input` array. PURE. */
function replaceQueuedText(input, text) {
  const out = [];
  let replaced = false;
  for (const el of asArray(input)) {
    if (el && el.type === 'text') {
      if (!replaced) { replaced = true; out.push({ type: 'text', text, text_elements: [] }); }
      continue;
    }
    out.push(el);
  }
  if (!replaced) out.unshift({ type: 'text', text, text_elements: [] });
  return out;
}

/** The order a RELATIVE move means, computed against the FRESH server order.
 *  `afterId === null` = the front. Ids the caller never saw (a peer add
 *  between render and landing) are already in `ids` at their server position
 *  and simply stay there — that is the whole reason this translation happens
 *  here and not in the client. Returns null when the anchor is gone.
 *  PURE. */
function reorderedIds(ids, id, afterId) {
  const rest = ids.filter((x) => x !== id);
  if (afterId === null) return [id, ...rest];
  const at = rest.indexOf(afterId);
  if (at < 0) return null;
  return [...rest.slice(0, at + 1), id, ...rest.slice(at + 1)];
}

/** B-b79a: THE VERBS ON A ROW THAT WAITS WITH US, no question to the program: it is taken out, and its words are changed, until its start goes out. «Steer», «run now» and a move are not
 *  offered on it, for it waits for a turn of its own (the page draws none; a page that is older is answered so). Another agent's words are never changed */
const OWN_ROW = /^own-/, WAITS_OWN = 'it waits for its own permission mode, model or effort, and runs when it is its turn';
function ownRowOp(op, id, msg) {
  const row = heldRows.find((r) => r.id === id && !r.begins), say = (r) => emitTaskEvent('queue_op_result', { op, id, ...r, ...(row ? { msg_id: row.msgId } : {}) });
  if (OWN_ROW.test(id) && !row) { say({ ok: false, ...(heldRows.some((r) => r.id === id && r.into) ? { reason: 'on-its-way', detail: 'it is on its way into the turn that runs, try again in a moment' } : { reason: 'gone', detail: 'it is no longer queued' }) }); publishQueue(programRows, { force: true }); return; }
  if (op === 'remove') {
    retractUserRecord(row.msgId || row.cid, 'removed from the queue before it ran');
    if (row.peer) peerBack(row, 'removed from the queue before it was delivered');
    say({ ok: true });
    row.removed = true; rowLeaves(row); row.out.open(); goalGoesOn();
    return;
  }
  if (op !== 'edit') { say({ ok: false, reason: 'waits-own', detail: WAITS_OWN }); return; }
  const text = typeof msg?.text === 'string' ? msg.text : '';
  if (row.peer || row.from || isOwnCommand(row)) { say({ ok: false, reason: 'not-editable', detail: row.peer || row.from ? 'it was sent by another agent — you can remove it, but not rewrite it' : 'it is a command — remove it instead' }); return; }
  if (!text.trim()) { say({ ok: false, reason: 'empty-text', detail: 'an edited message needs some text — remove it instead' }); return; }
  if (text !== row.text) { row.text = text; retractUserRecord(row.msgId, 'edited before it ran'); }   // the sixth retraction, as below
  say({ ok: true });
  publishQueue(programRows, { force: true });
}

async function handleQueueOp(msg) {
  const op = asString(msg?.op);
  const id = asString(msg?.id);
  if (!meta.threadId) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'no-thread', detail: 'the session has no codex thread yet' }); return; }
  if (OWN_ROW.test(id) || OWN_ROW.test(asString(msg?.afterId)) || (op === 'steer-all' && !programRows.length && heldRows.some((r) => r.id))) return ownRowOp(op, id, msg);
  let data = [], listComplete = true;
  try {
    // FRESH and to the END — every verb below reasons about the whole queue,
    // and `reorder` REPLACES it (a partial read there deletes the tail).
    const listed = await listQueueAll({ timeoutMs: 15000 });
    data = listed.rows; listComplete = listed.complete;
  } catch (e) {
    log(`queue-op ${op}: thread/queue/list failed: ${e.message}`);
    emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'error', detail: e.message });
    return;
  }
  if (op === 'remove') {
    const item = data.find((q) => asString(q?.id) === id);
    // Gone = it already ran; say so instead of reporting a fake success.
    if (!item) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'gone' }); await refreshQueue(); return; }
    const known = knownRow(item); let out = false;
    try {
      // The SAME verdict the Stop sweep reads: {deleted:false} = the item was
      // drained between the list above and this call ⇒ it RAN. Reporting a
      // removal would chip a running message and re-stash a delivered one.
      const ours = await deleteQueuedItem(id);
      if (ours) { out = true; rowsSeen = whoseRows(queueItemsFrom(data.filter((q) => q !== item))); }   // on hold: who may begin the next turn is whoever is left
      queueMeta.delete(asString(item.clientUserMessageId));
      if (!ours) {
        log(`thread/queue/delete refused for ${id} (deleted:false) — it had already left the queue, i.e. it ran`);
        emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'gone', msg_id: known?.msgId || '' });
        await refreshQueue();
        return;
      }
      // A queued PEER/job message was already reported delivered (peer_message_result
      // ok:'queued') — removing it must give the text back to the ladder, which
      // re-stashes it for next-turn injection. Never a silent loss.
      if (known?.kind === 'peer' && known.text) emitTaskEvent('peer_message_result', { ok: false, reason: 'removed from the queue before it was delivered', text: known.text, fromName: known.from || null, kind: known.via || null });
      if (known?.jump) jumpLeft(known.jump, 'it was removed from the queue before it ran', 'removed');   // B-60a0 U4
      // It left the queue WITHOUT running, so the app-server will never commit
      // its own copy: whatever bubble we wrote for it claims a twin that can
      // no longer arrive (round 3).
      retractUserRecord(item.clientUserMessageId, 'removed from the queue before it ran');
      emitTaskEvent('queue_op_result', { op, id, ok: true, msg_id: known?.msgId || '' });
    } catch (e) {
      log(`thread/queue/delete failed for ${id}: ${e.message}`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'error', detail: e.message, msg_id: known?.msgId || '' });
    }
    if (out) goalAfterRow = true; await refreshQueue();
    return out;   // did it leave the queue without having run
  }
  if (op === 'steer') {
    const item = data.find((q) => asString(q?.id) === id);
    if (!item) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'gone' }); await refreshQueue(); return; }
    emitTaskEvent('queue_op_result', await steerOne(item));
    await refreshQueue();
    return;
  }
  if (op === 'steer-all') {
    // IN QUEUE ORDER, one steer per item: the ones that land leave the queue,
    // the rest keep their relative order and still run after the turn. Stops at
    // the first failure — a review turn refuses ALL of them, and pushing on
    // would just print the same refusal N times.
    // B-f3d9's last piece (主开发 r10886): ONLY the rows THE ONE GATE lets the person steer — src/queue-chips.js
    // `queueRowSteerable`, asked of each row AS THIS WRAPPER LISTS IT (queueItemsFrom: its kind from queueMeta). A frame's row
    // (a peer's words are not the person's to steer, whoever asks) is LEFT WHERE IT STANDS: not steered, its place kept; the
    // per-item results and `done` speak of the steered rows only. Required here and GUARDED, as this wrapper's other src
    // modules are: a copy with no src/ beside it steers NOTHING and says so (it fails closed, the rule typed nowhere here).
    let gate = null; try { gate = require(path.join(__dirname, '..', '..', 'src', 'queue-chips.js')).queueRowSteerable; } catch { gate = null; }
    const listed = new Map(queueItemsFrom(data).map((row) => [row.id, row]));
    const mine = typeof gate === 'function' ? data.filter((q) => gate(listed.get(asString(q?.id)))) : [];
    if (data.length && !mine.length) {
      // NOTHING MAY BE STEERED (an older page's «Steer all» over frames alone, or no gate): ONE result, no per-item one before it
      const reason = typeof gate === 'function' ? 'frames-only' : 'no-gate';
      const detail = reason === 'frames-only'
        ? 'every queued message was sent by another agent or by VibeSpace, not yours to steer — they stay queued and run after this turn'
        : 'this wrapper could not load its steer rule (src/queue-chips.js), so it steers nothing — every message stays queued and runs after this turn';
      log(`steer-all steered nothing (${reason}): ${detail}`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason, detail });
      await refreshQueue();
      return;
    }
    let done = 0;
    for (const item of mine) {
      const r = await steerOne(item);
      emitTaskEvent('queue_op_result', { ...r, op: 'steer', batch: 'steer-all' });
      if (!r.ok) {
        // NO SECOND EVENT for the abort: the per-item result above is the
        // user-facing one and it carries the real reason AND the real turn
        // kind. A `{op:'steer-all', reason}` summary rendered a SECOND card
        // from the same failure, and its wording defaulted the kind to
        // "review" — so a compact turn was refused twice, once wrongly
        // (round-1 review). The abort stays in the journal, where an operator
        // reading the wrapper log wants it.
        log(`steer-all aborted after ${done}/${mine.length}: ${r.reason}${r.detail ? ' — ' + r.detail : ''}`);
        await refreshQueue();
        return;
      }
      done++;
    }
    emitTaskEvent('queue_op_result', { op: 'steer-all', ok: true, done });
    await refreshQueue();
    return;
  }
  // ── REORDER (relative in, ABSOLUTE FULL ORDER out) ──
  if (op === 'reorder') {
    // A full-order replace computed from a partial read would DELETE every
    // item on the pages we never got. Refuse, loudly, with what happened.
    if (!listComplete) {
      log(`queue-op reorder ${id}: the queue could not be read to the end — refusing to send a full order`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'incomplete', detail: 'the queue could not be read to the end, and reordering replaces the whole order — nothing was changed' });
      await refreshQueue();
      return;
    }
    const ids = data.map((q) => asString(q?.id)).filter(Boolean);
    const known = queueMeta.get(asString(data.find((q) => asString(q?.id) === id)?.clientUserMessageId)) || null;
    if (!ids.includes(id)) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'gone', detail: 'it is no longer queued' }); await refreshQueue(); return; }
    const afterId = msg?.afterId === null || msg?.afterId === undefined ? null : asString(msg.afterId);
    const order = reorderedIds(ids, id, afterId);
    if (!order) {
      // The item it was dropped after left the queue in the meantime (it ran,
      // or a peer/Stop removed it). Say so — do NOT invent a position.
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'anchor-gone', detail: 'the message it was dropped after is no longer queued', msg_id: known?.msgId || '' });
      await refreshQueue();
      return;
    }
    if (order.join(',') === ids.join(',')) { emitTaskEvent('queue_op_result', { op, id, ok: true, reason: 'unchanged', msg_id: known?.msgId || '' }); await refreshQueue(); return; }
    try {
      await request('thread/queue/reorder', { threadId: meta.threadId, queuedSubmissionIds: order }, 15000);
      emitTaskEvent('queue_op_result', { op, id, ok: true, msg_id: known?.msgId || '' });
    } catch (e) {
      log(`thread/queue/reorder failed for ${id}: ${e.message}`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, ...classifyQueueMutationFailure(e.message), detail: e.message, msg_id: known?.msgId || '' });
    }
    await refreshQueue();
    return;
  }
  // ── EDIT (text only; every other input element survives by exclusion) ──
  if (op === 'edit') {
    const item = data.find((q) => asString(q?.id) === id);
    if (!item) {
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: listComplete ? 'gone' : 'incomplete', detail: listComplete ? 'it is no longer queued' : 'the queue could not be read to the end, so that message could not be found' });
      await refreshQueue();
      return;
    }
    const cid = asString(item.clientUserMessageId);
    const known = queueMeta.get(cid) || null;
    // A PEER entry is another agent's words (jobs / vibespace-msg ride this
    // same lane). Rewriting them would put text in someone else's mouth —
    // the client hides the control too, and this is the gate that MEANS it.
    if (rowKind(known, cid) !== 'user') {
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'not-editable', detail: 'it was sent by another agent — you can remove it, but not rewrite it', msg_id: known?.msgId || '' });
      return;
    }
    const text = typeof msg?.text === 'string' ? msg.text : '';
    if (!text.trim()) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'empty-text', detail: 'an edited message needs some text — remove it instead', msg_id: known?.msgId || '' }); return; }
    // THE TEXT THAT WILL RUN vs THE TEXT OUR BUBBLE CLAIMS. Everything else in
    // the input survives by exclusion, so this one comparison is the whole
    // question — and it is asked against the FRESH queue row (`data`), i.e.
    // what the app-server will commit if this update changes nothing.
    const rewritten = queuedFullText(item.input) !== text;
    try {
      await request('thread/queue/update', { threadId: meta.threadId, queuedSubmissionId: id, input: replaceQueuedText(item.input, text) }, 15000);
      // THE SIXTH RETRACTION PATH (merge review). Our copy of this submission
      // — and the SERVER's preview twin under the same id, which is the copy
      // that actually claims — was written when the user pressed Enter and
      // says the PRE-EDIT text. codex will commit the NEW text, so it can
      // never retire that claim, and a claim no twin consumes deletes an
      // unrelated codex-only record of the same words later (round-2 finding
      // ④, the same back door the Stop sweep / remove / slash-command /
      // add-failed / start-failed paths above all close).
      // THE BUBBLE STAYS AND KEEPS ITS PRE-EDIT TEXT — that is the client's
      // law for this verb ('reorder / edit / run-now / run-all leave the
      // bubble's MEANING untouched', _processQueueOpResult) — only the claim
      // goes. Re-recording the edited content instead would be the other fix;
      // it costs a second live bubble for a message that ran once, and the
      // chain's stated preference is a possible duplicate over a guaranteed
      // deletion. A rebuild therefore shows what you typed AND what ran.
      // ONLY WHEN THE TEXT REALLY CHANGED: a save that rewrites nothing (open
      // the pencil, press Enter — the client sends it, it has no no-op guard)
      // still commits the submission AS-WRITTEN, so its claim is still good
      // and withdrawing it would manufacture the duplicate for nothing.
      // An INHERITED row (queued by the wrapper this one replaced) has no
      // record of ours yet, so this is a no-op for it — its bubble is written
      // from the EDITED content when it enters the turn, and claims correctly.
      if (rewritten) retractUserRecord(cid, 'edited before it ran');
      emitTaskEvent('queue_op_result', { op, id, ok: true, msg_id: known?.msgId || '' });
    } catch (e) {
      log(`thread/queue/update failed for ${id}: ${e.message}`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, ...classifyQueueMutationFailure(e.message), detail: e.message, msg_id: known?.msgId || '' });
    }
    await refreshQueue();
    return;
  }
  // ── RUN NOW / RUN ALL (thread/queue/start, with and without an id) ──
  if (op === 'run-now' || op === 'run-all') {
    // BUSY = an explicit refusal, never a wait: "it will run when this turn
    // ends" is already true, and queueing the request behind the turn would be
    // accept-and-ignore (2.361.4) wearing a different hat.
    if (meta.activeTurnId) {
      emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'busy', detail: 'a turn is running — the queue runs as soon as it ends' });
      return;
    }
    if (!data.length) { emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'empty', detail: 'nothing is queued' }); await refreshQueue(); return; }
    if (op === 'run-now') {
      const item = data.find((q) => asString(q?.id) === id);
      if (!item) {
        emitTaskEvent('queue_op_result', { op, id, ok: false, reason: listComplete ? 'gone' : 'incomplete', detail: listComplete ? 'it is no longer queued' : 'the queue could not be read to the end, so that message could not be found' });
        await refreshQueue();
        return;
      }
    }
    const known = op === 'run-now' ? (queueMeta.get(asString(data.find((q) => asString(q?.id) === id)?.clientUserMessageId)) || null) : null;
    try {
      // The id is only ever OMITTED for the deliberate 'run-all' verb —
      // thread/queue/start without one drains the whole queue.
      const params = op === 'run-now' ? { threadId: meta.threadId, queuedSubmissionId: id } : { threadId: meta.threadId };
      await starting(() => request('thread/queue/start', params, 30000));   // B-437e unit 3a
      emitTaskEvent('queue_op_result', { op, id, ok: true, msg_id: known?.msgId || '' });
    } catch (e) {
      log(`thread/queue/start failed (${op}${id ? ' ' + id : ''}): ${e.message}`);
      emitTaskEvent('queue_op_result', { op, id, ok: false, ...classifyQueueMutationFailure(e.message), detail: e.message, msg_id: known?.msgId || '' });
    }
    await refreshQueue();
    return;
  }
  emitTaskEvent('queue_op_result', { op, id, ok: false, reason: 'unknown-op', detail: `this agent has no queue action "${op}"` });
}

// ── SERVER REQUESTS: ONE EXPLICIT BRANCH PER METHOD (2.369.58) ──
// The app-server is also a CLIENT of ours: it sends JSON-RPC *requests* and
// BLOCKS until we answer. Every method has its OWN result schema (dumped with
// `codex app-server generate-json-schema --experimental` on 0.153.4) and they
// share no vocabulary:
//   item/commandExecution/requestApproval → {decision: accept|acceptForSession|
//        {acceptWithExecpolicyAmendment}|{applyNetworkPolicyAmendment}|decline|cancel}
//        (we send only the three PLAIN variants — see the branch comment)
//   item/fileChange/requestApproval       → {decision: accept|acceptForSession|decline|cancel}
//   item/permissions/requestApproval      → {permissions: GrantedPermissionProfile, scope?, strictAutoReview?}
//   item/tool/requestUserInput            → {answers: {<question id>: {answers: [string]}}}   (NO decision field)
//   mcpServer/elicitation/request         → {action: accept|decline|cancel, content?}
//   applyPatchApproval / execCommandApproval (v1) → {decision: ReviewDecision}
//        = approved | approved_for_session | {denied:{rejection}} | abort | …
//   currentTime/read                      → {currentTimeAt: <unix seconds>}
//   item/tool/call / attestation/generate / account/chatgptAuthTokens/refresh
//        → values only a client that OWNS them can produce; we own none.
// Until 2.369.58 exactly ONE method was matched by name and everything else got
// `{decision: 'decline'}` — a result the server cannot deserialize for four of
// them, i.e. a hung turn nobody could explain, plus a bogus "Permission" card
// for requests no human should ever see.
// THE RULE: every method in the ServerRequest union has an explicit branch. One
// we cannot answer is refused with a JSON-RPC ERROR (the ACP wrapper's
// precedent — the call FAILS CLEANLY) plus a VISIBLE system line; never a
// silent wrong-shaped result, never a hang.
const approvedOf = (msg) => msg?.approved === true || msg?.responseData?.decision === 'accept';
const abortOf = (msg) => !!msg?.abort || msg?.responseData?.decision === 'cancel';
const alwaysOf = (msg) => !!msg?.alwaysAllow;
const rejectionOf = (msg) => asString(msg?.reason) || asString(msg?.responseData?.reason) || 'Denied by the user in VibeSpace.';
const answersOf = (msg) => (msg?.responseData && msg.responseData.answers) || (msg?.toolInput && msg.toolInput.answers) || {};

const SERVER_REQUEST_SPEC = {
  'item/commandExecution/requestApproval': { kind: 'ask', reply: (msg) => {
    if (!approvedOf(msg)) return { decision: abortOf(msg) ? 'cancel' : 'decline' };
    // NO `acceptWithExecpolicyAmendment` / `applyNetworkPolicyAmendment` here.
    // Two independent reasons, and the first one is the very bug this table
    // exists to kill (r2 review — the one branch that never validated was the
    // one the first cut of the gate certified):
    //  ① SHAPE. `execpolicy_amendment` is `string[]` — execpolicy RULE LINES,
    //     which only the server can author (it proposes them in
    //     `params.proposedExecpolicyAmendment`). The only thing this side ever
    //     holds is the CLIENT's `permissionUpdates`, an array of OPTION
    //     OBJECTS (`[{kind:'allow_always'}]`, chat-renderers.js) — posting it
    //     is a deserialization failure, i.e. the hung turn again.
    //  ② SCOPE. "Always Allow" in our UI is a SESSION-scoped promise;
    //     an execpolicy amendment outlives the session. Upgrading one to the
    //     other is a product decision (owner-gated), never a serialization
    //     detail — `acceptForSession` says exactly what the button said.
    // A future UI affordance for the amendment must echo the SERVER's own
    // `proposedExecpolicyAmendment` strings, never anything client-built.
    return { decision: alwaysOf(msg) ? 'acceptForSession' : 'accept' };
  } },
  // FileChangeApprovalDecision has NO execpolicy/network amendment variants —
  // sending one here would be a deserialization failure, not a nicer answer.
  'item/fileChange/requestApproval': { kind: 'ask', reply: (msg) => (approvedOf(msg)
    ? { decision: alwaysOf(msg) ? 'acceptForSession' : 'accept' }
    : { decision: abortOf(msg) ? 'cancel' : 'decline' }) },
  // A GRANT, not a decision: GrantedPermissionProfile has the same shape as the
  // RequestPermissionProfile in the params, so approving = handing back exactly
  // what was asked for and denying = granting nothing.
  'item/permissions/requestApproval': { kind: 'ask', reply: (msg, orig) => {
    const asked = orig.params && orig.params.permissions && typeof orig.params.permissions === 'object' ? orig.params.permissions : {};
    if (!approvedOf(msg)) return { permissions: { fileSystem: null, network: null }, scope: 'turn' };
    return { permissions: asked, scope: alwaysOf(msg) ? 'session' : 'turn' };
  } },
  'item/tool/requestUserInput': { kind: 'ask', reply: (msg, orig) => (approvedOf(msg)
    ? { answers: normalizeNestedAnswers(answersOf(msg), asArray(orig.params?.questions)) }
    // The schema has no decline variant: an EMPTY map is the only well-formed
    // way to say "the user answered nothing".
    : { answers: {} }) },
  'mcpServer/elicitation/request': { kind: 'ask', reply: (msg, orig) => {
    if (!approvedOf(msg)) return { action: abortOf(msg) ? 'cancel' : 'decline' };
    const content = elicitationContent(orig.params || {}, msg);
    // `content` is nullable in the schema (decline/cancel carry none) and a
    // url-mode accept has nothing to send — omit rather than post an empty {}.
    return Object.keys(content).length ? { action: 'accept', content } : { action: 'accept' };
  } },
  // v1 legacy pair — a DIFFERENT enum (ReviewDecision), which is exactly why
  // one shared `{decision:'accept'}` was wrong.
  'applyPatchApproval': { kind: 'ask', reply: replyReviewDecision },
  'execCommandApproval': { kind: 'ask', reply: replyReviewDecision },
  // A fact we simply KNOW — answered instantly, never a card. Leaving it to a
  // human would hang the turn behind a question nobody can answer.
  'currentTime/read': { kind: 'auto', reply: () => ({ currentTimeAt: Math.floor(Date.now() / 1000) }) },
  'item/tool/call': { kind: 'unsupported', why: 'this client declares no dynamic tools (thread/start sends no dynamicTools)' },
  'account/chatgptAuthTokens/refresh': { kind: 'unsupported', why: 'codex reads its own auth.json under CODEX_HOME; VibeSpace holds no ChatGPT refresh flow' },
  'attestation/generate': { kind: 'unsupported', why: 'VibeSpace cannot mint client attestation tokens' },
};

function replyReviewDecision(msg) {
  if (approvedOf(msg)) return { decision: alwaysOf(msg) ? 'approved_for_session' : 'approved' };
  if (abortOf(msg)) return { decision: 'abort' };
  return { decision: { denied: { rejection: rejectionOf(msg) } } };
}

// An MCP elicitation's requestedSchema → the SAME question rows the
// AskUserQuestion card family already renders. ONE derivation, used both when
// the request is RECORDED (so the card has rows) and when the reply is BUILT
// (so an answer maps back onto the right property) — a second copy in the
// normalizer would be a twin that drifts.
function elicitationQuestions(params) {
  const mode = asString(params?.mode);
  const message = asString(params?.message) || 'The MCP server is asking for input.';
  const header = asString(params?.serverName) || 'MCP';
  if (mode === 'url') {
    return [{ id: 'url', header, question: `${message}\n${asString(params?.url)}`, options: null }];
  }
  const schema = params && typeof params.requestedSchema === 'object' && params.requestedSchema ? params.requestedSchema : null;
  const props = schema && schema.properties && typeof schema.properties === 'object' ? schema.properties : null;
  if (!props) return [{ id: 'response', header, question: message, options: null }];
  const required = Array.isArray(schema.required) ? schema.required.map(String) : [];
  const out = [];
  for (const [name, specRaw] of Object.entries(props)) {
    const spec = specRaw && typeof specRaw === 'object' ? specRaw : {};
    const label = asString(spec.title) || asString(spec.description) || name;
    let options = null;
    if (Array.isArray(spec.enum) && spec.enum.length) {
      const names = Array.isArray(spec.enumNames) ? spec.enumNames : [];
      options = spec.enum.map((v, i) => ({ label: String(v), description: asString(names[i]) }));
    } else if (Array.isArray(spec.oneOf) && spec.oneOf.length && spec.oneOf.every((o) => o && o.const !== undefined)) {
      options = spec.oneOf.map((o) => ({ label: String(o.const), description: asString(o.title) }));
    } else if (String(spec.type || '') === 'boolean') {
      options = [{ label: 'true', description: '' }, { label: 'false', description: '' }];
    }
    out.push({ id: name, header: `${header}${required.includes(name) ? ' *' : ''}`, question: `${message} — ${label}`, options, isSecret: !!spec.secret });
  }
  return out;
}

// The accepted elicitation's `content`, typed per the requestedSchema (the MCP
// contract: a boolean property must arrive as a JSON boolean, not "true").
function elicitationContent(params, msg) {
  const schema = params && typeof params.requestedSchema === 'object' && params.requestedSchema ? params.requestedSchema : null;
  const props = schema && schema.properties && typeof schema.properties === 'object' ? schema.properties : null;
  const answers = normalizeNestedAnswers(answersOf(msg), elicitationQuestions(params));
  if (!props) {
    const only = answers.response || answers.url || null;
    return only ? { response: only.answers[0] } : {};
  }
  const content = {};
  for (const [name, specRaw] of Object.entries(props)) {
    const got = answers[name];
    if (!got || !got.answers.length) continue;
    const spec = specRaw && typeof specRaw === 'object' ? specRaw : {};
    const type = String(spec.type || 'string');
    const first = got.answers[0];
    if (type === 'boolean') content[name] = /^(true|yes|on|1)$/i.test(first);
    else if (type === 'number' || type === 'integer') { const n = Number(first); if (Number.isFinite(n)) content[name] = n; }
    else if (type === 'array') content[name] = got.answers.slice();
    else content[name] = first;
  }
  return content;
}

// The arrival side of the same table: classify BEFORE a card is ever created.
function handleServerRequest(msg) {
  const method = asString(msg.method);
  const spec = SERVER_REQUEST_SPEC[method] || null;
  if (spec && spec.kind === 'auto') {
    let result = null;
    try { result = spec.reply(msg); } catch (e) { log(`server request ${method} auto-reply failed: ${e.message}`); }
    if (result) { send({ id: msg.id, result }); log(`server request ${method} answered automatically`); return; }
  }
  if (!spec || spec.kind !== 'ask') {
    const why = spec ? (spec.why || `VibeSpace could not produce the ${method} value it owes`) : 'VibeSpace implements no branch for this app-server request';
    send({ id: msg.id, error: { code: -32601, message: `Method not supported by the VibeSpace client: ${method} — ${why}` } });
    // LOUD, not silent: the user sees a system line, Diagnostics gets the
    // once-per-method breadcrumb (the normalizer fires it), the journal keeps
    // the detail. An upstream method we have never seen shows up HERE.
    record('event_msg', { type: 'client_request_unsupported', method, reason: why, request_id: msg.id ?? null });
    log(`server request ${method} REFUSED with a JSON-RPC error (${why})`);
    return;
  }
  pendingServerRequests.set(String(msg.id), msg);
  meta.pendingRequests[String(msg.id)] = { id: msg.id, method, params: msg.params || {} };
  const rec = { id: msg.id, method, params: msg.params || {} };
  // The elicitation rows travel WITH the record so the card and the reply
  // mapping come from the same derivation.
  if (method === 'mcpServer/elicitation/request') rec.questions = elicitationQuestions(msg.params || {});
  record('server_request', rec);
  scheduleMeta();
}

async function respondToServerRequest(msg) {
  const requestId = msg.requestId;
  const original = pendingServerRequests.get(String(requestId));
  if (!original) return;
  const method = asString(original.method);
  const spec = SERVER_REQUEST_SPEC[method] || null;
  let result;
  if (spec && spec.kind === 'ask') {
    try { result = spec.reply(msg, original); }
    catch (e) {
      log(`server request ${method} reply builder failed: ${e.message}`);
      send({ id: requestId, error: { code: -32603, message: `VibeSpace could not build a reply for ${method}: ${e.message}` } });
      record('event_msg', { type: 'client_request_unsupported', method, reason: `reply builder failed: ${e.message}`, request_id: requestId });
      delete meta.pendingRequests[String(requestId)];
      pendingServerRequests.delete(String(requestId));
      scheduleMeta();
      return;
    }
  } else {
    // Belt and braces: a card can only exist for an 'ask' method, but a pending
    // entry that survived a wrapper upgrade must not be answered in some other
    // method's vocabulary.
    send({ id: requestId, error: { code: -32601, message: `Method not supported by the VibeSpace client: ${method}` } });
    delete meta.pendingRequests[String(requestId)];
    pendingServerRequests.delete(String(requestId));
    scheduleMeta();
    return;
  }

  send({ id: requestId, result });
  record('server_request_resolved', {
    id: requestId,
    method,
    decision: describeServerRequestDecision(result),
    answers: result.answers || null,
  });
  delete meta.pendingRequests[String(requestId)];
  pendingServerRequests.delete(String(requestId));
  scheduleMeta();
}

async function setPermissionMode(mode) {
  permissionMode = mode || 'default';
  asItRuns = false;   // a person's own word for this window, from the next turn on
  currentPermission = resolvePermissionMode(permissionMode); modeTold = false;
  tellMode();
  meta.permissionMode = permissionMode;
  meta.approvalPolicy = currentPermission.approvalPolicy;
  meta.sandbox = currentPermission.sandbox;
  record('wrapper_meta', {
    threadId: meta.threadId,
    model: meta.model,
    permissionMode: meta.permissionMode,
    approvalPolicy: meta.approvalPolicy,
    sandbox: meta.sandbox,
    contextWindow: meta.contextWindow || 0,
      slashCommands: SLASH_COMMANDS,
    ...(meta.threadId ? { historyMode: historyWord() } : {}),
  });
  scheduleMeta();
}

/** a goal set or cleared that was never sent (a Stop met it, B-437e unit 3b; too much waits already, or the program ended, B-a134), that nobody answered, or
 *  that the program refused with a code (row B-97a6: `refusal`, whose own words say why; of one that is older than goals are they would be the list of all it knows, so that is told as what it is): the hub has said it
 *  done, so the one that stood is said again (`unchanged`: no news of it), and in a sentence that nothing changed, or that nobody knows whether it did (no
 *  failure's record, for that ends the turn that runs). Where the program took it after all and says so later, that is right */
function goalStays(why, refusal = null) {
  const unchanged = true, refused = why === 'refused';
  if (refused && noGoalCall(refusal)) says('goal-not-there'); else says('goal-unchanged', { why, ...(refused ? { detail: asString(refusal.message).replace(/\s+/g, ' ').trim().slice(0, 300) } : {}) });
  if (meta.goal) record('event_msg', { type: 'goal_updated', goal: { objective: meta.goal, status: meta.goalStatus || null, timeUsedSeconds: Math.round((meta.goalElapsed || 0) / 1000) }, unchanged }); else record('event_msg', { type: 'goal_cleared', threadId: meta.threadId, unchanged });
}

let goalsInLine = 0;   // those that wait in the line (linkOver)
async function handleInput(msg, own = false, under = currentPermission) {   // `own`: a frame of its own, from the input loop — not one a command makes inside its own frame. `under`: read here, before any wait; the model, the effort and the style once it is this frame's turn (they come through the same waits as it does, in order)
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'hold') { takeHold(msg); return; }   // the hub's word: it waits for nothing
  if (HOLD && msg.type === 'chat-input' && !msg.origin && msg.pressed !== true) personWrites(msg);
  if (msg.type === 'set-permission-mode') { await setPermissionMode(msg.mode); return; }   // taken as it comes, whatever waits: what came in before it carries its own (`standing`)
  // r12958 (5): a message held at the gate while a resume loads is COUNTED — if the load ends, its end says how many were not sent
  if (own) { const held = msg.type === 'chat-input' && !readySettled;   // …once: one a command makes (`/model x`) would let what is typed behind the command by
    if (held) { heldMessages++; atGate.add(msg); }
    try { await readyPromise; } finally { if (held) { heldMessages--; atGate.delete(msg); } } }
  // r14581: THE KILL A HELD FRAME BELONGS TO is read where the frame MEETS the hold, before its wait — after it the hold is gone (r14408's
  // read in takeJumpFrame came after this wait and was always none) — and handed on to takeJumpFrame
  const metHold = jumpRestartHold ? jumpRestartHold.entry : null;
  if (jumpRestartHold) log(`frame ${String(msg.type).slice(0, 40)} held until the kill's new process holds the conversation`);   // r14198 F4: the hold says itself
  while (jumpRestartHold) await jumpRestartHold.promise;   // B-60a0 U4: a jump's kill is replacing the process — every frame waits for the new one
  const alone = msg.type === 'review-start' || (msg.type === 'set-goal' && !!msg.goal) ? ALONE : null;
  // B-b79a: a pick and a goal taken away wait for the link alone (a goal set behind them in the line is waited for as well: the last word stands)
  const linkAlone = own && (PICKS.has(msg.type) || (msg.type === 'set-goal' && !msg.goal && !goalsInLine));
  if (linkAlone ? linkRead : own && readySettled && (linkRead || linkLast || (alone && startOtherwise(alone))) && IN_PLACE.has(msg.type)) {   // B-a134: …a goal and a review stand behind the message typed before them; behind one that waits for a rewind a Stop drops them too
    if (heldFull()) { notDone(msg, 'full'); return; }
    const inLine = !linkAlone && msg.type === 'set-goal';
    inPlace.add(msg); if (inLine) goalsInLine++;
    try {
      if (linkAlone) while (linkRead) await linkRead.promise;
      else await linkOver(msg, { stop: alone && revertOut ? stopGate.promise : null, stopIf: () => !!revertOut, as: alone });
    } catch { log(`${msg.type}: a Stop ended its wait`); notDone(msg, 'stop'); return; } finally { inPlace.delete(msg); if (inLine) goalsInLine--; }
  }
  if (jumpNoProcess && msg.type === 'chat-input') jumpDeadCheck();   // r14198 F3: a person's message refused by name (its own failure line), never sent to a child that cannot take it
  if (msg.type === 'chat-input') {
    const normalized = normalizeChatInput(msg.text || '');
    const attachments = [...normalized.attachments, ...(msg.attachments || [])];
    const text = normalized.text || '';
    // ONE SPELLING FOR BOTH PRODUCERS (round 3). What codex persists is what
    // `encodeUserInput` SENT, so our copy is that same array mapped back
    // through userInputToContent — never a hand-rolled second ordering. The
    // hand-rolled one put attachments FIRST while codex writes the text first
    // (measured: 0 of 5489 user records in the local corpus start with an
    // image), so the twin could never collapse and every message with an
    // attachment rendered TWICE after a reload. It also spelled a
    // local_image/skill/mention attachment as `{type:'input_image'}` with no
    // url — a broken block; userInputToContent renders the same bracketed
    // marker the queue strip shows.
    record('response_item', {
      type: 'message',
      role: 'user',
      webui_msg_id: msg.msgId || '',
      content: userInputToContent(encodeUserInput(text, attachments)),
    });
    // THIS bubble exists now, so whatever the app-server later reports about
    // the same submission (its own item/completed `userMessage`, or a steer we
    // run over it) must not write a second one.
    noteRecordedUserCid(msg.msgId);
    if (heldFull()) { heldRefused(text, attachments, msg.msgId, msg.origin); return; }
    const row = rowOf(msg, { text, files: attachments, msgId: asString(msg.msgId), from: asString(msg.origin), under }), command = !attachments.length && isWrapperSlashCommand(text), turnOfItsOwn = !attachments.length && TURN_OF_ITS_OWN.test(text.trim());
    if (command && !turnOfItsOwn) {   // `/model`, `/effort`: a pick made by typing waits for what a pick waits for, and is taken in the order the frames came
      const pick = () => { if (row.stopped || row.removed) return; rowLeaves(row); retractUserRecord(msg.msgId, 'served by the wrapper as a slash command'); return applySlashCommand(text, msg.msgId); };
      if (linkRead) await heldByTakeBack(row, msg, null, () => readIn(pick)); else await pick();
      return;
    }
    let as = null;
    const came = readIn(() => { as = row.as = turnOfItsOwn ? ALONE : standing(under); });
    if ((linkRead || linkLast) && !(await heldByTakeBack(row, msg))) return;   // B-a134: the link to its machine is down, or what it said meanwhile is not read yet, or one sent before this waits
    if (!as) await came;
    for (;;) {   // B-b79a: one that waits with us begins by its own start alone, in a gap that is its own (ownStart)
      if (!mayAct(msg, as)) { if (!(await itsTurn(msg, row, as))) return; continue; }
      if (!msg.apart || as.alone) break;
      try { if (await ownStart(msg, row, msg.msgId, as)) return; } catch (e) { retractUserRecord(msg.msgId, 'turn/start failed: ' + e.message); throw e; }
    }
    rowLeaves(row);
    // SLASH COMMANDS (P2, design-harness-plugins §1): codex's init carries no
    // command list, so the wrapper serves the ones it can actually honour —
    // /compact runs a REAL compaction (thread/compact/start, verified on
    // 0.153.4) instead of a wasted model turn, /review starts a review of the
    // uncommitted changes, /model + /effort reuse the set-* verbs.
    // ROUND 4: THE TEXT ENDS HERE, so the bubble must stop claiming a codex
    // twin — and it says so with a RETRACTION, not with a marker on the record
    // above. Round 3 declared it at write time (`webui_no_commit`), which was
    // INERT in production: the SERVER writes its own preview copy of this same
    // submission (CodexAdapter._buildUserPreview → session.buffer, ws-handler)
    // under the SAME webui_msg_id, it lands FIRST, and the merge keeps whichever
    // copy is first — so the claim was always made under the UNMARKED record and
    // a later codex-only record of the same text was still deleted (measured:
    // preview+wrapper+later codex record ⇒ 1 bubble, the r3 leg was green only
    // because its scaffold omitted the preview). The retraction names the
    // submission by ID, which BOTH copies carry, so it withdraws the claim
    // whichever one made it. No producer knows at write time any more: the only
    // one that could — the server preview — must not, because the command list
    // belongs to the wrapper (SLASH_COMMANDS, advertised through wrapper_meta),
    // and a second regex in the adapter is exactly the drift this comment block
    // has been warning about since round 3.
    // WITHDRAWN BEFORE THE COMMAND RUNS, not after: /compact takes 1–2 minutes
    // and a wrapper killed in that window would leave the claim standing
    // forever. Same predicate as the executor, so the two cannot disagree.
    if (!attachments.length && isWrapperSlashCommand(text)) {
      retractUserRecord(msg.msgId, 'served by the wrapper as a slash command');
      await starting(() => applySlashCommand(text, msg.msgId, under));
      return;
    }
    // SEND WHILE BUSY (P2): a turn is active ⇒ thread/queue/add (runs right
    // after the current turn — the same lane peer messages use) instead of
    // turn/start, which codex either STEERS into the running turn or, for
    // review/compact turns, rejects with ActiveTurnNotSteerable and the text
    // was lost. The user record above already renders the bubble; the
    // queued_input event renders a "queued" notice under it.
    if (meta.threadId && meta.activeTurnId) {
      const cid = msg.msgId || `queued-${process.pid}-${nextId++}`;
      // Register the identity BEFORE the RPC: the app-server answers the add
      // with a thread/queue/changed notification, and the refresh it triggers
      // can win the race with this call's own reply — an item whose msgId we
      // learn late renders with no bubble chip.
      noteQueued(cid, { kind: 'user', msgId: msg.msgId || '', ...(msg.origin ? { auto: String(msg.origin), text } : {}) });   // `auto`: VibeSpace's own, for a hold (autoRow)
      noteRecordedUserCid(cid);   // the generated `queued-…` id when the client sent no msgId
      try {
        await request('thread/queue/add', {
          threadId: meta.threadId,
          input: encodeUserInput(text, attachments),
          clientUserMessageId: cid,
        }, 30000);
      } catch (e) {
        // The bubble above is already written and STAYS (the user sent it, and
        // the task_failed the stdin loop raises is the report) — but the
        // app-server never took the submission, so the record must stop
        // claiming a twin that will never exist.
        retractUserRecord(msg.msgId || cid, 'thread/queue/add failed: ' + e.message);
        if (e.rpcCode !== undefined) queueMeta.delete(cid);   // it is in no queue: nothing waits for it
        throw e;
      } finally { queueAddOver(cid); }
      emitTaskEvent('queued_input', { msg_id: msg.msgId || '', turn_id: meta.activeTurnId });
      log('chat-input queued (turn active; runs after the current turn)');
      refreshQueue();
      return;
    }
    try {
      await startTurn(text, attachments, msg.msgId, as);
    } catch (e) {
      retractUserRecord(msg.msgId, 'turn/start failed: ' + e.message);
      throw e;
    }
    return;
  }
  if (msg.type === 'interrupt') {
    stopPressed();   // B-437e unit 3b: what waits for a take-back does not begin
    if (meta.threadId) do {
      // STOP MEANS STOP — on every harness (owner decision 2026-09-07; the ACP
      // wrapper, whose queue is its own, always did this). The app-server
      // DRAINS its queue when the turn ends, so clearing it AFTER the interrupt
      // would lose the race: delete first, interrupt second. Both halves are
      // single-flight (a second Stop frame rides them); the sweep's own throw
      // may never eat the interrupt — Stop is a safety control, so the failure
      // is logged VERBATIM and the turn is interrupted anyway.
      // r14953 (item 2), the jumpStops line below: A PERSON's STOP that names a turn a jump marked takes that turn's end as the PERSON's —
      // the jump's mark leaves before the interrupt, so its end is drawn «Interrupted» (src/codex-message-manager.js draws none for a
      // jump-marked end). Where the sweep handed the jump's row back (jumpLeft → actOff), its notice and its «did not run» line stay, both
      // true. A row it could not take back keeps its act: a turn that ends while the act stands is the jump's by the act itself
      // (jumpMeantEnded). (Said here, above the sweep: two suites hold the interrupt within 600 characters of it.)
      stopsOut.add(msg);   // B-a134: over a link that goes meanwhile all of this is done again (stopAgain)
      if (linkRead || linkLast) await linkOver(msg, FOR_STOP);
      msg.cuts = linkCuts; sweepMeant = msg.meant || null;
      try { await clearQueueForStop(); } catch (e) { log(`interrupt: the queue sweep threw: ${e.message} — interrupting anyway`); }
      // The turn to interrupt is the one running AFTER the sweep (an item the
      // app-server drained mid-sweep opened its own turn, and Stop means that
      // one stops too), captured ONCE for the coalescing key and the RPC.
      const runs = msg.cuts === linkCuts ? meta.activeTurnId || '' : null, stopTurnId = msg.stops = runs && msg.meant && runs !== msg.meant ? '' : runs;
      if (stopTurnId) jumpStops.delete(stopTurnId);
      if (sweepSaw && !msg.meant) msg.meant = stopTurnId;
      if (stopTurnId) await interruptTurn(stopTurnId);
      // Re-read once more: the interrupt itself is a queue-mutating event on
      // the server side, and an unreadable/undeletable item must still be shown.
      refreshQueue();
      if (queueResyncOwed) resyncQueue();   // …one owed since the link went
    } while (await stopAgain(msg, msg.cuts, msg.stops));
    return;
  }
  if (msg.type === 'queue-op') {
    await handleQueueOp(msg);
    return;
  }
  if (msg.type === 'queue-resync') {
    resyncQueue();
    return;
  }
  if (msg.type === 'rewind-thread') return takeRevertFrame(msg);   // B-437e unit 3a: { requestId, beforeTurnId }
  if (msg.type === 'permission-response') {
    await respondToServerRequest(msg);
    return;
  }
  if (msg.type === 'peer-message') {
    // Live agent-to-agent delivery (peerDelivery 'rpc-queue'): we OWN the
    // app-server connection, so idle ⇒ turn/start (billed turn + reply —
    // claude-inbox parity); busy ⇒ thread/queue/add, which the app-server
    // runs right after the current turn (upstream-test-pinned). The user
    // message is recorded HERE (item notifications never carry userMessage,
    // so nothing double-renders). Failure is reported, never swallowed —
    // the server stashes the text for next-turn injection on ok:false.
    // The record carries the out-of-band marker `webui_peer: {name, body}`
    // (the delivery site's fromName / cardText): the normalizer maps it to a
    // LABELLED peer card instead of an anonymous "You" bubble — we are the
    // party holding the sender's identity, so we write it into our own
    // record (claude parity: its CLI stamps origin.kind='peer'). The marker
    // is metadata only — the text the model receives is untouched, so this
    // copy stays byte-identical to codex's rollout copy of the same user
    // message and the two dedup on rebuild (recordKey + mergeCodexRecords
    // both strip webui_peer). Absent name ⇒ the normalizer falls back to
    // parsing the server frame, exactly as a rollout-only rebuild does.
    //
    // BUSY + kind 'notification' ⇒ turn/STEER (owner decision 2026-09-07,
    // after a codex session accumulated 20 "[VibeSpace Background Work] …"
    // items as 20 SEPARATE queued submissions = 20 billed turns after the
    // one it was running). "按照TUI实现吧": the steer carries ONLY this
    // notification (steerInput's doc cites the two upstream sources), the
    // queue is neither read nor written, and consecutive notifications merge
    // in codex's own pending-input drain. HUMAN peer messages keep queueing:
    // a person's message is its own turn, and folding it into someone else's
    // running turn would change the task mid-answer.
    const text = String(msg.text || '');
    if (!text.trim()) return;
    const fromName = msg.fromName ? String(msg.fromName) : null;
    const cardText = typeof msg.cardText === 'string' && msg.cardText.trim() ? msg.cardText : null;
    // The delivery ladder types the frame; anything else (an older server, a
    // direct caller) is a peer — the conservative lane.
    const peerKind = msg.kind === 'notification' ? 'notification' : 'peer';
    // A GROUP message's facts (lane group-report-card: a group wake's card is "<sender> → <group>") — carried into the
    // marker as data only (the normalizer sanitizes them: src/group-card.js groupOf); an older server sends none
    // a CHANNEL notice's conversation (B-c127) — data only, sanitized by the normalizer (src/channel-ref.js refOf)
    const peerChannel = msg.channel && typeof msg.channel === 'object' ? { adapterId: msg.channel.adapterId == null ? null : String(msg.channel.adapterId), convId: String(msg.channel.convId || ''), name: String(msg.channel.name || ''), account: msg.channel.account == null ? null : String(msg.channel.account), vendor: msg.channel.vendor == null ? null : String(msg.channel.vendor) } : null;
    const peerGroup = msg.group && typeof msg.group === 'object' ? { id: String(msg.group.id || ''), name: String(msg.group.name || ''), at: Number(msg.group.at) || 0, from: msg.group.from ? String(msg.group.from) : null, self: msg.group.self === true, via: msg.group.via === 'wake' ? 'wake' : 'report' } : null;
    // afterCommit: on the IDLE path `turn/start` has ALREADY persisted the
    // app-server's own copy of this message by the time we get here, so this
    // record is the LATE one of the pair and must yield to that copy on a
    // rebuild instead of doubling the card. On the queued path nothing is
    // committed yet (the copy appears when the queue drains), so ours is first
    // and claims the content as usual.
    // `queueCid` (round 3): on the QUEUED path the submission already has an
    // app-server clientUserMessageId, so the record carries it as the same
    // SECOND-CLASS identity an inherited bubble uses — `webui_queue_id` joins
    // the strip row and does NOT suppress the peer card (a `webui_msg_id`
    // would turn it into an anonymous "You" bubble). Two consequences, both
    // the round-2 rule applied to this producer: a Stop/remove that drops the
    // item can RETRACT this record by name, and two peer messages with the
    // SAME text inside one turn stop colliding on the content key (the
    // round-1 major, still open for the one producer that minted no id).
    const recordPeerMessage = (afterCommit, queueCid, sent = text) => record('response_item', {
      type: 'message', role: 'user', content: [{ type: 'input_text', text: sent }],   // B-60a0 U4: what the model received (a jump's head line + its words)
      webui_peer: { name: fromName, body: cardText || (sent !== text ? text : null), kind: peerKind, ...(peerChannel ? { channel: peerChannel } : {}), ...(peerGroup ? { group: peerGroup } : {}) }, // kind = the PATH the words took (S3 verify F3): a peer is never drawn as a VibeSpace notice, whatever it is called or says; group = a group wake's sender → group (lane group-report-card)
      ...(queueCid ? { webui_queue_id: queueCid } : {}),
      ...(afterCommit ? { webui_after_commit: true } : {}),
    });
    let fell = {}, refused = false, cameUnder = null;   // what the answer says of a steer that was refused, or of a jump that waits like any other; `cameUnder`: what stood as that jump came (its place in the line is taken only once it is known to wait)
    if (msg.jump != null) {   // B-60a0 U4: a message that jumps the queue (U2's contract) — never the plain peer road
      const c = { text, fromName, cardText, peerKind, record: recordPeerMessage, answered: false, as: standing(under) };
      const take = () => takeJumpFrame(msg, c, metHold).catch((e) => {
        log('jump: delivery failed: ' + e.message);
        if (!c.answered) emitTaskEvent('peer_message_result', { ok: false, reason: e.message, text, fromName, kind: peerKind, mode: 'undelivered', maybe: mayRun(e) });   // r14080 M1: never for a frame whose answer went — its act ends by its own road
      });
      const turn = jumpTurnstile.then(take, take);   // r14080 (i): ONE jump frame at a time, to its end
      jumpTurnstile = turn;
      await turn;
      if (!c.waits) return;
      fell = c.waits; cameUnder = c.as;
    }
    try {
      jumpDeadCheck();   // r14198 F3: no process holds the conversation — the peer frame's words go back (the catch below)
      // A steer that is REFUSED is a designed path (the turn ended between
      // our check and the RPC; a review/compact turn is not steerable), and
      // it must not lose the message: fall through to the queue/turn lane and
      // SAY SO in the result, so the delivery journal shows what happened.
      // B-b79a: it waits as a person's message does. Once it is listed its sender is told «queued», under the id its record bears; taken out, or given back by a Stop, that is said by a second word
      const row = rowOf(msg, { text, files: [], under: cameUnder ? cameUnder.permission : under, peer: { fromName, kind: peerKind, listed: (r) => { r.cid = newPeerCid(); recordPeerMessage(false, r.cid); emitTaskEvent('peer_message_result', { ok: true, mode: 'queued', ...fell }); } } });
      let as = null;
      const came = readIn(() => { as = row.as = cameUnder || standing(under); });
      // …but a notification goes INTO the turn that runs, past all that waits for a turn of its own: where that turn may do no more than its own mode lets it
      msg.steers = peerKind === 'notification' ? () => !refused && !!as && !!meta.activeTurnId && !linkRead && !revertOut && noWider(turnPolicy || widestTold(), as.permission) : null;
      let room = !(msg.steers && msg.steers());   // is the line asked for room? one that goes into the turn at once asks for none, until it is refused there
      const asksRoom = () => { if (heldFull()) throw new Error(`${HELD_MAX} messages wait already`); };
      if (room) asksRoom();
      if ((linkRead || linkLast) && !(msg.steers && msg.steers()) && !(await heldByTakeBack(row, msg))) return;   // B-a134
      if (!as) await came;
      for (;;) {
        if (msg.steers && msg.steers()) {
          const waited = heldRows.includes(row), stop = stopGate;
          const notifCid = row.cid || `notif-${process.pid}-${nextId++}`;
          const out = { text, fromName, peerKind, wait: 'an answer to turn/steer', maybe: true, card: () => {
            noteRecordedUserCid(notifCid);
            recordPeerMessage(false, notifCid);   // steered: the commit twin lands at the next turn boundary — ours is first
          } };
          if (waited) { itBegins(row); row.into = true; } else heldPeers.add(out);   // one that did not wait stands nowhere else while it is on its way
          const st = await steerInput(encodeUserInput(text, []), notifCid);
          row.into = false;
          const here = waited ? heldRows.includes(row) : heldPeers.delete(out);   // …else its words went back already
          if (st.unsure) {   // MONEY: it never begins by itself after that; it has its card, and the hub gives its words on as what may be a repeat
            if (here && !row.cid) out.card();
            if (here) peerBack(row, 'no answer to turn/steer: whether it went in is not known', true);
            if (rowLeaves(row)) goalGoesOn();
            return;
          }
          if (waited && st.ok) { rowLeaves(row); goalGoesOn(); }
          if (row.cid && st.ok) { log('a notification that waited went into the turn that runs'); return; }   // one that was listed: its sender was told so, and its card stands
          if (st.ok) {
            // the app-server knows this submission by `notifCid`, and its
            // item/completed twin arrives at the next turn boundary: record the
            // id FIRST so that twin adds nothing, and carry it on the card the
            // way the queued path does (join + retract by name).
            out.card();
            emitTaskEvent('peer_message_result', { ok: true, mode: 'steered' });
            log('notification STEERED into the running turn (it carries only itself; the queue is untouched)');
            return;
          }
          refused = true; fell = { steerFailed: st.reason, ...(st.detail ? { steerDetail: st.detail } : {}) };
          log(`notification steer refused (${st.reason}${st.detail ? ': ' + st.detail : ''}) — falling back to the queue lane`);
          if (waited) row.begins = false;
          if (stop !== stopGate) { if (here) { retractUserRecord(row.cid, 'given back by Stop before it ran'); peerBack(row, 'stopped while it waited for ' + out.wait); rowLeaves(row); } return; }   // a Stop came meanwhile and left it to that steer: no turn begins behind it. Its words first, then the list without it: the hub takes a row that left the list for one that ran
          if (waited) sayRow(row);
          continue;
        }
        if (!mayAct(msg, as)) { if (!room) { asksRoom(); room = true; } if (!(await itsTurn(msg, row, as))) return; continue; }
        if (!msg.apart) break;
        if (await ownStart(msg, row, row.cid, as)) return;
      }
      if (meta.activeTurnId) {
        const cid = `peer-${process.pid}-${nextId++}`;
        // `text` rides the entry so a REMOVE can hand the message back to the
        // delivery ladder instead of losing something we already reported
        // delivered (the ACP wrapper's Stop-drop rule, same reason).
        noteQueued(cid, { kind: 'peer', msgId: '', from: fromName, text, via: peerKind }); // via = the frame's kind, echoed if a Stop/remove hands it back (S3 verify F3)
        noteRecordedUserCid(cid);   // recordPeerMessage() below IS this submission's bubble
        try { await request('thread/queue/add', {
          threadId: meta.threadId,
          input: encodeUserInput(text, []),
          clientUserMessageId: cid,
        }, 30000);
          recordPeerMessage(false, cid);   // queued: codex commits its copy when the queue drains — ours is first
        } catch (e) { if (e.rpcCode !== undefined) queueMeta.delete(cid); throw e; } finally { queueAddOver(cid); }
        emitTaskEvent('peer_message_result', { ok: true, mode: 'queued', ...fell });
        log('peer message queued (turn active; runs after the current turn)');
      } else {
        recordPeerMessage(true, await startPeerTurn(text, as));    // idle: turn/start already persisted codex's copy — ours is the late twin
        emitTaskEvent('peer_message_result', { ok: true, mode: 'turn', ...fell });
      }
    } catch (e) {
      // fromName rides the failure echo so the server's re-stash keeps the
      // label the drain-site card will show — and `kind`, the PATH, so the
      // re-stashed entry drains as what it was (S3 verify F3)
      if (msg.row && msg.row.cid && !mayRun(e)) retractUserRecord(msg.row.cid, 'turn/start failed: ' + e.message);   // (one that may run keeps its card)
      emitTaskEvent('peer_message_result', { ok: false, reason: e.message, text, fromName, kind: peerKind, mode: msg.row && msg.row.cid ? undefined : 'undelivered', maybe: mayRun(e) });   // (one that never waited has had no other answer: this is it, by its mode)
      if (msg.row && rowLeaves(msg.row)) goalGoesOn();
      log('peer-message delivery failed: ' + e.message);
    }
    return;
  }
  if (msg.type === 'codex-read-limits') {
    await readAccountLimits(true);
    return;
  }
  if (msg.type === 'codex-reset-credit-go') {
    // the server's verdict on the read this wrapper took before a consume (verify r8 T0); a key nobody waits on is ignored
    const k = typeof msg.idempotencyKey === 'string' ? msg.idempotencyKey : '';
    const w = resetCreditGoWaiters.get(k);
    if (w) w({ go: msg.go === true, why: typeof msg.why === 'string' ? msg.why : null });
    else log(`codex-reset-credit-go for a key this wrapper is not waiting on (${k.slice(0, 8)}…) — ignored`);
    return;
  }
  if (msg.type === 'read-permission-rules') {
    // READ-ONLY (owner ruling 10 — 只读). `config/read` is a pure read; the
    // WRITE twins (`config/value/write`, `config/batchWrite`) are deliberately
    // never sent from here and never will be: their optimistic-concurrency
    // `expectedVersion` turns one careless write into data loss
    // (design-harness-features §4.5).
    const requestId = typeof msg.requestId === 'string' ? msg.requestId : '';
    try {
      const cwd = meta.cwd || baseCwd || '';
      const r = await request('config/read', { cwd: cwd || null, includeLayers: true }, 20000);
      const cfg = (r && typeof r.config === 'object' && r.config) ? r.config : {};
      const origins = (r && typeof r.origins === 'object' && r.origins) ? r.origins : {};
      // Only the permission-bearing keys travel — never the whole config (it
      // carries the user's model/provider/plugin/marketplace world) and never
      // the whole projects table (378 origin keys on a real store, hundreds of
      // them OTHER people's project paths: an agent-visible journal is the
      // wrong place for that).
      const outConfig = {}, outOrigins = {};
      const permKeys = new Set(PERMISSION_CONFIG_KEYS);
      for (const k of PERMISSION_CONFIG_KEYS) {
        if (!(k in cfg)) continue;
        outConfig[k] = cfg[k];
        if (origins[k]) outOrigins[k] = origins[k];
      }
      // codex keys `origins` by LEAF PATH for a TABLE-valued key (measured on
      // 0.153.4: `sandbox_workspace_write` itself is NEVER in `origins`, its
      // members are — and a `-c sandbox_workspace_write.network_access=true`
      // session flag shows up as `sessionFlags` on the LEAF). Forward the
      // leaves of the keys we already forward: without them the reader cannot
      // tell "this session's own flag set it" from "no layer set it", which is
      // the entire question this view exists to answer. The head test keeps
      // `projects.*` (and every non-permission key) out exactly as before.
      for (const ok of Object.keys(origins)) {
        const dot = ok.indexOf('.');
        if (dot === -1) continue;                       // top level: handled above
        const head = ok.slice(0, dot);
        if (!permKeys.has(head) || !(head in outConfig)) continue;
        outOrigins[ok] = origins[ok];
      }
      if (cwd && cfg.projects && typeof cfg.projects === 'object' && cfg.projects[cwd] && typeof cfg.projects[cwd] === 'object') {
        const tl = cfg.projects[cwd].trust_level;
        if (tl !== undefined && tl !== null) {
          outConfig.projects = { [cwd]: { trust_level: tl } };
          const ok2 = `projects.${cwd}.trust_level`;
          if (origins[ok2]) outOrigins[ok2] = origins[ok2];
        }
      }
      // layers WITHOUT their `config` blobs: we want each layer's identity
      // (its source variant + file + version), not a second copy of the config.
      const layers = (Array.isArray(r && r.layers) ? r.layers : []).map((l) => ({
        name: l && l.name, version: l && l.version ? String(l.version) : '', disabledReason: (l && l.disabledReason) || null,
      }));
      let payload = { ok: true, requestId, cwd, source: 'config/read', config: outConfig, origins: outOrigins, layers, truncated: false };
      let bytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');
      if (bytes > PERMISSION_RULES_MAX_BYTES) {
        // Dropping `origins` throws away the PROVENANCE this whole answer
        // exists to carry — so SAY it (`originsDropped`), never let the reader
        // conclude "no layer set this" from a map we deleted. The reader files
        // those rules under an explicit unknown-source layer.
        payload = { ...payload, origins: {}, originsDropped: true, truncated: true };
        bytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');
      }
      if (bytes > PERMISSION_RULES_MAX_BYTES) {
        // A cap is a CAP. MEASURED against a real 0.153.4 with 700
        // `writable_roots`: 186780 bytes full, and still 33719 AFTER the
        // origin map is dropped — the old ladder emitted it anyway, which made
        // the limit decorative and put an oversized line into the very
        // agent-visible journal the cap exists to protect.
        emitTaskEvent('permission_rules', {
          ok: false, requestId, reason: 'read-failed',
          detail: `this session's permission config is ${bytes} bytes, over the ${PERMISSION_RULES_MAX_BYTES}-byte answer cap`,
        });
        return;
      }
      emitTaskEvent('permission_rules', payload);
    } catch (e) {
      emitTaskEvent('permission_rules', { ok: false, requestId, reason: 'read-failed', detail: String((e && e.message) || e) });
    }
    return;
  }
  if (msg.type === 'codex-reset-credit') {
    // Consume a stored rate-limit reset credit (owner ask: let the user choose
    // reset vs switching accounts). Outcomes seen in the binary enum:
    // reset | nothingToReset | alreadyRedeemed (+ cooldown_active state);
    // 0.159.3 adds noCredit.
    // THE IDEMPOTENCY KEY (lane-codex-0159): codex-cli >= 0.159 REFUSES a consume
    // without one ("Invalid request: missing field `idempotencyKey`"; 0.153.4 took
    // `{}`) and dedupes by it — "reuse the same value when retrying that attempt".
    // The SERVER mints one per press and hands it down; a server older than the
    // key sends none and this wrapper mints its own. ONE retry, only when the
    // consume got NO answer (a timeout: it may have landed) and with the SAME
    // key, so the vendor spends at most one credit for the press (a landed first
    // try answers the retry `alreadyRedeemed` = this key's reset completed).
    const idempotencyKey = (typeof msg.idempotencyKey === 'string' && msg.idempotencyKey.trim())
      ? msg.idempotencyKey.trim().slice(0, 200)
      : require('crypto').randomUUID();
    // THE READ BEFORE THE CONSUME (lane reset-path verify r8 T0, the owner's yes): a person's press asks for ONE
    // account/rateLimits/read first; its answer is pushed with the press's key and the server judges it (the same table
    // as the helper's read-first — the window the dialog showed, the earlier attempts, the count) and answers
    // `codex-reset-credit-go`. go:false ⇒ nothing is sent, said back as `skipped`; no verdict within the wait ⇒ the same
    // (a press nobody judged never spends). A read that FAILS is pushed as its error, and the server is asked the same way when
    // the verb says it answers that (`answers`, r15989): this wrapper cannot know how long the verb lay unread in its input, and
    // the server may have closed the press meanwhile. A server that does not say so (an older one) is not waited for: the
    // consume goes out on the count the dialog showed. All of it within a minute of the verb (RESET_CREDIT_LATE_MS, r15968).
    if (msg.readFirst === true) {
      const tookAt = Date.now(), tookTick = performance.now();
      let rl0 = null, rc0 = null, readErr = null;
      try {
        const r0 = await request('account/rateLimits/read', {}, 20000);
        rl0 = r0?.rateLimits || r0?.rate_limits || null;
        rc0 = r0?.rateLimitResetCredits || r0?.rate_limit_reset_credits || null;
        if (!rl0) readErr = 'no rateLimits in the read before the consume';
      } catch (e0) { readErr = String((e0 && e0.message) || e0); }
      const asks = !readErr || msg.answers === true;
      if (readErr) emitTaskEvent('rate_limits_updated', { error: readErr, onDemand: true, beforeReset: true, idempotencyKey, ...(asks ? { asks: true } : {}) });
      else {
        meta.rateLimits = rl0; meta.rateLimitsFetchedAt = Date.now(); if (rc0) meta.rateLimitResetCredits = rc0; scheduleMeta();
        emitTaskEvent('rate_limits_updated', { rateLimits: rl0, resetCredits: rc0, onDemand: true, beforeReset: true, idempotencyKey });
      }
      if (asks) {
        const verdict = await new Promise((resolve) => {
          const timer = setTimeout(() => { resetCreditGoWaiters.delete(idempotencyKey); resolve({ go: false, why: 'no-verdict' }); }, RESET_CREDIT_GO_TIMEOUT_MS);
          resetCreditGoWaiters.set(idempotencyKey, (v) => { clearTimeout(timer); resetCreditGoWaiters.delete(idempotencyKey); resolve(v); });
        });
        if (!verdict.go) {
          log(`reset credit NOT consumed: the server's verdict on the read before it was ${verdict.why || 'no'} (key ${idempotencyKey.slice(0, 8)}…)`);
          emitTaskEvent('reset_credit_result', { skipped: true, why: verdict.why || 'skipped', idempotencyKey, attempts: 0, sent: false, ...(verdict.why === 'no-verdict' ? { error: `no verdict on the read before the consume within ${RESET_CREDIT_GO_TIMEOUT_MS}ms — nothing sent` } : {}) });
          return;
        }
      }
      // THE LAST LOOK BEFORE THE CONSUME (r15968): nothing below waits, so the request leaves within the minute or not at all
      const lateMs = Math.round(Math.max(Date.now() - tookAt, performance.now() - tookTick));
      if (lateMs > RESET_CREDIT_LATE_MS) {
        log(`reset credit NOT consumed: ${lateMs} ms after the verb was taken up (key ${idempotencyKey.slice(0, 8)}…) — the server may have given it up`);
        emitTaskEvent('reset_credit_result', { skipped: true, why: 'read-late', idempotencyKey, attempts: 0, sent: false, error: `the read before the consume ended ${lateMs}ms after the verb was taken up (the bound is ${RESET_CREDIT_LATE_MS}ms) — nothing sent` });
        return;
      }
    }
    let attempts = 0;
    try {
      let r = null;
      for (;;) {
        attempts += 1;
        // THE REQUEST WENT OUT (lane reset-path): request() writes the consume to the app-server's
        // stdin synchronously, so `sent` is said the moment it left — the server arms its
        // ten-minute floor and charges the spend on THIS, never on its own write of the verb
        const consumed = request('account/rateLimitResetCredit/consume', { idempotencyKey }, RESET_CREDIT_CONSUME_TIMEOUT_MS);
        emitTaskEvent('reset_credit_sent', { idempotencyKey, attempt: attempts });
        try { r = await consumed; break; }
        catch (e) { if (attempts < 2 && /timed out after/.test(String((e && e.message) || e))) continue; throw e; }
      }
      // THE POST-RESET READING GOES OUT FIRST (reset credits r3): the server
      // decides the pool on the account's cache, and until this re-read lands
      // that cache still carries the wall's spent mark — answering `reset`
      // first let a pool eval in the gap move every conversation off the
      // account the credit had just re-opened. The answer follows the reading
      // whatever the reading did (a failed re-read must not lose the answer).
      // A FAILED re-read is SAID (r4): `{error, onDemand}` — the on-demand
      // read's own failure shape — so the server can tell "failed" from "late"
      // (it keeps the account on the vendor's `reset` and asks again).
      try {
        const r2 = await request('account/rateLimits/read', {}, 20000);
        const rl2 = r2?.rateLimits || r2?.rate_limits || null;
        // …and it NAMES ITSELF (verify r5): `afterReset` + the press's key — the server keeps this reading on the attempt
        // and judges an answer it cannot read by it, never by the cache file (a passive push mid-flight, a carried count)
        if (rl2) { meta.rateLimits = rl2; meta.rateLimitsFetchedAt = Date.now(); scheduleMeta(); emitTaskEvent('rate_limits_updated', { rateLimits: rl2, resetCredits: r2?.rateLimitResetCredits || null, afterReset: true, idempotencyKey }); }
        else emitTaskEvent('rate_limits_updated', { error: 'no rateLimits in the post-reset read', onDemand: true, afterReset: true });
      } catch (e2) { emitTaskEvent('rate_limits_updated', { error: String((e2 && e2.message) || e2), onDemand: true, afterReset: true }); }
      emitTaskEvent('reset_credit_result', { result: r || null, outcome: r?.outcome || null, idempotencyKey, attempts });
    } catch (e) { emitTaskEvent('reset_credit_result', { error: String(e.message || e), idempotencyKey, attempts }); }
    return;
  }
  if (msg.type === 'review-start') {
    if (!meta.threadId) throw new Error('No threadId available for review/start');
    const target = msg.target;
    if (!target || typeof target !== 'object') throw new Error('Missing review target');
    const delivery = msg.delivery || undefined;
    // B-437e unit 3b: asked for at the page's own door, it is a command that is out as a typed /review is (nextTurnDue); a detached one runs in a thread of its own
    // …unless one that still counts is out (its message has the turn to come); one that never ran is over, and is not taken for this one
    const typed = commandOut.get('review'), door = delivery === 'detached' || (typed && !typed.counted && Date.now() < typed.until) ? null : { msgId: '', until: Date.now() + 600000 };
    if (door) commandOut.set('review', door);
    let response;
    try {
      response = await starting((out) => pickFirst(under, out, () => request('review/start', {
        threadId: meta.threadId,
        target,
        delivery,
      }, 120000)));
    } catch (e) { if (e.why) { commandOut.delete('review'); notDone(msg, e.why); return false; } if (door && commandOut.get('review') === door) commandOut.delete('review'); throw e; }
    emitTaskEvent('review_started', {
      review_thread_id: response?.reviewThreadId || meta.threadId,
      delivery: delivery || 'inline',
      target,
    });
    return;
  }
  if (msg.type === 'set-goal') {
    if (HOLD && !msg.webui_origin) { if (msg.goal) personWrites(); HOLD.drop(); holdGoalDue = false; holdPause = null; }   // on hold: the person's newer word about the goal stands; one they set ends the hold
    if (msg.goal && meta.threadId) {
      try {
        // status:'active' is REQUIRED to (re)start the goal loop. thread/goal/set
        // without status is a partial update that KEEPS the current status — a
        // goal parked in usageLimited/paused/blocked stays parked, and the
        // app-server's continue_if_idle only fires for Active goals (so the
        // "Continue Goal" button silently did nothing on a usageLimited goal).
        await starting((out) => pickFirst(under, out, () => request('thread/goal/set', { threadId: meta.threadId, objective: msg.goal, status: 'active' }, 30000, (e, now) => { if (!e) goalIs({ goal: now?.goal?.objective || msg.goal, goalStatus: now?.goal?.status || 'active' }); })));   // B-437e unit 3a: an idle thread's goal begins a turn at once
        log('Goal set via thread/goal/set: ' + msg.goal.substring(0, 80));
      } catch (e) {
        log('thread/goal/set failed: ' + e.message);
        goalStays(e.why || (e.stopped ? 'stop' : e.rpcCode === undefined ? 'unanswered' : 'refused'), e);
      }
    } else if (!msg.goal && meta.threadId) {
      try {
        await request('thread/goal/clear', { threadId: meta.threadId }, 30000, (e) => { if (!e) goalIs({ goal: null }); });
        log('Goal cleared via thread/goal/clear');
      } catch (e) { log('thread/goal/clear failed: ' + e.message); goalStays(e.rpcCode === undefined ? 'unanswered' : 'refused', e); }
    } else {
      goalIs({ goal: msg.goal || null });
    }
    scheduleMeta();
    return;
  }
  if (msg.type === 'set-effort') {
    // Applied on the NEXT turn — effort is a per-turn param and the RUNNING
    // turn keeps the one it started with (that is what the popup shows for its
    // messages).
    effort = msg.effort || '';
    meta.effortOverride = effort;
    meta.effortNext = effort || threadEffort || '';
    const agreed = (it) => record('event_msg', {
      type: 'thread_settings_applied',
      thread_id: meta.threadId,
      wrapper: true,
      thread_settings: {
        model: meta.model || '',
        approval_policy: meta.approvalPolicy || '',
        cwd: meta.cwd || '',
        reasoning_effort: it || null,
        personality: personality || null,
      },
    });
    // …and tell the APP-SERVER, not just ourselves (2.369.62): only turn/start
    // carries our value, so before this a turn the app-server starts on its own
    // (queue drain, resume auto-continue, goal continuation) still ran at the
    // OLD effort while our UI claimed the new one. ThreadSettingsUpdateParams
    // .effort is documented "Override the reasoning effort for subsequent
    // turns" (0.153.4) — exactly this verb. Our belief moves only if it is
    // ACCEPTED; a refusal leaves the per-turn path (turn/start) as the fallback
    // it always was.
    if (meta.threadId && rowsWait()) owed = true;   // B-b79a: told once the rows that were typed before it are gone (tellOwed); each start of ours names it
    else if (meta.threadId) {
      const said = effortSaid = effort, named = nameEffort(said), level = effortAsked(said);
      try {
        await request('thread/settings/update', { threadId: meta.threadId, effort: effort || null }, 30000, (e) => { const how = howOver(e); named(how); level(how); if (effortSaid === said) effortSaid = null; if (!e) agreed(said); });
      } catch (e) {
        log('thread/settings/update (effort) refused, per-turn effort still applies: ' + e.message);
      } finally { if (effortSaid === said) effortSaid = null; }
    }
    // ONLY WHAT CODEX AGREED TO (r2 review). `thread_settings_applied` states
    // what the THREAD is set to; emitting it after a REFUSED
    // thread/settings/update wrote a record — in codex's own rollout spelling,
    // unmarked — describing a setting codex had just rejected, and a rebuilt
    // history kept it forever (our 5-key payload never dedups against codex's
    // 9-key one). So: applied ⇒ record it, marked `wrapper: true` the way the
    // synthesized turn_context is; refused (or no thread to command yet) ⇒ say
    // nothing about the thread. The PENDING pick still reaches every other
    // client and any mid-turn attach either way, through the wrapper's own
    // status record below (`effortNext`) — that one is a statement about US,
    // which is exactly what a refusal leaves true. (`agreed`, above, writes the
    // first one as the answer comes: another client's word behind it in the same
    // piece is written behind it too)
    recordWrapperMeta();
    scheduleMeta();
    log('Effort set for next turn: ' + (effort || '(default)'));
    return;
  }
  if (msg.type === 'set-model') {
    // Applied on the NEXT turn/start (model is a per-turn param). turn_context
    // in the rollout JSONL confirms the switch authoritatively.
    meta.model = msg.model || '';
    meta.modelPinned = !!msg.model;
    scheduleMeta();
    log('Model set for next turn: ' + (msg.model || '(default)'));
    return;
  }
  if (msg.type === 'set-response-style') {
    // LIVE style switch (codex `thread/settings/update`, 0.153.4 schema:
    // {threadId, personality} — "Override the personality for subsequent
    // turns"). Unlike claude's spawn-only --settings outputStyle this needs no
    // restart. An unknown value is REFUSED LOUDLY, never sent (the enum is
    // closed; a bad value would make the whole update fail server-side and the
    // user would see nothing).
    const want = typeof msg.style === 'string' ? msg.style.trim() : '';
    if (want && !PERSONALITY_VALUES.includes(want)) {
      emitTaskEvent('task_failed', { error: `Unknown response style "${want}" — codex accepts ${PERSONALITY_VALUES.join(' / ')} (or none of them, which keeps your config.toml setting).` });
      return;
    }
    if (!meta.threadId) throw new Error('No threadId available for thread/settings/update');
    // Clearing is a REAL update (`personality: null` = drop the thread
    // override) — that is the only way back to the config-file default on a
    // thread we already styled.
    const later = rowsWait();
    if (later) { owed = true; stylesPicked++; } else { styleAsked(want); stylesPicked++; }
    const pick = stylesPicked;   // is it still the last one, as its answer comes?
    personality = want;   // at once: what is typed right behind it carries it (`standing`)
    const over = (e) => {   // at the answer's own line: another client's word behind it is the newer one
      if (pick === stylesPicked) personality = e ? styleTaken : want;
      if (e) return;
      meta.personality = styleTaken = want;
    };
    if (later) over(null); else await request('thread/settings/update', { threadId: meta.threadId, personality: want || null }, 30000, (e) => { styleAnswered(want, !e); over(e); });
    scheduleMeta();
    emitTaskEvent('command_applied', { command: 'style', value: want || '(config default)' });
    log('Response style set live: ' + (want || '(config default)'));
    return;
  }
  if (msg.type === 'set-thread-name') {
    if (!meta.threadId) throw new Error('No threadId available for thread/name/set');
    const name = typeof msg.name === 'string' ? msg.name.trim() : '';
    const response = await request('thread/name/set', { threadId: meta.threadId, name }, 30000);
    updateMetaFromThread(response?.thread ? response : { thread: { id: meta.threadId, name } });   // r14879 (5): a reply with no thread keeps the person's new name
  }
}

function handleStdoutLine(line) {
  const msg = safeJsonParse(line);
  if (!msg) return;

  // keeper sentinel: codex REALLY ended on the host (vs a mere ssh drop)
  if (msg.type === '_remote_exit') {
    remoteExited = msg.code ?? 0;
    // B-3052 r3 (the third wrapper): the keeper/daemon waiter ADDS the signal
    // node gave it (`code` stays `code ?? 0`); a sentinel without it (an older
    // writer on the host) records null — never invented, never the transport's.
    remoteExitSignal = (typeof msg.signal === 'string' && msg.signal) || null;
    log(`remote session ended (code ${remoteExited} signal ${remoteExitSignal}${msg.crashed ? ', crashed' : ''}${msg.missing ? ', missing' : ''})`);
    endResumeLoad('exit', { code: remoteExited, signal: remoteExitSignal });   // r12881: it ended while a resume loaded — said once
    finalizeExit(remoteExited, remoteExitSignal);
    return;
  }
  // B-0bd4 U2 (主开发 r7574 (b)): THE KEEPER's MAY-RUN MARK (chat-wrapper.js's twin; read that essay) — codex's process on the host may
  // still live: not an exit. The state is recorded (`_remote_state` 'may-run', the pid and why) and kept in the final meta; the
  // wrapper ends with no exit code of codex (unknown), never attaching again
  if (msg.type === '_remote_mayrun') {
    remoteMayRun = { pid: Number.isSafeInteger(msg.pid) && msg.pid > 0 ? msg.pid : null, why: msg.why === 'unread' ? 'unread' : 'no-birth' };
    log(`remote session may still run on the host (pid ${remoteMayRun.pid}, ${remoteMayRun.why}) — not ended; not attached again`);
    meta.remote = { state: 'may-run', pid: remoteMayRun.pid, why: remoteMayRun.why, at: Date.now() };
    record('event_msg', { type: '_remote_state', state: 'may-run', pid: remoteMayRun.pid, why: remoteMayRun.why });
    endResumeLoad('exit', { code: null, signal: null, mayRun: true });   // r12881: this wrapper ends while a resume loaded — said once (the may-run state says the rest)
    finalizeExit(null, null);
    return;
  }

  if (Object.prototype.hasOwnProperty.call(msg, 'id') && !msg.method) {
    const pending = pendingRequests.get(msg.id);
    if (!pending) return;
    pendingRequests.delete(msg.id);
    if (pending.method === 'thread/resume' && !msg.error) beginDue(RESUME_DUE_MS);   // B-437e unit 3b: a thread taken up again (a kill's new process too) begins what waits, or its goal, at once
    if (msg.error) pending.reject(Object.assign(new Error(msg.error.message || `JSON-RPC ${msg.id} failed`), { rpcCode: msg.error.code }));   // B-60a0 U4 (r14144 K1): the error's own code kept beside its words
    else { if (THREAD_ASKS.has(pending.method)) takeThreadAtReply(msg.result); pending.resolve(msg.result); }   // r14869: the thread taken at the reply's own line
    return;
  }

  if (Object.prototype.hasOwnProperty.call(msg, 'id') && msg.method) {
    handleServerRequest(msg);   // classify FIRST (auto / unsupported / ask) — 2.369.58
    return;
  }

  if (msg.method) {
    handleNotification(msg.method, msg.params || {});
  }
}

// Shared exit body (natural child exit locally, or the remote sentinel).
// B-3052 r3: the exit RECORD the server's "[session] exited" line reads —
// `childExitCode` + `childExitSignal` in the wrapper meta, the same shape as
// chat-wrapper.js/pty-wrapper.js (this wrapper wrote neither, so every codex
// exit read `wrapper=unfinalized`, the SIGKILL/crash fate). The exit status is
// unchanged: `process.exit(code ?? 0)`.
/** THE WRAPPER's ONE END ROAD FOR ITS CHILD before it exits by itself (r12897 B2): a LOCAL app-server is never left alive over a wrapper
 *  that ends — its stdin ended (the polite end), SIGTERM, its exit awaited (bounded), then SIGKILL and its exit awaited again; then
 *  `then()`. A paired machine's child is the TRANSPORT: the program there is its keeper's, and the next Resume's writer sweep ends a
 *  program still holding the thread's history open (src/harnesses/codex.js codexWriterSweep) — so `then()` at once. */
let childEnding = false;
function endChildThen(ended) {
  const then = () => { if (PIECES) PIECES.now(); ended(); };   // what the program said while it was being ended is held no longer (row B-f955)
  if (REMOTE_SID || !child || childExit || childEnding) { then(); return; }
  childEnding = true;
  let done = false; const finish = () => { if (done) return; done = true; then(); };
  child.once('exit', () => finish());
  try { child.stdin.end(); } catch { }
  try { child.kill('SIGTERM'); } catch { }
  setTimeout(() => { if (!childExit) { try { child.kill('SIGKILL'); } catch { } setTimeout(finish, 2000).unref?.(); } }, 5000).unref?.();
}

function finalizeExit(code, signal) {
  shuttingDown = true;
  meta.streaming = false;
  meta.activeTurnId = null;
  meta.childExitCode = code ?? null;
  meta.childExitSignal = signal || null;   // which signal ended the app-server (null = it exited by itself)
  if (revertOut && !revertOut.answered) revertOut.answer({ refused: !revertOut.sent ? 'stopped' : remoteMayRun ? 'unanswered' : 'ended' });   // B-437e unit 3b: the program ended with a take-back out — said in the last records, never left open
  heldBack(true);
  if (PIECES) PIECES.now();
  scheduleMeta();
  if (writeTimer) clearTimeout(writeTimer);
  if (metaTimer) clearTimeout(metaTimer);
  persistBuffer();
  persistMeta();
  log(`session ended code=${code} signal=${signal || null}`);
  process.exit(code ?? 0);
}

// WRAPPER SIGNAL RECORD (B-3052; this wrapper since r3 — the same handler as
// chat-wrapper.js, read that essay). A RECORD, not a rescue: synchronous only,
// the child is handed nothing (what it receives is what the default action
// handed it), the wrapper still dies with 128+signo. THE RECORD NEVER CREATES
// A FILE: the kill path unlinks <id>.json/<id>.buf in the tick it SIGTERMs the
// dtach master and this handler runs ms later (SIGHUP) — the meta is written
// only into a file that still exists ('r+'), a pending buffer only into an
// existing .buf or while the meta still exists.
// r4: a META is overwritten in ONE write at offset 0, padded with spaces to the
// old length (JSON.parse ignores trailing whitespace) and never truncated — a
// reader never sees the empty or half-written file an ftruncate-then-write
// left readable between two syscalls (measured torn on the FUSE workspace).
// A buffer (`pad` off) may legitimately shrink and keeps the truncating form.
function overwriteIfPresent(file, data, { pad = false } = {}) {
  let fd;
  try { fd = fs.openSync(file, 'r+'); } catch { return false; }
  try {
    let b = Buffer.from(data);
    if (pad) {
      const old = fs.fstatSync(fd).size;
      if (b.length < old) b = Buffer.concat([b, Buffer.alloc(old - b.length, 0x20)]);
    } else fs.ftruncateSync(fd, 0);
    fs.writeSync(fd, b, 0, b.length, 0);
  } finally { fd = closeWritten(fd, `${path.basename(file)} (rewritten in place)`, log); }   // B-15ac: a failed close SAID in this wrapper's log, the number forgotten
  return true;
}
const WRAPPER_SIGNO = { SIGHUP: 1, SIGINT: 2, SIGTERM: 15 };
function onWrapperSignal(sig) {
  try {
    const childDead = !child || !!childExit;
    if (metaTimer) { clearTimeout(metaTimer); metaTimer = null; }
    // THE RECORD FIRST (r4): the meta is written before the buffer flush and
    // before the log line — the server's teardown is racing this handler (the
    // dtach master's death EOFs its attach client and SIGHUPs us at once), and
    // on the FUSE workspace a log append alone is ~3.5 ms, an 800 KB buffer
    // flush up to ~200 ms. The record lands first, everything else after.
    meta.wrapperSignal = sig;
    meta.wrapperSignalAt = Date.now();
    if (childDead && childExit) {
      if (meta.childExitCode === undefined) meta.childExitCode = childExit.code;
      if (meta.childExitSignal === undefined) meta.childExitSignal = childExit.signal;
    }
    const recorded = overwriteIfPresent(metaFile, JSON.stringify(meta), { pad: true });
    if (recorded && PIECES) PIECES.now();   // (its files gone: the server tore the session down, and nothing is made anew)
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

// THE APP-SERVER's LINES (r12881 / 主开发 r12883): Buffer-based (byte-exact offsets + no multibyte splits), and JOINED ONCE at the
// line's end — the parts of a line still open are kept as a list, never re-concatenated at each chunk (a resume's reply of hundreds
// of MB was copied again at every 64 KB: quadratic), and each chunk is searched for its own newlines only. A line the runtime cannot
// decode (over its string limit) is NAMED to the person with its size and ends that try — never a silent hang.
// the decode bound: the runtime's string limit on a 64-bit build (V8's 2^29 − 24 characters; UTF-8 bytes ≥ characters) — the decode's
// own throw stays the last word; a suite lowers it to reach the road without 512 MB (builtins only here: no require of 'buffer')
const LINE_MAX_BYTES = Math.max(1024, Number(process.env.VIBESPACE_CODEX_LINE_MAX_BYTES) || (2 ** 29 - 24));
// ── THE LINE READER (r12881; r12958 (1)): BEGIN — one join a line; past the bound NOTHING is held (the open line's parts dropped as they
// come and only counted; at its newline it is named too large with its count, no join): the reader never holds more than the bound
// plus one chunk. test-codex-resume-wait reads this block by its two markers and feeds it hand-cut chunks in process.
let lineParts = [], lineLen = 0, lineOver = false;
function takeChildBytes(chunk) {
  let start = 0, idx;
  while ((idx = chunk.indexOf(10, start)) !== -1) {
    const piece = chunk.subarray(start, idx), len = lineLen + piece.length;
    start = idx + 1;
    if (lineOver || len > LINE_MAX_BYTES) { lineParts = []; lineLen = 0; lineOver = false; lineTooLarge(len); continue; }
    const whole = lineParts.length ? Buffer.concat([...lineParts, piece], len) : piece;
    lineParts = []; lineLen = 0;
    takeChildLine(whole);
  }
  if (start < chunk.length) {
    const rest = chunk.subarray(start);
    lineLen += rest.length;
    if (lineOver || lineLen > LINE_MAX_BYTES) { lineOver = true; lineParts = []; }   // past the bound: counted, never held
    else lineParts.push(rest);
  }
}
function takeChildLine(buf) {
  let line;
  try { line = buf.toString('utf8').trim(); } catch { line = null; }
  if (line === null) { lineTooLarge(buf.length); return; }
  if (!line) return;
  handleStdoutLine(line);
}
// ── THE LINE READER: END

/** THE LINK STANDS: said to the hub (its chip clears; a rewind may be written again, src/server/input-road.js linkDown) and kept in the meta. At the
 *  transport's first byte, and already when it says on stderr that its attach stands (src/agentd/attach-cli.js, the keeper): a program that is idle
 *  sends no byte. Only for the transport that runs: what a dead one still had in its pipe says nothing of the next → is it that one? The count of
 *  tries ends at a byte alone, so a link that attaches and drops again keeps its longer waits.
 *  WHILE IT DOES NOT STAND that is said at every try, and again each minute (`sayLinkDown`): one try can hang for long (behind the update of that
 *  machine's agent, a far shell that does not answer), and the hub goes by the age of the word. Said again, so that no single word decides: one that
 *  is said into a bridge that is gone nobody reads. Only once a transport of this wrapper has said that it attached: before that it cannot know that
 *  the link stands. And LINK_AGAIN_MAX times in one try, no more: a keeper of an older VibeSpace put back there says nothing, and then the age of the
 *  word has to decide again. */
const ATTACH_STANDS = /^\[(?:agentd-attach|keeper)\] attached\b/m;
const LINK_AGAIN_MS = 60000, LINK_AGAIN_MAX = 15;
let attachSaid = false, linkAgain = null, lastChildError = null;   // the last line a transport that does not stand said on stderr, handed on with the word (data/bin/chat-wrapper.js the same)
function linkStands(from) {
  if (from !== child || childExit) return false;
  linkHeard = true; unheard = []; lastChildError = null;
  if (meta.remote?.state !== 'connected') {
    meta.remote = { state: 'connected', at: Date.now() };
    scheduleMeta();
    record('event_msg', { type: '_remote_state', state: 'connected' });
  }
  return true;
}

function sayLinkDown(again = LINK_AGAIN_MAX) {
  meta.remote = { state: 'reconnecting', attempts: reconnectAttempts, at: Date.now(), lastError: lastChildError, holds: 1 };   // holds: what is sent meanwhile waits in outQueue till the way stands (src/server/input-road.js linkHolds)
  scheduleMeta();
  record('event_msg', { type: '_remote_state', state: 'reconnecting', attempts: reconnectAttempts, lastError: lastChildError, holds: 1 });
  clearTimeout(linkAgain);
  if (again > 0) linkAgain = setTimeout(() => { if (attachSaid && meta.remote?.state === 'reconnecting' && !shuttingDown) sayLinkDown(again - 1); }, LINK_AGAIN_MS);
}

/** A LINE GOES INTO A TRANSPORT THAT STANDS (row B-a134): each try is a process that takes what is written to it at once, long before the other machine is reached, and one that fails
 *  takes it along. So what is sent while the link is down waits in outQueue until the try says that it attached, and goes then, in order, into that one alone (data/bin/chat-wrapper.js
 *  holdFeed says the same of Claude's lines). The agent's attach client always says it (told by its name in the call). A transport that may not (a keeper of an older VibeSpace put back on
 *  the host) gets it as well: its first try at once; a later one at its first byte, while no transport here has ever said its word, or once it has lived in silence for SILENT_MS: ssh ends
 *  a dead link by itself before that (its alive word unanswered as often as this command's own options say), one word more is the margin. What such a try was given and ended without a word
 *  or a byte goes into the next one. A session that has ended over there is attached too, and its word says `exited=`: nothing is written to it, what waits comes back with that end.
 *  `linkRead`: the link was down and what was said meanwhile is not read yet; its gate opens once it is. A person's message waits for that as a whole
 *  (linkOver), not only its lines, so its bubble says so and a Stop gives it back. `unheard`: the lines given to a try that has said nothing yet */
const sshNumber = (name, usual) => { const a = args.find((x) => String(x).startsWith(name + '=')); return (a && Number(a.slice(name.length + 1))) || usual; };
const SILENT_MS = sshNumber('ServerAliveInterval', 15) * (sshNumber('ServerAliveCountMax', 4) + 2) * 1000;
const LINK_SPEAKS = args.some((a) => /vibespace-agentd-attach/.test(String(a)));
const ATTACHED_ENDED = /^\[(?:agentd-attach|keeper)\] attached\b.* exited=/m;
let linkTakes = true, linkRead = null, linkLast = null, linkSilent = null, linkHeard = false, unheard = [];
function linkShuts() { clearTimeout(linkSilent); if (linkTakes) { linkCuts++; if (deleting) cutRow = deleting; } linkTakes = false; if (!linkRead) linkRead = gate(); for (const f of stopsOut) if (!f.linkTurn) lineUp(f); }   // …a Stop at work gets its place late: what is typed from then on waits for it, and for what stood in the line by then
function linkOpens(from) {
  if (linkTakes || from !== child || childExit || remoteExited !== null || remoteMayRun) return;
  clearTimeout(linkSilent);
  linkTakes = true; linkSpokeAt = Date.now();
  flushWaiting();
  if (!readySettled || !meta.threadId) linkIsRead();   // it was never up before, or no conversation stands: nothing was missed
  else linkReadOn(from);
}
// JSON-RPC lines queued while the pipe was down
function flushWaiting() {
  if (!outQueue.length || !child.stdin.writable) return;
  log(`flushing ${outQueue.length} queued outbound line(s)`);
  for (const l of outQueue.splice(0, outQueue.length)) writeLine(l);
}

function startChild() {
  reconnectTimer = null;
  linkHeard = false;
  if (REMOTE_SID && (LINK_SPEAKS || attachSaid || reconnectAttempts > 0)) linkShuts();
  // Remote reconnect: substitute the consumed-bytes offset so the keeper
  // replays exactly what we missed (__VS_OFFSET__ rides inside the ssh
  // inner-command string).
  const spawnArgs = REMOTE_SID ? args.map((a) => a.split('__VS_OFFSET__').join(String(remoteOffset))) : args;
  try {
    child = spawn(cmd, spawnArgs, {
      // remote: baseCwd is the REMOTE path — spawning ssh there ENOENTs
      cwd: REMOTE_SID ? process.cwd() : baseCwd,
      env: process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (err) {
    log(`failed to spawn: ${err.message}`);
    if (REMOTE_SID && !shuttingDown) { scheduleReconnect(); return; }
    process.exit(1);
  }
  // 主开发 r7736: the transport's input has an error listener from its spawn — a write that meets a transport already gone is said by
  // the write's own callback (writeLine) and takes the reconnect road; with no listener that stream error ended the wrapper with 1
  child.stdin.on('error', () => { });
  const me = child;   // B-60a0 U4: this process — a jump's kill takes ITS exit, never a later one's
  if (!linkTakes && !LINK_SPEAKS) linkSilent = setTimeout(() => linkOpens(me), SILENT_MS);

  meta.childPid = child.pid;
  { const b = birthOf(child.pid); meta.childStart = b ? b.start : ''; meta.childBoot = b ? b.boot : ''; if (b && b.unread) meta.childBirth = 'unread'; else delete meta.childBirth; }   // its child's birth, with the pid
  childExit = null;
  scheduleMeta();
  log(`spawned ${cmd} ${spawnArgs.length !== args.length ? '(offset-substituted) ' : ''}pid=${child.pid}${REMOTE_SID ? ` offset=${remoteOffset} attempt=${reconnectAttempts}` : ''}`);

  // Buffer-based line splitting (both modes): remote offsets must be BYTE-exact
  // across reconnects, and a chunk boundary may split a multibyte char — only
  // complete lines are utf8-decoded (the chat-wrapper 2.124.0 lesson).
  child.stdout.on('data', (chunk) => {
    if (REMOTE_SID) {
      remoteOffset += chunk.length;
      if (linkStands(me)) reconnectAttempts = 0;
    }
    linkSpokeAt = Date.now();
    takeChildBytes(chunk);
    if (REMOTE_SID && !LINK_SPEAKS && !attachSaid) linkOpens(me);   // it answers, and no transport here says that it attached: read whole first, an end stands in it
  });

  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    const text = chunk.trim();
    if (REMOTE_SID && ATTACH_STANDS.test(chunk)) { attachSaid = true; lastChildError = null; linkStands(me); if (!ATTACHED_ENDED.test(chunk)) linkOpens(me); }
    { const last = REMOTE_SID && !linkHeard ? text.split('\n').pop() : ''; if (last && !ATTACH_STANDS.test(last)) lastChildError = last.slice(0, 200); }   // once it stands these are the program's own lines, no reason of a later drop
    if (text) log(`[stderr] ${text}`);
  });

  // (code, signal): node passes BOTH — a killed app-server is `code null` and
  // only the second argument says which signal (B-3052 r3).
  child.on('exit', (code, signal) => {
    childExit = { code: code ?? null, signal: signal || null };
    log(`Child exited with code ${code} signal ${signal || null}`);
    if (childEnding) return;   // r12897 B2: the wrapper's own end road (endChildThen) owns this exit and its code
    if (jumpRestart && jumpRestart.old === me) { jumpRestartExited(me); return; }   // B-60a0 U4: a jump's kill owns this exit — one new process follows
    // remote + no sentinel + not told to die = TRANSPORT death → reconnect
    if (REMOTE_SID && remoteExited === null && !shuttingDown) {
      if (!lastChildError && code) lastChildError = `transport exited with code ${code}`;
      meta.remote = { state: 'reconnecting', attempts: reconnectAttempts + 1, at: Date.now(), lastError: lastChildError, holds: 1 };
      linkShuts();
      scheduleMeta();
      scheduleReconnect();
      return;
    }
    // On the sentinel path the code AND signal come from the host; the
    // transport's own (code, signal) describe only the ssh/attach process.
    // r12881: the app-server ended while a resume loaded — said once (a transport's death above reconnects: the app-server lives on)
    endResumeLoad('exit', { code: remoteExited !== null ? remoteExited : (code ?? null), signal: (remoteExited !== null ? remoteExitSignal : signal) || null });
    finalizeExit(remoteExited !== null ? remoteExited : code, remoteExited !== null ? remoteExitSignal : signal);
  });

  child.on('error', (err) => {
    log(`child error: ${err.message}`);
    if (REMOTE_SID && remoteExited === null && !shuttingDown) { lastChildError = String(err.message || err).slice(0, 200); linkShuts(); scheduleReconnect(); return; }
    record('event_msg', { type: 'task_failed', error: err.message });
  });

  if (linkTakes) flushWaiting();   // …else at its word (linkOpens)
}

function scheduleReconnect() {
  if (reconnectTimer || shuttingDown) return;
  // a try that ended before it said anything, no word and no byte, is taken for one that never came to it: what it was given goes first into the next
  // one (B-a134; what that can mean behind a keeper that never says its word: docs/kb-bugfix-invariants.md «TAKEN AND LOST», «Not covered»)
  const back = unheard.splice(0).filter((g) => !g.back);
  for (const g of back) g.back = true;
  if (back.length) { log(`${back.length} line(s) given to a try that never answered wait for the next one`); outQueue.unshift(...back.map((g) => g.line)); }
  reconnectAttempts++;
  const delay = [1000, 2000, 5000, 10000, 30000][Math.min(4, reconnectAttempts - 1)];
  log(`reconnect #${reconnectAttempts} in ${delay}ms (offset=${remoteOffset})`);
  sayLinkDown();
  reconnectTimer = setTimeout(startChild, delay);
}

async function boot() {
  try {
    fs.mkdirSync(path.dirname(bufferFile), { recursive: true });
    fs.mkdirSync(path.dirname(metaFile), { recursive: true });
  } catch {}
  persistMeta();
  if (HOLD && HOLD_AT_START && HOLD_AT_START.on) HOLD.begin(HOLD_AT_START, 'start');   // on hold from its start: before the program lives, whose thread may have a goal that goes on at once

  startChild();

  // Match the Claude wrapper: raw mode avoids PTY line buffering/truncation
  // when the server sends large JSON lines (for example base64 image turns).
  if (process.stdin.isTTY) { process.stdin.setRawMode(true); try { process.stdout.write(JSON.stringify({ type: '_stdin_ack', timestamp: Date.now(), reads: true }) + '\n'); } catch { } }   // «it reads»: the hub writes nothing before this word (src/server/input-road.js starts)
  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  process.stdin.on('data', (chunk) => {
    stdinBuf += chunk;
    let idx;
    while ((idx = stdinBuf.indexOf('\n')) !== -1) {
      const line = stdinBuf.slice(0, idx).replace(/\r/g, '').trim();
      stdinBuf = stdinBuf.slice(idx + 1);
      if (!line) continue;
      // Immediate stdin ACK on stdout (mirrors chat-wrapper; the server's
      // codex-events branch consumes it). Without it the broken-pty detector
      // in ws-handler saw "no ack + no buffer growth within 5s" during a slow
      // cold start (big thread resume), re-attached dtach and RE-SENT the same
      // line: a duplicate turn on the raw path, and with the frame-file
      // bypass a spurious "frame file could not be delivered" error (the
      // first delivery had already consumed the file). Fires BEFORE parsing:
      // the ack means "the pipe is alive", not "the line was valid".
      let msg = safeJsonParse(line);
      // the ack names its frame (lane human-cli r2): `msg_id` = the chat-input's msgId; a frame that asks for a RECEIPT
      // (`webui_receipt`, the person's CLI — it never reads this stream) gets it in its receipts file (never the replay buffer)
      if (msg && typeof msg === 'object' && msg.type === 'webui_fence') { if (JOURNAL) sayFence(msg.id); continue; }   // B-cd4b: a restoring hub's fence — never acked (the claude wrapper's rule), never codex's
      const receipt = !!(msg && typeof msg === 'object' && msg.webui_receipt === true);
      if (receipt) delete msg.webui_receipt;
      const ack = { type: '_stdin_ack', timestamp: Date.now(), ...(msg && typeof msg === 'object' && (msg.msgId || msg.webui_msg_id) ? { msg_id: String(msg.msgId || msg.webui_msg_id) } : {}) };
      if (receipt) writeReceipt(ack);
      try { process.stdout.write(JSON.stringify(ack) + '\n'); } catch {}
      if (!msg || typeof msg !== 'object') { rejectStdinLine(line); continue; }
      // Large-frame FILE BYPASS: the payload rides the filesystem, stdin only
      // carries the pointer. Resolved HERE (not inside handleInput) so the file
      // is consumed + unlinked immediately, before the ready gate.
      if (msg.type === '_frame_file') { msg = loadFrameFile(msg); if (!msg) continue; }
      handleInput(msg, true).catch((err) => {
        log(`stdin handler error: ${err.message}`);
        // a frame held while a resume loaded: its end is said once, by its own record (r12881); a boot that failed for another reason is
        // ONE notice (boot's own), never one error card a held frame (r12958 (5))
        if (!err.resumeEnded && !err.bootFailed) record('event_msg', { type: 'task_failed', error: err.message });
      }).finally(() => { if (msg.row) rowLeaves(msg.row); linkTurnOver(msg); if (msg.row) goalGoesOn(); });   // B-a134: what waited for the link behind it goes
    }
  });

  const init = await request('initialize', { clientInfo, capabilities: { experimentalApi: true } }, 30000);
  // excludeTurns' floor: read at the START of the stated agent ALONE (r12969) — its first token, «name/x.y.z», three numeric parts and
  // nothing after them but a space, a paren or the end; no match THERE is unknown (never a later token of that shape). A pre-release tag
  // («0.177.3-alpha.1») orders BEFORE its release, so it is unknown (never asked; r12958 (4)); two parts or garbage: unknown
  { const m = /^[^\s\/]+\/(\d+\.\d+\.\d+)(?=[\s(]|$)/.exec(String((init && (init.userAgent || init.user_agent)) || '')); cliVersion = m ? m[1] : null; }
  notify('initialized');
  await startThread();
  if (noModeTable) emitTaskEvent('mode_table_missing', { why: noModeTable });
  readAccountLimits(false); // surface reset-credit count without user action (fire-and-forget)
  // Baseline queue publish: a RESUMED thread can come back with items already
  // queued, and an empty queue still has to be stated once so a reconnecting
  // client's strip starts from a fact rather than from nothing.
  refreshQueue().then(() => publishQueue(programRows, { force: true }));
  markReady?.();
  holdTakes(); holdGoalBack();   // (a hold that was lifted while the thread was being taken up: its goal is given back now)
}

boot().catch((err) => {
  if (err && typeof err === 'object') err.bootFailed = true;   // r12958 (5): the held frames' own catch says nothing of it
  heldBack(true);   // row B-fea9: …and what waited at the gate goes back, before the gate lets it go (this road never comes to finalizeExit)
  markReadyFailed?.(err);
  log(`boot failed: ${err.message}\n${err.stack || ''}`);
  if (!err.resumeEnded) record('event_msg', { type: 'task_failed', error: err.message });   // a resume's end is said by its own record (r12881)
  if (writeTimer) clearTimeout(writeTimer);
  if (metaTimer) clearTimeout(metaTimer);
  persistBuffer();
  persistMeta();
  // r12897 B2: a boot that failed (an answer too large to read, a refused resume, …) never leaves a local app-server alive behind it
  endChildThen(() => process.exit(1));
});

readyPromise.then(() => { readySettled = true; }, () => { readySettled = true; });
