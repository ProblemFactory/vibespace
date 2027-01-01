'use strict';
// TIMED SYNC (design 011 "Which stores file I/O drags down", step M — lane store-timing, 2026-10-03): how long the
// main thread is held by a NAMED store's synchronous write, and by the big reads, so the next fixes are ranked by
// measurement instead of by guess (the survey's "sync writes on the mount cause the stalls" is unproven — F5).
// PURE: imports nothing, no I/O — a clock (performance.now) and counters in memory. OFF until the server turns it
// on at boot (`enable()`): every other process that loads a store (a suite, a CLI) pays one boolean test per call and
// reads no clock.
//
// THE NAMES ARE A CLOSED LIST (STORES): an unknown name still runs its fn — a typo must never break a write — but is
// never recorded (`unknown` counts it). scripts/test-architecture.mjs §72 pins every `timedSync('<name>'` literal to
// this table and every write inside a row's `sites` to a timedSync of a row. The span is the write call as the store
// makes it today: where its helper serializes inside the call (writeJsonAtomic), the stringify is in the number.
// Per name: a FIXED-BUCKET histogram (BUCKETS_MS = upper bounds, one more bucket for everything slower), n, sum, max,
// a window since the last `takeWindow()` (the 5-min telemetry report), and a 60-slot ring of per-minute maxima — the
// System window's "slowest store writes (last hour)" without keeping a sample.
// ARMED BEFORE THE CALL (lane ledger-dedup-law r8): a sample is recorded only once its call returns, so a call that hangs
// (an NFS data dir that stopped answering) is never one. The name is armed before the call (`armed()`, while on) and the
// sync fs witness (src/server/sync-fs-witness.js) mirrors it into its live slot: its watchdog THREAD names a call still in
// flight past its LIVE_MS — «… in appendFileSync(…) (usage-shards.write) …» — while it holds, never after.

const BUCKETS_MS = Object.freeze([1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]);
const HOUR_MS = 3600000;

// name → { kind, store (its data under data/, the extension left off — test-record-clear-census §A lets only a
// store's owner spell its file name), file (the source), sites (the functions that write it) }
const row = (kind, store, file, sites = []) => Object.freeze({ kind, store, file, sites: Object.freeze(sites) });
const STORES = Object.freeze({
  'session-meta.write': row('write', 'session-meta/<sock>', 'src/server/session-stdout.js', ['writeSessionMeta']),
  'session-meta.read': row('read', 'session-meta/<sock>', 'src/server/session-stdout.js'),
  'pool-pin.write': row('write', 'pool-pins/<pool>/<sock>', 'src/pool-pin-record.js', ['write']),   // lane lg-group-parents B-526c unit 2: the person's pin, before its answer
  'pool-pin.read': row('read', 'pool-pins/<pool>', 'src/pool-pin-record.js'),
  'heard-marks.write': row('write', 'heard-marks', 'src/server/heard-marks.js', ['write']),   // how far each chat was heard — through the store writer
  'member-holds.write': row('write', 'member-holds', 'src/server/holds-kept.js', ['keep']),   // who was on hold as the Task Groups were read last — through the store writer
  'pool-marks.write': row('write', 'pool-marks', 'src/server/pool-marks.js', ['write']),   // B-4373 unit B (主开发 r6902): the member-bound pool's mark, its ONE home — through the store writer
  'interactive-counts.write': row('write', 'interactive-counts', 'src/server/interactive-counts.js', ['note']),   // row B-1c52 (主开发 r19194 D): how often one is sent to the terminal, a sum — through the store writer
  'conversation-holders.write': row('write', 'conversation-holders', 'src/server/conversation-holders.js', ['write']),   // B-4373 slice 1a (主开发 r10991): a moved conversation's holder record, its ONE home — through the store writer, durable before the move
  'session-status.write': row('write', 'session-status', 'src/session-status.js', ['_save']),   // through the store writer (lane hub-loop-stalls commit 2)
  'reset-claims.write': row('write', 'usage-reset-claims', 'src/usage-reset-claim.js', ['save']),   // through the store writer (lane account-reset-door K2)
  'usage-cache.write': row('write', 'usage-cache.json', 'src/usage-routes.js', ['writeUsageCache']),   // through the store writer (B-360d part 3 U2)
  'usage-readings.write': row('write', 'usage-cache/<account>.json and its two window files', 'src/usage-cache-folder.js', ['hand']),   // B-574d U2b (主开发 r18249): the accounts' readings and their two window files, through the store writer
  'door-reads.write': row('write', 'usage-cache/.door-reads-<account>', 'src/door-reads.js', ['bumpDoorRead', 'noteDoorAnswer']),   // through the store writer, awaited before the read (lane usage-predict, law A3)
  'models.write': row('write', 'usage-cache/__models__', 'src/server/cli-env.js', ['writeModels']),   // through the store writer (lane lg-providers, B-f276 s1126: the hub's learned models list — exclusive after a «missing» read, its mark sticky to the first landing)
  'session-status.read': row('read', 'session-status', 'src/session-status.js'),
  'user-todos.write': row('write', 'user-todos', 'src/user-todos.js', ['_handToWriter']),   // through the store writer (B-0248, lane bl-loop-b, r3320)
  'user-todos.read': row('read', 'user-todos', 'src/user-todos.js'),
  'task-groups.write': row('write', 'task-groups', 'src/task-groups.js', ['_save']),
  'auto-resume.write': row('write', 'auto-resume', 'src/server/auto-resume.js', ['save']),   // B-9a24's half (R9) / B-574d: the record of waiting continues, through the store writer (a wall's burst one landing; a fire's record landed before its delivery)
  'task-groups.read': row('read', 'task-groups', 'src/task-groups.js'),
  'task-groups-archive.write': row('write', 'task-groups-archive-months', 'src/task-groups.js', ['_archiveAsk']),   // B-0248 step 3 (c): the Activity log's archive appends, through the store writer (THE archive writer)
  'jobs.write': row('write', 'jobs', 'src/jobs.js', ['_save']),
  'jobs-archive.write': row('write', 'jobs-archive', 'src/jobs.js', ['_writeArchive']),   // through the store writer (lane bl-loop-b, B-0248 step 3: the archive — an act, the records released at its landing)
  'jobs-notifs.write': row('write', 'job-notifications', 'src/jobs.js', ['_save', '_notifsUrgent']),
  'jobs-spec.write': row('write', 'job-logs/<job>/<run>', 'src/jobs.js', ['_specStore']),   // 主开发 r9665 (B-574d unit 2, lane bl-jobs): a start's spec — ONE store a start (exclusive 0600 in its run folder made exactly 0700), on the answer lane
  'jobs-lock.write': row('write', 'jobs.lock', 'src/jobs.js', ['_takeLock']),   // 主开发 r9665 (B-574d unit 2, lane bl-jobs): the engine lock, handed at the boot (one bounded wait; past it the engine holds)
  'jobs-unread-note.write': row('write', 'jobs-unread-note', 'src/jobs.js', ['_logsNoteAtExit']),   // row B-1ec1 slice D (主开发 r15137, lane bl-jobs): the note that a records file could not be read, still owed at the hub's exit — one exclusive create, on the append lane
  'spend-budget.write': row('write', 'spend-budget', 'src/server/spend-guard.js', ['persist']),   // B-574d (lane lg-store-writes, 主开发 r15568): the record of turns nobody typed, through the store writer — a turn starts only inside the slots its landed write books
  'spend-budget-born.write': row('write', 'spend-budget.born', 'src/server/spend-guard.js', ['writeMarker']),   // B-574d (r15568): its marker, asked by the ledger's own landing
  'msg-stash.write': row('write', 'msg-stash', 'src/server/conversation-deliver.js', ['handStash']),   // B-574d U3b (lane lg-store-writes, 主开发 r7856 / r7888): the messages waiting for a conversation's next turn, through the store writer on every road (its answer lane)
  'msg-retry.write': row('write', 'msg-retry', 'src/server/conversation-deliver.js', ['handRetry']),   // B-574d U4 (lane lg-store-writes, 主开发 r8948): the retry park, through the store writer on every road (its answer lane: a park, a paced wake, a stamp and a clear wait for their own small write; every other move is handed)
  'stash-handover.write': row('write', 'stash-handover', 'src/server/stash-handover.js', ['persistDelivered']),   // B-574d (lane lg-store-writes): the hand-over memory, through the store writer on every road (its answer lane, ahead of the two lists it clears)
  'jobs.read': row('read', 'jobs', 'src/jobs.js'),
  'jobs-logs-sweep.write': row('write', 'jobs-logs-sweep', 'src/jobs.js', ['_logsSave']),   // through the store writer (lane job-logs-sweep: the job-logs catch-up's record — paced, the hub's bookkeeping)
  'jobs-spill.write': row('write', 'job-notifications-read/<conversation>.md', 'src/jobs.js', ['_spillStore']),   // 主开发 r9287 (B-574d's jobs slice, unit 1 (f), lane bl-jobs) / r9488: the drained notices' history — ONE append store a conversation (no ring); a clear's whole and its trim (the store's rewrite door) through the same store
  'jobs-answers.write': row('write', 'job-logs/<run>/answers.jsonl', 'src/jobs.js', ['_answersStore']),   // r9287 (g): a run's answers mirror — an append store, in order
  'jobs-stop.write': row('write', 'job-logs/<run>/stop.json', 'src/jobs.js', ['_stopIntent']),   // r9287 (d): a stop's intent — the answer lane; its SIGTERM rides the landing
  'conversation-index.write': row('write', 'conversation-index', 'src/conversation-index.js', ['_schedule']),   // B-574d (lane bl-jobs): through the store writer, paced (1.5 s)
  'codex-models-seen.write': row('write', 'codex-models-seen', 'src/harnesses/codex-models.js', ['persistSeen']),   // B-0444 (lane lg-providers): the codex model lists' seen guard, one list a home, through the store writer (paced, 1 s)
  'exit-tomb.write': row('write', 'exit-tombs/<sock>', 'src/server/session-stdout.js', ['keepTomb']),   // B-574d (lane bl-jobs): the exit tomb's record through the store writer (one job a teardown)
  'kept-copy.write': row('write', 'session-meta/<sock>.json.stopped', 'src/server/boot-restore.js', ['keepCopy']),   // B-574d (lane bl-jobs): a dead socket's stopped copy and an end's record through the store writer
  'peer-link-copies.write': row('write', 'peer-link-copies', 'src/server/browser-peer-client.js', ['land']),   // row B-98ea lane B: the asking side's copies of its links, through the store writer (a person's Add / Remove durable before its answer)
  'providers.write': row('write', 'providers', 'src/server/provider-store.js', ['save']),   // through the store writer (lane lg-providers U1 cure (C): the third-party provider records, a person's act durable before its answer)
  'providers-said.write': row('write', 'providers', 'src/server/provider-store.js', ['save']),   // (row B-6631) …and beside it what the person said of a key, for a hub that comes back from an older release
  'device-upgrades.write': row('write', 'device-upgrades', 'src/server/device-upgrade-watch.js', ['save']),   // B-574d (lane lg-remote-hardening, 主开发 r4760): the machines' agent updates record, through the store writer
  'dial-health.write': row('write', 'dial-health', 'src/server/dial-health-watch.js', ['save']),   // B-574d (lane lg-remote-hardening, 主开发 r4760): the extra dialing agents record, through the store writer
  'login-expiry.write': row('write', 'login-expiry', 'src/server/login-expiry-watch.js', ['save']),   // B-0248 unit 5 (lane bl-loop-b, 主开发 r4147): the login warnings' record, through the store writer (the 5-minute sweep's save off the loop; nothing written while held)
  'desktop-signin-marks.write': row('write', 'desktop-signin-marks', 'src/server/desktop-access.js', ['saveMarks']),   // B-e16b's follow (lane nl-mounts, 主开发 r7338): «refused» / «unanswered» outlive a start — written only when the file was READ (a held one is never written over)
  'desktop-machines.write': row('write', 'desktop-machines', 'src/server/desktop-access.js', ['saveKnown']),   // B-574d (lane nl-journals, 主开发 r5834 / r6073): the machine rows, rewritten at every probe landing — a pace — through the store writer (the release's unsynced write on the loop gone)
  'designs.write': row('write', 'designs', 'src/server/design-engine.js', ['save']),   // B-574d (r4725, lane lg-group-parents): the design list, through the store writer (its own unsynced temp + rename gone; nothing written while held)
  'feedback-outbox.write': row('write', 'feedback-outbox', 'src/server/feedback-forward.js', ['save']),   // B-574d (主开发 r4730, lane lg-group-parents): the feedback outbox, through the store writer (written at every send attempt that backs off; a queued report is on disk before its filer is answered and a new origin key before any request names it — each landing awaited off the loop, B-574d S-small)
  'doc-owners.write': row('write', 'doc-owners', 'src/server/doc-engine.js', ['save']),   // B-574d (r4725, lane lg-group-parents): the document owners' memo, through the store writer (its own unsynced temp + rename on the loop gone; nothing written while held)
  'sysinfo-history.write': row('write', 'sysinfo-history', 'src/sysinfo.js', ['persistHistory']),   // B-0248 unit 5: the resource history's two rings, through the store writer (every 5 minutes, and once more at the stop)
  'browser-kept.write': row('write', 'browser-kept', 'src/server/browser-kept.js', ['owe']),   // B-0248 unit 2 (lane bl-loop-b, 主开发 r4232): the kept browsers' list, through the store writer (every act and the tabs' 30 s; nothing written while held)
  // B-574d «browser-stores» (lane nl-migrations, 主开发 r5101): the browser stores through the store writer, each by its hand-off's name
  'browser-bindings.write': row('write', 'browser-env/bindings.json', 'src/server/browser-bindings.js', ['handWrite']),   // 1/8: which conversation holds which browser key (memory-authoritative)
  'window-targets.write': row('write', 'window-leases.json + window-reach.json', 'src/server/window-targets-engine.js', ['writeWindowStore']),   // 5/8: the window leases and share modes
  'browser-lineage-ledger.write': row('write', 'the browser lineage ledger (ndjson)', 'src/server/browser-keeper.js', ['lineageLedger']),   // 6/8: the lineage ledger's appends and its trim, one file lane
  'browser-env-cwd.write': row('write', 'browser-env/<key>.cwd', 'src/server/browser-env.js', ['writeCwdSidecar']),   // 7/8: a C rung's cwd record
  'browser-keeper-records.write': row('write', 'the keeper\'s records (browser-takeovers.json, known-good.json, install-running.json, verified.json)', 'src/server/browser-keeper.js', ['writeRecord']),   // 8/8: the records of the keeper's one door
  // B-574d «browser-trace» (lane lg-store-writes, 主开发 r14078): the ledger of the browsers set aside (a person's press waits for its landing) and the action index's sweep rewrite, through the store writer
  'browser-forgotten.write': row('write', 'browser-forgotten', 'src/server/browser-trace.js', ['saveForgotten']),
  'browser-trace-index.write': row('write', 'browser-traces/<scope>/index.ndjson', 'src/server/browser-trace.js', ['rewriteIndexAsync']),
  'channels-index.write': row('write', 'channels/index', 'src/channel-store.js', ['markDirty', 'flush']),   // through the store writer (lane hub-loop-stalls commit 2)
  'channels-index.read': row('read', 'channels/index', 'src/channel-store.js'),
  // B-574d «webhook» (lane lg-store-writes, 主开发 r14464): the callers (rank 0 — a person's press waits for its landing) and the pending pairing codes, through the store writer
  'webhook-callers.write': row('write', 'channels/webhook/callers', 'src/channels/webhook.js', ['save']),
  'webhook-pair-pending.write': row('write', 'channels/webhook/pair-pending', 'src/channels/webhook.js', ['write']),
  'webhook-replies.write': row('write', 'channels/webhook/replies', 'src/channels/webhook.js', ['queueAppend']),   // B-574d slice «channels-small-stores» (lane nl-journals, r4939): a poll-mode caller's reply queue — handed, its sender answered once it landed
  'gmail-state.write': row('write', 'gmail-state', 'src/gmail-sync.js', ['_saveState']),   // B-574d slice «channels-small-stores» (lane nl-journals, r4939): the Gmail poll's cursor — handed only when it moved, the pass waits for its landing
  'api-proposals.write': row('write', 'channels/api-proposals', 'src/server/channel-api.js', ['save']),   // B-574d slice «channels-small-stores» (lane nl-journals, r4939): the API proposals and the always-allow shapes — an agent's proposal handed, a person's decision landed by the writer's synchronous flush
  'file-checkpoint-chains.write': row('write', 'file-checkpoint-chains', 'src/server/file-checkpoint-chains.js', ['save']),   // row B-437e U1b (lane lg-rewind, 主开发 r6148): the files switch's chain a conversation — a start's note, handed off the loop
  'decision-examples.write': row('write', 'decision-examples', 'src/server/channels-attention.js', ['save']),   // B-574d slice «channels-small-stores» (lane nl-journals, r4939): the attention judge's labeled examples — a person's label lands by the writer's synchronous flush, the implicit learning (a tick) is handed only
  'known-folders.write': row('write', 'known-folders', 'src/server/folder-known.js', ['land']),   // rows B-f1e6 / B-d4c0 (lane bl-tests-chrome): the folders that are known, handed at each new one and each answer
  'deleted-conversations.write': row('write', 'deleted-conversations', 'src/server/deleted-list.js', ['land']),   // row B-333c (lane lg-vault-file): the conversations a person deleted, on the disk before anything of one is taken away
  'id-changes.write': row('write', 'id-changes', 'src/server/id-changes-store.js', ['land']),   // row B-f2a0 (lane bl-fleet): the list of the conversations' changed ids, handed at each change
  'machine-looks.write': row('write', 'machine-looks', 'src/server/machine-looks.js', ['land']),   // row B-6631: what each paired machine said last, and how the last act on a program there ended
  'cleared-lines.write': row('write', 'cleared-lines', 'src/server/cleared-line.js', ['land']),   // row B-8656 (lane lg-providers): which conversation a cleared chat was before, handed at each clear
  'connections.write': row('write', 'connections', 'src/server/connections-store.js', ['land']),   // row B-2565 «Connections» U1 (lane bl-tests-chrome): the declared connections — a person's declare / edit / remove waits for its landing
  'frontends.write': row('write', 'frontends', 'src/server/frontends-store.js', ['land']),   // row B-3dc8 P2 U2a (lane bl-tests-chrome): the paired frontends — a person's rename / limit / revoke / forget waits for its landing; lastSeen rides at the writer's pace
  'channel-api-cards.write': row('write', 'channels/api-cards', 'src/server/channel-api-cards.js', ['save']),   // B-574d slice «channels-small-stores» (lane nl-journals, r4939): each proposal's For-you item, answered mark and receipt — a sweep's write, through the store writer
  'channels-acts.write': row('write', 'channels/index-acts', 'src/channel-store.js', ['actOf', 'indexWritten']),   // a person's acts' journal, through the store writer (lane hub-loop-stalls commit 2)
  'channels-acts.read': row('read', 'channels/index-acts', 'src/channel-store.js'),
  'peer-links.write': row('write', 'peer-links', 'src/server/peer-link-engine.js', ['persist']),   // row B-98ea lane A (lane hub-loop-stalls): every save of peer-links.json (the links, the codes' hashes, the holders), through the store writer
  'browser-audit.write': row('write', 'browser-peer-audit', 'src/server/browser-keeper.js', ['askPeerAudit']),   // row B-98ea lane A (主开发 r7319): a LINKED VibeSpace's command's audit line, appended through the store writer (the conversations' own lines: the row below); B-574d family (2) (lane bl-vault, 主开发 r11374): its hand-off is the one appender's (src/device-audit.js journal), no ring
  'browser-conv-audit.write': row('write', 'browser-audit', 'src/server/browser-keeper.js', ['askAudit']),   // B-574d family (2) (lane bl-vault, 主开发 r11374): the conversations' audit line (one a browser command of every agent), through the store writer (THE ONE APPENDER, no ring) — no append on the loop
  'hosts.write': row('write', 'hosts', 'src/hosts.js', ['_save']),   // B-48a4: every save of hosts.json, through the store writer (the coordinator's word (e))
  'remote-sessions-cache.write': row('write', 'remote-sessions-cache', 'src/hosts.js', ['_persistDiscovery']),   // B-574d (lane nl-paired, 主开发 r4752): the paired machines' last-known sessions, through the store writer (paced: a cache)
  'accounts.write': row('write', 'accounts', 'src/accounts.js', ['_save']),   // B-574d unit 1 (lane lg-store-writes, 主开发 r3455 / r3486): every save of accounts.json, through the store writer (a person's act answers after its landing)
  'mounts.write': row('write', 'mounts', 'src/mounts.js', ['_save']),   // B-574d «mounts-and-forwards» (lane nl-mounts, 主开发 r4796): every save of mounts.json, through the store writer (a person's act lands before it answers; a remount, a landing, the watchdog: off the loop, nothing when nothing changed)
  'machine-mounts.write': row('write', 'machine-mounts', 'src/machine-mounts.js', ['_save']),   // B-574d «mounts-and-forwards» (lane nl-mounts, 主开发 r4796): every save of machine-mounts.json but the boot's one-time ingest (a synced replace with its read-back), through the store writer
  'port-forwards.write': row('write', 'port-forwards', 'src/port-forward.js', ['_persist']),   // B-574d «mounts-and-forwards» (lane nl-mounts, 主开发 r4796): every save of port-forwards.json, through the store writer (a dial-in, the heal sweep, a restart with nothing new write nothing)
  'agent-door.write': row('write', 'agent-door', 'src/server/agent-listener.js', ['keepPort']),   // B-574d «doors-small-state» (lane nl-mounts, 主开发 r4867 / r4874): the agent door's kept port, through the store writer (its async road waits on the landing)
  'vnc.write': row('write', 'vnc', 'src/vnc.js', ['_record']),   // B-574d «doors-small-state» (lane nl-mounts, 主开发 r4867 / r4874): the Desktop's display record, through the store writer on every road (nothing written when only its time changed)
  'device-audit.write': row('write', 'device-audit', 'src/device-audit.js', ['askDevice']),   // B-48a4: the device-act ring's appends, through the store writer (THE ONE APPENDER)
  'journal-head.write': row('write', 'session-buffers/<session>.head', 'src/server/journal-head.js', ['keepOf']),   // B-54e3 THE KEPT HEAD (主开发 r14502): an ACP journal's cut head, through the store writer (an append ring, rank 1, 0600)
  'exit-audit.write': row('write', 'exit-audit', 'src/exit-proxy.js', ['_auditJournal']),   // B-48a4: the exit ring's appends, through the store writer (THE ONE APPENDER)
  'window-audit.write': row('write', 'window-audit', 'src/server/window-audit.js', ['askWindowAudit']),   // B-574d U1 (lane bl-windows, 主开发 r6673): the windows' audit (both engines' lines), through the store writer (THE ONE APPENDER, no ring)
  'connection-audit.write': row('write', 'connection-audit', 'src/server/connection-record.js', ['askConnectionRecord']),   // row B-2565 U4 (lane bl-windows, 主开发 r10857): the record of use (ids and codes), through the store writer (THE ONE APPENDER, a two-file ring)
  'vault-audit.write': row('write', 'vault-audit', 'src/server/vault-engine.js', ['askVaultAudit']),   // B-574d (主开发 r17941): the vault's audit, each use and each act (THE ONE APPENDER, no ring)
  'reading-archive.write': row('write', 'reading-archive', 'src/archive-roll.js', ['askArchive']),   // B-574d (lane bl-accounts, 主开发 r15071 / r15199): the refused usage readings' archive and the replaced window stamps' one — two files, a queue each (THE ONE APPENDER; the first's roll a rename after a landing)
  'usage-probe-log.write': row('write', 'usage-probe-log', 'src/server/usage-probe-log.js', ['askProbeLog']),   // B-574d (r15071): the raw /usage answers' ring (THE ONE APPENDER)
  'csp-reports.write': row('write', 'csp-reports', 'src/server/csp-reports.js', ['askReports']),   // B-574d (r15071): the page's policy reports, a two-file ring (THE ONE APPENDER; the browser's answer after the landing)
  'slot-transitions.write': row('write', 'slot-transitions', 'src/slot-transitions.js', ['askSlots']),   // B-574d (r15071 / r15081): which login a pool's credential named, each move (THE ONE APPENDER: an act, kept, rank 0 at the stop)
  'usage-attribution.write': row('write', 'usage-history/attribution', 'src/usage-history.js', ['askAttribution']),   // B-574d (r15071 / r15081): which account a conversation's requests are billed to, from when (as above)
  'usage-turns.write': row('write', 'usage-history/turns-<month>', 'src/server/turn-log.js', ['askTurns']),   // a turn's start and its end, beside the ledger (THE ONE APPENDER, at the writer's pace)
  'team-tasks.write': row('write', 'task-groups-archive/<group>/team-tasks.ndjson', 'src/server/team-tasks.js', ['askTasks']),   // what was done with a task of a team, a line an act (THE ONE APPENDER; the act waits for its landing)
  'usage-anchors.write': row('write', 'usage-anchors/anchors-<key>', 'src/usage-anchors.js', ['askAnchors']),   // B-574d (r15071 / r15081): a reading beside the ledger's cost since the last one (THE ONE APPENDER, at the writer's pace)
  // channel-store-off-loop (commit 1): the field-named doors through the store writer (it records each write's time here)
  'channels-adapters.write': row('write', 'channels/adapters', 'src/channel-store.js', ['adaptersUpdate']),
  'channels-outbox.write': row('write', 'channels/outbox', 'src/channel-store.js', ['outboxUpdate']),
  'channels-groups.write': row('write', 'channels/groups', 'src/channel-store.js', ['groupsUpdate']),
  'channels-aliases.write': row('write', 'channels/aliases', 'src/channel-store.js', ['aliasesUpdate']),
  'channels-wake-pace.write': row('write', 'channels/wake-pace', 'src/channel-store.js', ['paceSet']),   // lane lg-store-writes (B-0248 U3): the groups' wake-pace ledger — paced
  'channels-dispatch.write': row('write', 'channels/dispatch-ledger', 'src/channel-store.js', ['dispatchSet']),   // lane lg-store-writes (B-0248 U3): the dispatch ledger — an act
  'channels-audit.write': row('write', 'channels/audit', 'src/channel-store.js', ['auditAsk']),   // B-574d (主开发 r15483): the audit log, one line of work for the file, through the store writer (an append, no flush)
  'channels-people.write': row('write', 'channels/<account>/people', 'src/channel-store.js', ['peopleWrite']),
  'channels-cold-manifest.write': row('write', 'channels/<account>/cold/manifest', 'src/channel-cold-store.js', ['writeManifest']),   // B-f37d C1b: the born-cold archive's manifest, through the store writer (dark until C2)
  'channels-cold-segment.write': row('write', 'channels/<account>/cold/seg-<n>', 'src/channel-cold-store.js', ['landOne']),   // B-f37d C1b: a segment, ONE exclusive whole write through the store writer (dark until C2)
  'channels-purge-pending.write': row('write', 'channels/purge-pending', 'src/channel-store.js', ['pendingWrite']),   // 主开发 r2878: the purges begun and not finished, through the store writer (an act)
  'channels-search-memo.write': row('write', 'channels/<account>/search-memo', 'src/channel-store.js', ['searchMemoWrite']),   // B-360d r1360: the vendor-search memo, through the store writer (its thread makes the account's directory)
  'channels-old-mail.write': row('write', 'channels/<account>/old-mail', 'src/old-mail-files.js', ['oldMailWrite']),   // r9873 U3b (lane lg-providers): the older mails' run's state — its exceptions only, an exception landed before the next ask
  'channels-old-mail-owner.write': row('write', 'channels/<account>/old-mail.owner.<g>', 'src/old-mail-files.js', ['oldMailTake']),   // r9873 U3b: a generation of the run's owner — ONE exclusive create (one taker wins)
  'channels-feed-miss.write': row('write', 'channels/<account>/feed-misses', 'src/channel-store.js', ['feedMissWrite']),   // B-360d r1360: the change feed's miss memo, the same road
  'channels-lru.write': row('write', 'channels/attachments/<account>/lru', 'src/channel-store.js', ['lruSave']),   // B-0248 row 5 (r3322): the attachment ledger, through the store writer (its thread makes the account's folder)
  'channels-stamps.write': row('write', 'channels/poll-stamps', 'src/channel-store.js', ['oweStamps', 'stampsFlush']),
  'channels-stamps-journal.write': row('write', 'channels/poll-stamps-journal', 'src/channel-store.js', ['askJournal']),   // row B-e5ba (主开发 r18781): its lines and its fold, through the store writer
  'decision-memo.write': row('write', 'decision-memo', 'src/server/decision-engine.js', ['saveMemo']),   // through the store writer (lane lg-store-writes, B-0248 U1: the judge's memo — paced, the hub's own cache)
  'decision-usage.write': row('write', 'decision-usage', 'src/server/decision-engine.js', ['saveUsage']),   // through the store writer (lane lg-store-writes, B-0248 U1: the day's counter — money, an act)
  'decision-journal.write': row('write', 'decision-journal', 'src/server/decision-engine.js', ['journal']),   // B-0248's next part (r2417): the decision journal's lines and its trim, through the store writer (money: rank 0, urgent; a call's reservation lands before its ask)
  'desktop-apps.write': row('write', 'desktop-apps', 'src/desktop-serve.js', ['save']),   // through the store writer on the hub (lane lg-store-writes, 主开发 2026-11-20 03:10Z: the desktop app records — an act; the device agent writes at the call)
  'desktop-apps-hosts.write': row('write', 'desktop-apps-hosts', 'src/server/desktop-app-keeper.js', ['saveRemote']),   // B-0248 unit 3 (lane bl-loop-b, r3320 / r3651): the paired machines' file, through the store writer (off the loop; the keeper's stop flushes what is owed)
  'device-alerts.write': row('write', 'device-alerts', 'src/server/device-alerts.js', ['save']),   // through the store writer (lane lg-store-writes, 主开发 2026-11-20 03:10Z: the device alerts' dedup ledger)
  'trail.write': row('write', 'trail', 'src/server/trail.js', ['askTrail']),   // the book of decisions (data/trail.jsonl), through the store writer (THE ONE APPENDER, no ring)
  'grants.write': row('write', 'grants', 'src/server/grants-store.js', ['hand']),   // B-574d (lane lg-store-writes, 主开发 r17398 / r17625): who may use what, through the store writer — an act, 0600; a change that does not land leaves the narrower of before and after
  'automation-keys.write': row('write', 'automation-keys', 'src/server/automation-engine.js', ['hand']),   // B-574d (lane lg-store-writes, 主开发 r17761): what an automation key may do, through the store writer — an act, 0600; what does not land is taken back
  'automation-audit.write': row('write', 'automation-audit', 'src/server/automation-engine.js', ['askAudit']),   // B-574d (r17761 / r17773): its audit, one appender (src/device-audit.js); a line the disk refuses waits in memory, in its order
  'vault-run.write': row('write', 'vault-run', 'src/server/vault-run-door.js', ['hand']),   // B-574d (lane lg-store-writes, 主开发 r18248): which stored values agents may use in a run, through the store writer — an act, 0600, marked by the vault; what does not land is taken back
  'vault-grant-ends.write': row('write', 'vault-grant-ends', 'src/server/vault-run-door.js', ['endsSave']),   // through the store writer (bl-vault B-a14b, 主开发 r542: the grants that ended — kept across a restart, paced, 0600)
  'settings.write': row('write', 'settings', 'src/routes/persistence.js', ['writeSettings', 'settingsRefused']),   // through the store writer (lane lg-store-writes, B-574d, 主开发 r18248: the settings — an act, in force and answered at its landing; what does not land was never in force)
  'user-state.write': row('write', 'user-state', 'src/routes/persistence.js', ['writeUserStateFile']),   // through the store writer (lane bl-loop-b, B-0248 (c): the conversation list — an act, answered after its landing)
  'bookmarks.write': row('write', 'bookmarks', 'src/routes/persistence.js', ['writeBookmarks']),   // through the store writer (lane bl-loop-b, B-0248 (c): an act, answered after its landing)
  'custom-themes.write': row('write', 'custom-themes', 'src/routes/persistence.js', ['writeCustomThemes']),   // through the store writer (lane bl-loop-b, B-0248 (c): an act, answered after its landing)
  'layouts.write': row('write', 'layouts', 'src/routes/persistence.js', ['landLayouts']),   // through the store writer (lane bl-loop-b, B-0248 (a): the desktops — the release's 500 ms debounce, then an act)
  'layout-points.write': row('write', 'layout-points', 'src/routes/persistence.js', ['handPoint']),   // through the store writer (lane bl-loop-b, B-0248 (b): a rollback point and its header, each landed before what follows it)
  'sync-store.write': row('write', 'sync/<drafts | settings-sync | uploads-sync | stage-sync>', 'src/sync-store.js', ['_scheduleSave']),   // through the store writer (lane lg-recovery, 主开发 r3321, B-0248's first row: the synced stores' flush off the loop; a person's typing ranks first)
  'job-secrets-leftover.write': row('write', 'job-secrets.leftover', 'src/server/job-secrets-door.js', ['writeRec']),   // through the store writer (bl-vault B-ef1b, 主开发 r333: the record of the copies a move made or left — an act, 0600, landed before the seal it records)
  'turn-carry-outstanding.write': row('write', 'turn-carry-outstanding', 'src/turn-carry.js', ['save']),   // through the store writer (lane lg-store-writes, B-0248 U2: the outstanding deliveries — a mark an act, the rest paced)
  'browser-profiles.write': row('write', 'browser-profiles', 'src/server/browser-keeper.js', ['save']),   // through the store writer (lane lg-store-writes, B-0248 U5b: the keeper's registry — an act)
  'usage-shards.write': row('write', 'usage-history/events-<month>', 'src/usage-history.js', ['_walkAndAppend', '_appendMonth']), // B-574d (主开发 r15199): off the loop, in the shard's lane (src/usage-ledger-dedup.js ShardLanes times each append with its sync); the remote append is `_appendMonth` (the ingest's and a drained hold's)
  'usage-cursors.write': row('write', 'usage-history/_cursors', 'src/usage-history.js', ['_writeCursors']),   // through the store writer (lane hub-loop-stalls commit 2)
  'usage-rates.write': row('write', 'usage-anchors/rates', 'src/usage-estimator.js', ['_persistRates']),   // through the store writer (lane hub-loop-stalls commit 2; was untimed)
  'usage-cursors.read': row('read', 'usage-history/_cursors', 'src/usage-history.js'),
  'setting-holds.write': row('write', 'setting-holds', 'src/server/setting-holds.js', ['save']),   // through the store writer (lane setting-doors pick 2: a one-press change's hold, DURABLE before the value changes)
  'chat-attachments-link.write': row('write', 'chat-attachments/<conversation>/conversation', 'src/server/chat-attachments.js', ['writeLink']),   // through the store writer (lane chat-attachments-persist: which conversation a dropped file's folder belongs to)
  'usage-host-cursors.write': row('write', 'usage-history/_host-cursors/<host>', 'src/usage-hold-road.js', ['_writeHostCursor']), // lane ledger-dedup-law F2: the hub keeps each machine's usage cursor (r11: the hold road's file)
  'remote-jsonl.write': row('write', 'remote-jsonl/<host>/<transcript>', 'src/hosts.js', ['_landCacheWhole']),   // B-0248 unit 4 (lane bl-loop-b, r3320 / r3883): a remote transcript's whole cached copy, through the store writer (byRef, landed before its record)
  'remote-jsonl-meta.write': row('write', 'remote-jsonl/<host>/<transcript>.meta', 'src/hosts.js', ['_landCacheMeta']),   // B-0248 unit 4: its record (the .meta), after the bytes it names
  // lane ledger-dedup-law r8: no `usage-held.write` row — a hold's every write runs on its ASYNC road (src/usage-hold-road.js
  // `_holdIO` says one that waits, at the time); r4–r7 timed its appends here (`_holdWrite`, `_dropCompact`)
  'auto-cli-state.write': row('write', 'auto-cli-state', 'src/server/auto-cli-loop.js', ['saveState']),   // B-574d (主开发 r4732): the /usage pacing state, through the store writer — the spawn waits on its stamp's landing
  'cli-model-catalog.write': row('write', 'cli-model-catalog', 'src/server/cli-model-catalog.js', ['saveLedger']),   // B-574d (lane lg-text-legs-3): the model catalog's ledger, through the store writer
  'cli-models.write': row('write', 'cli-models', 'src/server/cli-models-door.js', ['save']),   // B-574d: the CLI models cache (0600), through the store writer — its answer the landing
  'cli-registration.write': row('write', 'cli-registration', 'src/server/cli-registration.js', ['save']),   // B-574d: the unregistered builds seen, through the store writer
  'otel-token.write': row('write', 'usage-history/otel-token', 'src/server/otel-ingest.js', ['create']),   // B-f276 family unit 2: the sign-in value written as the file's when its hold lifts not there or torn — through the store writer, 0600
  'channel-api-audit.write': row('write', 'channels/<cred>/api.ndjson', 'src/server/channel-api.js', ['auditJournal']),   // B-574d family 2 (lane card-door-in-chat, 主开发 r11417 / r11418): the channel API's audit ring, through the store writer (THE ONE APPENDER, src/device-audit.js journal)
  'telemetry.write': row('write', 'telemetry/events-*, central-*', 'src/telemetry.js', ['_journal']),   // B-574d (lane card-door-in-chat, 主开发 r11321 / r11376): the shards' appends, through the store writer (THE ONE APPENDER, src/device-audit.js journal)
  'telemetry-id.write': row('write', 'telemetry/.instance-id', 'src/telemetry.js', ['_instanceId']),   // B-f276 (r4721, lane lg-vault-stages): this life's id written as the file's when its hold lifts not there or torn — through the store writer
  'host-token.write': row('write', 'agentd/host-<id>.token', 'src/server/host-tokens.js', ['renew']),   // B-f276 (r4721): a fresh link token written over torn bytes kept aside — through the store writer, 0600
  'hub-run.write': row('write', 'hub-run.json', 'src/server/hub-memory.js', ['write']),   // 主开发 r12252 (lane hub-loop-stalls): the hub's mark (start facts, its last kept reading, a clean stop) — through the store writer only
  'otel-truth.write': row('write', 'usage-history/otel-truth', 'src/server/otel-ingest.js', ['create']),   // row B-360d: the stash's TRIM — a rewrite job on the store writer's thread, in order with its appends (was a renameSync on the loop)
  'otel-truth.append': row('write', 'usage-history/otel-truth', 'src/server/otel-ingest.js', ['create']),   // through the store writer (usage-cpu U4: was an appendFileSync per post)
  'otel-truth-pending.write': row('write', 'usage-history/otel-truth.pending', 'src/server/otel-ingest.js', ['create']),   // the spill: posts waiting behind the boot replay (usage-cpu U4), through the store writer
  'agent-tools.write': row('write', 'bin/<tool>', 'src/server/agent-tool-generators.js', ['landTool']),   // B-574d (r11073): the agent tools and their module copies land through the store writer (a new file beside and a rename)
  'agent-hooks-optout.write': row('write', '.agent-hooks-optout', 'src/server/agent-tool-generators.js', ['removeAgentHooks']),   // B-574d (r11073): the hook opt-out mark, awaited on disk before anything is removed
  'telemetry.read': row('read', 'telemetry/.instance-id', 'src/telemetry.js'),   // B-360d unit 2: the summaries' shard reads left the loop (their worker); the one read of the folder left on it is the instance id (once a life)
});
const NAMES = Object.freeze(Object.keys(STORES));

let on = false;
let unknown = 0;
let current = null; // the name a synchronous call is being made for (armed before it; a nested call restores its caller's)
const stats = new Map(); // name → { n, sum, max, buckets, win: {n, max, buckets}, minutes: [{m, max, n}] × 60 }

function bucketOf(ms) {
  for (let i = 0; i < BUCKETS_MS.length; i++) if (ms <= BUCKETS_MS[i]) return i;
  return BUCKETS_MS.length;
}
const zeros = () => new Array(BUCKETS_MS.length + 1).fill(0);
function statOf(name) {
  let s = stats.get(name);
  if (!s) stats.set(name, (s = { n: 0, sum: 0, max: 0, buckets: zeros(), win: { n: 0, max: 0, buckets: zeros() }, minutes: Array.from({ length: 60 }, () => ({ m: -1, max: 0, n: 0 })) }));
  return s;
}

/** One sample. Answers false (and counts it) for a name outside the closed list. */
function record(name, ms, at = Date.now()) {
  if (!Object.prototype.hasOwnProperty.call(STORES, name)) { unknown++; return false; }
  const v = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const s = statOf(name), b = bucketOf(v);
  s.n++; s.sum += v; if (v > s.max) s.max = v; s.buckets[b]++;
  s.win.n++; if (v > s.win.max) s.win.max = v; s.win.buckets[b]++;
  const m = Math.floor(at / 60000), slot = s.minutes[m % 60];
  if (slot.m !== m) { slot.m = m; slot.max = 0; slot.n = 0; }
  slot.n++; if (v > slot.max) slot.max = v;
  return true;
}

/** THE WRAPPER: runs fn synchronously and returns (or throws) what it does; when on, its duration is recorded. Its name
 *  is armed for the call's whole span while on (`armed()` — the witness's live line; the server turns it on at boot). */
function timedSync(name, fn) {
  if (!on) return fn();
  const was = current; current = name;
  const t0 = performance.now();
  try { return fn(); } finally { record(name, performance.now() - t0); current = was; }
}
/** The name armed now (the call in flight is made for it) | null. */
function armed() { return current; }

/** The slowest names of one kind over the last `windowMs` (max of the per-minute maxima), slowest first. */
function slowest({ now = Date.now(), windowMs = HOUR_MS, kind = 'write', limit = 3 } = {}) {
  const lo = Math.floor((now - windowMs) / 60000);
  const out = [];
  for (const [name, s] of stats) {
    if (STORES[name].kind !== kind) continue;
    let ms = 0, n = 0;
    for (const slot of s.minutes) if (slot.m > lo && slot.n) { n += slot.n; if (slot.max > ms) ms = slot.max; }
    if (n) out.push({ name, store: STORES[name].store, ms: Math.round(ms * 10) / 10, n });
  }
  return out.sort((a, b) => b.ms - a.ms || a.name.localeCompare(b.name)).slice(0, limit);
}

/** Lifetime counters per name (a copy). */
function snapshot() {
  const out = {};
  for (const [name, s] of stats) out[name] = { n: s.n, sum: Math.round(s.sum * 10) / 10, max: Math.round(s.max * 10) / 10, buckets: [...s.buckets] };
  return out;
}

/** The window since the previous take — {name: {n, max, buckets}} for names with samples — and a fresh window. */
function takeWindow() {
  const out = {};
  for (const [name, s] of stats) {
    if (!s.win.n) continue;
    out[name] = { n: s.win.n, max: Math.round(s.win.max * 10) / 10, buckets: s.win.buckets };
    s.win = { n: 0, max: 0, buckets: zeros() };
  }
  return out;
}

function enable(v = true) { on = !!v; }
function enabled() { return on; }
function unknownCount() { return unknown; }
/** Suites only: forget every sample. */
function reset() { stats.clear(); unknown = 0; }

module.exports = { timedSync, armed, record, enable, enabled, slowest, snapshot, takeWindow, unknownCount, reset, bucketOf, STORES, NAMES, BUCKETS_MS };
