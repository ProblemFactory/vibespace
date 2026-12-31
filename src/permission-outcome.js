'use strict';
/**
 * PURE (imports nothing; CJS so the claude normalizer — which the device daemon
 * bundles — the server and the browser bundle share ONE spelling) — THE
 * PERMISSION OUTCOME A TOOL_RESULT SAYS, read from a CENSUS of the CLI's OWN
 * sentences (lane S1 verify r5, B-6e95, 2026-09-27).
 *
 * THE CLASS THIS CLOSES. `message-manager._resolutionFromResult` — the ONE
 * reader of a main card's `autoResolved` and the helper table's `result-*`
 * rows — decided allowed / denied from a tool_result's TEXT with "not the
 * rejection words ⇒ allowed": a fail-OPEN classifier over the vendor's
 * sentences. Every CLI build can add one (r4 caught the WebFetch deadline; r5
 * found the SUBAGENT's own denial sentence, the interrupt marker, the parked
 * approval that expired, the turn-ended markers — all read "✓ Allowed").
 * The closure is a closed table of the sentences the binary itself writes,
 * and `unknown` for everything else that is an error: an outcome is read from
 * the table or it is unknown — it is NEVER inferred allowed from an error.
 *
 * THE CENSUS (2.1.281, read in the binary with grep — never run; offsets are
 * byte positions in ~/.local/share/claude/versions/2.1.281, 237 375 560 B):
 *   · `Gd()` @208494952 returns the 13 harness-authored tool_result texts
 *     `[ww,Dx,hL,v6,pb,pme,ume,l4e,c4e,Ud,ok,kH,TH]` and `Hd()` judges a
 *     tool_result harness-authored by `startsWith` over them — the binary's
 *     own prefix discipline, kept here (`match:'prefix'`);
 *   · `IS` @215766292 = the exact is_error set `[Jw,Ud,ok,kH,TH,pb,pb+u4e,
 *     ume,ume+u4e,pme,pme+u4e,l4e,c4e,ww,ww+u4e]` (`u4e` = the flag-gated
 *     "\n\nNote: The user's next message may contain a correction…" SUFFIX
 *     `gL()` appends to a main agent's sentence — a prefix match absorbs it);
 *   · `fme` @194407364 (the user-message markers, `RT()`);
 *   · the WRITERS: `cancelAndAbort(feedback, isAbort)` @219984621 —
 *     `M=!!agentId; A = feedback ? (M?v6:Dx)+feedback : (M?hL:ww)` — a MAIN
 *     agent's denial is ww / Dx+feedback, a SUBAGENT's (a helper's) is
 *     hL / v6+feedback, and a HOST's deny with a message (ours) lands as
 *     `cancelAndAbort(W.message)` ⇒ Dx / v6 + our message; the executor's
 *     `Xo({outcome})` @224923208: `cancelled` ⇒ `IWe(signal)` (permission-stop
 *     ⇒ pme, interrupt ⇒ ume under a flag, else pb), `interrupted` ⇒ `ar()`
 *     (turn-abort ⇒ ok, else Ud); `createSyntheticErrorMessage` @208502906:
 *     user_interrupted ⇒ ok / pb / ww by the abort reason, conversation_ended
 *     and streaming_fallback ⇒ the two <tool_use_error> literals; the resume
 *     of an interrupted turn `fHt` @203295373 retires unanswered calls with
 *     Ud (or kH / TH under `wNo()`); the PARKED permission of print.ts
 *     (class Hu @215876593, `iv = {interrupt: ww, denied: ww, new_input: c4e,
 *     timeout: l4e}`) retires an approval nobody answered within
 *     `CLAUDE_CODE_PARKED_PERMISSION_WAIT_MS ?? 2000` ms of a resume;
 *   · `p4n` @201764657 = the WebFetch PROVENANCE re-ask's deadline
 *     (`f4n = 300000` ms) thrown as a TelemetrySafeError whose message wraps
 *     the sentence (`match:'contains'`). NOTE the re-ask is issued with a
 *     FRESH `toolUseId: randomUUID()` (`g.ask({url,prompt},{toolUseId:c4n(),
 *     forceDecision})` → `canUseTool(…, p.toolUseId, …)`), so its
 *     control_request names NO tool card and its result lands on the
 *     WebFetch call's own id.
 *   · NOT rows: `<tool_use_error>${denyMessage}</tool_use_error>` of a
 *     permission RULE / a hook (toolDenialKind permission-rule, @201995953) is
 *     written for a tool denied WITHOUT a prompt (no control_request ever
 *     exists — `system/permission_denied` is its witness); the served-call
 *     outcome table `DHe` (ask_expired, denied_by_session, …) is Remote
 *     Control's wire, not this transport; `mme` "Operation stopped by hook"
 *     is a hook stop, not an ask's outcome; "[Tool call refused by user]"
 *     (2.1.335) is no result at all: a compacted conversation's note writes it
 *     before a person's own words on a refusal, and no tool_result begins so.
 *   · `since`: the sentence's first build among the three on this box
 *     (2.1.274 · 2.1.280 · 2.1.281; "≤2.1.274" = already in the oldest).
 *
 * THE INFERENCE THAT IS SAFE. A tool_result that is NOT an error after an ask
 * ⇒ the tool RAN ⇒ the permission was allowed (by us, another client, a hook
 * or a parked adoption — the word says only that it ran): every refusal the
 * binary writes is `is_error: true` (`Xde` and every `Xo` branch stamp it;
 * a denied tool never executes — the executor returns the synthetic result).
 * A call the CLI says was STOPPED WHILE IT RAN (2.1.314's m9t) ⇒ `stopped`:
 * it was allowed and ran — the permission was never refused — and a Stop cut
 * it off, so it may have run in part or in full. 2.1.319's OU is the same word
 * for an Agent call its PROCESS died under (nobody pressed anything).
 * An is_error text OUTSIDE the table ⇒ `unknown`: it may be the tool's own
 * failure after an allow (hundreds per real transcript) or a sentence a newer
 * build invented — this reader cannot tell, so it says so, and a card is
 * never read "✓ Allowed" from a refusal.
 *
 * Gates: scripts/test-helper-ask.mjs (every row drives the real rebuild, an
 * unknown sentence ⇒ unknown + the drift card, the fail-open copy goes red on
 * the deadline AND a synthetic future sentence) and scripts/test-record-shape.mjs
 * §4d (the binary's own lists vs this table — a newer build's extra sentence
 * prints and FAILS until classified).
 */

/** The closed outcome vocabulary a tool_result can say. `stopped` (2.1.314, lane cli-2-1-314-records): the call was allowed and
 *  RAN, and a Stop — or, 2.1.319's OU, the end of the process running it — cut it off while it ran; it may have run in part or in
 *  full; nobody refused it. */
const PERMISSION_OUTCOMES = Object.freeze(['allowed', 'denied', 'cancelled', 'stopped', 'unknown']);
/** The CLI build the census was last read from (test-record-shape §4d runs STRICT against the installed build).
 *  2.1.281 → 2.1.288 (lane cli-2-1-288-records): re-read from the 2.1.288 dump (scripts/fixtures/claude-cli/2.1.288.json
 *  `sentences`) — the SAME 14 sentences under new minified names (Eu/gc/vP), none added, none vanished, so no row
 *  gained an `until`. A sentence a later build drops is marked `until: <last build that spoke it>`, never deleted.
 *  2.1.288 → 2.1.296 (lane record-oracle-2-1-296): the 2.1.296 dump's `sentences` — again the SAME 14 (names Hu/qc/vM), no `until`.
 *  2.1.296 → 2.1.306 (lane cli-2-1-306-records): the 2.1.306 dump's `sentences` — the SAME 14 (names ep/wp/Ur), no `until`. The Dx
 *  sentence (2.1.306 `D0`) MOVED: it now opens its line, so the extractor reads its whole declaration (scripts/claude-cli-dump.mjs).
 *  2.1.306 → 2.1.307 (lane cli-2-1-307-records): the 2.1.307 dump's `sentences` — the SAME 14 (names rp/Bp/Br, suffix gwt), no `until`.
 *  2.1.307 → 2.1.308 (lane cli-2-1-308-records): the 2.1.308 dump's `sentences` — the SAME 14 under the SAME names, no `until`.
 *  2.1.308 → 2.1.312 (lane claude-steer-inject r3): the 2.1.312 dump's `sentences` — the SAME 14 on the same lists (names Qu/Im/Kr), no `until`.
 *  2.1.312 → 2.1.314 (lane cli-2-1-314-records): the 2.1.314 dump's `sentences` — the 14 (names gf/Jm/Kr) and ONE more, `m9t` = ww's
 *  sentence + « Correction to the text above: this call was stopped while running, not refused before it ran. …» — the row `m9t`
 *  (outcome `stopped`), the first sentence that EXTENDS another row's: the lookup takes the LONGEST matching row.
 *  2.1.314 → 2.1.319 (lane cli-2-1-319-records): the 2.1.319 dump's `sentences` — the 15 (names Su/Hm/ni, m9t is `aan` now) and ONE more, `OU`
 *  «[Agent call interrupted: …», on both lists — an Agent call the process died under, retired on the resume (outcome `stopped`).
 *  2.1.319 → 2.1.321 (lane fable-52-cli-321): the 2.1.321 dump's `sentences` — the SAME 16 texts on the same lists (names Hu/Cf/si), no `until`.
 *  2.1.321 → 2.1.322 (B-9ff2, lane bl-tests-e): the 2.1.322 dump's `sentences` — the SAME 16 texts on the same lists, renamed again, no `until`.
 *  2.1.322 → 2.1.328 (B-9ff2 step 2, lane bl-ci — the hosted runner's build, its dump taken on the runner): the 16 and FIVE more —
 *  pBe / w5e / b5e / k5e on both lists, `cancelled` (b5e and k5e say the approval request is still OPEN; the coordinator's ruling r140 (d):
 *  not run, nobody decided — true when written), and rHn on the is_error set, `stopped` (ww + a correction: files may have reached a connector).
 *  2.1.328 → 2.1.332 (主开发 r5510, lane cli-update-needs-nothing — the hub's machine's build, its dump taken by the integrator's box row
 *  r5513): the 2.1.332 dump's `sentences` — the SAME 21 texts on the same lists, every name renamed (pBe is G6e …), no `until`.
 *  2.1.332 → 2.1.335 (row B-6455): the 2.1.335 dump's `sentences` — the SAME 21 texts on the same lists, every name renamed, no `until`.
 *  THE LISTS ARE NOT ALL OF IT (the same row): createSyntheticErrorMessage, the method that writes a stopped call's result, also names three texts
 *  that stand on NEITHER list, so no dump shows them: ett, FWn, jLe. §4d reads that method itself now, and a text there that is on no row fails by
 *  name. Two more stand elsewhere in that source (message_first, script_over). 2.1.358 carries no source text: five more are known by their
 *  WORDS alone (its strings), no place and no condition. */
const PERMISSION_OUTCOME_CLI_VERSION = '2.1.335';

const row = (id, outcome, match, text, since, binary, evidence) => Object.freeze({ id, outcome, match, text, since, binary, evidence });

/**
 * THE TABLE. `id` = the binary's minified constant (2.1.281), `match` =
 * 'prefix' (the binary's own startsWith discipline) | 'wrapped' (the same,
 * behind the program's <tool_use_error> or without it) | 'contains' (a sentence
 * that rides inside another text), `binary` = which of the binary's own lists
 * carries it ('Gd' the tool_result census, 'IS' the exact is_error set,
 * 'fme' the user-message markers, 'literal' a spelled string), `evidence` =
 * where it is written from.
 */
const PERMISSION_OUTCOME_ROWS = Object.freeze([
  // ── the USER's decision (toolDenialKind user-rejected) ──
  row('ww', 'denied', 'prefix', "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.", '≤2.1.274', 'Gd',
    'a MAIN agent\'s deny without feedback (cancelAndAbort @219984621, agentId unset); the Esc-interrupt of a queued call (createSyntheticErrorMessage @208502906, reason neither turn-abort nor background); the parked approval retired as interrupt / denied (Hu.iv @215876593)'),
  row('Dx', 'denied', 'prefix', "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). To tell you how to proceed, the user said:", '≤2.1.274', 'Gd',
    'a MAIN agent\'s deny WITH feedback — a host\'s deny message (ours: "User denied this action", the takeover\'s browser_paused) rides after it (cancelAndAbort(W.message))'),
  row('hL', 'denied', 'prefix', 'Permission for this tool use was denied. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). Try a different approach or report the limitation to complete your task.', '≤2.1.274', 'Gd',
    'a SUBAGENT\'s (a helper\'s) deny without feedback — cancelAndAbort with agentId set; ALSO the interrupt of a helper\'s pending ask (resolveIfAborted → cancelAndAbort(void 0, true)); the r5 finding: read "✓ Allowed" before this table'),
  row('v6', 'denied', 'prefix', 'Permission for this tool use was denied. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). The user said:', '≤2.1.274', 'Gd',
    'a SUBAGENT\'s deny WITH feedback — our own deny message on a helper\'s ask lands here'),
  row('p4n', 'denied', 'contains', 'The permission request for this URL was not answered in time. Ask the user to approve the fetch or include the URL in a message, then try again.', '≤2.1.274', 'literal',
    'the WebFetch PROVENANCE re-ask\'s own deadline (f4n = 300 000 ms, @201764657): thrown as a TelemetrySafeError wrapping {error_type:"PROVENANCE_REQUIRED", message} — hence contains; the re-ask carries a fresh randomUUID tool_use_id, the result lands on the WebFetch call\'s id'),
  // ── the CLI's own CANCELLATION — nobody decided (toolDenialKind cancelled / interrupted) ──
  row('pb', 'cancelled', 'prefix', "The user doesn't want to take this action right now. STOP what you are doing and wait for the user to tell you how to proceed.", '≤2.1.274', 'Gd',
    'toolDenialKind "cancelled": the abort reason "background" (Xo/IWe default @224923208, createSyntheticErrorMessage @208503275), every unanswered call at a queued-command resume (Xde @204158716, @207232180)'),
  row('Ud', 'cancelled', 'prefix', '[Request interrupted by user for tool use]', '≤2.1.274', 'Gd',
    'toolDenialKind "interrupted": `ar(signal)` when the abort reason is not turn-abort (@224923208); Gw(AbortError) @201808077; the resume of an interrupted turn retires every unanswered call with it (fHt @203295373)'),
  row('ok', 'cancelled', 'prefix', '[Tool call did not complete: the turn was ended to deliver the message that follows. Nothing refused it; re-run it if still needed.]', '≤2.1.274', 'Gd',
    'toolDenialKind "interrupted", abort reason turn-abort (ar() / createSyntheticErrorMessage)'),
  row('ume', 'cancelled', 'prefix', '[Tool call skipped: the turn ended to deliver the message that follows before this call ran. Nothing refused it; re-run it if still needed.]', '≤2.1.274', 'Gd',
    'toolDenialKind "cancelled", abort reason interrupt under the tengu_fizzy_grove flag (IWe @201805950)'),
  row('pme', 'cancelled', 'prefix', '[Tool call skipped: the turn was stopped before this call ran, by the check whose denial is on another call in this batch. Nothing refused this call and it had no effects; re-run it if still needed.]', '2.1.280', 'Gd',
    'toolDenialKind "cancelled", abort reason permission-stop (a sibling call\'s denial stopped the batch; IWe @201805950)'),
  row('l4e', 'cancelled', 'prefix', "[Tool call not completed: an approval request expired with no answer, so the action awaiting approval did not run. Nobody refused it, so this is not the user's decision; ask again if it is still needed.]", '2.1.280', 'Gd',
    'the PARKED approval of an interrupted turn, retired `timeout` after CLAUDE_CODE_PARKED_PERMISSION_WAIT_MS ?? 2000 ms of the resume (print.ts Hu.arm/fire/retireInTranscript, iv @215876593) — the brief\'s "expired" shape'),
  row('c4e', 'cancelled', 'prefix', "[Tool call not completed: an approval request was still unanswered when the message that follows arrived and was closed, so the action awaiting approval did not run. Nobody refused it, so this is not the user's decision; ask again if it is still needed.]", '2.1.280', 'Gd',
    'the PARKED approval retired `new_input` (a user message arrived while it waited; iv @215876593)'),
  row('Jw', 'cancelled', 'prefix', '[Request interrupted by user]', '≤2.1.274', 'IS',
    'the user-message interrupt marker (fme/RT); the binary\'s exact is_error set IS lists it as a possible tool_result content — a defensive row'),
  row('conversation_ended', 'cancelled', 'prefix', '<tool_use_error>Cancelled: Claude ended the conversation</tool_use_error>', '≤2.1.274', 'literal',
    'createSyntheticErrorMessage "conversation_ended" (@208502906): the model ended the conversation while this call waited'),
  row('streaming_fallback', 'cancelled', 'prefix', '<tool_use_error>Error: Streaming fallback - tool execution discarded</tool_use_error>', '≤2.1.274', 'literal',
    'createSyntheticErrorMessage default (@208502906): the streamed call was discarded — it never ran'),
  // ── 2.1.328 (B-9ff2 step 2, lane bl-ci; the coordinator's ruling r140 (d)) — four more of the CLI's own cancellations ──
  row('pBe', 'cancelled', 'prefix', "[Tool call skipped: the turn paused before this call ran. Nothing refused it and it had no effects; re-run it if still needed.]", '2.1.328', 'Gd',
    "the 2.1.328 dump's sentences (name pBe, on both lists) — the hosted runner's build, read through its dump alone: its call site not read (the binary is on no machine of ours): a call the turn PAUSED before it ran — nothing refused it, no effects"),
  row('w5e', 'cancelled', 'prefix', "[Tool call not completed: a safety check did not clear the action awaiting approval and left the decision to a person. The approval request was closed with no answer, so the action did not run.]", '2.1.328', 'Gd',
    "the 2.1.328 dump's sentences (name w5e, on both lists) — the hosted runner's build, read through its dump alone: its call site not read (the binary is on no machine of ours): a safety check left the approval to a person and the request was CLOSED with no answer — nobody decided"),
  row('b5e', 'cancelled', 'prefix', "[Tool call not completed: an approval request was still unanswered when the message that follows arrived, so the action awaiting approval has not run. Nobody refused it. The request is still open; a newer approval request in this conversation would replace it.]", '2.1.328', 'Gd',
    "the 2.1.328 dump's sentences (name b5e, on both lists) — the hosted runner's build, read through its dump alone: its call site not read (the binary is on no machine of ours): the parked approval is still OPEN after the next message (2.1.328 keeps it; control_cancel_request.takes_late_allow, system/late_allow_not_run) — not run, nobody decided: cancelled is true when written (ruling r140 (d)); whether a late Allow then ran the call is not shown (B-9ff2 remainder)"),
  row('k5e', 'cancelled', 'prefix', "[Tool call not completed: a safety check did not clear the action awaiting approval and left the decision to a person. The approval request was still unanswered when the message that follows arrived, so the action has not run. The request is still open; a newer approval request in this conversation would replace it.]", '2.1.328', 'Gd',
    "the 2.1.328 dump's sentences (name k5e, on both lists) — the hosted runner's build, read through its dump alone: its call site not read (the binary is on no machine of ours): the same still-open approval after a safety check left it to a person — cancelled, as b5e"),
  // ── a call that RAN, stopped while it ran (2.1.314) — allowed, then cut off; nobody refused it ──
  row('m9t', 'stopped', 'prefix', "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed. Correction to the text above: this call was stopped while running, not refused before it ran. It may have run in part or in full, and its changes may have been written. No permission prompt was involved. Work it started elsewhere (a remote command, a background process) may still be running, so check before starting the same work again. The instruction to stop and wait still stands.", '2.1.314', 'IS',
    'createSyntheticErrorMessage "user_interrupted" (2.1.314 strings @33950197): `content: dq(s && reason === "remote-cancel" ? m9t : Nh)` with s = ql(call) = `call.callRunning === true` — the CALL WAS RUNNING (its permission, if any, already answered) when a stream-json Stop (`remote-cancel`: the interrupt control_request / control_cancel_request VibeSpace sends) cut it off; 2.1.312 wrote ww alone there, so a Stop of a running tool read «denied». On the exact is_error set only (`Kr`: m9t, m9t+SBe — not on `Jm()`, whose startsWith over ww covers it). The text is ww + the correction (`m9t=`${Nh} Correction…``), so ww is its PREFIX — the longest row wins; toolDenialKind stays "user-rejected" (the transcript\'s word, not ours)'),
  row('OU', 'stopped', 'prefix', '[Agent call interrupted: the process running this conversation stopped before this agent finished, so it returned no result. Nobody asked it to stop.]', '2.1.319', 'Gd',
    'the RESUME of a conversation whose process ended while an Agent call ran (2.1.319 strings @29277661: `XAe(…, {dropSiblingBlocks, shutdownUnwindResultsDoNotResolve}, …, OU)` over the in-flight calls `kd`; toolDenialKind interrupted — its own readers `tcr` / `Rgr` take it beside uT and Jx): the agent ran and returned no result, nobody refused it and nobody pressed Stop — so `stopped`: it may have run in part or in full, never «denied», never «Not run»'),
  // 2.1.328's CALL SITE, READ on the candidate's hosted run 45112121215 (r2934; this comment supersedes the evidence's «its call site
  // not read», kept byte for byte because the device bundle carries the string): createSyntheticErrorMessage(e,o,r,g,y=!1,h=!1), in its
  // user_interrupted branch (a person's Stop), writes `content: w4(y ? rHn : g && (k == …) ? nHn : Bh)`. rHn is written when the call
  // keeps its own error after Esc (y, the caller's call.keepsOwnErrorAfterEsc), nHn (m9t's text) when it was running (g = Ka(call) =
  // call.callRunning === true). The outcome stays `stopped` by each sentence's OWN words («stopped while running, … may have run in
  // part or in full»), which is all a reader takes from it: no reader tells rHn from nHn, or reads more than the sentence says.
  row('rHn', 'stopped', 'prefix', "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed. Correction to the text above: this call was stopped while running, not refused before it ran. It may have run in part or in full, and files it sends may have reached the connector. Tell the user before sending any of them again. The instruction to stop and wait still stands.", '2.1.328', 'IS',
    "the 2.1.328 dump's sentences (name rHn, on the exact is_error set IS) — the hosted runner's build, read through its dump alone: its call site not read (the binary is on no machine of ours): ww + a correction like m9t but for a call whose FILES may have reached a connector — stopped while running, never refused (the LONGEST row wins: ww alone would read it denied)"),
  // ── on NEITHER of the program's lists (row B-6455) ── THE RULE for these: the word is what the sentence itself says of the RUN. It did not run ⇒
  // `cancelled` (the card says «Not run»); stopped while running ⇒ `stopped`; anything less plain ⇒ `unknown`, never a guess and never `denied`.
  row('ett', 'unknown', 'prefix', "[Tool call went to the user's app and no result came, so it is not known whether it ran. If the call makes a change, do not repeat the call or make the change another way until you have checked whether the change was made, unless the user asks you to try again.]", '2.1.335', 'literal',
    'the first choice of createSyntheticErrorMessage for a stopped call (2.1.335: the call has gotNoResult), there with the plain instruction to stop behind it, and the same words with a declined second sending behind them: judged by how it begins. Not in 2.1.332. Whether it ran is not known, by its own words'),
  row('FWn', 'unknown', 'prefix', '[Tool call did not complete: the plugin that made it cancelled it. Nothing refused it.]', '≤2.1.332', 'literal',
    'createSyntheticErrorMessage, a turn cut off by the plugin that made the call (2.1.335; the same words stand in 2.1.332): nothing refused it, and how far it had come is not said'),
  row('jLe', 'unknown', 'prefix', 'A safety monitor blocked this turn, so this tool call was cancelled. If it had already started, some of its effects may have happened.', '≤2.1.332', 'literal',
    'createSyntheticErrorMessage, a turn a safety monitor blocked (2.1.335; the same words stand in 2.1.332): whether it had started is not said, so never «Not run»'),
  row('system_ended_open', 'cancelled', 'prefix', "[Tool call not completed: the turn was ended by the system, not by the user, while an approval request was open, so the action awaiting approval did not run. Nobody refused it, so this is not the user's decision; ask again if it is still needed.]", '2.1.358', 'literal',
    'by its words alone, from the strings of 2.1.358 (its source is not in the file): did not run, nobody refused it'),
  row('system_ended_before', 'cancelled', 'prefix', '[Tool call skipped: the turn was ended by the system, not by the user, before this call ran. Nothing refused it and it had no effects; re-run it if still needed.]', '2.1.358', 'literal',
    'by its words alone, from the strings of 2.1.358 (its source is not in the file): ended before it ran, no effects'),
  row('system_ended_running', 'stopped', 'prefix', '[Tool call stopped while running: the turn was ended by the system, not by the user. Nothing refused it. It may have run in part or in full, so check whether it took effect before running it again.]', '2.1.358', 'literal',
    'by its words alone, from the strings of 2.1.358 (its source is not in the file): stopped while running, never refused'),
  row('task_stopped_before', 'cancelled', 'prefix', '[Tool call skipped: your task was stopped before this call ran. Run it only if a later message tells you to continue.]', '2.1.358', 'literal',
    'by its words alone, from the strings of 2.1.358 (its source is not in the file): the task was stopped before this call ran'),
  row('task_stopped', 'unknown', 'prefix', '[Tool call not completed: your task was stopped. The call may have run in part or in full. Run it again only if a later message tells you to continue.]', '2.1.358', 'literal',
    'by its words alone, from the strings of 2.1.358 (its source is not in the file): it MAY have run, so neither «Not run» nor «stopped while it ran»'),
  row('message_first', 'cancelled', 'wrapped', '[Tool call not run: a message from the user arrived first, so the user was not asked about this call. The call had no effects.]', '≤2.1.335', 'literal',
    'the program itself denies a call while its question is still being made ready, for a message came first (2.1.335: behavior deny, this message): nobody was asked and nothing ran. Wrapped: a denial no person was asked for can ride inside <tool_use_error>; never «contains», for a tool whose output quotes the sentence has run'),
  row('script_over', 'cancelled', 'prefix', '[Tool call not made: the script that started this code has returned and none of its calls is still running, and after that the code it left behind can make no more calls. Nobody stopped or declined this call. To run these steps, await them inside one script.]', '≤2.1.335', 'literal',
    'the script tool (2.1.335, the reason repl-script-over): code a script left behind made a call after the script had returned: the call was never made'),
  // ── the CLI itself says UNKNOWN ──
  row('kH', 'unknown', 'prefix', "[Tool call interrupted: the session ended before this call's result was recorded, so its outcome is unknown. Check whether it took effect before relying on it or running it again.]", '2.1.281', 'Gd',
    'the resume of a turn whose session ended mid-call (fHt @203295373 under wNo()) — the CLI\'s own word is unknown'),
  row('TH', 'unknown', 'prefix', '[Tool call result not in this copy: this session was copied from another session before that session recorded this call\'s result. The call may have finished there, may still be running there, or may never have run. Check whether it took effect before relying on it or running it again.]', '2.1.281', 'Gd',
    'a copied (forked) session whose source had not recorded the result (fHt @203295373) — unknown by the CLI\'s own word'),
]);

/** HOW A CALL ENDED THAT BROUGHT NO RESULT OF ITS OWN (row B-1b6a) — one name for each row whose outcome is `cancelled` or `unknown`, for the
 *  words of its card (src/helper-ask.js callEndOf). It is what the SENTENCE says, for the call may never have asked anybody:
 *    not-run   it says itself that the call did not run (skipped, not made, still waiting for an answer);
 *    cut-off   it says that the call was ended, and not how far it had come — never «Not run»;
 *    the rest  the program does not know the outcome, and says why.
 *  A row of those two outcomes without a name here is red in test-call-ends ①; `denied` and `stopped` have their own words. */
const ROW_ENDS = Object.freeze({
  ume: 'not-run', pme: 'not-run', l4e: 'not-run', c4e: 'not-run', pBe: 'not-run', w5e: 'not-run', b5e: 'not-run', k5e: 'not-run',
  system_ended_open: 'not-run', system_ended_before: 'not-run', task_stopped_before: 'not-run', message_first: 'not-run', script_over: 'not-run',
  pb: 'cut-off', Ud: 'cut-off', ok: 'cut-off', Jw: 'cut-off', conversation_ended: 'cut-off', streaming_fallback: 'cut-off',
  ett: 'no-result', FWn: 'by-plugin', jLe: 'by-monitor', task_stopped: 'task-stopped', kH: 'session-ended', TH: 'copied',
});
/** Every name a row can carry, in the order above. */
const CALL_ENDS = Object.freeze([...new Set(Object.values(ROW_ENDS))]);
/** The most of a result's text a reader has to keep for this table to know it: the longest row, and room for what a `contains` row stands in. */
const OUTCOME_TEXT_MAX = Math.max(...PERMISSION_OUTCOME_ROWS.map((r) => r.text.length)) + 200;

/** What the program puts before a text of its own that a tool call failed with */
const WRAPPER = '<tool_use_error>';
/** The one-line head of a sentence (the drift card's name for it; ≤ 80 chars). */
function outcomeHead(text) {
  return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 80);
}

/**
 * THE LOOKUP. `{outcome, row}` — `row` null for `allowed` (no sentence: the
 * tool ran) and for `unknown` (no row matched). The LONGEST matching row wins
 * (lane cli-2-1-314-records): 2.1.314's correction m9t is ww's sentence plus
 * more, so first-match read a stopped call «denied». Never throws; a
 * non-string is an empty text.
 */
function permissionOutcome(text, isError) {
  if (!isError) return { outcome: 'allowed', row: null };
  const s = typeof text === 'string' ? text : (text == null ? '' : String(text));
  const t = s.replace(/^\s+/, ''), inner = t.startsWith(WRAPPER) ? t.slice(WRAPPER.length) : t;
  const says = (r) => (r.match === 'prefix' ? t.startsWith(r.text) : r.match === 'wrapped' ? inner.startsWith(r.text) : s.includes(r.text));
  let hit = null;
  for (const r of PERMISSION_OUTCOME_ROWS) {
    if (says(r) && (!hit || r.text.length > hit.text.length)) hit = r;
  }
  return hit ? { outcome: hit.outcome, row: hit } : { outcome: 'unknown', row: null };
}

/** Did the CLI say this call was STOPPED WHILE IT RAN (outcome `stopped`)? — the tool card's words (never a literal elsewhere). */
const isStoppedRun = (text, isError = true) => permissionOutcome(text, isError).outcome === 'stopped';
/** Did the CLI say the PROCESS ended under this agent (the row OU, 2.1.319)? — the Agent card's own words: no Stop was pressed, so never «Stopped before it finished». */
const isAgentCutOff = (text, isError = true) => { const r = permissionOutcome(text, isError).row; return !!r && r.id === 'OU'; };

/** The name of the end this result says (ROW_ENDS), or null: a result that is no error, a sentence on no row, a refusal, a call stopped while it ran. */
const callEndWhy = (text, isError = true) => { const r = permissionOutcome(text, isError).row; return (r && ROW_ENDS[r.id]) || null; };
/** THE ANSWER BEHIND A REFUSAL (row B-e711): what whoever refused this call said, as the sentence carries it, or null where the sentence carries
 *  no answer. Only that proves a No from the text alone: the bare refusal (ww, hL) is also what a person's Stop leaves on a call that waited its
 *  turn or, before 2.1.314, on one that ran, and the record's own word for both is the same (toolDenialKind user-rejected). */
const ANSWERED = Object.freeze(['Dx', 'v6']);
function refusalAnswer(text, isError = true) {
  const r = permissionOutcome(text, isError).row;
  if (!r || !ANSWERED.includes(r.id)) return null;
  return text.slice(text.indexOf(r.text) + r.text.length).trim();
}

/** Is this word one the table may write onto a card? (a consumer never compares a literal) */
const isPermissionOutcome = (w) => PERMISSION_OUTCOMES.includes(w);

module.exports = { PERMISSION_OUTCOMES, PERMISSION_OUTCOME_CLI_VERSION, PERMISSION_OUTCOME_ROWS, permissionOutcome, outcomeHead, isPermissionOutcome, isStoppedRun, isAgentCutOff, ROW_ENDS, CALL_ENDS, OUTCOME_TEXT_MAX, callEndWhy, refusalAnswer };
