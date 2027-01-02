'use strict';
/**
 * AcpMessageManager — normalizer for the 'acp-events' stream protocol
 * (S8 of docs/design-harness-plugins.md §2.3): converts the records
 * data/bin/acp-wrapper.js journals (one line per ACP v1 notification/request,
 * shape documented at the top of that file) into the WebUI's normalized
 * message shape — the same duck contract MessageManager (claude) and
 * CodexMessageManager honour: onOp/processLive/convertHistory[Async]/tail/
 * slice/turnMap/total/messages/injectPeerCard/taskState/goalState.
 *
 * Mapping (harness-neutral on purpose — the chat view never learns ACP):
 *   update.tool_call            → tool card; collapseKind from ACP ToolKind
 *                                 (read|search→read, edit|delete|move→write,
 *                                 execute→bash, think→thinking, fetch|other→mcp,
 *                                 switch_mode→null = visible)
 *   update.tool_call_update     → status/content edits on that card (diff
 *                                 content becomes Edit-style old/new input)
 *   update.agent_message_chunk  → streaming assistant text (per messageId)
 *   update.agent_thought_chunk  → streaming thinking block (per messageId)
 *   update.user_message_chunk   → user message (session/load replay; a live
 *                                 echo of the wrapper's own `user` record is
 *                                 deduped by text)
 *   update.plan                 → todos meta (same shape as TodoWrite)
 *   update.available_commands_update → slash commands on the init card
 *   update.usage_update         → usage meta (used/size → context%)
 *   usage (agy-wrapper's record, one per turn — lane agy-status-bar-facts) → usage meta: the last model call
 *                                 (context + cache), the running total (odometer), the turn's spend + time
 *   permission_request          → the harness-neutral permission card
 *                                 (ordered options with kinds) on the tool card
 *   permission_resolved         → allowed/denied on that card
 *   session/config              → init card + status (model/mode/modes/models)
 *   prompt_start                → a turn is live (a bubble that arrives now
 *                                 never closes its text; the turn's end closes
 *                                 the text above it, listed or not — r10099 (1))
 *   session while a turn is live → the process that ran it DIED (no
 *                                 prompt_end): its turn ends there, and a bubble
 *                                 still listed was never delivered (r10099 (2))
 *   prompt_end                  → finalize streams; cancelled → Interrupted,
 *                                 refusal/max_* → notice, error → error card
 *                                 (B-f3d9 U2a: on the «written» road a prompt
 *                                 that was never written started no turn — its
 *                                 cancel draws no «Interrupted»)
 *   queue_changed / queued_input → the chip on the bubble AND its place
 *                                 (B-f3d9 U1: listed ⇒ afloat below every card
 *                                 drawn since; un-listed ⇒ it lands at the head
 *                                 of the turn that takes it — the base's ONE
 *                                 rule, src/message-window.js `_placeByChip`)
 *   written / not_written       → B-f3d9 U2a (主开发 r10243): the bubble lands at
 *                                 its «written», at the head of the turn whose
 *                                 prompt_start names it (the first such record
 *                                 takes the landing off the un-listing for good);
 *                                 a «not_written» says its fate by its why; a
 *                                 frame's card (a `peer` record that names its
 *                                 id, U3) rides the same road and, left
 *                                 unwritten, was handed back
 *   notice                      → system card (level error → error status); an
 *                                 AGY_ERROR inside a live turn is worded by what
 *                                 the turn did next (U2a)
 *   step_error                  → B-f3d9 U3 (主开发 r10543): ONE dim line where
 *                                 it stands — a step agy marked as an error and
 *                                 gave no words for; error steps with nothing
 *                                 drawn between share it (its count); its tail
 *                                 «the turn went on» by U2's one rule; never
 *                                 the turn's failure
 *
 * Also exports AcpSessionMessages — the store-side reader (raw/tail/slice/
 * wrapperMeta/chatStatus/taskState/isStreaming) over the live buffer: an ACP
 * agent exposes NO transcript read API, so the wrapper's journal IS the
 * history (session/load replays the agent's own history into it on resume).
 */

const { peerOriginOf } = require('./message-manager'); // peerOriginOf = peerDisplayName's name + the PATH (S3 verify F3)
const fs = require('fs');
const path = require('path');
const { MessageWindow } = require('./message-window.js'); // the ordered card list + its window arithmetic (dc-twins M10)
const { refOf: channelRefOf } = require('./channel-ref.js'); // PURE (B-c127): a channel notice's conversation — `peerChannel`
const { groupOf: groupCardOf } = require('./group-card.js'); // PURE (lane group-report-card): a group message's card facts — `peerGroup`
const { notWrittenWhyOf } = require('./agy-not-written.js'); // PURE (B-f3d9 W2): THE CLOSED LIST of a «not_written» why — read here, never typed twice (U3: the fate map below covers exactly its READ list)
const SP = require('./sent-provenance.js'); // PURE (B-9a2e): what VibeSpace itself sent — the wrapper's record keeps no mark of a continue nobody typed

function asArray(v) { return Array.isArray(v) ? v : []; }
/** B-f3d9 U2a (主开发 r10243 (3)): the agent's OWN stream going on — a record of one of these says a turn went on after an error it noted. */
const GOES_ON = new Set(['agent_message_chunk', 'agent_thought_chunk', 'tool_call', 'tool_call_update', 'plan']);
/** B-f3d9 U3 (主开发 r10543 line 6): THE WHY → FATE MAP of a PERSON's line that leaves unwritten — ONE map, keyed by exactly the whys
 *  src/agy-not-written.js READS (NOT_WRITTEN_READ: the seven made and the older eighth; test-midturn-order §16 pins the keys equal); no
 *  why is typed anywhere else on this road. 'removed' ⇒ the existing «Removed»; 'put-back' ⇒ nothing here (the put-back's own record,
 *  queue_dropped by Stop or by 'exit', stamps the bubble and says its toast — its words are back in the input box); 'waits-again' ⇒ the
 *  wrapper lists it again under its own id. A FRAME's card takes none of these: it was handed back, whatever its why (`_processNotWritten`). */
const NOT_WRITTEN_FATE = Object.freeze({
  removed: 'removed',
  stop: 'put-back', exit: 'put-back', 'exit-while-sending': 'put-back',
  'steered-over': 'waits-again', 'not-signed-in': 'waits-again', 'not-running': 'waits-again',
  'ended-before-written': 'waits-again',   // an older record's why (W2 no longer makes it) — kept: older journals and older running wrappers hold it (主开发 r10284)
});
/** B-f3d9 U3 (主开发 r10543 line 2): THE ERROR-STEP LINE's block — its English words (the history's and a search's; the page words the facts
 *  in the reader's language, src/lib/notice-words.js stepErrorWords) and its facts {n: the error steps it stands for, wentOn: its tail}.
 *  The words say only what the record says: a step marked as an error, no details given. */
function stepErrorBlock(n, wentOn) {
  const said = n === 1 ? 'Antigravity marked a step as an error — no details given' : `Antigravity marked ${n} steps as errors — no details given`;
  return { type: 'system_info', text: wentOn ? `${said} — the turn went on` : said, stepError: { n, wentOn: !!wentOn } };
}
function toTs(value) {
  if (!value) return Date.now();
  const t = typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(t) ? t : Date.now();
}
/** agy-wrapper's sidecar copy of agy's running total ({input_tokens, output_tokens, thinking_tokens, cache_read_tokens,
 *  total_tokens}) in the odometer's totals shape, or null for any other sidecar usage (ACP's {used, size, cost}). */
function sidecarTotals(u) {
  if (!u || typeof u !== 'object' || !Number.isFinite(Number(u.total_tokens)) || Number(u.total_tokens) <= 0) return null;
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
  return { total_tokens: n(u.total_tokens), input_tokens: n(u.input_tokens), cached_input_tokens: n(u.cache_read_tokens), output_tokens: n(u.output_tokens), reasoning_output_tokens: n(u.thinking_tokens) };
}
/** The permission modes the SIDECAR names (lane agy-harness-fixes-2): its configOptions' mode select, else meta.modes'
 *  availableModes (agy-wrapper / acp-wrapper keep both current) — the journal's `session` record that also carries them is
 *  the first line the wrapper's 800 KB ring cuts, and an empty list made the bar's mode chip open nothing. */
function sidecarModes(meta) {
  const opts = asArray(meta?.configOptions).filter((o) => o && (o.category === 'mode' || o.id === 'mode')).flatMap((o) => flattenSelect(o).map((v) => String(v.value)));
  return opts.length ? opts : asArray(meta?.modes?.availableModes).map((m) => String(m?.id ?? '')).filter(Boolean);
}
function parseAcpBufferRecords(buffer) {
  const out = [];
  for (const line of String(buffer || '').split('\n')) {
    const t = RING.lineOf(line);   // 主开发 r15075 (c): as the live parser takes it — after a hub's start dtach's clear-screen burst stands glued to the ring's next line
    if (!t) continue;
    try { const r = JSON.parse(t); if (r && typeof r === 'object') out.push(r); } catch {}
  }
  return out;
}
/** THE CLOCK OF ONE READ (主开发 r15617): how long the turn it stands in has parsed. ONE for a whole read, however many texts it parses — a clock
 *  begun anew at each page of a kept head (1 MiB, mostly less than a slice) never came due: the whole head ran in one turn of the loop */
function sliceClock(sliceMs = 20) {
  let t0 = performance.now();
  return { due: () => performance.now() - t0 >= sliceMs, turn: async () => { await RING.turn(); t0 = performance.now(); } };
}
/** The records of one text, each straight into `out`, by the read's own clock; `wanted` is asked after each turn → false when it said no */
async function parseInto(out, buffer, clock, wanted = null) {
  const text = String(buffer || '');
  let at = 0;
  while (at < text.length) {
    let nl = text.indexOf('\n', at); if (nl < 0) nl = text.length;
    const t = RING.lineOf(text.slice(at, nl)); at = nl + 1;
    if (t) { try { const r = JSON.parse(t); if (r && typeof r === 'object') out.push(r); } catch {} }
    if (clock.due()) { await clock.turn(); if (wanted && !wanted()) return false; }
  }
  return true;
}
/** …the same parse IN SLICES (B-54e3, 主开发 r14465): a ring-only reader's read where it is asked (stage B's hidden attach, C3's act) —
 *  no turn parses more than `sliceMs` of the ring; the ring as it stood at the ask, each line as parseAcpBufferRecords reads it */
async function parseAcpBufferRecordsAsync(buffer, sliceMs = 20) {
  const out = [];
  await parseInto(out, buffer, sliceClock(sliceMs));
  return out;
}

// B-54e3 (主开发 r14483 round 350, r14493 round 352): THE RING-ONLY READ — in THE hub's one ring line (src/ring-read.js: one ring read at a
// time, codex's and this reader's alike), its tail joined by the one exact rule, every parse in slices (a re-read after a cut too)
const RING = require('./ring-read.js');
const FOLD_GIVE_BACK_MS = 5 * 60 * 1000;   // B-54e3 round 360 A: a whole read's snapshot waits this long for its rebuild's raw(), then gives its count back
/** a whole read's count given back (its fold done, folded or given up): the cuts kept for the session's folds stop when none is left */
function foldDone(s) { if (s && s._wholeReads > 0) { s._wholeReads--; if (!s._wholeReads) s._cutsWhileRead = null; } }
/** THE GIVE-BACK (round 371 MUST 2): its timer closes over the SESSION and the read's small MARK only ({ live, late }) — never the reader,
 *  so an abandoned reader (an ask superseded, a page reloaded mid-read) and the whole history it parsed are held by nothing. A read not yet
 *  folded gives its count back and is marked late; its raw() reads the mark */
function foldGiveBack(s, mark) { if (!mark.live) return; mark.live = false; mark.late = true; foldDone(s); }
const readRingWithTail = (session) => RING.readWithTail(() => String((session && session.buffer) || ''), (text) => parseAcpBufferRecordsAsync(text), async (recs, text) => recs.concat(await parseAcpBufferRecordsAsync(text)));

/** ACP ToolKind → the chat view's semantic fold kinds (chat.collapseKinds vocabulary). */
function collapseKindOf(kind) {
  switch (String(kind || 'other')) {
    case 'read': return 'read';
    case 'search': return 'search';
    case 'edit': case 'delete': case 'move': return 'write';
    case 'execute': return 'bash';
    case 'think': return 'thinking';
    case 'switch_mode': return null;          // deliberately visible
    case 'fetch': case 'other': default: return 'mcp';
  }
}
/** IS THIS CALL A HELPER of its own? The protocol has no word for one (its kind is «other»): OpenCode names its tool `task` until the helper has a title, and says which kind of helper it is in what the tool is handed; Antigravity's is `invoke_subagent` */
const isHelper = (u) => u.title === 'task' || u.title === 'invoke_subagent' || !!(u.rawInput && typeof u.rawInput === 'object' && typeof u.rawInput.subagent_type === 'string' && u.rawInput.subagent_type);
/** ACP ToolKind → the toolName the renderer keys its cards on. */
function toolNameOf(kind) {
  switch (String(kind || 'other')) {
    case 'read': return 'Read';
    case 'edit': return 'Edit';
    case 'delete': return 'Delete';
    case 'move': return 'Move';
    case 'search': return 'Search';
    case 'execute': return 'Bash';
    case 'think': return 'Think';
    case 'fetch': return 'Fetch';
    case 'switch_mode': return 'Mode';
    default: return 'Tool';
  }
}
function contentText(block) {
  if (!block || typeof block !== 'object') return '';
  if (block.type === 'text') return String(block.text || '');
  if (block.type === 'image') return `[image ${block.mimeType || ''}]`;
  if (block.type === 'audio') return `[audio ${block.mimeType || ''}]`;
  if (block.type === 'resource') return String(block.resource?.text || `[resource ${block.resource?.uri || ''}]`);
  if (block.type === 'resource_link') return `[${block.name || block.uri || 'resource'}]`;
  return '';
}
/** ToolCallContent[] → {output, diff|null} */
function toolContentOf(list) {
  const parts = [];
  let diff = null;
  for (const c of asArray(list)) {
    if (!c || typeof c !== 'object') continue;
    if (c.type === 'content') parts.push(contentText(c.content));
    else if (c.type === 'diff') { if (!diff) diff = { path: c.path || '', oldText: c.oldText ?? '', newText: c.newText ?? '' }; parts.push(`${c.path || ''}`); }
    else if (c.type === 'terminal') parts.push(`[terminal ${c.terminalId || ''}]`);
  }
  return { output: parts.filter(Boolean).join('\n'), diff };
}
function inputOf(tc) {
  const raw = tc?.rawInput && typeof tc.rawInput === 'object' && !Array.isArray(tc.rawInput) ? { ...tc.rawInput } : (tc?.rawInput != null ? { input: tc.rawInput } : {});
  if (tc?.title && raw.title == null) raw.title = tc.title;
  const loc = asArray(tc?.locations)[0];
  if (loc?.path && raw.file_path == null) raw.file_path = loc.path;
  if (asArray(tc?.locations).length > 1) raw.locations = tc.locations.map((l) => l?.path).filter(Boolean);
  return raw;
}
function flattenSelect(opt) {
  const out = [];
  for (const it of asArray(opt?.options)) {
    if (it && Array.isArray(it.options)) out.push(...it.options.filter(Boolean));
    else if (it) out.push(it);
  }
  return out;
}

/** lane lg-providers (主开发 r6384): an agy wrapper's sandbox card (noticeKind 'sandbox-refused') carries its structure — the CLI's
 *  failing words and the machine check's fact — so the page words the card in its own language (src/lib/notice-words.js). Bounded. */
function sandboxOfNotice(rec) {
  const s = rec && rec.noticeKind === 'sandbox-refused' && rec.sandbox && typeof rec.sandbox === 'object' ? rec.sandbox : null;
  if (!s) return null;
  const f = s.fact && typeof s.fact === 'object' ? { state: String(s.fact.state || '').slice(0, 40), why: String(s.fact.why || '').slice(0, 300) } : null;
  return { words: String(s.words || '').slice(0, 200), fact: f };
}
/** B-882d (主开发 r7552): an agy wrapper's «stopped after the vendor's error» notice (noticeKind 'agent-exited-after-error') carries
 *  its facts — the error's words (ANOTHER PARTY's text, bounded) and the exit's code — so the page words it in its own language. */
function afterErrorOfNotice(rec) {
  const a = rec && rec.noticeKind === 'agent-exited-after-error' && rec.afterError && typeof rec.afterError === 'object' ? rec.afterError : null;
  if (!a) return null;
  return { error: String(a.error || '').slice(0, 300), code: a.code == null ? null : String(a.code).slice(0, 20) };
}
/** B-4373 unit C (主开发 r7362): a conversation's pool mark not saved (noticeKind 'pool-mark-unsaved') carries its why, so the page words it
 *  in its own language (src/lib/notice-words.js poolMarkUnsavedWords). Bounded. */
function poolMarkOfNotice(rec) {
  const p = rec && rec.noticeKind === 'pool-mark-unsaved' && rec.poolMark && typeof rec.poolMark === 'object' ? rec.poolMark : null;
  return p ? { why: String(p.why || '').slice(0, 80) } : null;
}
/** a model, an effort or a mode picked in a chat of Antigravity, whose process starts anew for it (data/bin/agy-wrapper.js applySetting). Bounded: the page words it, and shows the text where it does not know the code */
const PICKED = new Set(['model', 'effort', 'mode']);
const saysOfPick = (p) => (p && PICKED.has(p.what) ? { code: 'agy-pick', what: p.what, value: String(p.value || '').slice(0, 120), running: p.running === true, waits: p.waits === true, ...(p.left ? { left: String(p.left).slice(0, 200) } : {}) } : null);
/** THE SENTENCES THAT BOTH WRAPPERS SEND AS A CODE WITH ITS FACTS (`says` of a notice; data/bin/agy-wrapper.js, data/bin/acp-wrapper.js): each code with the facts that go to the page, a text at its length, `true` = a yes. What stands here not, the page never sees: it shows the English */
const SAID = {
  'agy-stopped': {}, 'agy-steered': {}, 'agy-slash': { word: 40 }, 'agy-own-mode': { mode: 80 }, 'agy-rule': { rule: 300, tool: 120, later: true }, 'agy-once': { tool: 120, later: true },
  'agy-signed-out': { of: 20 }, 'agy-ended': { exit: 20 }, 'agy-refused-a-line': {}, 'agy-says': { words: 640 }, 'acp-pick': { what: 20, value: 120 }, 'acp-effort-kept': {}, 'acp-own-word': { name: 60, version: 40, since: 20 },
  'acp-no-pictures': {}, 'acp-no-load': { id: 120 }, 'acp-ask-not-shown': { what: 120 }, 'acp-ask-wrong': { what: 200, kind: 20, range: 40 }, 'acp-ask-empty': {}, 'acp-ask-late': {}, 'agy-ask-odd': {}, 'agy-ask-missed': { what: 600, hook: 10 }, 'own-lines-full': {}, 'own-lines-part': {}, 'own-lines': { program: 40, part: true }, 'own-lines-end': {}, 'own-lines-other': {},   // (what of a run is kept, src/said-journal.js createNumbers; the last two and the first again: the hub's own, `_ownLines` below)
  'agy-exited': { exit: 20 }, 'agy-not-signed-in': {}, 'agy-not-running': {}, 'acp-exited': { exit: 20 },   // why a turn ended (`error.says` of its `prompt_end`)
  'oc-reverted': { files: 10 }, 'oc-rolled-back': {}, 'oc-older-left': { left: 12, total: 12 }, 'oc-compacted': { auto: true }, 'oc-retry': { nth: 10, why: 300 },   // …and those of a conversation of OpenCode as it is read back (src/opencode-serve.js, src/opencode-two.js)
};
function saysOfFacts(x) {
  const lost = MessageWindow.lostSays(x); if (lost) return lost;
  if (!x || typeof x !== 'object' || !Object.hasOwn(SAID, x.code)) return null;
  const out = { code: x.code };
  for (const [k, max] of Object.entries(SAID[x.code])) if (max === true ? x[k] === true : typeof x[k] === 'string' && x[k]) out[k] = max === true ? true : x[k].slice(0, max);
  return out;
}
/** …and three of the ACP wrapper's (row B-b79a) that name their facts beside it, as the code the page words them by (src/lib/notice-words.js wrapperWords) */
const saysOfNotice = (rec) => (rec.says ? saysOfFacts(rec.says) : rec.noticeKind === 'runs-as-sent' ? { code: rec.mayAllowMore === true ? 'runs-as-sent-unplaced' : 'runs-as-sent' } : rec.noticeKind === 'not-sent' && typeof rec.modeNotHad === 'string' ? { code: 'mode-not-had', mode: rec.modeNotHad.slice(0, 80) } : rec.noticeKind === 'command_applied' ? saysOfPick(rec.pick) : null);
/** a tool that Antigravity skipped for want of an approval (data/bin/agy-wrapper.js softDenyCard): its name, '' where the program named none, and the rule its card offers. Bounded: the page words the card by it (src/lib/notice-words.js skippedToolWords) */
const skippedOf = (x) => (x && typeof x === 'object' ? { tool: String(x.tool || '').slice(0, 120), ...(x.rule ? { rule: String(x.rule).slice(0, 300) } : {}) } : null);
/** B-60a0 U2 (主开发 r12997 / r13004): THE RECEIVER's NOTICE of a peer's message that jumped the queue (noticeKind 'jump') carries its facts —
 *  the level, the sender's name (another party's text, bounded), whether nothing was open (gap at once), whether no process list was
 *  given — so the page words it in its own language (src/lib/notice-words.js jumpNoticeWords). */
const JUMP_NOTICE_LEVELS = new Set(['gap', 'now', 'kill']);
function jumpOfNotice(rec) {
  const j = rec && rec.noticeKind === 'jump' && rec.jump && typeof rec.jump === 'object' ? rec.jump : null;
  if (!j || !JUMP_NOTICE_LEVELS.has(String(j.level))) return null;
  return { level: String(j.level), sender: String(j.sender || '').slice(0, 120), once: !!j.once, noList: !!j.noList };
}
/** A USAGE WALL's room sentence (lane agy-wall-signal: src/server/stream-wall.js read it from the account's reading),
 *  carried by whichever record carried the wall first — the facts only (a name, a whole percent); the client says the
 *  sentence in the UI's language. Anything malformed ⇒ null. */
function wallRoomOf(rec) {
  const r = rec && rec.wallRoom && typeof rec.wallRoom === 'object' ? rec.wallRoom : null;
  return r && typeof r.name === 'string' && r.name && Number.isFinite(Number(r.usedPct)) ? { name: r.name.slice(0, 80), usedPct: Math.max(0, Math.min(100, Math.round(Number(r.usedPct)))) } : null;
}

class AcpMessageManager extends MessageWindow {
  constructor(sessionId) {
    super(sessionId);
    this.userMessageIds = new Map();      // webui msgId → message id
    this._queue = [];                     // the wrapper's promptQueue, as published
    this._queuedMsgIds = new Set();       // bubbles currently wearing a 'queued' chip
    this._queuePublished = false;         // has this wrapper ever published a queue? (in-band capability signal)
    this._queueVerbs = null;              // …and the verb list that publication named
    this.toolCards = new Map();           // toolCallId → message id
    this.pendingApprovals = new Map();    // requestId → {msgId, permission}
    this._asksDrawn = new Set();          // B-54e3: each wrapper ask drawn, by its instant and its record key — read twice, it is one card
    this.streams = new Map();             // `${kind}:${messageId}` → message id (open agent/thought streams)
    this._userEcho = null;                // {messageId, text, skip, msgId}
    this._currentTs = Date.now();
    this._currentLine = null;
    this._status = { model: '', permissionMode: '', permissionModeNamed: '', permissionModes: [], contextWindow: 0, lastUsage: null, totalUsage: null, turnUsage: null, turnMs: 0, total_cost_usd: 0, slashCommands: [], models: [], agentInfo: null };
    this._initMsgId = null;
    this._seenInit = false;
    this._goalState = null;
    this._lastPromptText = null;
    this._turnLive = false;               // B-f3d9 U1: between a prompt_start and its prompt_end
    this._turnBubbles = new Set();        // B-f3d9 follow (主开发 r10099 (1)): ids of the person's bubbles that ARRIVED while the running turn was live — inside that turn (the end's scan passes them); emptied at each turn's start and end, never a field of a message
    this._writtenRoad = false;            // B-f3d9 U2a (主开发 r10243): this wrapper writes «written» / «not_written» (W1) — the FIRST such record read here lands every later bubble at its «written», for good; a wrapper that writes neither keeps the landing at the un-listing
    this._startedPromptId = null;         // the prompt that the last `prompt_start` began, null: not known (lines are missing since). On the other road it tells whether the prompt that ends had begun (_processPromptEnd)
    this._writtenPromptId = null;         // U2a: the promptId of the last «written» — the turn that STARTED (on that road a prompt_end of any other prompt started no turn)
    this._agyErrorOpen = [];              // U2a (r10243 (3)): the AGY_ERROR notices drawn inside the live turn whose words wait for the turn's next record [{id, words}] — its follow (主开发 r10403 (5)): EVERY one open, each decided by the same rule
    this._waitsFor = null;                // B-f3d9 W4 (主开发 r14074): the WRAPPER's own wait facts from its queue record {since, subs, working}, this turn's
    this._turnSince = null;               // U2b (r10243 (2)): the running turn's prompt_start `ts` (ms) — the wait's age is counted from it
    this._turnSubStarts = new Set();      // U2b: the toolCallIds of the invoke_subagent starts the stream showed in THIS turn
    this._turnTools = new Set();          // …and of every call since the last turn's end: a turn that is stopped ends those that have no end yet (_toolsOver). Also one that no `prompt_start` stands in front of: a program may go on by itself, and a list may begin inside a turn
    this._stepErrorRun = null;            // B-f3d9 U3 (主开发 r10543 line 2 (a)): the error-step line still open to the next error step {id, promptId, n, turn} — `_processStepError`
    this._stepErrorsSeen = new Set();     // U3: `${sessionId}:${step}` of every error step drawn — one line per step
    this.cardsLate = false;               // row B-512b: said by whoever draws this list: how a helper's card that is still being read comes to it later — true: this list is given it (a live conversation's); 'ask': the window that shows it asks (`cards-ask`: a list that is kept nowhere)
    this._cardsAwaited = new Map();       // …the starts whose cards it waits for: toolCallId → what a later ask needs
    this._turnNo = 0;                     // U3's follow (主开发 r10779 R4): moved at every prompt_start, prompt_end and dead turn's end — an error-step line is joined only inside the turn it was opened in
  }

  // Content-derived ids (R0): rebuild reproduces the same ids for the same
  // records — a hash of the record minus its timestamp.
  static recordKey(record) {
    const { ts, n, ...stable } = record || {};   // `n`: which line of its wrapper's run it is (row B-333c); a message read back by another run keeps its id
    if (stable.kind === 'user') { if (stable.replay) { delete stable.typed; delete stable.whose; delete stable.originKind; } delete stable.replay; delete stable.conv; }   // where a message was read back from says nothing of what it is: its id stays the one it had
    let str;
    try { str = JSON.stringify(stable); } catch { str = String(record?.kind || ''); }
    return MessageWindow.hashKey(str);
  }

  // The window (get / tail / tailWindow / slice / turnMap / search) and the
  // session-state reads = MessageWindow's. ACP has no goal loop (goalState is
  // null — the status bar shows nothing); queueState = the wrapper's
  // promptQueue as published (pairs with sidecar caps.inputQueue), and
  // queueVerbsPublished null = a pre-verb-table wrapper.
  status() { return { ...this._status }; }
  taskState() {
    return { tasks: {}, todos: Array.isArray(this._todos) ? this._todos : [] };
  }

  /** Server-side peer card (same shape as the claude/codex twins). */
  injectPeerCard({ fromName, text, kind = null, group = null, exitRun = null, channel = null, i18n = null, at = null, ownNotice = false, cameAt = null }) {
    const body = String(text || '').trim();
    if (!body) return null;
    const placing = Number.isFinite(at) && at > 0;   // C1 (r7047): a placement by time inside a history conversion — its own instant, no op
    this._leaveRecord();
    this._currentTs = placing ? at : Number(cameAt) || Date.now();   // `cameAt`: message-manager's own
    if (!ownNotice) this.turnIndex++;   // r7067 (b): an own notice (the ring's card) takes the turn it fell in, never one of its own
    const msg = this._create({ role: 'user', status: 'complete', content: [{ type: 'text', text: body }], turnIndex: this.turnIndex });
    msg.originKind = 'peer-message';
    if (ownNotice) msg.ownNotice = true;
    msg.peerFrom = fromName && String(fromName).trim() ? String(fromName).trim() : null; // a name is its words, never surrounding whitespace (lane S3)
    if (kind === 'notification' || kind === 'peer') msg.peerVia = kind; // the PATH the card's words took (S3 verify F3)
    { const pi = i18n && typeof i18n === 'object' && typeof i18n.key === 'string' && i18n.key.length <= 600 ? { key: i18n.key, params: i18n.params && typeof i18n.params === 'object' ? i18n.params : {}, ...(Array.isArray(i18n.then) ? { then: i18n.then.slice(0, 16) } : {}) } : null; if (pi) msg.peerI18n = pi; }   // 主开发 r8373: the card's template and params — the page words it in its own language
    if (exitRun && typeof exitRun === 'object') msg.exitRun = exitRun;   // lane-exit-run-output E3: the run's output block (bounded by the producer)
    const cr = channelRefOf(channel);   // B-c127: a channel notice's conversation — the card's one-click link
    if (cr) msg.peerChannel = cr;
    const gc = groupCardOf(group);   // lane group-report-card: sender → group, a peer's words
    if (gc) { msg.peerGroup = gc; msg.peerVia = 'peer'; msg.peerFrom = gc.self ? null : (gc.from || msg.peerFrom); }
    if (!placing) this._emit({ op: 'create', message: msg });
    return msg;
  }

  convertHistory(records) {
    for (const r of records || []) this._processRecord(r, false);
    this._finishHistory();
    return this.messages;
  }
  /** a rebuild closes what stands open, and does not forget it: who writes it may be writing still, the hub alone started again. The next letters go on in that card (row B-f955); not where the agent gives its messages
   *  no id: the next ones may be of another answer */
  _finishHistory() { const open = [...this.streams]; this._finalizeStreaming(false); for (const [k, id] of open) if (!k.endsWith(':-')) this.streams.set(k, id); }
  get _logTag() { return 'acp-normalizer'; }
  _feedRecord(record, emit) { this._processRecord(record, emit); }
  // convertHistoryAsync / processLive / _create = MessageWindow's (CARD_FIELDS
  // = the base tail: backendMeta, collapseKind, noticeKind).

  _finalizeStreaming(emit) {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const m = this.messages[i];
      // B-f3d9 U1: never at an AFLOAT bubble — it sits below the turn's cards, not where the turn began (the claude twin's r2 M2).
      // r10099 (1): THE END CLOSES THE TURN'S TEXT WHATEVER BUBBLES STAND IN IT — nor at a bubble that ARRIVED while the turn was
      // live and was never listed (a slash command the wrapper refused, an empty msgId, a wrapper that publishes no queue): it is
      // inside the turn. The scan stops at the first person's bubble that did not arrive in the live turn — the turn's own start
      if (m.role === 'user' && m.originKind !== 'peer-message' && !this._afloat.includes(m) && !this._turnBubbles.has(m.id)) break;
      if (m.status === 'streaming') {
        m.status = 'complete';
        if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: 'complete' } });
      }
    }
    this.streams.clear();
    this._userEcho = null;
  }
  /** B-f3d9 W3 (主开发 r9903 / r13999): A REPLY BUBBLE's OWN END — the agy wrapper writes ONE `message_end` {messageId, how} a bubble that
   *  drew text (after its DONE step's own last chunk; at a restart, an exit or a turn's end for one still open). THAT bubble alone leaves
   *  its streaming frame (its pictures draw: src/lib/chat-renderers.js addPictures) — before, it stood «streaming» until a tool, a kind
   *  switch or the turn's end, so a reply that ended before a long subagent wait kept its frame for the whole wait, and a stretch agy ran
   *  by itself (no prompt_end) kept it until the person's next line. Any other open bubble stays as it is; an end naming no open
   *  bubble (one already closed by a tool or the turn's end) changes nothing. */
  _processMessageEnd(rec, emit) {
    const id = rec && typeof rec.messageId === 'string' ? rec.messageId : '';
    if (!id) return;
    for (const [key, msgId] of [...this.streams]) {
      if (key.slice(key.indexOf(':') + 1) !== id) continue;
      const m = this.messageIndex.get(msgId);
      if (m && m.status === 'streaming') { m.status = 'complete'; if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: 'complete' } }); }
      this.streams.delete(key);
    }
  }
  _closeStreams(kindPrefix, emit) {
    for (const [key, id] of [...this.streams]) {
      if (kindPrefix && !key.startsWith(kindPrefix)) continue;
      const m = this.messageIndex.get(id);
      if (m && m.status === 'streaming') { m.status = 'complete'; if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: 'complete' } }); }
      this.streams.delete(key);
    }
  }

  _processRecord(record, emit) {
    if (!record || typeof record !== 'object') return;
    this._currentRk = AcpMessageManager.recordKey(record);
    this._currentTs = toTs(record.ts || record.timestamp);
    this._currentLine = Number.isFinite(record.__line) ? record.__line : null;
    // the ws-handler echoes its own permission-response frame into the stream. A form's is the wrapper's to settle (主开发 r19496): it says what was answered, or asks again; the echo is what the page sent before anybody looked at it
    if (record.type === 'permission-response') { const p = this.pendingApprovals.get(String(record.requestId)); if (p && p.permission.askId) return; this._resolvePermission(String(record.requestId), record.approved ? 'allowed' : 'denied', emit, record.optionId || null); return; }
    if (record.type !== 'acp') return;
    switch (record.kind) {
      case 'session': return this._processSession(record, emit);
      case 'config': return this._processConfig(record, emit);
      case 'user': return this._processUser(record, emit);
      // B-f3d9 U1 (主开发 r9904): the turn is LIVE from its prompt_start to its prompt_end — a person's bubble that arrives in
      // between never closes the running turn's text (`_processUser`)
      case 'prompt_start': return this._processPromptStart(record, emit);
      case 'prompt_end': return this._processPromptEnd(record, emit);
      // B-f3d9 U2a (主开发 r10243): W1's records — the bubble lands at its «written»; a «not_written» says its fate by its why
      case 'written': return this._processWritten(record, emit);
      case 'not_written': return this._processNotWritten(record, emit);
      // U2a (r10243 (3)): the agent's own stream going on decides an AGY_ERROR notice drawn earlier in this turn — before its own card
      // U3 (主开发 r10543 line 2 (a)): …and it closes an error-step run — the turn went on: a later error step draws a line of its own
      case 'update': if (GOES_ON.has(record.update && record.update.sessionUpdate)) { this._stepErrorRun = null; if (this._agyErrorOpen.length) this._agyErrorDecide(true, emit); } if (record.configBehind === true) return;   // B-b79a: the agent's own words for its mode and model; the `config` record behind it says what the window shows
        return this._processUpdate(record.update || {}, emit, !!record.replay);
      case 'permission_request': return this._processPermissionRequest(record, emit);
      case 'permission_resolved': return this._resolvePermission(String(record.requestId), record.outcome === 'answered' || (record.outcome === 'selected' && /^allow/.test(record.optionKind || '')) ? 'allowed' : record.reason === 'ended' ? 'cancelled' : 'denied', emit, record.optionId || null, record.answers && typeof record.answers === 'object' ? record.answers : null, record.outcome === 'cancelled');
      case 'queued_input': {
        // The chip on the bubble IS the notice (codex parity); the card is the
        // fallback for a queued entry with no bubble of its own — and for a
        // wrapper that publishes NO queue (pre-release process), whose chip
        // could never clear or be acted on.
        if (this._queuePublished && this._stampQueueChip(record.msg_id || record.msgId, 'queued', emit)) { this._sayWait(emit); return; }   // U2b: it says the running turn's facts
        const msg = this._create({ role: 'system', content: [{ type: 'system_info', text: 'Queued — runs after the current turn' }], noticeKind: 'notice' });
        if (emit) this._emit({ op: 'create', message: msg });
        return;
      }
      case 'queue_changed': return this._processQueueChanged(record, emit);
      case 'queue_op_result': return this._processQueueOpResult(record, emit);
      case 'queue_dropped': return this._processQueueDropped(record, emit); // lane stop-refills-composer: Stop's put-back (the base's one method)
      case 'notice': return this._processNotice(record, emit);
      case 'step_error': return this._processStepError(record, emit);   // B-f3d9 U3 (主开发 r10543 line 2): W2's error step — one small dim line in its turn
      case 'lines_told': return this._processTold(emit);   // …and where its beginning is what the program tells of it (src/own-lines.js `mend`)
      case 'tools_over': return this._endTools(Array.isArray(record.ids) ? record.ids : [], emit);   // …and of a tool whose turn was stopped in lines that are missing
      case 'turn_over': if (this._turnLive) this._endDeadTurn(emit); else this._programOver(emit); return;   // row B-333c: the maker's own word in front of what was said between two windows (src/agy-record-source.js), never journaled: whoever ran the turn in front of it is gone
      case 'lines_missing': return this._processMissing(record, emit);   // row B-333c: the hub's own word where a whole read has no lines (src/ring-read.js inOrder), never journaled
      case 'message_end': return this._processMessageEnd(record, emit);   // B-f3d9 W3 (r9903): ONE reply bubble's end — that bubble alone completes
      case 'subagent': return this._processSubagent(record, emit);
      case 'helpers': this._helpersSaid = Number.isInteger(record.on) ? record.on : null; return;   // row B-5418: how many of them work, by the wrapper (helpersNow)
      case 'subagent_reading': return this._processReading(record, emit);   // row B-512b: the hub's own word behind a start's row, never journaled
      // `sub` = a SUBAGENT's own step (lane agy-subagent-cards): never the parent's card — its virtual session
      // sub-<subId> draws it (src/server/acp-subagents.js reads the same journal), so it falls to the default below
      case 'usage': return this._processUsage(record, emit);
      // client_request / notification / peer_result / permission_rules /
      // jump_result (B-60a0 U2: a waiting jump's later word — its hub reader is U5's) /
      // step_unknown (B-f3d9 W3: agy's step types the wrapper's table does not name, ONE record a type a process with its count): journal-only. `permission_rules` is named here for the same reason
      // codex's normalizer lists it in SKIPPED_EVENT_TYPES — it is the typed
      // answer to the read-only `read-permission-rules` verb, correlated by
      // requestId to one pending HTTP read, never a card and never a client
      // record (round-2 verifier).
      default: return;
    }
  }

  /** Stamp the queue chip on the bubble a queued message belongs to; false
   *  when there is no such bubble (a peer/nudge entry carries no msgId). */
  _stampQueueChip(msgId, state, emit) {
    if (!msgId) return false;
    const id = this.userMessageIds.get(String(msgId));
    const msg = id ? this.messageIndex.get(id) : null;
    if (!msg) return false;
    // THE CHAT'S ORDER IS THE ORDER THE AGENT LIVED (B-f3d9 U1, 主开发 r9904 — the claude twin's rule, one rule for every
    // harness): the chip's state says where the bubble is drawn (src/queue-chips.js `place`). A message the wrapper LISTS
    // ('queued') is afloat below every card the running turn draws since; the listing that un-lists it (no state: the
    // wrapper shifted it to run it, right before its prompt_start) lands it at the head of the turn that takes it. The
    // harness says «I queue this way» only by its records — a wrapper that publishes its queue and names the msgId
    // (queue_changed); one that never lists a message never floats one. No harness id is read.
    // r10099 (2): a bubble its dead process left «not delivered» (`_endDeadTurn`) that a listing names AGAIN (a hub that hands the
    // queue to the new process) is queued once more — the listing rules again: it waits afloat below every card drawn since
    if (state === 'queued' && msg.queueState === 'undelivered') this._landedFloats.delete(msg.id);
    this._placeByChip(msg, state);
    if (msg.queueState === state) return true;
    msg.queueState = state;
    if (state === 'queued') this._queuedMsgIds.add(String(msgId)); else this._queuedMsgIds.delete(String(msgId));
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { queueState: state } });
    return true;
  }

  _processQueueChanged(rec, emit) {
    const items = Array.isArray(rec.items) ? rec.items : [];
    this._queue = items;
    this._queuePublished = true;
    if (Array.isArray(rec.verbs)) this._queueVerbs = rec.verbs.map((v) => String(v));
    this._queueModeFrom = typeof rec.mode_from === 'string' && rec.mode_from ? rec.mode_from : null;   // B-b79a: from when on a mode picked holds, by this process's own word; the page has a line for each it knows (src/lib/notice-words.js `modeFromWords`), and none for another
    // B-f3d9 W4 (主开发 r14074): THE WRAPPER's OWN WITNESS of the wait — `waitsFor` {turnSince, started, working} while a turn of its own
    // runs (null otherwise); read only when the record carries it (an older wrapper writes none: the page keeps its own reading)
    if (Object.prototype.hasOwnProperty.call(rec, 'waitsFor')) {
      const w = rec.waitsFor && typeof rec.waitsFor === 'object' ? rec.waitsFor : null;
      this._waitsFor = w && Number(w.turnSince) > 0 ? { since: Number(w.turnSince), subs: Math.max(0, Math.floor(Number(w.started) || 0)), working: Number.isFinite(Number(w.working)) ? Math.max(0, Math.floor(Number(w.working))) : null } : null;
    }
    const live = new Set(items.map((it) => String(it.msgId || '')).filter(Boolean));
    for (const it of items) this._stampQueueChip(it.msgId, 'queued', emit);
    // B-f3d9 U2a (主开发 r10243): ON THE «written» ROAD THE UN-LISTING ONLY REDRAWS THE STRIP — a bubble the wrapper took off its list
    // waits in the prompt's own waits («Queued», afloat) until its «written» lands it or its «not_written» says its fate; a wrapper that
    // writes no «written» (an older agy wrapper, acp-wrapper) keeps the landing here, at the un-listing (U1)
    if (!this._writtenRoad) for (const msgId of [...this._queuedMsgIds]) if (!live.has(msgId)) this._stampQueueChip(msgId, null, emit);
    // …and the page's own reading of the list (src/lib/chat-view.js `_reconcileQueueChips`) is told which bubbles still wait unlisted —
    // on that road ALWAYS (its follow, 主开发 r10403 (1)): an empty `held` is a word too (none is handed now); off it, no word
    const held = this.queueHeld();
    this._sayWait(emit);   // U2b: a bubble listed now says the running turn's facts
    if (emit) this._emit({ op: 'meta', subtype: 'queue', items, supported: true, verbs: this._queueVerbs || null, modeFrom: this._queueModeFrom, ...(this._writtenRoad ? { held } : {}) });
  }
  /** THE HELD LIST (B-f3d9 U2's follow, 主开发 r10403 (1)): the msgIds still «Queued» here that the wrapper's list no longer names — on
   *  the «written» road, a bubble taken off the list whose «written» is not read yet: it is being HANDED. The queue op carries it, and so
   *  does the attach (src/ws-handler.js `queueHeld`): a page that attaches, reconnects or opens on a second device in that window keeps
   *  the bubble's chip, with no press. Off that road (a wrapper that writes no «written») none; a manager with no such method answers none. */
  queueHeld() {
    if (!this._writtenRoad) return [];
    const live = new Set((this._queue || []).map((it) => String((it && it.msgId) || '')).filter(Boolean));
    return [...this._queuedMsgIds].filter((m) => !live.has(m));
  }

  /** «written» {queueId, msgId, promptId} (B-f3d9 W1: the ONE write to agy's input — written, never «delivered»). B-f3d9 U2a (主开发
   *  r10243): THE BUBBLE LANDS ON THE POSITIVE RECORD — the bubble its msgId names lands at the head of the turn whose prompt_start
   *  (written just before it, the same three ids) names it. THE ROAD, by records and never by a harness name: the first «written» or
   *  «not_written» this manager reads switches it to this landing for good (`_writtenRoad`); a wrapper that writes neither keeps the
   *  landing at the un-listing. Live = rebuild: the same records in the same order, the same rule. */
  _processWritten(rec, emit) {
    this._writtenRoad = true;
    this._writtenPromptId = rec.promptId ? String(rec.promptId) : null;
    const msgId = rec.msgId ? String(rec.msgId) : '';
    if (msgId && this._queuedMsgIds.has(msgId)) this._stampQueueChip(msgId, null, emit);   // a bubble never listed (typed while idle) has nothing to land
  }

  /** «not_written» {queueId, msgId, promptId, why} — W1's leaving record. B-f3d9 U2a (主开发 r10243): THE FATE BY ITS WHY, in true
   *  words, no new chip state (test-channel-touch's census), by THE WHY → FATE MAP (`NOT_WRITTEN_FATE`, keyed by exactly the whys
   *  src/agy-not-written.js reads — U3, 主开发 r10543 line 6):
   *    · removed ⇒ the existing «Removed» (its queue_op_result says the same — idempotent);
   *    · stop / exit / exit-while-sending ⇒ nothing here: the put-back's own record (queue_dropped, by Stop or by 'exit') stamps the
   *      bubble and says its toast — its words are back in the input box;
   *    · steered-over / ended-before-written / not-signed-in / not-running ⇒ the wrapper lists it again under its own id: it WAITS
   *      AGAIN — «Queued», afloat below every card drawn since, until its «written».
   *  U3 (主开发 r10543 line 5): A FRAME THAT LEAVES UNWRITTEN WAS HANDED BACK — when the card the msgId names is a frame's (its own
   *  originKind 'peer-message': its record's `peer`), the wrapper handed its words back to the hub, whatever the why (peerBack; a frame is
   *  never listed again): the existing 'removed' state, which the renderer words for a frame's card «Not delivered — handed back to
   *  VibeSpace». A frame with no id (an older wrapper), a nudge or a retry keeps its own road (peer_result); an unknown why
   *  (`notWrittenWhyOf` null: a newer wrapper's) claims nothing and is named once in the hub's log. */
  _processNotWritten(rec, emit) {
    this._writtenRoad = true;
    const msgId = rec.msgId ? String(rec.msgId) : '';
    if (!msgId) return;
    const fate = notWrittenWhyOf(rec.why) === null ? null : NOT_WRITTEN_FATE[rec.why] || null;
    if (!fate) { this._noteUnknownWhy(rec.why); return; }   // its follow (主开发 r10403 (7)): a newer wrapper's why — one hub log line; the page says nothing new
    const id = this.userMessageIds.get(msgId), card = id ? this.messageIndex.get(id) : null;
    if (card && card.originKind === 'peer-message') { this._stampQueueChip(msgId, 'removed', emit); return; }   // U3: a frame — handed back, whatever its why
    if (fate === 'removed') this._stampQueueChip(msgId, 'removed', emit);
    else if (fate === 'waits-again') this._waitAgain(msgId, emit);
    // 'put-back': the put-back's own words (queue_dropped + its toast)
  }
  /** A put-back's bubble WAITS AGAIN (U2a): afloat once more — a bubble an earlier road had landed floats again too — wearing «Queued»,
   *  the running turn's facts on it. The chip is said again even when it already read «Queued»: a page that retired it by its own reading
   *  of the un-listing (an attach inside the prompt's waits) wears it once more. */
  _waitAgain(msgId, emit) {
    const id = this.userMessageIds.get(msgId), msg = id ? this.messageIndex.get(id) : null;
    if (!msg) return;
    this._landedFloats.delete(msg.id);
    const was = msg.queueState;
    this._stampQueueChip(msgId, 'queued', emit);
    if (emit && was === 'queued') this._emit({ op: 'edit', id: msg.id, fields: { queueState: 'queued' } });
    this._sayWait(emit);
  }

  /** THE WAIT's FACTS (B-f3d9 U2b, 主开发 r10243 (2)) on every bubble still «Queued»: `queueWait` {since: the running turn's prompt_start
   *  `ts` (never an item's — a put-back restarts that), subs: the invoke_subagent starts the stream showed in THIS turn}, or null between
   *  turns. The page words them (src/lib/wait-words.js); nothing here says the agent is alive. → an edit for each bubble whose facts moved */
  _sayWait(emit) {
    // B-f3d9 W4: the wrapper's own facts when its record gave them for this turn; else the page's own reading (an older wrapper)
    const wait = !this._turnLive ? null : this._waitsFor ? { ...this._waitsFor } : this._turnSince ? { since: this._turnSince, subs: this._turnSubStarts.size } : null;
    for (const msgId of this._queuedMsgIds) {
      const id = this.userMessageIds.get(msgId), m = id ? this.messageIndex.get(id) : null;
      if (!m || m.queueState !== 'queued') continue;
      const was = m.queueWait || null;
      if (was === wait || (was && wait && was.since === wait.since && was.subs === wait.subs && (was.working ?? null) === (wait.working ?? null))) continue;
      m.queueWait = wait;
      if (emit) this._emit({ op: 'edit', id: m.id, fields: { queueWait: wait } });
    }
  }

  /** Same contract as the codex normalizer: a `meta` op for the strip (so a
   *  pending row always ends), a chip transition only for the verbs that
   *  change what a bubble MEANS, and a visible card for every failure.
   *  The sentences are this harness's own — "cannot steer" here is a property
   *  of ACP v1, not of a turn kind — so they stay next to the wrapper that
   *  produces the reasons rather than sharing codex's switch. */
  _processQueueOpResult(rec, emit) {
    const ok = rec.ok !== false;
    const text = ok ? '' : AcpMessageManager.queueOpFailureText(rec);
    // …with an empty id for a verb that names no item (the codex twin's rule).
    if (emit) this._emit({ op: 'meta', subtype: 'queue-result', queueOp: rec.op, id: String(rec.id || ''), ok, reason: rec.reason || null, text: text || null });
    if (ok) {
      // 'reorder'/'edit' leave the bubble a queued message of yours — only a
      // removal changes what it means. A steer (agy: the running turn is
      // stopped and the message runs first) is said by the listing that
      // un-lists it: it lands at the head of the turn that takes it.
      if (rec.op === 'remove') this._stampQueueChip(rec.msg_id || rec.msgId, 'removed', emit);
      return;
    }
    const msg = this._create({ role: 'system', content: [{ type: 'system_info', text }], noticeKind: 'notice' });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** PURE: the sentence for a failed ACP queue op (every branch says what is
   *  true for the message NOW). */
  static queueOpFailureText(rec) {
    switch (rec.reason) {
      case 'gone': return 'That message is no longer queued — it already ran.';
      case 'not-steerable': return 'This agent cannot steer a running turn — the message runs when this turn ends.';
      case 'not-startable': return 'This agent runs one prompt at a time — the queued message starts as soon as the current one ends.';
      case 'not-editable': return 'That message is not yours to rewrite — you can remove it instead.';
      case 'anchor-gone': return 'The message it was dropped after is no longer queued — nothing was moved.';
      case 'empty-text': return 'An edited message needs some text — remove it instead.';
      case 'unknown-op': return `Unsupported queue action "${rec.op}".`;
      default: {
        const what = rec.op === 'remove' ? 'remove' : rec.op === 'reorder' ? 'move' : rec.op === 'edit' ? 'edit' : 'steer';
        return `Could not ${what} the queued message${rec.detail ? `: ${rec.detail}` : ''}.`;
      }
    }
  }

  _ensureInit(emit, source) {
    if (this._seenInit) return;
    if (!emit) return; // the init card is a LIVE artefact (attach status carries the same facts)
    this._seenInit = true;
    const msg = this._create({
      role: 'system',
      content: [{
        type: 'system_info',
        text: `Model: ${this._status.model || 'unknown'}`,
        initData: { model: this._status.model || '', permissionMode: this._status.permissionMode || '', slashCommands: this._status.slashCommands || [], source },
      }],
    });
    this._initMsgId = msg.id;
    this._emit({ op: 'create', message: msg });
  }
  _patchInit(emit) {
    const init = this._initMsgId ? this.messageIndex.get(this._initMsgId) : null;
    const d = init?.content?.[0]?.initData;
    if (!d) return;
    d.model = this._status.model || '';
    d.permissionMode = this._status.permissionMode || '';
    d.slashCommands = this._status.slashCommands || [];
    init.content[0].text = `Model: ${this._status.model || 'unknown'}`;
    if (emit) this._emit({ op: 'edit', id: init.id, fields: { content: init.content } });
  }
  _applyConfig(rec) {
    if (rec.model != null) this._status.model = String(rec.model || '');
    if (rec.mode != null) this._status.permissionMode = String(rec.mode || '');
    if ('modeNamed' in rec) this._status.permissionModeNamed = String(rec.modeNamed || '');   // B-2063 A: the mode the agent program NAMED at its start, beside the picked one
    if (Array.isArray(rec.modeValues)) this._status.permissionModes = rec.modeValues.map(String);
    else if (Array.isArray(rec.configOptions)) {
      const modeOpt = rec.configOptions.find((o) => o && (o.category === 'mode' || o.id === 'mode'));
      if (modeOpt) this._status.permissionModes = flattenSelect(modeOpt).map((o) => String(o.value));
    }
    if (Array.isArray(rec.models)) this._status.models = rec.models.map((m) => ({ id: String(m.id), label: m.label || String(m.id) }));
  }
  _processSession(rec, emit) {
    // r11870 C5: the «confirmed» record (data/bin/agy-wrapper.js: a CLI's own init named its asked id) is a fact for the HUB (acp-events
    // keeps it on the session); it carries no agent info and changes nothing the page shows — this reader stays off it. FIRST, before
    // the dead-turn road below (the idle-move chain's train form): the wrapper writes «confirmed» at EVERY start of its CLI, a restart
    // inside a live turn too (a steer, Stop, a switch), naming the conversation's own id — read there, it would end a live turn as dead
    if (rec && rec.how === 'confirmed') return;
    // B-f3d9 U1: a new agent process runs no turn yet. r10099 (2): a `session` while a turn is LIVE says the process that ran it
    // DIED — a wrapper writes `session` once a process (data/bin/agy-wrapper.js adoptConversation's guard; acp-wrapper at its
    // start), its own child restarts (a steer, Stop, a switch) write none, and a SIGTERM / SIGHUP / SIGKILL writes no prompt_end.
    // Its turn ends HERE (`_endDeadTurn`); a plain `session` (no turn live: a fresh start, a resume) is exactly what it was
    // …ONLY WHEN AN EARLIER `session` WAS SEEN in this manager (record 3509's round, lens two; the lane's reading): a new
    // conversation's FIRST session waits for agy's first event while the sign-in gate opens after its grace (agy-wrapper.js
    // adoptConversation; AUTH_GRACE_MS), so it can arrive INSIDE turn 1 — that turn is alive and its queue still held. A resume
    // is a new session and a new journal, so a real death's next session reaches this manager only where one journal carries both
    // — a BELT no production road reaches today (the hub mints a new id and buffer at every create, ws-create.js). AND IT NAMES THE
    // SAME CONVERSATION: a process that died and came back into this journal resumes this conversation (agy-wrapper.js passes
    // --conversation at every start); an init naming ANOTHER id inside one live wrapper (adoptConversation's one guard) writes a
    // second `session` while that wrapper still holds its queue — no death
    if (this._status.sessionId && (rec.sessionId || null) === this._status.sessionId) { if (this._turnLive) this._endDeadTurn(emit); else this._toolsOver(true, emit); }
    this._helpersOn = null;   // (a process begins here: what the one before it had running is none of its helpers. The wrapper's own number says that itself)
    this._status.agentInfo = rec.agentInfo || null;
    this._status.sessionId = rec.sessionId || null;
    this._applyConfig(rec);
    this._ensureInit(emit, rec.how || 'new');
  }
  /** THE DEAD TURN'S END (B-f3d9 follow, 主开发 r10099 (2)): the new process's first record ends the turn its dead process ran —
   *  · its text closes (the end's own scan, as at a prompt_end: `_finalizeStreaming`);
   *  · the turn ENDED (`_noteTurnEnded`): what it left afloat and no longer listed lands at ITS end now, never a turn late;
   *  · A QUEUE THAT DIED WITH ITS PROCESS IS NOT «queued»: a bubble still listed sat in the dead wrapper's own queue and never
   *    reached the agent — 'undelivered' (src/queue-chips.js: it never reached the agent; it starts no turn), drawn where it
   *    stands, at the dead turn's end; the strip's rows go with the queue they named. A later listing that names it again rules
   *    again (`_stampQueueChip`). A SIGTERM / SIGHUP leaves none listed: its `queue_dropped` by:'exit' already said 'removed'
   *    and put the words back into the input box (the base's `_processQueueDropped`). */
  _endDeadTurn(emit) {
    this._turnLive = false;
    this._turnNo++;   // U3's follow (r10779 R4): a turn ended — an error-step line of it is joined no more
    this._agyErrorDecide(false, emit);   // U2a: a notice still waiting for its turn's next record keeps its words — that turn never said
    this._turnSince = null; this._turnSubStarts.clear(); this._waitsFor = null;   // U2b: no turn runs now (W4: nor its wrapper's facts)
    this._finalizeStreaming(emit); this._toolsOver(true, emit);
    this._turnBubbles.clear();
    this._noteTurnEnded();
    this._landEndedTurn(null);
    this._queueOver(emit);
    // record 3509's round, point (6) (B-f3d9 U2a): A TURN ENDED — as a prompt_end says it: the page's turn epoch moves and its typing stops
    if (emit) this._emit({ op: 'meta', subtype: 'turn_complete', data: { cost: 0, modelUsage: null } });
  }
  /** …and in a record, where its window went between two turns (`turn_over`): what it had begun by itself is over, and its queue is gone as well. In a chat a `session` with no turn live says nothing of a queue (r10099) */
  _programOver(emit) { this._toolsOver(true, emit); this._queueOver(emit); }
  /** what waited in the queue of a program that is gone never reached the agent: «Not delivered», where it stands */
  _queueOver(emit) {
    const listed = this._afloat.filter((m) => m.queueState === 'queued' && m.webuiMsgId).map((m) => String(m.webuiMsgId));
    for (const msgId of new Set([...listed, ...this._queuedMsgIds])) this._stampQueueChip(msgId, 'undelivered', emit);
    // r10469 (2): its op carries the held list too (empty: every bubble the dead queue held was just said «Not delivered»)
    if (this._queue.length) { this._queue = []; if (emit) this._emit({ op: 'meta', subtype: 'queue', items: [], supported: true, verbs: this._queueVerbs || null, held: [] }); }
  }
  /** A turn is LIVE from its prompt_start to its prompt_end (B-f3d9 U1 — a bubble that arrives between never closes its text; r10099 (1):
   *  a new turn's bubbles are its own). U2b (主开发 r10243 (2)): its own `ts` is the wait's T — the age every bubble still waiting says —
   *  and its subagent starts are counted from none. */
  _processPromptStart(rec, emit) {
    this._turnLive = true; this._startedPromptId = rec && rec.promptId ? String(rec.promptId) : null;
    this._turnNo++;   // U3's follow (r10779 R4): a new turn — no error-step line of another one is joined in it
    this._turnBubbles.clear();
    this._agyErrorOpen = [];
    const t = Date.parse(rec && rec.ts ? String(rec.ts) : '');
    this._turnSince = Number.isFinite(t) ? t : null;
    this._turnSubStarts.clear();
    this._waitsFor = null;   // B-f3d9 W4: the earlier turn's facts; this turn's come with the wrapper's next queue record
    this._sayWait(emit);
  }
  _processConfig(rec, emit) {
    const prevModel = this._status.model, prevMode = this._status.permissionMode;
    this._applyConfig(rec);
    if (this._seenInit && (prevModel !== this._status.model || prevMode !== this._status.permissionMode || rec.source === 'agent')) this._patchInit(emit);   // (`agent`: it said its options anew, the lists may differ too)
  }

  _processUser(rec, emit) {
    const content = [];
    for (const b of asArray(rec.content)) {
      if (b?.type === 'text' && b.text) content.push({ type: 'text', text: String(b.text) });
      if (b?.type === 'image' && b.data) content.push({ type: 'image', mediaType: b.mediaType || 'image/png', data: b.data });
    }
    if (!content.length) return;
    const text = content.map((b) => b.text || '').join('\n');
    // row B-333c: READ OUT OF ITS PROGRAM's OWN STORE, UNDER THE TIME AT WHICH IT WAS SAID (`conv`: whose): the program calls each message the user's, and whose it is says VibeSpace's own record (src/sent-provenance.js saidBy). Without it the line says it itself (`typed`, `whose`, `originKind`: src/agy-record-source.js signed), or nothing is known
    const by = !rec.replay || rec.peer ? {} : rec.conv ? SP.saidBy(SP.rowsFor(rec.conv), { at: this._currentTs, text }) : rec;
    if (by.peer) { this._processUser({ ...rec, peer: by.peer }, emit); return; }
    if (rec.peer) {
      // the PATH the words took (S3 verify F3): the wrapper's recorded kind, else the rung that names the delivered text
      const inferred = peerOriginOf(null, text);
      const from = rec.peer.name ? String(rec.peer.name) : inferred.name;
      const via = rec.peer.kind === 'notification' || rec.peer.kind === 'peer' ? rec.peer.kind : inferred.via;
      const body = typeof rec.peer.body === 'string' && rec.peer.body.trim() ? [{ type: 'text', text: rec.peer.body }] : content;
      this.turnIndex++;
      const msg = this._create({ role: 'user', status: 'complete', content: body, turnIndex: this.turnIndex });
      msg.originKind = 'peer-message';
      msg.peerFrom = from;
      if (via) msg.peerVia = via;
      const cr = channelRefOf(rec.peer.channel);   // B-c127: the channel notice's conversation (its name is the card's link)
      if (cr) msg.peerChannel = cr;
      // B-f3d9 U3 (主开发 r10543 line 3, law 4): A FRAME's CARD LANDS AT ITS «written» — a `peer` record that names its frame's id (W2: ONE
      // id on its `user` record, its queue item, its prompt_start and «written» / «not_written») registers the card as a person's bubble is
      // registered; U1's and U2's roads carry it from there (listed ⇒ afloat below every card drawn since; its «written» ⇒ the head of the
      // turn whose prompt_start names it). By the record, never by the id's form or a version: a record with no id (an older wrapper) is
      // drawn at its arrival, as before
      const frameId = typeof rec.msgId === 'string' ? rec.msgId : '';
      if (frameId) { msg.webuiMsgId = frameId; this.userMessageIds.set(frameId, msg.id); if (this._turnLive) this._turnBubbles.add(msg.id); }
      this._lastPromptText = text;
      if (emit) this._emit({ op: 'create', message: msg });
      return;
    }
    // B-f3d9 U1: a bubble that arrives while a turn is LIVE (prompt_start … prompt_end) never closes that turn's text — the
    // agent has not read it; its next chunk goes on in the same card, above the bubble (afloat once the wrapper lists it).
    // r10099 (1): it is INSIDE that turn (`_turnBubbles`, below) — the turn's end closes the text above it, listed or not
    if (!this._turnLive) this._finalizeStreaming(emit);
    const msgId = rec.msgId ? String(rec.msgId) : null;
    // r15151: VIBESPACE's OWN CONTINUE (src/server/auto-resume.js) is labelled as every harness's is, never «you typed this»: the hub's record
    // names it (originKind, its note); the wrapper's own record of the line names nothing — the hub's sent record does (the codex twin's rule)
    const own = rec.originKind === 'auto-resume' || by.originKind === 'auto-resume' || (rec.originKind === undefined && SP.kindFor({ conv: this._status.sessionId, at: this._currentTs, text }) === 'auto-resume')
      ? { originKind: 'auto-resume', ...(typeof rec.originNote === 'string' && rec.originNote ? { originNote: rec.originNote } : {}) } : null;
    if (msgId) {
      const existingId = this.userMessageIds.get(msgId);
      const existing = existingId ? this.messageIndex.get(existingId) : null;
      if (existing) {
        existing.content = content; existing.status = 'complete';
        existing.webuiMsgId = msgId;
        if (own) Object.assign(existing, own);
        this._lastPromptText = text;
        if (emit) this._emit({ op: 'edit', id: existing.id, fields: { content, status: 'complete', webuiMsgId: msgId, ...(own || {}) } });
        return;
      }
    }
    this.turnIndex++;
    const msg = this._create({ role: 'user', content, turnIndex: this.turnIndex });
    if (this._turnLive) this._turnBubbles.add(msg.id);   // r10099 (1): it arrived while the turn was live — inside that turn
    // The webui msgId rides the MESSAGE (not only the side map): the queue chip
    // joins a rendered bubble to its queue row on the CLIENT, which never sees
    // `userMessageIds`. Same stamp as the codex normalizer.
    if (msgId) { msg.webuiMsgId = msgId; this.userMessageIds.set(msgId, msg.id); }
    if (own) Object.assign(msg, own);
    else if ((msgId && !rec.replay) || by.typed) msg.typed = true;   // sent from VibeSpace: the person's words, whatever tag they open with (message-manager userRecordOf's stamp).
    // A record read back from a program's own store (`replay`) has the store's id: a prompt of VibeSpace's own stands in a person's place there too
    if (by.whose) msg.whose = by.whose;   // nobody can say who sent it: no surface takes it for the person's (src/assistant-note.js personRow)
    this._lastPromptText = text;
    if (emit) this._emit({ op: 'create', message: msg });
  }

  _processPromptEnd(rec, emit) {
    this._turnLive = false;
    this._turnNo++;   // U3's follow (r10779 R4): the turn ended — an error-step line of it is joined no more
    const reason = rec.stopReason || 'end_turn';
    // U2a (r10243 (3)): THE AGY_ERROR NOTICE's WORDS at the turn's own end — 'end_turn' went on after it; any other end keeps the
    // notice as drawn (a turn that ends failed keeps its own error card, below)
    this._agyErrorDecide(reason === 'end_turn', emit);
    this._turnSince = null; this._turnSubStarts.clear(); this._waitsFor = null;   // U2b: the wait has no running turn now (W4: nor its wrapper's facts)
    this._sayWait(emit);
    this._noteTurnEnded();   // B-f3d9 U1 (the claude twin's result): what is afloat and no longer listed (removed) lands at the next turn's first card
    this._finalizeStreaming(emit);
    // B-f3d9 U2a (主开发 r10243): A STOP OR A STEER THAT CANCELS A PROMPT STILL IN ITS WAIT drew «Interrupted» for a turn that never
    // started — on the «written» road a prompt whose promptId was never written started no turn (its «not_written» says what became
    // of its line); a turn that did start keeps «Interrupted». A wrapper that writes no «written» keeps today's card
    // …nor for one that did not run for its mode (`began: false`, row B-b79a): nothing ran, and where it was a person's a card says why
    const started = rec.began !== false && (!this._writtenRoad || !rec.promptId || String(rec.promptId) === this._writtenPromptId);
    // …and it stops no tool either: a program may be at work between two turns, and goes on
    const ran = started && (this._writtenRoad || !rec.promptId || !this._startedPromptId || String(rec.promptId) === this._startedPromptId), cut = reason === 'error' || (reason === 'cancelled' && ran); if (cut || reason !== 'cancelled') this._toolsOver(cut, emit);
    this._turnBubbles.clear();   // r10099 (1): the turn ended — its scan passed its own bubbles; a later scan stops at them
    if (reason === 'cancelled' && !started) {
      // no card: nothing ran
    } else if (reason === 'cancelled') {
      const msg = this._create({ role: 'system', status: 'interrupted', content: [{ type: 'system_info', text: 'Interrupted', row: { code: 'interrupted' } }] });   // `row`: which row it is, for the page's words (src/lib/notice-words.js rowWords); the text is its English
      if (emit) this._emit({ op: 'create', message: msg });
    } else if (reason === 'error') {
      const wallRoom = wallRoomOf(rec), why = saysOfFacts(rec.error?.says); // the usage wall's room, when this record carried the wall first (lane agy-wall-signal r2)
      const msg = this._create({ role: 'system', status: 'error', content: [{ type: 'system_info', text: `Error: ${rec.error?.message || 'prompt failed'}`, row: rec.error?.message ? { code: 'error', ...(why ? { says: why } : {}) } : { code: 'failed' }, ...(wallRoom ? { wallRoom } : {}) }] });
      if (emit) this._emit({ op: 'create', message: msg });
    } else if (reason !== 'end_turn') {
      const [text, code] = reason === 'refusal' ? ['The agent refused to continue (this prompt and everything after it is dropped from its context)', 'refused']
        : reason === 'max_tokens' ? ['Stopped: the agent hit its token limit for this turn', 'max-tokens']
          : reason === 'max_turn_requests' ? ['Stopped: the agent hit its per-turn request limit', 'max-requests']
            : [`Stopped: ${reason}`, 'stopped'];
      const msg = this._create({ role: 'system', content: [{ type: 'system_info', text, row: { code } }], noticeKind: 'notice' });
      if (emit) this._emit({ op: 'create', message: msg });
    }
    if (emit) this._emit({ op: 'meta', subtype: 'turn_complete', data: { cost: 0, modelUsage: null } });
  }

  /** THE TOOLS OF A TURN THAT IS OVER. One that was stopped, or whose program failed or died, ends what it had begun, and nobody writes an end for it: the card went on turning for good (the protocol says it too: a client marks the calls of a turn that it cancels). It says «interrupted», as Claude's does.
   *  Not one that waits for the person's word (it ends with that, `_resolvePermission`), nor one the program had skipped, nor a helper, whose own record says how it stands; nor any of a turn that ended by itself (`cut` false): what it left running behind itself may still end. An end that comes late after all is taken (_toolCallUpdate) */
  _toolsOver(cut, emit) { this._endTools(cut ? this._turnTools : [], emit); this._turnTools.clear(); }
  _endTools(ids, emit) {
    for (const id of ids) {
      const m = this.messageIndex.get(this.toolCards.get(id)); if (!m || m.status !== 'pending' || m.taskInfo || (m.permission && (m.permission.skipped || !m.permission.resolved))) continue;
      m.status = m.toolStatus = 'error'; if (emit) this._emit({ op: 'edit', id: m.id, fields: { status: m.status, toolStatus: m.toolStatus } });
    }
  }

  /** agy-wrapper's per-turn `usage` record (lane agy-status-bar-facts; its fields: src/agy-turn-usage.js turnUsage) →
   *  the ONE usage meta every harness's bar reads: `last` (the turn's last model call) is the context and the cache
   *  hit rate, exactly claude's last-message reading — absent, nothing the bar had is overwritten (a sum is never a
   *  context); `total` is the odometer in codex's totals shape (cached = agy's cache reads, reasoning = its thinking);
   *  the turn's spend + time ride beside. A model agy NAMED is the served model; one it was only started with is not. */
  _processUsage(rec, emit) {
    const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
    const last = rec.last && typeof rec.last === 'object' ? rec.last : null, tot = rec.total && typeof rec.total === 'object' ? rec.total : null;
    if (last) this._status.lastUsage = { input_tokens: n(last.input), cache_read_input_tokens: n(last.cacheRead), cache_creation_input_tokens: 0 };
    if (tot) this._status.totalUsage = { total_tokens: n(tot.total), input_tokens: n(tot.input), cached_input_tokens: n(tot.cacheRead), output_tokens: n(tot.output), reasoning_output_tokens: n(tot.thinking) };
    // W2 (r10251): a result that closed no turn — its spend is in the total; the LAST turn's own figure and time stay as they were, and the
    // spend given to no turn rides beside them (`unattributed`: the spend when known, {} when not), so the page SAYS the absence
    if (rec.unattributed && typeof rec.unattributed === 'object') this._status.unattributed = { ...rec.unattributed };
    else {
      this._status.unattributed = null;
      this._status.turnUsage = rec.turn && typeof rec.turn === 'object' ? { ...rec.turn } : null;
      if (rec.durationSeconds != null && Number.isFinite(Number(rec.durationSeconds))) this._status.turnMs = Math.round(Number(rec.durationSeconds) * 1000);
    }
    if (!emit) return;
    this._emit({ op: 'meta', subtype: 'usage', data: { ...(last ? this._status.lastUsage : { input_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }), contextWindow: this._status.contextWindow || 0, totals: this._status.totalUsage || null, turn: this._status.turnUsage, turnMs: this._status.turnMs || 0, unattributed: this._status.unattributed || null } });
    if (rec.modelFrom === 'agy' && rec.model) this._emit({ op: 'meta', subtype: 'served-model', data: { model: String(rec.model) } });
  }

  /** WHERE LINES OF THE AGENT's ARE MISSING, OR OLDER ONES STAND THAT ONE OPENING DOES NOT READ: a line of the chat at their place, with how many. What is said below it is another piece than what is said above it: no bubble goes on across it */
  _processMissing(rec, emit) {
    const n = Math.floor(Number(rec.lines)), past = rec.past === true;
    if (!(n > 0)) return;
    this._closeStreams('', emit); this._startedPromptId = null;
    const text = past ? `Not shown here: ${n} older record(s) of this conversation. Opening it shows its newest part.` : `Missing here: ${n} record(s) of this conversation. VibeSpace did not get them.`;
    const msg = this._create({ role: 'system', content: [{ type: 'system_info', text, says: { code: past ? 'own-lines-past' : 'own-lines-missing', n: String(n) } }], noticeKind: 'own-lines' });
    if (emit) this._emit({ op: 'create', message: msg });
  }
  /** …AND ABOVE A BEGINNING THAT VIBESPACE DID NOT KEEP, AND THAT ITS PROGRAM TELLS: whose words these are */
  _processTold(emit) {
    this._closeStreams('', emit); const msg = this._create({ role: 'system', content: [{ type: 'system_info', text: "VibeSpace's own record of this conversation begins later. What stands here is what its program tells of the time before.", says: { code: 'own-lines-told' } }], noticeKind: 'own-lines' });
    if (emit) this._emit({ op: 'create', message: msg });
  }
  _processNotice(rec, emit) {
    const text = String(rec.text || '');
    if (!text || this._tornTold(rec)) return;
    const isErr = rec.level === 'error';
    const wallRoom = wallRoomOf(rec);
    const sandbox = sandboxOfNotice(rec);   // lane lg-providers (r6384): the sandbox card's structure, worded by the page in its own language
    const afterError = afterErrorOfNotice(rec);   // B-882d: the «stopped after the vendor's error» facts, worded by the page
    const poolMark = poolMarkOfNotice(rec);   // B-4373 unit C: a pool mark not saved, worded by the page in its own language
    const says = saysOfNotice(rec);   // B-b79a: a message that runs in the mode it was sent in, or went back for it
    const jump = jumpOfNotice(rec);   // B-60a0 U2: a peer's message that jumped the queue, worded by the page in its own language
    const msg = this._create({ role: 'system', status: isErr ? 'error' : 'complete', content: [{ type: 'system_info', text: isErr ? `Error: ${text}` : text, ...(wallRoom ? { wallRoom } : {}), ...(sandbox ? { sandbox } : {}), ...(afterError ? { afterError } : {}), ...(poolMark ? { poolMark } : {}), ...(jump ? { jump } : {}), ...(says ? { says } : {}) }], noticeKind: rec.noticeKind || 'notice' });
    // B-f3d9 U2a (主开发 r10243 (3)): an AGY_ERROR line read INSIDE a live turn is drawn as it was; the turn's next record decides its words
    if (isErr && rec.noticeKind === 'agy-error' && this._turnLive) this._agyErrorOpen.push({ id: msg.id, words: text.replace(/^Antigravity:\s*/, '').slice(0, 300) });   // r10403 (5): a second one never takes the first's place
    if (emit) this._emit({ op: 'create', message: msg });
  }
  /** THE AGY_ERROR NOTICE's WORDS (B-f3d9 U2a, 主开发 r10243 (3)) — decided ONCE, by the first later record of the SAME turn that says what
   *  the turn did next: the agent's own stream going on (a text or thought chunk, a tool call or its update, a plan — `GOES_ON`) or the
   *  turn's own end with 'end_turn' ⇒ «Antigravity noted an error (the turn went on)», the vendor's words kept (src/lib/notice-words.js
   *  agyErrorWentOnWords words it in the reader's language; this English text is the same sentence); any other end (error, cancelled,
   *  refusal …), a dead turn's end or a new turn's start ⇒ it keeps the words it was drawn with. Live = rebuild: the same order decides. */
  _agyErrorDecide(wentOn, emit) {
    const open = this._agyErrorOpen;
    if (!open.length) return;
    this._agyErrorOpen = [];
    // its follow (主开发 r10403 (5)): EVERY notice the turn left open is decided by the same record — two notices in one live turn
    // each read «went on» when the turn went on, and each keep their words when it did not
    for (const o of wentOn ? open : []) {
      const msg = this.messageIndex.get(o.id);
      if (!msg) continue;
      const b = msg.content && msg.content[0] ? msg.content[0] : { type: 'system_info' };
      // U3 (主开发 r10543 line 2): EACH ENTRY ITS OWN DECIDED WORDS — an error step's line takes its tail (its count kept); an AGY_ERROR
      // notice its own sentence with the vendor's words
      const content = o.stepError ? [stepErrorBlock((b.stepError && b.stepError.n) || 1, true)] : [{ ...b, text: `Antigravity noted an error (the turn went on): «${o.words}»`, agyError: { words: o.words, wentOn: true } }];
      msg.content = content; msg.status = 'complete';
      if (emit) this._emit({ op: 'edit', id: msg.id, fields: { content, status: 'complete' } });
    }
  }

  /** AN ERROR STEP IS ONE SMALL LINE IN ITS TURN (B-f3d9 U3, 主开发 r10543 line 2) — W2's «step_error» {sessionId, step, promptId, at}: agy
   *  marked a step of its stream as an error and gave NO words. ONE DIM LINE where it stands in the stream (the normal create road: above
   *  any afloat bubble), in the house form of a quiet line — a system notice with no level, as an 'info' notice is drawn (`_processNotice`
   *  → the renderer's plain system line; its own words: chat-renderers renderSystemMsg 'agy-step-error'): never a card, no alarm colour, no
   *  toast, no tray item, and NEVER the turn's failure (status complete, no level: no prompt_end status, no error card, no count moves).
   *  (a) IT NEVER FLOODS A TURN — «NOTHING DRAWN BETWEEN», read at ONE place, here, when the next error step comes: the open line is still
   *  the last card placed (`_lastPlaced`: any card created since stands below it; a bubble afloat is not placed, one that landed is), for
   *  the same written prompt IN THE SAME TURN (U3's follow, r10779 R4: `_turnNo`), still undecided, and no record of the agent's own stream came since (GOES_ON closes the run at its
   *  dispatch). Then the step joins the line, which carries the count (one edit op). Records that draw nothing (usage, seen, a queue
   *  listing) leave the run open. ITS TAIL BY U2's ONE RULE: the line joins the open list (`_agyErrorOpen`) — the turn going on ⇒ «… — the
   *  turn went on»; a turn that ends failed keeps it as drawn. promptId null (no written prompt open on it): drawn, never decided. One
   *  line per (sessionId, step): a second record of a step already drawn draws nothing. Live = rebuild: the same records, the same line. */
  _processStepError(rec, emit) {
    const step = Number.isInteger(rec.step) ? rec.step : null;
    if (step !== null) {
      const key = `${rec.sessionId || ''}:${step}`;
      if (this._stepErrorsSeen.has(key)) return;
      this._stepErrorsSeen.add(key);
    }
    const promptId = rec.promptId ? String(rec.promptId) : null;
    // U3's follow (主开发 r10779 R4 «two turns never share one line»): the run is joined only inside the turn it was opened in — a
    // prompt_start, a prompt_end or a dead turn's end between (a turn that placed no card and streamed nothing) closes it, a null
    // promptId's run too
    const run = this._stepErrorRun && this._stepErrorRun.turn === this._turnNo ? this._stepErrorRun : null, line = run ? this.messageIndex.get(run.id) : null;
    if (line && run.promptId === promptId && this._lastPlaced() === line && (promptId === null || this._agyErrorOpen.some((o) => o.id === line.id))) {
      run.n++;
      line.content = [stepErrorBlock(run.n, false)];
      if (emit) this._emit({ op: 'edit', id: line.id, fields: { content: line.content, status: 'complete' } });   // a status rides it: the page redraws a complete system line only then
      return;
    }
    const msg = this._create({ role: 'system', status: 'complete', content: [stepErrorBlock(1, false)], noticeKind: 'agy-step-error' });
    this._stepErrorRun = { id: msg.id, promptId, n: 1, turn: this._turnNo };
    if (promptId && this._turnLive) this._agyErrorOpen.push({ id: msg.id, stepError: true });
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** THE SUBAGENT CARD (lane agy-subagent-cards — the owner 2026-10-21: «使用子代理的时候怎么没有子代理卡片查看细节»): the
   *  wrapper's `subagent` record (data/bin/agy-wrapper.js, from the agy store) turns its invoke_subagent row into the
   *  Agent card — role, type, the task the parent gave, state, spawn step, elapsed time, the answer — whose taskInfo
   *  names the virtual session sub-<subId> it opens. Re-sent on every change; the card owns the row from then on (a
   *  later tool_call_update for it changes nothing). A record for a row this journal never drew opens the card itself. */
  _processSubagent(rec, emit) {
    const subId = typeof rec.subId === 'string' ? rec.subId : '';
    const toolCallId = String(rec.toolCallId || '') || (subId ? `sub:${subId}` : '');
    if (!subId || !toolCallId) return;
    const status = ['running', 'completed', 'failed', 'stopped'].includes(rec.status) ? rec.status : 'running';
    const running = status === 'running', bad = status === 'failed' || status === 'stopped';
    this._helpersOn = this._helpersOn || new Set(); if (running) this._helpersOn.add(subId); else this._helpersOn.delete(subId);   // (helpersNow)
    const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
    const num = (v) => (Number.isFinite(Number(v)) && v !== null ? Number(v) : null);
    const input = { description: str(rec.role, 200) || str(rec.typeName, 80) || 'subagent', subagent_type: str(rec.typeName, 80), prompt: str(rec.task, 6000) };
    const taskInfo = {
      id: subId, subId, type: 'agent', description: input.description, agentRole: str(rec.role, 200), typeName: input.subagent_type,
      status, summary: str(rec.result, 400), lastText: str(rec.lastText, 2000), state: str(rec.state, 80), spawnStep: num(rec.spawnStep), startedAt: num(rec.startedAt),
      endedAt: num(rec.endedAt), elapsedMs: num(rec.elapsedMs), steps: num(rec.steps) || 0,
      files: (Array.isArray(rec.files) ? rec.files : []).filter((f) => typeof f === 'string').slice(0, 20), taskTitle: str(rec.taskTitle, 200),
    };
    const block = running ? { type: 'tool_call', toolCallId, toolName: 'Agent', input } : { type: 'tool_result', toolCallId, toolName: 'Agent', input, output: str(rec.result, 20000), status: bad ? 'error' : 'ok' };
    const fields = { status: running ? 'pending' : bad ? 'error' : 'complete', toolName: 'Agent', toolStatus: running ? null : bad ? 'error' : 'ok', content: [block], taskInfo };
    const msgId = this.toolCards.get(toolCallId);
    const msg = msgId ? this.messageIndex.get(msgId) : null;
    const awaited = this._cardsAwaited.delete(toolCallId);
    if (!msg && awaited) return;   // its row left the list meanwhile (src/server/history-floor.js): never a card at the list's end; the next reading of that part draws it
    if (!msg) {
      const m = this._create({ role: 'tool', ...fields, toolCallId, collapseKind: null, backendMeta: { acpKind: 'other', title: 'invoke_subagent', acpStatus: running ? 'in_progress' : 'completed' } });
      this.toolCards.set(toolCallId, m.id);
      if (emit) this._emit({ op: 'create', message: m });
      return;
    }
    if (awaited && msg.taskInfo && msg.taskInfo.subId === subId && JSON.stringify([msg.status, msg.content, msg.taskInfo]) === JSON.stringify([fields.status, fields.content, taskInfo])) return;   // read again, and it says what is drawn
    if (awaited) Object.assign(fields, { cardReading: false, toolCallId });   // (the call's own id: a page of a stopped conversation has names of its own for its cards)
    Object.assign(msg, fields, { collapseKind: null });
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { ...fields, collapseKind: null } });
  }
  /** A HELPER'S CARD THAT IS STILL BEING READ (row B-512b, 主开发 r19448: the history never waits for one): its start's row says so (`cardReading`:
   *  the list's own `cardsLate`), and the card that comes takes that very row (`_processSubagent`). `reading: false` = there is none, or it
   *  could not be read: the row stands as it is. A list whose drawer named no road says nothing, for nobody would take the word back. A row of which
   *  something is known (`quiet`: its card, of a helper that works, or that the store had none) says nothing, and waits all the same: a list that
   *  the hub gives its cards by itself (`cardsAwaited`), and where the window asks its row bears the word for that ('again', nothing to read):
   *  else a helper that has ended since stood there as it was at the look before, for as long as that window was open */
  _processReading(rec, emit) {
    const toolCallId = String(rec.toolCallId || ''), msg = this.messageIndex.get(this.toolCards.get(toolCallId));
    if (rec.reading === false) { if (!this._cardsAwaited.delete(toolCallId) || !msg || !msg.cardReading) return; }
    else { if (!msg || !this.cardsLate || !rec.start) return; this._cardsAwaited.set(toolCallId, rec.start); }
    const known = rec.reading !== false && (rec.quiet === true || !!(msg.taskInfo && msg.taskInfo.subId));
    if (known && this.cardsLate !== 'ask') return;
    msg.cardReading = rec.reading === false ? false : known ? 'again' : this.cardsLate;
    if (emit) this._emit({ op: 'edit', id: msg.id, fields: { cardReading: msg.cardReading, toolCallId } });
  }
  /** the starts whose cards this list still waits for */
  cardsAwaited() { return [...this._cardsAwaited.values()]; }

  // ── session/update variants ──
  _processUpdate(u, emit, replay) {
    switch (u.sessionUpdate) {
      case 'agent_message_chunk': return this._chunk('text', u, emit);
      case 'agent_thought_chunk': return this._chunk('thinking', u, emit);
      case 'user_message_chunk': return this._userChunk(u, emit, replay);
      case 'tool_call': return this._toolCall(u, emit);
      case 'tool_call_update': return this._toolCallUpdate(u, emit);
      case 'plan': {
        this._todos = asArray(u.entries).map((e) => ({ content: String(e?.content || ''), status: e?.status === 'in_progress' ? 'in_progress' : e?.status === 'completed' ? 'completed' : 'pending' })).filter((t) => t.content);
        if (emit) this._emit({ op: 'meta', subtype: 'todos', data: this._todos });
        return;
      }
      case 'available_commands_update': {
        this._status.slashCommands = asArray(u.availableCommands).map((c) => String(c?.name || '')).filter(Boolean).slice(0, 64);
        this._status.commandDescriptions = Object.fromEntries(asArray(u.availableCommands).filter((c) => c?.name).map((c) => [String(c.name), String(c.description || '')]));
        this._patchInit(emit);
        // …and the ONE command-list op the claude normalizer also emits
        // (§2.6): patching the init card alone never reaches the composer —
        // an `edit` on a COMPLETE system card is not re-rendered, so its side
        // effects never re-run. ACP declares no terminal-bound subset, so
        // nothing is filtered; the shape stays identical across harnesses.
        if (emit) this._emit({ op: 'meta', subtype: 'slash-commands', data: { commands: this._status.slashCommands, terminal: [] } });
        return;
      }
      case 'usage_update': {
        const used = Number(u.used) || 0, size = Number(u.size) || 0;
        this._status.lastUsage = { input_tokens: used, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
        if (size) this._status.contextWindow = size;
        if (u.cost && Number.isFinite(Number(u.cost.amount))) this._status.total_cost_usd = Number(u.cost.amount);
        if (emit) this._emit({ op: 'meta', subtype: 'usage', data: { ...this._status.lastUsage, contextWindow: this._status.contextWindow || 0, totals: null } });
        return;
      }
      case 'current_mode_update': {
        if (u.modeId) { this._status.permissionMode = String(u.modeId); this._patchInit(emit); }
        return;
      }
      case 'config_option_update': {
        const modelOpt = asArray(u.configOptions).find((o) => o && (o.category === 'model' || o.id === 'model'));
        const modeOpt = asArray(u.configOptions).find((o) => o && (o.category === 'mode' || o.id === 'mode'));
        if (modelOpt) { this._status.model = String(modelOpt.currentValue ?? ''); this._status.models = flattenSelect(modelOpt).map((o) => ({ id: String(o.value), label: o.name || String(o.value) })); }
        if (modeOpt) { this._status.permissionMode = String(modeOpt.currentValue ?? ''); this._status.permissionModes = flattenSelect(modeOpt).map((o) => String(o.value)); }
        this._patchInit(emit);
        return;
      }
      // KNOWN, deliberately card-less: the agent renaming its own session
      // ({title, updatedAt} — the 11th and last sessionUpdate variant in the
      // installed opencode's zod union). It is session METADATA, not
      // conversation content, and VibeSpace's session name is the user's (or
      // the sidebar's derived) name — an agent-driven rename is a product
      // decision, not a normalizer one. Kept on _status so a future surface has
      // the fact, named HERE so it never reads as an unknown kind.
      case 'session_info_update': {
        if (u.title) this._status.agentSessionTitle = String(u.title);
        return;
      }
      // UNKNOWN (2.369.58): a bare `default: return` is how a new upstream
      // update kind becomes an invisible product gap — the same class as
      // claude's `cli-unknown-system-subtype` and codex's `codex-unknown-record`
      // (three 0.153.4 rollouts rendered ZERO search cards under one). Name-only
      // telemetry, deduped per process, plus ONE console line per kind so a
      // developer tailing the log sees it too. Add the case, it stops firing.
      default: return this._noteUnknownUpdate(u.sessionUpdate);
    }
  }

  /** Once-per-process breadcrumb for an ACP sessionUpdate kind this normalizer
   *  does not know. Mirrors MessageManager._seenUnknownSubtypes and
   *  CodexMessageManager._noteUnknown — name only, never payload (an update
   *  body can carry user content). */
  _noteUnknownUpdate(kind) {
    const key = String(kind || '(untyped)').slice(0, 48);
    if (AcpMessageManager._seenUnknownUpdates.has(key)) return;
    AcpMessageManager._seenUnknownUpdates.add(key);
    try { global.__vsEvent?.('acp-unknown-update:' + key, 'session/update'); } catch { }
    try { console.warn(`[acp] unhandled sessionUpdate kind "${key}" — dropped (no card). Add a case in acp-message-manager._processUpdate.`); } catch { }
  }
  /** B-f3d9 U2's follow (主开发 r10403 (7)): a «not_written» whose why this hub does not know (a newer wrapper's) changes nothing — the
   *  bubble keeps its chip and the page says nothing new — but ONE hub log line names it: once per why in this process (a rebuild reads
   *  the same records again), the why alone, bounded and quoted (never the record's words). The house form of `_noteUnknownUpdate`. */
  _noteUnknownWhy(why) {
    const key = String(why == null ? '(none)' : why).slice(0, 48);
    if (AcpMessageManager._seenUnknownWhys.has(key)) return;
    if (AcpMessageManager._seenUnknownWhys.size >= 64) return;   // r10469 (3): a cap by construction (the wrapper's whys are a closed list)
    AcpMessageManager._seenUnknownWhys.add(key);
    try { console.warn(`[${this._logTag}] «not_written» with a why this hub does not know: ${JSON.stringify(key)} — nothing changed (a newer wrapper's why; add it to acp-message-manager._processNotWritten's map)`); } catch { }
  }

  _chunk(kind, u, emit) {
    const text = contentText(u.content);
    if (!text) return;
    const key = `${kind}:${u.messageId || '-'}`;
    // a kind switch (text ↔ thinking) closes the OTHER open stream so the
    // transcript keeps the agent's order (text, thought, text = 3 cards)
    for (const k of [...this.streams.keys()]) if (!k.startsWith(kind + ':')) this._closeStreams(k.split(':')[0] + ':', emit);
    const existingId = this.streams.get(key);
    const existing = existingId ? this.messageIndex.get(existingId) : null;
    if (existing) { this._piece = existingId; this._grow(existing, kind, text, emit); return; }
    if (!u.messageId) this._closeStreams(kind + ':', emit); // no ids: one open stream per kind
    const msg = this._create({ role: 'assistant', status: 'streaming', content: [{ type: kind, text }] });
    this.streams.set(key, msg.id); this._piece = msg.id;   // (seesNow)
    if (emit) this._emit({ op: 'create', message: msg });
  }

  _userChunk(u, emit, replay) {
    const text = contentText(u.content);
    if (!text) return;
    const mid = u.messageId || '-';
    if (this._userEcho && this._userEcho.messageId === mid) {
      if (this._userEcho.skip) return;
      const m = this.messageIndex.get(this._userEcho.msgId);
      if (m) { m.content = [{ type: 'text', text: (m.content?.[0]?.text || '') + text }]; if (emit) this._emit({ op: 'edit', id: m.id, fields: { content: m.content } }); }
      return;
    }
    // live echo of the prompt the wrapper already recorded → skip (by text)
    if (!replay && this._lastPromptText && (this._lastPromptText === text || this._lastPromptText.startsWith(text))) { this._userEcho = { messageId: mid, skip: true }; return; }
    this._finalizeStreaming(emit);
    this.turnIndex++;
    const msg = this._create({ role: 'user', content: [{ type: 'text', text }], turnIndex: this.turnIndex });
    this._userEcho = { messageId: mid, skip: false, msgId: msg.id };
    if (emit) this._emit({ op: 'create', message: msg });
  }

  /** WHAT IS SEEN OF WHAT IT MAKES JUST NOW (row B-5418; src/server/conv-now.js) → 'writes' | 'thinks': a text, a thought whose pieces came last | null: nothing tells. This protocol has no word for a text's end: it is open until the next thing is said */
  seesNow() { const m = this._piece ? this.messageIndex.get(this._piece) : null; return !m || m.status !== 'streaming' ? null : m.content[0].type === 'thinking' ? 'thinks' : 'writes'; }
  /** …and how many helpers of its own work: of a program whose helpers have cards of their own here (Antigravity: src/harnesses/antigravity.js) → a number | null: it does not say */
  helpersNow() { return Number.isInteger(this._helpersSaid) ? this._helpersSaid : this._helpersOn ? this._helpersOn.size : null; }   // (an older wrapper says no number: by the cards)
  _toolCall(u, emit, held = false) {   // `held`: the caller sends the card itself
    const toolCallId = u.toolCallId || this._nextId(); this._piece = null;
    this._closeStreams('text:', emit); // text after a tool call starts a new card
    const existingId = this.toolCards.get(toolCallId);
    if (existingId && this.messageIndex.get(existingId)) return this._toolCallUpdate(u, emit);
    const toolName = toolNameOf(u.kind);
    const input = inputOf(u);
    const { output, diff } = toolContentOf(u.content);
    if (diff) Object.assign(input, { file_path: diff.path || input.file_path, old_string: diff.oldText, new_string: diff.newText });
    const done = u.status === 'completed' || u.status === 'failed';
    const msg = this._create({
      role: 'tool',
      status: done ? (u.status === 'failed' ? 'error' : 'complete') : 'pending',
      content: [done
        ? { type: 'tool_result', toolCallId, toolName, input, output, status: u.status === 'failed' ? 'error' : 'ok' }
        : { type: 'tool_call', toolCallId, toolName, input }],
      toolCallId, toolName,
      toolStatus: done ? (u.status === 'failed' ? 'error' : 'ok') : null,
      collapseKind: collapseKindOf(u.kind),
      backendMeta: { acpKind: u.kind || 'other', title: u.title || '', acpStatus: u.status || 'pending' },
    });
    if (isHelper(u)) msg.helper = true;   // row B-5418: what a list of conversations says of it while it runs
    this.toolCards.set(toolCallId, msg.id); this._turnTools.add(toolCallId);
    if (emit && !held) this._emit({ op: 'create', message: msg });
    // B-f3d9 U2b (主开发 r10243 (2)): a subagent START the stream showed in THIS turn (agy's invoke_subagent row) — the wait counts it
    if (this._turnLive && u.title === 'invoke_subagent' && !this._turnSubStarts.has(toolCallId)) { this._turnSubStarts.add(toolCallId); this._sayWait(emit); }
  }
  _toolCallUpdate(u, emit) {
    const toolCallId = u.toolCallId;
    if (!toolCallId) return; this._piece = null;
    const msgId = this.toolCards.get(toolCallId);
    const existing = msgId ? this.messageIndex.get(msgId) : null;
    if (!existing) return this._toolCall({ ...u, status: u.status || 'in_progress' }, emit);
    if (existing.taskInfo && existing.taskInfo.subId) return; // a subagent card: its `subagent` record owns the row
    const block = existing.content?.[0] || {}, cut = existing.status === 'error' && block.type === 'tool_call';   // (its turn was stopped: a word of it that comes late does not set it going again, its end does)
    const fields = {}; if (!existing.helper && isHelper(u)) fields.helper = existing.helper = true;
    if (u.kind) { existing.collapseKind = collapseKindOf(u.kind); existing.toolName = toolNameOf(u.kind); fields.collapseKind = existing.collapseKind; fields.toolName = existing.toolName; }
    let input = { ...(block.input || {}) };
    if (u.rawInput != null || u.locations || u.title) Object.assign(input, inputOf(u));
    let output = block.output || '';
    if (Array.isArray(u.content)) {
      const c = toolContentOf(u.content);
      if (c.output) output = c.output;
      if (c.diff) Object.assign(input, { file_path: c.diff.path || input.file_path, old_string: c.diff.oldText, new_string: c.diff.newText });
    }
    if (u.rawOutput != null && !output) output = typeof u.rawOutput === 'string' ? u.rawOutput : JSON.stringify(u.rawOutput, null, 2);
    const status = u.status || existing.backendMeta?.acpStatus || 'in_progress';
    existing.backendMeta = { ...(existing.backendMeta || {}), acpStatus: status, ...(u.title ? { title: u.title } : {}) };
    const done = status === 'completed' || status === 'failed';
    existing.status = done ? (status === 'failed' ? 'error' : 'complete') : cut ? 'error' : 'pending';
    existing.toolStatus = done ? (status === 'failed' ? 'error' : 'ok') : cut ? 'error' : null;
    existing.content = [done
      ? { type: 'tool_result', toolCallId, toolName: existing.toolName, input, output, status: status === 'failed' ? 'error' : 'ok' }
      : { type: 'tool_call', toolCallId, toolName: existing.toolName, input, ...(output ? { output } : {}) }];
    if (status === 'failed' && u.endedWhy === 'task-stopped') existing.content[0].endedWhy = u.endedWhy;   // (its program was stopped and is gone: no error of the tool's own, src/helper-ask.js callEndOf)
    fields.status = existing.status; fields.toolStatus = existing.toolStatus; fields.content = existing.content; fields.backendMeta = existing.backendMeta;
    if (emit) this._emit({ op: 'edit', id: existing.id, fields });
  }

  _processPermissionRequest(rec, emit) {
    const requestId = String(rec.requestId);
    const tc = rec.toolCall || {};
    const options = asArray(rec.options).map((o) => ({ optionId: String(o?.optionId ?? ''), name: String(o?.name || o?.optionId || ''), kind: String(o?.kind || 'allow_once') })).filter((o) => o.optionId);
    // B-54e3 (主开发 r15182): ONE ASK IS ONE CARD — a wrapper's ask read a second time (a restart: from the file and from the live bytes) draws
    // no second card and never opens an ANSWERED one again. The same record alone: its instant and its whole content — an agent's request
    // ids begin again with its process. A question out of a store's transcript (`questions`) is re-stated on purpose: never held back
    if (rec.ts && !Array.isArray(rec.questions)) { const k = `${rec.ts} ${this._currentRk}`; if (this._asksDrawn.has(k)) return; this._asksDrawn.add(k); }
    else if (rec.ts && rec.askId) { const n = this._asksDrawn.size; if (this._asksDrawn.add(`${rec.ts} ${this._currentRk}`).size === n) return; }   // …but a form's of the wrapper's own is held back like any ask
    const isNew = !!tc.toolCallId && !this.toolCards.has(tc.toolCallId), whole = isNew && !!rec.skipped;   // the card of a tool that was skipped goes out with its ask on it: a page that draws it first and hears of the ask after it says «running…»
    if (isNew) this._toolCall({ ...tc, status: tc.status || 'pending' }, emit, whole);
    // a question that no call of the agent's stands behind, or whose call has another one open: a card of its own, found again by its `askId` when it is asked once more
    const askId = typeof rec.askId === 'string' ? rec.askId : '', onCall = askId && tc.toolCallId ? this.messageIndex.get(this.toolCards.get(tc.toolCallId))?.permission : null;
    const own = askId && (!tc.toolCallId || this.toolCards.has(askId) || (onCall && !onCall.resolved && onCall.askId !== askId)) ? askId : '';
    const cardKey = own || tc.toolCallId, msgId = cardKey ? this.toolCards.get(cardKey) : null;
    let existing = msgId ? this.messageIndex.get(msgId) : null; if (askId && existing?.permission?.askId === askId) this.pendingApprovals.delete(String(existing.permission.requestId));   // (asked once more, under another id)
    // ASK cards (S9 remainder, B-eac2): a record carrying `questions` is the
    // harness-neutral "the agent is asking the user something" shape claude's
    // AskUserQuestion already renders (kind 'user_input'), not an approval.
    // OpenCode's `question` tool arrives this way, live and from the store.
    const ask = Array.isArray(rec.questions) && rec.questions.length ? rec.questions : null;
    const permission = ask ? {
      requestId: rec.requestId,
      toolName: existing?.toolName || 'AskUserQuestion',
      input: existing?.content?.[0]?.input || (own ? { questions: ask } : inputOf(tc)),
      questions: ask,
      ...(askId ? { askId } : {}), ...(own ? { ownCard: true } : {}),   // (its card is over with the answer)
      ...(rec.message ? { message: String(rec.message).slice(0, 2000) } : {}),   // what the agent says above its questions
      ...(rec.again && typeof rec.again === 'object' && rec.again.answers && typeof rec.again.answers === 'object' ? { again: { what: String(rec.again.what || '').slice(0, 200), answers: rec.again.answers } } : {}),   // …asked once more: the question whose answer did not fit, and what was answered
      resolved: rec.resolved || null,
      selectedAnswers: rec.answers && typeof rec.answers === 'object' ? rec.answers : undefined,
      via: rec.via || null,                 // which lane answers it (e.g. 'opencode-serve')
      host: rec.host || null,               // …on which machine (hostId is a parameter here too)
      // STALE = the ask is in the transcript but no live request is behind it
      // any more (answered elsewhere, or the process that asked is gone). The
      // card must SAY so instead of offering a Submit that could only fail.
      stale: !!rec.stale,
      kind: 'user_input',
    } : {
      requestId: rec.requestId,
      toolName: existing?.toolName || toolNameOf(tc.kind),
      input: existing?.content?.[0]?.input || inputOf(tc),
      suggestions: options.some((o) => o.kind === 'allow_always') ? [{ kind: 'allow_always' }] : [],
      options,
      resolved: null,
      kind: 'approval',
      ...(rec.skipped ? { skipped: skippedOf(rec.skipped) } : {}),
    };
    if (!existing) {
      if (own) this._closeStreams('text:', emit);   // (as at any call: what the agent writes after its question is a text of its own, below it)
      existing = this._create({ role: 'tool', status: 'pending', content: [{ type: 'tool_call', toolCallId: cardKey || requestId, toolName: permission.toolName, input: permission.input }], toolCallId: cardKey || requestId, toolName: permission.toolName, permission });
      if (cardKey) this.toolCards.set(cardKey, existing.id);
      // an ALREADY-resolved card (a store replay of an answered ask) is not
      // pending — leaving it in the map would let a stray response echo flip
      // a historical answer
      if (!permission.resolved) this.pendingApprovals.set(requestId, { msgId: existing.id, permission });
      if (emit) this._emit({ op: 'create', message: existing });
      return;
    }
    existing.permission = permission;
    if (!permission.resolved) this.pendingApprovals.set(requestId, { msgId: existing.id, permission });
    else this.pendingApprovals.delete(requestId);
    if (emit) this._emit(whole ? { op: 'create', message: existing } : { op: 'edit', id: existing.id, fields: { permission } });
  }
  _resolvePermission(requestId, resolved, emit, optionId, answers = null, nobody = false) {
    const p = this.pendingApprovals.get(requestId);
    if (!p) return;
    p.permission.resolved = resolved;
    if (optionId) p.permission.selectedOptionId = optionId;
    if (answers) p.permission.selectedAnswers = answers;
    const m = this.messageIndex.get(p.msgId), over = !!m && !!p.permission.skipped && m.status === 'pending';   // a tool that the program skipped never ran, and no word of an end comes for it: its card is over with the answer
    const done = over || (!!m && !!p.permission.ownCard && m.status === 'pending');   // …and so is a question's with a card of its own
    const dead = !done && nobody && !this._turnLive && !!m && m.status === 'pending' && !m.taskInfo;   // (`nobody` answers it any more, and the turn that asked is over already; of one that was told no the program says the end itself: a program that went away while its tool waited. Its turn's end had passed it over, for it waited)
    if (done) m.status = 'complete'; if (dead) m.status = m.toolStatus = 'error';
    if (m) { m.permission = p.permission; if (emit) this._emit({ op: 'edit', id: m.id, fields: { permission: m.permission, ...(done || dead ? { status: m.status } : {}), ...(dead ? { toolStatus: m.toolStatus } : {}) } }); }
    this.pendingApprovals.delete(requestId);
  }
}

/** Store-side reader over the wrapper journal (no on-disk transcript exists
 *  for an ACP agent — the live buffer + sidecar are the whole truth). */
// THE STATUS WITHOUT A SECOND CONVERSION (B-299b A3, lane bl-loop-a — 8.1 s in one hold measured: chatStatus converted the
// whole history AGAIN into a throwaway manager at every attach, right after the rebuild had converted it): the status is the
// conversation's own normalizer's when it holds the history (the attach's rebuild, a live session); else a STATUS-ONLY pass —
// only the records that write the status (session / config / usage, and these five updates) go through a manager, in order.
const STATUS_UPDATES = new Set(['available_commands_update', 'usage_update', 'current_mode_update', 'config_option_update', 'session_info_update']);
const writesStatus = (r) => !!r && r.type === 'acp' && (r.kind === 'session' || r.kind === 'config' || r.kind === 'usage' || (r.kind === 'update' && !!r.update && STATUS_UPDATES.has(r.update.sessionUpdate)));
/** The status a full conversion of `records` ends with, from the status records alone. */
function statusOf(records, id = 'status') {
  const mm = new AcpMessageManager(id);
  mm.convertHistory((Array.isArray(records) ? records : []).filter(writesStatus));
  return mm.status();
}

/** what is said over a chat: of its records (`st`), and of its wrapper's side file (`meta`, none where no window has it) */
function statusOver(st, meta) {
  const status = {
    model: st.model || meta?.model || '',
    permissionMode: st.permissionMode || meta?.agentMode || meta?.modes?.currentModeId || '',
    permissionModeNamed: st.permissionModeNamed || meta?.agy?.permissionMode || '',   // the sidecar kept it before a record said it: a chat whose wrapper predates the field has it too
    permissionModes: st.permissionModes?.length ? st.permissionModes : sidecarModes(meta),
    contextWindow: st.contextWindow || meta?.usage?.size || 0,
    lastUsage: st.lastUsage || (meta?.usage?.used != null ? { input_tokens: meta.usage.used, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } : null),
    // agy's `usage` records (lane agy-status-bar-facts); before the first one — a conversation whose wrapper predates
    // them (dtach keeps it across an update) — the sidecar's own running total (agy-wrapper's meta.usage) is the odometer
    totalUsage: st.totalUsage || sidecarTotals(meta?.usage), turnUsage: st.turnUsage || null, turnMs: st.turnMs || 0, unattributed: st.unattributed || null,
    total_cost_usd: st.total_cost_usd || meta?.usage?.cost?.amount || 0,
    slashCommands: st.slashCommands?.length ? st.slashCommands : asArray(meta?.availableCommands).map((c) => c.name),
    models: st.models || [],
    agentInfo: st.agentInfo || meta?.acp?.agentInfo || null,
    subagentMetas: [],
  };
  return status.model || status.permissionMode || status.permissionModeNamed || status.lastUsage || status.slashCommands.length ? status : null;
}

class AcpSessionMessages {
  constructor(session, sessionId, { buffersDir, ringOnly = false, wholeRead = null, ownRead = null } = {}) {
    this._session = session;
    this._sessionId = sessionId;
    this._buffersDir = buffersDir;
    this._all = null;
    this._wrapperMeta = undefined;
    // B-54e3 (主开发 r14465, r14483), THE RING READER: a reader asked for the OUTPUT RING ALONE (antigravity's store declares `ringReader`;
    // opencode's and the generic ACP store do not — round 350) reads the ring and nothing else of its subclass's (antigravity's kept steps
    // and helper cards), and ONLY it has an off-loop read, in slices: a whole reader keeps today's road (its parse where it is asked)
    this._ringOnly = ringOnly === true;
    this._ownRead = typeof ownRead === 'function' ? ownRead : null;   // row B-333c: a conversation with no window: what VibeSpace kept of it
    if (this._ownRead && typeof this.prepare !== 'function') this.prepareIsOwn = true;   // (what it brings are records: whoever asks for the side file's facts alone does without)
    if (this.prepareIsOwn) this.prepare = async () => { if (!this.raw().length) await this._ownLines(this.programsOwn === true); };   // (on this reader alone: one of the search's worker, handed no such read, is read as before)
    if (this._ringOnly) this.rawAsync = () => (this._rawAsync = this._rawAsync || RING.inLine(() => readRingWithTail(this._session)).then((all) => (this._all = this._all || all)));   // r14483: in the line, the tail fed
    // B-54e3 THE KEPT HEAD (主开发 r14502): the WHOLE reader of a store that keeps heads gets its whole text from the hub (`wholeRead`, handed
    // by src/server/mounts-plugins-wiring.js — src/server/journal-head.js wholeText: the head off the loop after the writer's landing, then
    // the ring, joined at the seam), parsed in slices; the ring-only reader above reads no head. Neither module rides into the device bundle
    else if (typeof wholeRead === 'function') {
      this._wants = [];   // r15617 (c): the asks of the read in the making, each by its own «still wanted?» (null: always); no list once it answered
      this.rawAsync = (o = {}) => {
        if (this._wants && !(o && o.statusOnly)) this._wants.push(o && typeof o.wanted === 'function' ? o.wanted : null);
        return (o && o.statusOnly ? Promise.resolve(null) : (this._rawAsync = this._rawAsync || this._wholeAsync(wholeRead, o)));   // round 360 s3: a status ask is no whole read and memoes nothing (its raw() parses the ring, a later whole read answers whole)
      };
    }
  }
  /** B-54e3 THE KEPT HEAD, a whole read (round 354): the parts (the head's pages, the held cuts), then the ring, parsed IN SLICES BY ONE CLOCK
   *  (主开发 r15617): a turn of the loop at each 20 ms wherever it falls, one before the first record (the turn that brought the text joined it)
   *  and one after the last; every record straight into the one list, which nobody sees before it is whole; the answer assigned whole (S5: a
   *  synchronous raw() before it does not freeze it). A status ask (`statusOnly`) parses the ring alone, as before the head (M5 (a)). A read
   *  that failed (EHEADMOVED, or the head unreadable) answers the ring and says «not loaded» by the reader's own word — never a short text
   *  silently. The snapshot is kept: the rebuild's raw() folds what the stream wrote after it (M2). A read that NONE of its asks wants any more
   *  (the socket gone, the conversation ended or replaced) ends at its next turn: `_drop`. */
  async _wholeAsync(wholeRead) {
    const s = this._session, wanted = () => this._wants.some((w) => !w || w());
    if (this.notLoadedWhy === 'dropped') { this.notLoaded = null; this.notLoadedWhy = null; }   // the read before this one was dropped: this one answers
    if (s) s._wholeReads = (s._wholeReads || 0) + 1;   // M2: the cuts made from now on are kept for this read's fold
    try {
      const got = await wholeRead(), all = [], clock = sliceClock();
      await clock.turn(); if (!wanted()) return this._drop();
      for (const text of [...got.parts, got.ring]) if (!(await parseInto(all, text, clock, wanted))) return this._drop();
      const unread = () => (got.unread ? got.unread() : null);   // the code of a file of them that is there and could not be read
      const word = (lines, past, near) => (past || !unread() ? { ts: near ? near.ts : undefined, type: 'acp', kind: 'lines_missing', lines, ...(past ? { past: true } : {}) } : null);   // what a person reads where they are missing (`_processMissing`)
      const run = await RING.inOrder(all, { more: got.more && ((gaps) => got.more(gaps, wanted)), whole: got.whole !== false, clock, word });   // row B-333c: each numbered line once, and what is missing out of the wrapper's own files
      if (run.lost && got.lost && wanted()) got.lost(run.lost);   // (a page that went away meanwhile broke the look off: what it did not bring is not lost)
      await clock.turn(); if (!wanted()) return this._drop();
      this._wants = null;
      if (run.lost && unread()) { this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = unread(); }   // they may come yet: over all that was read the page says that it is not loaded, or not all of it, and asks again by itself
      this._snapRing = got.snapshot;
      // round 360 A: a read ABANDONED before its rebuild (a reload, a socket dropped while it waited) gives its count back — the cuts kept
      // for its fold stop, and a raw() after that bound says «not loaded» rather than a history missing what the stream wrote since.
      // round 371 MUST 2: the timer holds the session and the mark alone (foldGiveBack), never this reader
      const mark = this._foldMark = { live: true, late: false };
      this._foldTimer = setTimeout(foldGiveBack, FOLD_GIVE_BACK_MS, s, mark);
      if (this._foldTimer && this._foldTimer.unref) this._foldTimer.unref();
      return (this._all = run.records);
    } catch (e) {
      this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = (e && e.code) || 'EHEAD';   // the page's line: «not loaded yet, or not all of it … fills in by itself» (EHEADMOVED, EHEADNOTLANDED, an unreadable head)
      this._snapRing = null; foldDone(s); this._wants = null;
      return (this._all = parseAcpBufferRecords(s?.buffer || ''));
    }
  }
  /** ROW B-333c (主开发 r19476): A CONVERSATION THAT HAS NO WINDOW, and whose program keeps no file VibeSpace reads, or whose file is gone, or that cannot be asked now: the lines VibeSpace kept itself as its windows went (`ownRead`:
   *  src/server/own-lines-store.js readRuns), its runs read as one (src/own-lines.js chain). `say`: the program has a record of its own, so the last line says whose copy this is; where lines are missing the chat says it at their place (src/own-lines.js holed). A read that fails is «not loaded»,
   *  never an empty chat → is there anything of it? */
  _ownLines(say = false) {
    return this._ownP = this._ownP || (async () => {
      if (!this._ownRead) return false;
      const clock = sliceClock(); let got = null;
      try { got = await this._ownRead((text, into) => parseInto(into, text, clock)); } catch (e) { this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = (e && e.code) || 'EOWNLINES'; return false; }
      if (!got || !got.records.length) return false;
      if (got.fromStart === false) this.fromStart = false;
      const lines = got.records, { ts } = lines[lines.length - 1], program = this.programsName || this._session?.backend || '', part = got.holes > 0, SOME = 'Some of what was said here could not be kept.';
      if (say) lines.push({ ts, type: 'acp', kind: 'notice', level: 'info', noticeKind: 'own-lines', text: `This is VibeSpace's own copy of the conversation: ${program} did not give it. What was said outside VibeSpace may be missing.${part ? ` ${SOME}` : ''}`, says: { code: 'own-lines', program, ...(part ? { part: true } : {}) } });
      this._all = lines;
      return true;
    })();
  }
  /** r15617 (c): A WHOLE READ NOBODY WANTS ends — its count given back at once (no timer), what it had parsed let go, nothing memoed: the next ask
   *  reads anew. A raw() after it, asked of no door today, says «not loaded» by the reader's word, never the ring alone in silence */
  _drop() {
    foldDone(this._session); this._rawAsync = null; this._wants = [];
    this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = 'dropped';
    return null;
  }
  /** M2 (round 354): THE REBUILD's TURN — what the stream wrote after the whole read's snapshot, folded in by the ring reader's own rule
   *  (src/ring-read.js tailSince; the cuts made since, when the ring was trimmed between); no answer = «not loaded» by the reader's word */
  _foldTail() {
    const s = this._session, snap = this._snapRing, mark = this._foldMark;
    this._snapRing = null; this._foldMark = null;
    if (mark) mark.live = false;   // round 371 MUST 2: the fold clears the mark (a give-back pending asks nothing)
    if (this._foldTimer) { clearTimeout(this._foldTimer); this._foldTimer = null; }
    const now = String(s?.buffer || '');
    let tail = RING.tailSince(snap, now);
    if (tail === null && s && Array.isArray(s._cutsWhileRead)) tail = RING.tailSince(snap, s._cutsWhileRead.join('') + now);
    foldDone(s);
    if (tail === null) { this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = 'ring-moved'; return; }
    const t = RING.wholeLines(tail);
    if (t) for (const r of parseAcpBufferRecords(t)) this._all.push(r);
  }
  _ensureParsed() { if (!this._all) this._all = parseAcpBufferRecords(this._session?.buffer || ''); }
  get total() { this._ensureParsed(); return this._all.length; }
  raw() { this._ensureParsed(); const m = this._foldMark; if (m && m.live) this._foldTail(); else if (m && m.late) { this._foldMark = null; this._snapRing = null; this.notLoaded = 'transcript_reader_restarting'; this.notLoadedWhy = 'fold-late'; } return this._all; }
  tail(n = 50) { this._ensureParsed(); return this._all.slice(-n); }
  slice(offset, limit) { this._ensureParsed(); return this._all.slice(offset, offset + limit); }
  get isStreaming() { return !!this.wrapperMeta()?.streaming; }
  /** B-952b smalls (its read): the sidecar read OFF the loop, as claude's and codex's readers do — wrapperMeta() then answers from it */
  async loadWrapperMeta() {
    if (this._wrapperMeta !== undefined) return this._wrapperMeta;
    const wid = this._sidecarId();
    if (!this._buffersDir || !wid) { this._wrapperMeta = null; return null; }
    try { this._wrapperMeta = JSON.parse(await fs.promises.readFile(path.join(this._buffersDir, `${wid}.json`), 'utf-8')); } catch { this._wrapperMeta = null; }
    return this._wrapperMeta;
  }
  /** The sidecar's name — ONE line both reads use (the sync one and the off-loop one). */
  _sidecarId() {
    // the sidecar is named by the SESSION's id: a caller that knows only the conversation (the Resume's own
    // GET /api/session-messages?withStatus=1, by conversation id) hands the live session, which carries it (lane
    // agy-harness-fixes-2: a resumed agy chat's chip said «default» — its boot records not yet in the hub's journal)
    const wid = this._sessionId || this._session?._webuiId || null;
    return wid;
  }
  wrapperMeta() {
    if (this._wrapperMeta !== undefined) return this._wrapperMeta;
    const wid = this._sidecarId();
    if (!this._buffersDir || !wid) { this._wrapperMeta = null; return null; }
    try { this._wrapperMeta = JSON.parse(fs.readFileSync(path.join(this._buffersDir, `${wid}.json`), 'utf-8')); }
    catch { this._wrapperMeta = null; }
    return this._wrapperMeta;
  }
  chatStatus() {
    const meta = this.wrapperMeta();
    const own = this._session && this._session._historyLoaded ? this._session._normalizer : null; // B-299b A3: the history it already converted
    return statusOver(own instanceof AcpMessageManager ? own.status() : statusOf(this.raw(), this._sessionId || 'status'), meta);
  }
  taskState() {
    const meta = this.wrapperMeta();
    const todos = asArray(meta?.todos).map((t) => ({ content: String(t?.content || ''), status: t?.status === 'in_progress' ? 'in_progress' : t?.status === 'completed' ? 'completed' : 'pending' })).filter((t) => t.content);
    return { tasks: {}, todos };
  }
}

/** THE READER OF A CONVERSATION's RECORD (row B-333c; src/record-maker.js): a card is named by THE LINE THAT OPENED IT, `<run>.<N>` (src/said-journal.js createNumbers), with a count where one line opens several. A digest of the line would not do: the lines
 *  VibeSpace keeps of a conversation that ended have the pieces of one text joined (src/own-lines.js joiner), and the first piece alone is another text than all of them. The number is the first piece's in both. A line without one keeps the digest */
class AcpRecordReader extends AcpMessageManager {
  _processRecord(record, emit) { this._no = RING.numberOf(record) ? record.n : null; this._made = 0; return super._processRecord(record, emit); }
  _nextId() { if (!this._no) return super._nextId(); this.seq++; return `${this.sessionId}:${this._no}${this._made++ ? `.${this._made - 1}` : ''}`; }
}

AcpMessageManager._seenUnknownUpdates = new Set();
AcpMessageManager._seenUnknownWhys = new Set();   // B-f3d9 U2's follow (r10403 (7)): the unknown «not_written» whys this process has said once

module.exports = { statusOver, AcpMessageManager, AcpRecordReader, AcpSessionMessages, parseAcpBufferRecords, parseAcpBufferRecordsAsync, collapseKindOf, toolNameOf, statusOf, NOT_WRITTEN_FATE };   // U3: the fate map, for its pin (its keys = NOT_WRITTEN_READ)
