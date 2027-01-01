/**
 * CodexMessageManager — converts Codex app-server/session JSONL records into
 * the WebUI's normalized message shape.
 *
 * Input records are expected to look like Codex session JSONL entries:
 *   { timestamp, type: 'session_meta' | 'turn_context' | 'response_item' | 'event_msg' | ... , payload }
 *
 * Live wrapper-only records are also supported:
 *   - wrapper_meta
 *   - server_request
 *   - server_request_resolved
 */

const { unknownFields: shapeUnknownFields, unknownFieldsSample } = require('./record-shape.js'); // §3 schema drift (2026-09-21)
const { peerOriginOf, noteFieldDrift } = require('./message-manager'); // peerOriginOf = peerDisplayName's name + the PATH (S3 verify F3); noteFieldDrift = THE drift ledger (lane record-oracle-2-1-296)
// web-search cards: the ONE results renderer + the twin-dedup key (PURE, shared with the client's title chip)
const { askedOf } = require('./ask-facts.js');
const { renderSearchOutput, searchActionKey, NO_SEARCH_DETAILS } = require('./search-card');
const { markRefusal, refusalBy } = require('./model-refusal.js'); // B-e243: the vendor refused the conversation's model — the card's mark
const { MessageWindow } = require('./message-window.js'); // the ordered card list + its window arithmetic (dc-twins M10)
const { agentName, collabSummaryText } = require('./collab-row');
const { rewoundByTurns, applyRewound, rewoundOp } = require('./rewind-ops.js');
const { drawnSidesOfBase64 } = require('./image-attach-rule.js'); // PURE (row B-f15b): the sides a lifted picture is drawn with
const { noteKindOfText } = require('./assistant-note.js');
const { isPersonPrompt } = require('./rewind-cut.js');
const { turnOfItem, cutOff, saidTooEarly, programsNote, programsOwn, opensTurn, beganAfter, takenBack } = require('./codex-turns.js'); // PURE (B-437e unit 3a): the turn a record names, and which turns a take-back took
const { offerOf, offerResolution } = require('./reset-credit.js'); // PURE: the reset-credit offer a peer card may carry (design-reset-credits §5) + its resolution (lane reset-path R3)
const { refOf: channelRefOf } = require('./channel-ref.js'); // PURE (B-c127): a channel notice's conversation — `peerChannel`
const { groupOf: groupCardOf } = require('./group-card.js'); // PURE (lane group-report-card): a group message's card facts — `peerGroup`
const CHAT = require('./codex-chat-status.js'); // PURE: what stands over the chat, of its records (row B-333c)
const CODE = require('./codex-code-mode.js'); // PURE: what a script of Codex's did, and when its own card says nothing more

function safeJsonParse(text, fallback = null) {
  try { return JSON.parse(text); } catch { return fallback; }
}

// ── 0.153 multi-agent v2 (B-7473) ──
// The inter-agent ENVELOPE codex puts in front of every sub-agent ↔ root
// message. Mirrored in data/bin/codex-chat-wrapper.js (a shipped single file
// that cannot require this module) — keep the two in lockstep.
//   Message Type: FINAL_ANSWER
//   Task name: /root
//   Sender: /root/usecases_v4
//   Payload:
//   <the actual report>
const AGENT_ENVELOPE_RE = /^Message Type:[ \t]*([A-Z_]+)\r?\n(?:Task name:[ \t]*(\S*)\r?\n)?Sender:[ \t]*(\S+)\r?\n(?:Payload:[ \t]*\r?\n?)?/;
function parseAgentEnvelope(text) {
  const s = String(text || '');
  const m = AGENT_ENVELOPE_RE.exec(s);
  if (!m) return null;
  return { msgType: m[1], taskName: m[2] || '', sender: m[3], body: s.slice(m[0].length) };
}

// The collaboration tool family (codex-rs CollabAgentTool + the wrapper's
// snake_case names). These are ORCHESTRATION, not work: they render as
// one-line collab rows, never as tool cards with an (encrypted) payload.
const COLLAB_TOOL_DIRS = {
  spawn_agent: 'spawn',
  send_message: 'out',
  followup_task: 'out',
  send_input: 'out',
  interrupt_agent: 'out',
  resume_agent: 'out',
  close_agent: 'out',
  list_agents: 'out',
  wait: 'wait',
  wait_agent: 'wait',
};
const COLLAB_MSG_TYPES = {
  send_message: 'message',
  followup_task: 'followup',
  send_input: 'input',
  interrupt_agent: 'interrupt',
  resume_agent: 'resume',
  close_agent: 'close',
  list_agents: 'list',
};
// ONE IDENTITY PER SUB-AGENT (round-5 fix, measured on the owner's real
// 0.153.4 root rollout, 4768 records): codex names the SAME child two ways.
// The OUTBOUND side — a `send_message` / `followup_task` / `spawn_agent`
// call's own arguments — carries a BARE `task_name` ("interior_research"),
// while every inbound message, every spawn OUTPUT ({"task_name":"/root/x"} —
// that is the proof of the intended shape) and every SubAgentActivity record
// carries the absolute agent path ("/root/interior_research"). Keying rows on
// the raw value split each agent in two: 35 distinct row paths for 19 real
// children, the fold header drew the same agent as two chips, the sub-agents
// count over-reported, and the agentPath→threadId map (absolute keys) never
// matched an outbound row — 97 of 402 rows carried no thread id and so had NO
// click-through. Normalising at the ONE place a row is built means every
// consumer (chips, map lookup, back-fill, summary) sees one identity.
// A value that already has a '/' is left alone (a nested child stays nested).
function absAgentPath(name, ownPath) {
  const s = String(name || '').trim();
  if (!s || s.includes('/')) return s;
  const own = String(ownPath || '').trim() || '/root';
  return `${own.replace(/\/+$/, '')}/${s}`;
}

// An encrypted payload must never reach a rendered string: only these argument
// keys may be shown, and `message` (the fernet blob) is deliberately absent.
function collabDetailOf(input) {
  if (!input || typeof input !== 'object') return '';
  const raw = input.prompt || input.description || input.instructions || '';
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
}

// Server-posted peer frames, ANCHORED at the start of a user message's text
// (agent-routes msg/send + job-model notify are the two frame builders). A
// codex ROLLOUT copy of a delivered peer message carries nothing but this
// text — no origin field (claude's CLI stamps origin.kind='peer'; codex's
// rollout has no such notion) — so a rebuild must recognise the frame alone.
// Anchored so a user QUOTING a frame mid-text never turns into a peer card.
const SERVER_PEER_FRAME_RE = /^\s*(?:Message from session "[^"]+" \(via vibespace-msg|\[VibeSpace Background Work\] )/;
// …and since lane S3 every kind:'notification' delivery (a Background Work
// event, a channel wake, the browser handback) OPENS with the ONE head that
// names VibeSpace as the speaker (src/server/conversation-deliver.js) — so the
// `[VibeSpace Background Work] ` frame is no longer at the start of the text,
// and a rollout copy of a notification (the app-server's own record, which
// wins over the wrapper's marked one on the idle path) has the head as its
// only witness. Anchored the same way: a user QUOTING the head mid-text never
// turns into a peer card (S3 verify r1: a headed notification rebuilt from the
// rollout alone rendered as an anonymous "You" bubble).
const { VIBESPACE_NOTICE_HEAD } = require('./notification-senders.js');
const startsWithNoticeHead = (text) => String(text || '').trimStart().startsWith(VIBESPACE_NOTICE_HEAD);
/** A server-posted delivery told by its frame alone (the two anchored shapes above) — the artifacts readers ask it of a
 *  user-role message whose origin stamp is gone (src/harnesses/artifacts-of.js, lane artifacts-by-intent r3). */
const opensWithServerFrame = (text) => SERVER_PEER_FRAME_RE.test(String(text || '')) || startsWithNoticeHead(text);

// Peer-record detection for a codex user item (design-harness-plugins §1 P1).
// Two carriers, in precedence:
//   ① the wrapper's out-of-band marker `webui_peer: {name, body}` — written
//     by the rpc-queue lane (codex-chat-wrapper 'peer-message' verb) into ITS
//     OWN buffer record with the delivery site's fromName/cardText: the party
//     holding the information writes it (the 2.362.2 law). Present on the
//     BUFFER copy only; recordKey + mergeCodexRecords strip it so the buffer
//     copy and codex's rollout copy of the same user message still collide.
//   ② the server frame shape (SERVER_PEER_FRAME_RE) — the ROLLOUT copy, an
//     OLD wrapper's unmarked record, and whichever twin mergeCodexRecords
//     kept on a rebuild: label parsed by the shared peerOriginOf (claude
//     rebuild parity; unknown frame ⇒ generic "another session" label).
// Typed messages (webui_msg_id — the user's own words, auto-resume's
// continuation line) are never peer records, whatever their text looks like.
// …and the PATH the words took (S3 verify F3: the head and the name are words
// a sender can type): the marker's own `kind` (the ladder's frame kind, which
// the wrapper records since S3 verify), else the rung that names the DELIVERED
// text (message-manager peerOriginOf — the vibespace-msg frame ⇒ 'peer', our
// Background Work frame at the start ⇒ 'notification'), else null.
function peerRecordOf(item, content, recorded = null) {   // recorded: the route VibeSpace's own record names ('notification' | 'peer' | null)
  const marker = item.webui_peer && typeof item.webui_peer === 'object' ? item.webui_peer : null;
  const text = content.map((b) => b.text || '').join('\n');
  if (!marker && !SERVER_PEER_FRAME_RE.test(text) && !startsWithNoticeHead(text)) return null;
  const body = marker && typeof marker.body === 'string' && marker.body.trim() ? marker.body : null;
  const inferred = peerOriginOf(null, text);
  const from = marker && marker.name ? String(marker.name) : inferred.name;
  const via = marker && (marker.kind === 'notification' || marker.kind === 'peer') ? marker.kind : (recorded || inferred.via);   // the wrapper's marker, else VibeSpace's own record, else the words (B-9a2e readers)
  // lane group-report-card: the wrapper writes the ladder's `group` into its marker — a group WAKE's card, live and on a rebuild
  const group = marker ? groupCardOf(marker.group) : null;
  const channel = marker ? channelRefOf(marker.channel) : null;   // B-c127: a channel notice's conversation, live and on a rebuild
  return { content: body ? [{ type: 'text', text: body }] : content, from: group ? (group.self ? null : (group.from || from)) : from, via: group ? 'peer' : via, group, channel };
}

// THE MESSAGE A CODEX USER ITEM MAKES (lane minimap-person-rows r2, LAW A′ — one verdict = ONE function over ONE record
// shape): _processResponseMessage's user branch and the huge-session scan (adapters/codex.js _codexUserTurn) both ask it,
// so personRow reads the same message from the attach slab and from the scan (r1's scan read only the wrapper's marker:
// the rollout's copy of a peer delivery was listed as the person's, the goal's auto-continue too).
//   → null (no message: the goal's auto-continue, an item with no text or picture)
//   | {content, webuiMsgId, queueMsgId, peer, stamps} — peer = a peer / notification record (its content = the words the
//     card shows); stamps = the message's provenance: the peer card's originKind + name + PATH + group + channel, a
//     plain message's auto-resume label, `typed` where VibeSpace sent it for the person, or the note CODEX left itself (B-2057: src/codex-turns.js programsNote)
const GOAL_CONTINUE = 'Continue working toward the active thread goal';
// r11607 T4: a person's send id in every spelling userItemOf reads (its `webuiMsgId` line below) — the goal filter's two conditions read it
/** VibeSpace's own words before a stop, which the wrapper begins a turn with (data/bin/codex-chat-wrapper.js maybeStopNudge): of a record, or of the card it drew */
const isReminder = (x) => noteKindOfText(asArray(x.content).map((b) => (b && b.text) || '').join('')) === 'status';
const personSendIdOf = (item) => item.webui_msg_id || item.webuiMsgId || item.client_msg_id || item.clientMsgId || null;
const SP = require('./sent-provenance.js'); // B-9a2e (PURE): what VibeSpace itself sent — a rollout keeps no mark of who typed
/** `ctx` = {conv, at}: the record's conversation and instant (no ctx ⇒ no record is asked — today's answer). */
function userItemOf(item, ctx = null) {
  if (!personSendIdOf(item) && asArray(item.content).map((b) => b.text || '').join('').includes(GOAL_CONTINUE)) return null; // the goal's auto-continue: never a message (its state: _processResponseMessage) — 主开发 r11504 (a NAMED EXCEPTION): a record carrying a person's send id (the hub's own record of a send it took) is the person's message; the goal's own continue carries none
  const content = [], parts = asArray(item.content), textAt = (i) => (parts[i] && parts[i].type === 'input_text' ? parts[i].text || '' : '');
  // Codex's own words around a picture (its protocol's models.rs): a tag before it, with the file's name and place, and one behind it. Only the whole of them, around
  // a picture this chat draws: a tag alone is a word of the person's (row B-59eb)
  const tagsAt = (i) => !!parts[i] && parts[i].type === 'input_image' && String(parts[i].image_url || '').startsWith('data:') && /^<image(?: name=[^\n]*)?>$/.test(textAt(i - 1)) && textAt(i + 1) === '</image>';
  for (const [i, block] of parts.entries()) {
    if (block.type === 'input_text' && (tagsAt(i + 1) || tagsAt(i - 1))) continue;
    if (block.type === 'input_text') content.push({ type: 'text', text: block.text || '' });
    if (block.type === 'input_image' && block.image_url) {
      const match = /^data:([^;,]+);base64,(.+)$/.exec(block.image_url);
      if (match) content.push({ type: 'image', mediaType: match[1], data: match[2] });
    }
  }
  if (!content.length) return null;
  const webuiMsgId = item.webui_msg_id || item.webuiMsgId || item.client_msg_id || item.clientMsgId || null;
  // The bubble the WRAPPER wrote for a submission it never typed — an item
  // INHERITED from the wrapper this session replaced, steered into the turn
  // or drained by the app-server (2026-09-07). Its id is the app-server's
  // own clientUserMessageId, which is also what the strip row advertises,
  // so the queue chip joins. It is a SECOND-CLASS identity on purpose: it
  // does NOT suppress peer detection below (most of the 25 inherited items
  // in the owner's session were agent-to-agent messages and must keep their
  // labelled card), and it never reaches the merge fingerprint.
  const queueMsgId = item.webui_queue_id || item.webuiQueueId || null;
  // B-9a2e: VibeSpace's own record of this record (the rollout copy has no marker): typed ⇒ never a peer however it reads;
  // auto-resume ⇒ VibeSpace's continue; peer ⇒ a peer card though its words carry no frame
  const sentKind = webuiMsgId || item.webui_origin || !ctx ? null : SP.kindFor({ conv: ctx.conv, at: ctx.at, text: content.filter((b) => b.type === 'text').map((b) => b.text).join('') });
  // Typed records (webuiMsgId, or VibeSpace's own record says typed) are never peer records, whatever their text looks like.
  const peer = webuiMsgId || sentKind === 'typed' ? null : peerRecordOf(item, content, sentKind === 'notice' ? 'notification' : sentKind === 'peer' ? 'peer' : null);
  if (peer) return { content: peer.content, webuiMsgId, queueMsgId, peer: true, stamps: { originKind: 'peer-message', peerFrom: peer.from,
    ...(peer.via ? { peerVia: peer.via } : {}), // S3 verify F3: never read off the words
    ...(peer.group ? { peerGroup: peer.group } : {}), // lane group-report-card: sender → group
    ...(peer.channel ? { peerChannel: peer.channel } : {}) } }; // B-c127: the channel notice's conversation (its name is the link)
  // B-2057: a note CODEX left in a person's place (its surroundings, AGENTS.md, «the turn was stopped») — never a message this hub sent
  const note = sentKind ? null : programsNote(item);
  if (note) return { content, webuiMsgId, queueMsgId, peer: false, stamps: { originKind: 'program-note', programNote: note } };
  // VibeSpace's continue prompt after a wall — labelled, not "you typed this" (2.369.32)
  if (sentKind === 'peer' || sentKind === 'notice') return { content, webuiMsgId, queueMsgId, peer: true, stamps: { originKind: 'peer-message', peerFrom: null, peerVia: sentKind === 'notice' ? 'notification' : 'peer' } };   // words with no frame and no head: the record alone names the card
  const stamps = item.webui_origin === 'auto-resume' || sentKind === 'auto-resume' ? { originKind: 'auto-resume', ...(typeof item.webui_origin_note === 'string' && item.webui_origin_note ? { originNote: item.webui_origin_note } : {}) }
    : webuiMsgId || sentKind === 'typed' ? { typed: true } : {};   // sent from VibeSpace: the person's words, whatever tag they open with (message-manager userRecordOf's stamp)
  return { content, webuiMsgId, queueMsgId, peer: false, stamps };
}

function toTs(value) {
  if (!value) return Date.now();
  const t = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(t) ? t : Date.now();
}

// The RECORD's own clock, or null when it has none / it is unparseable. toTs()
// silently substitutes Date.now(), which is right for a message's `ts` but
// wrong for a collab row's provenance: "when did this happen" and "when did we
// see it" are different answers and the row title says which (2026-09-07).
function recordTs(value) {
  if (!value) return null;
  const t = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(t) ? t : null;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function oneLine(text = '') {
  return String(text).replace(/\s+/g, ' ').trim();
}

function formatToolName(name) {
  if (!name) return 'Tool';
  if (name === 'spawn_agent') return 'Agent';
  if (name === 'exec_command' || name === 'exec') return 'Bash'; // 0.149.x renamed the tool to bare 'exec'
  if (name === 'apply_patch') return 'Patch';
  if (name === 'write_stdin') return 'Terminal';
  if (name === 'wait_agent') return 'Agent Wait';
  if (name === 'send_input') return 'Agent Input';
  if (name === 'resume_agent') return 'Agent Resume';
  if (name === 'close_agent') return 'Agent Close';
  return String(name);
}

// What a tool of an MCP server answered, as its card says it: the words of each part, one that has none by its kind. ONE reading for the two that tell it: the line of the
// program's file (`McpToolCall`) and the chat's wrapper, which hands on the form as it came, as one text of JSON
function mcpWords(result) {
  const res = result && typeof result === 'object' ? result : null;
  const parts = Array.isArray(res?.content) ? res.content.map((b) => (b && typeof b === 'object' ? (typeof b.text === 'string' ? b.text : (b.type ? `[${b.type}]` : '')) : String(b ?? ''))).filter(Boolean) : [];
  return parts.length ? parts.join('\n') : (res ? JSON.stringify(res.structuredContent ?? res).slice(0, 20000) : (typeof result === 'string' ? result : ''));
}

// A finished sleep's total, as the card's own output text. The ONE place a
// duration becomes words on the server side — the renderer's countdown formats
// a different thing (time REMAINING) and never re-derives this.
function formatSleptMs(ms) {
  const total = Math.max(0, Math.round(Number(ms) || 0) / 1000);
  if (total < 60) return `${Math.round(total)}s`;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = Math.round(total % 60);
  return h ? `${h}h ${m}m` : `${m}m ${sec}s`;
}

// 0.153.4 ImageView items carry the file as a `file:///…` URL (percent-encoded);
// cards and the renderer's /api/file/raw thumbnail want the plain path. Only
// the local forms (empty or `localhost` authority) are understood — anything
// else (a real remote authority) is handed back untouched rather than turned
// into a bogus relative path.
function fileUrlToPath(p) {
  if (typeof p !== 'string') return '';
  if (!/^file:\/\//i.test(p)) return p;
  const bare = p.replace(/^file:\/\/(localhost)?/i, '');
  if (!bare.startsWith('/')) return p;
  try { return decodeURIComponent(bare); } catch { return bare; }
}

// ONE tool-input parser for BOTH call record types (function_call carries
// `arguments`, custom_tool_call carries `input` — apply_patch arrives as
// EITHER depending on channel: live buffer = function_call with structured
// JSON {reason, changes:[{path, kind, diff}]}, rollout = custom_tool_call
// with the "*** Add/Update/Delete File:" envelope; the first fix only
// covered the custom branch and live sessions still had no file names).
function parseToolInput(name, rawInput) {
  if (name !== 'apply_patch') return safeJsonParse(rawInput, rawInput);
  const rawStr = typeof rawInput === 'string' ? rawInput : null;
  const j = rawStr && rawStr.trim().startsWith('{') ? safeJsonParse(rawStr, null)
    : (rawInput && typeof rawInput === 'object' ? rawInput : null);
  if (j && Array.isArray(j.changes)) {
    const files = j.changes.map((c) => c && c.path).filter(Boolean);
    const word = (t) => t === 'add' ? 'Add' : t === 'delete' ? 'Delete' : 'Update';
    const patch = j.changes.map((c) => `*** ${word(c?.kind?.type)} File: ${c?.path || '?'}\n${c?.diff || ''}`).join('\n');
    return { ...j, patch, ...(files.length ? { files, file_path: files[0] } : {}) };
  }
  const patch = rawStr ?? JSON.stringify(rawInput ?? '');
  const files = [...patch.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)].map((m) => m[1].trim()).filter(Boolean);
  const inp = { patch };
  if (files.length) { inp.files = files; inp.file_path = files[0]; }
  return inp;
}

// Semantic collapse-kind (Track B, design-backend-parity.md §5): the chat
// view's run folding must never know backend tool names — the normalizer owns
// the semantics. Keys reuse the existing settings vocabulary ('bash' = any
// command execution). null = never folds (visible work: plan updates, images).
function collapseKindOf(rawName) {
  const n = String(rawName || '').toLowerCase();
  if (n === 'exec' || n === 'exec_command' || n === 'shell' || n === 'local_shell' || n === 'write_stdin') return 'bash';
  if (n === 'apply_patch') return 'write';
  if (/^(spawn_agent|wait_agent|send_input|resume_agent|close_agent|list_agents|send_message|interrupt_agent|followup_task)$/.test(n) || n.startsWith('agent')) return 'agent';
  if (n === 'web_search' || n === 'web_fetch') return 'search'; // web research folds with claude's WebSearch (2.369.33, owner report)
  if (n === 'view_image') return 'image'; // image views fold as their own kind (2.369.34, owner ask)
  // deliberately VISIBLE work (plans, generated images, and a `clock.sleep` —
  // a 20-minute wait folded into an "N tool calls" summary is exactly how a
  // deliberate pause reads as a hang)
  if (n === 'update_plan' || n === 'image_gen' || n === 'sleep' || !n) return null;
  // everything else = an external/dynamic tool (codex plugins, browser tools,
  // MCP-class) — same semantic bucket as claude's MCP kind. Unknown names used
  // to return null and BREAK the surrounding fold (owner: 乱七八糟的卡片).
  return 'mcp';
}

// ── 0.153 RECORD TOLERANCE (B-21e4 item 2) ──
// Every rollout line type / response_item type / event_msg type is either
// HANDLED, deliberately SKIPPED (named below — no card, no telemetry) or
// UNKNOWN: reported ONCE per process as telemetry `codex-unknown-record:<type>`
// (Diagnostics shows the next upstream addition instead of waiting for a
// report — the 2.227.5 invisible-record class) and then skipped. Neither ever
// breaks the surrounding fold (a stray system card splits a run) nor drops the
// turn around it. Names enumerated from codex-rs protocol.rs (RolloutItem /
// ResponseItem / EventMsg, snake_case) + every local rollout since 0.142.
const SKIPPED_RECORD_TYPES = new Set([
  'world_state',                        // 0.153 environment/skills snapshot — not conversation content
  // token_usage_record is HANDLED (not skipped) since the per-message meta
  // work: it names the vendor response id for the token_count that follows
  'inter_agent_communication_metadata', // {trigger_turn} marker preceding an agent_message item
  'compacted',                          // the compaction summary line; event_msg context_compacted renders the notice
  '_stdin_nack',                        // the WRAPPER's receipt for a torn stdin line (lane human-cli r2) — its words ride the task_failed beside it
  '_fence',                             // B-cd4b: the WRAPPER's answer to a restoring hub's fence (src/said-journal.js) — the hub's catch-up mark, never content
  '_stdin_ack',                         // the WRAPPER's own stdin ack, consumed by the server (session._stdinAckReceived) — it leaked into the codex reader once (2.369.75 census); claude's list has had it since 2.369.119
]);
const SKIPPED_RESPONSE_ITEM_TYPES = new Set([
  'additional_tools', 'configuration_update', 'compaction', 'context_compaction', 'other',
]);
// item_completed item.TYPEs this handler deliberately renders NOTHING for — each
// one's twin (or, for ContextCompaction, the reason it stays unrouted) is named
// in the census above _processItemCompleted. A type NOT in here and not routed
// fires telemetry; the set is exported so the gate can pin it.
const ITEM_COMPLETED_SKIPPED_TYPES = new Set([
  'Reasoning', 'AgentMessage', 'CollabAgentToolCall', 'CommandExecution', 'FileChange', 'UserMessage', 'ContextCompaction',
]);

const SKIPPED_EVENT_TYPES = new Set([
  // twins of records already rendered from the response_item stream
  // (item_completed = the GENERIC skip — _processItemCompleted runs FIRST, at
  // the top of _processEvent, and routes the item kinds a 0.153.4 rollout
  // persists nowhere else: Extension web.search / image_gen.generation,
  // ImageView and — B-7473 — SubAgentActivity, the ONLY rollout carrier of
  // sub-agent lifecycle there; unknown kinds get telemetry
  // codex-unknown-record:item_completed:<type>)
  'user_message', 'agent_message', 'agent_reasoning', 'agent_reasoning_raw_content', 'raw_response_item', 'raw_response_completed', 'item_started', 'item_completed',
  'agent_message_content_delta', 'reasoning_content_delta', 'reasoning_raw_content_delta', 'plan_delta',
  // tool lifecycle noise — the function_call / function_call_output pair is the card
  'exec_command_begin', 'exec_command_end', 'exec_command_output_delta', 'exec_approval_request', 'apply_patch_approval_request', 'patch_apply_begin', 'patch_apply_updated',
  // (web_search_begin / web_search_end are HANDLED — a rollout persists the search ONLY there, 2.369.43)
  // (view_image_tool_call is HANDLED too — the ≤0.130 engine's own record of an
  // image view, and the ONLY trace of it when the function_call pair is absent)
  'mcp_tool_call_begin', 'mcp_tool_call_end', 'image_generation_begin', 'image_generation_end', 'turn_diff', 'terminal_interaction',
  'collab_agent_spawn_begin', 'collab_agent_spawn_end', 'collab_agent_interaction_begin', 'collab_agent_interaction_end',
  // wrapper / engine side channels consumed elsewhere (pool engine, goal sync, usage meter, delivery ladder)
  // permission_rules = the wrapper's answer to the READ-ONLY
  // `read-permission-rules` verb (owner ruling 10). It is correlated by
  // requestId to ONE pending HTTP read in src/server/permission-rules.js and
  // has no conversation meaning at all — it is not a card, and it is not a
  // client-side record either. Without this row every user who clicked "Show
  // rules…" on a codex session fired a false `codex-unknown-record:
  // permission_rules` breadcrumb, poisoning the signal whose whole job is to
  // announce genuine upstream additions (round-2 verifier).
  // reset_credit_sent (lane reset-path) = the wrapper saying the consume left for the app-server:
  // the pool engine arms its floor on it; never a card
  'rate_limits_updated', 'goal_updated', 'goal_cleared', 'thread_goal_updated', 'thread_queue_changed', '_remote_state', 'peer_message_result', 'webui_hold', 'jump_result', 'jump_restart', 'reset_credit_result', 'reset_credit_sent', 'permission_rules',
  // webui_user_retracted = the wrapper telling the READER that a user record it
  // already wrote will never be committed by the app-server (round 3). It is a
  // merge-time fact about the claim ledger (mergeCodexRecords), never a card:
  // the bubble it names STAYS — the user really did send that text.
  'webui_user_retracted',
  'error', 'warning', 'stream_error', 'deprecation_notice', 'mcp_startup_update', 'mcp_startup_complete', 'session_configured', 'hook_started', 'hook_completed', 'shutdown_complete',
]);

function flattenContentText(content) {
  return asArray(content).map((item) => item?.text || item?.content || item?.message || '').join('');
}

function normalizeUserInputAnswers(rawAnswers) {
  if (!rawAnswers || typeof rawAnswers !== 'object') return null;
  const normalized = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (Array.isArray(value)) {
      normalized[key] = { answers: value.map((entry) => String(entry)) };
    } else if (value && typeof value === 'object' && Array.isArray(value.answers)) {
      normalized[key] = { answers: value.answers.map((entry) => String(entry)) };
    }
  }
  return Object.keys(normalized).length ? normalized : null;
}

// The wrapper's one-word label for the reply it SENT. Since 2.369.58 the five
// ServerRequest methods answer in their own vocabularies, so the allow set
// spans all of them: the exec/patch v1 enum (approved…), the item approval enum
// (accept…), the elicitation action, and the permissions GRANT.
function isAllowedServerDecision(decision) {
  if (!decision) return false;
  if (typeof decision === 'string') {
    return decision === 'approved'
      || decision === 'approved_for_session'
      || decision === 'approved_execpolicy_amendment'
      || decision === 'accept'
      || decision === 'acceptForSession'
      || decision === 'acceptWithExecpolicyAmendment'
      || decision === 'applyNetworkPolicyAmendment'
      || decision === 'network_policy_amendment'
      || decision === 'granted';
  }
  return !!(decision && typeof decision === 'object' && decision.acceptWithExecpolicyAmendment);
}

function mergeToolInput(existingInput, extraInput) {
  if (extraInput == null) return existingInput;
  if (existingInput == null) return extraInput;
  if (
    existingInput
    && extraInput
    && typeof existingInput === 'object'
    && typeof extraInput === 'object'
    && !Array.isArray(existingInput)
    && !Array.isArray(extraInput)
  ) {
    return { ...existingInput, ...extraInput };
  }
  return extraInput;
}

class CodexMessageManager extends MessageWindow {
  /** lane touch-chip-cause r3: WHICH RECORD STARTS A TURN — codex's OWN turn facts (`task_started` / `task_complete`), never
   *  the `midTurn` mark (which here means «does not close the streams»: a drained inherited submission carries it and DOES
   *  start its turn). `turnStart` true = the submission that began a turn (a record made while no turn runs — it starts the
   *  next — or the first record after `task_started`, whatever it is: a queued item drained into the turn has no record of
   *  its own); false = a person / peer / notification record that entered a RUNNING turn (steered, queued behind it). */
  _turnBegins() {
    this._turnRunning = true; this._reasons = false;
    this._turnStartPending = !this._openerSeen;
    this._openerSeen = false;
  }
  /** WHAT IS SEEN OF WHAT IT DOES JUST NOW beside its steps (row B-5418; src/server/conv-now.js) → 'helpers': a call of its own that waits for them is open | 'writes': words of an answer came and its end did not | 'thinks': a reasoning item is open | null: nothing tells */
  seesNow() {
    for (const c of this._collabByCall.values()) if (c.turn === this.turnIndex && c.row && c.row.dir === 'wait') return 'helpers';   // (one of a turn that was cut has no end)
    for (const id of this.streamingAgentMessages.values()) { const m = this.messageIndex.get(id); if (m && m.status === 'streaming') return 'writes'; }
    return this._reasons || [...this.streamingReasoningMessages.values()].some((id) => (this.messageIndex.get(id) || {}).status === 'streaming') ? 'thinks' : null;
  }
  /** …and how many helpers of its own work, by their own turns (the wrapper's whole list) → a number | null: nothing was said */
  helpersNow() { return typeof this._helpersOn === 'number' ? this._helpersOn : null; }
  _create(fields) {
    const msg = super._create(fields); this._drawn++; if (msg.role === 'assistant' || msg.role === 'tool') this._uncounted.push(msg);
    if (msg.role === 'user') this._refusedTurn = null;   // 主开发 r13556: the person's own message is a new attempt — a refusal after it is its own card
    if (msg.role === 'user') {
      if (!this._turnRunning) { msg.turnStart = true; this._openerSeen = true; }
      else if (this._turnStartPending) { msg.turnStart = true; this._turnStartPending = false; }
      else msg.turnStart = false;
    } else if (this._turnStartPending && (msg.role === 'assistant' || msg.role === 'tool')) {
      msg.turnStart = true;
      this._turnStartPending = false;
    }
    if (msg.role !== 'user') this._drawnInTurn(msg.id);
    return msg;
  }

  // opts.threadId = the READER's thread id (the rollout being rendered) — the
  // DEFAULT ledger thread id for records that carry no file provenance (gap
  // slabs, tail-only reads, the live stream/buffer). A record a reader merged
  // carries its OWN file's id (`__threadId`, codex-session-store.
  // tagRecordThread) and keys by that; the wrapper's wrapper_meta.threadId
  // re-points the default in-stream (a mid-life thread/fork). It is a default,
  // not a lock — see _adoptThreadId for the precedence and the two real-data
  // refutations behind it.
  constructor(sessionId, { threadId, refusalOf } = {}) {
    super(sessionId);
    this._refusalOf = typeof refusalOf === 'function' ? refusalOf : null; // B-e243: its descriptor's reader, handed in (src/normalizers.js)
    this.harnessLabel = 'Codex'; // B-f1a2: no record table — its records are counted by its own breadcrumbs (codex-unknown-record:…, harness-shape-drift)
    this.userMessageIds = new Map();
    // THE INPUT QUEUE (session state, never a transcript message): the wrapper
    // publishes the WHOLE queue on every change; `_queuedMsgIds` is the set of
    // bubbles currently wearing a 'queued' chip, so one that leaves the queue
    // without an explicit steer/remove can have its chip cleared — it RAN.
    this._queue = [];
    this._queuedMsgIds = new Set();
    // Has THIS wrapper ever published a queue? A `queue_changed` (every new
    // wrapper emits a baseline one at boot) is the in-band proof. Without it
    // the chip has no way to ever clear or be acted on, so `queued_input`
    // falls back to the old system card — a codex session spawned before the
    // queue/steer release must not wear a permanent, dead 'Queued' badge.
    this._queuePublished = false;
    this._queueVerbs = null;              // the verb list that publication named (null = a pre-verb-table wrapper)
    this.pendingToolCalls = new Map();
    this._cmdOpen = new Set();            // r14303: this turn's command calls with no output yet (a command still running at a Stop)
    this._scripts = new CODE.Scripts();   // the scripts of the turn that is read, and what each did (src/codex-code-mode.js); empty between two turns
    this._lateEnds = new Set();           // the scripts whose card went with their turn and whose end had not come: a stopped turn's may come in the next one
    this._errorLine = null;               // the program's own `error` line, read a moment ago: { error, n: the cards drawn by then } (_failureOnEnd)
    this._drawn = 0;                      // how many cards it drew, and never fewer: the list's own length goes back where a script's card goes (_scriptsGo). NOTHING HERE IS KNOWN BY ITS PLACE IN `messages`: the maker of a conversation's record holds the newest cards alone, and lays an old one back in front of them
    this.toolCallMessageIds = new Map();
    this.pendingApprovals = new Map();
    this.streamingAgentMessages = new Map();
    this.streamingReasoningMessages = new Map();
    this.listeners = [];
    this.turnIndex = 0;
    this._currentTurnId = null;
    this._turnModel = null;           // the model of the turn that runs, by its own record; `_status.model` is the pick (what the next one runs on)
    this._currentTs = Date.now();
    this._currentTsKind = 'arrival'; // provenance of _currentTs (see recordTs)
    // Per-message meta state (see _threadUsageMeta): the codex thread id (the
    // ledger's `cx:<thread>:<cumulative>` request key needs it — see
    // _adoptThreadId for the precedence), the 0.153 token_usage_record awaiting
    // its token_count twin, the answers and
    // tools drawn since the last usage-bearing token_count, and the last ledger key threaded (codex re-emits
    // IDENTICAL token_counts — 369/8490 in the local corpus — which must
    // neither re-stamp nor advance the mark, exactly as the walker dedups).
    this._threadId = threadId ? String(threadId) : null;
    this._recordThreadId = null; // FILE provenance of the record being processed (merged reads tag each record; null = use the default above)
    this._pendingUsageRecord = null;
    this._uncounted = [];
    this._lastRidKeys = new Map(); // thread id → the last ledger key minted under it (the walker's per-FILE cur.lastRid; a merged read interleaves files)
    // Every ledger key this normalizer minted, in order ({rid, mid, n, tid} —
    // n = messages stamped; n=0 is a CARDLESS response: back-to-back
    // token_counts with no item, an agent_message event with no response_item
    // twin — 215 of 835 responses in one real sub-agent rollout; tid = the
    // file the key belongs to). The corpus gate demands this set EQUALS the
    // walker's rid set for the same file; a per-message check alone could
    // never see the cardless ones. Tiny (one small object per model
    // response); never serialized.
    this._ledgerKeys = [];
    this._chat = CHAT.blank();        // …what stands over the chat, as the records say it, for a list that is drawn from a conversation's record (`chatSaid`)
    this._status = {
      model: '',
      permissionMode: '',
      permissionModes: ['default', 'read-only', 'safe-yolo', 'yolo'],
      contextWindow: 0,
      lastUsage: null,
      total_cost_usd: 0,
      // TWO effort facts (2.369.62): `effort` = what the CURRENT (or last) turn
      // is running at — the value baked onto that turn's message meta — and
      // `effortNext` = the pick that applies from the next turn. Conflating them
      // is how a turn codex ran at 'ultra' reported 'xhigh' per message.
      effort: null,
      effortNext: null,
      subagentMetas: [],
      // B-7473: agentPath → agentThreadId, learned from SubAgentActivity
      // (0.153.4's only carrier of a child's thread id). The client uses it to
      // open a sub-agent's rollout WITHOUT a server lookup.
      subagents: {},
      agentPath: '',
    };
    // B-437e unit 3a (see _turnOf): the turns of this view, the turn each card belongs to, and what the wrapper said of a message
    this._turns = new Map();          // turn → { n: its place in the order begun (undefined: its begin was not read), opened: the words it began with were read, gone: taken back, awaits: cards that belong to it once it begins, reminder: VibeSpace's own reminder began it }
    this._turnN = 0;
    this._turnNow = '';               // the turn a card drawn now belongs to
    this._itemTurn = '';              // …unless the item it is drawn from names its own
    this._askedIn = null;             // the last turn begun when our own take-back was asked
    this._drawnSince = [];            // the cards drawn since the last record that named a turn
    this._compacting = [];            // «Compacting context…», until the compaction itself says which turn it runs as
    this._standsAfter = undefined;    // the last turn that stood after the last take-back somebody else made
    this._inTurn = new Map();         // card id → its turn
    this._turnSaid = new Map();       // the id a message was sent under → { turnId, began }
    // collab bookkeeping (B-7473)
    this._collabByCall = new Map();   // call_id → { msgId, row } (spawn/send/wait rows awaiting their output)
    this._collabSeen = new Set();     // sub-agent activity twins (live event + rollout item carry the same item id)
    this._agentMsgSeen = new Map();   // turn-scoped (author, payload) → msgId — live twin vs rollout twin
  }

  // R0 (docs/design-three-tier.md): content-derived ids — same contract as
  // the claude normalizer (_nextId there). The record key is a hash of the
  // record's MERGE FINGERPRINT shape (volatile item_id/itemId/id stripped —
  // exactly the fields whose presence differs between the wrapper buffer copy
  // and the rollout JSONL copy of one item), so a rebuild reproduces the same
  // ids and cross-transport twins collide instead of double-rendering.
  static recordKey(record) {
    const payload = record?.payload || record || {};
    // webui_peer = the wrapper's peer marker (buffer copy only) — stripped so
    // the buffer and rollout copies of one peer message mint the SAME id.
    // webui_queue_id / webui_queue_via (2026-09-07) are the same kind of marker
    // on the bubble the wrapper writes for an INHERITED queue submission
    // entering the turn: only ONE of the two copies survives the merge (either
    // can win, see mergeCodexRecords), so the id must not depend on which.
    // thread_id/turn_id are the wrapper's B-7473 item context: only the LIVE
    // copy carries them, so leaving them in would make every buffer record a
    // stranger to its rollout twin (double cards on every attach).
    const { item_id, itemId, id, internal_chat_message_metadata_passthrough, webui_peer, webui_queue_id, webuiQueueId, webui_queue_via, webuiQueueVia, webui_after_commit, webuiAfterCommit, webui_no_commit, webuiNoCommit, webui_cut_off, thread_id, turn_id, ...stable } = payload;
    let str;
    try { str = (record?.type || '') + ':' + JSON.stringify(stable); } catch { str = String(record?.type || ''); }
    return MessageWindow.hashKey(str);
  }


  // SERVER-SIDE peer card — the codex twin of MessageManager.injectPeerCard
  // (design-harness-plugins §1 P1: its absence made normalizers.feedPeerCard
  // return false for every codex session, so auto-resume notices, Background
  // Work stash drains and vibespace-msg cards never rendered in codex chats).
  // SAME card shape: role user + status complete + originKind 'peer-message'
  // + peerFrom — the renderer (chat-renderers _renderPeerMsg) is backend-
  // neutral. Writers: auto-resume notify, the four stash-drain sites, every
  // non-rpc delivery lane's cardOk. In-memory only by design — never a
  // record, so a rebuild cannot double it. The rpc-queue lane does NOT use
  // it: there the wrapper's own buffer record is the carrier (peerRecordOf)
  // and a second card here would double-render live. Containment-free: the
  // delivery site posts once per fire (same-body repeats are legitimate).
  injectPeerCard({ fromName, text, resetCredit = null, kind = null, group = null, exitRun = null, channel = null, i18n = null, at = null, ownNotice = false, cameAt = null }) {
    const body = String(text || '').trim();
    if (!body) return null;
    const placing = Number.isFinite(at) && at > 0;   // C1 (r7047): a placement by time inside a history conversion — its own instant, no op
    this._leaveRecord();
    this._currentTs = placing ? at : Number(cameAt) || Date.now();   // `cameAt`: message-manager's own
    if (!ownNotice) this.turnIndex++;   // r7067 (b): an own notice (the ring's card) takes the turn it fell in, never one of its own
    const msg = this._create({ role: 'user', status: 'complete', content: [{ type: 'text', text: body }], turnIndex: this.turnIndex });
    msg.originKind = 'peer-message';
    this._drawnInTurn(msg.id);   // B-437e unit 3a: no record names its turn; the one that runs, or ran last
    if (ownNotice) msg.ownNotice = true;
    msg.peerFrom = fromName && String(fromName).trim() ? String(fromName).trim() : null; // a name is its words, never surrounding whitespace (lane S3)
    if (kind === 'notification' || kind === 'peer') msg.peerVia = kind; // the PATH the card's words took (S3 verify F3) — the delivery site's own kind
    { const pi = i18n && typeof i18n === 'object' && typeof i18n.key === 'string' && i18n.key.length <= 600 ? { key: i18n.key, params: i18n.params && typeof i18n.params === 'object' ? i18n.params : {}, ...(Array.isArray(i18n.then) ? { then: i18n.then.slice(0, 16) } : {}) } : null; if (pi) msg.peerI18n = pi; }   // 主开发 r8373: the card's template and params — the page words it in its own language
    // a STORED RESET CREDIT the card offers (design-reset-credits §5): the wall
    // card / the auto-resume arm card — two numbers-and-a-mode, never markup
    const rc = offerOf(resetCredit);
    if (rc) { msg.resetCredit = rc; if (!rc.resolved) { const l = this._rcOffers || (this._rcOffers = []); l.push(msg); if (l.length > 64) l.shift(); } } // R3: the open offers a later fact may answer
    if (exitRun && typeof exitRun === 'object') msg.exitRun = exitRun;   // lane-exit-run-output E3: the run's output block (bounded by the producer)
    const cr = channelRefOf(channel);   // B-c127: a channel notice's conversation — the card's one-click link
    if (cr) msg.peerChannel = cr;
    const gc = groupCardOf(group);   // lane group-report-card: sender → group, a peer's words
    if (gc) { msg.peerGroup = gc; msg.peerVia = 'peer'; msg.peerFrom = gc.self ? null : (gc.from || msg.peerFrom); }
    if (!placing) this._emit({ op: 'create', message: msg });
    return msg;
  }

  /** THE CARD THE CREDIT OUTLIVED (lane reset-path R3): a later fact about account `keys` — a credit used
   *  (`{kind:'used', at, untilSec}`) or a reading (`{kind:'reading', at, usable}`) — resolves every OPEN offer
   *  card on that account drawn before it: the resolution goes ON THE MESSAGE (a slab / page-in re-render
   *  carries it) and ONE `edit` op per card carries only its resetCredit (the client patches it in place).
   *  The PURE rule is src/reset-credit.js offerResolution. → how many cards it resolved */
  resolveResetCreditOffers(keys, ev) {
    const open = this._rcOffers;
    if (!open || !open.length) return 0;
    const ks = new Set((Array.isArray(keys) ? keys : [keys]).filter(Boolean).map(String));
    let n = 0;
    for (let i = open.length - 1; i >= 0; i--) {
      const m = open[i];
      const rc = m && m.resetCredit;
      if (!rc || rc.resolved) { open.splice(i, 1); continue; }
      if (!ks.has(String(rc.accountKey || ''))) continue;
      const res = offerResolution(rc, m.ts, ev);
      if (!res) continue;
      m.resetCredit = { ...rc, resolved: res };
      open.splice(i, 1);
      this._emit({ op: 'edit', id: m.id, fields: { resetCredit: m.resetCredit } });
      n++;
    }
    return n;
  }

  status() {
    return { ...this._status };
  }

  chatSaid() { return CHAT.said(this._chat); }

  convertHistory(records) {
    for (const record of records || []) this._processRecord(record, false);
    this._finishHistory();
    return this.messages;
  }

  /** the turn is over: what is known of a script whose end never came, and then nothing of any */
  _scriptsRest(emit) {
    if (!emit) { const gone = this._scripts.rest(); this._scriptsGo(gone); for (const s of gone) this._lateEnds.add(s.id); while (this._lateEnds.size > 64) this._lateEnds.delete(this._lateEnds.values().next().value); }
    this._scripts.over();
  }

  /** A rebuild closes reasoning streams too, and — if auto-continue
   *  messages were found — leaves the goal active. */
  _finishHistory() {
    this._scriptsGo(this._scripts.rest());   // (a turn may be running still: its commands have their cards, and the chat is told of the next ones)
    // (closed, and not forgotten: who writes one may be writing still, the hub alone started again. Its next letters, and its end, go on in that card: row B-f955)
    const said = [...this.streamingAgentMessages], thought = [...this.streamingReasoningMessages];
    this._finalizeStreaming(false, { includeReasoning: true });
    for (const [k, id] of said) this.streamingAgentMessages.set(k, id);
    for (const [k, id] of thought) this.streamingReasoningMessages.set(k, id);
    if (this._goalActive && this._goalCondition) {
      this._goalState = { condition: this._goalCondition, met: false, sentinel: false };
    }
  }
  get _logTag() { return 'codex-normalizer'; }
  _feedRecord(record, emit) { this._processRecord(record, emit); }

  // convertHistoryAsync / processLive / _extractText = MessageWindow's.

  // Card tail after taskInfo (MessageWindow._create): collapseKind = the
  // semantic run-fold kind (Track B — the chat view folds by THIS, never by
  // backend tool names); noticeKind = the client's localized renderer key
  // (once silently dropped here, the claude 2.227.4 gap); meta = per-response
  // metadata for the message-info popup, threaded by _threadUsageMeta.
  static CARD_FIELDS = ['backendMeta', 'collapseKind', 'noticeKind', 'meta'];

  /** the name of a call to which its program gave none: of its record, as the card's is. Whose view it is drawn in is no part of it: it stands IN the card, and two readings of one file are to give the same card */
  _ownCall() { const id = this._nextId(), pre = `${this.sessionId}:`; return `own:${id.startsWith(pre) ? id.slice(pre.length) : id}`; }

  _finalizeStreaming(emit, { includeReasoning = false } = {}) {
    // Backward scan, stop at the previous user message: streaming messages can
    // only exist in the current turn. The old full forward scan made history
    // conversion O(n²) — called per user message, this was millions of
    // iterations for multi-thousand-message sessions (cf. the Claude manager,
    // which always scanned backwards).
    // THE OPEN ONES BY NAME FIRST: a line that the person typed into the turn may stand
    // below them, and the scan stops there.
    const close = (m) => { m.status = 'complete'; if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: 'complete' } }); };
    for (const id of [...this.streamingAgentMessages.values(), ...(includeReasoning ? this.streamingReasoningMessages.values() : [])]) { const m = this.messageIndex.get(id); if (m && m.status === 'streaming') close(m); }
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      // A peer card is NOT a turn boundary: a queued peer message
      // (thread/queue/add while a turn runs) or an injected notice lands
      // MID-turn, and stopping the scan there left the active turn's open
      // streams 'streaming' forever at task_complete. `midTurn` is the same
      // statement for the bubble of an INHERITED queue submission (steered into
      // the running turn / drained into one that just started): both are
      // messages that entered a turn without beginning it, and neither closes
      // the streams it landed among, so neither may hide them from this scan.
      if (m.role === 'user' && m.originKind !== 'peer-message' && !m.midTurn) break;
      if (m.status === 'streaming') {
        // Only finalize reasoning if explicitly asked (e.g. turn end)
        if (!includeReasoning && m.content?.[0]?.type === 'thinking') continue;
        close(m);
      }
    }
    this.streamingAgentMessages.clear();
    if (includeReasoning) this.streamingReasoningMessages.clear();
  }

  _processRecord(record, emit) {
    this._currentRk = CodexMessageManager.recordKey(record);
    if (!record || typeof record !== 'object') return;
    CHAT.take(this._chat, record);
    this._routeRecord(record, emit);
    this._itemTurn = '';   // B-437e unit 3a: what is drawn from no item belongs to the turn that runs
    // AFTER routing (design-unknown-records §3): the rollout line + its payload
    // judged as one shape; an event_msg line is judged at the ENVELOPE level here
    // (kind 'envelope' — the carrier's own keys) while its payload and an item are
    // judged by their own hooks in _processEvent / _processItemCompleted (the
    // depth rule: the carrier line and the payload are each judged exactly once).
    this._noteShapeDrift(record, record.type === 'event_msg' ? 'envelope' : 'record', emit);
  }

  // SCHEMA DRIFT ON A KNOWN RECORD — the codex twin of MessageManager's hook (same
  // card — the update signal, the CLI build on it —, same merge-into-one-card rule,
  // same drift-ledger row for a grown field, same telemetry name). `kind` picks the
  // level: 'record' (session_meta / turn_context / response_item…), 'event' (an
  // event_msg payload), 'item' (an item_completed item).
  _noteShapeDrift(raw, kind, emit) {
    if (this._unknownCarded === raw) { this._unknownCarded = null; return; } // the fall-back card owns it
    if (raw && raw.type === 'system' && (raw.subtype === 'vs_record_not_read' || raw.subtype === 'vs_copy_stands')) return;   // the hub's own stand-in (r9225 (1)), never a rollout that grew
    let drift = null;
    try { drift = shapeUnknownFields('codex', 'rollout', raw, { kind }); } catch { return; }
    if (!drift) return;
    const ver = this._status?.cliVersion || null;
    if (!CodexMessageManager._seenShapeDrift.has(drift.shape)) {
      CodexMessageManager._seenShapeDrift.add(drift.shape);
      try { global.__vsEvent?.('harness-shape-drift', `${drift.shape} +{${drift.fields.join(',')}}${drift.enumDrift.length ? ' enum:' + drift.enumDrift.map((e) => e.field + '=' + e.value).join(',') : ''}${ver ? ' · cli ' + ver : ''}`.slice(0, 300)); } catch {}
    }
    if (drift.fields.length) noteFieldDrift({ conversation: this._threadId || this.sessionId, harness: 'Codex', shape: drift.shape, fields: drift.fields, cli: ver, raw, recordKey: this._currentRk });
    this._noteAddedKind('fields', drift.shape.replace(/^[a-z]+:[a-z]+:/, ''), ver, emit); // the status bar's quiet chip (lane door-healthy-chat)
    const cards = this._shapeDrift || (this._shapeDrift = new Map());
    const entry = cards.get(drift.shape);
    const newFields = drift.fields.filter((f) => !entry || !entry.fields.has(f));
    const newEnums = drift.enumDrift.filter((e) => !entry || !entry.enums.has(e.field + '=' + e.value));
    if (entry && !newFields.length && !newEnums.length) return;
    if (!entry) {
      const msg = this._create({
        role: 'system', status: 'complete', noticeKind: 'unknown-fields',
        content: [{ type: 'unknown_fields', harness: 'Codex', shape: drift.shape.replace(/^[a-z]+:[a-z]+:/, ''), fields: [...newFields], enumDrift: [...newEnums], cli: ver, sample: unknownFieldsSample(raw) }],
      });
      cards.set(drift.shape, { msgId: msg.id, fields: new Set(newFields), enums: new Set(newEnums.map((e) => e.field + '=' + e.value)) });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    const msg = this.messageIndex.get(entry.msgId);
    if (!msg) return;
    const b = msg.content[0];
    for (const f of newFields) { entry.fields.add(f); b.fields.push(f); }
    for (const e of newEnums) { entry.enums.add(e.field + '=' + e.value); b.enumDrift.push(e); }
    if (ver) b.cli = ver;
    b.sample = unknownFieldsSample(raw);
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { content: msg.content } });
  }

  _routeRecord(record, emit) {
    const exactTs = recordTs(record.timestamp);
    this._currentTs = exactTs != null ? exactTs : Date.now();
    this._currentTsKind = exactTs != null ? 'record' : 'arrival';
    this._currentLine = Number.isFinite(record.__line) ? record.__line : null; // source file line (gap loads only)
    this._recordThreadId = typeof record.__threadId === 'string' && record.__threadId ? record.__threadId : null; // FILE provenance (a merged read tags each record with the rollout it came from)
    if (record.type === 'turn_context') {
      this._processTurnContext(record, emit);
      return;
    }
    if (record.type === 'session_meta') {
      this._processSessionMeta(record, emit);
      return;
    }
    if (record.type === 'wrapper_meta') {
      this._processWrapperMeta(record, emit);
      return;
    }
    if (record.type === 'response_item') {
      this._processResponseItem(record.payload || {}, emit);
      return;
    }
    if (record.type === 'event_msg') {
      if (record.payload && record.payload.type === 'jump_notice') { this._processJumpNotice(record.payload, emit); return; }   // B-60a0 U4
      if (record.payload && record.payload.type === 'wrapper_says') { this._drawSays(CodexMessageManager.wrapperSays(record.payload), emit); return; }
      this._processEvent(record.payload || {}, emit);
      return;
    }
    if (record.type === 'server_request') {
      this._processServerRequest(record.payload || {}, emit);
      return;
    }
    if (record.type === 'server_request_resolved') {
      this._processServerRequestResolved(record.payload || {}, emit);
      return;
    }
    if (record.type === 'token_usage_record') {
      this._processTokenUsageRecord(record.payload || {});
      return;
    }
    if (record.type === 'system' && record.subtype === 'vs_record_not_read') {   // r9225 (1): the hub's stand-in of a record past the line bound — the same one card
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [require('./message-manager').notReadBlock(record)] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (record.type === 'system' && record.subtype === 'vs_copy_stands') {   // B-1309 step A: this part of the history is a copy that stands still
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [require('./message-manager').copyStandsBlock(record)] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (record.type === 'system' && record.subtype === 'vs_earlier_not_here') {   // B-437e unit 1 B1: the history begins after its beginning — said where it starts
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [require('./message-manager').earlierNotHereBlock(record)] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (SKIPPED_RECORD_TYPES.has(record.type)) return;
    this._noteUnknown('record', record.type, record, emit);
  }

  /** B-60a0 U4 (主开发 r14060): THE RECEIVER's NOTICE of a peer's message that jumped the queue — the Codex wrapper's `jump_notice`, its
   *  facts read by the ONE reader (src/message-manager.js jumpNoticeFacts) so the page words them in its own language; the record's
   *  English is the same (src/jump-kill.js jumpNoticeText / jumpLostText). */
  _processJumpNotice(p, emit) {
    const jump = require('./message-manager').jumpNoticeFacts(p && p.jump);
    if (!jump) return;
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'jump', content: [{ type: 'text', text: String(p.text || '').slice(0, 2000), jump }] });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** PURE: A SENTENCE OF THE WRAPPER's, sent as a code (`wrapper_says`, or a queue op's reason) → its facts, each by name, and the same words in
   *  English; null for one this hub does not know. The page words them in its reader's language (src/lib/notice-words.js wrapperWords) */
  static wrapperSays(p) {
    const code = p && typeof p.code === 'string' ? p.code : '';
    const whole = {
      'runs-as-sent': 'This message runs in the permission mode it was sent in, which is wider than the one picked since. Stop ends it.',
      'mode-not-taken': 'The agent has not taken the narrower permission mode: a turn it begins by itself, for a goal or a queued message, may still run in the one before. A message you send while it is idle runs in the new one.',
      'starts-read-only': 'The agent has not taken the permission mode you picked. What it does by itself now, for a goal or a review, can only read files. A message you send runs in the mode you picked.',
      'removed-or-queued': 'The connection dropped while this message was being taken out of the queue, and the queue could not be read again: it was removed, or it is still queued and will run.',
      'removal-unanswered': 'The agent did not answer while this message was being taken out of the queue: it was removed, or it is still queued and will run.',
      'stopped-or-not': 'The turn of this message had begun as the connection dropped: whether it was stopped is not known.',
      'goal-left-paused': 'The goal is paused: it was paused for the messages that waited, and stays so until you continue it.',
      'goal-not-resumed': 'The goal is paused: it was paused for the messages that waited, and could not be set active again.',
      'waits-unanswered': 'A message still waits: the agent does not answer what is in its own queue. It is asked again until it does; Stop gives the message back.',
      'row-refused': 'A message still waits: the agent refuses each time to begin the message before it, which stands in its own queue. Take that one out of the queue, or press Stop to get the messages back.',
      'goal-waits': 'The goal is paused while a message waits for a turn of its own. It goes on by itself after that.',
      'goal-not-paused': 'A message still waits: the goal could not be paused for it, and goes on turn by turn. The message runs once the goal ends; Stop gives it back.',
      'goal-not-there': 'The goal was not changed: this version of the agent has no goals.',
    };
    if (Object.hasOwn(whole, code)) return { says: { code }, text: whole[code] };
    const detail = p && p.why === 'refused' && typeof p.detail === 'string' ? p.detail.slice(0, 300) : '';   // the agent's own words for it (row B-97a6)
    const whys = { stop: 'Stop came before its turn.', end: 'The agent ended before its turn came.', full: 'Too much is waiting for the agent already.', unanswered: 'The agent did not answer.', refused: detail ? `The agent refused it: ${detail}` : 'The agent refused it.', mode: 'The agent has not taken the permission mode you picked.', waits: 'A message sent before the permission mode was picked still waits.' };
    const heads = { 'goal-unchanged': 'The goal was not changed.', 'review-not-started': 'The review was not started.', 'command-not-run': 'A command from another conversation was not run.', 'automatic-not-run': 'An automatic message was not run.' };
    const picks = { model: 'The model you picked did not reach the agent.', effort: 'The effort you picked did not reach the agent.', 'response-style': 'The response style you picked did not reach the agent.' };
    const what = code === 'pick-not-told' && Object.hasOwn(picks, String(p.what)) ? String(p.what) : null;
    const head = what ? picks[what] : code === 'goal-unchanged' && p.why === 'unanswered' ? 'It is not known whether the goal was changed.' : Object.hasOwn(heads, code) ? heads[code] : null;
    if (!head || !Object.hasOwn(whys, String(p.why))) return null;
    return { says: { code, why: String(p.why), ...(what ? { what } : {}), ...(detail ? { detail } : {}) }, text: `${head} ${whys[p.why]}` };
  }
  _drawSays(s, emit) {
    if (!s) return;
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'notice', content: [{ type: 'system_info', text: s.text, says: s.says }] });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  // 0.153 per-response ledger record {thread_id, turn_id, response_id:'resp_…',
  // usage, turn_token_usage, thread_token_usage}. It PRECEDES the event_msg
  // token_count of the same response by 1–5 lines (830/830 real pairs: same
  // turn_id, usage.total_tokens === last_token_usage.total_tokens, only tool
  // outputs / item_completed noise in between — never a new response item), so
  // it is held here and consumed by the next usage-bearing token_count, which
  // verifies the total before adopting the response id. No card, no telemetry.
  _processTokenUsageRecord(payload) {
    this._adoptThreadId(payload.thread_id); // fills a void only — a copied parent record never re-points the key
    const u = payload.usage && typeof payload.usage === 'object' ? payload.usage : null;
    this._pendingUsageRecord = {
      responseId: payload.response_id ? String(payload.response_id) : null,
      turnId: payload.turn_id || null,
      total: u && typeof u.total_tokens === 'number' ? u.total_tokens : null,
    };
  }

  // ── Per-message metadata (owner 2026-09-06: "codex会话是不是依然看不到每条消息
  // 的详细信息、计费账号、使用模型"). Codex never stamps usage on a message item —
  // the numbers arrive as ONE token_count per model response, AFTER the
  // response's items (real 0.153.4 rollouts: reasoning/message/function_call
  // items → token_usage_record → tool outputs → token_count). So a response's
  // meta is attached to every assistant/tool message created since the
  // previous usage-bearing token_count — the codex equivalent of the claude
  // normalizer threading one recMeta onto every block of one assistant
  // record. SAME SHAPE as claude's meta so the popup and the rid-info route
  // stay backend-neutral, plus honest kind markers:
  //   requestId = `cx:<threadId>:<cumulative total_tokens>` — derived EXACTLY
  //     the way the ledger mints it (usage-walker.js codex block; that
  //     synthetic key is baked into every already-scanned rollout and is the
  //     only join they have; requestIdKind:'ledger' — never passed off as a
  //     vendor id);
  //   msgId = the vendor response id (`resp_…`) from the preceding
  //     token_usage_record (msgIdKind:'response'; absent on pre-0.153
  //     rollouts and on the live v2 stream, which carries no such record);
  //   usage: input_tokens = FRESH input (input − cached = the ledger's `i`),
  //     cache_read_input_tokens = cached, the cache-write count under BOTH the
  //     claude-parity name and codex's own cache_write_input_tokens,
  //     reasoning_output_tokens kept (a share of output_tokens);
  //   effort = the turn's reasoning effort (turn_context / thread settings).
  // Live: the same 'edit' op claude uses refreshes an open window's popup.
  _threadUsageMeta(last, total, emit) {
    if (!last || typeof last !== 'object') return;
    const num = (o, a, b) => { const v = o[a] ?? o[b]; return v == null ? null : (Number(v) || 0); };
    const input = num(last, 'input_tokens', 'inputTokens') || 0;
    const output = num(last, 'output_tokens', 'outputTokens') || 0;
    if (!input && !output) return; // heartbeat / empty — not a model response (the walker skips these too)
    const cached = num(last, 'cached_input_tokens', 'cachedInputTokens') || 0;
    const cacheWrite = num(last, 'cache_write_input_tokens', 'cacheWriteInputTokens') || 0;
    const reasoning = num(last, 'reasoning_output_tokens', 'reasoningOutputTokens');
    const lastTotal = num(last, 'total_tokens', 'totalTokens');
    const cumTotal = total && typeof total === 'object' ? num(total, 'total_tokens', 'totalTokens') : null;
    // DUPLICATE token_count (same cumulative total ⇒ same ledger rid): codex
    // re-emits the previous response's token_count after later items (real
    // window: token_count → item_completed → assistant message → identical
    // token_count → token_usage_record → next token_count). Stamping here
    // would hand the PREVIOUS response's key/numbers to the NEXT response's
    // messages and advance the mark past them for good (45/1143 messages wrong
    // in the local corpus). The walker returns on `rid === cur.lastRid`; so do
    // we — before touching the pending record or the mark.
    // THREAD ID = the record's own FILE when the reader tagged it (a merged
    // fork read: parent-half records key `cx:<parent>:…` exactly as the walker
    // keys the parent file), else the default (see _adoptThreadId). The
    // duplicate mark is kept PER thread — the walker's cursor is per file.
    const tid = this._recordThreadId || this._threadId || null;
    const ridKey = cumTotal != null ? `${tid || ''}:${cumTotal}` : null;
    if (ridKey && ridKey === this._lastRidKeys.get(tid || '')) return;
    if (ridKey) this._lastRidKeys.set(tid || '', ridKey);
    const pend = this._pendingUsageRecord;
    this._pendingUsageRecord = null; // consumed by this token_count, matched or not
    const responseId = pend && pend.responseId && (pend.total == null || lastTotal == null || pend.total === lastTotal) ? pend.responseId : null;
    const meta = {
      model: this._turnModel || this._status.model || null,
      usage: {
        input_tokens: Math.max(0, input - cached),
        cache_read_input_tokens: cached,
        cache_creation_input_tokens: cacheWrite,
        cache_write_input_tokens: cacheWrite,
        output_tokens: output,
        ...(reasoning != null ? { reasoning_output_tokens: reasoning } : {}),
      },
      requestId: tid && cumTotal != null ? `cx:${tid}:${cumTotal}` : null,
      requestIdKind: 'ledger',
      msgId: responseId,
      msgIdKind: responseId ? 'response' : null,
      stopReason: null,
      effort: this._status.effort || null,
    };
    const its = this._uncounted.filter((m) => !m.meta); this._uncounted = [];   // (answers and tools alone: user / peer / system records carry no response usage; and a command of a script has that of the answer that wrote it: _scriptsGo)
    for (const m of its) { m.meta = meta; if (emit) this._emit({ op: 'edit', id: m.id, fields: { meta } }); }
    this._ledgerKeys.push({ rid: meta.requestId, mid: meta.msgId, n: its.length, tid: tid || null });
  }

  // Once-per-process breadcrumb for an upstream type this normalizer does not
  // know (mirrors MessageManager's cli-unknown-system-subtype). Name-only.
  _noteUnknown(kind, type, raw = null, emit = false) {
    const key = `${kind}:${type || '(untyped)'}`;
    if (raw) this._unknownCarded = raw; // the record is carded — never ALSO judged for field drift
    if (!CodexMessageManager._seenUnknownRecords.has(key)) {
      CodexMessageManager._seenUnknownRecords.add(key);
      try { global.__vsEvent?.('codex-unknown-record:' + String(type || '(untyped)').slice(0, 48), kind); } catch {}
    }
    // 2.369.120: a top-level record this normalizer does not know becomes an
    // "Unknown event" card in the flow — the fall-back renderer, history and
    // live alike (the claude twin's _noteUnknownRecord); the whole record rides
    // the first of its kind. The chat's run-fold owns the noise (kind 'unknown', off by default).
    if (!raw) return;
    const word = String(type || '(untyped)').slice(0, 80), first = this._firstOfKind('record', word);
    const msg = this._create({
      role: 'system', status: 'complete', noticeKind: 'unknown-record',
      content: [{ type: 'unknown_record', kind, name: word, harness: 'Codex', ...(first ? { record: require('./message-manager.js').unknownRecordJson(raw) } : {}) }],
    });
    if (!first) this._notHeld(raw);   // the claude twin's: its card holds none of its text
    if (emit) this._emit({ op: 'create', message: msg }); // `message` — the key every create op carries (lane door-healthy-chat)
    this._noteAddedKind('record', word, null, emit);
  }

  // The ledger thread id of a record = the FILE it came from (the walker keys a
  // rollout by its filename uuid). A record the reader merged carries that as
  // `__threadId` (codex-session-store.tagRecordThread) and never consults this
  // default. For PROVENANCE-LESS records (gap slabs, tail-only reads, the live
  // stream and the wrapper buffer) the DEFAULT is, in order:
  //   · a constructor threadId — the reader names the file it opened. A
  //     default, NOT a lock: an absolute pin keyed every parent-half record of
  //     a merged fork read `cx:<child>:…` (0/30 parent messages matched the
  //     parent file's ledger, two collided with real child events — round-3
  //     verifier, byte copies of two real rollouts);
  //   · wrapper_meta.threadId — the wrapper's OWN record naming the file it
  //     writes NOW; a mid-life thread/fork re-points it, constructor id or not
  //     (the live stream after a re-point minted `cx:<old>:…` while the walker
  //     keyed the new file). codex-events re-points session.backendSessionId
  //     on the same record and the normalizer follows it IN-STREAM through
  //     feedLive — ordering-correct across a rebuild queue, which a direct
  //     re-pin from the consumer would not be;
  //   · the FIRST session_meta of the stream fills a void only — a sub-agent
  //     rollout carries its own at line 0 and the PARENT's at line 1 (29/79
  //     local rollouts; 79/79 have their own FIRST), and a merged read
  //     prepends fork-ANCESTRY session_metas, so "last wins" keyed 11 rollouts
  //     / 2320 messages to the parent and 64 keys COLLIDED with the parent
  //     conversation's real ledger events (round-2 verifier, real data);
  //   · token_usage_record.thread_id fills a void only.
  _adoptThreadId(id, { replace = false } = {}) {
    if (!id) return;
    if (this._threadId && !replace) return;
    this._threadId = String(id);
  }

  _processSessionMeta(record, emit) {
    const payload = record.payload || {};
    this._adoptThreadId(payload.id); // FIRST session_meta wins (see _adoptThreadId)
    // This thread's OWN agent path ('/root' for a primary thread, '/root/x'
    // for a sub-agent rollout) — the reference point that makes an
    // agent_message inbound or outbound. A sub-agent rollout also carries a
    // COPY of its parent's meta, so only the first one wins (B-21e4 rule).
    if (!this._status.agentPath && (payload.agent_path || payload.agentPath)) {
      this._status.agentPath = String(payload.agent_path || payload.agentPath);
    }
    if (!this._status.model && payload.model) this._status.model = payload.model;
    if (payload.model_provider) this._status.modelProvider = payload.model_provider;
    if (payload.permissionMode) this._status.permissionMode = payload.permissionMode;
    if (emit && !this._seenInit) {
      this._seenInit = true;
      const msg = this._create({
        role: 'system',
        content: [{
          type: 'system_info',
          text: `Model: ${payload.model || 'unknown'}`,
          initData: {
            model: payload.model || '',
            permissionMode: this._status.permissionMode || '',
            slashCommands: this._status.slashCommands || [],
          },
        }],
      });
      this._initMsgId = msg.id;
      this._emit({ op: 'create', message: msg });
    }
  }

  /** The ONE writer of the two effort facts — so every carrier (turn_context,
   *  the wrapper's status record, codex's thread_settings_applied) lands the
   *  same way and a LIVE client is told, instead of finding out on re-attach.
   *  `next === null` means "nothing pending"; `undefined` means "this record
   *  says nothing about the pending value" and leaves it alone. */
  _noteEffort(live, next, emit) {
    const before = `${this._status.effort || ''}|${this._status.effortNext || ''}`;
    if (live) this._status.effort = String(live);
    if (next !== undefined) this._status.effortNext = next ? String(next) : null;
    const after = `${this._status.effort || ''}|${this._status.effortNext || ''}`;
    if (emit && after !== before) {
      this._emit({ op: 'meta', subtype: 'effort', data: { effort: this._status.effort || null, effortNext: this._status.effortNext || null } });
    }
  }

  _processTurnContext(record, emit) {
    const payload = record.payload || {};
    const turnId = payload.turn_id || payload.turnId || null;
    if (turnId && turnId !== this._currentTurnId) {
      this._currentTurnId = turnId;
      this._turnModel = null;
      this.turnIndex++;
    }
    // THE TURN's OWN MODEL, apart from the pick: the wrapper's status record and the thread's settings say the pick again behind a turn's
    // start, and a turn's answers bear the model they ran on (row B-a134, 主开发 r16910)
    if (payload.model) this._status.model = this._turnModel = payload.model;
    // THE TURN'S effort (turn_context.effort, codex 0.149+ and the wrapper's
    // live twin). A record that names one also settles the pending question:
    // `effort_next` present = a re-pick is waiting for the next turn, absent =
    // nothing is (2.369.62 — the wrapper states both).
    if (payload.effort) {
      const next = payload.effort_next || payload.effortNext || null;
      this._noteEffort(String(payload.effort), next ? String(next) : null, emit);
    }
    if (payload.approval_policy || payload.approvalPolicy || payload.permissionMode) {
      this._status.permissionMode = payload.permissionMode || payload.approval_policy || payload.approvalPolicy;
    }
    if (payload.model_context_window || payload.modelContextWindow) {
      this._status.contextWindow = payload.model_context_window || payload.modelContextWindow;
    }
    if (emit && !this._seenInit) {
      this._seenInit = true;
      const msg = this._create({
        role: 'system',
        content: [{
          type: 'system_info',
          text: `Model: ${this._status.model || 'unknown'}`,
          initData: {
            model: this._status.model || '',
            permissionMode: this._status.permissionMode || '',
            slashCommands: this._status.slashCommands || [],
          },
        }],
      });
      this._initMsgId = msg.id;
      this._emit({ op: 'create', message: msg });
    }
  }

  _processWrapperMeta(record, emit) {
    const payload = record.payload || {};
    this._adoptThreadId(payload.threadId, { replace: true }); // the wrapper's own record names the file it writes NOW (arrives before the first token_count; re-points the default on a mid-life thread/fork, constructor id or not)
    if (Array.isArray(payload.slashCommands)) {
      this._status.slashCommands = payload.slashCommands.slice(0, 32).map(String);
      // The init card may already exist (boot wrapper_meta / session_meta came
      // first): patch its initData in place so the chat-input autocomplete
      // learns the commands, and tell live clients.
      const init = this._initMsgId ? this.messageIndex.get(this._initMsgId) : null;
      const initData = init?.content?.[0]?.initData;
      if (initData) {
        initData.slashCommands = this._status.slashCommands;
        if (emit) this._emit({ op: 'edit', id: init.id, fields: { content: init.content } });
      }
      // The ONE command-list op (§2.6), same shape as the claude and ACP
      // normalizers: the `edit` above updates a REBUILT history, but a
      // complete system card is not re-rendered live, so on its own it never
      // reaches the composer. codex declares no terminal-bound subset.
      if (emit) this._emit({ op: 'meta', subtype: 'slash-commands', data: { commands: this._status.slashCommands, terminal: [] } });
    }
    if (payload.threadId || payload.historyMode) this._noteHistoryKind(payload.historyMode, emit);
    if (payload.model) this._status.model = payload.model;
    if (payload.permissionMode) this._status.permissionMode = payload.permissionMode;
    if (payload.contextWindow) this._status.contextWindow = payload.contextWindow;
    // The wrapper's own effort pair — the FALLBACK that makes a mid-turn attach
    // honest (2.369.62): the buffer may hold no turn_context yet (a session
    // attached between boot and the first turn), and after a re-pick this is
    // the record that carries the pending value.
    if (payload.effort || payload.effortNext !== undefined) {
      this._noteEffort(payload.effort ? String(payload.effort) : null,
        payload.effortNext === undefined ? undefined : (payload.effortNext || null), emit);
    }
    if (emit && !this._seenInit && (payload.model || payload.permissionMode)) {
      this._seenInit = true;
      const msg = this._create({
        role: 'system',
        content: [{
          type: 'system_info',
          text: `Model: ${payload.model || 'unknown'}`,
          initData: {
            model: payload.model || '',
            permissionMode: payload.permissionMode || '',
            slashCommands: this._status.slashCommands || [],
          },
        }],
      });
      this._initMsgId = msg.id;
      this._emit({ op: 'create', message: msg });
    }
  }

  _processResponseItem(item, emit) {
    const type = item.type;
    if (type !== 'message' || item.role !== 'user') this._turnNamed(this._itemTurn = turnOfItem(item));   // B-437e unit 3a (a message's own turn: _noteTurnOf)
    if (type === 'message') return this._processResponseMessage(item, emit);
    if (type === 'function_call') return this._processFunctionCall(item, emit);
    if (type === 'custom_tool_call') return this._processCustomToolCall(item, emit);
    // dynamic tools (plugins/browser — DynamicToolCallItem in the binary) ride
    // the same card pipeline; unrouted they rendered nothing or raw
    if (type === 'dynamic_tool_call') return this._processCustomToolCall(item, emit);
    if (type === 'dynamic_tool_call_output') return this._processFunctionCallOutput(item, emit);
    if (type === 'function_call_output') return this._processFunctionCallOutput(item, emit);
    // custom_tool_call has ALWAYS been routed but its output twin never was
    // (2.368.15 codex audit: 84 custom_tool_call_output records in one real
    // session were dropped wholesale — 52 tool cards stuck "pending" forever,
    // the codex flavor of the forever-running card).
    if (type === 'custom_tool_call_output') return this._processFunctionCallOutput(item, emit);
    if (type === 'reasoning') return this._processReasoningItem(item, emit);
    // 0.153 multi-agent v2 chatter (sub-agent ↔ root) — an 'agent' fold-kind card
    if (type === 'agent_message') return this._processAgentMessageItem(item, emit);
    // older Responses-API items that were silently dropped: each is real work
    // the model did, rendered as a COMPLETE card in its fold kind
    if (type === 'web_search_call') return this._processWebSearchCallItem(item, emit);
    if (type === 'tool_search_call') return this._processCustomToolCall({ ...item, name: 'tool_search', input: item.arguments ?? item.input ?? '' }, emit);
    if (type === 'tool_search_output') return this._processFunctionCallOutput({ ...item, output: item.output ?? (Array.isArray(item.tools) ? item.tools.map((t) => t?.name || '').filter(Boolean).join(', ') : '') }, emit);
    if (type === 'local_shell_call') return this._processCustomToolCall({ ...item, name: 'local_shell', input: item.action ?? {} }, emit);
    if (type === 'image_generation_call') return this._processImageGenEvent({ call_id: item.call_id || item.id || this._ownCall(), prompt: item.prompt || item.revised_prompt || '', path: item.saved_path || item.savedPath || '', status: item.status || '' }, emit);
    if (SKIPPED_RESPONSE_ITEM_TYPES.has(type)) return;
    this._noteUnknown('response_item', type, item, emit);
  }

  // ── B-7473: sub-agent ↔ root chatter ──
  // `agent_message` response items are the multi-agent v2 mail: author and
  // recipient are agent PATHS (/root/water_research → /root), the payload
  // rides an encrypted_content block and the visible part is the input_text
  // envelope ("Message Type: … / Sender: … / Payload:"). The wrapper writes
  // the LIVE twin of the same fact (a child's item/completed agentMessage, or
  // an own-thread agentMessage that starts with the envelope) with
  // content:[output_text] and msg_type set.
  //
  // Rendering rule (the owner's report — a sub-agent's FINAL_ANSWER read as
  // the root agent's own reply, twice):
  //   inbound + PLAINTEXT  → a distinct, ATTRIBUTED sub-agent report card
  //   everything else      → a one-line collab row (coalesced with its peers)
  // Neither is ever an assistant bubble, and an encrypted blob is never shown.
  _processAgentMessageItem(item, emit) {
    const parts = asArray(item.content);
    const visible = parts.filter((b) => b && (b.type === 'input_text' || b.type === 'output_text' || b.type === 'text')).map((b) => b.text || '').join('').trim();
    const encBlob = parts.map((b) => (b && (typeof b.encrypted_content === 'string' ? b.encrypted_content : (b.type === 'encrypted_content' ? (b.text || b.data || '') : ''))) || '').find((x) => x) || '';
    const encrypted = parts.some((b) => b && (b.type === 'encrypted_content' || typeof b.encrypted_content === 'string')) || !!item.encrypted;
    const envelope = parseAgentEnvelope(visible);
    const author = String(item.author || envelope?.sender || '');
    const own = this._status.agentPath || '/root';
    const dir = author && author !== own ? 'in' : 'out';
    const msgType = String(item.msg_type || item.msgType || envelope?.msgType || (item.phase === 'final_answer' ? 'FINAL_ANSWER' : 'MESSAGE'));
    const body = (envelope ? envelope.body : visible).trim();
    // absAgentPath on BOTH legs: an envelope's `taskName` (and some recipient
    // fields) are bare names, the author is an absolute path — one identity
    const other = absAgentPath(dir === 'in' ? author : String(item.recipient || envelope?.taskName || ''), own);
    const row = {
      dir,
      agentPath: other,
      agentName: agentName(other),
      msgType,
      encrypted,
      threadId: this._status.subagents[other] || String(item.thread_id || item.threadId || '') || null,
      target: dir === 'out' ? other : '',
    };
    // TWIN DEDUP: the live record (wrapper, id msg_…) and the rollout record
    // (id amsg_…) are the SAME message with different ids and different
    // framing — id first, then the CONTENT leg within the turn.
    //
    // The content leg only exists where there IS content (B-7473 integration 2026-09-06, measured on
    // the owner's real root rollout): an ENCRYPTED inter-agent message has body
    // '' and msgType 'MESSAGE' for EVERY message, so a
    // (turn, author, msgType, body) key collapses every message an agent sent in
    // a turn into one — the verifier measured 101 of 140 encrypted messages
    // silently dropped; a re-measure of the SAME (still-growing) rollout at 3648
    // records says 120 of 168. All of them carry distinct ids AND distinct blobs,
    // so the id leg never fired. An encrypted message therefore dedupes by ID, plus a
    // discriminator taken from the fernet blob's first 32 chars (version +
    // timestamp + IV — distinct per message) so a re-read of the same record
    // still collapses if its id is ever missing.
    const idKey = item.id || item.item_id ? `id:${item.id || item.item_id}` : '';
    const contentKey = body
      ? `t${this.turnIndex}:${author}:${msgType}:${body.slice(0, 400)}`
      : (encBlob ? `t${this.turnIndex}:${author}:${msgType}:enc:${encBlob.slice(0, 32)}` : '');
    if ((idKey && this._agentMsgSeen.has(idKey)) || (contentKey && this._agentMsgSeen.has(contentKey))) return;
    if (idKey) this._agentMsgSeen.set(idKey, 1);
    if (contentKey) this._agentMsgSeen.set(contentKey, 1);
    // bounded: a twin's two copies are minutes apart at most (the merge sorts
    // by timestamp), so an old key can never be needed again
    while (this._agentMsgSeen.size > 4000) this._agentMsgSeen.delete(this._agentMsgSeen.keys().next().value);

    if (dir === 'in' && !encrypted && body) {
      this._createCollabReport(row, body, emit);
      return;
    }
    this._pushCollabRow(row, emit);
  }

  /**
   * A sub-agent REPORT: the plaintext payload a child sent home. role 'tool',
   * rendered with an attribution header and the body as markdown — the renderer
   * never confuses it with an assistant reply.
   *
   * collapseKind 'report', NOT 'agent' (B-7473 integration 2026-09-06): a report is the CONTENT the
   * owner opened the window to read (the child's FINAL_ANSWER), while the
   * one-line rows are orchestration noise. 'agent' is in the default
   * chat.collapseKinds, so a report folded away by default and the owner had to
   * expand the run to find the answer. 'report' is offered in the settings list
   * but ships UNCHECKED — a user who wants the quiet view can tick it.
   */
  _createCollabReport(row, body, emit) {
    this._stampRowTime(row);
    const toolCallId = `collab:${row.agentPath || 'agent'}:${this._drawn}`;
    const msg = this._create({
      role: 'tool',
      status: 'complete',
      content: [{ type: 'tool_result', toolCallId, toolName: 'Sub-agent report', input: { agent: row.agentPath, type: row.msgType }, output: body, status: 'ok' }],
      toolCallId,
      toolName: 'Sub-agent report',
      toolStatus: 'ok',
      collapseKind: 'report',
    });
    msg.collab = { ...row, report: true, rows: [row] };
    if (emit) this._emit({ op: 'create', message: msg });
    return msg;
  }

  /**
   * Every collab row carries WHEN it happened and where that clock came from —
   * the live progress readout (head "last 4s ago", the frozen span, the run
   * label) is derived from these and nothing else. ONE stamper for all four row
   * producers (agent_message in/out, spawn/send/wait calls, SubAgentActivity):
   * a row built without a time would silently drop out of every span.
   */
  _stampRowTime(row) {
    if (!row || Number(row.ts) > 0) return row;
    row.ts = this._currentTs || Date.now();
    row.tsKind = this._currentTsKind || 'arrival';
    return row;
  }

  /**
   * A one-line collab row. CONSECUTIVE rows coalesce into ONE message (the
   * orchestration of a dozen sub-agents otherwise buries the conversation):
   * the last message is edited in place, live and on rebuild alike.
   */
  _pushCollabRow(row, emit) {
    this._stampRowTime(row);
    const last = this.messages[this.messages.length - 1];
    if (last && last.collab && !last.collab.report && last.turnIndex === this.turnIndex) {
      last.collab.rows.push(row);
      const output = collabSummaryText(last.collab);
      last.content = [{ ...(last.content?.[0] || {}), output, status: 'ok' }];
      // `status` rides the edit ON PURPOSE: ChatView._onEditMessage only
      // RE-RENDERS the element for a terminal status — a content-only edit
      // updates the stored message and leaves the DOM showing the old row
      // (the message is already complete; this changes no state).
      if (emit) this._emit({ op: 'edit', id: last.id, fields: { status: 'complete', content: last.content, collab: last.collab } });
      return last;
    }
    const toolCallId = `collab:${row.agentPath || row.target || 'agent'}:${this._drawn}`;
    const msg = this._create({
      role: 'tool',
      status: 'complete',
      content: [{ type: 'tool_result', toolCallId, toolName: 'Sub-agent', input: {}, output: collabSummaryText(row), status: 'ok' }],
      toolCallId,
      toolName: 'Sub-agent',
      toolStatus: 'ok',
      collapseKind: 'agent',
    });
    msg.collab = { ...row, rows: [row] };
    if (emit) this._emit({ op: 'create', message: msg });
    return msg;
  }

  /**
   * Learn (and remember) a child's agentPath → thread id.
   *
   * The BELT (round-5): rows are built through absAgentPath, so a row and this
   * map agree by construction — but a carrier we have not met yet could still
   * hand us a BARE name, and a row with no thread id has no click-through at
   * all. So the back-fill also matches a row whose own path carries NO '/'
   * against this key's last segment. Deliberately one-directional: an absolute
   * row path must match EXACTLY (two different parents may each have a child
   * called `research`, and mapping one onto the other's thread would open the
   * wrong conversation — a wrong answer is worse than a missing one).
   */
  _noteSubagentThread(agentPath, threadId) {
    if (!agentPath || !threadId) return;
    if (this._status.subagents[agentPath] === threadId) return;
    this._status.subagents = { ...this._status.subagents, [agentPath]: threadId };
    const leaf = agentName(agentPath);
    const matches = (p) => !!p && (p === agentPath || (!p.includes('/') && p === leaf));
    // back-fill rows already rendered for this agent (the spawn row is written
    // before SubAgentActivity names the thread)
    for (const m of this.messages) {
      if (!m.collab) continue;
      for (const r of m.collab.rows || []) {
        if (!r.threadId && matches(r.agentPath)) r.threadId = threadId;
      }
      if (!m.collab.threadId && matches(m.collab.agentPath)) m.collab.threadId = threadId;
    }
  }

  // goalState / queueState / queuePublished / queueVerbsPublished = MessageWindow's.

  /** Stamp the queue chip on the user bubble a queued message belongs to.
   *  Returns false when there is no such bubble (peer messages carry no
   *  webui_msg_id) — the caller then falls back to a visible system notice, so
   *  a queued message is never silent. */
  _stampQueueChip(msgId, state, emit) {
    if (!msgId) return false;
    const id = this.userMessageIds.get(String(msgId));
    const msg = id ? this.messageIndex.get(id) : null;
    if (!msg) return false;
    if (msg.queueState === state) return true;
    msg.queueState = state;
    if (state === 'queued') this._queuedMsgIds.add(String(msgId)); else this._queuedMsgIds.delete(String(msgId));
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { queueState: state } });
    return true;
  }

  /** STAMP THE ID ON THE MESSAGE ITSELF, not only into the side map:
   *  `userMessageIds` never leaves the server, while the queue chip on the
   *  CLIENT has to join a rendered bubble back onto its queue row. A map the
   *  client cannot see is not an identity (round-1 review: every chip click
   *  answered "no longer queued" because the bubble carried no id). Both
   *  identities land in the same field — the client asks "which queue row is
   *  this bubble", never "who minted the id". */
  _stampUserIdentity(msg, id) {
    if (!id) return;
    msg.webuiMsgId = String(id);
    this.userMessageIds.set(String(id), msg.id);
    const said = this._turnSaid.get(String(id)); if (said) this._joinTurn(msg, said.turnId, said.began, false);
  }

  // ── WHICH TURN A CARD BELONGS TO (B-437e unit 3a) ── a take-back in Codex is by TURN, and a card's OWN turn says whether it goes, never its
  // place on the page: a message that waits is drawn above the answer of the turn that runs, and belongs to none yet. A card that is no
  // message belongs to the turn that runs when it is drawn. A message belongs to the turn its evidence names: its record's metadata (the
  // program's own copy; ours has it from the merge), or the wrapper's `user_turn`, which may come before its bubble or after it. On the
  // message itself: `turnId` = that turn BEGAN with it, so a take-back may name it; `startsTurn: false` = it joined one (steered) or its words
  // are the program's, no place to go back to. A turn whose begin was not read says neither. A card drawn while a take-back is out, and no turn
  // begun since the ask, is of none (unit 3b: a Stop's line, a refusal's): the turns that may go were over when it was drawn.
  _turnOf(msg) { return msg.turnId || this._inTurn.get(msg.id) || ''; }
  _placeOf(turnId) { return (this._turns.get(turnId) || {}).n; }
  _drawnInTurn(id) {
    const turn = this._itemTurn || (this._askedIn === this._turnNow && this.rewindAskedOut() ? '' : this._turnNow);
    if (turn) this._inTurn.set(id, turn);
    if (!this._itemTurn && this._drawnSince.length < 500) this._drawnSince.push(id);
  }
  /** a record of a turn, never a waiting message, names it: an item, its end. THE WRAPPER'S OUTPUT IS A RING of the newest 800 KB, so a long
   *  turn's begin may be gone from it, and after a take-back it is in no file: then its own records say that it runs, and what was drawn since
   *  the last record that named a turn (its words as they came in, which name none) is its own */
  _turnNamed(turnId) {
    if (!turnId) return;
    const row = this._turns.get(turnId);
    if (turnId !== this._turnNow && !(row && row.gone) && (!this._turnNow || beganAfter(turnId, this._turnNow, (t) => this._placeOf(t)))) {
      for (const id of this._drawnSince) this._inTurn.set(id, turnId);
      this._turnNow = turnId;
    }
    this._drawnSince.length = 0;
  }
  _turnBegun(turnId, emit) {
    const row = this._turnRow(turnId);
    if (row.n === undefined) { row.n = ++this._turnN; row.gone = false; }   // read after a take-back, so none of what it took
    this._turnNow = turnId; this._drawnSince.length = 0;
    for (const [id, began] of row.awaits.splice(0)) { const m = this.messageIndex.get(id); if (m) this._joinTurn(m, turnId, began, emit); }
  }
  _turnRow(turnId) {
    let row = this._turns.get(turnId);
    if (!row) { this._turns.set(turnId, row = { n: undefined, opened: false, gone: false, awaits: [] }); if (this._turns.size > 1000) this._turns.delete(this._turns.keys().next().value); }
    return row;
  }
  _joinTurn(msg, turnId, began, emit) {
    if (turnId) this._inTurn.set(msg.id, turnId);
    if (typeof began !== 'boolean' || msg.turnId || msg.startsTurn === false) return;
    const fields = began ? { turnId } : { startsTurn: false };
    Object.assign(msg, fields);
    if (emit) this._emit({ op: 'edit', id: msg.id, fields });
  }
  /** one record in a user's place and what it says of its turn. `msg` null: it draws none (a goal's words). `ours`: a copy written before the
   *  message ran, so without the merge's word (`webui_began`: src/codex-session-store.js) it says nothing; WITH it the turn may still lie
   *  ahead (the merge knows how the story ends), and the message belongs to it from its begin on: a take-back read before that is not its own.
   *  The program's own copies stand in the program's own order: the first one of a turn is what it began with */
  _noteTurnOf(item, msg, ours = false) {
    const named = turnOfItem(item); if (!ours) this._turnNamed(named);
    const row = named ? this._turnRow(named) : null, md = item.internal_chat_message_metadata_passthrough;
    let began = programsOwn(item) ? false : md && typeof md.webui_began === 'boolean' ? md.webui_began : !ours && row && row.n !== undefined ? !row.opened : null;
    if (row && began === true && !personSendIdOf(item) && isReminder(item)) { row.reminder = true; began = false; }   // VibeSpace's own words: no place to go back to
    if (row && (ours ? began === true : opensTurn(item))) row.opened = true;   // a copy of ours stands where it was sent, not where it went in
    if (msg && ours && row && row.n === undefined && typeof began === 'boolean') { row.awaits.push([msg.id, began]); return; }
    if (msg) this._joinTurn(msg, named || (ours ? '' : this._turnNow), began, false);
  }
  _processUserTurn(event, emit) {
    const id = String(event.msg_id || ''), turnId = String(event.turn_id || ''), began = typeof event.began === 'boolean' ? event.began : null;   // null: the wrapper did not read that turn's begin
    if (!id || !turnId) return;
    this._turnSaid.set(id, { turnId, began }); if (this._turnSaid.size > 500) this._turnSaid.delete(this._turnSaid.keys().next().value);
    if (began) this._turnRow(turnId).opened = true;
    const msg = this.messageIndex.get(this.userMessageIds.get(id));
    if (msg) this._joinTurn(msg, turnId, began, emit);
  }

  _processResponseMessage(item, emit) {
    const role = item.role;
    // Detect Codex thread goal auto-continue messages (role=developer or user with goal context)
    if (role === 'developer' || role === 'user') {
      const text = asArray(item.content).map(b => b.text || '').join('');
      if (text.includes('Continue working toward the active thread goal') && !personSendIdOf(item)) {   // 主开发 r11504 (a NAMED EXCEPTION): a person's send that holds the sentence is never the goal's continue
        this._goalActive = true;
        const match = text.match(/<(?:untrusted_)?objective>\s*([\s\S]*?)\s*<\/(?:untrusted_)?objective>/);
        if (match) this._goalCondition = match[1].trim();
        if (role === 'user') return this._noteTurnOf(item, null); // Don't render as user message
      }
      if (role === 'developer') return this._noteTurnOf(item, null);
    }
    if (role === 'user') {
      // THE MESSAGE THIS ITEM MAKES (lane minimap-person-rows r2): userItemOf above — the huge-session scan asks the same function
      const u = userItemOf(item, { conv: this._recordThreadId || this._threadId, at: this._currentTsKind === 'record' ? this._currentTs : null });
      if (!u) return;
      const { content, webuiMsgId, queueMsgId, peer } = u;
      // Peer / notification record (rpc-queue lane live, rollout on rebuild)
      // → the labelled peer card, never an anonymous "You" bubble. NO
      // _finalizeStreaming here: a queued peer message is recorded while a
      // turn is still streaming, and closing its open streams fragmented the
      // active reply (the 2.368.16 class) — the turn's own task_complete
      // finalizes. Typed records (webuiMsgId) never take this branch.
      if (peer) {
        this.turnIndex++;
        const msg = this._create({ role: 'user', status: 'complete', content, turnIndex: this.turnIndex });
        Object.assign(msg, u.stamps); // originKind 'peer-message', the name, the PATH, the group, the channel (userItemOf)
        this._stampUserIdentity(msg, queueMsgId);
        this._noteTurnOf(item, msg, !!queueMsgId);
        if (emit) this._emit({ op: 'create', message: msg });
        return;
      }
      // A record for an INHERITED queue submission exists ONLY mid-turn (a
      // steer injects into the RUNNING turn; a drained item's turn has just
      // started with nothing open yet), so it must not close the streams the
      // way a typed send does: finalizing here cut the agent's reply in two —
      // measured, and the same 2.368.16 fragmentation the peer branch above
      // exists to avoid. A typed record keeps finalizing where no turn runs: it
      // BEGINS one. While one runs it went into it, or waits behind it: what the
      // agent is writing goes on in its own card, above that line (主开发 r19400: its
      // first letters stood there as a whole text for good, and the text once more below).
      if ((!queueMsgId || webuiMsgId) && !this._turnRunning) this._finalizeStreaming(emit);
      const identity = webuiMsgId || queueMsgId;
      if (identity) {
        const existingId = this.userMessageIds.get(String(identity));
        const existing = existingId ? this.messageIndex.get(existingId) : null;
        if (existing) {
          existing.content = content;
          existing.status = 'complete';
          existing.webuiMsgId = String(identity);
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content, status: 'complete', webuiMsgId: existing.webuiMsgId } });
          return;
        }
      }
      this.turnIndex++;
      const msg = this._create({ role: 'user', content, turnIndex: this.turnIndex });
      Object.assign(msg, u.stamps); // VibeSpace's continue prompt after a wall — labelled, not "you typed this" (2.369.32; userItemOf)
      // …and a bubble that does not CLOSE the turn's open streams must not be a
      // turn BOUNDARY for the backward scan either (round 2): skipping the
      // finalize while still stopping the scan left a reply that was open when
      // the turn ended stranded at 'streaming' forever — a phantom spinner on a
      // dead, read-only conversation. Same exemption, same reason, as the peer
      // card on the line that reads this flag.
      if (queueMsgId && !webuiMsgId) msg.midTurn = true;
      this._stampUserIdentity(msg, identity);
      this._noteTurnOf(item, msg, !!identity);
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }

    if (role === 'assistant') {
      const text = asArray(item.content).filter((block) => block.type === 'output_text').map((block) => block.text || '').join('');
      if (!text) return;
      // The rollout JSONL copy carries the item id under `id` (the wrapper's
      // buffer copy uses item_id) — both must resolve to the same stream key
      // as the agent_message_delta events, else the finalized message can't
      // find the streamed one and renders the same text twice.
      const streamKey = item.item_id || item.itemId || item.id || item.phase || this._currentTurnId || 'assistant';
      const existingId = this.streamingAgentMessages.get(streamKey);
      if (existingId) {
        const existing = this.messageIndex.get(existingId);
        if (existing) {
          existing.content = [{ type: 'text', text }];
          existing.status = 'complete';
          if (cutOff(item)) existing.backendMeta = { ...existing.backendMeta, cutOff: true };
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content, status: 'complete', ...(cutOff(item) ? { backendMeta: existing.backendMeta } : {}) } });
          this.streamingAgentMessages.delete(streamKey);
          return;
        }
      }
      const msg = this._create({
        role: 'assistant',
        status: 'complete',
        content: [{ type: 'text', text }],
        backendMeta: { phase: item.phase || null, ...(cutOff(item) ? { cutOff: true } : {}) },   // row B-1970: the page says so under it
      });
      if (emit) this._emit({ op: 'create', message: msg });
    }
  }

  _processReasoningItem(item, emit) {
    const summaryText = flattenContentText(item.summary) || flattenContentText(item.content);
    if (!summaryText) return;
    // If a streaming reasoning message exists for this item, finalize it
    // instead of creating a duplicate.
    const itemId = item.item_id || item.id;
    if (itemId) {
      const existingId = this.streamingReasoningMessages.get(itemId);
      if (existingId) {
        const existing = this.messageIndex.get(existingId);
        if (existing) {
          existing.content = [{ type: 'thinking', text: summaryText }];
          existing.status = 'complete';
          this.streamingReasoningMessages.delete(itemId);
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content, status: 'complete' } });
          return;
        }
      }
    }
    const msg = this._create({ role: 'assistant', content: [{ type: 'thinking', text: summaryText }] });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  // ONE card per call_id (2.369.43): the wrapper's buffer copy and codex's own
  // rollout copy of the same call serialize differently (view_image: the stub
  // records {path}, the rollout {path, detail}) so the merge fingerprint keeps
  // BOTH — a second card for a known id used to leave the first pending
  // forever. A known id learns any input the twin adds; no new card.
  _absorbTwinCall(toolCallId, parsedInput, emit) {
    const msgId = this.toolCallMessageIds.get(toolCallId);
    const existing = msgId ? this.messageIndex.get(msgId) : null;
    if (!existing) return false;
    const block = existing.content?.[0];
    if (block && parsedInput && typeof parsedInput === 'object' && !Array.isArray(parsedInput)) {
      const merged = mergeToolInput(block.input, parsedInput);
      if (JSON.stringify(merged) !== JSON.stringify(block.input)) {
        block.input = merged;
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content } });
      }
    }
    return true;
  }

  /**
   * A collaboration tool call (spawn_agent / send_message / followup_task /
   * wait …) → a one-line collab row instead of a tool card. The `message`
   * argument is an encrypted blob upstream, so a card would show a 3KB fernet
   * string as "input"; the row shows WHO and WHAT KIND, and says the payload
   * was withheld. Returns true when the call was consumed.
   */
  _processCollabToolCall(item, rawInput, emit) {
    const name = String(item.name || '');
    const dir = COLLAB_TOOL_DIRS[name];
    if (!dir) return false;
    const input = safeJsonParse(typeof rawInput === 'string' ? rawInput : JSON.stringify(rawInput ?? ''), null) || (rawInput && typeof rawInput === 'object' ? rawInput : {});
    const toolCallId = item.call_id || item.callId || this._ownCall();
    // absAgentPath: the outbound call's `task_name` is BARE — every other
    // carrier names the same child absolutely (see the helper's essay)
    const target = absAgentPath(String(input.task_name || input.target || input.agent_path || input.agentPath || ''), this._status.agentPath);
    const row = {
      dir,
      agentPath: target,
      agentName: agentName(target),
      nickname: String(item.agent_nickname || input.agentNickname || ''),
      msgType: COLLAB_MSG_TYPES[name] || '',
      encrypted: typeof input.message === 'string' && input.message.length > 0,
      target,
      cellId: input.cell_id != null ? String(input.cell_id) : '',
      yieldMs: Number(input.yield_time_ms) || 0, // wait: how long the root blocks for its sub-agents (shown on the row)
      threadId: this._status.subagents[target] || (Array.isArray(input.receiverThreadIds) ? input.receiverThreadIds[0] : null) || null,
      detail: collabDetailOf(input),
    };
    const msg = this._pushCollabRow(row, emit);
    this._collabByCall.set(toolCallId, { msgId: msg.id, row, turn: this.turnIndex });
    // DURABLE marker (the _collabByCall entry is deleted when the call's output
    // arrives): a SubAgentActivity record carrying this same id is this row's
    // own twin, in either arrival order — see _processSubAgentActivity.
    this._collabSeen.add('call:' + toolCallId);
    // bounded: a call whose output never arrives (interrupted turn) would
    // otherwise pin its row object for the manager's lifetime
    while (this._collabByCall.size > 2000) this._collabByCall.delete(this._collabByCall.keys().next().value);
    return true;
  }

  /** `own`: drawn from a line that says more of it than its call (`_drawInner`) */
  _processFunctionCall(item, emit, own = false) {
    if (!emit && item.name === 'wait') this._scripts.looksAt(item.call_id || item.callId, (safeJsonParse(item.arguments, null) || {}).cell_id);
    if (this._processCollabToolCall(item, item.arguments, emit)) return;
    const toolCallId = item.call_id || item.callId || this._ownCall();
    const parsedInput = parseToolInput(item.name, item.arguments);
    if (this._absorbTwinCall(toolCallId, parsedInput, emit)) return;
    const toolName = formatToolName(item.name || 'tool');
    const msg = this._create({
      role: 'tool',
      status: 'pending',
      content: [{ type: 'tool_call', toolCallId, toolName, input: parsedInput }],
      toolCallId,
      toolName,
      toolStatus: null,
      collapseKind: collapseKindOf(item.name),
    });
    this.pendingToolCalls.set(toolCallId, { msgId: msg.id, rawName: item.name || toolName });
    if (collapseKindOf(item.name) === 'bash') this._cmdOpen.add(toolCallId);   // r14303: a command call (exec_command, shell, write_stdin …)
    this.toolCallMessageIds.set(toolCallId, msg.id);
    if (emit) this._emit({ op: 'create', message: msg });
    else if (CODE.isInner(toolCallId) && !own) this._scriptDid(toolCallId, { at: this._currentTs, live: true });   // (as the chat was told of it)
  }

  _processCustomToolCall(item, emit) {
    const rawInput0 = item.input ?? item.arguments ?? '';
    if (this._processCollabToolCall(item, rawInput0, emit)) return;
    if (this._scripts.went(item.call_id)) return;   // (told again by a file that went on from another one)
    const toolCallId = item.call_id || item.callId || this._ownCall();
    const rawInput = item.input ?? item.arguments ?? '';
    const parsedInput = parseToolInput(item.name, rawInput);
    if (this._absorbTwinCall(toolCallId, parsedInput, emit)) return;
    const toolName = formatToolName(item.name || 'tool');
    const msg = this._create({
      role: 'tool',
      status: 'pending',
      content: [{ type: 'tool_call', toolCallId, toolName, input: parsedInput }],
      toolCallId,
      toolName,
      toolStatus: null,
      collapseKind: collapseKindOf(item.name),
    });
    this.pendingToolCalls.set(toolCallId, { msgId: msg.id, rawName: item.name || toolName });
    if (collapseKindOf(item.name) === 'bash') this._cmdOpen.add(toolCallId);   // r14303: a command call (exec_command, shell, write_stdin …)
    this.toolCallMessageIds.set(toolCallId, msg.id);
    if (emit) this._emit({ op: 'create', message: msg });
    else if (item.name === 'exec' && typeof rawInput === 'string') this._scripts.begins(toolCallId, msg, rawInput, this._currentTs);
  }

  _finalizeToolCall(toolCallId, { output, isError, extraInput = null, rawName = 'tool', images = null }, emit) {
    const pending = this.pendingToolCalls.get(toolCallId);
    const msgId = pending?.msgId || this.toolCallMessageIds.get(toolCallId);
    const toolName = formatToolName(pending?.rawName || rawName || 'tool');
    const nextStatus = isError ? 'error' : 'complete';
    const nextToolStatus = isError ? 'error' : 'ok';
    // lifted image metadata ({mediaType, bytes}[], claude parity) — never bytes
    const imagesField = Array.isArray(images) && images.length ? { images } : {};

    if (!msgId) {
      const msg = this._create({
        role: 'tool',
        status: nextStatus,
        content: [{
          type: 'tool_result',
          toolCallId,
          toolName,
          input: extraInput || {},
          output: typeof output === 'string' ? output : '',
          status: isError ? 'error' : 'ok',
          ...imagesField,
        }],
        toolCallId,
        toolName,
        toolStatus: nextToolStatus,
        collapseKind: collapseKindOf(pending?.rawName || rawName),
      });
      this.toolCallMessageIds.set(toolCallId, msg.id);
      if (emit) this._emit({ op: 'create', message: msg });
      this.pendingToolCalls.delete(toolCallId);
      return;
    }

    const existing = this.messageIndex.get(msgId);
    if (!existing) {
      this.pendingToolCalls.delete(toolCallId);
      return;
    }

    const currentBlock = existing.content?.[0] || {};
    const nextInput = mergeToolInput(currentBlock.input, extraInput);
    const nextOutput = (typeof output === 'string' && output.length > 0)
      ? output
      : (currentBlock.output || '');
    existing.status = nextStatus;
    existing.toolStatus = nextToolStatus;
    existing.content = [{
      type: 'tool_result',
      toolCallId,
      toolName: existing.toolName || toolName,
      input: nextInput,
      output: nextOutput,
      status: isError ? 'error' : 'ok',
      ...(Array.isArray(currentBlock.images) && currentBlock.images.length ? { images: currentBlock.images } : {}),
      ...imagesField,
    }];
    if (emit) {
      this._emit({
        op: 'edit',
        id: existing.id,
        fields: { status: existing.status, toolStatus: existing.toolStatus, content: existing.content },
      });
    }
    this.pendingToolCalls.delete(toolCallId);
  }

  _processFunctionCallOutput(item, emit) {
    const toolCallId = item.call_id || item.callId;
    if (!toolCallId) return;
    this._cmdOpen.delete(toolCallId);   // r14303: its command ended
    const script = emit ? null : this._scripts.says(toolCallId, item.output, this._currentTs); if (script) { this._scriptsGo(script.gone); if (script.its.id === toolCallId && script.its.gone) return; }
    else if (!emit && this._lateEnds.delete(toolCallId) && CODE.saysNothing(item.output)) return;
    // A collab call's output is either empty (send_message / followup_task) or
    // the spawned agent's PATH ({"task_name":"/root/water_research"}) — never
    // a message body. It enriches the row; it never becomes a card, and the
    // `wait` output (a truncated base64 image in real rollouts) never renders.
    const collab = this._collabByCall.get(toolCallId);
    if (collab) {
      this._collabByCall.delete(toolCallId);
      const parsed = typeof item.output === 'string' ? safeJsonParse(item.output, null) : null;
      const spawned = parsed && typeof parsed === 'object' ? absAgentPath(String(parsed.task_name || parsed.agent_path || ''), this._status.agentPath) : '';
      if (spawned && spawned !== collab.row.agentPath) {
        collab.row.agentPath = spawned;
        collab.row.agentName = agentName(spawned);
        collab.row.target = collab.row.target ? spawned : collab.row.target;
        if (this._status.subagents[spawned]) collab.row.threadId = this._status.subagents[spawned];
        const msg = this.messageIndex.get(collab.msgId);
        if (msg) {
          if (msg.collab && !msg.collab.rows.length) msg.collab.rows = [collab.row];
          if (msg.collab && msg.collab.rows[0] === collab.row) Object.assign(msg.collab, collab.row);
          msg.content = [{ ...(msg.content?.[0] || {}), output: collabSummaryText(msg.collab) }];
          if (emit) this._emit({ op: 'edit', id: msg.id, fields: { status: 'complete', content: msg.content, collab: msg.collab } });
        }
      }
      return;
    }
    // custom_tool_call_output carries output as an ARRAY of {type:'input_text',
    // text} blocks (real rollout shape) — join the text instead of dumping a
    // JSON blob into the card.
    // BINARY NEVER ENTERS A CARD (the 2.369.35 law, codex twin): a view_image
    // output twin in the rollout is [{type:'input_image', image_url:'data:…'}]
    // — lifted to {mediaType, bytes} + a one-line marker, exactly like the
    // claude normalizer's splitToolResultContent; the renderer draws the file.
    let raw = item.output;
    if (typeof raw === 'string' && /^mcp__/.test((this.messageIndex.get(this.toolCallMessageIds.get(toolCallId)) || {}).toolName || '')) { const form = safeJsonParse(raw, null); if (form && Array.isArray(form.content)) raw = mcpWords(form); }
    const images = [];
    // lane chat-attachments-persist (the cut): each picture's PLACE in its record — the rollout (tx), the output's call_id
    // (key), its ordinal among the output's pictures — so the view draws it FROM THE RECORD (src/transcript-picture.js)
    const placeTx = this._recordThreadId || this._threadId, placeKey = typeof item.call_id === 'string' ? item.call_id : null;
    const PLACE_RE = /^[A-Za-z0-9_-]{1,128}$/;
    const placeOk = !!(placeTx && placeKey && PLACE_RE.test(placeTx) && PLACE_RE.test(placeKey));
    let pictureN = 0;
    const output = typeof raw === 'string' ? raw
      : Array.isArray(raw) ? raw.map((b) => {
        if (b && typeof b === 'object' && b.type === 'input_image' && typeof b.image_url === 'string') {
          const m = /^data:([^;,]+)[;,]/.exec(b.image_url);
          const mediaType = m ? m[1] : 'image/png';
          const b64 = b.image_url.slice(b.image_url.indexOf(',') + 1);
          const bytes = Math.round(b64.length * 3 / 4);
          const n = pictureN++;
          images.push({ mediaType, bytes, ...drawnSidesOfBase64(b64), ...(placeOk && b64 ? { place: { b: 'codex', tx: placeTx, key: placeKey, n } } : {}) });
          return `[image ${mediaType} · ${Math.max(1, Math.round(bytes / 1024))} KB]`;
        }
        return b && typeof b === 'object' ? (b.text ?? '') : String(b ?? '');
      }).join('')
        : JSON.stringify(raw ?? '');
    // 主开发 r13978 C1 (B-38ce): THE PAIR THE WRAPPER WRITES TODAY — a function_call view_image, then a TEXT output «viewed <path>»,
    // both under the look's own item id (data/bin/codex-chat-wrapper.js) — IS A LIVE LOOK: its card gets its place from what it
    // already knows (the look's own id; in code mode the exec-<uuid> id the record reader binds to its call's pictures), as
    // _processViewImageEvent gives it. A wrapper started before an update keeps writing this pair, so the cure holds here, in the hub
    // r14020 H3: ONLY THE WRAPPER's OWN WORD of a look («viewed <path>») — a failed look's output is the vendor's error TEXT with no
    // error flag, and it never gets a place (the record holds no picture for it)
    if (typeof raw === 'string' && /^viewed /.test(raw) && !images.length && !item.is_error && !item.error) {
      const pend = this.pendingToolCalls.get(toolCallId);
      if (pend && pend.rawName === 'view_image') { const pl = this._lookPlace(toolCallId); if (pl) images.push({ mediaType: '', bytes: 0, place: pl }); }
    }
    const isError = !!item.is_error || !!item.error;
    this._finalizeToolCall(toolCallId, { output, isError, images }, emit);
    if (!emit && CODE.isInner(toolCallId)) this._scriptsGo(this._scripts.again(toolCallId));
  }
  /** 主开发 r13978 C1: A LOOK's PLACE in its record — its conversation and the look's OWN id (the record reader answers a direct look by
   *  its output line and a look inside a call by that call's pictures, src/transcript-picture.js), picture 0; null when either is
   *  not a plain id */
  _lookPlace(callId) {
    const tx = this._recordThreadId || this._threadId, RE = /^[A-Za-z0-9_-]{1,128}$/;
    return tx && RE.test(String(tx)) && RE.test(String(callId)) ? { b: 'codex', tx: String(tx), key: String(callId), n: 0 } : null;
  }

  // THE image-view card path — every carrier of "the agent looked at this
  // image" funnels through here, so `fileUrlToPath` is applied in exactly ONE
  // place (2.369.48). The carriers:
  //   · `function_call view_image {path}` — the wrapper's LIVE stub (plain path)
  //   · `event_msg view_image_tool_call {call_id, path}` — the ≤0.130 engine's
  //     own record; the ONLY trace when the function_call pair is absent (a
  //     history whose wrapper stub never recorded the item). Used to sit in
  //     SKIPPED_EVENT_TYPES.
  //   · `event_msg item_completed {item:{type:'ImageView', id, path}}` — the
  //     0.153.4 carrier (file:// URL), routed by _processItemCompleted.
  // ONE card per call_id either way: a KNOWN id just learns the path (the live
  // stub and the rollout copy of the same view share the `exec-…` id), an
  // unknown one becomes a complete view_image card a later output twin edits
  // in place.
  _processViewImageEvent(event, emit) {
    const toolCallId = event.call_id || event.callId;
    if (!toolCallId) return;
    const path = fileUrlToPath(typeof event.path === 'string' ? event.path : '');
    const known = this.toolCallMessageIds.has(toolCallId) || this.pendingToolCalls.has(toolCallId);
    if (known) {
      if (path) this._absorbTwinCall(toolCallId, { path }, emit);
      // a card whose CALL is known but whose output never came (the wrapper's
      // live stub with no function_call_output) still completes on the
      // rollout's ImageView item — otherwise it stayed 'pending' forever
      // (round-3 verifier A/B: master completed it, the rebase did not)
      if (!this.pendingToolCalls.has(toolCallId)) return;
    }
    // 主开发 r13558 (a): A LIVE LOOK GETS ITS PLACE FROM WHAT THE CARD ALREADY KNOWS — the record's key for a look is its output's call id (the
    // record reader's layout: the function_call_output's input_image, src/harnesses/codex.js), and this card holds that id and its
    // conversation: its place at once. While the record does not yet hold the line the route says «finding» and the page draws the path
    // meanwhile; when the record holds it, the card is the record's
    const place = this._lookPlace(toolCallId);   // r13978 C1: the one helper the pair's road shares
    this._finalizeToolCall(toolCallId, { output: `viewed ${path || 'image'}`, isError: false, extraInput: { path }, rawName: 'view_image', ...(place ? { images: [{ mediaType: '', bytes: 0, place }] } : {}) }, emit);
  }

  // ── THE IMAGE-GENERATION card path (2.369.58) ──
  // Every carrier of "the agent generated an image" funnels through here, so
  // the LIVE stream, the ROLLOUT and the thread/read fallback land on ONE card
  // shape (scripts/test-harness-honesty.mjs pins all three producers):
  //   · `event_msg item_completed {item:{type:'Extension', kind:'image_gen.generation', …}}`
  //     — the 0.153.4 rollout's own spelling, which the wrapper now MIRRORS for
  //     the live copy and codex-thread-read emits for a rollout-less thread.
  //     Same item id on every route ⇒ one card, whichever arrives first.
  //   · `response_item image_generation_call` — the ≤0.130 Responses-API shape.
  // The item's `result` (a 3 MB base64 PNG in the real records) NEVER reaches a
  // card: the card names savedPath and the renderer draws the file from disk
  // (the 2.369.35 binary-never-enters-a-card law).
  _processImageGenEvent(event, emit) {
    const toolCallId = event.call_id || event.callId;
    if (!toolCallId) return;
    const path = fileUrlToPath(typeof event.path === 'string' ? event.path : '');
    const prompt = typeof event.prompt === 'string' ? event.prompt : '';
    const failure = typeof event.error === 'string' ? event.error : '';
    const status = typeof event.status === 'string' ? event.status : '';
    const output = failure || [status ? `status: ${status}` : '', path ? `saved ${path}` : ''].filter(Boolean).join('\n');
    this._finalizeToolCall(toolCallId, { output, isError: !!failure, extraInput: { prompt, path }, rawName: 'image_gen' }, emit);
  }

  // ── THE SLEEP card path (2.369.58) ──
  // `clock.sleep` is the agent deliberately WAITING. It had no branch on the
  // live side at all, so a 20-minute sleep looked exactly like a hang (and on
  // the history side it was dropped as "not conversation content"). Pending =
  // a live countdown row the renderer ticks off this card's own ts + duration;
  // completed = the frozen total.
  _processSleepEvent(event, emit) {
    const toolCallId = event.call_id || event.callId;
    if (!toolCallId) return;
    const raw = Number(event.duration_ms ?? event.durationMs);
    const durationMs = Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
    this._finalizeToolCall(toolCallId, { output: `slept ${formatSleptMs(durationMs)}`, isError: false, extraInput: { durationMs }, rawName: 'sleep' }, emit);
  }

  // ── web search (2.369.43, owner: every codex web_search card read
  // {"query":"","action":null} / "(empty)"; refuted + re-cut on real data
  // 2026-09-06) ──
  // ONE search = ONE card keyed by call_id, whichever carriers arrive. WHICH
  // carrier a rollout writes depends on session_meta.cli_version (read-only
  // fleet scan of every local rollout — the table lives in kb-file-structure.md):
  //   0.120 / 0.125 / 0.130 — event_msg web_search_end {call_id:'ws_…', query,
  //       action} (NEVER results: 1698 ends, 0 with the key) + an id-less
  //       Responses-API web_search_call {status, action?} on the NEXT line for
  //       the same search. An end with action {type:'other'} (query '') is
  //       twinned by a call carrying NO action key at all; 0.125 also has long
  //       runs of ORPHAN calls (no end) and 0.130 of ORPHAN ends (no call).
  //   0.149.1 — web_search_end ONLY (call_id 'exec-…', results ALWAYS present:
  //       35/35; no web_search_call item anywhere). item_completed starts here.
  //   0.153.4 (installed) — NO web_search_end anywhere: the search persists
  //       ONLY as event_msg item_completed {item:{type:'Extension',
  //       kind:'web.search', id:'exec-…', query, action, results}} with the v2
  //       camelCase action types (openPage / findInPage; url/pattern nullable),
  //       routed here by _processItemCompleted under the SAME id the wrapper's
  //       live card uses — three 0.153.4 rollouts with 20/43/30 searches
  //       rendered ZERO cards while item_completed sat in the generic skip.
  //   live (wrapper) — function_call web_search at item/started (EMPTY stub =
  //       the pending card) + event_msg web_search_end at item/completed (the
  //       v2 item relayed: query, camelCase action, results).
  // Carriers merge: query/action into the card's input (mergeToolInput),
  // results through search-card.js (one renderer live and rebuilt); a later
  // copy EDITS the same card, never a second create.
  // Twin pairing (0.120-0.130) is POSITIONAL: ONE slot holds the immediately
  // preceding SEARCH record (end or id-less call — records in between never
  // touch it, and both handlers overwrite it) and the next search record
  // consumes or clears it, so an orphan call later in the file with the same
  // action never pairs with a stale end. Whole-file replays: the 0.125 file =
  // 96 orphan calls then 104 end+call twins ⇒ 200 cards; the 0.130 file
  // (2,119,710,127 bytes = 2.0 GiB, 1,116,410 lines — `ls -l` on the named
  // rollout, NOT the 512 MB the first cut claimed) = 1524 ends + 1324 calls,
  // every call an adjacent twin ⇒ 1524 cards, 0 empty and 0 'no results'.
  // web_search_begin is not persisted (0 in every local rollout) but handled
  // for the live stream: a pending card if none exists, else a query patch.
  _processWebSearchEvent(event, emit) {
    const callId = event.call_id || event.callId || this._ownCall();
    const query = typeof event.query === 'string' ? event.query : '';
    const action = event.action && typeof event.action === 'object' && !Array.isArray(event.action) ? event.action : null;
    if (event.type === 'web_search_begin') {
      const msgId = this.toolCallMessageIds.get(callId);
      const existing = msgId ? this.messageIndex.get(msgId) : null;
      if (existing) {
        // pending card already there (wrapper ①): patch the query in, keep it pending
        const block = existing.content?.[0];
        if (query && block && block.type === 'tool_call') {
          block.input = mergeToolInput(block.input, { query });
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content } });
        }
        return;
      }
      this._processFunctionCall({ call_id: callId, name: 'web_search', arguments: JSON.stringify({ query, action }) }, emit, true);
      return;
    }
    const key = searchActionKey(action, query);
    // an id-less call on the PREVIOUS line (reverse order — not observed in the
    // wild, the pairing is order-free): adopt its card; the slot is single-use
    const prevCall = this._lastSearchCall;
    this._lastSearchCall = null;
    if (prevCall && prevCall.key === key && prevCall.msgId && !this.toolCallMessageIds.has(callId)) this.toolCallMessageIds.set(callId, prevCall.msgId);
    const { output, isError } = renderSearchOutput({ query, action, results: event.results, error: event.error });
    this._finalizeToolCall(callId, { output, isError, extraInput: { query, action }, rawName: 'web_search' }, emit);
    this._lastSearchEnd = { key };
  }

  _processWebSearchCallItem(item, emit) {
    const action = item.action && typeof item.action === 'object' && !Array.isArray(item.action) ? item.action : null;
    const key = searchActionKey(action, action?.query);
    const idLess = !item.call_id && !item.id;
    // the slot holds the end on the PREVIOUS line only — consumed or cleared by
    // this record either way (positional adjacency, never a stale match)
    const prevEnd = this._lastSearchEnd;
    this._lastSearchEnd = null;
    if (idLess && prevEnd && prevEnd.key === key) return; // the end's twin (incl. {type:'other'} end ↔ action-less call)
    const callId = item.call_id || item.id || this._ownCall();
    // An ORPHAN action-less call (0.120.0 `{status:'completed'}` with no end, no
    // id, no action — one such record survives the positional pairing) carried
    // NOTHING to render, so the card came out as the owner's exact complaint
    // shape: input {"query":"","action":null} over 'status: completed'. It is
    // now LABELLED — an empty input is replaced by the note and the head says
    // what is missing — so no card can reproduce that shape byte for byte.
    const status = item.status ? `status: ${item.status}` : '';
    const detailed = !!action;
    this._finalizeToolCall(callId, {
      output: detailed ? status : [`web search (${NO_SEARCH_DETAILS})`, status].filter(Boolean).join('\n\n'),
      isError: false,
      extraInput: detailed ? { query: action.query || '', action } : { note: NO_SEARCH_DETAILS },
      rawName: 'web_search',
    }, emit);
    this._lastSearchCall = idLess ? { key, msgId: this.toolCallMessageIds.get(callId) || null } : null;
  }

  // ── event_msg item_completed (the 0.149+ ThreadItem lifecycle record) ──
  // Dispatch is an explicit ALLOWLIST on item.TYPE, not a fall-through: a type
  // whose fact is rendered from ANOTHER record is skipped BY NAME with that
  // record named, a type that is the ONLY carrier of its fact is routed into the
  // card path its live/legacy twin already uses, and anything else fires
  // `codex-unknown-record:item_completed:<type>` ONCE per type. A silent default
  // here is the invisible-record class — three 0.153.4 rollouts with 20/43/30
  // searches rendered ZERO cards while item_completed sat in the generic skip.
  //
  // 0.153.4 CENSUS (all 25 local rollouts, snapshot 2026-09-06 — the corpus is
  // LIVE: two scans an hour apart differed by ~4%, so RE-COUNT rather than trust
  // the totals; the RATIOS are the claim. item_started is NEVER persisted — 0
  // records — so item_completed is the only lifecycle carrier):
  //   RENDERED ELSEWHERE ⇒ skipped by name (ITEM_COMPLETED_SKIPPED_TYPES):
  //   Reasoning 1480 · AgentMessage 84 — the item id IS a response_item id
  //     (1480/1480, 84/84).
  //   CollabAgentToolCall 5 — the id is the function_call's call_id (5/5).
  //   CommandExecution 588 · FileChange 135 — what a script did (the `exec`
  //     custom_tool_call in front of it: 876 of those, the only shell tool name in
  //     the corpus). Its id, `exec-<uuid>`, is the one the chat was told of it by,
  //     so it IS the card, and the script's own goes where it says nothing more
  //     (2027-01-01: _drawInner, src/codex-code-mode.js). One of another id has its
  //     call in the file, and is skipped. 0.153.4 has NO standalone apply_patch tool call AT ALL (0 in
  //     the corpus — the earlier "the apply_patch execs match the FileChange
  //     count" claim was false): a patch rides the SAME `exec` call, whose input
  //     text carries the '*** Begin Patch' payload; 135/135 FileChange items
  //     follow an exec call naming the changed file.
  //   UserMessage 31 — the prompt, already rendered from its response_item.
  //   SubAgentActivity started 18 + interacted 214 — the item id is the id of the
  //     tool CALL that caused it (started → spawn_agent 18/18, interacted →
  //     send_message 197 + followup_task 17), and that call renders its own card.
  //   ContextCompaction 1 — deliberately NOT routed: the live wrapper emits its
  //     own `context_compacted` for the same item, the two spellings do NOT
  //     fingerprint-dedupe in the buffer⇄rollout merge, so routing it would
  //     print the notice twice (and bump turnIndex twice) on every live session.
  //     Known cost, named here: a rollout-ONLY rebuild shows no compaction
  //     notice. Fixing it needs a dedupe key both spellings share.
  //   ONLY CARRIER ⇒ routed:
  //   Extension:web.search 245 · Extension:image_gen.generation 3 · ImageView 54
  //     — ZERO twins by any id: persisted NOWHERE else.
  //   SubAgentActivity completed 32 over 18 distinct threads (a thread's
  //     completion is recorded more than once; the card is keyed by THREAD, so
  //     the corpus replay gains exactly 18 cards) — id `subagent-completed-
  //     <uuid>`, twinning NOTHING (0/32). A sub-agent FINISHING was recorded
  //     nowhere else, so it routes to the sub_agent_activity card path (which
  //     now CREATES the card when no 'started' opened one: 0.153.4 persists no
  //     standalone sub_agent_activity at all, and its 'started' twin renders as the
  //     spawn_agent call instead). 0.149.1 persists the same facts the OTHER way
  //     — 349 standalone sub_agent_activity events, started 64 / interacted 277 /
  //     interrupted 8 / completed 0 — so this carrier MOVED into item_completed
  //     exactly like web.search did. 'interrupted' has 0 item_completed records
  //     locally: it rides the same terminal rule, and the twin guard below means
  //     a twinned one could still never double-render.
  // Only web.search / image_gen.generation are Extension KINDS in the corpus; an
  // unknown KIND reports as `item_completed:Extension:<kind>` (namespaced so a
  // kind can never be read as a top-level type), an unknown SubAgentActivity kind
  // as `item_completed:SubAgentActivity:<kind>`.
  _processItemCompleted(event, emit) {
    const it = event.item && typeof event.item === 'object' && !Array.isArray(event.item) ? event.item : null;
    if (!it) return;
    const known = emit || !CODE.isInner(it.id) ? null : this.toolCallMessageIds.has(it.id);   // null: none of a script's
    const now = this._currentTs; if (known === false) this._currentTs = Number(event.started_at_ms) || now;   // (its card has the time at which it began, as the chat was told it; the line is that of its end)
    try { if (known === null || !this._drawInner(it, known)) this._routeItemCompleted(event, it, emit); } finally { this._currentTs = now; }   // (a line that cannot be drawn costs itself: the lines behind it that say no time have this one's, never that of its begin)
    if (known !== null) this._scriptDid(it.id, { at: Number(event.started_at_ms) || this._currentTs, proc: it.process_id, words: Array.isArray(it.command) ? String(it.command[it.command.length - 1] || '') : '', fresh: !known });
    if (this._unknownCarded === event) return; // an unknown item type/kind is the fall-back card by name — the whole event is on it (the event hook clears the mark)
    this._noteShapeDrift(it, 'item', emit); // AFTER routing (§3): the item judged as item/<type>
  }

  /** A COMMAND OR A CHANGE THAT A SCRIPT MADE (src/codex-code-mode.js), by its own line in the program's file → was it one. As the chat was told of it: the same number, the same words. One that the chat was told of has its card, and its end too, unless that never came */
  _drawInner(it, known) {
    const d = it.type === 'CommandExecution' ? CODE.commandOf(it) : it.type === 'FileChange' ? CODE.changeOf(it) : null; if (!d) return false;
    if (d.input.cwd) d.input.cwd = fileUrlToPath(d.input.cwd);
    if (!known) this._processFunctionCall({ call_id: it.id, name: d.name, arguments: JSON.stringify(d.input) }, false, true);
    if (!known || this.pendingToolCalls.has(it.id)) { this._cmdOpen.delete(it.id); this._finalizeToolCall(it.id, { output: d.output, isError: d.isError, rawName: d.name }, false); }
    return true;
  }
  /** something that a script did has its card; `fresh`: made just now, of the line that the file has of its end: it stands where it began, behind its script's card */
  _scriptDid(toolCallId, { fresh = false, ...how }) {
    const card = this.messageIndex.get(this.toolCallMessageIds.get(toolCallId)); if (!card) return;
    const { behind, its, gone } = this._scripts.did(toolCallId, card, how);
    if (fresh && behind) this._standBehind(card, behind);
    if (its && its.gone && its.card.meta && !card.meta) card.meta = its.card.meta;
    this._scriptsGo(gone);
  }
  /** THE CARDS OF SCRIPTS WHOSE DOINGS ALL HAVE THEIR OWN go from the list. Only while a list is read (nobody was handed them, no op says it), and only in the turn that is read; what stood on one and is of the turn, not of the script, goes on to the card behind it */
  _scriptsGo(gone) {
    for (const { id, card, did } of gone) {
      const i = this._indexNearEnd(card); if (i < 0) continue;
      this.messages.splice(i, 1); this._freeId(card.id); const next = this.messages[i] || null;
      this.messageIndex.delete(card.id); this.toolCallMessageIds.delete(id); this.pendingToolCalls.delete(id); this._cmdOpen.delete(id);
      if (card.turnStart) { if (next && next.role !== 'user') next.turnStart = true; else this._turnStartPending = true; }
      if (card.meta) for (const d of did) if (!d.card.meta) d.card.meta = card.meta;   // (the answer of the model that wrote the script wrote each of its commands)
      this._uncounted = this._uncounted.filter((m) => m !== card);
      for (const x of this._floatFacts.values()) if (x.rideBefore === card.id) x.rideBefore = next ? next.id : null;
    }
  }

  _routeItemCompleted(event, it, emit) {
    const type = String(it.type || '');
    if (ITEM_COMPLETED_SKIPPED_TYPES.has(type)) return; // rendered from the record named in the census above
    if (type === 'Extension') {
      if (it.kind === 'web.search') {
        this._processWebSearchEvent({ type: 'web_search_end', call_id: it.id, query: it.query, action: it.action, results: it.results, error: it.error }, emit);
        return;
      }
      if (it.kind === 'image_gen.generation') {
        // ONE card path (2.369.58) — see _processImageGenEvent. `savedPath` is
        // what the card names; `result` (3 MB of base64) never leaves here.
        const failure = it.failure && typeof it.failure === 'object' ? (it.failure.message || JSON.stringify(it.failure)) : (typeof it.failure === 'string' ? it.failure : '');
        this._processImageGenEvent({
          call_id: it.id || this._ownCall(),
          prompt: typeof it.revisedPrompt === 'string' ? it.revisedPrompt : '',
          path: typeof it.savedPath === 'string' ? it.savedPath : '',
          status: typeof it.status === 'string' ? it.status : '',
          error: failure,
        }, emit);
        return;
      }
      if (it.kind === 'clock.sleep') {
        // The rollout's spelling for the v2 `sleep` ThreadItem (0.153.4: the
        // item is `Extension`/`clock.sleep` with a bare durationMs).
        this._processSleepEvent({ call_id: it.id || this._ownCall(), duration_ms: it.durationMs }, emit);
        return;
      }
      this._noteUnknown('event_msg', 'item_completed:Extension:' + (it.kind || '(unkinded)'), event, emit);
      return;
    }
    // AN MCP TOOL CALL (0.153.4 `ThreadItem::McpToolCall`, 12 fields in 0.154.0):
    // the ONLY carrier — verified in the census: no function_call /
    // mcp_tool_call_* twin in the rollout (the live mcp_tool_call_begin/end
    // events are skipped as lifecycle noise and carry no result). Routed to the
    // SAME card as claude's mcp__server__tool pair: toolName `mcp__<server>__
    // <tool>` (the renderer's mcpParts draws "tool (server)"), fold kind 'mcp'
    // (collapseKindOf's external-tool bucket), the call and its result on ONE
    // card keyed by the item id (_absorbTwinCall dedups a live twin if one ever
    // appears). Every MCP-using codex thread used to show a red card per call.
    if (type === 'McpToolCall') {
      const id = it.id || this._ownCall();
      const server = typeof it.server === 'string' ? it.server : 'mcp';
      const tool = typeof it.tool === 'string' ? it.tool : 'tool';
      const args = it.arguments && typeof it.arguments === 'object' ? it.arguments : (typeof it.arguments === 'string' ? safeJsonParse(it.arguments, { input: it.arguments }) : {});
      this._processFunctionCall({ call_id: id, name: `mcp__${server}__${tool}`, arguments: JSON.stringify(args) }, emit, true);
      const res = it.result && typeof it.result === 'object' ? it.result : null;
      const why = it.error && (typeof it.error === 'string' ? it.error : it.error.message || JSON.stringify(it.error)), output = why || mcpWords(it.result);
      const isError = !!why || !!res?.isError || it.status === 'failed' || it.status === 'error';
      this._finalizeToolCall(id, { output, isError, rawName: `mcp__${server}__${tool}` }, emit);
      return;
    }
    if (type === 'ImageView') {
      // the shared view_image card path (same item id ⇒ the wrapper's live stub
      // and this rollout copy converge on ONE card, whichever arrives first);
      // the rollout persists a `file://` URL while the live RPC hands the
      // wrapper a plain path — _processViewImageEvent decodes both to the plain
      // path /api/file/raw needs
      this._processViewImageEvent({ call_id: it.id || this._ownCall(), path: it.path }, emit);
      return;
    }
    if (type === 'SubAgentActivity') {
      const kind = String(it.kind || '');
      // EVERY kind reaches the ONE lifecycle implementation (B-7473 + the
      // allowlist router merged): started/interacted carry the child's THREAD
      // ID — the fact the click-through needs — and the map is filled even when
      // the row itself is suppressed as its own call's twin (see
      // _processSubAgentActivity). Unknown kinds still get the breadcrumb.
      if (kind === 'started' || kind === 'interacted' || kind === 'completed' || kind === 'interrupted') {
        // `detail` rides along: 0.153.4 never sets it on these four, but a kind
        // that DOES carry a message must not lose it on the way through a
        // hand-copied field list (the whitelist-drift class)
        this._processSubAgentActivity({ event_id: it.id, agent_thread_id: it.agent_thread_id || it.agentThreadId, agent_path: it.agent_path || it.agentPath, kind, detail: it.detail }, emit);
        return;
      }
      this._noteUnknown('event_msg', 'item_completed:SubAgentActivity:' + (kind || '(unkinded)'), event, emit);
      return;
    }
    this._noteUnknown('event_msg', 'item_completed:' + (type || '(untyped)'), event, emit);
  }

  // Codex sub-agents: the lifecycle of a spawned agent THREAD
  // (SubAgentActivityKind started | interacted | interrupted | completed,
  // 0.153.4 protocol.rs). ONE implementation, ONE shape (B-7473 ∪ the
  // item_completed allowlist router):
  //   · it ALWAYS learns agentPath → agent_thread_id (`status().subagents`) —
  //     that map is what makes an agent NAME clickable everywhere, and it is
  //     learned even when no row is drawn;
  //   · the fact renders as a one-line collab ACTIVITY row (dir 'activity'),
  //     coalesced with its neighbours. The old standalone "Sub-agent" tool
  //     CARD is RETIRED — a card per lifecycle event buried the conversation
  //     the owner was reading, and the row carries the same three facts (who,
  //     which kind, which thread) plus the click-through.
  //   · NO DOUBLE RENDER: on 0.153.4 the record's own id IS the id of the tool
  //     call that caused it (census: started → spawn_agent 18/18, interacted →
  //     send_message 197 + followup_task 17), and that call already drew its
  //     own collab row / tool card — so a record whose id is a known call is
  //     map-only. Terminal records synthesise `subagent-completed-<uuid>`
  //     (twinning nothing, 0/32) and therefore always draw their row.
  // Three carriers, one path: standalone `event_msg sub_agent_activity`
  // (0.149.1 rollouts — 349 records — and the wrapper's LIVE stream), the
  // thread/read mapper (src/codex-thread-read.js), and 0.153.4's
  // `item_completed {item:SubAgentActivity}` (the ONLY rollout carrier there).
  // Twin dedupe: (thread, kind, id) and (thread, kind) — 'interacted' repeats
  // per interaction and 'completed' is recorded more than once per thread
  // (32 records over 18 threads in the local corpus), so the corpus replay
  // draws one row per (thread, kind).
  _processSubAgentActivity(event, emit) {
    const tid = String(event.agent_thread_id || event.agentThreadId || '');
    const path = absAgentPath(String(event.agent_path || event.agentPath || ''), this._status.agentPath);
    const kind = String(event.kind || '');
    this._noteSubagentThread(path, tid); // always — even when the row is suppressed below
    const id = event.event_id != null ? String(event.event_id) : '';
    if (id && (this._collabSeen.has('call:' + id) || this.toolCallMessageIds.has(id))) return; // this record IS its own call's row/card
    // a foreign-thread ERROR arrives as kind 'errored' with the message here
    // (hover detail) — a child's failure is never the root's task_failed
    const detail = event.detail ? String(event.detail).slice(0, 300) : '';
    const key = `sa:${tid}:${kind}:${id}`;
    if (kind === 'errored') {
      // ERRORS ARE NOT INTERCHANGEABLE (round-5 fix). Every other kind repeats
      // the same fact — 'interacted' once per interaction, 'completed' recorded
      // more than once per thread — so a (thread, kind) key is the right
      // coalescing for them. An 'errored' record carries a MESSAGE: a child
      // that fails three times, differently worded, is three things the user
      // must read, and the (thread, kind) key silently dropped every one after
      // the first. Errors dedupe on their OWN identity: the event id when the
      // carrier gives one, else the detail text (a genuine re-read of the same
      // record still collapses; two different messages never do).
      // The key carries the id AND the message: a genuine re-read of one record
      // has both equal and still collapses, while two differently-worded errors
      // never do — even if their ids collide (the wrapper's synthesized id is
      // `foreign-error-<tid>-<Date.now()>`, and two failures inside one
      // millisecond would otherwise share it; the wrapper now also appends a
      // counter, but the key must not DEPEND on that being unique).
      // (No eviction here on purpose: `_collabSeen` also holds the durable
      // `call:<id>` double-render markers, and an FIFO sweep would drop one
      // while its SubAgentActivity twin is still to come. The error lane adds
      // at most one entry per record — the same growth class as the per-record
      // `key` below, which this set has always held.)
      const errKey = `sa:${tid}:errored:${id}|${detail}`;
      if (this._collabSeen.has(errKey)) return;
      this._collabSeen.add(errKey);
    } else {
      const kindKey = `sa:${tid}:${kind}`;
      if (this._collabSeen.has(key) || this._collabSeen.has(kindKey)) return;
      this._collabSeen.add(key);
      this._collabSeen.add(kindKey);
    }
    this._pushCollabRow({
      dir: 'activity',
      agentPath: path,
      agentName: agentName(path),
      kind,
      threadId: tid || null,
      detail,
    }, emit);
  }

  /** queue_changed = the WHOLE queue, authoritative. Session state (a `meta`
   *  op), never a transcript message. */
  _processQueueChanged(event, emit) {
    const items = Array.isArray(event.items) ? event.items : [];
    this._queue = items;
    this._queuePublished = true;
    if (Array.isArray(event.verbs)) this._queueVerbs = event.verbs.map((v) => String(v));
    this._queueModeFrom = typeof event.mode_from === 'string' && event.mode_from ? event.mode_from : null;   // B-b79a: from when on a mode picked holds, by this process's own word; the page has a line for each it knows (src/lib/notice-words.js `modeFromWords`), and none for another
    const live = new Set(items.map((it) => String(it.msgId || '')).filter(Boolean));
    for (const it of items) this._stampQueueChip(it.msgId, 'queued', emit);
    // Left the queue with no explicit steer/remove ⇒ it RAN: drop the chip
    // rather than leave a bubble claiming to be queued forever.
    for (const msgId of [...this._queuedMsgIds]) if (!live.has(msgId)) this._stampQueueChip(msgId, null, emit);
    if (emit) this._emit({ op: 'meta', subtype: 'queue', items, supported: true, verbs: this._queueVerbs || null, modeFrom: this._queueModeFrom });
  }

  /** The outcome of one queue op. Success = a chip transition (for the two
   *  verbs that CHANGE what a bubble means); failure = a VISIBLE notice naming
   *  the reason (no silent failures). Either way the result is ALSO delivered
   *  as a `meta` op so the queue strip can end the row's pending state — a
   *  control that spins forever is the silent failure wearing a spinner. */
  _processQueueOpResult(event, emit) {
    const op = event.op, ok = event.ok !== false;
    const said = ok ? null : CodexMessageManager.wrapperSays({ code: event.reason });
    const text = ok ? '' : said ? said.text : CodexMessageManager.queueOpFailureText(event);
    // A BATCH verb (steer-all / run-all) answers with NO id — emit it anyway,
    // with an empty id, so the client can end the pending state of the rows it
    // marked. A result nobody can join to a row is a spinner that never stops.
    if (emit) this._emit({ op: 'meta', subtype: 'queue-result', queueOp: op, id: String(event.id || ''), ok, reason: event.reason || null, text: text || null });
    if (ok && (op === 'steer' || op === 'remove')) {
      const state = op === 'steer' ? 'steered' : 'removed';
      this._stampQueueChip(event.msg_id || event.msgId, state, emit);
      if (op === 'steer' && event.reason === 'steered-not-dequeued') {
        const msg = this._create({ role: 'system', status: 'error', content: [{ type: 'system_info', text: 'Steered, but the queued copy could not be removed — it may run a second time.' }], noticeKind: 'notice' });
        if (emit) this._emit({ op: 'create', message: msg });
      }
      return;
    }
    // reorder / edit / run-now / run-all leave the bubble's MEANING untouched
    // (it is still a queued message of yours) — the strip republished right
    // after them is the visible confirmation, deliberately card-less.
    if (ok) return;   // …as is steer-all's own ok:true summary
    if (said) { this._drawSays(said, emit); return; }
    if (!text) return;
    const msg = this._create({ role: 'system', status: 'complete', content: [{ type: 'system_info', text }], noticeKind: 'notice' });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** PURE: the user-facing sentence for a failed queue op. Every branch says
   *  what happens to the message NOW — "it will simply run next" is the whole
   *  point of the turn-ended case. */
  static queueOpFailureText(event) {
    const op = event.op === 'steer-all' ? 'steer-all' : event.op;
    const what = op === 'remove' ? 'remove'
      : op === 'reorder' ? 'move'
        : op === 'edit' ? 'edit'
          : (op === 'run-now' || op === 'run-all') ? 'start'
            : 'steer';
    switch (event.reason) {
      case 'not-steerable':
        return `Cannot steer during a ${event.kind || 'review'} turn — the message stays queued and runs when this turn ends.`;
      case 'turn-mismatch':
      case 'no-active-turn':
        return 'The turn ended before the message could be steered — it stays queued and will simply run next.';
      case 'gone':
        // lane codex-interrupted-putback: drained, then cut off by this very Stop — its words came back (`started`)
        if (event.started === true) return 'That message had already started — Stop stopped it and put it back into the input box.';
        return 'That message is no longer queued — it already ran.';
      case 'no-thread':
        return 'The session has no thread yet — the queue is not available.';
      // …the verb-table reasons (2026-09-07). Each says what is true NOW.
      case 'busy':
        return op === 'run-all'
          ? 'A turn is already running — the queued messages run as soon as it ends.'
          : 'A turn is already running — that message runs as soon as it ends.';
      case 'not-editable':
        return 'That message was sent by another agent — you can remove it, but not rewrite it.';
      case 'waits-own':
        return 'That message waits for its own permission mode, model or effort — it runs by itself when it is its turn.';
      case 'on-its-way':
        return 'That message is going into the turn that runs right now, so nothing was changed. If it still stands here in a moment, try again.';
      case 'anchor-gone':
        return 'The message it was dropped after is no longer queued — nothing was moved.';
      case 'stale-order':
        // The app-server rejects an order that is not the WHOLE queue (measured
        // 0.153.4: "must include every queued submission exactly once"), which
        // is what a queue changing under the move looks like from here.
        return 'The queue changed while that move was in flight — nothing was moved. Try again.';
      case 'incomplete':
        return `The queue could not be read to the end, so nothing was changed${event.detail ? ` (${event.detail})` : ''}.`;
      case 'empty':
        return 'Nothing is queued.';
      case 'empty-text':
        return 'An edited message needs some text — remove it instead.';
      case 'unknown-op':
        return `Unsupported queue action "${event.op}".`;
      default:
        return `Could not ${what} the queued message${event.detail ? `: ${event.detail}` : ''}.`;
    }
  }

  /** codex `thread_rolled_back {num_turns}` → the ONE 'rewound' meta op.
   *  ThreadRolledBackEvent has exactly one field (0.153.4 serde dump) and
   *  `thread/rollback`'s param doc defines it: "The number of turns to drop
   *  from the end of the thread." Until this landed, a rollback made from the
   *  codex TUI was invisible here and the dropped turns stayed on screen —
   *  ghost history the agent no longer has.
   *  A notice card rides along so the transcript SAYS what happened; the mark
   *  alone would silently strike N turns with no explanation. */
  _processRolledBack(event, emit) {
    const asked = event.num_turns ?? event.numTurns;
    const { ids, turnsFound } = rewoundByTurns(this.messages, asked);
    const applied = applyRewound(this.messages, ids, 'rollback');
    const n = Number(asked) || turnsFound || 0;
    // The honest number: what the harness ASKED for, and — when the visible
    // history was shorter than that — what was actually there to take back.
    const text = turnsFound && turnsFound < n
      ? `Rolled back ${turnsFound} turn${turnsFound === 1 ? '' : 's'} (the agent dropped ${n})`
      : `Rolled back ${n} turn${n === 1 ? '' : 's'}`;
    // English baked here (the server cannot know the device language) PLUS the
    // structured numbers, so chat-renderers localizes from `rewindData` and the
    // text is only the fallback — the 2.227.4 noticeKind contract.
    const msg = this._create({
      role: 'system', status: 'complete', noticeKind: 'rewound',
      content: [{ type: 'system_info', text, rewindData: { numTurns: n, turnsFound, harness: 'codex' } }],
    });
    if (emit) {
      this._emit({ op: 'create', message: msg });
      if (applied.length) this._emit(rewoundOp({ harness: 'codex', numTurns: n, ids: applied, ts: this._currentTs }));
    }
  }

  // ── A TAKE-BACK BY TURN (B-437e unit 3a) ── our own press: `rewind_out` before the ask, `rewind_answer` after it (data/bin/codex-chat-
  // wrapper.js takeRevertFrame); somebody else's: `thread_reverted`, with the last turn that stands. EVERY CARD OF A TURN THAT WENT IS
  // STRUCK, wherever it stands, and no other (thread_rolled_back above, a count, stays for the files of older programs). The records lie in
  // the wrapper's buffer, so a hub that starts again strikes the same cards by the same code, though the files no longer hold them.
  _processThreadRewindAnswer(event, emit) {
    const requestId = String(event.request_id || ''), before = String(event.before_turn_id || '');
    const answer = event.result ? { result: event.result } : event.error ? { error: event.error } : { refused: String(event.refused || '') };
    const already = !!event.result && (this.rewindAnswered(requestId) || !!(this._turns.get(before) || {}).gone);
    this._rewindAnswers = [...(this._rewindAnswers || []).slice(-15), requestId];
    const taken = event.result && !already ? this._takeBack({ before, through: event.through_turn_id, since: event.begun_since, at: event.since_at }, emit, false, requestId) : 0;
    if (emit) this._emit({ op: 'meta', subtype: 'rewind-answer', data: { requestId, answer, taken, already } });
  }
  /** `unsure`: our own ask ended in an error, which does not say that nothing went (the program may cut, then fail): what it lists now decides,
   *  and where that takes nothing away nothing is said; nor where the same turn stood last the time before (two of them, one after the other,
   *  read from one list). No last turn named = the program could not say which turns stand */
  _processThreadReverted(event, emit) {
    const after = event.after_turn_id, known = after !== undefined && after === this._standsAfter;
    if (after !== undefined) { this._standsAfter = after; this._takeBack({ after, through: event.through_turn_id, since: event.begun_since, at: event.since_at }, emit, event.unsure === true || known); }
    else if (event.unsure !== true) this._rewoundNotice([], 0, true, emit);
  }
  _whatGoes(which) {
    const goes = takenBack(which, (t) => this._placeOf(t));
    return { goes, cards: this.messages.filter((m) => !m.rewound && m.noticeKind !== 'rewound' && goes(this._turnOf(m))), turns: [...this._turns].filter(([t, row]) => !row.gone && goes(t)) };
  }
  /** what a press would take (the confirm's numbers): the ids of the cards, and how many turns — a goal's too, that no message began, and one
   *  known from its cards alone (`_turns` keeps the newest thousand). VIBESPACE'S OWN REMINDER before a stop is a turn to the program and none to
   *  the person: it goes with the answer it follows and is not counted, unless a message was put into it */
  takenFrom(turnId) {
    const { cards, turns } = this._whatGoes({ before: turnId }), joined = cards.filter((m) => m.role === 'user' && !isReminder(m)).map((m) => this._turnOf(m));
    const counts = (t) => !(this._turns.get(t) || {}).reminder || joined.includes(t);
    return { ids: cards.map((m) => m.id), turns: [...new Set([...turns.map(([t]) => t), ...cards.map((m) => this._turnOf(m))])].filter(counts).length };
  }
  // CAN THIS ONE CONVERSATION BE TAKEN BACK (unit 3b): the program does it for a «paginated» thread alone, and the wrapper says the thread's
  // kind: in `wrapper_meta`, and again at each turn's end (`webui_history_mode`; its output is a ring, and the first is the oldest in it). A
  // `wrapper_meta` that names a thread and no kind is a wrapper's from before the update, which knows no such ask; `unsaid`: the program names
  // no kind, and answers the press itself. `null`: it can. `undefined`: NOT READ, which is not «it can» — an older wrapper's own word may have
  // left the ring long ago; the page shows only what is known, and a press waits for a word.
  _noteHistoryKind(word, emit) {
    const was = this.rewindOff() || null;
    this._historyKind = typeof word === 'string' ? word : '';
    const reason = this.rewindOff();
    if (emit && reason !== was) this._emit({ op: 'meta', subtype: 'rewind-off', data: { reason } });
  }
  rewindOff() { const k = this._historyKind; return k === undefined ? undefined : k === '' ? 'older-program' : k === 'paginated' || k === 'unsaid' ? null : 'older-kind'; }
  _takeBack(which, emit, quiet = false, requestId = null) {
    const { goes, cards, turns } = this._whatGoes(which);
    if (quiet && !cards.length && !turns.length) return 0;
    const prompts = cards.filter(isPersonPrompt).length;
    for (const [, row] of turns) row.gone = true;
    if (which.before) this._turnRow(which.before).gone = true;
    if (goes(this._turnNow)) { this._turnNow = ''; this._drawnSince.length = 0; }
    return this._rewoundNotice(applyRewound(this.messages, cards.map((m) => m.id), 'rollback'), prompts, false, emit, requestId);
  }
  /** one notice where the page stands → how many it struck. English fallback + the numbers, as the other harness's (src/message-manager.js _processRewindCut): the page words both alike */
  _rewoundNotice(ids, prompts, unread, emit, requestId = null) {
    const n = ids.length, msg = this._create({
      role: 'system', status: 'complete', noticeKind: 'rewound',
      content: [{ type: 'system_info', text: n ? `Rewound to before your message — ${n} message${n === 1 ? '' : 's'} taken back (files unchanged)` : unread ? 'The conversation was rewound here — which messages it took back could not be read' : 'The conversation was rewound here — what it took back is not in this view',
        rewindData: { harness: 'codex', taken: n, prompts, placed: n > 0, ...(unread ? { unread: true } : {}) } }],
    });
    if (emit) {
      this._emit({ op: 'create', message: msg });
      if (n) this._emit(rewoundOp({ harness: 'codex', toMessageId: ids[0], ids, kind: 'rollback', ts: this._currentTs, requestId }));
    }
    return n;
  }

  _processEvent(event, emit) {
    const type = event.type;
    if (!type) return;
    this._routeEvent(event, emit);
    this._noteShapeDrift(event, 'event', emit); // AFTER routing (§3)
  }

  _routeEvent(event, emit) {
    const type = event.type;
    if (event.webui_history_mode) this._noteHistoryKind(event.webui_history_mode, emit);   // B-437e unit 3b: a turn's end says it again
    // r12881 (lane lg-providers, 主开发 r12883): THE WRAPPER's WORD ON A RESUME THAT LOADS. «loading» / «loaded» are the hub's live line
    // (src/server/stdout/codex-events.js — never a card); a resume that ENDED before it landed (the app-server's exit, the person's
    // cancel, an answer too large to read) and an answer too large to read outside a resume are ONE notice each, its words the page's
    // (src/lib/chat-renderers.js, three languages) — the facts only here: why, how long, how large
    if (type === '_resume_loading' || type === '_line_too_large') {
      // r13238 (4): a REFUSED resume's end makes no notice here — the refusal's own words are the boot's one notice (task_failed)
      if (type === '_line_too_large' || (event.state === 'ended' && event.why !== 'refused')) {
        const num = (v) => (Number.isFinite(v) && v >= 0 ? v : null);
        const why = type === '_line_too_large' ? 'too-large-line' : ['exit', 'cancelled', 'too-large', 'open-elsewhere'].includes(event.why) ? event.why : 'exit';
        const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'resume-ended',
          content: [{ type: 'resume_ended', why, ms: num(event.ms), bytes: num(event.bytes), lineBytes: num(type === '_line_too_large' ? event.bytes : event.lineBytes), fork: event.fork === true, asked: event.excludeTurns === true, unsent: num(event.unsent) || 0 }] });
        if (emit) this._emit({ op: 'create', message: msg });
      }
      return;
    }
    if (type === 'web_search_begin' || type === 'web_search_end') return this._processWebSearchEvent(event, emit);
    // the ≤0.130 engine's own image-view record (the only trace when the
    // function_call pair is absent) — routed, not skipped, since 2.369.48
    if (type === 'view_image_tool_call') return this._processViewImageEvent(event, emit);
    // BEFORE the generic skip: 0.153.4 persists web.search / image_gen / ImageView ONLY here
    if (type === 'item_completed') return this._processItemCompleted(event, emit);
    // A rollback (TUI `/undo`, or our own thread/rollback once it is wired) —
    // the SAME payload arrives live and in the rollout, so this one branch
    // covers both reads (§6 union survey; verified on the owner's two real
    // rollouts that carry the record).
    if (type === 'thread_rolled_back') return this._processRolledBack(event, emit);
    if (type === 'reminder_turn') { if (event.turn_id) this._turnRow(String(event.turn_id)).reminder = true; return; }   // B-437e unit 3b: the wrapper began it with VibeSpace's own reminder, which draws no card as it runs
    if (type === 'user_turn') return this._processUserTurn(event, emit);   // B-437e unit 3a: the wrapper says which turn a message belongs to
    if (type === 'rewind_out') { this._rewindAsked = { id: String(event.request_id || ''), at: Number(event.at) || 0, seenAt: Date.now() }; this._askedIn = this._turnNow; return; }
    if (type === 'rewind_answer') return this._processThreadRewindAnswer(event, emit);
    if (type === 'thread_reverted') return this._processThreadReverted(event, emit);

    if (type === 'task_started') {
      this._scriptsRest(emit); this._cmdOpen.clear(); this._errorLine = null;   // r14303: a new turn's commands are its own, and so is why it ends
      this._refusedTurn = null;   // r13471 B3 / r13556: a new turn is a new attempt — its refusal is its own card
      if (event.turn_id || event.turnId) {
        // (the wrapper says a turn's settings, `turn_context`, in front of its begin, so its id is the one of now already: the turn's own row says whether this is its first begin)
        const turnId = event.turn_id || event.turnId, first = this._turnRow(turnId).n === undefined;
        if (turnId !== this._currentTurnId) {
          this._currentTurnId = turnId;
          this._turnModel = null;
          this.turnIndex++;
        }
        if (first) { this._finalizeStreaming(emit, { includeReasoning: true }); this._turnBegins(); }   // what stands open is of a turn whose end never came
        this._turnBegun(turnId, emit);
      }
      if (event.model_context_window) this._status.contextWindow = event.model_context_window;
      return;
    }

    // P2 notices the wrapper emits around the codex turn loop (2.369.20):
    // queued input, real compaction, slash commands applied for the next turn.
    // The queue lives ON the bubble (a chip that becomes 'steered'/'removed')
    // and in the strip above the input — the old system card said the same
    // thing a third time and pushed the conversation down. The card survives
    // ONLY as the fallback for a queued message with no bubble of its own.
    if (type === 'queued_input' && this._queuePublished && this._stampQueueChip(event.msg_id || event.msgId, 'queued', emit)) return;
    if (type === 'queue_changed') return this._processQueueChanged(event, emit);
    if (type === 'queue_op_result') return this._processQueueOpResult(event, emit);
    if (type === 'queue_dropped') return this._processQueueDropped(event, emit); // lane stop-refills-composer: Stop's put-back (the base's one method)
    // round 617 C1 (lane bl-design): the wrapper could not load the table of permission modes, so what runs is read-only and asks nothing, whatever mode the page
    // shows. ONE notice at the conversation's start, its words the page's (src/lib/chat-renderers.js modeTableMissingWords, three languages)
    if (type === 'mode_table_missing') {
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text: 'This conversation runs read-only, whatever permission mode is shown: VibeSpace could not load its list of Codex permission modes where this conversation runs. Codex asks for nothing and cannot change files. Update or reinstall VibeSpace there, then restart this conversation.', level: 'warning', say: 'mode-table-missing', params: { why: /^[A-Z][A-Z0-9_]{1,39}$/.test(String(event.why)) ? event.why : '' } }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (saidTooEarly(event)) return;
    if (type === 'compact_started') this._refusedTurn = null;   // 主开发 r13556: a compaction is a new attempt (the refusal this card was built for was MET AT ONE)
    if (type === 'queued_input' || type === 'compact_started' || type === 'context_compacted' || type === 'command_applied') {
      const text = type === 'queued_input' ? (event.turn_id === null ? 'Queued — runs when its turn comes' : 'Queued — runs after the current turn')   // none named: it waits with the wrapper, for a link or for what was sent before it
        : type === 'compact_started' ? 'Compacting context…'
        : type === 'context_compacted' ? 'Context compacted'
        : `/${event.command} → ${event.value} (applies to the next turn)`;
      if (type === 'context_compacted') this.turnIndex++; // a compaction starts a new turn (minimap marker parity with claude's compact summary turn)
      const msg = this._create({ role: 'system', status: 'complete', content: [{ type: 'system_info', text, ...(type === 'queued_input' ? { says: { code: event.turn_id === null ? 'queued-alone' : 'queued-behind' } } : {}) }], noticeKind: type === 'context_compacted' ? 'compact' : 'notice' });
      if (type === 'context_compacted') msg.isCompact = true;
      if (type === 'compact_started') { this._inTurn.delete(msg.id); this._compacting.push(msg.id); }   // B-437e unit 3a: it is a turn of its own, not begun yet
      if (type === 'context_compacted') for (const id of this._compacting.splice(0)) this._inTurn.set(id, this._turnOf(msg));
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (type === 'task_complete' || type === 'turn_aborted' || type === 'task_failed') {
      // (a failure that names no turn is a report in the middle of one, a line that could not be queued, a word of the server's: what the agent writes goes on, and the turn's own end comes)
      // (…and an end that names a turn begun before the one that runs is that one's, read late: the program's file and the wrapper's stream each tell it)
      const named = String(event.turn_id || ''), before = named && named !== this._turnNow && this._placeOf(named) < this._placeOf(this._turnNow), over = !this._turnRunning || (named ? !before : type !== 'task_failed');
      if (over) { this._turnRunning = false; this._reasons = false; this._scriptsRest(emit); } // lane touch-chip-cause r3: the turn ended (codex's own fact)
      this._turnNamed(this._itemTurn = String(event.turn_id || ''));   // B-437e unit 3a: the line of its end is its own
      if (over || event.will_retry === true) this._finalizeStreaming(emit, { includeReasoning: true });   // (what the program tries again it writes anew, under another id: the half it had is not gone on with)
      const fails = type === 'task_failed' ? event : type === 'task_complete' ? this._failureOnEnd(event) : null, end = fails && named ? this._turnRow(named) : null;
      const other = !!end && !!end.failed && (end.failed === 'file' || fails !== event);   // one end, told by the program's file and by the wrapper: the first of the two is drawn
      if (end && !end.failed) end.failed = fails === event ? 'wrapper' : 'file';
      if (fails) {
        this._compacting.length = 0;
        const refusal = refusalBy(this._refusalOf, fails);
        // 主开发 r13471 B3 (narrow): ONE REFUSAL, ONE CARD. The wrapper forwards the app-server's error notification AND the failed turn's
        // end each as a task_failed, nothing linking the two: a second report of a turn this reader has already marked as a refused model
        // — no new attempt between them (a turn start, a compaction start, the person's own message: r13556), the same model named — is
        // not drawn again. Every other failure is drawn as before (not measured)
        const again = !!refusal && !!this._refusedTurn && this._refusedTurn.model === refusal.model;
        const lost = MessageWindow.lostSays(event.webui_says);
        if (!again && !other && !this._tornTold(event)) {
          const msg = this._create({
            role: 'system',
            status: 'error',
            content: [{ type: 'system_info', text: fails.error ? `Error: ${fails.error}` : 'Error', row: { code: 'error', ...(lost ? { says: lost } : {}) } }],   // `row`: which row it is, for the page's words (src/lib/notice-words.js rowWords)
          });
          // B-e243 (lane lg-providers, 主开发 r12733): the vendor REFUSED this conversation's model (its measured codes, a remote compact's
          // failure too) — the message marked for its card; its words stay its content (under «Details»); nothing is started
          markRefusal(msg, refusal);
          if (refusal) this._refusedTurn = { model: refusal.model };
          if (emit) this._emit({ op: 'create', message: msg });
        }
      } else if (type === 'turn_aborted' && !(event.jump && typeof event.jump === 'object')) {   // B-60a0 U4 (r14080 (ii)): a turn a JUMP stopped draws no «Interrupted» (the person's own cancel's row) — the jump's notice is that stop's one line
        const msg = this._create({
          role: 'system',
          status: 'interrupted',
          content: [{ type: 'system_info', ...(MessageWindow.heldCutOf(event.hold) ? { text: '', heldCut: MessageWindow.heldCutOf(event.hold) } : { text: 'Interrupted', row: { code: 'interrupted' } }), ...(this._cmdOpen.size ? { commandRunning: true } : {}) }],   // r14303 (the owner's word): a command the turn began had not ended at the Stop — the page says it may still run
        });
        if (emit) this._emit({ op: 'create', message: msg });
      }
      if (emit && over) this._emit({ op: 'meta', subtype: 'turn_complete', data: { cost: 0, modelUsage: null } });
      return;
    }

    if (type === 'token_count') {
      const info = event.info || {};
      // Shapes seen in the wild: rollout-native snake_case (last_token_usage),
      // and the v2 notification's nested camelCase ({ last, total })
      const last = info.last_token_usage || info.lastTokenUsage || info.last || info.total_token_usage || null;
      const total = info.total_token_usage || info.totalTokenUsage || info.total || null;
      const contextWindow = info.model_context_window || info.modelContextWindow || 0;
      if (last) this._status.lastUsage = {
        input_tokens: last.input_tokens || last.inputTokens || 0,
        cache_read_input_tokens: last.cached_input_tokens || last.cache_read_input_tokens || last.cachedInputTokens || 0,
        cache_creation_input_tokens: last.cache_creation_input_tokens || last.cacheCreationInputTokens || 0,
      };
      if (total) this._status.totalUsage = {
        total_tokens: total.total_tokens ?? total.totalTokens ?? 0,
        input_tokens: total.input_tokens ?? total.inputTokens ?? 0,
        cached_input_tokens: total.cached_input_tokens ?? total.cachedInputTokens ?? 0,
        output_tokens: total.output_tokens ?? total.outputTokens ?? 0,
        reasoning_output_tokens: total.reasoning_output_tokens ?? total.reasoningOutputTokens ?? 0,
      };
      if (contextWindow) this._status.contextWindow = contextWindow;
      // contextWindow rides the usage meta: the status bar's context% needs
      // BOTH numbers, and on a live session the window otherwise only arrived
      // via the attach-time chatStatus — a created-here codex session showed
      // "123k/?" until re-attach (2.368.15).
      if (emit && this._status.lastUsage) this._emit({ op: 'meta', subtype: 'usage', data: { ...this._status.lastUsage, contextWindow: this._status.contextWindow || 0, totals: this._status.totalUsage || null } });
      this._threadUsageMeta(last, total, emit);
      return;
    }

    if (type === 'sub_agent_activity') return this._processSubAgentActivity(event, emit);
    if (type === 'webui_helpers') { this._helpersOn = asArray(event.threads).length; return; }   // row B-5418: the whole list, by the wrapper (helpersNow)
    if (type === 'webui_reasons') { this._reasons = event.on === true; return; }   // (seesNow)

    if (type === 'thread_settings_applied') {
      // 0.153: the app-server's own confirmation of the thread's settings
      // (model / reasoning_effort / approval_policy / cwd…) — the typed source
      // for the status bar; never a card.
      const s = event.thread_settings && typeof event.thread_settings === 'object' ? event.thread_settings : {};
      if (s.model) this._status.model = String(s.model);
      // The THREAD's effort = what the next turn will run at (2.369.62: it is
      // NOT a statement about the turn in flight, which keeps the value its own
      // turn_context named — a set-effort mid-turn must not relabel the
      // messages already produced). Before any turn has named one it is also
      // the best answer for "now".
      if (s.reasoning_effort) {
        const level = String(s.reasoning_effort);
        this._noteEffort(this._status.effort ? null : level, level, emit);
      }
      return;
    }

    if (type === 'plan_updated') {
      // Codex update_plan → same pipeline as Claude's TodoWrite
      const todos = (Array.isArray(event.plan) ? event.plan : []).map((p) => ({
        content: p.step || '',
        status: p.status === 'inProgress' || p.status === 'in_progress' ? 'in_progress'
          : p.status === 'completed' ? 'completed' : 'pending',
      })).filter((t) => t.content);
      if (emit) this._emit({ op: 'meta', subtype: 'todos', data: todos });
      return;
    }

    if (type === 'agent_message_delta') {
      const streamKey = event.item_id || event.itemId || event.phase || this._currentTurnId || 'assistant';
      const delta = event.delta || '';
      if (!delta) return;
      const existingId = this.streamingAgentMessages.get(streamKey);
      if (existingId) {
        const existing = this.messageIndex.get(existingId);
        if (!existing) return;
        this._grow(existing, 'text', delta, emit);
      } else {
        // Do NOT finalize the other open streams here (2.368.16, owner's
        // "不是人话" report): codex collab/sub-agent turns interleave the
        // deltas of SEVERAL message items delta-by-delta (real buffer:
        // …464ab10d and …73147228 alternating per character), and closing
        // every open stream on each key switch chopped both messages into
        // per-run fragments ("断 AA 边", "缘小" …). Streams close per-key when
        // their full response_item:message arrives, and task_complete/
        // turn_aborted still finalize everything.
        const msg = this._create({
          role: 'assistant',
          status: 'streaming',
          content: [{ type: 'text', text: delta }],
          backendMeta: { phase: event.phase || null },
        });
        this.streamingAgentMessages.set(streamKey, msg.id);
        if (emit) this._emit({ op: 'create', message: msg });
      }
      return;
    }

    if (type === 'agent_reasoning_delta') {
      const streamKey = event.item_id || event.itemId || this._currentTurnId || 'reasoning';
      const delta = event.delta || '';
      if (!delta) return;
      const existingId = this.streamingReasoningMessages.get(streamKey);
      if (existingId) {
        const existing = this.messageIndex.get(existingId);
        if (!existing) return;
        this._grow(existing, 'thinking', delta, emit);
      } else {
        const msg = this._create({
          role: 'assistant',
          status: 'streaming',
          content: [{ type: 'thinking', text: delta }],
        });
        this.streamingReasoningMessages.set(streamKey, msg.id);
        if (emit) this._emit({ op: 'create', message: msg });
      }
      return;
    }

    if (type === 'collab_agent_begin') {
      const callId = event.call_id || event.callId || event.item_id || event.itemId;
      if (!callId) return;
      const pending = this.pendingToolCalls.get(callId);
      const msgId = pending?.msgId || this.toolCallMessageIds.get(callId);
      const existing = msgId ? this.messageIndex.get(msgId) : null;
      const taskInfo = {
        id: event.task_id || callId,
        type: 'agent',
        description: event.description || event.command || event.reason || formatToolName(event.tool || pending?.rawName || ''),
        status: 'running',
      };
      if (event.command) taskInfo.command = event.command;
      taskInfo.receiverThreadIds = asArray(event.receiver_thread_ids || event.receiverThreadIds);
      taskInfo.agentRole = event.agent_role || event.agentRole || '';
      taskInfo.agentNickname = event.agent_nickname || event.agentNickname || '';
      if (existing) {
        existing.taskInfo = taskInfo;
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo } });
      }
      return;
    }

    if (type === 'patch_apply_end' || type === 'collab_agent_end') {
      const callId = event.call_id || event.callId || event.item_id || event.itemId;
      if (!callId) return;
      const pending = this.pendingToolCalls.get(callId);
      if (type === 'patch_apply_end') {
        const output = typeof event.output === 'string'
          ? event.output
          : [event.stdout, event.stderr].filter(Boolean).join('\n');
        this._finalizeToolCall(callId, {
          output,
          isError: event.success === false || !!event.error || (!!event.status && event.status !== 'completed'),   // (one that the person declined was not made either)
          extraInput: event.changes ? { changes: event.changes } : null,
          rawName: pending?.rawName || 'apply_patch',
        }, emit);
      }
      const msgId = pending?.msgId || this.toolCallMessageIds.get(callId);
      const existing = msgId ? this.messageIndex.get(msgId) : null;
      if (existing?.taskInfo) {
        existing.taskInfo.status = event.success === false || event.error || event.status === 'failed' ? 'failed' : 'completed';
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } });
      }
      return;
    }

    if (type === 'agent_reasoning_section_break') {
      const streamKey = event.item_id || event.itemId || this._currentTurnId || 'reasoning';
      const existingId = this.streamingReasoningMessages.get(streamKey);
      if (!existingId) return;
      const existing = this.messageIndex.get(existingId);
      if (!existing) return;
      const prev = existing.content?.[0]?.text || '';
      if (prev.endsWith('\n\n')) return;
      existing.content = [{ type: 'thinking', text: prev ? `${prev}\n\n` : '' }];
      if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content: existing.content } });
      return;
    }

    // A ServerRequest the wrapper answered with a JSON-RPC error (2.369.58):
    // codex asked this client for something only a client that OWNS the value
    // can produce (a dynamic tool call, an attestation token, a ChatGPT token
    // refresh) or for a method we have no branch for. The turn FAILS CLEANLY,
    // and it says so here instead of hanging behind an unanswerable card.
    if (type === 'client_request_unsupported') {
      const method = String(event.method || '(unnamed)');
      this._noteUnknown('server_request', 'unsupported:' + method, event, emit);
      const msg = this._create({
        role: 'system',
        status: 'error',
        content: [{ type: 'system_info', text: `Codex asked VibeSpace for "${method}", which this client cannot answer${event.reason ? ` (${event.reason})` : ''} — the request was declined.` }],
      });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }

    if (type === 'entered_review_mode' || type === 'exited_review_mode') {
      const text = type === 'entered_review_mode' ? 'Entered review mode' : 'Exited review mode';
      const msg = this._create({ role: 'system', content: [{ type: 'system_info', text }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }

    if (type === 'review_started') {
      const reviewThreadId = event.review_thread_id || event.reviewThreadId || null;
      const delivery = event.delivery || 'inline';
      const targetType = event.target?.type || event.targetType || 'review';
      const text = delivery === 'detached'
        ? `Detached review started (${targetType})`
        : `Review started (${targetType})`;
      const msg = this._create({
        role: 'system',
        content: [{ type: 'system_info', text }],
        backendMeta: { reviewThreadId, delivery, target: event.target || null },
      });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }

    if (type === 'error') this._errorLine = { error: event, n: this._drawn };
    if (SKIPPED_EVENT_TYPES.has(type)) return;
    this._noteUnknown('event_msg', type, event, emit);
  }

  /** DOES THE PROGRAM'S OWN FILE SAY THAT THIS TURN FAILED? It knows no `task_failed`, which is the wrapper's word (read live, and gone from its
   *  buffer some time after): the reason stands on the turn's end (`error`: core's {message, codex_error_info}, or bare words), or on an `error`
   *  line of its own behind which nothing was drawn before that end. An end without a last word says nothing by itself: a turn may end so
   *  → the same as the wrapper's record of it | null */
  _failureOnEnd(event) {
    const line = this._errorLine, e = event.error || (line && line.n === this._drawn ? line.error : null); this._errorLine = null; if (!e) return null;
    const text = typeof e === 'string' ? e : typeof e.message === 'string' ? e.message : '';
    return { type: 'task_failed', turn_id: event.turn_id, error: text, codexErrorInfo: (typeof e === 'object' && (e.codex_error_info ?? e.codexErrorInfo)) || null };
  }

  _processServerRequest(payload, emit) {
    const requestId = payload.id;
    const method = payload.method || '';
    const params = payload.params || {};
    const itemId = params.itemId || params.item_id || params.approvalId || null;

    const permission = {
      requestId,
      toolName: 'Permission',
      input: params,
      suggestions: params.proposedExecpolicyAmendment || [],
      resolved: null,
      kind: 'approval',
      method,
      asked: askedOf(params),   // what it says beside it (src/team-approval.js)
    };

    if (method === 'item/commandExecution/requestApproval') {
      permission.toolName = 'Bash';
      permission.input = { command: params.command || '', cwd: params.cwd || '', reason: params.reason || '' };
    } else if (method === 'item/fileChange/requestApproval') {
      permission.toolName = 'Patch';
      permission.input = { reason: params.reason || '', grantRoot: params.grantRoot || '' };
    } else if (method === 'item/permissions/requestApproval') {
      permission.toolName = 'Permissions';
    } else if (method === 'item/tool/requestUserInput') {
      permission.toolName = 'User Input';
      permission.kind = 'user_input';
      permission.questions = asArray(params.questions);
    } else if (method === 'mcpServer/elicitation/request') {
      // MCP ELICITATION (2.369.58) — an MCP server asking the human for
      // structured input. It renders as the SAME question-card family as
      // AskUserQuestion / requestUserInput; the rows come from the WRAPPER
      // (`payload.questions`, derived from the requestedSchema by the same
      // function that maps the answer back onto the right property), so the
      // card and the reply can never disagree.
      // `mode:'url'` carries no schema — it is "open this link and confirm",
      // i.e. the plain approve/deny card, and the reply is {action:'accept'}.
      permission.toolName = params.serverName ? `MCP: ${params.serverName}` : 'MCP';
      permission.input = { message: params.message || '', mode: params.mode || 'form', ...(params.url ? { url: params.url } : {}) };
      const rows = asArray(payload.questions);
      if (rows.length && params.mode !== 'url') {
        permission.kind = 'user_input';
        permission.questions = rows;
      }
    }

    const requestKey = String(requestId);
    const approvalEntry = { itemId, permission, msgId: null };

    let existing = null;
    if (itemId) {
      const pending = this.pendingToolCalls.get(itemId);
      existing = pending ? this.messageIndex.get(pending.msgId) : null;
    }
    if (existing) {
      existing.permission = permission;
      approvalEntry.msgId = existing.id;
      this.pendingApprovals.set(requestKey, approvalEntry);
      if (emit) this._emit({ op: 'edit', id: existing.id, fields: { permission } });
      return;
    }

    const msg = this._create({
      role: 'tool',
      status: 'pending',
      content: [{ type: 'tool_call', toolCallId: itemId || String(requestId), toolName: permission.toolName, input: permission.input }],
      toolCallId: itemId || String(requestId),
      toolName: permission.toolName,
      permission,
    });
    approvalEntry.msgId = msg.id; approvalEntry.ownCard = permission.kind === 'user_input';   // a question: no step stands behind its card, so no end comes for it
    this.pendingApprovals.set(requestKey, approvalEntry);
    if (emit) this._emit({ op: 'create', message: msg });
  }

  _processServerRequestResolved(payload, emit) {
    const requestId = String(payload.id);
    const decision = payload.decision || payload.result || 'denied';
    const pending = this.pendingApprovals.get(requestId);
    if (!pending) return;
    const answers = normalizeUserInputAnswers(payload.answers);
    pending.permission.resolved = isAllowedServerDecision(decision) ? 'allowed' : 'denied';
    if (answers) pending.permission.answers = answers;

    const itemId = pending.itemId;
    let existing = pending.msgId ? this.messageIndex.get(pending.msgId) : null;
    if (!existing && itemId) {
      const toolPending = this.pendingToolCalls.get(itemId);
      existing = toolPending ? this.messageIndex.get(toolPending.msgId) : null;
    }
    if (existing) {
      existing.permission = pending.permission; const over = !!pending.ownCard && existing.status === 'pending'; if (over) existing.status = 'complete';   // …it is over with its answer, as in src/acp-message-manager.js (row B-5418: it went before what the turn did next)
      if (emit) this._emit({ op: 'edit', id: existing.id, fields: { permission: existing.permission, ...(over ? { status: existing.status } : {}) } });
    }
    this.pendingApprovals.delete(requestId);
  }
}

CodexMessageManager._seenUnknownRecords = new Set();
CodexMessageManager._seenShapeDrift = new Set(); // telemetry `harness-shape-drift` once per process per shape (§3)
CodexMessageManager.SKIPPED_RECORD_TYPES = SKIPPED_RECORD_TYPES;
CodexMessageManager.SKIPPED_RESPONSE_ITEM_TYPES = SKIPPED_RESPONSE_ITEM_TYPES;
CodexMessageManager.SKIPPED_EVENT_TYPES = SKIPPED_EVENT_TYPES;
CodexMessageManager.ITEM_COMPLETED_SKIPPED_TYPES = ITEM_COMPLETED_SKIPPED_TYPES;

module.exports = { CodexMessageManager, userItemOf, opensWithServerFrame };
