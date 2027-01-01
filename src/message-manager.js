/**
 * MessageManager — converts raw Claude stream-json messages into normalized messages.
 *
 * Each NormalizedMessage has a stable CONTENT-DERIVED ID (see _nextId), a role, status, and content blocks.
 * Tool calls and their results are merged into single messages server-side.
 * Streaming text is modeled as repeated edits to the same message.
 *
 * Two modes:
 *   1. Historical: bulk-convert JSONL array → NormalizedMessage[]
 *   2. Real-time: process one message at a time, emitting create/edit ops
 *
 * Backend-agnostic: other adapters (Codex, Gemini, etc.) can produce the same
 * NormalizedMessage format via their own normalizer.
 */

const { rewoundByRecord, applyRewound, rewoundOp } = require('./rewind-ops.js');
const { cutOf, withPress, pressesAmong, isPersonPrompt, isSummary, isBoundary, carriedOver, lastSeenIdOf, Chain, rowOfChain, saysNoLeaf, REWIND_REQUEST_PREFIX, REWIND_FILES_PREFIX } = require('./rewind-cut.js'); // B-437e: the person's rewind, in record order (the cut only — the device bundles this file)
const { workflowNameFromAck, shortWorkflowName } = require('./workflow-name.js');
const { askedOf } = require('./ask-facts.js');
const { markRefusal, refusalBy } = require('./model-refusal.js'); // B-e243: the vendor refused the conversation's model — the card's mark
const { drawnSidesOfBase64 } = require('./image-attach-rule.js'); // PURE (row B-f15b): the sides a lifted picture is drawn with
const { shellSaid, isPictureLine } = require('./assistant-note.js'); // PURE: the record of what a line run in the terminal's own shell said
const { VIBESPACE_NOTICE_HEAD } = require('./notification-senders.js'); // PURE: the head our notifications open with (S3 verify F3: a peer record's PATH, peerOriginOf)
const { offerOf, offerResolution } = require('./reset-credit.js'); // PURE: the reset-credit offer a peer card may carry (design-reset-credits §5) + its resolution (lane reset-path R3)
const { refOf: channelRefOf } = require('./channel-ref.js'); // PURE (B-c127): a channel notice's conversation — `peerChannel`
const { groupOf: groupCardOf, readReport, cardOfReport, readHandOver, recordedKeyOf } = require('./group-card.js'); // PURE (lane group-report-card): a group message's card facts — `peerGroup`
const { MessageWindow } = require('./message-window.js'); // the ordered card list + its window arithmetic (dc-twins M10)
const { factsOf } = require('./read-once.js'); // PURE (主开发 r16307): what a list that passes a record's second place over says of itself
const { COST_START, costBegins, costFold, costKey, costShown, validCost } = require('./cost-segments.js'); // PURE (2.369.402): THE ONE fold of the CLI's running totals — the restore's too
const { staleFromDenyMessage } = require('./browser-stale.js'); // PURE (lane J r2): a deny naming browser_paused = the takeover's stale answer
const { unknownFields: shapeUnknownFields, carrierOf: shapeCarrierOf, unknownFieldsSample, SCHEMA_CLI_VERSIONS, TRANSCRIPT_KINDS, RUN_KINDS } = require('./record-shape.js'); // §3 schema drift (2026-09-21); B-f1a2: the record table
const { helperAskOf, askRecordOf, askState, pendingAsksOf, asksSignature, askTransition, isWaiting, ASK_INITIAL, ASK_RECORD_EVENTS, RESULT_EVENT_OF, isUnknownOutcome, putAsk, capHeld, letByOf, noteLetRun } = require('./helper-ask.js'); // PURE (lane S1): a helper's permission ask — the parent's card, its view, the waiting chip
const { helperWaits, noticeOf } = require('./conversation-facts.js'); // PURE (B-939e): does a record say that a helper waits for its own helpers? what does a task's notice say?
const { permissionOutcome, outcomeHead, isStoppedRun, isAgentCutOff, callEndWhy, refusalAnswer } = require('./permission-outcome.js'); // PURE (lane S1 verify r5): the CENSUS of the CLI's own permission-outcome sentences — the ONE reader of a tool_result's word
const { safetyStopOf } = require('./safety-stop.js'); // PURE (lane classifier-stop-card): the CENSUS of the CLI's own safety-stop sentences — the stop card's one reader

// The program's own words that an answer it was writing is given up and made anew (row B-f955: _writingMeets)
// A cut behind a block that stands whole (a text, or a thinking) has no retry: the program tells the model in a line of its own to go on, and the model writes that text anew under another id (measured on 2.1.358; 主开发 r19071). Any other line it writes
// itself, a Stop hook's, is no such word; nor is a helper's
const CUT_SHORT = /^Your response above was cut off mid-stream\b/;
const givenUp = (raw) => (raw.type === 'system' ? raw.subtype === 'api_retry' || raw.subtype === 'model_refusal_fallback'
  : raw.type === 'user' && raw.isSynthetic === true && !raw.parent_tool_use_id && [raw.message?.content].flat().some((b) => CUT_SHORT.test(typeof b === 'string' ? b : (b && b.type === 'text' && b.text) || '')));
// System subtypes _processSystem actually renders/consumes — anything else
// trips the unhandled-subtype breadcrumb (2.227.5). Keep in sync when adding
// a branch; task_* are handled under the tool_use_id path.
const HANDLED_SYSTEM_SUBTYPES = new Set([
  'init', 'hook_response', 'stop_hook_summary', 'model_refusal_fallback',
  'late_allow_not_run',     // 2.1.328 {request_id, tool_use_id, reason}: a LATE Allow did not run the call — the card the person pressed says so (B-9ff2's remainder, r1210)
  'model_refusal_no_fallback',
  'task_started', 'task_progress', 'task_notification',
  // api_retry is DELIBERATELY card-less: the server feeds it into the
  // streaming label ("API retrying (3/10, HTTP 500)…") — one card per retry
  // attempt would spam the transcript. Listed here so the unknown-subtype
  // breadcrumb stops firing for it.
  'api_retry',
  // session_state_changed is DELIBERATELY card-less too: it is the CLI's own
  // authoritative turn state (idle|running|requires_action, env-gated at spawn
  // — see src/adapters/claude-code.js) and the SERVER consumer drives
  // _isStreaming + the status bar's third state from it. A card per state flip
  // would be several per turn. Listed so the unknown-subtype breadcrumb stops
  // firing for a record we handle (the 2.289.0 rate_limit_event lesson: the
  // set lagging the handler made the breadcrumb lie).
  'session_state_changed',
  // status is card-less for the same reason and is the CLI's REAL compaction
  // channel on our stdout (§2.11): {status:'compacting'} … {status:null,
  // compact_result} — verified in a production buffer's 2.9-minute AUTO
  // compaction, where `compact_progress` never appeared. The server consumer
  // (src/server/stdout/claude-stream-json.js) turns it into the spinner label,
  // _streamingKind and the Compact-now card's stage; a card per status flip
  // would be two per compaction. The same subtype also carries the CLI's
  // permission-mode echo ({status:null, permissionMode}) — also card-less: the
  // consumer adopts the mode as it does an init's (主开发 r15159).
  'status',
  // Fire-and-forget full command-list push (2.1.257). Card-less by design:
  // it re-points the composer's completion list, it is not an event.
  'commands_changed',
  // design-unknown-records (2026-09-21), the census's top-5 routed:
  'notification',            // the REPL's own user-facing queue → a priority-coloured notice card (keyed dedupe per turn); immediate/high also toast via the server consumer
  'local_command',           // history-only: the TUI user's slash command → the existing <command-name> bubble
  'away_summary',            // history-only: "what happened while you were away" → the dim Recap card (markdown)
  'turn_duration',           // history + stream: merged into the turn's last message meta (popup row "Turn: 3m18s · 66 messages")
  'background_tasks_changed', // a LEVEL signal (the full live set): reconciles the task cards + the status-bar chip meta op
  'task_updated',            // {task_id, patch:{status}} → applied to the task card (closes a failed task without waiting for task_notification)
  'code_change_published',   // ONE small "PR #608 pushed" card (escaped link) — the same fact as the transcript's pr-link row
  'instruction_size_warning', // 2.1.288 (lane cli-2-1-288-records): CLAUDE.md + rules + imports over the model's limit → the dim harness notice "the CLI warns the instructions are large: N characters (limit M)" — never red
  'session_writes_lost', // 2.1.319 (lane cli-2-1-319-records): the transcript and/or ~/.claude.json lost writes to a full disk or a used-up quota, sent once as the CLI exits 0 → a WARNING line in our words with the door (free up space) — the binary calls it «safe to ignore», the person must still hear it
  'file_attachments_missing', // 2.1.296 (lane record-oracle-2-1-296): the files an inbound user message's file_attachments named that did not arrive → ONE plain dim line "N of M attached files did not reach Claude" (the reason codes on hover) — never red
  'per_turn_effort_changed', // 2.1.281 (B-8dcf ①): the API refused effort per turn and the CLI stopped sending it (sent once, before the retried request) → ONE dim notice in our words: from here on an effort switch rewrites the prompt cache (until a later init says per_turn_effort_active again); `true` is card-less
  'informational',           // the CLI's text banner → a dim card, its words verbatim at `level`; the SAFETY STOP line (src/safety-stop.js) + its model-only nudge → ONE worded stop card (lane classifier-stop-card — was the red Unknown-event card)
]);

// ── THE claude INIT FRAME (2.1.257 `system`/`init`) ─────────────────────────
// Every field below is VERBATIM from the binary's own zod schema (dumped, per
// the facts law — `strings` over the 2.1.257 binary, the `xie` schema object),
// every one is optional TO US — a consumer that finds nothing must fall back to
// what it does today — but NOT optional in the schema: only agents / betas /
// terminal_slash_commands / plugin_errors / plugin_warnings / mcp_server_errors
// / memory_paths carry `.optional()` (measured over 2.1.238/.239/.257), so the
// presence of any other key says nothing about which CLI wrote it. We used to keep
// three of them (model / permissionMode / slash_commands) and drop the rest,
// so a FAILED MCP server — a real, present condition in this instance's own
// sessions — was invisible: its tools simply did not exist.
//   mcp_servers        [{name, status}]            status is an OPEN string set
//                                                  ('connected' | 'failed' |
//                                                  'needs-auth' observed here);
//                                                  anything not 'connected' is
//                                                  reported, never enumerated.
//   plugin_errors      [{plugin, type, message}]   demoted plugins (absent when
//                                                  none — and ALSO absent on
//                                                  frame-persisting lanes, so
//                                                  an absent key never means
//                                                  "clean load", which is why
//                                                  nothing here ever renders a
//                                                  green "all fine" claim)
//   mcp_server_errors  [{name, type, message}]     --mcp-config entries skipped
//   plugin_warnings    [{plugin, type, message}]   advisory
//   memory_paths       {auto?, team?}              "Lets SDK renderers classify
//                                                  Read/Write/Edit tool calls
//                                                  on these paths as memory
//                                                  operations without
//                                                  re-implementing CLI path
//                                                  detection" (upstream's own
//                                                  words for why it exists)
//   terminal_slash_commands  string[]              "Subset of slash_commands
//                                                  whose UX is bound to the
//                                                  local terminal… Phone/remote
//                                                  UIs should hide these"
const strList = (v, cap) => (Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean).slice(0, cap) : null);
const objList = (v, keys, cap) => (Array.isArray(v)
  ? v.filter((x) => x && typeof x === 'object').slice(0, cap).map((x) => Object.fromEntries(keys.map((k) => [k, x[k] == null ? '' : String(x[k]).slice(0, 400)])))
  : null);

/** The facts of a claude init frame, in CLIENT spelling. Null-valued keys are
 *  dropped so "the CLI said nothing" and "the CLI said empty" stay different
 *  answers (a producer that says nothing must never look like a session with
 *  zero skills — codex/ACP build initData with no frame at all). */
function initFrameFacts(raw) {
  const out = {};
  const put = (k, v) => { if (v != null) out[k] = v; };
  put('tools', strList(raw.tools, 200));
  put('agents', strList(raw.agents, 100));
  put('skills', strList(raw.skills, 200));
  put('betas', strList(raw.betas, 40));
  put('slashCommands', strList(raw.slash_commands, 200));
  put('terminalSlashCommands', strList(raw.terminal_slash_commands, 100));
  put('mcpServers', objList(raw.mcp_servers, ['name', 'status'], 60));
  put('mcpServerErrors', objList(raw.mcp_server_errors, ['name', 'type', 'message'], 40));
  put('plugins', objList(raw.plugins, ['name', 'path', 'source', 'version'], 60));
  put('pluginErrors', objList(raw.plugin_errors, ['plugin', 'type', 'message'], 40));
  put('pluginWarnings', objList(raw.plugin_warnings, ['plugin', 'type', 'message'], 40));
  if (raw.output_style != null) out.outputStyle = String(raw.output_style).slice(0, 80);
  if (raw.claude_code_version != null) out.version = String(raw.claude_code_version).slice(0, 40);
  if (raw.memory_paths && typeof raw.memory_paths === 'object') {
    const mp = {};
    for (const k of ['auto', 'team']) if (raw.memory_paths[k]) mp[k] = String(raw.memory_paths[k]).slice(0, 400);
    if (Object.keys(mp).length) out.memoryPaths = mp;
  }
  return out;
}

/** Names out of a `commands_changed` payload. The rows are RICH objects
 *  ({name, description, argumentHint, aliases?} — the same schema `/help`
 *  reads), never bare strings like init's `slash_commands`; a producer that
 *  ever sends strings is still read correctly. Returns null when the record
 *  carries no array at all (⇒ do nothing; an empty array is a real answer). */
function commandNames(commands) {
  if (!Array.isArray(commands)) return null;
  return commands.map((c) => String((c && typeof c === 'object' ? c.name : c) || '')).filter(Boolean).slice(0, 200);
}


// Cross-session peer display name (2.361.6, owner report: the card showed the
// raw uds socket path). Precedence: origin.name (the CLI includes the sender's
// session name since 2.1.23x) → the wrapper tag's from-name attribute (older
// records) → a non-socket origin.from → null (renderer shows a generic label;
// a unix socket path is never a user-facing identity).
// A hook's stdout is usually its PROTOCOL JSON ({"continue":true,…} or
// {"hookSpecificOutput":{"additionalContext":"…"}}): the human-relevant part is
// the additionalContext (or a block decision/reason); '' when it says nothing.
// ONE unwrap for the transcript's hook attachments and the live stream's
// hook_response (B-40f8 ②).
function hookPayloadText(raw) {
  let meaningful = String(raw || '').trim();
  try {
    const j = JSON.parse(meaningful);
    if (j && typeof j === 'object' && !Array.isArray(j)) {
      const extra = j.hookSpecificOutput?.additionalContext;
      meaningful = typeof extra === 'string' ? extra.trim() : '';
      if (!meaningful && (j.decision || j.reason)) meaningful = [j.decision, j.reason].filter(Boolean).join(': ');
    }
  } catch { /* not JSON — keep the raw text */ }
  return meaningful;
}

function peerDisplayName(origin, text) {
  return peerOriginOf(origin, text).name;
}
// Our Background Work frame counts as OURS only at the START of the delivered
// text — after the CLI's own "Another Claude session sent a message:" wrap and
// (since lane S3) our notice head. Anywhere else it is somebody QUOTING it (a
// group wake carrying a member's words), which must never name the record.
const escRe = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NOTICE_AT_START_RE = new RegExp('^\\s*(?:Another Claude session sent a message:\\s*)?' + escRe(VIBESPACE_NOTICE_HEAD));
const BW_AT_START_RE = new RegExp('^\\s*(?:Another Claude session sent a message:\\s*)?(?:' + escRe(VIBESPACE_NOTICE_HEAD) + '\\s*)?\\[VibeSpace Background Work\\] \\w+ "([^"]+)"');
/**
 * WHO sent a transcript peer record and WHICH PATH its words took (S3 verify
 * F3 — the head and a name are words a sender can type; the rung that names a
 * record is not). → {name, via}:
 *   origin.name / a cross-session `from-name` / the vibespace-msg frame / a
 *   non-socket origin.from — a name the SENDER chose ⇒ via 'peer' (never a
 *   notice, whatever it is called or says);
 *   our Background Work frame at the start ⇒ via 'notification';
 *   nothing names it ⇒ {name:null, via:null} (the renderer then reads the head
 *   as the witness of a name-less server post).
 * peerDisplayName is its `.name` (every existing caller unchanged).
 */
function peerOriginOf(origin, text) {
  if (origin && origin.name && String(origin.name).trim()) return { name: String(origin.name).trim(), via: 'peer' };
  const s = String(text || '');
  const m = /<cross-session-message[^>]*\bfrom-name="([^"]+)"/.exec(s);
  if (m) return { name: m[1], via: 'peer' };
  // SERVER-posted deliveries (vibespace-msg / Background Work) reach the CLI
  // as an unregistered poster: origin has NO name and from:"unknown" — but the
  // framed text itself names the sender. Parse it so rebuilds match the card
  // the delivery site rendered live (2.363.0).
  const vm = /Message from session "([^"]+)" \(via vibespace-msg/.exec(s);
  if (vm) return { name: vm[1], via: 'peer' };
  const bw = BW_AT_START_RE.exec(s);
  if (bw) return { name: 'Background Work · ' + bw[1], via: 'notification' };
  const f = origin && origin.from;
  if (f && f !== 'unknown' && !String(f).startsWith('uds:')) return { name: String(f), via: 'peer' };
  // A GROUP REPORT the server posted (lane peer-card-sender, B-9fd6): a wake's record is name-less too, and the
  // framed report it holds names its senders and its group — read back (PURE group-card readReport) only when it
  // OPENS the delivery (our own notice head never does); the call site draws the card (`applyPeerOrigin`, via 'peer').
  const report = NOTICE_AT_START_RE.test(s) ? null : readReport(s);
  return report ? { name: null, via: null, report } : { name: null, via: null };
}
/** B-d868 — WHO STARTED A TURN, read off the CLI's OWN RECORD of the command that opened it (a kept fact with its source,
 *  never guessed afterwards): → {by, name?, kind?}
 *    'person'       the record is a frame the wrapper STAMPED as the person's (chat-wrapper frame_stamp: a turn-opening frame
 *                   with a message id and no origin) — `stamped`; the person typed it
 *    'peer'         a peer record naming its sender (another session, vibespace-msg — peerOriginOf's name)
 *    'notification' VibeSpace's own Background Work notice (peerOriginOf via 'notification')
 *    'group'        a group report the server posted (peerOriginOf's report)
 *    'task'         a background task's own notification (origin.kind 'task-notification'); whose it was: src/server/turn-log.js heard, off the same record
 *    'server'       any other origin VibeSpace or the CLI wrote (its kind kept)
 *    'unrecorded'   no record, or a record nothing names — NEVER «the person» unproved (主开发, 2026-11-18 09:01Z) */
const BARE_STOP = /^\[Request interrupted by user(?: for tool use)?\]$/;   // the program's marker and nothing beside it (src/permission-outcome.js rows Jw and Ud)
/** B-fcd6 (主开发 r5807's first law): the wrapper's `webui_stop_hold` on the result of a turn the CLI began BY ITSELF after a Stop
 *  (data/bin/chat-wrapper.js holdTurn: interrupted on its init) → the row's fact, closed words only: WHAT woke it (`by`: 'task' a
 *  background task's end · 'held' a frame the CLI still held · 'cli' nothing it named), the tasks' own words (the agent's, at most
 *  three, cut — drawn as text, never markup), and — when its request had already left — B-28b1's two facts (how, cut). */
function stopHeldOf(h) {
  const by = h.by === 'task' || h.by === 'held' ? h.by : 'cli';
  const tasks = Array.isArray(h.tasks) ? h.tasks.slice(0, 3).map((t) => String((t && t.description) || '').slice(0, 120)).filter(Boolean) : [];
  const late = h.late && typeof h.late === 'object' ? { how: h.late.how === 'answered' ? 'answered' : 'billed', cut: h.late.cut !== false } : null;
  return { by, ...(h.stop === 'fallback' ? { stop: 'fallback' } : {}), ...(tasks.length ? { tasks } : {}), ...(late ? { late } : {}) };   // r5988 (a): who stopped it
}
function turnOpenerOf(rec, { stamped = false } = {}) {
  if (stamped) return { by: 'person' };
  if (!rec || rec.type !== 'user') return { by: 'unrecorded' };
  const o = rec.origin;
  if (!o || typeof o !== 'object') return { by: 'unrecorded' };
  if (o.kind === 'task-notification') return { by: 'task' };
  if (o.kind === 'peer') {
    const c = rec.message && rec.message.content;
    const text = typeof c === 'string' ? c : (Array.isArray(c) ? c.map((b) => (b && b.text) || '').join('\n') : '');
    const po = peerOriginOf(o, text);
    if (po.report) return { by: 'group' };
    if (po.via === 'notification') return { by: 'notification', name: String(po.name || '').slice(0, 80) };
    if (po.name) return { by: 'peer', name: String(po.name).slice(0, 80) };
    return { by: 'server' };
  }
  return { by: 'server', ...(typeof o.kind === 'string' && o.kind ? { kind: o.kind.slice(0, 40) } : {}) };
}
/** B-d868 (the delta read's must): the fact a vault ASK reads. The ask is answered by the turn running when it arrives — but a
 *  BACKGROUND task a turn launched (a helper agent, a background command) may ask after that turn ended, while a turn somebody
 *  else opened runs. `background` = the openers of the turns that launched the background tasks still running (claude-stream-json
 *  keeps them as opener KEYS `by|name`, the turn each task's own task_started came in — «unknown» when that attach never saw it
 *  start). Any of them other than this turn's opener ⇒ «not recorded» (why: background) —
 *  never the running turn's «you» for words a helper of another turn asked. PURE. */
function turnByForAsk(tb, background = []) {
  if (!tb || typeof tb !== 'object' || typeof tb.by !== 'string') return null;
  const by = tb.by.slice(0, 20), name = typeof tb.name === 'string' && tb.name ? tb.name.slice(0, 80) : '';
  const key = by + (name ? '|' + name : '');   // the opener's key: its kind AND its name (a helper of peer A asking in peer B's turn is not B's)
  if ((Array.isArray(background) ? background : []).some((b) => b !== key)) return { by: 'unrecorded', why: 'background' };
  return { by, ...(name ? { name } : {}) };
}
/** The words the CLI RECORDED for a peer card whose text was re-drawn from them (a framed group report) — what the
 *  rebuild's card matching reads (normalizers `recordedTextOf`); a symbol, so it never rides a message to a client. */
const PEER_RECORDED = Symbol('peerRecorded');
/** WHAT THE FILE'S RECORD OF A CARD IS FOUND BY, on a message of another agent the hub drew itself (at the post, or from the turn's result): it wears no record's id. The CLI's own id of the message, else its words as they
 *  were posted. Read by src/server/card-lines.js alone; a symbol, as above */
const RECORD_KEY = Symbol('recordKey');
function foundBy(msg, msgId, recorded, words) {
  const key = msgId ? { k: 'p', v: String(msgId) } : recorded ? recordedKeyOf(recorded, words) : null;
  if (key) Object.defineProperty(msg, RECORD_KEY, { value: Object.freeze(msgId ? key : { k: 'w', ...key }), enumerable: false, configurable: true, writable: true });
}
const LET_AFTER = Object.freeze({ allow: 'allowed', deny: 'denied' });   // what a main card's own answer is in THE ASK TABLE (B-3082)
const TOLD = Symbol('vibespace: when the history last told of this task');   // on a card's taskInfo, no page reads it (_told)
/** A transcript peer record's provenance onto its card (the three claude sites): the name and the PATH, and — for a
 *  server-posted group report (B-9fd6) — the group card it was live: "<sender(s)> → <group>", the words without the
 *  frame (the message that woke it; every message, each sender named, when the report carried several). */
function applyPeerOrigin(msg, po, recorded) {
  msg.peerFrom = po.name;
  if (po.via) msg.peerVia = po.via; // S3 verify F3: the rung that named it, never the words
  if (po.handOver) msg.handedBy = po.handOver;   // the press that handed it to a running turn (row B-74e3): where the group's own cards of that press stand, the older pages leave this one out (src/server/card-lines.js ownCards)
  const card = po.report ? cardOfReport(po.report, msg.ts, po.handOver ? 'report' : 'wake') : null;
  if (!card) return msg;
  msg.peerGroup = card.group;
  msg.peerVia = 'peer';
  msg.peerFrom = card.group.self ? null : card.fromName;
  msg.content = [{ type: 'text', text: card.text }];
  Object.defineProperty(msg, PEER_RECORDED, { value: String(recorded || ''), enumerable: false, configurable: true, writable: true });
  return msg;
}

// Result-error classes the UI ACTS on (2.365.0). 'prompt-too-long' = the
// conversation no longer fits the model's context window: every following
// send fails identically until the conversation is compacted, so the renderer
// turns it into a guidance card with a Compact-now action instead of a bare
// "Error: Prompt is too long" line (the userN incident: bare line, then a
// minute-long /compact that got Stop-clicked into "Compaction canceled.").
// Phrases = the CLI's own prompt_too_long detector family (2.1.238).
const PROMPT_TOO_LONG_RE = /prompt is too long|input is too long for requested model|exceeds? (the )?(model'?s )?context (window|limit)|context window (is )?(full|exceeded)/i;
function classifyResultError(text) {
  return PROMPT_TOO_LONG_RE.test(String(text || '')) ? 'prompt-too-long' : null;
}

/** lane chat-attachments-persist (the cut, 主开发 2026-11-13: «the record is the store»): A PICTURE'S PLACE IN ITS RECORD —
 *  `{b, tx, agent?, key}` of the record + the picture's ordinal `n` among the record's image blocks in DOCUMENT ORDER (a
 *  message's own image blocks and each tool_result's, as they come) — the order src/transcript-picture.js reads them in.
 *  tx = the record's own transcript id (sessionId; the live stream's session_id), else the reader's (threadId); key = the
 *  record's uuid (measured on 2.1.322: the live record's uuid IS its transcript line's); agent = a sub-agent's file
 *  (agentId; live agent_id). No tx or no key ⇒ no place. PURE. */
const PLACE_RE = /^[A-Za-z0-9_-]{1,128}$/;
function pictureBaseOf(raw, fallbackTx = null) {
  if (!raw || typeof raw !== 'object') return null;
  const tx = (typeof raw.sessionId === 'string' && raw.sessionId) || (typeof raw.session_id === 'string' && raw.session_id) || fallbackTx;
  const key = typeof raw.uuid === 'string' ? raw.uuid : null;
  const agent = (typeof raw.agentId === 'string' && raw.agentId) || (typeof raw.agent_id === 'string' && raw.agent_id) || null;
  if (!tx || !key || !PLACE_RE.test(tx) || !PLACE_RE.test(key) || (agent && !PLACE_RE.test(agent))) return null;
  return { b: 'claude', tx, ...(agent ? { agent } : {}), key };
}
/** r10747 (3): A HANDED BLOCK's OWN PICTURE ORDINAL (src/transcript-service.js slabResults: a block handed alone keeps its record's count)
 *  rides this symbol — no stored record can carry it (JSON names no symbol) and no view shows it */
const PICTURE_N0 = Symbol('vibespace: a handed block\'s own picture ordinal');
/** each tool_result block of the record → the ordinal of its first picture (document order, every image block counted) */
function pictureOrdinalsOf(raw) {
  const out = new Map();
  const content = raw && raw.message && Array.isArray(raw.message.content) ? raw.message.content : [];
  let n = 0;
  for (const b of content) {
    if (!b || typeof b !== 'object') continue;
    if (b.type === 'image') n++;
    else if (b.type === 'tool_result') { if (Number.isInteger(b[PICTURE_N0]) && b[PICTURE_N0] >= 0) n = b[PICTURE_N0]; out.set(b, n); if (Array.isArray(b.content)) for (const c of b.content) if (c && c.type === 'image') n++; }   // __n0: a block handed alone keeps its record's count (src/adapters/codex.js resultLines, 主开发 r10682 R3)
  }
  return out;
}

/** tool_result content → { text, images }. Text/other blocks keep the exact
 *  previous shape (string passthrough; arrays JSON-stringified so the
 *  renderer's `[{` Agent-result parse still works); image blocks are LIFTED
 *  OUT as {mediaType, bytes, w?, h?} and replaced by a one-line marker. lane chat-attachments-persist: `place` (a record's
 *  {b, tx, agent?, key, n0}) — each lifted picture carries its place {…, n} so the view can draw it FROM THE RECORD. */
function splitToolResultContent(content, place = null) {
  if (typeof content === 'string') return { text: content, images: [] };
  if (!Array.isArray(content)) return { text: JSON.stringify(content || ''), images: [] };
  const images = [];
  const rest = [];
  let i = 0;
  for (const b of content) {
    if (b && typeof b === 'object' && b.type === 'image') {
      const data = b.source?.data || '';
      const bytes = Math.round(data.length * 3 / 4);
      const n = i++;
      const where = place && data ? { b: place.b, tx: place.tx, ...(place.agent ? { agent: place.agent } : {}), key: place.key, n: (place.n0 || 0) + n } : null;
      images.push({ mediaType: b.source?.media_type || 'image/png', bytes, ...drawnSidesOfBase64(data), ...(where ? { place: where } : {}) });   // w, h: the room its card keeps (row B-f15b), read here, where the bytes are
      rest.push({ type: 'text', text: `[image ${b.source?.media_type || 'image/png'} · ${Math.max(1, Math.round(bytes / 1024))} KB]` });
    } else rest.push(b);
  }
  if (!images.length) return { text: JSON.stringify(content), images: [] };
  return { text: JSON.stringify(rest), images };
}

/** The TEXT of a tool_result's content (B-63f1). The CLI writes a plain string OR
 *  a list of blocks — every background Agent's launch ack since 2.1.81 is a
 *  one-text-block list — and `splitToolResultContent` keeps a list as its JSON
 *  for the card, which no text reader matches: a HISTORY rebuild (no stream
 *  task_started) never learned which helper an Agent card launched. */
function toolResultText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
}

/** A `<synthetic>`-model record, or one whose usage counts nothing, describes
 *  no API request — the CLI's own limit/credit rejection has that shape. */
function syntheticUsage(raw) {
  const m = raw?.message; if (!m) return true;
  if (m.model === '<synthetic>') return true;
  const u = m.usage || {};
  return !((u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0));
}

// The declared TERMINAL values of task_notification.status (the binary's enum,
// mirrored by record-shape's enums.status): the outcome record names one of
// these; anything else closes as completed (the pre-2026-09-21 rule). Defined
// BELOW the three list constants: test-stdout-registry pins those by slicing
// the source up to the first `])`.
const TERMINAL_TASK_STATUS = new Set(['completed', 'failed', 'stopped', 'killed']);

// the isMeta companion lines that are never the person's message (r6: the measured shapes, nothing broader)
const META_NOTE_RE = /^\s*(?:\[Image:? source: |Base directory for this skill: |Caveat: |<command-message>[^<]*<\/command-message>\s*<command-name>)/;
// THE STAMPS OF A CLAUDE USER RECORD (lane minimap-person-rows r2, LAW A′ — one verdict = ONE function over ONE record
// shape): what _processUser writes on the message it makes of `raw`, and the two rules that give the record no turn of
// its own. The huge-session JSONL scan (adapters/codex.js _claudeUserTurn) asks this same function and hands personRow
// the same message — r1's scan ran a ladder of its own and folded a TYPED message that opened with the task tag.
// Provenance before words: the origin stamp wins, a record the person typed (promptSource / ours) is never demoted by
// its text. → {text, stamps, synthetic, companion, nudge, peer}
//   text       the record's text blocks, joined
//   stamps     the message's provenance (originKind / typed / originNote / summary: its record says that it is a compaction's), in _processUser's order
//   synthetic  a CLI-synthesized record (isSynthetic — hook feedback on the live stream) or a companion line
//   companion  an isMeta companion line, isSynthetic on the stream (META_NOTE_RE — «[Image source: …]», a skill's body and the tags that name it, «Caveat:» —, and the line of a picture's size, isPictureLine): a dim note,
//              no turn of its own; never a record the person typed or one with an origin
//   nudge      the safety stop's nudge (PURE safety-stop): it joins the stop card — no bubble, no turn
//   peer       {po, said}: a peer delivery's name + PATH (peerOriginOf) and the words it carried (applyPeerOrigin)
const SP = require('./sent-provenance.js'); // B-9a2e + B-3d90 item 2 (PURE): what VibeSpace itself sent — no match is today's answer
const { jumpHeadOff } = require('./jump-kill.js'); // B-60a0 U3 (PURE here): a jump frame's words past the agent's line
/** PICTURES THE PROGRAM PUT INTO THE CONVERSATION BY ITSELF (the pages of a PDF its agent read): a user record of pictures alone that it marks as its own and nobody typed. Asked by the
 *  list (one compact card, no turn) and by the whole file's map (no message of the person's: src/adapters/codex.js _claudeUserTurn) */
const pageImagesOf = (raw, blocks) => !raw.promptSource && !raw._fromWebui && !!(raw.isSynthetic || raw.isMeta) && Array.isArray(blocks) && blocks.length > 0 && blocks.every((b) => b && b.type === 'image');
function userRecordOf(raw) {
  const content = raw.message?.content;
  const blocks = Array.isArray(content) ? content : [{ type: 'text', text: String(content ?? '') }];
  const text = blocks.filter((b) => b && b.type === 'text').map((b) => b.text || '').join('');
  // B-3d90 (3): a record naming its wakeup (`wakeupSource`: loop_wakeup / schedule_wakeup — by the CLI's bundle (2.1.322)
  // only its scheduler writes it, no real record measured; it classes the turn «scheduled» whatever its promptSource) is never the person's. A record the CLI stamps
  // promptSource 'system' is NOT judged by that stamp (the follow-up, the coordinator's (2)): every 'system' record measured
  // on this box and in the tree's fixtures carries an origin (peer / task-notification — those win above); one without an
  // origin is UNMEASURED, so it keeps today's answer — a person's own words are never labelled not theirs on a reading.
  const wakeup = !raw._fromWebui && (typeof raw.wakeupSource === 'string' && !!raw.wakeupSource);
  // B-3d90 item 2: a record VibeSpace's own record names (equal digest, inside the window after its send) — the auto-resume
  // continue a rebuild read as typed is VibeSpace's again; a typed one stays typed; anything else is today's answer
  const sentKind = raw.originKind || raw._fromWebui ? null : SP.kindFor({ conv: raw.sessionId, at: Date.parse(raw.timestamp), text });
  // B-60a0 U3: a frame VibeSpace's chat-jump rung handed the CLI (kind 'peer' in its sent record) is the PEER's, never typed
  const typed = !!((raw.promptSource && !wakeup && sentKind !== 'auto-resume' && sentKind !== 'peer') || raw._fromWebui || sentKind === 'typed');
  const companion = (raw.isMeta === true || raw.isSynthetic === true) && !raw.origin && !typed && (META_NOTE_RE.test(text) || isPictureLine(text));   // isSynthetic: the stream's word for isMeta
  // THE SAFETY STOP'S NUDGE (lane classifier-stop-card): the CLI's note to the MODEL after a classifier stop (isMeta +
  // turnCompanion in the transcript, isSynthetic on the stream). Read from the census TEXT (a transport may drop the
  // flags; the flags only widen who is asked); a sentence the user TYPED (promptSource / ours, no meta stamp), a
  // delivery or a record with a picture stays itself.
  const stop = !raw.origin && (raw.isMeta === true || raw.isSynthetic === true || raw.turnCompanion === true || !typed)
    && !blocks.some((b) => b && b.type === 'image') ? safetyStopOf(text) : null;
  // Provenance for the notification classifier: promptSource = the CLI's marker on HUMAN-submitted prompts (JSONL
  // 'sdk'; our own live sends stamp it too), isSynthetic = CLI-synthesized records (hook feedback on the live stream).
  // A user who literally types "Stop hook feedback: …" must NOT get their message demoted to a dim notification card.
  // EXCEPT (2.229.2, real report "看不到后台任务唤醒"): the CLI stamps promptSource:"sdk" on SYSTEM-GENERATED deliveries
  // too — a background task completing wakes the agent with a `<task-notification>` user record whose authoritative
  // marker is top-level origin.kind. typed made it render as the USER'S OWN words (a "You" bubble of sanitized XML ≈
  // invisible), so the wakeup had no trace in the chat. origin wins over promptSource; the text-shape check covers
  // transports that drop the origin field — STRING content only (the TUI's shape): a typed send is a block list.
  const contentStr = typeof content === 'string' ? content : '';
  const stamps = raw.origin?.kind === 'task-notification' || /^\s*<task-notification>/.test(contentStr) ? { originKind: 'task-notification' }
    // Cross-session PEER message (2.349.0, owner report "announce了但对话框里什么都看不到"): a Background-Work notify /
    // another session's SendMessage wakes this conversation as a user record with origin.kind='peer' (+ isMeta), which
    // fell into the invisible-meta path — the turn appeared to start from nothing. Same provenance law as
    // task-notification: origin.kind wins, render a distinct card.
    : raw.origin?.kind === 'peer' ? { originKind: 'peer-message' }
    // B-60a0 U3: a peer's message a Claude chat wrapper wrote for a jump — the transcript keeps no origin; VibeSpace's own record names it
    : sentKind === 'peer' ? { originKind: 'peer-message' }
    // VibeSpace's own continue prompt (auto-resume) — labelled, never a "you typed this" bubble (2.369.32)
    : raw.originKind === 'auto-resume' || sentKind === 'auto-resume' ? { originKind: 'auto-resume', typed: false, ...(typeof raw.originNote === 'string' && raw.originNote ? { originNote: raw.originNote } : {}) }
    : wakeup ? { originKind: 'wakeup' }
    : raw.isCompactSummary === true ? { summary: true }   // a compaction's summary, by its record and not by its words: nobody typed it, whatever else it is stamped (B-2cab), and no rewind takes it (src/rewind-cut.js isSummary)
    : typed ? { typed: true } : {};
  const said = stamps.originKind === 'peer-message' ? ((raw.message && (typeof content === 'string' ? content : (content || []).map((b) => b.text || '').join('\n'))) || '') : null;
  return { text, stamps, synthetic: !!(raw.isSynthetic || companion), companion, nudge: stop && stop.kind === 'nudge' ? stop : null,
    peer: said === null ? null : { po: sentKind === 'peer' ? sentOriginOf(said, raw.origin) : peerOriginOf(raw.origin, said), said } };
}
/** WHO STANDS BEHIND A FRAME THAT VIBESPACE ITSELF WROTE FOR SOMEBODY ELSE (its own record of what it sent says so: never asked of any other text): past a jump's line (B-60a0 U3), or, where a press handed
 *  the waiting group messages to a running turn, those messages: `reports`, one a group (`report`: where it is one alone), `handOver` its number (row B-74e3) → peerOriginOf's answer */
function sentOriginOf(said, origin = null) {
  const h = readHandOver(said);
  return h ? { name: null, via: 'peer', handOver: h.id, report: h.reports.length === 1 ? h.reports[0] : null, reports: h.reports } : peerOriginOf(origin, jumpHeadOff(said));
}
/** THE STAMPS OF A MESSAGE THAT CLAUDE CODE TOOK INTO ITS RUNNING TURN: an attachment (`queued_command`), never a user record (row B-74e3, 主开发 r18758). ONE JUDGE, as userRecordOf is for a turn's own record: the chat, View
 *  History, the older pages, the search and whatever else reads these records takes its answer. The record names another session (`origin`) or a task's notice; of a frame that came by the program's input it names nobody:
 *  whose it is says VibeSpace's own record of what it sent, by the same rule as there. No match: a line the person typed, as ever. → { blocks, text, stamps, peer: { po, said } | null } */
function queuedRecordOf(raw) {
  const a = raw.attachment || {}, said = typeof a.prompt === 'string' ? [{ type: 'text', text: a.prompt }] : Array.isArray(a.prompt) ? a.prompt : [];
  const blocks = said.filter((b) => b && b.type === 'text' && typeof b.text === 'string' && b.text.trim()).map((b) => ({ type: 'text', text: b.text })), text = blocks.map((b) => b.text).join('');
  const as = (stamps, po = null) => ({ blocks, text, stamps, peer: po ? { po, said: text } : null });
  if (/^\s*<task-notification>/.test(text)) return as({ originKind: 'task-notification' });
  if (a.origin?.kind === 'peer') return as({ originKind: 'peer-message' }, peerOriginOf(a.origin, text));
  const sent = SP.kindFor({ conv: raw.sessionId, at: Date.parse(raw.timestamp), text });
  if (sent === 'peer') return as({ originKind: 'peer-message' }, sentOriginOf(text));
  return as(sent === 'auto-resume' ? { originKind: 'auto-resume', typed: false } : { typed: true });   // (the hub's own continue; else the user's own words — never a notification card)
}
/** How many leading blocks of a batched user record (from `off`) are THIS copy's (lane claude-steer-inject r5) — its blocks
 *  in order: each text trim-equal (the CLI joins a batch with a newline), a picture's place a picture or the CLI's line
 *  about it; 0 unless at least one of its words matched (a copy is never claimed by a picture's place alone). */
function copyPrefixLen(copy, rec, off) {
  if (!Array.isArray(copy) || !copy.length || off + copy.length > rec.length) return 0;
  const said = new Set(copy.filter((b) => b && b.type === 'text').map((b) => String(b.text || '').trim()));
  let words = 0;
  for (let i = 0; i < copy.length; i++) {
    const k = copy[i], r = rec[off + i];
    if (!k || !r) return 0;
    if (k.type === 'text') { if (r.type !== 'text' || String(r.text || '').trim() !== String(k.text || '').trim()) return 0; words++; }
    else if (k.type === 'image') { if (!(r.type === 'image' || (r.type === 'text' && !said.has(String(r.text || '').trim())))) return 0; }
    else return 0;
  }
  return words ? copy.length : 0;
}
/** The bubble a claimed copy draws (lane claude-steer-inject r5): the copy's blocks — a picture whose kept file is gone
 *  replaced by the record's picture at its place — then a picture only the record holds, then every line of the record the
 *  copy does not say (the CLI's words about the message: a picture it could not process). */
function claimedContent(copy, rec) {
  const said = new Set(copy.filter((b) => b && b.type === 'text').map((b) => String(b.text || '').trim()));
  const pics = rec.filter((b) => b && b.type === 'image' && !b.gone);
  let p = 0;
  const out = copy.map((b) => (b && b.type === 'image' ? ((pics[p] && b.gone) ? { ...pics[p++] } : (p++, b)) : b));
  for (; p < pics.length; p++) out.push({ ...pics[p] });
  for (const b of rec) if (b && b.type === 'text' && String(b.text || '').trim() && !said.has(String(b.text).trim())) out.push({ ...b });
  return out;
}

/** a picture of a message as its card holds it. One named by a kept file that is not there (lane claude-steer-inject r5, src/kept-copies.js) is a reference the
 *  renderer draws as a placeholder that says so: no longer kept, or `late`: it could not be read just now (row B-3a40, src/handed-records.js) */
const pictureBlock = (b) => (b.source?.type === 'kept'
  ? { type: 'image', mediaType: b.source.media_type || 'image/png', data: '', gone: true, ...(b.source.late ? { late: true } : {}), ...(b.source.bytes ? { bytes: b.source.bytes } : {}) }
  : { type: 'image', mediaType: b.source?.media_type || 'image/png', data: b.source?.data || '' });

class MessageManager extends MessageWindow {
  // Injected by the server once the settings SyncStore exists (the normalizer
  // can't reach server state directly). null in tests → defaults apply.
  static getSetting = null;

  constructor(sessionId, opts = null) {
    super(sessionId);
    this.harnessLabel = 'Claude Code'; // B-f1a2: the words of its count (message-window _noteAddedKind)
    // B-f1a2: THE RECORD TABLE this reader's count is judged against — a build is «registered» when this release carries its table
    this.recordTable = { registered: (v) => SCHEMA_CLI_VERSIONS.includes(String(v)) };   // the ONE require of record-shape above (test-record-shape's controls rewire exactly one)
    // lane chat-attachments-persist: the transcript this reader renders (createMessageManager's opts.threadId — a view, the
    // transcript API, a gap slab): a picture's place when its record names none
    this._placeTx = opts && typeof opts.threadId === 'string' && opts.threadId ? opts.threadId : null;
    // 主开发 r10571 (d) / (f): a live result whose call has no card here is said to the page (farResult) — but by a device agent's own
    // live tail (`farResults: false`, src/agentd/agentd.js): the device's road unchanged
    this._farResults = !(opts && opts.farResults === false);
    this._refusalOf = opts && typeof opts.refusalOf === 'function' ? opts.refusalOf : null; // B-e243: its descriptor's reader, handed in (src/normalizers.js)
    this.pendingToolCalls = new Map();   // toolUseId → { msgId, block }
    // Task lifecycle needs its OWN index (2.368.15, owner: "基本每个对话都有
    // 已结束的后台任务显示为正在进行"): pendingToolCalls is the permission/
    // result matcher and the tool_result DELETES its entry — a background
    // task's result arrives in seconds ("Command running in background…"),
    // its completion notification arrives minutes later, so every closer
    // that looked tasks up via pendingToolCalls found nothing and the card
    // stayed 'running' forever. These maps live for the conversation.
    this.taskMsgByToolUse = new Map();   // toolUseId → msgId (tasks only)
    this.taskMsgByTaskId = new Map();    // task_id  → msgId
    this._peerMsgIds = new Set(); // cross-session msg_ids already rendered (dedup across the three peer sites)
    // THE WRAPPER'S QUEUE (2.369.354, lane claude-wrapper-queue): data/bin/chat-wrapper.js HOLDS a frame sent mid-turn
    // and says so on the acp/codex wire — queued_input / queue_changed / queue_op_result / queue_dropped, top-level lines
    this.userMessageIds = new Map();      // webui msgId → message id (the bubble a queue row belongs to)
    this._latePics = new Set();           // the webui msgIds of the cards with a picture that could not be read as they were drawn (row B-3a40)
    this._webuiCopies = new Map();        // msgId → {cliUuid, id, ran}: a wrapper's copy of a mid-turn frame — claimed by the CLI's record of it (a batch by the first witness that names it, r9); ran = its hand-over order (0 = never handed)
    this._turnUuids = null;               // the last init's `user_message_uuids`: the stamped frames that turn consumed, in the CLI's order (r8)
    this._handOrder = 0;                  // the order the wrapper's `input_handover` records said frames reached the CLI (r9)
    this._queue = [];                     // the wrapper's promptQueue, as published
    this._queuedMsgIds = new Set();       // bubbles currently wearing a 'queued' chip
    this._queuePublished = false;         // has this wrapper ever published a queue? (in-band capability signal)
    this._settling = null;                // {until, hook} while a window the CLI owes a turn holds the queue (`queue_settle`, r5)
    this._queueVerbs = null;              // …and the verb list that publication named
    // A HELPER's own view (`sub-<tool_use_id>` / `sub-agent-<id>`, lane S1): its
    // asks attach to its own tool cards; the PARENT's normalizer instead hangs a
    // helper's ask on the helper's Agent card (the helper's tool is never here).
    this._subView = /^sub-/.test(String(sessionId || ''));
  }

  _notePeerMsgId(id) {
    if (!id) return;
    this._peerMsgIds.add(id);
    if (this._peerMsgIds.size > 500) { const first = this._peerMsgIds.values().next().value; this._peerMsgIds.delete(first); }
  }

  // Does any recent user message already carry this text? (fallback dedup for
  // peer records without msg_id — the JSONL user record wraps the body in the
  // harness envelope, so containment, not equality)
  /** THE 12-CARD LOOK's cards, newest first */
  _recentCards(n) {
    const out = [];
    for (let i = this.messages.length - 1; i >= 0 && out.length < n; i--) out.push(this.messages[i]);
    return out;
  }
  _recentUserTextIncludes(body) {
    for (const m of this._recentCards(12)) {
      if (m.role === 'user' && (m.content || []).map((b) => b.text || '').join('').includes(body)) return true;
    }
    return false;
  }

  // SERVER-SIDE peer card (2.363.0, owner report "session里也没有消息卡片"):
  // deliveries POSTED BY THIS SERVER (Background Work notify, vibespace-msg —
  // the conversation-deliver ladder) reach the CLI as an UNREGISTERED poster,
  // so the CLI records origin {kind:'peer', from:'unknown'} with NO
  // name/msg_id/body and the stdout result.origin is body-less — result-mining
  // has nothing to mine and the live window stays blank. The server IS the
  // poster: the delivery site knows the sender and text exactly and renders
  // the card here the moment the post succeeds. In-memory only by design — a
  // rebuild renders the CLI's own JSONL user record instead (no dup: that
  // record never crosses stdout, and its body-less result.origin is skipped).
  // No containment dedup: the delivery site posts once per fire (same-body
  // repeats are legitimate — the 2.362.2 review lesson).
  injectPeerCard({ fromName, text, msgId = null, resetCredit = null, kind = null, group = null, exitRun = null, channel = null, belongsTo = null, i18n = null, at = null, ownNotice = false, cameAt = null, recorded = null }) {
    // C1 (stage C, r7047): `at` = a PLACEMENT BY TIME inside a history conversion (src/normalizers.js, VibeSpace's own notices kept on the
    // conversation): the card takes its own instant, and says no op — the rebuild's clients take the slab, as for every rebuilt record
    const placing = Number.isFinite(at) && at > 0;
    const body = String(text || '').trim();
    if (!body) return null;
    // lane exit-calls-in-history: a "Machines · <machine>" card of a call this conversation's OWN Bash card is still running
    // (`vibespace-exit run …` / pull / push) is not a second card — it UPGRADES that Bash card in place (`exitCard`: the
    // card's words + its output block, until the call's own result lands; the renderer draws the call as the machine
    // card, live and in history alike — src/exit-call.js). No such pending call (a terminal session, a script, a helper's
    // call) ⇒ the card as before. `belongsTo(command)` = the producer's matcher (server.js: exit-call cardMatcher) — this
    // file names no exit module (it is bundled into the device agent, test-architecture §52b)
    const host = !msgId && kind === 'notification' && typeof belongsTo === 'function' ? this._exitCallHost(fromName, belongsTo) : null;
    if (host) {
      host.exitCard = { from: String(fromName).trim(), text: body, ...(exitRun && typeof exitRun === 'object' ? { exitRun } : {}) };
      this._emit({ op: 'edit', id: host.id, fields: { exitCard: host.exitCard } });
      return host;
    }
    // A harness-delivered message carries the CLI's msg_id (the turn-start
    // lookup, inc-mu6bfv1t-4drq): note it so the result-rung mining and a
    // device-fed JSONL copy of the same record dedup against THIS card, and
    // never render twice when the feed already did.
    if (msgId && this._peerMsgIds.has(msgId)) return null;
    this._notePeerMsgId(msgId);
    this._leaveRecord();
    this._currentTs = placing ? at : Number(cameAt) || Date.now();   // `cameAt`: a card drawn some time after it came, or drawn again, says its one moment still (主开发 r16354: the search index knows it by that)
    // r7067 (b): VibeSpace's OWN notice (`ownNotice`, src/normalizers.js — the ring's card) takes the number of the turn it fell in and
    // never one of its own: the turns keep the transcript's numbers whether it is drawn or not. Every other card is its own turn marker.
    if (!ownNotice) this.turnIndex++;
    const msg = this._create({ role: 'user', status: 'complete', content: [{ type: 'text', text: body }], turnIndex: this.turnIndex, startsTurn: !this._turnLive });
    msg.originKind = 'peer-message';
    if (!ownNotice) foundBy(msg, msgId, recorded, body);
    if (ownNotice) msg.ownNotice = true;   // the minimap keeps its row (message-window turnMap)
    if (this._turnLive && !msg.turnStart) msg.midTurn = true; // lane touch-chip-cause r3: drawn while a turn RAN — it entered that turn (a peer message, a notice, Background Work)
    msg.peerFrom = fromName && String(fromName).trim() ? String(fromName).trim() : null; // a name is its words, never surrounding whitespace (lane S3)
    if (kind === 'notification' || kind === 'peer') msg.peerVia = kind; // the PATH the card's words took (S3 verify F3) — the delivery site's own kind, never read off the words
    { const pi = i18n && typeof i18n === 'object' && typeof i18n.key === 'string' && i18n.key.length <= 600 ? { key: i18n.key, params: i18n.params && typeof i18n.params === 'object' ? i18n.params : {}, ...(Array.isArray(i18n.then) ? { then: i18n.then.slice(0, 16) } : {}) } : null; if (pi) msg.peerI18n = pi; }   // 主开发 r8373: the card's template and params — the page words it in its own language
    // a STORED RESET CREDIT the card offers (design-reset-credits §5): the wall
    // card / the auto-resume arm card — two numbers-and-a-mode, never markup
    const rc = offerOf(resetCredit);
    if (rc) { msg.resetCredit = rc; if (!rc.resolved) { const l = this._rcOffers || (this._rcOffers = []); l.push(msg); if (l.length > 64) l.shift(); } } // R3: the open offers a later fact may answer
    // lane-exit-run-output E3: a command's exit line + output heads (exit-reach cardOutput, bounded by the producer) ride
    // the "Machines · <machine>" card so the renderer draws the first lines + "Show output" — never a second card
    if (exitRun && typeof exitRun === 'object') msg.exitRun = exitRun;
    // a CHANNEL notice (B-c127): the conversation it is about — its name, the card's one-click link (src/channel-ref.js)
    const cr = channelRefOf(channel);
    if (cr) msg.peerChannel = cr;
    // a GROUP message (lane group-report-card): a wake's card names the sender → the group — a peer's words, always
    const gc = groupCardOf(group);
    if (gc) { msg.peerGroup = gc; msg.peerVia = 'peer'; msg.peerFrom = gc.self ? null : (gc.from || msg.peerFrom); }
    if (!placing) this._emit({ op: 'create', message: msg });
    return msg;
  }

  /** lane exit-calls-in-history: the ONE pending Bash call (newest 64 messages) the Machines card belongs to (`belongsTo`
   *  = PURE src/exit-call.js cardMatcher: its verb, machine and command agree), or null — two candidates ⇒ null (never guess). */
  _exitCallHost(fromName, belongsTo) {
    if (!String(fromName || '').trim().startsWith('Machines · ')) return null;
    const hits = [];
    for (let i = this.messages.length - 1, seen = 0; i >= 0 && seen < 64; i--, seen++) {
      const m = this.messages[i], b0 = m && m.role === 'tool' && m.status === 'pending' && Array.isArray(m.content) ? m.content[0] : null;
      if (!b0 || b0.type !== 'tool_call' || b0.toolName !== 'Bash' || m.exitCard || typeof b0.input?.command !== 'string') continue;
      if (belongsTo(b0.input.command)) hits.push(m);
    }
    return hits.length === 1 ? hits[0] : null;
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

  // R0 (docs/design-three-tier.md): ids derive from CONTENT, not a
  // per-instance counter. A parser rebuild (server restart today; routine
  // daemon self-upgrade once parsing moves device-side) must reproduce the
  // SAME ids, and a device-parsed history must join a server-parsed live
  // stream by id. Key preference: message.id (stable across the stdout and
  // JSONL copies of one API message — the 2.74.0 dedup lesson) > record uuid
  // (unique per JSONL record; the stdout placeholder uuid is excluded) >
  // the message's own id, of one that never arrived (row B-3a40: the same card
  // whether its photo was read or not, and no walk over the photo's bytes) >
  // record-content hash. One record can mint several messages (thinking /
  // text / tool_use blocks); a per-key counter suffixes the 2nd+ — block
  // order is the API's content order on BOTH transports, so the suffix is
  // transport-stable. Tool messages don't come through here at all: they key
  // on their globally-unique toolCallId.
  static recordKey(raw) {
    const mid = raw?.message?.id;
    if (mid && mid !== '<synthetic>') return 'm:' + mid;
    const u = raw?.uuid;
    if (u && !/-0{11,}1?$/.test(u)) return 'u:' + u; // stdout placeholder …-000000000001 excluded
    if (raw && raw.webui_copy && (raw.undelivered || raw.unconfirmed) && raw.msgId) return MessageWindow.hashKey('undelivered:' + raw.msgId);
    return MessageWindow.hashKey(JSON.stringify(raw?.behind ? rowOfChain({ row: raw.behind }) : raw ?? null)); // FNV-1a over the record's own serialization — deterministic for identical bytes (buffer replay); a rewind made in the terminal by the row behind it alone
  }

  _emit(op) {
    super._emit(op);
    // THE PENDING-ASKS LEVEL (lane S1): an edit that can open or settle an ask
    // (a permission, a helper's ask, the helper's own lifecycle — a stopped
    // helper's ask is no longer waiting) re-derives the list the waiting chip
    // and the For-you inbox read; ONE meta op per change, never per record.
    if (op && op.op === 'edit' && op.fields && (op.fields.permission || op.fields.helperAsks || op.fields.taskInfo)) this._syncPendingAsks();
  }

  /** EVERY ask the user can answer here, oldest first (src/helper-ask.js
   *  pendingAsksOf over the cards that ever carried one — `msgIndex` = the
   *  index the chat window pages by — and, B-54e3 unit 6, a helper's asks held
   *  with no card: a question stands without its card). */
  pendingAsks() {
    const ids = this._askIds, held = this._heldAsks();
    if ((!ids || !ids.size) && !held.length) return [];
    const cards = [];
    for (const id of ids || []) { const m = this.messageIndex.get(id); if (m) cards.push(m); }
    return pendingAsksOf(cards, { held, indexOf: (m) => { const i = this.messages.indexOf(m); return i >= 0 ? this.posOf(i) : i; }, nearOf: (m) => this._lineAbove(m) });   // E8 cut (i): msgIndex a position
  }

  /** the nearest file line a card above this one holds (主开发 r15902: a waiting row's `near`) — never a person's message, drawn when it was sent
   *  and not where its record lies → the line | null */
  _lineAbove(m) {
    for (let i = this.messages.indexOf(m) - 1; i >= 0; i--) { const c = this.messages[i]; if (c && c.role !== 'user' && Number.isFinite(c.srcLine)) return c.srcLine; }
    return null;
  }

  /** How many times the pending set changed (the server's inbox observer compares it). */
  get pendingAsksVersion() { return this._asksVer || 0; }

  _syncPendingAsks() {
    const list = this.pendingAsks();
    const sig = asksSignature(list);
    if (sig === this._asksSig) return;
    this._asksSig = sig;
    this._asksVer = (this._asksVer || 0) + 1;
    const op = { op: 'meta', subtype: 'pending-asks', data: { asks: list } };
    for (const fn of this.listeners) fn(op);
  }

  /** A REBUILD ends here (normalizers.rebuildHistory, lane S1 verify r4): the rebuilt list's
   *  signature becomes the one the clients hold (the attach payload carries `pendingAsks`),
   *  so the first live edit after a restart announces only a CHANGE — before, the first
   *  lifecycle edit re-stated an unchanged (often empty) set as a fresh pending-asks op. */
  sealPendingAsks() {
    this._asksSig = asksSignature(this.pendingAsks());
    // verify r5: the unknown-sentence heads a rebuild stashed — raised only where a card still reads unknown
    const st = this._outcomeDriftStash; this._outcomeDriftStash = null;
    if (st) for (const head of st) if (this._unknownOutcomeStillHeld(head)) this._raiseOutcomeDrift(head, false);
  }

  /** The persisted first-seen instants of the session's waiting helper asks
   *  (session-meta `helperAskedAt`, verify r3) — a rebuilt ask is stamped with
   *  its REAL arrival so the 60 s For-you clock does not restart with the server. */
  setHelperAskedAt(map) { this._askedAt = map && typeof map === 'object' ? map : null; }

  /** A helper's ask by request id → {ask, card} (the server routes the answer
   *  and the helper's own view by it). */
  helperAskById(requestId) {
    if (requestId == null || !this._askIds) return null;
    const rid = String(requestId);
    for (const id of this._askIds) {
      const m = this.messageIndex.get(id);
      const a = m && Array.isArray(m.helperAsks) ? m.helperAsks.find((x) => x.requestId === rid) : null;
      if (a) return { ask: a, card: m };
    }
    return null;
  }

  /** B-54e3 unit 6: A HELPER'S ASKS WHOSE CALL CARD IS NOT IN THE LIST (its helper's launch not drawn yet, a helper's own helper, a card above
   *  what was loaded) — each `_helperOrphans` entry, in the order they came… */
  _heldAsks() { const out = []; if (this._helperOrphans) for (const list of this._helperOrphans.values()) out.push(...list); return out; }
  /** …and does a question wait here, a helper's or this conversation's own (`_askStash`), whose card is not in the list (src/server/short-load.js) */
  asksWithNoCard() { return !!(this._askStash && this._askStash.size) || this._heldAsks().some((a) => isWaiting(askState(a, null))); }
  /** …and one of them by its request id → the ask, or null (the server answers and judges it as one on a card) */
  heldAskById(requestId) { return requestId == null ? null : this._heldAsks().find((a) => a.requestId === String(requestId)) || null; }

  /** The parent's Agent call a helper runs under (its card's toolCallId), or null. */
  helperCallOf(agentId) {
    const card = agentId != null ? this._taskMsgFor(null, agentId) : null;
    return card ? (card.toolCallId || null) : null;
  }

  /** The unanswered asks of ONE helper (by the parent's Agent call), as the raw
   *  records its own view is fed when it is created after them. */
  helperAskRecordsFor(parentToolUseId, agentId = null) {
    const out = [];
    if (!parentToolUseId) return out;
    for (const id of this._askIds || []) {
      const m = this.messageIndex.get(id);
      if (!m || m.toolCallId !== parentToolUseId || !Array.isArray(m.helperAsks)) continue;
      for (const a of m.helperAsks) if (isWaiting(askState(a, m))) { const r = askRecordOf(a); if (r) out.push(r); } // never an ask whose helper is over (a button nobody can answer)
    }
    // B-54e3 unit 6: held with no card — by the call its own record names, or by the helper's id (`agentId`: the session's task records know it)
    for (const a of this._heldAsks()) if ((a.parentToolUseId === parentToolUseId || (agentId != null && a.agentId === String(agentId))) && isWaiting(askState(a, null))) { const r = askRecordOf(a); if (r) out.push(r); }
    return out;
  }

  /** A helper's ask reached the PARENT's normalizer: hang it on the helper's
   *  Agent card, or hold it until that card learns the helper's id (a rebuild
   *  replays the task records AFTER the transcript, so a foreground helper's
   *  card has no id yet when its ask is converted). B-54e3 unit 6: HELD, IT WAITS
   *  AS ANY OTHER — listed (the chip, the For-you item), answered, settled by its
   *  own records (a ring read again holds our answer behind the ask). */
  _noteHelperAsk(ask, emit) {
    const entry = { ...ask, resolved: null, at: emit ? Date.now() : ((this._askedAt && Number(this._askedAt[ask.requestId])) || this._replayAt || 0) }; // a rebuild keeps the ask's REAL arrival (session-meta helperAskedAt, verify r3) — the 60 s inbox clock does not restart
    // the card by the Agent call the record itself names (a future CLI's
    // parent_tool_use_id — verify r2, M2), else by the helper's id through task_started
    const card = this._taskMsgFor(ask.parentToolUseId || null, ask.agentId || null);
    if (card) { this._attachHelperAsks(card, [entry], emit); return; }
    const key = ask.agentId || `ptu:${ask.parentToolUseId}`;
    const orph = this._helperOrphans || (this._helperOrphans = new Map());
    orph.set(key, this._asksWithin(putAsk(orph.get(key) || [], entry), 20));
    // past 50 helpers: the oldest whose asks are all settled goes first, a waiting one only when every one waits
    if (orph.size > 50) { const over = [...orph].find(([, l]) => !l.some((a) => isWaiting(askState(a, null)))); if (!over) this._noteLetGo(orph.values().next().value); orph.delete(over ? over[0] : orph.keys().next().value); }
    if (emit) this._syncPendingAsks();
  }

  /** a helper's asks within their bound; one that still WAITED and was let go can be answered nowhere here any more: the journal has it, by a
   *  count alone, at the 1st, 2nd, 4th, 8th… one */
  _asksWithin(list, n, card = null) { const kept = capHeld(list, n); this._noteLetGo(list.filter((a) => !kept.includes(a)), card); return kept; }
  _noteLetGo(asks, card = null) {
    for (const a of asks) if (isWaiting(askState(a, card))) { const n = this._asksLetGo = (this._asksLetGo || 0) + 1; if (!(n & (n - 1))) console.warn(`[normalizer] waiting_ask_let_go: ${n} so far — past 20 questions of one helper, or 50 helpers with one, all of them waiting, the oldest goes`); }
  }

  _attachHelperAsks(card, entries, emit) {
    const prev = Array.isArray(card.helperAsks) ? card.helperAsks : [];
    const next = entries.reduce(putAsk, prev); // a replayed ask is the same ask
    if (next === prev) return;
    card.helperAsks = this._asksWithin(next, 20, card);
    (this._askIds || (this._askIds = new Set())).add(card.id);
    if (emit) this._emit({ op: 'edit', id: card.id, fields: { helperAsks: card.helperAsks } });
  }

  /** The card that just learned a helper's id — or the call a held ask itself names (`callId`, B-54e3 unit 6: that was never looked up) —
   *  adopts the asks held for it: ONCE (out of the held list first), all in one edit, each as it stands (one answered meanwhile comes
   *  to the card answered; the card's own status says from now on whether the helper is over). */
  _adoptHelperOrphans(agentId, emit, callId = null) {
    const held = this._helperOrphans;
    if (!held || !held.size) return;
    const card = this._taskMsgFor(callId, agentId);
    if (!card) return;
    const mine = [];
    for (const [key, list] of [...held]) {
      const rest = list.filter((a) => !((agentId != null && key === String(agentId)) || (callId && a.parentToolUseId === callId)));
      if (rest.length === list.length) continue;
      mine.push(...list.filter((a) => !rest.includes(a)));
      if (rest.length) held.set(key, rest); else held.delete(key);
    }
    for (const a of mine) delete a.over;
    if (mine.length) this._attachHelperAsks(card, mine, emit);
  }

  /** B-54e3 unit 6: a helper with NO CARD here is over by its own end record — its held asks wait for nobody (askState's `helper-end`, derived
   *  as from a card's status, never written). THE ORDER OF THE STREAM SAYS IT: live, and where a rebuild reads the ring, the end stands
   *  behind the asks it ends. The task records kept beside the session (a rebuild replays them last) carry no order, and may hold the end of
   *  an earlier run of a helper that was woken again and asked since: they end no ask — the ring that holds the ask holds what came after. */
  _endHeldAsks(taskId, callId, status, emit) {
    if (this._replayAt != null || status === 'running' || status === 'pending') return;   // and no end is taken back by a word that it runs
    let n = 0;
    for (const a of this._heldAsks()) if ((taskId != null && a.agentId === String(taskId)) || (callId && a.parentToolUseId === callId)) { a.over = status; n++; }
    if (n && emit) this._syncPendingAsks();
  }

  /** A RECORD moved an ask — the ONE writer of `resolved`, and it writes only what
   *  THE TABLE says (src/helper-ask.js askTransition, verify r3): `event` is one of
   *  ASK_RECORD_EVENTS (a control_response allow/deny, the CLI's withdrawal, the
   *  helper's tool_result for the asked call). The rules live in the table, not
   *  here — a withdrawal overrides our own answer (2.1.281 removes a request's
   *  abort listener the moment it settles, so a control_cancel_request after our
   *  answer PROVES the answer was dropped — verify r2 C1), a record is more precise
   *  than a derived end, nothing else overwrites a settled ask. `letBy` (B-3082) = who let the call run, beside a let-run event; `marks`
   *  (B-1b6a) = what the ask carries where the outcome is not known, set BEFORE the edit goes out: the row's words are read from both. */
  _settleHelperAsk(requestId, event, emit, letBy = null, marks = null) {
    if (requestId == null || !ASK_RECORD_EVENTS.includes(event)) return false;
    const rid = String(requestId);
    const hit = this.helperAskById(rid);
    if (hit) {
      const cur = askState(hit.ask, hit.card);
      const next = askTransition(cur, event);
      const told = noteLetRun(hit.ask, cur, event, letBy);
      if (next.state === cur && !told) return true;
      hit.ask.resolved = next.state;
      if (marks && isUnknownOutcome(next.state)) Object.assign(hit.ask, marks);
      hit.card.helperAsks = [...hit.card.helperAsks]; // a new array: the client's Object.assign sees the change
      if (emit) this._emit({ op: 'edit', id: hit.card.id, fields: { helperAsks: hit.card.helperAsks } });
      return true;
    }
    const a = this.heldAskById(rid);
    if (!a) return false;
    const cur = askState(a, null), next = askTransition(cur, event);
    noteLetRun(a, cur, event, letBy);
    if (next.state !== cur) { if (marks && isUnknownOutcome(next.state)) Object.assign(a, marks); a.resolved = next.state; if (emit) this._syncPendingAsks(); }   // B-54e3 unit 6: it stood in the waiting list
    return true;
  }

  /** The helper's tool_result for an ASKED call reached this (parent) normalizer:
   *  the request is settled — by the CLI's OWN decision when no record of ours
   *  exists (a deadline or a decision of the CLI's own — the brief's "expired"),
   *  or ours when the buffer lost it — and the result says
   *  which way (the same rule a main card uses, _resolutionFromResult). Live from
   *  the stdout consumer's sidechain sites, at a rebuild from session-store's
   *  helperResults (the rebuild's record list skips every sidechain record). */
  noteHelperResult(toolUseId, outputText, isError, emit, bind = null) {
    if (!toolUseId) return false;
    const tid = String(toolUseId);
    // verify r5: the helper's WebFetch PROVENANCE re-ask carries a fresh tool_use_id (see _provenanceReaskCard) — its
    // result lands on the call's own id; `bind = {parentToolUseId, url}` (the call's card in the helper's view) names
    // the asks that result settles too: the same helper's WebFetch asks for the same url
    const byUrl = bind && typeof bind.url === 'string' && bind.parentToolUseId ? bind : null;
    const hits = (a, card) => a.toolUseId === tid || (!!byUrl && a.toolName === 'WebFetch' && a.input && a.input.url === byUrl.url && !!card && card.toolCallId === byUrl.parentToolUseId);
    const outcome = this._resolutionFromResult(outputText, isError);
    const ev = RESULT_EVENT_OF[outcome]; // verify r5: the census's word → the table's result event (allowed / denied / cancelled / unknown)
    const head = outcome === 'unknown' ? outcomeHead(outputText) : null;
    const settle = (a) => { done = this._settleHelperAsk(a.requestId, ev, emit, null, head ? unknownMarks(outputText) : null) || done; };
    let done = false;
    if (this._askIds) for (const id of this._askIds) { const m = this.messageIndex.get(id); for (const a of (m && Array.isArray(m.helperAsks) ? m.helperAsks : [])) if (hits(a, m)) settle(a); }
    const mine = (a) => a.parentToolUseId === byUrl.parentToolUseId || (byUrl.agentId != null && a.agentId === String(byUrl.agentId));   // held with no card (B-54e3 unit 6)
    for (const a of this._heldAsks()) if (a.toolUseId === tid || (!!byUrl && mine(a) && a.toolName === 'WebFetch' && a.input && a.input.url === byUrl.url)) settle(a);
    if (done && head) this._noteOutcomeDrift(outputText, emit);
    return done;
  }

  /** An ask whose tool card is not here YET (a helper's own view fed from its
   *  file watcher lags the stdout ask; a rotated buffer anchors a request before
   *  its tool_use) waits for the tool_use that names it. Bounded. */
  _stashAsk(toolUseId, raw) {
    const st = this._askStash || (this._askStash = new Map());
    st.set(toolUseId, raw);
    if (st.size > 50) st.delete(st.keys().next().value);
  }

  /**
   * Bulk convert historical messages. Returns NormalizedMessage[].
   * Does NOT emit ops — caller uses the returned array directly.
   */
  convertHistory(claudeMessages) {
    const wasLive = this._live;
    this._live = false; // lane midturn-order: a history conversion says no op (a move included); r2 m8: the PRIOR value comes back
    this._listFacts = factsOf(claudeMessages);
    this._listBegins(claudeMessages);
    for (const msg of claudeMessages) {
      // Per-record isolation: a single malformed/crashing record must skip,
      // not amputate everything after it (a ReferenceError here once truncated
      // every rebuilt session view at the first hook record — fleet-wide).
      try { this._processMessage(msg, false); }
      catch (e) { console.error('[normalizer] record skipped during history rebuild:', e.message); }
    }
    this._pastTheLast();
    this._live = wasLive; this._listFacts = null;
    this._finishHistory();   // E4 (主开发 r8146 / r8154 (2)): ONE END for both conversions (below)
    return this.messages;
  }
  /** E4 (主开发 r8146 / r8154 (2)): ONE END for both conversions — this sync `convertHistory` and the window's `convertHistoryAsync`
   *  (src/message-window.js, the road of every page and every attach rebuild) close the same way: a transcript that ENDED on a
   *  rewind's row stands (its pending cut flushed — the async road left it unmarked), then any trailing streaming text */
  _finishHistory() {
    if (this._follow) { this._rewindMoments = null; this.restFile(false); return; }   // a file that is followed goes on from here (followFile)
    if (this._pendingRowCut) this._flushRowCut(false); // the transcript ended on a rewind's row: it stands
    this._rewindMoments = null;   // r15689: the records' presses live only while a conversion runs
    this._fedUuids = null; this._farCuts = null;   // r9410 / r9424: the fed records' ids and the far cuts made live only while a conversion runs (after its last flush)
    this._chain = null;   // …and so does the chain of the file's rows (_readChain)
    this._finalizeStreaming(false);
  }

  /**
   * Process a single live message. Emits create/edit ops via listeners.
   */
  /** Feed a record WITHOUT emitting ops — the rebuild's tail for the task
   *  records the server persisted (2.369.140): task_started / task_progress /
   *  task_notification are live-only (the transcript never carries them, the
   *  stdout ring drops them within minutes), so without this a restart emptied
   *  every Workflow card's tree until the CLI's next throttled emission. */
  // `at` (lane Q verify, 2026-09-26) = WHEN the server saw the record live (the
  // stdout consumer's `cur.at`): a replayed task_started / task_progress stamps
  // `taskInfo.aliveAt` with it, never with the replay's own clock — a record two
  // days old replayed after a restart is two days old, and /api/workflow counts
  // a tree as proof of life only while its newest record is fresh
  // (src/workflow-disk.js treeAlive). Unknown `at` ⇒ no stamp (no evidence).
  replay(raw, { at = null, since = false } = {}) {
    if (!raw || typeof raw !== 'object') return;
    if (since) { const m = this._taskMsgFor(raw.tool_use_id, raw.task_id); if (m && m.taskInfo) delete m.taskInfo[TOLD]; }   // heard after the ring was read
    this._replayAt = Number.isFinite(at) && at > 0 ? at : 0;
    const wasLive = this._live;
    this._live = false;
    try { this._processMessage(raw, false); } finally { this._replayAt = null; this._live = wasLive; } // r2 m8: inside a conversion it stays false
  }

  // ── A FILE FOLLOWED AS IT GROWS (row B-1c52, 主开发 r18332 / r18337) ⇒ kb-file-structure «THE CARDS OF A LIVE TERMINAL» ──
  // Its rows are TOLD as live ones are, an op for each change, and MEANT as a history's (`_heardNow`): after every row the cards the ops leave are the very cards a history of the same rows makes.
  // What a history does at its end is done here at each rest, and taken up again by the next row: words that go on in an open answer, the chain a rewind is read off, the ids of what was read.
  /** …said to the manager before the conversion its rows go on from */
  followFile() { this._follow = { first: null, open: null, cut: false, shut: null }; }
  /** One row more. → null, or the word for why no op can say what a history of these rows makes of it: the list is to be drawn anew. `again`: the record stands in the file twice, or was said before the
   *  first of the list (what a compaction writes a second time) · `healed`: the program takes a rewind's row back that this list took for one */
  followRow(raw) {
    const f = this._follow;
    if (!f || !raw || typeof raw !== 'object') return null;
    if ((typeof raw.uuid === 'string' && this._fedUuids && this._fedUuids.has(raw.uuid)) || (f.first && typeof raw.timestamp === 'string' && raw.timestamp < f.first)) return 'again';
    if (f.cut && raw.type === 'last-prompt' && raw.explicit === true && raw.rewound !== true && !saysNoLeaf(raw)) return 'healed';
    f.cut = false;
    if (f.open) { f.open.status = 'streaming'; this._openText = f.open; f.open = null; }   // a history has it open still: the next words may be its own
    try { this._processMessage(raw, true); } catch (e) { console.error('[normalizer] a row of a followed file was skipped:', (e && (e.code || e.name)) || 'error'); }
    return null;
  }
  /** The file is at its end for now: said is what a history of it says at its end */
  restFile(emit = true) {
    const f = this._follow;
    if (!f) return;
    if (this._pendingRowCut) { this._flushRowCut(emit); f.cut = true; }
    f.open = this._openText || f.open;
    this._finalizeStreaming(emit);
  }
  /** Is a record heard as it happens, so that its time is now? Not one read off a file, told or not */
  _heardNow(emit) { return !!emit && !this._follow; }

  /** The instant a task record says its task is alive: now on the live stream
   *  (`emit`), the record's own arrival on a replay, and UNKNOWN (0 ⇒ no stamp)
   *  in a history conversion — the rebuild converts the wrapper's surviving
   *  stdout ring too, whose task records carry no arrival time and may be days
   *  old (an idle session's ring is never overwritten). */
  _taskRecordAt(emit) { return this._replayAt != null ? this._replayAt : (this._heardNow(emit) ? Date.now() : 0); }

  /** ONE record into cards (MessageWindow's processLive / convertHistoryAsync). */
  _feedRecord(claudeMsg, emit) { this._processMessage(claudeMsg, emit); if (emit) this._turnFact(claudeMsg); }

  /** lane touch-chip-cause r3: THE TURN A LIVE RECORD ENTERS — the CLI's own turn facts, read off the live stream (a rebuild
   *  reads the transcript's own records instead: a prompt the CLI took is a turn's start, a queued_command entered a running
   *  one): an assistant record or `session_state_changed` running ⇒ a turn RUNS; its `result` (or `idle`) ⇒ it ended, and
   *  the NEXT turn's first record — whatever it is: a held message's delivery has no record of its own, its bubble was
   *  drawn where it was typed — carries `turnStart` (`_create`). A record the person or the hub adds while a turn runs
   *  carries `midTurn`, set where it enters (`_processUser`'s live send, `injectPeerCard`) — never a turn's start. */
  _turnFact(raw) {
    if (!raw || typeof raw !== 'object') return;
    const state = raw.type === 'system' && raw.subtype === 'session_state_changed' ? raw.state : null;
    if (raw.type === 'assistant' || state === 'running' || state === 'requires_action') this._turnLive = true;
    else if (raw.type === 'result' || (state === 'idle' && this._turnLive)) { this._turnLive = false; this._turnStartPending = true; }
    if (raw.type === 'result' || (raw.type === 'system' && raw.subtype === 'init')) this._makes = '';
  }
  /** WHAT IS SEEN OF WHAT IT MAKES JUST NOW (row B-5418; src/server/conv-now.js asks it of every program's list) → 'writes' | 'thinks' | 'works': it writes out what a tool is handed | null: nothing tells. By the vendor's own stream, which only a chat that shows its words
   *  as they come has (src/claude-letters.js). A whole record is no sign of it: what it holds stands already */
  seesNow() { return this._writing && !this._writing.over ? 'writes' : { thinking: 'thinks', step: 'works' }[this._makes] || null; }
  /** …and how many helpers and workflows of its own work on, by the program's own list → a number | null: it has said none */
  helpersNow() { return Array.isArray(this._bgTasks) ? this._bgTasks.filter((t) => /^(agent|workflow)$/.test(String(t.type || ''))).length : null; }

  /** …and the record that opens the next turn (r3): the first person / hub / assistant / tool record, or the turn's hook note,
   *  made after a live turn ended (every card made here passes `_create`; a tool card is minted by hand — it calls this too). */
  _create(fields) { return this._turnStartOf(super._create(fields)); }
  _turnStartOf(msg) {
    // ('owed': the turn runs already, its first card was an attempt that was taken back; row B-f955. The mark is the next card's of the program's own: what a person or the hub adds meanwhile entered a running turn)
    if (this._turnStartPending && (msg.role === 'assistant' || msg.role === 'tool' || (this._turnStartPending !== 'owed' && (msg.role === 'user' || (msg.role === 'system' && msg.content?.[0]?.hookData))))) {
      msg.turnStart = true;
      this._turnStartPending = false;
    }
    return msg;
  }
  /** …and a queued_command record (the CLI took a message INTO its running turn) marks the bubble it DELIVERED — r4: the
   *  one the person's live send drew (it carries the send's `webuiMsgId`, the queue's identity) for these words, in the
   *  attachment's dedup window, before that dedup returns; never a record rebuilt from the transcript (a rebuild has no
   *  live send: an earlier opener with the same words — «continue» — stays its turn's start). */
  _enteredTurn(text, emit) {
    for (let i = this.messages.length - 1, seen = 0; i >= 0 && seen < 12; i--, seen++) {
      const m = this.messages[i];
      if (m.role !== 'user' || !m.webuiMsgId || (m[PEER_RECORDED] || (m.content || []).map((b) => b.text || '').join('')) !== text) continue;
      if (!m.midTurn && !m.turnStart) { m.midTurn = true; if (emit) this._emit({ op: 'edit', id: m.id, fields: { midTurn: true } }); }
      return;
    }
  }

  // a card's searchable text: the window's `_extractText` in the claude form (src/card-search-text.js 'named' — moved there verbatim,
  // E5 unit 1: the disk search judges a card by the same words)
  static SEARCH_FORM = 'named';

  // Card tail after taskInfo (MessageWindow._create): per-record metadata
  // (model/usage/requestId) for the message-info popup, then noticeKind = the
  // CLIENT's localized renderer key (never threaded before 2.227.4: every
  // notice fell back to its raw English text). CARD_UUID: the JSONL record
  // uuid rides after srcLine — fork-from-here (--resume-session-at) needs it.
  static CARD_FIELDS = ['meta', 'noticeKind'];
  static CARD_UUID = true;

  /** Harness tasks (TaskCreate/TaskUpdate) → TodoWrite-shaped todos meta */
  _emitHarnessTodos(emit) {
    if (!emit || !this._harnessTasks?.size) return;
    // Harness tasks accumulate over the whole session (unlike TodoWrite,
    // which replaces its working set) — show the current working set only:
    // everything unfinished + the 5 most recent completions.
    const all = [...this._harnessTasks.values()].filter(t => t.status !== 'deleted');
    const openTasks = all.filter(t => t.status !== 'completed');
    const doneTail = all.filter(t => t.status === 'completed')
      .sort((a, b) => Number(a.id) - Number(b.id)).slice(-5);
    const todos = [...doneTail, ...openTasks]
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map(t => ({ content: t.content, status: t.status, activeForm: t.activeForm }));
    this._emit({ op: 'meta', subtype: 'todos', data: todos });
  }

  /** A RECORD IS READ ONCE (主开发 r16307): WHAT WAS PASSED OVER HERE (src/read-once.js listFacts) STILL STOOD IN THE FILE. It ended a rewind's row that waited for the record after it;
   *  it closed the answer above it (without that the next answer's words would be written into that one's card: _processAssistant asks no id) and a card of pictures likewise (`shut`); and it
   *  was the newest record, which a heal row may name */
  _passedOver(over, emit = false) {
    if (this._pendingRowCut) this._flushRowCut(emit);
    this._finalizeStreaming(emit);
    if (this._listFacts) this._listFacts.shut = this._lastPlaced() || null;
    if (this._follow) this._follow.shut = this._lastPlaced() || null;   // …and the next row of the file is read behind it still
    this._tipUuid = over.tip; if (over.turn) this._tipTurnUuid = over.turn;
    if (over.rows && this._chain) for (const r of over.rows) this._chain.read(r, { again: true, tail: this._isTail() });   // a record's last place in the file is where a later row hangs on it
  }

  // ── A TEXT THAT IS BEING WRITTEN (row B-f955, unit two, 主开发 r18932 / r18936; src/claude-letters.js) ⇒ kb-file-structure «CLAUDE'S REPLY LETTER BY LETTER» ──
  /** A line of the wrapper's, no record of the program's: letters of the text block `at` of the message `id`. The card gets the very name its record would give it (recordKey: the message's id), so the record, a rebuild and
   *  every mark by name meet one card. `end`: the block is over without its record; the next line tells why (_writingMeets) */
  letters(rec, emit = true) {
    if (!rec || typeof rec.id !== 'string' || !rec.id) return;
    if (typeof rec.is === 'string') { this._makes = rec.is; return; }   // (a block that is no text: seesNow)
    const w = this._writing, mine = !!w && w.of === rec.id && w.at === rec.at;
    if (rec.end) { if (mine) w.over = true; return; }
    const text = typeof rec.text === 'string' ? rec.text : '', from = Number(rec.from) || 0;
    if (mine) {
      const own = w.card.content[0].text, more = from > own.length ? '' : text.slice(own.length - from);
      if (more) { this._openText = w.card; this._grow(w.card, 'text', more, emit); }
      return;
    }
    if (w) this._leftOut(emit, w.of !== rec.id);
    if (from || !text) return;   // its beginning was said before this list listened, and it is said again whole behind the fence; else the record brings it
    if (this._blocks && this._blocks.id === rec.id && this._blocks.n > rec.at) return;   // …and has brought it: that block's record was read from the file a moment before the live stream said its letters
    this._finalizeStreaming(emit); this._leaveRecord('m:' + rec.id); this._currentTs = Date.now();
    const card = this._openText = this._create({ role: 'assistant', status: 'streaming', content: [{ type: 'text', text }] });
    this._writing = { id: card.id, card, of: rec.id, at: rec.at, over: false };   // `of` the message `at` its block
    if (emit) this._emit({ op: 'create', message: card });
  }
  /** …as one line, for the list that takes this one's place (src/normalizers.js rebuildHistory), or null */
  lettersSoFar() { const w = this._writing; return w && !w.over ? { type: '_letters', id: w.of, at: w.at, from: 0, text: w.card.content[0].text } : null; }
  /** WHAT THE NEXT RECORD SAYS OF IT. The attempt was given up, and its text comes once more under another id: this card is taken back. The program says so (givenUp), or the answer simply goes on under another id: a message whose
   *  last text has no record is followed by no other one of the same turn. Its block is over, no record of it came and ITS message goes on, or the turn ends: the program left it out of its record. A program that ended in its middle
   *  says neither, and what the next one says at the begin of its turn (init) tells nothing of it: the card stands as it is. (The record of the block itself settles the card: _processAssistant) */
  _writingMeets(raw, emit) {
    const w = this._writing;
    if (raw.type === 'system' && raw.subtype === 'init') { this._writing = null; this._finalizeStreaming(emit); return; }
    if (givenUp(raw)) { if (w.over) this._leftOut(emit, true); return; }   // (a text that goes on was not given up: that is another request's word, a helper's)
    if (raw.parent_tool_use_id || raw.isSidechain || raw._fromWebui || !['assistant', 'user', 'result'].includes(raw.type)) return;
    const says = raw.type === 'assistant' ? raw.message || {} : null, other = !!says && says.id !== w.of;
    if (says && !other && Array.isArray(says.content) && says.content.some((b) => b?.type === 'text')) return;
    if (w.over || other) this._leftOut(emit, other && says.model !== '<synthetic>'); else if (raw.type === 'result') this._writing = null;   // (a line that the program writes itself, that it gave up for good, is no text made anew)
  }
  _leftOut(emit, again = false) {
    const { card } = this._writing; this._writing = null;
    if (this.messageIndex.get(card.id) !== card) return;
    if (again && card.turnStart) { card.turnStart = false; this._turnStartPending = 'owed'; if (emit) this._emit({ op: 'edit', id: card.id, fields: { turnStart: false } }); }   // the turn begins with what is made anew
    if (again) { if (card.status === 'streaming') this._finalizeStreaming(emit); const ids = applyRewound(this.messages, [card.id], 'superseded'); if (ids.length && emit) this._emit(rewoundOp({ harness: 'claude', toMessageId: ids[0], ids, kind: 'superseded', ts: this._currentTs })); return; }
    card.notKept = this.harnessLabel; card.status = 'complete'; if (this._openText === card) this._openText = null;
    if (emit) this._emit({ op: 'edit', id: card.id, fields: { status: 'complete', notKept: card.notKept } });
  }

  _finalizeStreaming(emit) {
    // …but the text whose letters still come (row B-f955): what is laid in its middle, a person's message, a tool's result, another agent's, ends nothing of it, and a search that looks just then would keep the half for the whole, for good. Every road that
    // does end it lets go of it first (`_writing`: its record, its message's next line, the turn's result, the next init)
    const held = this._writing ? this._writing.card : null;
    const close = (m) => {
      if (m === held || m.status !== 'streaming') return;
      m.status = 'complete';
      if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: 'complete' } });
    };
    // B-4fba: THE OPEN TEXT, BY NAME. This manager opens one text card at a time (its one maker below, right after this step). A card
    // laid behind it between two records (another session's message, a notice of VibeSpace's own, a group's message) is of a person's role
    // and begins no turn, yet the walk below stops there: the text stood «streaming» for good and the page never drew its pictures. The walk below is the belt beside it
    const open = this._openText; if (open !== held) this._openText = null;
    if (open && this.messageIndex.get(open.id) === open) close(open);
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      close(m);
      // Don't break early — stale streaming messages can exist anywhere
      // after pty re-attach incidents. Scan all recent messages.
      // Stop at user messages (streaming never crosses turn boundaries) — never at an AFLOAT one (lane midturn-order r2 M2:
      // it sits below the turn's cards, not where the turn began; stopping there left every text card 'streaming' for good)
      if (m.role === 'user' && !this._afloat.includes(m)) break;
    }
  }

  // UNKNOWN EVENT = THE FALL-BACK CARD (2.369.119/.120, owner: "你对于未知的 event 似乎是直接
  // 过滤掉…提醒我 harness 可能加了新功能" → "未知事件就正常放在对话流里, 作为兜底"): a
  // top-level type or a system subtype this normalizer does not handle — and
  // that is not DECLARED ignored below — used to vanish with a once-per-process
  // telemetry breadcrumb nobody reads in the chat (rate_limit_event /
  // tool_progress / model_refusal_fallback were each an invisible gap for
  // weeks). Now EVERY such record is an "Unknown event" card in the flow,
  // history and live alike (a rebuild renders the same cards — it is the
  // catch-all renderer, not an alert); the first of a kind carries the WHOLE record.
  // The chat's run-fold owns its noise (kind 'unknown', off by default).
  _noteUnknownRecord(kind, name, raw, emit) {
    if (!name) return;
    this._unknownCarded = raw; // the record is carded — never ALSO judged for field drift
    const word = (kind === 'system' ? 'system/' : '') + String(name).slice(0, 80), first = this._firstOfKind('record', word);
    const msg = this._create({
      role: 'system', status: 'complete', noticeKind: 'unknown-record',
      content: [{ type: 'unknown_record', kind, name: String(name).slice(0, 80), harness: this.harnessLabel || 'Claude Code', ...(first ? { record: unknownRecordJson(raw) } : {}) }],
    });
    if (!first) this._notHeld(raw);   // its card holds none of its text
    // `message`, the key every create op carries (lane door-healthy-chat: `msg` here made the chat view throw on EVERY live
    // unknown record — a poisoned watermark per record; only a re-attach drew them)
    if (emit) this._emit({ op: 'create', message: msg });
    this._noteAddedKind('record', word, this._harnessVersion?.() || null, emit);
  }

  _processMessage(raw, emit) {
    // a rewind's transcript row waits for the record after it: the CLI's heal row cancels it (_processLastPrompt)
    if (this._pendingRowCut && raw && raw.type !== 'last-prompt') this._flushRowCut(emit);
    // Extract timestamp from raw message for _create
    this._currentTs = this._recordTs(raw, emit);
    this._currentLine = Number.isFinite(raw.__line) ? raw.__line : null; // source file line (gap loads only)
    if (this._writing) this._writingMeets(raw, emit);
    if (this._load) this._load.byte = this._load.at ? this._load.at(raw) : null;   // …a load knows the byte alone (_noteByte)
    // 主开发 r9410: THE RECORDS THIS VIEW WAS FED — a tail resident's conversion (recordsFromStart false, no op said) keeps the ids of the
    // records it feeds while it runs, so a cut's anchor on a record IN this view that makes no card is never taken for one before it
    // (about 100 bytes a record: the uuid's 36-character string and the set's slot; dropped at the conversion's end, _finishHistory)
    if (((!emit && this.recordsFromStart === false) || this._follow) && raw && typeof raw.uuid === 'string') (this._fedUuids || (this._fedUuids = new Set())).add(raw.uuid);
    if (this._follow && !this._follow.first && raw && typeof raw.timestamp === 'string') this._follow.first = raw.timestamp;
    { const over = this._listFacts ? this._listFacts.behind.get(raw) : null; if (over) this._passedOver(over, emit); }
    if (this._listFacts && this._listFacts.apart && this._listFacts.apart.has(raw)) this._finalizeStreaming(emit);   // the output ring's, behind a record it did not follow (listFacts `apart`): that answer is whole
    this._currentUuid = raw.uuid || null; // JSONL record uuid — needed for fork-from-here (--resume-session-at)
    // the newest record of the conversation itself, a card or none, and the newest one of its turns: the uncut tip a heal row names (_namesThePendingCut)
    if (typeof raw.uuid === 'string' && !raw.isSidechain && !raw.parent_tool_use_id) { this._tipUuid = raw.uuid; if (raw.type === 'user' || raw.type === 'assistant') this._tipTurnUuid = raw.uuid; }
    this._currentRk = MessageManager.recordKey(raw);
    this._readChain(raw, emit);
    this._routeMessage(raw, emit);
    // AFTER routing (design-unknown-records §3): a KNOWN record carrying fields
    // it does not declare is recorded and flagged — the handler already ran.
    this._noteShapeDrift(raw, emit);
  }

  // SCHEMA DRIFT ON A KNOWN RECORD (owner ruling (b), 2026-09-21): the fall-back
  // card catches an unknown TYPE; this catches a known type that GREW. ONE card
  // per shape per session — a second occurrence with new fields or a new enum
  // value MERGES into that card (an edit op), never a new card; a repeat with
  // nothing new is silent. THE CARD IS THE UPDATE SIGNAL (owner 2026-10-15
  // 「那个红色是有理由的啊，就是为了知道什么时候有更新啊」, lane drift-card-restore —
  // .276 had hidden field growth): it carries the CLI build (the init frame's) and
  // says the CLI may have updated; every grown field is ALSO a row of the drift
  // ledger (⚙ Diagnostics). Telemetry `harness-shape-drift` once per process per
  // shape, the CLI version in the detail. Samples ride through the redactor
  // (values under token/secret/key/… keys masked).
  _noteShapeDrift(raw, emit) {
    if (this._unknownCarded === raw) { this._unknownCarded = null; return; } // the fall-back card owns it
    if (raw && raw.type === 'system' && (raw.subtype === 'vs_record_not_read' || raw.subtype === 'vs_copy_stands' || raw.subtype === 'vs_cleared')) return;   // the hub's own stand-in (r9142), never a CLI record that grew
    let drift = null;
    try { drift = shapeUnknownFields('claude', shapeCarrierOf('claude', raw), raw); } catch { return; }
    if (!drift) return;
    this._noteDrift(drift, raw, emit);
  }
  /** ONE drift card per shape per session, merged on new evidence (the record-shape path; verify r5 also feeds it a
   *  permission-outcome sentence outside the census — enum-only); grown fields are also a drift-ledger row. */
  _noteDrift(drift, raw, emit) {
    const ver = this._harnessVersion?.() || (typeof raw.version === 'string' ? raw.version.slice(0, 40) : null); // a transcript row names its own build
    if (ver) { try { global.__vsCliSeen?.(ver); } catch {} } // lane cli-2-1-308-records: a build the oracle does not know is said ONCE (src/server/cli-registration.js)
    const seen = this.constructor._seenShapeDrift;
    if (seen && !seen.has(drift.shape)) {
      seen.add(drift.shape);
      try { global.__vsEvent?.('harness-shape-drift', `${drift.shape} +{${drift.fields.join(',')}}${drift.enumDrift.length ? ' enum:' + drift.enumDrift.map((e) => e.field + '=' + e.value).join(',') : ''}${ver ? ' · cli ' + ver : ''}`.slice(0, 300)); } catch {}
    }
    if (drift.fields.length) noteFieldDrift({ conversation: raw.session_id || raw.sessionId || this.sessionId, harness: 'Claude Code', shape: drift.shape, fields: drift.fields, cli: ver, raw, recordKey: this._currentRk });
    this._noteAddedKind('fields', drift.shape.replace(/^[a-z]+:[a-z]+:/, ''), ver, emit); // the status bar's quiet chip (lane door-healthy-chat)
    const cards = this._shapeDrift || (this._shapeDrift = new Map());
    const entry = cards.get(drift.shape);
    const newFields = drift.fields.filter((f) => !entry || !entry.fields.has(f));
    const newEnums = drift.enumDrift.filter((e) => !entry || !entry.enums.has(e.field + '=' + e.value));
    if (entry && !newFields.length && !newEnums.length) return;
    if (!entry) {
      const msg = this._create({
        role: 'system', status: 'complete', noticeKind: 'unknown-fields',
        content: [{ type: 'unknown_fields', harness: 'Claude Code', shape: drift.shape.replace(/^[a-z]+:[a-z]+:/, ''), fields: [...newFields], enumDrift: [...newEnums], cli: ver, sample: unknownFieldsSample(raw) }],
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
    b.sample = unknownFieldsSample(raw); // the latest occurrence is the freshest evidence
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { content: msg.content } });
  }

  /** The harness build that wrote this stream, for the drift breadcrumb (claude: the init frame's version). */
  _harnessVersion() { return this._initFrame?.version || null; }

  _routeMessage(raw, emit) {
    switch (raw.type) {
      case 'system': return this._processSystem(raw, emit);
      case 'user': return this._processUser(raw, emit);
      case 'assistant': return this._processAssistant(raw, emit);
      case 'result': return this._processResult(raw, emit);
      case 'attachment': return this._processAttachment(raw, emit);
      case 'queue-operation':
        if (typeof raw.content === 'string' && raw.content.includes('<task-notification>')) this._closeTaskFromNotification(raw.content, emit);
        return;
      case 'control_request': return this._processControlRequest(raw, emit);
      case 'control_response': return this._processControlResponse(raw, emit);
      case 'control_cancel_request': return this._processControlCancel(raw, emit);
      // A previously-yielded message was RETRACTED upstream (§2.10). We render
      // AND persist the stream, so without this the orphan lived forever.
      case 'tombstone': return this._processTombstone(raw, emit);
      // B-437e: the CLI's persisted rewind anchor (rewound:true) cuts on a reload; any other last-prompt row is bookkeeping
      case 'last-prompt': return this._processLastPrompt(raw, emit);
      case 'frame_stamp': return this._processFrameStamp(raw, emit); // the wrapper's stamp on a person's frame (B-437e)
      case 'rewind_out': if (typeof raw.request_id === 'string') this._rewindAsked = { id: raw.request_id, at: Number(raw.at) || 0, seenAt: Date.now(), lastId: (this.messages[this.messages.length - 1] || {}).id || null }; return;
      // the WRAPPER's own records (2.369.354 — the CLI never writes these): its mid-turn queue
      case 'queued_input': return this._processQueuedInput(raw, emit);
      case 'queue_changed': return this._processQueueChanged(raw, emit);
      case 'queue_op_result': return this._processQueueOpResult(raw, emit);
      case 'queue_dropped': return this._processQueueDropped(raw, emit); // Stop's put-back (the base's one method)
      case 'input_handover': return this._processInputHandover(raw, emit); // 2.369.361: a frame handed to the running turn
      case 'queue_settle': return this._processQueueSettle(raw, emit); // r5: the held frames wait on a window the CLI owes a turn
      case 'jump_notice': return this._processJumpNotice(raw, emit); // B-60a0 U3: the receiver's ONE notice of a message that jumped the queue
      // the transcript's persisted PR pointer {prNumber, prUrl, prRepository} =
      // the same fact as system/code_change_published (design-unknown-records)
      case 'pr-link': return this._processCodeChange({ provider: null, url: raw.prUrl, repo: raw.prRepository, identifier: raw.prNumber != null ? String(raw.prNumber) : null, action: null }, emit);
      default:
        if (!KNOWN_IGNORED_RECORD_TYPES.has(raw.type)) this._noteUnknownRecord('type', raw.type, raw, emit);
        return;
    }
  }

  /** claude `tombstone` → the ONE 'rewound' meta op (src/rewind-ops.js).
   *  The record's `message` is the CLI's internal Message; we resolve it by the
   *  identities our own ids are minted from (record uuid, API message.id).
   *  A tombstone for a message we never rendered emits NOTHING — a no-op op
   *  would tell the view to strike a message it does not have.
   *
   *  UNVERIFIED ON OUR WIRE (round 4, honest status): no VibeSpace-spawned CLI
   *  has been observed emitting one — 0 in 24 production buffers, 0 in the wire
   *  probe, and 0 files under ~/.claude/projects/ contain the type, so a
   *  transcript rebuild cannot produce it either. It is not DISPROVEN like
   *  set_in_progress_tool_use_ids and compact_progress (those go to host
   *  callbacks; this one is `yield`ed on the query stream) — it just needs a
   *  server REFUSAL-FALLBACK, which is not deterministically triggerable and
   *  which we will not provoke. In practice today the retraction lane of §2.10
   *  is CODEX-ONLY (`thread_rolled_back`, verified in real rollouts); this stays
   *  as working code for the day a refusal fallback happens in front of a user. */
  _processTombstone(raw, emit) {
    const tomb = raw && raw.message;
    if (!tomb || typeof tomb !== 'object') return;
    const uuid = tomb.uuid || null;
    const messageId = tomb.message?.id || tomb.id || null;
    // E4 stage 2b (主开发 r9480): under a pass's ledger the retracted message may have left as a ROW — read as the heal's leaf is (its
    // uuid named, so a row of that hash carries it); the mark a row takes so is drawn only on the card whose own id matches (rangeIn)
    const list = this._ledger && uuid ? this._cutCards({ targetUuid: uuid }) : this.messages;
    const ids = applyRewound(list, rewoundByRecord(list, { uuid, messageId }), 'superseded');
    if (this._ledger && this._ledger.noteMarked) this._ledger.noteMarked(list, ids, { uuid, messageId });   // E4 stage 2a/2b: a pass records the marks it set
    if (this._ledger && list !== this.messages) this._ledger.commit(list);
    if (!ids.length) return;
    if (emit) this._emit(rewoundOp({ harness: 'claude', toMessageId: ids[0], ids, kind: 'superseded', ts: this._currentTs }));
  }

  // B-437e: the wrapper's frame_stamp — the CLI record uuid on that bubble, never re-pointed ⇒ kb-file-structure «rewind-door.js»
  _processFrameStamp(raw, emit) {
    // the field is `cli_uuid`, NOT `uuid`: a top-level uuid is a record's own key in the restart merge
    const uuid = raw.cli_uuid, id = this.userMessageIds.get(String(raw.msg_id || ''));
    const m = typeof uuid === 'string' && uuid && id ? this.messageIndex.get(id) : null;
    if (!m || m.uuid) return;
    m.uuid = uuid;
    if (emit) this._emit({ op: 'edit', id: m.id, fields: { uuid } });
  }

  /** A COMPACTION LEFT MESSAGES BEHIND (row B-16b9): of those the program has read, and those of which nobody knows whether it has («Not confirmed»), each that is not in `held` says so (`compacted`), in the list and among the rows of the cards that left it; no rewind goes
   *  there (src/rewind-door.js). One that waits unread (afloat), or has no record's id yet, is not judged: the program reads it behind the boundary (the id is said as the wrapper hands the message over,
   *  data/bin/chat-wrapper.js submitUser, on the road the boundary comes by). `border` = the boundary's own id, `met` = those of all that a load met: one heard again (the stream's copy of one the file had, the
   *  late lines of a bridge that stood still) judges nobody, for messages were said since. A page's converter is told of none: a page's card is the list's own, or a row's (src/server/card-lines.js asHeld) */
  compactAway({ border, met = [], held, carried = held }, emit = false) {
    const was = this._border ? this._border.met : [];
    if (border && was.includes(border)) return;
    this._border = { met: [...was, ...met, border], carried };   // whom it carried over is asked for once more by the rows of what stands above a list that begins inside its file (src/server/short-load.js)
    if (!held) return;   // whom it kept is not known: nobody is said to be gone, and it is one that was met
    const live = new Set(this._afloat), ids = this._leftRows ? this._leftRows.compactAway(held) : [];
    for (const m of this.messages) if (m && m.role === 'user' && m.uuid && !m.compacted && m.beforeClear !== true && !held.has(m.uuid) && !live.has(m) && !isSummary(m)) { m.compacted = true; if (isPersonPrompt(m)) ids.push(m.id); }
    if (emit && ids.length) this._emit({ op: 'meta', subtype: 'compacted-away', data: { ids } });   // the pages take their button away: of those that had one
  }

  /** r15689: when each rewind was pressed ⇒ kb-file-structure «A CARD AND A REWIND, IN THE ORDER THEY CAME»: from the manager a rebuild replaces… */
  takePresses(from) { if (from && from._rewindPresses) this._rewindPresses = from._rewindPresses; }
  /** …and from the records of this conversion, before the first is drawn (rewind-cut.js pressesAmong); the moments are dropped at its end. → the cuts to come */
  readPresses(records) { const r = pressesAmong(records, this._rewindPresses, { tail: this.recordsFromStart === false }); this._rewindPresses = r.presses; this._rewindMoments = r.moments; return r.cuts; }
  rewindMoment(raw) { return (this._rewindMoments && this._rewindMoments.get(raw)) || null; }
  /** a record's own time. A rewind's row, the CLI's answer and what the program says to its stream alone (a turn's `init`, a hook's word) say none: a rewind's is its press's; else, in a history, the last stamped record's (at the
   *  list's begin the first one's, _listBegins), never the time of the reading: a card that wears a later time than all behind it draws whatever is laid by its time above itself (src/artifacts.js timeSlot; round 1031) */
  _recordTs(raw, emit) {
    this._noTime = !raw.timestamp;
    if (raw.timestamp) return (this._stampTs = new Date(raw.timestamp).getTime());
    const press = this.rewindMoment(raw);
    return (press ? press.at : !this._heardNow(emit) ? this._stampTs : 0) || Date.now();
  }
  /** where the presses' messages stand, one look over the cards for a whole settle: {at, slot = the place of the message taken back (Infinity: none that was)}; one
   *  that lies before this view is at -1, where the rewind's own line says so */
  pressMarks() {
    const marks = (this._rewindPresses || []).map((p) => ({ at: p.at, target: p.target, slot: null, far: false }));
    if (marks.length) this.messages.forEach((m, i) => {
      if (!m || !(m.uuid || m.noticeKind === 'rewound')) return;
      for (const p of marks) {
        if (p.slot === null && m.uuid === p.target) p.slot = m.rewound ? (m.saidAbove ? -1 : i) : Infinity;   // one said above the list (src/rewind-cut.js inSaidOrder): all that is not of that part came after it
        else if (m.noticeKind === 'rewound' && m.ts === p.at && m.content[0].rewindData.before) p.far = true;
      }
    });
    for (const p of marks) if (p.slot === null && this._leftAt(p.target) >= 0) p.slot = this._leftStruck(p.target) ? -1 : Infinity;   // it left the list: all that stands here came after it
    return marks.map((p) => ({ at: p.at, slot: p.slot === null ? (p.far ? -1 : Infinity) : p.slot }));
  }
  /** a card of the moment `at`, laid at `slot` after the conversion (a deliverable's): did a rewind pressed later take back what stands there? The marks move with it */
  tookBack(at, slot, marks = this.pressMarks()) {
    const took = marks.some((p) => p.at >= at && p.slot < slot);
    for (const p of marks) if (p.slot >= slot) p.slot++;
    return took;
  }

  /** A MESSAGE THAT LEFT THE LIST (a floor): the place of its row, by its record (src/history-rows.js; -1: none, and always where no card has left), and whether it was taken back */
  _leftAt(uuid) { return this._leftRows ? this._leftRows.findUuid(uuid, { last: true }) : -1; }
  _leftStruck(uuid) { const i = this._leftAt(uuid); return i >= 0 && this._leftRows.over(this.messages).markAt(i) !== null; }

  // B-437e: the CLI's answer to OUR request (vsr-): the cut at its echo when held, ONE rewind-answer with the reply as it came ⇒ kb-file-structure «rewind-door.js»
  _processRewindAnswer(resp, emit) {
    const requestId = String((resp && resp.request_id) || '');
    const body = resp && resp.subtype === 'error' ? { error: String(resp.error || 'error') } : (resp && resp.response) || null;
    this._rewindAnswers = [...(this._rewindAnswers || []).slice(-15), requestId];
    const echo = body && body.rewound === true ? body.targetMessageUuid : null;
    const asked = [this._rewindPressed, this._rewindAsked].find((a) => a && a.id === requestId) || null;
    if (echo) this._rewindPresses = withPress(this._rewindPresses, asked, body);   // r15689: when it was pressed ⇒ kb-file-structure «rewind-door.js»
    const cut = echo && (this.messages.some((m) => m && m.uuid === echo) || this._leftAt(echo) >= 0) ? this._processRewindCut({ targetUuid: echo, untilId: asked && asked.lastId }, emit) : null;
    if (emit) this._emit({ op: 'meta', subtype: 'rewind-answer', data: { requestId, answer: body, taken: cut ? cut.taken : 0, already: !!(cut && cut.already) } });
  }

  // B-437e files tier: the CLI's answer to OUR rewind_files (vsf-) — ONE meta with the reply as it came; the hub's files door waits on it ⇒ kb-features «the FILES tier, the server half»
  _processRewindFilesAnswer(resp, emit) {
    const requestId = String((resp && resp.request_id) || '');
    const body = resp && resp.subtype === 'error' ? { error: String(resp.error || 'error') } : (resp && resp.response) || null;
    if (emit) this._emit({ op: 'meta', subtype: 'rewind-files-answer', data: { requestId, answer: body } });
  }

  // B-437e: a rewound:true row waits for the next record — the CLI's heal row (a plain explicit one) cancels it ⇒ kb-file-structure «rewind-door.js»
  _processLastPrompt(raw, emit) {
    if (this._pendingRowCut && this._healsThePendingCut(raw)) { this._pendingRowCut = null; return; } // the CLI healed: no cut was made
    if (this._pendingRowCut) this._flushRowCut(emit);
    if (raw.rewound !== true) return;
    const press = this.rewindMoment(raw), made = !!press && (this.messages.some((m) => m && m.uuid === press.target && m.rewound) || this._leftStruck(press.target));   // the CLI's answer made this cut: the row is its twin, on its own road from that message on (madeUuid)
    this._pendingRowCut = { targetUuid: typeof raw.cutUuid === 'string' ? raw.cutUuid : (press && !made && press.target) || null, leafUuid: 'leafUuid' in raw ? raw.leafUuid : undefined, madeUuid: made ? press.target : null, files: raw.behind ? 'unknown' : null, rk: this._currentRk, line: this._currentLine, ts: this._currentTs };
    if (press) this._flushRowCut(emit);   // r15689: its press is known, so the CLI granted it: no heal follows, and a card that came after the press stands
  }
  /** …is this row that heal? (Asked by an older page too, of the row behind its last line: src/history-pass.js settleRow) */
  _healsThePendingCut(raw) { return raw.explicit === true && raw.rewound !== true && this._namesThePendingCut(raw.leafUuid); }
  // B-437e: the heal row names the uncut tip — a message INSIDE the pending cut (other explicit rows — a leaf withdrawal, a
  // fork hand-off — name none of it)
  _namesThePendingCut(leafUuid) {
    if (typeof leafUuid !== 'string' || !leafUuid) return false;
    if (leafUuid === this._pendingRowCut.targetUuid) return true;   // the very message the cut takes back, though it drew no card (a document without a word)
    if (leafUuid === this._tipUuid || leafUuid === this._tipTurnUuid) return true;   // the tip itself, often a tool result's record, which draws no card: whatever the cut takes, it takes
    if (this._leftRows) { const held = this._leftRows.over(this.messages), c = held.cut(this._pendingRowCut); if (c.row >= 0 && this._leftAt(leafUuid) >= c.row) return true; }   // a card that left lies inside it
    const c = cutOf(this._cutCards({ ...this._pendingRowCut, alsoUuid: leafUuid }), this._pendingRowCut);   // under a pass's ledger the heal's leaf may be a row: named, so its uuid is read
    // E4 stage 2a follow (主开发 r9364 (5)): a resident whose records do not reach the start holds no anchor older than it — every card it
    // holds lies inside such a cut, so a heal naming one of them is a heal (else the resident would strike what the CLI kept)
    if (!c.placed && this.recordsFromStart === false) return (!!this._fedUuids && this._fedUuids.has(leafUuid)) || this.messages.some((m) => m && m.uuid === leafUuid);   // r9410: the uncut tip is often a tool result's record
    return c.ids.some((id) => { const m = this._cardById(id); return !!m && m.uuid === leafUuid; });
  }
  /** E4 «range cards» (主开发 r8154): the cards a cut reads. A pass of the converter (src/history-pass.js) keeps its older cards as ROWS of a
   *  ledger (`_ledger`): the cut then reads the rows (in mint order, light objects carrying what a cut reads) merged with these cards.
   *  With no ledger — every other conversion — these cards, as always. `cut` names its uuids (the rows carry them only as hashes) */
  _cutCards(cut = null) { return this._ledger ? this._ledger.withCards(this.messages, cut) : this.messages; }
  /** a card by id — or, under a pass's ledger, that row */
  _cardById(id) { return this.messageIndex.get(id) || (this._ledger ? this._ledger.rowById(id) : undefined); }
  // said late, and still the ROW's: its notice wears that row's key, line and time, whatever was drawn since; the record being read keeps its own
  _flushRowCut(emit) {
    const c = this._pendingRowCut;
    this._pendingRowCut = null;
    if (c) this._cutAs(c, c, emit);
  }
  _cutAs({ rk, line, ts }, cut, emit) {
    const now = [this._currentRk, this._currentUuid, this._currentLine, this._currentTs];
    this._leaveRecord(rk); this._currentLine = line; this._currentTs = ts;
    this._processRewindCut(cut, emit);
    [this._currentRk, this._currentUuid, this._currentLine, this._currentTs] = now;
  }

  /** A REWIND MADE IN THE TERMINAL (row B-1c52; the rule: src/rewind-cut.js Chain) writes no row that says so: the rows of the file say it by what they hang on, and only the file's do (the output stream's
   *  name no parent). The cut is our own rewind's, with its mark and its one line. That line stands right before the first row written after the press. The file proves the rewind some rows later, and that
   *  first row is drawn by then: `_backAt` says where it stands, so its line is laid there, and what was written since is not taken. What was taken back may lie above what was read (`above`; `belowStart`: a page of
   *  older lines, said by its reader): then all in view above the press goes, by the far cut's own words. A LIST WITH NO ROW OF ZEROS HAS NO CHAIN, but for one that goes on: at its
   *  end the first row written after a press may wait for them, and what is drawn below it is counted (`_backAt`) */
  _listBegins(records, goesOn = false) {
    if (!this._stampTs) { const first = (records || []).find((r) => !!r && !!r.timestamp); this._stampTs = first ? new Date(first.timestamp).getTime() : 0; }   // (_recordTs: a chat begins with an `init`)
    if (!this._chain && (goesOn || this._follow || (records || []).some(saysNoLeaf))) this._chain = new Chain();
    if (!this._queuePublished) this._queuePublished = (records || []).some((r) => !!r && r.type === 'queue_changed');   // a list that holds the queue's word comes from a wrapper that publishes it: where a message's «queued» stands above that word (a ring cut short, a list drawn from a clear on), it is a mark on its card, not a line of its own
  }
  _readChain(raw, emit) {
    if (!this._chain || !raw || (raw.type !== 'last-prompt' && raw.parentUuid === undefined)) return;
    const chain = this._chain, waited = chain.wait, cut = chain.read(raw, { tail: this._isTail() }), back = this._backAt;
    if (cut || chain.wait !== waited) { const last = this._lastPlaced(); this._backAt = chain.wait ? { lastId: last ? last.id : null, line: this._currentLine, ts: this._currentTs } : null; }
    if (cut) this._takeBack(cut, back, emit);
  }
  _isTail() { return this.recordsFromStart === false || this.belowStart === true; }
  /** …the cut itself. `back` = where the first row written after the press stands */
  _takeBack(cut, back, emit) {
    if (!back || !back.lastId) return;   // nothing was drawn above it: nothing to take (NAMED: a view that begins right there has no line of the rewind)
    this._cutAs({ rk: MessageManager.recordKey(rowOfChain(cut)), line: back.line, ts: back.ts }, { targetUuid: cut.target || (cut.kept ? null : 'above'), leafUuid: cut.kept, untilId: back.lastId, behindId: back.stays ? null : back.lastId, chain: true, above: !cut.target }, emit);
  }

  // B-437e: the cut — struck in place (rollback), ONE notice; a twin record cuts nothing; an unheld anchor is said ⇒ kb-file-structure «rewind-door.js»
  _processRewindCut({ targetUuid = null, leafUuid = undefined, untilId = null, madeUuid = null, behindId = null, chain = false, above: over = false, files = chain ? 'unknown' : null } = {}, emit) {
    const list = this._cutCards({ targetUuid, leafUuid });
    // A FLOOR (`_leftRows`): the same cut goes over the rows of the cards that left as well, and makes its marks in the same walk (src/history-rows.js cutOver); `ids` are the list's alone, the numbers all of it
    const held = this._leftRows ? this._leftRows.over(this.messages) : null, cut = (by) => (held ? held.cut(by, { strike: 'rollback' }) : cutOf(list, by)), above = (of) => (held ? { above: held.above(of) } : {});
    const c = cut({ targetUuid, leafUuid, untilId, madeUuid });
    if (!chain && !c.already && this._chain) this._chain.cut({ targetUuid, leafUuid, tail: this._isTail() });   // told by a row of its own: the rows it took back are no part of the chain any more
    if (c.already) { // a twin: its leftovers (a card drawn after the cut) join the cut it has — no second notice
      const left = held ? c.ids : c.ids.length ? applyRewound(list, c.ids, 'rollback') : [];
      if (this._ledger && this._ledger.noteMarked) this._ledger.noteMarked(list, left);   // E4 stage 2a: a pass records the marks it set
      if (this._ledger) this._ledger.commit(list);
      if (emit && (left.length || c.row >= 0)) this._emit(rewoundOp({ harness: 'claude', toMessageId: left[0], ids: left, ...above(c), kind: 'rollback', ts: this._currentTs }));
      return { taken: 0, already: true };
    }
    // E4 stage 2a follow (主开发 r9364 (5), r9410, r9424): THE ANCHOR BEFORE THIS VIEW — a view NOT PROVEN WHOLE (rebuildHistory's word:
    // recordsFromStart false — a tail load, any paired machine's conversation, a whole load released and built again) whose cut names a
    // record it was never fed: every card it holds before the cut's row (up to the request's last id) was taken back, as the whole
    // marks them; the notice says the cut began before this view. A record it WAS fed that makes no card: stage 1's notice, nothing struck
    let take = c, before = false;
    const anchor = typeof targetUuid === 'string' && targetUuid ? targetUuid : typeof leafUuid === 'string' && leafUuid ? leafUuid : null;
    const unseen = !!anchor && !!this._fedUuids && !this._fedUuids.has(anchor);   // r9410: its record never fed to this view — before it; fed and cardless: stage 1's notice
    if (!c.placed && (over || (this.recordsFromStart === false && unseen))) {
      take = cut({ leafUuid: null, untilId });   // r9424 (3): the cut's own take from the view's first card (one maker)
      if (this._farCuts && this._farCuts.has(anchor)) return this._farTwin(list, take, emit, held);   // r9424 (3): a twin row of a far cut made
      (this._farCuts || (this._farCuts = new Set())).add(anchor);
      before = true;
    }
    if (chain && !c.placed && !before) return { taken: 0 };   // read off the chain, and what it took back drew no card here
    const prompts = held ? take.prompts : take.ids.filter((id) => isPersonPrompt(this._cardById(id))).length;
    const ids = held ? take.ids : applyRewound(list, take.ids, 'rollback');
    if (this._ledger && this._ledger.noteMarked) this._ledger.noteMarked(list, ids);   // E4 stage 2a: a pass records the marks it set
    if (this._ledger) this._ledger.commit(list);
    const n = held ? take.taken : ids.length;
    if (c.placed && !n) return { taken: 0 };
    // English fallback + the numbers (the 2.227.4 noticeKind contract). OF THE FILES it speaks where the hub knows: a rewind of our own leaves them. One made in the terminal may have put them back («Restore code
    // and conversation»), and no row says which it was (主开发 r18375)
    const left = files ? '' : ' (files unchanged)', text = c.placed
      ? `Rewound to before your message — ${n} message${n === 1 ? '' : 's'} taken back${left}`
      : before && n ? `Rewound to a message before this view — it and the ${n} message${n === 1 ? '' : 's'} above were taken back${left}`
      : 'The conversation was rewound here — what it took back is not in this view';
    const behind = behindId ? this.messageIndex.get(behindId) : null;
    const msg = this._create({
      role: 'system', status: 'complete', noticeKind: 'rewound', ...(behind ? { turnIndex: behind.turnIndex } : {}),
      content: [{ type: 'system_info', text, rewindData: { harness: 'claude', taken: n, prompts, placed: c.placed, ...(before && n ? { before: true } : {}), ...(files ? { files } : {}) } }],
    });
    const at = behind ? this._standBehind(msg, behind) : {};
    if (emit) {
      this._emit({ op: 'create', message: msg, ...at });
      if (n) this._emit(rewoundOp({ harness: 'claude', toMessageId: ids[0], ids, ...above(take), kind: 'rollback', ts: this._currentTs }));
    }
    return { taken: n };
  }

  /** r9424 (3): the TWIN of a far cut already made in this conversion (the restart merge reads both records of one rewind): its
   *  leftovers (cards drawn between the two records) join the cut it has — no second notice, as cutOf's own twin */
  _farTwin(list, take, emit, held = null) {
    const left = held ? take.ids : applyRewound(list, take.ids, 'rollback');
    if (this._ledger && this._ledger.noteMarked) this._ledger.noteMarked(list, left);   // (the walk of the newest part alone comes here: src/adapters/codex.js `near`)
    if (this._ledger) this._ledger.commit(list);
    if (emit && (left.length || take.row >= 0)) this._emit(rewoundOp({ harness: 'claude', toMessageId: left[0], ids: left, ...(held ? { above: held.above(take) } : {}), kind: 'rollback', ts: this._currentTs }));
    return { taken: 0, already: true };
  }

  /** THE CARD OF AN INIT FRAME that says something new (_processSystem) */
  _initCard(raw, frame, emit) {
    this.initsCarded++;
    const msg = this._create({
      role: 'system', status: 'complete',
      content: [{
        type: 'system_info', text: `Model: ${raw.model || 'unknown'}`,
        initData: {
          model: raw.model, permissionMode: raw.permissionMode, slashCommands: raw.slash_commands,
          // The WIDENED frame (§2.6): the same record already carried these
          // and we dropped every one of them. Field names are verbatim from
          // the 2.1.257 zod schema (`system`/`init` variant) — dumped, not
          // guessed. NOTE (round 2, corrected): in the CLI's own schema
          // `tools` / `mcp_servers` / `skills` / `plugins` / `output_style`
          // / `claude_code_version` are REQUIRED, so the presence of a
          // widened key is NOT evidence that a particular CLI is new — see
          // buildInitCard, which must never be described as gating on it.
          // The keys that really are `.optional()` (agents, betas,
          // terminal_slash_commands, plugin_errors, plugin_warnings,
          // mcp_server_errors, memory_paths) stay ABSENT when unsent.
          frame,
        },
      }],
    });
    this._initMsgId = msg.id;
    if (emit) this._emit({ op: 'create', message: msg });
  }
  /** AN INIT THAT SAYS WHAT THE ONE BEFORE IT SAID (主开发 r18270): no card. A text that stands open ends here all the same (a run that died without its
   *  `result`): with nothing between them the next turn's words would be written over it. Where a mid-session push changed the command list in between, the card that
   *  stands takes the list this record names (a history drawn later reads it there); and the record's characters are no more of this list's weight. */
  _initSaidAgain(raw, frame, emit) {
    this._finalizeStreaming(emit);
    if (Array.isArray(raw.slash_commands)) this._cardTakesCommands(raw.slash_commands, emit, frame.slashCommands);
    this._notHeld(raw);
  }
  /** THE COMMAND LIST OF NOW ON THE CARD THAT STANDS, so that a history drawn later offers the same (the codex/ACP pattern). Nothing where it says it already, or where that card has left the list.
   *  `inFrame`: the list as the card's frame holds it (strings, two hundred at most) */
  _cardTakesCommands(list, emit, inFrame = list) {
    const card = this._initMsgId ? this.messageIndex.get(this._initMsgId) : null, d = card?.content?.[0]?.initData;
    if (!d || JSON.stringify(d.slashCommands) === JSON.stringify(list)) return;
    d.slashCommands = list;
    if (d.frame) d.frame.slashCommands = inFrame;
    if (emit) this._emit({ op: 'edit', id: card.id, fields: { content: card.content } });
  }

  /** WHAT STANDS ABOVE THE LINE OF A CHAT THAT WAS CLEARED (row B-8656) stays to be read, and is another conversation's: each card says so (`beforeClear`), and no place in this one's file is asked for it (src/rewind-door.js, src/server/card-lines.js kindOf,
   *  src/server/search-index.js, src/lib/chat-cleared.js read the mark). And this list has seen every record of the conversation that begins here, so it stands as one that began here: it has no older page, no task and no goal, and it has cost nothing yet */
  _leaveBehind(line) {
    for (const m of line ? this.messages.slice(0, this.messages.indexOf(line)) : this.messages.filter((x) => !this._afloat.includes(x))) { m.beforeClear = true; if (Number.isFinite(m.srcLine)) m.srcLine = null; }
    if (this._leftRows) this._leftRows.leaveBehind();   // …and each card that left the list, or stood above its begin
    for (const m of this.messages) if (m.wentAlong) m.wentAlong = false;   // …at an earlier clear: who goes along at this one is said anew (_wentAlong)
    this.recordsFromStart = true; this.olderDues = null; this.artifactSlab = null;
    this._fedUuids = null; this._tipUuid = null; this._tipTurnUuid = null; this._goalState = null; this._harnessTasks = null; this._pendingTaskCreates = null;
    this._cost = costBegins(this._cost); this._costSeek = null;
  }

  _processSystem(raw, emit) {
    // (see the unhandled-subtype breadcrumb at the tail of this method)
    // 主开发 r9142 (2): NOT READ IS NEVER EMPTY — the HUB's own stand-in for a transcript record past the line bound
    // (src/adapters/codex.js LINE_BOUND; never the CLI's record): ONE card in its place, its size in MiB
    if (raw.subtype === 'vs_record_not_read') {
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [notReadBlock(raw)] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (raw.subtype === 'vs_cleared') {   // row B-8656: this chat went on with a new conversation here (src/server/cleared-line.js), and what it says is which one was there before: behind the old cards while they stand, first of all once the list is drawn anew
      if (this.messageIndex.has(this.sessionId + ':u:' + raw.uuid)) return;   // (a rebuild laid it already)
      const msg = raw.before ? this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [clearedBlock(raw)] }) : null;   // (`before` null: nobody had said a word in the one that was left)
      if (msg && this._replayAt) msg.ts = this._replayAt;
      if (emit) { this._leaveBehind(msg); if (msg) this._emit({ op: 'create', message: msg }); this._emit({ op: 'meta', subtype: 'todos', data: [] }); }
      return;
    }
    if (raw.subtype === 'vs_copy_stands') {   // B-1309 step A: this history is a copy that stands still
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [copyStandsBlock(raw)] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (raw.subtype === 'init') {
      this._stopMark = null;   // a turn begins: what an earlier one left of an interruption is not this one's
      // THE TURN'S STAMPS (lane claude-steer-inject r8): the client uuids this turn consumed, said by the CLI itself — frames
      // run together as ONE record are ALL named here, in their order (measured on 2.1.308 and 2.1.312: [C, D] for the one
      // record under D's uuid). The batch claim's FIRST witness (_claimWebuiCopy, r9); an init that names none clears them.
      this._turnUuids = Array.isArray(raw.user_message_uuids) && raw.user_message_uuids.length ? raw.user_message_uuids.map(String) : null;
      // B-437e: frames the CLI ran as ONE record (its last uuid): the earlier members are no rewind point of their own
      if (this._turnUuids && this._turnUuids.length > 1) {
        const last = this._turnUuids[this._turnUuids.length - 1];
        for (const u of this._turnUuids.slice(0, -1)) {
          const m = this.messages.find((x) => x && x.role === 'user' && x.uuid === u && !x.batchOf);
          if (m) { m.batchOf = last; if (emit) this._emit({ op: 'edit', id: m.id, fields: { batchOf: last } }); }
        }
      }
      const frame = initFrameFacts(raw);
      // ONE CARD PER *DISTINCT* FRAME (round 2; 主开发 r18270: a repeat makes NO CARD). The program says this record at each spawn (every resume,
      // every server restart, every wrapper respawn) and, since 2.1.215, at each message of a person; mostly it is what the one before said. Such a
      // card was marked, drawn by nobody and KEPT: the largest thing a long live conversation held (the lists of tools, commands and skills, a card a
      // turn), and beside the list for good where the list was cut. So an init whose frame equals the PREVIOUS init's puts nothing in the list. What it
      // says all the same reaches every page without a card: the command list below, the model and the mode by the hub's own words behind the record
      // (src/server/stdout/claude-stream-json.js), the health and the memory dirs are the frame's, so the same: an open page took both where that frame's own card
      // ARRIVED, whatever it was drawing (src/lib/chat-view.js _onLiveOp), one that attaches has the frame from its status (src/session-store.js chatStatus).
      // A frame that CHANGED always makes a card: a server that went connected → failed, a skill discovered mid-session, a CLI upgrade are exactly what
      // the card exists to show. Compared is what the FRAME says (initFrameFacts: a list of names, so a field that is new at each record, its time, the
      // messages it answers, moves nothing), with the one HEARD before it, never with the card that stands: there and back is two cards.
      // The fingerprint is taken HERE, before `commands_changed` patches `_initFrame.slashCommands` in place, so the comparison is always
      // init-vs-init and never init-vs-patched-init.
      const framePrint = JSON.stringify(frame);
      const repeat = this._lastInitPrint !== undefined && framePrint === this._lastInitPrint;
      this._lastInitPrint = framePrint;
      this._initFrame = frame;
      this.initsHeard++;
      if (repeat) this._initSaidAgain(raw, frame, emit);
      else this._initCard(raw, frame, emit);
      // The FIRST authority on the completion list, and the one that also says
      // which of those commands are terminal-bound. Sent as the same meta op a
      // mid-session `commands_changed` push uses, so the client has ONE code
      // path for "here is the command list now" (the ACP twin joins it too).
      if (emit) this._emitSlashCommands(raw.slash_commands, frame.terminalSlashCommands);
    }

    // MID-SESSION COMMAND-LIST PUSH (2.1.257 `system`/`commands_changed`,
    // describe: "Fire-and-forget push of the full slash-command list after a
    // mid-session change (e.g. skills discovered dynamically as the agent
    // works in a subdirectory). Clients should REPLACE their cached command
    // list with this payload"). Shape differs from init's `slash_commands`
    // (string[]): `commands` is the RICH row {name, description,
    // argumentHint, aliases?} — so the names are read out, never assumed.
    // REPLACE is the whole contract: a command that disappeared upstream must
    // disappear here, which an append would never do.
    if (raw.subtype === 'commands_changed') {
      const names = commandNames(raw.commands);
      if (names) {
        // The terminal subset is NOT re-sent by this push, so the init frame's
        // stays authoritative — intersected with the new list so a command
        // that vanished upstream does not linger as a "terminal" name.
        const terminal = (this._initFrame?.terminalSlashCommands || []).filter((c) => names.includes(c));
        if (this._initFrame) this._initFrame.slashCommands = names;
        // Patch the init card in place so a client
        // that rebuilds history from the buffer sees the CURRENT list…
        this._cardTakesCommands(names, emit);
        // …and tell live clients through the ONE meta op (an `edit` on a
        // complete system card does not re-run the renderer's side effects —
        // the composer would never hear about it).
        if (emit) this._emitSlashCommands(names, terminal);
      }
    }

    if (raw.subtype === 'hook_response') {
      const name = raw.hook_name || raw.hook_event || 'hook';
      if (this._lastHookCard && this._lastHookCard.name === name && Math.abs(this._currentTs - this._lastHookCard.ts) < 5000) return;
      const ok = raw.outcome === 'success' || raw.exit_code === 0;
      const icon = ok ? '✓' : '✗';
      // B-40f8 ②: the stream's `output` is the hook's PROTOCOL JSON — unwrapped by the
      // same rule as the transcript's attachment, or a VibeSpace SessionStart block
      // read as a plain hook row (raw JSON behind it) until a rebuild
      const rawOut = typeof raw.output === 'string' ? raw.output : '';
      const output = hookPayloadText(rawOut) || (ok ? '' : rawOut);
      const msg = this._create({
        role: 'system', status: ok ? 'complete' : 'error',
        content: [{ type: 'system_info', text: `${icon} Hook: ${name}`, hookData: { name, event: raw.hook_event, outcome: raw.outcome, exitCode: raw.exit_code, output } }],
      });
      // raw.output, NOT bare `output` — the 2.80.0 typo threw ReferenceError on
      // EVERY hook_response during convertHistory, amputating rebuilt history at
      // the first buffer hook record (live path swallowed it per-line; the
      // "restart 之后消息都没了" incident).
      this._lastHookCard = { name, ts: this._currentTs, msgId: msg.id, outHead: output ? output.slice(0, 200) : null };
      if (emit) this._emit({ op: 'create', message: msg });
    }

    // REFUSAL-triggered model fallback (2.227.4, real report "聊到一半变成
    // opus-4.8 但看不到 fallback 事件"): a NEWER CLI path than the 2.29.1
    // `fallback` CONTENT BLOCK — when the safety classifier flags a message,
    // the CLI RETRIES it on another model and records ONLY this system line
    // (verified: the 00:29 switch had the system record and NO content
    // block). Unhandled subtypes fall through _processSystem silently, so the
    // model badge flipped with nothing in the transcript to explain it.
    if (raw.subtype === 'model_refusal_fallback') {
      // KEY-CASING TRAP (2.227.6, real "? → ?" report): the SAME record is
      // snake_case on stdout (`original_model`) and camelCase in the JSONL
      // (`originalModel`) — reading only the JSONL shape rendered every LIVE
      // notice with '?' models while history rebuilds looked fine. Accept
      // both on every field of any record read from BOTH transports.
      const from = raw.originalModel || raw.original_model || '?';
      const to = raw.fallbackModel || raw.fallback_model || '?';
      const msg = this._create({
        role: 'system',
        content: [{
          type: 'text',
          // English text is the fallback; the client localizes on noticeKind.
          text: `⚠ Safety-classifier fallback: ${from} → ${to} (the model's safeguards flagged this message, so the harness retried it on another model)`,
          fallbackFrom: from, fallbackTo: to,
          refusalCategory: raw.apiRefusalCategory || raw.api_refusal_category || null,
          // stdout also carries the policy explanation (JSONL doesn't) — it is
          // the most actionable line for the user, so prefer it.
          cliText: [raw.api_refusal_explanation || raw.apiRefusalExplanation || '', typeof raw.content === 'string' ? raw.content : '']
            .filter(Boolean).join('\n\n').slice(0, 900) || null,
        }],
        noticeKind: 'model-refusal-fallback',
      });
      if (emit) this._emit({ op: 'create', message: msg });
    }

    // With fallback disabled (switchModelsOnFlag=false / the env kill), a
    // safety-classifier refusal no longer reroutes — the CLI emits this and
    // the turn DEAD-ENDS. Unrendered it is a silent failure (the turn just
    // stops with nothing shown), which is the exact class the disable option
    // exists to avoid. Both key casings (stdout snake / JSONL camel).
    if (raw.subtype === 'model_refusal_no_fallback') {
      const model = raw.originalModel || raw.original_model || '?';
      const msg = this._create({
        role: 'system',
        content: [{
          type: 'text',
          text: `⚠ Safety-classifier stop: ${model} flagged this message and model fallback is disabled — the turn stopped instead of switching models. Rephrase and resend to continue.`,
          fallbackFrom: model,
          refusalCategory: raw.apiRefusalCategory || raw.api_refusal_category || null,
          cliText: [raw.api_refusal_explanation || raw.apiRefusalExplanation || '', typeof raw.content === 'string' ? raw.content : '']
            .filter(Boolean).join('\n\n').slice(0, 900) || null,
        }],
        noticeKind: 'model-refusal-no-fallback',
      });
      if (emit) this._emit({ op: 'create', message: msg });
    }

    if (raw.subtype === 'stop_hook_summary') {
      // TWO SPELLINGS of one record (src/record-shape.js has a row of each): the transcript's hookCount, the stream's hook_count
      const count = raw.hookCount || raw.hook_count || 0;
      const infos = raw.hookInfos || raw.hook_infos || [];
      const exitOf = (h) => (h.exitCode != null ? h.exitCode : h.exit_code);
      const failed = infos.filter((h) => exitOf(h) !== 0 && exitOf(h) != null);
      // Inline: SHORT names only. hookInfos often has no name field, just the
      // raw command — which can be a whole embedded shell script (claude-mem's
      // is ~1KB; dumping it inline made the card an unreadable wall — user
      // report). Derive a short name (first script filename in the command);
      // the full commands live in the expandable hookData body instead.
      const shortName = (h) => {
        const n = h.name || h.hookName || h.hook_name;
        if (n) return String(n).slice(0, 40);
        const cmd = String(h.command || '');
        const m = cmd.match(/([\w.-]+\.(?:mjs|cjs|js|sh|py|ts))\b/);
        return (m ? m[1] : (cmd.trim().split(/\s+/)[0] || 'hook')).slice(0, 40);
      };
      const names = [...new Set(infos.map(shortName).filter(Boolean))];
      const nameStr = names.length ? ` (${names.slice(0, 3).join(', ')}${names.length > 3 ? ', …' : ''})` : '';
      const text = (failed.length ? `${count} hooks ran, ${failed.length} failed` : `${count} hooks ran`) + nameStr;
      const detail = infos.map((h) => `- ${shortName(h)}${exitOf(h) != null ? ` (exit ${exitOf(h)})` : ''}${h.command ? `\n  ${String(h.command)}` : ''}`).join('\n');
      const msg = this._create({
        role: 'system', status: failed.length ? 'error' : 'complete',
        content: [{ type: 'system_info', text, ...(detail ? { hookData: { name: `${count} hooks`, event: 'Stop', outcome: failed.length ? 'partial' : 'success', exitCode: null, output: detail } } : {}) }],
      });
      if (emit) this._emit({ op: 'create', message: msg });
    }

    // ── design-unknown-records (2026-09-21): the census's routed subtypes ──
    // THE REPL'S OWN NOTIFICATION QUEUE (`system`/`notification`, binary: "Loop-
    // side text notification. Mirrors the interactive REPL notification queue
    // (key/priority/timeout)"): 43 red cards in one day's live buffers were the
    // CLI telling the user something (stop-hook-error, fast-mode-overage-
    // rejected, model-deny). A dim, priority-coloured notice card, keyed
    // dedupe per `key` within a turn (the queue re-asserts). immediate/high
    // ALSO reach the user as a toast — the SERVER consumer does that
    // (session-brain noteHarnessNotification), one implementation for both feeds.
    if (raw.subtype === 'notification' && typeof raw.text === 'string' && raw.text.trim()) {
      const key = typeof raw.key === 'string' && raw.key ? raw.key.slice(0, 80) : null;
      const seen = this._notifKeys || (this._notifKeys = new Map());
      if (key && seen.get(key) === this.turnIndex) return;
      if (key) seen.set(key, this.turnIndex);
      const priority = ['low', 'medium', 'high', 'immediate'].includes(raw.priority) ? raw.priority : 'medium';
      const msg = this._create({
        role: 'system', status: 'complete', noticeKind: 'harness-notification',
        content: [{ type: 'harness_notification', key, text: raw.text.slice(0, 2000), priority, color: typeof raw.color === 'string' ? raw.color.slice(0, 24) : null }],
      });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // THE CLI'S TEXT BANNER (`system`/`informational`, lane classifier-stop-card;
    // binary: "Generic text banner emitted by the loop — non-error status lines,
    // hook feedback …, slash-command output. Hosts render `content` as plaintext
    // at the given level"): a dim card, the CLI's words VERBATIM (escaped on the
    // client — CLI text is not an i18n key), `level` kept for its colour. It was
    // the red Unknown-event card. The SAFETY STOP line is read from the census
    // and becomes the worded stop card (_safetyStopCard). Both carriers: the
    // stream's snake_case and the transcript row carry the same two fields.
    // BYPASS ANSWERED THE CLI'S OWN ASK (lane bypass-no-prompts): VibeSpace's own record, never the CLI's
    if (raw.subtype === 'vs_auto_allow') { this._autoAllowLine(raw, emit); return; }
    // EFFORT NO LONGER SENT PER TURN (`system`/`per_turn_effort_changed`, 2.1.281 — B-8dcf ①): the server refused the per-turn effort, so
    // the CLI stopped sending it — from the retried request on, switching the effort rewrites the cached prefix (a full-price cache
    // write) for every model, until a later system/init carries per_turn_effort_active again. A COST fact the person may need: the
    // same dim harness notice, in OUR words (`say` → the client's t() line); the record's `true` is card-less (nothing changed for them).
    if (raw.subtype === 'per_turn_effort_changed') {
      if ((raw.per_turn_effort_active ?? raw.perTurnEffortActive) !== false) return;
      const text = 'The API stopped taking the effort per turn — from now on, changing the effort rewrites the prompt cache (its next request pays the full cache write)';
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text, level: 'notice', say: 'per-turn-effort-off' }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // INSTRUCTIONS TOO LARGE (`system`/`instruction_size_warning`, 2.1.288 — lane cli-2-1-288-records): the CLI
    // measured CLAUDE.md + rules + imports over the model's limit. The same dim harness notice, in OUR words
    // (`say` → the client's i18n line; `text` = the English fallback). Numbers only — no file path rides the record.
    if (raw.subtype === 'instruction_size_warning') {
      const n = (a, b) => (Number.isFinite(a) ? a : (Number.isFinite(b) ? b : null));
      const chars = n(raw.total_chars, raw.totalChars), limit = n(raw.total_limit_chars, raw.totalLimitChars);
      if (chars == null) return;
      const files = n(raw.file_count, raw.fileCount);
      const text = `The CLI warns the instructions are large: ${chars} characters (limit ${limit ?? '?'})`;
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text, level: 'notice', say: 'instruction-size', params: { chars, limit, files } }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // WRITES THE DISK REFUSED (`system`/`session_writes_lost`, 2.1.319 — lane cli-2-1-319-records): the CLI could not save lines of the
    // transcript, changes to ~/.claude.json, or both (error_code ENOSPC | EDQUOT; both lists may grow), said once as it exits 0, after the
    // last result. A WARNING line in OUR words (`say` → the client's writesLostWords), with what is at risk and the door; an unknown code or
    // kind keeps the warning, in the general words. The transcript cannot carry its own loss, so r2: src/server/writes-lost.js keeps the record
    // and every rebuild replays it here. ONE line per record, by its uuid: a rebuild can place it while the live record waits in its queue.
    if (raw.subtype === 'session_writes_lost') {
      if (raw.uuid) { const seen = this._writesLostSeen || (this._writesLostSeen = new Set()); if (seen.has(raw.uuid)) return; seen.add(raw.uuid); }
      const code = typeof raw.error_code === 'string' ? raw.error_code.slice(0, 40) : '';
      const lost = (Array.isArray(raw.lost) ? raw.lost : []).filter((x) => typeof x === 'string').map((x) => x.slice(0, 40)).slice(0, 8);
      const what = lost.includes('transcript') && lost.includes('global_config') ? 'all of this conversation or its changes to ~/.claude.json' : lost.includes('transcript') ? 'all of this conversation' : lost.includes('global_config') ? 'its changes to ~/.claude.json' : 'all of its work';
      const text = `Claude Code could not save ${what}: ${code === 'EDQUOT' ? 'the disk quota is used up' : code === 'ENOSPC' ? 'the disk is full' : 'a disk write failed' + (code ? ' (' + code + ')' : '')}`;
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text, level: 'warning', say: 'writes-lost', params: { code, lost } }] });
      if (this._replayAt) msg.ts = this._replayAt; // a kept record's own instant
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // FILES THAT DID NOT ARRIVE (`system`/`file_attachments_missing`, 2.1.296 — lane record-oracle-2-1-296): the files an inbound user
    // message's file_attachments named that the CLI could not fetch, each with a short reason code (download / too_large / not_found /
    // write / no_token / not_finished / count_cap — "read an unknown one as 'did not arrive'"). ONE plain dim line in OUR words (`say`);
    // the codes ride `params` for the hover. VibeSpace sends no file_attachments today: this is the remote bridge's record.
    if (raw.subtype === 'file_attachments_missing') {
      const missing = Array.isArray(raw.missing) ? raw.missing : [];
      if (!missing.length) return;
      const sent = Number.isFinite(raw.sent_count) ? raw.sent_count : (Number.isFinite(raw.sentCount) ? raw.sentCount : null);
      const codes = [...new Set(missing.map((m) => String((m && m.reason) || '').slice(0, 40)).filter(Boolean))].slice(0, 8);
      const text = `${missing.length} of ${sent ?? '?'} attached files did not reach Claude${codes.length ? ' (' + codes.join(', ') + ')' : ''}`;
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text, level: 'notice', say: 'attachments-missing', params: { missing: missing.length, sent, codes } }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    if (raw.subtype === 'informational' && typeof raw.content === 'string' && raw.content.trim()) {
      if (this._tornTold(raw)) return;
      const text = raw.content.slice(0, 4000);
      const stop = safetyStopOf(text);
      if (stop && stop.kind === 'notice') { this._safetyStopCard({ notice: text, model: stop.model, noticeRow: stop.row.id }, emit); return; }
      const level = ['info', 'notice', 'suggestion', 'warning'].includes(raw.level) ? raw.level : 'notice', lost = MessageWindow.lostSays(raw.webui_says);
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text, level }] });
      if (lost) Object.assign(msg.content[0], { say: 'lost-line', params: lost });   // the wrapper's own, of a message it lost: the page words it
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // THE TUI USER'S SLASH COMMAND (`system`/`local_command`, history-only; not
    // in the SDK union — the REPL's own persisted row `<command-name>/x</command-
    // name>…`): rendered through the existing command bubble (renderUserMsg's
    // notification path strips the tags). Not a model turn: turnIndex untouched.
    if (raw.subtype === 'local_command' && typeof raw.content === 'string' && raw.content.trim()) {
      const msg = this._create({ role: 'user', status: 'complete', content: [{ type: 'text', text: raw.content.slice(0, 4000) }], turnIndex: this.turnIndex });
      msg.synthetic = true; // never a "You" bubble — the classifier's forced-notification flag
      msg.originKind = 'local-command';
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // "WHAT HAPPENED WHILE YOU WERE AWAY" (`system`/`away_summary`, history-only):
    // model text → the dim Recap card, markdown through DOMPurify on the client.
    if (raw.subtype === 'away_summary' && typeof raw.content === 'string' && raw.content.trim()) {
      const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'away-summary', content: [{ type: 'text', text: raw.content.slice(0, 8000) }] });
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // TURN DURATION (`system`/`turn_duration`): the REPL's "Done in Ns" line.
    // Card-less — it rides the turn's last message as meta (the message-meta
    // popup's "Turn:" row). Both carriers: stream snake_case, transcript camel.
    // A success `result` creates no message of its own, so "the preceding
    // result message" is the last message of the turn just ended.
    if (raw.subtype === 'turn_duration') {
      const n = (a, b) => (Number.isFinite(a) ? a : (Number.isFinite(b) ? b : null));
      const turn = {
        durationMs: n(raw.duration_ms, raw.durationMs), messageCount: n(raw.message_count, raw.messageCount),
        budgetTokens: n(raw.budget_tokens, raw.budgetTokens), budgetLimit: n(raw.budget_limit, raw.budgetLimit), budgetNudges: n(raw.budget_nudges, raw.budgetNudges),
        pendingAgents: n(raw.pending_background_agent_count, raw.pendingBackgroundAgentCount), pendingWorkflows: n(raw.pending_workflow_count, raw.pendingWorkflowCount),
      };
      if (turn.durationMs == null && turn.messageCount == null) return;
      for (let i = this.messages.length - 1; i >= 0; i--) {
        const m = this.messages[i];
        if (this._afloat.includes(m)) continue; // lane midturn-order: an afloat message is below the turn, never its start
        if (m.content?.[0]?.stopLate?.own) continue; // B-28b1: the Stop's own late row is no part of the turn (the mark rides the record)
        if (m.content?.[0]?.stopHeld?.own) continue; // B-fcd6: nor is the hold's own row
        if (m.content?.[0]?.heldCut) continue; // …nor the one of a team's hold
        if (m.role === 'user' && !m.synthetic) break; // the turn began here: nothing of ours precedes it
        if (m.role === 'assistant' || m.role === 'tool' || (m.role === 'system' && m.status !== 'complete')) {
          m.meta = { ...(m.meta || {}), turn };
          if (emit) this._emit({ op: 'edit', id: m.id, fields: { meta: m.meta } });
          break;
        }
      }
      return;
    }
    // THE FULL LIVE SET OF BACKGROUND TASKS (`system`/`background_tasks_changed`,
    // binary: "The full set of live background tasks, emitted whenever
    // membership changes"). A LEVEL signal over BACKGROUND tasks only: a
    // BACKGROUNDED task card still running whose id is NOT in the set is
    // finished even if its notification was lost (the 2.368.15 forever-running
    // class), and the status bar gets the count. Two rules the r3 verifier
    // reproduced on the production buffers (2026-09-21): ① task_started fires for
    // FOREGROUND calls too (86 of 107 were local_bash is_backgrounded:false) and
    // the set never names them — closing those read a running Bash card as
    // done; ② the CLI drops membership ~2 records BEFORE the outcome record
    // (task_updated{failed} / task_notification), so this close is a SOFT one —
    // `finished` with `closedBy:'level'` (outcome not reported) — that the real
    // outcome may still overwrite; a hard `completed` here pre-empted every
    // observed task_updated{failed}.
    if (raw.subtype === 'background_tasks_changed' && Array.isArray(raw.tasks)) {
      const set = raw.tasks.filter((t) => t && typeof t === 'object' && t.task_id != null)
        .map((t) => ({ id: String(t.task_id).slice(0, 64), type: normalizeTaskType(typeof t.task_type === 'string' ? t.task_type.slice(0, 32) : null), description: typeof t.description === 'string' ? t.description.slice(0, 200) : '' , ...(() => { const m = this._taskMsgFor(null, t.task_id); const ti = m && m.taskInfo; const rid = ti && (ti.runId || (/^wf_/.test(String(ti.id)) ? ti.id : null)); return rid ? { runId: String(rid), summary: ti.summary || null } : {}; })() }))
        .slice(0, 100);
      // each entry also carries the wf_ run id the CARD learned from the launch ack (2.369.147:
      // the status bar hands a Workflow to the ⛭ chip — the EXISTING workflow display — not to
      // the generic background-task rows; owner: "没办法和已有的工作流展示方案接起来吗")
      const listed = !raw.webui_jump || !!this._bgTasks;   // the wrapper's own empty list, at a jump's kill: a program that never listed any is still one that lists none
      if (listed) this._bgTasks = set;
      // THE SET NAMES A CARD, NOT A KEY (lane Q verify, 2026-09-26): a Workflow
      // card holds TWO keys in taskMsgByTaskId — the CLI's short task id (from
      // task_started) and the wf_ run id its launch ack registered (2.369.122) —
      // and the set names only the short one. Judged per KEY, the run-id key was
      // "not named" and closed the very card the short key had just kept open:
      // every level set soft-closed a running Workflow (the 2.369.147 已完成
      // symptom) and /api/workflow stopped counting its tree. A card is named
      // when ANY of its keys is.
      const named = new Set();
      for (const t of set) { const msgId = this.taskMsgByTaskId.get(t.id); if (msgId) named.add(msgId); }
      for (const msgId of new Set(this.taskMsgByTaskId.values())) {
        const m = this.messageIndex.get(msgId);
        if (!m?.taskInfo) continue;
        if (named.has(msgId)) {
          // THE SET NAMES IT AGAIN ⇒ THE SOFT CLOSE WAS A TRANSIENT DROP (2.369.147,
          // owner: a running Workflow card said 已完成 while the same run sat in the
          // popup as an unclickable "reported by the harness" row): the CLI omits a
          // member for a record or two around its own phase changes; a level close
          // is a GUESS, and the set is stronger evidence than the guess — reopen.
          if (m.taskInfo.status === 'finished' && m.taskInfo.closedBy === 'level') {
            m.taskInfo.status = 'running'; delete m.taskInfo.closedBy; delete m.taskInfo.endedAt; // lane touch-chip-cause r4: it runs again — no end seen
            if (emit) this._emit({ op: 'edit', id: m.id, fields: { taskInfo: m.taskInfo } });
          }
        } else if (m.taskInfo.status === 'running' && m.taskInfo.backgrounded === true && (!m.taskInfo.waits || raw.webui_jump)) {   // B-939e: the set need not name a helper that waits for its own
          this._taskEnded(m, 'finished', 'level', emit);
        }
      }
      if (emit && listed) this._emit({ op: 'meta', subtype: 'background-tasks', data: { tasks: set } });
      return;
    }
    // A TASK PATCH (`system`/`task_updated` {task_id, patch:{status, end_time}}):
    // closes a failed/stopped task the moment the CLI says so, without waiting
    // for a task_notification that may never come. It OVERRIDES a level close
    // (`closedBy:'level'` is a guess; this is the harness's own verdict).
    if (raw.subtype === 'task_updated' && raw.task_id != null && raw.patch && typeof raw.patch === 'object') {
      const st = typeof raw.patch.status === 'string' ? raw.patch.status.slice(0, 24) : null;
      const m = this._taskMsgFor(null, raw.task_id);
      const ends = st && (m?.taskInfo?.waits ? st === 'killed' : st !== 'running' && st !== 'pending');   // B-939e: of these words only killed ends a wait
      if (st === 'killed') this._told(m);
      if (m?.taskInfo && ends && (m.taskInfo.status === 'running' || m.taskInfo.closedBy === 'level')) this._taskEnded(m, st, 'task_updated', emit);
      if (!m && st) this._endHeldAsks(raw.task_id, null, st, emit);   // B-54e3 unit 6
      return;
    }
    // A CODE CHANGE WENT OUT FOR REVIEW (`system`/`code_change_published`,
    // binary: "URL unverified — do not route authenticated calls to it").
    if (raw.subtype === 'code_change_published') { this._processCodeChange(raw, emit); return; }

    // BREADCRUMB for CLI evolution (2.227.5, the model_refusal_fallback
    // lesson): an unhandled system subtype is DROPPED here — that is how a
    // new upstream record type becomes an invisible product gap (39 silent
    // model switches before a user noticed). Name-only telemetry, deduped per
    // process, so the NEXT new subtype shows up in Diagnostics instead of
    // waiting for a report. Add the handler, then it stops firing.
    // B-9ff2 step 3 (the coordinator's law r172, 2026-11-20): AN UNKNOWN RECORD IS NEVER DROPPED WITHOUT A TRACE. A subtype on neither
    // list that carries a call id (tool_use_id) used to skip all three — the breadcrumb, the record-kinds count, the card — and then
    // fall through the task path below, which matches only task_*: dropped. 2.1.328's late_allow_not_run (request_id, tool_use_id,
    // reason) was one, unlisted. Now it is the fall-back card by its own rule, with its record-kinds count; and EVERY subtype off the
    // handled list is COUNTED by the breadcrumb, a call id or not — a declared card-less one (permission_check_status) as the card-less
    // ones without a call id always were. (late_allow_not_run itself is HANDLED since B-9ff2's remainder: the late-Allow card, and a
    // not-run record that finds no card leaves its own trace — _processLateAllowNotRun.)
    if (raw.subtype && !HANDLED_SYSTEM_SUBTYPES.has(raw.subtype)) {
      const unknown = !KNOWN_IGNORED_SYSTEM_SUBTYPES.has(raw.subtype);
      if (!MessageManager._seenUnknownSubtypes.has(raw.subtype)) {
        MessageManager._seenUnknownSubtypes.add(raw.subtype);
        try { global.__vsEvent?.('cli-unknown-system-subtype', String(raw.subtype).slice(0, 60)); } catch {}
      }
      if (unknown) this._noteUnknownRecord('system', raw.subtype, raw, emit); // 2.369.119: a card, not a breadcrumb
    }
    if (emit && isBoundary(raw)) {   // live alone: a load says it at its end (src/normalizers.js rebuildHistory)
      // A PERSON's OWN /compact is the newest message the program has read, and it writes that one BEHIND the boundary: a load holds it, and so does this (主开发 r18625)
      const held = carriedOver(raw, this.messages), own = held && (raw.compact_metadata || raw.compactMetadata || {}).trigger === 'manual' ? lastSeenIdOf(this.messages.filter((m) => !this._afloat.includes(m))) : null;
      if (own) held.add(own);
      this.compactAway({ border: raw.uuid || null, held }, true);
    }
    // A LATE ALLOW THAT DID NOT RUN (2.1.328, B-9ff2's remainder): the card the person pressed says so — after the breadcrumb, so a copy
    // that unlists the subtype still leaves its trace; before the task path, which this record's call id would otherwise enter
    if (raw.subtype === 'late_allow_not_run') { this._processLateAllowNotRun(raw, emit); return; }

    // Task lifecycle → edit existing tool message. Resolution goes through
    // the task index FIRST — pendingToolCalls only helps for task_started
    // (the tool_result hasn't arrived yet then) and is EMPTY by the time a
    // completion lands (see the constructor note).
    const own = raw.task_id != null ? this._taskMsgFor(null, raw.task_id) : null;   // B-939e: the task's own card
    if (own && !raw.tool_use_id && own.toolCallId) raw = { ...raw, tool_use_id: own.toolCallId };   // its next word may name the task alone
    if (raw.tool_use_id) {
      const existing = this._taskMsgFor(raw.tool_use_id, raw.task_id);
      if (!existing) { if (raw.subtype === 'task_notification' && !helperWaits(raw)) this._endHeldAsks(raw.task_id, raw.tool_use_id, TERMINAL_TASK_STATUS.has(raw.status) ? raw.status : 'completed', emit); return; }   // B-54e3 unit 6: a helper with no card here

      if (raw.subtype === 'task_started') {
        // `backgrounded` = the CLI's own is_backgrounded flag (a FOREGROUND call —
        // is_backgrounded:false, e.g. a plain Bash — gets task_started too but is
        // never a member of background_tasks_changed, so only a backgrounded
        // task may be closed by that level set; the launch-ack synthesis below
        // sets it as well, because the ack text itself says "in background")
        // MERGE, never replace (2.369.147 r3, owner: the View Workflow window said "valid runId
        // required"): on a rebuild the launch ACK (transcript) lands BEFORE the replayed
        // task_started (session-meta taskRecords), and this line used to overwrite the ack's
        // synthesis — the wf_ run id, the summary line, the type — with the CLI's short id,
        // so a Workflow card lost its run id and its name. Keep the prior fields; a prior id
        // that IS a run id moves to runId; the ack's type wins (2.369.139).
        const prior = existing.taskInfo && typeof existing.taskInfo === 'object' ? existing.taskInfo : null;
        const next = { ...(prior || {}), id: raw.task_id, type: (prior && prior.type) || normalizeTaskType(raw.task_type), description: raw.description || (prior && prior.description) || '', status: 'running', backgrounded: raw.is_backgrounded === true || !!(prior && prior.backgrounded === true) };
        const over = this._overSince(existing, raw);   // B-3e92: a kept start played over a history that tells more
        if (prior && prior.id != null && /^wf_/.test(String(prior.id)) && String(prior.id) !== String(raw.task_id) && !next.runId) next.runId = String(prior.id);
        if (over) next.status = prior ? prior.status : 'completed';
        else { delete next.closedBy; delete next.waits; delete next.endedAt; } // lane touch-chip-cause r4: it runs — no end seen
        if (own && own !== existing && this._replayAt == null) { this._told(own); if (own.taskInfo?.status === 'running') this._taskEnded(own, 'completed', 'notification', emit); }   // B-939e: it goes on under another call's card
        // the task's own record says it is alive — WHEN (lane Q verify, 2026-09-26)
        { const at = this._taskRecordAt(emit); if (at) next.aliveAt = at; }
        existing.taskInfo = next; this._told(existing);
        this.taskMsgByToolUse.set(raw.tool_use_id, existing.id);
        // …a kept start that finds its card over leaves the task to the other card that has it: the run that goes on there may ask (row B-3e92)
        if (raw.task_id != null && !(over && own && own !== existing)) { this.taskMsgByTaskId.set(String(raw.task_id), existing.id); this._adoptHelperOrphans(String(raw.task_id), emit, raw.tool_use_id); } // lane S1: a helper's ask held for this id lands on its card
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } });
      } else if (raw.subtype === 'task_progress') {
        if (existing.taskInfo) {
          // progress IS liveness: a card the level set closed softly is running (2.369.147)
          if (existing.taskInfo.status === 'finished' && existing.taskInfo.closedBy === 'level' && this._replayAt == null) { existing.taskInfo.status = 'running'; delete existing.taskInfo.closedBy; delete existing.taskInfo.endedAt; }
          // …and WHEN it was alive (lane Q verify, 2026-09-26): /api/workflow counts
          // the tree as proof of life only while this is fresh (src/workflow-disk.js
          // treeAlive) — a replayed record keeps its own arrival time, so a run that
          // stalled days ago is not "running" again after every restart
          { const at = this._taskRecordAt(emit); if (at) existing.taskInfo.aliveAt = at; }
          // the task keeps the NAME it started with: a progress record's description is the CLI's own English activity line
          // («Running …» — lane ui-language, the walk's chat-cards-8: the status chip showed it in a Chinese interface)
          if (raw.description && !existing.taskInfo.description) existing.taskInfo.description = raw.description;
          if (raw.last_tool_name) existing.taskInfo.lastTool = raw.last_tool_name;
          // `summary` = the run's meta.description (a Workflow) — the NAME the
          // chips show when the launch ack carried none (2.369.136).
          if (typeof raw.summary === 'string' && raw.summary.trim() && !existing.taskInfo.summary) existing.taskInfo.summary = raw.summary.trim().slice(0, 160);
          // LIVE DETAIL (2.369.118): the record also carries `usage` and — for a
          // Workflow — the `workflow_progress` tree (phases + agents with label /
          // state / lastToolName). The tree is INTERMITTENT (heartbeats omit it),
          // so it is latest-value FIELD-WISE: a payload without it keeps the tree
          // already held. Live stream only — the transcript never carries
          // task_progress, so the chips are a live-session affordance and the
          // post-hoc View Workflow window stays the history surface.
          if (raw.usage && typeof raw.usage === 'object') existing.taskInfo.usage = { totalTokens: raw.usage.total_tokens ?? null, toolUses: raw.usage.tool_uses ?? null, durationMs: raw.usage.duration_ms ?? null };
          const wf = normalizeWorkflowProgress(raw.workflow_progress);
          if (wf) existing.taskInfo.workflow = wf;
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } });
        }
      } else if (raw.subtype === 'task_notification') {
        for (const m of helperWaits(raw) ? [existing] : this._endedCards(existing, own)) {
          if (!m || !m.taskInfo || this._toldLater(m)) continue;
          this._told(m);
          // the record's own status when it is a declared terminal value (failed /
          // stopped / killed); anything else closes as completed, as before. This
          // is the real outcome — it overwrites a level-set guess (`finished`).
          if (helperWaits(raw)) this._taskWaits(m, emit);
          else this._taskEnded(m, typeof raw.status === 'string' && TERMINAL_TASK_STATUS.has(raw.status) ? raw.status : 'completed', 'notification', emit);
        }
      }
    }
  }

  /** THE SAFETY STOP CARD (lane classifier-stop-card): ONE card per stop,
   *  whichever of the CLI's two records lands first — the notice (names the
   *  model) or the nudge (the model-only text). The other half MERGES into the
   *  open card of the same turn (an edit op); a half the open card already
   *  holds is the next stop, a card of its own. */
  _safetyStopCard(half, emit) {
    const open = this._openSafetyStop && this._openSafetyStop.turn === this.turnIndex ? this.messageIndex.get(this._openSafetyStop.id) : null;
    const b = open && open.content && open.content[0];
    if (b && (half.notice ? !b.notice : !b.nudge)) {
      Object.assign(b, half);
      this._openSafetyStop = null;
      this._noteFold?.(open);   // E4 (主开发 r9612): a pass keeps this line for the page that draws the card
      if (emit) this._emit({ op: 'edit', id: open.id, fields: { content: open.content } });
      return;
    }
    // 主开发 r9555 / r9612: an open stop whose card is NOT HELD here (a page restored from a checkpoint below the card): the other half is drawn by the page that holds the card (it takes this record:
    // history-pass rangeIn, pass.folds) — here nothing, so the seam neither loses the words nor draws them twice
    const sd = this._openSafetyStop;
    if (!open && sd && (sd.half === 'notice' || sd.half === 'nudge') && sd.turn === this.turnIndex && sd.half !== (half.notice ? 'notice' : 'nudge')) { this._openSafetyStop = null; return; }
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'safety-stop', content: [{ type: 'safety_stop', notice: null, model: null, noticeRow: null, nudge: null, nudgeRow: null, ...half }] });
    this._openSafetyStop = { id: msg.id, turn: this.turnIndex, half: half.notice ? 'notice' : 'nudge' };   // the half its card holds (r9612)
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** ONE small card per published change ("PR #608 pushed"), the link ESCAPED
   *  by the renderer and never auto-opened. Unified across both carriers: the
   *  live `code_change_published` record and the transcript's `pr-link` row
   *  name the same fact, so the SAME url in one session is ONE card — a later
   *  record with a new action (merged / closed) edits it in place. The server
   *  consumer owns the session meta (`prLinks[]` → the card chip). */
  _processCodeChange(raw, emit) {
    const url = typeof raw.url === 'string' && /^https?:\/\//i.test(raw.url) ? raw.url.slice(0, 500) : null;
    const identifier = raw.identifier != null && String(raw.identifier).trim() ? String(raw.identifier).slice(0, 40) : null;
    if (!url && !identifier) return;
    const block = {
      type: 'code_change', provider: typeof raw.provider === 'string' ? raw.provider.slice(0, 32) : null, url, repo: typeof raw.repo === 'string' ? raw.repo.slice(0, 200) : null,
      identifier, action: typeof raw.action === 'string' ? raw.action.slice(0, 32) : null, branch: typeof raw.branch === 'string' ? raw.branch.slice(0, 200) : null,
    };
    // dedupe key: the url, else repo#identifier (provider#identifier as a last resort); a row with
    // neither url nor repo is never deduped — '#42' from two unknown repos is two facts, not one
    const key = url || (block.repo || block.provider ? (block.repo || block.provider) + '#' + identifier : null);
    const cards = this._codeChangeCards || (this._codeChangeCards = new Map());
    const prev = key ? cards.get(key) : null;
    if (prev) {
      const m = this.messageIndex.get(prev);
      if (m) {
        const b = m.content[0];
        let changed = false;
        for (const k of ['action', 'branch', 'provider', 'repo', 'identifier', 'url']) if (block[k] && block[k] !== b[k]) { b[k] = block[k]; changed = true; }
        if (changed && emit) this._emit({ op: 'edit', id: m.id, fields: { content: m.content } });
      }
      return;
    }
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'code-change-published', content: [block] });
    if (key) cards.set(key, msg.id);
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** The harness's LAST published set of live background tasks (the level signal) — what the
   *  attach payload hands a window that opens mid-run. null = never published. */
  backgroundTasks() { return Array.isArray(this._bgTasks) ? this._bgTasks : null; }

  /** THE LIST A PAGE IS HANDED AS IT ATTACHES (the scan of the records, src/session-store.js `_scanTaskState`) hears neither the program's lists nor the
   *  wrapper's facts. A row it calls running whose card here is over takes the card's word, as a page that stayed did. No row is added, and none opened. */
  tasksByCards(state) {
    const over = {};
    for (const [call, t] of Object.entries((state && state.tasks) || {})) {
      const m = t && t.status === 'running' ? this._taskMsgFor(call, null) : null, ti = m && m.taskInfo;
      if (ti && ti.status !== 'running') { over[call] = { ...t, status: ti.status }; delete over[call].waits; }
    }
    return Object.keys(over).length ? { ...state, tasks: { ...state.tasks, ...over } } : state;
  }

  /** THE command-list op — one shape for the init frame and for every
   *  mid-session push, mirrored by the ACP normalizer's
   *  `available_commands_update` so the client has ONE path (the design's
   *  "no local/remote twin"). `terminal` is the terminal-BOUND subset the
   *  composer must hide; an empty array means "the CLI named none", which is
   *  as true an answer as a populated one. */
  _emitSlashCommands(commands, terminal) {
    const names = strList(commands, 200);
    if (!names) return;
    this._emit({ op: 'meta', subtype: 'slash-commands', data: { commands: names, terminal: strList(terminal, 100) || [] } });
  }

  /** lane touch-chip-cause r4: THE ONE END WRITER of a task card — every close road the CLI has (the background set's level
   *  close, `task_updated`, `task_notification`, the transcript's <task-notification>, a re-launch) closes through here: its
   *  status, who closed it, and the instant its end was SEEN (`endedAt` — the live record's arrival, a replayed record's
   *  own arrival, a converted transcript record's stamp; unknown ⇒ none). The first end seen stands; a reopen clears it.
   *  The channel binder reads it (producerOf): a background producer stops being a touch's candidate there. */
  _taskEnded(m, status, closedBy, emit) {
    const ti = m.taskInfo;
    ti.status = status;
    delete ti.waits;
    if (closedBy) ti.closedBy = closedBy;
    if (!(Number(ti.endedAt) > 0)) {
      const at = this._replayAt != null ? this._replayAt : (this._heardNow(emit) || this._noTime ? Date.now() : this._currentTs);   // (an end the ring tells has no time: what stood before it is too early, and a touch made since would find its producer ended)
      if (Number(at) > 0) ti.endedAt = Number(at);
    }
    if (emit) this._emit({ op: 'edit', id: m.id, fields: { taskInfo: ti } });
  }

  /** A HELPER WAITS FOR ITS OWN HELPERS (row B-939e): its card stays open, and says so — also over an end written a moment before by the
   *  level set or a `task_updated`. The record's summary is not its result, and is not kept. */
  _taskWaits(m, emit) {
    const ti = m.taskInfo;
    ti.status = 'running'; ti.waits = true;
    delete ti.closedBy; delete ti.endedAt;
    if (emit) this._emit({ op: 'edit', id: m.id, fields: { taskInfo: ti } });
  }
  /** THE HISTORY'S WORD STANDS (rows B-3e92, B-939e). A restart plays the kept records behind the history (`replay`), and the hub can have been
   *  down: what the history tells of a task after the kept record was read is never taken back by it; the kept one adds what the card lacks.
   *  So a card notes when the history last told of its task: a start, an end or a stop in the output ring is the stream's own newest (Infinity), and so
   *  is a later launch that took its task over; the message that tells an end has its stamp. A kept record heard AFTER that ring was read is newer than
   *  any word of it (`since`, replay): the mark goes. */
  _told(m, at = Infinity) { const ti = m && m.taskInfo; if (ti && this._replayAt == null) ti[TOLD] = Math.max(ti[TOLD] || 0, Number(at) || 0); }
  _toldLater(m) { return this._replayAt != null && m.taskInfo[TOLD] > this._replayAt; }
  /** …and does a kept START find its task over, or told later? A `task_updated` stands in the ring alone. So does the level set, but its close is a
   *  GUESS (2.369.147), and gives way where the last list names this very task (`_listed`): the card had not the id the list says, for its launch answer
   *  did not say it (`launchTaskId` reads the program's words) and its start is gone from the ring. A call in the foreground is over with its result. */
  _overSince(m, start) {
    if (this._replayAt == null) return false;
    const ti = m.taskInfo;
    return ti ? this._toldLater(m) || (ti.closedBy === 'level' && !this._listed(start.task_id)) || ti.closedBy === 'task_updated' : start.is_backgrounded === false && m.content?.[0]?.type === 'tool_result';
  }
  /** Does the program's last list name this task? */
  _listed(id) { return (this._bgTasks || []).some((t) => t.id === String(id)); }
  /** WHOSE CARDS DOES AN END CLOSE: the one of the call it names; and the task's own, where that one waits (any end of the task ends its wait) or where
   *  the call named has no task of its own. The end of a helper's EARLIER run, told late by its old call, is no end of the run that goes on under
   *  another: a question that helper asks would leave the list with it. */
  _endedCards(named, own) { return own && own !== named && (!named || !named.taskInfo || (own.taskInfo && own.taskInfo.waits)) ? [named, own] : [named]; }
  /** WHERE THE RING SAYS NOTHING OF A TASK, THE WRAPPER'S FACTS ARE THE LAST WORD ON ITS WAIT (row B-939e; src/conversation-facts.js
   *  `bgStarted[].waits`): it heard every line in its order and was never down. A rebuild asks them behind the history and the kept records, so
   *  no wait is lost to a ring that rolled past the mark, and none stands that ended out of the hub's hearing. They say `killed` of every task a
   *  jump's kill ended, whether it ever waited or not: past the list that says so in the ring, a dev server would be drawn as running for good. (Of a
   *  task that ended before the kill and never waited they kept no word, and say `killed` too: it counts only where nothing told that end. An older
   *  wrapper keeps neither.) A message that tells an end takes no wait from them: the record of that end went through the wrapper too, so a
   *  wait they still hold began behind it. */
  settleWaits(tasks) {
    for (const t of tasks || []) {
      const m = t.waits ? this._taskMsgFor(null, t.id) : null, ti = m && m.taskInfo;
      if (!ti || ti[TOLD] === Infinity) continue;
      if (t.waits === true) this._taskWaits(m, false);
      else if (t.waits === 'running') delete ti.waits;
      else if (ti.status === 'running' || ti.closedBy === 'level') this._taskEnded(m, TERMINAL_TASK_STATUS.has(t.waits) ? t.waits : 'completed', 'notification', false);
    }
  }
  /** THE CONVERSATION STOPPED: a helper that still waits comes back no more, and no word on it will come. */
  _endHelperWaits(emit) {
    for (const id of new Set(this.taskMsgByTaskId.values())) {
      const m = this.messageIndex.get(id);
      if (m && m.taskInfo && m.taskInfo.waits) this._taskEnded(m, 'finished', 'conversation-end', emit);
    }
  }

  /** Close the task a <task-notification> payload names (status + summary) — a
   *  notice with no status is news of a task that goes on (noticeOf): it ends
   *  nothing, and tells nothing a restart would hold against the kept start.
   *  ONE closer for every transport the notification rides: the idle-wake
   *  user record, the mid-turn queued_command attachment, and the
   *  queue-operation records (2.368.31, owner "又开始出现大量已经完成的任务
   *  显示成在进行了": a BUSY agent's completions are persisted ONLY as
   *  queue-operation + attachment records — never as the idle user record
   *  the 2.233.0 closer read, so most tasks never closed after a rebuild). */
  _closeTaskFromNotification(contentStr, emit) {
    const { task, call, status, summary } = noticeOf(contentStr);
    if (!status) return;
    // Lookup via the task index — NOT pendingToolCalls, whose entry the
    // background task's own tool_result deleted minutes before this
    // notification arrived (2.368.15: the reason every conversation
    // accumulated forever-'running' cards despite the 2.233.0 closer).
    const taskMsg = this._taskMsgFor(call || null, task || null);
    if (!taskMsg) this._endHeldAsks(task || null, call || null, status, emit);   // B-54e3 unit 6
    for (const m of this._endedCards(taskMsg, task ? this._taskMsgFor(null, task) : null)) {
      this._told(m, this._noTime ? Date.now() : this._currentTs);
      // a level-set close (`finished`, closedBy 'level') is a guess the real outcome overwrites
      if (!m?.taskInfo || (m.taskInfo.status !== 'running' && m.taskInfo.closedBy !== 'level')) continue;
      if (summary) m.taskInfo.summary = summary.slice(0, 200);
      this._taskEnded(m, status, 'notification', emit);
    }
  }

  /** Find the tool message a task-lifecycle signal refers to: task index →
   *  pendingToolCalls (pre-result window) → task-id fallback. */
  /** The live taskInfo of a background task/workflow by its task id (a Workflow's runId) —
   *  what /api/workflow merges over the disk skeleton so the View Workflow window says
   *  what the chat card says (2.369.119). null when this normalizer holds no such task. */
  taskInfoById(taskId) {
    const msgId = taskId != null && this.taskMsgByTaskId.get(String(taskId));
    const m = msgId ? this.messageIndex.get(msgId) : null;
    return m && m.taskInfo ? m.taskInfo : null;
  }

  _taskMsgFor(toolUseId, taskId) {
    const viaTask = toolUseId && this.taskMsgByToolUse.get(toolUseId);
    if (viaTask) return this.messageIndex.get(viaTask) || null;
    const pending = toolUseId && this.pendingToolCalls.get(toolUseId);
    if (pending) return this.messageIndex.get(pending.msgId) || null;
    const viaId = taskId != null && this.taskMsgByTaskId.get(String(taskId));
    if (viaId) return this.messageIndex.get(viaId) || null;
    // THE CARD BY ITS OWN ID (lane S1): a tool card's id is minted from its call id
    // (`<session>:t:<tool_use_id>`), so a task record naming the call finds the card
    // even when no index holds it — the restart's task REPLAY after a background
    // helper's launch ack completed the call (the ack's text blocks are an array in
    // real records, so the ack synthesis never indexed an Agent card; measured on
    // 2.1.281 and in this instance's own transcripts) found nothing, and the card
    // never learned its helper — nor its helper's pending ask.
    const byId = toolUseId ? this.messageIndex.get(`${this.sessionId}:t:${toolUseId}`) : null;
    return byId && byId.role === 'tool' ? byId : null;
  }

  _processAttachment(raw, emit) {
    const a = raw.attachment;
    if (!a) return;
    // Mid-turn user messages ("sent while you were working") are recorded in
    // the JSONL ONLY as queued_command attachments — never as user records.
    // Dropping them (pre-2.88.0) ERASED the user's own words from any history
    // rebuilt from the JSONL (restart re-normalization, resume under another
    // account, view-only) — a real 211-records-in-one-session data-visibility
    // loss. Render as a normal user message; dedup against the live-send echo
    // (same text sent via chat-input lands in the buffer too).
    if (a.type === 'queued_command') {
      // prompt is an ARRAY of blocks for the user's own mid-turn messages,
      // but a plain STRING for mid-turn PEER deliveries (2.351.2 forensics:
      // a queued cross-session message is JSONL-only — attachment/
      // queued_command with origin:{kind:'peer'} and a string prompt; the
      // array-only filter made every one of them invisible)
      const q = queuedRecordOf(raw), { blocks, text } = q;   // whose it is: the one judge of these records
      // a wrapper's copy of the same mid-turn frame drew it (acceptance r4): this attachment is its record by WITNESS — its
      // source_uuid is the uuid the wrapper stamped on the frame — and its blocks (the image too) are what is drawn
      const fullBlocks = typeof a.prompt === 'string' ? blocks : (Array.isArray(a.prompt) ? a.prompt : []).map((b) => (b && b.type === 'text' && typeof b.text === 'string' ? { type: 'text', text: b.text } : (b && b.type === 'image' ? { type: 'image', mediaType: b.source?.media_type || 'image/png', data: b.source?.data || '' } : null))).filter(Boolean);
      if (a.source_uuid && this._claimWebuiCopy(fullBlocks, a.source_uuid, emit)) return;
      if (!text.trim()) return;
      // Mid-turn task completion (2.368.31): the notification rides THIS
      // attachment when the agent was busy — close the task and render the
      // notification card (provenance law: never a "You" bubble of XML).
      if (q.stamps.originKind === 'task-notification') {
        this._closeTaskFromNotification(text, emit);
        this.turnIndex++;
        const nmsg = this._create({ role: 'user', status: 'complete', content: blocks, turnIndex: this.turnIndex });
        nmsg.originKind = 'task-notification';
        nmsg.midTurn = true; // lane touch-chip-cause r2: it entered a RUNNING turn (codex's mark — the channel binder's turn model never starts a turn here)
        if (emit) this._emit({ op: 'create', message: nmsg });
        return;
      }
      this._enteredTurn(text, emit); // lane touch-chip-cause r3: the bubble the dedup below returns on entered a running turn — the mark rides it first
      for (const m of this._recentCards(12)) {
        // (a wrapper's copy of the same mid-turn frame drew it: this attachment is its record — the copy is claimed)
        if (m.role === 'user' && (m[PEER_RECORDED] || (m.content || []).map((b) => b.text || '').join('')) === text) return;
      }
      if (a.origin?.kind === 'peer' && a.origin.msg_id && this._peerMsgIds.has(a.origin.msg_id)) return; // already rendered (msg_id is authoritative)
      const po = q.peer && q.peer.po;
      if (po && po.handOver && this._handOvers && this._handOvers.has(po.handOver)) return;   // row B-74e3: the group messages of a press, whose own cards stand here as they came
      for (const one of po && po.reports && po.reports.length > 1 ? po.reports.map((report) => ({ ...po, report })) : [po]) {   // (a press may hand over the messages of several groups: a card each, as they stood live)
        this.turnIndex++;
        const msg = this._create({ role: 'user', status: 'complete', content: blocks, turnIndex: this.turnIndex });
        msg.midTurn = true; // lane touch-chip-cause r2: a message that entered a RUNNING turn (a steer, a mid-turn peer message) — no new turn's note follows it; codex's mark
        // same provenance law as the idle-wake user record — render the
        // peer card, never a "You" bubble of someone else's words
        Object.assign(msg, q.stamps);
        if (one) { applyPeerOrigin(msg, one, text); this._notePeerMsgId(a.origin?.msg_id); }
        if (emit) this._emit({ op: 'create', message: msg });
      }
      return;
    }
    if (a.type === 'goal_status') {
      // one said above the list's first record that stands in it (a stretch written twice, src/read-once.js) is older than any said in it: it never takes that one's place (row B-72d1)
      const above = !!(this._listFacts?.above?.has(this._currentUuid));
      if (above && this._goalState && !this._goalState.above) return;
      this._goalState = { condition: a.condition || '', met: !!a.met, sentinel: !!a.sentinel, ...(above ? { above } : {}) };
      if (emit) this._emit({ op: 'meta', subtype: 'goal_status', data: this._goalState });
      return;
    }
    // The CANONICAL carrier of injected context is its OWN attachment type —
    // {type:'hook_additional_context', content:[strings]} (no hookName). This
    // was the missing piece behind "hook注入的context看不到" (user report).
    if (a.type === 'hook_additional_context') {
      const text = (Array.isArray(a.content) ? a.content : [a.content]).filter((x) => typeof x === 'string').join('\n').trim();
      if (!text) return;
      const prior = this._lastHookCard;
      if (prior && prior.outHead && text.slice(0, 200) === prior.outHead && Math.abs(this._currentTs - prior.ts) < 5000) { if (prior.msgId != null) this._noteFold?.(this.messageIndex.get(prior.msgId)); return; } // same payload already shown via the hook's stdout card
      const tag = (text.match(/^<([\w-]+)/) || [])[1] || null;
      const msg = this._create({
        role: 'system', status: 'complete',
        content: [{ type: 'system_info', text: `✓ Hook context${tag ? `: ${tag}` : ''}`, hookData: { name: tag || 'injected context', event: null, outcome: 'context', exitCode: null, output: text } }],
      });
      this._lastHookCard = { name: tag || 'injected context', ts: this._currentTs, msgId: msg.id, outHead: text.slice(0, 200) };
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // Hook attachments (JSONL-only) carry the FULL per-hook record — name,
    // event, stdout (incl. any injected additionalContext). Without this,
    // history replay showed only the bare "N hooks ran" summary (user report).
    if (a.type === 'hook_success' || a.type === 'hook_failure' || a.type === 'hook_error' || a.type === 'hook_system_message') {
      const isSys = a.type === 'hook_system_message';
      const name = a.hookName || a.hookEvent || 'hook';
      const ok = a.type === 'hook_success' || isSys;
      // stderr counts only for FAILED hooks — successful plugins routinely spew
      // warnings there (Node ExperimentalWarning etc.), which is noise. content
      // can be a LIST of strings (harness content blocks) — flatten it.
      const contentStr = Array.isArray(a.content) ? a.content.filter((x) => typeof x === 'string').join('\n') : a.content;
      const raw = [contentStr, a.stdout, ...(ok ? [] : [a.stderr])].filter((x) => typeof x === 'string' && x.trim()).join('\n');
      // Unwrap the machine ack: hook stdout is usually a protocol JSON like
      // {"continue":true,"suppressOutput":true} — the only human-relevant part
      // is hookSpecificOutput.additionalContext (or a block decision/reason).
      const output = hookPayloadText(raw) || (ok ? '' : raw); // full output — never truncated (expandable card + scroll cap handle size)
      // Live/replay double-render dedup — the two copies are ASYMMETRIC: the
      // stdout hook_response usually has NO output while the JSONL attachment
      // carries the FULL injected context. Skipping the newcomer blindly hid
      // every injected context (user report) — UPGRADE the existing card when
      // the newcomer knows more.
      const prior = this._lastHookCard;
      const sameContent = prior && prior.outHead && output && output.slice(0, 200) === prior.outHead;
      if (prior && (prior.name === name || sameContent) && Math.abs(this._currentTs - prior.ts) < 5000) {
        if (prior.msgId != null) this._noteFold?.(this.messageIndex.get(prior.msgId));   // E4 (主开发 r9612): the page that draws the card takes this line
        if (output && prior.msgId != null) {
          const ex = this.messageIndex.get(prior.msgId);
          const exOut = ex?.content?.[0]?.hookData?.output || '';
          if (ex && output.length > exOut.length) {
            ex.content[0].hookData.output = output;
            if (emit) this._emit({ op: 'edit', id: ex.id, fields: { content: ex.content } });
          }
        }
        return;
      }
      // Empty SUCCESSFUL hooks are pure noise (PostToolUse etc. fire per tool
      // call with no output — user report: chat flooded with blank hook cards).
      // Failures always show. Overridable via chat.hideEmptyHooks (2.80.0).
      const hideEmpty = !MessageManager.getSetting || MessageManager.getSetting('chat.hideEmptyHooks') !== false;
      if (ok && !output && hideEmpty) return;
      const msg = this._create({
        role: 'system', status: ok ? 'complete' : 'error',
        content: [{ type: 'system_info', text: `${ok ? '✓' : '✗'} Hook: ${isSys ? (name !== 'hook' ? name + ' ' : '') + 'message' : name}`, hookData: { name, event: a.hookEvent || null, outcome: a.type, exitCode: a.exitCode ?? null, output } }],
      });
      this._lastHookCard = { name, ts: this._currentTs, msgId: msg.id };
      if (emit) this._emit({ op: 'create', message: msg });
    }
  }

  // goalState / queueState / queuePublished / queueVerbsPublished =
  // MessageWindow's, over the wrapper's published queue (2.369.354): a session
  // whose wrapper predates it never publishes, so they answer [] / false / null
  // — null = "named no verb list", not "serves none".

  /** the card drawn for a record the CLI wrote of a person's message, by its uuid: the list's, or one that left it, whose row says so (src/server/history-floor.js) · null */
  _drawnFor(uuid) {
    const id = this._cliUserUuids && this._cliUserUuids.get(uuid), row = id || !this._leftRows ? null : this._leftRows.cardOfRecord(uuid);
    return id || (row && row.role === 'user' && !row.originKind ? row.id : null);
  }
  /** The CLI's own record of a frame a wrapper copy already drew (src/server/session-store.js keeps that copy through a
   *  restart) — found by its WITNESS (acceptance r4): the uuid the wrapper stamped on the frame, which the CLI keeps as
   *  its user record's `uuid` and as a queued_command attachment's `source_uuid` (measured on 2.1.312). Claimed once —
   *  never a second bubble — at ANY distance (a held frame drained after a 60-call turn is still the same message), and
   *  never by its words. What is drawn is the person's message AND what the CLI says of it (claimedContent, r5): the copy's
   *  pictures (kept by reference), a picture the copy no longer keeps taken from the record, a picture only the record has
   *  (an older build's words-only copy), and the record's own words the copy lacks — the CLI's «[Image could not be
   *  processed …]» lines are its fact of what the model got, never hidden behind the copy. Never a copy Stop put back
   *  (removed / stopped: it never ran). */
  _claimWebuiCopy(content, uuid, emit, merged, opens = false) {
    if (!uuid || !this._webuiCopies.size) return false;
    let hit = null;
    for (const [msgId, c] of this._webuiCopies) if (c.cliUuid && c.cliUuid === String(uuid)) { hit = msgId; break; }
    if (!hit) return false;
    // THE STAMP IS THE WITNESS (acceptance r7): a record under the copy's uuid IS the CLI's record of that frame, whatever
    // hand-over number the copy says — the number is written into the WRAPPER's buffer only (a copy line never rides
    // stdout), so a copy the hub restored while its frame was held still says 0 after the frame drained or was handed
    // (r6 refused that claim: the same message drawn twice after a restart-then-drain).
    // A BATCH IS CLAIMED AS A BATCH (acceptance r5): frames the CLI ran together as ONE turn are ONE user record under the
    // LAST frame's uuid, the earlier frames' blocks first. THE POOL HOLDS ONLY FRAMES THAT RAN (r8): a frame still held was
    // never consumed, so it claims nothing and is claimed by nothing, whatever its words (r7 let a copy restored while held
    // take the leading words of another frame's record; r6's hand-over number cannot say it — a rewrite of the copy line
    // never reaches the hub). WHO RAN WITH THE HIT IS SAID BY A WITNESS, NEVER BY ONE ROAD (r9) — the first that names the
    // hit's batch, in this order:
    //   1. the turn's init (`user_message_uuids`, 2.1.307 on): every stamp the turn consumed, in order;
    //   2. else the record's own `mergedSendUuids` (measured on 2.1.308 and 2.1.312: the merged record names the members
    //      before it) — the CLI's transcript, there when the init is not: the init rides stdout only, and a wrapper from
    //      before B-cd4b put it into its file up to 2 s after it was said, so a hub restart inside that window rebuilds
    //      with no init (r8 drew the batch's earlier frame twice);
    //   3. else the hand-over order (`input_handover`, every build — the only witness before 2.1.307): a frame the wrapper
    //      wrote to the CLI, in the order it was written.
    // A named witness is the whole batch: a stamped copy it does not name stays out. A copy WITHOUT a stamp (an older
    // build) joins only once handed. Every member is matched by its FULL blocks off the record's front — never a prefix.
    const rec = (content || []).map((b) => ({ ...b }));
    const parts = [];
    let off = 0;
    const u = String(uuid);
    const named = this._turnUuids && this._turnUuids.includes(u) ? this._turnUuids.slice(0, this._turnUuids.indexOf(u))
      : Array.isArray(merged) && merged.length ? merged.map(String) : null;
    const rank = (c) => (named && c.cliUuid ? named.indexOf(c.cliUuid) : (named ? named.length : 0) + c.ran);
    const pool = [...this._webuiCopies].filter(([msgId, c]) => msgId !== hit && (named && c.cliUuid ? named.includes(c.cliUuid) : c.ran > 0))
      .sort((a, b) => rank(a[1]) - rank(b[1]));
    // the record is walked from its front, each step claimed by the pooled copy whose blocks are there (copyPrefixLen: each
    // text trim-equal, a picture's place) — the stamps decide WHO is in the batch, the copy's own blocks only where it ends
    for (let step = true; step && off < rec.length;) {
      step = false;
      for (const [msgId, c] of pool) {
        if (parts.some(([m]) => m === msgId)) continue;
        const n = copyPrefixLen(this.messageIndex.get(c.id)?.content, rec, off);
        if (n && off + n < rec.length) { parts.push([msgId, rec.slice(off, off + n)]); off += n; step = true; break; }
      }
    }
    parts.push([hit, rec.slice(off)]);
    for (const [msgId, blocks] of parts) {
      const msg = this.messageIndex.get(this._webuiCopies.get(msgId).id);
      this._webuiCopies.delete(msgId);
      if (!msg) continue;
      // lane midturn-order: the CLI's record of it IS where the agent got it (taken into the turn, or its own turn's prompt) —
      // except a KEPT one: that record is the follow-up Stop interrupted, the agent reads it with the next turn
      if (msg.queueState !== 'kept') this._landFloat(msg, { opens });
      (this._cliHas || (this._cliHas = new Set())).add(msgId); if (msg.queueState === 'unconfirmed') this._stampQueueChip(msgId, null, emit);   // B-4f35: the program shows it after all
      if (msg.compacted) { msg.compacted = false; if (emit) this._emit({ op: 'edit', id: msg.id, fields: { compacted: false } }); }   // …and read it behind the compaction that judged it in doubt (row B-16b9): it holds it
      const drawn = claimedContent(msg.content || [], blocks);
      if (JSON.stringify(drawn) !== JSON.stringify(msg.content)) { msg.content = drawn; if (emit) this._emit({ op: 'edit', id: msg.id, fields: { content: msg.content } }); }
    }
    return true;
  }

  /** Stamp the queue chip on the bubble a held message belongs to; false when there is no such bubble (the acp / codex
   *  rule — the caller then draws a visible notice, so a held message is never silent). */
  _stampQueueChip(msgId, state, emit, doubt = null) {
    if (!msgId) return false;
    const id = this.userMessageIds.get(String(msgId));
    const msg = id ? this.messageIndex.get(id) : null;
    if (!msg) return false;
    // A BUBBLE THE CLI ALREADY RECORDED IS IN ITS PLACE AND STAYS THERE (line 500's follow, round w5ibyr58u): a msgId the order-free
    // rule mapped onto it (a carried copy that came AFTER the CLI's record) takes no chip and no place from a later record — that
    // 'handed' was written by a wrapper that died, and no settle will ever come. A bubble exists: nothing to stamp, nothing to say.
    if (this._cliPlaced && this._cliPlaced.has(String(msgId))) return true;
    // THE DELIVERY ORDER (lane midturn-order): the chip's state says where the bubble is drawn — afloat below everything
    // that happened while the agent has not read it, in its place once it has (src/queue-chips.js `place`)
    this._placeByChip(msg, state);
    // a frame Stop put back (or the person removed) never ran: no later record of the CLI is ITS record
    if (state === 'removed' || state === 'stopped' || state === 'undelivered' || (state === 'unconfirmed' && doubt !== 'link') || state === 'resent' || state === 'dismissed') this._webuiCopies.delete(String(msgId));   // (`doubt` link: its program lives, and may show it yet)
    // the hub's `now` is re-said at every emit (r6): it pairs with `until` for the client's own deadline
    const settling = state === 'queued' && this._settling ? (this._settling.until ? { ...this._settling, now: Date.now() } : this._settling) : null;
    const settleMoved = JSON.stringify(msg.settling || null) !== JSON.stringify(settling) && !(msg.settling && settling && msg.settling.until === settling.until && !!msg.settling.running === !!settling.running);
    // B-4f35: why it is not confirmed (`link`: the link to its machine died under it; none: its conversation ended) goes with the mark, and leaves with it
    const why = state === 'unconfirmed' ? doubt : null, whyMoved = (msg.doubt || null) !== why;
    if (msg.queueState === state && !settleMoved && !whyMoved) return true;
    msg.queueState = state;
    if (whyMoved) { if (why) msg.doubt = why; else delete msg.doubt; }
    if (settleMoved) msg.settling = settling;
    if (state === 'queued') this._queuedMsgIds.add(String(msgId)); else this._queuedMsgIds.delete(String(msgId));
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { queueState: state, ...(whyMoved ? { doubt: why } : {}), ...(settleMoved ? { settling } : {}) } });
    return true;
  }

  /** `input_handover` (2.369.361, lane claude-steer-inject) — the wrapper wrote these frames to the CLI while a turn ran
   *  (the person's Enter, or the ⚡ on a held row), and says what became of them: 'handed' (written — the agent reads it at
   *  its next tool call), 'landed' (it rode a tool result into the turn and the model answered — «Steered», where it sits),
   *  'own-turn' (the turn ended first: the CLI ran it as a turn of its own — an ordinary message, no chip), 'undelivered' (row
   *  B-5a4d's root: a frame handed to a CLI that died, which the transcript proves it never took — «Not delivered», in its place,
   *  no turn of its own). The settle words of a dead CLI's frames come from the wrapper at that CLI's exit (`via: 'exit'`) or from
   *  the conversation's next wrapper judging what a killed one left (`via: 'successor'`) — data/bin/chat-wrapper.js settleOnExit /
   *  settleLeftRecords; either is the frame's last word and takes its copy out of the claim pool. 'unconfirmed' (row B-4f35: nobody
   *  can say whether it arrived and the program has not named it; `via: 'link'` while its program lives, 'exit' at the end) — «Not
   *  confirmed», till that program names it: then its next word here is 'handed', 'landed' or 'own-turn', as of any other. What Stop
   *  meant for each one is said by Stop's ONE `queue_dropped` (`keptIds` → 'kept', `landedIds` → 'steered' — message-
   *  window `_processQueueDropped`); a 'kept' state here is still read (a record of an earlier build). No bubble ⇒ nothing to mark:
   *  the frame reached the agent, which is never a silence worth a card. */
  _processInputHandover(raw, emit) {
    if (raw.state === 'along') { this._wentAlong(raw.msg_ids, emit); return; }
    // B-fcd6 (r5807's third law): a frame a Stop KEPT, read with a later request the model answered (`via: 'after-stop'`) — «read»,
    // where «kept» drew it; never sent again (nothing re-sends it: it is in the CLI's conversation)
    const state = raw.state === 'landed' && raw.via === 'after-stop' ? 'read' : { handed: 'handed', landed: 'steered', 'own-turn': null, kept: 'kept', undelivered: 'undelivered', unconfirmed: 'unconfirmed', resent: 'resent', dismissed: 'dismissed' }[raw.state];
    if (state === undefined) return;
    for (const msgId of Array.isArray(raw.msg_ids) ? raw.msg_ids : []) {
      if (state === 'unconfirmed' && this._cliHas && this._cliHas.has(String(msgId))) continue;   // a REBUILD: the program's own record of it stands above
      // B-5a4d root unit 3: the person's Send again / Dismiss ended a «not delivered» message — LIVE, every window keeps its bubble with
      // the end chip (its words selectable: a slip loses nothing until the next rebuild); a REBUILD draws it no more
      if (state === 'resent' || state === 'dismissed') this._noteAct(msgId);
      if ((state === 'resent' || state === 'dismissed') && !emit) { this._dropEnded(String(msgId)); continue; }
      // every state here means the frame was WRITTEN to the CLI — a batch's last witness, in the order said (r9)
      const c = this._webuiCopies.get(String(msgId));
      if (c && !c.ran && state !== 'resent' && state !== 'dismissed') c.ran = ++this._handOrder;   // unit 3: the person's two acts write nothing to the CLI
      this._stampQueueChip(msgId, state, emit, raw.via === 'link' ? 'link' : null);
      if (raw.via === 'successor' || raw.via === 'exit') this._webuiCopies.delete(String(msgId));   // B-5a4d's root: a settle at the CLI's exit (or a next wrapper's) is the frame's last word
    }
  }

  /** …AND WHICH OF THEM WENT ALONG AT A CLEAR (row B-e4c4; the wrapper's leaveRecords says it right behind the clear's own line): their cards stand above that line, and their records with the conversation that runs now. So «Send again» and «Dismiss» work
   *  there, and are offered (`wentAlong`: src/lib/undelivered-acts.js, undeliveredOf). In all else such a card is the conversation's before, as each above the line (`beforeClear`): no rewind, no fork, no search of the new one begins at it */
  _wentAlong(ids, emit) {
    for (const id of Array.isArray(ids) ? ids : []) {
      const msg = this.messageIndex.get(this.userMessageIds.get(String(id)));
      if (!msg || msg.beforeClear !== true) continue;
      msg.wentAlong = true;
      if (emit) this._emit({ op: 'edit', id: msg.id, fields: { queueState: msg.queueState || null, wentAlong: true } });
    }
  }

  /** B-60a0 U3 (主开发 r13948): THE RECEIVER's NOTICE of a peer's message that jumped the queue — the chat wrapper's `jump_notice`: its
   *  facts (the level, the sender's name — another party's text, bounded —, the harness, no process list, what did not survive the stop)
   *  ride the line, the page words them in its own language (src/lib/notice-words.js jumpNoticeWords); the record's English is the same. */
  _processJumpNotice(raw, emit) {
    const jump = jumpNoticeFacts(raw && raw.jump);
    if (!jump) return;
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'jump', content: [{ type: 'text', text: String(raw.text || '').slice(0, 2000), jump }] });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** `queue_settle` (lane claude-steer-inject r5, THE BACKSTOP SPEAKS — the deadline-card law): while a window in which the CLI
   *  owes a turn is open (a Stop's follow-up, a turn it owes for handed frames) the frames held behind it are not simply
   *  «Queued»: their chip says «held — the turn is settling» and counts down to the backstop (`until`, epoch ms; null while
   *  a prompt hook pauses it). 'settled' clears it; 'backstop' clears it and says, once, that the turn did not answer in
   *  time and the held messages go now. */
  _processQueueSettle(raw, emit) {
    const st = raw.state;
    if (st !== 'settling' && st !== 'settled' && st !== 'backstop' && st !== 'running') return;
    // `now` = this hub's clock when it was said (r6, the hub-clock law): the client turns `until` into its own deadline with it
    const why = raw.why === 'stop' || raw.why === 'handover' ? raw.why : null;
    this._settling = st === 'settling' ? { until: Number(raw.until) || null, now: Date.now(), ...(why ? { why } : {}), ...(raw.hook ? { hook: true } : {}) }
      : st === 'running' ? { running: true, ...(why ? { why } : {}) } : null;
    for (const msgId of this._queuedMsgIds) {
      const msg = this.messageIndex.get(this.userMessageIds.get(msgId));
      if (!msg) continue;
      msg.settling = this._settling;
      if (emit) this._emit({ op: 'edit', id: msg.id, fields: { queueState: msg.queueState, settling: msg.settling } });
    }
    if (st === 'backstop' && (Array.isArray(raw.msg_ids) ? raw.msg_ids.length : 0)) {
      const secs = Math.round((Number(raw.ms) || 30000) / 1000);
      const msg = this._create({ role: 'system', content: [{ type: 'system_info', text: `The turn did not answer in ${secs} s — the held messages are delivered now`, seconds: secs }], noticeKind: 'queue-backstop' });
      if (emit) this._emit({ op: 'create', message: msg });
    }
  }

  /** `queued_input` — the chip on the bubble IS the notice; the card is the fallback for a held frame with no bubble. */
  _processQueuedInput(raw, emit) {
    if (this._queuePublished && this._stampQueueChip(raw.msg_id || raw.msgId, 'queued', emit)) return;
    const msg = this._create({ role: 'system', content: [{ type: 'system_info', text: 'Queued — runs after the current turn' }], noticeKind: 'notice' });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** `queue_changed` — the WHOLE queue: the strip's meta op, and every bubble that left it without a result reads ran. */
  _processQueueChanged(raw, emit) {
    const items = Array.isArray(raw.items) ? raw.items : [];
    this._queue = items;
    this._queuePublished = true;
    if (Array.isArray(raw.verbs)) this._queueVerbs = raw.verbs.map((v) => String(v));
    const live = new Set(items.map((it) => String(it.msgId || '')).filter(Boolean));
    for (const it of items) this._stampQueueChip(it.msgId, 'queued', emit);
    for (const msgId of [...this._queuedMsgIds]) if (!live.has(msgId)) this._stampQueueChip(msgId, null, emit);
    if (emit) this._emit({ op: 'meta', subtype: 'queue', items, supported: true, verbs: this._queueVerbs || null });
  }

  /** `queue_op_result` — a meta op for the strip (a pending row always ends), 'removed' on the bubble for a removal
   *  (Stop's per-item results included), and a visible card for every failure. */
  _processQueueOpResult(raw, emit) {
    const ok = raw.ok !== false;
    // unit 3: a Send again the wrapper refused (its old record ended meanwhile) — the new bubble the person's send drew was never sent
    if (!ok && raw.op === 'resend' && (raw.msg_id || raw.msgId)) this._stampQueueChip(raw.msg_id || raw.msgId, 'removed', emit);
    if (raw.op === 'resend' && raw.resend_of) this._noteAct(raw.resend_of); else if (raw.op === 'dismiss' && raw.msg_id) this._noteAct(raw.msg_id);   // the door's pending press: its word came
    const text = ok ? '' : MessageManager.queueOpFailureText(raw);
    if (emit) this._emit({ op: 'meta', subtype: 'queue-result', queueOp: raw.op, id: String(raw.id || ''), ok, reason: raw.reason || null, text: text || null });
    if (ok) {
      if (raw.op === 'remove') this._stampQueueChip(raw.msg_id || raw.msgId, 'removed', emit);
      return;
    }
    const msg = this._create({ role: 'system', content: [{ type: 'system_info', text }], noticeKind: 'notice' });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** PURE: the sentence for a failed queue op on claude (every branch says what is true for the message NOW). */
  static queueOpFailureText(rec) {
    if (rec.op === 'resend' || rec.op === 'dismiss') return MessageManager.undeliveredActText(rec);   // unit 3
    switch (rec.reason) {
      case 'gone': return 'That message is no longer queued — it already ran.';
      // the claude wrapper says WHY a held row may not join the turn (lane claude-steer-inject r2); no `why` = a command
      case 'not-steerable': return rec.why === 'origin' ? "VibeSpace's own message runs between turns — it stays queued and runs when this turn ends."
        : rec.why === 'stopping' ? 'The turn is being stopped — it stays queued and runs as soon as the stop settles.'
          : rec.why === 'waits' ? 'Another agent\'s message goes first — it stays queued and runs behind it.'   // row B-2f5a: nothing is being stopped yet
          : rec.why === 'restarting' ? 'The agent is starting again — it stays queued and runs as soon as it is up.'   // B-60a0 U3 follow (r13973 J3)
          : rec.why === 'unproven' ? 'This agent has not shown yet that it can take a message into a running turn — it stays queued and runs when this turn ends.'
            : 'A command runs between turns — it stays queued and runs when this turn ends.';
      case 'not-startable': return 'A queued message starts as soon as the current turn ends.';
      case 'not-editable': return 'That message is not yours to rewrite — you can remove it instead.';
      case 'anchor-gone': return 'The message it was dropped after is no longer queued — nothing was moved.';
      case 'empty-text': return 'An edited message needs some text — remove it instead.';
      case 'unknown-op': return `Unsupported queue action "${rec.op}".`;
      default: {
        const what = rec.op === 'remove' ? 'remove' : rec.op === 'reorder' ? 'move' : rec.op === 'edit' ? 'edit' : 'change';
        return `Could not ${what} the queued message${rec.detail ? `: ${rec.detail}` : ''}.`;
      }
    }
  }

  /** PURE (B-5a4d root unit 3): the sentence for a Send again / Dismiss the wrapper refused — what is true for the message NOW. */
  static undeliveredActText(rec) {
    const resend = rec.op === 'resend';
    switch (rec.reason) {
      case 'already-resent': return resend ? 'Not sent again — it was already sent again.' : 'Not removed — it was already sent again.';
      case 'dismissed': return resend ? 'Not sent again — it was removed.' : 'It was already removed.';
      case 'in-flight': return 'Not removed — it is still being handed to the agent running now.';
      case 'not-a-message': return resend ? 'Not sent again — it is not a message of yours that can be sent again (a command, or VibeSpace\'s own).' : 'Not removed — it is not a message of yours.';
      case 'not-written': return resend ? 'Not sent again — its record could not be written. Press again.' : 'Not removed — its record could not be written. Press again.';
      default: return resend ? 'Not sent again — no message proven not delivered is kept under that name any more.' : 'Not removed — no message proven not delivered is kept under that name any more.';
    }
  }

  /** B-5a4d root unit 3: a REBUILD meets the person's Send again or Dismiss of a «not delivered» message — its bubble is not drawn
   *  (its copy and its id go; nothing else moves). A live view keeps the bubble with its end chip instead. */
  _dropEnded(msgId) {
    const id = this.userMessageIds.get(msgId);
    const msg = id ? this.messageIndex.get(id) : null;
    this.userMessageIds.delete(msgId);
    this._webuiCopies.delete(msgId);
    if (!msg) return;
    const i = this.messages.indexOf(msg);
    if (i >= 0) this.messages.splice(i, 1);
    this.messageIndex.delete(id);
    if (Array.isArray(this._afloat)) this._afloat = this._afloat.filter((x) => x !== msg);
  }

  /** unit 3: the door's ONE read of a bubble (src/server/undelivered-door.js) — its chip state and its words → null | { state, words,
   *  pictures } (words: its text blocks joined; pictures: how many other blocks it carries; the bytes of those its card still has: picturesOf;
   *  before: it stands above the line of a clear, so it is another conversation's, row B-3a40, unless it went along, row B-e4c4). */
  undeliveredOf(msgId) {
    const id = this.userMessageIds.get(String(msgId || ''));
    const msg = id ? this.messageIndex.get(id) : null;
    if (!msg || msg.role !== 'user') return null;
    const blocks = Array.isArray(msg.content) ? msg.content : [{ type: 'text', text: String(msg.content || '') }];
    const words = blocks.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n\n');
    return { state: msg.queueState || null, words, pictures: blocks.filter((b) => b && b.type !== 'text').length, before: msg.beforeClear === true && msg.wentAlong !== true, acts: this._acts ? this._acts.get(String(msgId)) || 0 : 0 };
  }
  /** row B-3a40: the cards with a picture that could not be read as they were drawn, by the id of their send. None above the line of a clear: its record is the conversation's before, and this one's silence says nothing of it */
  latePictures() { return [...this._latePics].filter((k) => this.messageIndex.get(this.userMessageIds.get(k))?.beforeClear !== true); }
  /** …and what a second look found (`blocks`: the content of the message's record; null: no record of it is open any more): each picture comes in at its place, and
   *  every page is told of the card → how many of this card could not be read still */
  picturesRead(msgId, blocks) {
    const key = String(msgId || ''), id = this.userMessageIds.get(key), msg = id ? this.messageIndex.get(id) : null;
    if (!msg || !Array.isArray(msg.content)) { this._latePics.delete(key); return 0; }
    const now = (Array.isArray(blocks) ? blocks : []).filter((b) => b && b.type === 'image').map(pictureBlock);
    let nth = 0, changed = false;
    msg.content = msg.content.map((b) => {
      if (!b || b.type !== 'image') return b;
      const p = now[nth++]; if (!b.late || (p && p.late)) return b;
      changed = true; if (p) return p;
      const { late: _late, ...left } = b; return left;   // no record says anything of it any more: no longer kept
    });
    const still = msg.content.filter((b) => b && b.late).length;
    if (!still) this._latePics.delete(key);
    if (changed) this._emit({ op: 'edit', id: msg.id, fields: { content: msg.content, status: msg.status || 'complete' } });
    return still;
  }
  /** unit 3: a word on one message's act came (its end state, or the wrapper's refusal) — the door's pending press is answered. */
  _noteAct(msgId) { const id = String(msgId || ''); if (!id) return; if (!this._acts) this._acts = new Map(); this._acts.set(id, (this._acts.get(id) || 0) + 1); }

  /** 主开发 r10571 (d) (lane lg-rewind): a result whose call has NO card here — drawn on an older page (E1's slab, or a range's card above
   *  the stamp) — is said to the page by the call's id, never dropped: the page completes that drawn card in place
   *  (src/lib/chat-view-seek.js _editGapCard). The same words the card would take here (the completion below) */
  _farResultEdit(tr, raw, pictureBase, pictureOrdinals) {
    const split = splitToolResultContent(tr.content, pictureBase ? { ...pictureBase, n0: pictureOrdinals.get(tr) || 0 } : null), out = split.text;
    this._emit({ op: 'edit', id: `${this.sessionId}:t:${tr.tool_use_id}`, fields: { farResult: {
      toolCallId: tr.tool_use_id, output: out, status: tr.is_error ? 'error' : 'ok',
      ...(Number.isFinite(Date.parse(raw.timestamp)) ? { resultAt: Date.parse(raw.timestamp) } : {}),
      ...(split.images.length ? { images: split.images } : {}),
      ...(tr.is_error && isStoppedRun(out) ? { stoppedWhileRunning: true } : {}),
      ...(tr.is_error && isAgentCutOff(out) ? { agentCutOff: true } : {}),
      ...endMark(out, tr.is_error), ...refusalMark(out, tr.is_error) } } });
  }
  _processUser(raw, emit) {
    this._finalizeStreaming(emit);
    const content = raw.message?.content;
    if (!content) return;
    const blocks = Array.isArray(content) ? content : [{ type: 'text', text: String(content) }];

    // Check for tool results
    const toolResults = blocks.filter(b => b.type === 'tool_result');
    const textBlocks = blocks.filter(b => b.type !== 'tool_result');

    if (toolResults.length) this._noteRide(); // lane midturn-order: a handed message rides the request built after this result
    const pictureBase = toolResults.length ? pictureBaseOf(raw, this._placeTx) : null;   // lane chat-attachments-persist: the record's place
    const pictureOrdinals = pictureBase ? pictureOrdinalsOf(raw) : null;
    // Merge tool results into pending tool messages
    for (const tr of toolResults) {
      const toolUseId = tr.tool_use_id;
      const pending = this.pendingToolCalls.get(toolUseId);
      if (!pending) { if (emit && this._farResults) this._farResultEdit(tr, raw, pictureBase, pictureOrdinals); continue; }   // 主开发 r10571 (d): its call is on an older page
      const existing = this.messageIndex.get(pending.msgId);
      if (!existing) { if (emit && this._farResults) this._farResultEdit(tr, raw, pictureBase, pictureOrdinals); continue; }

      // BINARY NEVER ENTERS A CARD (2.369.35, owner: two windows frozen): a Read
      // of a PNG returns the image as a base64 block; stringifying it put a
      // ~600KB blob into `output` TEXT — 78 such cards = a 12MB attach payload and
      // the renderer (escHtml/linkify over base64) froze the whole page. Images
      // leave as {mediaType, bytes} metadata; the renderer shows the FILE (the
      // Read path is on disk) instead of the bytes.
      const split = splitToolResultContent(tr.content, pictureBase ? { ...pictureBase, n0: pictureOrdinals.get(tr) || 0 } : null);   // lane chat-attachments-persist: each picture's place in its record
      const resultText = split.text;
      const ackText = toolResultText(tr.content); // B-63f1: the launch ack is a TEXT-BLOCK LIST in every real record — its words, never the card's JSON
      existing.status = tr.is_error ? 'error' : 'complete';
      existing.toolStatus = tr.is_error ? 'error' : 'ok';
      // A tool_result implies the pending permission was answered. The
      // control_response only exists in server memory (it goes to claude's
      // STDIN — the wrapper's .buf tees stdout only), so a restart-rebuilt
      // history is request-without-response and the card would render
      // awaiting-approval forever (real report: an answered AskUserQuestion
      // questionnaire stuck interactive). Mirror of the completed-before-
      // request auto-resolve in _processControlRequest. Emit `permission`
      // ONLY when newly resolved HERE — unconditionally re-emitting a
      // long-resolved permission made the live completion edit re-append the
      // "✓ Allowed" chip renderToolMsg deliberately omits AND clobbered the
      // client's selectedAnswers (review-confirmed).
      let permResolved = false;
      if (existing.permission && !existing.permission.resolved) {
        existing.permission.resolved = this._resolutionFromResult(resultText, tr.is_error);
        Object.assign(existing.permission, endMark(resultText, tr.is_error)); // B-1b6a: why, for the line's words
        if (existing.permission.resolved === 'unknown') { Object.assign(existing.permission, unknownMarks(resultText)); this._noteOutcomeDrift(resultText, emit); } // verify r5
        permResolved = true;
      } else if (existing.permission && existing.permission.resolved === 'allowed' && this._resolutionFromResult(resultText, tr.is_error) === 'stopped') {
        // lane cli-2-1-314-records: the call we allowed RAN and a Stop cut it off (2.1.314's m9t) — the same card says so, patched in place
        existing.permission.resolved = 'stopped';
        permResolved = true;
      } else if (existing.permission && existing.permission.letBy && existing.permission.resolved === 'allowed' && this._resolutionFromResult(resultText, tr.is_error) === 'cancelled') {
        Object.assign(existing.permission, { resolved: 'cancelled' }, endMark(resultText, tr.is_error));   // B-3082: let go by a rule or the mode, and cut off before it ran — THE ASK TABLE's row, whichever of the two came first
        permResolved = true;
      } else if (existing.permission && existing.permission.resolved === 'cancelled' && ['allowed', 'stopped'].includes(this._resolutionFromResult(resultText, tr.is_error))) {
        // B-9ff2 step 3's follow-up (the round wpuahmyim's should, the coordinator's r237): a card WITHDRAWN (`cancelled`, «Not run»)
        // whose call then RAN — a successful result, or one that says it ran and was stopped — is PROVED wrong by that result: the card
        // moves to the result's word. No build is shown to do this; a result that says the call did not run leaves «Not run» as it is.
        existing.permission.resolved = this._resolutionFromResult(resultText, tr.is_error);
        permResolved = true;
      }
      if (this._autoAllowLines) this._autoAllowRefused(toolUseId, resultText, tr.is_error, emit); // lane bypass-no-prompts
      // Replace tool_call content with tool_result (keeps input + adds output)
      existing.content = [{
        type: 'tool_result', toolCallId: toolUseId, toolName: pending.block.name,
        input: pending.block.input, output: resultText, status: tr.is_error ? 'error' : 'ok',
        ...(Number.isFinite(Date.parse(raw.timestamp)) ? { resultAt: Date.parse(raw.timestamp) } : {}), // B-437e files tier: the CLI's own time of the result (the clock of the machine its files are on)
        ...(split.images.length ? { images: split.images } : {}),
        ...(tr.is_error && isStoppedRun(resultText) ? { stoppedWhileRunning: true } : {}), // lane cli-2-1-314-records: the census's word, for the tool card
        ...(tr.is_error && isAgentCutOff(resultText) ? { agentCutOff: true } : {}), // lane cli-2-1-319-records: the process ended under this agent — the Agent card's words
        ...endMark(resultText, tr.is_error), // B-1b6a: it ended without a result of its own, and why — the card's words (src/helper-ask.js callEndOf)
        ...refusalMark(resultText, tr.is_error), // B-e711: somebody said No, by the result itself — a card read from the file has no request to say it
      }];
      if (existing.permission && this._lateSettle(existing)) permResolved = true;   // B-9ff2's remainder: the result is the program's word on a late Allow
      if (emit) this._emit({ op: 'edit', id: existing.id, fields: { status: existing.status, toolStatus: existing.toolStatus, content: existing.content, ...(permResolved ? { permission: existing.permission } : {}) } });
      // LAUNCH-ACK taskInfo synthesis (2.368.30): works on HISTORY too (the
      // stream-only task_started never persists), so resumed sessions get
      // running/completed background cards again; a live task_started that
      // follows overwrites the same shape harmlessly.
      if (!existing.taskInfo && !tr.is_error) {
        const syn = parseBackgroundLaunch(pending.block.name, pending.block.input, ackText);
        if (syn) {
          // SUPERSEDE (the wf_768b7abd residual): a Workflow resumed via
          // resumeFromRunId re-launches under the SAME run id — the resume's
          // completion notification closes the resume card only, so the
          // original launch stayed 'running' forever. A re-launch of the same
          // task id supersedes the earlier card.
          const prevId = syn.id && this.taskMsgByTaskId.get(String(syn.id));
          if (prevId && prevId !== existing.id) {
            const prev = this.messageIndex.get(prevId);
            if (prev?.taskInfo?.status === 'running') this._taskEnded(prev, 'completed', null, emit);
            this._told(prev);   // …and no kept start opens it again (row B-3e92)
          }
          existing.taskInfo = { ...syn, status: 'running', backgrounded: true }; // the ack text says "in background" — a member of the level set
          this.taskMsgByToolUse.set(toolUseId, existing.id);
          if (syn.id) { this.taskMsgByTaskId.set(String(syn.id), existing.id); this._adoptHelperOrphans(String(syn.id), emit); }
          const short = launchTaskId(pending.block.name, ackText); if (short) this.taskMsgByTaskId.set(short, existing.id);   // …its second key: the lists name it by this one (row B-3e92)
          if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } });
        }
      } else if (existing.taskInfo && !tr.is_error) {
        // LIVE ORDER (2.369.122, owner: "这个还是没同步啊"): on the live stream the
        // system/task_started (SHORT task_id, e.g. 'wu93ghxi2') lands BEFORE the
        // tool_result that carries the ack ("Run ID: wf_…"), so the synthesis above
        // was skipped and the wf_ run id was never registered — /api/workflow's
        // taskInfoById(runId) found nothing and the View Workflow window stayed
        // on the disk skeleton. Register the ack's id too, and remember it on the
        // card as runId (the short id stays `id` — the CLI's own key).
        const syn = parseBackgroundLaunch(pending.block.name, pending.block.input, ackText);
        if (syn && existing.taskInfo.backgrounded !== true) { existing.taskInfo.backgrounded = true; if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } }); }
        // the ack's own TYPE wins over whatever task_started spelled (2.369.139)
        if (syn && syn.type && existing.taskInfo.type !== syn.type) { existing.taskInfo.type = syn.type; if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } }); } // the ack says background even when task_started lacked the flag (older CLI)
        if (syn && syn.id && String(syn.id) !== String(existing.taskInfo.id)) {
          this.taskMsgByTaskId.set(String(syn.id), existing.id); this._adoptHelperOrphans(String(syn.id), emit);
          if (!existing.taskInfo.runId) {
            existing.taskInfo.runId = syn.id;
            if (emit) this._emit({ op: 'edit', id: existing.id, fields: { taskInfo: existing.taskInfo } });
          }
        }
      }
      // harness TaskCreate: "Task #N created successfully" carries the id
      const subj = this._pendingTaskCreates?.get(toolUseId);
      if (subj && !tr.is_error) {
        const m = resultText.match(/#(\d+)/);
        if (m) {
          (this._harnessTasks = this._harnessTasks || new Map())
            .set(m[1], { id: m[1], content: `#${m[1]} ${subj}`, status: 'pending', activeForm: subj });
          this._emitHarnessTodos(emit);
        }
        this._pendingTaskCreates.delete(toolUseId);
      }
      this.pendingToolCalls.delete(toolUseId);
    }

    // Real user message (has text content, not just tool results)
    if (textBlocks.length > 0 || toolResults.length === 0) {
      // Skip if this is a pure tool-result message (no user text)
      const hasText = textBlocks.some(b => (b.type === 'text' && b.text?.trim()) || b.type === 'image');
      if (!hasText && toolResults.length > 0) return;

      const normalizedContent = textBlocks.map(b => {
        if (b.type === 'text') return { type: 'text', text: b.text || '' };
        if (b.type === 'image') return pictureBlock(b);
        return null;
      }).filter(Boolean);

      if (normalizedContent.length === 0) return;
      // CLI-injected page images (Read on a PDF): the CLI ships the extracted
      // pages as image-only user records — LIVE as one isSynthetic record PER
      // PAGE, in the JSONL as one isMeta record with N image blocks. They are
      // model context, not the user speaking: unflagged, the live burst
      // rendered one bare "notification" stub per page (real report: a
      // 10-page Read → 10 empty cards) and the history rebuild a giant "You"
      // bubble. Coalesce consecutive page events into ONE imageAttachment
      // message (no turnIndex bump — not a conversation turn) so both paths
      // converge on a single compact card.
      if (pageImagesOf(raw, normalizedContent)) {
        const last = this._lastPlaced(); // lane midturn-order: never an afloat message
        if (last && last.imageAttachment && !(this._listFacts && this._listFacts.shut === last) && !(this._follow && this._follow.shut === last)) {
          this._noteFold?.(last);   // E4: the page that draws the card takes this record's pictures too; the page below draws none for them (主开发 r16782)
          last.content = last.content.concat(normalizedContent);
          if (emit) this._emit({ op: 'edit', id: last.id, fields: { content: last.content, status: 'complete' } });
          return;
        }
        const att = this._create({ role: 'user', status: 'complete', content: normalizedContent, turnIndex: this.turnIndex });
        att.imageAttachment = true;
        att.synthetic = true;
        att.startsTurn = false;   // no turn of its own: a rewind's confirm counts none for it (src/rewind-cut.js startsATurn)
        if (emit) this._emit({ op: 'create', message: att });
        return;
      }

      // THE RECORD'S STAMPS (lane minimap-person-rows r2): userRecordOf above — the huge-session scan asks the same function
      const u = userRecordOf(raw);
      // THE SAFETY STOP'S NUDGE (lane classifier-stop-card): the CLI's note to the
      // MODEL after a classifier stop rendered as a "You" bubble in history and a
      // bare notification live, and counted as a turn: it joins the stop card's
      // expander — no bubble, no turn (who is asked: userRecordOf).
      if (u.nudge) { this._safetyStopCard({ nudge: u.text.trim().slice(0, 4000), nudgeRow: u.nudge.row.id }, emit); return; }

      // A peer record whose msg_id is already on screen (the turn-start card,
      // inc-mu6bfv1t-4drq; or the device stream filling a gap the parse already
      // rendered) is the SAME message — never a second card.
      if (raw.origin?.kind === 'peer' && raw.origin.msg_id && this._peerMsgIds.has(raw.origin.msg_id)) return;
      // A MID-TURN FRAME THE PERSON SENT (lane claude-steer-inject r2): the claude wrapper copies it into its history
      // buffer (`webui_copy`) so a restart keeps its bubble and chip — and the SAME message is drawn ONCE: a record whose
      // msgId already has a bubble is that bubble (the live send's or the copy's), and the CLI's own record of those words
      // a little later (the turn they ran as, a held frame drained, a kept frame's interrupted follow-up) claims the copy.
      if (raw._fromWebui && raw.msgId && this.userMessageIds.has(String(raw.msgId)) && (raw.webui_copy || this._webuiCopies.has(String(raw.msgId)))) return;
      // ORDER-FREE (line 500's follow, 主开发 r2710): a copy whose stamp names a CLI record ALREADY drawn is that record's bubble — the
      // claim below runs only when the copy comes first; a ring trim can carry a copy the wrapper never settled (it died mid-turn)
      // past the CLI's own record (src/chat-ring.js header), and the merge then puts the copy after it. Never a second bubble —
      // and the CLI's bubble STAYS where it is (round w5ibyr58u): the msgId is remembered (`_cliPlaced`), so a carried 'handed' or
      // 'queued' record after it never floats that bubble and never puts a waiting chip on it (_stampQueueChip)
      if (raw.webui_copy && raw._fromWebui && raw.msgId && typeof raw.cliUuid === 'string' && raw.cliUuid && this._drawnFor(raw.cliUuid)) { this.userMessageIds.set(String(raw.msgId), this._drawnFor(raw.cliUuid)); (this._cliPlaced || (this._cliPlaced = new Set())).add(String(raw.msgId)); return; }
      if (!raw._fromWebui && !raw.origin && this._claimWebuiCopy(normalizedContent, raw.uuid, emit, raw.mergedSendUuids, true)) { this._turnStartPending = true; return; } // seam touch-chip-cause × claude-steer: the copied frame DELIVERED as a turn's prompt — that turn opens at its next record
      // AN isMeta COMPANION LINE IS NEVER THE PERSON'S MESSAGE (lane claude-steer-inject r5, both CLI builds): the CLI's own
      // lines to the model — «[Image source: /tmp/…]» beside a pasted picture — drew an extra «You» bubble after every
      // restart. A dim note, no turn of its own; a record the person typed (promptSource / ours) or one with an origin stays itself.
      // NARROW (r6): the measured shapes only — the «[Image source: …]» line beside a pasted picture, a skill's body, the
      // «Caveat:» line of a local command; a Stop-hook feedback turn and a compaction's continuation keep their turns
      const metaNote = u.companion;
      if (!metaNote) this.turnIndex++;
      // Use original msgId if present (for dedup with client-side local preview)
      // THE DELIVERY ORDER (lane midturn-order): the person's message sent while a turn RUNS — the live send, or the
      // wrapper's copy of it (a copy is made only of such a frame) — is AFLOAT: below every card the turn draws until the
      // wrapper says what became of it (only a wrapper that publishes its queue says so)
      const afloat = !!(raw._fromWebui && raw.msgId && (raw.webui_copy || (emit && this._turnLive && this._turnStartPending !== true && this._queuePublished)));
      const msg = this._create({ role: 'user', status: 'complete', content: normalizedContent, turnIndex: this.turnIndex, afloat, startsTurn: !afloat && !metaNote });
      if (!raw._fromWebui && !raw.origin && typeof raw.uuid === 'string' && raw.uuid) {   // line 500's follow: the CLI's records drawn, by their stamps (a batch: every frame it names)
        // NEVER CAPPED (r2794): the unsettled copy it answers is carried for the life of the conversation object, so a cap would let
        // the second bubble back after that many of the person's own records; this manager already holds every message it drew
        const drawn = this._cliUserUuids || (this._cliUserUuids = new Map());
        for (const u of [raw.uuid, ...(Array.isArray(raw.mergedSendUuids) ? raw.mergedSendUuids : [])]) if (typeof u === 'string' && u) drawn.set(u, msg.id);
      }
      if (raw.webui_copy && raw._fromWebui && raw.msgId) {
        msg.midTurn = true; // seam touch-chip-cause × claude-steer: a copy is made only of a MID-TURN frame — it entered a running turn
        this._webuiCopies.set(String(raw.msgId), { cliUuid: typeof raw.cliUuid === 'string' && raw.cliUuid ? raw.cliUuid : null, id: msg.id, ran: 0 });
        if (this._webuiCopies.size > 32) this._webuiCopies.delete(this._webuiCopies.keys().next().value);
      }
      // Provenance for the notification classifier (userRecordOf's stamps: origin wins over promptSource, a typed record
      // is never demoted by its words)
      Object.assign(msg, u.stamps);
      if (!raw._fromWebui && !raw.origin && BARE_STOP.test(u.text.trim())) this._stopMark = { id: msg.id };   // the program's own word that its turn was stopped: whose stop it was says the turn's end, right behind it (_processResult)
      const contentStr = typeof raw.message?.content === 'string' ? raw.message.content : '';
      if (msg.originKind === 'task-notification') {
        // CLOSE THE TASK LIFECYCLE (2.233.0, real report "popup 20条无完成
        // 状态"): in the current harness a background task's COMPLETION
        // signal is THIS user record — the system/task_notification subtype
        // that used to remove tasks from the status-bar tracker never
        // arrives for them, so tasks only accumulated. The wakeup names its
        // <tool-use-id> and <status>; route them into the same taskInfo
        // edit the old path used.
        this._closeTaskFromNotification(contentStr, emit);
      }
      else if (u.peer) {
        // Cross-session PEER message (2.349.0): its name, its PATH and — a group report — its card
        applyPeerOrigin(msg, u.peer.po, u.peer.said);
        this._notePeerMsgId(raw.origin?.msg_id);   // (a frame of VibeSpace's own has no origin)
      }
      if (u.synthetic) msg.synthetic = true;
      if (metaNote) msg.startsTurn = false;   // …nor for a companion line
      if (!msg.typed && shellSaid(u.text) !== null) msg.startsTurn = false;   // …nor for what a line in the terminal's shell said (the line is the turn)
      // THE BUBBLE'S IDENTITY (2.369.354): a frame the wrapper holds names this msgId in its queue row — stamped ON the
      // message (the client joins its chip by it; a server-only map is not an identity it can see), the acp/codex stamp
      if (raw._fromWebui && raw.msgId) { msg.webuiMsgId = String(raw.msgId); this.userMessageIds.set(String(raw.msgId), msg.id); if (normalizedContent.some((b) => b.late)) this._latePics.add(String(raw.msgId)); }
      // B-5a4d's root: a copy the history read's drawer marked NOT DELIVERED (src/handed-records.js — from the conversation's handed
      // record, never from a buffer: the buffer carries no marked copy) is drawn with that chip at every rebuild
      if (raw.webui_copy && raw.undelivered && raw.msgId) this._stampQueueChip(String(raw.msgId), 'undelivered', false);
      // …and one whose CLI died with no word on its fate (the history read's drawer, src/handed-records.js): «Not confirmed»
      else if (raw.webui_copy && raw.unconfirmed && raw.msgId) this._stampQueueChip(String(raw.msgId), 'unconfirmed', false, raw.doubt === 'link' ? 'link' : null);
      // lane touch-chip-cause r3: a message the person sends while a turn RUNS entered that turn (held, handed or steered) —
      // never a turn's start where it was typed; a held one's turn opens at its delivery (the next turn's first record)
      if (raw._fromWebui && emit && this._turnLive && !msg.turnStart) msg.midTurn = true;
      if (emit) this._emit({ op: 'create', message: msg });
    }
  }

  _processAssistant(raw, emit) {
    const content = raw.message?.content;
    if (!Array.isArray(content) || !content.length) return;
    { const id = raw.message.id, b = this._blocks; if (b && b.id === id) b.n += content.length; else this._blocks = { id, n: content.length }; }   // row B-f955: how many blocks of the newest message have come whole (`letters` asks)

    // Per-turn serving model — lets the UI detect silent auto-fallback
    // (harness swapped models mid-session; e.g. fable-5 → opus under load).
    const servedModel = raw.message?.model;
    // Per-message metadata for the left-strip right-click popup: which model
    // actually served this record, its token usage, and the request identity.
    const recMeta = {
      model: (servedModel && servedModel !== '<synthetic>') ? servedModel : null,
      usage: raw.message?.usage || null,
      requestId: raw.requestId || null,
      msgId: raw.message?.id || null,
      stopReason: raw.message?.stop_reason || null,
    };
    if (servedModel && servedModel !== '<synthetic>' && emit && servedModel !== this._lastServedModel) {
      this._lastServedModel = servedModel;
      this._emit({ op: 'meta', subtype: 'served-model', data: { model: servedModel } });
    }

    for (const block of content) {
      // Explicit fallback marker the CLI writes when it auto-switches models:
      // { type:'fallback', from:{model}, to:{model} } — surface it as a notice.
      if (block.type === 'fallback' && (block.from?.model || block.to?.model)) {
        const from = block.from?.model || '?', to = block.to?.model || '?';
        // Text kept as an English fallback; the CLIENT localizes it at render
        // time (renderSystemMsg, keyed on noticeKind) since language is a
        // per-device choice the server can't know. from/to ride the block.
        const msg = this._create({ role: 'system', content: [{ type: 'text', text: `⚠ Model auto-fallback: ${from} → ${to} (the harness switched models, e.g. capacity/overload; /model or the badge menu sets it back)`, fallbackFrom: from, fallbackTo: to }], noticeKind: 'model-fallback' });
        if (emit) this._emit({ op: 'create', message: msg });
        continue;
      }
      if (block.type === 'thinking') {
        // Claude's thinking blocks carry the text in `thinking`, not `text`
        const msg = this._create({ role: 'assistant', content: [{ type: 'thinking', text: block.thinking || block.text || '' }], meta: recMeta });
        if (emit) this._emit({ op: 'create', message: msg });

      } else if (block.type === 'text') {
        // Streaming detection: if last message is streaming assistant text, edit it (the last PLACED — an afloat message
        // below it is not «last» in the turn: lane midturn-order). It reads ROLE and STATUS, never the message id (the CLI's several
        // records of ONE message): a text record of a NEW id never follows another id's with nothing between in the CLI's own
        // transcript — measured by the coordinator on real data, 2026-12-03: none (主开发 r8040)
        // …but of a text whose letters were drawn (row B-f955) the id is asked: its record settles that card, wherever it stands by now (another message's record has closed it before this: _writingMeets)
        const w = this._writing, own = w && raw.message?.id === w.of ? w.card : null, last = own || this._lastPlaced();
        if (own) { this._writing = null; own.status = 'streaming'; own.uuid = this._currentUuid; own.ts = this._currentTs || own.ts; this._openText = own; }   // (its record's own name and time, as a card made of the record has them)
        if (last && last.role === 'assistant' && last.status === 'streaming' && last.content[0]?.type === 'text') {
          last.content = [{ type: 'text', text: block.text || '' }];
          last.meta = recMeta; // later records of the same message carry the final usage
          if (this._load && !`${last.id}.`.startsWith(`${this.sessionId}:${this._currentRk}.`)) this._load.cards.delete(last);   // another message's words now: the byte noted for the card is not where they stand (a landing finds none for it either)
          if (emit) this._emit({ op: 'edit', id: last.id, fields: { content: last.content, meta: recMeta, ...(own ? { status: 'streaming', uuid: own.uuid, ts: own.ts } : {}) } });
        } else {
          this._finalizeStreaming(emit);
          const msg = this._openText = this._create({ role: 'assistant', status: 'streaming', content: [{ type: 'text', text: block.text || '' }], meta: recMeta });
          if (emit) this._emit({ op: 'create', message: msg });
        }

      } else if (block.type === 'tool_use') {
        this._finalizeStreaming(emit);
        // TodoWrite → emit meta op so frontend can update display
        if (block.name === 'TodoWrite' && block.input?.todos && emit) {
          this._emit({ op: 'meta', subtype: 'todos', data: block.input.todos });
        }
        // Harness Task tools (TaskCreate/TaskUpdate) → same TODO display.
        // TaskCreate's id only appears in the RESULT text, so creation is
        // finalized in the tool_result merge below.
        if (block.name === 'TaskCreate' && block.input?.subject) {
          (this._pendingTaskCreates = this._pendingTaskCreates || new Map())
            .set(block.id, String(block.input.subject));
        } else if (block.name === 'TaskUpdate' && block.input?.taskId != null) {
          const t = this._harnessTasks?.get(String(block.input.taskId));
          if (t && block.input.status) {
            t.status = block.input.status;
            this._emitHarnessTodos(emit);
          }
        }
        // Tool ids key on the globally-unique toolCallId: the SAME tool_use
        // replayed from any transport (stdout buffer, JSONL rebuild, a
        // device-parsed history) lands on the SAME id — duplicates become
        // no-ops instead of double cards (R0 join guarantee).
        const msgId = `${this.sessionId}:t:${block.id}`;
        if (this.messageIndex.has(msgId) || (this._ledger && this._ledger.hasId(msgId))) {   // E4: under a pass's ledger, an id its rows hold
          // already minted (replay overlap) — refresh the pending mapping so
          // a later tool_result still resolves it, and never re-create.
          if (!this.pendingToolCalls.has(block.id)) this.pendingToolCalls.set(block.id, { msgId, block });
          continue;
        }
        const msg = {
          id: msgId, role: 'tool', status: 'pending',
          content: [{ type: 'tool_call', toolCallId: block.id, toolName: block.name, input: block.input }],
          // _currentTs first (the assistant record's own timestamp): this
          // hand-rolled path bypassed _create's ts ladder and stamped every
          // rebuild-rendered tool card with the REBUILD time, not the tool
          // call time (caught by the R3 transcript parity suite — two parses
          // of one file disagreed on ts; live records without timestamps
          // still fall back to arrival time exactly as before).
          ts: this._currentTs || Date.now(), ...(Number.isFinite(this._currentLine) ? { srcLine: this._currentLine } : {}), turnIndex: this.turnIndex,   // 主开发 r16180: read from the file, a call's card says its line as any other does
          toolCallId: block.id, toolName: block.name, toolStatus: null,
          permission: null, usage: null, taskInfo: null, meta: recMeta,
        };
        this._saidAbove(msg); this._noteByte(msg);
        this._turnStartOf(msg); // lane touch-chip-cause r3: a turn whose first record is this call
        this._place(msg); // lane midturn-order: above every afloat message (the agent's own call opens the next turn)
        this.messageIndex.set(msgId, msg);
        this.pendingToolCalls.set(block.id, { msgId, block });
        if (emit) this._emit({ op: 'create', message: msg });
        // an ask that arrived before this card (held by _stashAsk) lands on it now
        const held = this._askStash && this._askStash.get(block.id);
        if (held) { this._askStash.delete(block.id); this._processControlRequest(held, emit); }
        this._adoptHelperOrphans(null, emit, block.id); // B-54e3 unit 6: …and a helper's ask that named this call itself
      }
    }

    // Track usage metadata — but a SYNTHETIC record is not a measurement
    // (2.369.97, owner: "等待续跑的时候状态栏很多东西会消失"): the CLI answers
    // a usage-limit rejection with an assistant record whose model is
    // `<synthetic>` and whose usage is all zeros (no API request happened),
    // and publishing those zeros blanked the context% and cache chips for the
    // whole wait. Only a record that spent tokens moves the gauge.
    if (raw.message?.usage && emit && !syntheticUsage(raw)) {
      this._emit({ op: 'meta', subtype: 'usage', data: raw.message.usage });
    }
  }

  /** The conversation's cost fold (src/cost-segments.js) — what the restore reads before the buffer and what the claude
   *  stdout consumer keeps on the conversation's meta (`costKept`) after each result. */
  costState() { return validCost(this._cost) ? this._cost : null; }
  /** Seed the fold: the boot hands the kept fact resumed over the buffer; a rebuild hands the old normalizer's fold with
   *  `seek` — its replay then passes over every result up to the one that fold counted last. */
  seedCost(state, { seek = false } = {}) {
    if (!validCost(state)) return;
    this._cost = { done: state.done, last: state.last, key: state.key || null };
    this._costSeek = seek && state.key ? state.key : null;
  }

  _processResult(raw, emit) {
    this._noteTurnEnded(); // lane midturn-order: what is afloat now lands at the next turn's first card at the latest
    this._endLateWaits(emit); // r1257 (a): a late Allow still waiting at the turn's end says the agent never said whether it ran
    this._finalizeStreaming(emit);
    // Flush any pending tool calls that never got results (interrupted)
    // But preserve tool calls with unresolved permissions — they're still waiting for user input
    const toRemove = [];
    for (const [toolUseId, pending] of this.pendingToolCalls) {
      const existing = this.messageIndex.get(pending.msgId);
      if (existing && existing.status === 'pending') {
        if (existing.permission && !existing.permission.resolved) {
          // Still waiting for permission — keep in pendingToolCalls for tool_result matching
          continue;
        }
        existing.status = 'error';
        existing.toolStatus = 'error';
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { status: 'error', toolStatus: 'error' } });
      }
      toRemove.push(toolUseId);
    }
    for (const id of toRemove) this.pendingToolCalls.delete(id);

    // Peer message whose ONLY stdout trace is this result record (inc-mt27t0bg,
    // userW: an inbox delivery — harness SendMessage / vibespace-msg / job
    // notify — opens the turn as command_lifecycle + the turn's records; the
    // user record with the sender's words is written to the JSONL only, so a
    // LIVE-attached window showed the agent replying to nothing). The terminal
    // result carries the full envelope in origin — synthesize the peer card
    // from it. Feeds that DID see the user/attachment record (JSONL rebuilds,
    // the device stream) marked origin.msg_id, so this rung dedups; the card
    // lands at turn end live (late but visible), in true order on any rebuild.
    // msg_id is the AUTHORITATIVE per-message identity when present — the
    // containment scan is ONLY for msg_id-less legacy records (review-caught:
    // AND-ing it unconditionally suppressed every repeat fire of a same-body
    // recurring notify, and any short body contained in recent typed text).
    const po = raw.origin;
    if (po && po.kind === 'peer' && typeof po.body === 'string' && po.body.trim()
      && (po.msg_id ? !this._peerMsgIds.has(po.msg_id) : !this._recentUserTextIncludes(po.body))) {
      this._notePeerMsgId(po.msg_id);
      const pm = this._create({ role: 'user', status: 'complete', content: [{ type: 'text', text: po.body }], turnIndex: this.turnIndex });
      foundBy(pm, po.msg_id, po.body, po.body);
      pm.originKind = 'peer-message'; pm.uuid = null;   // drawn from the turn's result: no line of the file holds that uuid, the message's own record has another
      const pv = peerOriginOf(po, po.body);
      pm.peerFrom = pv.name;
      if (pv.via) pm.peerVia = pv.via; // S3 verify F3: the rung that named it, never the words
      if (emit) this._emit({ op: 'create', message: pm });
    }
    this.turnIndex++;

    // B-28b1 (TELL, DO NOT PRETEND): the wrapper's stop-late fact on a Stop's follow-up result — the follow-up still reached the
    // model. Said ONCE, in that Stop's own line: beside the result's own row («Interrupted», or any error row), else — a result
    // that draws no row (one that ran to its end, one with no subtype) — as a row of its own. The stored row holds NO words
    // (`text` empty, `stopLate.own`): the renderer says them in the reader's language, so search, an export or a preview never
    // shows another language's sentence.
    const lateRaw = raw.webui_stop_late && typeof raw.webui_stop_late === 'object' ? raw.webui_stop_late : null;
    const drawsRow = !!(raw.is_error || (raw.subtype && raw.subtype !== 'success')) && !(raw.webui_jump && typeof raw.webui_jump === 'object');   // B-60a0 U4 (r14080 (ii)): a turn a JUMP stopped draws no «Interrupted» (the person's own cancel's row) — the jump's notice is that stop's one line
    const stopLate = lateRaw ? { how: lateRaw.how === 'answered' ? 'answered' : 'billed', cut: lateRaw.cut !== false } : null;
    // B-fcd6 (r5807's first law): a turn the CLI began by itself after a Stop, interrupted on its init — said ONCE the same way: beside
    // the result's own row, else as a row of its own (no words stored: the renderer says them in the reader's language)
    const holdRaw = raw.webui_stop_hold && typeof raw.webui_stop_hold === 'object' ? raw.webui_stop_hold : null;
    const stopHeld = holdRaw ? stopHeldOf(holdRaw) : null;
    // ON HOLD IN ITS TEAM: the program began this turn by itself and its wrapper stopped it. Nobody pressed Stop, so no «Interrupted» is drawn: one row says what happened, in the place of the program's own word of the interruption where that stands
    // in this turn (one row, never two), else as a row of its own
    const heldCut = MessageWindow.heldCutOf(raw.webui_hold_cut), mark = heldCut && this._stopMark ? this.messageIndex.get(this._stopMark.id) : null; this._stopMark = null;
    if (mark) { mark.heldCut = heldCut; if (emit) this._emit({ op: 'edit', id: mark.id, fields: { status: 'complete', heldCut } }); }
    else if (heldCut) { const cm = this._create({ role: 'system', status: 'interrupted', content: [{ type: 'system_info', text: '', heldCut }] }); if (emit) this._emit({ op: 'create', message: cm }); }
    if (stopLate && !drawsRow) {
      const lm = this._create({ role: 'system', status: 'interrupted', content: [{ type: 'system_info', text: '', stopLate: { ...stopLate, own: true }, ...(stopHeld ? { stopHeld } : {}) }] });
      if (emit) this._emit({ op: 'create', message: lm });
    } else if (stopHeld && !drawsRow) {
      const hm = this._create({ role: 'system', status: 'interrupted', content: [{ type: 'system_info', text: '', stopHeld: { ...stopHeld, own: true } }] });
      if (emit) this._emit({ op: 'create', message: hm });
    }
    if (drawsRow && !(heldCut && raw.subtype === 'error_during_execution')) {   // (an error that the turn met before it was stopped is told all the same)
      const [label, code] = raw.subtype === 'error_during_execution' ? ['Interrupted', 'interrupted']   // `code`: which row it is, for the page's words (src/lib/notice-words.js rowWords)
        : raw.subtype === 'error_max_turns' ? ['Max turns reached', 'max-turns']
        : raw.subtype === 'error_max_budget_usd' ? ['Budget exceeded', 'budget']
        : ['Error', 'error'];
      const text = raw.result ? `${label}: ${raw.result}` : label;
      const msg = this._create({
        role: 'system', status: raw.subtype === 'error_during_execution' ? 'interrupted' : 'error',
        content: [{ type: 'system_info', text, row: { code }, ...(stopLate ? { stopLate } : {}), ...(stopHeld ? { stopHeld } : {}) }],
      });
      const errorKind = classifyResultError(raw.result);
      if (errorKind) msg.errorKind = errorKind;
      else markRefusal(msg, refusalBy(this._refusalOf, raw));   // B-e243 (lane lg-providers, 主开发 r12733): the API's 404 naming the model — its card
      if (emit) this._emit({ op: 'create', message: msg });
    }

    // total_cost_usd is the CLI PROCESS's running total: fold it (replayed or live) — the op carries the conversation's
    // folded figure, which the bar shows in place of its own (never adds); the restore folds the same records the same way
    // a REPLAY over a carried fold (the rebuild) passes over the results that fold already counted, through its own key
    if (this._costSeek && !emit) { if (costKey(raw) === this._costSeek) this._costSeek = null; } else { this._costSeek = null; this._cost = costFold(this._cost || COST_START, raw); }
    if (emit) {
      this._emit({ op: 'meta', subtype: 'turn_complete', data: { cost: costShown(this._cost), modelUsage: raw.modelUsage || null } });
    }
  }

  // THE ONE READER of a permission's outcome from the tool_result that answered it (a main card's
  // autoResolved / the merge site, and the helper table's result-* rows). lane S1 verify r5: it
  // classifies ONLY by the CENSUS of the CLI's own sentences (src/permission-outcome.js, read in the
  // 2.1.281 binary): a non-error ⇒ the tool RAN ⇒ allowed (every refusal the binary writes is
  // is_error); the user's words ⇒ denied; the CLI's own interrupt / turn-ended / parked-expired
  // markers ⇒ cancelled; any OTHER error ⇒ unknown — a user-APPROVED tool that then fails (nonzero
  // exit, bad edit — hundreds per real transcript) is is_error too, and so would be a sentence a newer
  // build invented; this reader cannot tell them apart, so it says so. Before r5 it said "not the
  // rejection words ⇒ allowed": a fail-OPEN classifier over the vendor's sentences — r4 caught the
  // WebFetch deadline, r5 the SUBAGENT's own denial sentence ("Permission for this tool use was
  // denied…", every helper's), the interrupt marker and the parked approval that expired — all
  // read "✓ Allowed". A word here is never compared to a literal outside the census.
  _resolutionFromResult(outputText, isError) {
    return permissionOutcome(outputText, isError).outcome;
  }

  /** An error sentence outside the census settled a card as `unknown` (verify r5): named ONCE per
   *  session per sentence by the schema-drift card (the record-shape path — "the harness wrote a
   *  word this build does not declare"). Live (`emit`) it is raised at once — a live result
   *  follows our own record, so an unknown reading here is final; in a REBUILD (emit false) the
   *  request may replay AFTER its result and our control_response record after both (the buffer's
   *  end-appended control records), so the head is STASHED and raised by sealPendingAsks() only
   *  when a card or a helper's ask still reads unknown with it — a tool's own failure after an
   *  allow never raises a card. A sentence that IS a row and says itself that the outcome is not
   *  known (row B-6455) is no news about the program: nothing is noted for it. */
  _noteOutcomeDrift(text, emit) {
    const head = outcomeHead(text);
    if (!head || permissionOutcome(text, true).row) return;
    if (!this._heardNow(emit)) { (this._outcomeDriftStash || (this._outcomeDriftStash = new Set())).add(head); return; }
    this._raiseOutcomeDrift(head, true);
  }
  _raiseOutcomeDrift(head, emit) {
    if (!emit) this._leaveRecord(MessageWindow.hashKey('outcome:' + head));   // a rebuild's END: the last record read is not the one that failed; the key is the sentence's own, so the card's id is the same at every rebuild and a page that holds the card keeps it
    this._noteDrift({ shape: 'claude:stream:tool_result/permission_outcome', fields: [], enumDrift: [{ field: 'is_error sentence', value: head }] }, { type: 'tool_result', is_error: true, content: head }, emit);
  }
  /** Do any of this normalizer's cards still read `unknown` with this sentence head? */
  _unknownOutcomeStillHeld(head) {
    if (this._askIds) for (const id of this._askIds) {
      const m = this.messageIndex.get(id);
      if (!m) continue;
      if (m.permission && isUnknownOutcome(m.permission.resolved) && m.permission.unknownHead === head) return true;
      for (const a of (Array.isArray(m.helperAsks) ? m.helperAsks : [])) if (isUnknownOutcome(a.resolved) && a.unknownHead === head) return true;
    }
    if (this._helperOrphans) for (const list of this._helperOrphans.values()) for (const a of list) if (isUnknownOutcome(a.resolved) && a.unknownHead === head) return true;
    return false;
  }

  _processControlRequest(raw, emit) {
    if (raw.request?.subtype !== 'can_use_tool') return;
    const toolUseId = raw.request.tool_use_id;
    // A HELPER's ask (lane S1, B-6e95 — measured on 2.1.281: `agent_id` names the
    // helper, `tool_use_id` the HELPER's own call, which lives in the helper's
    // view and never in the parent's cards). In the PARENT's normalizer it hangs
    // on the helper's Agent card; before this lane it fell through the lookup
    // below and was dropped — every screen silent while the chip said "waiting".
    const helper = this._subView ? null : helperAskOf(raw);
    if (helper) { this._noteHelperAsk(helper, emit); return; }

    // Find the tool message — may be in pendingToolCalls (live) or already flushed (history replay)
    let existing = null;
    const pending = this.pendingToolCalls.get(toolUseId);
    if (pending) {
      existing = this.messageIndex.get(pending.msgId);
    } else {
      // Search backwards for the tool message by toolCallId (flushed by prior result during history replay)
      for (let i = this.messages.length - 1; i >= 0; i--) {
        if (this.messages[i].toolCallId === toolUseId) { existing = this.messages[i]; break; }
      }
    }
    // lane S1 verify r5 (read in the 2.1.281 binary): the WebFetch PROVENANCE re-ask — a URL outside the
    // user's messages fails the tool's provenance check AFTER its permission was granted, and the tool asks
    // AGAIN with `g.ask({url, prompt}, {toolUseId: randomUUID(), forceDecision})` — so its tool_use_id names
    // NO call and the request was stashed forever (no card, no chip, the CLI denying it itself after 300 s).
    // The re-ask is that CALL's: it binds to the pending WebFetch call for the same url.
    if (!existing) existing = this._provenanceReaskCard(raw.request);
    if (!existing) { if (toolUseId) this._stashAsk(toolUseId, raw); return; }

    // A REAL tool_result (content already merged) means the permission
    // question was settled — never flip such a card back to pending. Only an
    // interrupt-FLUSHED tool (content still tool_call, errored by
    // _processResult) is "incorrectly flushed" and restorable. Without this
    // the [tool_use, tool_result, control_request] replay order (end-appended
    // buffer records after an anchorless merge) resurrected denied/errored
    // cards as awaiting-approval — the exact bug the merge auto-resolve fixes
    // for the other order (review-confirmed).
    const rblock = existing.content?.[0];
    const hasRealResult = rblock?.type === 'tool_result';
    if (existing.status === 'error' && !hasRealResult) {
      existing.status = 'pending';
      existing.toolStatus = null;
      if (emit) this._emit({ op: 'edit', id: existing.id, fields: { status: 'pending', toolStatus: null } });
    }

    // If the tool already ran, the permission was implicitly settled
    const autoResolved = hasRealResult
      ? this._resolutionFromResult(rblock.output, rblock.status === 'error')
      : (existing.status === 'complete' ? 'allowed' : null);

    const isAskUser = raw.request.tool_name === 'AskUserQuestion';
    existing.permission = {
      requestId: raw.request_id,
      toolName: raw.request.tool_name,
      input: raw.request.input || {},
      suggestions: raw.request.permission_suggestions || [],
      asked: askedOf(raw.request, raw.request.decision_reason_type),   // what it says beside it, and why it asks (src/team-approval.js)
      resolved: autoResolved,
      ...(hasRealResult && endMark(rblock.output, rblock.status === 'error')), // B-1b6a: why, for the line's words
      ...(autoResolved === 'unknown' && unknownMarks(rblock.output)), // verify r5
      ...(isAskUser && { kind: 'user_input', questions: raw.request.input?.questions || [] }),
    };
    if (autoResolved === 'unknown') this._noteOutcomeDrift(rblock.output, emit);
    if (this._lateWaiting) this._lateWaiting.delete(existing.id);   // r1296 (1): a RE-ASK forgets the old ask's wait — the fresh ask owes nothing yet
    (this._askIds || (this._askIds = new Set())).add(existing.id); // the pending-asks level reads only the cards that ever asked
    if (emit) this._emit({ op: 'edit', id: existing.id, fields: { permission: existing.permission } });
  }

  /** BYPASS ANSWERED THE CLI'S OWN ASK (lane bypass-no-prompts): the `system`/`vs_auto_allow` record
   *  src/server/bypass-auto-allow.js appends after the allow it wrote → the quiet line (the dim harness notice,
   *  `say` = our words; never a message). Live, the ask never reached this normalizer; on a rebuild the replayed
   *  ask comes off its card, so a reload shows what the live chat showed. */
  _autoAllowLine(raw, emit) {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.permission && m.permission.requestId === raw.request_id) {
        m.permission = null;
        if (this._askIds) { this._askIds.delete(m.id); if (!this._askIds.size) this._askIds = null; }   // B-54e3 unit 6: an EMPTY set reads as «nothing waits» (src/shown-clock.js askingNow) while a helper's ask may stand with no card
        if (emit) this._emit({ op: 'edit', id: m.id, fields: { permission: null } });
        break;
      }
    }
    if (raw.own === true) return;   // (VibeSpace's own command, which the start allows by name: no line for each)
    const tool = String(raw.tool || '?').slice(0, 80), head = String(raw.head || '').slice(0, 120);
    const params = { tool, head, reasonType: raw.reason_type || null, reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 300) : null, helper: !!raw.agent_id };
    const msg = this._create({ role: 'system', status: 'complete', noticeKind: 'harness-informational', content: [{ type: 'harness_informational', text: `Auto-allowed (bypass): ${tool}${head ? ' — ' + head : ''}`, level: 'notice', say: 'bypass-auto-allow', params }] });
    if (raw.tool_use_id) (this._autoAllowLines || (this._autoAllowLines = new Map())).set(raw.tool_use_id, msg.id);
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** No silent failure: an auto-allowed call whose result reads as a DENIAL (the CLI refused our allow) turns its quiet line into a warning that says so. */
  _autoAllowRefused(toolUseId, resultText, isError, emit) {
    const id = this._autoAllowLines && this._autoAllowLines.get(toolUseId);
    if (!id) return;
    this._autoAllowLines.delete(toolUseId);
    if (this._resolutionFromResult(resultText, isError) !== 'denied') return;
    const m = this.messageIndex.get(id), b = m && m.content && m.content[0];
    if (!b || b.say !== 'bypass-auto-allow') return;
    b.level = 'warning';
    b.params = { ...b.params, refused: String(resultText || '').replace(/\s+/g, ' ').slice(0, 160) };
    if (emit) this._emit({ op: 'edit', id, fields: { content: m.content } });
  }

  /** The pending WebFetch call a provenance re-ask (a fresh tool_use_id, the same url) belongs to — the newest. */
  _provenanceReaskCard(request) {
    if (!request || request.tool_name !== 'WebFetch' || !request.input || typeof request.input.url !== 'string') return null;
    let hit = null;
    for (const p of this.pendingToolCalls.values()) if (p && p.block && p.block.name === 'WebFetch' && p.block.input && p.block.input.url === request.input.url) hit = p;
    return hit ? this.messageIndex.get(hit.msgId) || null : null;
  }

  _processControlResponse(raw, emit) {
    // control_response is the user's approval/denial sent to claude stdin
    // Match by request_id to resolve the pending permission
    const requestId = raw.response?.request_id;
    if (!requestId) return;
    if (String(requestId).startsWith(REWIND_REQUEST_PREFIX)) return this._processRewindAnswer(raw.response, emit); // B-437e: ours
    if (String(requestId).startsWith(REWIND_FILES_PREFIX)) return this._processRewindFilesAnswer(raw.response, emit); // B-437e files tier: ours
    const approved = raw.response?.response?.behavior === 'allow';
    // lane J r2: a deny that names browser_paused is the takeover's STALE answer — the
    // card says why (and keeps saying it after a restart: this record is replayed from the buffer)
    const staleBy = approved ? null : staleFromDenyMessage(raw.response?.response?.message);
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.permission?.requestId === requestId) {
        // a rebuild replays our allow AFTER the result: a call the CLI says was stopped while it ran stays stopped (it was allowed)
        // …and a call the program let run by itself was running before this answer came: a Deny came too late for it (B-3082)
        if (!m.permission.letBy) m.permission.resolved = approved ? (m.permission.resolved === 'stopped' ? 'stopped' : 'allowed') : 'denied';
        else if (!approved) m.permission.denyLate = true;
        m.permission.answer = approved ? 'allow' : 'deny';   // the person's own answer, kept beside the outcome word (the late Allow's judge reads it)
        if (staleBy) m.permission.staleBy = staleBy;
        const given = approved && m.permission.kind === 'user_input' ? raw.response.response.updatedInput?.answers : null; if (given && typeof given === 'object') m.permission.selectedAnswers = given;   // row B-5418: what they answered stands on the question's card, for every page and behind a restart
        this._lateSettle(m);
        if (emit) this._emit({ op: 'edit', id: m.id, fields: { permission: m.permission } });
        break;
      }
    }
    // …or a HELPER's ask on its Agent card (lane S1), and an ask still held for a card that never came
    this._settleHelperAsk(requestId, approved ? 'record-allow' : 'record-deny', emit); // the table's record rows
    this._dropStashedAsk(requestId);
  }

  _dropStashedAsk(requestId) {
    if (!this._askStash || requestId == null) return;
    for (const [k, r] of this._askStash) if (r && r.request_id === requestId) { this._askStash.delete(k); break; }
  }

  /** 2.1.328's `system/late_allow_not_run` {request_id, tool_use_id, reason}: «why no late Allow runs the call» (its own text; «treat any
   *  other word as did not run too»). A WORD ABOUT ONE ASK NEVER LANDS ON ANOTHER ASK (the round wntdotqs8's must, r1257): a record that
   *  carries an ask's id is matched BY THAT ID ONLY — a card whose current ask has another id (the program re-asked the same call: its ask
   *  is replaced in place) is left alone, the record is the older ask's; the match by call is only for a record that carries NO ask id.
   *  The card keeps the reason; the one judge says «Allowed too late — not run» on a card the person allowed. A record that finds no
   *  card (a helper's ask lives on its Agent card; an ask the program replaced) is never dropped without a trace: one telemetry line. */
  _processLateAllowNotRun(raw, emit) {
    const reason = typeof raw.reason === 'string' && raw.reason ? raw.reason.slice(0, 40) : 'not_run';
    const byAsk = typeof raw.request_id === 'string' && raw.request_id !== '';
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i], p = m.permission;
      if (!p) continue;
      const call = Array.isArray(m.content) && m.content[0] ? m.content[0].toolCallId : null;
      if (byAsk ? p.requestId === raw.request_id : (!!raw.tool_use_id && call === raw.tool_use_id)) {
        p.lateNotRun = reason;
        if (this._lateSettle(m) && emit) this._emit({ op: 'edit', id: m.id, fields: { permission: p } });
        return;
      }
    }
    if (emit) { try { global.__vsEvent?.('cli-late-allow-unmatched', reason); } catch {} }   // r1296 (3): once, live — a rebuild re-reads the same record
  }

  /** (r1257 (a)) A late Allow still WAITING when the turn ends — an interrupted turn, an error result, a program that never followed up —
   *  or when the conversation stops says the truth: the agent never said whether it ran. A later word of the program still wins (a
   *  not-run record, the call's own result). The cards that wait are kept in a set (no walk of the whole chat per turn). */
  _endLateWaits(emit) {
    if (!this._lateWaiting || !this._lateWaiting.size) return;
    for (const id of [...this._lateWaiting]) {
      const m = this.messageIndex.get(id), p = m && m.permission;
      if (!p || !p.late || p.late.state !== 'waiting') { this._lateWaiting.delete(id); continue; }   // only a card that STILL waits
      p.lateUnsaid = true;
      if (this._lateSettle(m) && emit) this._emit({ op: 'edit', id: m.id, fields: { permission: p } });
    }
  }
  /** THE CONVERSATION STOPPED: its waiting late Allows say so — src/server/main-asks.js forget (the kill and exit paths), and the
   *  View History road of a stopped conversation (src/ws-handler.js), so a reload of a dead conversation says it too (r1296 (2)).
   *  A helper that waits for its own helpers ends there as well (B-939e). */
  endLateAllows(emit = true) { this._endLateWaits(emit); this._endHelperWaits(emit); }

  /** THE ONE JUDGE of a late Allow (B-9ff2's remainder): re-reads the card — our answer, the cancel's statement, the not-run record, the
   *  call's own result — every record calls it, live or rebuilt; true when the card's late state changed (the caller emits). */
  _lateSettle(m) {
    const p = m && m.permission;
    if (!p) return false;
    const res = Array.isArray(m.content) && m.content[0] && m.content[0].type === 'tool_result' ? m.content[0] : null;
    const late = lateAllowOf(p, res);
    if (late && late.state === 'waiting') (this._lateWaiting || (this._lateWaiting = new Set())).add(m.id); else if (this._lateWaiting) this._lateWaiting.delete(m.id);
    const was = p.late || null;
    if ((was && was.state) === (late && late.state) && (was && was.reason) === (late && late.reason)) return false;
    if (late) p.late = late; else delete p.late;
    return true;
  }

  _processControlCancel(raw, emit) {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      if (m.permission?.requestId === raw.request_id) {
        // B-9ff2 step 3 (the coordinator's ruling r180): the CLI WITHDREW the request — nobody denied it. The card says what happened in
        // the words the other order already uses (a cancelled-turn result first: «Not run — the request was withdrawn or the turn ended
        // before an answer»), whichever of the two records comes first; «Denied» only when somebody denied. As a helper's ask, the
        // withdrawal stands over an answer of ours (the CLI dropped it); a call that already RAN and was stopped keeps «stopped».
        // …unless the call's own result is already here and PROVES it ran (ok, or stopped while it ran — the follow-up, r237): the
        // result's word stands, whichever of the two came first
        const res = Array.isArray(m.content) && m.content[0] && m.content[0].type === 'tool_result' ? m.content[0] : null;
        const ran = !!res && (res.status === 'ok' || res.stoppedWhileRunning === true);
        // B-3082 (2.1.335): the program let the call run by itself — a rule or the mode allows it now, no answer was read. THE ASK TABLE's let-run
        // row, as on a helper's card: it says who; a person's own Allow that was there first keeps its plain word, a Deny came too late, and a call
        // whose own result said that it never ran stays so. No late Allow either (`letRun`): the call waits for no answer
        const p = m.permission, letBy = letByOf(raw);
        if (letBy) {
          p.letRun = true;
          if (noteLetRun(p, p.resolved === 'cancelled' ? p.resolved : LET_AFTER[p.answer] || ASK_INITIAL, 'let-run', letBy) && p.resolved !== 'stopped') p.resolved = 'allowed';
        } else if (m.permission.resolved !== 'stopped' && !ran) m.permission.resolved = 'cancelled';
        // B-9ff2's remainder: a cancel that STATES the late-Allow road (2.1.328's takes_late_allow) makes an Allow of ours that crosses it
        // a late Allow; a cancel without the field (an older program) states nothing, and the card stays as today
        if (typeof raw.takes_late_allow === 'boolean') m.permission.lateAllowStated = true;   // its value is not judged: read by name only (no describe text)
        this._lateSettle(m);
        if (emit) this._emit({ op: 'edit', id: m.id, fields: { permission: m.permission } });
        break;
      }
    }
    // the CLI WITHDREW a helper's ask (measured: `stop_task` on a helper whose ask
    // was pending ⇒ control_cancel_request) — its card says the helper was stopped
    const by = letByOf(raw);   // …or let its call run (B-3082): the table's let-run row
    this._settleHelperAsk(raw.request_id, by ? 'let-run' : 'withdraw', emit, by); // the table's withdraw row (overrides our own answer)
    this._dropStashedAsk(raw.request_id);
  }
}

/** What a tool block carries when its result is one of the program's own sentences for a call that ended without a result (row B-1b6a): the name of
 *  that end, `endedWhy` (src/permission-outcome.js ROW_ENDS), and nothing for any other result. */
const endMark = (text, isError) => { const why = callEndWhy(text, isError); return why ? { endedWhy: why } : {}; };
/** …and what it carries when the result itself proves a No (row B-e711): `refused`, and `staleBy` where that No was VibeSpace's own to a step that
 *  went stale while the person drove the browser. The request on a card says the same and more, but a conversation's file holds no request. */
const refusalMark = (text, isError) => { const said = refusalAnswer(text, isError), staleBy = said === null ? null : staleFromDenyMessage(said); return said === null ? {} : { refused: true, ...(staleBy ? { staleBy } : {}) }; };
/** …and what a request carries whose outcome reads `unknown`: the sentence's head (the drift card's lookup) and, where the table knows it, why */
const unknownMarks = (text) => ({ unknownHead: outcomeHead(text), ...endMark(text, true) });

// A LATE ALLOW SAYS WHAT BECAME OF IT (B-9ff2's remainder — the coordinator's r1210, lane bl-ci, 2026-11-21). A person's Allow that
// reaches Claude Code after it moved on — it crossed the CLI's cancel (either record first), or the CLI says it came too late — is a
// LATE Allow. 2.1.328 states what it did with one: its cancel carries `takes_late_allow`, and `system/late_allow_not_run` gives «why no
// late Allow runs the call». The card says the program's truth: NOT RUN (that record), RAN (the call's own result proves it: ok, or
// stopped while it ran), and until either, WAITING on the program — never «Allowed» as if done. No guess where the program is silent:
// a cancel without the field (an older program) and no not-run record keep today's card. PURE → { state, reason? } | null.
// THE CALL'S OWN RESULT IS THE LAST WORD (r1257): a not-run mark and that call's good result on the same ask read «ran». A wait the turn's
// end (or the conversation's stop) closed reads UNSAID — «the agent never said whether it ran» — until a later word of the program.
function lateAllowOf(perm, res) {
  if (!perm || perm.answer !== 'allow') return null;   // only a card the person ALLOWED
  if (perm.letRun) return null;                        // the call ran by a rule or the mode (B-3082): what became of our answer is no word on it
  const ran = !!res && (res.status === 'ok' || res.stoppedWhileRunning === true);
  if (perm.lateNotRun) return ran ? { state: 'ran' } : { state: 'not-run', reason: perm.lateNotRun };
  if (!perm.lateAllowStated) return null;              // no cancel that states the late-Allow road: today's card
  if (ran) return { state: 'ran' };
  return perm.lateUnsaid ? { state: 'unsaid' } : { state: 'waiting' };
}

// THE DRIFT LEDGER (lane record-oracle-2-1-296; since lane drift-card-restore BESIDE the chat card, owner 2026-10-15): a KNOWN record
// that grew a field is a row here, per conversation (the record's own session id, so the live normalizer, a history rebuild and a
// transcript read land on ONE row) and shape, listed by ⚙ Diagnostics (GET /api/telemetry/summary → driftLedger). Both harnesses
// write it (the codex normalizer imports noteFieldDrift). Bounded: 100 conversations (the least recently drifted leaves first) × 32
// shapes; ONE redacted sample per row (≤ 8 KB, the latest — refreshed when the fields grow or 30 s after the last); a record is counted
// once by its record key (a rebuild re-reads the same records; the first 2000 keys per row are remembered).
const DRIFT_LEDGER = new Map(); // conversation → Map(shape → row)
const LEDGER_CAP = Object.freeze({ conversations: 100, shapes: 32, sampleChars: 8192, keys: 2000, sampleEveryMs: 30000 });
/** 主开发 r9142 (2) / r9225 (1): the ONE card for the hub's stand-in of a record past the line bound (src/transcript-folds.js
 *  LINE_BOUND), whatever the harness — the Claude and the Codex managers both draw it from here */
function notReadBlock(raw) {
  const mib = Math.round((Number(raw && raw.bytes) || 0) / 104857.6) / 10;
  return { type: 'harness_informational', text: `A record of ${mib} MiB is not shown here: it is too large to read. The messages before and after it are shown.`, level: 'notice', say: 'record-not-read', params: { mib } };
}
/** B-437e unit 1 B1: where a Codex history begins after its beginning (src/codex-session-store.js gapRecord) — the same notice line, in the
 *  first place: 'missing' = the file that holds the earlier part was not found, 'depth' = a bound ended the walk; 'unread' stands where
 *  the file lies that is here and could not be unpacked (B2) */
const NOT_HERE = { missing: 'This conversation begins earlier: the file that holds that part was not found.', depth: 'This conversation begins earlier: it was rewound or forked too many times to read it all here.', unread: 'A part of this conversation is missing here: the file that holds it could not be read.' };
function earlierNotHereBlock(raw) {
  const why = raw && Object.hasOwn(NOT_HERE, raw.why) ? raw.why : 'missing';
  return { type: 'harness_informational', text: NOT_HERE[why], level: 'notice', say: 'earlier-not-here', params: { why } };
}
/** B-1309 step A: a paired machine's file became another one and did not land here — what is above this line is this hub's last copy, as it
 *  stood (src/copy-stands.js standsRecord). `large`: past the fetch's bound (no try is promised); `part`: one file of several */
const COPY_STANDS = {
  large: 'The file of this conversation on {machine} was replaced or rewritten, and it is too large to fetch whole. What shows here is this hub\'s last copy, as it stood before; it no longer matches that file.',
  waits: 'The file of this conversation on {machine} was replaced or rewritten, and the new one has not reached this hub yet. What shows here is this hub\'s last copy, as it stood before; it no longer matches that file.',
  largePart: 'The file this part of the conversation comes from was replaced or rewritten on {machine}, and it is too large to fetch whole. What shows above is this hub\'s last copy of it, as it stood before; it no longer matches that file.',
  waitsPart: 'The file this part of the conversation comes from was replaced or rewritten on {machine}, and the new one has not reached this hub yet. What shows above is this hub\'s last copy of it, as it stood before; it no longer matches that file.',
};
function copyStandsBlock(raw) {
  const large = !!(raw && raw.large), part = !!(raw && raw.part), host = String((raw && raw.host) || '').slice(0, 80);
  return { type: 'harness_informational', text: COPY_STANDS[(large ? 'large' : 'waits') + (part ? 'Part' : '')].replace('{machine}', host || 'its machine'), level: 'notice', say: 'copy-stands', params: { large, part, host } };
}
/** row B-8656: the line between two conversations of one chat; `id`: the one before it, `name`: as it was called when it was left, `of`: the one that begins behind it, `begun`: farther up than this line stands (src/normalizers.js convertWithCards) */
function clearedBlock(raw) {
  const b = (raw && raw.before) || {}, id = String(b.id || '').slice(0, 128), name = String(b.name || '').slice(0, 300);
  const begun = !!raw && raw.begun === true, of = String((raw && raw.of) || '').slice(0, 128);
  return { type: 'harness_informational', text: `${begun ? 'This conversation began at a clear' : 'Cleared'}. Before it: ${name || id}`, level: 'info', say: 'cleared', params: { id, name, of, ...(begun ? { begun } : {}) } };
}
function noteFieldDrift({ conversation, harness, shape, fields, cli, raw, recordKey }) {
  const conv = String(conversation || '?').slice(0, 80);
  const rows = DRIFT_LEDGER.get(conv) || new Map();
  DRIFT_LEDGER.delete(conv); DRIFT_LEDGER.set(conv, rows); // most recently drifted last
  if (DRIFT_LEDGER.size > LEDGER_CAP.conversations) DRIFT_LEDGER.delete(DRIFT_LEDGER.keys().next().value);
  const now = Date.now();
  let row = rows.get(shape);
  if (!row) {
    if (rows.size >= LEDGER_CAP.shapes) return;
    row = { harness, shape: shape.replace(/^[a-z]+:[a-z]+:/, ''), fields: [], cli: null, count: 0, firstTs: now, lastTs: now, sample: '', sampleTs: 0, keys: new Set() };
    rows.set(shape, row);
  }
  if (recordKey && row.keys.has(recordKey)) return; // the same record, re-read
  if (recordKey && row.keys.size < LEDGER_CAP.keys) row.keys.add(recordKey);
  row.count++;
  row.lastTs = now;
  if (cli) row.cli = String(cli).slice(0, 40);
  const grew = fields.filter((f) => !row.fields.includes(f));
  row.fields.push(...grew);
  if (grew.length || now - row.sampleTs >= LEDGER_CAP.sampleEveryMs) { row.sample = unknownFieldsSample(raw).slice(0, LEDGER_CAP.sampleChars); row.sampleTs = now; }
}
/** The ledger's rows, the most recently drifted first (⚙ Diagnostics). */
function driftLedgerRows() {
  const out = [];
  for (const [conversation, rows] of DRIFT_LEDGER) for (const r of rows.values()) out.push({ conversation, harness: r.harness, shape: r.shape, fields: [...r.fields], cli: r.cli, count: r.count, firstTs: r.firstTs, lastTs: r.lastTs, sample: r.sample });
  return out.sort((a, b) => b.lastTs - a.lastTs);
}

MessageManager._seenUnknownSubtypes = new Set();
MessageManager._seenShapeDrift = new Set(); // telemetry `harness-shape-drift` once per process per shape (§3)
/** Background-launch ACK → task identity, PURE (2.368.30, owner: "很多
 *  subagent任务你没识别出来"). task_started/task_progress/task_notification
 *  are LIVE-STREAM-ONLY subtypes — a 602MB field transcript carries ZERO —
 *  so anything derived from them dies on the first resume. The launch ack
 *  itself names the task; both the normalizer and session-store's taskState
 *  scan derive from IT (one parser, no twin). */
/** The CLI's task_type vocabulary (`local_workflow`, `local_bash`, `local_agent` on
 *  2.1.274's system/task_started + background_tasks_changed) → the ONE type our
 *  cards and chips gate on (2.369.139, inc-muc1hfeg-0qn2 "有个workflow卡片没有展示细节":
 *  task_started lands BEFORE the launch ack, stamped `local_workflow`, and the
 *  chat view's live re-render gate compared it with 'workflow' — every live
 *  task_progress was dropped until a reload rebuilt the card from the server's
 *  normalizer). Unknown values keep their spelling minus a `local_` prefix. */
const TASK_TYPE_MAP = Object.freeze({ local_workflow: 'workflow', workflow: 'workflow', local_bash: 'command', bash: 'command', command: 'command', local_agent: 'agent', agent: 'agent' });
function normalizeTaskType(t) {
  const s = typeof t === 'string' ? t.trim() : '';
  if (!s) return null;
  return TASK_TYPE_MAP[s] || s.replace(/^local_/, '');
}
/** …and the SHORT id a Workflow's launch answer gives beside its run id, on its first line («… Task ID: w1»): the one its start, its records and the
 *  program's lists name. With its start gone from the output ring, a list that named the task found no card by it, and closed the row it named. */
const launchTaskId = (toolName, resultText) => (toolName === 'Workflow' ? (/^[^\n]*\bTask ID:\s*([\w-]+)/.exec(String(resultText || '')) || [])[1] || null : null);
function parseBackgroundLaunch(toolName, input, resultText) {
  const txt = String(resultText || '');
  if (toolName === 'Agent' && /^Async agent launched/.test(txt)) {
    return { id: txt.match(/agentId:\s*([a-z0-9]+)/)?.[1] || null, type: 'agent', description: String(input?.description || '').slice(0, 120) };
  }
  if (toolName === 'Workflow') {
    const rid = txt.match(/Run ID:\s*(wf_[\w-]+)/)?.[1];
    if (!rid) return null;
    // 2.369.136 (owner: "这个workflow没有展示正确的名称"): a run launched through
    // `scriptPath` has no `input.name` and the ack is "Workflow launched in
    // background… Summary: <meta.description>" — the name is the Summary line,
    // then the inline script's `meta.name`, then the script file's basename.
    const nm = workflowNameFromAck(input, txt) || 'workflow';
    // the chip needs a SHORT name (owner: "这个任务名称是不是太长了"): the ack's
    // Summary line is the run's whole description — keep it whole as `summary`
    // and derive the label: the leading id-like token before ':' / ' — ' when
    // it reads like a name (≤ 40 chars, no spaces), else the first clause cut
    // at a word boundary near 48 chars.
    return { id: rid, type: 'workflow', description: shortWorkflowName(nm), summary: String(nm).slice(0, 300) };
  }
  const bg = txt.match(/^Command running in background with ID:\s*([\w-]+)/);
  if (bg) return { id: bg[1], type: 'command', description: String(input?.description || input?.command || '').slice(0, 120) };
  return null;
}

// peerDisplayName is shared with the codex normalizer (design-harness-plugins
// §1 P1): the server frames it parses are backend-neutral text, and a codex
// rollout copy of a peer message carries ONLY that text.
/** PURE: the CLI's `workflow_progress` list (task_progress records of a Workflow run —
 *  `{type:'workflow_phase', index, title}` and `{type:'workflow_agent', index, label,
 *  phaseIndex, phaseTitle, agentId, model, state, lastToolName, lastToolSummary,
 *  attempt, startedAt, promptPreview}`) → `{phases:[{index,title}], agents:[…]}` with
 *  every string bounded (agent-authored text) and the prompt preview dropped (the
 *  card never shows it). null when the payload carries no tree (heartbeat) — the
 *  caller keeps what it already has. */
function normalizeWorkflowProgress(list) {
  if (!Array.isArray(list) || !list.length) return null;
  const s = (v, n) => (typeof v === 'string' && v ? v.slice(0, n) : null);
  const i = (v) => (Number.isFinite(v) ? v : null);
  const phases = [], agents = [];
  for (const e of list) {
    if (!e || typeof e !== 'object') continue;
    if (e.type === 'workflow_phase') phases.push({ index: i(e.index), title: s(e.title, 80) });
    else if (e.type === 'workflow_agent') {
      if (agents.length >= 200) continue;
      agents.push({ index: i(e.index), label: s(e.label, 80), phaseIndex: i(e.phaseIndex), phaseTitle: s(e.phaseTitle, 80), agentId: s(e.agentId, 32), model: s(e.model, 40), state: s(e.state, 24), lastToolName: s(e.lastToolName, 40), lastToolSummary: s(e.lastToolSummary, 120), attempt: i(e.attempt), startedAt: i(e.startedAt) });
    }
  }
  if (!phases.length && !agents.length) return null;
  phases.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return { phases, agents };
}

/** The WHOLE unknown record, pretty-printed, for the card's expander (owner: "展开可以看到这个 event 的所有信息"); bounded at 64 KB so a pathological record cannot balloon the chat. */
function unknownRecordJson(raw) {
  try {
    const s = JSON.stringify(raw, null, 2);
    if (typeof s !== 'string') return '';
    return s.length > 65536 ? s.slice(0, 65536) + '\n… (truncated at 64 KB)' : s;
  } catch { return ''; }
}

// Top-level record types the normalizer DELIBERATELY ignores (2.369.119): the
// SERVER consumer owns the live ones (src/server/stdout/claude-stream-json.js
// handles them before/beside feedLive), the transcript bookkeeping ones carry
// no conversation (2026-09-20 census of 30 transcripts + every live buffer).
// Anything NOT here and not in _processMessage's switch is an unknown-record
// card — adding a type here is a DECISION that it deserves no card.
/** B-60a0 U3 / U4: THE NOTICE's FACTS as a normalizer keeps them — bounded (the sender is another party's text), each fact by name; ONE
 *  reader (src/codex-message-manager.js draws Codex's notice through it). → the facts, or null (not a jump's notice) */
function jumpNoticeFacts(j) {
  if (!j || typeof j !== 'object' || !['now', 'kill', 'gap'].includes(String(j.level))) return null;
  const back = Array.isArray(j.back) ? j.back.filter((b) => b === 'goal' || b === 'add-dir' || b === 'mode' || b === 'goal-paused' || b === 'goal-kept' || b === 'goal-resumed') : [];   // r13983 N7: «the mode» the notice names rides its facts too; U4: «goal-paused» (r14081 R5 (b))
  const lost = ['bound', 'stop', 'removed', 'ended', 'goal', 'unstarted', 'restart', 'held', 'link', 'refused'].includes(j.lost) ? j.lost : null;   // r13973 J6: a jump it was told about did not run (U4: «unstarted», r14081 R1; «held», r14967 C2)
  return { level: String(j.level), sender: String(j.sender || '').slice(0, 120), ...(typeof j.cliName === 'string' && j.cliName ? { cliName: j.cliName.slice(0, 40) } : {}), noList: !!j.noList, ...(back.length ? { back } : {}), ...(lost ? { lost } : {}), ...(j.unsure === true ? { unsure: true } : {}), ...(j.held === true ? { held: true } : {}), ...(j.stayed === 'no-exit' || j.stayed === 'no-resume' || j.stayed === 'unrun' || j.stayed === 'queued' ? { stayed: j.stayed } : {}), ...(j.cmdRunning === true ? { cmdRunning: true } : {}) };   // r14198 F1 / F2; r14243 «unrun»
}
const KNOWN_IGNORED_RECORD_TYPES = new Set([
  // live stream, consumed by the server consumer
  'tool_progress', 'set_in_progress_tool_use_ids', 'rate_limit_event', 'compact_progress', 'command_lifecycle', 'stream_event', 'keep_alive',
  '_letters',   // row B-f955: letters of a text that is being written (src/claude-letters.js), never a record
  '_fence',   // B-cd4b: a wrapper's answer to a restoring hub's fence (src/said-journal.js) — the catch-up's mark, never content
  '_stdin_ack', '_stdin_nack', '_remote_state',   // _stdin_nack: a torn stdin line's receipt (lane human-cli r2) — its warning is a system/informational record
  'conversation_reset',   // row B-8c35: a chat's /clear, or a plan accepted with a fresh start: which conversation the window runs from here on (claude-stream-json reads it); what it cleared stays in the window's view
  'webui_hold',   // on hold: the wrapper's word that a hold began or ended, and what it cost (src/program-hold.js): the hub's team half reads it, never a conversation row
  'peer_result', 'jump_result', 'jump_restart', 'prompt_cut',   // B-60a0 U3: the chat wrapper's jump answers — money and the CLI's identity (claude-stream-json reads them), never a conversation row
  // transcript bookkeeping (JSONL-only rows the CLI writes beside the conversation)
  'custom-title', 'agent-name', 'permission-mode', 'mode', 'atis-latch', // (pr-link is ROUTED since 2026-09-21 — the same fact as system/code_change_published; last-prompt since B-437e: a rewound:true row is the CLI's rewind anchor)
  'file-history-snapshot', 'file-history-delta', 'cost-state', 'summary', 'progress',
  // the CLI's REQUEST REPLAY rows (lane claude-steer-inject r5, read off the strings of 2.1.288–2.1.312 and MEASURED in every
  // 2.1.308 / 2.1.312 transcript of a loopback-mock run): each API request the CLI sends is written as `api-request` (its
  // params, by hash) + `api-request-shape` (the system prompt and tools, once per hash) + `api-request-blob` (each message,
  // once per hash) so the CLI can replay it. Gated by CLAUDE_CODE_ELEGANT_MEADOW / the tengu_elegant_meadow flag — default
  // OFF through 2.1.296, ON since 2.1.307 — JSONL only, never on stdout. A copy of the request, never a conversation row.
  'api-request', 'api-request-shape', 'api-request-blob',
  // `tools-used` {tools:[names]} (2.1.312 — the strings of 2.1.308 have no writer; MEASURED in every 2.1.312 transcript that
  // ran a tool): the names of the tools the session has used, re-written when the set grows (tengu_silly_shore, default on).
  // The tool cards are the chat's record of what ran.
  'tools-used',
  // the /design canvas session's own bookkeeping (corpus-verified 2026-09-22 by a read-only grep:
  // ONE 2.1.238 transcript, 60 rows — artifact-autoreact-ledger 52 / frame-link 5 /
  // artifact-comment-monitor 3). Each names artifacts or a canvas frame by id + url and carries no
  // conversation text; the design itself reaches the user through the published page, never a card.
  'artifact-autoreact-ledger', 'frame-link', 'artifact-comment-monitor',
  // …and every other kind the program's own table names (row B-6455), each with its reason in src/record-shape.js
  ...Object.keys(TRANSCRIPT_KINDS),
  ...Object.keys(RUN_KINDS),   // …and those a recorded run of a build without source text showed beside them
]);
// System subtypes that trip the breadcrumb but are NOT worth a card: seen in the
// 2026-09-20 census and judged bookkeeping. (thinking_tokens = a per-turn count
// the CLI pushes ~30× a turn; the others are lists the CLI keeps for its own
// panels.) A subtype the census has never seen stays a card.
const KNOWN_IGNORED_SYSTEM_SUBTYPES = new Set([
  'thinking_tokens', 'hook_started', 'compact_boundary', 'success',
  // design-unknown-records (2026-09-21) — decisions, each with its reason:
  'api_error',              // history-only twin of the live api_retry (which already drives the "API retrying (n/10)" spinner label); 529/429/503 retries deserve no card. The transcript rows are NOT consumed for side effects (a days-old 401 must not evict today's pool member; the live api_retry twin fires on the first request of any resume) — session-brain's noteApiErrorAuth is a FORWARD-COMPAT consumer for the stream twin the binary declares and no census has observed
  'microcompact_boundary',  // legacy 2.1.2xx micro-compaction marker (not in the 2.1.274 SDK union); the REPL renders nothing for it
  'vcs_state_changed',      // card-less BY DESIGN: the server consumer owns it (session-vcs broadcast → the session card's git chip, the explorer refresh, the Session Properties timeline); a card per push/commit would be noise in the flow
  // 2026-09-22 (CLI 2.1.280 pass), each corpus-verified by a read-only grep before it was declared:
  'scheduled_task_fire',    // a /loop (cron) timer firing — "resuming /loop wakeup (<time>)"; the harness's own bookkeeping: the turn it opens renders as itself, the fire line adds nothing (transcript 2.1.118, 1 row; in the 2.1.280 SDK union). Was wrongly listed as declared-upstream-unseen, so a /loop history rendered a red Unknown-event card
  'bridge_status',          // the TUI's "/remote-control is active" banner (transcript 2.1.81, 11 rows; NOT in the SDK union — record-shape CORPUS_ONLY_SUBTYPES); VibeSpace never runs the remote-control bridge
  // 2026-10-05 (CLI 2.1.288, lane session-title-record): the CLI names the session itself — card-less BY DESIGN (the quiet
  // choice: the name IS the surface — the sidebar row, the window title and the taskbar follow it; a "named …" note in the
  // flow would repeat it). The server consumer owns it: session-brain noteSessionTitle → `cliTitle` (src/session-name.js)
  'session_title_changed',
  // 2026-10-07 (CLI 2.1.288, lane cli-2-1-288-records — each read off the 2.1.288 zod union, scripts/fixtures/claude-cli/2.1.288.json):
  'session_metadata',       // the cloud session's metadata push — today only `artifacts` (frame links {url,title,kind:'frame'}); no model / cwd / version in it, so nothing for the status bar: card-less
  'ui_toast',               // the plugin UI host: a PLUGIN's $.ui.toast line {plugin,text,timeout_ms} — the ONE call site; no severity field, the CLI's own errors never ride it (they are notification / informational). Card-less: the chat is not the CLI's TUI
  'ui_status',              // the plugin UI host: a plugin's pinned status line (null clears) — card-less
  'ui_log',                 // the plugin UI host: a plugin's log line — card-less
  'ui_invalidate',          // the plugin UI host: re-render request for mounted plugin panes — card-less
  'ui_scroll',              // the plugin UI host: scroll a plugin pane — card-less
  'ui_focus',               // the plugin UI host: move the focus ring in a plugin pane — card-less
  // 2026-10-15 (CLI 2.1.296, lane record-oracle-2-1-296 — read off the 2.1.296 zod union, scripts/fixtures/claude-cli/2.1.296.json):
  'permission_check_status', // {tool_use_id, agent_id?, status: checking|done} — a tool call's permission check has waited ~4 s / that wait is over: a pulse with no words, BEFORE any ask exists (the permission card is the control_request); the tool card already shows the call running — card-less
  'ui_panes',               // the plugin UI host's pane list (spelled in 2.1.288, NOT in its union — record-shape CORPUS_ONLY_SUBTYPES). All ui_* reach a LOCAL stream-json session whenever a plugin drives the UI host (the gate — 2.1.288 zi(), read again on 2.1.307–2.1.314 as Yd() — asks for an attached client only on a REMOTE transport); card-less: plugin UI the chat does not host
  // 2026-10-30 (CLI 2.1.314, lane cli-2-1-314-records — read off the 2.1.314 zod union, scripts/fixtures/claude-cli/2.1.314.json):
  // 2026-11-09 (CLI 2.1.321, lane fable-52-cli-321 — read off the 2.1.321 zod union, scripts/fixtures/claude-cli/2.1.321.json):
  'ui_notify',              // the plugin UI host: a PLUGIN's notification {plugin, source, title, text, key?, delay_ms? | at?, until_back?, rewritten} — sent through the same gate as ui_toast; card-less: VibeSpace hosts no plugin UI, and a plugin's words must never pass for the app's own
  'ui_notify_cancel',       // the plugin UI host: take back a ui_notify by source + key (no key: the engine dropped the plugin) — card-less with it
  'ui_placed',              // the plugin UI host: the conversation's PLACED rows {rows:[{plugin, id, request_id, after_uuid?}]} (where each «Placed» ui_render sits) — a LOCAL stream-json session gets one whenever a plugin calls $.ui.place (2.1.314 Yd()); card-less: display-only (the binary: «no message carries these rows»), drawn only by a ui_render surface, which VibeSpace does not serve
  // 2026-11-20 (CLI 2.1.328, B-9ff2 step 2, lane bl-ci — read off the 2.1.328 zod union, scripts/fixtures/claude-cli/2.1.328.json; the hosted runner's build):
  'shell_cwd',              // {cwd}: the folder a PostToolUse hook on the call is given («treat it as data») — card-less: no consumer yet (nothing here reads a hook's folder)
  'task_list_statuses',     // {statuses: [{id, status: pending | in_progress | completed}]}: the task list's statuses — card-less: no consumer yet (the chat draws the task tools' calls as calls)
]);

module.exports = { notReadBlock, earlierNotHereBlock, copyStandsBlock, jumpNoticeFacts, turnOpenerOf, turnByForAsk, splitToolResultContent, pictureBaseOf, pictureOrdinalsOf, PICTURE_N0, toolResultText, MessageManager, classifyResultError, parseBackgroundLaunch, normalizeTaskType, TASK_TYPE_MAP, peerDisplayName, peerOriginOf, applyPeerOrigin, userRecordOf, pageImagesOf, queuedRecordOf, PEER_RECORDED, RECORD_KEY, initFrameFacts, commandNames, normalizeWorkflowProgress, HANDLED_SYSTEM_SUBTYPES, KNOWN_IGNORED_RECORD_TYPES, KNOWN_IGNORED_SYSTEM_SUBTYPES, unknownRecordJson, noteFieldDrift, driftLedgerRows, lateAllowOf };
