'use strict';
// RECORD SHAPE — the schema oracle for KNOWN record types (docs/design-unknown-records.md §3,
// 2026-09-21). PURE: imports nothing; CJS so the client bundle, the daemon bundle and node tests
// carry the same table.
//
// WHY: the fall-back card (2.369.120) catches a record TYPE VibeSpace has never seen — nothing caught
// a KNOWN type growing a FIELD. The live buffers already carried three the 2.1.274 SDK schema does not
// declare (system/init.messaging_socket_path, task_started.owned_by_subagent,
// task_progress.workflow_progress) and the product silently depends on the third. Owner ruling (b):
// "除了未知事件本身，也得注意如果已知事件类型具有未知参数也得有所记录和提醒".
//
// MODEL: SHAPES[key] = { known:Set, ignored:Map<field,reason>, enums:{field:Set}, nested:{field:spec},
// blocks?:Set }, key = <harness>:<carrier>:<shape>.
//   · CARRIERS ARE SEPARATE: the claude wire is snake_case (`duration_ms`), the transcript row is
//     camelCase (`durationMs`) inside an envelope — a transcript row is never judged by the stream
//     schema. An undeclared (carrier, shape) is NOT judged at all: an unknown TYPE already has its own
//     card, and judging it against nothing would flag every field.
//   · DEPTH: the top level plus the DECLARED nested objects only (rate_limit_info, unifiedWindows,
//     compact_metadata, usage, error, info, rate_limits…). `user`/`assistant` are judged by their
//     content-block `type` only — the API message body is the vendor's, not the harness's.
//   · ENUM DRIFT is informational: the binary itself says "treat an unrecognized kind exactly like a
//     recognized one", so handlers keep running and only the card fires.
//   · A field is NEVER deleted from `known` (old transcripts replay) — only moved to `ignored` with a
//     reason, exactly like the record lists in the normalizers.
//   · ENVELOPES and the VibeSpace-own wrapper fields ("ours") are declared groups, never drift.
//
// EVERY claude stream row below is VERBATIM from the 2.1.274 binary's zod union (dumped by
// scripts/test-record-shape.mjs §4's extractor — the same walk over `u({type:R("…")…})` that produced
// the design's census; since 2.1.281 the minifier spells it `d({type:R(…)`, so the extractor reads the
// helper names off an anchor instead of spelling them); the fields 2.1.280 and 2.1.281 added sit in each
// shape's `ignored` map with a reason (a shape NEW in a later build carries that build's declaration as
// `known`; 2.1.288's / 2.1.296's / 2.1.306's / 2.1.307's / 2.1.312's fields sit in FIELDS_288 / FIELDS_296 / FIELDS_306 / FIELDS_307 / FIELDS_312 / FIELDS_319 / FIELDS_321 / FIELDS_328 / FIELDS_332 / FIELDS_335; 2.1.314 added none), and the oracle runs STRICT against the pinned builds (SCHEMA_CLI_VERSIONS); `uuid`/`session_id` ride
// the stream envelope and are omitted per row. Corpus-
// only fields (seen live, undeclared upstream) are appended in CORPUS_KNOWN with a note.

const asSet = (a) => new Set(a || []);
function sh(known, extra = {}) {
  const spec = { known: asSet(known), ignored: new Map(Object.entries(extra.ignored || {})), enums: {}, nested: {}, blocks: extra.blocks ? asSet(extra.blocks) : null };
  for (const [f, vals] of Object.entries(extra.enums || {})) spec.enums[f] = asSet(vals);
  for (const [f, sub] of Object.entries(extra.nested || {})) spec.nested[f] = sub;
  return spec;
}

// ── Envelopes + "ours" ────────────────────────────────────────────────────────────────────────────
const ENVELOPES = Object.freeze({
  // the claude JSONL row around a record (never on stdout)
  'claude:transcript': asSet(['parentUuid', 'logicalParentUuid', 'isSidechain', 'isMeta', 'timestamp', 'level', 'userType', 'entrypoint', 'cwd', 'sessionId', 'version', 'gitBranch', 'slug', 'promptId', 'requestId', 'uuid', 'agentId', 'isCompactSummary', 'isVisibleInTranscriptOnly', 'toolUseResult', 'sourceToolAssistantUUID', 'sourceToolUseID', '__line']),
  // every stream-json record carries the first two (the binary puts them on every shape). `written_at` since 2.1.335 (row B-6455), on 71 shapes at
  // once: «when the process wrote this message to stdout as a stream-json line», UTC, on that process's clock, only on a message that bears no
  // timestamp of its own; absent from older builds. The envelope's, so it is said here once and not on each row. No reader: a card's time is
  // the record's own timestamp, else the hub's clock
  'claude:stream': asSet(['uuid', 'session_id', 'written_at']),
  // the codex rollout line around a payload (+ the reader's provenance tags)
  'codex:rollout': asSet(['timestamp', 'ordinal', 'type', 'payload', 'metadata', '__line', '__threadId']),   // `metadata`: beside each response_item since 0.177 (row B-1970): its place in the history the model is sent, none of it a reader's
});
// VibeSpace-OWN wrapper fields — stamped by chat-wrapper / codex-chat-wrapper / the server on records
// they relay. Excused at every level of every harness: they are not the harness's drift.
const OURS = asSet(['webui_peer', 'webui_queue_id', 'webui_after_commit', 'webui_origin', 'webui_origin_note', 'modelPinned', 'wrapper', 'permissionMode', 'session_name', 'agent_role', 'item_id', 'thread_id', 'turn_id', '_fromWebui', 'promptSource', 'originKind', 'originNote', 'read_via', 'vibespace_fixture_note']);
// …and by CONVENTION every `_`-prefixed key is a VibeSpace-own private marker (`_fromWebui`, the
// reader's `__line` / `__threadId`, a fixture's `_note`) — no harness writes one on a record.
// Every `webui_*` key is OURS by PREFIX, not by list: the wrappers mint new ones
// (2.369.126 r2 — `webui_msg_id` on a codex user record was flagged as drift and
// pushed a red card into every queued send; test-queue-steer caught it in the
// heavy tier). The list keeps the non-prefixed names.
const isOurs = (k) => OURS.has(k) || k.startsWith('webui_') || k.charCodeAt(0) === 95 /* '_' */;

// ── claude: nested specs (the declared depth) ────────────────────────────────────────────────────
// The fields a pinned build declares INSIDE a nested object beyond the hand-declared `known` (lane cli-2-1-307-records: the
// dumps' `nested`, scripts/claude-cli-dump.mjs nestedOf — the flat union never saw them, so 2.1.296's
// rate_limit_info.overageEnabled drew a red card on every rate-limited conversation). Each `ignored` row names the first build
// whose binary declares it (strings of 2.1.287 / 2.1.288 / 2.1.296 / 2.1.306 / 2.1.307) and why nothing reads it.
const NESTED_NOTE = (since, what) => what + ' (' + since + ') — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const OFFER_NOTE = (since, what) => NESTED_NOTE(since, '@internal ' + what + ' — only on a rejected frame of a session the VS Code extension owns; VibeSpace\'s limit card reads status / resetsAt / rateLimitType');
const RATE_LIMIT_INFO = sh(['status', 'resetsAt', 'rateLimitType', 'utilization', 'unifiedWindows', 'overageStatus', 'overageResetsAt', 'overageDisabledReason', 'isUsingOverage', 'overageInUse', 'surpassedThreshold', 'unifiedRateLimitFallbackPercentage'], {
  enums: { status: ['allowed', 'allowed_warning', 'rejected'], rateLimitType: ['five_hour', 'seven_day', 'seven_day_opus', 'seven_day_sonnet', 'seven_day_overage_included', 'overage'] },
  nested: { unifiedWindows: sh(['five_hour', 'seven_day', 'seven_day_overage_included', 'seven_day_opus', 'seven_day_sonnet']) },
  // overageInUse is KNOWN: src/rate-limit-capture.js reads it (the overage inUse flag, after isUsingOverage)
  ignored: {
    overageEnabled: NESTED_NOTE('2.1.296', 'whether usage beyond the plan (extra usage) is turned on for the account (no describe in the binary) — the overage state reads overageStatus / isUsingOverage / overageInUse'),
    rateLimitGraceActive: NESTED_NOTE('≤2.1.287', 'the CLI is inside its own grace period at a limit (no describe) — the limit card reads status / resetsAt'),
    overagePeriodMonthly: NESTED_NOTE('≤2.1.287', '@internal monthly service spend-cap telemetry for the Claude-in-Slack surface (utilization = fraction of the cap)'),
    overagePeriodChannel: NESTED_NOTE('≤2.1.287', '@internal per-Slack-channel spend-cap telemetry for the Claude-in-Slack surface'),
    limitScope: NESTED_NOTE('≤2.1.287', 'which spend limit blocked the request when it is not the member\'s own cap (service | channel | group_pool) — a team / Slack budget; the pool reads the account\'s own windows'),
    errorCode: NESTED_NOTE('≤2.1.287', 'credits_required: the request needs purchased credits (no describe) — the limit card reads status / resetsAt'),
    canUserPurchaseCredits: NESTED_NOTE('≤2.1.287', 'whether the person may buy usage credits (no describe) — VibeSpace offers no purchase'),
    memberSpendLimit: NESTED_NOTE('2.1.328', 'the spend limit set for this MEMBER of a team or organization, by its name (the runner\'s build: no describe read) — the limit card reads status / resetsAt'),
    dailyCapPaused: NESTED_NOTE('2.1.319', '@internal true while usage is paused for the ORGANIZATION (overageDisabledReason then reads as at its monthly cap; this tells the two apart) — the limit card reads status / resetsAt'),
    hasChargeableSavedPaymentMethod: NESTED_NOTE('≤2.1.287', 'whether the account has a saved payment method to charge (no describe) — VibeSpace offers no purchase'),
    usageCreditOffer: OFFER_NOTE('2.1.306', 'a limited-time usage-credit offer for the IDE extension\'s limit banner {kind, headlinePct, daysLeft, label}'),
    adminRequestOffer: OFFER_NOTE('2.1.307', 'the IDE limit banner\'s offer to ask a Team / Enterprise member\'s admin for a higher spend limit {state, label, doneLabel, confirm, confirmPrompt, lastFileFailed, revision}'),
  },
});
const COMPACT_METADATA = sh(['trigger', 'pre_tokens', 'post_tokens', 'cumulative_dropped_tokens', 'duration_ms', 'user_context', 'messages_summarized', 'precomputed', 'pre_compact_discovered_tools', 'preserved_segment', 'preserved_messages'], { enums: { trigger: ['manual', 'auto'] },
  ignored: { pre_compact_artifact_read_versions: NESTED_NOTE('≤2.1.287', '@internal the artifact versions the conversation held before the compaction, replayed on resume — the compaction divider reads trigger / pre_tokens') } });
const TASK_USAGE = sh(['total_tokens', 'tool_uses', 'duration_ms']);
const API_ERROR_ERROR = sh(['message', 'status', 'request_id', 'formatted', 'connection', 'isNetworkDown', 'rateLimits', 'requestId'], {
  // the SDK literal spells the two snake_case (the camelCase pair is the live corpus's); system/api_error is card-less (KNOWN_IGNORED)
  ignored: { is_network_down: NESTED_NOTE('≤2.1.287', 'whether the error was the network being down — system/api_error draws no card (the live api_retry drives the spinner)'), rate_limits: NESTED_NOTE('≤2.1.287', 'the quota-429 headers the retry banner shows {resets_at, rate_limit_type}, null when not a quota 429 — system/api_error draws no card') } });
const SUBAGENT_RETRY = sh(['agent_id', 'attempt', 'max_retries', 'retry_delay_ms', 'error_status', 'error_category']);
// The API message content-block types VibeSpace renders (design §3): user/assistant are judged by
// these only. server_tool_use / web_search_tool_result / web_fetch_tool_result are the vendor's
// server-tool blocks the renderer already folds under search cards.
const CONTENT_BLOCK_TYPES = asSet(['text', 'thinking', 'redacted_thinking', 'tool_use', 'tool_result', 'image', 'document', 'search_result', 'fallback', 'server_tool_use', 'web_search_tool_result', 'web_fetch_tool_result', 'tool_reference']);

// The seven result latency fields 2.1.280 added. The truth, measured 2026-09-22: NOTHING in VibeSpace
// reads any latency field — not these, and not the ttft_ms / ttft_stream_ms / duration_api_ms the
// shape already knew (a grep for ttft over src/ finds only this file); the message meta popup shows
// no latency at all. (The first declaration said "the meta popup shows ttft only" — it never did.)
const LATENCY_UNREAD = 'latency telemetry (2.1.280) — nothing in VibeSpace reads it: no surface shows latency (ttft_ms / duration_api_ms are unread too); declared so the drift card stays quiet — move to known with the first consumer';
// The fields 2.1.281 added (2026-09-23 census, each read off the binary's own describe() text).
const NEW_281 = (what) => what + ' (2.1.281) — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)';
// The fields 2.1.288 added (2026-10-07 census, lane cli-2-1-288-records — scripts/fixtures/claude-cli/2.1.288.json vs 2.1.281.json).
const NEW_288 = (what) => what + ' (2.1.288) — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)';
const TIMING_288 = NEW_288('turn-start / request timing telemetry — nothing in VibeSpace reads latency (see LATENCY_UNREAD)');

const SHAPES = {
  // ── claude STREAM (stdout / the live buffer) — generated from the 2.1.274 binary ──
  "claude:stream:system/init": sh(['agents', 'apiKeySource', 'startup_timing', 'betas', 'claude_code_version', 'cwd', 'tools', 'mcp_servers', 'model', 'permissionMode', 'slash_commands', 'terminal_slash_commands', 'output_style', 'skills', 'plugins', 'plugin_errors', 'plugin_warnings', 'mcp_server_errors', 'fast_mode_state', 'fast_mode_disabled_reason', 'footer_indicator', 'effort', 'capabilities', 'analytics_disabled', 'product_feedback_disabled', 'memory_paths', 'worker_epoch', 'powershell_path', 'cloud_session'], { ignored: { 'scratchpad_path': "the CLI's scratchpad dir (2.1.280) — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)", 'per_turn_effort_active': NEW_281('whether an effort change keeps the prompt cache for this frame\'s model (true: effort rides inside the conversation; false: a change rewrites the cached prefix; absent = unknown) — the effort picker\'s cache-cost hint candidate'), 'view_mode': NEW_281('focus|default — the /focus transcript view (the model is told the user sees only the final message per turn); on headless stream-json inits, the newest frame wins') } }),
  "claude:stream:system/compact_boundary": sh(['compact_metadata', 'logical_parent_uuid', 'historical']),
  "claude:stream:system/status": sh(['status', 'permissionMode', 'compact_result', 'compact_error']),
  "claude:stream:system/post_turn_summary": sh(['summarizes_uuid', 'status_category', 'status_detail', 'needs_action']),
  "claude:stream:system/task_summary": sh(['detail']),
  "claude:stream:system/informational": sh(['content', 'level', 'tool_use_id', 'prevent_continuation']),
  "claude:stream:system/permission_retry": sh(['content', 'commands']),
  "claude:stream:system/stop_hook_summary": sh(['hook_count', 'hook_infos', 'hook_errors', 'hook_additional_context', 'prevented_continuation', 'stop_reason', 'has_output', 'level', 'tool_use_id', 'hook_label', 'total_duration_ms']),
  "claude:stream:system/memory_saved": sh(['written_paths', 'team_count', 'verb']),
  "claude:stream:system/agents_killed": sh([]),
  "claude:stream:system/away_summary": sh(['content']),
  "claude:stream:system/thinking": sh(['content']),
  "claude:stream:system/mirror_error": sh(['error', 'key']),
  "claude:stream:system/api_retry": sh(['attempt', 'max_retries', 'retry_delay_ms', 'error_status', 'error', 'no_response']),
  "claude:stream:system/control_request_progress": sh(['request_id', 'status', 'attempt', 'max_retries', 'retry_delay_ms', 'error_status']),
  "claude:stream:system/model_refusal_fallback": sh(['trigger', 'direction', 'scope', 'original_model', 'fallback_model', 'request_id', 'api_refusal_category', 'saw_cyber_refusal', 'api_refusal_explanation', 'retracted_message_uuids', 'refused_user_message_uuid', 'content']),
  "claude:stream:system/model_refusal_no_fallback": sh(['original_model', 'request_id', 'api_refusal_category', 'api_refusal_explanation', 'refused_user_message_uuid', 'content']),
  "claude:stream:system/model_fallback": sh(['trigger', 'original_model', 'fallback_model', 'content']),
  "claude:stream:system/model_consent_fallback": sh(['choice', 'original_model', 'original_model_name', 'fallback_model', 'persisted_as_default', 'content']),
  "claude:stream:system/file_snapshot": sh(['content', 'snapshot_files']),
  "claude:stream:system/scheduled_task_fire": sh(['content']),
  "claude:stream:system/peer_message_hold": sh(['state', 'message_uuid', 'lane', 'from', 'from_name', 'cause', 'outcome']),
  "claude:stream:system/turn_duration": sh(['duration_ms', 'budget_tokens', 'budget_limit', 'budget_nudges', 'message_count', 'pending_background_agent_count', 'pending_workflow_count']),
  "claude:stream:system/api_error": sh(['error', 'retry_in_ms', 'retry_attempt', 'max_retries']),
  "claude:stream:system/local_command_output": sh(['content']),
  "claude:stream:system/hook_started": sh(['hook_id', 'hook_name', 'hook_event']),
  "claude:stream:system/hook_progress": sh(['hook_id', 'hook_name', 'hook_event', 'stdout', 'stderr', 'output']),
  "claude:stream:system/hook_response": sh(['hook_id', 'hook_name', 'hook_event', 'output', 'stdout', 'stderr', 'exit_code', 'outcome']),
  "claude:stream:system/plugin_install": sh(['status', 'name', 'error']),
  "claude:stream:system/files_persisted": sh(['files', 'failed', 'processed_at']),
  // waiting_on_agents (2.1.335): KNOWN since row B-939e — a helper that ended a turn and waits for helpers it started has NOT ended: its card, the
  // count of what runs and the conversation's own «still at work» stay (src/conversation-facts.js helperWaits). DECLARED by the source, seen in no run
  "claude:stream:system/task_notification": sh(['task_id', 'tool_use_id', 'status', 'reason', 'output_file', 'summary', 'usage', 'resource_links', 'skip_transcript', 'ambient', 'waiting_on_agents']),
  "claude:stream:system/task_started": sh(['task_id', 'tool_use_id', 'description', 'subagent_type', 'is_backgrounded', 'spawn_depth', 'task_type', 'workflow_name', 'prompt', 'skip_transcript', 'ambient']),
  "claude:stream:system/task_updated": sh(['task_id', 'patch']),
  "claude:stream:system/background_tasks_changed": sh(['tasks']),
  "claude:stream:system/feedback_draft_queued": sh(['draft_id', 'draft_type', 'title', 'details_preview']),
  "claude:stream:system/session_state_changed": sh(['state']),
  "claude:stream:system/worker_shutting_down": sh(['reason']),
  "claude:stream:system/turn_handoff_available": sh(['v', 'tools', 'worker_epoch', 'relay_marker'], { ignored: { 'staged_files': 'handoff staging (2.1.280) — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)', 'no_query_first': 'handoff flag (2.1.280) — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)' } }),
  // 2.1.312 (lane claude-steer-inject r3): a cloud worker's report of the asks it inherited and keeps — remote transport only
  "claude:stream:system/inherited_asks_settled": sh(['kept_request_ids']),
  "claude:stream:system/commands_changed": sh(['commands']),
  "claude:stream:system/notification": sh(['key', 'text', 'priority', 'color', 'timeout_ms']),
  "claude:stream:system/task_progress": sh(['task_id', 'tool_use_id', 'description', 'subagent_type', 'usage', 'last_tool_name', 'summary']),
  "claude:stream:system/thinking_tokens": sh(['estimated_tokens', 'estimated_tokens_delta', 'user_message_uuid']),
  "claude:stream:system/memory_recall": sh(['mode', 'memories']),
  "claude:stream:system/elicitation_complete": sh(['mcp_server_name', 'elicitation_id']),
  "claude:stream:system/permission_denied": sh(['tool_name', 'tool_use_id', 'agent_id', 'decision_reason_type', 'decision_reason', 'message'], { ignored: { 'decision_reason_code': 'a coded twin of decision_reason (2.1.280); the card shows the text — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)' } }),
  "claude:stream:system/code_change_published": sh(['provider', 'url', 'repo', 'identifier', 'action', 'branch']),
  "claude:stream:system/vcs_state_changed": sh(['kind', 'cwd', 'branch']),
  "claude:stream:system/dev_intent": sh(['kind', 'trigger']),
  "claude:stream:system/turn_preempted": sh(['reason', 'preempted_by_uuid', 'preempted_message_uuids']),
  "claude:stream:system/cloud_session_delta": sh(['seq', 'changed', 'cloud_session']),
  "claude:stream:system/upgrade_relay_marker": sh(['content']),
  // NEW in 2.1.281 — `known` is that build's own declaration (there is no 2.1.274 row to diff against)
  "claude:stream:system/per_turn_effort_changed": sh(['per_turn_effort_active']),
  // NEW in 2.1.288 (lane session-title-record, B-fbef) — read 2026-10-05 off the artifacts e2e run, verbatim: the CLI
  // names the session itself a few turns in, on the live stream AND in the JSONL (the transcript row below). Card-less
  // (message-manager KNOWN_IGNORED_SYSTEM_SUBTYPES); session-brain noteSessionTitle → `cliTitle`, the name ladder's middle rung
  "claude:stream:system/session_title_changed": sh(['title']),
  // NEW in 2.1.288 (lane cli-2-1-288-records, B-e05e) — each row VERBATIM from the 2.1.288 union (scripts/fixtures/claude-cli/2.1.288.json,
  // `zod` holds the literal). session_metadata: the cloud session's metadata push (today only `artifacts` — frame links), card-less;
  // instruction_size_warning: CLAUDE.md + rules + imports over the model's limit → the dim notice (message-manager HANDLED).
  // The six ui_* are the plugin UI host's wire: a LOCAL stream-json session gets them whenever a plugin drives the host — the gate
  // (2.1.288 `zi()`; read again on 2.1.307–2.1.314 as `Yd()` = stream-json && uiSurfaceChannel && (!remote || an attached client))
  // asks for an attached client only on a REMOTE transport (lane cli-2-1-314-records r2; «VibeSpace attaches none» was wrong);
  // card-less: plugin UI the chat does not host (the chat is not the TUI).
  "claude:stream:system/session_metadata": sh(['metadata'], { nested: { metadata: sh(['artifacts'], { ignored: { goal: NESTED_NOTE('2.1.335', 'the cloud session\'s /goal ({condition, set_at, iterations, last_reason, met}, null once cleared), for a host that keeps a summary without reading the transcript — card-less, as artifacts') } }) } }),
  "claude:stream:system/instruction_size_warning": sh(['total_chars', 'total_limit_chars', 'file_count', 'largest_chars']),
  "claude:stream:system/ui_invalidate": sh(['event', 'instances']),
  "claude:stream:system/ui_log": sh(['plugin', 'text']),
  "claude:stream:system/ui_toast": sh(['plugin', 'text', 'timeout_ms']),
  "claude:stream:system/ui_status": sh(['plugin', 'text']),
  "claude:stream:system/ui_scroll": sh(['client_id', 'component', 'instance_id', 'offset', 'follow_end']),
  "claude:stream:system/ui_focus": sh(['client_id', 'component', 'instance_id', 'plugin', 'key']),
  // NEW in 2.1.296 (lane record-oracle-2-1-296) — VERBATIM from the 2.1.296 union (scripts/fixtures/claude-cli/2.1.296.json, `zod` holds
  // the literal). permission_check_status: a tool call's permission check has waited ~4 s ('checking') / that wait is over ('done') —
  // a pulse with no words, before any ask exists: card-less (KNOWN_IGNORED). file_attachments_missing: the files an inbound user
  // message's file_attachments named that did not arrive (reason codes) — a plain dim line (message-manager HANDLED).
  "claude:stream:system/permission_check_status": sh(['tool_use_id', 'agent_id', 'status'], { enums: { status: ['checking', 'done'] } }),
  "claude:stream:system/file_attachments_missing": sh(['message_uuid', 'sent_count', 'missing']),
  // NEW in 2.1.314 (lane cli-2-1-314-records) — VERBATIM from the 2.1.314 union (scripts/fixtures/claude-cli/2.1.314.json, `zod` holds the
  // literal): the plugin UI host's placed rows {rows: [{plugin, id, request_id, after_uuid?}]} — where each `ui_render` ask with
  // component "Placed" stands in the conversation. A LOCAL stream-json session gets one whenever a plugin calls `$.ui.place` (2.1.314
  // `Yd()` asks for an attached client only on a remote transport); card-less because the binary calls it display-only («no message
  // carries these rows») and only a `ui_render` surface draws the rows — VibeSpace serves none (message-manager KNOWN_IGNORED)
  "claude:stream:system/ui_placed": sh(['rows']),
  // NEW in 2.1.319 (lane cli-2-1-319-records) — VERBATIM from the 2.1.319 union (scripts/fixtures/claude-cli/2.1.319.json, `zod` holds the
  // literal; no enums: «More codes may be added», «More values may be added»): the transcript and/or ~/.claude.json lost writes to a full disk
  // or a used-up quota, sent at most once as the CLI exits 0, stream-json only. Message-manager HANDLED: a warning line, never silent.
  "claude:stream:system/session_writes_lost": sh(['error_code', 'lost', 'transcript_session_ids']),
  // NEW in 2.1.321 (lane fable-52-cli-321) — VERBATIM from the 2.1.321 union (scripts/fixtures/claude-cli/2.1.321.json, `zod` holds the
  // literal): the plugin UI host's NOTIFICATION — a plugin's title + text, raised now or after delay_ms / at (the client holds it), replaced
  // by key, taken back by ui_notify_cancel. 2.1.321 sends both through the ui_toast road (the same uiSurfaceChannel gate, `notify` answers
  // "client" or "no_surface"); card-less like ui_toast: VibeSpace hosts no plugin UI, and the binary asks the host to say a mod sent it
  // before showing its words (message-manager KNOWN_IGNORED — a door would be a For-you / push surface, not built)
  "claude:stream:system/ui_notify": sh(['plugin', 'source', 'title', 'text', 'key', 'delay_ms', 'at', 'until_back', 'rewritten']),
  "claude:stream:system/ui_notify_cancel": sh(['plugin', 'source', 'key']),
  // NEW in 2.1.328 (B-9ff2 step 2, lane bl-ci) — VERBATIM from the 2.1.328 union (scripts/fixtures/claude-cli/2.1.328.json, `zod` holds each
  // literal with its .describe() words): the hosted runner's build, read through its dump alone. late_allow_not_run: «Why no late Allow
  // runs the call» (reason turn_running | card_open | call_gone | invalid_answer | limited | stopped | declined | asked_again | withdrawn |
  // expired | not_run, «Treat any other word as "did not run" too») — the answer to an Allow that came after the approval request was
  // parked. Since B-9ff2's remainder (the coordinator's r1210) it is HANDLED: the card the person pressed reads «Allowed too late — not run»
  // (message-manager _processLateAllowNotRun → lateAllowOf). The two others are card-less (message-manager KNOWN_IGNORED): shell_cwd, the
  // folder a PostToolUse hook on the call is given («treat it as data»); task_list_statuses, the task list's statuses {id, status:
  // pending | in_progress | completed}.
  "claude:stream:system/late_allow_not_run": sh(['request_id', 'tool_use_id', 'reason']),
  "claude:stream:system/shell_cwd": sh(['cwd']),
  "claude:stream:system/task_list_statuses": sh(['statuses']),
  "claude:stream:result": sh(['duration_ms', 'duration_api_ms', 'ttft_ms', 'ttft_stream_ms', 'time_to_request_ms', 'user_message_uuid', 'user_message_uuids', 'resume_reason', 'local_command', 'request_sent_wall_ms', 'first_content_frame_ms', 'first_stream_post_ms', 'first_stream_post_ack_ms', 'first_stream_post_wall_ms', 'time_to_request_from_spawn_ms', 'warm_spare_claimed', 'time_origin_ms', 'is_error', 'api_error_status', 'api_error_code', 'num_turns', 'result', 'stop_reason', 'total_cost_usd', 'usage', 'modelUsage', 'subagent_stats', 'permission_denials', 'queued_turn_count', 'structured_output', 'deferred_tool_use', 'terminal_reason', 'result_index', 'fast_mode_state', 'fast_mode_disabled_reason', 'origin', 'errors', 'runner_exit', 'startup_failure_reason'], { ignored: { 'first_stream_post_queue_wait_ms': LATENCY_UNREAD, 'first_stream_post_queued_behind': LATENCY_UNREAD, 'frame_received_wall_ms': LATENCY_UNREAD, 'frame_enqueued_wall_ms': LATENCY_UNREAD, 'turn_started_wall_ms': LATENCY_UNREAD, 'first_text_post_ms': LATENCY_UNREAD, 'first_text_post_wall_ms': LATENCY_UNREAD } }),
  "claude:stream:user": sh(['message', 'parent_tool_use_id', 'isSynthetic', 'tool_use_result', 'priority', 'origin', 'client_platform', 'inbound_origin', 'historical', 'shouldQuery', 'timestamp', 'is_meta', 'seeded_summon', 'client_composed', 'is_visible_in_transcript_only', 'is_virtual', 'is_compact_summary', 'summarize_metadata', 'mcp_meta', 'tool_result_meta', 'source_tool_use_id', 'source_tool_assistant_uuid', 'image_paste_ids', 'plan_content', 'permission_mode', 'interrupted_message_id'], { ignored: { 'initiator': 'who started the turn (2.1.280) — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)' } }),
  "claude:stream:bash_command": sh(['command', 'cwd']),
  "claude:stream:assistant": sh(['message', 'parent_tool_use_id', 'error', 'historical', 'request_id', 'user_message_uuid', 'user_message_uuids', 'resume_reason', 'resumed_from_incomplete_thinking', 'supersedes', 'aborted', 'subagent_type', 'task_description', 'tool_use_meta', 'narration_block_indexes', 'timestamp', 'is_meta', 'context_usage', 'usage_report', 'local_command_source', 'local_command_run', 'is_virtual', 'batch_tool_uses', 'wire_tool_inputs', 'wire_ingest_context', 'is_api_error_message', 'api_error_status', 'api_error', 'api_error_params', 'api_error_code', 'error_details', 'advisor_model', 'attribution_agent', 'attribution_skill', 'attribution_plugin', 'attribution_mcp_server', 'attribution_mcp_tool'], { ignored: { 'narration_hint': 'a UI narration hint (2.1.280) — 2.1.280 — no consumer yet (declared so the drift card stays quiet; move to known with the consumer)', 'local_command_outcome': NEW_281('{kind: unavailable_headless|unknown|failed|restart_required, suggestion?} on a local slash command\'s twin row, so a host can offer a fix instead of relaying the text (the oracle\'s concern only: assistant rows are judged by content-block type at runtime)') } }),
  "claude:stream:rate_limit_event": sh(['rate_limit_info']),
  "claude:stream:stream_event": sh(['event', 'parent_tool_use_id', 'ttft_ms', 'user_message_uuid', 'user_message_uuids', 'resume_reason']),
  "claude:stream:transcript_mirror": sh(['filePath', 'entries']),
  "claude:stream:tool_progress": sh(['tool_use_id', 'tool_name', 'parent_tool_use_id', 'elapsed_time_seconds', 'task_id', 'heartbeat', 'subagent_type', 'subagent_retry']),
  "claude:stream:auth_status": sh(['isAuthenticating', 'output', 'error']),
  "claude:stream:tool_use_summary": sh(['summary', 'preceding_tool_use_ids', 'timestamp']),
  "claude:stream:prompt_suggestion": sh(['suggestion']),
  "claude:stream:attachment": sh(['attachment', 'timestamp']),
  "claude:stream:tombstone": sh(['message']),
  "claude:stream:conversation_reset": sh(['new_conversation_id', 'trigger', 'timestamp'], { ignored: { 'user_message_uuid': NEW_281('with trigger clear only: the uuid of the /clear message, to wipe once whichever of the two arrives first') } }),   // `trigger` (clear, plan_mode_exit, fresh_session, onboarding): was the next one spoken to by it (src/server/window-standing.js said) · `timestamp`: is the line a late one (usage-pool-engine recordIsLate)
  "claude:stream:api_metrics": sh(['event']),
  "claude:stream:os_notification": sh(['message', 'notification_type']),
  "claude:stream:apply_flag_settings": sh(['settings']),
  "claude:stream:command_lifecycle": sh(['command_uuid', 'state']),
  "claude:stream:set_expanded_view": sh(['expanded_view']),
  "claude:stream:active_goal": sh(['value']),
  "claude:stream:autocompact_state": sh(['value']),
  "claude:stream:set_in_progress_tool_use_ids": sh(['op']),
  "claude:stream:hint_clears": sh(['ids', 'content_by_id']),
  "claude:stream:open_message_selector": sh([]),
  "claude:stream:compact_progress": sh(['event']),
  "claude:stream:stream_mode": sh(['mode']),
  "claude:stream:response_length": sh(['op', 'delta']),
  "claude:stream:refusal_continuation": sh(['phase', 'salvage_text']),
  // lane S1 verify r4: the REQUEST is declared too (the ask's own vocabulary — a new subtype or a new
  // field inside `request` was invisible: the drift card judged only the envelope). Fields = the
  // 2.1.281 binary's outbound control_request union (read in the binary 2026-09-27): can_use_tool
  // (`pn`: subtype, tool_name, mcp_server, input, permission_suggestions, blocked_path,
  // decision_reason, decision_reason_type, decision_reason_code, classifier_approvable,
  // suppress_always_allow_rule, default_to_no, matched_ask_rule, title, display_name, tool_use_id,
  // agent_id, description, requires_user_interaction, server_prompt, computer_folder, tool_kind),
  // request_user_dialog (dialog_kind, payload), elicitation (mcp_server_name, message, mode, url,
  // elicitation_id, requested_schema, title, display_name, description), hook_callback (callback_id,
  // input, tool_use_id, issued_at, deadline_ms), mcp_message (server_name, message). A subtype
  // outside the five is an enum-drift card naming it — the studies' silence for a FUTURE ask shape.
  "claude:stream:control_request": sh(['request_id', 'request'], { nested: { request: sh(['subtype', 'tool_name', 'mcp_server', 'input', 'permission_suggestions', 'blocked_path', 'decision_reason', 'decision_reason_type', 'decision_reason_code', 'classifier_approvable', 'suppress_always_allow_rule', 'default_to_no', 'matched_ask_rule', 'title', 'display_name', 'tool_use_id', 'agent_id', 'description', 'requires_user_interaction', 'server_prompt', 'computer_folder', 'tool_kind', 'dialog_kind', 'payload', 'mcp_server_name', 'message', 'mode', 'url', 'elicitation_id', 'requested_schema', 'callback_id', 'issued_at', 'deadline_ms', 'server_name'], { enums: { subtype: ['can_use_tool', 'request_user_dialog', 'elicitation', 'hook_callback', 'mcp_message'] } }) } }),
  "claude:stream:control_response": sh(['response']),
  // takes_late_allow (2.1.328): KNOWN since B-9ff2's remainder — a cancel that carries it STATES the late-Allow road, so an Allow of ours
  // that crosses the cancel is a late Allow whose card waits for the program's word (message-manager _processControlCancel → lateAllowOf);
  // a cancel without it (an older program) keeps today's card
  // answered (2.1.335) beside its tool_use_id: KNOWN since row B-3082 — «rule» or «mode» = the program let the call run by itself, so its card
  // says who (src/helper-ask.js letByOf); no word, or one not known here = any cancel. DECLARED by the source of 2.1.335, seen in no run
  "claude:stream:control_cancel_request": sh(['request_id', 'takes_late_allow', 'answered']),
  "claude:stream:keep_alive": sh([]),
  "claude:stream:update_environment_variables": sh(['variables', 'request_id']),
  "claude:stream:session_notice": sh(['notice_class', 'from_session_id', 'content', 'isSynthetic', 'inbound_origin']),
  "claude:stream:queued_notification": sh(['notification']),
};

// Corpus-only fields: seen on this instance's live buffers (2026-09-20 census), NOT in the 2.1.274 zod
// object. Known WITH A NOTE — the module must never flag what the product already depends on
// (workflow_progress feeds the live Workflow card). They live in each shape's `ignored` map, the one
// field map that carries a reason, so `known` stays exactly the binary's own declaration (the oracle
// diffs the two) and the negative control (§5: empty every `ignored`) has something to flip.
// init.user_message_uuids (lane claude-steer-inject r5) — the CLI's own init writer adds `user_message_uuids` (the turn's
// consumed client uuids, `{...init, user_message_uuids: fields().user_message_uuids}`) whenever a user message it took carried
// a `uuid`: the writer is in the strings of 2.1.307, 2.1.308 and 2.1.312 (2.1.296 has none), and it was MEASURED on the two
// builds below (the wrapper's stamped frame against a loopback mock). The zod union declares the field on assistant / result /
// stream_event, never on init — so a corpus row, keyed by the builds that were run.
const INIT_UUIDS_MEASURED = Object.freeze(['2.1.308', '2.1.312']);
const INIT_UUIDS_NOTE = 'the client uuids of the user messages this turn consumed, in order (undeclared on init upstream; MEASURED on '
  + INIT_UUIDS_MEASURED.join(' and ') + ') — written because the chat wrapper stamps a uuid on every mid-turn frame (the copy\'s witness); a copy is claimed by the CLI\'s user record or attachment under its stamp, and this list is the FIRST witness of who ran in a merged batch (src/message-manager.js _claimWebuiCopy — then the record\'s mergedSendUuids, then the hand-over order)';
const CORPUS_KNOWN = Object.freeze({
  'claude:stream:system/init': {
    messaging_socket_path: 'the CLI\'s cross-session inbox socket (2.1.2xx); undeclared upstream, present on every live init frame',
    // THE PRODUCT'S OWN INPUT CAUSES IT (lane claude-steer-inject r5): the chat wrapper stamps a `uuid` on every mid-turn frame
    // the person sends (the witness, r4), and the CLI then names the client uuids its turn consumed on that turn's init
    user_message_uuids: INIT_UUIDS_NOTE,
  },
  'claude:stream:system/task_started': { owned_by_subagent: 'a task launched by a sub-agent (22/83 live records); undeclared upstream' },
  'claude:stream:system/task_progress': { workflow_progress: 'the live Workflow tree (phases + agents) VibeSpace renders since 2.369.118; undeclared upstream' },
  'claude:stream:user': { isReplay: 'the CLI\'s replay marker on resumed records (1/404 live)' },
});
// The 23 fields 2.1.288 added to shapes 2.1.281 already declared (2026-10-07 census: the 2.1.288 dump minus the 2.1.281 dump,
// scripts/fixtures/claude-cli/) — the oracle's own names, none dropped silently; each an `ignored` row naming the build.
const FIELDS_288 = Object.freeze({
  'claude:stream:result': Object.fromEntries(['time_to_request_phases_ms', 'turn_start_resume_kind', 'process_turn_index', 'time_to_request_cpu_ms', 'time_to_request_loop_lag_ms', 'time_to_request_major_faults', 'input_attachments_detail', 'first_request_input_tokens', 'user_message_server_received_wall_ms', 'frame_intake_phases_ms', 'turn_start_phases_ms', 'turn_start_control_requests_ms', 'first_text_post_queue_wait_ms', 'first_text_post_queued_behind', 'flag_fetch_kick'].map((f) => [f, TIMING_288])
    .concat([['api_error', NEW_288('the API error behind an error result — the error card already reads the result\'s own text')]])),
  'claude:stream:user': { server_received_wall_ms: TIMING_288 },
  'claude:stream:assistant': { thinking_duration_ms: NEW_288('how long the model thought — no surface shows thinking time') },
  'claude:stream:stream_event': { thinking_display: NEW_288('the thinking display mode for the frame — thinking blocks render as they arrive') },
  'claude:stream:system/informational': { tag: NEW_288('a machine tag on the CLI\'s banner line — the dim card shows the text') },
  'claude:stream:system/turn_handoff_available': { home_files: NEW_288('handoff staging (cloud worker)'), file_names: NEW_288('handoff staging (cloud worker)'), carried_writes: NEW_288('handoff staging (cloud worker)') },
});
// The 18 fields 2.1.296 added to shapes 2.1.288 already declared (2026-10-15 census: the 2.1.296 dump minus the 2.1.288 dump; the dump's own
// `.describe()` text is the evidence) — each an `ignored` row saying why nothing reads it (a `known` field would name its reader). A read
// of the tree (grep over src/ server.js data/bin) found NO reader for any of the 18: agent_id is read on control_request.request and on
// system/permission_denied, never on an assistant record; `handback` / `awaited` hits are the browser hand-back and unrelated awaits.
const NEW_296 = (what) => what + ' (2.1.296) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const RESUME_296 = NEW_296('@internal a refusal re-ask\'s bookkeeping — the refusal path renders from the CLI\'s own informational / result text');
const TASK_RUN_296 = NEW_296('the run a task record belongs to — task cards key on task_id + tool_use_id');
const FIELDS_296 = Object.freeze({
  'claude:stream:user': { refused_message_id: RESUME_296 },
  'claude:stream:assistant': { agent_id: NEW_296('the helper that produced an assistant message — helper views key on parent_tool_use_id; agent_id is read only on asks (helper-ask.js) and permission_denied'), thinking_display: NEW_296('@internal the thinking.display Claude Code requested — thinking blocks render as they arrive') },
  'claude:stream:result': { safety_stops: NEW_296('a count of safety stops in the turn — the stop card reads system/informational (src/safety-stop.js), never this count'), resume_store_confirm_detail: NEW_296('@internal how one time_to_request phase was spent — nothing in VibeSpace reads latency (see LATENCY_UNREAD)') },
  'claude:stream:stream_event': { api_message_id: NEW_296('@internal the API message id of the streamed frame — the assistant record carries its own message.id'), abandoned_blocks: NEW_296('@internal blocks of an abandoned API attempt — the final assistant record is what renders'), text_runs_joined: NEW_296('@internal a joined-text-runs marker on a frame — the streaming text is read from the deltas') },
  'claude:stream:system/status': { compact_output_chars: NEW_296('@internal summary characters so far on an auto-compaction status — the spinner label reads status + compact_result only') },
  'claude:stream:system/task_notification': { run_id: TASK_RUN_296, handback: NEW_296('@internal how a SubagentHandback helper reported — the task card closes on status'), handback_report: NEW_296('@internal the hand-back report itself — the helper\'s result reaches the chat as its tool result') },
  'claude:stream:system/task_progress': { run_id: TASK_RUN_296 },
  'claude:stream:system/task_started': { run_id: TASK_RUN_296, awaited: NEW_296('whether the parent waits on the task — background-ness is read from is_backgrounded'), parent_task_id: NEW_296('the task that spawned this one — task cards are found by task_id / tool_use_id, nothing nests them') },
  'claude:stream:system/task_updated': { run_id: TASK_RUN_296 },
  'claude:stream:system/turn_handoff_available': { hydrates_carried_lines: NEW_296('handoff staging (cloud worker)') },
});
// The 21 fields 2.1.306 added to shapes 2.1.296 already declared (2026-10-21 census, lane cli-2-1-306-records: the 2.1.306 dump — the npm
// package's linux-x64 binary in a scratch prefix, never on PATH, never run as a session — minus the 2.1.296 dump; the dump's own
// `.describe()` text is the evidence). A grep of src/ server.js data/bin found NO reader for any of the 21: each is an `ignored` row
// saying why nothing reads it. No subtype and no stream record type was added; the two new `zod` keys are WORKFLOW_PROGRESS_ITEMS.
const NEW_306 = (what) => what + ' (2.1.306) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const API_ORIGIN_306 = NEW_306('@internal first_party when the API error came from Anthropic\'s own API (absent behind a base-URL override, a gateway or another provider) — the error card reads the error\'s text, never its origin');
const PROCESS_306 = NEW_306('@internal the CLI process\'s memory / CPU telemetry, sent only by a worker Anthropic hosts (never by a CLI VibeSpace runs) — nothing in VibeSpace reads process telemetry');
const FIELDS_306 = Object.freeze({
  'claude:stream:user': { text_not_typed: NEW_306('@internal no person typed this message\'s text (a server or an app composed it): the CLI skips slash-command dispatch and keyword reminders for it — the chat renders the text the same either way') },
  'claude:stream:assistant': { refused_message_id: NEW_306('@internal on the assistant message that reports a refusal, the API msg_* id of the refused response (2.1.296 put it on the re-ask\'s user message) — the refusal renders from the message\'s own content'), api_error_origin: API_ORIGIN_306 },
  'claude:stream:result': Object.fromEntries(['process_rss_mib_turn_start', 'process_anon_mib_turn_start', 'process_rss_mib_result', 'process_anon_mib_result', 'process_peak_rss_mib', 'process_cpu_ms_between_turns', 'process_wall_ms_between_turns', 'process_cpu_ms_turn', 'process_wall_ms_turn'].map((f) => [f, PROCESS_306])
    .concat([['handoff_intake_phases_ms', NEW_306('@internal how long a handed-over turn\'s turn_handoff request waited before the input loop read it (cloud worker) — nothing in VibeSpace reads latency (see LATENCY_UNREAD)')],
      ['api_error_origin', API_ORIGIN_306],
      ['interrupted_by_shutdown', NEW_306('@internal the host of a multi-tenant worker shut the worker down mid-turn — VibeSpace runs the CLI itself; an interrupted turn renders from its own interrupt marker')]])),
  'claude:stream:system/init': { original_cwd: NEW_306('@internal the folder the session\'s file permission checks are anchored at (unlike cwd it moves only on /cd, a worktree, a restore) — the server reads init.cwd (a worktree session\'s folder), never this'), additional_directories: NEW_306('@internal the folders added to the session (--add-dir, settings, a grant) — nothing in VibeSpace lists them') },
  'claude:stream:system/informational': { prompt_submit_outcome: NEW_306('@internal how a submitted prompt ended before a model call (blocked, stopped or dropped by a hook; no verdict) — the dim card shows the line\'s own content, the CLI\'s words') },
  'claude:stream:system/turn_handoff_available': { shared_message_id: NEW_306('handoff staging (cloud worker)') },
  'claude:stream:system/ui_invalidate': { prompts_screened: NEW_306('@internal a plugin may change what is recorded of a typed line — the plugin UI host\'s wire (a local stream-json session gets it whenever a plugin drives the host; nothing here reads it)') },
  'claude:stream:command_lifecycle': { ran_ahead: NEW_306('@internal only on a repeated queued frame written to the VS Code panel — the server consumer reads state + command_uuid only') },
});
// The 3 fields 2.1.307 added to shapes 2.1.306 already declared (2026-10-21 census, lane cli-2-1-307-records: the hub's claude
// auto-updated to 2.1.307 — its dump, strings over a 0644 copy, minus the 2.1.306 dump; the dump's own `.describe()` text is the
// evidence). A grep of src/ server.js data/bin found NO reader for any of the 3: each is an `ignored` row saying why nothing reads it.
// No subtype and no stream record type was added; the one new `zod` key is an ATTACHMENT_PAYLOADS row (projects_thread_ask).
const NEW_307 = (what) => what + ' (2.1.307) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_307 = Object.freeze({
  'claude:stream:user': { requeue_if_interrupted_within_ms: NEW_307('@internal input only: a host asks the CLI to put a prompt back in its queue when an interrupt crosses the turn taking it in (ms, capped at 10 s) — VibeSpace never sends it, and a replayed user record renders from its content') },
  'claude:stream:command_lifecycle': {
    wakeup_source: NEW_307('only on \'started\' of a scheduler fire: loop_wakeup (a ScheduleWakeup /loop wakeup) or schedule_wakeup (a cron job, the missed-tasks notice), advertised by init\'s lifecycle_wakeup_source_v1 capability — the server consumer reads state + command_uuid only'),
    scheduled_for: NEW_307('only beside loop_wakeup: the epoch-ms time the fired wakeup was set for (the ScheduleWakeup result\'s scheduledFor) — nothing in VibeSpace keeps an idle session alive for a wakeup'),
  },
});
// The 13 fields 2.1.312 added to shapes 2.1.308 already declared (2026-10-27 census, lane claude-steer-inject r3: the box's claude
// self-updated to 2.1.312 — its dump, strings over a 0644 copy, minus the 2.1.308 dump; each field's own `.describe()` text is the
// evidence, and the real 2.1.312 was RUN against a loopback mock to see which of them a CLI VibeSpace runs writes). A grep of src/
// server.js data/bin found NO reader for any of them: each is an `ignored` row saying why nothing reads it. One new subtype
// (inherited_asks_settled, DECLARED_UPSTREAM_UNSEEN), no stream record type; the five new non-record `zod` keys are ZOD_NON_RECORDS.
const NEW_312 = (what) => what + ' (2.1.312) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const SHELL_312 = NEW_312('@internal CPU / wall time of the Bash and Monitor shells, read off a cpuacct group the CLI makes (Linux, a cgroup v1 hierarchy carrying cpuacct alone), present only where process_cpu_ms_turn is — sent only by a worker Anthropic hosts (MEASURED absent on every result of a local 2.1.312) — nothing in VibeSpace reads process telemetry');
const STREAM_312 = NEW_312('@internal how long the turn\'s main-conversation response streams were open, the CPU spent meanwhile, and how many streams / events / chunks they brought — sent only by a worker Anthropic hosts (the process_rss_mib_turn_start set; MEASURED absent here) — nothing in VibeSpace reads process telemetry');
const START_312 = NEW_312('@internal which runtime tuning variables (Bun GC, mimalloc purge) the process started with, and its garbage collections to the first message / result — sent only by a worker Anthropic hosts (the collections only under CLAUDE_CODE_COUNT_GARBAGE_COLLECTIONS=1; MEASURED absent here) — nothing in VibeSpace reads process telemetry');
const FIELDS_312 = Object.freeze({
  'claude:stream:result': Object.fromEntries([
    ['model_usage_since_last_result', NEW_312('per-model usage and cost of the calls this process counted since its previous result, keyed and shaped like modelUsage (sum it over results instead of subtracting modelUsage totals) — MEASURED on EVERY result of a local stream-json 2.1.312, the one new field a CLI VibeSpace runs writes; the status bar reads modelUsage for the model name and the context window and total_cost_usd for the cost, never a difference of totals')],
    ...['shell_cpu_ms_turn', 'shell_cpu_ms_since_last_result', 'shell_wall_ms_since_last_result'].map((f) => [f, SHELL_312]),
    ...['process_cpu_ms_streaming', 'process_wall_ms_streaming', 'main_stream_count', 'main_stream_event_count', 'main_stream_chunk_count'].map((f) => [f, STREAM_312]),
    ...['process_start_tuning', 'process_start_purge_delay_ms', 'process_garbage_collections'].map((f) => [f, START_312]),
  ]),
  'claude:stream:system/turn_handoff_available': { requires_rewind_request_id: NEW_312('handoff staging (cloud worker)') },
});
// The 19 fields 2.1.319 added to shapes 2.1.314 already declared (2026-11-06 census, lane cli-2-1-319-records: the box's claude self-updated at
// 16:27 PT; the 2.1.319 dump, strings over a 0644 copy, minus the 2.1.314 dump; the dump's bundle `.describe()` text is the evidence). A grep
// of src/ server.js data/bin found NO reader for any: each is an `ignored` row saying why nothing reads it. The new subtype session_writes_lost
// is HANDLED (above); the two new `zod` non-records are ATTACHMENT_PAYLOADS.message_pdf_reads and ZOD_NON_RECORDS.not_forwarded. rate_limit_info's
// dailyCapPaused sits with its siblings (RATE_LIMIT_INFO). Eight of these are on result/success alone — the 58 668-character literal the walker
// used to drop (scripts/claude-cli-dump.mjs UNION_LITERAL_BOUND).
const NEW_319 = (what) => what + ' (2.1.319) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const TURN_TIME_319 = NEW_319('@internal where the turn\'s time before its first request went, split further — sent only by a worker Anthropic hosts (the time_to_request_phases_ms set) — nothing in VibeSpace reads process telemetry');
const TEXT_POST_319 = NEW_319('@internal how evenly the reply\'s text left a REMOTE transport — present only where first_text_post_ms is, never on a local stream-json — nothing in VibeSpace reads process telemetry');
const FIELDS_319 = Object.freeze({
  'claude:stream:result': Object.fromEntries([
    ['stopped_by_permission_check', NEW_319('@internal a permission check ended this turn by itself and nobody asked for the stop (today only auto mode, after a run of responses with no usable safety verdict); terminal_reason reads as for a Stop — VibeSpace reads the turn\'s end from the result, never from this member')],
    ['credential_expires_at', NEW_319('when the stored claude.ai login this process sends ends for good, ISO 8601 (the end of its refresh chain — a 30-day estimate when the server sent none, the real end up to 3 days earlier; absent for every other credential). A date, no token bytes. The account pool reads a login\'s end from its own record')],
    ['process_turn_states', NEW_319('@internal CPU / wall time of the turn by state (main_stream, tool, agent_tool, …) — sent only by a worker Anthropic hosts — nothing in VibeSpace reads process telemetry')],
    ['process_turn_threads', NEW_319('@internal CPU time of the turn by thread, by about one worker process in 4,096 — nothing in VibeSpace reads process telemetry')],
    ...['tool_schema_build_detail', 'message_normalization_detail', 'request_build_detail'].map((f) => [f, TURN_TIME_319]),
    ...['text_post_count', 'text_post_gap_over_500ms_count', 'text_post_flush_timer_max_late_ms'].map((f) => [f, TEXT_POST_319]),
  ]),
  'claude:stream:user': { plugin_prompt: NEW_319('@internal on a message a PLUGIN sent, what a host can show under the plugin\'s name in place of `message` ({name, text}; absent on the person\'s own words) — the bubble reads `message`') },
  'claude:stream:system/init': {
    ultrathink_available: NEW_319('@internal whether typing `ultrathink` raises this turn\'s effort on this frame\'s model — the composer colours no word from it'),
    ultrathink_typed_raises: NEW_319('@internal whether a message carrying ultrathink_typed raises the turn — VibeSpace sends no such statement'),
    synced_skills_path: NEW_319('@internal the synced-skills folder read_file serves — sent by a self-hosted runner\'s session alone'),
    client_thinking: NEW_319('@internal the thinking this turn runs with — only on a Cowork cloud worker\'s init'),
    flag_restate_noop: NEW_319('@internal an apply_flag_settings of exactly {switchModelsOnFlag: true} would add nothing — only on a Cowork cloud worker\'s init'),
  },
  'claude:stream:system/informational': { model_restriction: NEW_319('@internal on the warning that a requested model was refused: {requested_model, effective_model, at} so a host can word the notice itself — the dim line shows the record\'s own `content`, which says the same') },
  'claude:stream:system/model_refusal_fallback': { api_refusal_cyber_verification: NEW_319('@internal the account\'s Cyber Verification Program status as the API gave it, only on notices whose api_refusal_category is cyber (the binary: «never display them») — the fallback card reads the two models and the CLI\'s own text') },
  'claude:stream:system/status': { resume_held_for_plan: NEW_319('@internal once at start-up when CLAUDE_CODE_RESUME_INTERRUPTED_TURN asked for a re-run and the turn, run in plan mode, was held — VibeSpace never sets that variable, so it never asks') },
});
// …and what 2.1.319 grew OFF a stream shape (the dump's union also walks these object literals; no SHAPES row judges them): classified here on their key.
const FIELDS_319_ELSEWHERE = Object.freeze({
  'evaluated.cited_rule': 'ignored — (2.1.319) inside the auto-mode safety verdict the CLI parses off an API reply ({type, path} of the rule it cited): never a stream record',
  'sse.displayName': 'ignored — (2.1.319) an optional name on an MCP server CONFIG of type sse (the settings file\'s, not a record): the CLI reads it, VibeSpace writes no such config',
  'workflow_agent.endedWithRun': 'ignored — (2.1.319) on a workflow_progress item (completed | failed | stopped): the agent ended only because its run did. The Workflow card\'s two readers (normalizeWorkflowProgress, normalizeWorkflowSnapshot) take named fields, and its row keeps reading `state`',
});
// The 2 fields 2.1.321 added to shapes 2.1.319 already declared (2026-11-09, lane fable-52-cli-321: npm published 2.1.321 that day, the box
// stays on 2.1.319; the 2.1.321 dump, strings over a 0644 copy of the npm package's binary, minus the 2.1.319 dump; the bundle's `.describe()`
// text is the evidence). A grep of src/ server.js data/bin found NO reader: each is an `ignored` row saying why. The two new subtypes
// (ui_notify, ui_notify_cancel) are card-less rows (above); no zod non-record, no nested key, no sentence (the 16 of 2.1.319, renamed).
const NEW_321 = (what) => what + ' (2.1.321) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_321 = Object.freeze({
  'claude:stream:result': {
    tool_pool_build_count: NEW_321('@internal how many times the session built its main tool list since the previous result that carried the count — sent with process_cpu_ms_turn, i.e. only by a worker Anthropic hosts — nothing in VibeSpace reads process telemetry'),
    first_request_cache_read_input_tokens: NEW_321('@internal the cache-read part of first_request_input_tokens (a cold prompt cache vs a large prompt), present exactly when that field is — the usage the ledger prices comes from the transcript\'s own usage block, never from this member'),
  },
});
const FIELDS_321_ELSEWHERE = Object.freeze({
  'sdk.autoModeVerdictTools': 'ignored — (2.1.321) an optional list on an MCP server CONFIG of type sdk (the SDK host\'s, not a record): the tools whose calls the auto-mode verdict judges; VibeSpace writes no such config',
});
// The fields 2.1.328 added to shapes 2.1.322 already declared (2026-11-20, B-9ff2 step 2, lane bl-ci: the hosted runner's build, its dump
// taken by the tree's dump script on the runner — ci.yml's fast part 1 — and handed over by the integrator; minus the 2.1.322 dump). The
// binary is on no machine of ours, so no `.describe()` text was read for these: each note says what the NAME says and that nothing reads it.
// A grep of src/ server.js data/bin found NO reader for any of them: each is an `ignored` row (move it to known with its consumer).
const NEW_328 = (what) => what + ' (2.1.328; by its name — no describe read) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_328 = Object.freeze({
  'claude:stream:assistant': {
    api_error_type: NEW_328('the kind of API error an assistant error message stands for — the chat draws an error turn from its text'),
  },
  'claude:stream:control_cancel_request': {
    tool_use_id: NEW_328('the call the cancelled approval request was for — the card ties a cancel to its request by request_id'),
  },
  'claude:stream:result': {
    message_undelivered: NEW_328('a message the turn did not deliver — the delivery marks a bubble wears are the wrapper\'s'),
    invalid_config_file: NEW_328('a settings or config file the CLI could not read'),
    memory_check_detail: NEW_328('@internal the detail of a memory check'),
    policy_answer: NEW_328('the answer of a policy check'),
    policy_answer_reason: NEW_328('the reason given with policy_answer'),
    tool_pool_build_lapsed_count: NEW_328('@internal tool-list build telemetry beside tool_pool_build_count (FIELDS_321)'),
    tool_pool_moved_at_lapse_count: NEW_328('@internal tool-list build telemetry beside tool_pool_build_count (FIELDS_321)'),
    tool_pool_limit_ms: NEW_328('@internal tool-list build telemetry beside tool_pool_build_count (FIELDS_321)'),
    api_error_type: NEW_328('the kind of API error that ended the turn — the result card reads is_error / subtype / the text'),
    restored_rewind: NEW_328('the turn restored a rewind — the rewind door reads its own records'),
  },
  'claude:stream:stream_event': {
    owed_rows: NEW_328('@internal rows a stream event still owes — the live renderer reads the event itself'),
  },
  'claude:stream:system/hook_progress': {
    backgrounded: NEW_328('the hook went on in the background — a hook\'s progress draws no card'),
  },
  'claude:stream:system/hook_started': {
    origin: NEW_328('where the hook came from — hook_started is card-less (KNOWN_IGNORED)'),
    label: NEW_328('the hook\'s label — hook_started is card-less (KNOWN_IGNORED)'),
    plugin_name: NEW_328('the plugin the hook belongs to — hook_started is card-less (KNOWN_IGNORED)'),
  },
  'claude:stream:system/informational': {
    hook_no_verdict: NEW_328('a hook gave no verdict — the notice draws its content'),
    saved_files: NEW_328('the files the CLI saved — the notice draws its content'),
  },
  'claude:stream:system/init': {
    host_dropped_env: NEW_328('environment variables the host dropped before the CLI started — the init reader takes model / tools / version'),
  },
  'claude:stream:system/peer_message_hold': {
    reason: NEW_328('why a peer message was held, beside cause / outcome'),
  },
  'claude:stream:system/task_notification': {
    summary_is_report: NEW_328('the notification\'s summary is a report — the task card reads the summary as text'),
  },
  'claude:stream:system/turn_handoff_available': {
    comparison_fork: NEW_328('@internal a comparison fork offered with the hand-off'),
  },
  'claude:stream:user': {
    keeps_request_id: NEW_328('the user record keeps the request id'),
    retracted_message_uuids: NEW_328('the message uuids this record retracts (system/model_refusal_fallback carries a list of the same name) — the chat still draws a retracted message'),
  },
});
// …and what the diff grew OFF a stream shape (a config or a message body the CLI parses, never a record): named, never a stream row.
// resource lost `annotations` and `_meta` (an MCP resource body): nothing declared them, nothing to retire.
const FIELDS_328_ELSEWHERE = Object.freeze({
  'local.requiredByOrganization': 'ignored — (2.1.328) on a plugin or marketplace source of type local {path, skipMcpDiscovery} (a settings entry, not a record), by its name: the organization requires it; VibeSpace writes no such entry',
  'mcp_tool.onFailure': 'ignored — (2.1.328) on a hook of type mcp_tool {server, tool, input, if, timeout, statusMessage, once} (a settings entry, not a record), by its name: what the hook does when the tool call fails; VibeSpace writes no such hook',
  'not_forwarded.reason': 'ignored — (2.1.328) on the MCP proxy\'s not_forwarded error body (ZOD_NON_RECORDS.not_forwarded), by its name: why it was not forwarded; the CLI lifts the message into its own error text',
  'plan_approval_response.planDigest': 'ignored — (2.1.328) on a plan approval response {requestId, approved, feedback, timestamp, permissionMode} (a team member\'s message body, not a stream record), by its name: a digest of the plan answered',
  'sdk.dataFlowServer': 'ignored — (2.1.328) on an MCP server CONFIG of type sdk (the SDK host\'s, not a record), by its name; VibeSpace writes no such config',
  'sdk.onPersonsMachine': 'ignored — (2.1.328) on an MCP server CONFIG of type sdk (the SDK host\'s, not a record), by its name: the server runs on the person\'s machine; VibeSpace writes no such config',
});
// The fields 2.1.332 added to shapes 2.1.328 already declared (2026-11-27, 主开发 r5510, lane cli-update-needs-nothing: the hub's machine
// moved to 2.1.332 on 2026-11-26; its dump taken by the INTEGRATOR's box row r5513, the tree's dump script over the file — strings, never
// run — and handed over; minus the 2.1.328 dump). Where the shape's literal was read (the row's second part: each changed shape's zod
// literal) a note says what its own `.describe()` says; user, result and system/init run past the dump walker's 8000-character bound, so
// their six fields were read by the row's third part (主开发 r5522: a reader of the file as data, the 600 characters after each name) —
// five carry their describe's words; result's begun_message_ids names a shared text (its describe is a constant), so it is noted by its
// name. A grep of src/ server.js data/bin found NO reader for any of them: each is an `ignored` row.
const NEW_332 = (what) => what + ' (2.1.332) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const NAME_332 = (what) => what + ' (2.1.332; by its name — its describe is a shared constant the read did not resolve) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_332 = Object.freeze({
  'claude:stream:conversation_reset': {
    user_message_from_human: NEW_332('@internal beside user_message_uuid only: a person sent that message (origin human, e.g. from a Remote Control client), so a host that did not send it can follow the reset as the person\'s — the normalizer re-keys on new_conversation_id'),
  },
  'claude:stream:result': {
    begun_message_ids: NAME_332('the ids of the messages the turn began — the result card reads is_error / subtype / the text'),
    tool_hold_detail: NEW_332('@internal sent only by an internal build a self-hosted runner started: the timings of the tool calls the launcher held while its hooks fetched the session\'s files ({first_result_ms, holds}) — the result card reads is_error / subtype / the text'),
  },
  'claude:stream:system/informational': {
    agent_note: NEW_332('@internal on the line by which a plugin says it left a note for an agent about another\'s work ({to, about, text, source}), so a host can draw the note itself instead of `content` — the dim card shows `content`'),
    saved_from: NEW_332('@internal on a connector_files line that only says a connector\'s files were saved ({files, file?, app?}), so a host can word it itself — the dim card shows `content`'),
  },
  'claude:stream:system/init': {
    sandbox_enabled: NEW_332('@internal whether this process runs its shell commands in the CLI\'s command sandbox (true | false | unknown; absent means no claim, never off) — the init reader takes model / tools / version'),
    served_by_anthropic: NEW_332('@internal true when the session\'s model requests go to Anthropic\'s own API (the first-party provider, no other base URL or socket); it tells routing alone — the init reader takes model / tools / version'),
  },
  'claude:stream:system/model_refusal_fallback': {
    served_notice: NEW_332('@internal the refusal\'s wording as the model list serves it ({text, learn_more_url?}, {model} where the name goes), for a consumer that composes its own notice — the fallback notice is drawn from original_model / fallback_model'),
  },
  'claude:stream:system/peer_message_hold': {
    hold_id: NEW_332('the handle for decide_held_peer_message, minted by this session and never sent over a remote transport — VibeSpace decides no held message by it'),
    can_deliver: NEW_332('state held, with hold_id: whether a person may deliver it now (false where a setting holds it or it waits for room in the queue)'),
    always_scope: NEW_332('with can_deliver: the narrowest «always» (mine | anyone) that covers this sender'),
    session_class: NEW_332('state held, with hold_id: whether this session asks before acting (prompting | bypass), the risk to show beside Always'),
    verified_pid: NEW_332('state held, with hold_id: the pid the kernel reported for a socket sender'),
    preview: NEW_332('the held message\'s preview {text, total_chars, other_blocks, is_whole, …}'),
  },
  'claude:stream:system/task_notification': {
    mcp_task: NEW_332('@internal where an MCP task\'s entry in the CLI\'s task list ended: with tool_use_id and status it tells a host that missed task_started what ended and how long it ran — the task card reads status and the summary'),
  },
  'claude:stream:system/ui_invalidate': {
    unhooked: NEW_332('@internal on a push with no instances: the list the ui_attach answer carries under this name, as it stands now — the plugin UI host\'s wire, card-less'),
  },
  'claude:stream:user': {
    client_content_width: NEW_332('@internal the width, in CSS pixels, of the chat column of the client that sent the message — the chat draws a user record from its message'),
    refusal_retry: NEW_332('@internal output only: on each synthetic message the CLI writes to re-ask the same model after a refusal (the re-ask, and the tool_result of each call the refused response left unfinished) — the chat draws a user record from its message'),
  },
});
// …and what the diff grew OFF a stream shape (a config or a body the CLI parses, never a record): named, never a stream row. array, audio and
// boolean went from the union (2.1.328 had them; nothing declared them, nothing to retire).
const FIELDS_332_ELSEWHERE = Object.freeze({
  'command.holdsTools': 'ignored — (2.1.332) on a hook of type command (a settings entry, not a record), its describe: «@internal UserPromptSubmit and PostToolUse hooks of the official security-guidance plugin only» — the prompt or the next request goes without waiting for that hook; VibeSpace writes no such hook',
  'evaluated.judged_as': 'ignored — (2.1.332) on an `evaluated` body {judged_as?} the CLI parses (its literal carries no describe), by its name; never a stream record',
  'sdk.remoteControlMetaKeys': 'ignored — (2.1.332) on an MCP server CONFIG of type sdk (the SDK host\'s, not a record), by its name; VibeSpace writes no such config',
});
// The fields 2.1.335 added to shapes 2.1.332 already declared (2026-12-26, row B-6455: the last build whose source text was read; its dump
// taken by the tree's dump script over the file — strings, never run; minus the 2.1.332 dump). `written_at`, on 71 shapes at once, is the
// envelope's (ENVELOPES above). A note says what the field's own `.describe()` says, read as text; the two whose describe the read did not
// reach are noted by their name. A grep of src/ server.js data/bin found NO reader for any of them: each is an `ignored` row.
const NEW_335 = (what) => what + ' (2.1.335) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const NAME_335 = (what) => what + ' (2.1.335; by its name — the read did not reach its describe) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_335 = Object.freeze({
  'claude:stream:assistant': {
    names_plan_file: NEW_335('@internal display only: this frame\'s one content block named the session\'s plan file when it was made (in_default_directory | in_project); live frames carry it only to the VS Code extension, and its absence proves nothing — a plan card is made from the plan call itself'),
  },
  'claude:stream:command_lifecycle': {
    idle: NEW_335('@internal only on «cancelled», only as true: as the frame is written no turn is under way and nothing that would start one waits, so no result is owed; its absence promises nothing — the wrapper reads the state'),
  },
  'claude:stream:control_request': {
    interrupted_by: NEW_335('@internal on an interrupt that no person asked for: «session» (another session\'s Claude) or «system» (the sender by itself); absent = a person\'s Stop. A word of the SENDER, and VibeSpace\'s interrupts carry none'),
  },
  'claude:stream:result': {
    code_mode_refusal: NEW_335('@internal on the zeroed result of a resume that Code Mode refused: why, as a closed value — the result card reads is_error / subtype / the text'),
  },
  'claude:stream:system/init': {
    code_mode: NEW_335('@internal for the vendor\'s desktop app: this turn runs in Code Mode by the public opt-in; absent otherwise — the init reader takes model / tools / version'),
    mcp_servers_denied_by_name: NEW_335('@internal only in a session the vendor\'s desktop app started: the MCP servers that app\'s own setting refuses by name — the init reader takes model / tools / version'),
    mcp_servers_left_out_by_lock: NEW_335('@internal only in a session the vendor\'s desktop app started: the MCP servers that would load but for a managed setting — the init reader takes model / tools / version'),
    model_invocable_skills: NEW_335('@internal sent by the cloud, server and self-hosted runner workers: the command names a person can type and Claude may start with the Skill tool, not complete — the init reader takes model / tools / version'),
  },
  'claude:stream:system/notification': {
    code_mode_refusal: NEW_335('@internal on the message that a start runs without Code Mode: why, as a closed value — the notification is drawn from its text'),
  },
  'claude:stream:system/task_notification': {
    duration_ms: NAME_335('how long the task ran, in ms — the task card reads status and the summary'),
    summary_ends_in_waiting_note: NEW_335('@internal only as true: the summary\'s last line is the program\'s own note that the subagent has not reported yet and waits on its own background work — the task card reads status and the summary'),
  },
  'claude:stream:tool_progress': {
    description: NAME_335('the description of the call that is running — the running card is drawn from the tool\'s own input'),
  },
  'claude:stream:user': {
    bash_edit_diff: NEW_335('@internal output only, sent only where the host asked for it at start: the files a failed Bash command changed, as a successful one\'s tool_use_result.bashEditDiff — the chat draws a user record from its message'),
    local_command_run: NEW_335('@internal output only: on a user-role message that holds what a local command printed, that command ({command, args, plugin?}, as on an assistant message) — the chat draws a user record from its message'),
    resultEndsInWaitingNote: NEW_335('@internal output only, on a subagent\'s completion notice: the last line of its result is the program\'s own note that the subagent has not reported yet (as summary_ends_in_waiting_note) — the chat draws a user record from its message'),
  },
});
// …and what the diff grew OFF a stream shape (a body the CLI parses, never a record): named, never a stream row.
const FIELDS_335_ELSEWHERE = Object.freeze({
  'evaluated.reason': 'ignored — (2.1.335) on an `evaluated` body {outcome, explanation, cited_rule, judged_as, reason} the CLI parses, by its name; never a stream record',
  'parts.pageTexts': 'ignored — (2.1.335) on a file read\'s `parts` result, its describe: «@internal Each page\'s text layer, in page order» of a PDF too long to read whole and asked with no page range (there are then no page images); a tool result\'s body, never a stream record',
});
// (filled BEFORE the CORPUS_KNOWN line: test-record-shape §5's control clears every ignored map at that line)
for (const [key, fields] of Object.entries(FIELDS_288)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_296)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_306)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_307)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_312)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_319)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_321)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_328)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_332)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(FIELDS_335)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);
for (const [key, fields] of Object.entries(CORPUS_KNOWN)) for (const [f, note] of Object.entries(fields)) if (!SHAPES[key].known.has(f)) SHAPES[key].ignored.set(f, note);


// Depth + enums on the claude stream shapes (hand-declared: the extractor is flat).
Object.assign(SHAPES['claude:stream:rate_limit_event'].nested, { rate_limit_info: RATE_LIMIT_INFO });
Object.assign(SHAPES['claude:stream:system/compact_boundary'].nested, { compact_metadata: COMPACT_METADATA });
Object.assign(SHAPES['claude:stream:system/task_notification'].nested, { usage: TASK_USAGE });
SHAPES['claude:stream:system/task_notification'].enums.status = asSet(['completed', 'failed', 'stopped', 'killed']);
Object.assign(SHAPES['claude:stream:system/task_progress'].nested, { usage: TASK_USAGE });
Object.assign(SHAPES['claude:stream:system/api_error'].nested, { error: API_ERROR_ERROR });
Object.assign(SHAPES['claude:stream:tool_progress'].nested, { subagent_retry: SUBAGENT_RETRY });
SHAPES['claude:stream:system/notification'].enums.priority = asSet(['low', 'medium', 'high', 'immediate']);
SHAPES['claude:stream:system/vcs_state_changed'].enums.kind = asSet(['commit', 'push', 'merge', 'rebase']);
SHAPES['claude:stream:system/code_change_published'].enums.action = asSet(['created', 'edited', 'merged', 'commented', 'closed', 'reopened', 'ready', 'draft', 'auto-merge-enabled', 'auto-merge-disabled', 'pushed', 'checked-out', 'started']);
SHAPES['claude:stream:system/session_state_changed'].enums.state = asSet(['idle', 'running', 'requires_action']);
SHAPES['claude:stream:command_lifecycle'].enums.state = asSet(['queued', 'started', 'completed', 'cancelled', 'discarded', 'refused']);
SHAPES['claude:stream:system/status'].enums.compact_result = asSet(['success', 'failed']);
SHAPES['claude:stream:user'].blocks = CONTENT_BLOCK_TYPES;
SHAPES['claude:stream:assistant'].blocks = CONTENT_BLOCK_TYPES;

// WHAT CLAUDE CODE WRITES BESIDE A STOPPED CALL'S RESULT (row B-6455), read in the source of 2.1.335: createSyntheticErrorMessage and the method it
// hands on to. Known by name; no run showed them. Nothing in src/ server.js data/bin reads one: the card is made from the result's text
// (src/permission-outcome.js). A user row is judged by its content blocks alone, so none of them ever made a notice; test-record-shape §4d holds
// the installed program's own method against this list, and a field or a kind that is not on it is red by its name.
const STOP_335 = (what) => 'ignored — (2.1.335, from its source) ' + what;
const STOP_FIELDS = Object.freeze({
  toolDenialKind: STOP_335('why the call has no result of its own, one word (TOOL_DENIAL_KINDS)'),
  toolDenialBeforeRun: STOP_335('true = the person\'s stop met a call that had not started, or that was refused before it could; else absent'),
  interruptedByShutdown: STOP_335('on the person\'s stop: whether the stop was the program\'s own shutdown'),
  toolLeftForMove: STOP_335('true = the turn paused before the call ran (left_for_move)'),
  executedInput: STOP_335('the input the call was started with, where the program noted one'),
});
/** …and four more the same source reads beside them on a row whose call a person refused, by their names and by who asks for them (a compacted
 *  conversation's note tells such a refusal again only where the person decided it and the call had not run). That method writes none of them. */
const REFUSAL_FIELDS = Object.freeze({
  toolDenialAfterRun: STOP_335('true = by its name the refusal came after the call had run'),
  toolDenialFromHost: STOP_335('true = by its name the host decided it and not the person'),
  permissionDecision: STOP_335('{source, …}: who decided; `user_reject` is the person'),
  userFeedback: STOP_335('A PERSON\'S WORDS on the refusal; the card shows them from the result\'s own text'),
});
/** …and the words of toolDenialKind: the first three are that method's; the last is written where a permission rule refused a call. */
const TOOL_DENIAL_KINDS = Object.freeze(['interrupted', 'cancelled', 'user-rejected', 'permission-rule']);

// ── claude TRANSCRIPT twins (camelCase rows inside the JSONL envelope) ──
Object.assign(SHAPES, {
  'claude:transcript:system/api_error': sh(['error', 'retryInMs', 'retryAttempt', 'maxRetries', 'source'], { nested: { error: API_ERROR_ERROR } }),
  'claude:transcript:system/turn_duration': sh(['durationMs', 'messageCount', 'budgetTokens', 'budgetLimit', 'budgetNudges', 'pendingBackgroundAgentCount', 'pendingWorkflowCount']),
  'claude:transcript:system/compact_boundary': sh(['content', 'compactMetadata'], { nested: { compactMetadata: sh(['trigger', 'preTokens', 'postTokens', 'cumulativeDroppedTokens', 'durationMs', 'userContext', 'messagesSummarized', 'precomputed', 'preCompactDiscoveredTools', 'preservedSegment', 'preservedMessages'], { enums: { trigger: ['manual', 'auto'] } }) } }),
  'claude:transcript:system/stop_hook_summary': sh(['hookCount', 'hookInfos', 'hookErrors', 'hookAdditionalContext', 'preventedContinuation', 'stopReason', 'hasOutput', 'toolUseID', 'hookLabel', 'totalDurationMs', 'content']),
  'claude:transcript:system/model_refusal_fallback': sh(['trigger', 'direction', 'scope', 'originalModel', 'fallbackModel', 'requestId', 'apiRefusalCategory', 'sawCyberRefusal', 'apiRefusalExplanation', 'retractedMessageUuids', 'refusedUserMessageUuid', 'content']),
  'claude:transcript:system/model_refusal_no_fallback': sh(['originalModel', 'requestId', 'apiRefusalCategory', 'apiRefusalExplanation', 'refusedUserMessageUuid', 'content']),
  'claude:transcript:system/local_command': sh(['content']),          // not in the SDK union — the REPL's own persisted slash-command row
  'claude:transcript:system/away_summary': sh(['content']),
  'claude:transcript:system/informational': sh(['content', 'toolUseID', 'preventContinuation', 'highlight']), // lane classifier-stop-card: seen 2026-10-03 (level + isMeta ride the envelope); highlight = the TUI's span on the line (2.1.288 lC third argument) — the dim card shows the text, nothing paints a range
  'claude:transcript:system/notification': sh(['key', 'text', 'priority', 'color', 'timeoutMs', 'timeout_ms'], { enums: { priority: ['low', 'medium', 'high', 'immediate'] } }),
  'claude:transcript:system/vcs_state_changed': sh(['kind', 'branch'], { enums: { kind: ['commit', 'push', 'merge', 'rebase'] } }),
  'claude:transcript:system/code_change_published': sh(['provider', 'url', 'repo', 'identifier', 'action', 'branch']),
  // corpus-verified 2026-09-22 (read-only grep over ~/.claude/projects): the /loop wakeup row (2.1.118, 1 row)
  // and the TUI's remote-control banner (2.1.81, 11 rows) — both card-less (message-manager KNOWN_IGNORED_SYSTEM_SUBTYPES)
  'claude:transcript:system/scheduled_task_fire': sh(['content']),
  'claude:transcript:system/bridge_status': sh(['content', 'url']),
  'claude:transcript:system/session_title_changed': sh(['title']), // 2.1.288 (lane session-title-record) — discovery's title rung (discovery-facts titleFromRecord)
  'claude:transcript:user': sh([], { blocks: CONTENT_BLOCK_TYPES, ignored: { ...STOP_FIELDS, ...REFUSAL_FIELDS }, enums: { toolDenialKind: TOOL_DENIAL_KINDS } }),
  'claude:transcript:assistant': sh([], { blocks: CONTENT_BLOCK_TYPES }),
  'claude:transcript:pr-link': sh(['sessionId', 'prNumber', 'prUrl', 'prRepository', 'timestamp']), // the same fact as code_change_published, persisted last-wins
});
// WHAT ONE RECORDED RUN OF 2.1.358 SHOWED BEYOND THE TABLES ABOVE (row B-6455; RUN_CLI_VERSIONS below): a build without source text, so each
// field stands by its NAME and its place, and where the source of 2.1.335 has the same word, by that. `a.b` = the member b of the object a.
// Nothing in src/ server.js data/bin reads one of them. Filled here, after the transcript's twins stand (§5's control empties this line too).
const RUN_358 = (what) => what + ' (2.1.358, seen in a recorded run) — no consumer yet (declared so no drift is recorded; move to known with the consumer)';
const FIELDS_RUN_358 = Object.freeze({
  'claude:stream:control_request': {
    'request.auto_mode_offered': RUN_358('on a permission request, by its bare name alone; what it means is not known (it is not in 2.1.335\'s source) — the permission card is made from the tool, its input and the suggestions'),
    'request.server_policy_ask_only': RUN_358('on a permission request; 2.1.335\'s source: true = nothing but the default prompt asked for a person on this call, for a host that answers such a request by itself — VibeSpace answers none by it'),
  },
  // (a second run, 21 scenes of what the program starts by itself: 2.1.358-own-turns-run.json. The two names it has beyond the row of `claude:stream:user`, `goal_not_met` and `hook_feedback`, stand in no table: a user record is judged by its blocks)
  'claude:stream:system/status': {
    user_message_uuids: RUN_358('beside «requesting»: the messages this request answers, by the ids they were sent with, as init names them; absent on a turn the program began by itself — the spinner reads the status'),
  },
  'claude:stream:system/task_notification': {
    report_message_uuids: RUN_358('by its name: the messages that hold the helper\'s report — the task card reads status and the summary'),
  },
  'claude:transcript:system/compact_boundary': {
    'compactMetadata.preCompactOrganizationsCoverStart': RUN_358('2.1.335\'s source: whether the list of the vendor\'s organizations the conversation was served under before this compaction reaches back to its start'),
  },
  'claude:transcript:system/local_command': {
    commandRun: RUN_358('the command a person typed whose printout this row holds ({command, args, form?, plugin?}); the stream says the same as local_command_run — the row is drawn from its text'),
  },
});
for (const [key, fields] of Object.entries(FIELDS_RUN_358)) for (const [at, note] of Object.entries(fields)) { const [a, b] = at.split('.'); (b ? SHAPES[key].nested[a] : SHAPES[key]).ignored.set(b || a, note); }

// ── codex ROLLOUT (0.153.4 / 0.154.0 corpus; struct sizes from the binary) — payload-level ──
const CODEX_TOKEN_INFO = sh(['total_token_usage', 'last_token_usage', 'model_context_window', 'last_usage_includes_reasoning']);
const CODEX_RATE_LIMITS = sh(['limit_id', 'limit_name', 'primary', 'secondary', 'credits', 'individual_limit', 'spend_control_reached', 'plan_type', 'rate_limit_reached_type']);
Object.assign(SHAPES, {
  'codex:rollout:session_meta': sh(['session_id', 'id', 'timestamp', 'cwd', 'originator', 'cli_version', 'source', 'model_provider', 'base_instructions', 'history_mode', 'context_window', 'parent_thread_id', 'thread_source', 'agent_nickname', 'agent_path', 'multi_agent_version', 'git', 'forked_from_id', 'forked_from_ordinal_exclusive', 'history_base', 'subagent_history_start_ordinal', 'model', 'account_scoped', 'runtime_workspace_roots']),
  'codex:rollout:turn_context': sh(['turn_id', 'cwd', 'workspace_roots', 'current_date', 'timezone', 'approval_policy', 'approvals_reviewer', 'sandbox_policy', 'permission_profile', 'model', 'comp_hash', 'personality', 'collaboration_mode', 'multi_agent_version', 'realtime_active', 'effort', 'summary', 'root_turn_id', 'disabled_plugin_ids',
    'told', 'effort_next']),   // the chat wrapper's own words beside the program's (data/bin/codex-chat-wrapper.js buildTurnContext): what the thread was told of its permission, and an effort picked for the next turn
  'codex:rollout:token_usage_record': sh(['thread_id', 'turn_id', 'session_id', 'root_turn_id', 'response_id', 'usage', 'turn_token_usage', 'thread_token_usage', 'model']),
  'codex:rollout:event/token_count': sh(['type', 'info', 'rate_limits'], { nested: { info: CODEX_TOKEN_INFO, rate_limits: CODEX_RATE_LIMITS } }),
  'codex:rollout:event/task_started': sh(['type', 'turn_id', 'started_at', 'model_context_window', 'collaboration_mode_kind', 'turn_attribution', 'root_turn_id']),   // the last two: what began the turn, and the turn it hangs on (0.177.3)
  'codex:rollout:event/task_complete': sh(['type', 'turn_id', 'last_agent_message', 'started_at', 'completed_at', 'duration_ms', 'time_to_first_token_ms', 'error', 'root_turn_id']),
  'codex:rollout:event/turn_aborted': sh(['type', 'turn_id', 'reason', 'started_at', 'completed_at', 'duration_ms', 'jump', 'hold']),   // `jump`: the wrapper names a jump that stopped the turn (B-60a0 U4) · `hold`: …and the hold that cut one the program began by itself (src/program-hold.js)
  'codex:rollout:event/thread_settings_applied': sh(['type', 'thread_id', 'thread_settings']),
  'codex:rollout:event/item_completed': sh(['type', 'thread_id', 'turn_id', 'item', 'started_at_ms', 'completed_at_ms']), // `item` is judged by item/<type> below
  'codex:rollout:event/rate_limits_updated': sh(['type', 'rateLimits', 'resetCredits', 'onDemand', 'error', 'beforeReset', 'afterReset', 'idempotencyKey', 'asks']),   // the last four: the chat wrapper's own words on a reading round a usage reset (B-b79a)
  'codex:rollout:event/task_failed': sh(['type', 'turn_id', 'error', 'codexErrorInfo', 'resetsAt', 'rateLimits', 'in_turn', 'will_retry']),   // the last two: the wrapper names the turn an error came in, and whether the program tries again
  'codex:rollout:event/sub_agent_activity': sh(['type', 'event_id', 'occurred_at_ms', 'agent_thread_id', 'agent_path', 'kind', 'thread_id', 'detail']),
  'codex:rollout:event/web_search_end': sh(['type', 'call_id', 'query', 'action', 'results']),
  'codex:rollout:event/exec_command_begin': sh(['type', 'call_id', 'command', 'cwd', 'parsed_cmd', 'process_id', 'source']),
  'codex:rollout:event/exec_command_end': sh(['type', 'call_id', 'output', 'error', 'status', 'exit_code', 'stdout', 'stderr', 'aggregated_output', 'duration', 'formatted_output', 'parsed_cmd', 'process_id']),
  'codex:rollout:event/patch_apply_begin': sh(['type', 'call_id', 'reason', 'auto_approved', 'changes']),
  'codex:rollout:event/patch_apply_end': sh(['type', 'call_id', 'output', 'success', 'changes', 'error', 'status', 'stdout', 'stderr']),
  'codex:rollout:event/goal_updated': sh(['type', 'goal', 'unchanged']),   // `unchanged`: the wrapper says again what stands, for the change asked for was not made (B-a134)
  'codex:rollout:event/queue_changed': sh(['type', 'items', 'turn_id', 'verbs', 'fresh', 'mode_from', 'read']), // read (B-698b): that process has read the queue, now or before; fresh (lane queued-is-not-woke round 4): a complete thread/queue/list read, made now — the hub's evidence a queued frame did not run
  'codex:rollout:event/queue_dropped': sh(['type', 'dropId', 'by', 'turnId', 'items', 'omitted']), // lane stop-refills-composer: ONE per Stop — the person's rows it dropped, put back into the draft (src/queue-putback.js)
  'codex:rollout:item/CommandExecution': sh(['type', 'id', 'process_id', 'command', 'cwd', 'parsed_cmd', 'source', 'status', 'stdout', 'stderr', 'aggregated_output', 'exit_code', 'duration', 'formatted_output']),
  'codex:rollout:item/FileChange': sh(['type', 'id', 'changes', 'status', 'stdout', 'stderr']),
  'codex:rollout:item/Reasoning': sh(['type', 'id', 'summary_text', 'raw_content']),
  'codex:rollout:item/AgentMessage': sh(['type', 'id', 'content', 'phase', 'delivery', 'questions']),
  'codex:rollout:item/Extension': sh(['type', 'id', 'kind', 'query', 'action', 'results', 'status', 'revisedPrompt', 'result', 'transparentBackground', 'failure', 'savedPath', 'durationMs', 'error']), // no `kind` enum: an unknown kind is routed BY NAME to the fall-back card (item_completed:Extension:<kind>) and is never also drift
  'codex:rollout:item/McpToolCall': sh(['type', 'id', 'server', 'tool', 'arguments', 'status', 'result', 'duration', 'connectorId', 'mcpAppResourceUri', 'linkId', 'appName', 'actionName', 'readOnlyHint']),
  'codex:rollout:item/SubAgentActivity': sh(['type', 'id', 'kind', 'agent_thread_id', 'agent_path', 'detail']), // same: an unknown kind is the fall-back card by name
  'codex:rollout:item/ImageView': sh(['type', 'id', 'path']),
  'codex:rollout:item/UserMessage': sh(['type', 'id', 'content', 'client_id']),
  'codex:rollout:item/CollabAgentToolCall': sh(['type', 'id', 'tool', 'status', 'sender_thread_id', 'receiver_thread_ids', 'receiver_agents', 'agents_states']),
  'codex:rollout:item/ContextCompaction': sh(['type', 'id']),
  'codex:rollout:response_item/function_call': sh(['type', 'id', 'status', 'name', 'namespace', 'arguments', 'call_id', 'internal_chat_message_metadata_passthrough']),
  'codex:rollout:response_item/function_call_output': sh(['type', 'id', 'call_id', 'output', 'is_error', 'internal_chat_message_metadata_passthrough']),
  'codex:rollout:response_item/custom_tool_call': sh(['type', 'id', 'status', 'call_id', 'name', 'input', 'internal_chat_message_metadata_passthrough']),
  'codex:rollout:response_item/custom_tool_call_output': sh(['type', 'id', 'call_id', 'output', 'internal_chat_message_metadata_passthrough']),
  'codex:rollout:response_item/reasoning': sh(['type', 'id', 'summary', 'encrypted_content', 'content', 'internal_chat_message_metadata_passthrough']),
  'codex:rollout:response_item/message': sh(['type', 'id', 'role', 'status', 'content', 'phase', 'internal_chat_message_metadata_passthrough'], { enums: { status: ['in_progress', 'completed', 'incomplete'] } }),   // `status`: in each assistant message since October, and in each call (r17797; the bytes of 0.177.3: scripts/fixtures/codex-taken-back-0.177.3.json); its values: src/codex-turns.js cutOff
  'codex:rollout:response_item/agent_message': sh(['type', 'id', 'author', 'recipient', 'content', 'phase', 'delivery', 'msg_type', 'internal_chat_message_metadata_passthrough']),
});

// ── Declared upstream, never seen on this instance (the 2.1.281 union minus HANDLED ∪ KNOWN_IGNORED) ──
// (scheduled_task_fire LEFT this list on 2026-09-22: a transcript row exists — it is KNOWN_IGNORED now.)
// Each name carries its ONE-LINE disposition. The binary oracle (test-record-shape §4) asserts every
// subtype/type in the installed binary is on exactly one of the three lists — a CLI update that adds
// a record fails the build with the name printed, before a user ever sees a red card.
const DECLARED_UPSTREAM_UNSEEN = Object.freeze({
  system: Object.freeze({
    post_turn_summary: '@internal background classifier summary per assistant turn — a dim notice if it ever appears (needs_action flag is the interesting bit)',
    task_summary: '@internal mid-turn progress line from the debounced classifier — spinner label candidate',
    permission_retry: '@internal "retrying with <commands>" after a permission-mode change — a dim system card',
    memory_saved: '@internal "<verb> N memories" banner — a dim system card',
    agents_killed: '@internal background agents terminated on interrupt — close every running task card',
    thinking: '@internal rendered thinking content (not the token estimate) — fold with thinking',
    mirror_error: 'SessionStore.append failure for a transcript-mirror batch (cloud sessions) — a red notice',
    control_request_progress: 'progress of a client-originated control_request (side_question) — spinner label',
    model_fallback: 'capacity/overload model fallback — the SAME notice as the `fallback` content block (noticeKind model-fallback)',
    model_consent_fallback: '@internal the pre-send consent gate swapped the model (usage-credit gate) — MONEY-relevant: a red notice + the served-model latch',
    file_snapshot: '@internal plan/todo file snapshot for rewind — card-less',
    peer_message_hold: '@internal a cross-session message HELD by receive-side policy — the sender must see it (vibespace-msg receipt)',
    local_command_output: 'output of a local slash command (/usage, /voice) — assistant-style text card',
    hook_progress: 'incremental hook stdout/stderr — extend the hook card in place',
    plugin_install: 'headless plugin install progress — a dim notice',
    files_persisted: 'cloud files persisted — card-less',
    feedback_draft_queued: '@internal SendFeedback wrote a draft — a dim notice',
    worker_shutting_down: 'graceful worker teardown with a reason — surface the reason on the exited bar',
    turn_handoff_available: '@internal cloud worker registration — card-less',
    memory_recall: 'memories recalled into context — a dim notice',
    elicitation_complete: 'an MCP URL-mode elicitation completed — resolve the elicitation card',
    permission_denied: 'a tool auto-denied without a prompt (classifier / dontAsk / deny rule) — an ATTENTION notice naming the tool',
    dev_intent: '@internal detected kind of development work — card-less',
    turn_preempted: '@internal the CLI stopped the turn to answer a rapid follow-up — a dim notice',
    cloud_session_delta: '@internal cloud-hosted session state delta — card-less',
    upgrade_relay_marker: '@internal relay marker — card-less',
    // (per_turn_effort_changed LEFT this list on 2026-11-18, B-8dcf ①: a consumer exists — the dim notice in src/message-manager.js)
    // NEW in 2.1.312 (2026-10-27, lane claude-steer-inject r3) — the CLI's own words: «A cloud worker's report, before its first
    // turn, of which asks it inherited and keeps. Any ask stored before this event that it does not name is over.»
    inherited_asks_settled: '@internal a cloud worker\'s report, before its first turn, of the permission asks it inherited from an earlier worker and keeps answerable (kept_request_ids; any older ask it does not name is over) — 2.1.312 writes it only on the REMOTE transport (reportKept = isRemoteTransport() && holdsInputBehindPrompt()), never on the stdio stream-json the wrapper speaks (MEASURED: a 2.1.312 killed with an ask unanswered and resumed said nothing of it); were it to arrive: close the permission cards it does not name',
  }),
  types: Object.freeze({
    bash_command: 'INPUT direction (client → CLI one-shot shell) — never on our stdout',
    auth_status: 'authentication progress — would drive the login bar',
    tool_use_summary: 'a summary over preceding tool uses — a dim fold header candidate',
    prompt_suggestion: 'predicted next prompt (promptSuggestions flag) — composer ghost text candidate',
    api_metrics: '@internal subagent OTPS metering — card-less',
    os_notification: '@internal native OS notification request — a toast through server-notice',
    apply_flag_settings: '@internal batched flag-settings write request — card-less',
    set_expanded_view: '@internal side-panel hint — card-less',
    active_goal: 'the /goal Stop hook verdict (met / iterations) — feed the goal chip',
    autocompact_state: 'autocompact on/off state — status-bar chip candidate',
    hint_clears: '@internal context-hint clears after a retry — card-less',
    open_message_selector: '@internal /rewind opened the selector — card-less',
    stream_mode: '@internal spinner phase during compaction — card-less (the status lane owns compaction)',
    response_length: '@internal response-length op/delta — card-less',
    refusal_continuation: '@internal refusal salvage phase — a dim notice',
    update_environment_variables: 'runtime env update (control direction) — card-less',
    session_notice: 'INPUT direction (backend → CLI coordination notice) — never on our stdout',
    queued_notification: 'INPUT direction (backend → CLI queued trigger delivery) — never on our stdout',
    transcript_mirror: '@internal per-write mirror batch for the SessionStore — card-less',
  }),
});
// The build that FIRST declared a stream shape / subtype, for the rows newer than the 2.1.274 dump. An
// older installed CLI (a developer box that has not auto-updated yet) legitimately lacks them, so the
// oracle's reverse legs (dead list entry / ghost shape) excuse a row whose build is NEWER than the
// installed one — printed by name, never silent; the forward legs (unlisted subtype, undeclared field)
// stay strict on every build.
const SHAPE_SINCE = Object.freeze({
  'system/per_turn_effort_changed': '2.1.281',
  'system/session_title_changed': '2.1.288', // lane session-title-record — read on the artifacts e2e run's 2.1.288
  // lane cli-2-1-288-records — the 2.1.288 dump (scripts/fixtures/claude-cli/2.1.288.json)
  'system/session_metadata': '2.1.288',
  'system/instruction_size_warning': '2.1.288',
  'system/ui_invalidate': '2.1.288',
  'system/ui_log': '2.1.288',
  'system/ui_toast': '2.1.288',
  'system/ui_status': '2.1.288',
  'system/ui_scroll': '2.1.288',
  'system/ui_focus': '2.1.288',
  // lane record-oracle-2-1-296 — the 2.1.296 dump (scripts/fixtures/claude-cli/2.1.296.json)
  'system/permission_check_status': '2.1.296',
  'system/file_attachments_missing': '2.1.296',
  'system/inherited_asks_settled': '2.1.312', // lane claude-steer-inject r3 — the 2.1.312 dump (scripts/fixtures/claude-cli/2.1.312.json)
  'system/ui_placed': '2.1.314', // lane cli-2-1-314-records — the 2.1.314 dump (scripts/fixtures/claude-cli/2.1.314.json)
  'system/session_writes_lost': '2.1.319', // lane cli-2-1-319-records — the 2.1.319 dump (scripts/fixtures/claude-cli/2.1.319.json)
  'system/ui_notify': '2.1.321', // lane fable-52-cli-321 — the 2.1.321 dump (scripts/fixtures/claude-cli/2.1.321.json)
  'system/ui_notify_cancel': '2.1.321',
  'system/late_allow_not_run': '2.1.328', // B-9ff2 step 2 — the 2.1.328 dump (scripts/fixtures/claude-cli/2.1.328.json, the hosted runner's build)
  'system/shell_cwd': '2.1.328',
  'system/task_list_statuses': '2.1.328',
});
// Names the corpus carries that are NOT in the SDK union (the REPL's own rows): the oracle's reverse
// check excuses them so a handled/ignored list entry is never called dead by mistake.
const CORPUS_ONLY_SUBTYPES = Object.freeze({
  local_command: 'the TUI user\'s slash command as persisted — history only, rendered through the command bubble',
  microcompact_boundary: 'legacy 2.1.2xx micro-compaction marker, the REPL renders nothing for it',
  success: 'legacy list entry (never observed as a system subtype)',
  bridge_status: 'the TUI\'s "/remote-control is active" banner (2.1.81 transcripts, 11 rows) — not in the SDK union; VibeSpace never runs the remote-control bridge, card-less',
  ui_panes: 'the plugin UI host\'s pane list (2.1.288, emitted beside ui_log under the same uiSurfaceChannel gate) — spelled in the binary, NOT in the SDK union; card-less like the other ui_* records',
});

// The transcript ATTACHMENT payloads a pinned dump's `zod` names (2.1.296: the CLI's own SessionStart-hook attachment parser — a
// `type`-discriminated union over these three, read back to rebuild the session-start context). They are `attachment.type` values,
// not stream records (no uuid / session_id), so the union legs never judge them; each is classified here, on its literal.
// 2.1.307 adds projects_thread_ask (the CLI's own parser of a Claude Code Projects thread's held ask, read back after a compaction).
const ATTACHMENT_PAYLOADS = Object.freeze({
  hook_success: 'known — message-manager _processAttachment: the hook card (✓ Hook: <name>, its output behind the expander)',
  hook_additional_context: 'known — message-manager _processAttachment: the "✓ Hook context" card (the injected text, deduped against the hook\'s stdout card)',
  async_hook_response: 'ignored — an ASYNC hook\'s protocol JSON (response / command / exitCode); _processAttachment has no branch, so nothing renders and no card is made; the CLI reads only its systemMessage + additionalContext, to rebuild session-start context',
  projects_thread_ask: 'ignored — (2.1.307) a Claude Code Projects thread\'s ask to its coordinator session (call {name, id, input}, after, deliveredAt, messageId), written at a compaction so auto mode still knows the ask was delivered (only a Projects thread session writes it); _processAttachment has no branch, so nothing renders and no card is made',
  message_pdf_reads: 'ignored — (2.1.319) the PDF pages a message read, {reads: [{path, pages, result}]}, kept beside the transcript so a later request can replay them; base64 bytes for the model, nothing for a person: _processAttachment has no branch, so nothing renders and no card is made',
  queued_command: 'known — (2.1.328: the CLI now parses it, {prompt, origin, commandMode: prompt | bash, isMeta}) message-manager _processAttachment: a message the CLI took INTO its running turn marks the bubble it delivered (the mid-turn queue); a peer\'s message (origin kind peer) draws as the peer\'s',
});
// The `workflow_progress` ITEMS a pinned dump's `zod` names (2.1.306: the CLI now PARSES the list a task_progress record carries — a
// `type`-discriminated union over these two, its remote-session adapter's reader; 2.1.296 built the same items with no schema). They are
// entries of task_progress.workflow_progress (CORPUS_KNOWN), not stream records (no uuid / session_id), so the union legs never judge
// them; each is classified here, on its literal — test-record-shape §4e holds every field the two readers take to that literal.
const WORKFLOW_PROGRESS_ITEMS = Object.freeze({
  workflow_phase: 'known — message-manager normalizeWorkflowProgress + routes/sessions normalizeWorkflowSnapshot: the Workflow card\'s phase rows (index, title)',
  workflow_agent: 'known — the same two readers: the Workflow card\'s agent rows (index, label, phaseIndex, phaseTitle, agentId, model, state, lastToolName, lastToolSummary, attempt, startedAt); state start | progress | done | error (chat-renderers workflowAgentState)',
});

// The other NON-RECORD objects a pinned dump's `zod` names (2.1.312: five new zod object literals that are neither an attachment payload
// nor a workflow_progress item). Each is a body the CLI PARSES — an API reply or a remote-session answer — never a stream record (no
// uuid / session_id, so the union legs never judge them); each is classified here, on its literal and its call site in the bundle.
const ZOD_NON_RECORDS = Object.freeze({
  active: 'ignored — (2.1.312) the `active` {tier: a|b|c} variant of cyber_verification in an API refusal body ({category: cyber, cyber_verification}): the CLI words its own refusal text from it ("You have … in the Cyber Verification Program"); the refusal reaches the chat as that text, never as this object',
  inactive: 'ignored — (2.1.312) the `inactive` {reason} variant of the same cyber_verification union in an API refusal body: the CLI words its own refusal text from it; never a stream record',
  search_result_location: 'ignored — (2.1.312) a web-search citation the CLI re-reads on an assistant text block\'s citations (only under CLAUDE_CODE_WEBSEARCH_CITATIONS and a server flag): API content inside a text block, never a stream record; the chat renders the block\'s text',
  source_revision_not_on_remote_error: 'ignored — (2.1.312) an error body a remote-session start answers when the local revision is not on the remote: the CLI words its own message from it; VibeSpace starts no remote session, and it is never a stream record',
  not_forwarded: 'ignored — (2.1.319) an error body an MCP proxy answers ({error: {type: "not_forwarded", message}}) inside its «Error POSTing to endpoint: …» failure: the CLI lifts the message into its own error text; never a stream record',
  source_revision_stale_on_remote_error: 'ignored — (2.1.312) the same answer when the remote is behind (unpushed_commit_count, is_dirty, mid_operation): the CLI words its own message from it ("Anything you haven\'t pushed stays on this computer."); never a stream record',
  // 2.1.328 (B-9ff2 step 2, lane bl-ci): nine more, each read on its literal in the 2.1.328 dump's `zod` (the hosted runner's build — its
  // call sites not read: the binary is on no machine of ours). None carries uuid / session_id, so none is a stream record.
  anthropic: 'ignored — (2.1.328) {type: anthropic, id}: one of three `type` variants with claude_ai_connector and client_configured — by its literal where a connector or MCP server comes from; a config fact, never a stream record',
  claude_ai_connector: 'ignored — (2.1.328) {type: claude_ai_connector, id, directory_id | null}: the second of the three (a connector from the claude.ai directory, by its literal); never a stream record',
  client_configured: 'ignored — (2.1.328) {type: client_configured, transport: stdio | http | in_process, plugin_id_hash?}: the third (a server the client configured itself, by its literal); never a stream record',
  failed: 'ignored — (2.1.328) {type: failed, message}: a failure variant of a body the CLI parses (by its literal alone); never a stream record',
  not_found_error: 'ignored — (2.1.328) {type: not_found_error, resource_type: session | ""}: an error body (a session not found, by its literal); the CLI words its own message from it; never a stream record',
  reply: 'ignored — (2.1.328) {type: reply, blocks}: a reply body of content blocks (by its literal alone); never a stream record',
  resource_link: 'ignored — (2.1.328) {type: resource_link, name, uri, description?, title?, mimeType?, size?, annotations?}: an MCP tool result\'s link to a resource (the MCP content type); content inside a tool result, which the chat draws as the result\'s text; never a stream record',
  server_tool_use: 'known — (2.1.328, parsed with no field) the API\'s server-tool content block: CONTENT_BLOCK_TYPES, the renderer folds it under its search card; content inside a message, never a stream record',
  web_search_tool_result: 'known — (2.1.328) {type: web_search_tool_result, tool_use_id, content: [{title, url}] | {error_code}}: the API\'s web-search result block, CONTENT_BLOCK_TYPES — the renderer folds it under its search card; never a stream record',
  // 2.1.332 (主开发 r5510, lane cli-update-needs-nothing): one more, read on its literal in the 2.1.332 dump's `zod` (no uuid / session_id)
  page_texts: 'ignored — (2.1.332) {type: page_texts, file_uuid}: a body naming a file by its uuid (by its literal alone); never a stream record',
  // 2.1.335 (row B-6455): four more, read on their literals in the 2.1.335 dump's `zod` (no uuid / session_id): the variants of ONE answer the
  // CLI parses, a page fetched for it by the host (asked as {url, allowed_by_person?}; `failed` above is the fifth)
  page: 'ignored — (2.1.335) {type: page, content, bytes, code, content_type, saved?}: a fetched page\'s answer body; never a stream record',
  redirect: 'ignored — (2.1.335) {type: redirect, redirect_url, status_code}: the same answer, sent on to another address; never a stream record',
  http_error: 'ignored — (2.1.335) {type: http_error, status_code, retry_after?}: the same answer, refused by the site; never a stream record',
  needs_ask: 'ignored — (2.1.335) {type: needs_ask}: the same answer, a person has to allow the address first; never a stream record',
});

// ── The transcript's own bookkeeping rows, off the program's own table (row B-6455) ──
// The zod union above is the STREAM's. A transcript's own rows stand in no schema; but the program keeps CLOSED TABLES of them, one word for
// every kind a row can have, and 2.1.335 is the last build whose source text was read: its dump holds them (`transcript`, extractTranscriptKinds
// in scripts/claude-cli-dump.mjs). test-record-shape holds the lists against that table: a kind on none of them is red by its name.
// Each row says what the SOURCE of 2.1.335 says of the kind, never that a run showed it. WHAT WE DO with one: it is passed by, it makes no card.
// So its words reach nothing that reads cards: not the chat, not the search in a window, on disk or over all conversations. Before this list
// such a row became an unknown-record notice that carried the whole row to the page. The kinds that can carry a person's words, a folder's name
// or a result's text say so in CAPITALS. The file itself is the program's; VibeSpace never rewrites a row of it.
const SRC_335 = (what) => 'passed by — (2.1.335, from its source) ' + what;
const TRANSCRIPT_KINDS = Object.freeze({
  'api-request-resumed': SRC_335('{agentId, messageId, pausedRequestId, resumedRequestId, resumedMessageId, …}: a request to the model that paused, and the one that took it up again. Beside the request replay rows (api-request), never a word of the conversation'),
  'observer-ref': SRC_335('{agentId, timestamp, …}: a mark in a helper\'s own file, by its name of an observer; its other members the read did not reach. A helper\'s card is made from its call'),
  'continued-in': SRC_335('{continuedInSessionId, timestamp}: this conversation goes on in another one. A window follows a clearing by the stream\'s own record (conversation_reset)'),
  'resume-head-vouch': SRC_335('{sum}: a checksum by which the program trusts the cut head of its own file at a resume'),
  'attribution-snapshot': SRC_335('{messageId, …}: kept by message, the newest alone counts; by its name the vendor\'s attribution of changes, its other members the read did not reach'),
  'ai-title': SRC_335('{aiTitle}: the title the program made. A PERSON\'S WORDS can stand in it; nothing here takes a title from it'),
  'tag': SRC_335('{tag}: the word a person tagged the conversation with. A PERSON\'S WORDS; nothing here shows it'),
  'relocated': SRC_335('{relocatedCwd}: the conversation works in another folder from here on. A FOLDER\'S NAME; a window\'s folder is VibeSpace\'s own fact'),
  'agent-color': SRC_335('{agentColor}: the color beside the agent\'s name (agent-name), the terminal\'s own look'),
  'agent-setting': SRC_335('{agentSetting}: the agent definition the conversation runs as, by its name. It can be A PERSON\'S WORD; nothing here shows it'),
  'session-owner': SRC_335('{sessionId, …the owner}: the vendor\'s account and organization the conversation belongs to. The account a conversation runs on is VibeSpace\'s own fact'),
  'isolation-latch': SRC_335('{side}: on which side of the program\'s own isolation the conversation stands, set once'),
  'dev-mods': SRC_335('{folder}: the folder of the mods this conversation develops. A FOLDER\'S NAME; nothing here shows it'),
  'worktree-state': SRC_335('{worktreeSession | null}: the git worktree the conversation stands in, null after it left. A FOLDER\'S AND A BRANCH\'S NAME; nothing here reads it: VibeSpace follows only a worktree it started itself, by the folder the init frame names'),
  'bridge-session': SRC_335('{bridgeSessionId, lastSequenceNum, …}: the vendor\'s Remote Control session beside this conversation, its ids alone'),
  'data-flow-records': SRC_335('{v, records, snapshot?, agentId?}: by its name and its call ids the program\'s own list of what a call brought in; written behind a switch of the vendor\'s service'),
  'data-flow-incomplete': SRC_335('{v, codes, agentId?}: that list is not whole, and why, as codes; behind the same switch'),
  'derived-from': SRC_335('{v, sessions: [{type, id, via}]}: the conversations this one came from (fork, resume, compact, branch, import), ids alone; behind the same switch. Which conversation came from which is VibeSpace\'s own fact'),
  'history-suppression': SRC_335('{cause, ts, …}: by its name and its place the history of this conversation is not sent on to the vendor\'s Remote Control'),
  'ended-by-model': SRC_335('{timestamp}: the model ended the conversation. The calls it left are said by their own results (src/permission-outcome.js conversation_ended)'),
  'content-replacement': SRC_335('{replacements, agentId?}: what the program sends the model in the place of tool results it no longer sends whole. A RESULT\'S TEXT can stand in it; the card keeps what the tool returned'),
  'memory-mode': SRC_335('{mode: on | off, afterUuid, timestamp, …}: the program\'s memory switched on or off from a message on'),
  'fork-context-ref': SRC_335('{agentId, parentSessionId, parentLastUuid, contextLength}: up to which message of its parent a forked helper reads, ids alone'),
  'denial-counts': SRC_335('{consecutive, total}: the calls auto mode refused in a row and in all, the program\'s own counter'),
  'repl-mode': SRC_335('{replMode, typedEvents?, cloudsOnly?}: the vendor\'s Code Mode for this conversation'),
  'hybrid-organization': SRC_335('{organizationUuid, agentId?}: an organization of the vendor\'s this conversation was served under, its id alone'),
  'host-row': SRC_335('{agentId, ranByToolUseId, timestamp, …}: a call that a script ran by itself, with ITS TEXT, under the call that ran the script. The card of that call shows what the script printed'),
});

/** …and the two a recorded run of 2.1.358 wrote that no table of 2.1.335 has (RUN_CLI_VERSIONS): by their members' names and their places. */
const SEEN_358 = (what) => 'passed by — (2.1.358, seen in a recorded run) ' + what;
const RUN_KINDS = Object.freeze({
  'api-request-route': SEEN_358('{provider, credential}: by which provider and which sort of login the requests go, beside the request replay rows (api-request). The account a conversation runs on is VibeSpace\'s own fact'),
  'call-started': SEEN_358('{name, toolUseId, input, lastRowUuid, promptUuid}: a tool call by itself, where a tool ran and not for every call, with ITS INPUT\'S TEXT. The tool card is made from the answer\'s own tool_use of the same id'),
});

// ── carrier + shape key ──────────────────────────────────────────────────────────────────────────
/** Which carrier wrote this record. claude: a JSONL row wears the transcript envelope
 *  (parentUuid / isSidechain / sessionId…); the wire never does. codex: one carrier — the live buffer
 *  and the rollout share the {timestamp, type, payload} line. */
function carrierOf(harness, record) {
  if (harness === 'codex') return 'rollout';
  if (!record || typeof record !== 'object') return 'stream';
  return ('parentUuid' in record || 'isSidechain' in record || 'sessionId' in record || 'userType' in record) ? 'transcript' : 'stream';
}
/** The shape a record is judged as. opts.kind: 'record' (default) | 'event' (a codex event payload)
 *  | 'item' (a codex item_completed item). null when the record names no shape. */
function shapeKeyOf(harness, carrier, record, opts = {}) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const kind = opts.kind || 'record';
  if (harness === 'codex') {
    if (kind === 'event') return record.type ? `codex:${carrier}:event/${record.type}` : null;
    if (kind === 'item') return record.type ? `codex:${carrier}:item/${record.type}` : null;
    const t = record.type;
    if (!t) return null;
    if (t === 'event_msg') return record.payload?.type ? `codex:${carrier}:event/${record.payload.type}` : null;
    if (t === 'response_item') return record.payload?.type ? `codex:${carrier}:response_item/${record.payload.type}` : null;
    return `codex:${carrier}:${t}`;
  }
  const t = record.type;
  if (!t) return null;
  if (t === 'system') return record.subtype ? `claude:${carrier}:system/${record.subtype}` : null;
  return `claude:${carrier}:${t}`;
}

// ── the judge ────────────────────────────────────────────────────────────────────────────────────
function judgeObject(obj, spec, prefix, envelope, out) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
  for (const [k, v] of Object.entries(obj)) {
    if (envelope && envelope.has(k)) continue;
    if (isOurs(k)) continue;
    const isKnown = spec.known.has(k);
    if (!isKnown && !spec.ignored.has(k)) { out.fields.push(prefix + k); continue; }
    const en = spec.enums[k];
    if (en && typeof v === 'string' && !en.has(v)) out.enumDrift.push({ field: prefix + k, value: v.slice(0, 80) });
    const sub = spec.nested[k];
    if (sub && v && typeof v === 'object' && !Array.isArray(v)) judgeObject(v, sub, prefix + k + '.', null, out);
  }
}
function judgeBlocks(message, spec, out) {
  const content = message && typeof message === 'object' ? message.content : null;
  if (!Array.isArray(content)) return;
  const seen = new Set();
  for (const b of content) {
    const bt = b && typeof b === 'object' ? b.type : null;
    if (typeof bt !== 'string' || seen.has(bt)) continue;
    seen.add(bt);
    if (!spec.blocks.has(bt)) out.fields.push('message.content[].type=' + bt.slice(0, 60));
  }
}
/** The verdict on ONE record: {shape, fields:[dotted paths], enumDrift:[{field,value}]} when a DECLARED
 *  shape carries something it does not declare; null when the shape is undeclared or clean. Never
 *  throws on any input shape. */
function unknownFields(harness, carrier, record, opts = {}) {
  const shape = shapeKeyOf(harness, carrier, record, opts);
  if (!shape) return null;
  const spec = SHAPES[shape];
  if (!spec) return null;
  const out = { shape, fields: [], enumDrift: [] };
  const kind = opts.kind || 'record';
  if (harness === 'codex' && kind === 'envelope') {
    // an event_msg CARRIER line judged at the envelope level only — its payload is judged
    // exactly once, by the event hook (kind 'event'); the two verdicts share the shape key
    // so they merge into the ONE card per shape (r3 2026-09-21: a new top-level key on an
    // event line was invisible while the same key on a response_item line was flagged)
    const env = ENVELOPES['codex:rollout'];
    for (const k of Object.keys(record)) if (!env.has(k) && !isOurs(k)) out.fields.push(k);
  } else if (harness === 'codex' && kind === 'record') {
    // the rollout line: envelope keys at the top, the payload judged by the shape
    const env = ENVELOPES['codex:rollout'];
    for (const k of Object.keys(record)) if (!env.has(k) && !isOurs(k)) out.fields.push(k);
    judgeObject(record.payload, spec, '', null, out);
  } else if (harness === 'codex') {
    judgeObject(record, spec, '', null, out);
  } else if (spec.blocks && (record.type === 'user' || record.type === 'assistant')) {
    judgeBlocks(record.message, spec, out);
  } else {
    const env = carrier === 'transcript' ? ENVELOPES['claude:transcript'] : ENVELOPES['claude:stream'];
    const withType = new Set(['type', 'subtype']);
    for (const [k, v] of Object.entries(record)) {
      if (withType.has(k) || env.has(k) || isOurs(k)) continue;
      if (!spec.known.has(k) && !spec.ignored.has(k)) { out.fields.push(k); continue; }
      const en = spec.enums[k];
      if (en && typeof v === 'string' && !en.has(v)) out.enumDrift.push({ field: k, value: v.slice(0, 80) });
      const sub = spec.nested[k];
      if (sub && v && typeof v === 'object' && !Array.isArray(v)) judgeObject(v, sub, k + '.', null, out);
    }
  }
  if (!out.fields.length && !out.enumDrift.length) return null;
  out.fields = [...new Set(out.fields)].slice(0, 40);
  out.enumDrift = out.enumDrift.slice(0, 20);
  return out;
}

// ── the sample redactor ──────────────────────────────────────────────────────────────────────────
// A key is secret-looking by its SEGMENTS (camelCase / snake_case / kebab split), never by a
// substring: the old /key/ alternative masked the notification's own `key` — the one field a
// drift card on system/notification exists to show — and `monkey` / `hotkey` / `keyboard` with it.
// A whole segment in SECRET_SEGMENTS qualifies; `key` qualifies only as the second half of a
// credential compound (api_key / apiKey / access_key / private_key / secret_key / auth_key /
// signing_key / session_key / apiKeySource). Numbers are never masked (counts such as input_tokens).
const SECRET_SEGMENTS = new Set(['token', 'tokens', 'secret', 'secrets', 'password', 'passwd', 'pwd', 'authorization', 'bearer', 'credential', 'credentials', 'apikey', 'cookie']);
const KEY_COMPOUND_HEADS = new Set(['api', 'access', 'private', 'secret', 'auth', 'signing', 'session', 'encryption', 'license']);
function keySegments(name) {
  return String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}
function isSecretKey(name) {
  if (!name) return false;
  const segs = keySegments(name);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (SECRET_SEGMENTS.has(s)) return true;
    if ((s === 'key' || s === 'keys') && i > 0 && KEY_COMPOUND_HEADS.has(segs[i - 1])) return true;
  }
  return false;
}
/** A deep copy with every STRING value under a secret-looking key masked (numbers such as
 *  input_tokens are counts, not secrets, and stay). Depth-bounded; arrays walked. */
function redactRecord(v, depth = 0, keyName = '') {
  if (depth > 12) return '«…»';
  if (Array.isArray(v)) return v.slice(0, 200).map((x) => redactRecord(x, depth + 1, keyName));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = redactRecord(x, depth + 1, k);
    return o;
  }
  if (typeof v === 'string' && keyName && isSecretKey(keyName)) return v ? '«redacted»' : v;
  return v;
}
/** The redacted record, pretty-printed and bounded at 64 KB (the same bound as the unknown-event card). */
function unknownFieldsSample(record) {
  try {
    const s = JSON.stringify(redactRecord(record), null, 2);
    if (typeof s !== 'string') return '';
    return s.length > 65536 ? s.slice(0, 65536) + '\n… (truncated at 64 KB)' : s;
  } catch { return ''; }
}

/** Every declared field of a shape (known ∪ ignored), for the census legs. */

// The claude builds the STREAM shapes are verified against — PINNED PER CLI VERSION, never to the box (lane
// cli-2-1-288-records, B-e05e): 2.1.274 dump + the 2.1.280 additions (2026-09-22) + 2.1.281 (2026-09-23 — one new
// subtype, six fields on three shapes) + 2.1.288 (2026-10-07 — eight new subtypes, 23 fields on six shapes) + 2.1.296 (2026-10-15 — two new
// subtypes, 18 fields on ten shapes, three hook attachment payloads: FIELDS_296 / ATTACHMENT_PAYLOADS) + 2.1.306 (2026-10-21 — no new
// subtype, 21 fields on eight shapes, the two workflow_progress items: FIELDS_306 / WORKFLOW_PROGRESS_ITEMS) + 2.1.307 (2026-10-21 —
// no new subtype, 3 fields on two shapes, one attachment payload: FIELDS_307 / ATTACHMENT_PAYLOADS) + 2.1.308 (2026-10-22 —
// the 2.1.307 code rebuilt on a newer Bun runtime: its dump equals 2.1.307's in every key, field, nested object and
// sentence, so nothing is declared for it — no FIELDS_308) + 2.1.312 (2026-10-27 — the box's claude self-updated: one new subtype
// (inherited_asks_settled, remote transport only), 13 fields on two shapes, five non-record zod keys: FIELDS_312 / ZOD_NON_RECORDS;
// the same 14 sentences under new names) + 2.1.314 (2026-10-30 — the box's claude self-updated: one new subtype (ui_placed, the
// plugin UI host's, card-less), no field, no nested key, no zod non-record; the 14 sentences + ONE, m9t — ww's sentence plus a
// correction, a RUNNING call stopped (src/permission-outcome.js `stopped`) — so no FIELDS_314) + 2.1.319 (2026-11-06 — the box's claude
// self-updated: one new subtype (session_writes_lost, HANDLED, a warning line), 19 fields + one nested key: FIELDS_319; two zod non-records,
// file_unchanged gone (no row ever named it); one more sentence, OU — an Agent call its process died under) + 2.1.321 (2026-11-09 —
// npm's newest that day, and the box's claude from 12:54 PT (the owner installed it; the hotfix .387): two new subtypes (ui_notify, ui_notify_cancel, the plugin
// UI host's, card-less), 2 fields on result: FIELDS_321; one field off a stream shape: FIELDS_321_ELSEWHERE; the 16 sentences renamed) + 2.1.322
// (the box's claude by 2026-11-13, B-9ff2; dumped 2026-11-17 by lane bl-tests-e, the file READ, never run: its dump equals 2.1.321's in
// every key, field, nested object and sentence text — only the minified names moved — so nothing is declared for it, no FIELDS_322) + 2.1.328
// (2026-11-20, B-9ff2 step 2, lane bl-ci — the hosted runner's build, npm's newest on 2026-11-19, dumped ON the runner by ci.yml's fast part 1;
// on no machine of ours: three new subtypes (late_allow_not_run, shell_cwd, task_list_statuses), card-less (late_allow_not_run HANDLED since
// B-9ff2's remainder: the late-Allow card); 26 fields on twelve shapes: FIELDS_328 (25; control_cancel_request.takes_late_allow KNOWN since
// the same remainder, read by message-manager); six off a stream shape: FIELDS_328_ELSEWHERE; one nested key (rate_limit_info.memberSpendLimit); nine zod non-records +
// queued_command, an attachment payload message-manager already reads; five more sentences, src/permission-outcome.js) + 2.1.332
// (2026-11-27, 主开发 r5510, lane cli-update-needs-nothing — the hub's machine's build since 2026-11-26, dumped by the integrator's box row
// r5513, the file READ, never run: no new subtype, no sentence; 18 fields on nine stream shapes: FIELDS_332; three off a stream shape:
// FIELDS_332_ELSEWHERE; one zod non-record, page_texts; array / audio / boolean gone, never declared) + 2.1.335
// (2026-12-26, row B-6455 — the last build whose source text was read, the file READ, never run: no new subtype, no sentence; `written_at` on 71
// shapes at once: ENVELOPES; 17 fields on ten stream shapes: FIELDS_335 (15; control_cancel_request.answered KNOWN since row B-3082, task_notification.waiting_on_agents since row B-939e); two off a stream shape: FIELDS_335_ELSEWHERE; one nested key
// (session_metadata's goal); four zod non-records, a fetched page's answer). Each
// pinned build has its TRACKED dump in scripts/fixtures/claude-cli/<version>.json, judged with no binary at all;
// test-record-shape's binary oracle runs on whichever claude is installed and expects the rows of THAT build
// (SHAPE_SINCE excuses a newer row on an older build). STRICT on any developer box; on the Actions mirror (which
// installs whatever npm serves today) an UNPINNED build's drift is printed and skipped, never a red gate nobody reads.
const SCHEMA_CLI_VERSIONS = Object.freeze(['2.1.281', '2.1.288', '2.1.296', '2.1.306', '2.1.307', '2.1.308', '2.1.312', '2.1.314', '2.1.319', '2.1.321', '2.1.322', '2.1.328', '2.1.332', '2.1.335']);
const SCHEMA_CLI_VERSION = SCHEMA_CLI_VERSIONS[SCHEMA_CLI_VERSIONS.length - 1];
// THE BUILDS KNOWN BY A RECORDED RUN (row B-6455). Since 2.1.354 the vendor ships compiled form alone: the file holds no source text, so no
// dump can be taken. NO SUCH BUILD STANDS IN SCHEMA_CLI_VERSIONS: its newest is what the hosted machine installs, what the hub's draft of a
// new build is compared with and what a dump is held against, and each of these reads source text (test-cli-registration holds it).
// What such a build writes was learned from ONE run of made-up conversations against a stand-in service: scripts/fixtures/claude-cli/
// <version>-kinds-run.json, names only, printed by scripts/claude-cli-kinds.mjs; every kind and field in it is declared above. A RUN SAYS WHAT
// WAS WRITTEN IN THE SCENES IT PLAYED: each build here names those it did not (codes of NOT_PLAYED), ⚙ Diagnostics says them as NOT KNOWN,
// never as absent, and a kind this table lacks is on such a build no surprise (MessageManager.recordTable asks SCHEMA_CLI_VERSIONS alone).
const NOT_PLAYED = Object.freeze(['limit', 'refusal', 'paired']);
const RUN_CLI_VERSIONS = Object.freeze({
  '2.1.358': Object.freeze(['limit', 'refusal', 'paired']),
});

module.exports = { SCHEMA_CLI_VERSION, SCHEMA_CLI_VERSIONS, FIELDS_288, FIELDS_296, FIELDS_306, FIELDS_307, FIELDS_312, FIELDS_319, FIELDS_319_ELSEWHERE, FIELDS_321, FIELDS_321_ELSEWHERE, FIELDS_328, FIELDS_328_ELSEWHERE, FIELDS_332, FIELDS_332_ELSEWHERE, FIELDS_335, FIELDS_335_ELSEWHERE, ATTACHMENT_PAYLOADS, WORKFLOW_PROGRESS_ITEMS, ZOD_NON_RECORDS, TRANSCRIPT_KINDS, RUN_KINDS, FIELDS_RUN_358, RUN_CLI_VERSIONS, NOT_PLAYED, STOP_FIELDS, REFUSAL_FIELDS, TOOL_DENIAL_KINDS, SHAPE_SINCE, SHAPES, ENVELOPES, OURS, isOurs, CONTENT_BLOCK_TYPES, CORPUS_KNOWN, INIT_UUIDS_MEASURED, DECLARED_UPSTREAM_UNSEEN, CORPUS_ONLY_SUBTYPES, carrierOf, shapeKeyOf, unknownFields, redactRecord, unknownFieldsSample, isSecretKey, keySegments };
