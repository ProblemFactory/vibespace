// WHAT STANDS BESIDE THE SESSION OBJECT UNDER ITS WINDOW'S NAME (row B-0848, unit one: the table's second list; the first is
// src/session-sides.js). A Map, a Set or a file keyed by the window's id, by its socket or by the live object itself answers for whatever
// the window shows, so each has a row that says whose it is and what becomes of it when the window goes on with a new conversation of its
// own. scripts/test-session-sides.mjs finds the stores in memory by itself (scripts/lib/session-sides-read.mjs storesBeside): one with no
// row is red, a row whose store is gone is red. It reads a key by its NAME; a store whose key it cannot read is a row by hand (the last word).
//
//   window       the window's or its socket's: stays
//   run          the program's run's, which goes on: stays
//   turn         the running turn's: over with it
//   begun-again  the conversation's: its owner lets it go with the one that was left, or asks by the new id
//   released     given back to the conversation that was left, BEFORE the window goes on: it would act on the next one
//   chat         a chat's: a terminal has none
//   other        the key is no window's name; the row says what it is

/** Found by the suite: [file, the stores, word, why]; with 'by hand' behind it, a store whose key the suite cannot read (a loop's own `id`, a call's answer). */
export const STORES = [
  ['src/claude-lock-capture.js', 'ARMED', 'window', 'the first-id capture is armed once a session'],
  ['src/codex-session-store.js', 'WITNESS_ARMED PROGRAMS_OPENED', 'window', "a Codex window's witness of its own program"],
  ['src/server/after-turn-read.js', 'turnOf', 'turn', 'the account the running turn started on'],
  ['src/server/auto-resume.js', 'armed fires wfOf wfNotReadSaid deferredAt flying _refuseNotified _armNotifyTimers goneHeld ledgerWaits', 'released', 'the armed continue, and what it waits for at the spend guard: left standing it types the words owed to the one that was left into the next one, billed'],
  ['src/server/auto-resume.js', 'wfPending wfHungSaid heldSaid gateHeld', 'released', 'the same arm: a read of its workflow on its way, what was said once of it, and the hold of a bulk resume on its gate', 'by hand'],
  ['src/server/boot-restore.js', 'factsInFlight factsCutSaid keptInFlight keptUnread retireSaid pendingProbes keepsUnsettled asking restoredSidecars deferredSocks retireSockets', 'window', "the restore's and the end's reads, one a socket"],
  ['src/server/boot-restore.js', 'billingRead', 'run', "which login the run pays with, as this start read it off its ring"],
  ['src/server/bridge-watch.js', 'budgetSaid', 'window', 'the link to its program: its re-attaches of the hour are spent, said once', 'by hand'],
  ['src/server/bypass-auto-allow.js', 'waiting', 'chat', "a chat's asks on their way"],
  ['src/server/card-lines.js', 'inFlight endedMeanwhile owedLoads oldNames', 'chat', "a chat's cards, the look for their lines, a turn's end and a load that came while it ran, and the names they had"],
  ['src/server/channel-touches.js', 'timers pendingBc', 'begun-again', 'the one write and the one broadcast on their way', 'by hand'],
  ['src/server/compaction-watch.js', 'waiters', 'chat', 'who waits for a pressed compaction to end'],
  ['src/server/conversation-ops.js', 'LEFT_FOLLOWED BEGUN_ASKS', 'begun-again', "whose start began it, and whose marks were carried on: both compare the conversation's name"],
  ['src/server/conversation-ops.js', 'COPY_KNOWN', 'begun-again', "was what a copy had under its window's name carried on to its own conversation: asked of the first one alone, and of no window that went on since"],
  ['src/server/conversation-ops.js', 'unkept', 'window', 'the «landed» its record is owed for the picks of its start, themselves the window\'s (`_picks`)', 'by hand'],
  ['src/server/conversation-ops.js', 'toMove', 'begun-again', "where its note of what was saved goes once the list is on disk: it compares the conversation's id", 'by hand'],
  ['src/server/conversation-ops.js', 'notesGo', 'begun-again', "the id its note of what was saved is on its way to: asked beside the ids the run has had, so of another conversation it says nothing"],
  ['src/server/conversation-ops.js', 'typedNames', 'begun-again', "the name a person typed beside that flag, and the conversation it was typed for: it compares the id, and a window that leaves that one has it saved there first"],
  ['src/server/conversation-ops.js', 'typedRuns', 'begun-again', "the conversation that a flag typed into the extra arguments named as it began, until its program is known to have found it: it compares the conversation's id (but where the program says that it knows no such conversation: that end is this window's own, whatever id it goes by then)"],
  ['src/server/dial-holds.js', 'ranOn called owedNow spared taken leftOver unjudged', 'window', "a paired machine's program, by the window that holds it"],
  ['src/server/dial-holds.js', 'asking', 'window', 'its end, asked for by a Terminate and not settled yet'],
  ['src/server/dial-holds.js', 'onWay going', 'window', 'its owed end on its way to the disk and off it', 'by hand'],
  ['src/server/dial-holds.js', 'dark soon next seen left owed', 'window', "one look's own lists of the holders it met"],
  ['src/server/feedback-store.js', 'lastPost', 'window', 'the pace of its reports'],
  ['src/server/goal-sync.js', 'looks', 'begun-again', "the goal's look at a transcript: another id is another file"],
  ['src/server/helper-asks.js', 'syncAtRead perSession forgotten ends waited restored onTheWay', 'chat', "a chat's helpers' questions"],
  ['src/server/history-trim.js', 'slowAt faults looked', 'chat', "a chat's long list, by the look that asks what could go: when a step of its was slow, when its file did not give an older page, the cards looked for in this hour's round"],
  ['src/server/hooks-late.js', 'told', 'window', 'a program that started before the hooks were there is told once', 'by hand'],
  ['src/server/input-road.js', 'owed presses ackers busy switched typedOf', 'chat', "a chat's lines on their way to its wrapper"],
  ['src/server/left-behind-door.js', 'SAID PRESSING', 'window', "what a Stop left running under the window's program"],
  ['src/server/local-index.js', 'attachedAt', 'window', 'when a page last showed it', 'by hand'],
  ['src/server/main-asks.js', 'perSession persistedKey forgotten', 'chat', "a chat's questions"],
  ['src/server/press-road.js', 'onTheWay lastHeard', 'turn', "the running turn's Stop"],
  ['src/server/rewind-files-door.js', 'WAITS', 'chat', "a chat's rewind"],
  ['src/server/rewind-requests.js', 'FILES_OUT', 'chat', "a chat's rewind"],
  ['src/server/sent-record.js', 'early held reported', 'begun-again', "its own letGo(session) is called at every let-go: what was sent before an id is the next one's first, what was reported stands by the id"],
  ['src/server/session-stdout.js', 'startingHere metaHolds metaDeleteOwed _metaTombstones', 'window', "the record's own queues, one a socket"],
  ['src/server/session-stdout.js', 'ringHolds', 'chat', "a chat's ring"],
  ['src/server/stdout/acp-events.js', 'overWaiting', 'chat', "what a chat's wider mode was picked over while it waits for the running turn: gone once no turn runs in another"],
  ['src/server/claude-there.js', 'waits', 'window', "a terminal on a paired machine whose first conversation is asked there: over once it holds one, and its next step takes the row away", 'by hand'],
  ['src/server/claude-there.js', 'unheld', 'window', "since when its machine says that it holds no such terminal, and over which link: a word about the terminal, whichever conversation it shows, gone at any other answer"],
  ['src/server/short-load.js', 'whole', 'chat', "a chat's history: its newest part alone was no list, and its next load is a whole one, which ends that"],
  ['src/server/short-load.js', 'long', 'chat', "a chat's history: the helpers that ran above its newest part, and while one of them runs its next load is a whole one"],
  ['src/server/start-ticks.js', 'clocks over', 'window', "the clock its start's ticks are given by, one try at a time (each row of it is compared with what the window owes now), and that its end was heard"],
  ['src/server/start-ticks.js', 'unsaid', 'window', "the window of a page from before row B-604a, which says nothing of its ticks: what it wrote and was refused, once for each tick, whichever conversation it shows"],
  ['src/server/stdout/claude-stream-json.js', 'watchedMarks', 'chat', "a chat's helpers"],
  ['src/server/stdout/claude-stream-json.js', 'leftBy', 'chat', 'the conversation its last clear left (row B-8c35)'],
  ['src/server/stream-wall.js', 'lastWall restarted lastModel', 'chat', "a chat's stream"],
  ['src/server/draft-pictures.js', 'coming', 'chat', "the pictures on their way back into a chat's box, each by its own id: they stay with the box, as its draft does", 'by hand'],
  ['src/server/undelivered-door.js', 'PENDING', 'chat', "a chat's «not delivered» acts"],
  ['src/server/unexpected-exit.js', 'healed', 'begun-again', "it compares the conversation's key"],
  ['src/server/usage-pool-engine.js', '_sessionWalls _sessionWallLanes _noTargetLogAt _windowVerdictAt _unknownWalls _wallBefore unknownHolderDropped _terminalWanted _markProofs _authNobodySaid _fbQueue _fbInFlight _fbMovedRecently _fbBackoff _fbSaid _boundEnded REPLAYING_HELD _fbPress _fbBackSeen _restartsOut _restartsForLedger _creditAtLanding', 'run', 'the walls, waits, probes and moves of the login the program runs on'],
  ['src/server/usage-pool-engine.js', '_restartSaid _sweptOff _payerUnknownSaid', 'run', "what was said once of the run's restart that waits, of the sweep that asked for it, and of a reading that names no payer"],
  ['src/server/usage-pool-engine.js', '_readingEdgeSaid', 'run', "what was said once of the run's wait", 'by hand'],
  ['src/server/usage-pool-engine.js', '_restartsRest _turnsEnded', 'run', "how long the run's restart rests, and the count of its turns' ends, compared for equality alone"],
  ['src/server/usage-pool-engine.js', '_restartsOwed', 'chat', "a chat's restart that is asked one time more"],
  ['src/server/usage-pool-engine.js', '_pageMissed', 'begun-again', "a page that did not make a restart asked of it: the note names the conversation, and another one begins anew"],
  ['src/server/usage-pool-engine.js', '_goOnOut', 'released', 'a continue asked of the queue'],
  ['src/server/user-input.js', 'LINES', 'chat', "a chat's messages in their order"],
  ['src/server/webui-pids.js', 'held lateSaid out', 'window', "its programs' process ids", 'by hand'],
  ['src/normalizers.js', 'ASIDE', 'chat', "a chat's cards kept aside"],
  ['src/session-store.js', '_bufRecsOf', 'chat', "a chat's ring, parsed"],
  ['src/turn-carry.js', 'ownerIds', 'released', "whose a staged delivery is: the live object's own number, the same after a going-on, so the staged ones go back first (the session's `_carry`)"],
  ['src/server/browser-goes-on.js', 'LET_AT', 'window', 'when its last conversation was let go, and what a person had picked for it by then: written anew at each clear, and read by the one step that follows it'],
  ['src/server/browser-goes-on.js', 'PARKED', 'window', 'the browser the window dropped as an older conversation came back in it, for the way back: compared with the conversation that is proven then, and gone with the answer'],
  ['src/server/terminal-says.js', 'KEPT known', 'window', "the window's own program: its last word, the wait that stands and the conversation it was told of (another one in the window ends that by itself), the timer of the next look; and which windows this hub has seen"],
  ['src/server/window-standing.js', 'KEPT', 'window', 'the window itself: its program, when it was last heard, its chain of looks, and the start call told on two facts: kept across a going-on, for it is what judges one'],
  ['src/server/window-standing.js', 'OVER', 'window', 'what an ended window had let go, by its own id, for a minute', 'by hand'],
  ['src/ws-handler.js', 'endedConvs', 'window', 'an ended session, by its own id'],
  ['src/ws-handler.js', 'attachedSessions', 'window', 'what one page shows'],
  ['server.js', 'activeSessions', 'window', 'the list of the live sessions itself'],
  ['src/agent-routes.js', 'preambleToldOf', 'window', 'the order in which it was told its first lines: it only grows, so what the next conversation is told counts after it'],
  ['src/dial-session-bridge.js', '_bridges', 'window', "a paired machine's terminal: the link to its program"],
  ['src/discovery-facts.js', 't', 'window', "a paired machine's own table of its terminals' first programs"],
  ['src/exit-proxy.js', 'endedS', 'window', 'the ended windows of one question'],
  ['src/server/automation-engine.js', 'idOf toAsk', 'window', "one pass over the rows an automation key opened"],
  ['src/server/search-index.js', 'liveTimers', 'chat', "a chat's new cards on their way to the search index"],
  ['src/server/search-index.js', 'walks', 'chat', "a chat whose cards go to the search index now, a portion a turn"],
  ['src/server/window-targets-engine.js', 'launching', 'window', 'the desktop browsers it is starting right now'],
  ['src/server/pod-update-quiet-facts.js', 'termSeen', 'window', "whether the terminal's program is busy, read anew at each pass", 'by hand'],
  ['src/exit-proxy.js', 'users bySession', 'window', "who dials through a machine's exit, and by which word: the window's own, its program keeps them"],
  ['src/server/boot-restore.js', 'metas alive remoteAlive programs unanswered reads', 'window', "one start of VibeSpace: what its look at each window's socket found"],
  ['src/server/boot-restore.js', 'late orphans convs whose left', 'window', "the same start: whose files are still being read, whose machine has not answered, the conversation and the run each of those records names, and which of them the look at the silent machines is done with", 'by hand'],
  ['src/server/browser-bindings.js', 'bySid', 'run', "the key of the browser the window's program was started with, as its record says it"],
  ['src/server/browser-key.js', 'flights', 'run', "the late key of the browser its program is about to use, on its way: whose conversation it is, is asked again behind the wait"],
  ['src/server/browser-keeper.js', 'inputs', 'run', "a person's hand on the browser, by the browser's key: the browser stays with the program, and so does the hand on it", 'by hand'],
  ['src/server/usage-pool-engine.js', 'ids', 'released', "which windows wait for the reading of an account's limit: each of them is an armed continue", 'by hand'],
  ['src/server/usage-pool-engine.js', 'followers', 'chat', "a chat's press for a limit's early reset, waiting on another's"],
  ['src/server/usage-pool-engine.js', 'sids', 'run', "which runs an account's question is asked for"],
  ['src/server/browser-bindings.js', 'known', 'other', "a conversation's key"],
  ['src/server/engine-distribution.js', 'running measuring userKernelSaid restoring asked putBackFacts gates saidRead saidAside untrustedRunSaid', 'other', "a browser engine's id"],
  ['src/server/otel-ingest.js', 'lastApi', 'other', "a conversation's own id"],
  ['src/server/usage-attribution.js', '_lastAttrib', 'other', "a conversation's own id"],
  ['src/account-material.js', 'READ_SUMS', 'other', "a reading of a login file"],
  ['src/channels/lark.js', 'PEOPLE', 'other', "a person's id in a messenger"],
  ['src/opencode-serve.js', 'convo', 'other', "a conversation's own id"],
  ['src/server/browser-picture-take.js', 'frameSessions', 'other', "a page's own frames"],
  ['src/server/dial-pairing.js', 'streamBoot', 'other', "a machine's link"],
  ['src/server/stream-relay-xpra.js', 'book', 'other', "an application's window on a display"],
  ['src/server/subagent-transcript.js', '_convFolders', 'other', "a conversation's own id"],
  ['src/opencode-serve.js', 'statuses', 'other', "a conversation's own id"],
  ['src/usage-history.js', 'sessions', 'other', "a conversation's own id"],
  ['src/usage-index-model.js', 'sids', 'other', "a conversation's own id"],
  ['src/server/stash-handover.js', 'sids', 'other', "the ids of the waiting notices that a lift owes, under a mark that goes by the conversation's own id"],
  ['src/browser-mediation.js', 'sessions', 'other', "a page's own id in a browser"],
  ['src/server/browser-dialogs.js', 'sessions', 'other', "a page's own id in a browser"],
];

/** GIVEN BACK BEFORE THE WINDOW GOES ON, kept under another key than the window's name, so by hand: [file, a word that stands there, what]. */
export const RELEASED = [
  ['src/server/conversation-deliver.js', 'const unsettled = new Map()', 'deliveries nobody confirmed yet, by the conversation'],
  ['src/server/conversation-ops.js', 'const endedPicks = new WeakMap()', 'what an ended run of the window, or a conversation it has left, still owed: one entry a conversation'],
  ['src/server/window-targets-engine.js', 'const leases = new Map()', 'the application windows it drives, by their handle'],
  ['src/server/vault-run-door.js', 'const requests = new Map()', "the vault's open questions, by their number, each with the window's name"],
  ['src/server/vault-paste-door.js', 'const open = new Map()', "the vault's open paste boxes, the same"],
];

/** NAMED BY THE WINDOW: the kinds whose owner is «this window OR this conversation», so the window's half would answer for the next one.
 *  After a going-on it answers for nothing made or given before it (the row's second unit asks the TIME): [file, a word that stands there, what]. */
export const NAMED_BY_THE_WINDOW = [
  ['src/job-model.js', 'function isOwner(job, caller)', 'background jobs'],
  ['src/server/vault-run-door.js', 'reqByPair', "the vault's approved runs and host passes"],
  ['src/vault-run.js', 'const callerIdsOf = ', 'vault entries made before the conversation had an id'],
  ['src/server/published-pages.js', 'p.sessionId === sessionId', 'published pages'],
  ['src/server/design-engine.js', 'sessionId: null, conversationId: null', 'designs'],
  ['src/grant-model.js', 'webui:', 'grants spelled by the window'],
  ['src/agent-routes/status.js', 'webui:', "status, asks and To-dos under the window's name"],
  ['src/task-groups.js', 'webui:', 'group entries and taken-out marks from before an id'],
  ['src/server/automation-engine.js', 'o.webuiId', 'rows an automation key opened, with no conversation id yet'],
];

/** FILES ON THE DISK under the window's or the socket's name: [file that writes it, a word that stands there, word, what]. */
export const ON_DISK = [
  ['src/pool-pin-record.js', 'pool-pins', 'begun-again', "a person's pool pin, by the socket's name: a new conversation of the window keeps it, saved with its own settings; an older one brought back takes it off first (step two)"],
  ['src/server/pool-marks.js', 'pool-marks.json', 'other', "the pool mark, by the conversation's own id: the live field and the record are its mirror"],
  ['src/turn-carry.js', 'turn-carry-outstanding.json', 'other', "deliveries handed out and not confirmed, by the conversation's key"],
  ['src/server/auto-resume.js', "'auto-resume.json'", 'released', "the armed continues, by the window's name: each goes with its arm"],
];
