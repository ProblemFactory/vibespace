'use strict';
/**
 * THE CHANNEL STORE — persistence primitives for `data/channels/`
 * (docs/design-communication-panel.zh.md §5 + §5.1).
 *
 * SHARED tier: `fs` and `path` only. It knows how bytes are laid out and
 * nothing at all about adapters, ACLs, policy or money.
 *
 *   data/channels/
 *     adapters.json                  atomic JSON — one record per connected adapter
 *     index.json                     atomic JSON — ONE in-process owner (§5.1)
 *     msgs/<adapterId>/<convId>.ndjson   APPEND-ONLY log, one ChannelRecord per line
 *     groups.json                    atomic JSON — agent groups (§22.5), ONE serialized owner
 *     msgs/groups/<groupId>.ndjson   a group's log: an ordinary append-only conversation log
 *     wake-pace.json                 atomic JSON — the groups' WAKE PACE ledger (r2): who woke whom
 *                                    when, pruned to its windows, so a restart forgets no floor
 *     dispatch-ledger.json           atomic JSON — THE DISPATCH LEDGER (lane worker-dispatch verify r1 ②): what each
 *                                    brief (sha256 of sender | worker | text) already did — compactAt / deliveredAt —
 *                                    so a retry after a restart replays instead of compacting and waking again
 *     poll-stamps.json               atomic JSON — each row's poll stamps (design 011 lane 2): the JOURNAL's
 *                                    COMPACTION (B-360d), written past the journal's bound, on a failed line and at
 *                                    close; poll-stamps.log = one line per stamp set, appended beside the loop (row
 *                                    B-e5ba: what a kill -9 takes on its way is polled once more), folded by the
 *                                    compaction that lands
 *     <file>.corrupt-<ts>            a JSON store that could not be read at boot, SET ASIDE with its
 *                                    bytes intact (r2) — never unlinked, never overwritten
 *     audit.ndjson                   APPEND-ONLY, rolled by DATE into archive/
 *     attachments/<adapterId>/<convId>/<sha1>  an attachment fetched ON DEMAND (2026-09-26,
 *                                    the aggregated IM): 0600, never executed, beside its
 *                                    `<sha1>.json` meta; attachments/<adapterId>/lru.json = the
 *                                    ACCOUNT's LRU ledger, evicted down to the budget the
 *                                    caller hands in (`channels.attachmentBudgetMB`)
 *     archive/                       archive-never-destroy
 *
 * THE INVARIANTS, each with its reason:
 *
 * 1. APPENDING IS O(1). The message log is NDJSON because rewriting a JSON
 *    array per arriving message turns a busy group into an I/O problem. The
 *    index — small, read on every render — stays atomic JSON.
 *
 * 2. DEDUP BY `(adapterId, convId, vendorId)`, held as a bounded in-memory set
 *    per OPEN conversation and rebuilt from the log's tail when needed. A
 *    replayed page (Lark's anchor semantics guarantee one at a boundary; a
 *    Gmail history replay produces them too) MUST be a no-op, never a
 *    duplicate row.
 *
 *    THE SET REMEMBERS A RECORD ONLY AFTER ITS BYTES ARE DURABLE (r2). This
 *    set's whole meaning is "the log already holds this", so adding to it
 *    before its write returns makes ONE transient write failure
 *    (ENOSPC, EIO, EDQUOT, or ENAMETOOLONG from a long percent-encoded vendor
 *    convId) a PERMANENT claim: the next pass reports `appended:0,
 *    duplicates:N`, the engine reads that as a complete pass and advances the
 *    anchor PAST messages that were never written. Silent, permanent message
 *    loss with no crash and no error — the exact opposite of invariant 4's
 *    promise that a crash costs at most a re-read. Duplicates WITHIN one batch
 *    are held in a local set that dies with the call.
 *
 *    AND A FAILED APPEND DROPS THE CACHED SET (r4 — the half of that rule r2
 *    stated backwards). "A failed append leaves no trace at all" was false:
 *    the write that threw may have landed a PREFIX of the batch, and those
 *    bytes are durable. The seal (r3, `appendLines`) recovers a prefix that
 *    stopped MID-record, but a prefix that stopped exactly on a record
 *    boundary — after a record's `}` (sealed into a valid line) or after its
 *    `\n` (nothing to seal) — is a complete record the log now holds while
 *    the live set still says "absent". So the SAME process re-offered the
 *    batch, appended that record again, and the append-only log served it
 *    twice for ever (`unread`/paging carrying a phantom message; no reader
 *    removes a line). A restart was already correct — the set is rebuilt
 *    from disk and `readTail` parses a final line without `\n` — which is
 *    exactly what says the mechanism is the stale LIVE set. Measured on the
 *    real store with `fs.writeSync` landing the prefix then throwing ENOSPC
 *    once: cut after `\n` and cut after `}` both served `v1,v2,v3,v4,v4,v5`
 *    and `countSince(0) === 6` for five records; the mid-record cut (the
 *    only shape r3's suite drove) was fine. Now `appendRecords` DELETES the
 *    conversation's cached set when the write throws, so the retry re-derives
 *    it from the log — byte-identical to the restart. The log is the ONLY
 *    witness to what a failed write landed; a set that outlives the throw is
 *    a guess dressed as a fact.
 *
 *    AND THE REBUILD REFUSES A LOG IT CANNOT READ (r5). The set's maker is the
 *    one reader whose answer writes bytes, and `readTail` answered every
 *    open/read error — EMFILE, EIO, EACCES, not only ENOENT — with an empty
 *    read; the empty set was CACHED, the next append wrote the re-offered
 *    batch as fresh, and a replayed boundary record (the shape Lark's anchor
 *    semantics guarantee) landed twice for ever. The rebuild runs on every
 *    conversation's first append after a boot, so the post-restart pass of
 *    every tracked conversation went through it. Now the rebuild
 *    (`dedupSetAsync`, off the loop since B-54e3): ENOENT is "no log yet", anything else
 *    throws out of `appendRecords` (the pass fails, the anchor stays, the
 *    retry re-reads) and nothing is cached. `countSince` stays lenient on
 *    purpose — it is a DERIVED number re-computed on the next pass, and it is
 *    asked inside the index owner's `update()` after the anchor has already
 *    moved in memory, where a throw would leave a half-applied update.
 *
 *    ONE LINE OF WORK A CONVERSATION (B-574d, 主开发 r15481): the log is written OFF THE LOOP, so its judging, its write and what the set
 *    learns are no longer one turn. Everything that writes a conversation's log — an append, an older page, a trim, a clear's road — goes
 *    through that conversation's one line (`inLine`): judged in the line, never at the ask, so two askers of one message write it once and
 *    each hears the truth; a rewrite takes the line for its start and for its end (what came meanwhile, the rename, the sets). The answer
 *    comes once the bytes are written. The side log (reactions, places) has a line of its own, always taken AFTER the message line.
 *
 * 3. ONE WRITER, ONE ORDER (§5.1), FOR *BOTH* ATOMIC JSON FILES. Every mutable
 *    per-conversation fact lives in ONE index, and two adapter passes are
 *    OVERLAPPING BY DESIGN (the scheduler is per-adapter single-flight, not a
 *    global mutex). `writeJsonAtomic` is atomic at the FILESYSTEM layer only;
 *    the read-modify-write AROUND it is not, so two passes that each read a
 *    snapshot and each write it back lose whichever landed first. That is
 *    verbatim the round-4 `codex-zst` delta defect — *read-then-write with a
 *    size taken before the read is a lost update waiting for the second
 *    caller* — and it is WORSE here, because a clobbered ANCHOR advance makes
 *    the next pass SKIP messages rather than re-read them. Hence
 *    `index.update(fn)`: ONE door, serialized on a promise chain, and there is
 *    deliberately NO "write the whole index back" call for anyone else to
 *    reach for.
 *
 *    `adapters.json` GETS THE SAME TREATMENT AND FOR THE SAME REASON (r2).
 *    It was the exact shape this invariant exists to eliminate — every caller
 *    re-parsed the file, mutated its own private copy and wrote the whole
 *    array back — so a failing adapter's persisted health (`lastPass`,
 *    `consecutiveFailures`) was wiped by a healthy neighbour's pass landing
 *    second, and the panel then drew a token-expired adapter as healthy. That
 *    row is the ONE honesty signal compensating for a static freshness chip,
 *    and in P1 the same file also holds `push.demotedAt` / `push.missRate` /
 *    `scan.hostFacts` — a clobbered demotion is §6.4's "a lane that lies about
 *    being active turns the fallback OFF". So: read ONCE at construction,
 *    `adapters.live()` hands back THAT object (never a fresh parse), and
 *    `adapters.update(fn)` is the only way bytes reach the disk.
 *
 * 4. THE CURSOR ADVANCES ONLY AFTER A COMPLETE PASS, inside the SAME
 *    serialized update that describes that batch. A crash mid-pass re-reads;
 *    it never skips. The order INSIDE that update is fixed: records land in
 *    the durable append-only log FIRST, the anchor moves in the index SECOND,
 *    the coalesced index flush LAST — so a crash anywhere costs at most a
 *    re-read, which invariant 2 absorbs.
 *
 *    r2's rule is about what the set may CLAIM; r4's is about what it must
 *    FORGET (see invariant 2's r4 paragraph): the two throw shapes it guards
 *    are a throw BEFORE the write (nothing landed — the set stays, r2) and a
 *    throw INSIDE it (a prefix landed — the set is dropped, r4).
 *
 * 5. RETENTION IS PER CONVERSATION. By default EVERY MESSAGE IS KEPT (row B-5ab4
 *    unit 2b: channels.retention = keep); the choice «bounds» keeps the last N
 *    records or M days, WHICHEVER IS SMALLER, with a 7-DAY FLOOR because the
 *    estimator is defined over the last 7 days. Trimming streams to a temp file
 *    and renames — never edits in place.
 *
 * 7. A DERIVED VALUE NEVER BECOMES A STORED FACT. `unread` / `hits7d` /
 *    `msgs7d` are cached in the index for render speed and are always
 *    re-derivable from the log and the read mark. (`convCaps` and
 *    `scan.hostFacts` are the two NAMED exceptions and they pay for it with a
 *    TTL — see src/channel-caps.js.)
 *
 * 8. A SIDE RECORD IS EVIDENCE ABOUT A MESSAGE, NEVER A MESSAGE (lane
 *    channel-threads, 2026-09-28). A reaction added or removed, a vendor's
 *    thread count — facts that CHANGE after a message was written — land in
 *    the conversation's SIDE log (`msgs/<adapterId>/~side/<convId>.ndjson`,
 *    one `validateSide` record per line, append-only, deduped by `sideKey`
 *    with the same remember-after-the-bytes / drop-on-a-throw / strict-rebuild
 *    discipline as the message log) and are FOLDED at read time
 *    (src/channel-reactions.js). The side log is not in `readTail`, not in
 *    `countSince` (unread), not in `search`, not in paging, not in the message
 *    log's dedup set — by construction: it is another FILE in a SUBDIRECTORY
 *    whose name (`~side`) no vendor id can spell (`safeSeg` escapes `~`), so a
 *    conversation named `x.side` can never collide with conversation `x`'s side
 *    log. The two logs share the account's directory and `trim()`, nothing
 *    else. SHARED tier: fs + path + the PURE record / reactions modules (the
 *    side key and the compaction fold are theirs).
 */
const fs = require('fs');
const { readExactSync, readWholeSync, readExact, readWhole: readWholeAsync } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const path = require('path');
const FC = require('./fd-close.js');   // B-15ac: the ONE close of a written file (a failed close said in the journal)
const { timedSync } = require('./timed-sync.js'); // PURE: the store-write clock (design 011 lane 1, store-timing)
const SR = require('./store-read.js'); // PURE: what ONE read of a store answers (B-f276 — a failed read is held, never set aside)
const SRH = require('./store-read-hold.js');   // B-f276 family (主开发 r3188): the store-read law's helper — each account's people memo
const SH = require('./store-hold.js'); // B-f276 1b (主开发 r809): THE STORE HOLD — one per family: the read, the hold, the ladder, the lift
const crypto = require('crypto');
const OldMailRun = require('./old-mail-run.js');   // r10010 (4) (PURE): the reserved name of a kept part — never adopted by the old-attachments move
const PC = require('./channel-index-pieces.js');   // row B-f37d A1: the one index file, read in pieces (PURE)
const { DEDUP_SETS_BYTES, DEDUP_SET_BYTES, DEDUP_ID_BYTES, DEDUP_PLACE_BYTES, cacheRow } = require('./cache-bounds.js');   // row B-5ab4 (主开发 r7288 (1), r7731): the dedup sets' bound, in the one place of constants (PURE)
const { sideKey, validateSide, isSystemRecord, asSystemRecord, isDraftRecord, asDraftRecord, isFileRow } = require('./channel-record.js');   // + the system pair: lane lark-system-records; + the draft pair: lane gmail-draft-not-a-message
// lane lark-threads (A1): THE PLACE PATCH's PURE rules (widen-only, the fold, the compaction) — imports only channel-record
const Thr = require('./channel-thread.js');
const { compactSide } = require('./channel-reactions.js');
// lane message-facts (B-f066): a message's `fx` lines (facts learned after it was stored) compact into ONE folded line
const { compactFactLines } = require('./channel-facts.js');
const { compactVersionLines } = require('./channel-revisions.js');   // PURE: a message's versions through the trim (lane channel-record-revisions)

/** Side-log dedup set bound per conversation (rebuilt from the whole side log on demand). */
const SIDE_DEDUP_MAX = 20000;
/** A reader stops after this many matching side lines (newest first). */
const SIDE_READ_MAX = 2000;
/** verify r1 (MONEY / the event loop): a side READ is the newest SIDE_READ_BYTES of the file, never the whole file
 *  (it used to read it whole, synchronously, on every page read and every broadcast fold — a 20 000-event storm on
 *  ONE message made every page read two 2.8 MiB reads on the loop, and nothing ever compacted the file: the
 *  compaction ran only inside a MESSAGE trim, which a reaction storm never causes). Past SIDE_COMPACT_BYTES an
 *  append COMPACTS the log in place (each message's lines folded into one snapshot + its newest thread stat — the
 *  same `compactSide` the trim uses), so the newest window holds every message's whole state. */
const SIDE_READ_BYTES = 2 * 1024 * 1024;
const SIDE_WINDOW_BYTES = 256 * 1024;   // B-54e3: one window of the side log read off the loop (its parse is one stretch of the loop)
const SIDE_COMPACT_BYTES = 1024 * 1024;
/** verify r1 (continued, MONEY / the event loop): a compaction's OUTPUT is bounded too — at most SIDE_KEEP_BYTES, the
 *  most recently changed messages kept (last in the file, inside the read window), the least recently changed
 *  FORGOTTEN (a list adapter re-reads them when a window shows them; the fold of what is kept stays exact). Before:
 *  a compacted log past SIDE_COMPACT_BYTES (5 000 messages' snapshots = 5.4 MiB) was re-read, re-parsed and
 *  re-written WHOLE on every append (43 ms per reaction event, 10.8 MiB read + 5.4 MiB written each), and every
 *  message whose lines sat before the newest SIDE_READ_BYTES was invisible to every read. Half the trigger, so the
 *  next compaction is ≥ SIDE_KEEP_BYTES of appends away (amortized O(1) per event) and the window always holds it all. */
const SIDE_KEEP_BYTES = SIDE_COMPACT_BYTES / 2;
// B-574d (主开发 r5834 (3)): the growth compaction's bound by the bytes a compaction KEPT never passes the read window — capped one
// SIDE_KEEP_BYTES below SIDE_READ_BYTES, so a log is compacted before any kept group falls outside every reader's window
const SIDE_WINDOW_CAP = SIDE_READ_BYTES - SIDE_KEEP_BYTES;
// B-574d (主开发 r5834 (1)): THE PACE of a synced rewrite no person's act asked for — the retention trim and the side log's growth
// compaction — hub-wide (the store is the hub's one): at most one every REWRITE_PACE_MS, never two in a row
const REWRITE_PACE_MS = 1000;
/** The side log's subdirectory under an account's message directory — `~` is never in a `safeSeg` output. */
const SIDE_DIR = '~side';
/** lane lark-threads (A1): conversations whose folded place patches stay cached (least recently read first out). */
const PLACE_CACHE_MAX = 500;
/** lane lark-threads (A1): place lines a side compaction keeps per conversation (the newest — they are folded into the
 *  message log at its next trim, so this bounds only a conversation that grows patches faster than it is trimmed). */
const PLACE_KEEP_MAX = 3000;

/** Decision 14 (RESTATED by row B-5ab4 unit 2b, 2026-11-30): EVERY MESSAGE IS KEPT by default (channels.retention = «keep», read by the
 *  channels engine at each trim); these bounds are the choice «bounds» — 90 days or 5,000 records, whichever is SMALLER, floor 7 days —
 *  and the store's own default for a caller that names no choice (trim / trimAsync without {keep}). */
const RETENTION_DAYS = 90;
const RETENTION_MAX_RECORDS = 5000;
const RETENTION_FLOOR_DAYS = 7;

/** Per-conversation dedup set bound. Rebuilt from the log tail on demand. */
const DEDUP_MAX = 8000;
/** …and the most bytes of a log read for one set (B-54e3, 主开发 r16194 (3)); one window of it is parsed in one stretch of the loop. Where the
 *  newest DEDUP_MAX messages are larger than this, a vendor's copy of one OLDER than what was read is stored a second time (the trim keeps
 *  5,000 or seven days; a poll's overlap is its newest page), and a PLACE offered for such a one is not written: `widenPlaces` answers it
 *  `unknown`, as one past the newest DEDUP_MAX. */
const DEDUP_READ_BYTES = 64 * 1024 * 1024, DEDUP_WINDOW_BYTES = 256 * 1024;
/** Bytes per WINDOW of a backward read (`readTail` seeks one window at a time
 *  until it has enough — r3; it used to read exactly one and stop). */
const FIND_SYNC_BYTES = 64 * 1024 * 1024;   // row B-5ab4 unit 2a: findRecord's synchronous walk reads at most the newest 64 MiB of a log
const TAIL_BYTES = 2 * 1024 * 1024;
const CATCH_UP_MAX = 200;   // B-9692 unit 3: a walk back from the newest ends with the page that reaches this many (the services' FIRST_INGEST_MAX): fewer were filed behind a newer one
const REACH_BYTES = 8 * 1024 * 1024;   // B-9692: how far readTailAsync reads on past `limit`: for a message as new as its caller knows of, or for a page's own messages behind old replies
/** B-dbe2 (主开发 r9003, r9135 (5)): the head of a kept formatted body read for an agent's read or a derived picture — the one bound,
 *  readHeadAsync's own (its callers pass none) */
const KEPT_BODY_HEAD_BYTES = 2 * 1024 * 1024;

/** Coalesced flush (the `JobManager` shape: memory is authoritative, disk is
 *  debounced, and SIGINT/SIGTERM flush). */
const FLUSH_DEBOUNCE_MS = 500;
const JOURNAL_DEBOUNCE_MS = 100;   // row B-e5ba: a pass's lines ride one append (half a second behind the last one at the earliest: src/store-pace.js); what a kill takes in it is polled once more
const FLUSH_INTERVAL_MS = 2000;
// The outbox keeps at most this many proposals on disk (terminal ones fall
// off oldest-first at write time; the audit log is the permanent record).
const OUTBOX_KEEP = 500;
// THE STATES THE BOUND MAY DROP (verify r3, 2026-09-27): every TERMINAL state of
// the outbox table — the same set src/channel-policy.js declares as
// TERMINAL_STATES (this store imports only fs/path, so the set is spelled here
// and test-channel-outbox pins the two equal). `withdrawn` was missing: an
// agent's withdrawals / replaces never left the file, and once they were all
// it held the bound dropped the owner's DECIDED records instead (540 withdrawn
// on disk, the ten rejections gone; the whole file rewritten on every write).
const OUTBOX_PRUNABLE = Object.freeze(['sent', 'failed', 'rejected', 'expired', 'withdrawn']);
// …AND THE ORDER THEY GO IN (verify r4, 2026-09-27): oldest-first ALONE let one
// agent's replace loop (each `--replaces` = one `withdrawn` record) push every
// OTHER drafter's decided records — the owner's own sent / rejected history —
// out of the store before a single withdrawal left it (measured: 520 replaces,
// the other drafter's 10 decided records all gone, 499 withdrawn kept). A
// record nobody decided goes first: an agent's own retraction, then a TTL
// expiry; what the owner decided (sent / failed / rejected) only after both
// are exhausted. Oldest-first within a rank; the audit log keeps every one.
const OUTBOX_PRUNE_RANK = Object.freeze({ withdrawn: 0, expired: 1, sent: 2, failed: 2, rejected: 2 });

const EMPTY_INDEX = () => ({ v: 1, conversations: {}, updatedAt: 0 });
// THE INCREMENTAL INDEX WRITE (lane channel-index-copy, B-f32b, 2026-10-03): index.json is written from cached
// chunks of INDEX_CHUNK rows; a write re-serializes only the chunks whose rows an update touched. Measured on a
// generated 50 274-conversation index (62 MB; userW's was 45 MB): the whole-file stringify cost 0.40–0.52 s of main
// thread every 2 s while anything changed. SWEEP_CHUNKS = the chunks re-checked per interval tick (a row changed
// outside `update()` reaches the disk within chunks / SWEEP_CHUNKS ticks, and is said — once, then at most every
// DRIFT_SAY_MS, so a hot writer past the door cannot flood the log).
const INDEX_CHUNK = 256;
const SWEEP_CHUNKS = 2;
const DRIFT_SAY_MS = 10 * 60 * 1000;
// B-dfa4 cut 3: THE ONE BUDGETED WALK. A first build over a big store's rows (the index's layout here; an account's due index
// and the boot's sweep in the engine) walked every row in ONE turn of the loop: 1.6 s / 1.2 s / 0.4 s on a store of 96 500
// rows (measured by the tree's loop-hold reader). A walk over at most WALK_SYNC_ROWS rows still runs in its caller's turn;
// a bigger one walks its items in SLICES of at most WALK_SLICE_MS by its own clock, a macrotask (setImmediate) between two
// slices, so the loop answers between them. Each caller states its snapshot and says what a reader gets before it lands.
const WALK_SYNC_ROWS = 4000;
const WALK_SLICE_MS = 25;
/** Walk `items` (the caller's STATED SNAPSHOT — an array) in slices, the first one a turn after the call: `fn(item, i)` for
 *  each; `alive()` is asked after each yield — false stops the walk (the caller knows why: closed, replaced, stale). `stats` (optional) counts the slices and
 *  keeps the longest (what a leg prints); `onSlice(i, what)` (a suite's) runs between two slices, awaited (`what` names the walk).
 *  → Promise<{ done, rows, slices, maxSliceMs, walkMs, busyMs }> (`walkMs` = from the call to its end, `busyMs` = its slices alone). */
async function walkSliced(items, fn, { sliceMs = WALK_SLICE_MS, alive = () => true, stats = null, onSlice = null, what = 'walk' } = {}) {
  const t0 = Date.now();
  let i = 0, slices = 0, maxSliceMs = 0, busyMs = 0;
  if (items.length) { await new Promise((r) => setImmediate(r)); if (!alive()) return { done: false, rows: 0, slices, maxSliceMs, walkMs: Date.now() - t0, busyMs }; }   // nothing of it in the caller's turn (a tick starting several)
  while (i < items.length) {
    const s0 = Date.now();
    do { fn(items[i], i); i++; } while (i < items.length && Date.now() - s0 < sliceMs);
    const ms = Date.now() - s0;
    slices++; busyMs += ms; if (ms > maxSliceMs) maxSliceMs = ms;
    if (stats) { stats.slices = (stats.slices || 0) + 1; if (ms > (stats.maxSliceMs || 0)) stats.maxSliceMs = ms; }
    if (i < items.length) {
      await new Promise((r) => setImmediate(r));
      if (onSlice) await onSlice(i, what);   // a suite's seam: what happens between two slices (a write placed there, awaited)
      if (!alive()) return { done: false, rows: i, slices, maxSliceMs, walkMs: Date.now() - t0, busyMs };
    }
  }
  return { done: true, rows: i, slices, maxSliceMs, walkMs: Date.now() - t0, busyMs };
}
/** `_`-prefixed keys are runtime-only — never on disk (both index writers use this replacer). */
const RUNTIME_KEYS = (k, v) => (k.startsWith('_') ? undefined : v);
// THE POLL STAMPS LEAVE THE ROW (design 011 lane 2, 2026-10-03): a pass that brought nothing changed nothing but these
// three instants, and stamping them into the row kept the index dirty on every poll — userW's 87 MB file rewritten whole
// about every 2.3 s. They live in a side file (poll-stamps.json, one line per conversation) flushed at most every
// the journal's compaction (B-360d: past its bound, on a failed journal line, at close), and the index's serializer omits them. They must still PERSIST: a row is due at
// `lastPollAt + cadence`, so losing them makes every conversation due at once after a restart (a long, metered re-poll
// — the vendor's budget paces it, and the store says it). A row that still carries them (an index written before this
// lane, or a write past the door) is read, and loses them where it is next serialized — no migration.
// THE JOURNAL (2026-10-03, the 2.369.203 heavy run's test-channels-e2e ⑰): a stamp a kill -9 took before its 120 s write
// read as "never polled" after the restart, and a restored window's open fetches such a row at once as the owner's —
// ahead of discovery (drain rule 12) — so a vendor refusing that first fetch (Retry-After 20 s) held every NEW
// conversation back for the whole wait. Each set is ONE line of poll-stamps.log — `[key, lastPollAt, lastScanAt,
// walkStartedAt]`, the key's whole triple (null = none): O(the change), never the index; the side file's write folds it
// (written whole once that rename has landed), a start replays it over the side file in order (the last line per key wins).
// The lines go through the store writer since row B-e5ba, those of a pass in one append (JOURNAL_DEBOUNCE_MS): a kill takes
// what is on its way, about half a second and the write itself (a storage that refuses: until the next try, a minute at most); a line it cut short is counted and said.
const STAMP_KEYS = Object.freeze(['lastPollAt', 'lastScanAt', 'walkStartedAt']);
// THE COMPACTION (B-360d, the coordinator's r1319 / r4414 — QUIET IS FREE): the journal is the record of every change; the side
// file is written only when the journal's bytes pass HALF the side file's bytes (at least `min`, at most `max`), when a journal
// line fails, and at close. Was: the whole side file every 120 s while any stamp moved — measured at the release 2.369.419 on a
// stand-in of 200 000 stamped keys: the bytes' build held the loop 170 ms at the median and 287 ms at the worst write (the write
// itself on the writer's thread, 18–23 ms there), every 120 s, growing with the keys. `max` bounds a start's replay. Its bytes are
// made in SLICES of at most STAMPS_SLICE keys, each its own turn. A journal append that FAILS asks the compaction at once: the
// side file is then behind by at most the writer's paced gap (store-pace's 30 s ceiling) and the slices — STAMPS_FAIL_BEHIND_MS.
const STAMPS_BOUND = Object.freeze({ min: 64 * 1024, max: 2 * 1024 * 1024 });
// B-5ab4 step 4 (主开发 r10121 (1)): THE ARRIVAL JOURNAL's bounds — at most this many logs (≈ 180 bytes each: its key, its count and instant,
// the map's entry — about 3.6 MB at most) and none older than a day; past either the oldest go and the journal's floor rises
const ARRIVALS_MAX = 20000, ARRIVALS_AGE_MS = 24 * 3600e3;
const STAMPS_SLICE = 20000;
const STAMPS_FAIL_BEHIND_MS = 30 * 1000;   // = src/store-pace.js MIN_GAP_CEIL_MS, the writer's longest paced gap (the SHARED store imports no pace module: test-channel-store-pins)
const NO_STAMPS = Object.freeze({});
/** The index's replacer: RUNTIME_KEYS, and a row's `lane` without the poll stamps (the belt — `serializeChunk` heals a
 *  row of them first; this catches one written between two serializations). */
const INDEX_KEYS = (k, v) => {
  if (k.startsWith('_')) return undefined;
  if (k === 'lane' && v && typeof v === 'object' && STAMP_KEYS.some((f) => hasOwn(v, f))) { const o = { ...v }; for (const f of STAMP_KEYS) delete o[f]; return o; }
  return v;
};

/** Atomic JSON write: tmp + fsync + rename through the ONE synced door (src/fd-close.js renameSynced) — row B-f37d A1 (主开发 r6677): it
 *  renamed an unsynced temp (the temp-rename census's OWED row of this file). `_`-prefixed keys are runtime-only. Its one product caller is
 *  no product caller since A1's follow (r6968 (1): the avatars' refusal goes through the async twin); the suites call it as the store's export. */
function writeJsonAtomic(file, obj, { mode = null } = {}) {
  const tmp = `${file}.tmp-${process.pid}`;
  // `mode` applies only when the temp is CREATED: a leftover temp of a crashed write (the door removes its own on a failure) is
  // removed first, so the file that lands carries the mode asked (the release chmod-ed the leftover)
  if (mode != null) { try { fs.unlinkSync(tmp); } catch { /* none left */ } }
  FC.renameSynced(tmp, file, JSON.stringify(obj, RUNTIME_KEYS, 1), { mode: mode == null ? undefined : mode, where: '[channels] a small store (writeJsonAtomic)' });
}

/** Two lists of buffers joined with `,\n` (the chunk separator) — the same byte stream? (a whole rebuild's equal-bytes
 *  check: chunk boundaries may move, the bytes are what is compared; no concatenated copy is made) */
function sameJoined(a, b) {
  const SEP = Buffer.from(',\n');
  const flat = (l) => { const o = []; l.forEach((x, i) => { if (i) o.push(SEP); o.push(x); }); return o; };
  const x = flat(a), y = flat(b);
  let i = 0, j = 0, oi = 0, oj = 0;
  for (;;) {
    while (i < x.length && oi >= x[i].length) { i++; oi = 0; }
    while (j < y.length && oj >= y[j].length) { j++; oj = 0; }
    if (i >= x.length || j >= y.length) return i >= x.length && j >= y.length;
    const n = Math.min(x[i].length - oi, y[j].length - oj);
    if (x[i].compare(y[j], oj, oj + n, oi, oi + n) !== 0) return false;
    oi += n; oj += n;
  }
}

/** One row of `conversations` exactly as `JSON.stringify(ix, RUNTIME_KEYS, 1)` prints it (depth 2), or null when the
 *  whole-file write would omit it. A JSON string never holds a raw newline, so re-indenting on '\n' is exact (a string
 *  pattern, never a /g regex: same bytes, one linear pass). */
function rowLine(key, value) {
  if (key.startsWith('_')) return null;
  const s = JSON.stringify(value, INDEX_KEYS, 1);
  return s === undefined ? null : `  ${JSON.stringify(key)}: ${s.replaceAll('\n', '\n  ')}`;
}
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/** B-360d unit 1: a row's FINGERPRINT — a 53-bit print (cyrb53, below) of its printed line (rowLine): what the store last PERSISTED of the row
 *  (the base's layout, or its last journal line), compared at every update's end (law 3: QUIET IS FREE — measured against
 *  the persisted bytes, never a «before» taken at the first touch: a road that changes a row and touches it after would
 *  read as unchanged and the change would never reach the journal). */
// B-360d unit 1: a row's PRINT — 53 bits (cyrb53, public domain): a false «quiet» is a 2⁻⁵³ chance a changed row
function fpOf(line) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < line.length; i++) { const c = line.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); }

/** An adapter/conversation id may not escape its directory. Channel ids come
 *  from vendors, so this is a boundary, not a formality. */
function safeSeg(s) {
  const v = String(s == null ? '' : s);
  if (!v || v === '.' || v === '..' || /[/\\\u0000]/.test(v)) throw new Error(`channel-store: unsafe id segment ${JSON.stringify(s)}`);
  return v.replace(/[^A-Za-z0-9._@:+-]/g, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'));
}

const dayStamp = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * Build the store. `dir` is `<dataDir>/channels`. `now` is injectable so the
 * retention and audit-roll rules are testable without a clock.
 */
/** B-360d unit 1 (law 8): THE ONE READER of the index family — the journal's lines replayed over a parsed index (`ix`, changed
 *  in place): the lines past its `actsSeq` (`held`), in seq order, a row not whole said, a top-level table of another type
 *  kept as the index's. The store's load uses it; so does every reader outside the store (readIndexFamily). → the lines
 *  applied ({seq, text}), the last seq, and the counts the load says. */
/** row B-f37d A1: the journal's lines — from its BYTES (a Buffer: each line decoded alone; a newline byte never sits inside a UTF-8
 *  character) or, for a caller that still holds text, from the string. */
function* journalLines(src) {
  if (Buffer.isBuffer(src)) {
    for (let s = 0; ;) { const e = src.indexOf(0x0a, s); if (e === -1) { if (s < src.length) yield src.toString('utf8', s); return; } yield src.toString('utf8', s, e); s = e + 1; }
  }
  yield* String(src || '').split('\n');
}
/** row B-f37d A1 (lane lg-providers): THE ONE INDEX FILE, READ IN PIECES — index.json through the splitter (src/channel-index-pieces.js) by
 *  readSync of 4 MB pieces on one fd: no string longer than one chunk of rows. → the hold's read: { parsed, value, print } (the print: the
 *  sha1 of the bytes) | { refused: {code, why} } (not JSON, not an index, a row or a table past its bound — said by name) | { error }. */
function readIndexPieces(file, opts = {}) {   // `opts`: the splitter's bounds — a suite's only (createChannelStore's indexPieces)
  let fd;
  try { fd = fs.openSync(file, 'r'); } catch (error) { return { error }; }
  try {
    const r = PC.splitAll((b) => readExactSync(fd, b, 0, b.length, null), opts);   // r7700 / r8661: the counted reader, sequential (the piece or the file's end)
    if (r.ok) return { parsed: true, value: r.doc, print: r.sha1, rows: r.rows };
    const code = r.why === 'row' ? 'a row past its bound' : r.why === 'top' ? 'a table past its bound' : r.why === 'shape' ? 'not the expected shape' : 'did not parse';
    return { refused: { code, why: r.words } };
  } catch (error) { return { error }; } finally { try { fs.closeSync(fd); } catch (e) { console.warn(`[channels] ${file}: its descriptor did not close (${(e && e.code) || (e && e.message) || e}) — its bytes were read`); } }
}
/** row B-f37d A1: a big family's READ AGAIN reads only the file's head and tail (the cheap check reads no more), off the loop. */
async function readEnds(file) {
  let fh = null;
  try {
    fh = await fs.promises.open(file, 'r');
    const { size } = await fh.stat();
    // r7700 / r7717: each piece WHOLE or «not read» (ESHORTREAD ⇒ this catch's { error }) — zeros past a short count were compared as the file's
    if (size <= 8192) { const b = Buffer.alloc(size); await readWholeAsync(fh, b, 0, size, 0, 'the index\'s ends'); return { text: b.toString('utf8') }; }
    const head = Buffer.alloc(4096), tail = Buffer.alloc(4096);
    await readWholeAsync(fh, head, 0, 4096, 0, 'the index\'s head'); await readWholeAsync(fh, tail, 0, 4096, size - 4096, 'the index\'s tail');
    return { text: `${head.toString('utf8')}\n${tail.toString('utf8')}` };
  } catch (error) { return { error }; } finally { if (fh) { try { await fh.close(); } catch (e) { console.warn(`[channels] ${file}: its descriptor did not close (${(e && e.code) || (e && e.message) || e}) — its head and tail were read`); } } }
}
/** r12339 (lane hub-loop-stalls): the replay's state, carried line by line — ONE body (replayLine) for the whole replay and for the
 *  index read in steps after the port opens (a slice of lines a loop turn) */
function replayState(held) { return { held, seq: held, last: held, replayed: 0, lines: [], skippedHeld: 0, unreadable: 0, wrongShape: 0, backwards: 0, partialRows: 0, wrongTop: 0 }; }
const replayKindOf = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
function replayLine(ix, st, line) {
  if (!line) return;
  let o = null; try { o = JSON.parse(line); } catch { o = null; }
  if (!o) { st.unreadable++; return; }   // not JSON: a line cut short
  if (!Number.isInteger(o.seq) || !o.rows || typeof o.rows !== 'object' || Array.isArray(o.rows) || Object.values(o.rows).some((row) => row !== null && (typeof row !== 'object' || Array.isArray(row)))) { st.wrongShape++; return; }   // round 3 (smaller 7): JSON, but not an act's line — said as such
  if (o.seq <= st.held) { st.skippedHeld++; return; }   // the index holds it already
  if (o.seq <= st.last) { st.backwards++; return; }      // out of order: never applied over a later act
  // round 4 (true words 5): the load SAYS a row that is not a whole conversation row (no key of its own — applied as
  // written, over the whole one) and a top-level table of another type than the index's own (NOT applied: the index's kept)
  for (const [k, row] of Object.entries(o.rows)) { if (row === null) delete ix.conversations[k]; else if (row && typeof row === 'object') { if (row.key !== k) st.partialRows++; ix.conversations[k] = row; } }
  if (o.top && typeof o.top === 'object') for (const [k, v] of Object.entries(o.top)) if (k !== 'conversations' && !k.startsWith('_')) { if (ix[k] !== undefined && replayKindOf(ix[k]) !== replayKindOf(v)) { st.wrongTop++; continue; } ix[k] = v; }
  st.lines.push({ seq: o.seq, text: line + '\n' }); st.last = st.seq = Math.max(st.seq, o.seq); st.replayed++;
}
const replayAnswer = (st) => ({ lines: st.lines, seq: st.seq, replayed: st.replayed, skippedHeld: st.skippedHeld, unreadable: st.unreadable, wrongShape: st.wrongShape, backwards: st.backwards, partialRows: st.partialRows, wrongTop: st.wrongTop });
function replayIndexJournal(ix, text, held) {
  const st = replayState(held);
  // row B-f37d A1: the journal is read as BYTES and handed here line by line — never one string of the whole journal
  for (const line of journalLines(text)) replayLine(ix, st, line);
  return replayAnswer(st);
}
/** r12339 (lane hub-loop-stalls, row B-f37d L1): THE INDEX READ IN STEPS, AFTER THE PORT OPENS — the SAME splitter as readIndexPieces
 *  (the same answer, the same refusals by name, the same streamed sha1 as the start's print), fed ONE piece a loop turn: the bytes come
 *  through async reads on one handle and a setImmediate stands between two pieces, so no turn holds more than one piece's parse.
 *  → readIndexPieces' answer ({ parsed, value, print, rows } | { refused } | { error }) with the read's facts { bytes, of, steps, maxStepMs },
 *  or { stopped } when `alive()` turned false (the hub stopped: nothing kept). `onStep({ done, of, pieceMs })` after each piece (never a field named `ms`: the wall-clock census reads product fields by NAME,
 *  and test-channel-drain's own fake-clock `act.ms` would read as this clock). */
const INDEX_STEP_BYTES = 1024 * 1024;
async function readIndexSteps(file, opts = {}, { pieceBytes = INDEX_STEP_BYTES, alive = () => true, onStep = null, clock = () => performance.now(), timed = (fn) => fn() } = {}) {   // `timed`: the store's timedSync around each step (its row's max is ONE step)
  let fh = null;
  try { fh = await fs.promises.open(file, 'r'); } catch (error) { return { error }; }
  try {
    const { size } = await fh.stat();
    const s = PC.createSplitter(opts);
    let pos = 0, steps = 0, maxStepMs = 0;
    for (;;) {
      if (!alive()) return { stopped: true, bytes: pos, of: size, steps, maxStepMs };
      const buf = Buffer.allocUnsafe(pieceBytes);
      const got = await readExact(fh, buf, 0, pieceBytes, pos);   // r7700: the hub's one counted reader — the piece asked, or fewer only at the file's end
      if (!got) break;
      if (!alive()) return { stopped: true, bytes: pos, of: size, steps, maxStepMs };
      const t0 = clock();
      timed(() => s.push(got === buf.length ? buf : buf.subarray(0, got)));
      pos += got; steps++;
      const pieceMs = clock() - t0; if (pieceMs > maxStepMs) maxStepMs = pieceMs;
      if (typeof onStep === 'function') { try { onStep({ done: pos, of: size, pieceMs }); } catch { /* a reader's tap */ } }
      if (s.failed() || got < pieceBytes) break;   // r7087: a refused document is read no further
      await new Promise((res) => setImmediate(res));   // THE STEP: the loop's turn between two pieces
    }
    const t1 = clock(); const r = timed(() => s.end()); const endMs = clock() - t1; if (endMs > maxStepMs) maxStepMs = endMs;
    const facts = { bytes: pos, of: size, steps, maxStepMs };
    if (r.ok) return { parsed: true, value: r.doc, print: r.sha1, rows: r.rows, ...facts };
    const code = r.why === 'row' ? 'a row past its bound' : r.why === 'top' ? 'a table past its bound' : r.why === 'shape' ? 'not the expected shape' : 'did not parse';
    return { refused: { code, why: r.words }, ...facts };
  } catch (error) { return { error }; } finally { try { await fh.close(); } catch (e) { console.warn(`[channels] ${file}: its descriptor did not close (${(e && e.code) || (e && e.message) || e}) — its bytes were read`); } }
}
/** B-360d unit 1 (law 8): the index family READ WHOLE by a reader outside the store (a migration, a census): index.json
 *  parsed, then its journal replayed — never index.json alone (it lags its journal by up to the bound). → the index object
 *  (null when neither index.json nor its journal is there). */
function readIndexFamily(dir) {
  const named = (e, file) => { try { e.file = file; } catch { } return e; };   // the refusal names the file that failed (r1542 (6))
  // row B-f37d A1: index.json read IN PIECES (never one string); its journal as bytes, by lines
  const r = readIndexPieces(path.join(dir, 'index.json'));
  let missing = false;
  if (r.error) { if (r.error.code === 'ENOENT') missing = true; else throw named(r.error, 'index.json'); }
  let acts = null;
  try { acts = fs.readFileSync(path.join(dir, 'index-acts.ndjson')); } catch (e) { if (!(e && e.code === 'ENOENT')) throw named(e, 'index-acts.ndjson'); }
  if (missing && acts === null) return null;   // no index family at all
  // row B-f37d A1 (主开发 r6728 (b)): a document that is not an index THROWS by name — it was handed back unreplayed, and the readers
  // with no engine (two migrations, the grants' migration) counted its rows as none and passed: a migration that throws runs again
  if (!missing && r.refused) throw named(Object.assign(new Error(`index.json is not an index this reader can take (${r.refused.code}): ${r.refused.why}`), { code: 'EINDEXSHAPE' }), 'index.json');
  const ix = missing ? { v: 1, conversations: {} } : r.value;   // a store whose index was never written whole: its journal alone
  replayIndexJournal(ix, acts || Buffer.alloc(0), Number(ix.actsSeq) > 0 ? Number(ix.actsSeq) : 0);
  return ix;
}

/** B-92fc follow (主开发 r3021 (1)): THE STORE's OWN FOLDERS under data/channels — ONE list, and every one of them is made from it
 *  (never an account's id: a purge mark naming one is a bad id, L6). The staged outbox files' folder is its module's own name, pinned equal. */
const OWN_FOLDERS = Object.freeze({ msgs: 'msgs', archive: 'archive', attachments: 'attachments', outboxFiles: 'outbox-files', files: 'files' });   // outboxFiles = src/channel-outbox-files.js DIR (a SHARED store imports no such module: test-channel-store-forget ⑫ pins them equal)
function createChannelStore({ dir, now = () => Date.now(), log = console, onWrite = null, writer = null, actsMaxBytes = 8 * 1024 * 1024, stampsBound = STAMPS_BOUND, stampsSlice = STAMPS_SLICE, stampsDebounceMs = undefined, walk = null, onLoopRead = null, heldRetry = null, indexPieces = null, indexSteps = null, indexStallMs = 30000, rewritePause = null, dedupSetsBytes = DEDUP_SETS_BYTES, dedupReadBytes = DEDUP_READ_BYTES, dedupStep = null, arrivalsMax = ARRIVALS_MAX } = {}) {   // indexPieces (row B-f37d A1): the splitter's bounds, a SUITE's (a wall stand-in) — the hub passes none
  // lane hub-loop-stalls commit 2: the index reaches the disk through THE STORE WRITER (its own thread; a pace stated for
  // the index's size) — a 21.7 MB index's rename held the owner's main loop 1.3 s median, 58 times in six hours
  const W = () => writer || require('./store-writer.js').storeWriter();
  // B-f37d C1b (lane bl-scratch, 主开发 r7298): EACH ACCOUNT's COLD ARCHIVE (data/channels/<account>/cold/, src/channel-cold-store.js) —
  // made here, never started here (a person's act does: kb-file-structure «WHO STARTS THE COLD STORE»): it reads nothing and makes no thread until then
  const cold = require('./channel-cold-store.js').createColdStore({ dir, writer: W, now, log, segOf: safeSeg });
  /** lane channel-threads: ONE hook every log writer calls AFTER its bytes are durable — `(adapterId, convId,
   *  {kind:'append'|'prepend'|'trim'|'side', fresh?, msgs?})` — so the engine's derived caches (the thread index,
   *  the message → conversation map) follow every writer, never a list of call sites. A throwing hook is logged. */
  const wrote = (adapterId, convId, what) => { if (!what || (what.kind !== 'side' && what.kind !== 'place')) { const b = dedupBuilds.get(`${adapterId}/${convId}`); if (b) b.written++; }   // r7288: a dedup build in flight reads again
    if (!what || (what.kind !== 'append' && what.kind !== 'side')) dropKeptTexts(adapterId, convId);   // B-dbe2 r9003: a conversation's kept-body texts go where its records are removed (the counts' rule)
    if (!what || (what.kind !== 'append' && what.kind !== 'side')) forgetCount(adapterId, convId); if (typeof onWrite !== 'function') return; try { onWrite(adapterId, convId, what); } catch (e) { try { (log.warn || console.warn)('[channels] store write hook threw:', (e && e.message) || e); } catch { } } };
  if (!dir) throw new Error('channel-store: dir is required');
  /** B-54e3 (主开发 r16194): a read of a conversation's files that HELD THE LOOP, told with its milliseconds (the hour's line counts them:
   *  src/server/loop-counts.js `read`): `logSet` = the set a writer judges by, made (dedupSetAsync: OFF the loop since the appends' cure, so its
   *  milliseconds are what the first message waited, never a hold) · `logRead` = every other synchronous read of a
   *  message log on the hub's roads, a call one read (`toldRead` at the export: the newest records, the count of the unread, one message by its
   *  id, the oldest) · `sideSet` = the side log's window read and parsed (the place patches, a trim's or a compaction's fold,
   *  never the rewrite) · `sidePage` = the side log read for the messages asked. A set over no record and a side log that is not there are no read */
  const loopRead = (name, t0) => { if (onLoopRead) onLoopRead(name, performance.now() - t0); };
  const toldRead = (fn) => (...a) => { const t0 = performance.now(); try { return fn(...a); } finally { loopRead('logRead', t0); } };
  const warn = (...a) => { try { (log.warn || log.log || console.warn).apply(log, a); } catch { } };
  /** row B-5ab4 unit 2a: a message log's handle that wrote nothing (a read, or the open that begins a log) closed ONCE — a failed close
   *  is said once (nothing written rides it; its descriptor may stay open), never swallowed (test-fd-close-census) */
  const sayHandleClose = (where, e) => warn(`[channels] ${where}: a message log's handle could not be closed (${(e && e.code) || 'error'}) — nothing was written through it`);
  // B-574d (lane nl-journals, 主开发 r5680): a file system that does no sync lands a synced replace — said ONCE a store (the door's own words)
  let noSyncSaid = false;
  const saySync = (w) => { if (!noSyncSaid) { noSyncSaid = true; warn(w); } };
  // r5834 (1): THE ONE PACE of the synced rewrites no person's act asked for — the engine's retention trim takes it before it stamps a
  // conversation's `trimmedAt` (a trim put off stays owed: no stamp), the growth compaction before it compacts (put off: the next append
  // past the bound asks again) — at most one every REWRITE_PACE_MS, the loop given back between them (each is its own turn's work)
  let lastRewriteAt = -Infinity;
  const rewriteTake = () => { const t = now(); if (t - lastRewriteAt < REWRITE_PACE_MS) return false; lastRewriteAt = t; return true; };
  const msgsDir = path.join(dir, OWN_FOLDERS.msgs);
  const archiveDir = path.join(dir, OWN_FOLDERS.archive);
  const indexFile = path.join(dir, 'index.json');
  const adaptersFile = path.join(dir, 'adapters.json');
  const auditFile = path.join(dir, 'audit.ndjson');

  const madeFirst = fs.mkdirSync(msgsDir, { recursive: true, mode: 0o700 });   // B-f276 1b: the first folder it made (undefined: every one was there)
  fs.mkdirSync(archiveDir, { recursive: true, mode: 0o700 });
  // THE STORE IS THE OWNING ACCOUNT'S ALONE (the owner, 2026-11-17): channel content — heads, bodies, attachments — stays
  // PLAIN at rest, as transcripts and the search index are; only an account's sign-in token and app secret are sealed (the
  // vault's channels key). So the store's folder is CLOSED to other OS accounts: the ROOT alone loses its group / other bits,
  // which closes everything under it — never a walk (an instance holds some 200 000 conversation files; a walk at the store's
  // start would hold the main loop). It only TAKES bits away (mode & 0o700): an owner's own bits are never granted, so a
  // read-only root stays read-only and the BLOCKED rung still holds. Asynchronous, never awaited by the open; already closed
  // = no chmod; a filesystem without modes (or one that refuses) is one line, never an error.
  const rootClosed = fs.promises.stat(dir)
    .then((s) => ((s.mode & 0o077) ? fs.promises.chmod(dir, s.mode & 0o700).then(() => true) : true))
    .catch((e) => { warn(`[channels] the store's folder was not closed to other accounts (${(e && e.code) || (e && e.message) || e}) — its files keep the modes they have`); return false; });

  // ── FAIL CLOSED ON AN UNREADABLE STORE FILE (r2, 2026-09-23 verifier: a truncated groups.json read as EMPTY with no log
  // line, and the first group verb overwrote it). A MISSING file is an empty store. THE STORE-READ LAW (B-f276, lane
  // bl-windows, through src/store-read.js storeAnswer): a READ that FAILED (EIO, EACCES, ETIMEDOUT, …) is NO ANSWER — the
  // family is HELD: nothing is set aside, nothing is written over, its door refuses every write by name (`blocked`), and
  // it is READ AGAIN off the loop (SR.retryDelay). A family whose caller hands an `adopt` (the six small ones) takes the
  // bytes in place when they read and its hold LIFTS by itself; the index and the poll stamps (the acts journal's replay,
  // the engine's live readers) are never swapped under a running hub: the read again SAYS the file reads now and it is
  // loaded at the next start. Only bytes that were READ and do not parse (or have the wrong shape) are corrupt: renamed
  // beside themselves as `<name>.corrupt-<ts>` — never unlinked — with ONE named log line, and the family starts empty (SUPERSEDED by
  // B-f276 1b: a file that cannot be read, torn bytes included, is HELD by its store hold — never renamed at a start; the one rename is
  // the damaged door's, a person's, under `<name>.damaged-<ts>`)
  // only once the bytes are safe; if even the rename fails the family is BLOCKED (its door refuses every write rather
  // than overwrite the only copy). `quarantined` names each (the channels engine files ONE "For you" item per entry).
  const quarantined = [];
  const holds = new Map();  // file → { fam } — the families held now (each its own store hold, read again by its ladder)
  const GROUP_FILES = new Set(['groups.json', 'wake-pace.json', 'dispatch-ledger.json']);   // the agent groups' families (their pause is the groups engine's, 1c)
  const famByFile = new Map();   // file → its family (filled at each family's read — before any write can run)
  let heldStopped = false;  // close() ran (its own flag: the index loads before `closed` is declared)
  const heldHooks = [];     // fn({ file, state: 'loaded' | 'reads-again' | 'emptied' | 'appeared', q }) — the engine's words and start passes
  const heldSay = (ev) => { for (const fn of heldHooks) { try { fn(ev); } catch (e) { warn(`[channels] a held-file hook threw: ${(e && e.message) || e}`); } } };
  // a held ledger read again: per key, the file's entries and this life's — arrays joined (a stamp in the file's window kept), else memory wins
  const unionBy = (file, mem) => { const out = { ...(file || {}) }; for (const [k, v] of Object.entries(mem || {})) out[k] = Array.isArray(v) && Array.isArray(out[k]) ? [...new Set([...out[k], ...v])].sort((x, y) => (x > y ? 1 : x < y ? -1 : 0)) : v; return out; };
  // B-f276 1b (主开发 r809): a BIG family (the index ~22 MB, the poll stamps) is never PARSED on the loop at a read again — the read
  // answered and its ends look like an object ⇒ «reads again», loaded at the next start (its whole parse runs there, as at any start)
  const cheapParse = (t) => { const x = String(t); if (/^\s*\{/.test(x.slice(0, 64)) && /\}\s*$/.test(x.slice(-64))) return {}; throw new SyntaxError('its ends are not one JSON object'); };
  const heldWords = (name, h, big) => (h.kind === 'damaged' && h.code === 'a row past its bound' ? `${h.why} — it is held: every change to it is refused until a person starts it empty (For you) or puts a good copy back`   // B-f37d A1 (r6728 (a)): the row by its key and its size
    : h.kind === 'damaged'
    ? `${name} could not be read as itself (damaged: its bytes are not the store) — it is held: nothing was set aside or written over, and every change to it is refused until a person starts it empty (For you) or puts a good copy back${big ? ' and restarts VibeSpace' : ''}`
    : `${name} could not be read (${h.kind}${h.code ? `, ${h.code}` : ''}) — it is held: nothing was set aside or written over, and every change to it is refused until it reads again${big ? ' (it is then loaded at the next start)' : ''}`);
  /** ONE FAMILY'S READ AT THE START, through its store hold (src/store-hold.js). `adopt` (the six small families) takes a read-again value
   *  in place; none (the index, the stamps) = loaded at the next start. → { value, blocked, held, missing, H, q, big, name, file } */
  function loadJsonFamily(file, valid, empty, adopt = null, print = false, pre = null) {   // `print` (主开发 r5920): keep a PRINT of the bytes the start read (the index's); `pre` (r12339): the index's read made in steps after the port opens — settled here as a start's read
    const name = path.basename(file), big = !adopt;
    let startRead = false;
    const fam = { value: undefined, blocked: null, held: false, missing: false, file, name, big, empty, adopt, valid, q: null, H: null, appearing: null };
    famByFile.set(file, fam);
    // row B-f37d A1: the INDEX (the family that keeps a print) is read IN PIECES at the start; every BIG family's read again reads only the
    // file's head and tail (the cheap check reads no more) — no read of the family is ever one string
    let piecesPrint = null;
    const readWhole = print ? (f) => { const r = pre || readIndexPieces(f, indexPieces || {}); piecesPrint = (r && r.print) || null; return r; } : null;   // r12339: `pre` — the read made in steps after the port opens, handed back as this start's read
    fam.H = SH.create({
      file, now, log: { warn: (m) => warn(m) },
      parse: (t) => (big && startRead ? cheapParse(t) : JSON.parse(t)),
      valid: (v) => (big && startRead ? true : valid(v)),
      ...(readWhole ? { readWhole } : {}), ...(big ? { readEnds } : {}),
      ...(heldRetry ? { silentMs: [], ladder: { firstMs: Number(heldRetry.firstMs) || 30000, maxMs: Number(heldRetry.maxMs) || 300000 } } : {}),
      onLift: (v) => liftFamily(fam, v),
    });
    let st;
    try { st = fam.H.readAtStart(); } finally { startRead = true; }
    const t0 = fam.H.takeText();   // 主开发 r2542: the start read's TEXT is not kept — the hold keeps it «until the caller takes it», and the store reads the value alone (index.json's whole text stayed for the store's life: twice the file's bytes a row of heap, measured)
    // 主开发 r5920: A START DOES NOT WRITE WHAT IT ONLY READ — of the text only its PRINT stays (a sha1, 40 hex: the r2542 heap law kept);
    // the index's first write of the life compares with it (prepareIndex: sameAsRead). A read that failed or found nothing keeps no print
    if (st === 'data') { fam.value = fam.H.answer(); if (print && piecesPrint) fam.print = piecesPrint; else if (print && typeof t0 === 'string') fam.print = crypto.createHash('sha1').update(t0, 'utf8').digest('hex'); return fam; }   // B-f37d A1: the print is the sha1 of the bytes the pieces read
    fam.readMissing = st === 'missing';   // B-f276 1c (r1143 (1)): own-only for the life until a read of this life saw the file
    if (st === 'missing') { fam.value = empty(); fam.missing = true; return fam; }
    const h = fam.H.held();
    fam.value = empty(); fam.held = true; fam.blocked = heldWords(name, h, big);
    fam.q = { file: name, to: null, why: `${h.kind}${h.code ? ` (${h.code})` : ''}`, kind: h.kind, at: now(), held: true, lifts: h.kind === 'damaged' ? 'a-person' : big ? 'next-start' : 'by-itself', groups: GROUP_FILES.has(name), readsAt: null, loadedAt: null };
    quarantined.push(fam.q);
    holds.set(file, { fam });
    // B-f276 1b (its read r1 M1): a DAMAGED big family lifts only by a person — the cheap parse after the start cannot tell its own torn
    // bytes from a good copy (ends that look like one object lifted it a second later, and the door answered «none» for ever)
    if (big && h.kind === 'damaged') fam.H.stop();
    warn(`[channels] ${fam.blocked}`);
    return fam;
  }
  /** the store hold's lift: the family reads again (a small one is taken in place; a big one is SAID, loaded at the next start) */
  function liftFamily(fam, v) {
    fam.H.takeText();   // r2542: a read again's text is not kept either (the hold set it before this lift)
    if (heldStopped || !holds.has(fam.file)) return;
    if (fam.big) {
      fam.q.readsAt = now(); fam.q.readsAs = 'data';
      warn(`[channels] ${fam.file} reads again — it is loaded at the next start of VibeSpace (never swapped under the running engine); until then it stays held`);
      heldSay({ file: fam.name, state: 'reads-again', q: fam.q });
      return;
    }
    holds.delete(fam.file);
    fam.value = v; fam.blocked = null; fam.held = false;   // the door opens FIRST: the adopt may write (pace / dispatch)
    try { fam.adopt(v); } catch (e) { warn(`[channels] ${fam.file}: its read-again value was not taken in: ${(e && e.message) || e}`); }
    fam.q.readsAt = fam.q.loadedAt = now();
    warn(`[channels] ${fam.file} reads again — loaded; its hold is lifted, changes to it are written again`);
    heldSay({ file: fam.name, state: 'loaded', q: fam.q });
  }
  /** THE MISSING LAW (主开发 r809) — ONE DOOR, THE WRITER'S: a family that read MISSING hands its whole writes as EXCLUSIVE creates until
   *  one lands (on the writer's thread: a link that refuses an existing file — src/store-writer-worker.js). A file that APPEARED since
   *  (a mount that came late) is never written over: the writer drops the change and says so; the family reads the file and KEEPS it
   *  (tookAppeared); a durable change's promise rejects by name (landed: store-appeared). → the writer's options for `file` */
  function firstWrite(file, onWritten) {
    const fam = famByFile.get(file);
    if (!fam) return onWritten ? { onWritten } : {};
    return { exclusive: !!fam.missing, ownOnly: !!fam.readMissing, onWritten: (ok, err) => {   // ownOnly: B-f276 1c (主开发 r1143 (1)) — never a rename over a file it has not read
      if (ok && fam.missing && !fam.appearing) fam.missing = false;
      else if (!ok && err && err.code === 'EEXIST' && (fam.missing || fam.readMissing)) tookAppeared(fam);
      if (onWritten) onWritten(ok, err);
    } };
  }
  /** a file that appeared since the start: read and KEPT (a small family takes it in place — its writes go again; a big one is held,
   *  «loaded at the next start», its writes refused — AT ONCE, no read of a file it will not load: its read r1 S5). ONE read a family (a
   *  second EEXIST while it runs waits for the same read). The folder changed under the store: a first start's empty copies list is
   *  listed again (its read r1 S4) */
  /** B-f276 1c (主开发 r1143 (2)): a family's COMPANION (the index's acts journal, the stamps' journal) that could not be read — any
   *  failure but «not there» — HOLDS its family, as its own file's failed read does (a big family: loaded at the next start) */
  function holdCompanion(fam, name, e) {
    if (fam.held) return;
    const code = (e && e.code) || 'EIO';
    fam.held = true; fam.blocked = `${name} (beside ${fam.name}) could not be read (${code}) — ${fam.name} is held: nothing was set aside or written over, and every change to it is refused until it reads at the next start`;
    fam.q = { file: fam.name, to: null, why: `unreadable (${name}: ${code})`, kind: 'unreadable', at: now(), held: true, lifts: 'next-start', readsAt: null, loadedAt: null };
    quarantined.push(fam.q);
    holds.set(fam.file, { fam });
    warn(`[channels] ${fam.blocked}`);
  }
  function holdAppeared(fam, came = null) {   // `came`: its round wp3niroz5 (2) — the COMPANION that came (the journal, the stamps log), named in every word
    fam.held = true; fam.blocked = came
      ? `${came} (beside ${fam.name}) appeared since the start (it is not the file this store made — or its storage does not keep file numbers stable) — ${fam.name} is kept as it is and loaded at the next start; every change to it is refused until then`
      : `${fam.name} appeared since the start (it was not there when it was read — or its storage does not keep file numbers stable) — it is kept as it is and loaded at the next start; every change to it is refused until then`;
    fam.q = { file: fam.name, ...(came ? { came } : {}), to: null, why: came ? `appeared since the start (${came})` : 'appeared since the start', kind: 'appeared', at: now(), held: true, lifts: 'next-start', readsAt: null, loadedAt: null };
    quarantined.push(fam.q);
  }
  function tookAppeared(fam, came = null) {
    if (fam.appearing) return fam.appearing;
    relistAside();
    if (fam.big) {
      holdAppeared(fam, came);
      fam.appearedAt = now();
      warn(`[channels] ${came ? `${came} (beside ${fam.file})` : fam.file} appeared since the start — kept as it is, ${fam.file} loaded at the next start; the change that found it was not made`);
      heldSay({ file: fam.name, state: 'appeared', q: fam.q });
      fam.appearing = Promise.resolve();
      return fam.appearing;
    }
    // B-f276 1c (round wwlskwphv): HELD for the length of its read — a change in that moment is refused by name, never taken in memory
    // and then dropped under the value that came
    const was = { blocked: fam.blocked, held: fam.held };
    fam.held = true; fam.blocked = `${fam.name} appeared since the start — it is being read now; this change was not made`;
    fam.appearing = (async () => {
      let read;
      try { read = { text: await fs.promises.readFile(fam.file, 'utf-8') }; } catch (error) { read = { error }; }
      const a = SR.storeAnswer(read, { valid: fam.valid });
      fam.held = was.held; fam.blocked = was.blocked;   // the read answered: taken in, or held below
      if (a && a.state === 'data') {
        fam.value = a.value;
        fam.missing = false; fam.readMissing = false;   // its own now (read in this life) — BEFORE the adopt (its read r1 S6: the pace's union is the adopt's own write; the writer hears `exclusive: false`)
        try { fam.adopt(a.value); } catch (e) { warn(`[channels] ${fam.file}: the file that appeared was not taken in: ${(e && e.message) || e}`); }
      } else holdAppeared(fam);
      fam.appearedAt = now();
      warn(`[channels] ${fam.file} appeared since the start — read and kept; the change that found it was not made`);
      heldSay({ file: fam.name, state: 'appeared', q: fam.q });
    })();
    return fam.appearing;
  }
  const appearedError = (fam) => Object.assign(new Error(`${fam.q && fam.q.came ? `${fam.q.came} (beside ${fam.name})` : fam.name} appeared since the start (or its storage does not keep file numbers stable) — ${fam.big ? 'it is kept as it is and loaded at the next start' : 'it is read and kept'}; this change was not made`), { code: 'store-appeared', status: 409 });
  /** THE DAMAGED DOOR (主开发 r809: torn bytes follow the store hold — held, ONE door): a person's choice to start a damaged family EMPTY:
   *  its bytes are set aside under a dated name (never deleted), the family starts empty IN PLACE (nothing of it was loaded — empty for
   *  empty, the index too), and its first write is the exclusive create. → { ok, state: 'pass' | 'none', aside? } */
  // THE FAMILY'S OTHER FILES (its read r1 M2 / S1): a family is more than its one file — the index's acts journal, the stamps' journal,
  // the outbox's attachment folders. The door sets them aside WITH it, under the same dated name (nothing deleted): a journal left
  // behind takes this life's acts (dropped as «backwards» at the next start, or its lines deleted by a compaction), and the files sweep
  // discards every folder of the proposals in the copy
  const COMPANIONS = Object.freeze({ 'index.json': ['index-acts.ndjson'], 'poll-stamps.json': ['poll-stamps.log'], 'outbox.json': [OWN_FOLDERS.outboxFiles] });
  const emptying = new Map();   // file → the press in flight (ONE at a time: a second press waits for the first's answer)
  async function startDamagedEmpty(fileName) {
    const fam = [...holds.values()].map((x) => x.fam).find((f) => f.name === String(fileName || ''));
    const h = fam ? fam.H.held() : null;
    if (!fam || !h || h.kind !== 'damaged') return { ok: true, state: 'none' };
    if (emptying.has(fam.file)) return emptying.get(fam.file);
    const run = (async () => {
      fam.H.stop();   // nothing lifts under the press: the person chose to start it empty
      const when = now(), suffix = `.damaged-${new Date(when).toISOString().replace(/[:.]/g, '-')}`;   // the hold's own dated name (src/store-hold.js setAside)
      const moved = [];   // the other files set aside so far — renamed BACK if the press cannot finish (its read r2 S1: never a split family)
      const back = async () => { for (const c of moved.reverse()) { try { await fs.promises.rename(path.join(dir, c + suffix), path.join(dir, c)); } catch (e) { warn(`[channels] ${fam.file}: its ${c} could not be put back from ${c + suffix} (${(e && e.code) || (e && e.message) || e}) — move it back by hand`); } } };
      for (const c of COMPANIONS[fam.name] || []) {
        try { await fs.promises.rename(path.join(dir, c), path.join(dir, c + suffix)); moved.push(c); }
        catch (e) {
          if (e && e.code === 'ENOENT') continue;
          warn(`[channels] ${fam.file}: its ${c} could not be set aside (${(e && e.code) || (e && e.message) || e}) — nothing was started empty; it stays held`);
          await back();
          return { ok: false, state: 'failed', code: (e && e.code) || 'EIO' };
        }
      }
      let aside;
      try { aside = await fam.H.setAsideAsync(when); }   // B-f276 1c (r1143 (3)): off the loop, the same dated name
      catch (e) {
        warn(`[channels] ${fam.file} could not be set aside (${(e && e.code) || (e && e.message) || e}) — nothing was started empty; it stays held, its other files put back`);
        await back();
        return { ok: false, state: 'failed', code: (e && e.code) || 'EIO' };
      }
      if (fam.name === 'adapters.json' && !asideNames.includes(path.basename(aside))) asideNames.push(path.basename(aside));   // B-f276 1b: the accounts' copy COUNTS in the key check (it may hold sealed sign-ins — never a value made over them)
      holds.delete(fam.file);
      fam.value = fam.empty(); fam.blocked = null; fam.held = false; fam.missing = true; fam.readMissing = true; fam.appearing = null;   // its first write: the exclusive create
      fam.readMissing = true; if (fam === psLoad) journalWas = journalRead = false;   // B-f276 1c: its first write (and the stamps' first journal open) is an exclusive create again
      if (fam === ixLoad) actsAtStart = false;   // B-f276 1c follow (judged): the index's journal moved aside with it — its next one is own-only too
      if (fam.adopt) { try { fam.adopt(fam.value); } catch (e) { warn(`[channels] ${fam.file}: its empty store was not taken in: ${(e && e.message) || e}`); } }
      if (fam.q) { fam.q.to = path.basename(aside); fam.q.loadedAt = now(); fam.q.done = true; }
      const besideIt = COMPANIONS[fam.name] || [];   // its companion files (index-acts.ndjson, poll-stamps.log, the outbox's folder): code names
      warn(`[channels] ${fam.file} was damaged — a person started it empty; its bytes were set aside as ${aside}${besideIt.length ? ` (its ${besideIt.join(', ')} beside it, set aside with the same suffix)` : ''} — nothing deleted`);
      heldSay({ file: fam.name, state: 'emptied', q: fam.q });
      return { ok: true, state: 'pass', aside: path.basename(aside) };
    })().finally(() => { emptying.delete(fam.file); });
    emptying.set(fam.file, run);
    return run;
  }

  // THE ACCOUNTS' SET-ASIDE COPIES (主开发 r459, B-f276 unit 1): torn bytes of adapters.json set aside may hold sealed
  // sign-ins the store's value opens — the key-file law's check counts them (never a value made over them). Listed ONCE
  // at the start, off the loop, only beside the file (never a walk); `null` until listed = unknown (the check: holds).
  const asideNames = [];
  // B-f276 1b: a store whose MESSAGE folder this start made has never run in this folder — and a copy is made only by a store that ran
  // there (its own start's set-aside in a release before 1b, or the damaged door): its list is KNOWN EMPTY at once, by the start's own
  // mkdir answer (no read) — a first start's sign-in is never refused as «unknown»; any other start lists them off the loop (r459)
  const firstStart = !!madeFirst;
  let asideListed = firstStart;
  let asideTries = 0;
  const listAside = () => fs.promises.readdir(dir).then((names) => { for (const n of names) if ((n.startsWith('adapters.json.corrupt-') || n.startsWith('adapters.json.damaged-')) && !asideNames.includes(n)) asideNames.push(n); asideListed = true; })   // B-f276 1b: + the damaged door's copies
    .catch((e) => {
      if (e && e.code === 'ENOENT') { asideListed = true; return; }
      if (!asideTries) warn(`[channels] the accounts' set-aside copies were not listed (${(e && e.code) || (e && e.message) || e}) — no store value is made until they are; listed again`);
      if (heldStopped) return;
      const t = setTimeout(listAside, SR.retryDelay(++asideTries, heldRetry || undefined)); if (t.unref) t.unref();
    });
  if (!firstStart) listAside();
  let relisted = false;
  function relistAside() { if (!firstStart || relisted || heldStopped) return; relisted = true; asideListed = false; listAside(); }   // B-f276 1b (its read r1 S4): unknown again until listed — it holds

  /** A BLOCKED family's refusal (r3): a typed Error the routes answer as
   *  `503 {error, code:'store-blocked'}` — the panel words the code, the
   *  message names the file. */
  const blockedError = (msg) => { const e = new Error(msg); e.code = 'store-blocked'; e.status = 503; return e; };

  const validIndex = (v) => v && typeof v === 'object' && v.conversations && typeof v.conversations === 'object';
  // r12339 (lane hub-loop-stalls, row B-f37d L1 — 主开发 r12337 / r12339): THE INDEX READ IN STEPS AFTER THE PORT OPENS. A store made with
  // `indexSteps` (the hub's wiring) reads nothing here: its index family starts READING — held, its words its own («being read»), lifted by
  // itself at the landing of THIS start — and readIndex() (a step of the listen) reads it a piece a loop turn, then LANDS it: the work below
  // that needs the index runs then, in this order. NOT READ IS NEVER EMPTY: while READING every reader of the index refuses by name (the API's
  // guard, `notReading`), never false / null / {} / [] / 0 from the empty map. Without `indexSteps` (every suite, and the rollback seam
  // VIBESPACE_CHANNELS_INDEX_AT_START=1) the index is read here, in one call, as before.
  const MB = (b) => (Number(b) / 1048576).toFixed(1);
  // r12348 M2: the words stay TRUE — no «in a moment»; a read that has not moved past indexStallMs says so, with since when
  const clockOf = (at) => { const d = new Date(Number(at) || 0); return [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()].map((n) => String(n).padStart(2, '0')).join(':') + ' UTC'; };
  // r12632 s1: the stalled words name the ACT (the storage; the read goes on by itself once it answers); a read NEVER ASKED (a start step
  // failed before it) is said by its own words, with its act (restart)
  // r12642: a FAILURE KNOWN (the start's own step caught it: index.notRead) says «failed» with its act; by TIME alone (the watch past its
  // bound, nothing failed that the hub knows) only what is known: this start has not reached the read since when
  const readingWords = (r) => (r && r.failed
    ? 'the channels did not start: a step of this start failed before the list of conversations was read — restart VibeSpace'
    : r && r.notAsked
    ? `the channels are starting: this start has not reached the read of the list of conversations since ${clockOf(r.since)} — nothing is fetched or sent until it is read. Try again once it is read.`
    : r && r.stalledSince
    ? `index.json is being read after the start, and its read has not moved since ${clockOf(r.stalledSince)}${r.of ? ` (${MB(r.done)} of ${MB(r.of)} MB)` : ''}: the storage that holds VibeSpace's data has not answered this read — check it (a network folder, a disk); the read goes on by itself once it answers, and every change to it is refused until then. Try again once it is read.`
    : `index.json is being read after the start${r && r.of ? ` (${MB(r.done)} of ${MB(r.of)} MB)` : ''} — every change to it is refused until it is read. Try again once it is read.`);
  function readingFamily() {
    const fam = { value: EMPTY_INDEX(), blocked: null, held: true, missing: false, file: indexFile, name: 'index.json', big: true, empty: EMPTY_INDEX, adopt: null, valid: validIndex, q: null, H: null, appearing: null, reading: { done: 0, of: null, since: now(), steps: 0, maxStepMs: 0, movedAt: now(), stalledSince: null } };
    fam.blocked = readingWords(fam.reading);
    // never in `quarantined` (no For-you item: a start that reads is no hold) nor in `holds` (no ladder): it lifts at its own landing
    fam.q = { file: 'index.json', to: null, why: 'being read after the start', kind: 'reading', at: now(), held: true, lifts: 'by-itself', groups: false, readsAt: null, loadedAt: null };
    famByFile.set(indexFile, fam);
    return fam;
  }
  // r12632 s1: THE STALL WATCH STANDS FROM THE CREATION (it was armed inside the read: a start step that threw before the read was asked
  // left the reading words with no «since» for good). Past indexStallMs: a read never asked is said so (its own words, the journal once); a
  // read asked that has not moved since its last piece says since when. The pages are told (the engine's redraw). It ends with the read, or
  // at the store's close
  let indexAsked = false, readingWatch = null;
  // r12632 R2 / r12642: THE LANDING IN TWO TURNS — turn A swaps the index in and runs the registry's landing pass (onLandingPass) in the
  // same call; turn B, one turn later, says `loaded` (the engine's start). Between them the store keeps its reading answer: its readers
  // and its update refuse with the reading's words, reading() answers, heldOf names index.json — so no door meets an index the pass has
  // not run over, and no engine door meets an engine whose start has not run. Open to the pass while it runs (passOpen) and to the
  // SYNCHRONOUS body of an update the pass made (passBody, r12738 t4: an accepted act's own reads — never past an await in it)
  let landingHold = null, passOpen = false, passBody = false;
  const landPasses = [];
  const holding = () => !!landingHold && !passOpen;
  function armReadingWatch(fam) {
    let stallSaid = false, notAskedSaid = false;
    const w = setInterval(() => {
      const rr = fam.reading; if (!rr || ixLoad !== fam || closed) { clearInterval(w); return; }
      if (now() - rr.movedAt < indexStallMs) return;
      if (!indexAsked) {
        if (rr.notAsked || rr.failed) return;   // a step that failed before the read said it by its own words (notRead)
        rr.notAsked = true; fam.blocked = readingWords(rr);
        if (!notAskedSaid) { notAskedSaid = true; warn(`[channels] this start has not reached the read of index.json since ${clockOf(rr.since)} (the store was made then) — the channels wait for it`); }
        heldSay({ file: 'index.json', state: 'reading-stalled', q: null });
        return;
      }
      if (rr.stalledSince) return;
      rr.stalledSince = rr.movedAt; fam.blocked = readingWords(rr);
      if (!stallSaid) { stallSaid = true; warn(`[channels] the index read has not moved since ${clockOf(rr.stalledSince)} (${MB(rr.done)} of ${MB(rr.of || 0)} MB read) — the channels wait for it; nothing else is asked`); }
      heldSay({ file: 'index.json', state: 'reading-stalled', q: null });
    }, Math.max(250, Math.min(5000, Math.floor(indexStallMs / 4))));
    if (w.unref) w.unref();
    return w;
  }
  let ixLoad = indexSteps ? readingFamily() : timedSync('channels-index.read', () => loadJsonFamily(indexFile, validIndex, EMPTY_INDEX, null, true));
  let ix = ixLoad.value;
  if (ixLoad.reading) readingWatch = armReadingWatch(ixLoad);   // r12632 s1: from the creation
  /** r12339: while READING, a reader of the index is refused by name (a 503 'store-blocked' with the reading's words and facts) */
  const notReading = (what) => {
    if (ixLoad.reading) { const e = blockedError(`${what} was refused: ${ixLoad.blocked}`); if (!ixLoad.reading.failed) e.reading = { done: ixLoad.reading.done, of: ixLoad.reading.of }; throw e; }   // r13248: a failed start (restart) carries no reading fact — no read to wait for
    if (holding() && !passBody) { const e = blockedError(`${what} was refused: ${landingHold.words}`); e.reading = { done: landingHold.r.done, of: landingHold.r.of }; throw e; }   // r12642: the hold to the loaded word
  };
  const notReadingOr = (what, fn) => (...a) => { notReading(what); return fn(...a); };
  const notReadingAsync = (what, fn) => (...a) => { try { notReading(what); } catch (e) { return Promise.reject(e); } return fn(...a); };

  let dirty = false;
  // lane lg-group-parents (B-526c r937, MUST 1): the conversation rows BORN since the index file last LANDED — rows the disk's
  // index does not list yet. A person's or an agent's grain write on such a conversation keeps the index's durable write before
  // its answer (the act's journal line carries the row whole), so a stop inside the pace never leaves an act whose row the
  // boot's completion cannot find. `landed(key)` asks; a landing clears what it carried (the set at the write's produce)
  // B-360d FOUND HOLDER 1 (lane bl-loop-b, 主开发 r4598 / r4690): each birth carries a GENERATION in place of the set a produce copied
  // (a pass over every row born since the last landing, in the produce's turn) and the landing walked (a second pass). The produce
  // notes the generation it carries (`carriedGen`, one number); a landing that SUCCEEDS moves the landed mark to it (`landedGen`, one
  // number); a failed one moves nothing, so nothing is merged back. A row born after the produce has a later generation, so the next
  // produce carries it; a row purged and born again after the produce is a new birth (r1040, r1850 (1): it stays unlanded); a row gone
  // meanwhile is judged by the map's own key, as landed() did. The entries a landing covered are dropped by a sliced sweep (counted)
  const unlanded = new Map();   // key → its birth's generation (the rows born since the index file last LANDED)
  let bornGen = 0, carriedGen = null, landedGen = 0;
  const isUnlanded = (k) => { const g = unlanded.get(k); return g !== undefined && g > landedGen; };
  const landedStats = { sweeps: 0, dropped: 0 };
  let sweepIt = null;   // the sweep's live iterator over `unlanded` (a Map's own: entries deleted or added meanwhile are safe)
  const UNLANDED_SWEEP_STEP = 2000;
  let sweepAgain = false;   // a landing came while the sweep ran
  function sweepLanded() {
    if (closed) return;
    if (sweepIt) { sweepAgain = true; return; }   // r4885: a landing while the sweep runs — it starts again at its end (the slice already past held entries this landing covered)
    sweepIt = unlanded.entries(); landedStats.sweeps++;
    const step = () => {
      if (closed) { sweepIt = null; return; }
      for (let n = 0; n < UNLANDED_SWEEP_STEP; n++) {
        const r = sweepIt.next();
        if (r.done) { sweepIt = null; if (sweepAgain) { sweepAgain = false; sweepLanded(); } return; }
        const [k, g] = r.value;
        if (g <= landedGen) { unlanded.delete(k); bornSeq.delete(k); landedStats.dropped++; }
      }
      setImmediate(step);
    };
    setImmediate(step);
  }
  // B-360d unit 1 × B-526c (主开发 r1765): a born row rides its journal line — `bornSeq` = the seq of the FIRST line that carried
  // this birth; the row lands when an append or a compaction holding that line lands (actsWritten), or a whole write that carried
  // it lands (indexWritten). A row born again (purged inside the pace) needs its NEW line: a birth resets it
  const bornSeq = new Map();

  // ── A PERSON'S ACTS LIVE IN A SMALL FILE OF THEIR OWN (lane hub-loop-stalls commit 2, the coordinator's freeze item 2) ──
  // The index (22 MB at the owner's scale) is written at the pace stated for its size (~11 s apart); a person's act, a
  // decision or a billing record must not wait that long, nor cost 22 MB a click. A durable update journals ONLY what it
  // touched — its rows (as the index would print them) and the top-level tables when they changed — as one line of
  // index-acts.ndjson, `{seq, rows: {key: row | null}, top?}`, written NOW through the store writer (a small whole-file
  // write: temp + rename, off the loop); its promise resolves when that line is on disk. The index records the last act
  // it holds (`actsSeq`); the load replays the lines past it, in order; a written index drops its acts from the journal.
  // An act that reached the WHOLE map (an account's policy, a removal) writes the index itself, durable.
  const actsFile = path.join(dir, 'index-acts.ndjson');
  let actsAtStart = false;   // B-f276 1c: the journal was there at the start (an index read missing writes it own-only only when it was not)
  const actsOwn = () => ({ ownOnly: !!ixLoad.readMissing && !actsAtStart, onWritten: actsWritten });   // B-f276 1c (r1143 (1)): the journal under the index's law
  // THE JOURNAL IS APPEND-ONLY (round 2, law C iii): an act appends ITS line (fsynced, through the writer's thread) — the
  // bytes an act writes never grow with the acts before it; several acts in flight ride one append. A written index that
  // holds them makes the journal owe a COMPACTION (one small whole-file rewrite keeping only the lines past it). The
  // journal has a stated bound (ACTS_MAX_BYTES): reaching it is said and makes the index's own write urgent (it folds the
  // journal); while the index cannot be written the journal keeps growing by each act's own bytes — linear, said.
  const ACTS_MAX_BYTES = actsMaxBytes;   // 8 MB (a suite states a smaller one)
  // B-360d unit 1 (the ruling wi1q6956v, 主开发 r1312): EVERY change rides this journal; index.json is owed only by the
  // journal's bound, a change that reached the whole map, a BURST (law 4: one update whose changed rows pass the same bound —
  // past BURST_ROWS touched rows it is not even compared: a whole write, as `whole` is) or a stop
  // law 4's bounds: the changed rows' lines past the journal's bound (8 MB), or more TOUCHED rows than BURST_ROWS — never
  // compared (the update's end compares each touched row's line in its own turn; measured on the test machine at ~800-byte
  // rows: 1 536 rows 31 ms quiet / 43 ms changed, 4 096 rows 89 / 149 ms, 16 384 rows 317 ms — over the loop's 250 ms law;
  // past the bound the road is the whole write, as the release made for every update)
  // r1542 (7): THE ROW BOUND COUNTS ROWS, NOT BYTES — a row of several KB (big watcher maps) weighs more than the ~800 bytes
  // measured, so the compare of 4 096 such rows can take longer than the 149 ms above; and a change that touches more rows than
  // the bound is a whole write — a sign-in change on an account past 4 096 rows whose caps all change (rejudgeConvCaps) is one:
  // lawful (the release made every update one). The loop's 250 ms law is per MACROTASK: updates chained without I/O between
  // them run their ends in one turn, and their compares add up.
  const BURST_BYTES = ACTS_MAX_BYTES, BURST_ROWS = Math.max(64, Math.min(4096, Math.floor(ACTS_MAX_BYTES / 512)));
  const rowFp = new Map();   // key → fingerprint of its persisted line (set by serializeChunk and by a journaled line)
  let fpReady = false;       // every row's fingerprint known (the layout landed once): before, a touched row counts as changed
  let actSeq = Number(ix.actsSeq) > 0 ? Number(ix.actsSeq) : 0, actLines = [], pendingActsSeq = 0, actsReplayed = 0;
  let appendedSeq = 0, journalBytes = 0, compactOwed = false, actsOverSaid = 0;
  // 主开发 r12416 / r12423 — THE DEBT A COMPACTION CLEARS IS ONLY THE ONE IT COVERS: `compactGen` moves at every index landing that drops
  // lines; a compaction carries the generation its bytes were made at, and its landing clears the debt only when none moved since. Was: a
  // compaction MADE before an index landing (on the append lane, parked behind the index's write on the whole-file lane) landed after
  // it and cleared the debt that landing owed — the lines the index holds stayed in the file, and the count read under it
  let compactGen = 0;
  // B-360d unit 1 (law 10): WHAT IS OWED IN MEMORY IS A STATED NUMBER — the lines not on disk yet (`owedBytes`, kept as they
  // come and land); past ACTS_MAX_BYTES with the storage not answering it is said ONCE an episode (linear in the changed rows)
  let owedBytes = 0, owedEpisode = false;
  const lb = (x) => (x.bytes === undefined ? (x.bytes = Buffer.byteLength(x.text)) : x.bytes);   // a line's bytes, counted once
  const owedOf = () => { let b = 0; for (const x of actLines) if (x.seq > appendedSeq) b += lb(x); return b; };
  /** the journal's replay TAKEN IN (its lines kept, its seq, its counts said) — at the open, or at the stepped read's landing (r12339) */
  function actsTaken(text, rj) {
    const { skippedHeld, unreadable, wrongShape, backwards, partialRows, wrongTop } = rj;
    for (const l of rj.lines) actLines.push(l);
    actSeq = rj.seq; actsReplayed = rj.replayed;
    appendedSeq = actSeq; journalBytes = text ? text.length : 0;   // (bytes: a Buffer's length)
    // ROUND 4 (MUST 1): THE TAIL IS UNKNOWN UNTIL IT ENDS IN A NEWLINE — ALSO AT THE LOAD. A failed append cut exactly at its
    // newline (with the truncate-back failing too, or a kill between them) leaves a whole JSON line with no '\n': whatever
    // it parses as, its state is unknown, and an act appended straight onto it would GLUE to it (both gone at the next
    // load). So the next journal write re-establishes a whole tail first — the compaction — before any act is appended.
    const openTail = !!text && text.length > 0 && text[text.length - 1] !== 0x0a;   // row B-f37d A1: the journal's last BYTE
    // 主开发 r2455 (5): this is also what makes a purge's owed compaction survive a restart — the purged rows' older lines are
    // lines the index holds (seq ≤ actsSeq): skipped here, never read back, and the journal's NEXT write is the compaction that drops them
    if (skippedHeld || unreadable || wrongShape || backwards || openTail || wrongTop) compactOwed = true;   // the next journal write is a compaction (what is not applied is never kept)
    // B-360d unit 1: replayed acts owe NO whole write — the journal holds them (the bound or a stop folds them)
    if (actsReplayed || unreadable || wrongShape || backwards || openTail || partialRows || wrongTop) warn(`[channels] index-acts.ndjson: ${actsReplayed} act${actsReplayed === 1 ? '' : 's'} the index did not hold yet replayed${openTail ? '; its last line had no newline (a write that may not have finished) — the journal is written whole before the next act' : ''}${partialRows ? `; ${partialRows} row${partialRows === 1 ? '' : 's'} not a whole conversation row (no key of its own) applied as written` : ''}${wrongTop ? `; ${wrongTop} top-level table${wrongTop === 1 ? '' : 's'} of another type than the index's own not applied (the index's kept)` : ''}${unreadable ? `; ${unreadable} line${unreadable === 1 ? '' : 's'} not readable dropped (a line cut short — a write that did not finish)` : ''}${wrongShape ? `; ${wrongShape} line${wrongShape === 1 ? '' : 's'} of JSON that is not an act's (no seq, no rows of rows) dropped` : ''}${backwards ? `; ${backwards} out of order dropped` : ''}${skippedHeld ? `; ${skippedHeld} the index already holds skipped` : ''}`);
  }
  if (!ixLoad.blocked && ix.conversations && typeof ix.conversations === 'object') {
    let text = null;
    // B-f276 1c (主开发 r1143 (2)): the index's COMPANION is read under the index's own hold — any failure but «not there» HOLDS the index
    try { text = timedSync('channels-acts.read', () => fs.readFileSync(actsFile)); actsAtStart = true; } catch (e) { text = null; if (e && e.code !== 'ENOENT') holdCompanion(ixLoad, 'index-acts.ndjson', e); }   // row B-f37d A1: its BYTES (replayed by lines), never one string
    actsTaken(text, replayIndexJournal(ix, text, actSeq));   // B-360d unit 1 (law 8): the ONE reader
  }
  // row B-f37d A1 (lane lg-providers, 主开发 r6689): THE KEPT ROW COUNT — the rows of the map NOW, O(1) for every reader (lane
  // hub-loop-stalls' start in turns reads it in place of a walk). Kept at each birth through entry(); counted once here at the open
  // (the replay has run); RECOUNTED once at the end of an act that reached the whole map (its fn may add or delete rows by its own
  // hand — the touch that already owes the whole file), the one walk the count keeps. 0 while the index is held (its map is empty).
  let rowCount = Object.keys(ix.conversations).length;
  const recount = (keysKnown = null) => { rowCount = (keysKnown || Object.keys(ix.conversations)).length; };   // r12339: the stepped landing hands its key list (no second walk)
  // row B-f37d A1 (g): the write's two ONE-STRING side roads (a map that is not plain rows; the VERIFY check) are refused past this many rows
  const ONE_STRING_ROWS_MAX = 20000;
  let verifySkipSaid = false, oneStringSaid = false;
  // row B-f37d A1 follow (主开发 r6968 (2)): a map whose rows are NOT plain rows (only a hand-made document: its rows as a list) past the
  // bound is refused by name — SAID ONCE; the index stays owed in memory (the writer is answered LATER, never a failure it retries and says)
  const oneStringRefused = () => !plainRows(ix.conversations) && countRowsTo(ix.conversations, ONE_STRING_ROWS_MAX) > ONE_STRING_ROWS_MAX;
  const sayOneString = () => { if (oneStringSaid) return; oneStringSaid = true; warn(`[channels] index.json not written (EINDEXONESTRING): its rows are not plain rows and there are more than ${ONE_STRING_ROWS_MAX} — the one-string road (JSON.stringify of the whole index) is refused past that bound (row B-f37d A1); the index stays owed in memory`); };
  const countRowsTo = (o, cap) => { let n = 0; if (o && typeof o === 'object') for (const k in o) { if (++n > cap) break; } return n; };   // a bounded count
  let interval = null;
  let closed = false;
  let flushDeferred = false;   // 主开发 r12670: the last synchronous flush of the index was DEFERRED by the hub's exit (owed, never failed — and never «on disk»)
  const dedup = new Map(); // `${adapterId}/${convId}` -> Set<vendorId>; its ORDER is the use order (row B-5ab4, r7288: the bound lets the first go)
  // row B-5ab4 (主开发 r7287 (2), r7288): a FIRST build in flight OFF THE LOOP, one a conversation (single flight): key → {written, p};
  // `written` counts the writes of that log that landed under its read — the build reads again, never caches a set short of them
  const dedupBuilds = new Map();
  let dedupLetGo = 0;   // the census: sets let go by the bound since boot
  // r7731 MUST 2 (i): THE BOUND IS WHAT THE SETS WEIGH — ids × DEDUP_ID_BYTES + places × DEDUP_PLACE_BYTES (estimated), counted for a
  // conversation at each use of its set (a build, a hit, a write's remembering), never how many conversations hold one. `dedupSetsBytes`
  // is the store's own ceiling (src/cache-bounds.js DEDUP_SETS_BYTES; a test hands a small one)
  const dedupCap = dedupSetsBytes;
  const dedupW = new Map();   // key → its weight as last counted
  let dedupWeight = 0;
  // r7731 MUST 2 (the walk's law) + r7787: TWO USE ORDERS, so a let-go is CONSTANT work a victim — the sets the POLL's own ingest asked
  // for (hotOrder: let go last) and every other (coldOrder: the walk's prepends, a by-id land, the thread walk, the push ingest, the
  // groups engine — let go first); each a Map whose first key is its least recently used. `dedupStep` (a test's): called for each key a
  // let-go looks at and each set it lets go — steps, never a time.
  const hotOrder = new Map(), coldOrder = new Map();
  const useSet = (key) => { const o = hotOrder.has(key) ? hotOrder : coldOrder; o.delete(key); o.set(key, true); };
  function markHot(key) { if (hotOrder.has(key)) return; coldOrder.delete(key); hotOrder.set(key, true); }   // a mark, never a move: the use order moves at a use (useSet)
  // r7287 (b) (my reader's find): a trim OFF the loop in flight → the vendorIds appended to its conversation while it runs (its side trim
  // keeps their lines: a message appended between the rename and the side trim is in the new log but in none of the walk's sets)
  // r7390 (1): a SET of watches a conversation (two trims that overlap each hear every append; each deletes only its own)
  const appendWatch = new Map();   // `${adapterId}/${convId}` → Set<Set<vendorId>>
  // r12547 F3 (主开发 r12550) — ONE MESSAGE IS ONE LINE WHATEVER ROAD BROUGHT IT. An older page landed off the loop (prependRecordsAsync) is
  // judged fresh at one moment and renamed in later; every road that STORES a record of the same conversation meanwhile (appendRecords,
  // prependRecords, another page's landing) marks the in-flight page's ids it stored (`collided`). The page leaves those out of what it
  // writes (they are in the log already, before the rewrite's start), and the rename's short step leaves out of the tail copy the lines whose
  // id the page WROTE (stored after the rewrite's start). Was: the page's copy AND the other road's copy stood on two lines for good.
  // `${adapterId}/${convId}` → Set<{ ids: Set<vendorId>, collided: Set<vendorId> }>
  const pagesInFlight = new Map();
  function markCollided(adapterId, convId, recs) {
    const fl = pagesInFlight.get(`${adapterId}/${convId}`);
    if (!fl) return;
    for (const pg of fl) for (const r of recs) { const id = r && r.vendorId != null ? String(r.vendorId) : null; if (id && pg.ids.has(id)) pg.collided.add(id); }
  }
  // ── B-574d (主开发 r15481 / r15483): THE MESSAGE LOG AND THE SIDE LOG ARE WRITTEN OFF THE LOOP, ONE LINE OF WORK A CONVERSATION ──
  // An append was four calls on the loop (its folder, the open, the write, the close): on a network data folder each may take seconds.
  // Now each goes through a FileHandle, and ORDER is what the loop's one turn gave for nothing: everything that judges a message against
  // the known ids, writes it and learns it stands in that conversation's LINE — the next append begins when this one has learned, so a
  // poll and a push of one message at one moment write it once. A REWRITE of the log (the trim, an older page, a clear) takes the same
  // line twice, for two short steps: its start (the size it reads to) and its end (what was appended meanwhile copied, the new name) —
  // no message is ever being written into a file that is losing its name. The SIDE LOG (reactions, places, facts) has a line of its own,
  // its compaction in it. LOCK ORDER: a conversation's message line, then its side line, never the other way round.
  // `${adapterId}/${convId}` → the last asked work's end; an entry goes when nothing waits behind it
  const logLine = new Map(), sideLine = new Map();
  function inLine(line, key, fn) {
    const run = (line.get(key) || Promise.resolve()).then(fn), end = run.then(() => { }, () => { });
    line.set(key, end);
    end.then(() => { if (line.get(key) === end) line.delete(key); });
    return run;
  }
  /** the line held until the answered function is called (a rewrite's end: from its last copied window to the name) */
  const holdLine = (line, key) => new Promise((go) => { inLine(line, key, () => new Promise((end) => go(end))); });
  /** is a write of this account waiting or in flight (its removal waits for them, purgeOne's settle) */
  const lineOf = (adapterId) => { const pre = `${adapterId}/`; for (const l of [logLine, sideLine]) for (const k of l.keys()) if (k.startsWith(pre)) return true; return false; };
  /** is any work in the LINE of this conversation's log (none named = of any of this account's) waiting or in flight: an append, and as well an older page, a
   *  step of a trim or of another rewrite, a clear. A message that is not found meanwhile may be one an append is saving (the engine's `onPushEvent`: a reaction pushed
   *  right beside its message); beside the others the answer is only «not known yet», and the service sends the event again */
  const appending = (adapterId, convId = null) => { if (convId !== null) return logLine.has(`${adapterId}/${convId}`); const pre = `${adapterId}/`; for (const k of logLine.keys()) if (k.startsWith(pre)) return true; return false; };
  // AT MOST TWO of these writes sit on the process's four file threads at once: a data folder that stopped answering never takes them all
  // (every other file call, and the name look-ups, share them)
  const LOG_WRITES_MAX = 2;
  let logWrites = 0; const logWaits = [];
  async function logWrite(fn) {
    if (logWrites < LOG_WRITES_MAX) logWrites++; else await new Promise((go) => { logWaits.push(go); });
    try { return await fn(); } finally { const next = logWaits.shift(); if (next) next(); else logWrites--; }
  }
  /** r15481 (c): the account as it stood when a write was ASKED — true once it was removed since (or removed and added again): that write
   *  makes nothing, not a file under a removed account's name */
  function goneSince(adapterId) { const ep = purgeSeq.get(adapterId) || 0; return () => goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep; }
  /** what a write made before it saw its account removed: the EMPTY file it opened, then its folder when nothing else is in it — a folder
   *  the removal's own look came before (it waits 30 s at most for these writes). Never under an account added again */
  async function leaveNothing(adapterId, fp) {
    const unless = (...codes) => (e) => { if (e && codes.includes(e.code)) return null; throw e; };
    try {
      if (!goneAccounts.has(adapterId)) return;
      const st = await fs.promises.stat(fp).catch(unless('ENOENT', 'ENOTDIR'));
      if (st && !st.size && goneAccounts.has(adapterId)) await fs.promises.unlink(fp).catch(unless('ENOENT'));
      for (let d = path.dirname(fp); d.startsWith(msgsDir + path.sep) && goneAccounts.has(adapterId); d = path.dirname(d)) if (!(await fs.promises.rmdir(d).then(() => true, (e) => { if (e && e.code === 'ENOENT') return true; return unless('ENOTEMPTY', 'EEXIST')(e); }))) break;   // only an empty one goes
    } catch (e) { warn(`[channels] ${adapterId}: what a late write of the removed account made could not be taken away (${(e && (e.code || e.name)) || 'error'})`); }
  }
  /** the log's folder, made when it is not there → false: the account was removed meanwhile (nothing of it is left). A making that is REFUSED is the
   *  same answer then: another late write of that account took the folder above it away while it was made */
  async function logFolder(adapterId, fp, gone) {
    if (gone()) return false;
    await logWrite(() => fs.promises.mkdir(path.dirname(fp), { recursive: true, mode: 0o700 })).catch((e) => { if (!gone()) throw e; });
    if (!gone()) return true;
    await leaveNothing(adapterId, fp);
    return false;
  }

  // ── THE POLL STAMPS' SIDE FILE (design 011 lane 2): `{v, fields, stamps: {key: [lastPollAt, lastScanAt,
  // walkStartedAt]}}`, memory authoritative, written as the journal's COMPACTION (B-360d) and at close; a key whose row left
  // the index leaves with the next write; an unreadable file is set aside like every family here ──
  const stampsFile = path.join(dir, 'poll-stamps.json');
  const stampsLog = path.join(dir, 'poll-stamps.log');   // THE JOURNAL (above): every set since the side file's last write
  // verify r1 (A10): a file this build cannot read as ITS shape (another `v`, the columns renamed or gone) is set aside
  // and said like every family here — never read as "no stamps", a silent re-poll of every conversation
  const psLoad = loadJsonFamily(stampsFile, (v) => v && typeof v === 'object' && v.v === 1 && Array.isArray(v.fields) && v.fields.includes('lastPollAt') && v.stamps && typeof v.stamps === 'object' && !Array.isArray(v.stamps), () => null);
  const stampMap = new Map();   // key -> { lastPollAt?, lastScanAt?, walkStartedAt? } (an instant > 0, or absent)
  let unreadStamps = 0;        // entries of a readable file that are not a row of instants — said by count below
  if (psLoad.value) {
    const at = psLoad.value.fields.map((f) => STAMP_KEYS.indexOf(f));
    for (const [k, arr] of Object.entries(psLoad.value.stamps)) {
      if (!Array.isArray(arr)) { unreadStamps++; continue; }
      const st = {};
      at.forEach((x, i) => { if (x >= 0 && Number(arr[i]) > 0) st[STAMP_KEYS[x]] = Number(arr[i]); });
      if (Object.keys(st).length) stampMap.set(k, st);
    }
  }
  let stampsDirty = false;
  // channel-store-off-loop (commit 1): the side file is the WRITER's (paced); `stampSeq` counts the sets, so its write folds
  // the journal only when no stamp was set since its bytes were made. A row's OWN stamps taken into the map (a heal) are
  // JOURNALED at once — the kill keeps them whichever of the index and the side file lands first (was: the side file
  // written synchronously before the index, inside the index's produce)
  let stampSeq = 0, stampsMadeSeq = -1, healing = null;
  const stampsSince = new Set();   // cure r1 (C2): the keys set after the side file's bytes were made — what a fold keeps
  // B-360d THE COMPACTION's state: owed once until it lands; `Now` = a failed journal line asks it at once; the journal's bytes
  // since its last fold against the side file's own (its bound); the bytes being made, a slice a turn
  let stampsCompactOwed = false, stampsCompactNow = false, stampsJournalLen = 0, stampsBuild = null, stampsMadeBytes = 0;
  // B-360d (r4642, must 2 + (2)): THE PURGE's ONE DOOR — the purges asked so far; the asks the bytes being made cover (taken when they
  // are MADE); the asks a LANDED compaction covered. A purge's «done» is true only once bytes made after its ask have landed
  let stampsPurgeAsks = 0, stampsMadeAfter = 0, stampsLandedAfter = 0;
  const stampsMarked = new Map();   // r4666 (2): the purge mark's ids owing their poll times' erasure → the ask whose LANDING ends that note
  let stampsHanded = false;   // r4676: bytes handed to the writer that have no answer yet (landed or failed) — a thread lost in flight never answers
  // (r4892: a stale true — after a blocked family's turn, a stopped writer, a parked job a sync flush left — acts only with the compaction
  // OWED and nothing dirty: a make whose answer never came, where making the bytes again is the right act; every owe sets dirty too)
  let stampsSideBytes = (() => { try { return fs.statSync(stampsFile).size; } catch (e) { return e && e.code === 'ENOENT' ? -1 : 0; } })();   // -1: no side file (its first write once the journal holds a line); r5016 (2): only «not there» is absent — a stat that failed otherwise is a file that may hold names
  const stampStats = { writes: 0, healed: 0, lostAtLoad: 0, compactions: 0, slices: 0 };
  let journalTorn = false, journalSaidAt = 0, journalWas = false, journalRead = false;   // journalWas: a journal there at the start, or written since; journalRead: this life read the one that was there
  // row B-e5ba: the keys whose lines wait here for the writer's thread (a line is made when its job is: the key's newest triple; so what waits while a drive is away is a key once); `journalOut` = the job of it that has no answer yet; `foldOwed` = a side file landed, and the lines before its bytes go with the journal's next job
  let journalPend = new Set(), journalPendLen = 0, journalOut = null, foldOwed = null;
  const journalStats = { replayed: 0, torn: 0, lines: 0, bytes: 0, folds: 0 };
  {   // the journal replayed over the side file, in order — a kill since its last write lost no stamp
    let text = '';
    try { text = fs.readFileSync(stampsLog, 'utf8'); journalWas = journalRead = true; } catch (e) { if (e && e.code !== 'ENOENT') holdCompanion(psLoad, 'poll-stamps.log', e); /* «not there»: the side file is the whole truth */ }
    if (text && !text.endsWith('\n')) journalTorn = true;   // a tail a kill cut short: the next line starts on its own
    stampsJournalLen = text.length;   // B-360d: the journal's bytes at the start count toward its bound
    for (const ln of text.split('\n')) {
      if (!ln) continue;
      let a = null;
      try { a = JSON.parse(ln); } catch { /* a line a kill cut short */ }
      if (!Array.isArray(a) || a.length !== 1 + STAMP_KEYS.length || typeof a[0] !== 'string') { journalStats.torn++; continue; }
      const st = {};
      STAMP_KEYS.forEach((f, i) => { if (Number(a[i + 1]) > 0) st[f] = Number(a[i + 1]); });
      if (Object.keys(st).length) stampMap.set(a[0], st); else stampMap.delete(a[0]);
      journalStats.replayed++;
    }
    if (journalStats.replayed) stampsDirty = true;   // the side file's next write folds them (armed below)
    if (journalStats.torn) warn(`[channels] poll-stamps.log: ${journalStats.torn} line(s) unreadable (a write cut short) — skipped; the conversation(s) they stamped keep their older poll time`);
  }
  /** Take a row's own stamps into the side map — the NEWER instant wins per key — and strip them from the row (a legacy
   *  row, or one written past the door). Returns whether the map took one. */
  function healRow(key, en) {
    if (HELD_WALLS.healRow && psLoad && psLoad.blocked) return false;   // B-f276 wall: the poll times stay in the row while their side file is held
    const l = en && en.lane;
    if (!l || typeof l !== 'object') return false;
    let took = false;
    for (const f of STAMP_KEYS) {
      if (!hasOwn(l, f)) continue;
      const v = Number(l[f]) || 0;
      delete l[f];
      if (!v) continue;
      let st = stampMap.get(key);
      if (st && Number(st[f]) >= v) continue;
      if (!st) stampMap.set(key, st = {});
      st[f] = v; took = true;
    }
    if (took) { stampsDirty = true; stampSeq++; stampsSince.add(key); stampStats.healed++; if (healing) healing.push(key); else noteLines(key); }
    return took;
  }
  // r12339: THE LOAD's HEAL in three parts — begun, run over the map's keys (whole at the open; a slice a loop turn at the stepped read's
  // landing), ended (ONE append, the counts said): the same pass, the same words, the same journal line
  let healCount = 0, healLost = 0;
  function healBegin() { healing = []; healCount = 0; healLost = 0; }
  function healKeys(conv, keys, from, to) { for (let i = from; i < to; i++) { const k = keys[i]; if (healRow(k, conv[k])) healCount++; if (!stampMap.has(k)) healLost++; } }
  function healEnd() {
    const healed = healCount;
    const took = healing; healing = null;
    if (took.length) noteLines(took);   // channel-store-off-loop: ONE append for the load's heal (the index on disk still holds them)
    if (!psLoad.value) {
      const lost = healed ? 0 : healLost;
      stampStats.lostAtLoad = lost;
      if (healed) warn(`[channels] poll-stamps.json: ${healed} conversation(s)' poll times taken out of index.json (an index written before the side file) — journaled now, and carried by the side file's next compaction`);
      else if (lost) warn(`[channels] poll-stamps.json was not read (${psLoad.blocked ? 'blocked' : 'missing or set aside'}) — ${lost} conversation(s) carry no last-poll time: each is due at once, and the vendor's budget paces the re-poll`);
    } else if (unreadStamps) warn(`[channels] poll-stamps.json: ${unreadStamps} entr${unreadStamps === 1 ? 'y is' : 'ies are'} not a list of instants — that many conversation(s) carry no last-poll time: each is due at once, and the vendor's budget paces the re-poll`);
    // B-360d: nothing is written at the open (QUIET IS FREE) — a journal replayed here is compacted by the next set past its bound
  }
  if (!ixLoad.reading) { const conv = ix.conversations, keys = Object.keys(conv); healBegin(); healKeys(conv, keys, 0, keys.length); healEnd(); }   // the open's heal (a READING index heals at its landing)
  // lane lark-threads (A1): the STORED place of every record the dedup set holds that carries one (sparse:
  // vendorId → {threadKey, root, replyTo}) — what the place door judges an offer against; REBUILT with the set (every
  // reader of it is handed it WITH the set: dedupSetAsync, so a set dropped on a failed write takes this map's next rebuild with it)
  const basePlaces = new Map();
  const dropDedup = (k) => { dedup.delete(k); basePlaces.delete(k); weighSet(k); const b = dedupBuilds.get(k); if (b) b.written++; };

  // ── WHICH ROWS CHANGED (lane channel-index-copy): the incremental write and the engine's kept totals read it ──
  // A row is touched by `entry()` (the door every row write goes through). Reaching the WHOLE map inside an update —
  // the update's `ix.conversations`, or `live()` — touches every row (conservative: the next write is a full one).
  let curTouch = null;         // the running update's touched keys (a Set; `.all` once it reached the whole map)
  let allDirty = true;         // the next write re-serializes every row (boot, a whole-map update, a verify drift)
  let dirtyKeys = new Set();   // B-360d found holder 4: a sliced apply takes this Set WHOLE (a new one for the touches after), never a copy
  let layout = null;           // { chunks: [{ keys, buf, n }], chunkOf: Map<key, chunk> } — the cached rows
  // B-dfa4 cut 3: A BIG INDEX'S LAYOUT IS BUILT IN SLICES (walkSliced). The first write after a boot (and after a whole-map
  // touch, or a mass of touched rows: a boot's passes) laid out EVERY row on the loop: 1.6 s for 96 500 rows. An index of at
  // most LAYOUT_SYNC_ROWS rows still builds in the write's own turn; a bigger one in slices over a STATED SNAPSHOT of the
  // keys taken at its start: a row written since is in dirtyKeys (the write that follows re-serializes its chunk), a row
  // born since joins the last chunk, a removed one leaves its chunk there; a whole touch makes it stale and it STARTS AGAIN.
  // So what the first write lays down equals a whole layout at the instant it is written. Until it lands the writer is
  // answered LATER (src/store-writer.js: nothing written, the index stays owed, every durable() waiter WAITS — never a
  // partial file, never «on disk» before it is); the landing dirties it again. A synchronous flush (close, the exit, a
  // suite: the writer's flushSync asks produce({sync: true})) lays out in its own turn, as before.
  const LAYOUT_SYNC_ROWS = (walk && Number.isFinite(walk.syncRows)) ? walk.syncRows : WALK_SYNC_ROWS;
  const LAYOUT_SLICE_MS = (walk && Number.isFinite(walk.sliceMs)) ? walk.sliceMs : WALK_SLICE_MS;
  const layoutSeam = (walk && typeof walk.onSlice === 'function') ? walk.onSlice : null;   // a suite's: between two slices
  const NOT_READY = Symbol('layout not ready');
  const LATER = Symbol.for('vibespace.store-writer.later');   // the writer's NOT READY answer (src/store-writer.js)
  let warm = null, warmFailed = false;   // warm: { stale, promise } while a sliced layout is built; warmFailed: the next layout is built whole
  // THE BOUND ON LATER: a write answered LATER waits for at most LATER_MAX sliced builds (a whole touch restarting the layout,
  // rows touched faster than their chunks are re-made) — then the next write is made in its own turn, said once: the index
  // always lands, never a durable() waiting out its 60 s
  const LATER_MAX = 3;
  let laterJobs = 0, laterOwed = false;
  // a mass of touched rows is re-made in slices once its CHUNKS (the cost: ~4 ms each, measured) pass this many
  const APPLY_SYNC_CHUNKS = 6;
  let sweepAt = 0;
  const touchHooks = [];
  const flushStats = { full: 0, incremental: 0, fallback: 0, swept: 0, drift: 0, lastFull: 'boot', writes: 0, skipped: 0, readSkips: 0, layoutSliced: 0, applySliced: 0, layoutSlices: 0, layoutMaxSliceMs: 0, layoutRestarts: 0 };
  let driftSaidAt = 0;         // the sweep's line: the first drift, then at most one per DRIFT_SAY_MS
  // VIBESPACE_CHANNELS_INDEX_VERIFY=1|<file> (the gates' census): every incremental write is compared with the
  // whole-file serialization; a difference is said (and appended to <file>) and the whole file is written instead
  const verifyTo = String((process.env && process.env.VIBESPACE_CHANNELS_INDEX_VERIFY) || '');
  // ── EACH ACCOUNT'S ROW KEYS, KEPT (B-dfa4 U2): a walk of ONE account's rows (the recheck, the revisions, the feed's
  // describe, the due index's build) read the whole flat map — every account's rows — at each turn. Kept off the touch
  // signal every row write already gives: a touched key moves to its account's set (a birth, a removal, an account that
  // changed); a whole-map touch drops the sets (rebuilt at the next read). A row whose key does not begin with its own
  // account (only a damaged act line applied as written) is kept in `oddKeys` and handed to EVERY account — each walk
  // still judges every key it is handed by its own test, so the kept keys are a superset of what any walk read before.
  let byAcct = null;              // Map<adapterId, Map<key, slot>> — null = build at the next read (boot, a whole-map touch)
  const acctOfKey = new Map();    // key → the account whose set holds it ('' = oddKeys)
  const oddKeys = new Map();      // key → slot
  // B-360d item 4 (lane bl-loop-a): each kept key's SLOT { place, at, dm } — its PLACE in the map's own order (the order `live()`
  // walks: a key placed at a build in Object.keys order, a birth after every key there is, a key that moves account keeps its
  // place: the channel walks by account break a tie of two accounts' rows by it exactly as the release's walk over every row did),
  // and (主开发 r4520 / r4526) the TWO FACTS the agents' list drops a row by — `at` = the row's `lastAt || 0` and `dm` = it is a
  // single chat (`kind === 'dm'`, the directory's test) — so the list reads a row from the index only when it can be listed. The
  // facts are refreshed by the very touch that moves the place (`fire(key)` → acctPlace: ONE slot, never an account's rows); no
  // other field of a row is copied. Every writer of a row's lastAt or kind writes it through `entry()` inside an update (the
  // touch): scripts/test-channel-walks.mjs ⑧ is the census of those writers.
  let acctSeq = 0;
  const acctStats = { builds: 0, moves: 0, sliced: 0, refreshes: 0, waitsBound: 0 };   // waitsBound: a search's wait for the keys took its bound (r12123 F2)
  const KEYS_WAITS_MAX = 3;   // 主开发 r12123 F2: the builds a search waits for (each voided before it lands) before it finishes one in its turn
  const KEYS_BOUND_SAY_MS = 10 * 60 * 1000;
  const keysBoundSaidAt = new Map();   // account id → when its bound was last said
  /** r12123 F2 (the form of F3): the bound taken, said in the journal — the account by its id; said again only after KEYS_BOUND_SAY_MS */
  function keysBoundSay(adapterId, waits) {
    const t = now(), last = keysBoundSaidAt.get(adapterId);
    if (last !== undefined && t - last < KEYS_BOUND_SAY_MS) return;
    keysBoundSaidAt.set(adapterId, t);
    warn(`[channels] ${adapterId}: a search's per-account keys were voided ${waits} times before they landed — built whole in this turn (the release's road; said again after 10 min)`);
  }
  const slotFacts = (slot, row) => { slot.at = row.lastAt || 0; slot.dm = row.kind === 'dm'; return slot; };
  // B-dfa4 cut 3: A BIG INDEX'S PER-ACCOUNT KEYS ARE BUILT IN SLICES FROM THE LOAD (walkSliced) — the first keysOf() of a
  // 96 500-row index built them in the boot's held turn (acctPlace ← keysOf, measured). The stated snapshot: the keys at the
  // load, placed in the map's order; a key touched meanwhile is placed again at the landing (a birth joins its account's
  // end, as ever); a whole-map touch voids the build (the next read builds them whole, as before). A reader before it
  // lands (keysOf) FINISHES the rest in its own turn — never a partial set.
  let acctWarm = null;            // { map, keys, i, touched } while the per-account keys are built in slices
  function acctPlace(key, byAcct = byAcctNow()) {
    const prev = acctOfKey.get(key);
    const row = hasOwn(ix.conversations, key) ? ix.conversations[key] : null;
    const a = row && typeof row.adapterId === 'string' ? row.adapterId : null;
    const next = !row ? undefined : (a !== null && key.startsWith(`${a}/`) ? a : '');
    if (prev === next) {   // the same account (or both absent): the row's two kept facts, read again — this key's slot only
      if (row) { const m = next === '' ? oddKeys : byAcct.get(next), slot = m && m.get(key); if (slot) { slotFacts(slot, row); acctStats.refreshes++; } }
      return;
    }
    let slot;
    if (prev === '') { slot = oddKeys.get(key); oddKeys.delete(key); }
    else if (prev !== undefined) { const set = byAcct.get(prev); if (set) { slot = set.get(key); set.delete(key); if (!set.size) byAcct.delete(prev); } }
    acctStats.moves++;
    if (next === undefined) { acctOfKey.delete(key); return; }
    if (slot === undefined) slot = { place: ++acctSeq, at: 0, dm: false };   // a key new to the map: after every key there is (a move keeps its place)
    slotFacts(slot, row);
    acctOfKey.set(key, next);
    if (next === '') oddKeys.set(key, slot);
    else { let set = byAcct.get(next); if (!set) byAcct.set(next, (set = new Map())); set.set(key, slot); }
  }
  /** B-dfa4 U2: the keys of ONE account's rows (with any row whose key and account disagree) — a fresh array, in the
   *  map's own order (a birth joins both at the end); the caller reads each row from `live()` and keeps its own test.
   *  B-dfa4 cut 1: INSIDE an update a row may be born, moved or gone before its touch fires — there the kept set as it
   *  stood at the update's start PLUS every key the update touched so far (a born or moved row is touched; a gone one
   *  reads undefined), and every key once the update reached the whole map: a superset, never a missed row. */
  function keysOf(adapterId) {
    if (curTouch && curTouch.all) return Object.keys(ix.conversations);
    if (acctWarm) acctFinish();   // B-dfa4 cut 3: the rest of the sliced build, in this turn
    if (!byAcct) { byAcct = new Map(); acctOfKey.clear(); oddKeys.clear(); acctStats.builds++; for (const k of Object.keys(ix.conversations)) acctPlace(k); }
    const set = byAcct.get(String(adapterId));
    const out = oddKeys.size ? [...(set ? set.keys() : []), ...oddKeys.keys()] : (set ? [...set.keys()] : []);
    if (curTouch) for (const k of curTouch) if (!(set && set.has(k)) && !oddKeys.has(k)) out.push(k);
    return out;
  }
  /** B-dfa4 cut 1: ONE account's rows for a READ-ONLY scan — keysOf's keys read off the map: the account's own rows in the
   *  map's order, a row whose key is not its account's (only a damaged act line) and, inside an update, a row it touched
   *  after them (a key gone meanwhile is skipped). Never a touch: a caller that CHANGES a row inside an update walks
   *  `keysOf` + `rows()` and touches the MAP key, as a `rows()` scan does. Each caller keeps its own test. */
  function byAcctNow() { return byAcct; }
  function acctLand(job) { acctWarm = null; byAcct = job.map; for (const k of job.touched) acctPlace(k); acctStats.sliced++; if (job.resolve) job.resolve(); }
  /** An ASYNC reader WAITS for the per-account keys being built (a synchronous keysOf finishes them in its turn). */
  const keysReady = () => (acctWarm ? acctWarm.ready : Promise.resolve());
  function acctFinish() { const job = acctWarm; for (let i = job.i; i < job.keys.length; i++) acctPlace(job.keys[i], job.map); acctLand(job); }
  function acctWarmStart(keysKnown = null) {   // r12339: `keysKnown` — the stepped landing's own key list (no second walk in its last turn)
    if (byAcct || acctWarm || closed || !plainRows(ix.conversations)) return;
    const keys = Array.isArray(keysKnown) ? keysKnown.slice() : Object.keys(ix.conversations);
    if (keys.length <= LAYOUT_SYNC_ROWS) return;   // a small index: built at its first read, as before
    acctOfKey.clear(); oddKeys.clear(); acctStats.builds++;
    const job = acctWarm = { map: new Map(), keys, i: 0, touched: new Set(), resolve: null };
    job.ready = new Promise((r) => { job.resolve = r; });
    walkSliced(keys, (k, i) => { acctPlace(k, job.map); job.i = i + 1; }, { what: 'account-keys', sliceMs: LAYOUT_SLICE_MS, onSlice: layoutSeam, alive: () => acctWarm === job && !closed })
      .then((r) => { if (r.done && acctWarm === job) acctLand(job); else { if (acctWarm === job) acctWarm = null; job.resolve(); } }, (e) => { job.resolve(); if (acctWarm === job) acctWarm = null; warn('[channels] the per-account keys build failed:', (e && e.message) || e, '— the next read builds them whole'); });
  }
  /** B-360d item 4 (lane bl-loop-a, 主开发 r4317 / r4325): THE CHANNEL WALKS' READ of ONE account's keys — a road (the agents' reach
   *  count, list and search) NEVER builds the per-account map whole in its own turn. → { keys: the KEPT Map itself, key → its slot { place, at,
   *  dm } (read-only: the caller reads it within one synchronous run and never changes it — one reader holds its iterator ACROSS turns, the attention facts' map walk (B-0f37, channels-engine.js attnInbox): sound, a Map's iterator is live and every move or birth also reaches the touch hook, which applies that row again), odd: the keys whose row and account
   *  disagree (every account's, as keysOf answers them; key → slot) } — or null while the map is VOID or being built in slices on a big index: the road then
   *  answers by the release's walk (slow and right, never by a partial map). A void map's sliced build is started here (the roads'
   *  need, nothing more: keysOf and the index's writers keep their own road); a small index (≤ LAYOUT_SYNC_ROWS rows) is built at
   *  once, as keysOf builds it. Inside an update: null (the kept set may not hold a row the update touched yet). */
  function keysKept(adapterId) {
    if (curTouch || closed || acctWarm) return null;
    if (!byAcct) {
      acctWarmStart();   // a big index: its slices start now; a small one, or rows that are not plain, start nothing
      if (acctWarm) return null;
      if (Object.keys(ix.conversations).length > LAYOUT_SYNC_ROWS) return null;   // not plain rows on a big index: the release's walk
      keysOf(adapterId);   // a small index: built at once (≤ LAYOUT_SYNC_ROWS keys), as keysOf builds it
      if (!byAcct) return null;
    }
    return { keys: byAcct.get(String(adapterId)) || NO_KEYS, odd: oddKeys };
  }
  const NO_KEYS = new Map();
  function rowsOf(adapterId) {
    const out = [];
    for (const k of keysOf(adapterId)) { const en = ix.conversations[k]; if (en) out.push(en); }
    return out;
  }
  const fire = (key) => {
    if (acctWarm) { if (key === null) acctWarm = null; else acctWarm.touched.add(key); }   // B-dfa4 cut 3: placed at its landing / void (byAcct is null until it lands)
    if (byAcct) { if (key === null) byAcct = null; else acctPlace(key); }   // B-dfa4 U2: before the hooks (a hook may walk an account)
    if (key === null && !closed) acctWarmStart();   // row B-f37d A1 follow (主开发 r6968 (6)): rebuilt IN SLICES from here, as at the load (a reader that awaits keysReady never builds them whole in its turn)
    for (const h of touchHooks) { try { h(key); } catch (e) { warn('[channels] index touch hook threw:', (e && e.message) || e); } }
  };
  let outsideTouched = new Set(), outsideArmed = false;
  // r1763 (1): while the index is HELD a change outside an update asks no write at all — the refusal said ONCE (the family is held
  // for the life: a big one is loaded at the next start), never a line a batch
  let heldSaid = false, readingTouchSaid = false;
  // r12632 s2: while the index is READ after the start, a touch outside an update is NOT kept: it marks the stand-in, which the landing
  // drops — said so, once, by its own mark (the hold's once-mark stays for a real hold later)
  const sayHeldOnce = () => {
    if (ixLoad.reading) { if (readingTouchSaid) return; readingTouchSaid = true; warn(`[channels] a change made while index.json is being read after the start is not kept (it is dropped when the index lands; nothing is written): ${ixLoad.blocked}`); return; }
    if (heldSaid) return; heldSaid = true; warn(`[channels] index-acts.ndjson and index.json not written while the index is held: ${ixLoad.blocked} — changes made now are kept in memory only`);
  };
  function touchKey(key) {
    dirtyKeys.add(key);
    if (curTouch) { curTouch.add(key); }   // B-360d unit 1: no «before» kept (the end compares the persisted print)
    else { fire(key); outsideTouched.add(key); if (!outsideArmed) { outsideArmed = true; Promise.resolve().then(() => { outsideArmed = false; const o = outsideTouched; outsideTouched = new Set(); if (closed || !o.size) return; if (ixLoad.blocked) { sayHeldOnce(); return; } try { const k = actCounted(o, false); if (k === 'whole') oweWhole(); } catch (e) { warn('[channels] index-acts.ndjson: a touch outside an update was not journaled:', (e && e.message) || e); oweWhole(); } }); } }   // B-360d unit 1: a row touched outside an update rides the journal too
  }
  // B-360d unit 1: a census's tap — fn(why) AT the whole touch, in the scope that made it (its stack names it; the hooks
  // above hear it after the update ended, its scope gone). Nothing is kept: no tap, no cost.
  const wholeTaps = [];
  function touchAll(why) { for (const h of wholeTaps) { try { h(why); } catch { } } if (!allDirty) flushStats.lastFull = why; allDirty = true; if (warm) warm.stale = true; if (curTouch) curTouch.all = true; else { recount(); fire(null); if (!closed && !ixLoad.blocked) oweWhole(); } }   // B-f37d A1: a touch of the whole map recounts the rows
  // the view an update's fn receives: the live root, except that reaching `conversations` through it is a whole-map touch
  // r12339: made over the index the store HOLDS — again at the stepped read's landing (never over the empty stand-in of a READING index)
  const viewOf = (root) => new Proxy(root, {
    get(t, p) { if (p === 'conversations') touchAll('update reached ix.conversations'); else if (curTouch) curTouch.top = true; return t[p]; },   // B-360d unit 1: a top-level table reached — the end compares the top
    set(t, p, v) { if (p === 'conversations') touchAll('update replaced ix.conversations'); else if (curTouch) curTouch.top = true; t[p] = v; return true; },
    deleteProperty(t, p) { if (p === 'conversations') touchAll('update deleted ix.conversations'); else if (curTouch) curTouch.top = true; return delete t[p]; },
  });
  let touchView = viewOf(ix);

  const logPath = (adapterId, convId) => path.join(msgsDir, safeSeg(adapterId), `${safeSeg(convId)}.ndjson`);

  // B-360d unit 1: THE FOLD IS ASKED ONCE A BOUND (the read of c6ec90b73: every act during its in-flight write re-asked it —
  // a second whole write after the landing); cleared when an index write ends, landed or failed (a failed one stays owed)
  let foldAsked = false;
  function askFold() { if (foldAsked || closed || ixLoad.blocked) return; foldAsked = true; markDirty(true); W().durable(indexFile).catch(() => { }); }
  // B-360d unit 1 (S5): EVERY road that owes index.json for rows no journal line holds — a whole / burst update, a fn that
  // threw after a whole touch, a touch outside an update that reached the whole map, the sweep's drift — owes it HERE, so
  // index.durable() waits on that write (never the journal's) until it lands
  function oweWhole(act = false) { if (!closed) wholeOwed = ++wholeAsked; markDirty(act); }
  // the journal's write asked now (its owed lines, or the compaction owed — a journal read at open with lines the index
  // already held is compacted only when asked: law 11's purge asks it)
  function askActs() { if (closed || ixLoad.blocked) return; if (compactOwed || actSeq > appendedSeq) W().dirty(actsFile, { name: 'channels-acts.write', produce: produceActs, debounceMs: FLUSH_DEBOUNCE_MS, mode: 0o600, rank: 0, allowEmpty: true, ...actsOwn() }); }   // B-f276 1c (the meeting with B-360d unit 1): every journal write under the index's law
  function markDirty(act = false) {
    dirty = true;
    // R4 verify r4: a change that lands AFTER close() (a wake queued behind one
    // in flight when the engine stopped holds its hits pending) is written
    // NOW — the debounce is gone, and an unflushed hold was a lost message
    if (closed) { try { flush(); } catch (e) { warn('[channels] index.json not written after close:', (e && e.message) || e); } return; }
    W().dirty(indexFile, { name: 'channels-index.write', produce: produceIndex, debounceMs: FLUSH_DEBOUNCE_MS, mode: 0o600, ...firstWrite(indexFile, indexWritten), ...(act ? { rank: 0 } : {}) });   // B-f276 1b: a missing index's first write is the exclusive create
  }

  // THE WRITER ASKS FOR THE BYTES when the index is due (lane hub-loop-stalls commit 2): the serialization runs HERE on
  // the main thread (measured: 12 ms after one changed row, 107 ms for a whole rebuild of a 22 MB index — under the boot
  // law's 250 ms; the index's SHAPE — one 22 MB file rewritten whole — is the named follow-up), the syscalls on the
  // writer's thread. A failed write keeps the index dirty and the writer retries (1 s … 60 s) — said, never thrown
  // (lane-dead-bridge: a server whose table was full died in this write's timer).
  let fullOwed = false, pendingTop = null;
  function produceIndex(o) {
    if (!dirty && !fullOwed) return null;
    // every refusal is said (r3: a once-only line went silent after the first)
    if (ixLoad.blocked) {
      // B-f276 1c (its read r1 M3): an index held because a file of its came that is NOT its own answers BY NAME — never null («equal to
      // the disk»: a durable act waiting on the index would be told done for a change nothing will write)
      if (ixLoad.q && ixLoad.q.kind === 'appeared') throw Object.assign(new Error('index.json held: ' + ixLoad.blocked), { code: 'EEXIST', familyHeld: true });
      warn('[channels] index.json not written: ' + ixLoad.blocked); dirty = false; return null;
    }
    if (oneStringRefused()) { sayOneString(); dirty = true; return (LATER); }   // row B-f37d A1 follow (r6968 (2))
    const full = fullOwed; fullOwed = false;
    if (actSeq > 0 && ix.actsSeq !== actSeq) ix.actsSeq = actSeq;   // the last act this write holds (the load replays past it)
    pendingActsSeq = actSeq;
    pendingTopCmp = topCmp(); pendingTopSeq = actSeq; pendingWhole = wholeAsked;   // B-360d unit 1: what this write holds (M4, S5)
    const p = prepareIndex(full, !!(o && o.sync));
    if (p === NOT_READY) { dirty = true; if (full) fullOwed = true; return LATER; }   // B-dfa4 cut 3: the layout is being built in slices — the index stays owed, its waiters wait (the landing re-marks it)
    dirty = false;   // handed to the writer — a failed write dirties it again (indexWritten)
    if (!p) { if (pendingWhole >= wholeOwed) wholeOwed = 0; return null; }   // nothing to write: the disk holds memory (topText holds actsSeq)
    pendingTop = p.top;
    carriedGen = bornGen;   // B-526c r937 / r1040: what this write carries of the rows born since the last landing — B-360d found holder 1: every birth up to here, ONE number (the release copied the set in this turn)
    // B-360d found holder 1: the parts BY REFERENCE (the writer's own road, src/store-writer.js byRef: copied 4 MB a turn, never joined
    // whole in this turn). No part is written into once built: assemble() makes the top and the separators fresh each write, and a
    // layout chunk's bytes are REPLACED, never written into (serializeChunk, the one place a part's buffer is made) — each stays as
    // handed until its landing has ended
    return require('./store-writer.js').byRef(p.parts);
  }
  function indexWritten(ok) {
    foldAsked = false;
    if (ok && carriedGen !== null && carriedGen > landedGen) { landedGen = carriedGen; sweepLanded(); }   // B-526c r937: those rows are on disk now (the whole write carried them) — B-360d found holder 1: one number; the covered entries dropped in slices
    carriedGen = null;
    if (ok) {
      bytesOwed = false; lastTop = pendingTop; flushStats.writes++;
      actsOverSaid = 0;   // round 4 (true words 5): the index LANDED — a later bound is a new episode, never «not landed since»
      // the acts this index holds leave the journal: a COMPACTION is owed (one small whole-file rewrite at its own pace — a
      // line the index holds is skipped at load anyway)
      const before = actLines.length; actLines = actLines.filter((x) => x.seq > pendingActsSeq);
      owedBytes = owedOf();   // law 10: the fold took the rest
      journalBytes = actLines.reduce((n, x) => n + lb(x), 0);   // S6: what the compaction keeps — the bound never re-fires before it lands
      if (topLineSeq <= pendingTopSeq && pendingTopCmp !== null) persistedTop = pendingTopCmp;   // M4: the top this index holds
      if (pendingWhole >= wholeOwed) wholeOwed = 0;   // S5: a whole update's write landed
      if (actLines.length !== before) compactGen++;   // r12423: a compaction made before this landing carries lines this index now holds — STALE at its own landing
      if (actLines.length !== before || compactOwed) { compactOwed = true; W().dirty(actsFile, { name: 'channels-acts.write', produce: produceActs, debounceMs: FLUSH_DEBOUNCE_MS, mode: 0o600, allowEmpty: true, ...actsOwn() }); }   // B-f276 1c: the compaction under the index's law (own-only while it read missing)
      return;
    }
    bytesOwed = true; lastTop = null; dirty = true;   // owed: the writer has kept it dirty and retries
  }

  /** THE SYNCHRONOUS WRITE (close, a suite, a change after close): through the writer — a write of the index in flight
   *  settles first (never two writes of one file at once), then the index's bytes are written on this thread. During the
   *  hub's exit the writer only keeps it dirty: its exit flush writes every store once, bounded. */
  function flush({ full = false, stop = false } = {}) {
    flushDeferred = false;
    if (ixLoad.blocked) { if (dirty) warn('[channels] index.json not written: ' + ixLoad.blocked); return false; }   // B-f276 1c: a held index is never written — refused before its producer is asked (it answers a held «appeared» by name)
    // B-360d unit 1: a change the JOURNAL alone holds is not in index.json yet — the synchronous write (a suite, a change after
    // close) writes the index, so index.json alone holds every change; the STOP (close) no longer: its law 7 is index + journal
    // row B-f37d A1 (f): AT THE STOP (`stop`, close() only) the journal's landed lines are the journal's (index + journal = the map) — only
    // lines memory holds that the journal did not land ride the index
    if (!dirty && (stop ? actSeq > appendedSeq : actLines.length)) dirty = true;
    if (oneStringRefused()) { sayOneString(); return false; }   // row B-f37d A1 follow (r6968 (2)): refused before the writer is asked — said once, never a throw at the stop
    if (!dirty && !W().pending(indexFile)) return false;   // a clean index is not rewritten (`full` = HOW, when there is something to write)
    if (full) fullOwed = true;
    W().dirty(indexFile, { name: 'channels-index.write', produce: produceIndex, debounceMs: FLUSH_DEBOUNCE_MS, mode: 0o600, ...firstWrite(indexFile, indexWritten) });
    const r = W().flushSync([indexFile]);
    if (r && r.deferred) { flushDeferred = true; return false; }   // 主开发 r12667 M1 / r12670: DEFERRED BY THE EXIT — owed (its flush writes it next), never a throw, never «on disk»
    // a failed write THROWS, as the inline write did (the writer keeps it owed and retries): a caller ordering a cursor
    // after the rows never advances it past rows that are not on disk
    const miss = r.left.find((x) => x.file === indexFile);
    if (miss && ixLoad.blocked) return false;   // its round wp3niroz5 (6): a write the writer refused as «appeared» held the index by name (its hold says why) — not written, never a throw at a close
    if (miss) throw Object.assign(new Error(`index.json not written: ${miss.why}`), { code: 'EINDEXWRITE' });
    return r.written.length > 0;
  }
  /** THE INDEX ON DISK BEFORE WHAT FOLLOWS — an ordering write (a listing's cursor advances only past rows on disk; a cut
   *  walk's stop lands before its page) AWAITED, never a hold of the loop: the writer writes the index now and the promise
   *  says whether it landed (false: the write failed and stays owed — the caller keeps its cursor where it was). */
  function durableIndex() {
    // its round wy3zr6ym5 (主开发 r2285 (1)): ON A CLOSED STORE the flush RETURNS false for a write the writer refused «appeared» (it held
    // the index by name): the HOLD after it answers — never «done» over an index not written (a throw: a write that failed, false too)
    if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!flushDeferred && !ixLoad.blocked && !oneStringRefused()); }   // r7087 (1): never «done» over an index the one-string refusal did not write
    if (ixLoad.blocked) {   // r1542's law: held — the train's road for a whole write (its produce refuses by name)
      // B-f276 1c moved (its read r1 M3, the meeting): a paced change rides the journal now, so a held index need not be dirty — an index held
      // «appeared» answers FALSE by its hold (what this life changed since is never written), never «done» because nothing is pending;
      // its round wp3niroz5 (5): so does EVERY hold (unreadable, damaged, a companion's) — never «done» while the index is not written
      return Promise.resolve(false);
    }
    // B-360d unit 1 (law 2): the index's state is on disk once ITS JOURNAL'S LINES are — a whole write only when the index
    // itself is owed (a whole-map change, a burst, the journal's bound)
    if (wholeOwed) { if (dirty) markDirty(true); return W().durable(indexFile); }   // S5: a whole / burst update's rows are in no journal line — its write (one in flight: that one — never a second)
    askActs();
    return W().durable(actsFile);
  }

  // ── THE INCREMENTAL WRITE (B-f32b): the same bytes as `writeJsonAtomic(indexFile, ix)`, from cached chunks ──
  const plainRows = (c) => !!c && typeof c === 'object' && !Array.isArray(c);
  /** Re-serialize one chunk (each row healed of its own poll stamps first); returns whether its bytes changed. */
  function serializeChunk(c, conv, into = layout) {   // `into`: the layout the chunk belongs to (a sliced build's own, B-dfa4 cut 3)
    const lines = [], kept = [];
    for (const k of c.keys) {
      if (!hasOwn(conv, k)) { if (into && into.chunkOf.get(k) === c) into.chunkOf.delete(k); rowFp.delete(k); continue; }
      kept.push(k);
      healRow(k, conv[k]);
      const line = rowLine(k, conv[k]);
      // the print is taken when a write is PRODUCED: a row changed and touched in the same synchronous turn is safe; one changed,
      // then touched only after an await inside which a produce ran, reads as quiet and waits for the next fold (every
      // rows()-then-touch site of the engine is synchronous today — r1542 (7))
      if (line !== null) { lines.push(line); if (curTouch && curTouch.has(k)) rowFp.delete(k); else rowFp.set(k, fpOf(line)); }   // B-360d unit 1: a row an update in flight touched is not «persisted» by this write — its end journals it
    }
    const old = c.buf;
    c.keys = kept; c.n = lines.length; c.buf = Buffer.from(lines.join(',\n'), 'utf8');
    return !old || !old.equals(c.buf);
  }
  /** B-dfa4 cut 3: the layout in slices (see LAYOUT_SYNC_ROWS) → a promise that lands it (or starts again on a whole touch). */
  function warmLayout({ atOpen = false, keys: given = null } = {}) {   // `keys`: a snapshot taken in THIS turn (the size test's), the first round's own — B-360d found holder 1
    if (warm && !warm.stale) return warm.promise;
    const job = { stale: false, promise: null, restarts: 0, atOpen };
    warm = job; layout = null; if (!atOpen) laterJobs++;   // B-360d unit 1: the open's warm-up is no write's LATER
    job.promise = (async () => {
      for (;;) {
        job.stale = false;
        const conv = ix.conversations;
        const keys = given || Object.keys(conv); given = null;   // THE STATED SNAPSHOT: the rows as they are now; a write after it is in dirtyKeys
        allDirty = false; dirtyKeys.clear();
        rowFp.clear(); fpReady = false;   // B-360d unit 1 (S11): rebuilt by this walk; meanwhile a touched row counts as changed
        const next = { chunks: [], chunkOf: new Map() };
        const spans = [];
        for (let i = 0; i < keys.length; i += INDEX_CHUNK) spans.push(i);
        const st = { slices: 0, maxSliceMs: 0 };
        await walkSliced(spans, (i) => {
          const c = { keys: keys.slice(i, i + INDEX_CHUNK), buf: null, n: 0 };
          next.chunks.push(c);
          for (const k of c.keys) next.chunkOf.set(k, c);
          serializeChunk(c, conv, next);
        }, { what: 'layout', sliceMs: LAYOUT_SLICE_MS, stats: st, onSlice: layoutSeam, alive: () => !closed && warm === job && !job.stale });
        if (st.maxSliceMs > flushStats.layoutMaxSliceMs) flushStats.layoutMaxSliceMs = st.maxSliceMs;
        flushStats.layoutSlices += st.slices;
        if (closed || warm !== job) return;
        if (job.stale) { flushStats.layoutRestarts++; if (++job.restarts >= LATER_MAX) { if (warm === job) warm = null; allDirty = true; laterOwed = true; warn(`[channels] the index layout was started again ${job.restarts} times by whole-map writes — the next write lays it out in one turn`); markDirty(); return; } continue; }   // a whole touch during the build: it STARTS AGAIN from a new snapshot (LATER_MAX times, then the next write lays out in its turn)
        layout = next; warm = null; bytesOwed = true; fpReady = true; if (!job.atOpen) flushStats.full++; flushStats.layoutSliced++;
        if (dirty) markDirty();   // the write owed since it began, now from the landed layout (+ the rows touched meanwhile) — B-360d unit 1: only an OWED write (a layout warmed at open owes none)
        return;
      }
    })().catch((e) => { if (warm === job) warm = null; allDirty = true; warmFailed = true; warn('[channels] the index layout build failed:', (e && e.message) || e, '— the next write lays it out whole'); markDirty(); });
    return job.promise;
  }
  /** B-dfa4 cut 3: A MASS OF TOUCHED ROWS on a laid-out index (their chunks more than APPLY_SYNC_CHUNKS since the last write —
   *  a boot's passes, a complete discovery, any ordinary write that reaches that many chunks) → their CHUNKS re-serialized in slices, the rest kept: the stated snapshot is the rows touched
   *  until now (a row touched later is in dirtyKeys again, the next write takes it); a row born joins the last chunk, as
   *  applyTouched; a whole touch makes it stale (the next write lays out whole); a synchronous write meanwhile takes its
   *  rows back (never lost). The writer is answered LATER until it lands. */
  /** IS THE TOUCHED SET's LAYOUT WORK PAST ONE TURN? — more BIRTHS than LAYOUT_SYNC_ROWS (B-360d found holder 4, 主开发 r4997: a new
   *  row is in no chunk, and the release counted chunks only, so a write after a burst of births laid every one of them out in its
   *  own turn: 296 / 679 / 1 344 ms at 28 000 / 55 000 / 115 043 births), or, on a laid-out index past that size, touched rows in
   *  more than APPLY_SYNC_CHUNKS chunks (a birth counts as the last chunk, as before). ONE pass over the touched rows, stopped at
   *  whichever bound is passed first (r5065: the births counted first walked every touched row of a mass touch with few births). */
  function sliceDue() {
    const seen = layout.chunks.length * INDEX_CHUNK > LAYOUT_SYNC_ROWS ? new Set() : null;
    let born = 0;
    for (const k of dirtyKeys) {
      const c = layout.chunkOf.get(k);
      if (seen) { seen.add(c || null); if (seen.size > APPLY_SYNC_CHUNKS) return true; }
      if (!c && hasOwn(ix.conversations, k) && ++born > LAYOUT_SYNC_ROWS) return true;
    }
    return false;
  }
  /** A JOB's ROWS BACK IN dirtyKeys, IN ORDER (主开发 r5065): the job's own Set FIRST — its births not yet placed keep their place
   *  before a row born after the job began (the map's own order) — then the rows touched since behind it. A synchronous write
   *  taking the job over (the exit, the LATER_MAX road) or a failed job: never the job's keys appended after a later birth. */
  function takeBack(keys) { const later = dirtyKeys; dirtyKeys = keys; for (const k of later) dirtyKeys.add(k); }
  function warmApply() {
    if (warm && !warm.stale) return warm.promise;
    const job = { stale: false, promise: null, keys: dirtyKeys };   // THE STATED SNAPSHOT: the touched rows' Set itself (B-360d found holder 4: the release COPIED it here, a pass over every touched row in the caller's turn)
    dirtyKeys = new Set(); warm = job; laterJobs++;
    job.promise = (async () => {
      const conv = ix.conversations;
      const stale = new Set();
      const st = { slices: 0, maxSliceMs: 0 };
      const alive = () => !closed && warm === job && !job.stale;
      // B-360d found holder 4: each touched row's chunk — a BIRTH's place (it joins the last chunk, the map's own order) — taken in
      // slices too: the release took them all here, in the caller's turn, before the first await. A synchronous write taking the
      // job over meanwhile takes every key of it back (prepareIndex): a birth placed already is in its chunk, one not yet placed
      // is placed there — the layout is whole either way
      const place = (k) => {
        let c = layout.chunkOf.get(k);
        if (!c) {
          if (!hasOwn(conv, k)) return;
          c = layout.chunks[layout.chunks.length - 1];
          if (!c || c.keys.length >= INDEX_CHUNK) { c = { keys: [], buf: null, n: 0 }; layout.chunks.push(c); }
          c.keys.push(k); layout.chunkOf.set(k, c);
        }
        stale.add(c);
      };
      // walkSliced's own shape over the Set's iterator (no array of it is made): the first slice a turn after the call, a slice
      // of LAYOUT_SLICE_MS, the seam between two slices, alive() after each yield
      const it = job.keys.values(); let placed = 0, more = true;
      await new Promise((r) => setImmediate(r));
      while (more && alive()) {
        const s0 = Date.now();
        do { const r = it.next(); if (r.done) { more = false; break; } place(r.value); placed++; } while ((placed & 63) || Date.now() - s0 < LAYOUT_SLICE_MS);   // the clock read once every 64 keys
        const ms = Date.now() - s0; st.slices++; if (ms > st.maxSliceMs) st.maxSliceMs = ms;
        if (more) { await new Promise((r) => setImmediate(r)); if (layoutSeam) await layoutSeam(placed, 'layout-keys'); }
      }
      // a chunk whose bytes changed owes them AT ONCE: a synchronous write taking the job over writes them
      if (alive()) await walkSliced([...stale], (c) => { if (serializeChunk(c, conv)) bytesOwed = true; }, { what: 'layout', sliceMs: LAYOUT_SLICE_MS, stats: st, onSlice: layoutSeam, alive });
      if (st.maxSliceMs > flushStats.layoutMaxSliceMs) flushStats.layoutMaxSliceMs = st.maxSliceMs;
      flushStats.layoutSlices += st.slices;
      if (closed || warm !== job) return;
      warm = null;
      if (job.stale) { flushStats.layoutRestarts++; markDirty(); return; }   // a whole touch meanwhile: the next write lays out whole
      flushStats.incremental++; flushStats.applySliced++;
      markDirty();   // the write owed since it began (+ the rows touched meanwhile)
    })().catch((e) => { if (warm === job) warm = null; takeBack(job.keys); allDirty = true; warmFailed = true; warn('[channels] the index chunks build failed:', (e && e.message) || e, '— the next write lays it out whole'); markDirty(); });
    return job.promise;
  }
  function buildLayout(conv) {
    const keys = Object.keys(conv);
    layout = { chunks: [], chunkOf: new Map() };
    rowFp.clear();   // B-360d unit 1 (S11): rebuilt below, row by row
    for (let i = 0; i < keys.length; i += INDEX_CHUNK) {
      const c = { keys: keys.slice(i, i + INDEX_CHUNK), buf: null, n: 0 };
      layout.chunks.push(c);
      for (const k of c.keys) layout.chunkOf.set(k, c);
      serializeChunk(c, conv);
    }
    fpReady = true;   // B-360d unit 1: every row's fingerprint known
  }
  /** The touched rows only: a known row re-serializes its chunk; a row born since the last write (`entry()` appends
   *  it to the map, so it is LAST in key order) joins the last chunk — the file keeps the map's own order. */
  function applyTouched(conv) {
    const stale = new Set();
    for (const k of dirtyKeys) {
      let c = layout.chunkOf.get(k);
      if (!c) {
        if (!hasOwn(conv, k)) continue;
        c = layout.chunks[layout.chunks.length - 1];
        if (!c || c.keys.length >= INDEX_CHUNK) { c = { keys: [], buf: null, n: 0 }; layout.chunks.push(c); }
        c.keys.push(k); layout.chunkOf.set(k, c);
      }
      stale.add(c);
    }
    for (const c of stale) if (serializeChunk(c, conv)) bytesOwed = true;
  }
  function assemble() {
    const parts = [], top = [];
    const flushTop = () => { if (top.length) { parts.push(Buffer.from(top.join(''), 'utf8')); top.length = 0; } };
    let first = true;
    for (const k of Object.keys(ix)) {
      if (k.startsWith('_')) continue;
      if (k === 'conversations') {
        top.push(first ? '{\n' : ',\n'); first = false;
        const full = layout.chunks.filter((c) => c.n > 0);
        if (!full.length) { top.push(' "conversations": {}'); continue; }
        top.push(' "conversations": {\n'); flushTop();
        full.forEach((c, i) => { if (i) parts.push(Buffer.from(',\n')); parts.push(c.buf); });
        top.push('\n }');
        continue;
      }
      const s = JSON.stringify(ix[k], RUNTIME_KEYS, 1);
      if (s === undefined) continue;
      top.push(first ? '{\n' : ',\n', ` ${JSON.stringify(k)}: ${s.replaceAll('\n', '\n ')}`); first = false;
    }
    top.push(first ? '{}' : '\n}');
    flushTop();
    return parts;
  }
  // QUIET IS FREE (design 011 lane 2): a write whose bytes equal the last one is skipped — `bytesOwed` says a chunk's
  // bytes changed since (a touched chunk compared with its cached bytes, a whole rebuild with the previous layout), and
  // the top-level tables are compared as text; `updatedAt` moves only with a real write
  let bytesOwed = true;
  let lastTop = null;
  // 主开发 r5920 (lane lg-store-writes' find): A START DOES NOT WRITE WHAT IT ONLY READ. The open lays the index out from what it read, and
  // that layout counts as owed (no write came before it: `bytesOwed` true, `lastTop` null), so the FIRST write of a life could never be
  // skipped: a whole touch that changed nothing — or any first ask — rewrote the whole index with a fresh `updatedAt` (on slow storage one
  // long write in a person's first minute). The print of the bytes the start read (loadJsonFamily) answers it: that first write's bytes,
  // made with the time READ, equal to the print ⇒ they are the disk's already — nothing is written, `updatedAt` rides only a real change.
  // Asked ONCE (the print is dropped at the first write of the life, skipped or not). No print — a missing index, or a read that FAILED
  // (held as today: nothing is written while held) — leaves the first write as it was. A journal replayed at the open changes the bytes:
  // its fold is written as before. Nothing reads the index's `updatedAt` but the write itself
  const printOf = () => (ixLoad.print ? { hash: ixLoad.print, updatedAt: ix.updatedAt, had: hasOwn(ix, 'updatedAt') } : null);   // r12339: again at the stepped read's landing
  let readPrint = printOf();
  const sameAsRead = (top) => {
    const rp = readPrint; readPrint = null;
    const at = ix.updatedAt, had = hasOwn(ix, 'updatedAt');
    let same = false;
    try { if (rp.had) ix.updatedAt = rp.updatedAt; else delete ix.updatedAt; const h = crypto.createHash('sha1'); for (const p of assemble()) h.update(p); same = h.digest('hex') === rp.hash; }
    finally { if (had) ix.updatedAt = at; else delete ix.updatedAt; }
    if (same) { bytesOwed = false; lastTop = top; flushStats.readSkips++; }
    return same;
  };
  const topText = () => { let t = ''; for (const k of Object.keys(ix)) { if (k === 'conversations' || k === 'updatedAt' || k.startsWith('_')) continue; t += JSON.stringify(k) + ':' + JSON.stringify(ix[k], INDEX_KEYS) + ','; } return t; };
  const liveBufs = () => layout.chunks.filter((c) => c.n > 0).map((c) => c.buf);
  /** The index's bytes for ONE write (the writer's `produce`): the touched chunks re-serialized (a whole rebuild when
   *  `full`, after a touch of everything, or with no cache) — null when they equal the last write (QUIET IS FREE). The
   *  poll stamps' side file lands FIRST (a row's own stamps taken into the map reach it before the index that no longer
   *  holds them). → {parts, top} */
  function prepareIndex(full, sync = false) {
    const conv = ix.conversations;
    if (!sync && (laterOwed || laterJobs >= LATER_MAX)) { if (!laterOwed) warn(`[channels] the index's write waited for ${laterJobs} sliced builds (rows touched faster than they are laid out) — this write is made in one turn`); laterOwed = false; laterJobs = 0; sync = true; }
    if (!plainRows(conv)) { readPrint = null; flushStats.fallback++; layout = null; allDirty = true; ix.updatedAt = now(); const s0 = JSON.stringify(ix, INDEX_KEYS, 1); allDirty = false; dirtyKeys.clear(); bytesOwed = true; lastTop = null; return { parts: [Buffer.from(s0, 'utf8')], top: null }; }
    if (sync && warm) { if (warm.keys) takeBack(warm.keys); warm.stale = true; warm = null; }   // B-dfa4 cut 3: a synchronous write takes over a sliced build (its rows back in dirtyKeys)
    if (full || allDirty || !layout) {
      if (!sync && !full && !warmFailed) { const keys0 = Object.keys(conv); if (keys0.length > LAYOUT_SYNC_ROWS) { warmLayout({ keys: keys0 }); return NOT_READY; } }   // B-dfa4 cut 3 — B-360d found holder 1: the size test's snapshot IS the build's (one pass over the map, not two)
      warmFailed = false;
      if (warm) { warm.stale = true; warm = null; }   // the synchronous write lays out in its own turn (a warm in flight yields to it)
      const before = layout ? liveBufs() : null;
      buildLayout(conv); flushStats.full++;
      if (!before || !sameJoined(before, liveBufs())) bytesOwed = true;
    } else if (!sync && !warmFailed && (warm || sliceDue())) {   // B-360d found holder 4: births count too, one pass (r5065)   // B-dfa4 cut 3: a mass of touched rows (a boot's passes): their chunks in slices
      warmApply(); return NOT_READY;
    } else { applyTouched(conv); flushStats.incremental++; }
    const wasFull = full || allDirty;
    laterJobs = 0;   // a write made: the LATER run ends
    allDirty = false; dirtyKeys.clear();   // the cache now holds memory; a failed disk write stays owed (indexWritten)
    const top = topText();
    if (readPrint && sameAsRead(top)) { flushStats.skipped++; return null; }   // 主开发 r5920: the first write of a life, equal to what the start read
    if (!bytesOwed && top === lastTop) { flushStats.skipped++; return null; }
    ix.updatedAt = now();
    let parts = assemble();
    if (verifyTo && !wasFull && rowCount > ONE_STRING_ROWS_MAX && !verifySkipSaid) { verifySkipSaid = true; warn(`[channels] VIBESPACE_CHANNELS_INDEX_VERIFY: the index has more than ${ONE_STRING_ROWS_MAX} rows — its check (one string of the whole index) is not made past that bound (row B-f37d A1)`); }
    if (verifyTo && !wasFull && rowCount <= ONE_STRING_ROWS_MAX) {
      const want = JSON.stringify(ix, INDEX_KEYS, 1);
      const got = Buffer.concat(parts).toString('utf8');
      if (got !== want) {
        let at = 0; while (at < want.length && want[at] === got[at]) at++;
        const line = `[channels] index.json incremental write DRIFTED from the whole-file serialization (a row changed without entry()) near: ${JSON.stringify(want.slice(Math.max(0, at - 120), at + 60))}`;
        warn(line);
        if (verifyTo !== '1') { try { fs.appendFileSync(verifyTo, line + '\n'); } catch { } }
        buildLayout(conv); parts = [Buffer.from(want, 'utf8')];
      }
    }
    return { parts, top };
  }
  /** THE SWEEP (every interval tick): re-serialize the next SWEEP_CHUNKS cached chunks and compare. A difference is a
   *  row changed OUTSIDE `update()`/`entry()` (the one-door rule broken somewhere): it is written, and said once per
   *  sweep with its first key. Returns the drifted chunk count. */
  function sweep(n = SWEEP_CHUNKS) {
    if (!layout || allDirty || closed || warm || !plainRows(ix.conversations)) return 0;   // B-dfa4 cut 3: a sliced build holds the touched rows (no false drift)
    const conv = ix.conversations;
    let drift = 0, firstKey = null;
    for (let i = 0; i < n && layout.chunks.length; i++) {
      if (sweepAt >= layout.chunks.length) sweepAt = 0;
      const c = layout.chunks[sweepAt++];
      if (c.keys.some((k) => dirtyKeys.has(k))) continue;   // owed to the next write already
      const old = c.buf;
      flushStats.swept++;
      serializeChunk(c, conv);
      if (old && c.buf.equals(old)) continue;
      drift++; bytesOwed = true;
      if (!firstKey) {
        const a = old ? old.toString('utf8').split(/,\n(?=  ")/) : [], b = c.buf.toString('utf8').split(/,\n(?=  ")/);
        const j = b.findIndex((row, x) => row !== a[x]);
        const m = /^  ("(?:[^"\\]|\\.)*")/.exec(b[Math.max(0, j)] || '');
        try { firstKey = m ? JSON.parse(m[1]) : (c.keys[0] || '?'); } catch { firstKey = c.keys[0] || '?'; }
      }
      for (const k of c.keys) fire(k);
    }
    // verify r1: a row BORN outside `entry()` sits in no chunk — each cycle's end counts the map against the cache
    const bornOutside = !drift && sweepAt >= layout.chunks.length ? Object.keys(conv).find((k) => !layout.chunkOf.has(k) && !dirtyKeys.has(k)) : undefined;   // B-360d unit 1: dirtyKeys lives until the next fold now — a row in it is owed, never «born outside»
    if (bornOutside !== undefined) {
      drift = 1; firstKey = bornOutside;
      touchAll('sweep: a row born outside entry()'); bytesOwed = true;
    }
    if (drift) {
      flushStats.drift += drift;
      const t = now();
      if (!driftSaidAt || t - driftSaidAt >= DRIFT_SAY_MS) { driftSaidAt = t; warn(`[channels] index.json: a conversation row changed outside update() (first: ${firstKey}; ${flushStats.drift} chunk(s) so far) — written now; find the writer`); }
      oweWhole();   // B-360d unit 1: a drifted row is in no journal line
    }
    return drift;
  }

  // ── §5.1 THE SERIALIZED INDEX OWNER ─────────────────────────────────────
  // `update(fn)` mutates LIVE memory inside a promise chain, so overlapping
  // Lark and Gmail passes QUEUE rather than race. A rejected update must not
  // break the chain for everyone behind it — the chain swallows the rejection
  // and hands it to THIS caller only.
  let chain = Promise.resolve();
  /** `{durable: true}` — A PERSON'S ACT, A DECISION OR A BILLING RECORD (lane hub-loop-stalls commit 2): the caller's
   *  promise resolves only once the index holding it is ON DISK (the writer writes it now, off the loop — its pace set
   *  aside for that write; the next update never waits for it). Everything else is written at the index's pace (a lost
   *  change re-derives at the next walk). */
  function update(fn, { durable = false } = {}) {
    // r3: a BLOCKED index refuses the ACTION, not only the write — an update
    // that resolved while the flush was refused was a user action that
    // succeeded on screen and vanished at the next restart
    if (ixLoad.blocked) return Promise.reject(blockedError(ixLoad.blocked));
    if (holding() && !passBody) return Promise.reject(blockedError(landingHold.words));   // r12642: the landing's hold — a change waits for the loaded word, as it waited for the read
    const fromPass = passOpen || passBody;   // r12738 t4: an update the landing pass made — its body's SYNCHRONOUS run is the pass's own; r12774 F2: so is one made INSIDE such a body (called after passOpen is cleared)
    let whole = false, none = false;   // this act reached the whole map (the index itself is written durable) / changed nothing
    const run = chain.then(() => {
      const t = curTouch = new Set();   // B-360d unit 1: no «before» kept — the end compares each touched row with its PERSISTED line (rowFp)
      // verify r1: the rows are marked again at the update's END — a write inside an async fn's await cleared their
      // marks, and the fn may change them after it (a no-op for a sync fn: no write can run inside it)
      const done = () => { curTouch = null; if (t.all) { touchAll('update reached the whole map'); } else for (const k of t) { dirtyKeys.add(k); fire(k); } };   // (touchAll outside the act recounts: B-f37d A1)
      const end = (v) => { done(); if (closed) whole = true; else { const k = actCounted(t, durable); whole = k === 'whole'; none = k === 'none'; } return v; };   // B-360d unit 1: EVERY update rides the journal (a change after close: markDirty → flush, the release's road)
      let r;
      const afterThrow = () => { done(); if (!closed) { const k = actCounted(t, false); if (k === 'whole') oweWhole(); } };   // B-360d unit 1: what it changed before it threw is persisted
      const pb0 = passBody; passBody = pb0 || fromPass;
      try { r = fn(touchView); } catch (e) { passBody = pb0; afterThrow(); throw e; }
      passBody = pb0;   // past its synchronous run the hold stands again (an await in the body meets the reading's answer)
      if (r && typeof r.then === 'function') return Promise.resolve(r).then(end, (e) => { afterThrow(); throw e; });
      return end(r);
    }).then((r) => { if (whole) oweWhole(durable); return r; });   // B-360d unit 1 (law 2): index.json owed only by a whole-map change / a burst (the bound's fold is actOf's)
    chain = run.then(() => {}, () => {});
    if (!durable) return run;
    return run.then(async (r) => {
      const viaIndex = whole || (none && !!wholeOwed);   // B-360d unit 1: a durable act that changed nothing is on disk once what is OWED is (a retry of a failed act)
      const ok = closed ? !ixLoad.blocked : none ? await durableIndex() : await W().durable(whole ? indexFile : actsFile);   // r2285 (1): a straggler act after close — its own flush refused «appeared» holds the index: told by the hold, never «done»
      if (ok) return r;
      // A FAILED ACT REACHES THE PERSON (round 2, law F): it IS in memory and the writer keeps retrying — the caller's
      // answer says so, never {ok: true}
      // round 3 (smaller 7): ONE line per cause — an outage fails every act; the first is said, the rest counted until a write lands
      const fileN = viaIndex ? 'index.json' : 'index-acts.ndjson';
      // round 4 (true words 4): WHY, by the writer's own record — a write still QUEUED at durable()'s bound is waiting, never «failed»
      const wn = (() => { try { return W().whyNotDurable(viaIndex ? indexFile : actsFile); } catch { return null; } })();
      if ((wn && wn.code === 'EEXIST') || (ixLoad.q && ixLoad.q.kind === 'appeared')) throw Object.assign(appearedError(ixLoad), { applied: true });   // B-f276 1c moved (the meeting, r1568 (2a)): the act's words by the HOLD, never «retried»   // B-f276 1b (its read r1 S5): the index APPEARED — held for the life, never «written when the storage can»
      const why = wn && wn.why === 'queued' ? `its write is still queued${wn.ahead > 0 ? ` behind at least ${wn.ahead} other write${wn.ahead === 1 ? '' : 's'}` : ''} — the storage is slow${wn.lastMs ? ` (its last write took ${(wn.lastMs / 1000).toFixed(1)} s)` : ''}; kept, written in its turn` : 'its write failed — kept, retried';
      if (!notDurableSaid[fileN]) { notDurableSaid[fileN] = 1; warn(`[channels] ${fileN}: an act is in memory but not on disk yet (${why}; the next acts not on disk the same way are counted, said when a write lands)`); }
      else notDurableSaid[fileN]++;
      throw Object.assign(new Error('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.'), { code: 'not-durable', status: 503, applied: true, result: r });
    });
  }
  /** ONE durable update's journal line — ONLY the rows it CHANGED (as the index prints them; null = removed) and the
   *  top-level tables when they changed — appended through the writer. → 'line' | 'none' (it changed nothing: nothing is
   *  written, round 2, law C iv) | 'whole' (it reached the whole map: the caller writes the index itself, durable) */
  // B-360d unit 1: THE PERSISTED TOP (the top-level tables as the base or the journal last holds them, `actsSeq` aside)
  const topCmp = () => { let t = ''; for (const k of Object.keys(ix)) { if (k === 'conversations' || k === 'updatedAt' || k === 'actsSeq' || k.startsWith('_')) continue; t += JSON.stringify(k) + ':' + JSON.stringify(ix[k], INDEX_KEYS) + ','; } return t; };
  let persistedTop = null, topLineSeq = 0, pendingTopCmp = null, pendingTopSeq = 0, wholeOwed = 0, wholeAsked = 0, pendingWhole = 0;
  // row B-f37d A1 follow (主开发 r6968 (3)): THE KEPT COUNT FOLLOWS A KEYED CHANGE through the rows door too — a birth through entry() is
  // counted at the birth; a removal of a row whose line was persisted is counted at the act's end; any other keyed presence change (a row
  // born through the rows door, a row never persisted removed, the prints not ready yet) recounts ONCE; a whole act recounts
  let countUnsure = false;
  function actCounted(t, durable = false) { countUnsure = false; const k = actOf(t, durable); if (k === 'whole' || countUnsure) recount(); return k; }
  function actOf(t, durable = false) {
    // B-360d unit 1 × B-f276 1b (主开发 r1542's law): WHILE THE INDEX IS HELD NOTHING OF ITS FAMILY IS WRITTEN — no journal line
    // is made: the change is owed to the index's OWN whole write, which the hold refuses by name (the train's road — an update
    // is refused at its door; one in flight when the index APPEARED is refused at its exclusive write: appearedError)
    if (ixLoad.blocked) return 'whole';
    if (t.all || ixLoad.missing) return 'whole';   // B-f276 1b (its read r1 M2): an index that never landed (read missing, or started empty) journals NOTHING — the act writes the index itself, through its exclusive create
    if (t.size > BURST_ROWS) { flushStats.bursts = (flushStats.bursts || 0) + 1; return 'whole'; }   // law 4: never even compared
    const conv = ix.conversations, rows = [], fps = [];
    let bytes = 0;
    // 主开发 r2287 (2): the update's heals are ONE append to poll-stamps.log, as the load's (healRow pushes to `healing`) — taken
    // on every road out of the loop, a burst's included (the rows healed before it keep their stamps in the journal)
    const healBatch = healing === null; if (healBatch) healing = [];
    try { for (const k of t) {
      if (String(k).startsWith('_')) continue;
      // ↑ a key beginning with '_' is RUNTIME ONLY: the index file never holds it (rowLine and INDEX_KEYS drop it), so its journal
      // drops it too — the release's durable line wrote one, and its replay brought it back only until the next whole write
      // dropped it again (r1542 (4): the reason said)
      const has = hasOwn(conv, k);
      // 主开发 r2081: a poll stamp written INTO the row (a write past the door) is healed into the side map — and its journal — HERE,
      // at the update's end, as the chunk's serializer does: the row's print omits stamps, so it may never be serialized before a fold
      if (has) healRow(k, conv[k]);
      const line = has ? rowLine(k, conv[k]) : null;
      const f = line === null ? null : fpOf(line);
      const prev = rowFp.has(k) ? rowFp.get(k) : undefined;
      const bornNow = !!(t.born && t.born.has(k));   // A1 follow (r6968 (3)): the count, before any skip
      if (bornNow) { if (!has) rowCount--; } else if (!fpReady) countUnsure = true; else if (!has && prev !== undefined) rowCount--; else if (prev === undefined) countUnsure = true;   // r7087 (3): born and gone in one act — uncounted whatever the prints
      if (prev !== undefined && prev === f) continue;             // QUIET IS FREE (law 3): its persisted bytes, unchanged
      if (prev === undefined && f === null && fpReady) continue;  // never persisted, absent now
      const s0 = has ? JSON.stringify(conv[k], INDEX_KEYS) : null;   // the journal's form (the release's replay reads it)
      if (has && s0 === undefined) continue;
      bytes += Buffer.byteLength(k) + (s0 === null ? 4 : Buffer.byteLength(s0)) + 4;
      if (bytes > BURST_BYTES) { flushStats.bursts = (flushStats.bursts || 0) + 1; return 'whole'; }   // law 4: a burst is one whole write
      rows.push(`${JSON.stringify(k)}:${s0 === null ? 'null' : s0}`);
      fps.push([k, f]);
    } } finally { if (healBatch) { const took = healing; healing = null; if (took.length) noteLines(took); } }
    if (persistedTop === null) persistedTop = topCmp();   // the top as loaded (base + journal)
    // the top (every top-level table stringified) compared only when the update reached one (its view, table()) or for a
    // durable act (the release's own compare) — never per quiet poll update (the read of c6ec90b73)
    const top = t.top || durable ? topCmp() : persistedTop;
    let topPart = '';
    if (top !== persistedTop) {
      const f = [];
      for (const k of Object.keys(ix)) { if (k === 'conversations' || k === 'updatedAt' || k === 'actsSeq' || k.startsWith('_')) continue; const v = JSON.stringify(ix[k], INDEX_KEYS); if (v !== undefined) f.push(`${JSON.stringify(k)}:${v}`); }
      topPart = `,"top":{${f.join(',')}}`;
    }
    if (!rows.length && !topPart) return 'none';
    for (const [k, f] of fps) { if (f === null) rowFp.delete(k); else rowFp.set(k, f); }
    if (topPart) { persistedTop = top; topLineSeq = actSeq + 1; }
    const seq = ++actSeq;
    // r1850 (4): a row purged and born again inside ONE update with the same bytes gets no line (its print equals the persisted
    // one) and reads unlanded until the next whole write — safe: those bytes are on disk already
    for (const [k, f] of fps) if (f !== null && isUnlanded(k) && !bornSeq.has(k)) bornSeq.set(k, seq);   // r1765: the line that carries this birth
    const lineText = `{"seq":${seq},"rows":{${rows.join(',')}}${topPart}}\n`;
    const line = { seq, text: lineText }; actLines.push(line);
    owedBytes += lb(line);
    if (owedBytes > ACTS_MAX_BYTES && !owedEpisode) { owedEpisode = true; warn(`[channels] index-acts.ndjson: ${Math.round(owedBytes / 1048576)} MB of changes are kept in memory, not on disk yet — the storage has not taken them (the next writes carry at most ${ACTS_MAX_BYTES / 1048576} MB each; the index's whole write folds the rest)`); }
    flushStats.journaled = (flushStats.journaled || 0) + rows.length;
    W().dirty(actsFile, { name: 'channels-acts.write', produce: produceActs, debounceMs: FLUSH_DEBOUNCE_MS, mode: 0o600, rank: durable ? 0 : 1, allowEmpty: true, ...actsOwn() });   // B-f276 1c: the append under the index's law
    if (journalBytes > ACTS_MAX_BYTES) {   // THE BOUND: said, and the index's own write made urgent (it folds the journal)
      if (actsOverSaid++ % 100 === 0) warn(`[channels] index-acts.ndjson is past its bound (${Math.round(journalBytes / 1048576)} MB of ${ACTS_MAX_BYTES / 1048576}) — the index is written now to fold it${actsOverSaid > 1 ? ` (still past it: the index has not landed since — ${flushStats.writes} index write${flushStats.writes === 1 ? '' : 's'} so far; the acts keep coming faster than its paced turn)` : ''}`);
      if (!closed) askFold();
    }
    return 'line';
  }
  /** the journal's bytes for ONE write: a COMPACTION when owed (the lines past the written index, whole), else an APPEND
   *  of the lines not on disk yet — never the whole journal per act */
  let actsWriting = null;
  const notDurableSaid = {};   // file → acts that failed since the first was said (round 3, smaller 7)
  const sayLanded = (fileN) => { const n = notDurableSaid[fileN]; if (n > 1) warn(`[channels] ${fileN}: written again — ${n - 1} more act${n - 1 === 1 ? '' : 's'} had failed the same way meanwhile (each kept in memory, now on disk)`); delete notDurableSaid[fileN]; };
  function produceActs() {
    // B-f276 1c (its read r1 M3, the meeting): an index held because a file of its came that is NOT its own answers BY NAME (EEXIST) — never
    // null: a durable act waits on THIS file now, and null would tell it «done»
    if (ixLoad.blocked && ixLoad.q && ixLoad.q.kind === 'appeared') throw Object.assign(new Error('index-acts.ndjson held: ' + ixLoad.blocked), { code: 'EEXIST', familyHeld: true });   // familyHeld (its round wp3niroz5 (1)): FINAL at the writer, whatever the journal's own law (a journal read at the start is not own-only)
    // 主开发 r2455 (6): no leg reaches this LATER — the index family is big (no adopt): a hold lasts the process's life and is
    // set at the start (before any waiter) or as «appeared» (answered by name above); no reachable scene queues a waiter, THEN holds
    if (ixLoad.blocked) { sayHeldOnce(); return (LATER); }   // r1763 (2): never «nothing to write» — the writer would read it as settled and tell a waiter done; its waiters wait (the writer's bound answers them «not on disk yet»)   // r1542's law: the journal stands behind the index's hold
    // law 10: NO JOURNAL JOB CARRIES MORE THAN THE BOUND — past it (the storage did not take the lines in time) the index's
    // whole write FOLDS them (its landing drops the lines it holds) and this file waits (LATER: its waiters wait — a job
    // must never be cut short, the writer answers every waiter of the version it wrote)
    if (!closed) { let all = 0; for (const x of actLines) if (compactOwed || x.seq > appendedSeq) all += lb(x); if (all > ACTS_MAX_BYTES) { askFold(); return (LATER); } }   // the fold asked ONCE, urgent (its waiters wait for it, never a 60 s timeout behind its pace)
    if (compactOwed) { actsWriting = { compact: true, upTo: actSeq, gen: compactGen }; return actLines.map((x) => x.text).join(''); }
    const fresh = actLines.filter((x) => x.seq > appendedSeq);
    if (!fresh.length) return null;
    actsWriting = { compact: false, upTo: fresh[fresh.length - 1].seq };
    return { append: fresh.map((x) => x.text).join('') };
  }
  function actsWritten(ok, err) {
    if (!ok && err && err.code === 'EEXIST' && ixLoad.readMissing) { actsWriting = null; tookAppeared(ixLoad, err.familyHeld ? null : 'index-acts.ndjson'); return; }   // B-f276 1c: the journal there is not the one this store made — the index held, the journal kept
    const w = actsWriting; actsWriting = null;
    // round 3 (law 4): THE JOURNAL'S TAIL IS ALWAYS A WHOLE LINE BEFORE THE NEXT APPEND — after ANY failed append its tail is
    // unknown (the thread truncates back, but a truncate can fail too: ENOSPC after 4 KB + ftruncate EIO left a fragment the
    // retried act was glued to), so the next write is a COMPACTION through the whole-file road: every act not yet held by
    // the index, whole lines, temp + rename — the act promised «written when the storage answers» is on disk then
    if (!ok && err && err.code === 'EDROPPED' && !err.posted) return;   // r12667 R3: an append NEVER POSTED left the tail as it was — the append owed again (appendedSeq not moved), never a whole compaction
    if (!ok) { if (w && !w.compact) compactOwed = true; return; }
    sayLanded('index-acts.ndjson');
    if (!w) return;
    const prev = appendedSeq;
    if (w.upTo > appendedSeq) appendedSeq = w.upTo;
    for (const [k, sq] of bornSeq) if (sq <= w.upTo) { unlanded.delete(k); bornSeq.delete(k); }   // r1765: a born row LANDS with its line's sync (an append or the compaction that holds it) — never at its making, never after a failed append
    // r12423: a STALE compaction (an index landed after its bytes were made) clears no debt — the store is dirty from that landing, so its next
    // job is the compaction owed. The count stays S6's: what the owed compaction keeps (the bound never re-fires for lines a landed index holds)
    if (w.compact) { if (w.gen === compactGen) compactOwed = false; journalBytes = actLines.filter((x) => x.seq <= w.upTo).reduce((n, x) => n + lb(x), 0); }
    else journalBytes += actLines.filter((x) => x.seq > prev && x.seq <= w.upTo).reduce((n, x) => n + lb(x), 0);
    owedBytes = owedOf();   // law 10: what is still owed (its bytes)
    if (owedEpisode && owedBytes <= ACTS_MAX_BYTES / 2) owedEpisode = false;
  }

  /**
   * A snapshot read for rendering. IT IS NOT A LOCK: compute from it, then
   * apply inside `update()`. Nothing needs more — the ACL, the filter and the
   * policy are all PURE and take their inputs as arguments.
   */
  function snapshot() { return JSON.parse(JSON.stringify(ix)); }
  // row B-f37d A1 (主开发 r6728 (c)): THE ONE WHOLE COPY LEFT — one string of the whole index (V8's string wall ≈ 512 MiB: past it this throws).
  // Its one product caller is the grants-unify migration (src/server/migrations.js, at most once by the runner; a throw here hands it null and
  // src/server/grants-migration.js reads readIndexFamily instead — in pieces); a new caller reads has / peek / live.
  // B-f32b (lane channel-index-copy): `snapshot()` is the WHOLE index — 0.56 s at 50 274 conversations, and opening one
  // Channel window called it up to five times through known()/convFor(). A read of ONE conversation is `has(key)` (no
  // copy) or `peek(key)` (that row only); a scan reads `live()`. The engine calls `snapshot()` nowhere (its census).
  /** Is there a row for `key`? No copy (the engine's `known()`). */
  function has(key) { return !!ix.conversations[key]; }
  /** ONE entry, cloned (2026-09-26): the per-conversation read of a pass.
   *  `snapshot()` deep-clones the WHOLE index — measured 2.8 ms at 873
   *  entries, i.e. ~2.5 s of main thread per pass when a pass asked it once
   *  per conversation. Same rule as a snapshot: compute from it, apply inside
   *  `update()`. */
  function peek(key) { const e = ix.conversations[key]; return e ? JSON.parse(JSON.stringify(e)) : null; }
  /** The LIVE conversations map, for READ-ONLY iteration on the render and
   *  scheduling paths (the digest, the tick's due scan). Never mutate it
   *  outside `update()` — the one-door rule (§5.1) is unchanged. */
  function liveConversations() { if (curTouch) touchAll('update read live()'); return ix.conversations; }
  /** B-f32b: the live rows for a READ-ONLY scan INSIDE an update that marks each row it changes with `touch(key)` (or
   *  re-fetches it through `entry()`) — the scan itself marks nothing, where `live()` there marks every row. */
  function rows() { return ix.conversations; }
  /** Mark ONE row changed (the row a `rows()` scan wrote) — the incremental write re-serializes its chunk. */
  function touch(key) { const k = String(key); if (hasOwn(ix.conversations, k)) touchKey(k); else touchAll('touch of a row not in the map'); }   // verify r1: a removal / a touch before the birth moves the map's order
  /** The LIVE top-level table `name` (accountAssignments / patternAssignments
   *  — each grain record `{…, access:[], watchers:[]}` since R4 — /
   *  accountGrants / filters / rotations), READ-ONLY outside `update()`. */
  function liveTable(name) { if (curTouch) curTouch.top = true; return ix[name]; }   // B-360d unit 1: inside an update, a top-level table reached

  /**
   * The live entry, created on first touch. ONLY call inside `update()`.
   *
   * `{ create: false }` is the LOOKUP form (r2). "Create on first touch" is
   * right for the ingest pass — discovery is where a conversation is born —
   * and wrong everywhere else: a route that mutates an unknown id used to mint
   * a permanent, invisible row in `index.json` (which is read on every render
   * and deep-cloned by `digest()` on every broadcast), and a `tracked:true`
   * orphan resumes ingesting the day its adapter id is reused.
   */
  function entry(adapterId, convId, { create = true } = {}) {
    const key = `${adapterId}/${convId}`;
    let e = ix.conversations[key];
    if (!e && !create) return null;
    if (!e) {
      unlanded.set(key, ++bornGen); bornSeq.delete(key);   // B-526c r937: not on the disk's index until a write that carries it lands (B-360d: its NEW line, or a whole write) — r1850 (1): a whole write produced BEFORE this birth carries the old row, never this one
      if (layout && (layout.chunkOf.has(key) || (warm && warm.keys && warm.keys.has(key)))) touchAll('a row re-born before its old place was rewritten');   // verify r1: the file keeps the map's order — r5065: or before a sliced apply in flight placed it (its old place in the job's Set)
      if (stampMap.delete(key)) { stampsDirty = true; stampSeq++; stampsSince.add(key); noteLines(key); }   // design 011 lane 2: a row born under a key that left keeps none of its stamps — B-360d (r4642 (3)): a change of that key for the compaction's window (its removal line kept by the fold)
      e = ix.conversations[key] = {
        key, id: convId, adapterId, vendorId: convId, title: '', kind: 'group',
        participants: '', lastAt: null, unread: 0, tracked: false, anchor: null,
        access: [], watchers: [], filterId: null, policy: null, pendingTodoId: null,
        reachEntries: [], stats: { hits7d: 0, msgs7d: 0 },
        convCaps: null,
        lane: { via: 'poll', lastPushAt: null, firstSeenByPoll: 0, firstSeenTotal: 0 },   // the poll stamps: `stamps` (design 011 lane 2)
        readAt: 0, createdAt: now(),
      };
      rowCount++;   // B-f37d A1: the kept row count — a birth
      // B-f37d C3 (主开发 r8393 must 1): THE NET — every birth of an account whose cold archive the store holds is told to it HERE, in
      // the birth's own turn (its print shadows every cold copy); an account it does not hold costs one Map lookup
      if (cold.holds(adapterId)) cold.shadow(adapterId, convId);
      if (curTouch) (curTouch.born || (curTouch.born = new Set())).add(key);   // A1 follow (r6968 (3)): counted here — the act's end skips it
    }
    touchKey(key);
    return e;
  }

  // ── the append-only message log ──────────────────────────────────────────
  /** row B-5ab4 (主开发 r7287 (2), r7288 (4); r7731 MUST 2; r7787): THE BOUND ON THE SETS IS THEIR WEIGHT — each set weighs DEDUP_SET_BYTES
   *  fixed + its ids and places (estimated), counted at every use (a build, a hit, a write's remembering); past `dedupCap` bytes
   *  (src/cache-bounds.js DEDUP_SETS_BYTES) the least recently used set the POLL never asked for goes first, then the least recently used
   *  of the poll's, never the set in use — the first key of one of TWO USE ORDERS, so each let-go is constant work: at most two looks an
   *  order, nothing walked, no key copied, on an append, a prepend or a build. Memory only — nothing on disk is touched, no record
   *  dropped; that conversation's next writer makes its set again from the log, off the loop — as for one never touched since boot. */
  function weighSet(key) {
    const s = dedup.get(key), bp = s ? basePlaces.get(key) : null;
    const w = s ? DEDUP_SET_BYTES + s.size * DEDUP_ID_BYTES + (bp ? bp.size * DEDUP_PLACE_BYTES : 0) : 0;   // r7787 (b): a set's FIXED weight beside its ids and places
    dedupWeight += w - (dedupW.get(key) || 0);
    if (s) dedupW.set(key, w); else { dedupW.delete(key); hotOrder.delete(key); coldOrder.delete(key); }
  }
  /** r7731 (c) + r7787: THE CENSUS's SWEEP — a places map never outlives its set; one pass over the sets kept, at each census (periodic,
   *  never on a writer's road): the orphan a road left that does not weigh (the failed append's own road drops its own: forgetSet) */
  function dropOrphans() {
    for (const k of [...dedupW.keys()]) if (!dedup.has(k)) weighSet(k);
    for (const k of [...basePlaces.keys()]) if (!dedup.has(k)) basePlaces.delete(k);
  }
  /** r7787: THE FAILED APPEND's ORPHAN, dropped on its own road without a sweep — the r4 line (the release's, byte for byte) drops the
   *  set alone; its places, its weight and its place in a use order go here, O(1) (a no-op where the set still stands). B-54e3: and a set being
   *  made reads again — one begun after this append's start (its own set let go by the bound meanwhile) may have missed the bytes that landed */
  const forgetSet = (k) => { const b = dedupBuilds.get(k); if (b) b.written++; if (dedup.has(k)) return; basePlaces.delete(k); weighSet(k); };
  const firstOf = (order, keep) => { for (const k of order.keys()) { if (dedupStep) dedupStep('look'); if (k !== keep) return k; } return undefined; };
  function fitSets(keep) {
    if (dedupWeight <= dedupCap) return;
    while (dedupWeight > dedupCap) {
      const victim = firstOf(coldOrder, keep) ?? firstOf(hotOrder, keep);   // r7787: the walk's least recently used, else the poll's — at most two looks an order
      if (victim === undefined) break;
      if (dedup.has(victim)) { dedup.delete(victim); dedupLetGo++; if (dedupStep) dedupStep('let-go'); }
      basePlaces.delete(victim); weighSet(victim);   // an orphan met first (a road that does not weigh dropped its set) goes the same way, nothing let go
    }
  }
  function touchSet(key, s) { if (dedup.get(key) !== s) dedup.set(key, s); useSet(key); weighSet(key); fitSets(key); return s; }
  function keepSet(key, s, bp) { dedup.set(key, s); basePlaces.set(key, bp); useSet(key); weighSet(key); fitSets(key); }
  /** THE SET A WRITER JUDGES BY, made OFF THE LOOP at a conversation's first write since the start (row B-5ab4, 主开发 r7287 (2) / r7288 (2), the
   *  older page's; every writer's since B-54e3, 主开发 r16194): `{ set, places }` = the ids of its newest DEDUP_MAX records and the places those
   *  carry, handed as they stand in one step (a set let go while its asker is on its way takes its map with it). Read by windows from the end,
   *  dedupReadBytes at most; of each record its id, its instant and its place are kept.
   *  STRICT (r5): a log that cannot be read is not a log that holds nothing — an EMFILE / EIO / EACCES here used to be an EMPTY set, CACHED, so
   *  the next append wrote the whole re-offered batch as «fresh» and a replayed boundary record landed twice for ever. Only ENOENT is «no log
   *  yet»; anything else throws out of the writer, NOTHING is cached, nothing is written, and the feed offers the messages again.
   *  Single flight: who asks meanwhile awaits the first build. EXACT: a write of that log that lands under the read (`written`, counted at
   *  `wrote` and `dropDedup`) reads again; a log changed under two reads throws «log changed» (nothing cached).
   *  r7731 MUST 1: an ACCOUNT REMOVED since the build began (its purge count moved, or it is gone) — nothing is kept: «log changed»;
   *  the purge itself counts as a write to every log of that account for a build in flight; r7787 (c): a build never BEGINS for an
   *  account that is gone. */
  const noSetSaid = new Set();   // the conversations whose set could not be made, said once until it is
  const asKnown = (r) => ({ vendorId: r.vendorId, at: r.at, threadKey: r.threadKey, root: r.root, replyTo: r.replyTo });
  async function dedupSetAsync(adapterId, convId) {
    const key = `${adapterId}/${convId}`;
    const stands = () => { const s = dedup.get(key); return s ? { set: touchSet(key, s), places: basePlaces.get(key) || new Map() } : null; };
    if (goneAccounts.has(adapterId)) throw logChanged();   // r7787 (c): refused at its START for an account that is gone
    const hit = stands();
    if (hit) return hit;
    const fl = dedupBuilds.get(key);
    if (fl) return fl.p;
    const ep = purgeSeq.get(adapterId) || 0, t0 = performance.now();   // r7731 MUST 1: the account's purge count when the build began
    const b = { written: 0, p: null };
    b.p = (async () => {
      try {
        for (let i = 0; i < 2; i++) {
          b.written = 0;
          const r = await readTailSettled(adapterId, convId, { limit: DEDUP_MAX, raw: true, pick: asKnown, maxBytes: dedupReadBytes, windowBytes: DEDUP_WINDOW_BYTES });
          if (goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep) throw logChanged();   // r7731 MUST 1: removed since the build began — nothing kept for it
          if (r.stale || b.written) continue;   // a rewrite renamed under the read, or a write landed: read again
          const set = new Set(), places = new Map();
          for (const x of r.records) { set.add(x.vendorId); notePlace(places, x); }
          keepSet(key, set, places); noSetSaid.delete(key);
          if (set.size) loopRead('logSet', t0);
          return { set, places };
        }
        throw logChanged();
      } catch (e) {
        if (e && !noSetSaid.has(key) && !goneAccounts.has(adapterId) && (purgeSeq.get(adapterId) || 0) === ep) {   // never of an account that went
          noSetSaid.add(key); if (noSetSaid.size > 2000) noSetSaid.delete(noSetSaid.values().next().value);
          if (e.code === 'ECHANGED') warn(`[channels] ${key}: its message log changed while it was read, twice — nothing new is stored in it until it is read whole; its feed offers the messages again (said once until then)`);
          else warn(`[channels] ${key}: its message log could not be read (${e.code || 'error'}) — nothing new is stored in it until it can be; its feed offers the messages again (said once until then)`);
        }
        throw e;
      } finally { dedupBuilds.delete(key); }
    })();
    dedupBuilds.set(key, b);
    return b.p;
  }
  /** row B-5ab4 (主开发 r7288 (1), r7731): the dedup sets' census row — the sets kept against their WEIGHT's bound; it reads one size
   *  a kept set (no set walked) and SWEEPS the orphan places maps first (r7731 (c), r7787: the one periodic sweep — never on a writer's
   *  road). Bytes ESTIMATED from the stated per-entry costs. */
  // ── B-dbe2 THE KEPT BODY (主开发 r9001 / r9003): THE KEPT-BODY TEXTS' MEMO — an old mail's text derived from its kept formatted part
  // (the engine's keptRecordsFor), keyed by its kept file and size; at most 1000 mails or 32 MB of text, oldest out; dropped with a
  // conversation's removed records (the write hook) and with an account (its purge)
  const KEPT_TEXT_MAX_N = 1000, KEPT_TEXT_MAX_BYTES = 32 * 1024 * 1024;
  const keptTexts = new Map();   // `${adapterId}\0${convId}\0${msg}` → { sig, value, bytes }
  let keptTextBytes = 0;
  const keptTextKey = (adapterId, convId, msg) => `${adapterId}\0${convId}\0${msg}`;
  function keptTextGet(adapterId, convId, msg, sig) {
    const k = keptTextKey(adapterId, convId, msg), x = keptTexts.get(k);
    if (!x || x.sig !== sig) return null;
    keptTexts.delete(k); keptTexts.set(k, x);   // the newest used last: the oldest goes first
    return x.value;
  }
  function keptTextSet(adapterId, convId, msg, sig, value) {
    const k = keptTextKey(adapterId, convId, msg), was = keptTexts.get(k);
    if (was) { keptTexts.delete(k); keptTextBytes -= was.bytes; }
    const bytes = 2 * String((value && value.text) || '').length + 256 * ((value && value.rows) || []).length + 128;
    if (bytes > KEPT_TEXT_MAX_BYTES) return;
    keptTexts.set(k, { sig, value, bytes }); keptTextBytes += bytes;
    while (keptTexts.size > KEPT_TEXT_MAX_N || keptTextBytes > KEPT_TEXT_MAX_BYTES) { const [k0, x0] = keptTexts.entries().next().value; keptTexts.delete(k0); keptTextBytes -= x0.bytes; }
  }
  function dropKeptTexts(adapterId, convId = null) {
    if (!keptTexts.size) return;
    const p = convId == null ? `${adapterId}\0` : `${adapterId}\0${convId}\0`;
    for (const [k, x] of [...keptTexts]) if (k.startsWith(p)) { keptTexts.delete(k); keptTextBytes -= x.bytes; }
  }
  function keptTextCensus() {
    return cacheRow('channel kept-body texts', { bytes: keptTextBytes, count: keptTexts.size, unit: 'mails (an old mail\'s text derived from its kept formatted part)', ceiling: KEPT_TEXT_MAX_BYTES, enforced: { by: ['src/channel-store.js#keptTextSet'], when: 'at each set: the oldest out past 1000 mails or 32 MB' } });
  }
  /** The first `max` bytes of a file this store keeps (a kept formatted body: the engine's keptBodyFile names it) — off the loop,
   *  bounded (KEPT_BODY_HEAD_BYTES unless asked; at most 8 MB asked). */
  async function readHeadAsync(file, max = KEPT_BODY_HEAD_BYTES) {
    const fh = await fs.promises.open(file, 'r');
    // r7700: the hub's one counted reader — a head shorter than asked is the file's whole (a body under 2 MiB), never a short read
    // taken for more: the count it answers is the bytes handed back
    try { const buf = Buffer.alloc(Math.max(0, Math.min(Number(max) || 0, 8 * 1024 * 1024))); const n = await readExact(fh, buf, 0, buf.length, 0); return buf.subarray(0, n); }
    finally { await fh.close().catch((e) => warn(`[channels] a kept file's close failed (${(e && e.code) || (e && e.message) || e}) — its head was read`)); }
  }
  function dedupCensus() {
    dropOrphans();
    let ids = 0, places = 0;
    for (const x of dedup.values()) ids += x.size;
    for (const x of basePlaces.values()) places += x.size;
    return cacheRow('channel dedup sets', { bytes: dedup.size * DEDUP_SET_BYTES + ids * DEDUP_ID_BYTES + places * DEDUP_PLACE_BYTES, count: dedup.size, unit: `conversations (${ids} ids, ${places} places; ${hotOrder.size} the poll's; ${dedupLetGo} let go since boot)`, ceiling: dedupCap, kind: 'heap', basis: 'estimated (sets × DEDUP_SET_BYTES + ids × DEDUP_ID_BYTES + places × DEDUP_PLACE_BYTES, src/cache-bounds.js — provisional)', enforced: { by: ['src/channel-store.js#keepSet', 'src/channel-store.js#fitSets'], when: `past ${Math.round(dedupCap / 1048576)} MiB of sets (estimated) the least recently used is let go, at constant work a set — those the poll never asked for first, the poll's last (memory only — rebuilt from the log by its next writer)` } });
  }

  /** lane lark-threads: a stored record's own place, kept only when it has one (the door's `cur`). */
  function notePlace(bp, r) {
    if (!bp || !r || !r.vendorId) return;
    if (r.threadKey || r.root || r.replyTo) bp.set(String(r.vendorId), { threadKey: r.threadKey || null, root: r.root || null, replyTo: r.replyTo || null });
    else bp.delete(String(r.vendorId));
    if (bp.size > DEDUP_MAX) bp.delete(bp.keys().next().value);
  }
  function rememberVendorId(set, vendorId) {
    set.add(vendorId);
    if (set.size > DEDUP_MAX) { const it = set.values(); for (let i = set.size - DEDUP_MAX; i > 0; i--) set.delete(it.next().value); }
  }

  /**
   * Append records, dropping the ones already in the log (invariant 2).
   * Returns `{ appended, duplicates, lastAt }` — the caller applies those to
   * the index INSIDE its own `update()` (invariant 4's order: log first).
   *
   * THE TWO STEPS ARE SEPARATE ON PURPOSE (r2): SELECT against the durable
   * set, WRITE, and only THEN remember. The dedup set is a claim about what
   * the LOG holds, so a record may not enter it until the bytes are there —
   * see invariant 2. The whole batch is offered again on the next pass either
   * way (the engine never advances an anchor for a pass that threw), and the
   * two throw sites are handled differently BECAUSE they leave different
   * bytes: a throw from `mkdirSync` lands nothing, so the set is still true
   * and stays; a throw from INSIDE the write may have landed a prefix, so the
   * cached set is DROPPED (r4) and the retry rebuilds it from the log —
   * its maker reads the tail, a complete final line without `\n` parses,
   * the seal closes it, and only what really is missing is written.
   */
  async function appendRecords(adapterId, convId, records, { poll = false } = {}) {
    if (goneAccounts.has(adapterId)) return { appended: 0, duplicates: 0, lastAt: null, lastText: null, healed: false, freshAt: [], fresh: [], widened: [], gone: true };   // 主开发 r2819 (B-92fc): a purged account's late write makes nothing
    const list = Array.isArray(records) ? records : [];
    // r7731 MUST 2 (iii): a page that brings nothing to judge asks no set (a poll of nothing new never reads a tail)
    if (!list.some((r) => r && r.vendorId)) return { appended: 0, duplicates: 0, lastAt: null, lastText: null, healed: false, freshAt: [], fresh: [], widened: [] };
    const gone = goneSince(adapterId);   // the account as it stands at the ASK (r15481 (c)), whatever the wait for the line
    return inLine(logLine, `${adapterId}/${convId}`, () => appendInLine(adapterId, convId, records, list, { poll, gone }));
  }
  /** appendRecords' work, one at a time a conversation (its line): judged against the set, written, learned — nothing of another append,
   *  and no rewrite's last step, stands between any two of them */
  async function appendInLine(adapterId, convId, records, list, { poll, gone }) {
    const removed = () => ({ appended: 0, duplicates: 0, lastAt: null, lastText: null, healed: false, freshAt: [], fresh: [], widened: [], gone: true });
    if (gone()) return removed();
    let set;   // B-54e3 (主开发 r16194): made off the loop, INSIDE the line: what came first is judged, written and learned before the next is judged
    try { ({ set } = await dedupSetAsync(adapterId, convId)); } catch (e) { if (gone()) return removed(); throw e; }
    if (gone()) return removed();
    if (poll) markHot(`${adapterId}/${convId}`);   // r7787 (a): the POLL's own ingest alone marks its set hot (it comes back to that conversation); no other writer does
    const fresh = [];
    // A batch may legally carry the same vendorId twice (a vendor page and its
    // replayed boundary in one call). This set dies with the call, so it can
    // never outlive a failed write the way the durable one would.
    const inBatch = new Set();
    let duplicates = 0;
    const offers = [];   // lane lark-threads (A1): a duplicate that names a place — offered to the place door
    for (const r of list) {
      if (!r || !r.vendorId) continue;
      if (set.has(r.vendorId) || inBatch.has(r.vendorId)) { duplicates++; if (set.has(r.vendorId) && (r.threadKey || r.root)) offers.push(r); continue; }
      inBatch.add(r.vendorId);
      fresh.push(r);
    }
    const widened = offers.length ? await widenQuiet(adapterId, convId, offers, { src: placeSrcOf(records) }) : [];
    if (!fresh.length) return { appended: 0, duplicates, lastAt: null, lastText: null, healed: false, freshAt: [], fresh: [], widened };
    const fp = logPath(adapterId, convId);
    if (!(await logFolder(adapterId, fp, gone))) return removed();
    // r7288: a dedup build in flight reads again when this append ENDS, however it ends — `wrote` (it stands), forgetSet (it failed, a prefix may
    // have landed), the purge (the account went) — and once an append, so one append never spoils both reads of a build. (The release's lines
    // below stay byte for byte: the heavy suites rebuild the pre-fix store from them)
    let healed;
    try {
      healed = await appendLines(adapterId, fp, fresh.map((r) => JSON.stringify(r)).join('\n') + '\n', gone);
    } catch (e) {
      if (e && e.written) markCollided(adapterId, convId, fresh);   // r12668: written whole, its close threw
      dedup.delete(`${adapterId}/${convId}`);   // r4: the log is the only witness now
      forgetSet(`${adapterId}/${convId}`);
      throw e;
    }
    if (healed === null || gone()) return removed();   // r15481 (c): removed under the write — its file went with the account
    // DURABLE NOW — and only now may the set claim to hold them.
    for (const r of fresh) rememberVendorId(set, r.vendorId);
    // …and the set that stands NOW, when it is another one: let go by the bound, or built by a place's reader, while these bytes were written
    // (it read the log before they were there — left as it is, the next page's copy of these messages would be written a second time)
    { const cur = dedup.get(`${adapterId}/${convId}`); if (cur && cur !== set) for (const r of fresh) rememberVendorId(cur, r.vendorId); }
    noteArrival(adapterId, path.basename(fp));   // B-5ab4 step 4 (r10121): the hub's own order of arrival — what a running search says at its end
    { const ws = appendWatch.get(`${adapterId}/${convId}`); if (ws) for (const aw of ws) for (const r of fresh) aw.add(String(r.vendorId)); }   // r7287 (b): a trim in flight hears every append
    markCollided(adapterId, convId, fresh);   // r12547 F3: an older page in flight that holds one of these ids leaves it out (or out of its tail)
    { const bp = basePlaces.get(`${adapterId}/${convId}`); if (bp) for (const r of fresh) notePlace(bp, r); }
    { const k = `${adapterId}/${convId}`; if (dedup.has(k)) { weighSet(k); fitSets(k); } }   // r7731: what it remembered weighed at once
    let lastAt = null, lastText = null;
    // lane lark-system-records: a vendor notice never moves the row's last line / instant (the preview is the newest MESSAGE)
    // lane gmail-draft-not-a-message: nor does an unsent draft (nobody received it — a row sorted by a draft's date read as new mail)
    for (const r of fresh) if (!isSystemRecord(r) && !isDraftRecord(r) && Number.isFinite(r.at) && (lastAt === null || r.at > lastAt)) { lastAt = r.at; lastText = typeof r.text === 'string' ? r.text : null; }
    // `freshAt`: each appended record's instant (P1 push — the exclusivity
    // measurement judges only records stamped after the lane began carrying
    // content, so a first ingest's backlog is never a "miss").
    // `fresh`: the appended records THEMSELVES (P2): the filter runs over
    // exactly what became durable, on every lane, which is what makes the
    // wake count a property of the corpus and not of the lane (fence 12).
    // `lastText` (2.369.159, the IM-first group list — design §22): the newest
    // appended record's text, so the index can cache the row's LAST LINE beside
    // its `lastAt` (a derived, re-derivable cache like `unread`, never a fact).
    wrote(adapterId, convId, { kind: 'append', fresh });
    return { appended: fresh.length, duplicates, lastAt, lastText, healed, freshAt: fresh.map((r) => (Number.isFinite(r.at) ? r.at : 0)), fresh: fresh.slice(), widened };
  }

  /**
   * THE LOG SEALS A PARTIAL LAST LINE BEFORE IT GROWS (r3 — the other half of
   * invariant 2's r2 fix). An append is not atomic: node's `writeFileSync` /
   * `writeFileUtf8` loop over `write(2)` and throw AFTER earlier chunks have
   * landed, and a SIGKILL, an OOM kill or a power loss does the same — so the
   * three errnos the header names (ENOSPC, EIO, EDQUOT) are exactly the
   * documented short-write producers, and the log can be left ending in HALF
   * A LINE. The r2 fix correctly left the dedup set untouched on that throw,
   * so the batch was re-offered — and appended straight onto the fragment,
   * which made its FIRST record one unparseable line `readTail` skips while
   * the durable set now (correctly) remembered it: every later pass reported
   * it as a duplicate. One message, silently, for ever. Measured on the real
   * store: v1..v5 offered, `v4` unreadable on disk, a later pass `duplicates:2`.
   *
   * So: ONE 1-byte pread of the last byte, only when the file is non-empty,
   * and a `\n` first if it is not one. The fragment then stays as ONE
   * unparseable line the readers already skip and no subsequent record is
   * swallowed. The write itself LOOPS until every byte is out — a handle's
   * `write` returns a byte count and does not retry a short write, which is the
   * very shape this function exists to recover from. Returns whether it healed.
   *
   * B-574d (主开发 r15481): through a FileHandle, off the loop — asked INSIDE the
   * file's line of work only (no other append and no rename stands between its
   * look at the last byte and its bytes). On disk as before: no sync, none was.
   * `null` = the account was removed meanwhile: nothing of the write is left.
   */
  async function appendLines(adapterId, fp, payload, gone) {
    return logWrite(async () => {
      let healed = false, whole = false, none = false;
      try {
        const fh = await fs.promises.open(fp, 'a+', 0o600);   // a new log is the owning account's alone (an existing one keeps its bits; the root's 0700 closes it)
        try {
          const size = (await fh.stat()).size;
          none = gone();
          if (size > 0 && !none) {
            const last = Buffer.alloc(1);
            await readExact(fh, last, 0, 1, size - 1);   // r7700: the hub's one counted reader — an unread byte (0) is no newline: a separating newline is
            // written (at worst an empty line, never a record glued to the last)
            if (last[0] !== 0x0a) {
              await writeAll(fh, '\n');
              healed = true;
              console.warn(`[channels] ${fp}: the log ended in a partial line (an interrupted append) — sealed it before appending, so no record is swallowed`);
            }
          }
          if (!none) { await writeAll(fh, payload); whole = true; }
        } finally { await fh.close(); }
      } catch (e) {
        if (!gone()) { if (whole && e && typeof e === 'object') e.written = true; throw e; }   // r12668: the payload is in the log WHOLE — its close threw after it
        none = true;   // its folder went with the account under it
      }
      if (none) { await leaveNothing(adapterId, fp); return null; }
      return healed;
    });
  }
  async function writeAll(fh, str) {
    const buf = Buffer.from(str, 'utf-8');
    for (let off = 0; off < buf.length;) {
      const { bytesWritten } = await fh.write(buf, off, buf.length - off);
      if (!(bytesWritten > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' });
      off += bytesWritten;
    }
  }

  /**
   * THE PAGING ORDER IS `(at, vendorId)` — A TOTAL ORDER, NOT A TIMESTAMP (r2).
   *
   * `at` alone is NOT unique: Lark bursts share a millisecond and Gmail's
   * `internalDate` is second-derived, so a group of records sharing one
   * instant is the ROUTINE shape for the first real adapter. Paging on `at`
   * with a strict `<` then makes every record of such a group at or after a
   * page boundary PERMANENTLY UNREACHABLE — the bytes are on disk and the user
   * can never scroll back to them. That is the `slice(offset, limit)` class
   * this repo names as the machine behind three paging incidents.
   *
   * `vendorId` is unique per conversation BY INVARIANT 2 (it is the dedup
   * key), so `(at, vendorId)` is a genuine strict total order and the caller
   * pages by handing back the boundary record's BOTH halves. The sort makes
   * the order the store SERVES identical to the order it PAGES by — ranking on
   * one and slicing by another is how the boundary became ambiguous.
   */
  const cmpRecord = (a, b) => {
    const d = (Number(a.at) || 0) - (Number(b.at) || 0);
    if (d) return d;
    const x = String(a.vendorId || ''), y = String(b.vendorId || '');
    return x < y ? -1 : x > y ? 1 : 0;
  };
  /** r7267 (A): the oldest record of a landed page, by the store's own order — `{at, vendorId}`; null when nothing landed. */
  const oldestLandedOf = (list) => { const m = list.filter((x) => x && Number.isFinite(Number(x.at)) && Number(x.at) > 0).reduce((o, x) => (!o || cmpRecord(x, o) < 0 ? x : o), null); return m ? { at: Number(m.at), vendorId: m.vendorId } : null; };   // a record with no real time never counts as moving the walk
  /** Is `r` strictly before the boundary `(before, beforeId)`? With no
   *  `beforeId` the whole equal-`at` group is at-or-after — the old, lossy
   *  behaviour, kept ONLY so a caller that cannot name a boundary record still
   *  gets a terminating page rather than an infinite one. */
  function ordersBefore(r, before, beforeId) {
    const a = Number(r.at) || 0, b = Number(before) || 0;
    if (a !== b) return a < b;
    if (beforeId === null || beforeId === undefined || beforeId === '') return false;
    return String(r.vendorId || '') < String(beforeId);
  }

  /**
   * The newest `limit` records, oldest-first by `(at, vendorId)`, optionally
   * strictly BEFORE a boundary record (the window's paging).
   *
   * IT SEEKS BACKWARD, ONE `TAIL_BYTES` WINDOW AT A TIME, UNTIL IT HAS ENOUGH
   * (r3). The r2 reader read the LAST window once and filtered by the
   * boundary, so once the window's paging walked past 2 MiB every page came
   * back empty and the window just stopped — while `trim()` deliberately kept
   * the records (5,000 / 90 days), so at the retention cap the oldest were
   * unreachable BY CONSTRUCTION for any average record over ~419 bytes.
   * Measured: 3,000 ordinary chat lines, 2.28 MiB, `trim` keeps all 3,000,
   * the window reaches 2,625. That is the r2 ⑤ class one layer down ("the
   * bytes are on disk and the user can never scroll back to them"), and it
   * also meant the DEDUP SET, rebuilt from the same reader, forgot everything
   * older than the window — a replayed old page past 2 MiB would have been
   * appended twice.
   *
   * A window's bytes are read at a byte offset, so its first line may be the
   * TAIL of a line that began in the earlier window: those bytes are carried
   * as BYTES (never decoded alone — a UTF-8 sequence can straddle the cut) and
   * joined onto the earlier window before it is decoded. The walk stops as
   * soon as `limit` candidates are in hand or byte 0 is reached, so the
   * window's own page (no boundary, 50 records) still costs one window, and
   * the whole file is read only by a caller that asks for more than a window
   * holds — `countSince`, whose answer is about the
   * whole log. Ordering is exact within what was read; a record filed more
   * than a window out of `at` order is the one shape this cannot see (a
   * page of the window and a mark-read ask readTailAsync to read on: `apart`,
   * `reach`), and
   * the r2 reader could not either.
   */
  // r7390 (9): TWO FLAGS — `strict`: a failure is thrown (only ENOENT reads empty); `raw` (by default as `strict`): the records as written,
  // no patch pass. A strict reader that serves records (the groups engine, the only one since B-54e3) passes `raw: false`
  function readTail(adapterId, convId, { limit = 50, before = null, beforeId = null, strict = false, raw = strict } = {}) {
    const fp = logPath(adapterId, convId);
    const want = Math.max(1, limit);
    const out = [];
    let fd;
    // For a READER a log that cannot be read is an EMPTY read (ENOENT is the
    // routine "no log yet", and a render that shows nothing for one tick
    // self-heals). Under `strict` only ENOENT is empty; every other error is
    // thrown, because an unreadable log is not an empty one (r5; the reader
    // whose answer WRITES bytes, the dedup set's, is dedupSetAsync now).
    try { fd = fs.openSync(fp, 'r'); } catch (e) { if (strict && e.code !== 'ENOENT') throw e; return []; }
    try {
      const size = fs.fstatSync(fd).size;
      let end = size;
      let carry = Buffer.alloc(0);   // the head fragment of the LATER window's first line
      while (end > 0 && out.length < want) {
        const start = Math.max(0, end - TAIL_BYTES);
        const buf = Buffer.allocUnsafe(end - start);
        // r7287 (b) (my reader's find, in the release): the count was not read — a short or nought read parsed the unread part of the
        // buffer as lines: strict throws the store's «log changed», a reader reads empty
        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) { if (strict) throw logChanged(); return []; }
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) {
          // never serve half a line: everything before the first newline may
          // continue a line that began earlier — hand it to the next window
          const nl = chunk.indexOf(0x0a);
          carry = nl < 0 ? chunk : chunk.subarray(0, nl);
          chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1);
        } else carry = Buffer.alloc(0);
        for (const line of chunk.toString('utf-8').split('\n')) {
          if (!line) continue;
          let r; try { r = JSON.parse(line); } catch { continue; }
          if (before !== null && !ordersBefore(r, before, beforeId)) continue;
          out.push(r);
        }
        end = start;
      }
    } catch (e) { if (strict) throw e; return []; } finally { try { fs.closeSync(fd); } catch {} }
    out.sort(cmpRecord);
    // lane lark-threads (A1): every READ serves the record as its place patches make it (`raw`: the bytes as written)
    return raw ? out.slice(-want) : patched(adapterId, convId, out.slice(-want));
  }

  /** readTail's ASYNC twin (lane queued-is-not-woke laws 2 + 3, shape C — the wait reading's log read, OFF THE LOOP): the same backward window
   *  walk, order and patches, through a FileHandle — no synchronous call. An unreadable log throws (never an empty read):
   *  its caller says nothing until it can read. `maxBytes` bounds what it reads and `windowBytes` each window (the wait
   *  reading: 64 KB windows, 256 KB in all — every parse a small slice of the loop). → {records, whole: it reached the start}
   *  Row B-5ab4 unit 2b cure (主开发 r6814 MUST 1, law D2): `before` / `beforeId` page BEFORE a boundary by readTail's own rule
   *  (ordersBefore) — the person's window pages through it (the engine's messagesAsync and loadOlder), never the synchronous walk.
   *  主开发 r7780 THE COLD READ (`cold: true`, lane bl-vault's account-wide keep pass — a reader that touches EVERY conversation of an
   *  account): the same walk, and the page handed with its kinds re-judged as every reader does (asSystemRecord, asDraftRecord) and NO
   *  place patch — placesOf is never asked, so the place cache (the poll's hot places) is neither filled nor let go and no side file is
   *  read on the loop at a miss; this walk keeps no count and builds no set: the store's caches stay as it found them.
   *  B-54e3 (主开发 r16155): the PLACES are read off the loop too, before the walk (placesFirst) — `sidesUnread` names the error when
   *  they could not be (the records come as written); `bytes` = what the walk read of the log.
   *  B-9692: `reach` = the instant of the newest message its caller knows of (its row's). THE LOG'S END IS WHAT WAS WRITTEN LAST, NOT WHAT WAS
   *  SAID LAST: a thread's walk writes its old replies there, and more than a window of them may stand behind the newest messages. With `limit`
   *  in hand the walk goes on until it holds a record as new as `reach`, REACH_BYTES from the end at most. A notice of the service and an unsent
   *  draft are no message there, as in the row's own time (appendInLine's `lastAt`): one that stands behind the old replies ends no walk.
   *  B-9692 unit 2: `apart` = the service lists a thread's replies by themselves, so a walk of a thread may have filed any number of old ones between
   *  the conversation's own messages. No such reply counts toward `limit`: the walk goes on until it holds `limit` messages that are none, and the page
   *  is the newest `limit` of ALL it read, replies among them. Its bound is REACH_BYTES past the last window that held an own message from the
   *  boundary on (such a window says that the boundary is not reached yet: the way there is as long as it is). Both may be asked: then both must hold.
   *  AND A CATCH-UP MAY LIE THE WRONG WAY ROUND (unit 3): its pages were filed newest first until 2.369.457, and one that was cut has its older ones
   *  behind it still. Fewer than CATCH_UP_MAX messages of such a walk stand behind a newer one of it, so this one goes on until that many more of the conversation's own
   *  are in hand than the page holds: then nothing further up is newer than the page's oldest.
   *  `beside` = so many replies are read and answered beside the `limit` (the thread index: a long thread brought late pushes no other's lines out of it, r17323).
   *  WHAT COUNTS AS A REPLY is told by the record: it stands in a thread and is not its first message. A Lark quote does so too, though its chat lists
   *  it: that costs reading and loses no message. */
  const isThreadReply = (r) => !!(r.threadKey && (r.root || r.replyTo));
  const coldRecords = (recs) => recs.map(asSystemRecord).map(asDraftRecord);
  async function readTailAsync(adapterId, convId, { limit = 50, maxBytes = Infinity, windowBytes = TAIL_BYTES, before = null, beforeId = null, cold = false, raw = false, placed = false, pick = null, reach = -Infinity, apart = false, beside = 0 } = {}) {
    const fp = logPath(adapterId, convId);
    let want = Math.max(1, limit), aside = 0; const need = apart ? want + CATCH_UP_MAX : 0;
    const out = [];
    const pl = raw || cold ? null : await placesFirst(adapterId, convId);
    if (placed && pl && pl.unread) return { records: [], sidesUnread: pl.unread };   // no use without its places: the log is not read for it (B-54e3)
    let fh;
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return { records: [], whole: true }; throw e; }
    let end = 0, bytes = 0, behind = 0;   // `behind` = the messages met that are not before the boundary
    let stale = false;   // the chain's follow (主开发 r6836 (1)): a clear or a fold renamed a new file in during the walk
    try {
      end = (await fh.stat()).size;
      let carry = Buffer.alloc(0), read = 0, newest = -Infinity, own = 0, past = 0;   // `own` = the messages in hand that are no thread's reply, `past` = where the boundary was last seen to lie further up
      while (end > 0 && (out.length < want || ((newest < reach || own < need) && read - past < REACH_BYTES)) && read < maxBytes) {
        const start = Math.max(0, end - Math.max(1, Math.min(windowBytes, maxBytes - read)));
        read += end - start; bytes = read;
        const buf = Buffer.allocUnsafe(end - start);
        const bytesRead = await readExact(fh, buf, 0, buf.length, start);   // r7700: the hub's one counted reader
        if (bytesRead !== buf.length) throw logChanged();   // row B-5ab4 unit one follow (主开发 r6617 R4) + unit 2c (r6700): a log cut short under the handle — never parsed, and said as its doc says (it throws, as the page reader)
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) {
          const nl = chunk.indexOf(0x0a);
          carry = nl < 0 ? chunk : chunk.subarray(0, nl);
          chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1);
        } else carry = Buffer.alloc(0);
        for (const line of chunk.toString('utf-8').split('\n')) {
          if (!line) continue;
          let r; try { r = JSON.parse(line); } catch { continue; }
          const reply = apart && isThreadReply(r);
          if (before !== null && !ordersBefore(r, before, beforeId)) { if (!reply) past = read; behind++; continue; }   // row B-5ab4 unit 2b cure (主开发 r6814 MUST 1): readTail's boundary, off the loop
          if (!reply) own++;
          if (Number(r.at) > newest && !isSystemRecord(r) && !isDraftRecord(r)) newest = Number(r.at);
          if (aside < beside && isThreadReply(r)) { aside++; want++; }
          out.push(pick ? pick(r) : r);   // `pick` (B-54e3): what is kept of a record, of many read
        }
        if (apart && out.length > want) { out.sort(cmpRecord); out.splice(0, out.length - want); }   // the old replies met on the way are not kept
        end = start;
      }
      stale = !(await sameFile(fh, fp));   // asked while the handle is open: its inode cannot have come back
    } finally { try { await fh.close(); } catch {} }
    out.sort(cmpRecord);
    // r7288: `raw` — the dedup build reads the bytes as written (readTail's strict reader does the same: the door judges an offer
    // against the stored copy AND the patches apart)
    return { records: raw ? out.slice(-want) : cold ? coldRecords(out.slice(-want)) : patchedAfter(adapterId, convId, out.slice(-want), pl), whole: end <= 0, bytes, behind, ...(pl && pl.unread ? { sidesUnread: pl.unread } : {}), ...(stale ? { stale: true } : {}) };
  }
  /** the chain's follow (主开发 r6836 (1)): THE FILE A PAGE READ IS THE FILE THAT STANDS — compared after the walk through its own
   *  handle (the old inode still open, so its number cannot be reused): a clear or a fold that renamed its new file in meanwhile is
   *  seen, and the page is read again. */
  async function sameFile(fh, fp) { try { const [a, b] = await Promise.all([fh.stat(), fs.promises.stat(fp)]); return a.ino === b.ino && a.dev === b.dev; } catch { return false; } }
  /** the chain's follow (主开发 r6836 (1)): readTailAsync until the page is read from the file that stands — AT MOST TWO READS (a
   *  second one when a rename landed under the first, or the first came back short); a log rewritten under both answers `stale`
   *  (its caller says the page could not be read, by name — never the words from before a clear). A COLD read (r7780 (iii)) never answers
   *  such a page: a log replaced under both reads throws «not read» (ECHANGED). */
  async function readTailSettled(adapterId, convId, opts = {}) {
    let r;
    try { r = await readTailAsync(adapterId, convId, opts); } catch (e) { if (!e || e.code !== 'ECHANGED') throw e; r = { stale: true }; }
    if (!r.stale) return r;
    const again = await readTailAsync(adapterId, convId, opts);
    if (again.stale && opts.cold) throw logChanged();   // r7780 (iii): a COLD read is never a page of a file replaced under both reads — «not read», by name
    return again;
  }

  /** 主开发 r8656 (1), THE DEEP PAGE: the keep pass's page by a BYTE CURSOR — the newest `limit` records ordering before
   *  (before, beforeId), COLD, and the CURSOR of the page's oldest line ({ off, ino, dev, size }: its byte offset in the log as it
   *  stood). Given the cursor of the page before, the walk STARTS AT ITS OFFSET: no newer line is read or parsed again, so a pass over
   *  a conversation of N records parses about N lines, never the N² / 400 of the read by time from the end. It is trusted ONLY while
   *  the log is the very one it was taken from: the same inode and device, the same size (nothing appended, nothing cut), a newline
   *  right before the offset, and the line AT the offset the boundary record itself (its time and its id). Any other log — rewritten,
   *  torn, grown since — is read BY TIME from its end, exactly as readTailAsync reads it (the same windows, the same stop rule): a page
   *  is never read from a stale offset. 主开发 r8767 THE ORDER LAW: the cursor's page is the time road's page ONLY on a log filed in the
   *  store's strict order — and the store appends in arrival order, never sorting (a thread's replies with old instants land at the END,
   *  a poll files an older record after a newer one, a vendor's instants are skewed) — so the cursor is trusted only on a log PROVEN in
   *  order (provenOrdered: one read of the log whole, kept for the file as it stands); on any other log every page goes by time (said
   *  once for that file). The file's numbers are compared as TEXT (a BigInt stat: an inode past 2^53 is never rounded).
   *  B-9692 (主开发 r17267): THE ROAD BY TIME IS EXACT ON ANY LOG. It read windows from the log's end until `limit` records stood in hand, so what was
   *  said behind more than a window of old replies (a walk of a thread files them at the end) stood on no page: their files were never fetched, and
   *  the pass said that it was done. The proof's one read keeps each PART of the log too (whole lines, about a window), with the oldest and the
   *  newest instant in it (keepShape); a page reads the parts by their newest record, newest first, and ends where no part left can hold a
   *  record newer than its oldest. A log of one window or less is one part. `again` (the pass that comes back once, attachment-auto.js): a
   *  conversation the former road read right, one window or less or proven in order, answers `passed` with nothing at its first page.
   *  → { records, cursor, road: 'cursor' | 'time' | 'passed' } (`stale` when a rename landed meanwhile) */
  const KEEP_CURSOR_WINDOW = 256 * 1024;   // r8656 (1): the cursor road's window — a page of 200 records is far under it
  /** 主开发 r8767: THE ORDER PROOF — is the log, as it stands, filed in the store's strict order ((at, vendorId) rising from each line to
   *  the next)? Read ONCE whole through the page's own handle (off the loop, a yield between windows; a line that does not parse is
   *  passed by, as every reader passes it by), and kept for the file as it stands: its inode, device, size and modified time — any write
   *  moves one of them. ONE entry a conversation, dropped with its count (forgetCount / forgetCounts). A log not in order is SAID once
   *  for that file: its pages go by time, over its `parts` (B-9692: four numbers for each window of it). key → { id, ordered, parts } */
  const keepOrder = new Map();
  const provenOrdered = async (...log) => (await keepShape(...log)).ordered;
  /** `each` = every record of it, in the log's own order, for one who asks more of the same read (tracesAsync): then the log is read though its shape is kept. */
  async function keepShape(adapterId, convId, fh, st, each = null) {
    const key = `${adapterId}/${convId}`, id = `${st.ino}:${st.dev}:${st.size}:${st.mtime}`;
    const k = keepOrder.get(key);
    const noted = (shape) => {   // once for this file, whoever read it first: the keep pass's page, or the one look that asked for its records too
      if (shape.ordered || shape.said || each) return shape;
      shape.said = true; warn(`[channels] ${adapterId}/${convId}: the keep pass reads this log's pages by time — it is not filed in order (a record filed after a later one; ${st.size} bytes): the cursor's gain does not cover it`);
      return shape;
    };
    if (!each && k && k.id === id) return noted(k);
    let ordered = true, prev = null, pos = 0, from = 0, carry = Buffer.alloc(0);
    const parts = [];
    while (pos < st.size) {
      const n = Math.min(TAIL_BYTES, st.size - pos);
      const buf = Buffer.allocUnsafe(n);
      await readExactly(fh, buf, n, pos);   // within the size it stood at: a shorter read is a log cut under the handle (R4)
      pos += n;
      let chunk = carry.length ? Buffer.concat([carry, buf]) : buf;
      if (pos < st.size) {
        const nl = chunk.lastIndexOf(0x0a);
        carry = nl < 0 ? chunk : chunk.subarray(nl + 1);
        chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(0, nl);
      } else carry = Buffer.alloc(0);
      let oldest = Infinity, newest = -Infinity;
      for (const line of chunk.toString('utf-8').split('\n')) {
        if (!line) continue;
        let r; try { r = JSON.parse(line); } catch { continue; }
        if (prev && cmpRecord(prev, r) >= 0) ordered = false;
        prev = r;
        const at = Number(r.at) || 0;   // the order's own reading of an instant (cmpRecord)
        if (at < oldest) oldest = at;
        if (at > newest) newest = at;
        if (each) each(r);
      }
      const to = pos - carry.length;   // the end of the last whole line read
      if (oldest <= newest) parts.push({ from, to, oldest, newest });
      from = to;
      if (pos < st.size) await pageTurn();
    }
    const shape = { id, ordered, parts, said: !!(k && k.id === id && k.said) };
    keepOrder.set(key, shape);
    return noted(shape);
  }
  /** the records of whole lines (`chunk`, its first byte at `base` in the log) before the boundary, into `hits`, each with its line's place; read
   *  from the last line back, until `most` are in hand */
  function keepHits(hits, chunk, base, before, beforeId, most) {
    const lines = [];
    for (let a = 0, i = chunk.indexOf(0x0a); ; i = chunk.indexOf(0x0a, a)) {
      const b = i < 0 ? chunk.length : i;
      if (b > a) lines.push([a, b]);
      if (i < 0) break;
      a = i + 1;
    }
    for (let k = lines.length - 1; k >= 0 && hits.length < most; k--) {
      const [a, b] = lines[k];
      let r = null; try { r = JSON.parse(chunk.toString('utf-8', a, b)); } catch { r = null; }
      if (r && (before === null || ordersBefore(r, before, beforeId))) hits.push({ r, so: base + a });
    }
  }
  async function readKeepPageAsync(adapterId, convId, { limit = 200, before = null, beforeId = null, cursor = null, windowBytes = TAIL_BYTES, again = false } = {}) {
    const fp = logPath(adapterId, convId);
    const want = Math.max(1, limit);
    const win = Math.max(1, Number(windowBytes) || TAIL_BYTES);
    let fh;
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return { records: [], cursor: null, road: 'time' }; throw e; }
    try {
      const sb = await fh.stat({ bigint: true });   // r8767: the file's numbers whole — an inode past 2^53 is compared as text, never rounded
      const st = { size: Number(sb.size), ino: String(sb.ino), dev: String(sb.dev), mtime: String(sb.mtimeNs) };
      let end = st.size, road = 'time';
      if (again && before === null && (st.size <= win || await provenOrdered(adapterId, convId, fh, st))) return { records: [], cursor: null, road: 'passed' };   // B-9692: the former road read it right
      const c = cursor && typeof cursor === 'object' ? cursor : null;
      if (c && before !== null && Number.isInteger(c.off) && c.off >= 0 && c.off < st.size && c.ino === st.ino && c.dev === st.dev && c.size === st.size) {
        const from = c.off > 0 ? c.off - 1 : 0;
        const head = Buffer.allocUnsafe(Math.min(64 * 1024 + 1, st.size - from));
        await readExactly(fh, head, head.length, from);   // within the size it stood at: a shorter read is a log cut under the handle (R4)
        const h = head, lead = c.off > 0 ? 1 : 0;
        const nl = h.indexOf(0x0a, lead);
        let r0 = null;
        if ((lead === 0 || h[0] === 0x0a) && nl >= 0) { try { r0 = JSON.parse(h.toString('utf-8', lead, nl)); } catch { r0 = null; } }
        if (r0 && Number(r0.at) === Number(before) && String(r0.vendorId == null ? '' : r0.vendorId) === String(beforeId == null ? '' : beforeId)) { end = c.off; road = 'cursor'; }
        if (road === 'cursor' && !(await provenOrdered(adapterId, convId, fh, st))) { end = st.size; road = 'time'; }   // r8767: the order law — a log not proven in order is paged by time
      }
      const hits = [], byTime = (x, y) => cmpRecord(x.r, y.r);
      let carry = Buffer.alloc(0);
      if (road === 'time' && st.size > 0) {
        // B-9692: the parts by their newest record, newest first. A part wholly past the boundary holds nothing of the page; and once the page is
        // full, neither does any part whose newest is older than the page's oldest
        const parts = st.size <= win ? [{ from: 0, to: st.size, newest: Infinity }] : (await keepShape(adapterId, convId, fh, st)).parts.filter((p) => before === null || p.oldest <= (Number(before) || 0)).sort((x, y) => y.newest - x.newest);
        for (const p of parts) {
          if (hits.length >= want && p.newest < (Number(hits[0].r.at) || 0)) break;
          const buf = Buffer.allocUnsafe(p.to - p.from);
          await readExactly(fh, buf, buf.length, p.from);
          keepHits(hits, buf, p.from, before, beforeId, Infinity);
          hits.sort(byTime);
          hits.splice(0, Math.max(0, hits.length - want));
        }
      }
      // the cursor's road reads smaller windows and parses its lines from the NEWEST back, stopping at the page (on the log the cursor
      // was taken from, the newest `want` lines before the boundary ARE the page)
      const step = Math.min(win, KEEP_CURSOR_WINDOW);
      while (road === 'cursor' && end > 0 && hits.length < want) {
        const start = Math.max(0, end - step);
        const buf = Buffer.allocUnsafe(end - start);
        await readExactly(fh, buf, buf.length, start);
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        let base = start;
        if (start > 0) {
          const nl = chunk.indexOf(0x0a);
          if (nl < 0) { carry = chunk; end = start; continue; }   // a line longer than the window: carried whole
          carry = chunk.subarray(0, nl); chunk = chunk.subarray(nl + 1); base = start + nl + 1;
        } else carry = Buffer.alloc(0);
        keepHits(hits, chunk, base, before, beforeId, want);
        end = start;
      }
      const stale = !(await sameFile(fh, fp));
      if (stale) return { records: [], cursor: null, road, stale: true };
      hits.sort(byTime);
      const tp = hits.slice(-want);
      const oldest = tp[0];
      return { records: coldRecords(tp.map((x) => x.r)), cursor: oldest ? { off: oldest.so, ino: st.ino, dev: st.dev, size: st.size } : null, road };
    } finally { try { await fh.close(); } catch (e) { warn(`[channels] ${adapterId}/${convId}: the keep page's log could not be closed (${(e && e.code) || 'error'})`); } }   // a read handle: said, never under an empty catch
  }
  /** r8656 (1): the keep page from the file that stands — at most two reads (as readTailSettled); a log replaced under both throws
   *  «changed» (ECHANGED), never a page of a file that went */
  async function readKeepPageSettled(adapterId, convId, opts = {}) {
    let r;
    try { r = await readKeepPageAsync(adapterId, convId, opts); } catch (e) { if (!e || e.code !== 'ECHANGED') throw e; r = { stale: true }; }
    if (!r.stale) return r;
    const again = await readKeepPageAsync(adapterId, convId, { ...opts, cursor: null });
    if (again.stale) throw logChanged();
    return again;
  }
  /** B-7169: ONE READ OF A LOG for what it tells of the catch-ups that wrote it (PURE channel-stretch.js `traces`): `tell.feed` gets every message, in the
   *  log's own order. The shape that the keep pass asks for is kept from the same read. → true, or false: the file changed meanwhile (asked again later); a conversation without a log has nothing to tell. */
  async function tracesAsync(adapterId, convId, tell) {
    const fp = logPath(adapterId, convId);
    let fh;
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return true; throw e; }
    try {
      const sb = await fh.stat({ bigint: true });
      await keepShape(adapterId, convId, fh, { size: Number(sb.size), ino: String(sb.ino), dev: String(sb.dev), mtime: String(sb.mtimeNs) }, (r) => tell.feed(r));
      return await sameFile(fh, fp);
    } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
  }
  /** B-7169: WHICH OF THESE THE LOG DOES NOT HOLD, by id: first what the store knows by heart, then the parts of the log (keepShape) that hold messages of their
   *  time. A page that is held whole costs that read and no write. */
  async function notHeldAsync(adapterId, convId, records) {
    const { set } = await dedupSetAsync(adapterId, convId);
    let left = (Array.isArray(records) ? records : []).filter((r) => r && r.vendorId && !set.has(r.vendorId));
    if (!left.length) return left;
    const fp = logPath(adapterId, convId), at = left.map((r) => Number(r.at) || 0), low = Math.min(...at), high = Math.max(...at);
    let fh;
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return left; throw e; }
    try {
      const sb = await fh.stat({ bigint: true }), { parts } = await keepShape(adapterId, convId, fh, { size: Number(sb.size), ino: String(sb.ino), dev: String(sb.dev), mtime: String(sb.mtimeNs) });
      for (const p of parts) {
        if (p.newest < low || p.oldest > high || !left.length) continue;
        const buf = Buffer.allocUnsafe(p.to - p.from), ids = new Set();
        await readExactly(fh, buf, buf.length, p.from);
        for (const line of buf.toString('utf-8').split('\n')) { if (!line) continue; let r; try { r = JSON.parse(line); } catch { continue; } ids.add(String(r.vendorId)); }
        left = left.filter((r) => !ids.has(String(r.vendorId)));
        await pageTurn();
      }
      if (!(await sameFile(fh, fp))) throw logChanged();
      return left;
    } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
  }
  /** row B-5ab4 unit one follow (主开发 r6617 R3): THE KEPT COUNT of a log's newlines — counted ONCE (a pass off the loop), then moved
   *  by the bytes appended since (the store appends at the end: only the bytes past the size it was counted at are read). A log whose
   *  inode moved, that shrank, or whose last bytes before that size are not the ones counted (a rewrite, a trim, a prepend, a
   *  truncate-back) is counted again once. key → {ino, size, nl, tail} */
  const lineCounts = new Map();   // row B-5ab4 unit 2b (主开发 r6700): ONE entry a conversation that exists — dropped at every write that is not an append (a trim, a prepend, a rewrite, a fold) and with its account — a reaction's side line
  // (kind 'side': the side file alone) leaves the message log and its count as they are (row B-5ab4 unit 2b cure, 主开发 r6814)
  function forgetCount(adapterId, convId) { lineCounts.delete(`${adapterId}/${convId}`); keepOrder.delete(`${adapterId}/${convId}`); }   // r8767: the order proof with it
  function forgetCounts(adapterId) { for (const k of [...lineCounts.keys()]) if (k.startsWith(`${adapterId}/`)) lineCounts.delete(k); for (const k of [...keepOrder.keys()]) if (k.startsWith(`${adapterId}/`)) keepOrder.delete(k); }
  const pageTurn = () => new Promise((r) => setImmediate(r));   // a yield between the count's windows (its own name: unit 2a's nextTurn lives in the same scope)
  const COUNT_TAIL = 64;
  const logChanged = () => Object.assign(new Error('the message log changed while it was read — read it again'), { code: 'ECHANGED' });
  // r7493 (a): a log that could not be read is «not read» WHATEVER the failure's kind (a short read, an i/o error after a good open):
  // the same named reply — never «no such record», never «none»
  const notReadOf = (e) => (e && e.code === 'ECHANGED' ? e : Object.assign(new Error(`the message log could not be read (${(e && e.code) || (e && e.message) || e}) — read it again`), { code: 'ECHANGED', cause: e }));
  async function readExactly(fh, buf, n, pos) { if (await readExact(fh, buf, 0, n, pos) !== n) throw logChanged(); }   // R4: a short read is never parsed (r7700: the counted reader)
  async function keptNewlines(fh, key, st, windowBytes) {
    const c = lineCounts.get(key);
    let nl = 0, pos = 0;
    if (c && c.ino === st.ino && st.size >= c.size) {
      const k = Math.min(COUNT_TAIL, c.size), t = Buffer.allocUnsafe(k);
      if (k) await readExactly(fh, t, k, c.size - k);
      if (t.equals(c.tail)) { nl = c.nl; pos = c.size; }
    }
    const buf = Buffer.allocUnsafe(Math.max(1, Math.min(windowBytes, st.size - pos)));
    while (pos < st.size) {
      const n = Math.min(buf.length, st.size - pos);
      await readExactly(fh, buf, n, pos);
      for (let i = buf.indexOf(0x0a); i >= 0 && i < n; i = buf.indexOf(0x0a, i + 1)) nl++;
      pos += n;
      if (pos < st.size) await pageTurn();
    }
    const k = Math.min(COUNT_TAIL, st.size), tail = Buffer.allocUnsafe(k);
    if (k) await readExactly(fh, tail, k, st.size - k);
    lineCounts.set(key, { ino: st.ino, size: st.size, nl, tail });
    return nl;
  }
  const pageChains = new Map();   // R3: at most one walk in flight a conversation — the next waits
  /** row B-5ab4 unit one (主开发 r6561 / follow r6617 — an agent pages backwards through everything stored): ONE PAGE of a conversation's
   *  stored log, OFF THE LOOP, in ONE backward walk by windows (`windowBytes`, TAIL_BYTES by default, as readTailAsync) through a
   *  FileHandle. THREE ROADS: no boundary — the newest `limit` records IN THE LOG's OWN ORDER (its last lines); `beforeMsg` = a stored
   *  message's vendorId — the `limit` records stored right BEFORE that line, in the log's order (R1: whatever times the records carry,
   *  every stored record is answered exactly once across the pages; the boundary's line is found by its bytes, parsed, its OWN id
   *  compared); `before` = a time (with `beforeId` its tie) — the newest `limit` records ordering before it, by time (as readTail;
   *  a record filed out of time order may fall outside every page of this road — said in the manual). `older` = the records stored
   *  BEFORE the page: the kept newline count (R3: never recounted a read) less the newlines from the page's first line to the end.
   *  A boundary message the log does not hold answers `found: false`. A log cut short under the handle throws (R4). Row B-5ab4 unit
   *  2b: `beforeMsg` may be a PLACE (`<id>#p<offset>`, `firstAt` of the page before) — see idBoundaryOf; at most PAGE_WAIT_MAX walks
   *  wait a conversation (past it: EPAGESBUSY), and a walk whose `signal` aborted before its turn is not run (EGONE).
   *  A FOURTH (`apart`, 主开发 r17323): where the service lists a thread's replies by themselves, a walk of a thread files hundreds of old ones at the log's end, and
   *  its last lines are those alone. There all three are the window's own page (readTailAsync `apart`, `reach`): the newest messages before the boundary, by time. →
   *  {records, older, found, firstAt} */
  const PAGE_WAIT_MAX = 8;   // row B-5ab4 unit 2b (主开发 r6700): walks a conversation may hold waiting — past it a read is refused by name
  const pageWaiting = new Map();   // key → how many walks wait or run
  function readPageAsync(adapterId, convId, opts = {}) {
    const key = `${adapterId}/${convId}`;
    const n = pageWaiting.get(key) || 0;
    if (n >= PAGE_WAIT_MAX) return Promise.reject(Object.assign(new Error(`${PAGE_WAIT_MAX} pages of this conversation are already being read — read again when they are answered`), { code: 'EPAGESBUSY' }));
    pageWaiting.set(key, n + 1);
    const sig = opts && opts.signal;
    const run = (pageChains.get(key) || Promise.resolve()).catch(() => { }).then(() => {
      if (sig && sig.aborted) throw Object.assign(new Error('the page\'s caller is gone'), { code: 'EGONE' });   // a waiting walk whose caller left is never run
      return readPageNow(adapterId, convId, opts).then((r) => (r && r.stale ? readPageNow(adapterId, convId, opts) : r)).then((r) => {   // r6836 (1): read again once
        if (r && r.stale) throw logChanged();   // rewritten under both reads: said (the agents' road answers «unreadable», asked again)
        return r;
      });
    });
    pageChains.set(key, run);
    const done = () => { const m = (pageWaiting.get(key) || 1) - 1; if (m > 0) pageWaiting.set(key, m); else pageWaiting.delete(key); if (pageChains.get(key) === run) pageChains.delete(key); };
    run.then(done, done);
    return run;
  }
  // row B-5ab4 unit 2b (主开发 r6700): A PAGE's BOUNDARY IS A PLACE — `<vendorId>#p<offset in base 36>` (the page's first line's byte
  // offset beside its id). Under «keep» a log is not bounded and the dedup set holds the newest DEDUP_MAX ids only, so ONE id can be
  // stored twice (an old message re-listed past them); a boundary by id alone would mean its NEWEST copy and a walk could circle. The
  // place names the very line: a walk by the printed places answers every stored line once and cannot repeat. A place a rewrite moved
  // (a trim, a prepend, a fold: the line there is not that id) is found again by the OLDEST copy of its id (one walk to the first byte
  // — only then), so a walk still never goes back toward the end. A plain id (no place) means its newest copy, as before.
  const PLACE_RE = /^([\s\S]+)#p([0-9a-z]{1,12})$/;
  function idBoundaryOf(beforeMsg) {
    if (beforeMsg === null || beforeMsg === undefined) return null;
    const t = String(beforeMsg), m = PLACE_RE.exec(t);
    const id = m ? m[1] : t, at = m ? parseInt(m[2], 36) : -1;
    // a stored id may be a JSON number: both spellings found, the line's own id compared as a string
    const needles = [`"vendorId":${JSON.stringify(id)}`, ...(/^-?\d+(\.\d+)?$/.test(id) ? [`"vendorId":${id}`] : [])];
    return { id, at: Number.isFinite(at) ? at : -1, needles };
  }
  async function pageApart(adapterId, convId, { limit, before, beforeId, beforeMsg, windowBytes, reach }) {
    const bnd = idBoundaryOf(beforeMsg), hit = bnd ? await lookUpRecord(adapterId, convId, bnd.id) : null;
    if (hit && !hit.record) { if (hit.unread) throw notReadOf({ code: hit.unread }); return { records: [], older: 0, found: false, firstAt: -1 }; }
    const r = await readTailAsync(adapterId, convId, { limit, windowBytes, before: hit ? Number(hit.record.at) : before, beforeId: hit ? bnd.id : beforeId, apart: true, reach });
    if (r.stale || (r.whole && r.records.length < limit)) return { records: r.records, older: 0, found: true, firstAt: -1, ...(r.stale ? { stale: true } : {}) };
    let fh, lines = 0;
    try { fh = await fs.promises.open(logPath(adapterId, convId), 'r'); lines = await keptNewlines(fh, `${adapterId}/${convId}`, await fh.stat(), windowBytes); }
    finally { if (fh) try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
    return { records: r.records, older: Math.max(0, lines - r.behind - r.records.length), found: true, firstAt: -1 };
  }
  async function readPageNow(adapterId, convId, { limit = 50, before = null, beforeId = null, beforeMsg = null, windowBytes = TAIL_BYTES, apart = false, reach = -Infinity } = {}) {
    if (apart) return pageApart(adapterId, convId, { limit, before, beforeId, beforeMsg, windowBytes, reach });
    const fp = logPath(adapterId, convId);
    const want = Math.max(1, limit);
    const win = Math.max(1, Number(windowBytes) || TAIL_BYTES);
    const pl = await placesFirst(adapterId, convId);
    let fh;
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return { records: [], older: 0, found: beforeMsg === null, firstAt: -1 }; throw e; }
    const settled = async (v) => ((await sameFile(fh, fp)) ? v : { ...v, stale: true });   // the chain's follow (r6836 (1)): the agents' road too
    try {
      const st = await fh.stat();
      const size = st.size;
      const nlTotal = await keptNewlines(fh, `${adapterId}/${convId}`, st, win);
      const byTime = beforeMsg === null && before !== null;
      const bnd = idBoundaryOf(beforeMsg);
      const isBoundary = (line) => !!bnd && bnd.needles.some((n) => line.includes(n)) && (() => { try { const r = JSON.parse(line); return !!r && String(r.vendorId) === bnd.id; } catch { return false; } })();
      let found = beforeMsg === null, mode = bnd ? null : 'tail', full = false;
      let page = [], timeHits = [];
      let segs = 0, pageFirstSegs = 0, firstAt = -1, nlWalked = 0, lastStart = size, end = size, carry = Buffer.alloc(0), done = false;
      // THE ONE BACKWARD WALK: windows joined as BYTES (a line, or a character, across a window's edge decodes whole); a window cut at
      // its first newline (the line before it carried to the earlier window); every segment between newlines counted once, each with
      // its byte offset (split on the bytes, never on decoded text)
      while (end > 0 && !done) {
        const start = Math.max(0, end - win);
        const buf = Buffer.allocUnsafe(end - start);
        await readExactly(fh, buf, buf.length, start);
        for (let i = buf.indexOf(0x0a); i >= 0; i = buf.indexOf(0x0a, i + 1)) nlWalked++;
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        let base = start, skip = false;
        if (start > 0) {
          const nl = chunk.indexOf(0x0a);
          if (nl < 0) { carry = chunk; skip = true; } else { carry = chunk.subarray(0, nl); chunk = chunk.subarray(nl + 1); base = start + nl + 1; }
        } else carry = Buffer.alloc(0);
        lastStart = start;
        end = start;
        if (skip) continue;   // a line longer than the window: carried whole
        const cuts = [];
        for (let i = chunk.indexOf(0x0a); i >= 0; i = chunk.indexOf(0x0a, i + 1)) cuts.push(i);
        for (let k = cuts.length; k >= 0; k--) {
          const a = k === 0 ? 0 : cuts[k - 1] + 1, b = k === cuts.length ? chunk.length : cuts[k];
          segs++;
          if (b <= a) continue;
          const line = chunk.toString('utf-8', a, b), so = base + a;
          if (byTime) {
            let r; try { r = JSON.parse(line); } catch { continue; }
            if (ordersBefore(r, before, beforeId)) timeHits.push({ r, so });
            continue;
          }
          if (bnd && isBoundary(line)) {
            if (bnd.at >= 0 && so === bnd.at) { found = true; mode = 'place'; page = []; full = false; continue; }   // the very line
            if (mode !== 'place' && !(found && bnd.at < 0)) {   // a copy: a plain id takes its newest (an older copy is then a stored record of the page); a moved place, its OLDEST (each older copy starts again)
              found = true; mode = 'copy'; page = []; full = false; continue;
            }
          }
          if (!found || full) continue;
          let r; try { r = JSON.parse(line); } catch { continue; }
          page.push(r); pageFirstSegs = segs; firstAt = so;
          if (page.length >= want) {
            full = true;
            if (mode !== 'copy' || bnd.at < 0) { done = true; break; }   // a moved place reads on to the first byte for an older copy
          }
        }
        if (byTime && timeHits.length >= want) done = true;   // that window read whole (readTail's rule)
      }
      if (!found) return await settled({ records: [], older: 0, found: false, firstAt: -1 });
      if (byTime) {
        timeHits.sort((x, y) => cmpRecord(x.r, y.r));
        const tp = timeHits.slice(-want);
        // stored before a time page: what the walk read past, the line the last window began inside or right after (R2: exactly
        // one when that window did not begin at the first byte), and every line ended before that window — the kept count less the
        // newlines the walk read
        const older = (timeHits.length - tp.length) + (lastStart > 0 ? 1 : 0) + (nlTotal - nlWalked);
        return await settled({ records: patchedAfter(adapterId, convId, tp.map((x) => x.r), pl), older, found: true, firstAt: tp.length ? tp[0].so : -1 });
      }
      page.reverse();   // the log's own order
      // the newlines from the page's first line to the end = the segments counted to it, less one (k newlines bound k + 1 segments)
      const older = page.length ? Math.max(0, nlTotal - (pageFirstSegs - 1)) : 0;
      return await settled({ records: patchedAfter(adapterId, convId, page, pl), older, found: true, firstAt });
    } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
  }

  /**
   * ONE record by its `vendorId` (R3 §23 — the attachment route names the
   * message that carries the picture): the same backward window walk as
   * `readTail`, but it stops at the FIRST window that holds the id and parses
   * only the line whose bytes name it — so a picture in the visible tail
   * costs one window, and one older than the newest 5000 records is still
   * found. `null` when no line names it (or the log is unreadable: a reader).
   */
  /** lane webhook-l1-server: THE ONE REWRITE OF STORED RECORDS (record-clear's `channel-webhook` door) — `fn(record)`
   *  answers the replacement (or null = unchanged) for each record whose vendorId is named; the log is rewritten whole
   *  (tmp + rename, like `trim`). `{changed: [ids], unknown: [ids]}`. */
  function rewriteRecords(adapterId, convId, vendorIds, fn) {
    if (goneAccounts.has(adapterId)) return { changed: 0, unknown: [], gone: true };   // 主开发 r2878: a purged account's log is never renamed back
    const want = new Set((Array.isArray(vendorIds) ? vendorIds : []).map(String));
    const fp = logPath(adapterId, convId);
    let lines;
    try { lines = fs.readFileSync(fp, 'utf-8').split('\n').filter(Boolean); } catch { return { changed: [], unknown: [...want] }; }
    const seen = new Set(), changed = [];
    const out = lines.map((l) => {
      const id = recVendorId(l);
      if (!id || !want.has(id)) return l;
      seen.add(id);
      let r; try { r = JSON.parse(l); } catch { return l; }
      const next = fn(r);
      if (!next) return l;
      changed.push(id);
      return JSON.stringify(next);
    });
    if (changed.length) {
      const tmp = `${fp}.tmp-${process.pid}`;
      FC.renameSynced(tmp, fp, out.join('\n') + '\n', { mode: 0o600, where: '[channels] a message log (a rewrite)', say: saySync });   // B-574d (r5680): synced before it takes the name
      wrote(adapterId, convId, { kind: 'rewrite' });
    }
    return { changed, unknown: [...want].filter((x) => !seen.has(x)) };
  }
  /** row B-5ab4 unit 2b cure (主开发 r6814, the round's should + law D2): THE SAME CLEAR OFF THE LOOP — record-clear's
   *  `channel-webhook` door. Under «keep» (channels.retention's default) a webhook log is never trimmed, so `rewriteRecords` above
   *  would read and write, on the loop, a log that grows with every call ever received. Here the log streams through `rewriteLog`
   *  (its own temp; what was appended meanwhile copied in the short step, once): a line is parsed only when its bytes name a wanted
   *  id, and changed only when its OWN vendorId is one; `fn(record)` as above. Nothing to change: nothing renamed.
   *  → {changed, unknown} | {changed: [], unknown, abandoned: true, why} (another writer met: the log stands as it was left and
   *  NOTHING was cleared — the door answers «failed») | {gone: true}. A read or write that fails throws (the door: «failed»). */
  async function rewriteRecordsAsync(adapterId, convId, vendorIds, fn) {
    if (goneAccounts.has(adapterId)) return { changed: [], unknown: [], gone: true };   // 主开发 r2878: a purged account's log is never renamed back
    const want = new Set((Array.isArray(vendorIds) ? vendorIds : []).map(String));
    const needles = [...want].flatMap((id) => [`"vendorId":${JSON.stringify(id)}`, ...(/^-?\d+(\.\d+)?$/.test(id) ? [`"vendorId":${id}`] : [])]);   // a stored number too (the place walk's rule)
    const seen = new Set(), changed = [];
    const r = await rewriteLog(adapterId, convId, 'a clear', async ({ src, size, write }) => {
      await forEachWindow(src, size, async (lines) => {
        const out = [];
        for (const l of lines) {
          if (!needles.some((n) => l.includes(n))) { out.push(l); continue; }
          const id = recVendorId(l);
          if (!id || !want.has(id)) { out.push(l); continue; }
          seen.add(id);
          let rec; try { rec = JSON.parse(l); } catch { out.push(l); continue; }
          const next = fn(rec);
          if (!next) { out.push(l); continue; }
          changed.push(id);
          out.push(JSON.stringify(next));
        }
        if (out.length) await write(out.join('\n') + '\n');
      }, 'rewrite');
      return changed.length > 0;
    });
    const unknown = [...want].filter((x) => !seen.has(x));
    if (r.missing) return { changed: [], unknown: [...want] };
    if (r.abandoned) return { changed: [], unknown, abandoned: true, why: r.why };
    if (r.renamed) wrote(adapterId, convId, { kind: 'rewrite' });
    return { changed: r.renamed ? changed : [], unknown };
  }
  function findRecord(adapterId, convId, vendorId) {
    const id = String(vendorId || '');
    if (!id) return null;
    const needle = Buffer.from(`"vendorId":${JSON.stringify(id)}`, 'utf-8');
    const fp = logPath(adapterId, convId);
    let fd;
    try { fd = fs.openSync(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return null; throw notReadOf(e); }   // B-54e3 (主开发 r16411): nor a log that does not open
    try {
      const size = fs.fstatSync(fd).size;
      let end = size;
      let carry = Buffer.alloc(0);
      // row B-5ab4 unit 2a (主开发 r6567): its callers cannot await (the engine's «is it held» looks and a vendor
      // search's hits) — BOUNDED to the newest FIND_SYNC_BYTES of the log (a message older than that answers null here; the awaiting
      // `lookUpRecord` reaches any stored message)
      while (end > 0 && size - end < FIND_SYNC_BYTES) {
        const start = Math.max(0, end - TAIL_BYTES);
        const buf = Buffer.allocUnsafe(end - start);
        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) throw logChanged();   // r7290 (3)(a): never a record from an unread buffer
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) {
          const nl = chunk.indexOf(0x0a);
          carry = nl < 0 ? chunk : chunk.subarray(0, nl);
          chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1);
        } else carry = Buffer.alloc(0);
        let at = chunk.lastIndexOf(needle);
        while (at >= 0) {
          const ls = chunk.lastIndexOf(0x0a, at) + 1;
          let le = chunk.indexOf(0x0a, at); if (le < 0) le = chunk.length;
          try { const r = JSON.parse(chunk.subarray(ls, le).toString('utf-8')); if (r && String(r.vendorId) === id) return patchedOne(adapterId, convId, r); } catch {}
          at = ls > 0 ? chunk.lastIndexOf(needle, ls - 1) : -1;
        }
        end = start;
      }
    } catch (e) { throw notReadOf(e); } finally { try { fs.closeSync(fd); } catch {} }   // r7290 (3)(a) + r7493 (a): any failure after a good open — never «no such record»
    return null;
  }

  /** How many records in the log are newer than `sinceAt` (the unread
   *  re-derivation — invariant 7: cached in the index, never only there).
   *  `keep` (lane channel-self-unread): the caller's predicate — the engine
   *  passes "not the owner's own message" (src/channel-focus.js selfRead). */
  function countSince(adapterId, convId, sinceAt, keep = null) {
    let n = 0;
    for (const r of readTail(adapterId, convId, { limit: DEDUP_MAX })) if (Number(r.at) > Number(sinceAt || 0) && (!keep || keep(r))) n++;
    return n;
  }

  /**
   * Retention (invariant 5). Streams the survivors to a temp file and renames.
   * Returns `{ removed, kept }`; a log that does not exist is `{0,0}`. `places` = the patches an awaited caller has in hand (placesWith); none: read here.
   */
  function trim(adapterId, convId, { days = RETENTION_DAYS, maxRecords = RETENTION_MAX_RECORDS, floorDays = RETENTION_FLOOR_DAYS, places = null } = {}) {
    if (goneAccounts.has(adapterId)) return { removed: 0, kept: 0, side: null, gone: true };   // r2878
    const fp = logPath(adapterId, convId);
    let lines;
    try { lines = fs.readFileSync(fp, 'utf-8').split('\n').filter(Boolean); } catch (e) {
      // B-f276 (unknown is never an orphan): only a MISSING log is «no log» — a read that failed trims nothing (said)
      if (!e || e.code !== 'ENOENT') { warn(`[channels] ${adapterId}/${convId}: its message log could not be read (${(e && e.code) || (e && e.message)}) — nothing trimmed, its side log kept`); return { removed: 0, kept: 0, side: null, unread: true }; }
      // no message log: a side line for a conversation that never got one is "message gone" (attack 13)
      let side = null;
      try { side = trimSide(adapterId, convId, { liveIds: new Set() }); } catch { }
      return { removed: 0, kept: 0, side };
    }
    const cutoff = retentionCutoff(lines, { days, maxRecords, floorDays });
    const kept = lines.filter((l) => recAtKept(l) >= cutoff);   // B-f276 (s1126): a line that does not parse is kept through any cutoff
    // lane lark-threads (A1): THE PLACE PATCHES ARE FOLDED INTO THE LINES the trim keeps (the rewrite this trim may do
    // anyway) — the message line then carries the place itself and its side line goes (after the rename, never before:
    // a crash between the two leaves the patch applied twice, which is a no-op)
    const pm = placesWith(adapterId, convId, places);
    const folded = new Set();
    let refolded = 0;
    const keep = pm.size ? kept.map((l) => {
      const id = recVendorId(l);
      const pl = id ? pm.get(id) : null;
      if (!pl) return l;
      folded.add(id);
      try { const r = JSON.parse(l); const a = Thr.applyPlace(r, pl); if (a === r) return l; refolded++; return JSON.stringify(a); } catch { return l; }
    }) : kept;
    // lane channel-threads: the SIDE log shares the trim — a message dropped here drops its side lines, and each kept
    // message's side lines are compacted (invariant 8: ≤ 2 lines per message after a trim)
    const liveIds = new Set();
    for (const l of keep) { const id = recVendorId(l); if (id) liveIds.add(id); }
    const sideTrim = () => { try { return trimSide(adapterId, convId, { liveIds, folded }); } catch (e) { warn('[channels] side-log trim failed:', (e && e.message) || e); return null; } };
    if (keep.length === lines.length && !refolded) { const side = sideTrim(); if (side && side.removed) wrote(adapterId, convId, { kind: 'trim' }); return { removed: 0, kept: keep.length, side, folded: folded.size }; }
    const tmp = `${fp}.tmp-${process.pid}`;
    FC.renameSynced(tmp, fp, keep.length ? keep.join('\n') + '\n' : '', { mode: 0o600, where: '[channels] a message log (the retention trim)', say: saySync });   // B-574d (r5680): synced before it takes the name
    dropDedup(`${adapterId}/${convId}`);
    const side = sideTrim();
    wrote(adapterId, convId, { kind: 'trim' });
    return { removed: lines.length - keep.length, kept: keep.length, side, folded: folded.size };
  }
  /** the retention cutoff over a log's lines: a record older than it is dropped */
  function retentionCutoff(lines, { days, maxRecords, floorDays }) {
    const t = now();
    const byDays = t - days * 86400e3;
    // "whichever is smaller" = the LATER cutoff of the two bounds…
    const byCount = lines.length > maxRecords ? recAt(lines[lines.length - maxRecords]) : -Infinity;
    // …and the floor then pulls it back: nothing newer than `floorDays` is ever dropped.
    return Math.min(Math.max(byDays, byCount), t - floorDays * 86400e3);
  }
  // ── row B-5ab4 unit 2a (主开发 r6561 / r6567): A LOG IS REWRITTEN OFF THE LOOP — the trim's fold, the older pages' prepend ────────
  const nextTurn = () => new Promise((r) => setImmediate(r));
  /** the old log's bytes [0, size) FORWARD, window by window (TAIL_BYTES), never half a line and never half a character (a window
   *  is cut at its last newline, the rest carried as BYTES); `fn(lines, raw)` per window — `raw` = the window's whole-line bytes;
   *  a yield after each window, and the store's placed stall (`rewritePause`, a test's) */
  async function forEachWindow(fh, size, fn, phase = 'read') {
    const buf = Buffer.allocUnsafe(Math.max(1, Math.min(TAIL_BYTES, size)));
    let pos = 0, carry = Buffer.alloc(0), n = 0;
    walkedTo.delete(fh);
    while (pos < size) {
      const want = Math.min(buf.length, size - pos);
      const bytesRead = await readExact(fh, buf, 0, want, pos);   // r7700: the hub's one counted reader (the cursor moves by the count)
      // 主开发 r7287 (lane lg-providers' find): a read of NOUGHT bytes below the size is the log CHANGING under the walk (it shrank, a
      // mount answered nothing) — never its end: the release broke out here, dropped the carry, and the rewrite renamed a temp without
      // the log's tail. Thrown as the store's own «log changed»: the rewrite is abandoned, its temp removed, the old file stands
      if (!(bytesRead > 0)) throw logChanged();
      pos += bytesRead;
      let chunk = Buffer.concat([carry, buf.subarray(0, bytesRead)]);
      if (pos < size) { const nl = chunk.lastIndexOf(0x0a); carry = nl < 0 ? chunk : chunk.subarray(nl + 1); chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(0, nl + 1); } else carry = Buffer.alloc(0);
      if (chunk.length) await fn(chunk.toString('utf-8').split('\n').filter(Boolean), chunk);
      n++;
      if (typeof rewritePause === 'function') await rewritePause({ phase, window: n, pos, size });
      await nextTurn();
    }
    walkedTo.set(fh, pos);   // r7287 (a): how far this WHOLE walk reached — the rewrite's law reads it before any rename
    return pos;
  }
  /** r7287 (a): a handle → the end its last whole walk reached (forEachWindow); a WeakMap — nothing grows */
  const walkedTo = new WeakMap();
  /** ONE REWRITE OF A CONVERSATION's LOG AT A TIME (each conversation its own chain), through THE SHARED SYNCED DOOR
   *  (fd-close renameSyncedStreamed): its OWN temp `<log>.tmp-<pid>.r<seq><random>` made exclusively (主开发 r6752: never the synchronous
   *  rewriters' `<log>.tmp-<pid>`; a leftover of an earlier crash is never read as the log, never removed on a timer and never written
   *  over — each rewrite's name is new) is filled by
   *  `emit({size, write})` from the OLD log as it stood when the rewrite began (its size `n0`), synced; then THE SHORT SYNCHRONOUS STEP
   *  copies every line APPENDED to the log after `n0` (the live sync waits for that step alone, in the conversation's line: its lines are
   *  re-read from the old file there — no append in flight, no await between their copy and the name — so an append during the rewrite
   *  is in the log after it, once), synced
   *  again and renamed. A log another writer replaced meanwhile (its inode moved), cut back, removed, or that took more than
   *  TAIL_COPY_MAX of new lines is not renamed over: the rewrite is abandoned, said by which end it met, and only its own temp removed
   *  — the log stands byte for byte as it was left (主开发 r6752). → {renamed, tailIds: the appended lines' vendorIds, abandoned?, why?} */
  const rewriteChains = new Map();
  // 主开发 r6752: the streamed rewrite's temp is ITS OWN — `<log>.tmp-<pid>.r<seq><4 random bytes>`, made exclusively (the synchronous
  // rewriters — rewriteRecords, trim, prependRecords — write `<log>.tmp-<pid>`; the two never hold one file)
  let rewriteSeq = 0;
  // 主开发 r6752 (1): THE SHORT STEP's TAIL COPY IS BOUNDED — past TAIL_COPY_MAX appended while a log was rewritten the rewrite is
  // abandoned (said; the next trim tries again): the copy is one synchronous turn of the loop, and 4 MiB (two of the readers'
  // windows) is tens of milliseconds on a local disk
  const TAIL_COPY_MAX = 4 * 1024 * 1024;
  function rewriteLog(adapterId, convId, where, emit, opts = {}) {
    const key = `${adapterId}/${convId}`;
    const run = (rewriteChains.get(key) || Promise.resolve()).catch(() => { }).then(() => rewriteNow(adapterId, convId, where, emit, opts));
    rewriteChains.set(key, run);
    run.then(() => { if (rewriteChains.get(key) === run) rewriteChains.delete(key); }, () => { if (rewriteChains.get(key) === run) rewriteChains.delete(key); });
    return run;
  }
  async function rewriteNow(adapterId, convId, where, emit, { dropTail = null, onRenamed = null } = {}) {
    const fp = logPath(adapterId, convId);
    const droppedTail = [];   // r12547 F3: the tail lines the short step left out (dropTail(id) true) — their text
    const key = `${adapterId}/${convId}`;
    let src = null, st0 = null;
    // B-574d (主开发 r15481): ITS START STANDS IN THE CONVERSATION'S LINE — the size it sets out to carry ends where a WHOLE append ended,
    // and every message below it has been learned (an older page in flight knows which of its messages another road stored)
    try { await inLine(logLine, key, async () => { src = await fs.promises.open(fp, 'r'); st0 = await src.stat(); }); } catch (e) {
      if (src) { try { await src.close(); } catch (x) { sayHandleClose(key, x); } }
      if (e && e.code === 'ENOENT') return { renamed: false, missing: true, tailIds: [] };
      throw e;
    }
    let endLine = null;   // the line held for its END: from the last window's bytes on disk to the new name
    const tailIds = [];
    let abandoned = false, abandonWhy = null;
    let unchanged = false;   // the clear's rewrite (rewriteRecordsAsync): its `emit` answered false — nothing to change, so nothing is renamed
    try {
      const n0 = st0.size, ino0 = st0.ino;
      // r7287 (a): THE LAST BYTES the rewrite sets out to carry, read BEFORE its walk — compared again at the rename, so a log cut and grown
      // back on the same inode (its size passes, its bytes do not) is never replaced by a temp carrying other bytes
      const PROBE = Math.min(64, n0), probe0 = Buffer.alloc(PROBE);
      if (PROBE) { const bytesRead = await readExact(src, probe0, 0, PROBE, n0 - PROBE); if (bytesRead !== PROBE) { abandoned = true; abandonWhy = 'short'; } }   // r7700: the counted reader
      const own = `${fp}.tmp-${process.pid}.r${++rewriteSeq}${crypto.randomBytes(4).toString('hex')}`;   // r6752 (L-a): its own name
      let renamed = false;
      if (!abandoned) try { renamed = await FC.renameSyncedStreamed(own, fp, {
        mode: 0o600, where: `[channels] a message log (${where})`, say: saySync, onRenamed,
        fill: async (out) => {
          const write = async (b) => { const buf = Buffer.isBuffer(b) ? b : Buffer.from(String(b), 'utf-8'); for (let o = 0; o < buf.length;) { const { bytesWritten } = await out.write(buf, o, buf.length - o); if (!(bytesWritten > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += bytesWritten; } };
          if ((await emit({ src, size: n0, write })) === false) { unchanged = true; return; }
          // B-574d (主开发 r15481): ITS END STANDS IN THE LINE TOO — an append asked before it has landed whole and is in the tail copied
          // below; one asked after it waits and goes to the NEW file. Without it a message being written off the loop would go into the
          // file that is losing its name. The long bytes are synced BEFORE the line is held: what is left inside is the short step
          try { await out.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, `[channels] a message log (${where})`, saySync)) throw e; }
          endLine = await holdLine(logLine, key);
        },
        last: (outFd) => {
          // r6752 (L-b, L-c): an abandoned rewrite touched nothing but its own temp — the log stands as the other writer left it, and the
          // words say which of the three ends it met
          if (unchanged) return false;   // nothing changed: the temp goes, the log is not touched (no new inode, no count dropped)
          // 主开发 r7287 (a) THE LAW: a rewrite NEVER puts its temp in the log's place unless the bytes it carried are the WHOLE of what it
          // set out to carry — its walk of the old log reached exactly the size read at its start (n0), proven here, before the live
          // log's inode and size below; anything less is abandoned, the old file stands
          if (walkedTo.get(src) !== n0) { abandoned = true; abandonWhy = 'short'; return false; }
          let st; try { st = fs.statSync(fp); } catch { abandoned = true; abandonWhy = 'removed'; return false; }   // gone (an account purged)
          if (st.ino !== ino0) { abandoned = true; abandonWhy = 'replaced'; return false; }   // another writer renamed its own file onto the log
          if (st.size < n0) { abandoned = true; abandonWhy = 'cut'; return false; }   // cut back under it
          if (st.size - n0 > TAIL_COPY_MAX) { abandoned = true; abandonWhy = 'tail'; return false; }   // r6752 (1): too much appended for one turn
          if (PROBE) { const live = Buffer.alloc(PROBE); let r = 0; try { r = readExactSync(src.fd, live, 0, PROBE, n0 - PROBE); } catch { r = -1; } if (r !== PROBE || !live.equals(probe0)) { abandoned = true; abandonWhy = 'cut'; return false; } }   // r7287 (a): the bytes it carried end as the log's did
          if (st.size > n0) {
            const tail = Buffer.allocUnsafe(st.size - n0);
            if (readExactSync(src.fd, tail, 0, tail.length, n0) !== tail.length) { abandoned = true; abandonWhy = 'cut'; return false; }   // a short read: never copied (r7700: the counted reader)
            // r12547 F3: a writer that names `dropTail` (the older page: the ids it WROTE) has the tail's lines of those ids left out — byte
            // for byte by ranges, so every other line (a torn one too) is copied as it is
            let out = tail;
            if (typeof dropTail === 'function') {
              const keep = [];
              for (let a = 0; a < tail.length;) {
                const nl = tail.indexOf(0x0a, a), b = nl < 0 ? tail.length : nl + 1;
                const l = tail.toString('utf-8', a, nl < 0 ? tail.length : nl), id = l ? recVendorId(l) : null;
                if (nl >= 0 && id && dropTail(String(id))) droppedTail.push(l); else { keep.push(tail.subarray(a, b)); if (id) tailIds.push(id); }   // r12668: the kept lines' ids in this one parse
                a = b;
              }
              if (droppedTail.length) out = Buffer.concat(keep);
            }
            for (let o = 0; o < out.length;) { const w = fs.writeSync(outFd, out, o, out.length - o); if (!(w > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' }); o += w; }
            if (typeof dropTail !== 'function') for (const l of out.toString('utf-8').split('\n')) { const id = l ? recVendorId(l) : null; if (id) tailIds.push(id); }
          }
          return true;
        },
      }); } catch (e) { if (!(e && e.code === 'ECHANGED')) throw e; abandoned = true; abandonWhy = 'short'; renamed = false; }   // r7287: a walk the log changed under — abandoned (its temp already removed by the door), never thrown as a failure of the store
      if (unchanged) return { renamed: false, unchanged: true, tailIds: [] };
      if (abandoned) {
        const how = abandonWhy === 'removed' ? 'was removed while it was rewritten' : abandonWhy === 'cut' ? 'was cut back while it was rewritten' : abandonWhy === 'short' ? 'changed under its read (a read of it came back short)' : abandonWhy === 'tail' ? `took more than ${TAIL_COPY_MAX / 1048576} MiB of new messages while it was rewritten` : 'was replaced by another writer while it was rewritten';
        warn(`[channels] ${adapterId}/${convId}: its message log ${how} (${where}) — that rewrite was not kept; ${abandonWhy === 'removed' ? 'nothing was written back' : abandonWhy === 'tail' || abandonWhy === 'short' ? 'the log stands as it is, every message in it, and the next try reads it again' : 'the log stands as the other writer left it'}`);
      }
      return { renamed, tailIds, ...(renamed && droppedTail.length ? { droppedTail } : {}), ...(abandoned ? { abandoned: true, why: abandonWhy } : {}) };
    } finally { if (endLine) endLine(); try { await src.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
  }
  /** the retention cutoff over the lines' times (recAtKept per line, in file order) — `retentionCutoff`'s own rule, read off the loop */
  function retentionCutoffAts(ats, { days, maxRecords, floorDays }) {
    const t = now();
    const byDays = t - days * 86400e3;
    const nth = ats.length > maxRecords ? ats[ats.length - maxRecords] : null;
    const byCount = nth === null ? -Infinity : (nth === Infinity ? 0 : nth);
    return Math.min(Math.max(byDays, byCount), t - floorDays * 86400e3);
  }
  /** B-7169: FROM WHEN ON the trim below keeps a conversation's messages, as its log stands now: its own cutoff, read off the loop, nothing written. A log that
   *  does not read answers by the days alone. */
  async function keptFromAsync(adapterId, convId, { days = RETENTION_DAYS, maxRecords = RETENTION_MAX_RECORDS, floorDays = RETENTION_FLOOR_DAYS } = {}) {
    const ats = [];
    let fh = null;
    try {
      fh = await fs.promises.open(logPath(adapterId, convId), 'r');
      await forEachWindow(fh, (await fh.stat()).size, (lines) => { for (const l of lines) ats.push(recAtKept(l)); }, 'decide');
    } catch { ats.length = 0; }
    finally { if (fh) { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } } }
    return retentionCutoffAts(ats, { days, maxRecords, floorDays });
  }
  /** B-0248 row 8 + row B-5ab4 unit 2a: THE TRIM, OFF THE LOOP — the engine's two roads (the poll's ingest, the push batch) ask this
   *  one. ITS DECISION: one pass over the log window by window (each line's time; never the whole file in memory, never one long
   *  turn). Under both bounds with no place patch to fold: nothing is dropped, the log is not rewritten, only the side log's
   *  compaction runs. Past a bound, or with a patch to fold: the log is REWRITTEN OFF THE LOOP (rewriteLog — what was appended
   *  meanwhile is kept, once), the dropped lines' side lines going after the name. A read that fails trims nothing and is said; a
   *  missing log is `trim`'s own case. `trim` (synchronous) stays the one a caller without a loop to keep asks. */
  async function trimAsync(adapterId, convId, { days = RETENTION_DAYS, maxRecords = RETENTION_MAX_RECORDS, floorDays = RETENTION_FLOOR_DAYS, keep = false } = {}) {
    if (goneAccounts.has(adapterId)) return { removed: 0, kept: 0, side: null, gone: true };
    const fp = logPath(adapterId, convId);
    // row B-5ab4 unit 2b (主开发 r6567 (1)): UNDER «keep» (channels.retention — the engine's default) nothing is judged by age or count,
    // so NOTHING IS READ TO DECIDE: only a place patch to fold rewrites the log (off the loop, every line kept); else only the side
    // log's own compaction runs
    const pl = await placesFirst(adapterId, convId);   // B-54e3 (主开发 r16209 A): off the loop, as every awaited reader asks them
    if (closed) return { removed: 0, kept: 0, side: null };
    if (pl.unread) {
      warn(`[channels] ${adapterId}/${convId}: its side log could not be read off the loop (${pl.unread}) — not trimmed now`);
      return { removed: 0, kept: 0, side: null, unread: true };
    }
    if (keep && !pl.size) {
      let side = null;
      try { side = await inLine(sideLine, `${adapterId}/${convId}`, () => trimSide(adapterId, convId, { liveIds: null })); } catch (e) { warn('[channels] side-log trim failed:', (e && e.message) || e); }
      if (side && side.removed) wrote(adapterId, convId, { kind: 'trim' });
      return { removed: 0, kept: null, side, folded: 0, keep: true };
    }
    const ats = [];
    let cutoff = -Infinity;   // under «keep» no line is past it (only a fold rewrites)
    if (!keep) {
      let fh;
      try { fh = await fs.promises.open(fp, 'r'); } catch (e) {
        // in both lines: a first message being written now has its log by then, and is read there (never «its message is gone»)
        if (e && e.code === 'ENOENT') return closed ? { removed: 0, kept: 0, side: null } : inLine(logLine, `${adapterId}/${convId}`, () => inLine(sideLine, `${adapterId}/${convId}`, async () => trim(adapterId, convId, { days, maxRecords, floorDays, places: await placesFirst(adapterId, convId) })));
        warn(`[channels] ${adapterId}/${convId}: its message log could not be read off the loop (${(e && e.code) || (e && e.message)}) — not trimmed now, its side log kept`);
        return { removed: 0, kept: 0, side: null, unread: true };
      }
      try {
        const size = (await fh.stat()).size;
        await forEachWindow(fh, size, (lines) => { for (const l of lines) ats.push(recAtKept(l)); }, 'decide');
      } catch (e) {
        warn(`[channels] ${adapterId}/${convId}: its message log could not be read off the loop (${(e && e.code) || (e && e.message)}) — not trimmed now, its side log kept`);
        return { removed: 0, kept: 0, side: null, unread: true };
      } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
      if (closed) return { removed: 0, kept: 0, side: null };
      cutoff = retentionCutoffAts(ats, { days, maxRecords, floorDays });
    }
    if (closed) return { removed: 0, kept: 0, side: null };
    const pm = placeCache.get(`${adapterId}/${convId}`) || pl;   // the map that stands holds what landed during the walk above; a place it lacks keeps its side line (`folded`)
    if (!pm.size && !ats.some((a) => a < cutoff)) {   // a torn line asks no trim (kept by it)
      let side = null;
      try { side = await inLine(sideLine, `${adapterId}/${convId}`, () => trimSide(adapterId, convId, { liveIds: null })); } catch (e) { warn('[channels] side-log trim failed:', (e && e.message) || e); }
      if (side && side.removed) wrote(adapterId, convId, { kind: 'trim' });
      return { removed: 0, kept: ats.length, side, folded: 0 };
    }
    let removed = 0, kept = 0, refolded = 0;
    const folded = new Map();   // r7287 (b): message → the place it was folded with (trimSide drops a place line only if that place covers it)
    const liveIds = new Set();
    const watchKey = `${adapterId}/${convId}`, watch = new Set();
    let watches = appendWatch.get(watchKey); if (!watches) appendWatch.set(watchKey, watches = new Set()); watches.add(watch);
    const unwatch = () => { const ws = appendWatch.get(watchKey); if (!ws) return; ws.delete(watch); if (!ws.size) appendWatch.delete(watchKey); };   // only its own
    let r;
    try { r = await rewriteLog(adapterId, convId, 'the retention trim', async ({ src, size, write }) => {
      await forEachWindow(src, size, async (lines) => {
        const out = [];
        for (const l of lines) {
          if (recAtKept(l) < cutoff) { removed++; continue; }   // B-f276 (s1126): a line that does not parse is kept through any cutoff
          kept++;
          const id = recVendorId(l);
          if (id) liveIds.add(id);
          const pl = id ? pm.get(id) : null;
          if (!pl) { out.push(l); continue; }
          folded.set(id, pl);
          try { const x = JSON.parse(l); const a = Thr.applyPlace(x, pl); if (a === x) out.push(l); else { refolded++; out.push(JSON.stringify(a)); } } catch { out.push(l); }
        }
        if (out.length) await write(out.join('\n') + '\n');
      }, 'rewrite');
    }); } catch (e) { unwatch(); throw e; }
    if (!r.renamed) { unwatch(); return { removed: 0, kept: keep ? null : ats.length, side: null, folded: 0, ...(r.abandoned ? { abandoned: true, why: r.why } : {}) }; }   // r6783 (2): which end it met rides the answer
    for (const id of r.tailIds) liveIds.add(id);
    // r7287 (b) (my reader's find): between the rename and this side trim the door awaited two closes — a message appended there is in
    // the NEW log but in no set above, and its side lines (a reaction, a place) would be dropped: every append the trim HEARD while it
    // ran (the append watch, filled by appendRecords itself — no file read) counts as live
    // the store's placed stall (a test's) between the rename and the side trim: the leg lands an append THERE (the production gap is the
    // door's two awaited closes before this line); the watch stays open until the side trim below has run
    if (typeof rewritePause === 'function') { try { await rewritePause({ phase: 'renamed', window: 0, pos: 0, size: 0 }); } catch { } }
    dropDedup(`${adapterId}/${convId}`);
    let side = null;
    // B-574d: the watch is read IN the conversation's line — an append in flight has landed and been heard by then, none is half done
    try { side = await inLine(logLine, watchKey, () => { for (const id of watch) liveIds.add(id); return inLine(sideLine, watchKey, () => trimSide(adapterId, convId, { liveIds, folded })); }); } catch (e) { warn('[channels] side-log trim failed:', (e && e.message) || e); } finally { unwatch(); }
    wrote(adapterId, convId, { kind: 'trim' });
    return { removed, kept: kept + r.tailIds.length, side, folded: folded.size };
  }
  function recVendorId(line) { try { const v = JSON.parse(line).vendorId; return v ? String(v) : null; } catch { return null; } }
  function recAt(line) { try { const n = Number(JSON.parse(line).at); return Number.isFinite(n) ? n : 0; } catch { return 0; } }
  /** B-f276 (lane bl-loop-a, s1126): a line's time for the RETENTION's keep — a line that does not parse is kept by every cutoff
   *  (Infinity): the trim never drops what it cannot read */
  function recAtKept(line) { try { const n = Number(JSON.parse(line).at); return Number.isFinite(n) ? n : 0; } catch { return Infinity; } }

  /**
   * BACKFILL (2026-09-26, history on demand): records OLDER than the log's
   * oldest, fetched when the window scrolls past the local start. Appending
   * them at the end would file them out of `(at, vendorId)` order — the one
   * shape `readTail`'s backward walk cannot page past a 2 MiB window — so the
   * log is REWRITTEN once (temp + rename, the `trim` shape) with the new
   * records merged in order. Dedup as always; the dedup set learns them only
   * after the rename (invariant 2). Bounded by retention, so the rewrite is
   * a few MB at most. Returns `{appended, duplicates}`. (B-574d: the hub asks
   * `prependRecordsAsync` below; this one, which rewrites in one turn, is the
   * suites' reference — in the conversation's line, like every writer.)
   */
  async function prependRecords(adapterId, convId, records) {
    if (goneAccounts.has(adapterId)) return { appended: 0, duplicates: 0, widened: [], gone: true };   // B-92fc
    const gone = goneSince(adapterId);
    return inLine(logLine, `${adapterId}/${convId}`, () => prependInLine(adapterId, convId, records, gone));
  }
  async function prependInLine(adapterId, convId, records, gone) {
    const list = Array.isArray(records) ? records : [];
    let set;
    try { ({ set } = await dedupSetAsync(adapterId, convId)); } catch (e) { if (gone()) return { appended: 0, duplicates: 0, widened: [], gone: true }; throw e; }
    if (gone()) return { appended: 0, duplicates: 0, widened: [], gone: true };
    const inBatch = new Set();
    const fresh = [];
    let duplicates = 0;
    const offers = [];   // lane lark-threads (A1): an older page's copy of a stored message that names a place
    for (const r of list) {
      if (!r || !r.vendorId) continue;
      if (set.has(r.vendorId) || inBatch.has(r.vendorId)) { duplicates++; if (set.has(r.vendorId) && (r.threadKey || r.root)) offers.push(r); continue; }
      inBatch.add(r.vendorId);
      fresh.push(r);
    }
    const widened = offers.length ? await widenQuiet(adapterId, convId, offers, { src: placeSrcOf(records) }) : [];
    if (!fresh.length) return { appended: 0, duplicates, widened };
    const fp = logPath(adapterId, convId);
    if (!(await logFolder(adapterId, fp, gone))) return { appended: 0, duplicates: 0, widened, gone: true };
    // B-f276 family (lane bl-loop-a, slice s1126, 主开发 r4781 / r4906): THE REWRITE KEEPS EVERY LINE — a read that fails (an EIO) throws:
    // held, the log untouched; a line that does not parse (a crash mid-write, a bad byte) is KEPT AS IT IS IN ITS PLACE: right after the
    // parsed line that stood before it in the file (before any parsed line: first), several in their own order, its text as the log
    // reads it (UTF-8, as every reader) — so the only copy of a message stays beside the neighbours that date it; the readers skip it,
    // as before. The retention trim keeps it in its place too (recAtKept). Never dropped (the decision journal's rule, r3739)
    let lines = [];
    try { lines = fs.readFileSync(fp, 'utf-8').split('\n').filter(Boolean); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    const head = [], olds = [];   // each parsed line with the lines that do not parse right after it; before any parsed line: head
    for (const l of lines) { let r; try { r = JSON.parse(l); } catch { (olds.length ? olds[olds.length - 1].torn : head).push(l); continue; } olds.push({ r, torn: [] }); }
    const merged = olds.concat(fresh.map((r) => ({ r, torn: [] }))).sort((a, b) => cmpRecord(a.r, b.r));
    const out = head.slice();
    for (const x of merged) { out.push(JSON.stringify(x.r)); for (const t of x.torn) out.push(t); }
    const tmp = `${fp}.tmp-${process.pid}`;
    FC.renameSynced(tmp, fp, out.join('\n') + '\n', { mode: 0o600, where: '[channels] a message log (older history)', say: saySync });   // B-574d (r5680): synced before it takes the name
    for (const r of fresh) rememberVendorId(set, r.vendorId);
    { const cur = dedup.get(`${adapterId}/${convId}`); if (cur && cur !== set) for (const r of fresh) rememberVendorId(cur, r.vendorId); }   // B-574d: the set that stands now, as an append's
    markCollided(adapterId, convId, fresh);   // r12547 F3: an older page in flight that holds one of these ids leaves it out (or out of its tail)
    { const bp = basePlaces.get(`${adapterId}/${convId}`); if (bp) for (const r of fresh) notePlace(bp, r); }
    { const k = `${adapterId}/${convId}`; if (dedup.get(k) === set) touchSet(k, set); }   // r7731: weighed at once
    noteArrival(adapterId, path.basename(logPath(adapterId, convId)));   // 主开发 r10219 (1): an older page landed is an arrival — a running search says it at its end
    wrote(adapterId, convId, { kind: 'prepend', fresh });
    return { appended: fresh.length, duplicates, widened, oldestLanded: oldestLandedOf(fresh) };   // r7267 (A): the walk's progress is what landed
  }

  /** row B-5ab4 unit 2a: THE OLDER PAGE's LANDING, OFF THE LOOP (POST /older → loadOlder) — `prependRecords`' answer and its law (every
   *  line kept, a torn line in its place, the merge in `(at, vendorId)` order, the dedup set learning the page after the name), written
   *  through rewriteLog: the old log streams window by window into the temp with the page's records merged in front of the first
   *  stored record they order before; once the page is spent, the rest of the old log is COPIED AS BYTES (no parse) — a page older
   *  than the oldest stored record (the scroll's own case) is a new HEAD with the old file's bytes behind it. ITS OVERLAP is judged
   *  against the dedup set (the newest DEDUP_MAX) AND the log's HEAD window (a page asked strictly before the oldest stored record meets
   *  the log at its head — a log longer than DEDUP_MAX is judged there too). → {appended, duplicates, widened, abandoned?} */
  async function prependRecordsAsync(adapterId, convId, records) {
    if (goneAccounts.has(adapterId)) return { appended: 0, duplicates: 0, widened: [], gone: true };
    const ep0 = purgeSeq.get(adapterId) || 0;   // r7787 (c): the account's purge count at the PREPEND's start, before its head read
    const list = Array.isArray(records) ? records : [];
    const fp = logPath(adapterId, convId);
    const headIds = new Set();
    // row B-5ab4 (主开发 r7287 (2), r7288 (3)): THE HEAD READ PROVEN — it reads until it holds min(size, TAIL_BYTES) bytes; a read of
    // nought bytes before that is the log changing (`logChanged`): the prepend is abandoned «short», never deduped against half a head.
    // Then THE FIRST DEDUP READ OFF THE LOOP (dedupSetAsync) — asked after the head read, so the set and its judging stand in the same
    // turn (r7731 (e): a few microtasks after the build's keep — a trim's drop landing there makes the place door read the log: still exact)
    let set;
    try {
    { let fh = null; try { fh = await fs.promises.open(fp, 'r'); const want = Math.min((await fh.stat()).size, TAIL_BYTES); const b = Buffer.allocUnsafe(want); const got = await readExact(fh, b, 0, want, 0); if (got < want) throw logChanged();   /* r7700: the counted reader */ const t = b.toString('utf-8', 0, got); const cut = got === TAIL_BYTES ? t.lastIndexOf('\n') : t.length; for (const l of t.slice(0, Math.max(0, cut)).split('\n')) { const id = l ? recVendorId(l) : null; if (id) headIds.add(id); } } catch (e) { if (!e || e.code !== 'ENOENT') throw e; } finally { if (fh) { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } } } }
    ({ set } = await dedupSetAsync(adapterId, convId));
    if (goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep0) throw logChanged();   // r7787 (c): removed since the prepend began — its head ids were a removed log's
    } catch (e) { if (e && e.code === 'ECHANGED') return { appended: 0, duplicates: 0, widened: [], abandoned: true, why: 'short' }; throw e; }
    const inBatch = new Set(), fresh = [], offers = [];
    let duplicates = 0;
    for (const r of list) {
      if (!r || !r.vendorId) continue;
      const known = set.has(r.vendorId) || headIds.has(String(r.vendorId));
      if (known || inBatch.has(r.vendorId)) { duplicates++; if (known && (r.threadKey || r.root)) offers.push(r); continue; }
      inBatch.add(r.vendorId);
      fresh.push(r);
    }
    if (!fresh.length) return { appended: 0, duplicates, widened: offers.length ? await widenQuiet(adapterId, convId, offers, { src: placeSrcOf(records) }) : [] };
    // r12547 F3 (主开发 r12550): THE PAGE IN FLIGHT — from its judging (above) to its landing, every road that stores one of these ids marks it
    // (markCollided): the page leaves it out of what it writes, and the rename's short step leaves the page's written ids out of the tail copy
    const fkey = `${adapterId}/${convId}`, flight = { ids: new Set(fresh.map((x) => String(x.vendorId))), collided: new Set() };
    if (!pagesInFlight.has(fkey)) pagesInFlight.set(fkey, new Set());
    pagesInFlight.get(fkey).add(flight);
    let written = [];   // the page's records the rewrite WROTE: fresh, less what another road stored since the judging
    const writtenIds = new Set(), stand = new Set();   // `stand` = those met at their own place in the log
    // r12668 (F3's follow, the fifth window): THE SET LEARNS THE PAGE IN THE RENAME's OWN TURN — right after the rename succeeded (never
    // before: a rename that then fails would leave a message in neither copy). Learned after the awaits that follow it (the new file's
    // close, the source's close), an append of one of the page's ids there was judged against a set without it and stood twice
    let learned = false;
    const learnPage = () => {
      learned = true;
      markCollided(adapterId, convId, written);   // another page in flight that holds one of these ids leaves it out (or out of its tail)
      // r7288: the set that stands NOW learns the page — the one this prepend began with may have been let go by the bound and built again
      // while the page was written; none kept ⇒ that conversation's next writer reads the log, the page in it. r7731 (b): a HIT like any other
      const k = `${adapterId}/${convId}`, cur = dedup.get(k);
      if (cur) { for (const x of written) rememberVendorId(cur, x.vendorId); const bp = basePlaces.get(k); if (bp) for (const x of written) notePlace(bp, x); touchSet(k, cur); }
      const b = dedupBuilds.get(k); if (b) b.written++;   // a build in flight reads again (it may have read the log before the rename)
    };
    let r, widened = [];
    const gone = () => goneAccounts.has(adapterId) || (purgeSeq.get(adapterId) || 0) !== ep0;
    try {
    if (offers.length) widened = await widenQuiet(adapterId, convId, offers, { src: placeSrcOf(records) });   // B-574d: after the flight stands — the wait for the side line is a time another road may store one of these ids
    // a log the page begins (the release's readFileSync of a missing log read as empty) — in the conversation's line, and never a file
    // under an account removed since the page was asked (r15481 (c))
    const begun = await inLine(logLine, fkey, async () => {
      if (!(await logFolder(adapterId, fp, gone))) return false;
      let fh = null; try { fh = await fs.promises.open(fp, 'a', 0o600); } finally { if (fh) { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } } }
      if (!gone()) return true;
      await leaveNothing(adapterId, fp);
      return false;
    }).catch((e) => { if (gone()) return false; throw e; });
    if (!begun) return { appended: 0, duplicates, widened, gone: true };
    r = await rewriteLog(adapterId, convId, 'older history', async ({ src, size, write }) => {
      // the page as it stands at the rewrite's start: what another road stored since the judging is in the old log already — left out
      const page = fresh.filter((x) => !flight.collided.has(String(x.vendorId))).sort(cmpRecord);
      written = page; for (const x of page) writtenIds.add(String(x.vendorId));
      if (!page.length) return false;   // every record stored by another road: nothing to write, the log is not touched
      let fi = 0, spent = false;
      await forEachWindow(src, size, async (lines, raw) => {
        if (spent) { await write(raw); return; }   // the page is spent: the rest of the old log as its bytes
        const out = [];
        for (let i = 0; i < lines.length; i++) {
          const l = lines[i];
          if (!spent) {
            let x = null; try { x = JSON.parse(l); } catch { x = null; }
            // B-7169: a page's message that stands at this very place already (a page of a stretch asked once more, deeper in the log than the set and the head
            // window know) is no new one: left out, and out of what was written
            if (x) { for (; fi < page.length; fi++) { const c = cmpRecord(page[fi], x); if (c > 0) break; if (c < 0) out.push(JSON.stringify(page[fi])); else if (page[fi].vendorId) stand.add(String(page[fi].vendorId)); } if (fi >= page.length) spent = true; }
          }
          out.push(l);
        }
        if (out.length) await write(out.join('\n') + '\n');
      }, 'rewrite');
      if (fi < page.length) await write(page.slice(fi).map((x) => JSON.stringify(x)).join('\n') + '\n');   // ordering after every stored record
      if (stand.size) { written = page.filter((x) => !stand.has(String(x.vendorId))); for (const id of stand) writtenIds.delete(id); if (!written.length) return false; }   // all of it stands: the log is not touched
    }, { dropTail: (id) => writtenIds.has(id), onRenamed: learnPage });
    } finally { const fl = pagesInFlight.get(fkey); if (fl) { fl.delete(flight); if (!fl.size) pagesInFlight.delete(fkey); } }
    // r12547 F3: what another road stored first is a DUPLICATE of this page (its copy stands); a copy that names a place is offered to the
    // place door, as a duplicate's is — and so is a tail line the short step left out (the page's ordered copy stands in its place)
    const stored = fresh.filter((x) => flight.collided.has(String(x.vendorId)) && !writtenIds.has(String(x.vendorId)));
    const leftOut = [];
    for (const l of (r && r.droppedTail) || []) { try { const x = JSON.parse(l); if (x && (x.threadKey || x.root)) leftOut.push(x); } catch { } }
    const placeOffers = stored.filter((x) => x.threadKey || x.root).concat(leftOut);
    const widenedToo = placeOffers.length && r && (r.renamed || r.unchanged) ? await widenQuiet(adapterId, convId, placeOffers, { src: placeSrcOf(records) }) : [];
    if (!r.renamed) return { appended: 0, duplicates: duplicates + (r.unchanged ? stored.length + stand.size : 0), widened: widened.concat(widenedToo), ...(r.abandoned ? { abandoned: true, why: r.why } : {}) };   // r6783 (2): which end it met rides the answer
    if (!learned) learnPage();   // renamed with no hook run (a door without it): learned here, as before
    noteArrival(adapterId, path.basename(logPath(adapterId, convId)));   // 主开发 r10219 (1): an older page landed is an arrival — a running search says it at its end
    wrote(adapterId, convId, { kind: 'prepend', fresh: written });
    return { appended: written.length, duplicates: duplicates + stored.length + stand.size, fresh: written, widened: widened.concat(widenedToo), oldestLanded: oldestLandedOf(written), ...(r.droppedTail ? { tailLeftOut: r.droppedTail.length } : {}) };   // r7267 (A): the walk's progress is what landed
  }

  /** row B-5ab4 unit 2a (主开发 r6567 (5)): ONE STORED RECORD BY ITS vendorId, AWAITING — the lookup by id that works for ANY stored
   *  message, however far back (lanes nl-mounts' kept attachments and lg-providers' walk build on it). findRecord's walk through a
   *  FileHandle: windows of TAIL_BYTES from the end, a raw-bytes search for the id in each, only the matching line parsed; a yield
   *  between windows. ITS COST: the bytes between the log's end and the message, read in 2 MiB windows off the loop — one window for a
   *  message in the newest 2 MiB, the whole log for its first. → { record, unread }: THREE ANSWERS (B-54e3, 主开发 r16209 D) — the record
   *  (patched); `record: null`, not there after a whole walk of the file that stands; `unread` = why it could not be read (a record found
   *  while its patches could not be read comes as it was written, with `unread` beside it). */
  /** the chain's last commit (主开发 r7024, the follow's round's should): THE RECORD FROM THE FILE THAT STANDS — a walk whose log a clear
   *  or a fold renamed in under it (sameFile, asked while its handle is open), or that came back short (ECHANGED), is walked ONCE more;
   *  after two such walks no whole walk was made: `unread` — the moved callers never get the words from before a clear */
  async function lookUpRecord(adapterId, convId, vendorId) {
    for (let i = 0; i < 2; i++) { const r = await lookUpOnce(adapterId, convId, vendorId); if (!r.again) return r; }
    return { record: null, unread: 'ECHANGED' };
  }
  async function lookUpOnce(adapterId, convId, vendorId) {
    const id = String(vendorId || ''), none = (unread = null) => ({ record: null, unread }), again = { record: null, again: true };
    if (!id) return none();
    const needle = Buffer.from(`"vendorId":${JSON.stringify(id)}`, 'utf-8');
    const pl = await placesFirst(adapterId, convId);
    let fh;
    const fp = logPath(adapterId, convId);
    try { fh = await fs.promises.open(fp, 'r'); } catch (e) { return none(e && e.code === 'ENOENT' ? null : (e && e.code) || 'error'); }   // no log: it holds no message
    try {
      let end = (await fh.stat()).size, carry = Buffer.alloc(0);
      while (end > 0) {
        const start = Math.max(0, end - TAIL_BYTES);
        const buf = Buffer.allocUnsafe(end - start);
        { if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // row B-5ab4 unit 2c (r6700): a short read is never parsed
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) { const nl = chunk.indexOf(0x0a); carry = nl < 0 ? chunk : chunk.subarray(0, nl); chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1); } else carry = Buffer.alloc(0);
        let at = chunk.lastIndexOf(needle);
        while (at >= 0) {
          const ls = chunk.lastIndexOf(0x0a, at) + 1;
          let le = chunk.indexOf(0x0a, at); if (le < 0) le = chunk.length;
          let r = null; try { r = JSON.parse(chunk.subarray(ls, le).toString('utf-8')); } catch { r = null; }
          if (r && String(r.vendorId) === id) {
            if (!(await sameFile(fh, fp))) return again;   // r7024: the file it read is the file that stands
            return { record: patchedAfter(adapterId, convId, [r], pl)[0], unread: placeCache.has(`${adapterId}/${convId}`) ? null : pl.unread || null };
          }
          at = ls > 0 ? chunk.lastIndexOf(needle, ls - 1) : -1;
        }
        end = start;
        if (end > 0) await nextTurn();
      }
      // r7092 (c): a walk that found NOTHING asks too whether it read the file that stands — a prepend or a fold that renamed in a
      // file holding the id meanwhile would else answer a false «not found»; the caller walks once more (at most two walks)
      return (await sameFile(fh, fp)) ? none() : again;
    } catch (e) { return e && e.code === 'ECHANGED' ? again : none((e && e.code) || 'error'); } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }   // r7024: a short read walks once more
  }

  /** row B-5ab4 unit 2c (主开发 r6567 (6)): the vendorIds a stored line names (each `"vendorId":"…"` in it, read as a JSON string) —
   *  the line itself is not parsed */
  function vendorIdsIn(line) {
    const out = [];
    for (let at = line.indexOf('"vendorId":"'); at >= 0; at = line.indexOf('"vendorId":"', at + 1)) {
      let i = at + 12, esc = false;
      for (; i < line.length; i++) { const c = line.charCodeAt(i); if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) break; }
      try { out.push(JSON.parse(line.slice(at + 11, i + 1))); } catch { }
    }
    return out;
  }
  /** one window's whole lines, newest first: every line naming an id still wanted is parsed and taken (the id then leaves `want`) */
  function takeIdsFrom(chunk, want, out, patch) {
    const lines = chunk.toString('utf-8').split('\n');
    for (let k = lines.length - 1; k >= 0 && want.size; k--) {
      const l = lines[k];
      if (!l || l.indexOf('"vendorId":"') < 0 || !vendorIdsIn(l).some((v) => want.has(v))) continue;
      let r = null; try { r = JSON.parse(l); } catch { continue; }
      const v = r && r.vendorId != null ? String(r.vendorId) : '';
      if (v && want.has(v)) { out.set(v, patch(r)); want.delete(v); }
    }
  }
  /** row B-5ab4 unit 2c (主开发 r6567 (6)): SEVERAL STORED RECORDS BY vendorId IN ONE WALK, AWAITING — the groups' clear and the search
   *  index's set at a boot (they read a group's WHOLE log before: synchronously on the loop, or every record parsed into memory). Windows
   *  of TAIL_BYTES from the end through a FileHandle, only a line naming an id still wanted parsed, a yield between windows; it ends when
   *  every id is found or at the log's first byte. ITS COST: the bytes between the log's end and the OLDEST id asked — never the whole
   *  log in memory. A log that is not there finds none; a read that fails THROWS (the caller says it). → Map(id → record | null) */
  async function findRecordsAsync(adapterId, convId, ids) {
    const want = new Set((Array.isArray(ids) ? ids : [ids]).map((x) => String(x == null ? '' : x)).filter(Boolean));
    const out = new Map([...want].map((id) => [id, null]));
    if (!want.size) return out;
    const pl = await placesFirst(adapterId, convId);
    if (pl.unread) throw notReadOf({ code: pl.unread });
    let fh;
    try { fh = await fs.promises.open(logPath(adapterId, convId), 'r'); } catch (e) { if (e && e.code === 'ENOENT') return out; throw e; }
    try {
      let end = (await fh.stat()).size, carry = Buffer.alloc(0);
      while (end > 0 && want.size) {
        const start = Math.max(0, end - TAIL_BYTES);
        const buf = Buffer.allocUnsafe(end - start);
        { if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // r6700: a short read is never parsed — the walk says the log changed
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) { const nl = chunk.indexOf(0x0a); carry = nl < 0 ? chunk : chunk.subarray(0, nl); chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1); } else carry = Buffer.alloc(0);
        takeIdsFrom(chunk, want, out, (r) => patchedAfter(adapterId, convId, [r], pl)[0]);
        end = start;
        if (end > 0 && want.size) await nextTurn();
      }
    } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
    return out;
  }
  /** findRecordsAsync's synchronous twin for a caller that cannot await (the groups' ladder judge): the same walk, BOUNDED to the
   *  newest FIND_SYNC_BYTES of the log — an id older than that answers null here (`past` says the bound stopped it, the caller asks the
   *  awaiting one). A read that fails finds none and says `failed`. → {records: Map(id → record | null), past, failed?} */
  function findRecordsBounded(adapterId, convId, ids) {
    const want = new Set((Array.isArray(ids) ? ids : [ids]).map((x) => String(x == null ? '' : x)).filter(Boolean));
    const records = new Map([...want].map((id) => [id, null]));
    if (!want.size) return { records, past: false };
    let fd;
    try { fd = fs.openSync(logPath(adapterId, convId), 'r'); } catch (e) { return { records, past: false, ...(e && e.code === 'ENOENT' ? {} : { failed: true }) }; }   // no log: none to find; another refusal: unread
    let end = 0;
    try {
      const size = fs.fstatSync(fd).size;
      end = size;
      let carry = Buffer.alloc(0);
      while (end > 0 && want.size && size - end < FIND_SYNC_BYTES) {
        const start = Math.max(0, end - TAIL_BYTES);
        const buf = Buffer.allocUnsafe(end - start);
        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) throw logChanged();   // r7700: the counted reader; r6700: a short read is never parsed — the read failed (partial)
        let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
        if (start > 0) { const nl = chunk.indexOf(0x0a); carry = nl < 0 ? chunk : chunk.subarray(0, nl); chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1); } else carry = Buffer.alloc(0);
        takeIdsFrom(chunk, want, records, (r) => patchedOne(adapterId, convId, r));
        end = start;
      }
    } catch { return { records, past: false, failed: true }; } finally { try { fs.closeSync(fd); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
    return { records, past: want.size > 0 && end > 0 };
  }

  // ── THE SIDE LOG (invariant 8, lane channel-threads) ─────────────────────
  const sidePath = (adapterId, convId) => path.join(msgsDir, safeSeg(adapterId), SIDE_DIR, `${safeSeg(convId)}.ndjson`);
  const sideDedup = new Map();   // `${adapterId}/${convId}` -> Set<sideKey>
  /** verify r2 (MONEY / the event loop): a compaction that FAILED (its temp write or rename refused) is not retried per
   *  event — `${adapterId}/${convId}` → the file size it failed at; the next attempt waits for SIDE_KEEP_BYTES more
   *  appends (amortized O(1), like a working one). Before: every append re-read the whole growing file for another
   *  doomed attempt (measured with the temp path refused: 6 ms / 2 MiB per event at 1 MiB, 21 ms / 6 MiB at 4 MiB). */
  const sideCompactFailedAt = new Map();
  // B-574d (lane nl-journals, its own read of r5680's unit): the bytes a growth compaction KEPT — the next one waits SIDE_KEEP_BYTES of
  // appends past them, so a log its place lines keep past SIDE_COMPACT_BYTES is rewritten once a half MiB, never at every append
  const sideCompactedAt = new Map();
  /** The side lines of a conversation in its READ WINDOW (the newest SIDE_READ_BYTES — verify r2: every side read is
   *  a bounded window, never the whole file; a line before the window is invisible to every reader, so the dedup set
   *  and a compaction fold exactly what readers see), parsed (a line that does not parse is skipped, like `readTail`).
   *  STRICT (the place patches, whose reader says what it could not read; the keys a line is judged by are read off the loop: sideDedupSet):
   *  only ENOENT is empty (invariant 2's r5). */
  function sideWindow(adapterId, convId, { strict = false } = {}) {
    const t0 = performance.now();
    let tail;
    try { tail = sideTail(sidePath(adapterId, convId), SIDE_READ_BYTES, { strict }); } catch (e) { if (strict) throw e; return { lines: [], cut: false }; }
    if (!tail) return { lines: [], cut: false };
    const out = [];
    for (const line of tail.text.split('\n')) { if (!line) continue; try { out.push(JSON.parse(line)); } catch { } }
    loopRead('sideSet', t0);
    return { lines: out, cut: !!tail.cut };
  }
  function sideLines(adapterId, convId, opts = {}) { return sideWindow(adapterId, convId, opts).lines; }
  /** THE SIDE LOG OFF THE LOOP (B-54e3, 主开发 r16155): the same read window (the newest SIDE_READ_BYTES), a window of SIDE_WINDOW_BYTES at
   *  a time through a FileHandle, an await between two; `pick(line)` → what is kept of a line, or nothing. In FILE order. A compaction that
   *  renamed its new file in meanwhile is seen and read once more (after two, what stood is answered: a compaction folds, it forgets no
   *  place); a log cut short under the handle throws, as every reader's; no log is no line. */
  async function sideWalk(adapterId, convId, pick) {
    const fp = sidePath(adapterId, convId);
    for (let turn = 0; ; turn++) {
      const out = [];
      let fh;
      try { fh = await fs.promises.open(fp, 'r'); } catch (e) { if (e && e.code === 'ENOENT') return out; throw e; }
      try {
        const size = (await fh.stat()).size;
        let pos = Math.max(0, size - SIDE_READ_BYTES), carry = Buffer.alloc(0), headless = pos > 0;   // a partial first line is dropped, as sideTail does
        while (pos < size) {
          const buf = Buffer.allocUnsafe(Math.min(SIDE_WINDOW_BYTES, size - pos));
          if (await readExact(fh, buf, 0, buf.length, pos) !== buf.length) throw logChanged();
          pos += buf.length;
          let chunk = carry.length ? Buffer.concat([carry, buf]) : buf;
          if (pos < size) {
            const nl = chunk.lastIndexOf(0x0a);
            carry = nl < 0 ? chunk : chunk.subarray(nl + 1);
            if (nl < 0) continue;
            chunk = chunk.subarray(0, nl);
          }
          const lines = chunk.toString('utf-8').split('\n');
          if (headless) { headless = false; lines.shift(); }
          for (const line of lines) { if (!line) continue; const x = pick(line); if (x) out.push(x); }
        }
        if (turn > 0 || await sameFile(fh, fp)) return out;
      } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId} (its side log)`, e); } }
    }
  }
  /** The keys a side line is judged by, made off the loop at a conversation's first one since the start (B-54e3). Asked INSIDE the side log's
   *  line alone: nothing is written there, and no compaction runs, between its read and the use of it. A side log that cannot be read throws. */
  async function sideDedupSet(adapterId, convId, gone) {
    const k = `${adapterId}/${convId}`;
    const s = sideDedup.get(k) || new Set(await sideWalk(adapterId, convId, (line) => { try { return sideKey(JSON.parse(line)); } catch { return null; } }));
    if (!gone()) sideDedup.set(k, s);   // removed under the read: never the keys of an account that went
    return s;
  }
  /**
   * APPEND side records (each already `validateSide`d by the caller), dropping the ones the side log holds
   * (`sideKey` — a vendor's redelivered event is a no-op). The set remembers only AFTER the bytes are durable
   * (invariant 2's r2) and is DROPPED when the write throws (r4). → `{appended, duplicates, msgs}`. (B-574d: off
   * the loop, in the side log's own line — its judging, its bytes, its learning and its compaction.)
   */
  async function appendSide(adapterId, convId, sides) {
    if (goneAccounts.has(adapterId)) return { appended: 0, duplicates: 0, msgs: [], gone: true };   // B-92fc
    const gone = goneSince(adapterId);
    return inLine(sideLine, `${adapterId}/${convId}`, () => sideInLine(adapterId, convId, sides, gone));
  }
  async function sideInLine(adapterId, convId, sides, gone) {
    if (gone()) return { appended: 0, duplicates: 0, msgs: [], gone: true };
    const list = Array.isArray(sides) ? sides : [];
    if (list.some((x) => x && x.k === 'pl')) sideMoves(`${adapterId}/${convId}`);
    const set = await sideDedupSet(adapterId, convId, gone);
    if (gone()) return { appended: 0, duplicates: 0, msgs: [], gone: true };
    const inBatch = new Set();
    const fresh = [];
    let duplicates = 0;
    for (const x of list) {
      if (!x || typeof x !== 'object' || !x.msg) continue;
      const k = sideKey(x);
      if (set.has(k) || inBatch.has(k)) { duplicates++; continue; }
      inBatch.add(k);
      fresh.push(x);
    }
    if (!fresh.length) return { appended: 0, duplicates, msgs: [] };
    const fp = sidePath(adapterId, convId);
    const removed = { appended: 0, duplicates: 0, msgs: [], gone: true };
    if (!(await logFolder(adapterId, fp, gone))) return removed;
    let healed;
    try { healed = await appendLines(adapterId, fp, fresh.map((x) => JSON.stringify(x)).join('\n') + '\n', gone); }
    catch (e) { sideDedup.delete(`${adapterId}/${convId}`); throw e; }
    if (healed === null || gone()) return removed;
    if (list.some((x) => x && x.k === 'pl')) sideMoves(`${adapterId}/${convId}`);   // …and once its bytes stand: a read begun during the write may have missed them
    for (const x of fresh) { set.add(sideKey(x)); if (set.size > SIDE_DEDUP_MAX) { const it = set.values(); for (let i = set.size - SIDE_DEDUP_MAX; i > 0; i--) set.delete(it.next().value); } }
    const msgs = [...new Set(fresh.map((x) => String(x.msg)))];
    // GROWTH IS BOUNDED WHERE IT HAPPENS (verify r1): past SIDE_COMPACT_BYTES the log is compacted in place — every
    // message's lines fold into one snapshot (+ its newest thread stat), whatever storm wrote them. verify r2: a
    // compaction that failed is re-attempted only SIDE_KEEP_BYTES of appends later (never once per event)
    let compacted = null;
    const ck = `${adapterId}/${convId}`;
    let size = 0;
    try { size = (await fs.promises.stat(fp)).size; } catch { size = 0; }
    const failedAt = sideCompactFailedAt.get(ck), keptAt = sideCompactedAt.get(ck);
    if (size > SIDE_COMPACT_BYTES && !(failedAt !== undefined && size < failedAt + SIDE_KEEP_BYTES) && !(keptAt !== undefined && size < Math.min(keptAt + SIDE_KEEP_BYTES, SIDE_WINDOW_CAP)) && rewriteTake()) {
      try { compacted = trimSide(adapterId, convId, { liveIds: null }); sideCompactFailedAt.delete(ck); if (compacted && !Number.isFinite(compacted.bytes)) sideCompactedAt.set(ck, size); }   // a compaction that changed nothing kept what is there
      catch (e) { sideCompactFailedAt.set(ck, size); warn(`[channels] side-log compaction of ${ck} failed at ${Math.round(size / 1024)} KiB (retried after ${Math.round(SIDE_KEEP_BYTES / 1024)} KiB more): ${(e && e.message) || e}`); }
    }
    wrote(adapterId, convId, { kind: 'side', msgs, lines: fresh });
    return { appended: fresh.length, duplicates, msgs, ...(compacted ? { compacted } : {}) };
  }
  // ── THE PLACE DOOR (lane lark-threads A1, 2026-10-01) ──────────────────────────────────────────────────────
  // The owner's post: a Lark message stored before anyone answered it IN A THREAD carries no thread id, and the log's
  // dedup keeps that first copy for ever — a later vendor copy that names the thread (the chat listing re-read, the
  // thread walk's repeated root, a by-id read) was thrown away, so the root never headed its topic. THE ONE DOOR that
  // WIDENS a stored record's place: `threadKey` null → the vendor's key, `root` null → the vendor's root — never the
  // reverse, never any other field (src/channel-thread.js P1–P4). Written like a reaction: ONE side line per widening
  // (`{k:'pl', msg, threadKey, root}`, deduped by its content), folded on EVERY read (`readTail`, `findRecord`,
  // `oldestRecord`, `search`), folded INTO the message line at the log's own trim (then the side line goes), kept by the
  // side compaction (never forgotten like an old reaction). The write hook says `{kind:'place', patched}` so the
  // engine's caches and windows re-derive.
  const placeCache = new Map();   // `${adapterId}/${convId}` → Map<vendorId, {threadKey, root}> (the folded pl lines)
  /** verify r1 F5: the conversations whose door already SAID a conflicting thread id once (bounded). */
  const saidConflict = new Set();
  /** The conversation's folded place patches (cached; an empty map when it has none). */
  function placesOf(adapterId, convId) {
    const k = `${adapterId}/${convId}`;
    let m = placeCache.get(k);
    if (m) { placeCache.delete(k); placeCache.set(k, m); return m; }
    let lines;
    try { lines = sideLines(adapterId, convId, { strict: true }).filter((x) => x && x.k === 'pl'); } catch (e) { return noPlaces(e); }
    m = Thr.foldPlaces(lines);
    keepPlaces(k, m);
    return m;
  }
  /** The side log could not be read: no place, `unread` = why — told by who asks (`sidesUnread`), never kept as «it has none». */
  const noPlaces = (e) => Object.assign(new Map(), { unread: (e && e.code) || 'error' });
  /** THE SAME PATCHES, READ OFF THE LOOP (B-54e3, 主开发 r16155): every awaited reader of the log asks them BEFORE it reads the log — a trim
   *  folds a place into the log's line and drops its side line, so what is read of the log afterwards holds it already. One read a
   *  conversation at a time; kept as placesOf keeps them, unless a side line landed or was folded under the read (`moved`: used once).
   *  Not to be read: `{ unread: <code> }` with no place in it, never kept — the reader says so (`sidesUnread`). */
  const placeReads = new Map();   // key → { moved, p }
  const sideMoves = (k) => { const f = placeReads.get(k); if (f) f.moved = true; };
  function placesFirst(adapterId, convId) {
    const k = `${adapterId}/${convId}`;
    if (placeCache.has(k)) return Promise.resolve(placesOf(adapterId, convId));
    const on = placeReads.get(k);
    if (on && !on.moved) return on.p;   // one a side line landed under is not joined: what it read may be from before
    const f = { moved: false, p: null };
    f.p = (async () => {
      try {
        const m = Thr.foldPlaces(await sideWalk(adapterId, convId, (line) => { if (!line.includes('"pl"')) return null; try { const x = JSON.parse(line); return x && x.k === 'pl' ? x : null; } catch { return null; } }));
        if (!f.moved && !placeCache.has(k) && !goneAccounts.has(adapterId)) keepPlaces(k, m);
        return m;
      } catch (e) { return noPlaces(e); } finally { if (placeReads.get(k) === f) placeReads.delete(k); }
    })();
    placeReads.set(k, f);
    return f.p;
  }
  function keepPlaces(k, m) {
    placeCache.set(k, m);
    while (placeCache.size > PLACE_CACHE_MAX) placeCache.delete(placeCache.keys().next().value);
  }
  /** A page of records as their patches make them (a new object only where a patch widens one). */
  function patched(adapterId, convId, recs) {
    return recs.length ? patchedBy(recs, placesOf(adapterId, convId)) : recs;
  }
  /** The patches an awaited caller has in hand (B-54e3, 主开发 r16209 A), or the map that stands: it holds what landed since. None in hand: read here. */
  const placesWith = (adapterId, convId, places) => (places && !placeCache.has(`${adapterId}/${convId}`) ? places : placesOf(adapterId, convId));
  /** …by the places read before the page; a place written since stands in the cache (the door fills it first) and is the newer one. */
  function patchedAfter(adapterId, convId, recs, pl) {
    return recs.length ? patchedBy(recs, placeCache.get(`${adapterId}/${convId}`) || pl) : recs;
  }
  /** One window's rows of a search as their patches make them: the places of the conversations they name read off the loop first (one that
   *  cannot be read gives its rows as written). */
  async function patchedRows(adapterId, rows) {
    const pl = new Map();
    for (const c of new Set(rows.map((r) => r.convId).filter(Boolean).map(String))) pl.set(c, await placesFirst(adapterId, c));
    return rows.map((r) => (r.convId ? patchedAfter(adapterId, String(r.convId), [r], pl.get(String(r.convId)))[0] : r));
  }
  function patchedBy(recs, m) {
    recs = recs.map(asSystemRecord).map(asDraftRecord);   // lane lark-system-records: a notice stored before `kind` existed, re-judged at read (no migration); a Gmail draft likewise (lane gmail-draft-not-a-message)
    if (!m.size) return recs;
    return recs.map((r) => (r && r.vendorId && m.has(String(r.vendorId)) ? Thr.applyPlace(r, m.get(String(r.vendorId))) : r));
  }
  const patchedOne = (adapterId, convId, r) => (r ? patched(adapterId, convId, [r])[0] : r);
  /** Where a batch of offers came from (the side line's `src`): the caller's word, else the chat listing. */
  const placeSrcOf = (records) => (records && typeof records === 'object' && typeof records.placeSrc === 'string' ? records.placeSrc : 'history');
  /**
   * THE DOOR. `offers` = vendor copies of messages (records, or `{vendorId, threadKey, root}`) — only a message the
   * log holds (the dedup set: its newest DEDUP_MAX) is judged, against its STORED place and its patches (the effective
   * place); a widening is ONE validated side line. → `{widened: [{vendorId, threadKey, root}], unknown: [vendorId],
   * conflicts: [{vendorId, stored, offered}]}` (`unknown` = not a stored message — the caller ingests it normally;
   * `conflicts` = a copy naming another thread than the stored one, refused and said once). Throws only when the side write fails (the
   * offer is then made again by the next copy the vendor answers). B-574d: judged and written in the side log's line —
   * two offers of one place at one moment are one line. B-54e3 (主开发 r16209 A): in that line too the patches are read off the loop
   * (placesFirst), so nothing lands between what an offer is judged by and its own line.
   */
  async function widenPlaces(adapterId, convId, offers, { src = 'history' } = {}) {
    const gone = goneSince(adapterId);
    return inLine(sideLine, `${adapterId}/${convId}`, () => widenInLine(adapterId, convId, offers, src, gone));
  }
  async function widenInLine(adapterId, convId, offers, src, gone) {
    const pm = gone() ? null : await placesFirst(adapterId, convId);
    const removed = { widened: [], unknown: [], conflicts: [], gone: true };
    if (gone()) return removed;
    if (pm.unread) throw Object.assign(new Error(`its side log could not be read (${pm.unread})`), { code: pm.unread });
    const k = `${adapterId}/${convId}`;
    let set, bp;   // B-54e3: after the patches, as every reader of the log
    try { ({ set, places: bp } = await dedupSetAsync(adapterId, convId)); } catch (e) { if (gone()) return removed; throw e; }
    if (gone()) return removed;
    const sides = [], widened = [], unknown = [], conflicts = [];
    const inCall = new Map();   // a message offered twice in one call: the second judged against the first's widening
    const at = now();
    for (const o of Array.isArray(offers) ? offers : []) {
      const vid = String((o && o.vendorId) || '');
      if (!vid) continue;
      if (!set.has(vid)) { if (!unknown.includes(vid)) unknown.push(vid); continue; }
      const base = bp.get(vid) || { threadKey: null, root: null, replyTo: null };
      const p = inCall.get(vid) || pm.get(vid);
      const cur = { threadKey: base.threadKey || (p && p.threadKey) || null, root: base.root || (p && p.root) || null, replyTo: base.replyTo || null };
      const w = Thr.widenPlace(cur, { threadKey: o.threadKey || null, root: o.root || null }, vid);
      if (!w) {
        // verify r1 F5: a copy naming ANOTHER thread for a message that already heads one is refused (P1: never changed) and
        // SAID — once per conversation per process, never silently: a vendor correction nobody can apply, or a foreign copy
        if (cur.threadKey && Thr.placeIdOk(o.threadKey) && o.threadKey !== cur.threadKey) conflicts.push({ vendorId: vid, stored: cur.threadKey, offered: o.threadKey });
        continue;
      }
      const v = validateSide({ k: 'pl', msg: vid, at, src, threadKey: w.threadKey, root: w.root });
      if (!v.ok) continue;
      sides.push(v.side);
      widened.push({ vendorId: vid, threadKey: v.side.threadKey, root: v.side.root });
      inCall.set(vid, { threadKey: cur.threadKey || v.side.threadKey, root: cur.root || v.side.root });
    }
    if (conflicts.length && !saidConflict.has(k)) {
      saidConflict.add(k); if (saidConflict.size > 2000) saidConflict.delete(saidConflict.values().next().value);
      warn(`[channels] ${k}: ${conflicts.length} stored message(s) were offered a DIFFERENT thread id than the one they head (e.g. ${conflicts[0].vendorId}: stored ${String(conflicts[0].stored).slice(0, 64)}, offered ${String(conflicts[0].offered).slice(0, 64)}, src ${src}) — a stored place is never changed (widen-only); said once per conversation`);
    }
    if (!sides.length) return { widened: [], unknown, conflicts };
    const w = await sideInLine(adapterId, convId, sides, gone);   // durable first (it throws on a failed write — nothing below runs)
    if (w.gone) return { widened: [], unknown, conflicts, gone: true };
    const m = placeCache.get(k);   // folded into the map that stands; none kept (a compaction the append ran let it go): the next reader reads the line
    if (m) for (const x of widened) { const c = m.get(x.vendorId) || { threadKey: null, root: null }; m.set(x.vendorId, { threadKey: c.threadKey || x.threadKey, root: c.root || x.root }); }
    wrote(adapterId, convId, { kind: 'place', patched: widened.map((x) => ({ ...x })) });
    return { widened, unknown, conflicts };
  }
  /** The append paths' use of the door: a failed side write is LOGGED, never the append's failure (its records are
   *  durable already; the next vendor copy offers the widening again). */
  async function widenQuiet(adapterId, convId, offers, opts) {
    try { return (await widenPlaces(adapterId, convId, offers, opts)).widened; } catch (e) { warn(`[channels] ${adapterId}/${convId}: a place patch could not be written (offered again by the next copy): ${(e && e.message) || e}`); return []; }
  }

  /** The newest `maxBytes` of a side log as text (a partial first line dropped) — never the whole file. `strict`: an
   *  open error other than ENOENT throws (r5's rule); otherwise it reads as no log. */
  function sideTail(fp, maxBytes, { strict = false } = {}) {
    let fd;
    try { fd = fs.openSync(fp, 'r'); } catch (e) { if (strict && e.code !== 'ENOENT') throw e; return null; }
    try {
      const size = fs.fstatSync(fd).size;
      // r7287 (b) (my reader's find, in the release since 2.369.197): a read SHORT of what it asked is never read as the side log — the
      // cut branch's nought-byte read answered `{text: '', cut: true}` and trimSide renamed an EMPTY side log over the real one
      const short = () => { if (strict) throw logChanged(); return null; };
      if (size <= maxBytes) { const b = Buffer.allocUnsafe(size); const n = readExactSync(fd, b, 0, size, 0); if (n !== size) return short(); return { text: b.toString('utf-8', 0, n), cut: false }; }
      const b = Buffer.allocUnsafe(maxBytes);
      const n = readExactSync(fd, b, 0, maxBytes, size - maxBytes);   // r7700: the hub's one counted reader
      if (n !== maxBytes) return short();
      const t = b.toString('utf-8', 0, n);
      const nl = t.indexOf('\n');
      return { text: nl >= 0 ? t.slice(nl + 1) : '', cut: true };
    } finally { try { fs.closeSync(fd); } catch { } }
  }
  /** The `"msg":"<id>"` of a side line, read off its head without parsing the body (the line begins
   *  `{"k":"rx","msg":` — `validateSide` builds it in that order). Linear: one bounded string match. */
  const SIDE_HEAD_RE = /^\{"k":"(?:rx|th|pl|fx|rv)","msg":("(?:[^"\\]|\\.){1,1100}")/;   // + fx (lane message-facts); + rv (lane channel-record-revisions)
  /**
   * The side records naming `msgs` (a Set of vendorIds), in FILE order (append order), at most `limit` — the
   * newest are kept when there are more. A line naming another message is skipped WITHOUT parsing its body.
   */
  function readSide(adapterId, convId, { msgs = null, limit = SIDE_READ_MAX, maxBytes = SIDE_READ_BYTES } = {}) {
    const t0 = performance.now();
    const tail = sideTail(sidePath(adapterId, convId), Math.max(64 * 1024, Number(maxBytes) || SIDE_READ_BYTES));
    if (!tail) return [];
    const text = tail.text;
    const pick = sidePick(msgs), out = [];
    for (const line of text.split('\n')) { const x = line ? pick(line) : null; if (x) out.push(x); }
    loopRead('sidePage', t0);
    return out.length > limit ? out.slice(out.length - limit) : out;
  }
  /** One line of the side log for these messages (a Set, a list, or null = any): its record, or null. */
  function sidePick(msgs) {
    const want = msgs instanceof Set ? msgs : (Array.isArray(msgs) ? new Set(msgs.map(String)) : null);
    return (line) => {
      if (want) {
        const m = SIDE_HEAD_RE.exec(line);
        if (!m) return null;
        let id; try { id = JSON.parse(m[1]); } catch { return null; }
        if (!want.has(id)) return null;
      }
      try { return JSON.parse(line); } catch { return null; }
    };
  }
  /** readSide OFF THE LOOP (B-54e3, 主开发 r16155): the same lines by the same rule, for a page's own rows. It throws when the side log cannot
   *  be read (readSide answers no line: its caller cannot tell). */
  async function readSideSettled(adapterId, convId, { msgs = null, limit = SIDE_READ_MAX } = {}) {
    const out = await sideWalk(adapterId, convId, sidePick(msgs));
    return out.length > limit ? out.slice(out.length - limit) : out;
  }
  /**
   * THE SIDE LOG'S TRIM (inside `trim()`, and the growth compaction past SIDE_COMPACT_BYTES): the lines of a message
   * no longer in the message log are DROPPED, and each kept message's lines are COMPACTED by the PURE `compactSide`
   * (its reactions folded into ONE snapshot, its newest thread stat kept). verify r1 (continued): the OUTPUT is
   * ordered by each message's LAST line (the most recently changed last — the read window is the file's tail) and
   * bounded to SIDE_KEEP_BYTES: the least recently changed messages are forgotten (`forgotten`), so a compacted log
   * never outgrows the read window and the next compaction is SIDE_KEEP_BYTES of appends away. Temp + rename.
   */
  /** r7287 (b): is this place line already carried by the fold? A Set (the synchronous trim: nothing lands between its fold and its
   *  side trim) says so by the message alone; a Map (the trim OFF the loop) holds the place each message was folded with, and the
   *  line is carried only when every field it brings is that place's — a widening that landed after the fold is kept */
  function placeFolded(x, folded) {
    if (!folded) return false;
    const k = String(x.msg);
    if (!(folded instanceof Map)) return folded.has(k);
    if (!folded.has(k)) return false;
    const p = folded.get(k) || {};
    const tk = x.threadKey ? String(x.threadKey) : null, rt = x.root && x.root !== x.msg ? String(x.root) : null;
    return (!tk || String(p.threadKey || '') === tk) && (!rt || String(p.root || '') === rt);
  }
  function trimSide(adapterId, convId, { liveIds, folded = null } = {}) {
    if (goneAccounts.has(adapterId)) return { removed: 0, kept: 0, forgotten: 0, gone: true };   // r2878
    const { lines, cut } = sideWindow(adapterId, convId);
    if (!lines.length && !cut) return { removed: 0, kept: 0, forgotten: 0 };
    const byMsg = new Map();
    const last = new Map();   // message → the index of its newest line (its last change)
    const places = [];        // lane lark-threads (A1): place lines — never forgotten like a reaction (folded into the log at its trim)
    lines.forEach((x, i) => {
      if (!x || !x.msg || (liveIds && !liveIds.has(String(x.msg)))) return;
      if (x.k === 'pl') { if (!placeFolded(x, folded)) places.push(x); return; }   // r7287 (b): a place line newer than its fold (a field the folded place lacked) is KEPT for the next fold
      const k = String(x.msg);
      if (!byMsg.has(k)) byMsg.set(k, []);
      byMsg.get(k).push(x);
      last.set(k, i);
    });
    const order = [...byMsg.keys()].sort((a, b) => last.get(a) - last.get(b));
    const groups = order.map((k) => compactSide(byMsg.get(k)).concat(compactFactLines(byMsg.get(k))).concat(compactVersionLines(byMsg.get(k))).map((x) => JSON.stringify(x)));   // + a message's facts, folded (lane message-facts)
    // the newest groups first, until the bound (one group is always kept — a single message's lines are ≤ 8 KiB each)
    // the place lines LAST (the newest bytes of the file — the read window is its tail), one per message, bounded
    const placeLines = Thr.compactPlaces(places, PLACE_KEEP_MAX).map((x) => JSON.stringify(x));
    // B-574d (主开发 r5834 (3)): the groups' budget leaves the place lines their room below the read window's cap, so no kept group
    // falls outside every reader's window (the newest group is always kept)
    const budget = Math.min(SIDE_KEEP_BYTES, Math.max(0, SIDE_WINDOW_CAP - placeLines.reduce((n, t) => n + Buffer.byteLength(t) + 1, 0)));
    let from = groups.length, bytes = 0;
    for (let i = groups.length - 1; i >= 0; i--) {
      const b = groups[i].reduce((n, t) => n + Buffer.byteLength(t) + 1, 0);
      if (from < groups.length && bytes + b > budget) break;
      bytes += b; from = i;
    }
    const keep = groups.slice(from).flat().concat(placeLines);
    // (a file longer than the read window is always rewritten — its head is invisible to every reader: verify r2)
    if (keep.length === lines.length && from === 0 && !cut) return { removed: 0, kept: keep.length, forgotten: 0 };
    const text = keep.length ? keep.join('\n') + '\n' : '';
    const fp = sidePath(adapterId, convId);
    const tmp = `${fp}.tmp-${process.pid}`;
    FC.renameSynced(tmp, fp, text, { mode: 0o600, where: '[channels] a side log (a trim)', say: saySync });   // B-574d (r5680): synced before it takes the name
    sideCompactedAt.set(`${adapterId}/${convId}`, Buffer.byteLength(text));   // r5834 (3): the bytes it KEPT, whichever road rewrote it (the six-hour trim resets them too)
    sideDedup.delete(`${adapterId}/${convId}`);
    placeCache.delete(`${adapterId}/${convId}`);
    sideMoves(`${adapterId}/${convId}`);
    if (from > 0) log.log && log.log(`[channels] ${adapterId}/${convId}: the side log keeps the ${groups.length - from} most recently changed messages' reactions (${Math.round(bytes / 1024)} KiB); ${from} older folds forgotten — a window that shows them reads them again`);
    return { removed: lines.length - keep.length, kept: keep.length, forgotten: from, bytes: Buffer.byteLength(text) };
  }
  /**
   * WHICH CONVERSATION HOLDS A MESSAGE (lane channel-threads: Lark's reaction event names the message, never the
   * chat — vendor fact L10). Reads the account's logs off the event loop, `maxBytes` of them in all; parses
   * only a line whose bytes name the id. → { convId } | { convId: null, capped }: `capped` = a log that did not fit in what was left of the
   * bound was passed by (the smaller ones after it are read), so «none» is not known; throws, by its code, where one of the logs could not be
   * read and none of the others holds it (B-54e3: «not read» is never «none»; a log gone meanwhile holds nothing).
   */
  async function locateMessage(adapterId, vendorId, { maxBytes = 64 * 1024 * 1024 } = {}) {
    const id = String(vendorId || '');
    if (!id) return { convId: null, capped: false };
    const needle = `"vendorId":${JSON.stringify(id)}`;
    const dirA = path.join(msgsDir, safeSeg(adapterId));
    let names = [];
    let scanned = 0, unread = null, capped = false;
    const missed = (e) => { if (!(e && e.code === 'ENOENT') && !unread) unread = (e && e.code) || 'error'; };
    try { names = await fs.promises.readdir(dirA); } catch (e) { missed(e); }
    for (const n of names) {
      if (!n.endsWith('.ndjson')) continue;
      const fp = path.join(dirA, n);
      let st; try { st = await fs.promises.stat(fp); } catch (e) { missed(e); continue; }
      if (scanned + st.size > maxBytes) { capped = true; continue; }
      let text; try { text = await fs.promises.readFile(fp, 'utf-8'); } catch (e) { missed(e); continue; }
      scanned += st.size;
      const at = text.indexOf(needle);
      if (at < 0) continue;
      const ls = text.lastIndexOf('\n', at) + 1;
      let le = text.indexOf('\n', at); if (le < 0) le = text.length;
      try { const r = JSON.parse(text.slice(ls, le)); if (r && String(r.vendorId) === id && r.convId) return { convId: String(r.convId), capped }; } catch { }
    }
    if (unread) throw Object.assign(new Error(`a log of ${adapterId} could not be read (${unread})`), { code: unread });
    return { convId: null, capped };
  }
  /** B-5ab4 step 3A U1's cure (主开发 r7111 (3)): the oldest stored record of a conversation read OFF THE LOOP — the walk asks it at every
   *  step, through a FileHandle. r7267 (A): «NOT READ» IS NEVER «NONE» — the answer is `{record}` (`record: null` = ABSENT: no log,
   *  or an empty one) or `{unread: why}` (UNREAD: any other failure, or a head with no line that is a record within HEAD_LINE_MAX — the
   *  window grows from 64 KB to the store's tail window, so one long message as the oldest is read whole). The record is the stored
   *  line as it is (the walk reads its time and id — no side line is applied, so nothing is read on the loop). No deadline here: the
   *  caller races it (the walk's walkHeadRead, one read in flight a log). */
  const HEAD_LINE_MAX = TAIL_BYTES;
  /** r7267's readers + the reducer's round (r7395): a line is the oldest RECORD only when it parses to one — an object with a time
   *  (its vendor id rides the cursor when it has one: a record without it is still the cursor, by its time). `false` = the line
   *  PARSED but is not a message (`{}`, `null`, a number): «not a record», never «could not be read»; `null` = a torn piece. */
  const headRecordOf = (line) => { let x; try { x = JSON.parse(line); } catch { return null; } return x && typeof x === 'object' && !Array.isArray(x) && Number.isFinite(Number(x.at)) && Number(x.at) > 0 ? x : false; };
  async function oldestRecordAsync(adapterId, convId) {
    let fh = null;
    try { fh = await fs.promises.open(logPath(adapterId, convId), 'r'); } catch (e) { return e && e.code === 'ENOENT' ? { record: null } : { unread: (e && e.code) || 'open' }; }
    try {
      const { size } = await fh.stat();
      if (!size) return { record: null };
      let buf = Buffer.alloc(0), at = 0;
      for (let want = 64 * 1024; ; want = Math.min(HEAD_LINE_MAX, want * 4)) {
        const more = Buffer.allocUnsafe(Math.max(0, Math.min(want, size) - at));
        const bytesRead = more.length ? await readExact(fh, more, 0, more.length, at) : 0;   // r7700: the counted reader
        buf = Buffer.concat([buf, more.subarray(0, bytesRead)]); at += bytesRead;
        // the COMPLETE lines read so far (the last piece is a line only at the file's end), the first that is a record wins; none yet
        // and more to read within the window ⇒ the window grows (a torn first line before one long record is read past, r7267's readers)
        const lines = buf.toString('utf-8').split('\n');
        const whole = at >= size ? lines : lines.slice(0, -1);
        let notRecord = false;
        for (const line of whole) { if (!line) continue; const x = headRecordOf(line); if (x) return { record: x }; if (x === false) notRecord = true; }   // the stored line as it is: the walk's cursor (its time, its id) — no side line read on the loop
        if (at >= size) return { unread: notRecord ? 'head-not-record' : 'head-unparsed' };
        if (at >= HEAD_LINE_MAX || !bytesRead) return { unread: notRecord ? 'head-not-record' : whole.some(Boolean) ? 'head-unparsed' : 'head-past-window' };
      }
    } catch (e) { return { unread: (e && e.code) || 'read' }; } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId}/${convId}`, e); } }
  }
  /** B-5ab4 step 3A U2 (lane lg-providers): THE SIZE ON DISK OF ONE ACCOUNT's MESSAGE LOGS — the card's line beside the walk. OFF the
   *  loop: one readdir of the account's folder, then fs.promises.stat of each log, 16 at a time, at most LOG_BYTES_FILES_MAX files
   *  (past it `partial: true`, and when a log could not be stat'ed: the sum is then a part — «at least», r7863 (3)); an unreadable
   *  folder is `{bytes: 0, files: 0}` (no line drawn). */
  const LOG_BYTES_FILES_MAX = 50000;
  async function logBytes(adapterId) {
    const dirOf = path.join(msgsDir, safeSeg(adapterId));
    let names = [];
    try { names = (await fs.promises.readdir(dirOf, { withFileTypes: true })).filter((d) => d.isFile() && d.name.endsWith('.ndjson')).map((d) => d.name); } catch { return { bytes: 0, files: 0, partial: false }; }
    const partial = names.length > LOG_BYTES_FILES_MAX;
    if (partial) names = names.slice(0, LOG_BYTES_FILES_MAX);
    let bytes = 0, i = 0, unread = 0;
    const lane = async () => { while (i < names.length) { const n = names[i++]; try { bytes += (await fs.promises.stat(path.join(dirOf, n))).size; } catch { unread += 1; } } };
    await Promise.all(Array.from({ length: Math.min(16, names.length) }, lane));
    return { bytes, files: names.length, partial: partial || unread > 0, unread };   // r7863 (3): a log that could not be stat'ed makes the sum a part, said so
  }
  /** The oldest stored record of a conversation (the backfill boundary). */
  function oldestRecord(adapterId, convId) {
    const fp = logPath(adapterId, convId);
    let fd;
    try { fd = fs.openSync(fp, 'r'); } catch { return null; }
    try {
      const size = fs.fstatSync(fd).size;
      const buf = Buffer.allocUnsafe(Math.min(size, 64 * 1024));
      if (readExactSync(fd, buf, 0, buf.length, 0) !== buf.length) throw logChanged();   // r7290 (3)(a): never «the oldest» from an unread buffer
      for (const line of buf.toString('utf-8').split('\n')) { if (!line) continue; try { return patchedOne(adapterId, convId, JSON.parse(line)); } catch { continue; } }
      return null;
    } catch (e) { throw notReadOf(e); } finally { try { fs.closeSync(fd); } catch {} }   // r7290 (3)(a) + r7493 (a): any failure after a good open — never «none»
  }

  /**
   * SEARCH ONE ACCOUNT'S LOGS (2026-09-26): async, chunked by file, with a
   * BYTE cap and a result cap — never a synchronous read of a mailbox's
   * worth of NDJSON on the event loop. A line is parsed only when its raw
   * bytes already contain the query (lower-cased), then the record's text /
   * author is checked for real. Newest first; `truncated` when a cap was hit.
   *
   * design 010 (B-c9be, lane channels-full-search): the logs are visited NEWEST CONVERSATION FIRST (the index's
   * `lastAt`; a log the index does not name goes last) — the byte cap used to cut in `readdir` order, so on a big
   * account WHICH conversations were searched was chance; now the cap cuts the oldest. The answer says what it
   * covered: `coverage = {scanned, total, capped, oldestAt}` (conversations read / eligible, whether the BYTE cap
   * cut, the oldest instant the read logs reach — each log's first line is its oldest record).
   *
   * EVERY WORD (lane channels-search-says-hidden, a field miss 2026-10-21: «Wren NID» found nothing while each word
   * alone hit — the whole query was ONE substring): the query's words (split on white space) match a record holding
   * EVERY one of them, each ANYWHERE — its text, its author's name, an attachment's name, or its conversation's TITLE
   * (the index's; a mail thread's subject). One word = the substring it always was, the title now beside the text.
   */
  // B-360d FOUND HOLDER 3 (lane bl-loop-b, 主开发 r4581 / r4582): THE SEARCH's ORDER AND ITS WANTED TEST FROM THE ACCOUNT's LOG FILES.
  // The release made two passes over the whole ACCOUNT in one turn before it read a log: every id it was handed mapped to a file
  // name, and every row of the account mapped to its file for the newest-first order (lane bl-loop-a's heavy stand-in, 173 306 rows
  // and 50 logs: one turn of 325 to 379 ms on the box). Here each log file finds its own row. A log's name is its conversation id run
  // through safeSeg, which escapes every character outside [A-Za-z0-9._@:+-] as % and its hex (the % sign too): a name with no % IS
  // its id, and a name with % is read back to EVERY id that escapes to it (an escape is 2, 3 or 4 hex digits by its character's size,
  // so one name can have several readings; each is kept only if it escapes back to the same name). The read-back is exact for ANY id;
  // what makes it cheap is that most kinds' ids carry no such character — Slack's ([A-Z0-9_]), a webhook's slug ([a-z0-9-]) and the
  // fake's names are held to the safe set by their own code; Lark's chat ids, Gmail's thread ids and the agents' session ids are taken
  // as the vendor sends them (its format, never a check here: a Lark search hit may carry «=»), so a name of theirs that escapes costs
  // its readings, or the counted fallback (holder 3's follow: test-channel-search §H's census pins each kind's line). Its row is the key
  // `adapterId/id` (entry()'s own key), and then the rows whose key is
  // not their account's (oddKeys, as keysOf answers them: after the account's own, as the release read them). The caller's list is
  // read into a Set once and each file asks it once; a file outside it is never opened. The loop is given back every LOG_STEP files
  // and every WANT_STEP ids; the per-account map (for the odd rows) is awaited in its slices, never built whole here on a big index.
  // A name with more than SEG_IDS_MAX readings, or one log two rows of the account escape to, takes the release's pass for this
  // search, counted (searchStats.fallback). Nothing else of the search changed: its directory read, its order, its scan, its answer
  // (holder 3's follow, the round's shoulds): an id in the CALLER's list that safeSeg refuses ('', '.', '..', a slash, a backslash,
  // a NUL, null) rejects the whole search by safeSeg's own words, as the release's name map did; a ROW whose id safeSeg refuses (a
  // damaged act line makes one, or a vendor id the check refuses — entry() runs no check: a listing's id with a slash or a backslash
  // makes one too; such a row has no log) is passed over on EVERY road — the release's pass threw on it and refused the account's
  // whole search; here the main road, the fallback and the odd rows agree, and each one passed over is COUNTED (searchStats.passedOver,
  // 主开发 r4966: why the release's error went away)
  const LOG_STEP = 2000, WANT_STEP = 10000, SEG_IDS_MAX = 64;
  const searchStats = { searches: 0, files: 0, rowsRead: 0, fallback: 0, passedOver: 0 };
  const SAFE_CH = /^[A-Za-z0-9._@:+-]$/, HEX_DIGITS = /^[0-9a-f]+$/;
  /** every id `x` with safeSeg(x) === seg (null when there are more than SEG_IDS_MAX) */
  function segIds(seg) {
    const out = [];
    const walk = (i, acc) => {
      if (out.length > SEG_IDS_MAX) return;
      if (i === seg.length) { if (acc !== '' && acc !== '.' && acc !== '..') out.push(acc); return; }
      const c = seg[i];
      if (c !== '%') { if (SAFE_CH.test(c)) walk(i + 1, acc + c); return; }
      for (let L = 2; L <= 4; L++) {
        const h = seg.slice(i + 1, i + 1 + L);
        if (h.length !== L || !HEX_DIGITS.test(h)) break;
        const code = parseInt(h, 16);
        if ((L === 3 && code < 0x100) || (L === 4 && code < 0x1000)) continue;   // its digits are its character's size (padStart(2) below 0x100)
        if (code === 0 || code === 0x2f || code === 0x5c) continue;   // a NUL, a slash or a backslash is no id safeSeg takes
        const ch = String.fromCharCode(code);
        if (SAFE_CH.test(ch)) continue;   // a safe character is never escaped
        walk(i + 1 + L, acc + ch);
      }
    };
    walk(0, '');
    return out.length > SEG_IDS_MAX ? null : out;
  }
  const turnBack = () => new Promise((r) => setImmediate(r));
  const segName = (id) => { try { return `${safeSeg(id)}.ndjson`; } catch { return null; } };   // a row's log name; null for an id safeSeg refuses (a damaged act line's, or a vendor id the check refuses: passed over on every road, counted)
  async function logFilesOf(adapterId, all, convIds) {
    searchStats.searches++;
    let want = null;
    if (convIds) { want = new Set(); let i = 0; for (const c of convIds) { safeSeg(c); want.add(String(c)); if (++i % WANT_STEP === 0) await turnBack(); } }   // safeSeg(c): the release's refusal of an unsafe id, kept (O(list))
    // the odd rows: a big index's map in its slices (r7087 (2): a build voided by a later whole touch — its next build — is WAITED for
    // again, never finished whole in this turn); a small one at once, as keysOf builds it. 主开发 r12123 F2: AT MOST KEYS_WAITS_MAX builds
    // voided while this search waits (a whole-map touch before every landing, or a build that throws each time): then keysOf finishes
    // the one in flight in this turn — the release's road, ONCE, counted (keysStats().waitsBound) and said (keysBoundSay); a CLOSED
    // store (its build cleared at the close) reads keysOf at once, the release's road: the same answer, one whole build at the close only
    for (let waits = 0; !byAcct; waits++) {
      acctWarmStart();
      if (!acctWarm) { keysOf(adapterId); break; }
      if (waits >= KEYS_WAITS_MAX) { acctStats.waitsBound++; keysBoundSay(adapterId, waits); keysOf(adapterId); break; }
      await keysReady();
    }
    const conv = ix.conversations, lastAtOf = new Map(), titleOf = new Map(), names = [];
    let fallback = false, wantNames = null;
    const wanted = (n) => { if (!wantNames) wantNames = new Set([...want].map((c) => `${safeSeg(c)}.ndjson`)); return wantNames.has(n); };   // the release's test (only for a fallback name)
    for (let i = 0; i < all.length; i++) {
      if (i && i % LOG_STEP === 0) await turnBack();
      const n = all[i];
      if (!n.endsWith('.ndjson')) continue;
      const ids = segIds(n.slice(0, -'.ndjson'.length));
      if (ids === null) { fallback = true; if (!want || wanted(n)) names.push(n); continue; }
      if (want && !ids.some((c) => want.has(c))) continue;   // not the caller's: never opened
      names.push(n); searchStats.files++;
      let rows = 0;
      for (const c of ids) {
        const key = `${adapterId}/${c}`, en = hasOwn(conv, key) ? conv[key] : null;
        searchStats.rowsRead++;
        if (!en || en.adapterId !== adapterId || en.id == null || String(en.id) !== c) continue;
        if (++rows > 1) { fallback = true; break; }
        lastAtOf.set(n, Number(en.lastAt) || 0); if (en.title) titleOf.set(n, String(en.title).toLowerCase());
      }
    }
    if (fallback) {   // the release's pass, counted: every row of the account mapped to its file
      searchStats.fallback++; lastAtOf.clear(); titleOf.clear();
      for (const k of keysOf(adapterId)) { const en = ix.conversations[k]; const own = en && en.adapterId === adapterId && en.id != null, n = own ? segName(en.id) : null; if (own && !n) searchStats.passedOver++; if (n) { lastAtOf.set(n, Number(en.lastAt) || 0); if (en.title) titleOf.set(n, String(en.title).toLowerCase()); } }
      return { names, lastAtOf, titleOf };
    }
    for (const k of oddKeys.keys()) { const en = conv[k]; if (en && en.adapterId === adapterId && en.id != null) { searchStats.rowsRead++; const n = segName(en.id); if (!n) { searchStats.passedOver++; continue; } lastAtOf.set(n, Number(en.lastAt) || 0); if (en.title) titleOf.set(n, String(en.title).toLowerCase()); } }   // after the account's own (the release's order); .keys(): the odd keys' Set, or a Map of their slots, read alike
    return { names, lastAtOf, titleOf };
  }
  async function search(adapterId, q, { limit = 100, maxBytes = 64 * 1024 * 1024, convIds = null, match = null } = {}) {
    // lane notify-rules-r2 (the Notify… dialog's preview): `match` = a RECORD predicate (a watcher rule, judged by the
    // PURE filter) in place of the text check — `q`, when given beside it, stays the raw-bytes pre-check; `matched`
    // counts every hit inside the bytes read (the dialog's "showing 10 of N"), not only the kept ones
    const needle = String(q || '').trim().toLowerCase();
    const pred = typeof match === 'function' ? match : null;
    const words = [...new Set(needle.split(/\s+/).filter(Boolean))];
    const none = { results: [], scannedBytes: 0, truncated: false, files: 0, matched: 0, coverage: { scanned: 0, total: 0, capped: false, oldestAt: null } };
    if (!needle && !pred) return none;
    const dir = path.join(msgsDir, safeSeg(adapterId));
    let names = [];
    try { names = await fs.promises.readdir(dir); } catch { return none; }
    // NEWEST CONVERSATION FIRST (design 010): the index's lastAt per log file, read-only (no copy, no touch) — B-360d found holder 3:
    // the order and the caller's wanted test both read from the account's LOG FILES, never from its rows (logFilesOf, above)
    const lf = await logFilesOf(adapterId, names, convIds);
    names = lf.names;
    const { lastAtOf, titleOf } = lf;
    names.sort((a, b) => (lastAtOf.has(b) - lastAtOf.has(a)) || ((lastAtOf.get(b) || 0) - (lastAtOf.get(a) || 0)) || (a < b ? -1 : a > b ? 1 : 0));
    let scanned = 0, truncated = false, files = 0, capped = false, oldestAt = null, matched = 0;
    const hits = [];
    for (const n of names) {
      const fp = path.join(dir, n);
      let st; try { st = await fs.promises.stat(fp); } catch { continue; }
      if (scanned + st.size > maxBytes) { truncated = true; capped = true; break; }
      // row B-5ab4 unit 2a (主开发 r6567 (4)): THE FILE IS READ BY WINDOWS FROM ITS END (TAIL_BYTES, never half a line), each window
      // matched as the release matched the whole file, a yield between windows — never a whole log in one turn of the loop; the
      // budget and its words are the release's (a file is read when it fits, whole), so the hits are the release's
      let fh; try { fh = await fs.promises.open(fp, 'r'); } catch { continue; }
      scanned += st.size; files++;
      // EVERY WORD: the ones the conversation's title already holds need not be on the line (the raw-bytes pre-check)
      const title = titleOf.get(n) || '';
      const rest = pred ? [] : words.filter((w) => !title.includes(w));
      const lineOf = (line) => {
        if (!line) return;
        if (pred ? needle && !line.toLowerCase().includes(needle) : rest.length && !((low) => rest.every((w) => low.includes(w)))(line.toLowerCase())) return;
        let r; try { r = JSON.parse(line); } catch { return; }
        if (pred) { held.push(r); return; }
        const hay = `${r.text || ''}\n${(r.author && (r.author.name || '')) || ''}\n${(r.attachments || []).map((a) => (isFileRow(a) ? a.name : '')).join(' ')}`.toLowerCase();
        if (rest.every((w) => hay.includes(w))) held.push(r);
      };
      let held = [];   // one window's rows, given their places off the loop before a rule judges them (the text of a hit was judged above)
      const judged = async () => {
        const rows = held; held = [];
        for (const r of await patchedRows(adapterId, rows)) { let ok = !pred; if (pred) try { ok = !!pred(r); } catch { ok = false; } if (ok) { matched++; hits.push(r); } }
      };
      try {
        let end = st.size, carry = Buffer.alloc(0);
        while (end > 0) {
          const start = Math.max(0, end - TAIL_BYTES);
          const buf = Buffer.allocUnsafe(end - start);
          { if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // r6700: a log cut short under the handle — that file's walk ends unparsed
          let chunk = carry.length ? Buffer.concat([buf, carry]) : buf;
          if (start > 0) { const nl = chunk.indexOf(0x0a); carry = nl < 0 ? chunk : chunk.subarray(0, nl); chunk = nl < 0 ? Buffer.alloc(0) : chunk.subarray(nl + 1); } else carry = Buffer.alloc(0);
          const text = chunk.toString('utf-8');
          if (start === 0) { const nl = text.indexOf('\n'); try { const r0 = JSON.parse(nl < 0 ? text : text.slice(0, nl)); const a0 = Number(r0 && r0.at); if (a0 > 0 && (oldestAt === null || a0 < oldestAt)) oldestAt = a0; } catch { } }
          for (const line of text.split('\n')) lineOf(line);
          if (held.length) await judged();
          end = start;
          if (end > 0) await nextTurn();
        }
      } catch { files--; truncated = true; } finally { try { await fh.close(); } catch (e) { sayHandleClose(`${adapterId} (a search)`, e); } }   // 2c's cure (r6878): a file that changed under the walk is not counted as scanned; the answer says it may be incomplete
      if (hits.length > limit * 4) { hits.sort((a, b) => cmpRecord(b, a)); hits.length = limit * 2; }
    }
    hits.sort((a, b) => cmpRecord(b, a));
    if (hits.length > limit) truncated = true;
    return { results: hits.slice(0, limit), scannedBytes: scanned, truncated, files, matched, coverage: { scanned: files, total: names.length, capped, oldestAt } };
  }
  // ── B-5ab4 STEP 4 (主开发 r10121 (1)): THE HUB's OWN ORDER OF ARRIVAL ────────────────────────────────────────────────────────
  // Every append to a message log takes the next number of ONE count of this hub process (its epoch: a random id made at the store's
  // birth) and notes the log under it — the logs appended last, at most `arrivalsMax` of them and none older than a day; past either the
  // oldest go and the FLOOR rises (the highest number dropped). A search fixes a MARK {epoch, number} at its first slice; at its end the
  // conversations of its scope appended after the mark are COUNTED — or, for a mark of another process or under the floor, NOT KNOWN.
  // No vendor time is read for it.
  const arrivalEpoch = crypto.randomBytes(6).toString('hex');
  const arrivalsBound = Number(arrivalsMax) > 0 ? Math.floor(Number(arrivalsMax)) : ARRIVALS_MAX;
  let arrivalSeq = 0, arrivalFloor = 0;
  const arrivals = new Map();   // `${adapterId}\u0000${log file name}` → { q, t } — in arrival order (a log appended again moves to the end)
  function trimArrivals() {
    const old = now() - ARRIVALS_AGE_MS;   // the store's clock (a suite's seam reaches the day bound)
    for (const [k, v] of arrivals) {
      if (arrivals.size <= arrivalsBound && v.t >= old) break;
      arrivals.delete(k);
      if (v.q > arrivalFloor) arrivalFloor = v.q;
    }
  }
  function noteArrival(adapterId, logName) {
    const k = `${adapterId}\u0000${logName}`;
    arrivals.delete(k);
    arrivals.set(k, { q: ++arrivalSeq, t: now() });
    trimArrivals();
  }
  const arrivalMark = () => ({ e: arrivalEpoch, q: arrivalSeq });
  const markOf = (m) => (m && typeof m === 'object' && typeof m.e === 'string' && Number.isFinite(Number(m.q)) ? { e: m.e, q: Number(m.q) } : null);
  /** the conversations among `names` (one account's log file names) appended after `mark` → their count | null (not known: another
   *  process's mark, or one under the journal's floor) */
  function arrivedSince(adapterId, names, mark) {
    trimArrivals();
    if (!mark || mark.e !== arrivalEpoch || mark.q < arrivalFloor) return null;
    const pre = `${adapterId}\u0000`;
    let k = 0;
    for (const [key, v] of arrivals) if (v.q > mark.q && key.startsWith(pre) && names.has(key.slice(pre.length))) k++;
    return k;
  }
  /** the journal as a suite reads it (its size, floor and count) */
  const arrivalsState = () => ({ size: arrivals.size, floor: arrivalFloor, seq: arrivalSeq, bound: arrivalsBound, epoch: arrivalEpoch });
  /** B-5ab4 step 4 (r10121 (2)): A PAUSED LOG's GENERATION — the 128 bytes just below the byte the walk stopped at (its unread part's
   *  newest lines). An append lands past them and never changes them; a rewrite (a trim, a compaction, an edit) that moves or changes
   *  the unread part does. A hash of bytes, never a word. */
  async function genAt(h, e) {   // 主开发 r10219 (2): read through the walk's OWN open handle — a rewrite between two opens never passes
    const at = Math.max(0, e - 128), buf = Buffer.alloc(e - at);
    try { if (await readExact(h, buf, 0, buf.length, at) !== buf.length) return ''; } catch { return ''; }
    return crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
  }
  /** B-5ab4 STEP 4 — THE READ-ONCE WALK (主开发 r10120's law, r10121's shape (A)): ONE SLICE of an account's message scan. The scan walks
   *  the account's logs in the order of their OWN FILE NAMES (the conversation's id, never its time: nothing a later message does can move
   *  a log's place), each read ONCE as it stands when the walk reaches it — its newest window first, a paused log going on from its byte.
   *  What arrives in a log after it was read is NOT hunted: at the scan's END the conversations of its scope that got new messages while it
   *  ran are COUNTED by the hub's own order of arrival (`arrived`; null = not known). A log REWRITTEN (not appended) while the walk is
   *  paused inside it is read again whole and counted (`rewritten`): hits of it may repeat. Up to `maxBytes` read or `sliceMs` passed, the
   *  first reached, judged between two windows (a slice may stop INSIDE a log: the next goes on from that byte, never half a line). A log
   *  that cannot be read is COUNTED (`unread`). `stop()` ends the slice between two windows.
   *  `from` = the cursor the slice before handed on: {n: the last log read whole (or the one paused in), e: its byte (0 = read whole),
   *  g: the paused log's generation, m: the scan's arrival mark, r: logs rewritten so far}.
   *  → {results (≤ limit, newest first), matched, truncated, files (logs read whole in this slice), unread, rewritten (the scan's so far),
   *  scannedBytes, total (the scope's logs), next (null after the last log), nextAt (the newest instant an UNREAD log holds — null when none
   *  holds one: the caller's bound rule), stopped, oldestAt, arrived (at the end only: the count | null)} */
  async function searchSlice(adapterId, q, { limit = 100, maxBytes = 64 * 1024 * 1024, sliceMs = 2000, convIds = null, from = null, stop = null } = {}) {
    const sNeedle = String(q || '').trim().toLowerCase();
    const sWords = [...new Set(sNeedle.split(/\s+/).filter(Boolean))];
    const t1 = Date.now();
    const empty = { results: [], matched: 0, truncated: false, files: 0, unread: 0, rewritten: 0, scannedBytes: 0, total: 0, next: null, nextAt: null, stopped: false, oldestAt: null, arrived: undefined };
    if (!sNeedle) return empty;
    const sDir = path.join(msgsDir, safeSeg(adapterId));
    const cur = from && typeof from === 'object' && typeof from.n === 'string' ? { n: from.n, e: Math.max(0, Math.floor(Number(from.e) || 0)), g: typeof from.g === 'string' ? from.g : '', m: markOf(from.m), r: Math.max(0, Math.floor(Number(from.r) || 0)), rl: typeof from.rl === 'string' ? from.rl : '' } : null;
    const mark = cur && cur.m ? cur.m : arrivalMark();   // THE SCAN's MARK: fixed at its first slice, handed on with every cursor
    let sNames = [];
    try { sNames = await fs.promises.readdir(sDir); } catch { return { ...empty, ...(cur ? {} : { arrived: arrivedSince(adapterId, new Set(), mark) }) }; }
    const sLogs = await logFilesOf(adapterId, sNames, convIds);
    sNames = sLogs.names;
    const { lastAtOf: sLastAt, titleOf: sTitles } = sLogs;
    sNames.sort();   // THE WALK's ORDER: the logs' own names (code-unit order) — a place no message can move
    const plan = [];
    if (cur) {
      if (cur.e > 0 && sNames.includes(cur.n)) plan.push({ n: cur.n, endAt: cur.e, g: cur.g });
      for (const n of sNames) if (n > cur.n) plan.push({ n });
    } else for (const n of sNames) plan.push({ n });
    let read = 0, files = 0, unread = 0, rewritten = cur ? cur.r : 0, matched = 0, stopped = false, oldestAt = null;
    let lastDone = cur ? cur.n : null, pausedAt = null, rewrittenLast = cur ? cur.rl : '';
    const found = [];
    const over = () => read >= maxBytes || Date.now() - t1 >= sliceMs;
    let idx = 0;
    for (; idx < plan.length; idx++) {
      const { n, endAt = 0, g = '' } = plan[idx];
      if (stop && stop()) { stopped = true; break; }
      if (idx > 0 && over()) break;   // the budget spent between two logs: the next slice begins at this one
      const logPath0 = path.join(sDir, n);
      let handle; try { handle = await fs.promises.open(logPath0, 'r'); } catch { unread++; lastDone = n; continue; }
      let stat0; try { stat0 = await handle.stat(); } catch { try { await handle.close(); } catch (e) { sayHandleClose(`${adapterId} (a search slice)`, e); } unread++; lastDone = n; continue; }   // the open file's own size (r10219 (2))
      // r10121 (2): a log REWRITTEN while the walk was paused inside it (shorter than the byte, or its unread part's newest bytes changed):
      // the byte means nothing now — the log is read again WHOLE and counted ONCE a conversation (its hits may repeat); judged through
      // the handle this read holds (r10219 (2))
      let resumeAt = endAt;
      if (endAt > 0 && (endAt > stat0.size || (await genAt(handle, endAt)) !== g)) { if (n !== rewrittenLast) { rewritten++; rewrittenLast = n; } resumeAt = 0; }
      const ttl = sTitles.get(n) || '';
      const wanted = sWords.filter((w) => !ttl.includes(w));
      const judgeLine = (ln) => {
        if (!ln) return;
        if (wanted.length && !((lower) => wanted.every((w) => lower.includes(w)))(ln.toLowerCase())) return;
        let row; try { row = JSON.parse(ln); } catch { return; }
        const haystack = `${row.text || ''}\n${(row.author && (row.author.name || '')) || ''}\n${(row.attachments || []).map((a) => (isFileRow(a) ? a.name : '')).join(' ')}`.toLowerCase();
        if (wanted.every((w) => haystack.includes(w))) { matched++; hitRows.push(row); }
      };
      let hitRows = [];   // one window's hits, given their places off the loop
      let paused = 0, changed = false, pausedGen = '';
      try {
        let wEnd = resumeAt > 0 ? resumeAt : stat0.size, wCarry = Buffer.alloc(0);
        while (wEnd > 0) {
          const wStart = Math.max(0, wEnd - TAIL_BYTES);
          const wBuf = Buffer.allocUnsafe(wEnd - wStart);
          { if (await readExact(handle, wBuf, 0, wBuf.length, wStart) !== wBuf.length) throw logChanged(); }
          read += wBuf.length;
          let wChunk = wCarry.length ? Buffer.concat([wBuf, wCarry]) : wBuf;
          if (wStart > 0) { const cut = wChunk.indexOf(0x0a); wCarry = cut < 0 ? wChunk : wChunk.subarray(0, cut); wChunk = cut < 0 ? Buffer.alloc(0) : wChunk.subarray(cut + 1); } else wCarry = Buffer.alloc(0);
          const wText = wChunk.toString('utf-8');
          if (wStart === 0) { const cut = wText.indexOf('\n'); try { const row0 = JSON.parse(cut < 0 ? wText : wText.slice(0, cut)); const at0 = Number(row0 && row0.at); if (at0 > 0 && (oldestAt === null || at0 < oldestAt)) oldestAt = at0; } catch {} }
          for (const ln of wText.split('\n')) judgeLine(ln);
          if (hitRows.length) { const rows = hitRows; hitRows = []; found.push(...await patchedRows(adapterId, rows)); }
          wEnd = wStart;
          if (wEnd > 0) {
            // between two windows: Stop, or the budget spent — the lines before `wEnd + wCarry` are not read yet (they end before a
            // newline: never half a line), the next slice goes on from there
            if ((stop && stop()) || over()) { paused = wEnd + wCarry.length; pausedGen = await genAt(handle, paused); if (stop && stop()) stopped = true; break; }   // r10219 (2): before the handle closes
            await nextTurn();
          }
        }
      } catch { changed = true; } finally { try { await handle.close(); } catch (e) { sayHandleClose(`${adapterId} (a search slice)`, e); } }
      if (changed) { unread++; lastDone = n; }
      else if (paused > 0) { pausedAt = { n, e: paused, g: pausedGen }; break; }
      else { files++; lastDone = n; }
      if (found.length > limit * 4) { found.sort((a, b) => cmpRecord(b, a)); found.length = limit * 2; }
      if (stopped) break;
    }
    // WHERE THE NEXT SLICE BEGINS: in the log paused in (its byte), or after the last log read whole; the bound's edge = the newest instant
    // an unread log holds (the index's; a later message only raises it — the bound can come later, never wrongly early)
    let next = null, nextAt = null;
    if (pausedAt) next = { n: pausedAt.n, e: pausedAt.e, g: pausedAt.g, m: mark, r: rewritten, rl: rewrittenLast };
    else if (idx < plan.length && plan[idx].endAt) next = { n: plan[idx].n, e: plan[idx].endAt, g: plan[idx].g, m: mark, r: rewritten, rl: rewrittenLast };   // r10219 (3): stopped before the paused log was begun — its byte kept
    else if (idx < plan.length && lastDone !== null) next = { n: lastDone, e: 0, g: '', m: mark, r: rewritten, rl: rewrittenLast };
    if (next) for (let k = idx; k < plan.length; k++) { const a = sLastAt.has(plan[k].n) ? Number(sLastAt.get(plan[k].n)) || 0 : 0; if (a > 0 && (nextAt === null || a > nextAt)) nextAt = a; }
    found.sort((a, b) => cmpRecord(b, a));
    const truncated = found.length > limit;
    // THE END: what arrived while the scan ran, counted over its own scope (an agent's: only the conversations it was handed)
    const arrived = next || stopped ? undefined : arrivedSince(adapterId, new Set(sNames), mark);
    return { results: found.slice(0, limit), matched, truncated, files, unread, rewritten, scannedBytes: read, total: sNames.length, next, nextAt, stopped, oldestAt, arrived };
  }

  // ── ATTACHMENTS, fetched on demand, LRU per ACCOUNT (2026-09-26) ─────────
  const attRoot = path.join(dir, OWN_FOLDERS.attachments);
  // B-5ab4 step 3 part B unit 1 (lane nl-mounts, 主开发 r6654): a channel message's files KEPT FOR GOOD under ONE layout the hub names
  // (src/channel-files.js) — `files.put` (the streamed door), `get`, `mark`, `recordOf`; an account purged in this process makes nothing
  const files = require('./channel-files.js').createChannelFiles({ root: path.join(dir, OWN_FOLDERS.files), purged: (id) => goneAccounts.has(String(id)), say: (l) => console.warn(l) });
  const attHash = (id) => crypto.createHash('sha1').update(String(id)).digest('hex');
  const attDir = (adapterId, convId) => path.join(attRoot, safeSeg(adapterId), safeSeg(convId));
  const lruFile = (adapterId) => path.join(attRoot, safeSeg(adapterId), 'lru.json');
  const lruCache = new Map();   // adapterId -> ledger (read once, written atomically)
  // 主开发 r2819: the accounts purged in THIS process — every late write of theirs refuses (an ask, a fetch or a pass that began
  // before the purge and lands after it makes nothing again); cleared when an adapter record with that id is written again
  const goneAccounts = new Set();
  const purging = new Map();   // 主开发 r2878: id → its purge's promise (a re-add clears the gone mark only after it settles)
  const purgeSeq = new Map();   // adapterId -> how many times its local copy was purged (主开发 r2557 (2): an async read across a purge answers nothing)
  // B-f276 family (主开发 r3183 / r3188): THE LEDGER IS REBUILT FROM THE FOLDER. It decides the account's size bound (the eviction sums the
  // LEDGER) and the card's footprint; the release read any failure as «nothing stored» and the next put wrote it over — every file it
  // counted orphaned for good (never evicted, never counted). The folder is the truth (each cached file has its `<hash>.json` meta:
  // bytes, at). A ledger that cannot be read, does not parse, or was written by an earlier version (no `v: 2` — the release's
  // written-over ledgers among them) is REBUILT once at its first use: OFF the loop, over that one account's folder, LRU_REBUILD_READS
  // metas read at a time. Meanwhile a new file is admitted and counted in memory, the ledger is NOT saved and NOTHING is evicted
  // (under-evicting for a minute is fine, evicting from a part of the truth is not); at its landing what the folder holds is merged in
  // (what was admitted meanwhile wins) and the ledger saved once. A meta that is missing or does not parse is counted by its file's own
  // size, said once, never removed by the rebuild. THE REBUILD REMOVES NO FILE (r2943). r3279: a WHOLE walk is the truth (an entry
  // whose file is not there leaves); a walk that could not list every folder is UNFINISHED (lruUnfinished below)
  const LRU_V = 2;
  const LRU_REBUILD_READS = 8;
  const LRU_RETRY_MS = 30e3, LRU_RETRY_MAX_MS = 15 * 60e3;   // r3279 (7): a walk that did not end whole is tried again after a wait that doubles
  const lruRebuilding = new Map();   // adapterId → its rebuild in flight (one an account)
  // r3279 (6) + (7): an account whose ledger is NOT its folder's whole truth (a rebuild owed or in flight, a walk that could not list every
  // folder): nothing is evicted from it, it is saved without its `v: 2`, it is walked again at a later use once its wait passed, and a
  // failed walk is said ONCE an account
  const lruUnfinished = new Map();   // adapterId → { tries, retryAt, said, why }
  const lruAdmitted = new Map();     // adapterId → Set(key) admitted while its rebuild ran (they win at the merge, never pruned by it)
  const lruOk = (v) => !!v && typeof v === 'object' && !!v.items && typeof v.items === 'object' && !Array.isArray(v.items);
  // 主开发 r15020 (the ledger's bound, ruled on lgp2005's quiet reading: a put's turn walked every entry — 1.52 ms at ten thousand,
  // 9.26 at fifty, 19.45 at a hundred thousand — at EVERY put, and the account row's count at EVERY view): THE LEDGER'S RUNNING TOTAL.
  // Its bytes and entries live on the ledger in memory (`_bytes`, `_files`; RUNTIME_KEYS keeps both out of the file), set ONCE from a
  // walk at a read (lruAnswer) and at a rebuild's landing, and kept EXACT on every road that changes an entry (lruSet / lruDrop): a
  // put's admit and its replace (the old size out, the new in), a hit admitted during a rebuild, the eviction's drop, the landing's
  // prune. A ledger whose total is not known answers a walk, as before, and is never judged on as known. The eviction never TRUSTS
  // it to delete (attachmentPut: the true total from its own walk first). The SEGMENTS are not built (r15020 (2)): what stays on the
  // loop BELOW the budget is one write's bytes (39 ms at a hundred thousand entries), and a ledger past LRU_SAY_ENTRIES is said ONCE a
  // process an account. A KNOWN LIMIT, not built (r15028 (6)): an account standing AT a finite storage limit evicts at every put, so
  // each of its puts still walks and sorts the whole ledger, as before the running total
  const LRU_SAY_ENTRIES = 50000;
  const lruBigSaid = new Set(), lruDriftSaid = new Set();
  const lruBytesOf = (x) => Number(x && x.bytes) || 0;
  const lruHas = (l, k) => Object.prototype.hasOwnProperty.call(l.items, k);
  /** a walk of every entry → { bytes, files } (the truth the running total keeps; O(entries)) */
  function lruWalked(l) { const items = Object.values(l.items); return { bytes: items.reduce((n, x) => n + lruBytesOf(x), 0), files: items.length }; }
  const lruKnown = (l) => typeof l._bytes === 'number' && typeof l._files === 'number';
  /** the running total set from a walk (a read, a rebuild's landing) */
  function lruKnow(l) { const w = lruWalked(l); l._bytes = w.bytes; l._files = w.files; return l; }
  /** r15028 (3): said only of a ledger that is the folder's truth — one still owed a whole walk may hold entries with no file, and
   *  would spend the account's one line on a crossing its prune takes back (the landing asks here again after its prune) */
  function lruSaySize(adapterId, l) {
    if (!(l._files > LRU_SAY_ENTRIES) || lruBigSaid.has(adapterId) || lruUnfinished.has(adapterId)) return;
    lruBigSaid.add(adapterId);
    warn(`[channels] ${adapterId}: the attachment ledger holds ${l._files} entries, past ${LRU_SAY_ENTRIES} — each of its writes now holds the main thread for tens of milliseconds (39 ms measured at a hundred thousand); the cure is the ledger in segments — said once`);
  }
  /** an entry in, its old size out when it replaces one — the running total kept exact */
  function lruSet(adapterId, l, k, x) {
    const had = lruHas(l, k), was = l.items[k];
    l.items[k] = x;
    if (!lruKnown(l)) return;
    l._bytes += lruBytesOf(x) - (had ? lruBytesOf(was) : 0);
    if (!had) { l._files++; lruSaySize(adapterId, l); }
  }
  /** an entry out — the running total kept exact */
  function lruDrop(l, k) {
    if (!lruHas(l, k)) return;
    const was = l.items[k];
    delete l.items[k];
    if (lruKnown(l)) { l._bytes -= lruBytesOf(was); l._files--; }
  }
  /** the account's total: the running one when known, else a walk (as before: never stored by this read, never judged on as known) */
  const lruTotalOf = (l) => (lruKnown(l) ? { bytes: l._bytes, files: l._files, known: true } : { ...lruWalked(l), known: false });
  /** the ledger from its read's answer (`{text}` | `{error}`), cached; a rebuild started when it cannot be taken as it is */
  function lruAnswer(adapterId, read) {
    let v = null;
    if (read && typeof read.text === 'string') { try { v = JSON.parse(read.text); } catch { v = null; } }
    const good = lruOk(v);
    const l = good ? v : { v: 1, items: {} };
    lruCache.set(adapterId, lruKnow(l));   // r15020: the running total set once, from the read
    if (!good || Number(v.v) !== LRU_V) {
      const why = read && read.error ? (read.error.code === 'ENOENT' ? 'missing' : `unreadable (${read.error.code || 'error'})`) : good ? 'written by an earlier version' : 'torn';
      lruUnfinished.set(adapterId, { tries: 0, retryAt: 0, said: false, why }); lruStartRebuild(adapterId, why);
    }
    lruSaySize(adapterId, l);
    return l;
  }
  /** r3279 (7): a later use of an unfinished ledger walks it again once its wait passed (never at every hit) */
  function lruRetry(adapterId) {
    const u = lruUnfinished.get(adapterId);
    if (u && !closed && !lruRebuilding.has(adapterId) && now() >= u.retryAt) lruStartRebuild(adapterId, u.why || 'unfinished');
  }
  const lruAdmit = (adapterId, key) => { const a = lruAdmitted.get(adapterId); if (a) a.add(key); };
  function lruOf(adapterId) {
    const l = lruCache.get(adapterId);
    if (l) { lruRetry(adapterId); return l; }
    let read;
    try { read = { text: fs.readFileSync(lruFile(adapterId), 'utf-8') }; } catch (error) { read = { error }; }
    return lruAnswer(adapterId, read);
  }
  /** the account's cached files from its folder, off the loop → { found: { key: {bytes, usedAt} }, bad, failed } | null (purged / closed
   *  meanwhile). `failed`: a conversation's folder that could not be listed (r3279 (6): the walk is UNFINISHED, never the truth) */
  async function lruWalk(adapterId, ep) {
    const root = path.join(attRoot, safeSeg(adapterId));
    let convs = [];
    try { convs = (await fs.promises.readdir(root, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    const jobs = [];
    let failed = null;
    for (const c of convs) {
      let names = [];
      try { names = await fs.promises.readdir(path.join(root, c)); } catch (e) { if (!e || e.code !== 'ENOENT') failed = failed || (e && e.code) || 'error'; continue; }
      for (const nm of names) if (!nm.endsWith('.json') && !nm.includes('.tmp-')) jobs.push([c, nm]);
    }
    const found = {};
    let bad = 0;
    for (let i = 0; i < jobs.length; i += LRU_REBUILD_READS) {
      if (closed || (purgeSeq.get(adapterId) || 0) !== ep) return null;
      await Promise.all(jobs.slice(i, i + LRU_REBUILD_READS).map(async ([c, nm]) => {
        const f = path.join(root, c, nm);
        let meta = null;
        try { meta = JSON.parse(await fs.promises.readFile(f + '.json', 'utf-8')); } catch { meta = null; }
        if (meta && typeof meta === 'object' && Number.isFinite(Number(meta.bytes))) { found[`${c}/${nm}`] = { bytes: Number(meta.bytes), usedAt: Number(meta.at) || 0 }; return; }
        try { const st = await fs.promises.stat(f); if (st.isFile()) { found[`${c}/${nm}`] = { bytes: st.size, usedAt: Math.round(st.mtimeMs) || 0 }; bad++; } } catch (e) { if (!e || e.code !== 'ENOENT') failed = failed || (e && e.code) || 'error'; }   // line 743's should: a file that could not be ASKED is no gone file — the walk is unfinished (item 6's rule), its entry never pruned
      }));
    }
    return { found, bad, failed };
  }
  function lruStartRebuild(adapterId, why) {
    if (lruRebuilding.has(adapterId)) return lruRebuilding.get(adapterId);
    const ep = purgeSeq.get(adapterId) || 0;
    if (!lruUnfinished.has(adapterId)) lruUnfinished.set(adapterId, { tries: 0, retryAt: 0, said: false, why });
    lruAdmitted.set(adapterId, new Set());
    const p = lruWalk(adapterId, ep).then((r) => {
      if (lruRebuilding.get(adapterId) !== p) return;   // r3279 (10): the account was forgotten meanwhile — a later rebuild owns its state
      lruRebuilding.delete(adapterId);   // ended, whatever it found
      const admitted = lruAdmitted.get(adapterId) || new Set();
      lruAdmitted.delete(adapterId);
      if (!r || closed || (purgeSeq.get(adapterId) || 0) !== ep) return;
      const l = lruCache.get(adapterId);
      if (!l) return;
      let added = 0, pruned = 0;
      for (const [k, x] of Object.entries(r.found)) if (!l.items[k]) { l.items[k] = x; added++; }   // in place: what was admitted meanwhile wins
      lruKnow(l);   // r15020: the landing sets the running total once, after the merge (an unfinished walk returns below)
      // r3279 (9): the only strays are the store's own — a blob whose meta write never landed (a crash between its rename and its meta)
      if (r.bad) warn(`[channels] ${adapterId}: ${r.bad} cached attachment(s) have a meta that is missing or does not parse — counted by their own size, evictable like any cached file`);
      if (r.failed) { lruLater(adapterId, `${r.failed}: a conversation's folder could not be listed`); return; }   // r3279 (6): UNFINISHED — counted what could be read
      // r3279 (8): a WHOLE walk — the folder is the truth: an entry whose file is not there leaves (never one admitted meanwhile)
      for (const k of Object.keys(l.items)) if (!r.found[k] && !admitted.has(k)) { lruDrop(l, k); pruned++; }
      lruUnfinished.delete(adapterId);
      lruSaySize(adapterId, l);   // r15028 (3): after the prune, on the folder's truth
      l.v = LRU_V;
      if (added || pruned || why !== 'missing') warn(`[channels] ${adapterId}: the attachment ledger (lru.json) ${why} — rebuilt from the folder: ${Object.keys(r.found).length} cached file(s), ${added} put back in the count${pruned ? `, ${pruned} entry(ies) with no file left` : ''}`);
      if (Object.keys(l.items).length || pruned) { lruDirty.add(adapterId); lruTouch(adapterId); }   // saved ONCE, by the ledger's own coalesced flush (never a second synchronous write site)
    }).catch((e) => { if (lruRebuilding.get(adapterId) === p) lruRebuilding.delete(adapterId); if ((purgeSeq.get(adapterId) || 0) !== ep) return; lruAdmitted.delete(adapterId); lruLater(adapterId, (e && e.code) || (e && e.message) || String(e)); });
    lruRebuilding.set(adapterId, p);
    return p;
  }
  /** r3279 (6) + (7): a walk that did not end WHOLE — the ledger stays unfinished (what it holds kept, nothing evicted, saved without its
   *  mark), its next walk after a wait that doubles (30 s → 15 min), said ONCE an account */
  function lruLater(adapterId, why) {
    const u = lruUnfinished.get(adapterId) || { tries: 0, retryAt: 0, said: false, why: 'unfinished' };
    u.tries++;
    u.retryAt = now() + Math.min(LRU_RETRY_MAX_MS, LRU_RETRY_MS * 2 ** (u.tries - 1));
    if (!u.said) { u.said = true; warn(`[channels] ${adapterId}: the attachment ledger could not be rebuilt whole from its folder (${why}) — what could be read is counted, nothing is evicted and it is not saved as the truth until a walk lists every folder (tried again later)`); }
    lruUnfinished.set(adapterId, u);
    const l = lruCache.get(adapterId);
    if (l && Object.keys(l.items).length) lruDirty.add(adapterId);
  }
  // r3188: never saved while it is rebuilt (its landing saves once) — but at the store's CLOSE a ledger still being rebuilt is
  // saved UNFINISHED (no `v: 2`): what was admitted meanwhile is kept, and the next first use rebuilds it again (never taken as the truth)
  // B-0248 row 5 (主开发 r3322; lane bl-loop-b's page): THE LEDGER IS OWED TO THE STORE WRITER — it was a rewrite through a rename on
  // the main thread at each mail with an HTML body and 5 s after a picture was shown. Now its thread makes the account's folder (0700)
  // and writes the ledger (0600, temp + rename) off the loop; a failed write is the writer's (said, retried, never a throw here); the
  // store's close writes what is owed at once (owe's writeNow). The BYTES are made when the writer takes them: the ledger as it is
  // then, its «unfinished» mark (no `v: 2`) read at that moment; a forgotten account's answers nothing (its write forgotten too)
  function lruSave(adapterId) {
    lruOf(adapterId);
    if (lruRebuilding.has(adapterId) && !closed) { lruDirty.add(adapterId); return; }
    lruDirty.delete(adapterId);
    if (goneAccounts.has(adapterId)) return;   // 主开发 r2819: a purged account's ledger is never written again
    const file = lruFile(adapterId);
    owe(file, { name: 'channels-lru.write', produce: () => lruBytes(adapterId), mode: 0o600, makeDir: true });
  }
  /** the ledger's bytes for ONE write (the writer's `produce`, on the main thread): null = nothing to write (a forgotten account) */
  function lruBytes(adapterId) {
    if (goneAccounts.has(adapterId)) return null;
    const l = lruCache.get(adapterId);
    if (!l) return null;
    l.v = lruUnfinished.has(adapterId) ? 1 : LRU_V;   // UNFINISHED (a rebuild in flight at a close, a walk that failed): saved without its mark
    return JSON.stringify(l, RUNTIME_KEYS, 1);   // writeJsonAtomic's own bytes
  }
  /** A cache HIT only moves a recency stamp (R3 §23): the ledger is written
   *  COALESCED — once per LRU_TOUCH_MS per account, and on close — never once
   *  per thumbnail drawn (a window of 40 pictures was 40 sync atomic writes on
   *  data/, which may sit on a slow mount). A lost stamp costs only eviction
   *  order, never a file. */
  const LRU_TOUCH_MS = 5000;
  const lruDirty = new Set();
  let lruTimer = null;
  function lruFlush() {
    if (lruTimer) { clearTimeout(lruTimer); lruTimer = null; }
    for (const id of [...lruDirty]) { if (lruRebuilding.has(id) && !closed) continue; try { lruSave(id); } catch (e) { warn('[channels] attachment LRU write failed:', (e && e.message) || e); } }
  }
  function lruTouch(adapterId) {
    lruDirty.add(adapterId);
    if (closed) { lruFlush(); return; }
    if (!lruTimer) { lruTimer = setTimeout(lruFlush, LRU_TOUCH_MS); if (lruTimer.unref) lruTimer.unref(); }
  }
  // lane channel-avatars (B-5fe1): A PERSON'S PICTURE, memoised beside the account — data/channels/<account>/avatars/
  // <sha1(author)> (the bytes, 0600) + .json (`{at, mime, bytes}` for a picture, `{code, error, until}` for a refusal
  // the vendor answered: "no picture", a refused scope). ONE fetch per author per account per channel-avatars REFRESH_MS;
  // bounded by its route (≤ 256 KiB each) — no LRU: one small file per person the account's messages name.
  const avDir = (adapterId) => path.join(dir, safeSeg(adapterId), 'avatars');
  function avatarGet(adapterId, author) {
    const file = path.join(avDir(adapterId), attHash(author));
    let meta;
    try { meta = JSON.parse(fs.readFileSync(file + '.json', 'utf-8')); } catch { return null; }
    if (!meta || typeof meta !== 'object') return null;
    if (meta.code) return { file: null, meta };
    try { fs.statSync(file); } catch { return null; }
    return { file, meta };
  }
  async function avatarPut(adapterId, author, { data, mime }) {
    // B-92fc (主开发 r2819): a picture fetch that began before a purge and lands after it makes nothing — refused at its start
    // and after each wait, what it made taken away again
    const gone = async () => { if (!goneAccounts.has(adapterId)) return false; try { await fs.promises.rm(path.join(dir, safeSeg(adapterId)), { recursive: true, force: true }); } catch { } return true; };
    if (goneAccounts.has(adapterId)) return null;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data || '');
    const d = avDir(adapterId);
    await fs.promises.mkdir(d, { recursive: true, mode: 0o700 });
    if (await gone()) return null;
    const file = path.join(d, attHash(author));
    const tmp = `${file}.tmp-${process.pid}-${++attSeq}`;
    // B-574d (lane nl-journals, 主开发 r5680): the picture and its record through the ASYNC synced door (src/fd-close.js
    // renameSyncedAsync: off the loop — written, SYNCED, its close judged, renamed; a failure THROWN, its temp removed); a purge that
    // lands meanwhile takes what was made away again (gone, after each wait)
    try { await FC.renameSyncedAsync(tmp, file, buf, { mode: 0o600, where: '[channels] a picture', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }
    if (await gone()) return null;
    const meta = { at: now(), mime: String(mime || '').slice(0, 64), bytes: buf.length };
    try { await FC.renameSyncedAsync(`${file}.json.tmp-${process.pid}-${++attSeq}`, file + '.json', JSON.stringify(meta, RUNTIME_KEYS, 1), { mode: 0o600, where: '[channels] a picture\'s record', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }
    if (await gone()) return null;
    return { file, meta };
  }
  function avatarRefuse(adapterId, author, { code, error = '', until }) {
    if (goneAccounts.has(adapterId)) return null;   // B-92fc
    const d = avDir(adapterId);
    const meta = { code: String(code).slice(0, 64), error: String(error || '').slice(0, 300), until: Number(until) || 0, at: now() };
    // row B-f37d A1 follow (主开发 r6968 (1)): through the synced door's ASYNC twin, as its sibling writes above (a picture, its record) —
    // never a synchronous sync on the loop; a refusal not written is said and re-derived (the vendor asked again after its own wait)
    // B-574d: its folder is made off the loop too; a purge that lands meanwhile takes what was made away again, as a picture's
    const file = path.join(d, attHash(author)) + '.json', tmp = `${file}.tmp-${process.pid}-${++attSeq}`;
    const overtaken = async () => { if (!goneAccounts.has(adapterId)) return false; await fs.promises.rm(path.join(dir, safeSeg(adapterId)), { recursive: true, force: true }).catch(() => { }); return true; };
    fs.promises.mkdir(d, { recursive: true, mode: 0o700 })
      .then(async () => { if (!(await overtaken())) { await FC.renameSyncedAsync(tmp, file, JSON.stringify(meta, RUNTIME_KEYS, 1), { mode: 0o600, where: '[channels] a picture\'s refusal', say: saySync }); await overtaken(); } })
      .catch(async (e) => (await overtaken()) || warn(`[channels] a picture's refusal was not written (${(e && e.code) || (e && e.message) || e}) — the vendor is asked again after its own wait`));
    return { file: null, meta };
  }
  /** lane channels-list-polish: THE ACCOUNT'S PEOPLE MEMO (`<account>/people.json`, beside `avatars/`) — who the account
   *  IS (`self`, a resolved id) and what each author was named by (`people[id]` = {name, member, sender, alt, at, until,
   *  why}) — so a restart does not forget them. Written whole by the adapter (bounded there), read through a cache. */
  const peopleCache = new Map();
  // B-f276 family (主开发 r3183 / r3188): THE PEOPLE MEMO UNDER THE STORE-READ LAW (src/store-read-hold.js), one hold an account. Its
  // own id and the names it learned are no cache: a read that FAILED is HELD — read as UNKNOWN (never «nobody»), nothing written over
  // it (peopleWrite asks writable; a read-modify-write waits — peopleUpdate), read again off the loop, and at its LIFT taken in and
  // handed to the account's hooks (the adapter's copy merges, the engine settles what it indexed meanwhile). Torn bytes are kept aside
  // once, then it starts empty: nobody removes by its silence (avatars are keyed by the author, never by the memo)
  // B-c756's sibling, round 357 (主开发 r14553): what the memo's self was LEARNED UNDER (`selfOf` — the vendor app, the union id, the
  // user id; short strings, each optional) rides beside its self; a memo without one reads exactly as before (no key added)
  const selfOfShape = (s) => { if (!s || typeof s !== 'object' || Array.isArray(s)) return null; const o = {}; for (const k of ['app', 'unionId', 'userId']) if (typeof s[k] === 'string' && s[k] && s[k].length <= 128) o[k] = s[k]; return Object.keys(o).length ? o : null; };
  const withSelfOf = (out, v) => { const so = out.self && v && typeof v === 'object' ? selfOfShape(v.selfOf) : null; return so ? { self: out.self, selfOf: so, people: out.people } : out; };
  const peopleShape = (v) => withSelfOf(v && typeof v === 'object' ? { self: typeof v.self === 'string' && v.self.length <= 128 ? v.self : null, people: v.people && typeof v.people === 'object' && !Array.isArray(v.people) ? v.people : {} } : { self: null, people: {} }, v);
  const PEOPLE_OK = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const peopleHolds = new Map();     // adapterId → its hold (made at the account's first read)
  const peopleQueued = new Map();    // adapterId → [fn] the read-modify-writes waiting for its lift, in order
  const peopleLiftHooks = new Map(); // adapterId → Set(fn(memo)) told at its lift
  function peopleRead(adapterId) {
    if (peopleCache.has(adapterId)) return peopleCache.get(adapterId);
    const file = path.join(dir, safeSeg(adapterId), 'people.json');
    const H = SRH.create({ file, valid: PEOPLE_OK, code: 'channel_people_unread', aside: (mark) => `${file}.corrupt-${mark}`, now,
      words: (h) => `the account's people memo could not be read (${h.code}) — its own id and the names it learned are unknown until it reads; nothing is written over it, and it is read again by itself`,
      log: (m) => warn(`[channels] ${adapterId}: ${m}`), onLift: (v) => peopleLifted(adapterId, v) });
    peopleHolds.set(adapterId, H);
    let read;
    try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: PEOPLE_OK });
    const out = H.start(a) === 'data' ? peopleShape(a.value) : { self: null, people: {} };
    peopleCache.set(adapterId, out);
    return out;
  }
  /** the account's people memo is HELD now (its read failed): its own id is UNKNOWN, not absent */
  function peopleHeld(adapterId) { const H = peopleHolds.get(adapterId); return !!(H && H.held()); }
  /** a READ-MODIFY-WRITE of the memo (the webhook's caller names): held, it WAITS and lands merged at the lift — never written from the
   *  held stand-in over the file's other entries. → true applied now, false waiting */
  function peopleUpdate(adapterId, fn) {
    const cur = peopleRead(adapterId);
    if (peopleHeld(adapterId)) { const q = peopleQueued.get(adapterId) || []; q.push(fn); peopleQueued.set(adapterId, q); return false; }
    peopleWrite(adapterId, fn({ self: cur.self, ...(cur.selfOf ? { selfOf: cur.selfOf } : {}), people: { ...cur.people } }));
    return true;
  }
  /** a hook told at the memo's lift with the memo taken in (the adapter's copy, the engine's settle) → its remover */
  function onPeopleLift(adapterId, fn) {
    if (typeof fn !== 'function') return () => { };
    let s = peopleLiftHooks.get(adapterId);
    if (!s) { s = new Set(); peopleLiftHooks.set(adapterId, s); }
    s.add(fn);
    return () => s.delete(fn);
  }
  function peopleLifted(adapterId, v) {
    if (closed) return;
    let out = peopleShape(v);
    peopleCache.set(adapterId, out);
    const q = peopleQueued.get(adapterId) || [];
    peopleQueued.delete(adapterId);
    for (const fn of q) { try { out = peopleShape(fn({ self: out.self, ...(out.selfOf ? { selfOf: out.selfOf } : {}), people: { ...out.people } })); } catch (e) { warn(`[channels] ${adapterId}: a people-memo change waiting for its read was not applied: ${(e && e.message) || e}`); } }
    if (q.length) peopleWrite(adapterId, out);
    for (const fn of [...(peopleLiftHooks.get(adapterId) || [])]) { try { fn(peopleCache.get(adapterId)); } catch (e) { warn(`[channels] ${adapterId}: a people-memo lift hook threw: ${(e && e.message) || e}`); } }
  }
  // channel-store-off-loop (commit 1): PACED — the names an adapter learned (re-learned after a loss); the writer's thread
  // makes the account's directory (0700) when it is new — the field's 75 s were that mkdir on the main thread. Cure r1: ONLY
  // the doors that ask for it (`makeDir`: this one, and since B-360d r1360 the vendor-search and feed-miss memos) — every other
  // store whose directory is gone fails its write ENOENT, said, as before
  const peopleFile = (adapterId) => path.join(dir, safeSeg(adapterId), 'people.json');
  function peopleWrite(adapterId, memo) {
    if (goneAccounts.has(adapterId)) return { self: null, people: {} };   // B-92fc: nothing owed for a purged account
    peopleRead(adapterId);   // its first read made (the hold known before any write)
    const H = peopleHolds.get(adapterId);
    if (H && !H.writable(`the people memo of ${adapterId}`)) return null;   // r3188: HELD — nothing written over it (the caller keeps its copy; the lift takes it in)
    const out = withSelfOf({ self: memo && typeof memo.self === 'string' ? memo.self : null, people: memo && memo.people && typeof memo.people === 'object' ? memo.people : {} }, memo);   // round 357: its selfOf kept
    peopleCache.set(adapterId, out);
    const file = peopleFile(adapterId);
    owe(file, { name: 'channels-people.write', produce: () => (peopleCache.has(adapterId) ? JSON.stringify(peopleCache.get(adapterId), RUNTIME_KEYS, 1) : null), mode: 0o600, makeDir: true });
    return out;
  }
  /** B-c756 (主开发 r14451): THE PEOPLE MEMO DROPPED, under the store-read law — its hold stopped and forgotten (a held read never
   *  lifts an earlier memo back in), its waiting read-modify-writes and its lift hooks dropped (no merged copy of an earlier adapter
   *  lands), the cache an EMPTY memo at once (a first read after this sees nobody — never the file), its owed write forgotten and the
   *  file removed off the loop. Called at the removal of a kind that does not take its archive back and at a fresh mint over an id
   *  whose folder may still hold one; NEVER at a take-back of the same mailbox (its memo is its own). → a promise of 'removed' | 'left' */
  function peopleDrop(adapterId) {
    const H = peopleHolds.get(adapterId);
    if (H) { try { H.stop(); } catch { } peopleHolds.delete(adapterId); }
    peopleQueued.delete(adapterId);
    peopleLiftHooks.delete(adapterId);
    peopleCache.set(adapterId, { self: null, people: {} });
    const file = peopleFile(adapterId);
    try { W().forget(file); } catch { }
    // round 348 (1): the file goes by THE WRITER's OWN DOOR (removeAfter — one order with the writes it holds), never a bare removal
    // beside it; (2): LEFT (refused, no writer thread, an error) ⇒ the memo the cache holds now — empty, or what the id's new account
    // learned since — is OWED through the writer over the file, so the next hub life never reads the earlier memo under this id
    const owedOver = () => { owe(file, { name: 'channels-people.write', produce: () => (peopleCache.has(adapterId) ? JSON.stringify(peopleCache.get(adapterId), RUNTIME_KEYS, 1) : null), mode: 0o600, makeDir: true }); };
    // 主开发 r14669 (1): a removal refused AT ONCE (removeAfter threw) reaches the journal line below by the error's CODE, else its own
    // NAME — never its message (r13006's law: a message can carry a path under the data folder, a person's words in it)
    let asked; try { asked = Promise.resolve(W().removeAfter(file)); } catch (e) { asked = Promise.resolve({ removed: false, why: (e && typeof e.code === 'string' && e.code) || (e && typeof e.name === 'string' && e.name) || 'error' }); }
    return asked.then((res) => {
      if (res && (res.removed === true || res.why === 'absent')) return 'removed';
      warn(`[channels] ${adapterId}: an earlier people memo was not removed (${String((res && res.why) || 'error').slice(0, 80)}) — an empty memo is written over it`);
      owedOver(); return 'left';
    }, () => { owedOver(); return 'left'; });
  }
  /** lane search-card-open (.233): THE ACCOUNT'S VENDOR-SEARCH MEMO (`<account>/search-memo.json`, beside people.json) —
   *  what the vendor's own search answered (SR.memoToDisk's shape, bounded there: 64 entries / 2 MiB), so a restart
   *  does not forget it. Written whole (0600, atomic) by the engine on each remembered answer; read once at its first
   *  use; DROPPED with the account (a disconnect, a removal — the engine's dropLive). */
  const searchMemoFile = (adapterId) => path.join(dir, safeSeg(adapterId), 'search-memo.json');
  // B-360d r1360 (the owner's hub's loop-hold digest, 2026-11-21: 3 holds were this door's mkdir at a vendor search, on
  // the data folder's network share): THE TWO MEMOS ARE OWED TO THE STORE WRITER (its thread makes the account's directory
  // — `makeDir`, the people door's road), their truth in memory meanwhile (a read answers the owed memo); a drop forgets
  // an owed write (one in flight lands, then the file is unlinked again on the writer's thread — a dropped memo never
  // comes back), then unlinks, as before. The first read of an account's memo is still the file's (once a process).
  // its read (M6): a DROP leaves a TOMBSTONE (null) — a write in flight may land its rename after the unlink and before the
  // writer's own unlink: a read meanwhile answers null (never the dropped memo), and a new memo replaces the tombstone
  const memoHeld = new Map();   // file → the memo object the writer owes (or wrote) · null = dropped
  const memoBytes = (file) => () => { const v = memoHeld.get(file); return v ? JSON.stringify(v, RUNTIME_KEYS, 1) : null; };
  // B-f276 family (主开发 r3183 / r3188: THE TWO MEMOS ARE DERIVED — lost, the next vendor answer rebuilds them and nothing of the
  // person's is lost; lane bl-loop-a, slice s1126, r4781): a MISSING memo is none (the first answer writes it); an UNREADABLE or TORN
  // one is none too — the next remembered answer writes a fresh memo, as the ruling allows — but SAID, once a failing stretch of a
  // file, with its code (a good read clears the mark: the next failure is said again, r4906)
  const memoSaid = new Set();
  const memoSay = (file, why) => { if (memoSaid.has(file)) return; memoSaid.add(file); warn(`[channels] ${file} could not be read (${why}) — a derived memo: read as none, the next answer writes it again`); };
  function memoRead(file) {
    if (memoHeld.has(file)) return memoHeld.get(file);
    let text;
    try { text = fs.readFileSync(file, 'utf-8'); } catch (e) { if (!e || e.code !== 'ENOENT') memoSay(file, (e && e.code) || 'unreadable'); return null; }
    try { const v = JSON.parse(text); memoSaid.delete(file); return v; } catch { memoSay(file, 'torn'); return null; }   // read again: a later failure is said again (r4906)
  }
  const memoForget = (file) => { memoHeld.set(file, null); try { W().forget(file); } catch { } };   // before the unlink
  /** B-574d: A MEMO's DROP — its owed write forgotten, its file removed by THE WRITER's OWN DOOR (removeAfter, the people memo's road:
   *  never a removal on the loop beside the writes the writer holds). An answer remembered AGAIN before the removal ran is owed once
   *  more after it (the removal may have taken its file); a removal that was refused leaves nothing of the old memo readable: an empty
   *  one is written over it. → a promise of 'removed' | 'left' */
  function memoDrop(adapterId, file, name, what) {
    memoForget(file);
    const again = () => { if (memoHeld.get(file) && !goneAccounts.has(adapterId)) owe(file, { name, produce: memoBytes(file), mode: 0o600, makeDir: true }); };
    let asked; try { asked = Promise.resolve(W().removeAfter(file)); } catch (e) { asked = Promise.resolve({ removed: false, why: (e && typeof e.code === 'string' && e.code) || (e && typeof e.name === 'string' && e.name) || 'error' }); }
    return asked.then((res) => {
      const left = !(res && (res.removed === true || res.why === 'absent'));
      if (left) { warn(`[channels] ${adapterId}: ${what} was not removed (${String((res && res.why) || 'error').slice(0, 80)}) — an empty one is written over it`); if (!memoHeld.get(file)) memoHeld.set(file, {}); }
      again();
      return left ? 'left' : 'removed';
    });
  }
  function searchMemoRead(adapterId) {
    if (!safeSeg(adapterId)) return null;
    return memoRead(searchMemoFile(adapterId));
  }
  function searchMemoWrite(adapterId, obj) {
    if (!safeSeg(adapterId)) return false;
    if (goneAccounts.has(adapterId)) return false;   // B-92fc
    const file = searchMemoFile(adapterId);
    memoHeld.set(file, obj);
    owe(file, { name: 'channels-search-memo.write', produce: memoBytes(file), mode: 0o600, makeDir: true });
    return true;
  }
  function searchMemoDrop(adapterId) {
    if (!safeSeg(adapterId)) return Promise.resolve('left');
    return memoDrop(adapterId, searchMemoFile(adapterId), 'channels-search-memo.write', 'an earlier search memo');
  }
  /** lane lark-search-miss: THE CHANGE FEED'S MISS MEMO (`<account>/feed-misses.json`, beside search-memo.json) — the
   *  named misses (src/channel-feed.js `memoAdd`'s rows, ≤ 500, no text). Written whole (0600, atomic) when a miss is
   *  named; read once at first use (`Feed.memoFromDisk` bounds it); DROPPED with the account. */
  const feedMissFile = (adapterId) => path.join(dir, safeSeg(adapterId), 'feed-misses.json');
  function feedMissRead(adapterId) {
    if (!safeSeg(adapterId)) return null;
    return memoRead(feedMissFile(adapterId));
  }
  function feedMissWrite(adapterId, obj) {   // B-360d r1360, ALSO CURED: the search memo's twin (the same mkdir + atomic write)
    if (!safeSeg(adapterId)) return false;
    if (goneAccounts.has(adapterId)) return false;   // B-92fc
    const file = feedMissFile(adapterId);
    memoHeld.set(file, obj);
    owe(file, { name: 'channels-feed-miss.write', produce: memoBytes(file), mode: 0o600, makeDir: true });
    return true;
  }
  function feedMissDrop(adapterId) {
    if (!safeSeg(adapterId)) return Promise.resolve('left');
    return memoDrop(adapterId, feedMissFile(adapterId), 'channels-feed-miss.write', 'an earlier list of missed messages');
  }
  /** B-5ab4 step 3 part B unit 1 (lane nl-mounts, 主开发 r6592 A5): THE OLD CACHE MOVES INTO THE KEPT LAYOUT. `accounts` = [{ id, kind }],
   *  `convsOf(id)` = that account's conversation ids. Off the loop in small steps: fs.promises, each conversation's log read ONCE as
   *  a stream (the messages its files name, nothing else parsed), a yield between files. NEVER a delete of bytes, NEVER a copy across
   *  file systems (files.adopt: link(2) or it STAYS); a sidecar with no message (a bare id) or a message the log does not hold STAYS
   *  — the old look-up still finds it. A moved file's old sidecar goes with it. → { moved, stayed } */
  const filesMovedLedger = path.join(dir, 'files-moved.json');
  /** the old cache's move already recorded in its ledger (read off the loop; an unreadable ledger is «not yet»: the runner says why) */
  async function oldAttachmentsMoved(id) {
    try { const j = JSON.parse(await fs.promises.readFile(filesMovedLedger, 'utf-8')); return !!(j && j.applied && j.applied[id]); } catch { return false; }
  }
  async function moveOldAttachments({ accounts = [], convsOf = () => [], titleOf = () => null } = {}) {
    const out = { moved: 0, stayed: 0, failed: 0 };
    const yieldNow = () => new Promise((r) => setImmediate(r));
    const began = now();   // only what was cached BEFORE the move began (a file written meanwhile is today's road's, not the old cache's)
    for (const acct of accounts) {
      if (!acct || !acct.id || goneAccounts.has(String(acct.id))) continue;
      const aDir = path.join(attRoot, safeSeg(acct.id));
      let convDirs = [];
      try { convDirs = await fs.promises.readdir(aDir); } catch (e) { if (!e || e.code !== 'ENOENT') out.failed++; continue; }   // (not listed is not empty: the move is not recorded as done)
      const convOf = new Map();
      for (const c of convsOf(acct.id) || []) { try { convOf.set(safeSeg(c), String(c)); } catch { /* an id safeSeg refuses names no folder */ } }
      for (const cd of convDirs) {
        const convId = convOf.get(cd);
        if (!convId) continue;
        const cDir = path.join(aDir, cd);
        let names = [];
        try { names = await fs.promises.readdir(cDir); } catch (e) { if (!e || e.code !== 'ENOENT') out.failed++; continue; }
        const metas = [];
        for (const n of names) {
          if (!/^[0-9a-f]{40}\.json$/.test(n)) continue;
          let meta = null;
          try { meta = JSON.parse(await fs.promises.readFile(path.join(cDir, n), 'utf-8')); } catch (e) { if (e && e.code && e.code !== 'ENOENT') { out.failed++; continue; } /* torn: it stays */ }
          // r10010 (4): a RESERVED part (the older mails' run's body:<id>) is the cache's own — never adopted into the kept files
          if (meta && meta.msg && meta.id && !(Number(meta.at) >= began) && !OldMailRun.isKeptBodyName(String(meta.id))) metas.push({ n, meta }); else out.stayed++;   // a bare id stays (the old look-up finds it)
        }
        if (!metas.length) continue;
        const want = new Set(metas.map((x) => String(x.meta.msg))), found = new Map();
        try {
          const take = (line) => {
            const m = /"vendorId":("(?:[^"\\]|\\.)*")/.exec(line);
            if (!m) return;
            let v; try { v = JSON.parse(m[1]); } catch { return; }
            if (!want.has(v) || found.has(v)) return;
            try { found.set(v, JSON.parse(line)); } catch { /* a torn line: its files stay */ }
          };
          let rest = '';   // the log streamed (node builtins only: the store's own rule), split into lines by hand
          for await (const chunk of fs.createReadStream(logPath(acct.id, convId), { encoding: 'utf-8' })) { const parts = (rest + chunk).split('\n'); rest = parts.pop(); for (const line of parts) take(line); }
          if (rest) take(rest);
        } catch { /* no log: every file of it stays */ }
        for (const { n, meta } of metas) {
          await yieldNow();
          const r0 = found.get(String(meta.msg));
          if (!r0) { out.stayed++; continue; }
          const part = Array.isArray(r0.attachments) ? r0.attachments.find((a) => a && String(a.id) === String(meta.id)) : null;
          let convTitle = null; try { convTitle = titleOf(acct.id, convId); } catch { /* no title: the index file says none */ }
          const spec = { account: String(acct.id), kind: acct.kind, convTitle, author: r0.author && r0.author.name, conv: convId, msg: String(meta.msg), msgAt: r0.at, att: String(meta.id), name: meta.name || (part && part.name) || null, mime: meta.mime || (part && part.mime) || null, stated: part && part.bytes != null && Number.isFinite(Number(part.bytes)) ? Number(part.bytes) : null };
          let how;
          try { how = await files.adopt(spec, path.join(cDir, n.slice(0, -5)), { at: meta.at || null }); }
          catch (e) { how = `stays:${(e && e.code) || 'error'}`; out.failed++; console.warn(`[channels] ${acct.id}: an old cached file could not move (${(e && e.code) || 'failed'}) — it stays where it is, the old look-up finds it`); }   // one file never stalls the move
          if (how === 'moved') { out.moved++; try { await fs.promises.unlink(path.join(cDir, n)); } catch (e) { if (!e || e.code !== 'ENOENT') console.warn(`[channels] ${acct.id}: a moved file's old record could not go (${(e && e.code) || 'failed'})`); } }
          else if (how !== 'kept-already') out.stayed++;
        }
      }
    }
    // a file that failed (an I/O error, too many open files) is tried again: the move is NOT recorded as done while one failed —
    // the next start walks again (what moved is kept-already then), never a file left for good by a passing error
    if (out.failed) throw Object.assign(new Error(`${out.failed} old cached file(s) or folder(s) could not move this time (${out.moved} moved, ${out.stayed} stayed) — tried again at the next start`), { code: 'move-partial' });
    return out;
  }
  /** A cached attachment: `{file, meta}` or null. A hit refreshes its LRU stamp. */
  // verify r1 (lane channel-attach-read): `msg` names the message whose part it is (a Gmail `part:N` repeats per mail)
  const attSlot = (attId, msg) => attHash(msg ? `${msg}\n${attId}` : attId);
  function attachmentGet(adapterId, convId, attId, msg = null) {
    const d = attDir(adapterId, convId);
    const h = attSlot(attId, msg);
    const file = path.join(d, h);
    let meta;
    try { meta = JSON.parse(fs.readFileSync(file + '.json', 'utf-8')); } catch { return null; }
    try { fs.statSync(file); } catch { return null; }
    const l = lruOf(adapterId);
    const k = `${safeSeg(convId)}/${h}`;
    if (l.items[k]) { l.items[k].usedAt = now(); lruTouch(adapterId); }
    if (!l.items[k] && lruRebuilding.has(adapterId) && meta && Number.isFinite(Number(meta.bytes))) { lruSet(adapterId, l, k, { bytes: Number(meta.bytes), usedAt: now() }); lruAdmit(adapterId, k); }   // r3188: a hit while it is rebuilt counts in memory (a statement of its own: a control's cut of the line above leaves it whole)
    return { file, meta };
  }
  /** B-360d r1360 (the loop-hold digest: 2 holds were ingest's held bodies asking attachmentGet — a synchronous open of a
   *  meta on the network share, per attachment): THE SAME ANSWER OFF THE LOOP — the meta and the bytes' stat on the thread
   *  pool, the account's LRU ledger read the same way at its first use. For ingest's road (persistHeldBodies). */
  async function lruOfAsync(adapterId) {
    if (lruCache.has(adapterId)) { lruRetry(adapterId); return lruCache.get(adapterId); }
    const ep = purgeSeq.get(adapterId) || 0;
    let read;
    try { read = { text: await fs.promises.readFile(lruFile(adapterId), 'utf-8') }; } catch (error) { read = { error }; }
    if ((purgeSeq.get(adapterId) || 0) !== ep) return null;   // 主开发 r2557 (2): the account was purged during the read — its ledger is never put back (a hit would make its folder again)
    if (lruCache.has(adapterId)) return lruCache.get(adapterId);   // a synchronous first read won meanwhile
    return lruAnswer(adapterId, read);   // r3188: rebuilt from the folder when it cannot be taken as it is
  }
  /** r9873 U1 (M1): is a cached part KNOWN for this message — the account's LRU ledger alone (read off the loop once, then in memory): no
   *  file of the part is opened, so a read can ask it of every old mail it shows. A ledger being rebuilt answers what it holds (a miss is
   *  asked again at the next read). → boolean */
  async function attachmentKnownAsync(adapterId, convId, attId, msg = null) {
    const l = await lruOfAsync(adapterId);
    return !!(l && l.items && l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`]);
  }
  async function attachmentGetAsync(adapterId, convId, attId, msg = null) {
    const ep = purgeSeq.get(adapterId) || 0;
    const file = path.join(attDir(adapterId, convId), attSlot(attId, msg));
    let meta;
    try { meta = JSON.parse(await fs.promises.readFile(file + '.json', 'utf-8')); } catch { return null; }
    try { await fs.promises.stat(file); } catch { return null; }
    const l = await lruOfAsync(adapterId);
    if (!l || (purgeSeq.get(adapterId) || 0) !== ep) return null;   // 主开发 r2557 (2): purged during the wait — no answer, no touch
    const hit = l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`];
    if (hit) { hit.usedAt = now(); lruTouch(adapterId); }   // attachmentGet's touch on the async road, in words of its own (test-channels-images anchors the synchronous one)
    if (!l.items[`${safeSeg(convId)}/${attSlot(attId, msg)}`] && lruRebuilding.has(adapterId) && meta && Number.isFinite(Number(meta.bytes))) { lruSet(adapterId, l, `${safeSeg(convId)}/${attSlot(attId, msg)}`, { bytes: Number(meta.bytes), usedAt: now() }); lruAdmit(adapterId, `${safeSeg(convId)}/${attSlot(attId, msg)}`); }   // r3188: a hit while it is rebuilt counts in memory (a statement of its own)
    return { file, meta };
  }
  /** 主开发 r14858 (2): THE OLDER MAILS' RUN's OWN READ of a kept part — its record and its file on disk, and NO TOUCH: the run's reads
   *  (its page, its ask, its count) are not a use, so they never move a part's used time nor owe the account's ledger a write. A purge
   *  during the wait answers null, as attachmentGetAsync does. → {file, meta} | null */
  async function attachmentMetaAsync(adapterId, convId, attId, msg = null) {
    const ep = purgeSeq.get(adapterId) || 0;
    const file = path.join(attDir(adapterId, convId), attSlot(attId, msg));
    let meta;
    try { meta = JSON.parse(await fs.promises.readFile(file + '.json', 'utf-8')); } catch { return null; }
    let bytes = null;
    try { bytes = await fs.promises.stat(file); } catch { bytes = null; }
    if (!bytes || !bytes.isFile() || (purgeSeq.get(adapterId) || 0) !== ep) return null;   // a record with no part beside it is no part; a purge meanwhile: no answer
    return { file, meta };
  }

  /** Store ONE attachment (0600, beside its meta) and evict the account's
   *  least-recently-used files down to `budgetBytes` — never the one just
   *  written. Returns (a Promise of) `{file, meta, evicted:[keys], totalBytes}`.
   *  The BLOB is written and the evicted files unlinked asynchronously — an
   *  attachment may be 100 MB and data/ may sit on a slow mount (the
   *  never-block-the-event-loop law); the meta + ledger stay the store's small
   *  atomic writes. The temp name is unique per call, so two concurrent
   *  fetches of the same attachment never write into one temp file. */
  let attSeq = 0;
  // the eviction's own unit (主开发 r12632, after F3): ONE ATTACHMENT KEY, ONE HAND AT A TIME — a put's writes of a key (its two renames and
  // its ledger entry) and an eviction's unlinks of it never overlap. A put waits for an eviction of its key in flight; an eviction skips a
  // victim whose put (or another eviction) is in flight, and drops a victim's entry only while it is still the entry it judged. Before, an
  // eviction's awaited unlinks could remove a re-put's fresh file (its caller held a path that was gone), or its delete the fresh entry (a
  // file on disk outside the ledger: never counted, never evicted)
  const attHands = new Map();   // `${adapterId}/${key}` → the promise of the hand on that key now
  async function attHand(id, fn) {
    const prev = attHands.get(id);
    let done = null; const mine = new Promise((r) => { done = r; });
    attHands.set(id, mine);
    if (prev) await prev;
    try { return await fn(); } finally { done(); if (attHands.get(id) === mine) attHands.delete(id); }
  }
  async function attachmentPut(adapterId, convId, attId, { data, name = null, mime = null, msg = null, textFrom = null } = {}, { budgetBytes = 5120 * 1024 * 1024 } = {}) {
    // 主开发 r2819 (line 510's small): A PURGED ACCOUNT's write refuses — at its start and after each wait (a purge that lands
    // inside it): what it made is taken away again, and it answers null (ingest's held-bodies road reads «nothing» as «not
    // kept yet» and asks this write next: it writes nothing back)
    const gone = async () => { if (!goneAccounts.has(adapterId)) return false; lruCache.delete(adapterId); lruDirty.delete(adapterId); try { await fs.promises.rm(path.join(attRoot, safeSeg(adapterId)), { recursive: true, force: true }); } catch { } return true; };   // r2878 (c): its ledger leaves memory too
    if (goneAccounts.has(adapterId)) return null;
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data || '');
    const d = attDir(adapterId, convId);
    await fs.promises.mkdir(d, { recursive: true, mode: 0o700 });
    if (await gone()) return null;
    const h = attSlot(attId, msg);
    const file = path.join(d, h);
    const key = `${safeSeg(convId)}/${h}`;
    const meta = await attHand(`${adapterId}/${key}`, async () => {
    const tmp = `${file}.tmp-${process.pid}-${++attSeq}`;
    // B-574d (lane nl-journals, 主开发 r5680): the attachment's bytes and its record through the ASYNC synced door (off the loop:
    // written, SYNCED, its close judged, renamed; a failure THROWN, its temp removed); the landed file chmod-ed (a leftover temp keeps
    // its old bits); a purge that lands meanwhile takes what was made away again (gone, after each wait)
    try { await FC.renameSyncedAsync(tmp, file, buf, { mode: 0o600, where: '[channels] an attachment', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }
    try { await fs.promises.chmod(file, 0o600); } catch {}
    if (await gone()) return null;
    const meta = { id: String(attId), ...(msg ? { msg: String(msg).slice(0, 512) } : {}), ...(textFrom === 'plain' || textFrom === 'html' ? { textFrom } : {}), name: name ? String(name).slice(0, 256) : null, mime: mime ? String(mime).slice(0, 128) : null, bytes: buf.length, at: now() };
    try { await FC.renameSyncedAsync(`${file}.json.tmp-${process.pid}-${++attSeq}`, file + '.json', JSON.stringify(meta, RUNTIME_KEYS, 1), { mode: 0o600, where: '[channels] an attachment\'s record', say: saySync }); } catch (e) { if (await gone()) return null; throw e; }
    if (await gone()) return null;
    const l0 = lruOf(adapterId);
    lruSet(adapterId, l0, key, { bytes: buf.length, usedAt: now() });   // r15020: a replace takes the old size out
    lruAdmit(adapterId, key);   // r3279: admitted while its rebuild runs (never pruned by it)
    return meta;
    });
    if (!meta) return null;
    const l = lruOf(adapterId);
    const evicted = [];
    let total = lruTotalOf(l).bytes;   // r15020: the running total — a put's turn walks no entry
    if (total > budgetBytes && !lruRebuilding.has(adapterId) && !lruUnfinished.has(adapterId)) {   // r3188 + r3279: NEVER from a part of the truth (a rebuild in flight, a walk unfinished)
      // r15020 (b): THE RUNNING TOTAL IS NEVER TRUSTED TO DELETE — the true total from this eviction's own walk, before anything is
      // removed; the running one set to it, said ONCE an account when the two differed (a drifted total starts at worst a walk that
      // removes nothing)
      const truth = lruWalked(l);
      if (lruKnown(l) && (truth.bytes !== l._bytes || truth.files !== l._files) && !lruDriftSaid.has(adapterId)) { lruDriftSaid.add(adapterId); warn(`[channels] ${adapterId}: the attachment ledger's running total (${l._bytes} bytes, ${l._files} entries) differed from its entries (${truth.bytes} bytes, ${truth.files}) at an eviction — set to the entries before anything was removed; said once`); }
      l._bytes = truth.bytes; l._files = truth.files;
      total = truth.bytes;   // r15020 (b): the eviction judges the walk, never the running total
      const order = Object.entries(l.items).filter(([k]) => k !== key).sort((a, b) => (Number(a[1].usedAt) || 0) - (Number(b[1].usedAt) || 0));
      for (const [k, x] of order) {
        if (total <= budgetBytes) break;
        const hid = `${adapterId}/${k}`;
        if (attHands.has(hid) || l.items[k] !== x) continue;   // its put (or another eviction) in flight, or its entry changed since the judging
        const took = await attHand(hid, async () => {
          if (l.items[k] !== x) return false;
          const f = path.join(attRoot, safeSeg(adapterId), k);
          try { await fs.promises.unlink(f); } catch {}
          try { await fs.promises.unlink(f + '.json'); } catch {}
          if (l.items[k] !== x) return false;   // the entry judged is the one dropped (nothing else holds the key meanwhile)
          lruDrop(l, k);   // r15020: the running total with it
          return true;
        });
        if (!took) continue;
        total -= Number(x.bytes) || 0;
        evicted.push(k);
      }
    }
    if (await gone()) return null;   // a purge during the evictions' waits: the meta written above goes with the folder
    lruSave(adapterId);
    return { file, meta, evicted, totalBytes: total };
  }
  /** The account's cache footprint (the card may say it). */
  function attachmentUsage(adapterId) {
    const t = lruTotalOf(lruOf(adapterId));   // r15020: the running total (a walk only for a ledger whose total is not known, as before)
    return { files: t.files, bytes: t.bytes };
  }
  /** r15020 (a), a suite's read: the account's running total beside a walk of its entries, from memory only (null: no ledger read yet;
   *  `running` null: a total not known) */
  function attachmentLedgerTotals(adapterId) {
    const l = lruCache.get(adapterId);
    if (!l) return null;
    return { running: lruKnown(l) ? { bytes: l._bytes, files: l._files } : null, walked: lruWalked(l) };
  }
  /** r3188: the account's ledger rebuild settled (resolves at once when none is in flight) — a suite's wait; the card's footprint
   *  keeps its shape meanwhile (it under-counts for a moment) */
  function attachmentLedgerSettled(adapterId) {
    const p = lruRebuilding.get(adapterId);
    return p ? p.then(() => true, () => true) : Promise.resolve(true);
  }

  // ── the audit log: append-only, rolled by DATE, ARCHIVED never deleted ──
  // WHICH DAY THE OPEN FILE BELONGS TO IS READ FROM ITS OWN LAST LINE, never
  // from mtime: mtime is a fact about the filesystem (a backup, an rsync or a
  // restore rewrites it) while `at` is the stamp WE wrote beside the entry.
  // Bounded tail read — one day of audit lines is small, but "small" is not a
  // reason to read a file whole.
  let auditDay = null;
  function auditDayOnDisk() {
    try {
      const fd = fs.openSync(auditFile, 'r');
      try {
        const size = fs.fstatSync(fd).size;
        const start = Math.max(0, size - 4096);
        const buf = Buffer.allocUnsafe(size - start);
        if (readExactSync(fd, buf, 0, buf.length, start) !== buf.length) throw logChanged();   // r7290 (3)(a): never a day from an unread buffer
        const last = buf.toString('utf-8').trimEnd().split('\n').pop();
        const at = Number(JSON.parse(last).at);
        return Number.isFinite(at) ? dayStamp(at) : null;
      } finally { fs.closeSync(fd); }
    } catch (e) {
      // r7290 (3)(a): «not read», said by name — no roll this time (as a last line that does not parse); that day's lines roll with the next
      if (e && e.code === 'ECHANGED') warn('[channels] the audit log\'s last line could not be read whole — its day is not known, no roll this time');
      return null;
    }
  }
  // B-574d (主开发 r15481 (7) / r15483) — THE LINES GO THROUGH THE STORE WRITER, IN ONE ORDER. A line is queued here the moment it is asked;
  // the writer's thread appends the queue, oldest first: nothing of a line opens, writes or renames on the loop. TWO DOORS, ONE QUEUE:
  // `audit(rec)` is WAITED for — its promise answers true once the line's write has returned (what the release's synchronous append meant:
  // no flush to the platter, `flushed: false`), false when it could not be written. It never throws and never stops an act: the ACT's OWN
  // RECORD (the outbox, the grants, the policy) decides that; the line is then OWED, first in the queue, written when the disk takes it
  // again. `auditLater(rec)` is not waited for: the same queue at the writer's pace, never dropped (a stop writes the queue; a SIGKILL can
  // take what the pace still held). A full disk is said once until a line lands, with the count owed; what a stop could not write, too.
  // A NEW DAY: the lines of one day are one append; before the first of another day the old file goes to its archive shard, off the loop,
  // the queue waiting for it (LATER). At a stop nothing waits: the lines left go into the file as it stands
  const auditQ = [];         // { seq, day, text }: not known on disk, oldest first
  let auditSeq = 0;
  let auditSent = 0;         // how many of them the append in flight carries
  let auditRolling = null;   // the old day's file on its way to the archive
  let auditRefused = null;   // the code of the write that failed, until a line lands
  const auditLines = (n) => `${n} line${n === 1 ? '' : 's'}`;
  /** WHAT A STOP COULD NOT WRITE, with its count (主开发 r15483 (4) / r15646 (6)) — whatever end the append had: refused by the disk, given up with its
   *  lane (another write held it for the whole bound) or with its thread. Said again only when more lines are left */
  let auditLost = 0;
  function auditLeft(code) {
    auditRefused = code;   // nobody waits on for a line of a stopped store
    if (auditQ.length > auditLost) warn(`[channels] audit.ndjson: ${auditLines(auditQ.length)} not written as the hub stops (${code})`);
    auditLost = auditQ.length;
  }
  function auditBytes({ sync = false } = {}) {
    if (!auditQ.length) return null;
    if (auditRolling && !sync) return LATER;
    let n = 1; while (n < auditQ.length && (sync || auditQ[n].day === auditQ[0].day)) n++;
    auditSent = n;
    return { append: auditQ.slice(0, n).map((x) => x.text).join('') };
  }
  function auditWritten(ok, err) {
    const n = auditSent; auditSent = 0;
    if (ok && n) {
      auditDay = auditQ[n - 1].day; auditQ.splice(0, n); auditLost = Math.min(auditLost, auditQ.length);
      if (auditRefused) { auditRefused = null; warn(`[channels] audit.ndjson is written again — ${auditLines(n)} that ${n === 1 ? 'was' : 'were'} owed ${n === 1 ? 'is' : 'are'} in it`); }
      if (auditQ.length && !closed) auditAsk();
    } else if (!ok && closed) auditLeft(String((err && (err.code || err.name)) || 'error').slice(0, 40));
    else if (!ok && !(err && err.code === 'EDROPPED') && !auditRefused) {
      auditRefused = String((err && (err.code || err.name)) || 'error').slice(0, 40);
      warn(`[channels] audit.ndjson not written (${auditRefused}) — the acts go on, ${auditLines(auditQ.length)} owed, written when the disk takes them again`);
    }
  }
  /** the old day's file → `archive/audit-<day>.ndjson`: a rename while no shard of that day stands; a shard that stands takes the file's
   *  bytes at its end, never overwritten (two rolls naming one day must not erase each other — a rotation that clobbers its own shard loses
   *  the reason it exists): the file leaves its name first (`audit.ndjson.rolling-<day>-…`), so a line written meanwhile is never removed
   *  with it — and one a killed hub left under that name is taken by the next roll (a line twice at the worst, never one lost) */
  async function auditRoll(day) {
    const shardOf = (d) => path.join(archiveDir, `audit-${d}.ndjson`), P = fs.promises, aside = `${path.basename(auditFile)}.rolling-`;
    const oneOf = (code) => (e) => { if (e && e.code === code) return false; throw e; };
    try {
      const stands = await P.stat(shardOf(day)).then(() => true, oneOf('ENOENT'));
      if (stands || !(await P.rename(auditFile, shardOf(day)).then(() => true, oneOf('EXDEV')))) await P.rename(auditFile, `${auditFile}.rolling-${day}-${process.pid}-${now()}`);
      for (const f of await P.readdir(path.dirname(auditFile))) {
        const d = f.startsWith(aside) && (/^\d{4}-\d\d-\d\d/.exec(f.slice(aside.length)) || [])[0];
        if (!d) continue;
        const at = path.join(path.dirname(auditFile), f);
        await P.appendFile(shardOf(d), await P.readFile(at));
        await P.unlink(at);
      }
    } catch (e) { warn(`[channels] audit roll failed: ${(e && (e.code || e.name)) || 'error'} — the lines go on in the file as it stands`); }
  }
  function auditAsk() {
    if (auditDay === null) auditDay = auditDayOnDisk() || auditQ[0].day;
    if (!closed && !auditRolling && auditQ[0].day !== auditDay) auditRolling = auditRoll(auditDay).then(() => { auditRolling = null; if (auditQ.length) { auditDay = auditQ[0].day; if (!closed) auditAsk(); } });
    try { owe(auditFile, { name: 'channels-audit.write', produce: auditBytes, act: true, flushed: false, onWritten: auditWritten }); } catch (e) { auditLeft(String((e && (e.code || e.name)) || 'error')); }   // after the close alone (writeNow): the count is said
  }
  function auditLater(rec) {
    const t = now();
    auditQ.push({ seq: ++auditSeq, day: dayStamp(t), text: `${JSON.stringify({ at: t, ...rec })}\n` });
    auditAsk();
  }
  // Waited for, a line answers whether it stands; a refusal of the disk is `false`, never a rejection: a wake makes the promise before its
  // mark and waits for it after, and must leave no loose end when the mark throws and nobody waits any more. The 64 rounds end a line that
  // stays owed while OTHER writes land; they are no bound of time — on a disk that does not answer, a waited line waits as long as the
  // group's own mark does.
  async function audit(rec) {
    auditLater(rec);
    const seq = auditSeq, owed = () => auditQ.length > 0 && auditQ[0].seq <= seq;
    for (let i = 0; i < 64 && owed() && !auditRefused; i++) { try { await landed(auditFile); } catch { return !owed(); } }
    return !owed();
  }

  // ── channel-store-off-loop (commit 1): THE FIELD-NAMED DOORS HAND THEIR BYTES TO THE STORE WRITER, as the index does ──
  // On the owner's hub (24 h of the witness's lines) 562 holds and 2221 s were this file's writeJsonAtomic (adapters.json
  // 549, groups.json 12), 19 holds and 75 s an account directory's mkdir (peopleWrite), 15 holds and 51 s the poll-stamps
  // snapshot's open — a data directory on a mount where a create costs ~4 s. These doors keep their truth in memory and
  // `owe` the file to the writer (its thread does the mkdir, temp, write and rename); the bytes are made by `produce` when
  // the write is due (several changes ⇒ one write). TWO COLUMNS, as the index's: a DURABLE door's promise means on disk
  // (`landed` — only a FAILED write rejects, with its code; a write still QUEUED at the writer's bound is still owed and
  // waited for again, never a rejection); a PACED door (a bookkeeping stamp) resolves after the change in memory. After
  // close() — and for a synchronous caller — the bytes go through the writer at once and are waited for (`writeNow`).
  // The poll-stamps JOURNAL's lines and its fold go the same way since row B-e5ba (see the journal's note). The message log's and the side log's appends go off the loop in lines of work of their own
  // (inLine, B-574d), the audit log through this writer (auditAsk)
  const moved = new Set();   // the files this store handed to the writer (close() flushes them through it)
  function owe(file, { name, produce, mode, act = false, onWritten, makeDir = false, debounceMs, flushed } = {}) {
    moved.add(file);
    W().dirty(file, { name, produce, ...(mode !== undefined ? { mode } : {}), ...(act ? { rank: 0 } : {}), ...firstWrite(file, onWritten), ...(makeDir ? { makeDir: true } : {}), ...(debounceMs !== undefined ? { debounceMs } : {}), ...(flushed !== undefined ? { flushed } : {}) });   // B-f276 1b (r809): a family read missing — its first write is the exclusive create
    if (closed) writeNow(file);
  }
  /** the file's bytes through the writer NOW, waited for (bounded by the writer's synchronous bound) — close(), a change
   *  after close, a suite's synchronous flush; a write that did not land THROWS, as the synchronous write did */
  function writeNow(file) {
    const r = W().flushSync([file]);
    const miss = r.left.find((x) => x.file === file);
    if (miss) throw Object.assign(new Error(`${path.basename(file)} not written: ${miss.why}`), { code: 'EWRITE' });
    return r.written.length > 0;
  }
  /** A DURABLE door's promise: resolves when the file's bytes holding the change are on disk; rejects ONLY when that
   *  write FAILED (its own code — the caller's unsaved road, as the synchronous write's throw was). «queued» at the
   *  writer's bound = still owed: the promise waits on (a channel on a stalled storage pauses; it raises no alarm). */
  async function landed(file) {
    for (;;) {
      if (await W().durable(file)) return;
      const why = W().whyNotDurable(file);
      if (why && why.why === 'queued') continue;
      if (why && why.code === 'EEXIST') {   // B-f276 1b (r809): the family's file APPEARED since its read — read and kept, this change not made
        const fam = famByFile.get(file);
        if (fam && fam.appearing) await fam.appearing.catch(() => { });
        throw appearedError(fam || { name: path.basename(file) });
      }
      const code = (why && why.code) || 'EWRITE';
      throw Object.assign(new Error(`${path.basename(file)} not written (${code})`), { code });
    }
  }
  const jsonOf = (obj) => () => JSON.stringify(obj(), RUNTIME_KEYS, 1);   // the same bytes writeJsonAtomic wrote

  // ── adapter records: THE SAME SINGLE OWNER AS THE INDEX (invariant 3, r2) ──
  // Their tokens are encrypted by the caller, never here. Read ONCE, mutated
  // LIVE inside a serialized door, and written by that door only — there is
  // deliberately no `writeAdapters(obj)` for a caller to hand a private copy
  // to, for the same reason there is no `writeIndex`.
  const adLoad = loadJsonFamily(adaptersFile, (v) => v && typeof v === 'object' && Array.isArray(v.adapters), () => ({ v: 1, adapters: [] }), (v) => { ad = v; });
  let ad = adLoad.value;
  let adChain = Promise.resolve();
  // channel-store-off-loop (commit 1): `{paced: true}` = a bookkeeping stamp (a pass's time, a counter, a cursor after
  // its rows are durable) — resolves after the change in memory; every other update (a sign-in, a credential, an owner's
  // act) is DURABLE — its promise means on disk. The chain serializes the change in memory only, never the disk.
  function adaptersUpdate(fn, { paced = false } = {}) {
    if (adLoad.blocked) return Promise.reject(blockedError(adLoad.blocked));
    // 0600 (2.369.165): the records carry sealed tokens AND an account's own
    // client secret (`credential.appSecretEnc`) — owner-only like the key file.
    // r2878 + r2943 (L3): an account added again under a gone or MARKED id — its gone mark cleared and its purge mark ENDED (readded);
    // a re-add DURING its purge only after that purge settles
    // r3021 (2) + (3): never the record being REMOVED now (its fresh mark is the removal's), and the mark ends only once this write LANDED;
    // r3131 (1): only while the record in the list IS the one being removed — a record under that id after it left is a re-add (it waits
    // for the purge, then its gone mark is cleared and its purge mark ended)
    const run = adChain.then(() => fn(ad)).then((r) => { const back = []; for (const a of (ad && ad.adapters) || []) if (a && !(removing.has(a.id) && removingRec.get(a.id) === a) && (goneAccounts.has(a.id) || (pending && pending.ids[a.id]))) back.push(a.id); owe(adaptersFile, { name: 'channels-adapters.write', produce: jsonOf(() => ad), mode: 0o600, act: !paced }); for (const id of back) readded(id); return r; });
    adChain = run.then(() => {}, () => {});
    return paced ? run : run.then((r) => landed(adaptersFile).then(() => r));
  }

  // ── the outbox (design §9, P3): proposals + their state machine, THE SAME
  // SINGLE-OWNER SHAPE (invariant 3). Read once, mutated live inside a
  // serialized door, written by that door only — atomic JSON, because the
  // approval card and the Outbox window render from ONE store and must never
  // disagree (§9.2). Bounded: terminal proposals past OUTBOX_KEEP fall off
  // oldest-first at write time (the audit log keeps the record for ever).
  const outboxFile = path.join(dir, 'outbox.json');
  const obLoad = loadJsonFamily(outboxFile, (v) => v && typeof v === 'object' && v.proposals && typeof v.proposals === 'object', () => ({ v: 1, proposals: {}, seq: 0 }), (v) => { ob = v; if (!Number.isFinite(ob.seq)) ob.seq = 0; obSnap = null; });
  let ob = obLoad.value;
  if (!Number.isFinite(ob.seq)) ob.seq = 0;
  let obChain = Promise.resolve();
  function outboxPrune() {
    const all = Object.values(ob.proposals);
    if (all.length <= OUTBOX_KEEP) return;
    const rank = (p) => (Number.isFinite(OUTBOX_PRUNE_RANK[p.state]) ? OUTBOX_PRUNE_RANK[p.state] : 2);
    const done = all.filter((p) => p && OUTBOX_PRUNABLE.includes(p.state)).sort((a, b) => (rank(a) - rank(b)) || ((a.updatedAt || a.at || 0) - (b.updatedAt || b.at || 0)));
    for (const p of done.slice(0, all.length - OUTBOX_KEEP)) { delete ob.proposals[p.id]; dropOutboxFiles(p.id); }
  }
  // design 005 §2.B (B-fd1f): a pruned proposal takes its attachments' folder with it (src/channel-outbox-files.js layout)
  function dropOutboxFiles(id) {
    if (!/^p-[a-z0-9]+-[a-z0-9]+$/.test(String(id))) return;
    fs.promises.rm(path.join(dir, OWN_FOLDERS.outboxFiles, String(id)), { recursive: true, force: true }).catch(() => { /* the sweep tries again */ });   // B-574d: off the loop
  }
  // channel-store-off-loop (commit 1): the outbox is the send's WRITE-AHEAD (the attempt on disk before the send, the
  // vendor's handle after it) — every update is DURABLE: its promise resolves only once the bytes holding it are on disk
  function outboxUpdate(fn) {
    if (obLoad.blocked) return Promise.reject(blockedError(obLoad.blocked));
    const run = obChain.then(() => fn(ob)).then((r) => { outboxPrune(); obSnap = null; owe(outboxFile, { name: 'channels-outbox.write', produce: jsonOf(() => ob), act: true }); return r; }, (err) => { obSnap = null; throw err; });
    obChain = run.then(() => {}, () => {});
    return run.then((r) => landed(outboxFile).then(() => r));
  }
  // ONE COPY PER WRITE, NOT PER READ (verify r5, 2026-09-27): every reader took a deep copy of the WHOLE outbox to
  // read one record (34 sites in the engine — an approve is ~8 of them), so at the bound with 16 KB texts (16.6 MB on
  // disk) one agent's `--replaces` held the main thread ~836 ms (45 ms per copy; the write itself 58 ms). The copy
  // is made once after a write and shared by every reader until the next write, DEEP-FROZEN so a reader that
  // mutates it throws (strict mode) instead of poisoning the next reader — the live `ob` is written only inside
  // `update(fn)`. A record read through it is the same object twice in a row (test-channel-outbox pins it).
  let obSnap = null;
  const deepFreeze = (v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); } return v; };
  function outboxSnapshot() { if (!obSnap) obSnap = deepFreeze(JSON.parse(JSON.stringify(ob))); return obSnap; }
  /** A new proposal id — a sequence under the owner, so two proposals born
   *  in the same millisecond cannot share one. */
  function outboxNextId() { ob.seq = (Number(ob.seq) || 0) + 1; return `p-${now().toString(36)}-${ob.seq.toString(36)}`; }

  // ── agent groups (design §22.5): groups.json, THE SAME SINGLE-OWNER SHAPE
  // (invariant 3). Read once, mutated LIVE inside a serialized door, written
  // by that door only — atomic JSON; there is no `writeGroups(obj)` for a
  // caller to hand a private copy to. The group LOG is not here: it is an
  // ordinary conversation log (`appendRecords(GROUP_ADAPTER_ID, groupId, …)`),
  // append-only like every channel's, so a group's history gets invariants
  // 1/2/5 for free and a busy group never rewrites this file per message
  // beyond its `lastAt`/`lastText` summary.
  const groupsFile = path.join(dir, 'groups.json');
  const grLoad = loadJsonFamily(groupsFile, (v) => v && typeof v === 'object' && v.groups && typeof v.groups === 'object' && !Array.isArray(v.groups), () => ({ v: 1, groups: {} }), (v) => { gr = v; });
  let gr = grLoad.value;
  let grChain = Promise.resolve();
  // channel-store-off-loop (commit 1): a group verb and a report's marker are acts — DURABLE, the promise means on disk
  // B-0ec4: a closure that changed nothing answers `groups.unchanged` — nothing is written for it; what was owed before it is still waited for
  const GROUPS_UNCHANGED = Symbol('unchanged');
  // B-574d: a verb's body may WAIT (its line in the group's log is written first, off the loop); the next body waits for it. THE LAW OF
  // SUCH A BODY: what it changes in a group it changes after the last wait for THAT group, in one turn, a group at a time — a write of an
  // older change owed meanwhile, and every reader, meets a group as it was before the verb or after it, never between
  // (src/server/groups-engine.js). Three bodies change something before a wait, and none of it is half a verb: a post refreshes its
  // sender's name before its line; the end of a conversation closes one group after another, each after its own line, the ledger row last
  // (the empty ledger may be made first); a clear may make the group's empty list of cleared messages before it waits.
  // row B-f2a0 (主开发 r17366): THE ONE DOOR of every write has a FIRST STEP, given by the engine (groups-engine: the changes of a conversation's id that this file has not followed yet), before
  // the body that is asked for: so no writer, one added tomorrow neither, comes before it. The step says whether it changed anything: then this write is owed, whatever the body answers, or throws. It goes no
  // further than the changes there were when the body was ASKED for (`mark`): one that waits here behind another's line is of before a change that comes meanwhile, and its move stands behind it
  let grFirst = null, grMark = null;
  function groupsUpdate(fn) {
    if (grLoad.blocked) return Promise.reject(blockedError(grLoad.blocked));
    const oweGroups = () => owe(groupsFile, { name: 'channels-groups.write', produce: jsonOf(() => gr), act: true });
    const upTo = grMark ? grMark() : undefined;
    const run = grChain.then(() => { if (grFirst && grFirst(gr, upTo)) oweGroups(); return fn(gr); }).then((r) => { if (r !== GROUPS_UNCHANGED) oweGroups(); return r; });
    grChain = run.then(() => {}, () => {});
    return run.then((r) => landed(groupsFile).then(() => r));
  }
  function groupsSnapshot() { return JSON.parse(JSON.stringify(gr)); }

  // ── lane lark-threads (B3): THE OWNER'S NAMES FOR AUTHORS (the VibeSpace 备注) — `aliases.json`
  //    `{v:1, aliases: {[adapterId]: {[authorId]: {alias, at}}}}`, ONE serialized owner like groups.json, set aside
  //    (never overwritten) when unreadable
  const aliasesFile = path.join(dir, 'aliases.json');
  const alLoad = loadJsonFamily(aliasesFile, (v) => v && typeof v === 'object' && v.aliases && typeof v.aliases === 'object' && !Array.isArray(v.aliases), () => ({ v: 1, aliases: {} }), (v) => { al = v; });
  let al = alLoad.value;
  let alChain = Promise.resolve();
  // channel-store-off-loop (commit 1): the owner's names — an owner's act, DURABLE
  function aliasesUpdate(fn) {
    if (alLoad.blocked) return Promise.reject(blockedError(alLoad.blocked));
    const run = alChain.then(() => fn(al)).then((r) => { owe(aliasesFile, { name: 'channels-aliases.write', produce: jsonOf(() => al), act: true }); return r; });
    alChain = run.then(() => {}, () => {});
    return run.then((r) => landed(aliasesFile).then(() => r));
  }

  // ── the groups' WAKE PACE ledger (r2): who woke whom when — the PURE rules
  // are src/channel-groups.js paceVerdict/paceGrant/paceRefund, the engine
  // owns the calls. Held LIVE, written atomically a moment after a change
  // (a burst of grants is one write) and on close — a restart keeps every
  // floor (the in-memory Map it replaces forgot them all). Small by
  // construction: the engine prunes it to its windows on every change.
  // lane lg-store-writes (B-0248 U3): its bytes go to THE STORE WRITER (owe — PACED, ≥ 0.5 s: a lost last write is one
  // floor a restart forgets — one possibly earlier, billed wake, which spend-guard still gates); a flush asked (close, a
  // suite) lands what is owed through the writer, waited for. A BLOCKED ledger keeps its old road: never overwritten, said
  // a moment after each change. After close() owe() writes at once: a failed write is SAID here, never thrown into the
  // groups engine (as the release's flush did).
  const paceFile = path.join(dir, 'wake-pace.json');
  // a held ledger read again: the file's floors, with every floor this life granted kept over them (memory wins per key)
  const pcLoad = loadJsonFamily(paceFile, (v) => v && typeof v === 'object' && !Array.isArray(v), () => ({ v: 1, pairs: {}, senders: {} }), (v) => { paceSet({ ...v, pairs: unionBy(v.pairs, pc.pairs), senders: unionBy(v.senders, pc.senders) }); });
  let pc = pcLoad.value;
  let paceDirty = false;   // the BLOCKED rung's change not said yet
  let paceTimer = null;
  function paceRefusedSay() { if (paceDirty) { paceDirty = false; warn('[channels] wake-pace.json not written: ' + pcLoad.blocked); } }
  function paceFlush() {
    if (paceTimer) { clearTimeout(paceTimer); paceTimer = null; }
    // a BLOCKED ledger is never overwritten (the floors live in memory; said each time)
    if (pcLoad.blocked) { paceRefusedSay(); return; }
    if (W().pending(paceFile)) { try { writeNow(paceFile); } catch (e) { warn('[channels] wake-pace.json not written:', (e && e.message) || e); } }
  }
  function paceSet(next) {
    pc = next;
    if (pcLoad.blocked) { paceDirty = true; if (closed) paceRefusedSay(); else if (!paceTimer) { paceTimer = setTimeout(paceFlush, 100); if (paceTimer.unref) paceTimer.unref(); } return; }
    try { owe(paceFile, { name: 'channels-wake-pace.write', produce: jsonOf(() => pc) }); } catch (e) { warn('[channels]', (e && e.message) || e); }   // «wake-pace.json not written: …» (writeNow's own words)
  }

  // ── THE DISPATCH LEDGER (lane worker-dispatch verify r1 ②): the same shape as the pace ledger — held LIVE, written
  // atomically a moment after a change and on close, a BLOCKED file never overwritten (said each time). The PURE rules
  // are src/dispatch-model.js replayVerdict; the groups engine owns the calls and prunes it to the model's windows.
  // lane lg-store-writes (B-0248 U3): through THE STORE WRITER as an ACT (rank 0, its durable() asked — urgent, not
  // awaited): the entry a restart mid-wait replays from (`compactAt`) is handed to the writer before the frame and lands
  // after the write in flight and at most one paced write (2K + 1 writes for K acts owed) — a kill in that gap re-compacts
  // once on the retry (spend-guard gates the wake). After close() a failed write is said, never thrown.
  const dispatchFile = path.join(dir, 'dispatch-ledger.json');
  const dlLoad = loadJsonFamily(dispatchFile, (v) => v && typeof v === 'object' && !Array.isArray(v) && v.entries && typeof v.entries === 'object', () => ({ v: 1, entries: {} }), (v) => { dispatchSet({ ...v, entries: { ...(v.entries || {}), ...(dl.entries || {}) } }); });
  let dl = dlLoad.value;
  let dlDirty = false;   // the BLOCKED rung's change not said yet
  let dlTimer = null;
  function dispatchRefusedSay() { if (dlDirty) { dlDirty = false; warn('[channels] dispatch-ledger.json not written: ' + dlLoad.blocked); } }
  function dispatchFlush() {
    if (dlTimer) { clearTimeout(dlTimer); dlTimer = null; }
    if (dlLoad.blocked) { dispatchRefusedSay(); return; }
    if (W().pending(dispatchFile)) { try { writeNow(dispatchFile); } catch (e) { warn('[channels] dispatch-ledger.json not written:', (e && e.message) || e); } }
  }
  function dispatchSet(next) {
    dl = next;
    if (dlLoad.blocked) { dlDirty = true; if (closed) dispatchRefusedSay(); else if (!dlTimer) { dlTimer = setTimeout(dispatchFlush, 100); if (dlTimer.unref) dlTimer.unref(); } return; }
    try { owe(dispatchFile, { name: 'channels-dispatch.write', act: true, produce: jsonOf(() => dl) }); } catch (e) { warn('[channels]', (e && e.message) || e); return; }   // «dispatch-ledger.json not written: …» (writeNow after close; or a stand-in writer's dirty — the real one never throws) — never handed over ⇒ no durable() asked for it
    if (!closed) W().durable(dispatchFile).catch(() => { });   // urgent (a failure is the writer's said line)
  }

  /** The audit log's LIVE tail (today's file, then the lines not on disk yet), newest last, bounded. A
   *  reader for THIS instance's own record — it never leaves the instance. */
  function auditTail({ limit = 200 } = {}) {
    let text = '';
    try { text = fs.readFileSync(auditFile, 'utf-8'); } catch { /* no file yet */ }
    const sent = auditQ.slice(0, auditSent).map((x) => x.text).join('');   // the append in flight may stand in the file already
    const out = [];
    for (const line of [...text.split('\n'), ...auditQ.slice(sent && text.endsWith(sent) ? auditSent : 0).map((x) => x.text)]) { if (!line) continue; try { out.push(JSON.parse(line)); } catch {} }
    return out.slice(-Math.max(1, limit));
  }

  // ── THE POLL STAMPS' DOOR (design 011 lane 2): `set` is the ONE writer, `lane(row)` the ONE merged read (the engine's
  // `laneOf`; channel-caps is handed that view) — the row's lane with the side map's stamps over it, the newer instant
  // winning per key where a row still carries its own (as at its heal) ──
  function stampsGet(key) { return stampMap.get(String(key)) || NO_STAMPS; }
  function stampsLane(en) {
    const out = { ...(en && en.lane && typeof en.lane === 'object' ? en.lane : {}) };
    const st = en && en.key != null ? stampMap.get(String(en.key)) : null;
    if (st) for (const f of STAMP_KEYS) if (st[f] && !(Number(out[f]) >= st[f])) out[f] = st[f];
    return out;
  }
  /** `patch` = some of the three keys; an instant ≤ 0 / null removes that stamp. */
  function stampsSet(key, patch) {
    const k = String(key);
    if (goneAccounts.has(k.slice(0, k.indexOf('/')))) return;   // 主开发 r17097: a purged account's late stamp makes nothing (its name would ride the next line of the journal), as every other writer of it
    let st = stampMap.get(k);
    for (const f of STAMP_KEYS) {
      if (!patch || !hasOwn(patch, f)) continue;
      const v = Number(patch[f]) || 0;
      if (v > 0) { if (!st) stampMap.set(k, st = {}); st[f] = v; } else if (st) delete st[f];
    }
    if (st && !Object.keys(st).length) stampMap.delete(k);
    stampsDirty = true; stampSeq++; stampsSince.add(k);
    if (closed) { stampsFlush(); return; }
    noteLines(k);   // B-360d: QUIET IS FREE — the side file is written only past the journal's bound (or on a failed line), asked where a line lands
  }
  /** THE JOURNAL: the key's whole triple after a change (null = none), one line; a list of keys is the lines of ONE append (the load's heal). A BLOCKED family
   *  is never written.
   *  BESIDE THE LOOP SINCE row B-e5ba (主开发 r18781; until then a named exception of channel-store-off-loop commit 1, for «a stamp a kill took read as never
   *  polled»): every pass of a linked account wrote its lines on the hub's own thread, and a drive that did not answer held every page there with nobody
   *  pressing anything. The lines go through the store writer now, all that wait in one append of its thread, a key once, with its newest triple. WHAT A KILL TAKES IN BETWEEN IS POLLED ONCE MORE,
   *  one question to a mail or chat service. An orderly stop lands them (stampsFlush, close; the writer's own exit).
   *  ONE QUEUE FOR THE LINES AND FOR THE FOLD (Cure r1 C2 — THE JOURNAL STAYS BOUNDED): a side file that landed owes the journal's next job, a WHOLE one: one
   *  line for each key set after the side file's bytes were made, its newest triple as it stands when the job is made (those that a next side file, still
   *  being written, has taken too). The writer has one job of a file at a time, so no stamp falls between the two: what is set while the fold is out is a
   *  line of the job behind it. */
  function stampLine(k) { const st = stampMap.get(k); return `${JSON.stringify([k, ...STAMP_KEYS.map((f) => (st && st[f]) || null)])}\n`; }   // (functions: a load notes what it healed before this line is reached)
  function waits(k) { if (!journalPend.has(k)) { journalPend.add(k); journalPendLen += Buffer.byteLength(stampLine(k)); } }
  function noteLines(keys) {
    if (closed || psLoad.blocked || ixLoad.blocked) return;
    for (const k of Array.isArray(keys) ? keys : [keys]) waits(k);
    askJournal();
  }
  /** `ownOnly` (B-f276 1c): the stamps read missing with no journal at the start — a journal that APPEARED (a mount that came late) is kept as it is, never
   *  appended to and never written over. A line is not synced by itself (it never was): landed = its write returned. `answered`: the side file beside it has just
   *  landed: a fold asked then waits for no backoff that the lines before it ran into, so «Try again» on a removal is answered as soon as the storage takes it */
  function askJournal(answered = false) {
    W().dirty(stampsLog, { name: 'channels-stamps-journal.write', produce: produceJournal, onWritten: journalWritten, debounceMs: stampsDebounceMs !== undefined ? stampsDebounceMs : JOURNAL_DEBOUNCE_MS, mode: 0o600, allowEmpty: true, flushed: false, memory: true, ownOnly: !!psLoad.readMissing && !journalRead, answered });
  }
  function produceJournal() {
    if (psLoad.blocked || (ixLoad.blocked && !foldOwed)) return null;
    if (foldOwed) {   // (still owed where its job was lost with the writer's thread: made again)
      journalWas = true;
      const keys = ixLoad.blocked ? [] : [...new Set([...foldOwed.keys, ...stampsSince])], text = keys.map(stampLine).join('');   // the index held meanwhile: the side file has landed all the same and the lines before it go (r17080), and no new line is written
      journalPend = new Set(); journalPendLen = 0;   // each of them is a key set since: its line stands in the text, as new as it is now; one set before went into the side file
      journalOut = { fold: foldOwed, keys, n: keys.length, bytes: Buffer.byteLength(text) };
      return text;
    }
    if (!journalPend.size) return null;
    const keys = [...journalPend], text = (journalTorn ? '\n' : '') + keys.map(stampLine).join(''); journalPend = new Set(); journalPendLen = 0;
    journalOut = { fold: null, keys, n: keys.length, bytes: Buffer.byteLength(text) }; journalWas = true;   // from the hand-over on, for an answer that never comes: its bytes may stand there
    return { append: text };
  }
  function journalWritten(ok, err) {
    const out = journalOut; journalOut = null;
    const again = () => { for (const k of out.keys) waits(k); if (!closed && (foldOwed || journalPend.size)) askJournal(!!foldOwed); };   // what did not land waits as it did; a fold that is owed has had no try yet
    if (!ok && err && err.code === 'EEXIST' && (psLoad.missing || psLoad.readMissing)) { tookAppeared(psLoad, err.familyHeld ? null : 'poll-stamps.log'); return; }   // B-f276 1c follow (r1588 (2)): the life-long flag — the journal APPEARED: the stamps held at once (loaded at the next start)
    if (!ok && err && err.code === 'EDROPPED' && (!err.posted || (out && out.fold))) { if (out) { if (out.fold) askJournal(); else again(); } return; }   // never handed to the thread: they wait as they did; a fold lost with its thread is made again, whole
    if (!out) return;
    if (ok) {
      journalWas = true; journalTorn = false;
      if (out.fold) {   // every line before the side file's bytes is off the disk
        journalStats.folds++; stampsJournalLen = out.bytes;   // B-360d: the kept keys' lines count toward the compaction's bound
        if (foldOwed === out.fold) foldOwed = null;
        foldLanded(out.fold.after);
      } else { journalStats.lines += out.n; journalStats.bytes += out.bytes; stampsJournalLen += out.bytes; }
    } else {
      if (out.fold) {
        if (foldOwed === out.fold) { foldOwed = null; again(); }   // the old journal stands: what its fold took over goes behind it as lines, so a kill before the next compaction brings back no older instant
        warn(`[channels] poll-stamps.log not folded (${(err && (err.code || err.message)) || err}) — replayed over the side file at the next start`); foldRefused();
      } else {
        journalTorn = true;   // what stands of it is not known: the next line starts on its own
        stampsCompactNow = true;   // B-360d: a line that could not be written asks the compaction at once (the side file carries the change)
        again();   // …and waits for the writer's next try beside it
        if (now() - journalSaidAt >= 60e3) { journalSaidAt = now(); warn(`[channels] poll-stamps.log not written (${(err && (err.code || err.message)) || err}) — the stamp is kept in memory and in the side file's next write`); }   // at most once a minute
      }
    }
    stampsCompactIfDue();
  }
  /** THE FOLD IS OWED: a side file landed, made after the purges' ask `after`. Where no journal ever stood there is nothing to cut */
  function oweFold(after) {
    if (journalWas || journalPend.size || journalOut || foldOwed) { foldOwed = { after, keys: new Set(stampsSince) }; askJournal(true); return; }
    if (!psLoad.readMissing) { foldLanded(after); return; }
    fs.promises.stat(stampsLog).then(() => { warn('[channels] poll-stamps.log not folded: this life never read it — it is left as it is'); foldRefused(); }, (e) => { if (e && e.code === 'ENOENT') foldLanded(after); else { warn(`[channels] poll-stamps.log not folded (${(e && e.code) || 'error'})`); foldRefused(); } });   // B-f276 1c (its read r1 S3): a journal this life never read
  }
  /** 主开发 r17097: A PURGE's ASK IS MET BY BOTH FILES. Its names stand in the journal's lines too: where those could not be cut away the purge answers false, the account's note stays with its Try again,
   *  and a later stamp asks the compaction anew (stampsCompactIfDue) */
  function foldLanded(after) {
    foldRefusedAt = null;
    stampsLandedAfter = Math.max(stampsLandedAfter, after);
    stampsMarkLanded();   // r4666 (2): the mark's poll-times notes this landing covers end — ONLY here
  }
  function foldRefused() { foldRefusedAt = now(); stampsDirty = true; stampsCompactNow = true; }
  // ── B-360d THE COMPACTION (the coordinator's r1319 / r4414): the side file is written when the journal passes its bound, never
  // on a clock — a quiet hour appends its few lines and writes nothing else. `max` bounds what a start replays. ──
  function stampsBoundBytes() { return stampsSideBytes < 0 ? 0 : Math.min(stampsBound.max, Math.max(stampsBound.min, Math.floor(stampsSideBytes / 2))); }
  const FOLD_AGAIN_MS = 60e3;   // 主开发 r17097: after a cut the storage refused, a stamp asks the compaction again once a minute at most (a storage may refuse for hours); a purge's own ask never waits for it
  let foldRefusedAt = null;
  function stampsCompactIfDue() {
    if (closed || !stampsDirty || stampsCompactOwed || psLoad.blocked || ixLoad.blocked) return;
    if (foldRefusedAt !== null && stampsPurgeAsks <= stampsMadeAfter && Math.abs(now() - foldRefusedAt) < FOLD_AGAIN_MS) return;   // (a purge asked while the refused landing was on its way: its ask is made now)
    if (stampsCompactNow || (!foldOwed && stampsJournalLen > 0 && stampsJournalLen >= stampsBoundBytes())) oweStamps();   // (while a fold is owed the journal's length is the one it is about to cut: judged again at its landing) A line in the journal (or a failed one) is what a compaction carries
  }
  const lineOfStamp = (k, st) => `${JSON.stringify(k)}:${JSON.stringify(STAMP_KEYS.map((f) => st[f] || null))}`;
  /** one key's side-file line, or null: a key whose row left the index leaves with this write (the sliced and the whole road) */
  function sideLineOf(conv, k, st) {
    if (!hasOwn(conv, k)) { stampMap.delete(k); return null; }
    return lineOfStamp(k, st);
  }
  const sideTextOf = (lines) => `{"v":1,"fields":${JSON.stringify(STAMP_KEYS)},"stamps":{${lines.length ? `\n${lines.join(',\n')}\n` : ''}}}\n`;
  /** the moment the compaction's bytes are MADE (its first slice, or the one synchronous turn): every key set after it is kept
   *  by the fold (stampsSince — cure r1 C2's rule) */
  const handed = (text) => { stampsHanded = true; return text; };   // r4676: the bytes go to the writer now — owed an answer
  function stampsMadeNow() { stampsDirty = false; stampsMadeSeq = stampSeq; if (foldOwed) for (const k of stampsSince) foldOwed.keys.add(k); stampsSince.clear();   // (a fold still owed keeps them: these bytes are on no disk yet)
    stampsCompactNow = false; stampsMadeAfter = stampsPurgeAsks; }
  const stampsPaceOpt = () => (stampsDebounceMs !== undefined ? { debounceMs: stampsDebounceMs } : {});   // a suite may state its own debounce (the hub: the writer's)
  const stampsAsk = () => ({ name: 'channels-stamps.write', produce: produceStamps, ...stampsPaceOpt(), ...firstWrite(stampsFile, stampsWritten) });   // B-f276 1b: a missing side file's first write is the exclusive create, on every road
  /** B-360d (the coordinator's MUST of r1556, kept at the move): A PURGE's «done» waits for a compaction MADE AFTER it to land — the
   *  side file rewritten without the account's names, the journal folded down to the keys set since (none of the account's). It is
   *  the writer's own durable(): the store's NEXT write after this ask, urgent (its pace set aside), the process kept up until it
   *  lands; a compaction being made before the purge is begun again (its bytes may hold the names). → Promise<boolean> */
  function stampsAskPurge() {   // the ask alone (r4666 (2): the start's road for the mark's names asks it without waiting) → its number
    stampsBuild = null;
    const ask = ++stampsPurgeAsks;
    stampSeq++; stampsDirty = true; stampsCompactNow = true; stampsCompactOwed = true;
    owe(stampsFile, { name: 'channels-stamps.write', produce: produceStamps, onWritten: stampsWritten, ...stampsPaceOpt() });
    return ask;
  }
  function stampsOwePurge() {
    const ask = stampsAskPurge();
    // r4642 (2): the writer's answer alone is not the door — a family held between this ask and its turn writes nothing (produce
    // answers null, «equal to the disk») and a write lost with its thread is settled the same way: true only when bytes MADE after
    // this ask LANDED. BOTH gates are needed: a synchronous make during an older write's flight can carry a newer count to that older
    // landing — only the writer's version gate (a write produced after this ask) keeps it from answering early
    // …and the journal's names go with its fold (r17097), which is the writer's next job of that file (row B-e5ba)
    return W().durable(stampsFile).then((ok) => (ok === false ? false : foldOwed ? W().durable(stampsLog) : true)).then((ok) => ok !== false && stampsLandedAfter >= ask, () => false);
  }
  /** the whole side file in ONE turn — a synchronous flush only (close, the exit, a suite's flush) */
  function wholeStamps() {
    const conv = ix.conversations, lines = [];
    for (const [k, st] of stampMap) { const ln = sideLineOf(conv, k, st); if (ln) lines.push(ln); }
    stampsMadeNow();
    const text = sideTextOf(lines); stampsMadeBytes = text.length;
    return text;
  }
  /** one slice of the compaction: at most `stampsSlice` keys, then the next turn; the last hands the bytes to the writer */
  function stampsBuildSlice() {
    const b = stampsBuild;
    if (!b || closed || b !== stampsBuild) return;
    const conv = ix.conversations, end = Math.min(b.keys.length, b.i + stampsSlice);
    for (; b.i < end; b.i++) {
      const k = b.keys[b.i], st = stampMap.get(k);
      if (!st) continue;   // removed since the compaction began (its removal is a journal line, kept by the fold)
      const ln = sideLineOf(conv, k, st); if (ln) b.lines.push(ln);
    }
    stampStats.slices++;
    if (b.i < b.keys.length) { const im = setImmediate(() => { if (stampsBuild === b) stampsBuildSlice(); }); if (im && im.unref) im.unref(); return; }
    b.ready = sideTextOf(b.lines); b.lines = null; stampsMadeBytes = b.ready.length;
    // the bytes are ready: a compaction made over LATER turns asks the writer to take them (its LATER answer is still owed);
    // one made inside its own produce returns them there — it never asks again (round wv1mi5o6j's MUST: A WRITE NEVER SCHEDULES
    // THE NEXT WRITE — a one-slice compaction that re-dirtied itself from its own produce sent the side file out at the writer's pace)
    if (!b.inProduce) W().dirty(stampsFile, stampsAsk());
  }
  /** the side file's bytes when the writer's turn comes: a compaction not begun BEGINS (its first slice now) and answers LATER —
   *  the writer waits for the store to ask again when its bytes are ready (the index's road, B-dfa4 cut 3); a synchronous flush
   *  makes them in this turn. null = nothing to write. A BLOCKED family or index is never written (said each time). */
  function produceStamps(o) {
    if (psLoad.blocked || ixLoad.blocked) { stampsBuild = null; stampsCompactOwed = false; warn('[channels] poll-stamps.json not written: ' + (psLoad.blocked || ixLoad.blocked)); return null; }
    if (o && o.sync) {   // close, the exit, a suite's flush: the whole file in this turn (a compaction being made is begun again whole)
      if (stampsBuild) { stampsBuild = null; stampsDirty = true; }
      if (!stampsDirty && !(stampsCompactOwed && stampsHanded)) { stampsCompactOwed = false; return null; }   // r4892: the same guard — a thread lost in flight, then a close or the exit before the re-make
      return handed(wholeStamps());
    }
    if (stampsBuild && stampsBuild.ready != null) { const text = stampsBuild.ready; stampsBuild = null; return handed(text); }
    if (stampsBuild) return LATER;   // still being made, a slice a turn
    // r4676 (r4666: the compaction STAYS owed): bytes HANDED that never got their answer — the writer's thread lost in flight (the
    // requeue marks the file dirty again; the handed bytes' answer never comes) — are made again, never answered «equal to the disk»
    if (!stampsDirty && !(stampsCompactOwed && stampsHanded)) { stampsCompactOwed = false; return null; }
    if (!stampsCompactOwed) return null;   // the writer asking on its own (a stray dirty): the side file is written ONLY when its compaction is owed (the bound, a failed line)
    stampsMadeNow();
    stampsBuild = { keys: [...stampMap.keys()], i: 0, lines: [], ready: null, inProduce: true };
    stampsBuildSlice();
    if (stampsBuild) stampsBuild.inProduce = false;
    if (stampsBuild && stampsBuild.ready != null) { const text = stampsBuild.ready; stampsBuild = null; return handed(text); }   // a small map: one slice was the whole
    return LATER;
  }
  function stampsWritten(ok) {
    stampsHanded = false;   // r4676: the handed bytes have their answer
    if (!ok) { stampsDirty = true; stampsCompactOwed = true; return; }   // owed: the writer keeps it and retries (its failure said there) — the compaction stays OWED
    stampsCompactOwed = false;
    stampStats.writes++; stampStats.compactions++;
    stampsSideBytes = stampsMadeBytes;
    oweFold(stampsMadeAfter);   // cure r1 (C2): every line before the bytes is in the file just renamed; the keys set since are kept, one line each — with the journal's next job
    stampsCompactIfDue();   // a journal that grew past the bound during the write's flight (rare) is compacted again — by the store, never by the writer's own produce
  }
  /** the compaction handed to the WRITER (paced by its rules) — once until it lands */
  function oweStamps() {
    if (!stampsDirty || stampsCompactOwed) return;
    stampsCompactOwed = true;
    owe(stampsFile, { name: 'channels-stamps.write', produce: produceStamps, onWritten: stampsWritten, ...stampsPaceOpt() });   // owe(): a missing stamps file's first write is the exclusive create
  }
  /** …and of the journal behind it: its fold, or the lines that still wait (row B-e5ba) */
  function journalFlush() { if ((foldOwed || journalPend.size) && W().pending(stampsLog)) { try { writeNow(stampsLog); } catch (e) { warn(`[channels] poll-stamps.log not written at the stop (${(e && e.code) || (e && e.message) || e})`); } } }
  /** THE SYNCHRONOUS WRITE of the side file (close, a suite): through the writer, waited for. → whether it was written;
   *  never throws (a failure is said, kept in memory and retried) */
  function stampsFlush() {
    if (!stampsDirty && !W().pending(stampsFile)) { journalFlush(); return false; }
    if (psLoad.blocked || ixLoad.blocked) { warn('[channels] poll-stamps.json not written: ' + (psLoad.blocked || ixLoad.blocked)); return false; }
    moved.add(stampsFile);
    W().dirty(stampsFile, { name: 'channels-stamps.write', produce: produceStamps, ...stampsPaceOpt(), ...firstWrite(stampsFile, stampsWritten) });   // B-f276 1b: a missing side file's first write is the exclusive create
    try { const did = writeNow(stampsFile); journalFlush(); return did; }
    catch (e) { journalFlush(); warn(`[channels] poll-stamps.json not written (${(e && e.code) || (e && e.message) || e}) — kept in memory, retried`); return false; }   // the writer keeps it owed and retries
  }

  // row B-f37d A1 (主开发 r6728, line 6): AN INDEX READ MISSING WHERE NONE EVER STOOD lands EMPTY at the open, by the writer's exclusive
  // create — `missing` clears with it, so the first birth is JOURNALED (the road on which a 5× build lost every row: an index read missing
  // journals nothing until its first whole write lands). ONLY where NEITHER a journal NOR a message log stands: an index that once stood
  // and is missing (a lost file, a data folder not mounted yet) is never replaced by an empty one here — that start is the release's (the
  // census's H3, its own later unit).
  const logsStand = () => { try { return fs.readdirSync(msgsDir).length > 0; } catch { return true; } };   // unknown ⇒ stood: never landed over
  function firstWriteIfNew() {   // r12339: at the open, or at the stepped read's landing (a READING index is blocked: nothing here)
    if (ixLoad.missing && !ixLoad.blocked && !actsAtStart && !logsStand()) {
      dirty = true;
      try { flush(); } catch (e) { warn(`[channels] index.json (a first, empty one) was not written at the open (${(e && e.code) || (e && e.message) || e}) — the first births wait for its first whole write, as before`); }
    }
  }
  firstWriteIfNew();
  interval = setInterval(() => {   // every tick sweeps (B-f32b); a dirty index is the writer's (its pace, its retries)
    try { sweep(); } catch (e) { warn('[channels] index sweep failed:', (e && e.message) || e); }
    if (dirty) markDirty();
  }, FLUSH_INTERVAL_MS);
  if (interval.unref) interval.unref();

  // B-f276 A2 (主开发 r487): THE ONE PAUSE — every reader of this store's families asks HERE, never a rule of its own (the channels
  // engine, the groups engine). `heldOf(names)` = the families among `names` that are HELD (their read failed) or BLOCKED (torn
  // bytes that could not be set aside): a reader of any of them PAUSES. `whenRead(names, fn)` = fn() ONCE when none of them is held
  // any more (at once when none is): a small family's read again takes its bytes in place BEFORE fn runs — no adoption under a
  // running reader. The index and the poll stamps stay held for the life (loaded at the next start): their readers start then.
  const FAMILIES = { 'index.json': () => ixLoad, 'poll-stamps.json': () => psLoad, 'adapters.json': () => adLoad, 'outbox.json': () => obLoad, 'groups.json': () => grLoad, 'aliases.json': () => alLoad, 'wake-pace.json': () => pcLoad, 'dispatch-ledger.json': () => dlLoad };
  function heldOf(names) { return (Array.isArray(names) ? names : Object.keys(FAMILIES)).filter((n) => { const f = FAMILIES[n] && FAMILIES[n](); return !!(f && f.blocked) || (n === 'index.json' && holding()); }); }   // r12642: the landing's hold keeps the engine paused to the loaded word
  const readWaiters = [];
  // r12738 t4: a reader of the index waits through the landing's hold too — a held word said inside the pass (turn A) never runs the
  // read waiters (the engine's start) there; they run at turn B's loaded word. r12774 F3: a STOP between the two turns (the hub stopping)
  // says no loaded word — these waiters never run (the store and its engine stop with it), while the landing's waiters (`landing()`) are
  // answered with the read's facts
  const waitsLanding = (names) => !!landingHold && (!Array.isArray(names) || names.includes('index.json'));
  function whenRead(names, fn) {
    if (typeof fn !== 'function') return;
    if (!heldOf(names).length && !waitsLanding(names)) { fn(); return; }
    readWaiters.push({ names, fn });
  }
  heldHooks.push(() => {
    for (let i = 0; i < readWaiters.length;) {
      const w = readWaiters[i];
      if (heldOf(w.names).length || waitsLanding(w.names)) { i++; continue; }
      readWaiters.splice(i, 1);
      try { w.fn(); } catch (e) { warn(`[channels] a reader's start after its families read threw: ${(e && e.message) || e}`); }
    }
  });

  function close() {
    askActs();   // row B-f37d A1 (f): the journal's owed lines asked of the writer BEFORE the store closes (askActs answers nothing after) — written first below
    closed = true;
    // 主开发 r12123 F2: a per-account keys build in flight is CLEARED at the close and its waiters woken at once — never «warming» for
    // good over a ready already resolved (a waiter looping on keysReady looped in microtasks: the loop held for good). After the
    // close keysKept answers null and keysStats().warming false: a waiter reads «not kept» at once, whatever order its owner stops in
    if (acctWarm) { const job = acctWarm; acctWarm = null; job.resolve(); }
    heldStopped = true;
    if (readingWatch) { clearInterval(readingWatch); readingWatch = null; }   // r12632 s1: the reading's watch ends with the store
    for (const h of holds.values()) { try { h.fam.H.stop(); } catch { } }
    for (const H of peopleHolds.values()) { try { H.stop(); } catch { } }   // r3188: the people memos' holds
    if (interval) { clearInterval(interval); interval = null; }
    // row B-f37d A1 (f) (主开发 r6728): THE STOP WITHOUT ONE TURN — the journal FIRST (its owed lines land: index + journal is the map, the
    // release's own replay reads them), then the index ONLY when the journal cannot carry what memory holds (a whole write owed: a burst, a
    // whole-map act; or lines that did not land), through the incremental road — the dirty chunks over the kept layout, or with none yet the
    // rows serialized 256 at a time into their own Buffers (buildLayout) — never flush({full:true}), never one string. THE LAW MOVED (L5): after
    // a clean stop index.json alone no longer equals the map; index plus journal does (test-index-journal, by the frozen release reader).
    if (!ixLoad.blocked && W().pending(actsFile)) { try { writeNow(actsFile); } catch (e) { warn(`[channels] index-acts.ndjson not written at close: ${(e && e.message) || e} — its lines ride the index`); } }
    flush({ stop: true });
    stampsFlush();
    // channel-store-off-loop (commit 1): every file this store handed to the writer, through it now (a suite that reads
    // the file after close reads its last bytes)
    for (const f of moved) { if (f === stampsFile) continue; try { writeNow(f); } catch (e) { if (f === auditFile) auditLeft(String((e && (e.code || e.name)) || 'error')); warn(`[channels] ${f} not written at close: ${(e && e.message) || e}`); } }
    paceFlush();
    dispatchFlush();
    lruFlush();
  }

  /** design 012 (Slack S1, `caps.retention: 'purge-on-remove'`): ONE account's LOCAL COPY goes — its message logs and
   *  side logs (msgs/<id>/), its fetched files (attachments/<id>/) and every cache this store keeps for it. Called by
   *  the engine AFTER the account's index rows and record left (nothing reads the account any more). → {logs, files}. */
  // 主开发 r2878 → r2943 (round wv0o00cct, THE NEW SHAPE): THE PURGES NOT FINISHED — data/channels/purge-pending.json ({ v, ids: { <id>:
  // { at, left, codes } } }). It only REMEMBERS (L1): written before the record leaves (purgeBegin) and by each purge (what COULD NOT BE
  // REMOVED, by kind), read by the panel's line (pendingList) so the person is shown what is left and can press «Try again» (the remove
  // road's purgeAgain). NOTHING removes an account's data at a start or on a timer — but for
  // the ONE named exception (r4666 (2)): the poll times an entry notes owed («stamps») leave at a start, by its names only. A small FAMILY under the store-read law (L4): «not
  // there» = nothing pending; any other failed read, or bytes that do not parse, HOLD it — nothing is written over it, said once (the
  // held-file notice), read again by its hold and then taken in place
  const pendingFile = path.join(dir, 'purge-pending.json');
  const pdLoad = loadJsonFamily(pendingFile, (v) => v && typeof v === 'object' && v.ids && typeof v.ids === 'object' && !Array.isArray(v.ids), () => ({ v: 1, ids: {} }), (v) => { pending = v; });
  let pending = pdLoad.value;
  // L6: an id in the mark is an ACCOUNT's (a kind, or a kind and its minted suffix) — never a name of the folder's own (a hand edit
  // naming «msgs» would be every account's message logs) nor a file's: a bad one is skipped, said once, dropped from the mark
  const OWN_NAMES = new Set(Object.values(OWN_FOLDERS));   // r3021 (1): every folder of the store's own, the staged outbox files' too
  // r3131 (3): no «_» either — src/server/channel-api.js makes <root>/<credential with every unsafe character made «_»>/ (a mount's
  // mount_<id>, an account kind:hex's kind_hex): a name of that shape is an API log's folder, and no minted account id holds «_»
  const accountIdOk = (id) => typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9@:+-]{0,79}$/.test(id) && !OWN_NAMES.has(id);
  const badSaid = new Set();
  /** r4666 (2): THE MARK's POLL TIMES — a purge whose stamps answer is not «landed» notes «stamps» on the account's entry (beside the
   *  folders left, its row on the panel with Try again); ONLY the landing of a compaction made after that purge's ask ends the note
   *  (the entry ends when nothing is left). A held mark notes nothing (L4: never written over). */
  function stampsMarkOwed(id, ask, name) {
    if (pdLoad.blocked || !accountIdOk(id) || stampsLandedAfter >= ask) return;
    stampsMarked.set(id, Math.max(stampsMarked.get(id) || 0, ask));
    const was = pending.ids[id] || null;
    if (was && !Array.isArray(was.left)) return;   // its purge still running (its entry «not known» until the purge's own mark write, which reads stampsMarked)
    if (was && was.left.includes('stamps')) return;
    const nm = markName(was && was.name) || name;
    pending.ids[id] = { at: (was && was.at) || now(), left: [...(was ? was.left : []), 'stamps'], codes: { ...((was && was.codes) || {}), stamps: 'owed' }, ...(nm ? { name: nm } : {}) };
    pendingWrite().catch((x) => warn(`[channels] purge-pending.json not written (${(x && x.code) || (x && x.message) || x}) — ${id}'s poll times are noted owed in memory only`));
  }
  function stampsMarkLanded() {   // (its count alone, no version gate: a synchronous make runs only at close or the exit, after which the store is gone)
    if (!stampsMarked.size) return;
    let changed = false;
    for (const [id, ask] of [...stampsMarked]) {
      if (ask > stampsLandedAfter) continue;
      stampsMarked.delete(id);
      const e = pending.ids[id];
      if (pdLoad.blocked || !e || !Array.isArray(e.left) || !e.left.includes('stamps')) continue;
      const left = e.left.filter((k) => k !== 'stamps'), codes = { ...(e.codes || {}) };
      delete codes.stamps;
      if (left.length) pending.ids[id] = { ...e, left, codes }; else delete pending.ids[id];
      changed = true;
      warn(`[channels] ${id}: the removed account's poll times left the disk (a compaction made after its purge landed)${left.length ? '' : ' — nothing of it is noted any more'}`);
    }
    if (changed) pendingWrite().catch((x) => warn(`[channels] purge-pending.json not written (${(x && x.code) || (x && x.message) || x}) — the ended poll-times notes are ended in memory`));
  }
  // r4666 (2) LAW (a): AT A START the only poll times that leave are the names an entry notes owed for a purge the person asked for —
  // never a key because its row or its account is missing or unread. A held mark notes nothing (its hold says so); a held stamps
  // family or index drops nothing and is said; each noted account's keys leave memory and the compaction is asked at once
  // r12339: a READING index is not «held» here — the erasure runs at its landing (eraseOwedStamps), never said «held» at every start
  function eraseOwedStamps() {
    const noted = Object.entries(pending.ids || {}).filter(([id, e]) => accountIdOk(id) && e && Array.isArray(e.left) && e.left.includes('stamps')).map(([id]) => id);
    // L2 + L3 (r4699): only while the accounts' records are READ, and never an id a record carries — an account added again under
    // the id since its purge keeps its new stamps (L3 ends that entry when it is listed)
    const recordsReadNow = !adLoad.held && !adLoad.blocked;
    const hasRecord = (id) => ((ad && ad.adapters) || []).some((a) => a && a.id === id);
    const owed = noted.filter((id) => !hasRecord(id));   // read only past the ONE guard below (the records read)
    if (noted.length && !recordsReadNow) warn(`[channels] ${noted.length} removed account(s) owe their poll times' erasure, but the accounts' records are not read — no poll time leaves at this start (an id may be a live account's)`);
    else if (owed.length && (psLoad.blocked || ixLoad.blocked)) warn(`[channels] ${owed.length} removed account(s) owe their poll times' erasure, but ${psLoad.blocked ? 'poll-stamps.json' : 'index.json'} is held — no poll time leaves at this start; they leave at the next start that reads it, or by a person's Try again once it reads`);
    else if (owed.length) {
      const pres = owed.map((id) => `${id}/`);
      let n = 0;
      for (const k of [...stampMap.keys()]) if (pres.some((p) => k.startsWith(p))) { stampMap.delete(k); n++; }
      const ask = stampsAskPurge();
      for (const id of owed) stampsMarked.set(id, ask);
      warn(`[channels] ${owed.length} removed account(s) noted owing their poll times: ${n} left memory at this start, the compaction asked now`);
    }
  }
  if (!ixLoad.reading) eraseOwedStamps();
  // L2: the accounts' records READ — not held, not blocked (a file that appeared since is HELD for the length of its read: tookAppeared);
  // a held read's empty stand-in is never «no record»
  const recordsRead = () => !adLoad.held && !adLoad.blocked;
  const recordOf = (id) => ((ad && ad.adapters) || []).some((a) => a && a.id === id);
  // r3131 (2): the accounts' file holds no change still owed or failed (the writer's own answer, asked in this turn)
  const adaptersOnDisk = () => { try { const w = W(); if (typeof w.pending === 'function' && w.pending(adaptersFile)) return false; return !(typeof w.whyNotDurable === 'function' && w.whyNotDurable(adaptersFile)); } catch { return false; } };
  const removing = new Set();   // the ids between their mark and their purge's end (the remove road): never listed, never ended
  const removingRec = new Map();   // r3131 (1): id → the record purgeBegin met in the list (the one being removed; null = none)
  const notRemoving = (id) => { removing.delete(id); removingRec.delete(id); };
  function pendingWrite() {
    if (pdLoad.blocked) return Promise.reject(blockedError(pdLoad.blocked));   // L4: HELD — nothing is written over a mark that could not be read
    owe(pendingFile, { name: 'channels-purge-pending.write', produce: () => JSON.stringify(pending, null, 1), mode: 0o600, act: true });
    return landed(pendingFile);
  }
  /** before the record leaves (the remove road): the account in the mark → true; false = NOT marked (a bad id, the mark held, its write
   *  failed) — the remove road tells the person when something is left */
  // r3033: the mark keeps the removed account's NAME as a person knows it — its service and the label they gave it, never its login —
  // so the panel's line names it (the record is gone by then); it goes with the entry
  const markName = (who) => (who && typeof who === 'object' && (who.service || who.label) ? { service: String(who.service || '').slice(0, 80), label: String(who.label || '').slice(0, 80) } : null);
  async function purgeBegin(adapterId, who = null) {
    if (!accountIdOk(adapterId)) return false;
    removing.add(adapterId); removingRec.set(adapterId, ((ad && ad.adapters) || []).find((a) => a && a.id === adapterId) || null);
    if (pdLoad.blocked) return false;
    const name = markName(who);
    pending.ids[adapterId] = { at: now(), left: null, ...(name ? { name } : {}) };
    try { await pendingWrite(); return true; } catch (e) { warn(`[channels] ${adapterId}: the purge's mark was not written (${(e && e.code) || (e && e.message) || e})`); return false; }
  }
  /** the remove road's record write failed after purgeBegin: the id leaves `removing` (its mark, if written, is listed as not known) */
  function purgeNotBegun(adapterId) { notRemoving(adapterId); }
  /** THE PERSON's VIEW of the mark (the panel's line, L1): each removed account whose local copy is not all removed — its id, when, what
   *  is left by kind (null = not known: a removal cut in its middle). Never a bad id (L6: dropped, said once); never an id a record
   *  carries (L3: its mark ended, said once) — decided only while the accounts' records are read (L2) */
  function pendingList() {
    const out = [];
    let dropped = false;
    for (const [id, e] of Object.entries(pending.ids)) {
      if (!accountIdOk(id)) {
        if (!badSaid.has(id)) { badSaid.add(id); warn(`[channels] purge-pending.json names ${JSON.stringify(id).slice(0, 80)}, which is no account's id — skipped and dropped from the mark (nothing was removed for it)`); }
        if (!pdLoad.blocked) { delete pending.ids[id]; dropped = true; }
        continue;
      }
      if (removing.has(id) || purging.has(id)) continue;
      if (!recordsRead()) continue;   // r3021 (6): the accounts' records not read — the id is left off until they read (it may be a live account's)
      if (recordOf(id)) { if (!ending.has(id) && adaptersOnDisk()) endMark(id, 'an account with this id has a record'); continue; }   // r3131 (2): only once its record is on disk
      out.push({ id, at: Number(e && e.at) || null, left: e && Array.isArray(e.left) ? e.left.filter((k) => typeof k === 'string') : null, name: markName(e && e.name), ...(psLoad.blocked || ixLoad.blocked ? { stampsHeld: psLoad.blocked ? 'poll-stamps' : 'index' } : {}) });   // r4995: the fetch times' family held — no ask can be made this life
    }
    if (dropped) pendingWrite().catch((x) => warn(`[channels] purge-pending.json not written (${(x && x.code) || (x && x.message) || x}) — its bad ids are dropped in memory`));
    return out;
  }
  /** L3: a record written again under a marked id ENDS its mark: what was left of the account removed under that id is now part of this
   *  one — said ONCE in the journal; the add's answer takes it once (joinedOf) */
  const joined = new Map();   // id → { left } of the account removed under it (left null = not known)
  const ending = new Map();   // id → the end waiting for a purge of it in flight to settle
  function endMark(id, why, { readd = false } = {}) {
    const e = pending.ids[id];
    if (!e || pdLoad.blocked) return;
    delete pending.ids[id];
    const left = Array.isArray(e.left) ? e.left.filter((k) => typeof k === 'string') : null;
    if (readd) joined.set(id, { left });   // r3021 (2): the add's note on the re-add road only
    warn(`[channels] ${id}: ${why} — the purge noted under this id ends (left of the removed account: ${left ? left.join(', ') || 'nothing' : 'not known, its removal was cut in its middle'}); what is on disk under it is now that account's, and it is no longer listed to try again`);
    pendingWrite().catch((x) => warn(`[channels] purge-pending.json not written (${(x && x.code) || (x && x.message) || x}) — ${id}'s mark is ended in memory`));
  }
  /** a record written under a gone or marked id (adaptersUpdate, its write owed): the gone mark cleared once a purge of it in flight
   *  settled (resolved or rejected: never an unhandled rejection); the purge mark ended only once the record's write LANDED (r3021 (3):
   *  a record write that fails leaves the mark, said) — never for an id being removed now (r3021 (2)) */
  function readded(id) {
    if (ending.has(id)) return;
    const pp = purging.get(id);
    if (!pp) goneAccounts.delete(id);
    const q = (async () => {
      if (pp) { try { await pp; } catch { } if (!removing.has(id)) goneAccounts.delete(id); }
      try { await landed(adaptersFile); } catch (e) { if (pending.ids[id]) warn(`[channels] ${id}: an account was added again under its id, but its record's write failed (${(e && e.code) || (e && e.message) || e}) — the purge noted under the id is kept`); return; }
      if (removing.has(id)) return;
      endMark(id, 'an account was added again under its id', { readd: true });
    })().catch((e) => warn(`[channels] ${id}: its re-add's mark not ended: ${(e && e.message) || e}`));
    ending.set(id, q);
    q.then(() => { if (ending.get(id) === q) ending.delete(id); });
  }
  /** r3021 (5): a purge of the id running now (a second press joins it) */
  const purgeRunning = (id) => purging.has(String(id));
  /** the add's answer (connect, duplicate): what was left of an account removed under the same id, ONCE → { left } | null */
  async function joinedOf(id) {
    const q = ending.get(id);
    if (q) await q;
    if (!joined.has(id)) return null;
    const v = joined.get(id); joined.delete(id);
    return v;
  }
  const refusedPurge = (code, error) => ({ refused: code, error, logs: false, files: false, own: false, states: {}, left: [], done: false });
  /** ONE account's purge — the removal's own (after its record left) and a person's «Try again». L2: NEVER ON A GUESS about the records:
   *  refused by name, nothing touched, while the accounts' records are not read or while a record carries the id; L6: never a bad id */
  async function purgeAccount(adapterId) {
    if (!accountIdOk(adapterId)) return refusedPurge('bad-id', `${JSON.stringify(String(adapterId)).slice(0, 80)} is no account's id — nothing was removed`);
    if (!recordsRead()) { notRemoving(adapterId); return refusedPurge('records-held', 'the accounts\' records (adapters.json) could not be read now — nothing was removed; it can be tried again once they read'); }
    if (recordOf(adapterId)) { notRemoving(adapterId); return refusedPurge('record-stands', `an account with the id ${adapterId} exists — the data under it is that account's; nothing was removed`); }
    if (purging.has(adapterId)) return purging.get(adapterId);   // a second press while one runs: its answer
    const p = purgeOne(adapterId);   // its marks are set synchronously, before any wait
    purging.set(adapterId, p);
    try { return await p; } finally { if (purging.get(adapterId) === p) purging.delete(adapterId); }
  }
  async function purgeOne(adapterId) {
    if (!accountIdOk(adapterId)) return refusedPurge('bad-id', `${JSON.stringify(String(adapterId)).slice(0, 80)} is no account's id — nothing was removed`);
    const seg = safeSeg(adapterId);
    const pre = `${adapterId}/`;
    for (const m of [dedup, sideDedup, placeCache, basePlaces, sideCompactFailedAt, sideCompactedAt]) for (const k of [...m.keys()]) if (String(k).startsWith(pre)) m.delete(k);
    // r7731 MUST 1: THE REMOVAL IS A WRITE to every log of the account for a dedup build in flight (it reads again, and keeps nothing:
    // the purge count moved); the account's weights and the poll's marks go with its sets
    for (const k of [...dedupW.keys()]) if (String(k).startsWith(pre)) weighSet(k);
    for (const [k, b] of dedupBuilds) if (String(k).startsWith(pre)) b.written++;
    let purgedStamps = false;
    for (const k of [...stampMap.keys()]) if (String(k).startsWith(pre)) { stampMap.delete(k); stampsDirty = true; purgedStamps = true; }
    // B-360d (r1556's MUST, kept at the move): the compaction is owed AT ONCE — with no clock the account's names would stay in the
    // side file and the journal until the next bound; `stamps` resolves when a compaction made after this lands (false: that write
    // failed, or the family is held — the remove road says it, never a silent «done»)
    // r4642 must 2: owed whenever a stamps file is ON DISK (the side file or the journal), not only when the account's keys are in
    // memory — a compaction made before the purge may have dropped them (their rows left first) while its bytes are owed, being
    // made, in flight or waiting on a retry: memory cannot tell what an older write still holds
    const stampsOnDisk = stampsSideBytes >= 0 || journalWas || !!journalOut || journalPend.size > 0;
    const stampsGone = !(purgedStamps || stampsOnDisk) ? Promise.resolve(true) : (psLoad.blocked || ixLoad.blocked) ? Promise.resolve(false) : stampsOwePurge();
    // r4666 (2): an answer that is not «landed» notes the poll times on the account's mark — the person's row with its Try again —
    // until a compaction made after this purge's ask lands (a held family asks nothing now: the next ask's landing, a later life's)
    const stampsAskOf = (purgedStamps || stampsOnDisk) && (psLoad.blocked || ixLoad.blocked) ? ++stampsPurgeAsks : stampsPurgeAsks;
    const stampsNameOf = markName(pending.ids[adapterId] && pending.ids[adapterId].name);
    // r4995 M1: a note the entry holds — by whichever road it reached the list (this life's answer, a start's read, a mark or records
    // that lifted during the run) — ends by THIS purge's landing: its ask is recorded before that landing can come
    const notedNow = !!(pending.ids[adapterId] && Array.isArray(pending.ids[adapterId].left) && pending.ids[adapterId].left.includes('stamps'));
    if (notedNow && (purgedStamps || stampsOnDisk)) stampsMarked.set(adapterId, Math.max(stampsMarked.get(adapterId) || 0, stampsAskOf));
    stampsGone.then((ok) => { if (!ok) stampsMarkOwed(adapterId, stampsAskOf, stampsNameOf); }, () => stampsMarkOwed(adapterId, stampsAskOf, stampsNameOf));
    lruCache.delete(adapterId);
    lruDirty.delete(adapterId);
    lruRebuilding.delete(adapterId); lruUnfinished.delete(adapterId); lruAdmitted.delete(adapterId);   // r3279 (10): a rebuild in flight ends with the account
    purgeSeq.set(adapterId, (purgeSeq.get(adapterId) || 0) + 1);
    goneAccounts.add(adapterId);
    forgetCounts(adapterId);   // row B-5ab4 unit 2b: the account's kept page counts go with it
    for (const k of noSetSaid) if (k.startsWith(`${adapterId}/`)) noSetSaid.delete(k);   // B-54e3: and what was said of its logs
    dropKeptTexts(adapterId);   // B-dbe2 r9003: and its kept-body texts
    // B-92fc (主开发 r2819): THE ACCOUNT'S OWN FOLDER goes too (data/channels/<account>/: its pictures, the people memo, the memos) —
    // its owed writes forgotten first (synchronously, before any wait: a late write of this account refuses from here on)
    peopleCache.delete(adapterId);
    memoForget(searchMemoFile(adapterId)); memoForget(feedMissFile(adapterId));
    try { W().forget(peopleFile(adapterId)); } catch { }
    try { W().forget(lruFile(adapterId)); } catch { }   // B-0248 row 5: the ledger's owed write too
    // B-f37d C1b (主开发 r7298): THE COLD ARCHIVE's HEAD of the purge — its arrays, tail and landing dropped, its landings refused and
    // every cold file the writer holds forgotten HERE (synchronously); the reader's own forget is awaited before the first removal
    const coldGone = cold.forgetAccount(adapterId);
    // off the loop (B-92fc: nothing synchronous). 主开发 r2878: each folder says ONE OF THREE — removed, was not there, or COULD NOT
    // BE REMOVED (its error's code) — never a swallowed error
    // r2943 (L5): THREE-WAY AT THE LOOK TOO — not there (or not a folder on its way) is absent, found is present; ANY other code leaves
    // the folder «could not be removed» with that code: done is never said on a look that failed
    const look = async (q) => { try { await fs.promises.access(q); return 'present'; } catch (e) { const c = e && e.code; return c === 'ENOENT' || c === 'ENOTDIR' ? 'absent' : { code: c || 'error' }; } };
    const removeOne = async (q) => {
      const l0 = await look(q);
      if (l0 === 'absent') return { state: 'absent' };
      if (l0 !== 'present') return { state: 'left', code: l0.code };
      try { await fs.promises.rm(q, { recursive: true, force: true }); } catch (e) { return { state: 'left', code: (e && e.code) || 'error' }; }
      const l1 = await look(q);
      return l1 === 'absent' ? { state: 'removed' } : { state: 'left', code: l1 === 'present' ? 'still-there' : l1.code };
    };
    const own = path.join(dir, seg);
    const folders = { logs: path.join(msgsDir, seg), files: path.join(attRoot, seg), own };
    // B-5ab4 unit 1: the account's KEPT files go with it — the same declared purge (its folders found by the account's own hash)
    try { (await files.accountDirs(adapterId)).forEach((q, i) => { folders[`kept${i}`] = q; }); } catch (e) { console.warn(`[channels] ${adapterId}: its kept files' folders could not be read for the purge (${(e && e.code) || 'failed'})`); }
    await coldGone;   // B-f37d C1b: the reader's queue drained, no descriptor open — the archive then leaves with the own folder
    const r = {};
    for (const [k, q] of Object.entries(folders)) r[k] = await removeOne(q);
    // THE SETTLE: a write of the own folder — or of the account's ATTACHMENTS folder (its ledger, owed to the writer since B-0248 row 5:
    // line 877's required follow, 主开发 r3958) — already IN FLIGHT on the writer's thread may land its rename after that removal (its
    // makeDir makes the folder again; its forgotten file is unlinked after it lands) — once no write of either folder flies, they go again
    const roots = [own, folders.files].map((q) => q + path.sep);
    const flying = () => { try { return W().stats().some((x) => x.inflight && roots.some((q) => String(x.file || '').startsWith(q))); } catch { return false; } };
    for (let k = 0; k < 600 && (flying() || lineOf(adapterId)); k++) await new Promise((z) => setTimeout(z, 50));
    // the truth at the end: a folder still there is LEFT (one more removal tried for a folder that came back)
    for (const [k, q] of Object.entries(folders)) {
      const l = await look(q);
      if (l === 'absent') continue;
      if (l !== 'present') { if (r[k].state !== 'left') r[k] = { state: 'left', code: l.code }; continue; }
      const again = await removeOne(q);
      if (again.state === 'left') r[k] = r[k].state === 'left' ? r[k] : again; else if (r[k].state === 'left') r[k] = { state: 'removed' };
    }
    const NAMES = { logs: `msgs/${seg}`, files: `attachments/${seg}`, own: seg };
    for (const k of Object.keys(folders)) if (k.startsWith('kept')) NAMES[k] = `${OWN_FOLDERS.files}/${path.basename(folders[k])}`;   // B-5ab4 unit 1: a kept folder left is named
    files.forget(adapterId);
    const left = Object.keys(folders).filter((k) => r[k].state === 'left').map((k) => ({ what: k, folder: NAMES[k], code: r[k].code }));
    // the mark REMEMBERS what is left (by kind and code) for the panel's line — or ends; never written while it is held (L4), and a
    // failed write is ANSWERED (markUnwritten), never a rejection after the record and folders are gone
    notRemoving(adapterId);
    let markUnwritten = null;
    if (pdLoad.blocked) markUnwritten = 'held';
    else {
      const was = pending.ids[adapterId] || null, name = markName(was && was.name);
      const owesStamps = (!!(was && Array.isArray(was.left) && was.left.includes('stamps')) && (purgedStamps || stampsOnDisk)) || (stampsMarked.get(adapterId) || 0) > stampsLandedAfter;   // r4995 M1: nothing of the poll times on disk — the note ends here   // r4666 (2): the poll times' note ends ONLY by its landing (an answer that came before this write is in stampsMarked)
      const kinds = [...left.map((x) => x.what), ...(owesStamps ? ['stamps'] : [])];
      if (kinds.length) pending.ids[adapterId] = { at: (was && was.at) || now(), left: kinds, codes: { ...Object.fromEntries(left.map((x) => [x.what, x.code])), ...(owesStamps ? { stamps: (was && was.codes && was.codes.stamps) || 'owed' } : {}) }, ...(name ? { name } : {}) };
      else delete pending.ids[adapterId];
      try { await pendingWrite(); } catch (e) { markUnwritten = (e && e.code) || 'error'; }
    }
    if (markUnwritten) warn(`[channels] ${adapterId}: purge-pending.json not written (${markUnwritten}) — ${left.length ? 'what is left of it is not noted on disk' : 'its finished purge is not noted on disk'}`);
    return { logs: r.logs.state === 'removed', files: r.files.state === 'removed', own: r.own.state === 'removed', states: r, left, done: !left.length, stamps: stampsGone, ...((purgedStamps || stampsOnDisk) && (psLoad.blocked || ixLoad.blocked) ? { stampsHeld: psLoad.blocked ? 'poll-stamps' : 'index' } : {}), ...(markUnwritten ? { markUnwritten } : {}) };
  }

  acctWarmStart();   // B-dfa4 cut 3: a big index's per-account keys, in slices from the load (keysOf finishes them if it asks first)
  function warmAtOpen(keysKnown = null) {   // r12339: at the open, or at the stepped read's landing (`keysKnown`: its key list, taken once — the landing calls acctWarmStart(keys) first)
    // B-360d unit 1: AT OPEN the layout is built (in slices on a big store) for the fingerprints law 3 compares against — it owes
    // no write; until it lands a touched row counts as changed (journaled)
    try { persistedTop = topCmp(); } catch { persistedTop = null; }   // B-360d unit 1 (M4): the top as loaded (base + journal)
    // B-360d found holder 1: one snapshot at the open, the size test's and the build's
    if (!ixLoad.blocked && plainRows(ix.conversations)) { try { const keys0 = Array.isArray(keysKnown) ? keysKnown.slice() : Object.keys(ix.conversations); if (keys0.length > LAYOUT_SYNC_ROWS) warmLayout({ atOpen: true, keys: keys0 }); else buildLayout(ix.conversations); } catch (e) { warn('[channels] the index layout at open failed:', (e && e.message) || e); } }
  }
  warmAtOpen();

  // ── r12339 (lane hub-loop-stalls, row B-f37d L1 — 主开发 r12337 / r12339): THE INDEX READ IN STEPS AND ITS LANDING ──
  // readIndex() — ONE read a store, asked by the hub's wiring as a step of the listen (after the port opened). The bytes: readIndexSteps, a
  // piece a loop turn. The LANDING: the read settled as a start's (loadJsonFamily with the read as its `pre`: the same kinds, the same
  // held words, the same print), then the work of the open that needs the index, each part in turns of at most LAND_SLICE_MS — the
  // journal's replay a slice of lines a turn, the heal a slice of keys a turn — and ONE last turn for the views (touchView, the print,
  // a new index's first write, the owed erasure of poll times, the warm: itself sliced on a big index). The family stays READING until
  // that last turn: no reader ever sees an index half landed. That turn (A) also runs the registry's landing pass (onLandingPass), the
  // store open to it alone; ONE turn later (B) the hold ends and `loaded` is said: the store's whenRead waiters (the engine's start) and
  // the engine's hooks run (r12632 R2). A read that fails is HELD with today's words and said `held` (its For-you item is the engine's).
  const LAND_SLICE_MS = 12;
  let indexRead = null;
  const indexReadFacts = { askedAt: null, landedAt: null, outcome: null, bytes: 0, of: null, steps: 0, maxStepMs: 0, readMs: 0, landMs: 0, landTurns: 0, landMaxTurnMs: 0, sliceMaxMs: 0, turnAMs: 0, passMs: 0, startMs: 0, rows: 0, journalLines: 0 };
  // r12632 R2: the registry's landing pass (onLandingPass) runs IN the call that ends the read — landed (turn A, right after the swap,
  // the store open to it alone) or held (its entries then fail by name, as at a held start); a stopped read runs none
  function runLandPasses(facts) {
    const t = performance.now();
    passOpen = true;
    try { for (const fn of landPasses.splice(0)) { try { fn({ ...facts }); } catch (e) { warn(`[channels] a landing pass threw: ${(e && e.message) || e}`); } } } finally { passOpen = false; }
    return performance.now() - t;
  }
  function heldAtLanding(fam, e) {   // a landing that threw: HELD by name, loaded at the next start (never «reading» for ever)
    const code = (e && e.code) || 'error';
    const f = fam || { value: EMPTY_INDEX(), file: indexFile, name: 'index.json', big: true, empty: EMPTY_INDEX, adopt: null, valid: validIndex, H: null, appearing: null };
    f.reading = undefined; f.value = f.value || EMPTY_INDEX(); f.held = true;
    f.blocked = `index.json could not be landed after its read (${code}: ${String((e && e.message) || e).slice(0, 200)}) — it is held: nothing was set aside or written over; it is loaded at the next start`;
    f.q = { file: 'index.json', to: null, why: `not landed (${code})`, kind: 'unreadable', at: now(), held: true, lifts: 'next-start', groups: false, readsAt: null, loadedAt: null };
    quarantined.push(f.q); famByFile.set(indexFile, f);
    return f;
  }
  function readIndex() {
    if (indexRead) return indexRead;
    if (!ixLoad.reading) { indexReadFacts.outcome = indexReadFacts.outcome || 'at-open'; return (indexRead = Promise.resolve({ ...indexReadFacts })); }
    const reading = ixLoad, t0 = performance.now();
    indexReadFacts.askedAt = now();
    warn('[channels] the index is read after the port opened, in steps — the channels doors answer «being read» until it lands');
    const alive = () => !closed && !heldStopped;
    const stopped = (where) => {
      indexReadFacts.outcome = 'stopped';
      warn(`[channels] the index read was stopped at ${MB(reading.reading.done)} of ${MB(reading.reading.of || 0)} MB ${where} (the hub stopped) — nothing written`);
      return { ...indexReadFacts };
    };
    // r12348 M2 / r12632 s1: A READ THAT DOES NOT MOVE (a data folder that hangs) — the watch armed at the creation (armReadingWatch) says it past
    // indexStallMs with no piece read; asking the read now starts its clock again (a «never asked» word, if said, gives way to the reading's)
    indexAsked = true;
    if (reading.reading) { reading.reading.movedAt = now(); if (reading.reading.notAsked) { reading.reading.notAsked = false; reading.blocked = readingWords(reading.reading); heldSay({ file: 'index.json', state: 'reading-stalled', q: null }); } }
    indexRead = (async () => {
      const r = await readIndexSteps(indexFile, indexPieces || {}, {
        alive, timed: (fn) => timedSync('channels-index.read', fn),
        onStep: ({ done, of, pieceMs }) => { reading.reading.done = done; reading.reading.of = of; reading.reading.steps++; reading.reading.movedAt = now(); reading.reading.stalledSince = null; if (pieceMs > reading.reading.maxStepMs) reading.reading.maxStepMs = pieceMs; reading.blocked = readingWords(reading.reading); },
      });
      Object.assign(indexReadFacts, { bytes: r.bytes || 0, of: r.of == null ? null : r.of, steps: r.steps || 0, maxStepMs: Math.round((r.maxStepMs || 0) * 10) / 10, readMs: Math.round(performance.now() - t0) });
      if (r.stopped || !alive()) return stopped('in its read');
      const t1 = performance.now();
      let turnMax = 0, turns = 0, lastMs = 0;
      // r12372's nit: the landing's slices stamp the stall clock too — a landing longer than the stall bound never says the read has not moved
      const slice = async (body) => { await nextTurn(); if (!alive()) return false; reading.reading.movedAt = now(); if (reading.reading.stalledSince) { reading.reading.stalledSince = null; reading.blocked = readingWords(reading.reading); } const s = performance.now(); body(s); const ms = performance.now() - s; turns++; lastMs = ms; if (ms > turnMax) turnMax = ms; return true; };
      let fam = null;
      try {
        fam = loadJsonFamily(indexFile, validIndex, EMPTY_INDEX, null, true, r.parsed ? { parsed: true, value: r.value, print: r.print } : r.refused ? { refused: r.refused } : { error: r.error || Object.assign(new Error('not read'), { code: 'EIO' }) });
        if (fam.blocked) {   // the read FAILED (not JSON, not an index, a row past its bound, an I/O error): today's hold, its words said by loadJsonFamily
          ix = fam.value; ixLoad = fam;
          indexReadFacts.outcome = 'held';
          heldSay({ file: 'index.json', state: 'held', q: fam.q });
          runLandPasses(indexReadFacts);
          return { ...indexReadFacts };
        }
        const value = fam.value;
        ix = value;   // the store's own work runs over it; its READERS stay refused (ixLoad is still the READING family) until the last turn
        actSeq = Number(ix.actsSeq) > 0 ? Number(ix.actsSeq) : 0;
        // the journal: its bytes off the loop (row B-f37d A1: bytes, never one string), replayed a slice of lines a turn
        let text = null;
        try { text = await fs.promises.readFile(actsFile); actsAtStart = true; } catch (e) { text = null; if (e && e.code !== 'ENOENT') holdCompanion(fam, 'index-acts.ndjson', e); }
        if (!alive()) return stopped('at its journal');
        // its journal unreadable: HELD as at an open (B-f276 1c), the index's value kept unreplayed as there — r12632 R5 (lens two S4): and the
        // rest of the open's work done as there (the count, the heal, the views, the print), in the same slices: the store the creation leaves
        const heldAtJournal = !!fam.blocked;
        const st = replayState(actSeq), it = journalLines(text || Buffer.alloc(0));
        for (let done = false; !done;) {
          if (!(await slice((s) => { while (performance.now() - s < LAND_SLICE_MS) { const x = it.next(); if (x.done) { done = true; return; } replayLine(ix, st, x.value); indexReadFacts.journalLines++; } }))) return stopped('in its journal\'s replay');
        }
        let keys = null;
        if (!(await slice(() => { actsTaken(text, replayAnswer(st)); keys = Object.keys(ix.conversations); recount(keys); healBegin(); }))) return stopped('at its count');
        for (let i = 0; i < keys.length;) {
          if (!(await slice((s) => { const conv = ix.conversations; while (i < keys.length && performance.now() - s < LAND_SLICE_MS) { const to = Math.min(keys.length, i + 512); healKeys(conv, keys, i, to); i = to; } }))) return stopped('in its heal');
        }
        const sliceMax = turnMax;   // the journal's, the count's and the heal's slices (the bound of a slice), turn A and turn B said apart
        // TURN A (r12632 R2): the swap, the heal's end, the views and the first writes — and the registry's landing pass, in the same call,
        // the store open to it alone (the hold keeps every other reader at the reading's words until turn B)
        if (!(await slice(() => {
          touchView = viewOf(ix);
          if (!heldAtJournal) landingHold = { words: reading.blocked, r: reading.reading };   // set in the swap's own statement run: no reader between
          ixLoad = fam;   // THE LANDING: the store is the open store it would have been — its readers held to the loaded word (turn B)
          // r12632 R1: the heal's end AFTER the swap — its one append of the poll times it took out of index.json reaches the stamps journal
          // (which refuses while the family is blocked), as the read at the store's creation leaves it; before, they never reached it
          healEnd();
          readPrint = printOf();
          firstWriteIfNew();
          eraseOwedStamps();
          acctWarmStart(keys);
          warmAtOpen(keys);
          if (heldAtJournal) return;
          Object.assign(indexReadFacts, { outcome: 'landed', landedAt: now(), rows: rowCount });
          indexReadFacts.passMs = Math.round(runLandPasses(indexReadFacts) * 10) / 10;
        }))) { landingHold = null; return stopped('at its landing'); }
        if (heldAtJournal) {
          Object.assign(indexReadFacts, { outcome: 'held', rows: rowCount, landMs: Math.round(performance.now() - t1), landTurns: turns, landMaxTurnMs: Math.round(turnMax * 10) / 10, sliceMaxMs: Math.round(sliceMax * 10) / 10, turnAMs: Math.round(lastMs * 10) / 10 });
          heldSay({ file: 'index.json', state: 'held', q: fam.q });
          runLandPasses(indexReadFacts);
          return { ...indexReadFacts };
        }
        // ONE YIELD, then TURN B: the hold ends and `loaded` is said — the engine's start (its whenRead), its words and its notify run here,
        // after the pass; the landing waiters follow (indexRead.then). The facts and the line are of the WHOLE landing, turn B with them
        await nextTurn();
        const sB = performance.now();
        landingHold = null;
        if (!alive()) { Object.assign(indexReadFacts, { landMs: Math.round(performance.now() - t1), landTurns: turns }); warn('[channels] the index landed, and the hub stopped before the channels started'); return { ...indexReadFacts }; }
        heldSay({ file: 'index.json', state: 'loaded', q: null });
        const startMs = performance.now() - sB;
        Object.assign(indexReadFacts, { landMs: Math.round(performance.now() - t1), landTurns: turns + 1, landMaxTurnMs: Math.round(Math.max(turnMax, startMs) * 10) / 10, sliceMaxMs: Math.round(sliceMax * 10) / 10, turnAMs: Math.round(lastMs * 10) / 10, startMs: Math.round(startMs * 10) / 10 });
        warn(`[channels] the index landed: ${rowCount} conversation${rowCount === 1 ? '' : 's'} from ${MB(indexReadFacts.bytes)} MB in ${indexReadFacts.steps} step${indexReadFacts.steps === 1 ? '' : 's'} over ${indexReadFacts.readMs} ms (the longest step ${indexReadFacts.maxStepMs} ms), landed in ${indexReadFacts.landTurns} turns over ${indexReadFacts.landMs} ms (the longest ${indexReadFacts.landMaxTurnMs} ms; the landing pass ${indexReadFacts.passMs} ms, the channels' start ${indexReadFacts.startMs} ms) — the channels have started`);
        return { ...indexReadFacts };
      } catch (e) {
        const f = heldAtLanding(fam, e);
        ix = f.value; ixLoad = f;
        indexReadFacts.outcome = 'held';
        landingHold = null;
        warn(`[channels] ${f.blocked}`);
        heldSay({ file: 'index.json', state: 'held', q: f.q });
        runLandPasses(indexReadFacts);
        return { ...indexReadFacts };
      }
    })();
    indexRead.then((f) => { if (readingWatch) clearInterval(readingWatch); for (const w of landWaiters.splice(0)) { try { w(f); } catch { } } });
    return indexRead;
  }
  /** r12339: the landing — resolves with the read's facts at its end (landed, held, stopped); a store read at its open answers at once.
   *  Asked before readIndex() was (a door's wait): it resolves when that read ends */
  const landWaiters = [];
  const indexLanding = () => indexRead || (ixLoad.reading ? new Promise((res) => landWaiters.push(res)) : Promise.resolve({ ...indexReadFacts, outcome: indexReadFacts.outcome || 'at-open' }));
  return {
    rootClosed,   // the root closed to other accounts: resolves true once it is (or already was), false when the filesystem refused (said once)
    dir, indexFile, adaptersFile, auditFile, archiveDir, outboxFile, groupsFile, aliasesFile, logPath, purgeAccount, purgeBegin, purgeNotBegun, pendingList, joinedOf, purgeRunning,
    cold,   // B-f37d C1b: each account's cold archive (src/channel-cold-store.js) — made here, started only by a person's act
    files, moveOldAttachments, oldAttachmentsMoved, filesMovedLedger,   // B-5ab4 step 3 part B unit 1: the kept files (src/channel-files.js) and the old cache's one move
    // `blocked()` = the refusal sentence while a family's file could not be set aside (null = writable)
    index: {
      // B-526c × B-360d unit 1 (主开发 r1765): a row has LANDED exactly when its own change is on disk by the road that carries it —
      // its journal line synced, or the whole write that carried it landed; while the family is HELD nothing is said landed
      landed: (key) => !ixLoad.blocked && hasOwn(ix.conversations, key) && !isUnlanded(key),
      // landedStats(): the GATES' read only — its «owed» walks every kept entry once (a suite's count, never a road of the product)
      landedStats: () => ({ ...landedStats, entries: unlanded.size, owed: [...unlanded.values()].filter((g) => g > landedGen).length, sweeping: !!sweepIt }),   // B-360d found holder 1: the generations' counts (the gates')
      // B-360d unit 1 (law 11): `journalDurable()` — the journal as it stands written (a compaction owed: landed), for a purge
      // F1's tiny follow (主开发 r12716 (1)): `deferred()` — the last durable ask of a CLOSED store answered false because the exit's flush only
      // DEFERRED the index (owed; the exit's flush writes it next): its reader says nothing of a failure (the writer's exit line names it owed)
      deferred: () => closed && flushDeferred,
      // r12339: NOT READ IS NEVER EMPTY — while the index is READING (read in steps after the port opens) each reader below refuses by name
      update, snapshot: notReadingOr('a read of the conversations', snapshot), peek: notReadingOr('a conversation\'s row', peek), has: notReadingOr('a conversation\'s row', has), live: notReadingOr('the list of conversations', liveConversations), rows: notReadingOr('the list of conversations', rows), touch, table: notReadingOr('a table of the conversations\' index', liveTable), entry: notReadingOr('a conversation\'s row', entry), flush, durable: durableIndex,   // r12348 M1 (c): entry refuses too while it reads (outside an update it would make a row in the stand-in the landing drops, or answer null); touch writes nothing while blocked and says it once
      count: notReadingOr('the count of conversations', () => rowCount),   // row B-f37d A1: THE KEPT ROW COUNT (O(1); never a walk on the caller's turn)
      // r12339: the read in steps (a step of the listen), its landing (a promise of its facts), and its state while it reads (null once landed)
      // r12642: the start's own step that asks the read FAILED (server.js's channels-index catch) — the reading family says so by name, with
      // its act; the watch's «not reached» words give way to it
      // r12668 (a): the failure said by its CODE (else the error's own name), never its message (a message can name a path); toward the
      // engine and the pages the fact is a plain yes
      notRead: (why) => { if (!ixLoad.reading || indexAsked) return false; const code = String((why && (why.code || why.name)) || 'Error').slice(0, 60); ixLoad.reading.failed = true; ixLoad.blocked = readingWords(ixLoad.reading); warn(`[channels] the read of index.json did not start: a step before it failed (${code}) — the channels do not start until VibeSpace is restarted`); heldSay({ file: 'index.json', state: 'reading-stalled', q: null }); return true; },
      read: readIndex, landing: indexLanding, readFacts: () => ({ ...indexReadFacts }), reading: () => (ixLoad.reading ? { done: ixLoad.reading.done, of: ixLoad.reading.of, since: ixLoad.reading.since, steps: ixLoad.reading.steps, stalledSince: ixLoad.reading.stalledSince || null, notAsked: !!ixLoad.reading.notAsked, failed: !!ixLoad.reading.failed } : holding() ? { done: landingHold.r.done, of: landingHold.r.of, since: landingHold.r.since, steps: landingHold.r.steps, stalledSince: null, notAsked: false, failed: false, landing: true } : null),   // r12642: the landing's hold answers to the loaded word
      // r12632 R2: `onLandingPass(fn)` — fn(facts) runs IN the call that ends the read (landed: turn A, right after the swap, the store open to
      // it alone; held: at the hold), never a later microtask; false when no read is to end (an index read at the open, a read already ended)
      onLandingPass: (fn) => { if (typeof fn !== 'function' || !ixLoad.reading) return false; landPasses.push(fn); return true; },
      journalStats: () => ({ journalBytes, owedBytes, lines: actLines.length, actSeq, appendedSeq, compactOwed, wholeOwed, indexOwed: dirty }), journalDurable: () => { if (closed) return Promise.resolve(true); if (ixLoad.blocked) return Promise.reject(blockedError(ixLoad.blocked)); askActs(); return W().durable(actsFile); },   // r1542's law: held — refused by name
      // B-360d unit 1: `fold()` — the index written WHOLE now (the journal folded into it), as the bound asks it — its promise
      // resolves when that write landed (a suite's whole write; the bound's own road)
      fold: () => { if (closed) { try { flush(); } catch { return Promise.resolve(false); } return Promise.resolve(!flushDeferred && !ixLoad.blocked && !oneStringRefused()); } if (ixLoad.blocked) return Promise.reject(blockedError(ixLoad.blocked)); markDirty(true); return W().durable(indexFile); }, isDirty: () => dirty, blocked: () => ixLoad.blocked || null, held: () => !!ixLoad.held,   // fold: r1542's law — held, refused by name
      // B-dfa4 U2: `keysOf(adapterId)` = that account's row keys, kept (a walk of one account reads its own rows); `keysStats()` for the gates
      keysOf: notReadingOr('an account\'s conversations', keysOf), rowsOf: notReadingOr('an account\'s conversations', rowsOf), keysReady, keysKept: notReadingOr('an account\'s conversations', keysKept), keysStats: () => ({ ...acctStats, kept: !!byAcct, warming: !!acctWarm, odd: oddKeys.size }),   // B-dfa4 cut 1: `rowsOf(adapterId)` = those rows, read-only
      // B-f32b: `onTouch(fn)` = fn(key) after an update touched that row, fn(null) after it reached the whole map (the
      // engine's kept unread total); `sweep()` / `flushStats()` for the gates
      onTouch: (fn) => { if (typeof fn === 'function') touchHooks.push(fn); }, onWholeTouch: (fn) => { if (typeof fn === 'function') wholeTaps.push(fn); }, sweep, flushStats: () => ({ ...flushStats, chunks: layout ? layout.chunks.length : 0 }),
    },
    // design 011 lane 2: the poll stamps (lastPollAt / lastScanAt / walkStartedAt) — `set` writes, `lane(row)` reads
    // `written()`: once the journal's lines and the fold owed so far are on the disk, or were refused; `journal.length`: its bytes, those on their way to it with them (row B-e5ba)
    stamps: { get: stampsGet, set: stampsSet, lane: stampsLane, flush: stampsFlush, file: stampsFile, log: stampsLog, isDirty: () => stampsDirty, written: () => (journalPend.size || journalOut || foldOwed ? W().durable(stampsLog) : Promise.resolve(true)),
      stats: () => ({ ...stampStats, keys: stampMap.size, journal: { ...journalStats, length: stampsJournalLen + (journalOut && !journalOut.fold ? journalOut.bytes : 0) + journalPendLen } }) },
    adapters: { update: adaptersUpdate, live: () => ad, blocked: () => adLoad.blocked || null, landed: () => landed(adaptersFile), held: () => !!adLoad.held,
      // `step` runs once what the file owes NOW is on disk, whichever write brings it there (the writer's own next try too); → false: nothing is owed, and it never runs
      whenLanded: (step) => { const w = W(); if (closed || typeof w.afterLanding !== 'function' || !w.pending(adaptersFile)) return false; w.afterLanding(adaptersFile, step, { what: 'what waits for the accounts\' file', timeoutMs: null }); return true; },
      // B-f276 (主开发 r459): the set-aside copies of adapters.json beside it (names), null until listed (unknown)
      asideCopies: () => (asideListed ? asideNames.slice() : null) },
    outbox: { update: outboxUpdate, snapshot: outboxSnapshot, nextId: outboxNextId, live: () => ob },
    groups: { update: groupsUpdate, first: (step, mark = null) => { grFirst = step; grMark = mark; }, unchanged: GROUPS_UNCHANGED, snapshot: groupsSnapshot, live: () => gr },
    groupFamilies: Object.freeze([...GROUP_FILES]),   // B-f276 1c: the agent groups' families BY NAME — the store owns the names (record-clear)
    aliases: { update: aliasesUpdate, live: () => al, blocked: () => alLoad.blocked || null },
    pace: { live: () => pc, set: paceSet, flush: paceFlush },
    dispatch: { live: () => dl, set: dispatchSet, flush: dispatchFlush },
    quarantined,
    heldOf, whenRead,   // B-f276 A2: THE ONE PAUSE (both engines)
    // B-f276 A3: what lifts a family's pause — null (not held) | 'by-itself' (a small family, read again) | 'next-start' (the index, the
    // poll stamps) | 'blocked' (torn bytes that could not be set aside: fixed or moved by hand)
    familyKind: (n) => { const f = FAMILIES[n] && FAMILIES[n](); return f && f.blocked && f.q ? f.q.kind || null : null; },
    familyCame: (n) => { const f = FAMILIES[n] && FAMILIES[n](); return f && f.blocked && f.q ? f.q.came || null : null; },   // its round wp3niroz5 (2): the companion that came, by name   // B-f276 1b (its read r1 N1): damaged | appeared | unreadable
    familyState: (n) => { const f = FAMILIES[n] && FAMILIES[n](); if (!f || !f.blocked) return null; return (f.q && f.q.lifts) || (f.big ? 'next-start' : 'by-itself'); },   // B-f276 1b: 'by-itself' | 'next-start' | 'a-person' (damaged: the one door)
    wallHeld: (name) => heldOf(HELD_WALLS[name] || Object.keys(FAMILIES)).length > 0,   // a cleanup's own wall (an unknown name = every family)
    // B-f276: fn({ file, state: 'loaded' | 'reads-again', q }) after a held family read again (the engine's words + start passes)
    onHeldRead: (fn) => { if (typeof fn === 'function') heldHooks.push(fn); },
    startDamagedEmpty,   // B-f276 1b: the damaged family's one door (a person's choice — the engine's route asks it)
    appendRecords, readTail: toldRead(readTail), readTailAsync, readPageAsync, countSince: toldRead(countSince), prependRecordsAsync, lookUpRecord, findRecordsAsync, findRecordsBounded: toldRead(findRecordsBounded), trim, audit, auditLater, auditTail, close,
    dedupCensus,   // row B-5ab4 (主开发 r7288 (1)): the dedup sets' census row (server.js's owners' line)
    keptTextGet, keptTextSet, keptTextCensus, readHeadAsync,   // B-dbe2 r9003: the kept-body texts' memo, its census row (server.js's owners' line), a kept file's head
    // 2026-09-26 (the aggregated IM): backfill, search, attachments
    searchStats: () => ({ ...searchStats }),   // B-360d found holder 3: the search's own counts (files, rows read, fallbacks, rows passed over)
    prependRecords, oldestRecord: toldRead(oldestRecord), oldestRecordAsync, search: notReadingAsync('a search of the conversations', search), searchSlice: notReadingAsync('a search of the conversations', searchSlice), arrivalsState,   // r12339: the search reads the index (logFilesOf) — refused by name while it is READING
    attachmentGet, attachmentGetAsync, attachmentKnownAsync, attachmentMetaAsync, attachmentPut, attachmentUsage, attachmentLedgerSettled, attachmentLedgerTotals, avatarGet, avatarPut, avatarRefuse, peopleRead, peopleWrite, peopleHeld, peopleUpdate, onPeopleLift, peopleDrop,
    searchMemoRead, searchMemoWrite, searchMemoDrop,
    feedMissRead, feedMissWrite, feedMissDrop,
    // R3 (§23): one record by its vendorId (the attachment's owner), the LRU ledger's coalesced flush
    findRecord: toldRead(findRecord), rewriteRecords, lruFlush, trimAsync, keptFromAsync,
    rewriteRecordsAsync,   // row B-5ab4 unit 2b cure (主开发 r6814): the webhook clear off the loop
    readTailSettled,   // the chain's follow (主开发 r6836 (1)): a page read from the file that stands (the person's window)
    tracesAsync, notHeldAsync,   // B-7169: what a log tells of its catch-ups; which of a page it does not hold
    readKeepPageAsync, readKeepPageSettled,   // 主开发 r8656 (1): the keep pass's page by a byte cursor (the deep page), cold
    // lane channel-threads: the side log (invariant 8) + which conversation holds a message
    logBytes,    // B-5ab4 step 3A U2: one account's message logs' size on disk, off the loop (the card's line)
    rewriteTake,   // r5834 (1): the one pace of the unasked synced rewrites (the engine's retention trim takes it)
    appendSide, readSide, readSideSettled, trimSide, sidePath, locateMessage, appending,
    // lane lark-threads (A1): THE PLACE DOOR (widen-only) + the folded patches a reader applies
    widenPlaces, placesOf,
  };
}

/** B-f276 A2 (主开发 r487): A CLEANUP DELETES ONLY WHAT IT KNOWS IS AN ORPHAN; UNKNOWN IS NEVER AN ORPHAN. Every sweep / reaper /
 *  pass that deletes a file or a folder, closes a For-you item or drops a waiting delivery on the strength of what a family holds
 *  is a row: the families it trusts. Each asks `store.wallHeld(name)` ITSELF (the wall behind the pause) and does nothing while one
 *  is held. scripts/test-channel-store.mjs ⑮'s census: every row asked exactly once in the product, none asked without a row. */
const HELD_WALLS = Object.freeze({
  filesSweep: ['outbox.json'],                                    // channels-outbound.js — deletes outbox-files/<id> folders with no proposal
  stashGate: ['index.json', 'adapters.json'],                     // channels-outbound.js — drops / rewrites an agent's waiting channel entry
  clientSwapCheck: ['adapters.json'],                             // channels-engine.js — closes client-swap For-you items as out of date
  removeAccount: ['index.json', 'adapters.json', 'outbox.json'],  // channels-auth.js — the reference check and the purge
  heldPass: ['index.json', 'adapters.json'],                      // channels-engine.js — drops kept deliveries
  rosterPass: ['index.json', 'adapters.json'],                    // channels-engine.js — B-4f57: unlists the roster-listed account's departed rows
  owedPass: ['index.json', 'adapters.json'],                      // channels-engine.js — drops owed deliveries
  healRow: ['poll-stamps.json'],                                  // channel-store.js — moves the poll times out of the rows (lost while the side file is held)
});
/** B-f276 A3 (主开发 r566): THE ONE DOOR WRAPPER both engines call (the channels engine, the groups engine) over THE ONE PAUSE (a
 *  store's heldOf) — never the rule written twice. WHILE PAUSED EVERY FUNCTION DOOR IS REFUSED BY NAME UNLESS A ROW ALLOWS IT, so a door
 *  added later is refused until someone allows it (the census is the allow list). A row `table[key] = [class, kind, why]`:
 *  'allow'  → answers while paused (its why says what it answers when the reply depends on the held file);
 *  'paused' → does nothing while paused: say() (the caller's, once), answer() (a promise of it for an 'async' door) — a timer / boot
 *             door whose caller expects an answer, never a throw;
 *  anything else, or NO row → refused: error() thrown (sync) or rejected (async; an AsyncFunction without a row counts as async). → api. */
function pauseDoorsOf(api, table, { held, error, answer, say = () => {}, reading = () => false, wait = () => Promise.resolve() }) {   // r12339: `reading` (the index read in steps after the port opens) and `wait` (its landing, bounded) — the 'waits' rows
  for (const name of Object.keys(api)) {
    const v = api[name];
    if (typeof v !== 'function') continue;
    const row = table[name];
    const cls = row ? row[0] : 'refused';
    if (cls === 'allow') continue;
    const kind = row ? row[1] : (v.constructor && v.constructor.name === 'AsyncFunction' ? 'async' : 'sync');
    if (cls === 'paused') api[name] = (...a) => { if (!held()) return v(...a); say(name); return kind === 'async' ? Promise.resolve(answer()) : answer(); };
    // r12339: a door that WAITS while the index is READING — for its landing, within the wait's own bound — then runs as at any time; a
    // HELD family (a read that failed, or a wait past its bound) refuses by name at once, as a 'refused' row
    else if (cls === 'waits') api[name] = async (...a) => { if (!held()) return v(...a); if (!reading()) throw error(); await wait(); if (held()) throw error(); return v(...a); };
    else api[name] = (...a) => { if (!held()) return v(...a); const e = error(); if (kind === 'async') return Promise.reject(e); throw e; };
  }
  return api;
}

module.exports = {
  createChannelStore, OWN_FOLDERS, readIndexFamily, replayIndexJournal, pauseDoorsOf, HELD_WALLS, writeJsonAtomic, safeSeg, INDEX_CHUNK, SWEEP_CHUNKS, WALK_SYNC_ROWS, WALK_SLICE_MS, walkSliced, STAMP_KEYS, STAMPS_BOUND, STAMPS_SLICE, STAMPS_FAIL_BEHIND_MS,
  RETENTION_DAYS, RETENTION_MAX_RECORDS, RETENTION_FLOOR_DAYS, DEDUP_MAX, TAIL_BYTES, OUTBOX_KEEP, OUTBOX_PRUNABLE, OUTBOX_PRUNE_RANK,
  SIDE_DEDUP_MAX, SIDE_READ_MAX, SIDE_DIR, SIDE_READ_BYTES, SIDE_COMPACT_BYTES, SIDE_KEEP_BYTES, PLACE_CACHE_MAX, PLACE_KEEP_MAX,
  SIDE_WINDOW_CAP, REWRITE_PACE_MS,   // B-574d (r5834): the growth bound's cap below the read window; the unasked rewrites' pace
  KEPT_BODY_HEAD_BYTES,   // B-dbe2 r9135 (5): a kept formatted body's head bound (the suite reads it from here)
};
