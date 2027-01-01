'use strict';
// PURE per-backend account/switching capability registry (P4 first slice,
// design-backend-parity.md §4 — owner ask: "把其它agent支持接口化之后怎么区分
// 这些冷切热切之类的feature"). The pool engine consults THIS instead of
// backend-id special cases; a future backend adds a row, never an if-chain.
//
// hotSwitch is a VERDICT, not a wish — and since 2026-09-30 a verdict carries
// its MEASUREMENT (`hotSwitchEvidence`: the CLI version, the date, the
// mechanism, the record, the gate that re-measures it), because the first
// 'verified' (2.368.21) rested on a file-system test and a reading of
// decompiled code, and a telemetry label later read as its refutation
// (lane-hot-switch — kb-bugfix-invariants):
//   'verified'   — MEASURED on a live process: the CLI sends the NEW member's
//                  token on the next turn after the per-session link is
//                  re-pointed (claude 2.1.281: every turn it statx()es the
//                  creds file THROUGH the link and re-reads it when the mtime
//                  differs; an equal-mtime replacement is NOT seen, so
//                  account-material's utimes bump is load-bearing).
//                  test-architecture §67 refuses a 'verified' row without a
//                  record that shows the link followed; scripts/test-claude-
//                  hot-switch.mjs (heavy) re-measures the installed CLI.
//   'impossible' — experimentally REFUTED (codex, 2026-08-24 P3: the
//                  app-server canonicalizes CODEX_HOME at startup — a symlink
//                  repoint never reaches a running process — AND a turn
//                  completed fine after auth.json's content was swapped to
//                  garbage tokens ⇒ tokens live in process memory).
//   'unverified' — no experiment yet; treat as cold.
// A pool on a backend without hotSwitch 'verified' always cold-restarts
// (kill → exited → resume), whatever its `hot` flag says.
// streamProtocol names the live stdout PARSE PIPELINE a chat session needs —
// session-stdout resolves THIS through the consumer registry
// (src/server/stdout/index.js, harness S5), never the backend id, so a backend
// without a registered consumer fails loudly at session start instead of being
// silently parsed as claude stream-json (the gemini-as-claude fallthrough
// class). This row is the ONE source of truth for the protocol — the harness
// descriptor's caps IS this row; it carries no separate stdout:{protocol}.
// peerDelivery names the LIVE lane for agent-to-agent/job messages
// (conversation-deliver consults this, never the backend id):
//   'cli-inbox'  — the CLI's own cross-session inbox socket (claude:
//                  ~/.claude/sessions registry; idle receiver opens a billed
//                  turn — the CLI's documented behavior, not ours).
//   'rpc-queue'  — the wrapper OWNS the app-server RPC connection (codex,
//                  2026-08-25 research): idle ⇒ turn/start (billed turn +
//                  reply, claude-inbox parity); busy ⇒ thread/queue/add runs
//                  it after the current turn (upstream-test-pinned semantics).
//                  Contract for any backend claiming this: its wrapper adverts
//                  sidecar caps.peerMessage and serves the 'peer-message'
//                  stdin verb, reporting peer_message_result honestly.
//                  antigravity rides it too (lane agy-peer-wake, 2026-10-24):
//                  its wrapper owns agy's stdin — idle ⇒ the line opens a
//                  billed turn, busy ⇒ the wrapper's own queue runs it after;
//                  the answer is the acp journal's `peer_result`.
//   'stash-only' — no live lane; messages queue for next-turn injection.
// inputModes names what a SEND DURING A TURN can do on this harness — the
// queue/steer surface (ws 'queue-op', the client's queue strip and the bubble
// chip all gate on THIS, never on a backend id). A row declares TWO facts:
//   queue      — a message sent mid-turn is HELD and runs after the turn, and
//                the harness REPORTS that state back to us (claude's is held by
//                VibeSpace's own wrapper since 2.369.354 — the CLI's stdin queue
//                ran a held frame right after Stop, so it is never used to hold).
//   queueVerbs — THE VERB TABLE (design-harness-features §3.1): the closed set
//                of queue actions this harness actually SERVES. Adding a verb
//                is one array entry + its three implementations (adapter
//                frame, wrapper handler, client control), never a new boolean
//                on five call sites.
// The old `{steer, queueOps}` booleans are kept as a DERIVED VIEW of that list
// (deriveInputModes below, materialized once at module load) so the existing
// consumers keep reading what they always read — but there is exactly ONE
// place to edit, and scripts/test-queue-steer.mjs ① pins the derivation law
// (steer === verbs.includes('steer'), queueOps === verbs.length > 0) on both
// this row AND the client's mirror in src/lib/agent-meta.js.
//   'remove'    — drop a queued item (it never runs).
//   'steer'     — INJECT it into the running turn so the agent sees it at its
//                 next reply (codex `turn/steer`; measured on 0.153.4: several
//                 steers per turn are accepted, and a steer does NOT remove
//                 the queued copy — the wrapper deletes it). agy takes no input
//                 mid-turn: its wrapper's steer stops the running turn and runs
//                 the message first (lane agy-harness-fixes) — a NEW billed
//                 turn, so its row declares `steerJoinsTurn: false` and a
//                 notification never takes that verb (notificationDelivery).
//                 claude (2.369.361, lane claude-steer-inject — MEASURED on
//                 2.1.308): its wrapper writes the frame to the CLI, which
//                 takes it into the turn at the next tool result.
//   'steer-all' — the same, for every queued item in order.
// enterDoor — DECLARED, the ONE row of the send-door table (lane
//   claude-steer-inject, the owner's ruling «A» 2026-10-27): what PLAIN ENTER
//   does while a turn runs. Absent = 'queue' (Enter holds it, the second key —
//   Alt+Enter, the button beside Send ≤ 768 px — steers: codex). 'steer' =
//   Enter hands it to the running turn (the CLI's own default) and the second
//   key holds it until the turn ends (claude). Either door is drawn ONLY where
//   the running wrapper serves it (src/lib/agent-meta.js composerSendModes).
//   'reorder'   — move an item (ws frame: RELATIVE `afterId`; the wrapper
//                 translates it into the app-server's absolute full-order
//                 array — the two layers deliberately do not share vocabulary,
//                 because a full order computed on a stale render would delete
//                 whatever a peer queued in between).
//   'edit'      — rewrite the TEXT of a queued item, preserving every other
//                 input element by exclusion (never a whitelist).
//   'run-now'   — run ONE queued item immediately (idle thread only).
//   'run-all'   — run the whole queue immediately (idle thread only). A
//                 SEPARATE verb, never run-now without an id: one lost id
//                 would otherwise drain the queue.
// A harness that declares a verb it cannot construct is a RED test, so
// "offering a control we cannot honour" (the 2.361.4 accept-and-ignore
// failure) is structurally impossible rather than a review promise.
// turnState names WHERE "is a turn running right now" comes from
// (design-harness-features §3.5). Everything that gates on streaming — the
// composer's Stop button, auto-resume's "it is already working" skip, the
// attach payload's isStreaming — reads ONE flag; this row says whether that
// flag is the harness's own statement or our inference:
//   'authoritative' — the harness PUBLISHES turn state and we drive the flag
//                     from it (claude: system/session_state_changed
//                     {idle|running|requires_action}, the CLI's own words
//                     "authoritative turn-over signal"; codex: turn/started +
//                     turn/completed; ACP: prompt_start / prompt_end's stop
//                     reason). Per SESSION the fact is still tri-state — an
//                     old CLI, or claude without the spawn env below, never
//                     emits one, so the consumer stays on the derived path
//                     until the FIRST record arrives and only THEN reports
//                     authoritative. Declaring it here says the PROTOCOL can,
//                     never that this session did.
//   'derived'       — we infer it from record shapes (no such harness today;
//                     the value exists so a future one can say so honestly).
//   null            — no turn concept at all (shell).
// inProgressTools names the TOOL-GRANULAR truth: whether the harness reports
// which tool_use ids are executing right now. FALSE ON EVERY HARNESS TODAY —
// including claude, whose `set_in_progress_tool_use_ids` record exists and is
// even documented ("Surfaces use this to show which tools are running") but
// NEVER REACHES A STREAM-JSON CONSUMER: 2.1.257 hands it to a host callback
// (`n.onInProgressToolUseIDs?.(e.op); return`, offset 186333979) and the 'add'
// side goes to a callback at tool dispatch without entering that dispatcher at
// all. Measured, not inferred — a probe in chat-wrapper.js's exact spawn shape
// ran 6 tools and saw 0 of these while session_state_changed arrived on the
// same stdout, and 24 production buffers hold 212 tool_use blocks and 0 of
// these. A cap is a PROMISE TO A SURFACE: claiming true here painted a
// "currently executing" dot no user could ever see. The consumer stays (dormant
// with the callback named) and scripts/test-stdout-registry.mjs re-measures the
// wire on every run — the day a CLI forwards the record, that leg goes red and
// says to flip this row. codex/ACP report per-item lifecycle instead, and a
// card's spinner is derived from its own item there.
// CLAUDE'S SPAWN PREREQUISITE (owner decision 8(c), design §5.1): the CLI only
// emits session_state_changed when CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS is in
// its environment — src/adapters/claude-code.js sets it on every claude spawn.
// It is pure observability (no behaviour change), which is why it is the ONE
// spawn default that changed in this batch.
// responseStyle names the harness's "how should the agent talk" knob and,
// crucially, WHEN it can be set (2.369.58 — the chip's "restart to apply" row
// gates on `live`, never on a backend id):
//   values    — the harness's OWN accepted vocabulary. PROTOCOL VALUES, never
//               translated, never guessed: claude's four settings-file output
//               styles; codex's Personality enum, read out of
//               `codex app-server generate-json-schema` on 0.153.4
//               (none | friendly | pragmatic). An empty list = the harness has
//               no such knob and the chip is not drawn at all.
//   closed    — `true` when `values` is the WHOLE accepted vocabulary and the
//               harness REJECTS anything else (codex: a Personality outside the
//               enum fails the RPC), so an out-of-enum value is dropped before
//               it can reach a spawn. `false` when the harness accepts
//               user-defined values too (claude: `~/.claude/output-styles/*.md`
//               are real custom output styles — `values` is only what the
//               PICKER offers, and validating against it would silently eat a
//               user's own style).
//   live      — `true` when a RUNNING session can be re-styled
//               (codex: `thread/settings/update {threadId, personality}`
//               applies from the next turn on the SAME thread);
//               `false` when the value is only read at spawn (claude: it is a
//               --settings key and stream-json has no /output-style, so the
//               menu offers "Restart now to apply").
// THE UNSET RULE (both harnesses): the empty string means "the user made NO
// choice" and the key is then NEVER sent — the agent keeps whatever its own
// config file says. codex's 'none' is a real, DIFFERENT value ("no
// personality"), so it can only arrive from an explicit pick.
// review / renameWriteback / forkAtMessage (§2.13 of
// docs/design-harness-features.md) — three capabilities that were ALREADY
// shipped and gated on a backend id at four call sites, so the client's
// `caps.review` had nothing on the server to be checked against:
//   review           — the harness can start a code review of a target
//                      (codex `review/start` through the wrapper: working
//                      tree / base branch / commit / custom, inline or
//                      detached). The ws 'review-start' gate and the client's
//                      button-availability + read-only poll read THIS.
//   renameWriteback  — renaming the session here also renames it in the
//                      AGENT's own store (codex `set-thread-name` →
//                      thread/setName). claude's transcript has no title
//                      field to write, so a rename stays ours.
//   titleRecord      — the system subtype the harness NAMES the session
//                      with (claude 2.1.288 `session_title_changed`, lane
//                      session-title-record) — the name ladder's middle rung
//                      (src/session-name.js). null = its stream has no such
//                      record. (Codex keeps its names in a file of its own,
//                      src/discovery-facts.js codexTitlesIn: the same rung)
//   forkAtMessage    — fork from ONE MESSAGE (claude
//                      `--resume-session-at <uuid> --fork-session`), which is
//                      NOT `fork` above: codex's thread/fork branches the
//                      WHOLE thread and has no per-message boundary, so a
//                      per-message fork button gated on `fork` would be a
//                      button that cannot work. Two capabilities, two rows.
// worktree names the harness's PER-SESSION GIT WORKTREE knob (owner ruling 9,
// design-harness-features §5.1). Every surface — the New Session checkbox, the
// Session Properties row, the session-card badge, the ws refusal — gates on
// THIS row, never on a backend id.
//   supported      — the harness can run a session in its own git worktree.
//   flag           — the EXACT argv token, dumped from `claude --help` on
//                    2.1.257: `-w, --worktree [name]` ("Create a new git
//                    worktree for this session (optionally specify a name)").
//   named          — the flag takes an OPTIONAL name. We never send one: the
//                    CLI's auto-generated name is unique per session, whereas
//                    a name we chose would collide with an existing worktree
//                    (two sessions in one tree) and would put a user string in
//                    argv for no gain.
//   requiresGitRepo — the CLI REFUSES outside a git repo and exits 1 before the
//                    session exists (measured 2026-09-07: "Error: Can only use
//                    --worktree in a git repository, but /tmp/notarepo is not a
//                    git repository."), so we must refuse first, with a reason.
//   hookEscape     — …but "not a git repo" is NOT the whole gate. The 2.1.257
//                    decompiled condition is `if(!pX() && !await rh())` where
//                    `pX(){return fB("WorktreeCreate").length>0}` and `rh()` is
//                    the cached is-git-repo — i.e. the CLI ALSO accepts
//                    --worktree outside a repo when a WorktreeCreate hook is
//                    configured, which is exactly what its own error text
//                    tells you to do ("Configure a WorktreeCreate hook in
//                    settings.json to use --worktree with other VCS systems").
//                    A preflight that is STRICTER than the CLI it protects is
//                    a false refusal, so the hook is a probed fact too and
//                    this row names the event to look for.
//   landsIn/branchPrefix — where it puts the tree, for the honest UI hint.
//                    Measured on 2.1.257: `claude --worktree probe5` in
//                    /tmp/wtprobe created /tmp/wtprobe/.claude/worktrees/probe5
//                    on branch `worktree-probe5` (locked), and the CLI process
//                    CHDIR'd into it (/proc/<pid>/cwd) — which is why the init
//                    frame's `cwd` is the worktree path and is the ONLY typed
//                    record we read it from.
// NEVER `--tmux`: its help says "Create a tmux session for the worktree
// (requires --worktree)", and dtach is our persistence layer — a tmux inside
// our dtach session is a second multiplexer nobody attaches to (owner ruling 9
// spells this out).
const NO_WORKTREE = Object.freeze({ supported: false, flag: null, named: false, requiresGitRepo: false, hookEscape: null, landsIn: null, branchPrefix: null });
const CLAUDE_WORKTREE = Object.freeze({ supported: true, flag: '--worktree', named: true, requiresGitRepo: true, hookEscape: 'WorktreeCreate', landsIn: '.claude/worktrees/<name>', branchPrefix: 'worktree-' });

// checkpoints (B-437e, docs/design-harness-features.md §3.2 — TIER ONE, the conversation; the owner ruled both tiers on
// 2026-09-07 and the files tier is a later unit of its own): can VibeSpace REWIND this harness's conversation IN PLACE —
// the same conversation and the same harness session, the chosen prompt of the person and everything after it taken
// back. Not a fork: «Fork from here» (forkAtMessage) starts a NEW conversation and leaves this one as it was. Every
// surface of the rewind (the per-message door, the ws verb, its refusal) gates on THIS row, never on a backend id; the
// door's verdict, its plan and the harness's answer are PURE in src/rewind-door.js. A contributed harness's row stays OFF
// until the page has a road for it (checkpointsRowOf is the shape it must have then), and no prober flips a row.
//   conversation — VibeSpace drives a programmatic in-place rewind of this harness. A row turns true only with its road:
//                  the harness descriptor's `rewind.request` (src/harnesses/index.js rewindRoad; validate() refuses a
//                  true row without one) — the road is the descriptor's, never chosen by the granularity word. The roads,
//                  as measured from the installed binaries (nothing run):
//                  claude 2.1.322 — the control request `rewind_conversation {target_message_uuid,
//                  last_seen_user_message_uuid}`: success {rewound:true, targetMessageUuid, prefillText, …}, a refusal
//                  {rewound:false, reason, error} names one of 13 reasons (src/rewind-door.js CLAUDE_REWIND_REASONS);
//                  codex — `thread/revert {threadId, beforeTurnId}` (one run of the real 0.177.3, 2026-12-22): history only,
//                  answered in 15 to 26 ms, `thread/reverted` told to every client; a thread of the older kind refuses it, and
//                  every conversation begun since is «paginated» (the thread's own `historyMode`). The row says what the
//                  harness can; whether the ONE conversation can is its own records' word (`rewindOff` of its message manager).
//                  opencode: none — its `POST /session/:id/revert` puts the FILES back with the messages
//                  (snapshot-backed), so it has no conversation-only rewind; antigravity: no programmatic door.
//   files        — false everywhere in tier one: a rewind NEVER touches the working tree, and the door says so.
//   granularity  — what the harness cuts at: 'message' (claude: the uuid of one of the person's messages) | 'turn'
//                  (codex: the turn the chosen message starts) | null.
//   redo         — taking a rewind back: none is offered (claude's own picker is interactive only; codex has none).
//   verb         — the harness's own name for the act (the record and the census read it; nothing parses it).
const NO_CHECKPOINTS = Object.freeze({ conversation: false, files: false, granularity: null, redo: false, verb: null });
/** A row as it may enter (a contributed harness): exactly the five keys, files and redo false (tier one), a true row with
 *  its granularity and verb, a false row with neither — frozen; anything else is the off row. */
function checkpointsRowOf(row) {
  const r = row && typeof row === 'object' ? row : null;
  const keys = r ? Object.keys(r) : [];
  const shaped = r && keys.length === 5 && ['conversation', 'files', 'granularity', 'redo', 'verb'].every((k) => keys.includes(k))
    && r.files === false && r.redo === false
    && (r.conversation === true ? (r.granularity === 'message' || r.granularity === 'turn') && typeof r.verb === 'string' && r.verb.length > 0
      : r.conversation === false && r.granularity === null && r.verb === null);
  return shaped && r.conversation === true ? Object.freeze({ conversation: true, files: false, granularity: r.granularity, redo: false, verb: r.verb }) : NO_CHECKPOINTS;
}
// claude's road (B-437e U2): the adapter's formatRewind writes the control request, src/server/rewind-requests.js owns the
// ws verb, the normalizer cuts from the CLI's answer and from its transcript row; every person frame carries the CLI
// record uuid the request names (data/bin/chat-wrapper.js frame_stamp).
const CLAUDE_CHECKPOINTS = Object.freeze({ conversation: true, files: false, granularity: 'message', redo: false, verb: 'rewind_conversation' });
// codex's road (B-437e unit 3): the adapter's rewindRequest writes the frame, data/bin/codex-chat-wrapper.js asks the program and
// records its answer, the normalizer cuts by the turn that record names (src/codex-message-manager.js).
const CODEX_CHECKPOINTS = Object.freeze({ conversation: true, files: false, granularity: 'turn', redo: false, verb: 'thread/revert' });

// toolAllowlist (lane new-session-form — the New Session form's 「可用工具」 row) names the HARNESS'S OWN per-session
// tool switch: a flag on its command line, never a VibeSpace rule. null = this harness has none and the row is never
// offered (a plain shell, opencode, antigravity). The form, the spawn and the suites gate on THIS row, never on an id.
//   kind 'tools'   (claude) — `allow` / `deny` = `--allowedTools` / `--disallowedTools` (2.1.281 --help: "Comma or
//                  space-separated list of tool names"), `tools` = the closed list the row offers, one tick each:
//                  default → ✓ allow (asks no more) → ✗ deny (removed) → default. `keep` = the tools whose ✗ is REFUSED:
//                  deny beats allow in Claude Code (deny > ask > allow), so a ✗ Bash would also block the
//                  Bash(vibespace-…:*) allow rules every reporting CLI rides (src/agent-tool-rules.js) — those rules
//                  are kept, and the chip says so.
//   kind 'sandbox' (codex) — `sandbox` / `approval` = the closed vocabularies of `--sandbox` / `--ask-for-approval`.
//                  The default is what the permission mode maps to (src/codex-permission-table.js codexPermissionOf);
//                  a pick overrides that half only.
const CLAUDE_TOOL_ALLOWLIST = Object.freeze({ kind: 'tools', allow: '--allowedTools', deny: '--disallowedTools', tools: Object.freeze(['Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep', 'WebFetch', 'WebSearch', 'NotebookEdit']), keep: Object.freeze(['Bash']) });
const CODEX_TOOL_ALLOWLIST = Object.freeze({ kind: 'sandbox', sandboxFlag: '--sandbox', approvalFlag: '--ask-for-approval', sandbox: Object.freeze(['read-only', 'workspace-write', 'danger-full-access']), approval: Object.freeze(['untrusted', 'on-request', 'on-failure', 'never']) });

// modeReach (主开发 r16807, lane bl-storage) says WHAT EACH PERMISSION MODE PROMISES WHERE NOBODY WAS ASKED, for what the hub itself does for a
// conversation of this harness (its one reader: src/mode-reach.js, the essay too). null = the harness has no permission mode.
//   kind 'modes'   — `rows`: mode → { reach, asks }. reach: 'folder' (it writes in its folder) · 'nothing' (nothing is changed for it by a door here) · 'own' (its person
//                    chose never to be asked). asks = what the program answers for by itself: 'held' a command VibeSpace's rules did not hand it as
//                    allowed (it asks, or refuses it) · 'seen' the same, by a check that reads the command line, so only where the line shows the
//                    whole of what runs (Claude's Auto, and its Plan: there too the check reads the command, as it ships, and no card comes) · 'every' each command · null none. A mode with no row is «not known»
//   kind 'sandbox' — the sandbox it runs under answers, by the one table of its modes (src/codex-permission-table.js)
//   fence          — it runs its own commands inside a sandbox that keeps them to the folder, and what the hub starts for it (a job) runs outside: there such a start needs its person's yes (主开发 r17078). A program
//                    whose fence is its vendor's word alone does not say it (Antigravity's Auto: not measured)
//   named          — where no mode was picked, the one its start NAMED counts (stdout consumer → session._modeSaid)
//   within         — its agent may go into a mode by itself inside a turn, and says so: that word goes before the mode the run is on, except an 'own' one
//   terminal false — a terminal is handed no mode, whatever the start named
//   nothing        — mode → [its badge's word (src/lib/agent-meta.js permissionModeFaces), what its person can do]: each mode of that reach
const reachRow = (reach, asks = null) => Object.freeze({ reach, asks });
const ANOTHER_MODE = 'pick another mode in this chat';
const CLAUDE_MODE_REACH = Object.freeze({
  kind: 'modes', within: true,
  rows: Object.freeze({
    '': reachRow('folder', 'held'),   // none named: its settings file decides, and every mode but one answers for a command that is held back
    default: reachRow('folder', 'held'), manual: reachRow('folder', 'held'), acceptEdits: reachRow('folder', 'held'), dontAsk: reachRow('folder', 'held'),
    auto: reachRow('folder', 'seen'), plan: reachRow('nothing', 'seen'), bypassPermissions: reachRow('own'),
  }),
  nothing: Object.freeze({ plan: Object.freeze(['Plan only', `approve your plan, or ${ANOTHER_MODE}`]) }),
});
const CODEX_MODE_REACH = Object.freeze({ kind: 'sandbox', fence: true, nothing: Object.freeze({ 'read-only': Object.freeze(['Read only', ANOTHER_MODE]) }) });
// no rule that asks is handed to OpenCode, and by its vendor's words its Build asks for next to nothing by itself (opencode.ai/docs/agents, read 2026-12-23)
const OPENCODE_MODE_REACH = Object.freeze({
  kind: 'modes', terminal: false,
  rows: Object.freeze({ build: reachRow('folder'), plan: reachRow('nothing') }),
  nothing: Object.freeze({ plan: Object.freeze(['Plan only', ANOTHER_MODE]) }),
});
// its stream never asks: a command that needs a yes is skipped, and runs once a person allowed it. That its Auto keeps a command in the folder is the vendor's word, NOT MEASURED
const AGY_MODE_REACH = Object.freeze({
  kind: 'modes', named: true,
  rows: Object.freeze({
    'accept-edits': reachRow('folder', 'every'), 'request-review': reachRow('folder', 'every'),
    auto: reachRow('folder'), plan: reachRow('nothing'), bypassPermissions: reachRow('own'), 'always-proceed': reachRow('own'),
  }),
  nothing: Object.freeze({ plan: Object.freeze(['Plan only', ANOTHER_MODE]) }),
});

// asks             HOW IT ASKS THE PERSON BEFORE IT ACTS (row B-36ef, 主开发 r18726) → { by, modes } | null: nobody is asked, or nobody here knows. `by`:
//                  'files' = it asks, and its own files may answer in the person's place, which src/server/team-line-read.js answersOf reads ·
//                  'skips' = a chat of it has no way to ask for a yes: what needs one is left out (a QUESTION of its waits: src/agy-ask.js) · 'own' = it asks where its own configuration says so,
//                  and by itself it says so nowhere. `modes`: the permission modes in which there is something to ask (null: each of them); in
//                  any other nobody expects a question. `without`: a chat of it can start without what its folder brings (src/server/folder-door.js). Read by a key's start and by its limits (src/server/asks-said.js), never by a harness's id
// unanswered       WHAT FOLLOWS WHERE THE PERSON DOES NOT ANSWER A QUESTION OF ITS OWN (the press beside «Submit» on its card says so): 'goes-on' = the model reads that nobody answered, and its turn goes on · 'stops' = its turn ends
//                  there. No such row: nobody here knows, and the press says neither
// permissionRules names WHERE this harness's permission rules can be READ from
// and at which SCOPE — the read-only "where does this rule come from" view
// (owner ruling 10 of design-harness-features §5.1) gates on THIS row, never
// on a backend id. It is a READ capability by construction: there is no write
// verb anywhere behind it, and none is planned (codex `config/value/write`'s
// optimistic concurrency turns one careless write into data loss, §4.5).
//   source  — the closed vocabulary in src/permission-rules.js
//             (PERMISSION_RULE_SOURCES). null = this harness has no
//             permission-rule surface at all and the view is never offered.
//   session — the SESSION-scoped read is possible (Session Properties). For
//             codex this is true for a REAL reason: `config/read` resolves a
//             `sessionFlags` layer — the `-c` overrides this session was
//             spawned with — which only the session's own app-server can see.
//   instance— the instance-wide read is possible (Manage Agents). claude reads
//             files, so both scopes work; opencode's serve knows nothing about
//             a particular session's cwd, so only the instance scope is true.
//   liveVerb— the session-scoped read needs the RUNNING wrapper to serve the
//             `read-permission-rules` stdin verb (⇒ the per-process advert
//             gate applies, the 2.361.1/2.364.1 skew law). false = the server
//             can answer without touching the session at all.
// autoResume names the TWO harness-specific halves of "continue this
// conversation by itself once its usage limit lifts" (owner ruling 2026-09-08:
// "auto resume 应该是通用的, 只要支持 hook/注入的 harness 都支持, 形式可以不一样 —
// 有些是发消息, 有些是 start turn 之类的固有指令"). Everything else about the
// feature — the timer, the loop breaker, the notices, restart survival — is
// VibeSpace's own and harness-neutral (src/server/auto-resume.js), so only
// these two rows may differ per harness:
//   signal — this harness's QuotaSignalSource can CLASSIFY a limit at all
//            (quota.signalFromStream is not the NULL one). A harness with no
//            quota concept can never be armed, and saying so here is what stops
//            a surface from offering the toggle over nothing.
//   resume — HOW a stopped turn is restarted, from a CLOSED set of forms. It is
//            the descriptor's `resume.form`, and the descriptor's `resume
//            .deliver(session, text, deps)` is what actually runs, so a new
//            harness cannot inherit a verb it has not implemented:
//              'message'    a user message on the CLI's own chat stdin
//                           (claude: the wrapper forwards it as stream-json).
//              'turn-start' the wrapper's app-server RPC lane — idle ⇒
//                           turn/start (codex; a busy session is never fired at,
//                           the fire path refuses while _isStreaming).
//              'prompt'     ACP session/prompt through the shared acp-wrapper.
//              null         no way to restart a turn (shell has no agent).
//   only   — the ONE occasion a harness continues on, from a CLOSED set, where its verb serves no
//            other (the descriptor's `resume.only`; absent = every occasion): 'bound-move' = its
//            pool moved the conversation to another account at a limit and it goes on there
//            (antigravity). The core arms nothing else for it and no timed wait is promised, so a
//            surface says that occasion's words. In the row only where a harness declares it.
//   supported — DERIVED (signal && resume): what a SURFACE may offer. Never
//            hand-set; deriveAutoResume() below is the only producer and
//            src/harnesses/index.js is the only caller, at registration, from
//            the descriptor itself.
// The row below every harness declares is the honest NOTHING; the registry
// overwrites it with the derived value the moment the descriptor is validated,
// and scripts/test-harness-contract.mjs re-derives every row from its
// descriptor in both directions so a stale placeholder is a red test.
const AUTO_RESUME_FORMS = Object.freeze(['message', 'turn-start', 'prompt']);
const AUTO_RESUME_OCCASIONS = Object.freeze(['bound-move']);
const NO_AUTO_RESUME = Object.freeze({ signal: false, resume: null, supported: false });

/** PURE. The autoResume caps row for one harness, from what its descriptor
 *  actually implements. An UNDECLARED form THROWS rather than falling through:
 *  a capability gate that accepts an input it does not recognise is how a
 *  surface ends up offering a control nothing serves (2.361.4's
 *  accept-and-ignore class). */
function deriveAutoResume({ hasLimitSignal = false, resumeForm = null, resumeOnly = null } = {}) {
  const form = resumeForm == null ? null : String(resumeForm);
  if (form !== null && !AUTO_RESUME_FORMS.includes(form)) {
    throw new Error(`auto-resume: unknown resume form ${JSON.stringify(form)} — declare one of ${AUTO_RESUME_FORMS.join('|')} (or null) on the harness descriptor`);
  }
  const signal = !!hasLimitSignal;
  if (resumeOnly != null && !AUTO_RESUME_OCCASIONS.includes(resumeOnly)) throw new Error(`auto-resume: unknown occasion ${JSON.stringify(resumeOnly)} — declare one of ${AUTO_RESUME_OCCASIONS.join('|')} (or nothing) on the harness descriptor`);
  return Object.freeze({ signal, resume: form, supported: signal && form !== null, ...(form !== null && resumeOnly != null ? { only: resumeOnly } : {}) });
}

const QUEUE_VERBS = Object.freeze(['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all']);

/** What a wrapper that advertises a queue but NAMES NO VERBS is taken to
 *  serve — i.e. every build up to and including 2.369.55, which had exactly
 *  these three. It lives HERE, in the PURE module, because BOTH sides need it:
 *  the server maps a verb-less sidecar/publication onto it (src/server/
 *  wrapper-files.js re-exports this very array) and the CLIENT applies the
 *  SAME mapping to a verb-less in-band `queue_changed` — a client that instead
 *  read "no verbs" as "serves nothing" hid the whole strip from an older
 *  session the server was happily serving (round-2 verifier). One list, one
 *  meaning, both ends. */
const LEGACY_QUEUE_VERBS = Object.freeze(['remove', 'steer', 'steer-all']);

/** The derived view of a queue verb table. PURE, shared with the CLIENT
 *  (src/lib/agent-meta.js imports it — a PURE module is bundled directly), so
 *  the LAW lives in one place even though each side declares its own row. */
function deriveInputModes(row) {
  const verbs = Object.freeze((row && Array.isArray(row.queueVerbs) ? row.queueVerbs : []).filter((v) => QUEUE_VERBS.includes(v)));
  return Object.freeze({
    queue: !!(row && row.queue),
    steer: verbs.includes('steer'),
    queueOps: verbs.length > 0,
    queueVerbs: verbs,
    // DECLARED, never derived (lane agy-peer-wake): this harness's 'steer' does NOT join the running turn — it stops
    // it and runs the message as a turn of its own (agy). Carried only where a row says so: a missing key is codex's
    // `turn/steer`, the meaning every older row was written against.
    ...(row && row.steerJoinsTurn === false ? { steerJoinsTurn: false } : {}),
    // DECLARED, never derived (lane claude-steer-inject): plain Enter's door while a turn runs — carried only where a row
    // says 'steer'; a missing key is the 'queue' door every older row was written against
    ...(row && row.enterDoor === 'steer' ? { enterDoor: 'steer' } : {}),
    // DECLARED, never derived (B-f3d9 U2b, 主开发 r10243 (1)): what a message STILL QUEUED when its session ends is on this harness —
    // 'not-delivered': its wrapper keeps the mid-turn queue in its own memory, a process killed outright says nothing of it, and it serves
    // no undelivered door, so the page (src/lib/chat-view.js `_queuedAtEnd`, its one reader) says «Not delivered» and «resume the
    // conversation, then send it again». Carried only where a row says so: a missing key is the harness's own road (claude: its wrapper
    // says each fate and serves the door; codex)
    ...(row && row.queuedAtEnd === 'not-delivered' ? { queuedAtEnd: 'not-delivered' } : {}),
    // DECLARED, never derived (B-f3d9 U3's follow, 主开发 r10778 «a press's words say what it does on this harness»): what the queue's
    // REMOVE of a peer's frame is on this harness — 'handed-back': its wrapper takes the frame out of the queue and hands its words back
    // to VibeSpace (its `peer_result` ok:false), which may bring them with a later turn, or not at all where the stash drops them; it is
    // NOT deleted. The strip's ✕ on a frame's row says so (src/lib/chat-input.js queueStripHtml, its one reader). Carried only where a
    // row says so: a missing key keeps the strip's «Remove»
    ...(row && row.frameRemove === 'handed-back' ? { frameRemove: 'handed-back' } : {}),
  });
}
// sidecarFacts names which of the conversation's facts its WRAPPER keeps in its sidecar (lane conversation-facts, majordomo
// piece 2 — measured: after a hub restart with no page, 0 of 12 idle chat conversations read known; 主开发's ruling, road A:
// the facts are kept where they are born). { background, timers, lastRecordAt }: the last background set (or the empty set
// from the CLI's start), the one-way CLI-timer mark, the last record's time — written with the sidecar writes the wrapper
// already makes (src/conversation-facts.js factsStep). conversations.list reads THIS row, never a harness id: a row that
// keeps none says «unknown» with its reason, and the idle age then comes from the conversation's output file's own time.
const NO_SIDECAR_FACTS = Object.freeze({ background: false, timers: false, lastRecordAt: false });
const BACKEND_CAPS = {
  claude: {
    // RESUME CONTINUES (the manager design's piece 4, 主开发 2026-11-17): may a resume with NOTHING sent start a turn by itself?
    // 'goal' = it continues an active goal; 'nothing' = read to start nothing. the CLI's native /goal continues only from its Stop hook after a turn ENDS (data/bin/chat-wrapper.js:1047–1050, 1379–1383) — READ, not measured
    resumeContinues: 'nothing',
    pool: true,
    hotSwitch: 'verified',
    // THE MEASUREMENT BEHIND 'verified' (lane-hot-switch, 2026-09-30): fake
    // credentials + a loopback mock that recorded the Authorization header of
    // every request + strace, in a loopback-only network namespace.
    hotSwitchEvidence: Object.freeze({
      cli: '2.1.281', measuredAt: '2026-09-30',
      record: 'scripts/fixtures/claude-cred-read-2.1.281.json',
      script: 'scripts/measure-claude-cred-read.mjs',
      gate: 'scripts/test-claude-hot-switch.mjs',
      mechanism: 'every turn the CLI statx()es $CLAUDE_SECURESTORAGE_CONFIG_DIR/.credentials.json THROUGH the per-session link and re-reads it when mtimeMs differs from the last it saw — the next request carries the member the link names',
      blindSpot: 'a replacement whose mtime EQUALS the previous one is not seen: repointPoolSymlink bumps the target creds mtime, and that bump is load-bearing',
      // INSIDE A TURN TOO (lane readings-attribution-2, P0, 2026-11-15): the same harness on the real binary, rung loopback-real
      midTurn: Object.freeze({
        cli: '2.1.322', alsoMeasured: ['2.1.321'], measuredAt: '2026-11-15',
        record: 'scripts/fixtures/claude-cred-read-midturn-2.1.322.json',
        mechanism: 'a re-point reaches a RUNNING CLI on its NEXT REQUEST, inside a turn as well as between turns: the request in flight at the move carries the old member, every later one the new (65 ms or 70 s after the move)',
      }),
    }),
    planC: true,          // per-session pool links (model-family projection)
    sealedOrders: true,   // device-side offline fallback switch
    resetCredit: false,   // NEVER (§ban-safety): the CLI's own limit reset is the hidden interactive `/limit-reset`,
                          // a raw vendor POST with no control verb — kb-design-lessons §9 (2026-09-22)
    quotaProbe: 'cli-usage',      // `claude -p /usage` auto-cli rung
    scopedCapsOnDemand: true,     // a not-read model-scoped weekly cap (e.g. Fable) only the ⟳ read can answer — essay at scopedCapsOnDemand below
    fork: true,                   // --fork-session (+ --resume-session-at for a mid-conversation fork)
    forkAtMessage: true,          // --resume-session-at <uuid> --fork-session (the per-message boundary the CLI accepts)
    checkpoints: CLAUDE_CHECKPOINTS, // B-437e: rewind in place — control_request rewind_conversation (essay at NO_CHECKPOINTS)
    review: false,                // no review verb on the stream-json control protocol
    renameWriteback: false,       // the JSONL transcript has no title to write back
    titleRecord: 'session_title_changed', // 2.1.288: the CLI names the session itself (session-brain noteSessionTitle → cliTitle)
    streamProtocol: 'stream-json',
    // THE MODEL FACTS (lane fable-52-cli-321 r5–r15): this harness's server states the chat's model facts — the ask, the served
    // model and the CLI's report, numbered from one counter (src/server/model-ask.js) — so the attach status carries them
    // (`modelFacts: true`) and the model-facts op is broadcast. A harness that does not (false) keeps the model its LIVE init
    // names; a drawn record never sets it. DECLARED here, never inferred from a key being present.
    modelFacts: true,
    peerDelivery: 'cli-inbox',
    // THE WRAPPER OWNS THE MID-TURN QUEUE (2.369.354, lane claude-wrapper-queue — the owner, 2026-10-25): a frame sent
    // while a turn runs is held by data/bin/chat-wrapper.js (never written to the CLI's stdin), published as
    // queue_changed and dropped on Stop with ONE queue_dropped (the words go back into the composer). Until .353 this
    // row was an honest EMPTY table — the CLI queued stdin itself and reported nothing — and MEASURED on 2.1.308 that
    // queue RAN a frame right after `control_request interrupt` (+27 ms): VibeSpace holds what it must be able to drop.
    // remove / reorder / edit are splices on the wrapper's array; NO run-now / run-all (a held frame goes the moment the
    // turn ends). STEER since 2.369.361 (lane claude-steer-inject — the owner, 2026-10-27, ruling «A»): MEASURED on
    // 2.1.308 the CLI takes a frame written to it mid-turn INTO the turn at the next tool result, so the wrapper HANDS a
    // frame over — and `enterDoor: 'steer'` makes that plain Enter's door (the CLI's own default); Alt+Enter holds it.
    // The ws layer still asks the RUNNING wrapper's advert: a .354 wrapper serves no steer (it holds every frame, and the
    // composer then says «Enter queues» alone); one spawned before .354 serves nothing.
    inputModes: { queue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit'], enterDoor: 'steer' },
    // system/session_state_changed (env-gated at spawn) — VERIFIED on our
    // stdout in the wrapper's spawn shape (running → idle around a real turn).
    // inProgressTools is false because the record it would need is swallowed by
    // a host callback and never reaches us (see the row's essay above).
    turnState: 'authoritative',
    inProgressTools: false,
    // lane worker-dispatch (2026-10-02): the stream SAYS when a compaction ends — every exit of the 'compacting'
    // claim goes through the stdout consumer's one writer (`endCompaction`), which notifies src/server/compaction-watch.js.
    // A dispatch compacts a worker first only where this is 'observed' (src/dispatch-model.js `compactObserved`).
    compactEnd: 'observed',
    // --settings outputStyle, read once at spawn (stream-json has no
    // /output-style verb) ⇒ a change needs a restart.
    responseStyle: { live: false, closed: false, values: ['Concise', 'Explanatory', 'Learning', 'Proactive'] },
    // `-w, --worktree [name]` — the only harness of the four that has it
    // (gemini 0.33.2 does NOT: 0 hits in the package, correcting an earlier
    // draft; codex/opencode have no per-session worktree flag).
    worktree: CLAUDE_WORKTREE,
    toolAllowlist: CLAUDE_TOOL_ALLOWLIST, // --allowedTools / --disallowedTools (essay at CLAUDE_TOOL_ALLOWLIST)
    modeReach: CLAUDE_MODE_REACH,
    modeOrder: 'plan < dontAsk < default = manual < acceptEdits < auto < bypassPermissions', // THE ORDER of its permission modes, the one place it is written (read as `spawn.permissionOrder` on the hub, src/harnesses/index.js): plan proposes before it edits (a command that its own check lets through can still change files: row B-11ef) · dontAsk refuses what default asks about · auto lets a check of its own say yes
    modeArgs: { skip: ['--dangerously-skip-permissions'], skipIs: 'bypassPermissions', flags: ['--permission-mode'], valued: true, wins: true, asks: 'default' }, // row B-4492: which arguments of a start name a permission mode (src/mode-args.js)
    // The documented settings hierarchy read straight off disk (managed /
    // user / project / local settings.json + permissions.allow|deny|ask).
    // No session needed and no live verb: the files ARE the answer.
    permissionRules: { source: 'settings-files', session: true, instance: true, liveVerb: false },
    asks: Object.freeze({ by: 'files', without: true, modes: Object.freeze(['default', 'manual', 'acceptEdits', 'plan']) }),   // (src/agent-tool-rules.js ASK_RULE_MODES)
    unanswered: 'goes-on',   // the call is refused with no word of an interrupt (src/adapters/claude-code.js buildPermissionResponse), and the model reads that
    // PLACEHOLDER — src/harnesses/index.js writes the DERIVED row from the
    // descriptor at registration (see deriveAutoResume above).
    // THE PROMPT-CACHE FACT (lane cache-warmth-tiles, 2026-11-02 — replaces the 2026-09-22 belief «5 minutes unless the
    // request model ends in [1m]»): a SUBSCRIPTION session's requests ride a ONE-HOUR prompt-cache TTL, re-timed at
    // every request; an account in usage overage (its turns paid with credits) rides the FIVE-MINUTE one. ONE reader —
    // account-pool-auto `cacheTtlSecFor` — answers the pool's warm-cache hold AND the session list's warmth fields.
    // Every other row says null: unknown ⇒ no hold and no colour (never a guess).
    promptCache: Object.freeze({ subscriptionTtlSec: 3600, creditsTtlSec: 300 }),
    // THE PICTURES THIS HARNESS'S MODEL TAKES (bl-chat-b batch 20 cure — 主开发 2026-11-18 08:44Z: «a limit is a row of the
    // harness, never one vendor's number applied to all»): the Claude API's STATED limits — one picture's base64 ≤ 5 MiB
    // («image exceeds 5 MB maximum: N bytes > 5242880 bytes»), ≤ 8000 px a side, one request ≤ 32 MB. PURE
    // src/image-attach-rule.js judges a picture with THIS row; a harness whose row is null states none and gets no numeric cap
    imageLimits: Object.freeze({ b64PerPicture: 5 * 1024 * 1024, sidePx: 8000, requestB64: 32 * 1000 * 1000 }),
    terminalOnly: false, oauthUsage: true, globalUsageKey: '__global__', // lane dc-harness-tail: the rows' essay is at capsOf
    // DECLARED, never derived (row B-0848): in a terminal, this program can go on with another conversation by itself (a clear, a resume inside it), and what it keeps on
    // disk says which one it runs. src/window-standing.js asks it (standsFor), and the page's words with it. Carried only where a row says so: a missing key = the
    // window keeps the conversation it shows. HOW it says so is a word of its own beside it: `terminalRecord` here, `threadLocks` in Codex's row
    terminalGoesOn: true,
    // …by ONE record a program, `sessions/<its number>.json` in its home, which names the conversation, and the conversation's file beside it can be followed as it grows. What hangs on that record or that file asks this word: the sweep
    // before a start, a terminal's Cards, what its terminal says, the first id after a Restart, and a terminal of a paired machine, whose agent reads that record there (row B-8656)
    terminalRecord: true,
    chatGoesOn: true,   // …and in a chat it says so itself, by a line of its own on its stream (row B-8656: `conversation_reset`; window-reach saysFor). Another program's chat keeps the conversation it shows
    interactiveForm: true,   // row B-1c52: it has a plain form that a wrapper of ours can read and press in (src/interactive-claude.js); a missing key = there is none
    subagents: 'virtual', // lane agy-subagent-cards: a live virtual session per helper (essay at subagentView)
    autoResume: NO_AUTO_RESUME,
    sidecarFacts: Object.freeze({ background: true, timers: true, lastRecordAt: true }), // data/bin/chat-wrapper.js keeps all three (essay at NO_SIDECAR_FACTS)
  },
  codex: {
    // RESUME CONTINUES (the manager design's piece 4, 主开发 2026-11-17): may a resume with NOTHING sent start a turn by itself?
    // 'goal' = it continues an active goal; 'nothing' = read to start nothing. a thread resumed with an ACTIVE goal continues it by itself (data/bin/codex-chat-wrapper.js:1531–1536, «Codex design») — READ, not measured
    resumeContinues: 'goal',
    initialPrompt: 'argv',   // 主开发 r9062 (4): a create's initial prompt rides the CLI's start (its adapter's args) — a reset mark's start bound to it is spent at its bind
    pool: true,
    hotSwitch: 'impossible',
    hotSwitchEvidence: null, // the 2026-08-24 P3 experiment (above) predates the record form; 'impossible' grants nothing
    promptCache: null,    // no stated prompt-cache TTL for this harness (its vendor caches on its own terms) — unknown, never a guess
    imageLimits: null,    // no picture limit stated for this harness here — no numeric cap is applied (never another vendor's number)
    planC: false,
    sealedOrders: false,
    resetCredit: true,    // account/rateLimitResetCredit/consume (stored resets)
    quotaProbe: 'rpc-rate-limits', // account/rateLimits/read on a live app-server
    scopedCapsOnDemand: false,    // its caps ride its pushes (a model-named limit such as Spark among them) — drawn as read, never a placeholder ring
    fork: true,                   // thread/fork (whole-thread fork; the wrapper sends it when CODEX_WEBUI_FORK=1)
    forkTerminal: false,          // 主开发 r13382: its terminal spawn is the vendor's resume of the id — a fork there is refused by name (ws-create)
    forkAtMessage: false,         // thread/fork takes no message boundary — a per-message button here would be a dead control
    checkpoints: CODEX_CHECKPOINTS, // B-437e unit 3: thread/revert, by the turn a message began (essay at NO_CHECKPOINTS)
    review: true,                 // review/start: working tree / base branch / commit / custom, inline or detached
    renameWriteback: true,        // set-thread-name → the thread's own name in codex's store
    titleRecord: null,            // no title record on its stream: what Codex calls a thread stands in its own file of names (src/discovery-facts.js codexTitlesIn)
    streamProtocol: 'codex-events',
    modelFacts: false,          // its server states no model facts: the chip takes the model a LIVE init names (lane fable-52-cli-321 r5)
    peerDelivery: 'rpc-queue',
    // null (lane worker-dispatch): the wrapper runs `/compact` as thread/compact/start, but the codex consumer never
    // retires the 'compacting' claim nor notifies the compaction watch — a dispatch sends the brief without compacting
    compactEnd: null,
    // thread/queue/{add,list,delete,update,reorder,start} + turn/steer — every
    // shape dumped from the 0.153.4 schema and exercised against a live
    // app-server (the removal verb is `delete` with `queuedSubmissionId`;
    // there is NO `thread/queue/remove`).
    // frameRemove (B-f3d9 U3's follow's tiny follow, 主开发 r10865 «a press's words say what it does ON EVERY HARNESS»): its queue's remove of
    // a peer's frame hands the words back — data/bin/codex-chat-wrapper.js handleQueueOp's remove: the 'peer' row (noted WITH its words,
    // :3218) is deleted from the app-server's queue (thread/queue/delete), then `peer_message_result` ok:false carries its words (:2579)
    // → the hub's src/server/stdout/codex-events.js (:260-272) hands them back: noteHandedBack / restoreFrame / stashFor — read, not measured
    inputModes: { queue: true, queueVerbs: ['remove', 'steer', 'steer-all', 'reorder', 'edit', 'run-now', 'run-all'], frameRemove: 'handed-back' },
    // turn/started (+ turn_id) and turn/completed / turn_aborted / task_failed
    // are the app-server's own turn boundaries — already the only thing the
    // codex consumer flips _isStreaming on. No tool-granular set exists.
    turnState: 'authoritative',
    inProgressTools: false,
    // Personality enum + thread/settings/update, both from the 0.153.4 schema
    // dump. LIVE: the running thread takes the new personality for its next
    // turn — no restart, no new conversation.
    responseStyle: { live: true, closed: true, values: ['none', 'friendly', 'pragmatic'] },
    worktree: NO_WORKTREE,
    // app-server `config/read {cwd, includeLayers:true}` → layers + origins.
    // liveVerb: the SESSION scope goes through the session's own wrapper —
    // a fresh child cannot see the `sessionFlags` layer.
    // instance:FALSE (round-2 verifier, 2026-09-07) — the instance scope has no
    // session to ask, so the only way to answer it is a FRESH `codex
    // app-server` child, and that child was measured (strace, empty CODEX_HOME
    // ⇒ logged out) opening 7 INET connects incl. chatgpt.com:443 before it
    // will answer. That is the same class this repo rejects `codex doctor` for.
    // The measurement and the verdict live in src/local-oracles.js as
    // `codex-app-server-config-read` with `blocks:'codex.permissionRules.
    // instance'`; test-vendor-whitelist asserts THIS row and that entry agree,
    // so re-enabling it without re-measuring fails the build.
    permissionRules: { source: 'config-read', session: true, instance: false, liveVerb: true },
    asks: Object.freeze({ by: 'files', without: true, modes: Object.freeze(['default', 'safe-yolo']) }),   // (src/codex-permission-table.js: whose approval is not «never») its config.toml, its rules/*.rules and its hooks (the source above is a running session's; these are read as files)
    unanswered: 'goes-on',   // its question gets an empty list of answers, a form of a server of its tools a «decline» (data/bin/codex-chat-wrapper.js SERVER_REQUEST_SPEC)
    toolAllowlist: CODEX_TOOL_ALLOWLIST, // --sandbox + --ask-for-approval over the permission mode's default
    modeReach: CODEX_MODE_REACH,
    // DECLARED (主开发 r18488): a typed «/clear» is no command in a chat of this program. Its wrapper serves the commands of its own closed list (SLASH_COMMANDS, data/bin/codex-chat-wrapper.js) and hands every other line on as a
    // message, so a turn is paid and nothing is cleared. The page catches the word before it is sent (src/lib/chat-cleared.js _noClearHere). Carried only where the code proves it: a missing key = nothing is said of that program
    chatClear: 'text',
    modeOrder: 'read-only < default < safe-yolo < yolo', // each half of src/codex-permission-table.js goes no looser along it, but for read-only's «never»: nothing is written, so nothing is asked
    modeArgs: { skip: ['--dangerously-bypass-approvals-and-sandbox', '--yolo', '--approve-for-me', '--not-so-yolo', '--full-auto'], skipIs: { '--dangerously-bypass-approvals-and-sandbox': 'yolo', '--yolo': 'yolo' }, flags: ['--sandbox', '-s', '--ask-for-approval', '-a'], halves: { '--sandbox': 'sandbox', '-s': 'sandbox', '--ask-for-approval': 'approval', '-a': 'approval' }, wins: false, none: 'default', asks: 'default', terminal: true },
    terminalOnly: false, oauthUsage: false, globalUsageKey: '__global_codex__',
    subagents: 'threads', // lane agy-subagent-cards: a collab card opens the child's own thread
    autoResume: NO_AUTO_RESUME, // placeholder — the registry derives it
    sidecarFacts: NO_SIDECAR_FACTS, // its wrapper keeps none of them yet (essay at NO_SIDECAR_FACTS)
    // row B-1c52: in a terminal it tells of itself whether it works, waits or rests, in the output (src/terminal-word.js), and this is the name it says beside it (measured of 0.177.3). Carried only where
    // a row says so: a missing key = no word of a terminal's output counts for it
    terminalWord: 'codex',
    // DECLARED (row B-9a0f): in a terminal, it keeps one lock file for each conversation it has open, `thread-writer-locks/<id>.lock` in its home, taken anew at each beginning and each bringing back, so the newest
    // one is the conversation in front (discovery-facts frontOf; measured of 0.177.3). It lets none of them go before it ends. Carried only where a row says so: a missing key = nothing says that nobody has spoken there yet
    threadLocks: true,
    terminalGoesOn: true,   // …so a terminal is followed as one of Claude is (row B-0848), by those locks (src/server/codex-here.js); one of a paired machine by its agent, once that one knows the question (window-reach byLocks)
  },
  shell: {
    // RESUME CONTINUES (the manager design's piece 4, 主开发 2026-11-17): may a resume with NOTHING sent start a turn by itself?
    // 'goal' = it continues an active goal; 'nothing' = read to start nothing. a login shell: no agent, no turn
    resumeContinues: 'nothing',
    pool: false, hotSwitch: 'unverified', hotSwitchEvidence: null, promptCache: null, imageLimits: null, planC: false, sealedOrders: false, resetCredit: false, quotaProbe: null, scopedCapsOnDemand: false, fork: false,
    forkAtMessage: false, review: false, renameWriteback: false, titleRecord: null,
    checkpoints: NO_CHECKPOINTS, // terminal-only: no conversation to rewind
    streamProtocol: null, // terminal-only: no chat parse pipeline
    modelFacts: false,          // its server states no model facts: the chip takes the model a LIVE init names (lane fable-52-cli-321 r5)
    peerDelivery: 'stash-only',
    compactEnd: null,      // terminal-only: no compaction to observe
    inputModes: { queue: false, queueVerbs: [] },
    turnState: null, inProgressTools: false, // terminal-only: there is no turn
    responseStyle: { live: false, closed: true, values: [] }, // terminal-only: no agent to style
    worktree: NO_WORKTREE,
    permissionRules: { source: null, session: false, instance: false, liveVerb: false }, // no agent ⇒ no rules
    asks: null,
    toolAllowlist: null, // no agent ⇒ no tools to switch
    modeReach: null, // …and no permission mode
    modeOrder: null, modeArgs: null,
    terminalOnly: true, oauthUsage: false, globalUsageKey: null, // no agent: no chat, no window reach, no browser pin, no name prompt
    subagents: 'none', // lane agy-subagent-cards: no agent, no subagent
    autoResume: NO_AUTO_RESUME, // placeholder — the registry derives it (shell has neither half)
    sidecarFacts: NO_SIDECAR_FACTS, // its wrapper keeps none of them yet (essay at NO_SIDECAR_FACTS)
  },
  // ACP v1 harnesses (S8, design-harness-plugins §2.3): the agent holds its
  // own login/provider config — no pool, no quota probe, no credential
  // switching; 'acp-events' is the wrapper journal (data/bin/acp-wrapper.js);
  // fork/list/load are read from the agent's initialize reply at spawn, never
  // declared here. peerDelivery stays stash-only until a live lane is proven.
  // ACP v1 has no review verb and no rename-back, and per-message fork is a
  // claude flag — so review/renameWriteback/forkAtMessage stay false until a
  // PROBE proves otherwise (setVerifiedCap is how `fork` flips), never guessed.
  opencode: {
    // RESUME CONTINUES (the manager design's piece 4, 主开发 2026-11-17): may a resume with NOTHING sent start a turn by itself?
    // 'goal' = it continues an active goal; 'nothing' = read to start nothing. its wrapper (acp-wrapper.js) has no goal and no continue on resume — READ, not measured
    resumeContinues: 'nothing',
    pool: false, hotSwitch: 'unverified', hotSwitchEvidence: null, promptCache: null, imageLimits: null, planC: false, sealedOrders: false, resetCredit: false, quotaProbe: null, scopedCapsOnDemand: false, fork: false, forkAtMessage: false, review: false, renameWriteback: false, titleRecord: null,
    checkpoints: NO_CHECKPOINTS, // its revert puts the FILES back with the messages — no conversation-only rewind (essay at NO_CHECKPOINTS)
    streamProtocol: 'acp-events',
    forkBy: 'store',              // 主开发 r13426 / r13429: its fork is the STORE's mint (the serve's fork endpoint, src/harnesses/opencode.js forkSession), made only where the store is — a conversation on THIS machine (forkMinterOf)
    modelFacts: false,          // its server states no model facts: the chip takes the model a LIVE init names (lane fable-52-cli-321 r5)
    peerDelivery: 'stash-only',
    compactEnd: null,      // ACP v1 has no compaction verb we send or observe
    frameFile: true,
    contextAsk: 'wrapper',   // r10175 (4): its WRAPPER asks the hub for a turn's context (fetchContextPrefix) — a hook harness's hook does it on every turn
    initialPrompt: 'argv',   // 主开发 r9062 (4): a create's initial prompt rides the CLI's start (its adapter's args) — a reset mark's start bound to it is spent at its bind
    // ACP v1 has no queue verb, so the WRAPPER owns the queue (promptQueue) —
    // a plain local array, which makes remove/reorder/edit cheap array ops it
    // really serves. It cannot inject into a running prompt (session/prompt is
    // one-at-a-time; there is no steer in the protocol), and run-now/run-all
    // are declared FALSE for a structural reason, not laziness: that queue only
    // ever has entries WHILE a prompt is running (an idle wrapper dispatches
    // immediately), so "run it now" could only ever answer 'busy'.
    inputModes: { queue: true, queueVerbs: ['remove', 'reorder', 'edit'] },
    // ACP v1's prompt_end carries a stop reason — the agent's own statement
    // that the prompt is over (acp-events already drives the flag from it).
    turnState: 'authoritative',
    inProgressTools: false,
    // ACP v1 has no response-style/persona verb; the agent's own config owns it.
    responseStyle: { live: false, closed: true, values: [] },
    // OpenCode sandboxes into a worktree by its OWN policy; there is no
    // per-session flag we can pass, so the row is honestly false.
    worktree: NO_WORKTREE,
    // The rules come from the SERVE's v1 `GET /config` (measured 1.18.29:
    // zero instance boot; the v2 `/api/permission/saved` boots one — threads
    // 15→37, inotify fds 0→2, RSS 316→482 MB — so it is never called).
    // session:false — the serve resolves ONE config and reports no origin
    // per key; claiming a session scope would promise a per-project answer
    // OpenCode does not give. liveVerb:false — the wrapper is not the source
    // (it answers 'unsupported-by-protocol'; the serve is).
    permissionRules: { source: 'serve-config', session: false, instance: true, liveVerb: false },
    asks: Object.freeze({ by: 'own', modes: null }),   // its base policy allows every action, in each of its modes
    unanswered: 'stops',   // its turn ends there, as at a Stop, whichever «no» its form gets (read in its source at 2.7.0, 1 January 2027: session/runner/step.ts, `interactions`)
    toolAllowlist: null, // the serve holds one config for every session — no per-session tool flag
    modeReach: OPENCODE_MODE_REACH,
    modeOrder: 'plan < build', // of its agent modes: «plan» reads and proposes, «build» makes changes; a mode of the person's own config is in no order
    modeArgs: null, // …and no argument of its start names a mode
    terminalOnly: false, oauthUsage: false, globalUsageKey: null,
    subagents: 'none', // lane agy-subagent-cards: opencode's ACP stream shows no subagent's own steps — its row says so
    autoResume: NO_AUTO_RESUME, // placeholder — the registry derives it
    sidecarFacts: NO_SIDECAR_FACTS, // its wrapper keeps none of them yet (essay at NO_SIDECAR_FACTS)
  },
  // Antigravity CLI (`agy`, lane antigravity-harness): NOT an ACP agent, but its chat wrapper
  // (data/bin/agy-wrapper.js) journals the SAME 'acp-events' records, so the protocol rows are
  // opencode's for the same reasons: the wrapper owns the queue (agy runs one turn per stdin line and
  // takes no input mid-turn — so its 'steer', lane agy-harness-fixes, STOPS the running turn (a restart on
  // the same conversation, what it did stays) and runs the steered message first; 'steer-all' / run-now /
  // run-all stay false), a turn ends on agy's own `result` event (authoritative), no persona verb, no
  // per-session worktree flag. No quota probe (the `-p /usage` reading is a person's press, the wall's and the after-turn read).
  // ITS POOL (B-4373 unit C, 主开发 r7362 — the flip, alone): `pool: true` makes it MEMBER-BOUND by derivation (pool AND
  // accountBound, deriveMemberBound below): a new conversation starts on one of the pool's accounts and stays there; the pool
  // has no link, so hotSwitch 'unverified' (cold) is never asked of it.
  // peerDelivery 'rpc-queue' (lane agy-peer-wake, 2026-10-24 — the owner's `vibespace-msg send … --wake` to a live
  // Antigravity conversation said «woke 0 agents · 1 wake refused»): the wrapper always SERVED the 'peer-message' frame
  // (idle ⇒ a turn, busy ⇒ its queue); the row said stash-only and the advert said peerMessage:false. Proven by the frame
  // round-trip (scripts/test-peer-delivery.mjs: the ladder → the REAL wrapper → the fake agy → `peer_result` → the
  // settle), never declared by hand. steerJoinsTurn:false — its steer is a stop + a new turn, so a notification for a
  // busy agy takes the 'queue' lane (its own billed turn after this one, charged when written), never 'steer' (free).
  antigravity: {
    // RESUME CONTINUES (the manager design's piece 4, 主开发 2026-11-17): may a resume with NOTHING sent start a turn by itself?
    // 'goal' = it continues an active goal; 'nothing' = read to start nothing. agy-wrapper.js has no goal and no continue on resume — READ, not measured
    resumeContinues: 'nothing',
    pool: true, hotSwitch: 'unverified', hotSwitchEvidence: null, promptCache: null, imageLimits: null, planC: false, sealedOrders: false, resetCredit: false, quotaProbe: null, scopedCapsOnDemand: false, fork: false, forkAtMessage: false, review: false, renameWriteback: false, titleRecord: null,
    checkpoints: NO_CHECKPOINTS, // no programmatic rewind door (essay at NO_CHECKPOINTS)
    streamProtocol: 'acp-events',
    modelFacts: false,          // its server states no model facts: the chip takes the model a LIVE init names (lane fable-52-cli-321 r5)
    peerDelivery: 'rpc-queue',
    compactEnd: null,
    frameFile: true,
    contextAsk: 'wrapper',   // r10175 (4): its WRAPPER asks the hub for a turn's context (fetchContextPrefix) — a hook harness's hook does it on every turn
    initialPrompt: 'argv',   // 主开发 r9062 (4): a create's initial prompt rides the CLI's start (its adapter's args) — a reset mark's start bound to it is spent at its bind
    // queuedAtEnd (B-f3d9 U2b, 主开发 r10243 (1)): agy-wrapper holds the mid-turn queue in its own memory, writes no record of it when it is
    // killed outright (SIGKILL, OOM: its side file still says the person's words, `left`, and the hub puts them back into the box, B-b79a) and
    // advertises no undelivered acts (its caps: no `undeliveredActs`)
    // frameRemove (B-f3d9 U3's follow, 主开发 r10778): its queue's remove of a peer's frame hands the words back (data/bin/agy-wrapper.js
    // handleQueueOp: `leave(dropped, 'removed')` then `peerBack` → the hub's noteHandedBack / restoreFrame / stashFor) — read, not measured
    inputModes: { queue: true, queueVerbs: ['remove', 'steer', 'reorder', 'edit'], steerJoinsTurn: false, queuedAtEnd: 'not-delivered', frameRemove: 'handed-back' },
    turnState: 'authoritative',
    inProgressTools: false,
    responseStyle: { live: false, closed: true, values: [] },
    worktree: NO_WORKTREE,
    permissionRules: { source: null, session: false, instance: false, liveVerb: false },
    asks: Object.freeze({ by: 'skips', modes: Object.freeze(['default', 'accept-edits', 'plan', 'auto']) }),   // «There is no interactive prompt in headless mode», a step that would ask is «soft-denied» (antigravity.google/docs/cli/headless, read 28 December 2026)
    unanswered: 'goes-on',   // the model reads that it was closed without an answer, and goes on with what does not hang on it (src/agy-ask.js `closed`)
    toolAllowlist: null, // agy has no per-session tool flag
    modeReach: AGY_MODE_REACH,
    chatClear: 'text',   // as codex's row: «/clear» is not in its closed list (AGY_SLASH_COMMANDS, src/harnesses/antigravity-slash.js), so its wrapper hands the word on as a message
    // THE ORDER of its permission modes (row B-4492, 主开发 r16957 (4)), each step by what the program's own pages say (antigravity.google/docs/cli/modes and /docs/permissions, read 24 December 2026):
    //   plan < default          plan reads and writes an outline, it edits no file; default makes an edit or runs a command once a person said yes
    //   default < accept-edits  an edit inside the workspace is made with nobody asked; a command is asked about in both
    //   accept-edits < auto     a command runs with nobody asked too: in its sandbox, or outside it where the program itself judged it safe; the edits are the same
    //   auto < bypassPermissions   nothing is judged and nothing is asked («always proceed» overrides auto there)
    // `default` is a word of its arguments alone: VibeSpace names none for it. A start that names no mode goes by the program's own setting, which is not known before that start names it: it stands in no order.
    modeOrder: 'plan < default < accept-edits < auto < bypassPermissions',
    modeArgs: { skip: ['--dangerously-skip-permissions'], skipIs: 'bypassPermissions', flags: ['--mode'], wins: false }, // which of two its program goes by, its papers do not say
    terminalOnly: false, oauthUsage: false, globalUsageKey: null,
    subagents: 'cards', // lane agy-subagent-cards: the wrapper reads agy's store — a card per sub + its timeline
    accountBound: true, // B-a5a4 follow-up: a conversation lives in ITS account root's store (the descriptor's store.accountBound — the page reads it here)
    autoResume: NO_AUTO_RESUME, // placeholder — the registry derives it
    sidecarFacts: NO_SIDECAR_FACTS, // its wrapper keeps none of them yet (essay at NO_SIDECAR_FACTS)
  },
};

// The verb tables above are DECLARATIONS; the booleans every existing consumer
// reads are computed from them exactly once, here, so no call site can see a
// row whose `steer` disagrees with its `queueVerbs`.
/** «MEMBER-BOUND» (B-4373, the coordinator's memo law (1), r6755/r6758): a POOL of a harness whose conversation lives in ONE account's
 *  own store (`accountBound` — the descriptor's store.accountBound, bound by test-dead-socket-keeps-chat-meta §10). Such a pool has NO
 *  link and NO default member: a conversation started on it is bound to a REAL account (the pick) and carries the pool as a mark.
 *  PURE, DERIVED once here for every row (the hub and the page load this one module, so both tiers read the same answer) — never
 *  hand-set on a literal; test-harness-contract re-derives it both ways. */
function deriveMemberBound(row) { return !!(row && row.pool === true && row.accountBound === true); }
for (const row of Object.values(BACKEND_CAPS)) { row.inputModes = deriveInputModes(row.inputModes); row.memberBound = deriveMemberBound(row); }

const NO_CAPS = Object.freeze({ memberBound: false, resumeContinues: 'unread', sidecarFacts: NO_SIDECAR_FACTS, modelFacts: false, terminalOnly: false, oauthUsage: false, globalUsageKey: null, subagents: 'none', pool: false, hotSwitch: 'unverified', hotSwitchEvidence: null, promptCache: null, imageLimits: null, planC: false, sealedOrders: false, resetCredit: false, quotaProbe: null, scopedCapsOnDemand: false, fork: false, forkAtMessage: false, checkpoints: NO_CHECKPOINTS, review: false, renameWriteback: false, titleRecord: null, streamProtocol: null, worktree: NO_WORKTREE, peerDelivery: 'stash-only', compactEnd: null, inputModes: deriveInputModes({ queue: false, queueVerbs: [] }), turnState: null, inProgressTools: false, asks: null, permissionRules: Object.freeze({ source: null, session: false, instance: false, liveVerb: false }), responseStyle: Object.freeze({ live: false, closed: true, values: Object.freeze([]) }), autoResume: NO_AUTO_RESUME, toolAllowlist: null, modeReach: null, modeOrder: null, modeArgs: null });

// A CONTRIBUTED harness's row (src/harnesses/index.js register(), lane
// dc-ws-create): the shipped table above stays the built-in truth; a register()ed
// descriptor that declares `caps` is answered from here — over NO_CAPS, so a
// partial row still reads every key — and every capsOf gate (the spawn's pool
// gate included) sees what that harness DECLARED instead of the all-false row.
const CONTRIBUTED_CAPS = new Map();
function contributeCaps(id, row) {
  if (!row) { CONTRIBUTED_CAPS.delete(id); return null; }
  const merged = { ...NO_CAPS, ...row };
  merged.inputModes = deriveInputModes(row.inputModes || NO_CAPS.inputModes);
  merged.memberBound = deriveMemberBound(merged);   // B-4373: derived for a contributed row too — whatever it declared
  // B-437e: a contributed harness's rewind row stays OFF — the page has no road for it yet (no answer reader, no words);
  // checkpointsRowOf is the shape a row must have when one is opened for it
  merged.checkpoints = NO_CHECKPOINTS;
  CONTRIBUTED_CAPS.set(id, merged);
  return merged;
}

/** THE ONE RULE (batch 20's cure 2, 主开发 10:30Z): a conversation record that names NO harness is claude's — as the release reads it
 *  everywhere (capsOf below, the hub's sessionStatusKey, the page's rows). `harnessOfRecord(rec)` = its harness. */
const LEGACY_HARNESS = 'claude';
const harnessOfRecord = (rec) => (rec && typeof rec.backend === 'string' && rec.backend) || LEGACY_HARNESS;
function capsOf(backend) {
  const id = backend || LEGACY_HARNESS;
  return BACKEND_CAPS[id] || CONTRIBUTED_CAPS.get(id) || NO_CAPS;
}
/** the pictures a harness's model takes — its row's {b64PerPicture, sidePx, requestB64}, or null (it states none: no numeric
 *  cap). No harness named is null too: a picture is never refused by a number nobody stated for it. */
const imageLimitsOf = (backend) => (backend ? capsOf(backend).imageLimits || null : null);

// THREE DECLARED ROWS the long tail used to spell as an id (lane dc-harness-tail, 2026-10-05):
//   terminalOnly    the harness has NO agent (a plain login shell): no chat, no window reach, no browser pin, no
//                   session-name prompt. = the descriptor's `kind: 'terminal'` (test-harness-contract ties the two;
//                   a register()ed descriptor gets it derived from its kind).
//   oauthUsage      a SUBSCRIPTION account's OAuth token answers the vendor's per-account usage poll
//                   (accounts.usageToken): the readings roster, the same-login email dedupe, the account-dir email
//                   and the pool-member delete heal read it. Tied to the descriptor's ui.billing.usage === 'accounts'.
//   globalUsageKey  the usage ledger's key for this harness's MACHINE login (no named account) — the descriptor's
//                   ui.billing.globalUsageKey (a harness without one books under '__global__').
// THE ON-DEMAND SCOPED-CAPS ROW (lane usage-two-rings r4, renamed r5, its reason restated r6, 2026-11-05): is the ⟳
// on-demand read the only road that can ANSWER this harness's not-read model-scoped weekly cap — claude's per-model weekly
// limit (e.g. Fable; the owner: «除了 fable，没有模型 specific 的用量限制的»)? Its passive feed does write that cap when it
// carries it (rate-limit-capture's scoped lane; the 2.1.274 statusline's `rate_limits.model_scoped[]`), but nothing
// passive can be asked: a reading that names none is NOT READ, and only ⟳ can answer it. So the Agents roster's shared
// usage renderer (agent-meta `scopedCapsReadOnDemand`) runs the cap ring for it — its words, and an empty
// «no data yet — press ⟳» ring beside the weekly window of a reading without a session window. That ring is ALL this row
// gates (r5): the caps a reading CARRIES are drawn for every harness as before — a Codex account's model-named limit (Spark:
// codex-quota scope 'model', pushed beside the plan's own) keeps its donut, its pill bucket and its «spent» countdown, and
// a Codex push that names only its week (no window of 8 h or less) is its weekly window alone. r4 named this row
// `modelScopedCap` and skipped every cap where it was false — Spark vanished from the Codex roster. Gated on the row, never
// the name; a register()ed harness gets false (NO_CAPS) until its row says otherwise.
// THE SUBAGENT ROW (lane agy-subagent-cards, 2026-10-21 — the owner, in an Antigravity conversation: «子代理细节不在你设计的
// harness框架里吗？»): what a harness can SHOW of the subagents its agent starts = the descriptor's ui.subagents, one of
//   'virtual'  a live virtual session per subagent, streamed from its own transcript (claude: the sidechain)
//   'threads'  a card that opens the subagent's own conversation (codex: its child thread)
//   'cards'    a card per subagent built from the agent's store (antigravity: the wrapper reads agy's store — role, task,
//              state, elapsed time, answer) that opens the sub's timeline as the virtual session sub-<id>
//   'none'     nothing beyond the tool row — and the row SAYS so (opencode; a shell has no agent)
// Gated on the row, never the name: test-harness-contract re-derives it from every descriptor; a register()ed harness
// gets it from its ui row ('none' when it declares none).
const SUBAGENT_VIEWS = Object.freeze(['virtual', 'threads', 'cards', 'none']);
function subagentView(backend) { const v = capsOf(backend).subagents; return SUBAGENT_VIEWS.includes(v) ? v : 'none'; }
function globalUsageKeyOf(backend) { return capsOf(backend).globalUsageKey || '__global__'; }
/** A HARNESS's OWN LOGIN ON ANOTHER MACHINE is another account than its login here, so its usage key names the machine (主开发 r19558 / r19564): Claude's is `host-<id>`, as ever; any other harness's
 *  `host-<id>.<harness>` (`host-h1.codex`), a file of its own beside it, for `host-<id>.json` holds that machine's Claude login and nothing else. No machine's id holds a dot. → the key there; `key` itself
 *  where it is no machine's own login, or here */
function usageKeyOnHost(hostId, key) {
  if (!hostId) return key;
  const own = /^__global(?:_([a-z][a-z0-9-]*))?__$/.exec(String(key || ''));
  return own ? 'host-' + hostId + (own[1] ? '.' + own[1] : '') : key;
}
/** …and back: `host-<id>.<harness>` → { hostId, harness }; null for every other key, Claude's `host-<id>` among them */
function hostLoginOf(key) { const m = /^host-([\w-]+)\.([a-z][a-z0-9-]*)$/.exec(String(key || '')); return m ? { hostId: m[1], harness: m[2] } : null; }
/** WHOSE ROW OF THE USAGE LEDGER an event (or a cell) is, the one accessor of the `account` dimension: the account it ran on; without one, that program's own sign-in — of this computer its global key. A paired
 *  machine's own sign-in is booked under the machine's id with atype 'host', and two programs there are two sign-ins (row B-6631): Claude Code's is the id, as ever, that of a program with a sign-in key of its own in
 *  the table (`globalUsageKey`: Codex) `<id>.<program>` (`host-3f.codex`; no machine's id holds a dot). A program without one (OpenCode) stands under Claude Code's, here and there, as it always has. It is told from the row's own `be`, so rows from before it are told apart as well and nothing is written anew */
function ledgerKeyOf(ev) {
  if (!ev.acct) return globalUsageKeyOf(ev.be);
  return ev.atype === 'host' && globalUsageKeyOf(ev.be) !== '__global__' ? `${ev.acct}.${ev.be}` : ev.acct;
}
function oauthUsageAccount(a) { return !!a && a.type === 'subscription' && capsOf(a.backend).oauthUsage === true; }

// WHICH LANE A **VIBESPACE NOTIFICATION** TAKES WHEN THE RECEIVER IS BUSY
// (owner decision 2026-09-07, after a codex session accumulated 20
// "[VibeSpace Background Work] … done" items as 20 SEPARATE queued
// submissions = 20 billed turns after the one it was running):
//   'steer'     — inject it into the RUNNING turn (codex `turn/steer`).
//                 TUI parity, and it is the reason this is safe: a steer
//                 carries ONLY its own items (codex-rs
//                 app-server/src/request_processors/turn_processor.rs:1023-1039
//                 maps `params.input` into ONE TurnInput::UserInput and
//                 submits it with TurnInputMode::Steer), and core drains
//                 every pending steer WHOLESALE before each model request
//                 (core/src/session/turn.rs:312-323 → session/input_queue.rs
//                 get_pending_input, `pending_input.items.split_off(0)`), so
//                 consecutive notifications merge by themselves. The QUEUE is
//                 never read and never written by a steer.
//   'queue'     — held and run as its OWN turn after this one (a harness with
//                 a queue but no steer verb — ACP v1 has no such method).
//   'cli-inbox' — the CLI owns the decision (claude's inbox queues a mid-turn
//                 delivery itself and opens a billed turn when idle).
//   'stash'     — no live lane at all; injected at the next turn.
// DERIVED, never declared: a harness that serves the 'steer' verb on the
// 'rpc-queue' lane steers its notifications — the same law that makes
// inputModes.steer a VIEW of queueVerbs, so there is no second place to edit
// and no backend-id branch anywhere downstream. The ONE declared exception is
// a fact about the verb itself: a row whose steer does not JOIN the running
// turn (`inputModes.steerJoinsTurn === false` — agy's stops it and runs the
// message as a new billed turn, lane agy-peer-wake) answers 'queue', so no
// surface (the ladder's prediction, the hand-over's cost, Session Properties)
// ever calls that turn free. HUMAN peer messages (frame
// kind 'peer') deliberately do NOT take this lane: a person's message is its
// own turn, and stealing it into someone else's running turn would change what
// the agent was asked to do mid-answer.
function notificationDelivery(caps) {
  const c = caps || NO_CAPS;
  const modes = c.inputModes || NO_CAPS.inputModes;
  if (c.peerDelivery === 'rpc-queue') return modes.steer && modes.steerJoinsTurn !== false ? 'steer' : 'queue';
  if (c.peerDelivery === 'cli-inbox') return 'cli-inbox';
  return 'stash';
}

// RUNTIME-VERIFIED verdicts (S9, B-03f2): a capability that only a running
// probe can prove — opencode `fork` = the serve instance's OpenAPI carries
// POST /session/{sessionID}/fork — is written here by the prober with its
// evidence; a declared row is never guessed true at spawn time. PURE: no I/O,
// the caller (ORCH) brings the evidence. Unknown backend/key = a no-op that
// returns false; the row object is mutated IN PLACE so descriptor.caps
// (the same object, test-harness-contract pins the identity) sees it.
function setVerifiedCap(backend, key, value) {
  const row = BACKEND_CAPS[backend];
  if (!row || typeof key !== 'string' || !(key in row)) return false;
  // the SWITCHING verdict is a measurement with a record (hotSwitchEvidence),
  // never something a runtime prober flips (lane-hot-switch)
  if (key === 'hotSwitch' || key === 'hotSwitchEvidence') return false;
  // the rewind door is declared WITH its road (B-437e), never flipped by a prober
  if (key === 'checkpoints') return false;
  row[key] = value;
  return true;
}


// ── worktree: the PURE spawn rules (owner ruling 9) ─────────────────────────
// FOUR questions, answered here so no surface has to know the CLI's semantics
// (the last two joined in round 2, after the verifier found the fork branch had
// no producer and the untick could not be expressed):
//
//   worktreeRefusal — CAN this spawn honour the request at all? The CLI exits
//     1 outside a git repo BEFORE the session exists, so a refusal here is the
//     difference between "a reason" and "the window died instantly".
//     `isGitRepo` is a TRI-STATE: true / false / null = the probe could not
//     answer (unreachable host, timeout). null is NOT false — refusing a real
//     repo because a probe timed out would be worse than letting the CLI
//     speak for itself, so it passes with `unverified` recorded.
//     `hasWorktreeHook` is the SECOND half of the CLI's own condition (see the
//     caps row: `!pX() && !rh()`), tri-state for the same reason. It can only
//     ever RESCUE a spawn, never cause a refusal — a definite hook makes a
//     definite non-repo legal, because that is precisely the configuration the
//     CLI's error text tells the user to create. The asymmetry is deliberate
//     and it is the conservative direction on BOTH sides: an unknown hook
//     (unreadable settings) still refuses a KNOWN non-repo, because there the
//     alternative is the instantly-dead window this preflight exists to
//     prevent — and the refusal message names the hook so a mis-detected hook
//     user is told exactly which configuration we failed to see, rather than
//     being left with "not a git repository" and no way forward.
//
//   worktreeSpawnArgs — does THIS spawn pass the flag? Not "did the user tick
//     the box": the CLI RECORDS the worktree on the session and RE-ENTERS it
//     by itself on --resume (2.1.257 decompiled: the resume path calls
//     y6(host, se.worktreeSession) and reports 'worktree-gone' / "cannot
//     resume into worktree …" when that fails), while --fork-session
//     explicitly STRIPS the binding (Une(se, {stripWorktreeSession:true})).
//     So:  new  + want ⇒ pass          (create the worktree)
//          fork + want ⇒ pass          (the fork inherits nothing)
//          resume      ⇒ NEVER pass    (a second --worktree = a SECOND
//                                       worktree; the CLI re-enters its own)
//     A resume of a session whose worktree was deleted continues in the plain
//     cwd and says so — the CLI's own notice, which we do not second-guess.
//
//   worktreePick — WHICH answer a surface must give to "would the NEXT run of
//     this conversation be isolated?". Two facts feed it and they are not the
//     same thing (round-2 verifier, MAJOR: the fork path read NEITHER, so the
//     `fork ⇒ pass` branch above had no producer in production at all — a
//     fork of an isolated conversation quietly ran in the user's real working
//     tree while Session Properties promised otherwise):
//       saved — the per-session PICK (`cfg.worktree`), TRI-STATE:
//               true      = the user asked for it (New Session tick, or the
//                           Session Properties checkbox),
//               false     = the user explicitly said NO — and nothing may
//                           resurrect that, least of all a live run that
//                           happens to be isolated (this used to be a
//                           truthy-only stored key, so unticking the box while
//                           the run WAS isolated re-checked itself on the next
//                           render: an accept-and-ignore control, 2.361.4),
//               undefined = no pick on record, which is the NORMAL state right
//                           after a New Session tick (the conversation has no
//                           id yet when the box is ticked).
//       live  — what the RUN we are looking at turned out to be, i.e. the
//               init-frame arbiter's verdict.
//     An absent pick therefore defers to the live fact, which is exactly what
//     the Session Properties checkbox has always DISPLAYED — so the fork and
//     the checkbox now answer with ONE function instead of two paraphrases.
//
//   worktreeLatchWrite — should the saved pick RECORD what this run turned out
//     to be? ONE-WAY on purpose: only an ABSENT pick is ever written, and only
//     to `true`. The live fact is the CLI's and it can drop on its own (a
//     deleted worktree), so letting it write would silently discard a
//     preference because of a transient; and an explicit `false` is a decision
//     the user made, which a fact never overrules.

function worktreeCaps(backend) {
  return capsOf(backend).worktree || NO_WORKTREE;
}

/** @returns {null | {reason:'unsupported'|'not-a-git-repo', backend:string, hookEscape:string|null}} */
function worktreeRefusal({ backend, want, isGitRepo, hasWorktreeHook }) {
  if (!want) return null;
  const wt = worktreeCaps(backend);
  if (!wt.supported) return { reason: 'unsupported', backend: backend || '', hookEscape: null };
  // The CLI's own gate is `hook OR repo` — mirror BOTH halves, or we refuse
  // spawns the CLI would have accepted (the whole point of `hookEscape`).
  if (wt.requiresGitRepo && isGitRepo === false && hasWorktreeHook !== true) {
    return { reason: 'not-a-git-repo', backend: backend || '', hookEscape: wt.hookEscape || null };
  }
  return null;
}

/** WOULD THE NEXT RUN OF THIS CONVERSATION BE ISOLATED? — see the block above.
 *  @returns {boolean} */
function worktreePick({ saved, live }) {
  if (saved === true) return true;
  if (saved === false) return false;   // an explicit NO is a decision, never overruled by a fact
  return !!live;                       // no pick on record ⇒ this run answers for it
}

/** SHOULD THE SAVED PICK RECORD WHAT THIS RUN TURNED OUT TO BE? — see above.
 *  @returns {true|null} `true` = write the pick ON; null = leave it alone. */
function worktreeLatchWrite({ saved, live }) {
  return (saved === undefined && live === true) ? true : null;
}

/** @returns {{args:string[], pass:boolean, why:'new'|'fork'|'resume-rebinds'|'off'|'unsupported'}} */
function worktreeSpawnArgs({ backend, want, resume, fork }) {
  const wt = worktreeCaps(backend);
  if (!want) return { args: [], pass: false, why: 'off' };
  if (!wt.supported) return { args: [], pass: false, why: 'unsupported' };
  if (resume && !fork) return { args: [], pass: false, why: 'resume-rebinds' };
  // NO name argument on purpose (see the caps row): the CLI mints a unique
  // one, a name of ours would collide and put a user string in argv.
  return { args: [wt.flag], pass: true, why: fork ? 'fork' : 'new' };
}

// ── toolAllowlist: the PURE spawn rule (lane new-session-form) ───────────────
function toolAllowlistCaps(backend) {
  const row = capsOf(backend).toolAllowlist;
  return row && (row.kind === 'tools' || row.kind === 'sandbox') ? row : null;
}
/** THE TOOL PICK A SPAWN CARRIES — the New Session form's 「可用工具」 ticks judged against the harness's own row (above).
 *  `pick` = claude `{allow:[…], deny:[…]}` | codex `{sandbox, approval}`. Anything outside the row's closed vocabulary
 *  is DROPPED and named in `dropped` — never forwarded to argv; so is a ✗ on a `keep` tool (deny beats allow: a ✗ Bash
 *  would block the vibespace-* reporting CLIs' allow rules). The answer is the same on a new spawn and a resume (the
 *  CLI records none of it: a resume re-passes the conversation's pick).
 *  @returns {{kind:'tools'|'sandbox'|null, args:string[], allow:string[], deny:string[], sandbox:string|null,
 *             approval:string|null, dropped:string[], dirty:boolean, pick:object|null}} */
function toolAllowlistArgs({ backend, pick } = {}) {
  const row = toolAllowlistCaps(backend);
  const p = pick && typeof pick === 'object' && !Array.isArray(pick) ? pick : {};
  const out = { kind: row ? row.kind : null, args: [], allow: [], deny: [], sandbox: null, approval: null, dropped: [], dirty: false, pick: null };
  if (!row) { if (Object.keys(p).length) out.dropped.push('unsupported'); return out; }
  if (row.kind === 'tools') {
    const want = (v) => (Array.isArray(v) ? v : []).map((x) => String(x));
    const allow = new Set(), deny = new Set();
    for (const x of want(p.allow)) { if (row.tools.includes(x)) allow.add(x); else out.dropped.push(x); }
    for (const x of want(p.deny)) { if (row.tools.includes(x) && !allow.has(x) && !row.keep.includes(x)) deny.add(x); else out.dropped.push(x); }
    out.allow = row.tools.filter((x) => allow.has(x));   // the row's order, so one pick is one argv
    out.deny = row.tools.filter((x) => deny.has(x));
    if (out.allow.length) out.args.push(row.allow, out.allow.join(','));
    if (out.deny.length) out.args.push(row.deny, out.deny.join(','));
    out.dirty = !!(out.allow.length || out.deny.length);
    out.pick = out.dirty ? { allow: out.allow, deny: out.deny } : null;
    return out;
  }
  const one = (v, vocab) => { if (v === undefined || v === null || v === '') return null; if (vocab.includes(v)) return v; out.dropped.push(String(v)); return null; };
  out.sandbox = one(p.sandbox, row.sandbox);
  out.approval = one(p.approval, row.approval);
  if (out.approval) out.args.push(row.approvalFlag, out.approval);
  if (out.sandbox) out.args.push(row.sandboxFlag, out.sandbox);
  out.dirty = !!(out.sandbox || out.approval);
  out.pick = out.dirty ? { ...(out.sandbox ? { sandbox: out.sandbox } : {}), ...(out.approval ? { approval: out.approval } : {}) } : null;
  return out;
}

/** THE SEND-DOOR TABLE (lane claude-steer-inject — the owner's ruling «A», 2026-10-27: «Enter 立即送入，Alt+Enter 排队»):
 *  ONE row per default — which door PLAIN ENTER opens while a turn runs, and which the SECOND key opens. A harness row picks
 *  its default with `inputModes.enterDoor` (absent = 'queue'): 'queue' — Enter holds the message until the turn ends, the
 *  second key injects it now (codex); 'steer' — Enter hands it to the running turn at once (the Claude CLI's own default),
 *  the second key holds it (claude). Moved here from src/lib/agent-meta.js (lane reply-door-follows-enter) so the page's
 *  composer and the server's doors read ONE table. */
const SEND_DOOR_TABLE = Object.freeze({
  queue: Object.freeze({ enter: 'queue', alt: 'steer' }),
  steer: Object.freeze({ enter: 'steer', alt: 'queue' }),
});
/** PURE — the doors a conversation offers while a turn runs, from caps = its harness row intersected with the RUNNING
 *  wrapper's verbs (doorCapsOf). A door exists only where the running wrapper backs it: steer ⇔ `steer`, queue ⇔ `queue` ∧
 *  `queueOps`. → { enterDoor, altDoor } ('queue' | 'steer' | null) — the composer's (agent-meta composerSendModes) and
 *  every server door that carries a PERSON's words (src/server/user-input.js `door: 'enter'`). */
function sendDoors(caps) {
  const queueDoor = !!(caps && caps.queue && caps.queueOps);
  const steerDoor = !!(caps && caps.steer);
  const row = SEND_DOOR_TABLE[caps && caps.enterDoor === 'steer' ? 'steer' : 'queue'];
  const served = (door) => (door === 'steer' ? steerDoor : queueDoor);
  const enterDoor = served(row.enter) ? row.enter : (served(row.alt) && row.alt === 'queue' ? 'queue' : null);
  const altDoor = enterDoor === row.enter && served(row.alt) ? row.alt : null;
  return { enterDoor, altDoor };
}
/** PURE — the caps a conversation's doors read: the harness row's `inputModes` ∩ the verbs its RUNNING wrapper serves
 *  (`servedVerbs`: the attach payload's / the sidecar's queueVerbs; not an array = every verb the row names). The page's
 *  chat-view `_queueCaps` and the server's typing path compute it the same way — the wrapper's own `inputQueue` gate first
 *  (no queue at all ⇒ no door). */
function doorCapsOf(inputModes, servedVerbs) {
  const row = inputModes || {};
  const verbs = (row.queueVerbs || []).filter((v) => !Array.isArray(servedVerbs) || servedVerbs.includes(v));
  // B-f3d9 U1b (主开发 r9904): the row's DECLARED «its steer is a stop» (`steerJoinsTurn: false` — agy: the running turn is
  // stopped and the message runs first) rides to the doors that word the steer and ask before it; absent = a steer that joins
  // B-f3d9 U3's follow (主开发 r10778): the row's DECLARED «a frame's remove hands its words back» rides to the strip that words its ✕
  return { queue: !!row.queue, steer: verbs.includes('steer'), queueOps: verbs.length > 0, queueVerbs: verbs, ...(row.enterDoor === 'steer' ? { enterDoor: 'steer' } : {}), ...(row.steerJoinsTurn === false ? { steerJoinsTurn: false } : {}), ...(row.frameRemove === 'handed-back' ? { frameRemove: 'handed-back' } : {}) };
}

// 主开发 r13382 / r13426 / r13429 (lane lg-providers): WHO MINTS A FORK — ONE function, asked by the hub (src/ws-create.js: its caps
// and the request's machine) and by the page (src/lib/agent-meta.js: its copy of these rows and the card's machine), so the two
// cannot part. A request that carries the fork flag either mints a new conversation or is refused by name before anything starts.
//   'adapter' — the harness's own spawn forks: its caps say fork, and the mode is chat or a terminal whose row is not false;
//   'store'   — its store mints the copy (forkBy 'store', OpenCode's serve): only for a conversation on THIS machine;
//   null      — nothing mints it (no fork stated, a terminal that cannot fork, a store fork asked for a paired machine). PURE
function forkMinterOf(caps, mode, onThisMachine) {
  const c = caps || {};
  if (!c.fork) return null;
  if (c.forkBy === 'store') return onThisMachine === false ? null : 'store';
  if ((mode || 'chat') !== 'chat' && c.forkTerminal === false) return null;
  return 'adapter';
}
// 主开发 r13787 (1) (2) (lane lg-providers): WHO MINTS A SESSION's FORK, AS THE HUB READS IT — ONE answer for the create (src/ws-create.js
// forkMinterHere: the refusal, the live flag and source, the meta's source), the run-time kept record (src/server/boot-restore.js
// forkFactsOf) and the boot's copy of a dead socket's live meta: forkMinterOf over the harness's row, the store's fork LIFTED (主开发
// r13536: a row that says the store mints mints whether or not the serve's lazy probe has verified the cap in this hub's life — an
// OpenCode fork made right after a hub start keeps its source as one made later does). PURE over the rows. (A row that says the store
// mints but whose harness states no fork function — a contributed one alone — is refused at the create by forkMinterHere's own check, so
// no session of it carries the fork word for the kept helpers to keep: 主开发 r13942's second point, said here)
function forkMinterOfSession(backend, mode, onThisMachine) {
  const caps = capsOf(backend);
  return forkMinterOf(caps.forkBy === 'store' ? { ...caps, fork: true } : caps, mode === 'chat' ? 'chat' : 'terminal', onThisMachine);
}

module.exports = { SEND_DOOR_TABLE, forkMinterOf, forkMinterOfSession, sendDoors, doorCapsOf, BACKEND_CAPS, capsOf, imageLimitsOf, harnessOfRecord, SUBAGENT_VIEWS, subagentView, globalUsageKeyOf, oauthUsageAccount, contributeCaps, setVerifiedCap, QUEUE_VERBS, LEGACY_QUEUE_VERBS, deriveInputModes, notificationDelivery,
  AUTO_RESUME_FORMS, AUTO_RESUME_OCCASIONS, NO_AUTO_RESUME, deriveAutoResume, deriveMemberBound,
  NO_WORKTREE, worktreeCaps, worktreeRefusal, worktreeSpawnArgs, worktreePick, worktreeLatchWrite,
  NO_CHECKPOINTS, checkpointsRowOf, CLAUDE_CHECKPOINTS, CODEX_CHECKPOINTS,
  toolAllowlistCaps, toolAllowlistArgs, usageKeyOnHost, hostLoginOf, ledgerKeyOf };
