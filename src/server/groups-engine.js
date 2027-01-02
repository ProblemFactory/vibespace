'use strict';
/**
 * AGENT GROUPS — the engine (docs/design-communication-panel.zh.md §22,
 * rulings D1/D2 + §22.5). ORCH: the PURE model is src/channel-groups.js; this
 * module only resolves names, asks reach, persists, broadcasts and delivers.
 *
 *   PERSISTENCE  data/channels/groups.json through channel-store's ONE
 *                serialized door (`store.groups.update`), and each group's
 *                LOG as an ordinary append-only conversation log
 *                (`appendRecords('groups', <groupId>, …)`, the ChannelRecord
 *                shape; system records carry `raw.kind` invite / leave / kick /
 *                rename / create / archive). The log lands FIRST, the summary
 *                (`lastAt`/`lastText`) SECOND, inside the same door.
 *   REACH        msg-acl, asked per (actor, target) over the live roster —
 *                the SAME answer `vibespace-msg list` gets. An invitee outside
 *                the actor's reach is refused with the uniform "not found or
 *                not reachable" (no existence oracle). The owner reaches all.
 *   MONEY        a WAKE is a billed turn: `deliver.deliverToConversation` with
 *                spendReason `peer-message` — THE ladder, whose authorizer
 *                decides; this module adds nothing beside it (test-spend-paths
 *                §2 allowlists exactly this forward). A refused wake is
 *                JOURNALED (audit + log) and is NOT stashed: the message is in
 *                the log and rides the member's next report — a stash would
 *                hand it over twice. BEFORE the ladder (r2): the caller's
 *                `consent(n)` is asked inside the door with the number of
 *                wakes the act would cause (nothing is written on a refusal),
 *                and each wake asks the caller's `mayWake` — THE PACE,
 *                `pacerFor(sender)`, persisted in the store, refunded when the
 *                wake did not go out.
 *   REPORTS      `reportsForTurn(cid, budget)` = the next-turn reports for one
 *                conversation (agent-routes calls it on a turn of ANY origin —
 *                lane stash-any-turn, 2026-10-05; a turn nobody typed passes
 *                `aside` and its head carries ASIDE_LINE, the echo guard as
 *                words) and `commitReports` stamps `reportedUpTo` per (group,
 *                member) — at render, the accepted-lost stance every other
 *                injection marker takes. A successful wake stamps it too, so a
 *                woken member is never handed the same message again — and
 *                WHILE a wake is on its way (`flights`) that group sits
 *                out the member's reports: the woken turn asks prompt-context
 *                before the post resolves, and its frame already carries them.
 *   BROADCAST    every change pushes `channel-groups-updated` {changed, groups,
 *                messages?} — the recomputed list, never a dirty bit.
 *   CARDS        (lane group-report-card, the owner 2026-09-28: "怎么在那个对话里
 *                看不到你发了消息？") a report handed to a member's turn is SEEN in
 *                that member's chat: every mark `reportsForTurn` returns carries
 *                the CARDS of the messages its report showed (src/group-card.js —
 *                sender, the words the member was shown, the group, "… and N
 *                more" on the oldest), and `commitReports` emits them through
 *                THE ladder's card door (`deliver.emitPeerCard`, kind 'group')
 *                before it stamps a marker. A wake's post carries `group` to the
 *                ladder, whose own card says the same. The door keys a card by
 *                (group, record instant): a message carded once is never carded
 *                again in that conversation.
 *   PENDING      `reportsForTurn(cid, {preview:true})` commits nothing and adds
 *                `pending` = every group message waiting for that member's next
 *                turn (the stash strip above the composer lists them — src/server/
 *                stash-handover.js), memoised against the facts it reads; every
 *                change that can move it calls `onPending()` (the strip's
 *                re-publish).
 *   FATE         (lane pair-group-fate, B-7d1e) a conversation that ENDED — the
 *                sidebar archive, or gone (no transcript) — is the store's `ended`
 *                ledger {cid: {why, at}} (groups.json, the same door); the view's
 *                member rows carry it, so `deliveryOf` reads undeliverable.
 *                WHO RUNS HAS NOT ENDED: a resume leaves the archive's mark
 *                where it is, so the ledger alone does not say it. `endedOf` is
 *                the ONE question of every door, and it asks the live roster
 *                behind the row; `endWritten` is the row, for the sweep.
 *                `onConversationEnded` CLOSES a pair (a `closed` record the sender's
 *                next report carries ONCE), a multi-member group only gets an
 *                `ended` line; `sweepEnded` re-judges every member at boot / on
 *                every archive through the wiring's `liveness` reader. An await
 *                (B-eba8, `send --await`) is `g.awaits[vendorId]`, its wake the SAME
 *                `wake()` (spendReason peer-message — no new producer).
 */
const { pauseDoorsOf } = require('../channel-store.js');   // B-f276 A2: THE ONE DOOR WRAPPER (both engines)
const crypto = require('crypto');
const { isPress } = require('../write-origin.js');   // lane owner-press-attended r2: the owner's wake is attended only on its door's press
const OF = require('./owner-facts.js'); // lane agent-context-owner-facts (B-7960): a time the owner or an agent reads is in the owner's zone, named
const G = require('../channel-groups.js');
const STARTS = require('./room-starts.js');   // row B-5418: a stopped member is started by what the person writes to it in a group of its team
const ANSWERS = require('./room-answers.js'), ROOM_OWED = require('../room-owed.js');   // row B-5418: what a member owes the person there, and where the last words of its turn go
const ROOM = require('../team-room.js');   // PURE (row B-5418): the room of a team, whose members are the team's
const TALK = require('../team-talk.js');   // PURE (row B-5418): how much the members of a team write to each other
const dayIn = (ms) => require('../zone-days.js').daysOf(OF.zone().zone || 'UTC').at(ms).day;   // (a day of these counts is the owner's)
const GC = require('../group-card.js');
const GT = require('../group-tails.js');   // the newest records of each group's log, kept in memory
const UNCONFIRMED_MS = require('../turn-carry.js').LIMITS.claimBoundMs;   // B-0ec4: how long an answer nobody confirmed may still be
const DW = require('../delivery-wake.js');   // the manager design's piece 7: which wake of a stopped member is OWED a resume
const { makeRecord, inertFrames } = require('../channel-record.js');
const { toAgentText: agentText } = require('../peer-text.js');   // verify r1 F3: a group's name on its way out (view)
const { isPictureWhy, isCapWhy, isHoldWhy } = require('../spend-authorizer.js'), { packetAt } = require('./spend-guard.js');   // B-54e3 c3a: the two waits for what the hub knows of who pays
const DM = require('../dispatch-model.js');   // lane worker-dispatch verify r1 ②: the dispatch ledger's windows (PURE)
const belt = require('../agent-output-belt.js'); // lane agent-output-sinks: the sink belt — a group message a peer / the disk sees never carries a credential in the clear
// B-4f7f (主开发 r2804): THE SENDER IS TOLD how many spans the scrub changed — the belt's marks in what is kept that the sender's own
// text did not already carry (a count, never the words)
const { REDACTED } = require('../secret-shapes.js');
const marksIn = (t) => String(t == null ? '' : t).split(REDACTED).length - 1;
const msgAcl = require('../msg-acl.js');
const { conversationOf } = require('../task-membership.js');
const GM = require('../grant-model.js');   // B-96a4: who shares a Task Group is the grant model's answer
// "Clear content…" (2026-09-28): the replacement record, the fold every reader applies, the clear itself
const RC = require('../record-clear.js');

const WAKE_BUDGET = 4096;       // one wake's report (it rides its own turn, not the 10 KiB injection)
// THE ECHO GUARD AS WORDS (lane stash-any-turn): the next-turn reports ride a turn nobody typed too — once, under the
// head, the agent is told they are an aside to this turn's task (agent-facing: English only)
const ASIDE_LINE = "(these arrived while you were handling something else — answer each group in its own group; do not fold them into this turn's task)";
const TURN_BUDGET = 4096;       // every group report on ONE user turn together
const MIN_REPORT_ROOM = 320;    // below this a report waits for the next turn rather than arrive as a stub
const TEXT_MAX = 16 * 1024;
const LOG_READ = 2000;
// B-b17f: the boot warm-up reads a group's log in windows this size, each parsed in its own turn of the loop
const WARM_WINDOW_BYTES = 64 * 1024;
// B-b17f's remainder cure (主开发 21:43Z, should 1): ONE group's warm read that has not settled after this long never holds the
// warm-up — that group stays «not counted yet» (said once, by name) and is counted when its read lands; the others go on
const WARM_READ_BOUND_MS = 10000;
// HOW LONG ONE THAT CAN WAIT WAITS for a group's log that memory does not hold (logsReady; the turn's hook has its own, shorter bound): a wake, an owed one, the end of a
// conversation. A post waits less: its line is written, and what is not counted yet is told at the landing. Past it the log is refused by name, as one that cannot be read
const LOG_WAIT_MS = 20000, POST_LOG_WAIT_MS = 2000;
const LATE_WAKE_MS = 30000;     // …and a wake it was to carry is owed: asked again this much later (owedLate)
const PAGE_WAIT_MS = 10000;     // …and a page that is asked for, under the fifteen seconds its asker waits (vibespace-msg)
const WAKE_BEHIND_MS = 30000;   // a wake stands behind the one before it to the same member no longer than this (each has bounds of its own)
const LANDED_TELL_MS = 1000, LANDED_TELL_MAX = 8;   // the logs that land one behind another are told together: at most so far apart, and so many (shownLog)
const READ_MAX = 200;
const LAST_TEXT_MAX = ROOM.LINE_MAX;
const WAITING_NAMED = 3;        // the trailer names at most this many waiting groups, then counts
const PENDING_TEXT_MAX = 400;   // a waiting message's words as the strip previews them (its first line is what shows)
// lane ci-351-reds (2026-10-24 — the boot's listen tick measured 255 ms of main-thread CPU against the 250 ms law): the boot
// asks the ended-sweep INSIDE the listen callback (server.js noteUserState); its per-member liveness pass (a transcript
// lookup each) was 68 ms of that one tick. It now starts on a LATER loop turn and hands the loop back every
// SWEEP_SLICE_MS (the real clock, never the injected `now`); the verdicts are the same. TWO immediates: one queued from a
// poll-phase callback runs in that same loop iteration (no timer between) — the second lands past the next timers phase.
const SWEEP_SLICE_MS = 20;
const nextTurn = () => new Promise((r) => setImmediate(() => setImmediate(r)));
const sliceClock = () => performance.now();
const WAITING_NAME_BYTES = 40;
// a log read asks for this many records more than it shows when the group holds cleared
// records (their replacement records are dropped by the fold) — bounded, so a group
// with thousands of clears never turns one page into a whole-log read
const REPLACEMENT_READ_MAX = 5000;
/** A group name clipped to WAITING_NAME_BYTES (UTF-8, never mid-character). */
function clipName(name) {
  const v = String(name);
  if (Buffer.byteLength(v, 'utf-8') <= WAITING_NAME_BYTES) return v;
  const cps = Array.from(v);
  let out = '';
  for (const c of cps) { if (Buffer.byteLength(out + c, 'utf-8') + 3 > WAITING_NAME_BYTES) break; out += c; }
  return out + '…';
}

function create({
  store,
  dataDir = null,   // lane agent-output-sinks: the belt finds the vault from here (the hub's data dir, parent of channels/)
  deliver = null,
  broadcast = () => {},
  now = () => Date.now(),
  log = console,
  warmReadBoundMs = WARM_READ_BOUND_MS,   // B-b17f's remainder cure: a seam for the leg (a never-settling read, a short bound)
  tailsBytes = GT.TAILS_BYTES, tailsLateMs = GT.LATE_MS, tailsClock = undefined, logWaitMs = LOG_WAIT_MS, pageWaitMs = PAGE_WAIT_MS, wakeBehindMs = WAKE_BEHIND_MS,   // seams for the legs: the kept logs' bound, when a read of one is late and by which clock, how long a wake and a page wait for one, how long a wake stands behind another
  onWarmed = null,   // B-b17f's remainder cure: the warm-up's END, told (a seam for the legs — the end is said only when a reader got null)
  // `() => [{cid, name, groups[], inherited, groupsIn?, reachability}]` (roster-pass) — the live agent sessions
  // (the wiring's liveSessions). Reach and names are asked of THIS, per call. `inherited` is read above `groups`, a group still asked
  // about plain among them: of a row that leaves out one above THAT group the model's word here is a final «left out», in the agent's own
  // list (agent-routes `_msgEndpoints`, over the marked groups) «still being read». The level is the same; a door that comes to say why takes the list's word
  roster = () => [],
  // the .197 integration: the copies of a cleared group message OUTSIDE the engine — the group cards' rings
  // (lane group-report-card) — `(groupId, keys)` with THE KEY `<group>:<record instant>` per cleared record
  onCleared = () => {},
  // Task Group externalVisibility (msg-acl's group setting)
  groupSetting = () => 'none',
  rand = () => crypto.randomBytes(4).toString('hex'),
  // the WAKE PACE's clock (real time by default — the pace is about billed
  // turns in the world, never the injected record clock `now`)
  paceClock = () => Date.now(),
  // lane group-report-card: something that moves a member's waiting group
  // messages happened (a post, a membership / notify change, a marker) — the
  // stash strip's re-publish (server.js → stash-handover `changed()`, debounced)
  onPending = () => {},
  // lane pair-group-fate: `(cid) → {state: running|stopped|archived|gone}` — the wiring's ONE liveness reader (the live
  // roster, the sidebar's archived list, the transcript on disk); asked by `sweepEnded` only, never per view
  liveness = () => null,
  awaited = () => false,   // …and of one that does not run: may it be back in a moment (a Restart), or as this start of the hub meets its record? Then its row in the ledger is no end
  putAway = () => false,   // …and has the person archived it, by their list's own mark? Asked by `startsFor` alone: in the minute after its stop it reads as stopped, and what is written to it starts nobody
  // lane paced-wake-retry (P12): the For-you door. Sign-in off, the owner holds «sent when the window ends» too, and has no conversation to be told in
  userTodos = null,
  idChanges = null,   // row B-f2a0: the list of the conversations' changed ids (src/server/id-changes-store.js)
  teamsNow = () => [],   // row B-5418: every team there is, for their rooms → [{ id, title, away, members: [conversation id] }] | null while the Task Groups are not read
  leadNow = () => null,   // row B-5418: (team) → the conversation that leads it | null; memberKey: (conversation id) → its session key in its team | null (src/server/team-facts.js)
  memberKey = () => null,
  heldKeys = () => require('./member-holds.js').heldKeys(),   // whoever is on hold in its team now → [session key]
  endsHold = (cid) => require('./member-holds.js').wrote(null, cid),   // …and the user wrote to that one alone: its hold is over
  speaksFirst = () => null,   // row B-5418: (team, conversation id) → may it speak to the person unasked | null: nobody can say now (src/server/team-facts.js)
  sessionAt = () => null,   // row B-5418: (the id of a live session here) → that session | null: its chat's list and when the person last wrote in it (src/server/room-answers.js)
  savedName = () => null,   // row B-5418: (conversation id) → what the person called that member of a team | null; asked for one that is stopped
  startMember = null,   // row B-5418: (session key, name) → started, and its agent takes messages (src/server/room-starts.js roadOver); null: nobody is started
  teamOf = () => null,   // row B-5418: the living team a conversation is of (the Task Groups' store), for the counts of who writes to whom in it (src/team-talk.js)
} = {}) {
  if (!store || !store.groups) throw new Error('groups-engine: a channel store with the groups family is required');
  const A = G.GROUP_ADAPTER_ID;
  let seq = 0;

  const live = () => { try { return (roster() || []).filter((s) => s && s.cid); } catch (e) { log.warn && log.warn('[groups] roster threw:', e && e.message); return []; } };
  // lane roster-per-pass: the wiring hands a roster that is built ONCE per pass (src/server/roster-pass.js) and carries the
  // pass's own index — a lookup, never a rebuild; a plain roster function (a drill's) keeps the old find
  const sessionOf = (cid) => {
    if (typeof roster.sessionOf !== 'function') return live().find((s) => s.cid === cid) || null;
    try { return roster.sessionOf(cid); } catch (e) { log.warn && log.warn('[groups] roster threw:', e && e.message); return null; } // as live() answers a throw
  };
  const all = () => store.groups.live().groups;
  /** is this member on hold in its team now? One reading for all that one turn of the loop asks: every list of the groups asks it of each member */
  let heldTold = null; const isHeld = (cid) => { if (!heldTold) { try { heldTold = new Set((heldKeys() || []).map(conversationOf)); } catch { heldTold = new Set(); } queueMicrotask(() => { heldTold = null; }); } const c = conversationOf(cid); return !!c && heldTold.has(c); };
  /** WHAT THE USER SAYS TO ALL PASSES OVER WHOEVER IS ON HOLD (the rule of the team's own box, r19835): it does not end the hold and no turn is begun or owed for it, for a word of thanks would bring each of them back to work. It stands in
   *  the group, and that member reads it with its next turn. Named by itself (G.namesAlone) it gets it, and the hold is over */
  const passesHeld = (g, member, rec) => !!(rec && rec.author && rec.author.id === G.OWNER) && !G.namesAlone(g, member, rec) && isHeld(member);
  // B-f276 A2 (主开发 r487): A HELD FAMILY PAUSES EVERY READER OF IT — the agent groups read groups.json, wake-pace.json and
  // dispatch-ledger.json; any one held (its read failed: empty in memory) pauses this engine through THE ONE PAUSE (the store's
  // heldOf): no wake granted over floors nobody read, no dispatch (MONEY: a ledger row that cannot be written is a second billed
  // wake after the next start), no «no such group» over a list nobody read — every door refused BY NAME (store-blocked, 503).
  const GROUP_FAMILIES = Array.isArray(store.groupFamilies) ? store.groupFamilies : [];   // the store names its own files (record-clear)
  const groupsPaused = () => !!(store.heldOf && store.heldOf(GROUP_FAMILIES).length);
  const groupsPausedWords = () => `the agent groups are paused: ${(store.heldOf && store.heldOf(GROUP_FAMILIES)[0]) || 'a file of theirs'} could not be read — nothing is sent until it reads again`;
  const groupsPausedError = () => { const e = new Error(groupsPausedWords()); e.code = 'store-blocked'; e.status = 503; e.paused = true; return e; };
  const groupsPausedAnswer = () => ({ ok: false, code: 'store-blocked', paused: true, error: groupsPausedWords() });
  let groupsPausedSaid = false;
  // B-f276 1c follow (its round whfrsuwsp lens 2, 主开发 r1588 (4)): a conversation that ENDED while a group family was held was dropped
  // by the paused end door (its held frames kept, its rows un-ended, the wiring's signature taken over the empty answer) — the END
  // SWEEP runs again once the families read, as the orphan scan does; armed once a hold
  let endsOwed = false;
  const endsAtLift = () => { if (endsOwed || !store.whenRead) return; endsOwed = true; store.whenRead(GROUP_FAMILIES, () => { endsOwed = false; sweepEnded().catch((e) => (log.warn || log.log || (() => {})).call(log, `[groups] the end sweep after the lift failed: ${(e && e.message) || e}`)); }); };
  const sayPausedDoor = (door) => { sayGroupsPaused(); if (door === 'onConversationEnded' || door === 'sweepEnded') endsAtLift(); if (door === 'settleRooms') roomsAtLift(); };
  const sayGroupsPaused = () => { if (groupsPausedSaid) return; groupsPausedSaid = true; (log.warn || log.log || (() => {})).call(log, `[groups] ${groupsPausedWords()}`); if (store.whenRead) store.whenRead(GROUP_FAMILIES, () => { groupsPausedSaid = false; }); };   // N7: said again after a lift
  // lane roster-per-pass: a synchronous pass over groups / members reads ONE roster (checked once at its start —
  // src/server/roster-pass.js); a plain roster function (a drill's) has no passes: each read is its own
  const inPass = (fn) => (typeof roster.pass === 'function' ? roster.pass(fn) : fn());
  const getGroup = (id) => (G.isGroupId(id) ? all()[id] || null : null);
  /** ROW B-3a0a: THE MEMBER AN ID MEANS NOW — the ladder, a hook's confirm and a parked wake answer under the id their words were handed to, and that conversation may have
   *  gone on under another one since. `at` = the place in the group those words end at (their mark), never the moment the answer comes: whoever opened the old id again since
   *  is another conversation, and holds no words that end before the change (the model's memberNow) */
  const nowOf = (gid, id, at) => { const g = getGroup(gid); return g ? G.memberNow(g, id, at) : id; };
  const rowAt = (g, id, at) => (g ? G.memberOf(g, G.memberNow(g, id, at)) : null);
  /** …and what this process keeps by an id is asked under every id the member had: what is out is given back under the name it was taken by */
  const idsOf = (g, member) => [member, ...G.wasOf(g && G.memberOf(g, member)).map(([id]) => id)];
  /** THE LEDGER'S ROW as it is written, of one that runs too: for the sweep, which keeps the ledger. Every other reader asks `endedOf` */
  const endWritten = (cid) => { const e = (store.groups.live().ended || {})[cid]; return e && G.ENDED_WHYS.includes(e.why) ? { why: e.why, at: Number(e.at) || null } : null; };
  /** HAS IT ENDED — THE ONE QUESTION OF EVERY DOOR: a row in the ledger, of one that does not run. A resume does not take the archive's mark back (the person's own on the page neither), and the row
   *  stands until a sweep takes it off: whoever asked the row alone refused every message to a conversation that read them (B-7d1e's fate, turned on one that lives) */
  const endedOf = (cid) => { const e = endWritten(cid); if (!e || sessionOf(cid)) return null; if (!awaited(cid)) return e; inDoubt.add(cid); return null; };
  const inDoubt = new Set();   // …whose row was read as no end while it may be back: the pages hear of it again once it is known (sweepEnded)
  // the liveness the PURE rules read in the engine (the await table): live roster ⇒ running, the ledger ⇒ ended, else stopped
  const livenessNow = (cid) => { if (sessionOf(cid)) return { state: 'running' }; const e = endedOf(cid); return e ? { state: e.why, at: e.at } : { state: 'stopped' }; };

  /** msg-acl's level of `to` as seen from `by` (the owner reaches everyone live). */
  function reach(by, to) {
    const target = sessionOf(to);
    if (!target) return 'none';
    if (by === G.OWNER) return 'messageable';
    const sender = sessionOf(by);
    return msgAcl.levelFor({ cid: target.cid, groups: target.groupsIn || target.groups || [], reachability: target.reachability || null, inherited: target.inherited, speaksIn: target.speaksIn }, sender ? sender.groups || [] : [], groupSetting, sender ? sender.speaksIn || [] : []);   // shown by the groups its start has settled (row B-16eb); the groups above all of its groups show nobody, and leave out (row B-96a4)
  }
  /** verify r1 ④ (lane worker-dispatch): `by` and `to` BOTH belong to one Task Group — a compaction of another
   *  conversation is a Task-Group act (the owner put them in one group as co-workers), never an opened-reach one
   *  (`reachability`/`externalVisibility` let an agent MESSAGE a conversation, not wipe its context). */
  function sharesGroup(by, to) {
    if (!by || !to || by === to) return false;
    const a = sessionOf(by), b = sessionOf(to);
    if (!a || !b) return false;
    return GM.sharesGroup(a.groups, b.groupsIn || b.groups);   // B-96a4: by living groups: an archived one joins nobody; row B-16eb: nobody reaches in by a start that is still asked about (roster-pass reachedIn)
  }
  /** THE DISPATCH LEDGER (verify r1 ②, lane worker-dispatch): what each brief (its key = sha256 of sender | worker |
   *  text, minted by src/server/worker-dispatch.js) already did — `compactAt` the instant `/compact` was typed for it,
   *  `deliveredAt` the instant it was posted into the worker's group. Persisted (the store's dispatch-ledger.json), so
   *  a retry after a restart REPLAYS (the PURE rule: DM.replayVerdict) instead of compacting and waking again. Pruned
   *  to the model's longest window on every write. */
  const dispatchLedger = {
    get(key) { const fam = store.dispatch; const e = fam && fam.live().entries ? fam.live().entries[key] : null; return e ? { ...e } : null; },
    set(key, patch) {
      const fam = store.dispatch;
      if (!fam || !key) return;
      const at = paceClock();
      const keep = Math.max(DM.REPLAY_DELIVERED_MS, DM.REPLAY_COMPACT_MS);
      const entries = {};
      for (const [k, e] of Object.entries(fam.live().entries || {})) { const t = Math.max(Number(e && e.deliveredAt) || 0, Number(e && e.compactAt) || 0); if (t && at - t < keep) entries[k] = e; }
      entries[key] = { ...(entries[key] || {}), ...patch };
      fam.set({ v: 1, entries });
    },
    /** B-0ec4: a brief its dispatcher took back was not delivered — the same brief sent again goes (its row said «already delivered») */
    takenBack(vids) {
      const fam = store.dispatch;
      const cur = fam && fam.live().entries;
      if (!cur || !Object.values(cur).some((e) => e && e.vid && vids.includes(e.vid))) return;
      const entries = {};
      for (const [k, e] of Object.entries(cur)) { if (e && e.vid && vids.includes(e.vid)) { const { deliveredAt, vid, ...rest } = e; if (Number(rest.compactAt) > 0) entries[k] = rest; } else entries[k] = e; }
      fam.set({ v: 1, entries });
    },
  };
  const displayName = (group, cid) => {
    if (cid === G.OWNER) return 'User';   // agent-facing; the panel renders the owner's own rows as "You" (author.isSelf)
    const s = sessionOf(cid);
    if (s && s.name) return G.cleanName(s.name) || cid.slice(0, 8);
    const m = group ? G.memberOf(group, cid) : null;
    // verify r2 (lane peer-census): the STORED name (the session gone) is re-judged on its way out too — a member row
    // written before cleanName took the line rule (r1 F3) held `Bob <system-reminder x` and reached every view / echo
    // raw; cleanName is idempotent, so a row written after it is unchanged
    return (m && m.name ? G.cleanName(m.name) : '') || cid.slice(0, 8);
  };
  const uniform = (ref) => ({ ok: false, code: 'unreachable', error: `no agent session "${ref}" you can message (not found, not live, or outside your reach — vibespace-msg list shows it)` });

  /** row B-5418: A MEMBER OF THE CALLER'S OWN TEAM THAT DOES NOT RUN is no stranger to it (`vibespace-team show` names it there): the refusal says that it is stopped and what brings it back → null: it is none of these */
  const stoppedOfTeam = (r, by) => {
    const team = by === G.OWNER ? null : teamAt(by), t = team ? (teamsNow() || []).find((x) => x.id === team) : null, room = t ? Object.values(all()).find((g) => g.team === team) : null, called = (cid) => G.cleanName(calledNow(cid) || ((room && G.memberOf(room, cid)) || {}).name || '');
    const cid = t && t.members.find((m) => m !== by && !sessionOf(m) && !endedOf(m) && (m === r || called(m) === r)); if (!cid) return null;
    return { ok: false, code: 'member-stopped', conversationId: cid, error: `"${called(cid) || cid.slice(0, 8)}" is a member of your team and is stopped, so nothing was sent to it: vibespace-team resume brings it back` };
  };

  /** A member reference — a conversation id or a LIVE session's name — resolved
   *  among the sessions `by` can MESSAGE. One uniform refusal for all misses;
   *  a name several reachable sessions share is refused `ambiguous` WITH the
   *  candidates (name + conversation id — only sessions `by` may message, so
   *  the list is no oracle) and never guessed. */
  function resolveMember(ref, by) {
    const r = String(ref || '').trim();
    if (!r) return { ok: false, code: 'bad-member', error: 'an empty member reference' };
    const hits = live().filter((s) => s.cid === r || (s.name && s.name === r));
    // …AND ONE THAT WAS CALLED SO UNTIL A MOMENT AGO (src/server/called.js, a day): whoever writes by the old name has that one in mind. Found by it where nobody else is called so now; where somebody is, neither is picked, and both are named
    const once = hits.some((s) => s.cid === r) ? [] : live().filter((s) => s.cid !== by && Array.isArray(s.was) && s.was.includes(r) && msgAcl.canMessage(reach(by, s.cid)));
    if (!hits.length && by === G.OWNER && G.isCid(r) && teamAt(r)) return { ok: true, cid: r, name: calledNow(r) || null };   // row B-5418: the person takes a stopped member of a team into a group too; what is written there starts it
    const ok = hits.filter((s) => s.cid !== by && msgAcl.canMessage(reach(by, s.cid)));
    if (once.length) {
      const both = [...ok, ...once]; if (both.length === 1) return { ok: true, cid: both[0].cid, name: both[0].name || null };
      const candidates = both.map((s) => ({ name: s.name || null, conversationId: s.cid }));
      return { ok: false, code: 'ambiguous', candidates, error: `"${r}" was the name of ${once.map((s) => `${s.cid} (now "${G.cleanName(s.name || '')}")`).join(' and of ')} until today${ok.length ? `, and ${ok.map((s) => s.cid).join(', ')} is called that now` : ''}: nothing was sent; name one by its conversation id` };
    }
    if (hits.some((s) => s.cid === by) && !ok.length) return { ok: false, code: 'self', error: 'that is this session' };
    if (!ok.length) return (!hits.length && stoppedOfTeam(r, by)) || uniform(r);
    if (ok.length > 1) {
      const candidates = ok.map((s) => ({ name: s.name || null, conversationId: s.cid }));
      return { ok: false, code: 'ambiguous', candidates, error: `ambiguous name "${r}" — ${ok.length} sessions you can message are called that: ${candidates.map((c) => c.conversationId).join(', ')}; name one by its conversation id` };
    }
    return { ok: true, cid: ok[0].cid, name: ok[0].name || null };
  }

  /** A group reference — its id, or its name among the groups `by` belongs to
   *  (the owner: every group). A group `by` is not in answers exactly like a
   *  group that does not exist. */
  function resolveGroup(ref, by, { archived = false } = {}) {
    const r = String(ref || '').trim();
    const mine = (g) => by === G.OWNER || !!G.memberOf(g, by);
    const nf = { ok: false, code: 'not-found', error: `no group "${r}" you belong to (vibespace-msg groups lists yours)` };
    if (!r) return nf;
    if (G.isGroupId(r)) { const g = getGroup(r); return g && mine(g) && (archived || !g.archivedAt) ? { ok: true, group: g } : nf; }
    const hits = Object.values(all()).filter((g) => !g.archivedAt && !g.alone && mine(g) && g.name === r);
    if (!hits.length) return nf;
    if (hits.length > 1) return { ok: false, code: 'ambiguous', candidates: hits.map((g) => ({ name: g.name, groupId: g.id })), error: `ambiguous group name "${r}" — ${hits.length} of your groups are called that: ${hits.map((g) => g.id).join(', ')}; name one by its id` };
    return { ok: true, group: hits[0] };
  }

  /** `send <to>`'s ONE resolution (2026-09-23 verifier: a group NAMED like a
   *  session silently took `send <agent>`). An id is never ambiguous — `g-…`
   *  is a group, a live conversation id is that session. A bare NAME that is
   *  both one of `by`'s groups and a session `by` may message is refused
   *  `ambiguous` with BOTH candidates, never guessed.
   *  → {ok, kind:'group', group} | {ok, kind:'agent', cid, name} | a refusal. */
  function resolveTarget(ref, by) {
    const r = String(ref || '').trim();
    const g = resolveGroup(r, by);
    if (G.isGroupId(r)) return g.ok ? { ok: true, kind: 'group', group: g.group } : g;
    if (!g.ok && g.code === 'ambiguous') return g;   // two of MY groups share the name — never fall through to a session lookup
    const m = resolveMember(r, by);
    if (m.ok && m.cid === r) return { ok: true, kind: 'agent', cid: m.cid, name: m.name };
    if (g.ok && (m.ok || m.code === 'ambiguous')) {
      const candidates = [{ name: g.group.name, groupId: g.group.id }, ...(m.ok ? [{ name: m.name || null, conversationId: m.cid }] : m.candidates)];
      return { ok: false, code: 'ambiguous', candidates, error: `ambiguous name "${r}" — it is one of your groups (${g.group.id}) AND a session you can message (${candidates.filter((c) => c.conversationId).map((c) => c.conversationId).join(', ')}); name one by its id` };
    }
    if (g.ok) return { ok: true, kind: 'group', group: g.group };
    return m.ok ? { ok: true, kind: 'agent', cid: m.cid, name: m.name } : (endedRefusal(r, by) || m);
  }

  /** A member of THIS group by conversation id or display name. A name two
   *  members share is refused `ambiguous` with the candidates, never the
   *  first match (2026-09-23 verifier: kick / notify acted on whichever came
   *  first). → {ok, member} | a refusal. */
  function memberRef(group, ref) {
    const r = String(ref == null ? '' : ref).trim();
    const byId = group.members.find((m) => m.member === r);
    if (byId) return { ok: true, member: byId.member };
    const hits = group.members.filter((m) => displayName(group, m.member) === r);
    if (!hits.length) return { ok: false, code: 'not-member', error: `"${r}" is not a member of "${group.name}"` };
    if (hits.length > 1) {
      const candidates = hits.map((m) => ({ name: displayName(group, m.member), conversationId: m.member }));
      return { ok: false, code: 'ambiguous', candidates, error: `ambiguous member "${r}" — ${hits.length} members of "${group.name}" are called that: ${candidates.map((c) => c.conversationId).join(', ')}; name one by its conversation id` };
    }
    return { ok: true, member: hits[0].member };
  }

  /** `taken` (B-0ec4) = the records whose take-back this reader draws; null = the whole index, for the engine's own readers (`get`) */
  function view(g, taken = []) {
    const tb = G.takenBackOf(g, taken || Object.keys(g.takenBack || {}));
    return {
      // verify r1 F3 (lane peer-census): the name leaves the store through the belt — a group named before the line
      // rule (or by any writer that skipped cleanName) is judged on its way out, like every member name (displayName)
      id: g.id, name: g.alone ? displayName(g, g.members[0].member) : agentText(g.name, { kind: 'line', max: G.NAME_MAX * 4 }), ...(g.team ? { team: g.team } : {}), ...(g.alone ? { alone: g.alone, backend: g.backend || 'claude' } : {}), ...(answerNew(g) ? { answered: true } : {}), ...(typeof g.person === 'boolean' ? { person: g.person } : {}), ...(g.of && !G.outNow(g) ? { of: g.of } : {}), ...(G.ofOneTeam(g) ? { taker: takerIn(g) } : {}), pair: g.pair ? g.pair.slice() : null, createdBy: g.createdBy, createdAt: g.createdAt,
      archivedAt: g.archivedAt || null, lastAt: g.lastAt || g.createdAt, lastText: g.lastText || '', lastRaw: g.lastRaw || null, lastCleared: !!g.lastCleared, // lastCleared: the last line IS the cleared sentence (a client words it)
      // lane group-pending (2026-10-01): the member's report MARKER rides the view — the window's line under every
      // message ("waiting for beta's next turn" / "read by beta") and the CLI's trailing clause are judged off it
      // (PURE G.deliveryOf); it was a private fact before, so a message handed over looked exactly like one waiting
      members: g.members.map((m) => ({ member: m.member, name: displayName(g, m.member), notify: m.notify, joinedAt: m.joinedAt, invitedBy: m.invitedBy, live: !!sessionOf(m.member), ...(isHeld(m.member) ? { held: true } : {}), ...(G.ofOneTeam(g) && inTerminal(m.member) ? { terminal: true } : {}), ended: endedOf(m.member), ...(G.wasOf(m).length ? { was: m.was.slice(), wasAt: m.wasAt.slice() } : {}), ...(m.had ? { had: m.had.map((x) => x.slice()) } : {}), ...(Array.isArray(m.queued) && m.queued.length ? { queued: m.queued.map((q) => ({ ...q })) } : {}), ...(ROOM_OWED.askedOf(m).length ? { asked: ROOM_OWED.askedOf(m).map((x) => ({ ...x })) } : {}), ...startOf(g, m.member), reportedUpTo: Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : null, reportedAt: Number.isFinite(m.reportedAt) ? m.reportedAt : null })),
      // lane pair-group-fate: a pair closed because its other member ended; B-eba8: the awaits' states (read's clause, the window's line)
      closed: g.closed ? { member: g.closed.member, why: g.closed.why, at: g.closed.at } : null,
      awaits: g.awaits && typeof g.awaits === 'object' ? JSON.parse(JSON.stringify(g.awaits)) : {},
      ...(tb ? { takenBack: tb } : {}),   // B-0ec4: whose copy was taken back — deliveryOf's own fact, the window's line and the CLI's clause
    };
  }
  /** THE OWNER'S READ MARK (the panel's unread count, g3): the groups file's
   *  top-level `ownerRead {groupId: at}`, beside `groups` and written by the
   *  same door. A marker, not a fact: the count is DERIVED (records after the
   *  mark that the owner did not write), and a mark is moved only by a USER
   *  act — opening/touching the group's window (`markRead`) or the owner's
   *  own verb (`ownerSaw`, inside the verb's door). */
  const ownerReadOf = (gid) => { const m = store.groups.live().ownerRead; return (m && Number(m[gid])) || 0; };
  function ownerSaw(gr, g) {
    if (!gr.ownerRead || typeof gr.ownerRead !== 'object') gr.ownerRead = {};
    const to = Math.max(Number(g.lastAt) || 0, (g.said && g.said.at) || 0); if (to > (Number(gr.ownerRead[g.id]) || 0)) gr.ownerRead[g.id] = to;   // (`said`, row B-5418: the last answer in the talk with one member)
  }
  /** UNREAD, DERIVED ONCE AND KEPT (r2, 2026-09-23 verifier: every
   *  broadcast re-read every unread group's whole log — ~100 ms of main loop
   *  per agent post at 200 groups × 500 messages). The count for (group, who)
   *  is memoised against the two facts it depends on — `since` (the owner's
   *  read mark / the member's report marker) and the group's `lastAt` — and
   *  `appendIn`, the ONE door every log record passes, moves a memo whose
   *  lastAt it just advanced (+1 for a record `who` did not write). A moved
   *  marker or an unknown state recomputes from the log, so the memo can only
   *  be stale-free or absent: `list()`/`listFor()` read no log after the
   *  first count. The first count is warmed in the background after boot. */
  const unreadMemo = new Map();   // `${gid}|${who}` → {since, lastAt, n}
  // B-b17f's remainder (2.369.412): until the boot warm-up has PASSED a group, a reader never reads that group's log on the
  // loop — an owed count is null («not counted yet»). The release's readers counted every group the warm-up had not reached
  // from its log, synchronously, all in ONE turn (a page asking at the hub's start: every cold group's log at once). The
  // warm-up's end announces the list once when a reader was answered null. coldIds: the groups of the start, not yet passed
  let coldIds = null;
  const coldAsked = new Set();
  const stuckIds = new Set();   // the cure (should 1): groups whose warm read passed its bound and has not landed — cold until it does
  const flying = new Map();   // B-574d: gid → the instant of the line being written now (appendIn): on the disk perhaps, in the group's summary not yet
  // B-a354: a `mention` member counts only what reaches it (B-a354's rule, read through reachFor) — its mode is part of the memo's facts
  const modeOf = (g, who) => { const m = who === G.OWNER ? null : G.memberOf(g, who); return m ? m.notify : null; };
  function unreadFor(g, who, since, log = null) {   // `log` (B-b17f, the boot warm-up): the group's records already read
    const key = g.id + '|' + who;
    const lastAt = Number(g.lastAt) || 0;
    const mode = modeOf(g, who);
    const sig = mode === 'mention' ? reachSig(g, who) : '';
    // B-b17f's remainder: a COLD group's reader memoises nothing (the warm-up's count is the first memo) — an owed count is
    // null, «not counted yet»; nothing owed is 0 by the facts alone
    if (!log && ((coldIds && coldIds.has(g.id)) || stuckIds.has(g.id))) { if (!(lastAt > since)) return 0; coldAsked.add(g.id); return null; }
    if (!(lastAt > since)) { unreadMemo.set(key, { since, lastAt, mode, sig, n: 0 }); return 0; }
    const m = unreadMemo.get(key);
    if (m && m.since === since && m.lastAt === lastAt && m.mode === mode && m.sig === sig) return m.n;
    if (!log) {
      try { log = shownLog(g); } catch (e) { sayUnreadable(g.id, e); noteNotCounted(g.id, lastAt); return null; }   // r7157: a log not read is «not counted yet», never 0
      if (!log) return null;   // not in memory: being read off the loop, told at the landing
    }
    const take = unreceivedFor(g, who);
    const n = log.filter((r) => r.at > since && r.at !== flying.get(g.id) && !(r.author && r.author.id === who) && take(r)).length;
    unreadMemo.set(key, { since, lastAt, mode, sig, n });
    return n;
  }
  /** B-b17f: would unreadFor read the log for (g, who, since)? — its own test (the memo's since, lastAt, mode and sig) */
  function unreadOwed(g, who, since) {
    const lastAt = Number(g.lastAt) || 0;
    if (!(lastAt > since)) return false;
    if (notCounted.get(g.id) === lastAt) return false;   // r7390 (3): «not counted» at this newest time — unreadFor reads nothing
    const mode = modeOf(g, who), sig = mode === 'mention' ? reachSig(g, who) : '', m = unreadMemo.get(g.id + '|' + who);
    return !(m && m.since === since && m.lastAt === lastAt && m.mode === mode && m.sig === sig);
  }
  function bumpUnread(g, prevLastAt, at, author, rec = null) {
    for (const who of [G.OWNER, ...g.members.map((m) => m.member)]) {
      const e = unreadMemo.get(g.id + '|' + who);
      if (!e || e.lastAt !== prevLastAt) continue;
      e.lastAt = at;
      if (author !== who && at > e.since && (rec ? unreceivedFor(g, who)(rec) : e.mode !== 'mention')) e.n++;
    }
  }
  const memberSince = (m) => (Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1);
  const ownerUnread = (g) => { const read = ownerReadOf(g.id), n = G.personIn(g) ? unreadFor(g, G.OWNER, read) : 0; return answerNew(g, read) ? (n || 0) + (g.said.n || 1) : n; };   // row B-5418: a group the person is not in counts nothing for the person
  /** …each message to the person that stands in a member's own chat is one line of its room (src/team-room.js isNews), until the room or that chat is seen */
  const answerNew = (g, read = ownerReadOf(g.id)) => !!g.said && !g.said.seen && g.said.at > read;
  /** The OWNER's list (the panel, every broadcast): every group + its unread
   *  count for the owner. Agents read `listFor` (their own counts). */
  /** row B-5418: the one living team these conversations are all of. What they make among themselves is that team's (the model's `person` and `of`); null, also where nobody can say: the person is in it as in every group */
  const teamAt = (cid) => { try { return teamOf(cid) || null; } catch { return null; } }, amongTeam = (ids) => { const t = ids.length > 1 ? teamAt(ids[0]) : null; return t && ids.every((c) => teamAt(c) === t) ? t : null; };
  /** …and who takes what the person writes in this one naming nobody (the model's takerOf), as its team stands now */
  const takerIn = (g) => { if (!G.ofOneTeam(g)) return null; let lead = null; try { lead = leadNow(g.team || g.of || teamOf(((g.members || [])[0] || {}).member)); } catch { /* nobody can say who leads: whoever made it takes it, or nobody */ } return G.takerOf(g, lead); };
  const roomStarts = STARTS.create({ startMember, changed: (gid) => announce([gid], null, null, { pending: false }), notice: (m) => broadcast(m), now, log: (m) => (log.info || log.log || (() => {})).call(log, m) });
  /** ROW B-5418: A MEMBER OWES THE PERSON AN ANSWER in a group of its team until it gives one there, or its turn ends (the rule: src/room-owed.js; the end of a turn: src/server/room-answers.js) */
  const answers = ANSWERS.create({ groups: all, aloneOf: (cid) => { const t = teamAt(cid), g = t ? ROOM.aloneOf(all(), t, cid) : null; return g && !g.archivedAt ? g : null; }, speaks: (cid) => { try { return speaksFirst(teamAt(cid), cid); } catch { return null; } }, append: (g, line) => appendIn(g, line), changed: (gids, recs) => announce(gids, recs), textMax: TEXT_MAX, now, warn: (m) => (log.warn || log.log || (() => {})).call(log, m),
    held: (run) => groupsPaused() && !!store.whenRead && (store.whenRead(GROUP_FAMILIES, run), true),
    update: async (fn) => { let out = null; await store.groups.update(async (gr) => { out = await fn(gr); return out.groups.length ? out : store.groups.unchanged; }); return out; } });
  const chatOf = (cid) => { const s = sessionOf(cid); return s && s.webuiId ? sessionAt(s.webuiId) : null; };
  /** does it run in a terminal? Nobody hears a turn end there, so its last words go nowhere by themselves */
  const inTerminal = (cid) => { const s = chatOf(cid); return !!s && s.mode === 'terminal'; };
  /** may what goes to it now come into a turn that runs? Where nobody knows (the hub began again meanwhile), yes: its chat's list is asked then (src/room-owed.js seenAt). Claude Code alone takes a message so: whatever goes over a wrapper's own road waits there for the turn's end */
  const midTurn = (cid) => { const s = chatOf(cid); return !!s && s.mode === 'chat' && (s._isStreaming === true || s._turnStateSeen !== true); }, wentInto = (r, ran) => r.intoTurn === true || (ran && r.lane !== 'rpc-queue');
  /** its agent took lines in there, and that is written: was the turn that carried them over before? */
  const tookLate = (gid, member) => { if (!G.ofOneTeam(getGroup(gid))) return; answers.takenLate(member, chatOf(member)).catch((e) => (log.warn || log.log || (() => {})).call(log, `[groups] a turn that had ended before was not read for the room ${gid} (${(e && (e.code || e.name)) || 'an error'})`)); };
  const forAgent = (rows) => rows.map((r) => ({ id: r.id, name: agentText(r.group.name, { kind: 'line', max: G.NAME_MAX * 4 }) }));
  /** what its agent is told of that beside the lines a turn is about to carry (`upTo`: { group id: up to where }) → { words, apart: is it told that what it says last stays in its own chat }, null where none of them asks it anything. `typed`: is it a turn that the person began in its own chat (null: that is asked, 'begins': of a turn that begins now and that nobody typed: src/server/room-answers.js typedIn) */
  function tellIn(cid, upTo, typed = null) {
    const rows = ROOM_OWED.rowsOf(all(), cid, now()), fresh = (r, x) => !x.aside && !Number.isFinite(x.took) && x.at <= (upTo[r.id] || 0), has = (r, is) => ROOM_OWED.askedOf(r.m).some((x) => is(r, x)); if (!rows.some((r) => has(r, fresh))) return null;
    const waiting = (r) => has(r, fresh) || ROOM_OWED.owed(r.m).length > 0, rooms = forAgent(rows.filter(waiting)), own = typed === true || answers.typedIn(cid, chatOf(cid), rows, { begins: typed === 'begins' });
    return { words: ROOM_OWED.tellOwed(rooms, { typed: own, left: forAgent(rows.filter((r) => !waiting(r) && ROOM_OWED.cut(r.m).length)), terminal: inTerminal(cid) }), apart: own || rooms.length > 1 };
  }
  /** …and it has them now: that word goes with the lines (`apart` not given: it was told nothing) */
  const isTold = (gr, m, apart) => { if (m && typeof apart === 'boolean') ROOM_OWED.isTold(ROOM_OWED.rowsOf(gr.groups, m.member, now()), apart); };
  /** what stands of such a start, on the member's row: told while it is not running, or runs and was not told */
  const startOf = (g, cid) => { const s = roomStarts.of(g.id, cid); return s && (s.state === 'starting' || s.started || !sessionOf(cid)) ? { start: s } : {}; };
  /** …and what its reader needs of one (src/server/private-rooms.js): the ids of its chat, the newest first, each with the time from which on it is another conversation's, and the times in which it was the team's → { id, backend, member, name, spans, archived, ended, ids: [[conversation id, until]] } | null: it is none */
  const aloneAt = (ref) => { const g = G.isGroupId(String(ref || '')) ? getGroup(String(ref)) : null, m = g && g.alone ? g.members[0] : null; return m ? { id: g.id, backend: g.backend || 'claude', member: m.member, name: displayName(g, m.member), spans: ROOM.spansOf(g), archived: !!g.archivedAt, ended: !!endedOf(m.member), ids: [[m.member, Infinity], ...G.wasOf(m).filter(([id]) => id !== m.member).reverse()] } : null; };
  const listed = (is) => inPass(() => Object.values(all()).filter((g) => !!g.alone === is).map((g) => ({ ...view(g), unread: ownerUnread(g) })).sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0)));
  const list = () => listed(false), aloneList = () => listed(true);   // row B-5418: where a member of a team reports to the person alone is no group among the others (src/team-room.js); a page of before never hears of them
  const pendingChanged = () => { try { onPending(); } catch (e) { log.warn && log.warn('[groups] pending hook failed:', e && e.message); } };
  // the .197 integration (redact × group-report-card): ONE options shape carries both lanes' third parameters — the
  // cleared-record facts ("Clear content…") and the pending-strip flag (the roster call passes { pending: false })
  // B-0ec4: `taken` = the records this step took back. A changed group's row names those and the newest TAKEN_DRAWN taken back (a page whose
  // socket was down for one hears it with the next event); a page keeps what it was told, and its own read names the rest (`read`)
  const TAKEN_DRAWN = 50;   // the messages a window draws at a time
  const takenDrawn = (gid, taken) => { const g = getGroup(gid); return g && g.takenBack ? G.takenBackOf(g, new Set([...Object.keys(g.takenBack).slice(-TAKEN_DRAWN), ...taken])) : null; };
  function announce(changed, messages, cleared = null, { pending = true, taken = [] } = {}) {
    try {
      const groups = list(), alone = aloneList();
      for (const g of [...groups, ...alone]) { rosterSig.set(g.id, sigOfView(g)); const tb = changed.includes(g.id) ? takenDrawn(g.id, taken) : null; if (tb) g.takenBack = tb; }
      // `cleared` (2026-09-28): the records a clear replaced, AS CLEARED — a window patches its row in place
      broadcast({ type: 'channel-groups-updated', changed, groups, alone, ...(messages && messages.length ? { messages } : {}), ...(cleared && cleared.length ? { cleared } : {}) });
    }
    catch (e) { log.warn && log.warn('[groups] broadcast failed:', e && e.message); }
    if (pending) pendingChanged();   // a post / a membership or notify change moves what waits for a member (never a roster rename — noteRoster)
  }
  /** WHAT A CLIENT'S COPY OF A GROUP SAYS ABOUT ITS MEMBERS (r3): the names
   *  and liveness `view()` derives from the LIVE roster. A session renamed
   *  (sidebar rename, the first-message auto-name) or gone changes them with
   *  no group verb, so every client copy went stale silently — and the
   *  owner's consent echo, counted against the drawn names, was refused on
   *  every click. `rosterSig` holds what the last announce told the clients;
   *  `noteRoster()` — called from the session list's ONE notify point
   *  (server.js broadcastActiveSessions) — announces exactly the groups whose
   *  signature moved (one dirty signal, one computation; nothing moved ⇒
   *  nothing sent). */
  const rosterSig = new Map();   // gid → "cid=name:live|…" as last announced
  const sigOfView = (v) => (v.members || []).map((m) => `${m.member}=${m.name}:${m.live ? 1 : 0}${m.held ? 'h' : ''}${m.terminal ? 't' : ''}`).join('|') + (v.taker === undefined ? '' : `>${v.taker || ''}`);
  function noteRoster() { return inPass(() => noteRosterNow()); }
  function noteRosterNow() {
    const names = new Map(live().map((s) => [s.cid, s]));
    const changed = [];
    for (const g of Object.values(all())) {
      const sig = g.members.map((m) => {
        const s = names.get(m.member);
        const name = s && s.name ? (G.cleanName(s.name) || m.member.slice(0, 8)) : ((m.name) || m.member.slice(0, 8));
        return `${m.member}=${name}:${s ? 1 : 0}${isHeld(m.member) ? 'h' : ''}${G.ofOneTeam(g) && inTerminal(m.member) ? 't' : ''}`;
      }).join('|') + (G.ofOneTeam(g) ? `>${takerIn(g) || ''}` : '');   // row B-5418: another leads, so another takes what the person writes there
      if (rosterSig.get(g.id) !== sig) changed.push(g.id);
    }
    if (changed.length) announce(changed, null, null, { pending: false });   // names / liveness only: nothing waiting moved (and this runs FROM the session list's broadcast — never a re-publish loop)
    return changed;
  }

  /** Append ONE record to the group's log, inside the groups door (the caller
   *  holds it): unique `at` per group, log FIRST, summary SECOND. */
  /** the cure of batch 6: the words a member's @ answers to (display names + conversation ids) — the belt spares only these */
  const memberWords = (g) => (g && Array.isArray(g.members) ? g.members.flatMap((m) => [m.member, displayName(g, m.member)]).filter(Boolean).map(String) : []);
  /** r19842: WHAT A MESSAGE WOULD LOSE, asked before anybody is woken for it → null (nothing), or { spans, lines: the lines that would be changed, as they would arrive, each cut around its first mark }. `id`: the group it is for (its members' names are no values); `names`: of one that has no group yet */
  function maskPreview(text, { id = null, names = [] } = {}) {
    const given = String(text == null ? '' : text), body = belt.maskForSink(given, { dataDir, message: true, mentions: [...memberWords(id ? getGroup(id) : null), ...names.filter(Boolean).map(String)] });
    const marks = (t) => marksIn(t) + t.split('[vault:').length - 1, spans = marks(body) - marks(given); if (!(spans > 0)) return null;
    const was = new Map(); for (const l of given.split('\n')) was.set(l, true);
    const lines = body.split('\n').filter((l) => !was.has(l) && marks(l) > 0).map((l) => { const at = Math.max(0, Math.min(...[REDACTED, '[vault:'].map((m) => l.indexOf(m)).filter((i) => i >= 0)) - 60); return (at ? '…' : '') + l.slice(at, at + 240) + (l.length > at + 240 ? '…' : ''); });
    return { spans, lines: lines.slice(0, 8), more: Math.max(0, lines.length - 8) };
  }
  async function appendIn(g, { author, text, mentions = [], raw: raw0 }) {
    const prevLastAt = Number(g.lastAt) || 0;
    const at = Math.max(now(), prevLastAt + 1);
    const raw = typeof raw0 === 'function' ? raw0(at) : raw0;   // B-eba8: an await's `until` is reckoned from the record's own instant
    if (raw && raw.kind === 'message') text = belt.maskForSink(String(text == null ? '' : text), { dataDir, message: true, mentions: memberWords(g) });   // agent-output-sinks: belt a MEMBER's message only — never a system event (create/invite/kick/leave/rename/archive/closed/ended); lane bl-msg B-3e61: the MESSAGE mode (the rest of a line arrives)
    const rec = makeRecord({
      adapterId: A, convId: g.id, vendorId: `${raw.kind === 'message' ? 'gm' : 'gs'}-${at.toString(36)}-${(++seq).toString(36)}`, at,
      author: { id: author, name: displayName(g, author), isSelf: author === G.OWNER, isBot: false },
      text, mentions, raw,
    });
    // B-574d (主开发 r15481): the line is written OFF THE LOOP, so readers run while it is being written. `flying` holds its instant: a count
    // made meanwhile leaves it out (unreadFor), and bumpUnread below adds it once — never twice, never early by one
    flying.set(g.id, at);
    if (!g.lastText && !getGroup(g.id)) tails.land(g.id, [], true);   // a group being made: its log begins with this line
    // THE KEPT LOG IS TOLD IN THE STEP THAT MOVES THE NEWEST TIME, and by nobody before it; a line the storage refused leaves nothing in memory (row B-574d, r17942)
    let kept = false;
    try { const w = await store.appendRecords(A, g.id, [rec]); kept = !(w && w.appended === 0); } finally { flying.delete(g.id); if (!kept) tails.forget(g.id); }
    if (kept) tails.tell(g.id, rec);
    g.lastAt = at;
    bumpUnread(g, prevLastAt, at, author, rec);
    g.lastText = (raw && raw.words ? ROOM.plainLine(rec.text) : String(rec.text)).replace(/\s+/g, ' ').slice(0, LAST_TEXT_MAX);   // (`words`, row B-5418: the last words of a turn are Markdown)
    // a SYSTEM line's structure beside its agent-facing English — the page words it in the reader's language (lane ui-language,
    // the walk's channels-groups-outbox-3: the list's preview read «User added Sessio…» in a Chinese interface)
    // (row B-5418: one that left and does not run is called by the name its line has, not by a piece of its id; `you`: which of the two the person is, whom the page calls «You»)
    const called = (cid, was) => { const n = displayName(g, cid); return was && n === String(cid).slice(0, 8) ? G.cleanName(was) || n : n; }, you = !raw ? '' : (raw.by || author) === G.OWNER ? 'by' : raw.member === G.OWNER ? 'member' : '';
    g.lastRaw = raw && raw.kind && raw.kind !== 'message' ? { kind: raw.kind, by: displayName(g, raw.by || author), member: raw.member ? called(raw.member, raw.name) : '', ...(you ? { you } : {}), from: raw.from || '', archived: !!raw.archived, ...(raw.kind === 'person' ? { in: raw.in === true, own: raw.own === true } : {}) } : null;
    delete g.lastCleared;
    return rec;
  }
  /** THE LOG AS EVERY READER SEES IT (2026-09-28): a clear APPENDS a replacement
   *  record (`raw.kind:'cleared'`, the log is append-only) and names the record
   *  in the group's `cleared` index; `RC.foldClears` drops the replacements and
   *  clears every record either names. A page asks for as many extra records as
   *  the group holds replacements (bounded), so a page of fifty stays fifty. */
  const clearedCountOf = (g) => (g && g.cleared && typeof g.cleared === 'object' ? Math.min(REPLACEMENT_READ_MAX, Object.keys(g.cleared).length) : 0);
  // THE NEWEST RECORDS OF EACH GROUP, KEPT (src/group-tails.js; row B-574d, 主开发 r17942): every reader below asks memory first. What memory does not hold is read OFF THE LOOP by
  // all who can wait (logsReady, readFoldedAsync) and by the strip and the counts, which say «not counted yet» and are told at the landing (shownLog). Only who can neither wait nor
  // leave it open reads the file on the loop as before (readFolded), and keeps what it read
  const needOf = (gid, n = LOG_READ) => n + clearedCountOf(getGroup(gid));
  /** the store's reader off the loop → {records, whole}; throws where the log cannot be read (a store without it: its other one, as strictly) */
  async function readRaw(gid, o) { return typeof store.readTailAsync === 'function' ? store.readTailAsync(A, gid, o) : { records: store.readTail(A, gid, { ...o, strict: true, raw: false }), whole: false }; }
  /** …as memory and a page take it: `whole` = the log holds nothing older. The store says `whole` where its read came to the START of the file, which it also does where the last window
   *  held more than `limit` records and the oldest of them were left out. Whole is one that gave fewer than it was asked for as well */
  async function readKept(gid, o) { const r = await readRaw(gid, o); return { records: r.records, whole: !!r.whole && r.records.length < o.limit }; }
  const tails = GT.create({
    read: (gid) => readKept(gid, { limit: needOf(gid), windowBytes: WARM_WINDOW_BYTES }),
    needOf, bytes: tailsBytes, lateMs: tailsLateMs, clock: tailsClock,
    running: () => { const on = new Set(live().map((s) => s.cid)); return new Set(Object.values(all()).filter((g) => g.members.some((m) => on.has(m.member))).map((g) => g.id)); },
  });
  /** The page `opts` asks for, from memory: the same records the file would give → oldest first | null (memory does not reach that far) */
  function keptLog(gid, opts = { limit: LOG_READ }) {
    const g = getGroup(gid), n = Math.max(1, Number(opts.limit) || 50), want = needOf(gid, n);
    const e = tails.get(gid, Math.min(want, needOf(gid)));
    if (!e) return null;
    if (opts.before != null) {
      const older = e.recs.filter((r) => (Number(r.at) || 0) < Number(opts.before));
      return e.whole || older.length >= want ? G.recordsNow(g, RC.foldClears(older.slice(-want), g && g.cleared).slice(-n)) : null;
    }
    const cleared = g && g.cleared ? Object.keys(g.cleared).length : 0, ids = g ? g.members.map((m) => G.wasOf(m).map(([id, at]) => `${id}@${at}>${m.member}`).join()).join() : '';
    if (!e.folded || e.folded.version !== e.version || e.folded.cleared !== cleared || e.folded.ids !== ids) e.folded = { version: e.version, cleared, ids, list: G.recordsNow(g, RC.foldClears(e.recs, g && g.cleared)) };
    return e.folded.list.slice(-n);
  }
  function readFolded(gid, opts) {
    const kept = keptLog(gid, opts);
    if (kept) return kept;
    if (tails.late(gid)) throw Object.assign(new Error('the log is being read and did not come back in time'), { code: 'ELATE' });   // never a second read of it on the loop, beside the slow one
    const no = tails.failed(gid); if (no) throw no;   // …nor behind one that failed a moment ago
    const g = getGroup(gid);
    const n = Math.max(1, Number(opts.limit) || 50), limit = n + clearedCountOf(g);
    // 主开发 r7157 (the chain's look): A LOG THAT COULD NOT BE READ IS «NOT READ», NEVER «EMPTY» — `strict`: only ENOENT (no log yet)
    // reads empty; any other failure is thrown, and every reader below answers it by name (the read verb: page-unreadable)
    // r7390 (9): TWO FLAGS — `strict` (a failure thrown) and `raw: false` (the records served as every reader serves them: the patch
    // pass stays on — `strict` alone would turn it off, as for the store's dedup rebuild)
    const read = store.readTail(A, gid, { ...opts, strict: true, raw: false, limit });
    if (n === LOG_READ && opts.before == null) tails.land(gid, read.slice(), read.length < limit);
    const out = RC.foldClears(read, g && g.cleared).slice(-n);
    readWell(gid);
    return G.recordsNow(g, out);   // B-3a0a: the ONE place every reader's records come from — each id as the member it meant there is called now
  }
  const readLog = (gid) => readFolded(gid, { limit: LOG_READ });
  /** r7157: a group log that could not be read, said ONCE a group in the journal (its store words only, never a message's) */
  const unreadableSaid = new Set();
  // r7390 (3): «NOT COUNTED» REMEMBERED — a group whose log could not be read, at the newest time it was asked at (gid → lastAt): the
  // unread count asks the log again only when the group changes (one read a change, never one a broadcast for each member)
  const notCounted = new Map();
  // r7390 (4): a group that READ WELL again is said again when it next fails; its «not counted» goes with it
  const readWell = (gid) => { unreadableSaid.delete(gid); notCounted.delete(gid); };
  const noteNotCounted = (gid, lastAt) => { notCounted.set(gid, lastAt); while (notCounted.size > 1024) notCounted.delete(notCounted.keys().next().value); };
  const sayUnreadable = (gid, e) => { if (unreadableSaid.has(gid)) return; unreadableSaid.add(gid); while (unreadableSaid.size > 1024) unreadableSaid.delete(unreadableSaid.values().next().value); (log.warn || log.log || (() => {})).call(log, `[groups] a group's log could not be read (${gid}): ${(e && e.code) || (e && e.message) || e} — said by name to every reader, never read as empty`); };
  /** readFolded's ASYNC twin (lane queued-is-not-woke laws 2 + 3, shape C — the reading's log read, OFF THE LOOP): the same
   *  fold, from memory or over the store's async tail (a FileHandle). One that asks for the whole look has it kept. */
  async function readFoldedAsync(gid, opts) {
    const kept = keptLog(gid, opts);
    if (kept) return { records: kept, whole: kept.length < Math.max(1, Number(opts.limit) || 50) };
    if (Number(opts.limit) === LOG_READ && opts.before == null) {
      const done = tails.hold([gid]);
      try {
        await tails.load(gid, { urgent: true });
        readWell(gid);   // r7390 (4)
        const now2 = keptLog(gid, opts); if (now2) return { records: now2, whole: now2.length < LOG_READ };
      } finally { done(); }
    }
    const g = getGroup(gid);
    const n = Math.max(1, Number(opts.limit) || 50);
    const raw = await readKept(gid, { ...opts, limit: n + clearedCountOf(g) });
    readWell(gid);   // r7390 (4)
    return { records: G.recordsNow(getGroup(gid) || g, RC.foldClears(raw.records, g && g.cleared).slice(-n)), whole: raw.whole };
  }
  /** WHO CANNOT WAIT AND MAY SAY «NOT COUNTED YET» (the strip above the composer, the unread counts): memory, or null, and then the log is read off the loop and the group is
   *  announced as that read lands, or failed (a log that failed at this newest time is not asked again until the group changes, and throws here). Each telling draws the whole list
   *  of groups: the reads of a hub's start, one behind another, are told together. */
  const asking = new Set(), landedLogs = new Map();   // landed and not told yet: gid → lets it go (it stays in memory till then, or the count that is told would ask for it again)
  let landedTimer = null;
  function tellLanded() {
    clearTimeout(landedTimer); landedTimer = null;
    const read = [...landedLogs.keys()], free = [...landedLogs.values()]; landedLogs.clear();
    try { if (read.length && !groupsPaused()) announce(read); } catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] what waits in ${read.length === 1 ? read[0] : `${read.length} groups`} was read and could not be told (${(e && e.code) || 'an error'}) — the next change of the group tells it`); }
    for (const f of free) f();
  }
  function shownLog(g) {
    const kept = keptLog(g.id);
    if (kept) return kept;
    if (notCounted.get(g.id) === (Number(g.lastAt) || 0)) throw Object.assign(new Error('its log could not be read'), { code: 'EUNREAD' });   // r7390 (3): already found unreadable at this newest time — not asked again until the group changes
    if (!asking.has(g.id)) {
      asking.add(g.id);
      tails.load(g.id).then(() => readWell(g.id), (e) => { const g2 = getGroup(g.id); sayUnreadable(g.id, e); if (g2) noteNotCounted(g.id, Number(g2.lastAt) || 0); })
        .then(() => { asking.delete(g.id); if (!landedLogs.has(g.id)) landedLogs.set(g.id, tails.hold([g.id])); if (!asking.size || landedLogs.size >= LANDED_TELL_MAX) tellLanded(); else if (!landedTimer) { landedTimer = setTimeout(tellLanded, LANDED_TELL_MS); if (landedTimer.unref) landedTimer.unref(); } });
    }
    return null;
  }
  /** WHO CAN WAIT, WAITS (r17942: a wake and a turn's start never go by «not counted yet», a message held back by a cold memory is a message nobody hears). `of` = the group ids, or
   *  a conversation: the groups where something waits for it. → null where memory holds them all (the caller goes on in this very step), else a promise that settles, never rejects,
   *  when they are read, or `ms` later: a log still not there is then refused by name to whoever asks for it. They stay in memory for the step behind the wait.
   *  ONE READ IS WAITED FOR ONCE: past `logWaitMs` of its own time nobody waits for it any more (ten members woken one behind the other would each wait the whole bound). One that
   *  failed a moment ago is not begun again for who has no time (a turn's start); where it is being read anew already (the group changed), that read is waited for. A wake has the
   *  time: a disk that failed before its post began (`since`, an instant of `tails.now`) is asked again for it, off the loop, ONCE A POST: what failed since then stands for the other members
   *  this post wakes, or twenty of them on a disk that fails after five seconds would keep it for a hundred (主开发 r18217) */
  function logsReady(of, ms = logWaitMs, since = undefined) {
    if (groupsPaused()) return null;
    const waits = (g) => { const m = G.memberOf(g, of); return !!m && m.notify !== 'mute' && (Number(g.lastAt) || 0) > memberSince(m); };
    const asked = (Array.isArray(of) ? of.map(getGroup).filter(Boolean) : Object.values(all()).filter(waits)).map((g) => g.id);
    const cold = asked.filter((gid) => !keptLog(gid) && (tails.reading(gid) || !tails.failed(gid, since)) && tails.age(gid) < logWaitMs); if (!cold.length) return null;
    const done = tails.hold(asked), left = Math.max(...cold.map((gid) => logWaitMs - tails.age(gid)));
    return new Promise((resolve) => {
      const t = setTimeout(resolve, Math.min(ms, left)); if (t && t.unref) t.unref();
      Promise.all(cold.map((gid) => tails.load(gid, { urgent: true }).then(() => readWell(gid), () => {}))).then(() => { clearTimeout(t); resolve(); });
    }).then(() => { setImmediate(done); });
  }

  const wayFor = (gid, member, upTo) => (onWay.get(gid + '|' + nowOf(gid, member, upTo)) || []).filter((x) => x.upTo === upTo).pop() || null;   // the wake that carries them, until it is said what became of it
  async function markReported(gid, member, upTo, from = null, { into = false, apart = null } = {}) {   // `from` (B-0ec4): the marker its words were composed from · `into` (row B-5418): it went into a turn that ran · `apart`: what its agent was told beside it (tellIn): a report says it as it lands, of a wake its way has it
    if (!Number.isFinite(upTo)) return;
    let moved = false; const went = wayFor(gid, member, upTo), took = went ? went.since : now();   // row B-5418: from before its agent could answer it
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      const m = rowAt(g, member, upTo);
      // the hand-over CLOCK (the coordinator's follow-up): the marker is a record instant, so the instant the report / wake
      // actually went out is its own field — persisted with the row through the same door; a legacy row has none
      if (m && !(Number(m.reportedUpTo) >= upTo)) { m.reportedUpTo = upTo; m.reportedAt = now(); moved = true; }
      G.readBeside(m, from, upTo);   // B-0ec4: read by this report, whatever frame still holds a copy
      ROOM_OWED.tookIn(m, upTo, took, { into, terminal: !!m && inTerminal(m.member) }); isTold(gr, m, apart === null && went ? went.apart : apart);
    });
    // lane group-pending: a marker that MOVED is announced through the one broadcast (the view carries it) — the
    // sender's window flips "waiting for beta's next turn" to "read by beta" without a reload; an unmoved marker
    // is not a dirty signal (nothing sent). announce() re-publishes the pending strip like the bare call did.
    if (moved) announce([gid]);
    else pendingChanged();   // what waits for that member may still have moved (a marker already past it)
    member = nowOf(gid, member, upTo);   // B-3a0a: it went out under the id it had
    settleOwed(gid, member);   // lane paced-wake-retry: a parked wake this report carried is cancelled, never a second post
    tookLate(gid, member);
  }

  /** THE QUEUED WAKE (lane queued-is-not-woke, law 1): a wake the addressee's wrapper QUEUED behind its running turn. The
   *  marker moves at once (the record is in that wrapper's queue: no report re-sends it), and a `queued` entry says what
   *  the record really is — «waiting for <name>'s current turn» (channel-groups deliveryOf) — until a turn carries it
   *  (markCarried: «read by», the hand-over clock = that turn) or it is handed back (markRestashed: «next turn»). */
  // THE EARLY ANSWER (round 2, the panel's S3): the ladder may carry — or hand back — a frame before this engine's own
  // markQueued has landed; that answer is kept here (bounded) and applied when the entry is written, never lost
  const earlyQueued = new Map();   // `${gid}|${member}|${upTo}` -> { what: 'carried' | 'restashed', at: when it was heard of }
  const earlyKey = (gid, member, upTo) => `${gid}|${member}|${Number(upTo)}`;
  const noteEarly = (gid, member, upTo, what) => { earlyQueued.set(earlyKey(gid, member, upTo), { what, at: now() }); if (earlyQueued.size > 500) earlyQueued.delete(earlyQueued.keys().next().value); };
  async function markQueued(gid, member, upTo, { since = null, jump = false, held = null, own = null } = {}) {   // `own` (r18753): the place of a jump's one message, where its frame holds others too
    if (!Number.isFinite(upTo)) return; const { apart = null } = wayFor(gid, member, upTo) || {};   // row B-5418: what its agent is told in it
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      const m = rowAt(g, member, upTo);
      if (!m) return;
      const heard = idsOf(g, m.member).map((id) => earlyQueued.get(earlyKey(gid, id, upTo))).find(Boolean) || null, early = heard && heard.what;   // read INSIDE the update: the store runs them in order
      for (const id of idsOf(g, m.member)) earlyQueued.delete(earlyKey(gid, id, upTo));
      if (early === 'carried') { if (!(Number(m.reportedUpTo) >= upTo)) m.reportedUpTo = upTo; m.reportedAt = now(); G.readBeside(m, held, upTo); ROOM_OWED.tookIn(m, upTo, heard.at, { terminal: inTerminal(m.member) }); isTold(gr, m, apart); return; }   // a turn already carried it
      const from = Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : null;   // the records after it went out in this wake
      if (!(Number(m.reportedUpTo) >= upTo)) m.reportedUpTo = upTo;
      m.queued = (Array.isArray(m.queued) ? m.queued : []).filter((q) => q && Number(q.upTo) !== upTo).concat([{ from, upTo, at: now(), since: Number.isFinite(since) ? since : null, state: early === 'restashed' ? 'restashed' : 'queued', ...(jump ? { jump: true } : {}), ...(Number.isFinite(own) ? { own } : {}), ...(typeof apart === 'boolean' ? { apart } : {}), ...(m.notify === 'mention' ? { reach: 'mention' } : {}), ...(Number.isFinite(held) && Number.isFinite(from) && held < from ? { held } : {}) }]);   // `held` (B-0ec4): another wake's answer moved the marker while this one was posted — its words begin before `from`. Never trimmed: the ladder bounds at the send (round 2)
    });
    announce([gid]);
    settleOwed(gid, nowOf(gid, member, upTo));   // B-3a0a: it went out under the id it had
    tookLate(gid, nowOf(gid, member, upTo));
  }
  async function markCarried(gid, member, upTo) {
    let moved = false; const took = now();
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      const m = rowAt(g, member, upTo);
      if (!m || !Array.isArray(m.queued) || !m.queued.some((q) => q && Number(q.upTo) === Number(upTo))) { noteEarly(gid, member, upTo, 'carried'); return; }
      const rest = m.queued.filter((q) => q && Number(q.upTo) !== Number(upTo)), run = m.queued.find((q) => q && Number(q.upTo) === Number(upTo));
      m.queued = rest.length ? rest : undefined;
      G.readBeside(m, Number.isFinite(run.held) ? run.held : run.from, Number(upTo));   // B-0ec4: read now, also what another frame holds
      m.reportedAt = now(); moved = true;   // the hand-over clock = the turn that carried it
      ROOM_OWED.tookIn(m, upTo, took, { terminal: inTerminal(m.member) }); isTold(gr, m, run.apart);
    });
    if (moved) { announce([gid]); tookLate(gid, nowOf(gid, member, upTo)); }
  }
  /** AN ENTRY THAT LEFT (round 4): the stash evicted its words, or it aged out — the row says «not delivered» (send it again), never «waiting» for good */
  async function markDropped(gid, member, upTo, { maybe = false } = {}) {   // `maybe` (r18712): a jump of which nobody can say whether it ran; the ladder tells its sender. What else rode in its frame goes to the next report (r18753)
    let moved = false, again = null;
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      const m = rowAt(g, member, upTo);
      const q = m && Array.isArray(m.queued) ? m.queued.find((x) => x && Number(x.upTo) === Number(upTo)) : null;
      if (q && q.state !== 'dropped') { q.state = 'dropped'; q.droppedAt = now(); if (maybe) { q.maybe = true; if (G.othersAgain(m, q)) again = m.member; } moved = true; }
    });
    if (again) forgetCounts(gid, [again]);
    if (moved) announce([gid]);
  }
  /** B-0ec4 — A FRAME ITS SENDER TOOK BACK IS OUT of the member's queue (or of the stash it came back to): its records join the index,
   *  each with who and when, and the row's state is the release's own «dropped» (an older hub reads «not delivered», never «read by»).
   *  `e.taken` = {at, by, recs, maybe} as the ladder kept it on disk before it asked. The ladder lets its entry go once THIS is on disk. */
  async function markFrameTaken(member, e) {
    const { gid, upTo } = e.mark, t = e.taken; let who = member;
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      if (!g) return;
      who = G.memberNow(g, member, upTo);
      takeFrom(g, t.recs, who, { at: t.at, by: G.memberNow(g, t.by, upTo), maybe: t.maybe === true });
      const m = G.memberOf(g, who);
      const q = m && Array.isArray(m.queued) ? m.queued.find((x) => x && Number(x.upTo) === Number(upTo)) : null;
      if (q) { q.state = 'dropped'; q.droppedAt = now(); q.takenBack = true; }
    });
    forgetCounts(gid, [who]);
    try { dispatchLedger.takenBack(t.recs.map((r) => r.id)); } catch { }
    announce([gid], null, null, { taken: t.recs.map((r) => r.id) });
  }
  async function markRestashed(gid, member, upTo) {
    let moved = false;
    await store.groups.update((gr) => {
      const g = gr.groups[gid];
      const m = rowAt(g, member, upTo);
      const q = m && Array.isArray(m.queued) ? m.queued.find((x) => x && Number(x.upTo) === Number(upTo)) : null;
      if (!q) { noteEarly(gid, member, upTo, 'restashed'); return; }
      if (q.state !== 'restashed') { q.state = 'restashed'; q.backAt = now(); moved = true; }
    });
    if (moved) announce([gid]);
  }
  // the ladder tells what became of a queued wake (src/server/queued-wakes.js) — a turn carried it, or it came back
  // round 3: a `queued` row whose ladder record is GONE (msg-queued.json lost) settles at that conversation's next turn start
  // (its frame ran then, or before) — found once at boot, never «waiting for the current turn» for good
  const orphanQueued = new Map();   // cid -> [{gid, upTo}]
  const marksOf = (e) => (e && e.mark ? [e.mark] : (e && e.marks) || []);   // what a queued frame holds of groups: one message's mark, or one for each group of a frame of several (row B-8c64)
  const scanOrphanQueued = () => {
  orphanQueued.clear();   // B-f276: ONE scan's answer (run at create and again on read) — never a row twice
  // B-f276: the queued-wakes ladder unread (msg-queued.json held) answers no entries — never «every queued row carried»
  if (deliver && typeof deliver.queuedFileState === 'function' && (deliver.queuedFileState() || {}).unread) return;
  try {
    const held = new Set(((deliver && typeof deliver.queuedEntries === 'function' ? deliver.queuedEntries() : []) || []).flatMap((e) => marksOf(e).map((k) => `${k.gid}|${nowOf(k.gid, e.cid, k.upTo)}|${k.upTo}`)));   // B-3a0a: the ladder keeps a frame under the id it was handed to
    for (const g of Object.values(all() || {})) for (const m of (g && g.members) || []) for (const q of (m && Array.isArray(m.queued) ? m.queued : [])) {
      if (q && q.state === 'queued' && !held.has(`${g.id}|${m.member}|${Number(q.upTo)}`)) { const l = orphanQueued.get(m.member) || []; l.push({ gid: g.id, upTo: Number(q.upTo) }); orphanQueued.set(m.member, l); }
    }
  } catch (e) { (log.warn || log.log || (() => {})).call(log, '[groups] the queued-row boot check failed:', e.message); }
  };
  scanOrphanQueued();
  if (groupsPaused()) store.whenRead?.(GROUP_FAMILIES, scanOrphanQueued);   // B-f276: a held groups.json found none — the scan runs again once it reads
  try { deliver?.onQueuedFileState?.((st) => { if (st && !st.unread) scanOrphanQueued(); }); } catch { }   // …and once the ladder reads
  try {
    deliver?.onTurnStarted?.((cid) => { const l = orphanQueued.get(cid); if (!l) return; orphanQueued.delete(cid); for (const o of l) markCarried(o.gid, cid, o.upTo).catch(() => { }); });
  } catch { }
  try {
    deliver?.onCarried?.((cid, e) => { for (const k of marksOf(e)) markCarried(k.gid, cid, k.upTo).catch((err) => (log.warn || log.log || (() => {})).call(log, '[groups] queued wake carry failed:', err.message)); });
    deliver?.onHandedBack?.((cid, e) => { for (const k of marksOf(e)) markRestashed(k.gid, cid, k.upTo).catch((err) => (log.warn || log.log || (() => {})).call(log, '[groups] queued wake hand-back failed:', err.message)); });
    // B-0ec4: the ladder keeps the frame's entry until its mark is on disk. The groups' file unread ⇒ marked once it reads again; not written
    // ⇒ the mark stands in memory, and the entry says it again at the next start
    deliver?.onQueuedTaken?.((cid, e) => {
      if (!(e && e.mark && e.taken)) return;
      const mark = () => markFrameTaken(cid, e).then(() => deliver.queuedTakenLanded(e.id)).catch((err) => (log.warn || log.log || (() => {})).call(log, `[groups] a frame taken back could not be marked (${(err && (err.code || err.name)) || 'an error'}) — kept, marked at the next start`));
      if (groupsPaused() && store.whenRead) store.whenRead(GROUP_FAMILIES, mark); else mark();
    });
    deliver?.onQueuedDropped?.((cid, e, how) => { for (const k of marksOf(e)) markDropped(k.gid, cid, k.upTo, { maybe: !!(how && how.maybe) }).catch((err) => (log.warn || log.log || (() => {})).call(log, '[groups] queued wake drop failed:', err.message)); });
  } catch { }

  /** row B-5418: THE TALK WITH ONE MEMBER is put together from its chat (src/server/private-rooms.js), so a page that shows it is told of each turn's end there: a turn that begins and ends between two of its looks at the list is seen by none of them */
  const talkMoved = (cid) => { try { const g = ROOM.aloneOf(all(), teamOf(cid), cid); if (g && !g.archivedAt) broadcast({ type: 'team-talk-moved', groupId: g.id }); } catch { /* the groups' file is unread: the page asks again at its next change */ } };
  const turnOver = (cid, session, rec, facts) => { answers.turnEnded(cid, session, rec, facts); talkMoved(cid); };
  try { deliver?.onTurnEnd?.(turnOver); deliver?.onTurnFailed?.(turnOver); deliver?.onProcessGone?.((cid) => { answers.gone(cid, chatOf(cid)); }); } catch { }   // row B-5418 (what goes wrong there is said there)

  const WAKE_LEAD = {
    mention: 'You were @mentioned',
    always: 'Your notify mode in this group is "always"',
    invite: 'You were just added to this group',
    taker: 'The user wrote here and named nobody: it is yours to take',
    urgent: 'Whoever wrote this calls it urgent',   // row B-8c64
  };
  /** WHAT A WAKE'S CARD SAYS (lane peer-card-sender, B-9fd6): the message that woke it — and when the report carried
   *  SEVERAL messages, every one the agent was shown, each sender named in the head (≤ 3 + "and N more", PURE
   *  GC.reportCardOf). The delivery's own lines, never its framed text read back. One message ⇒ exactly as before. */
  function wakeCardOf(rep, rec) {
    const msgs = (Array.isArray(rep.lines) ? rep.lines : []).filter((x) => x && x.rec && ((x.rec.raw && x.rec.raw.kind) || 'message') === 'message')
      .map((x) => { const a = x.rec.author || {}; return { from: a.name || a.id || null, self: a.id === G.OWNER, text: String(x.body == null ? '' : x.body) }; });
    if (msgs.length < 2) return { text: rec.text, authors: {} };
    const rc = GC.reportCardOf(msgs);
    return { text: rc.text, authors: { authors: rc.authors, authorsMore: rc.authorsMore } };
  }
  /** ONE wake = the member's pending report delivered NOW, down THE ladder.
   *  The authorizer inside decides; a refusal is journaled and the message
   *  stays for the next report (never stashed — it would arrive twice). */
  /** ONE FRAME AT A TIME FOR ONE MEMBER OF ONE GROUP (row B-574d, 主开发 r18035). Whoever waits for a log composes when it lands, and all who waited for the same one compose together: two posts that
   *  name one member would each hand it both messages, by two billed turns, for no mark has moved yet. So a wake takes its place BEFORE its wait, behind the ones that member has on their way there, and
   *  asks everything anew once they are over (wakeOnce). `handed` = the messages its frame holds, `went` = what became of it, set once the marks have moved: whose message went in the one before has its
   *  answer and starts nothing. While one is out, that group sits out the member's reports. */
  const flights = new Map();   // `${gid}|${member}` → its wakes that are out: [{ahead, handed, out, went, landed, done, over}, …] (one that is still on the wire may outlast those that came behind it)
  /** WHAT WENT BY A WAKE IS SAID TO HAVE GONE BY ONE, also to a sender who asks once that wake is over (its own wake stood behind an older one and was passed, or its post took longer): `${gid}|${member}` →
   *  the last frames that landed, [{from, upTo, went}, …], each from the mark it was composed from to its own end. A mark alone does not say who moved it. The last 20 of a member, and forgotten with it (`remove`) */
  const landings = new Map();
  const flightsOf = (g, member) => idsOf(g, member).flatMap((id) => flights.get(g.id + '|' + id) || []);
  function takeFlight(g, member) {
    const k = g.id + '|' + member, f = { ahead: flightsOf(g, member), handed: null, out: null, went: null, landed: null };   // `out`: when its post began · `landed`: what its frame held, once that post was answered (wokeWith)
    let end; f.done = new Promise((resolve) => { end = resolve; });
    f.over = () => {   // said as soon as its mark has moved (nobody behind it waits for its audit line too), and at its end whatever became of it
      if (f.ended) return; f.ended = true;
      const left = (flights.get(k) || []).filter((x) => x !== f);
      if (left.length) flights.set(k, left); else flights.delete(k);
      if (f.went && f.landed && G.memberOf(getGroup(g.id), nowOf(g.id, member, f.landed.upTo))) landings.set(k, [...(landings.get(k) || []), { from: f.landed.from, upTo: f.landed.upTo, went: f.went }].slice(-20));
      f.ahead = [];   // a member that is woken without a pause keeps no chain of the wakes behind it
      end();
    };
    flights.set(k, [...(flights.get(k) || []), f]);
    return f;
  }
  /** how much longer a frame is stood behind. ONE FRAME IS WAITED FOR ONCE: past its time on the wire nobody waits for it any more (each sender behind it would wait the whole bound anew), and what it
   *  holds counts as handed out (`unanswered`) */
  const waitFor = (f) => (f.out === null ? wakeBehindMs : Math.max(0, wakeBehindMs - (performance.now() - f.out)));
  function behind(fs) {
    const still = fs.filter((f) => waitFor(f) > 0); if (!still.length) return null;
    return new Promise((resolve) => { const t = setTimeout(resolve, Math.max(...still.map(waitFor))); if (t.unref) t.unref(); Promise.all(still.map((f) => f.done)).then(() => { clearTimeout(t); resolve(); }); });
  }
  /** the messages a frame just composed hands out: from the member's mark to the frame's own end, those that reach it */
  const handedIn = (records, m, upTo, reach) => new Set(records.filter((r) => r && Number(r.at) > memberSince(m) && Number(r.at) <= upTo && reach(r)).map((r) => r.vendorId));
  /** what was handed out and has no answer yet holds the place `at` → {by: 'turn', forMs} (a report of a turn of its own that nobody confirmed, and how long that may still come) | {by: 'wake'}
   *  (another wake, still on the wire past the time this one stood behind it: its end has no time) | null */
  const unanswered = (g, member, at) => {
    const t = now(), xs = idsOf(g, member).flatMap((id) => onWay.get(g.id + '|' + id) || []).filter((y) => y.from < at && at <= y.upTo && (y.turn ? t - y.at < UNCONFIRMED_MS : y.at === null)), turns = xs.filter((y) => y.turn);
    return turns.length ? { by: 'turn', forMs: Math.max(...turns.map((y) => y.at)) + UNCONFIRMED_MS - t } : xs.length ? { by: 'wake' } : null;
  };
  /** WHOSE MESSAGE IS ON ITS WAY ALREADY STARTS NOTHING → the answer its sender gets, or null. `rides`: 'wake' = another wake's frame holds it, or its queue does; 'turn' = a turn of the member's own
   *  (`unsure`: it was handed out and has no answer yet; `forMs`: how long that one may still come) */
  function onItsWayAlready(g, member, rec, ahead) {
    const f = ahead.find((x) => x.went && x.handed && x.handed.has(rec.vendorId));
    if (f) return { rides: 'wake', ...f.went, of: f };
    const m = G.memberOf(g, member), at = Number(rec.at);
    if (!m || !reachFor(g, member)(rec)) return null;
    const q = G.queuedFor(m, at);
    if (q) return q.state === 'dropped' ? null : { rides: 'wake', queued: true, since: Number.isFinite(q.since) ? q.since : null };   // (a dropped frame is on no way: nobody carries it any more)
    if (memberSince(m) >= at || G.hadAlready(m, at)) {
      const w = idsOf(g, member).flatMap((id) => landings.get(g.id + '|' + id) || []).find((x) => x.from < at && at <= x.upTo);
      return w ? { rides: 'wake', ...w.went } : { rides: 'turn', intoTurn: true };
    }
    const out = unanswered(g, member, at);
    return out ? { rides: out.by, ...(out.by === 'turn' ? { intoTurn: true, forMs: out.forMs } : {}), unsure: true } : null;
  }
  /** what may have changed while a wake waited: the group, the member's place in it, its rule (`asked`: the rule asked for this wake when it was asked for; an awaited reply is the asker's own request,
   *  until it mutes the group) → {reason, refused, code} | null */
  function wakeFell(g, member, rec, asked, why) {
    if (g.archivedAt) return { reason: 'that group is archived now', refused: 'archived', code: 'archived' };
    const m = G.memberOf(g, member);
    if (!m || Number(m.joinedAt) > Number(rec.at)) return { reason: 'it is no longer in that group', refused: 'left', code: 'left' };
    const v = G.wakeVerdict(g, member, rec), awaited = why === 'await' || why === 'both';
    return v.why === 'mute' || (asked && !awaited && !v.wake && v.why !== 'taken-back') ? { reason: modeFall(m), refused: 'mode-changed', code: v.why } : null;
  }
  /** ROW B-8c64: A MESSAGE ITS SENDER CALLS URGENT goes by the park's one road for them (conversation-deliver goesUrgent): onto the disk first, then at once with all that waits for that conversation, its words read from the log as it goes
   *  (owedWords). Its place in the pace is taken, never asked for */
  async function urgentOne(g, gid, member, rec, why, { awaitAt = null, vid = null } = {}) {
    if (G.takenBackFrom(g, member, rec)) return { ok: false, reason: 'its sender took the message back' };
    const from = rec.author && rec.author.id;
    const r = await deliver.urgentWake(member, { producer: OWED, key: parkKey(gid, member), kind: 'peer', merge: mergeOwed, sender: from, text: `An urgent message — vibespace-msg read ${gid}`, meta: { gid, at: rec.at, fromAt: rec.at, why, awaitAt, vids: vid ? [vid] : [], keptFor: 'urgent', msg: rec.vendorId || null }, urgent: urgentBy(from, g) });
    if (!r.ok) store.auditLater({ kind: 'group-wake', groupId: gid, member, why, ok: false, lane: null, reason: r.reason || null, refused: r.refused || null, spendWhy: r.why || null });
    return r.ok ? { ok: true, lane: r.lane || null, ...(r.queued ? { queued: true, since: Number.isFinite(r.since) ? r.since : null } : {}) } : { ok: false, reason: r.reason || 'undelivered', refused: r.refused || null, ...(r.parked ? { parked: true, ...(r.retryAt ? { retryAt: r.retryAt, retryInMs: Math.max(1000, r.retryAt - now()) } : {}) } : {}), ...(r.notRunning ? { notRunning: true, cardText: rec.text, ...(r.unreachable ? { unreachable: true } : {}) } : {}) };
  }
  /** who calls it urgent: the conversation that writes, and the group it writes in (a direct one: whom it writes to) */
  const urgentBy = (from, g) => ({ cid: from, from: `group:${g.id}`, name: g.pair ? displayName(g, g.pair.find((x) => x !== from) || g.pair[0]) : g.name });
  /** …and what became of the message of that instant for that member: 'handed' (a report, a wake or a turn carried it) | 'queued' behind its running turn | 'waits' | 'dropped' (out of its queue, unread) | 'gone': it left, it muted the group, its
   *  sender took it back. «Heard» is said for the first alone */
  function fateAt(gid, id, at, vid = null) {
    const g = getGroup(gid), m = g && !g.archivedAt && rowAt(g, id, at); if (!m || Number(m.joinedAt) > Number(at)) return 'gone';
    if (vid && G.takenBackFrom(g, m.member, { vendorId: vid })) return 'gone';
    const q = (Array.isArray(m.queued) ? m.queued : []).find((x) => x && Number(x.upTo) >= Number(at) && !(Number(x.from) >= Number(at)));
    if (q) return q.state === 'dropped' ? 'dropped' : q.state === 'queued' ? 'queued' : 'waits';
    return Number(m.reportedUpTo) >= Number(at) || G.hadAlready(m, Number(at)) ? 'handed' : m.notify === 'mute' ? 'gone' : 'waits';
  }
  async function wake(gid, member, rec, why, awaitAt = null, { pressed = null, jump = null, vid = null, since = tails.now() } = {}) {   // `since`: when its post began (logsReady)
    const g = getGroup(gid);
    if (!g) return { ok: false, reason: 'group gone', ...(jump ? { jump: { level: jump, outcome: 'refused', code: 'group-gone' } } : {}) };   // r12158 S7
    [rec] = G.recordsNow(g, [rec]); member = G.memberNow(g, member, rec.at);   // B-3a0a: the id changed between the post and its wake
    if (rec.raw && rec.raw.urgent && !jump && deliver && typeof deliver.urgentWake === 'function') return urgentOne(g, gid, member, rec, why, { awaitAt, vid });
    const flight = takeFlight(g, member);
    try {
      const r = await wakeOnce(g, gid, member, rec, why, awaitAt, { pressed, jump, since, flight });
      if (r.late && !jump) return owedLate(gid, nowOf(gid, member, rec.at), rec, why, r, { awaitAt, vid, pressed });
      // what nobody confirmed is no turn that read it: the wake is kept behind it, and ends unsent with that confirm (settleOwed). Never a person's own press: what it asked for is on its way, and a
      // turn minutes later is not what was pressed. (A reply the member asked to be woken by is the member's own request, whoever wrote it)
      const own = vid ? { awaitAt, vid } : awaitOf(gid, member, rec);
      if (!r.unsure || jump || (!own && pressedByOwner(rec, pressed)) || keepBehind(gid, member, rec, own ? (why === 'mention' || why === 'both' ? 'both' : 'await') : why, r, own || {})) return r;
      // the park refuses a member that cannot be woken now (it stopped since): no turn follows, and that is what its sender hears. One that does not run: the ladder's own answer, its resume may be owed
      const b = blockedBy(nowOf(gid, member, rec.at)); return { ok: false, reason: b ? b.why : 'it was handed to it already, and nothing confirmed that yet', refused: null, ...(b && b.cause === 'not-running' ? { notRunning: true, cardText: rec.text } : {}) };
    } finally { flight.over(); }
  }
  const pressedByOwner = (rec, pressed) => !!(rec.author && rec.author.id === G.OWNER) && isPress(pressed);
  /** the open question of `member` that `rec`, which is being posted, answers → {awaitAt, vid} | null */
  const awaitOf = (gid, member, rec) => { const a = [...answering].find((x) => x.gid === gid && x.to === Number(rec.at) && nowOf(gid, x.by, x.to) === member); return a ? { awaitAt: a.from, vid: a.vid } : null; };
  /** the wake of a message that was handed out and has no answer yet, kept behind what holds it, for as long as that answer may still come. `rides` = which one that is: the frame that goes after all
   *  names it → as parkPaced */
  function keepBehind(gid, member, rec, why, { rides, forMs = LATE_WAKE_MS }, { awaitAt = null, vid = null } = {}) {
    const keptFor = rides === 'turn' ? 'unconfirmed' : 'on-the-wire';
    return parkPaced(gid, nowOf(gid, member, rec.at), rec, why, { reason: KEPT_FOR[keptFor].lead, retryInMs: forMs }, { awaitAt, vid, keptFor });
  }
  /** B-574d (r17942: «a message that is held back by a cold memory is a message nobody hears»): A WAKE WHOSE GROUP'S LOG DID NOT COME BACK IN TIME IS OWED, down the park's one road, and
   *  its `ready` waits for the log again. A member that is not running: the end of the ladder's own answer (a wake that names it alone is owed its resume). A jump is never parked as a plain
   *  wake: it stays refused by name. So does a person's own press: it is not made into a turn that nobody pressed for, half a minute later and under the caps of those */
  function owedLate(gid, member, rec, why, r, { awaitAt, vid, pressed }) {
    const owed = pressedByOwner(rec, pressed) ? null : parkPaced(gid, member, rec, why, { reason: G.LOG_LATE, retryInMs: LATE_WAKE_MS }, { awaitAt, vid, keptFor: 'log-late' }), blocked = owed ? null : blockedBy(member);
    if (!owed) return { ...r, ...(blocked && blocked.cause === 'not-running' ? { notRunning: true } : {}) };
    const joined = owed.waitsLift === true, reason = joined ? G.liftReason(owed.why, packetAt(member), now()) : G.lateReason(owed.retryInMs);   // B-54e3 c3a: it joined one that waits for its account, and is said as that one's: no clock asks for it
    store.auditLater({ kind: 'group-wake', groupId: gid, member, why, ok: false, lane: null, reason, refused: 'log-late', spendWhy: null });
    return { ok: false, reason, parked: true, ...(joined ? { refused: 'spend', waits: String(owed.why) } : { refused: 'log-late', retryInMs: owed.retryInMs, retryAt: owed.retryAt }) };
  }
  /** «REACHES», THE ONE READING (acceptance r7, P25, measured: four roads read it four ways — a wake that was not about the
   *  await moved a mention-mode asker's marker past its awaited reply and the settle counted it carried, so the reply was
   *  lost with nobody told; a fall told the sender «it will not reach them» about a reply the next turn hands). A record
   *  reaches this member's report when B-a354's rule hands it (channel-groups' own) OR it is a reply to what the member awaited
   *  that no wake carried yet (`answeredAt`, no `wokeAt`; r5, P20), or the reply the caller's own await wakes it for
   *  (`own = {from, to}`: its row is written after the wake). Not a member / muted: nothing. EVERY road reads it — a wake's
   *  report, the owed frame, the next turn's report, the marker's reading, the fall's words, wakeAll's next-turn promise, the
   *  pending strip, the unread count, an ended pair's count — so what a report hands and what a sender is told are one fact.
   *  → a predicate over records. */
  const answering = new Set();   // {gid, by, from, to, vid}: a reply that is posted and whose asker is not woken yet (post; `vid` = the question it answers). Whatever is composed for that asker meanwhile hands it, or it would only move the asker's mark past it
  function reachFor(g, member, own = null) {
    const m = g && G.memberOf(g, member);
    if (!m || m.notify === 'mute') return () => false;
    const spans = Object.values(g.awaits || {}).filter((e) => e && e.by === member && Number.isFinite(e.answeredAt) && !Number.isFinite(e.wokeAt)).map((e) => [Number(e.at), Number(e.answeredAt)]);
    for (const a of answering) if (a.gid === g.id && G.memberNow(g, a.by, a.to) === member) spans.push([a.from, a.to]);
    if (own && Number.isFinite(Number(own.from))) spans.push([Number(own.from), Number(own.to)]);
    return (r) => !!r && (G.reachesReport(g, member, r) || (!G.takenBackFrom(g, member, r) && spans.some(([from, to]) => Number(r.at) > from && Number(r.at) <= to)));   // B-0ec4: an awaited reply its sender took back is no reply
  }
  const isMessage = (r) => !!r && ((r.raw && r.raw.kind) || 'message') === 'message';   // a record with no kind is an old message
  /** WHAT HAS NOT BEEN HANDED TO `cid` — lane queued-is-not-woke laws 2 + 3, SHAPE C (主开发 2026-11-13 13:35Z, 13:42Z). Asked
   *  of the hub's own record AT THIS MOMENT and nothing kept: each group's log (the fold, read off the loop) and the member's
   *  marks, through the SAME reach the next report uses (reportsForTurn → reportFor with `also: reachFor` — mute reaches
   *  nothing, `mention` only what @-names it or an awaited reply) — unreceivedFor, THE one record filter — never its own; plus each frame groups.json
   *  holds behind its turn (queued / restashed: its records in (from, upTo]). THE GATE (law 1 as ruled): a group is read only
   *  when its mark — or a held frame's start — is older than `olderThan` with records after it (persisted facts: a restart
   *  changes nothing). An ended conversation, an archived group or a closed pair waits for nothing. At the read's bound (the
   *  tail does not reach back to the mark or a frame's start) no count is said and the oldest is the oldest it SAW
   *  (`atLeast`) — the reading's OWN bound: the newest WAIT_READ records or WAIT_READ_BYTES, a suite may widen it.
   *  → {groups: [{gid, name, n (null at the bound), oldest, atLeast, senders: {cid: {n, oldest}}}], reads} */
  async function readWaiting(cid, { now: t = now(), olderThan = 0, limit = WAIT_READ, maxBytes = WAIT_READ_BYTES } = {}) {
    const out = { groups: [], reads: 0 };
    if (!G.isCid(cid) || endedOf(cid)) return out;
    const cut = t - olderThan;
    const live = (g) => g && !g.archivedAt && !g.closed;
    const floorOf = (m) => Math.max(Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : -Infinity, Number(m.joinedAt) - 1);
    const heldOf = (m) => (Array.isArray(m.queued) ? m.queued : []).filter((q) => q && (q.state === 'queued' || q.state === 'restashed') && Number.isFinite(Number(q.upTo)));
    const fromOf = (m, q) => Math.max(Number.isFinite(q.from) ? q.from : -Infinity, Number(m.joinedAt) - 1);
    for (const g0 of Object.values(all())) {
      const m0 = live(g0) ? G.memberOf(g0, cid) : null;
      if (!m0 || m0.notify === 'mute') continue;
      const fl0 = floorOf(m0);
      if (!((Number(g0.lastAt) > fl0 && fl0 <= cut) || heldOf(m0).some((q) => fromOf(m0, q) <= cut))) continue;
      out.reads++; waitReads++;
      const { records: tail, whole: all } = await readFoldedAsync(g0.id, { limit, maxBytes, windowBytes: WAIT_READ_WINDOW });
      await new Promise((r) => setImmediate(r));   // the sweep yields to the loop between reads (主开发 15:30Z: no hold over 20 ms)
      // after the read: the group and the marks as they are NOW (a report may have landed while it read)
      const g = getGroup(g0.id), m = live(g) ? G.memberOf(g, cid) : null;
      if (!m || m.notify === 'mute' || endedOf(cid)) continue;
      const take = unreceivedFor(g, cid);   // THE one record filter (messages; for `mention`, reachFor — the next report's reach, an awaited reply included); mute never gets here
      const mine = (r) => !!r && !!r.author && r.author.id !== cid && take(r);
      const fl = floorOf(m), held = heldOf(m);
      const first = tail.length ? Number(tail[0].at) : Infinity;
      const whole = all || first <= Math.min(fl, ...held.map((q) => fromOf(m, q)));
      const recs = tail.filter((r) => mine(r) && (Number(r.at) > fl || held.some((q) => Number(r.at) > fromOf(m, q) && Number(r.at) <= Number(q.upTo))));
      if (!recs.length) continue;
      const senders = {};
      for (const r of recs) { const s = senders[r.author.id] || (senders[r.author.id] = { n: 0, oldest: Number(r.at) }); s.n++; if (Number(r.at) < s.oldest) s.oldest = Number(r.at); }
      if (!whole) for (const s of Object.values(senders)) s.n = null;
      out.groups.push({ gid: g.id, name: g.name, n: whole ? recs.length : null, oldest: Math.min(...recs.map((r) => Number(r.at))), atLeast: !whole, senders });
    }
    return out;
  }
  let waitReads = 0;   // the reading's group-log reads (the suites' pin: what a sweep costs)
  // THE READING'S OWN BOUND (主开发 15:30Z, item 5 — the loop stays clear: no single hold over 20 ms): the newest WAIT_READ records
  // or WAIT_READ_BYTES of a log, whichever comes first, in WAIT_READ_WINDOW slices — far smaller than the report's LOG_READ.
  // Beyond it: no count, «since at least» the oldest it saw.
  const WAIT_READ = 200, WAIT_READ_BYTES = 256 * 1024, WAIT_READ_WINDOW = 64 * 1024;
  /** «NEVER RECEIVED», THE ONE COUNT (acceptance r8, F3, measured: the ended pair's count read «reaches» and called a
   *  muted member's 3 undelivered messages 0, while its unread count said 3): every record for a mode that hands everything
   *  (always / next-turn) or nothing (mute — none of them was received); for `mention`, what reaches it (reachFor). The
   *  unread count and an ended pair's «N messages were not delivered» both read it. → a predicate over records.
   *  …AND WHICH RECORDS COUNT (acceptance r9, F3′, measured: one rename after the marker ⇒ unread 4, «3 not delivered»):
   *  the MESSAGES people wrote. A system row (create, invite, kick, leave, rename, archive, closed / ended, a clear's
   *  replacement) is the group's own fact: it stays in the log and rides the report, it is never unread and never «not
   *  delivered». The filter lives HERE only; neither reader keeps its own (the census). */
  function unreceivedFor(g, who) {
    const mode = modeOf(g, who);
    const reach = mode === 'mention' ? reachFor(g, who) : null;
    const m = G.memberOf(g, who);
    return (r) => isMessage(r) && !G.takenBackFrom(g, who, r) && !(m && m.had && G.hadAlready(m, Number(r.at))) && (!reach || reach(r));   // B-0ec4: one taken back waits for nobody · B-3a0a: a row that was two was handed that stretch
  }
  /** B-0ec4 — ON ITS WAY: the stretch (from, upTo] a report or a wake composed for a member holds, from the moment it is composed (in the
   *  same step, before anything can be asked about it) until ITS OWN road says what became of it: read by a turn, waiting in a queue, not
   *  gone. A report handed to a hook's answer moves its marker only when a turn confirms it, and that turn may already be reading it:
   *  «waiting» on the page, too late for its sender. ANOTHER ROAD'S ANSWER ENDS NO STRETCH: a wake that is queued moves the marker past a
   *  record the unconfirmed answer beside it holds too. One nobody confirmed within the bound an unconfirmed answer has (src/turn-carry.js)
   *  is composed again by the next report — its words wait, and may have been read (`wasOut`). A wake still at its post has no bound (`at`
   *  null). In memory: a hub that stops between an answer and its confirm forgets it (the next report hands the words). */
  const onWay = new Map();   // `${gid}|${member}` → [{from, upTo, at, turn}, …]
  const ownsUp = (g, member, x) => { const m = g && G.memberOf(g, member); return !!m && (x.upTo > memberSince(m) || G.frameMeets(m, x.from, x.upTo)); };   // else every record of it was read: the marker says so
  const noteOnItsWay = (gid, member, upTo, at = null) => {
    const g = getGroup(gid), m = g && G.memberOf(g, member), k = gid + '|' + member;
    const x = { gid, member, from: m ? memberSince(m) : null, upTo, at, turn: at !== null, since: now() };
    if (m && Number.isFinite(upTo)) onWay.set(k, [...(onWay.get(k) || []).filter((y) => ownsUp(g, member, y)), x].slice(-200));
    return x;
  };
  const noMoreOnItsWay = (x) => { const k = x.gid + '|' + x.member, l = (onWay.get(k) || []).filter((y) => y !== x); if (l.length) onWay.set(k, l); else onWay.delete(k); };
  /** a turn's report by its mark: the newest one that reaches there */
  const turnsOnItsWay = (gid, member, upTo) => (onWay.get(gid + '|' + nowOf(gid, member, upTo)) || []).filter((x) => x.turn && !x.start && x.upTo === upTo).pop() || null;
  const onItsWayOf = (g, member) => {
    const k = g.id + '|' + member, open = (onWay.get(k) || []).filter((x) => ownsUp(g, member, x));
    if (!open.length) { onWay.delete(k); return {}; }
    const t = now(), fresh = (x) => x.at === null || t - x.at < UNCONFIRMED_MS, spans = (xs) => xs.map((x) => [x.from, x.upTo]);
    return { onItsWay: spans(open.filter(fresh)), wasOut: spans(open.filter((x) => !fresh(x))) };
  };
  /** A TURN WHOSE REPORT IS THE DELIVERY: a resumed conversation's hand-over names no words, its one frame starts the turn and that turn's
   *  report hands over what waits. From the hand-over's last door on (src/server/stash-handover.js) that report is on its way like a composed
   *  one: a paired machine may hold the frame until the session's inbox opens. → the frame's answer: one that did not go gives them back.
   *  When a turn of that conversation BEGINS (`turnBegan`, src/agent-routes.js, right before its report is composed) this is over: on its way
   *  is what that report holds. What did not fit it, or found no room at all, waits again */
  function reportStarts(cid) {
    const xs = Object.values(all()).filter((g) => { const m = G.memberOf(g, cid); return !!m && m.notify !== 'mute' && !g.closed && Number(g.lastAt) > memberSince(m); }).map((g) => Object.assign(noteOnItsWay(g.id, cid, Number(g.lastAt), now()), { start: true }));
    return (r) => { if (!(r && r.ok) && !mayHaveLanded(r)) givenBack(xs); };
  }
  /** a report that did not go gives its place back: the wakes kept behind it are looked at now, not at the end of the wait it had named (keepBehind; 主开发 r18217) */
  function givenBack(xs) {
    for (const x of xs) noMoreOnItsWay(x);
    if (deliver && typeof deliver.waitOver === 'function') for (const x of xs) for (const id of idsOf(getGroup(x.gid), x.member)) deliver.waitOver(id, OWED, (e) => !!e.meta && e.meta.gid === x.gid);
  }
  function turnBegan(cid) { for (const gid of Object.keys(all())) for (const x of onWay.get(gid + '|' + cid) || []) if (x.start) noMoreOnItsWay(x); }
  /** a post that failed AFTER its words may have left the hub: the machine never answered, or the socket took part of the frame */
  const mayHaveLanded = (r) => !!r && !r.ok && (r.unanswered === true || r.phase === 'write');
  /** what the unread memo and the strip's memo must also key on: the awaited replies that reach a `mention` member (they change with no new record) */
  const reachSig = (g, who) => Object.values(g.awaits || {}).filter((e) => e && e.by === who && Number.isFinite(e.answeredAt) && !Number.isFinite(e.wokeAt)).map((e) => `${e.at}:${e.answeredAt}`).concat([...answering].filter((a) => a.gid === g.id && a.by === who).map((a) => `${a.from}:${a.to}`)).filter((x, i, xs) => xs.indexOf(x) === i).join(',');
  async function wakeOnce(g, gid, member, rec, why, awaitAt = null, { pressed = null, jump = null, since, flight }) {
    const lead = `${why === 'await' || why === 'both' ? G.awaitLead(awaitAt, why) : WAKE_LEAD[why] || 'You were woken'} — group messages (vibespace-msg):`;
    const early = (code) => (jump ? { jump: { level: jump, outcome: 'refused', code } } : {});   // r12158 S7: a wake that ends before the ladder still answers the jump
    const asked = G.wakeVerdict(g, member, rec).wake, ahead = flight.ahead, reads = logsReady([gid], logWaitMs, since);
    if (reads || ahead.length) {
      if (reads) await reads;   // the log first: the one before it has its whole time for its own post, however long the read took
      if (ahead.length) { await behind(ahead); const again = logsReady([gid]); if (again) await again; }
      g = getGroup(gid) || g; [rec] = G.recordsNow(g, RC.foldClears([rec], g.cleared)); member = G.memberNow(g, member, rec.at);   // …as the group, the member and the message are behind that wait
    }
    if (G.takenBackFrom(g, member, rec)) return { ok: false, reason: 'its sender took the message back', ...early('nothing') };   // B-0ec4: taken back between its post and its wake — nobody is woken for it, whatever else waits
    const fell = wakeFell(g, member, rec, asked, why);
    if (fell) return { ok: false, reason: fell.reason, refused: fell.refused, ...(jump ? { jump: { level: jump, outcome: 'not-woken', code: fell.code, handed: reachFor(g, member)(rec) } } : {}) };
    const rides = onItsWayAlready(g, member, rec, ahead);
    if (rides) {
      const { of, ...said } = rides;
      if (of) { flight.handed = of.handed; flight.went = of.went; }   // whoever stands behind this one rides on the same frame
      store.auditLater({ kind: 'group-wake', groupId: gid, member, why, ok: false, lane: null, reason: `on its way already (${rides.rides === 'turn' ? 'its own turn' : 'another wake'}${rides.unsure ? ', not confirmed yet' : ''}) — no turn started`, refused: null, spendWhy: null, ...(jump ? { jump } : {}) });
      return { ok: true, lane: null, ...said, ...early('on-its-way') };   // a jump that rides used no level: said by name
    }
    let logW; try { logW = readLog(gid); } catch (e) { sayUnreadable(gid, e); return { ok: false, reason: 'the group\'s messages could not be read', refused: 'log-unread', ...(e && e.code === 'ELATE' ? { late: true, cardText: rec.text } : {}), ...early('log-unread') }; }   // r7157: no wake from a log not read (one that did not come back in time: owedLate)
    const also = reachFor(g, member, awaitAt != null ? { from: awaitAt, to: rec.at } : null);
    const tell = tellIn(member, { [gid]: rec.at });   // row B-5418
    const rep = G.reportFor(g, logW, member, { budget: WAKE_BUDGET - (tell ? Buffer.byteLength(tell.words, 'utf-8') + 2 : 0), lead, also });   // an awaited reply reaches the asker whatever its mode, on every road and whatever this wake is about (acceptance r4, P14; r7, P25)
    if (!rep || rep.fits === false) return { ok: false, reason: rep ? 'the report does not fit a wake' : 'nothing to deliver', ...early(rep ? 'report-unfit' : 'nothing') };
    const ran = midTurn(member);   // row B-5418: as it goes out
    const way = noteOnItsWay(gid, member, rep.upTo);   // B-0ec4: composed ⇒ no longer its sender's to take back, until the ladder says what became of it
    if (tell) way.apart = tell.apart;   // row B-5418
    flight.handed = handedIn(logW, G.memberOf(g, member), rep.upTo, also); flight.out = performance.now();
    let r, wcText = null;   // wcText: the wake card's text — a stopped member's owed wake carries the SAME card (piece 7)
    if (!deliver || typeof deliver.deliverToConversation !== 'function') r = { ok: false, reason: 'no delivery ladder wired' };
    else {
      try {
        // `group` (lane group-report-card): the ladder's own card after a successful post is the GROUP card — the
        // sender → the group, the message that woke it — keyed like a report's (a later re-report renders no second)
        const self = !!(rec.author && rec.author.id === G.OWNER);
        const wc = wakeCardOf(rep, rec);
        wcText = wc.text;
        // lane owner-press-attended: the USER's own post (G.OWNER — only routes/channels.js's cookie-only owner routes
        // author it, the wake count echoed back first) is an ATTENDED turn; an agent's post stays peer-message. Both
        // literals spelled (the spend census reads them); ONE ladder site. r2: and only with its door's PRESS (`pressed`,
        // write-origin isPress) — an owner record woken later by nobody's press (a timer) is peer-message
        const paid = self && isPress(pressed) && !passesHeld(g, member, rec) ? { spendReason: 'owner-group-wake' } : rec.raw && rec.raw.urgent ? { spendReason: 'urgent', urgentBy: urgentBy(rec.author && rec.author.id, g) } : { spendReason: 'peer-message' };   // (an urgent one with a jump; every other goes by urgentOne)
        r = await deliver.deliverToConversation(member, tell ? `${rep.text}\n\n${tell.words}` : rep.text, { kind: 'peer', ...paid, starter: rec.author && rec.author.id && rec.author.id !== G.OWNER ? { kind: 'agent', id: rec.author.id, name: displayName(g, rec.author.id) } : { kind: 'person' }, ...(jump ? { jump, jumpId: rec.id || null, jumpFrom: (rec.author && rec.author.id) || null, jumpShared: sharesGroup(rec.author && rec.author.id, member) } : { parksPicture: true }), wakeMark: { gid, upTo: rep.upTo }, fromName: `${displayName(g, rec.author.id)} · ${g.name}`, cardText: wc.text, group: { id: g.id, name: g.name, at: rec.at, from: self ? null : displayName(g, rec.author.id), self, via: 'wake', ...wc.authors } });
      } catch (e) { r = { ok: false, reason: 'delivery threw: ' + (e && e.message) }; }
    }
    const line = { kind: 'group-wake', groupId: gid, member, why, ok: !!(r && r.ok), lane: (r && r.lane) || null, reason: r && !r.ok ? r.reason || null : null, refused: (r && r.refused) || null, spendWhy: (r && r.why) || null, ...(jump ? { jump } : {}) };   // B-60a0 (r12134): who jumped whom at which level is read here
    // B-574d (主开发 r15483 / r15646 (2)): a wake that WENT is written before its poster hears of it — its line takes its place now and is waited
    // for AFTER THE MARK: a second wake of this member meanwhile must not carry these words again. A refused or paced one: in its order, not waited for
    const told = r && r.ok ? store.audit(line) : null; if (!told) store.auditLater(line);
    // B-60a0 (主开发 r12131): a jump's outcome is the ladder's OWN answer — ran (a new turn), into-turn (the harness took it into
    // its running turn), waits (queued behind a turn that began first: its level unused), refused (the ladder's verdict, its code)
    // B-60a0 U2: handed (the target's running wrapper took the level: it acts by its own road, and says what it did on its own record)
    const jumped = jump ? { level: jump, outcome: r && r.ok ? (r.jumpHanded || r.turnUnknown ? 'handed' : r.queued ? 'waits' : r.intoTurn ? 'into-turn' : 'ran') : 'refused', ...(r && r.ok && r.turnUnknown ? { code: 'inbox' } : {}), ...(r && !r.ok ? { code: r.code || r.refused || null } : {}) } : null;
    const withJump = jumped ? { jump: jumped } : {};
    if (r && r.ok && !r.queued) flight.landed = { from: way.from, upTo: rep.upTo, at: Number(rec.at), vids: [] };   // before its mark, which settles what it carried (wokeWith)
    // r13239 (4): a HANDED jump is said as handed alone — its mark held as any frame a running turn has not carried yet (law 1), never
    // listed as waiting behind that turn as well (the level stops it)
    if (r && r.ok && r.queued && r.jumpHanded) { try { await markQueued(gid, member, rep.upTo, { since: r.since, jump: true, held: way.from, own: rep.count > 1 ? Number(rec.at) : null }); } finally { noMoreOnItsWay(way); } flight.went = { lane: r.lane || null, queued: true, since: Number.isFinite(r.since) ? r.since : null }; flight.over(); await told; return { ok: true, lane: r.lane || null, ...withJump }; }
    if (r && r.ok && r.queued) { try { await markQueued(gid, member, rep.upTo, { since: r.since, held: way.from }); } finally { noMoreOnItsWay(way); } flight.went = { lane: r.lane || null, queued: true, since: Number.isFinite(r.since) ? r.since : null }; flight.over(); await told; return { ok: true, ...flight.went, ...withJump }; }   // law 1: waiting, not woke
    if (r && r.ok) { try { await markReported(gid, member, rep.upTo, way.from, { into: wentInto(r, ran) }); } finally { noMoreOnItsWay(way); } flight.went = { lane: r.lane || null, ...(r.intoTurn ? { intoTurn: true } : {}) }; flight.over(); await told; return { ok: true, ...flight.went, ...withJump }; }
    if (mayHaveLanded(r)) way.at = now(); else noMoreOnItsWay(way);   // B-0ec4: it did not go — its sender's to take back again; its post ended with no word whether it went — unconfirmed from here
    const lift = r && r.refused === 'spend' && (isPictureWhy(r.why) || isHoldWhy(r.why) || (isCapWhy(r.why) && r.places)) && (!jump || isHoldWhy(r.why)) ? { why: r.why, places: r.places || null, packet: r.packet || (isHoldWhy(r.why) && r.retryAfter ? { at: r.retryAfter } : null) } : null;   // B-54e3 c3a (M4): a wait of moments — its caller parks it (parkLift). One that jumps waits for none of those, but for the end of a hold as any: its sender reads that it goes in then
    (log.info || log.log || (() => {})).call(log, `[groups] wake of ${member.slice(0, 8)} in ${gid} (${why}) not delivered: ${(r && r.reason) || 'refused'}${r && r.asking ? '' : lift ? ' — it waits for that' : ' — it rides that member\'s next report'}`);
    return { ok: false, reason: (r && r.reason) || 'undelivered', refused: (r && r.refused) || null, ...(lift ? { lift } : {}), ...(r && r.asking ? { asking: true } : {}), ...(r && r.unreachable ? { unreachable: true } : {}), ...(r && r.notRunning ? { notRunning: true, cardText: wcText } : {}), ...withJump };
  }
  /** A WAKE OF A STOPPED MEMBER (the manager design's piece 7): the ladder answered «not running». A wake that names this
   *  member ALONE (an agent's `send --wake` into a pair, an @name of one member, a dispatch) is OWED: the conversation goes
   *  to the hub's one resume line (conversation-deliver `parkEndedWake`, producer 'groups', the pace's own reason
   *  'peer-message') and the group report rides the turn its hand-over starts — the log stays the one store, the park holds
   *  no words. A fan-out (a whole group's --wake, «always», an invite) only waits, said to the sender. The
   *  OWNER's own post is never owed here: a person's page offers its own resume (a press never waits on the line).
   *  → {parked, id} | {code} (it only waits: why) | null (not judged: the owner, or no park wired) */
  function endedWakeOf(g, member, rec, why, cardText = null) {
    const from = rec && rec.author && rec.author.id;
    if (!from || from === G.OWNER) return null;
    const names = (Array.isArray(rec.mentions) ? rec.mentions : []).filter((x) => x && x.id && x.id !== from), named = why !== 'urgent' ? names.length : names.some((x) => x.id === member) ? names.length : g.members.length - 1;   // row B-8c64: an urgent post wakes whoever reads the group, and resumes only whom it is for: the one it names, or the other one of two
    const v = DW.owesWake({ producer: 'groups', wake: true, addressees: why === 'mention' || why === 'both' || why === 'urgent' ? named : null });
    if (!v.owe) return { code: v.code };
    if (!deliver || typeof deliver.parkEndedWake !== 'function') return null;
    try {
      const fromName = `${displayName(g, rec.author.id)} · ${g.name}`;
      const p = deliver.parkEndedWake(member, { producer: OWED, spendReason: 'peer-message', ...(why === 'urgent' ? { urgent: urgentBy(from, g) } : {}), kind: 'peer', fromName, cardText: cardText || rec.text, sender: from, reason: 'a message with a wake', meta: { gid: g.id, at: rec.at, why, fromName, memberName: displayName(g, member) } });   // (`fromName` in its own mark: a wake that several messages share has one for each, row B-ae0a)
      return p && p.parked ? p : null;
    } catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] the wake owed to stopped ${String(member).slice(0, 8)} in ${g.id} could not be parked: ${(e && e.message) || e} — it rides that member's next report`); return null; }
  }
  /**
   * THE WAKE PACE for one sender (r2): `mayWake(member) → true | {reason}`
   * with `mayWake.refund(member)`. A grant RESERVES the slot at once (five
   * concurrent posts see each other's reservation), and a wake that did not
   * go out refunds its PAIR stamp (r3: the attempt stays in the sender's
   * per-minute count). The ledger is the store's `wake-pace.json` (the PURE
   * rules: G.paceVerdict / paceGrant / paceRefund / prunePace) — persisted,
   * so a restart forgets no floor. Asked by the agent routes for every agent
   * sender and by the owner's routes when auth is off (the owner cannot be
   * told apart from a local agent there).
   */
  function pacerFor(sender) {
    const tokens = new Map();
    const mayWake = (member) => {
      if (groupsPaused()) return { reason: 'store-blocked', why: groupsPausedWords(), rule: 'paused', retryInMs: 60_000 };   // B-f276: no grant over floors nobody read — parked, asked again
      const at = paceClock();
      const live0 = store.pace.live();
      // r3: a stamp in the FUTURE is not a wake (a backward clock step, a
      // clock-ahead boot's ledger) — the prune drops it; say so once, here
      const fut = G.paceFuture(live0, at);
      if (fut) (log.warn || log.log || (() => {})).call(log, `[groups] wake-pace.json held ${fut} stamp(s) in the future (the clock stepped back, or a clock-ahead boot wrote them) — dropped; they were not wakes`);
      const st = G.prunePace(live0, at);
      const v = G.paceVerdict(st, { sender, member, at });
      if (!v.ok) { store.pace.set(st); return { reason: v.reason, why: v.why, rule: v.rule, retryInMs: v.retryInMs }; }
      const gr = G.paceGrant(st, { sender, member, at });
      store.pace.set(gr.state);
      tokens.set(member, gr.token);
      return true;
    };
    mayWake.refund = (member, { attempted = true } = {}) => {
      const tk = tokens.get(member);
      if (!tk) return;
      tokens.delete(member);
      // r3: the PAIR goes back (a refusal never floors that target's next
      // wake), the ATTEMPT stays in the sender's minute — so a sender at the
      // spend ceiling reaches the authorizer at most SENDER_WAKES times a
      // minute, never in an unbounded loop. r4: `attempted:false` = the act
      // THREW before anything reached the authorizer or the adapter (a
      // blocked / full store) — not an attempt, so the minute goes back too
      store.pace.set(G.paceRefund(store.pace.live(), tk, { keepSender: attempted !== false }));
    };
    mayWake.sender = sender;   // lane paced-wake-retry: a producer that parks a refused wake names whose ledger re-judges it
    /** THE HARD BOUND (the owner's rule): a paced wake past its 60 min goes whatever the verdict; the slot is stamped all the same, so the next wake reads a true ledger */
    mayWake.force = (member) => {
      if (groupsPaused()) return { ok: false, reason: 'store-blocked', why: groupsPausedWords(), rule: 'paused', retryInMs: 60_000 };   // B-f276: no grant past the bound over floors nobody read — ok:false IS the deliverer's refused force (its read r1 M1)
      const at = paceClock();
      const gr = G.paceGrant(G.prunePace(store.pace.live(), at), { sender, member, at });
      store.pace.set(gr.state);
      tokens.set(member, gr.token);
    };
    return mayWake;
  }
  // ── THE WAKE OWED (lane paced-wake-retry, 2026-11-07 — the owner: «目前 wake 的消息如果被节流排队了，节流时间到了会自动发出吗？…
  // 那这样会不会导致我需要做自动化任务从此卡住了？»). A wake the pace refused used to wait for a turn nothing would start: an
  // unattended chain stalled until a person typed. It is PARKED now (conversation-deliver's retry park): the first
  // retry at the window's end, then the backoff and the 60-min / attempt bounds. THE PARK HOLDS NO WORDS — the group log
  // stays the one store, so a clear reaches what the retry reads, a turn's report that carried the message is what
  // cancels it, and `meta` names only the group, the newest record owed and the senders. ONE entry per (group, member)
  // ⇒ two paced wakes = ONE frame, one wake; the report is rendered when the frame leaves. THE OWNER'S RULE: the intention
  // was a WAKE. It opens a turn at the window's end, at the latest at the park's hard bound; the only earlier end is a turn
  // that carried the words; only the spend gate may refuse it outright (said to the owner by the guard, to the sender here).
  const OWED = 'groups';
  const i18nKey = (s) => s;   // marks a sentence the client says in its own language
  /** WHY THE PARK HOLDS A GROUP'S WAKE (主开发 r18035, r18037: ONE road for every cause). `meta.keptFor` is a word of this table and stays beside the wake for as long as it waits; none: its pace. The frame's lead and the audit take their words here, the journal says «kept» and never «paced» where there is one, the owner's item says nothing of
   *  the pace, and the deliverer asks only whether there is one (a frame of several then names no cause). ONE MORE CAUSE is one more row: its road hands the word to parkPaced as parkAsking does (an awaited reply's own line: channel-groups awaitState). Two wakes for different causes that meet in one entry name none (`several`) */
  const BY_PACE = { lead: 'VibeSpace held this wake for the wake pace', sent: 'paced — sent when the window ended' };
  const KEPT_FOR = {
    'log-late': { lead: `VibeSpace held this wake because ${G.LOG_LATE}`, sent: 'kept — sent once the group\'s messages were read' },
    unconfirmed: { lead: 'VibeSpace held this wake because a turn of yours was handed these messages, and nothing confirmed it', sent: 'kept — sent because nothing confirmed the turn that was handed its messages' },
    'on-the-wire': { lead: 'VibeSpace held this wake because another wake was on its way to you with these messages', sent: 'kept — sent because nothing confirmed the wake that was on its way with its messages' },
    asked: { lead: 'VibeSpace held this wake until it knew which conversation your terminal runs', sent: 'kept — sent once it was known what its terminal runs' },
    urgent: { lead: 'it goes ahead of what waits', sent: 'urgent — sent at once' },   // row B-8c64
    account: { lead: 'VibeSpace held this wake until a turn nobody typed could start on your account', sent: 'kept — sent once a turn nobody typed could start on its account' },   // B-54e3 c3a: parkLift
    several: { lead: 'VibeSpace held this wake', sent: 'kept — sent once nothing held it' },
  };
  const causeOf = (meta) => (meta && Object.hasOwn(KEPT_FOR, meta.keptFor || '') ? KEPT_FOR[meta.keptFor] : BY_PACE);
  function mergeOwed(a, b) {
    const awaited = (x) => x && (x.why === 'await' || x.why === 'both'), asked = (x) => x && x.why === 'dispatch';
    const lead = awaited(b) ? b : awaited(a) ? a : !asked(b) && asked(a) ? a : b;
    return { gid: b.gid, at: Math.max(Number(a.at) || 0, Number(b.at) || 0), fromAt: Math.min(...[a, b].map((x) => Number(x.fromAt ?? x.at)).filter(Number.isFinite)), why: lead.why, awaitAt: lead.awaitAt == null ? null : lead.awaitAt, vids: [...new Set([...(a.vids || []), ...(b.vids || [])])], ...(a.keptFor || b.keptFor ? { keptFor: a.keptFor === b.keptFor ? b.keptFor : 'several' } : {}) };
  }
  /** …one entry a (group, MEMBER), named by the place it joined at: an id may have been another member's name before (B-3a0a: whoever opened it again and was invited), and what waits under it for that
   *  one is not this one's, whether that one is there still, has left or has a wake on the wire. What waits for this member already (an older VibeSpace's names the group alone) keeps its name */
  const parkKey = (gid, id) => {
    const g = getGroup(gid), m = g && G.memberOf(g, id); if (!m) return gid;
    const its = typeof deliver.owedEntries === 'function' ? deliver.owedEntries(id, OWED).find((e) => e.meta && e.meta.gid === gid && Number(e.meta.at) >= Number(m.joinedAt)) : null;
    return its ? its.key : `${gid}|${m.joinedAt}`;
  };
  const blockedBy = (member) => (deliver && typeof deliver.wakeBlock === 'function' ? deliver.wakeBlock(member) : null);   // {cause, why} | null, the park's own gate read for its words
  /** THE ONE ROAD OF A GROUP'S WAKE INTO THE PARK: a wake the pace refused (parkPaced), and one that goes on under another id (askedUnder) */
  const parkOwed = (gid, member, more) => deliver.parkOwedWake(member, { producer: OWED, key: parkKey(gid, member), spendReason: 'peer-message', kind: 'peer', merge: mergeOwed, ...more });
  /** Park the wake `pace` refused → {parked, id, retryAt, retryInMs} | null (no wait was named, or no park is wired: the
   *  caller's words say the message rides the next report, which is then the truth). */
  function parkPaced(gid, member, rec, why, pace, { awaitAt = null, vid = null, keptFor = null } = {}) {   // `keptFor`: another cause than the pace, a word of KEPT_FOR
    if (!pace || !(Number(pace.retryInMs) > 0) || !deliver || typeof deliver.parkOwedWake !== 'function') return null;
    // THE PACE PARKS ONLY A WAKE THAT COULD FIRE (acceptance r4, P13, measured: a --wake to 30 stopped members parked 22, each fell with its own notice, and two real receipts fell off the sender's stash cap): a target that is not running is answered at once with the truth. The gate is the park's own door (r6, P22); `parked:false` ⇒ null
    try {
      const owed = parkOwed(gid, member, {
        retryInMs: Number(pace.retryInMs), ...(pace.lift ? { lift: pace.lift } : {}), sender: rec.author && rec.author.id, reason: pace.rule || pace.reason || 'rate floor',
        text: `A wake VibeSpace held for the pace — vibespace-msg read ${gid}`, ...(keptFor ? { text: `A wake VibeSpace held — vibespace-msg read ${gid}` } : {}), meta: { gid, at: rec.at, fromAt: rec.at, why, awaitAt, vids: vid ? [vid] : [], ...(keptFor ? { keptFor } : {}) },
      });
      return owed && owed.parked ? owed : null;
    } catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] a ${keptFor ? 'kept' : 'paced'} wake of ${String(member).slice(0, 8)} in ${gid} could not be parked: ${(e && e.message) || e} — it rides that member's next report`); return null; }
  }
  /** …AND ONE THAT MET A TERMINAL WHOSE MACHINE IS BEING ASKED WHICH CONVERSATION RUNS THERE (row B-8656; the ladder's `asking`): kept by the same road, for the group's log holds its words, and sent once that is known, for however long its machine is away: the park sets it aside
   *  meanwhile (conversation-deliver heldWhy). Nothing went out, so whoever calls gives the pace slot back; the one that is sent asks the pace itself → as parkPaced, `reason` = what its sender is told | null */
  const ASKING_MS = 5000;
  function parkAsking(gid, member, rec, why, r, more) {
    const owed = r && r.asking ? parkPaced(gid, member, rec, why, { retryInMs: ASKING_MS, reason: r.reason }, { ...more, keptFor: 'asked' }) : null;   // (no pace held this one, and whatever is said of it later says so)
    return owed && { ...owed, reason: `${r.reason}; this wake is kept, and sent once that is known` };
  }
  /** …and one the spend gate refused for a moment (B-54e3 c3a, M4: the turn before it on its account, or what the hub knows of who pays), the same way: asked at that
   *  lift, once (`lift`: no clock, so no instant is named), and its turn of the pace is asked for then → {reason} | null. Joined to a wake that waits by a clock already (the
   *  pace's, or one kept behind something else), it brings that one's instant forward: asked in a second, the two wait for that lift together (主开发 r18217). `waits`: what of the gate's it waits for, by its word, for whoever has to know how long that lasts (src/wake-heard.js) */
  function parkLift(gid, member, rec, why, r, more) {
    const reason = r && r.lift ? G.liftReason(r.lift.why, r.lift.packet, now()) : null, owed = reason ? parkPaced(gid, member, rec, why, { retryInMs: 1, rule: reason, lift: r.lift }, { ...more, keptFor: 'account' }) : null;
    return owed && { waits: String(owed.why), reason: G.liftReason(owed.why, owed.why === r.lift.why ? r.lift.packet : packetAt(nowOf(gid, member, rec.at)), now()) };
  }
  /** …and for a caller outside this engine, which keeps no wake itself (a dispatch's owed compaction) → wake's own answer, `parked` when it waits for that lift.
   *  `pace`: the sender's own pace refused it already → nothing is asked, it is kept for the end of that wait, as wakeAll keeps one */
  async function wakeOrPark(gid, member, rec, why, awaitAt = null, { pace = null, ...more } = {}) {
    if (pace) {
      const g = getGroup(gid); if (g) { rec = G.recordsNow(g, [rec])[0]; member = G.memberNow(g, member, rec.at); }
      const held = g && parkPaced(gid, member, rec, why, pace);
      return held ? { ok: false, parked: true, ...(held.waitsLift ? {} : { retryAt: held.retryAt }) } : { ok: false, reason: G.unparkedReason(pace.rule || 'floor') };
    }
    const r = await wake(gid, member, rec, why, awaitAt, more);
    return parkLift(gid, member, rec, why, r) ? { ...r, parked: true } : r;
  }
  /** an awaited reply's row follows its parked wake (`vids` = the awaits it carries) */
  async function patchAwaits(gid, vids, patch) {
    if (!Array.isArray(vids) || !vids.length) return;
    await store.groups.update((gr) => { const g = gr.groups[gid]; if (g && g.awaits) for (const vid of vids) if (g.awaits[vid]) { const next = { ...g.awaits[vid], ...(typeof patch === 'function' ? patch(g.awaits[vid]) : patch) }; for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k]; g.awaits[vid] = next; } });
    announce([gid], null, null, { pending: false });
  }
  /** THE WORDS OF THE OWED WAKE, as the frame leaves: the member's pending report (a clear, a rename, a later message all
   *  count), under a lead that says VibeSpace held it for the pace. null = nothing is owed any more. The group sits out
   *  the member's turn reports until `release` (`flights`, as a wake on its way does). */
  /** THE ONLY SILENT END IS A REPORT THAT CARRIED THE MESSAGE (acceptance r6, P24, measured: under B-a354 the marker also moves past a record the member's mode does not hand it; an owed wake was cancelled as «carried», posts 0, the sender still held «sent in N s»). THE ONE READING of a marker past an owed record, for the settle and for the frame: null = carried, the silent end; else the fall, said. A sender none of whose records the report handed hears it even when another sender's rode. */
  function owedPastMarker(g, m, e) {
    let j;
    // r7390 (6): a read that failed is NOT «carried» (the silent end): the same held wait as owedWords' own read — it waits and is asked again
    try { j = sendersRide(g, m, e); } catch (err) { sayUnreadable(g.id, err); return { wait: 'its group\'s messages could not be read just now — it waits and is asked again', held: true }; }
    if (j.carried && !j.unread.length) return null;
    if (j.carried) { e.senders = j.unread; e.meta = { ...(e.meta || {}), vids: [] }; }   // the carried half settles as carried: its await rows are not this fall's — only a SENDER's record carries a half (r9, F1′)
    if (!j.span.length) return { fall: 'no report would reach it' };
    return { fall: modeFall(m), fallDetail: { why: 'mode-changed' } };
  }
  const modeFall = (m) => `its notify mode is ${m.notify} now, so it no longer asks for a wake`;
  /** WHICH SENDERS' MESSAGES RIDE — THE ONE PER-SENDER READING (acceptance r6, P24; r8, F1: the frame road read only «does
   *  any record still wake it», so a frame went for one sender's @ and another sender's plain line ended unsaid). The entry's
   *  records in [fromAt, at] — after `since` while the marker has not passed them — each judged by reachFor; a sender none of
   *  whose records reach is `unread`. The marker-moved branch (owedPastMarker) and the frame (owedWords) both read it. */
  function sendersRide(g, m, e, since = null) {
    const meta = e.meta || {};
    const to = Number(meta.at);
    const from = meta.fromAt != null && Number.isFinite(Number(meta.fromAt)) ? Number(meta.fromAt) : to;
    const reach = reachFor(g, m.member);   // the SAME reading every report applies (r7, P25)
    const span = readLog(g.id).filter((r) => r && Number(r.at) >= from && Number(r.at) <= to && (since == null || Number(r.at) > since) && !(r.author && r.author.id === m.member)).map((r) => ({ r, handed: reach(r) }));
    const handed = span.filter((x) => x.handed);
    const by = new Set(handed.map((x) => x.r.author && x.r.author.id));
    const senders = Array.isArray(e.senders) ? e.senders : [];
    const whole = meta.fromAt == null || !senders.length;   // an entry that keeps no span (or names no sender) names no one sender's record: read whole
    // B-3a0a: a row that was two was handed some of the span as the other one: a sender whose messages are all among those was heard, and no frame carries them again
    const met = (had) => new Set(span.filter((x) => !x.handed && G.hadAlready(m, Number(x.r.at)) === had).map((x) => x.r.author && x.r.author.id)), hadBy = met(true), leftBy = met(false);
    const heard = whole ? [] : senders.filter((s) => { const id = G.memberNow(g, s, to); return !by.has(id) && hadBy.has(id) && !leftBy.has(id); });
    const unread = whole ? [] : senders.filter((s) => !by.has(G.memberNow(g, s, to)) && !heard.includes(s));
    // THE SENDERS' COVERAGE (acceptance r9, F1′, measured: every sender unread, a NON-sender's @ in the span handed ⇒ «something
    // is handed», the frame went for delta's line alone, alpha kept «sent in N s» and was never told): `carried` = one of
    // THIS ENTRY's senders has a record that rides. A record by someone else carries none of this entry's promise.
    const carried = whole ? handed.length > 0 : unread.length < senders.length;
    return { span, handed, unread, carried, heard };
  }

  /** `hour`: its hour has come, and a wake goes at its hour (the owner's rule): what may still be confirmed holds it no longer */
  function owedWords(cid, e, { hour = false } = {}) {
    if (groupsPaused()) return { wait: groupsPausedWords(), held: true };   // B-f276: waits (no attempt, no fall) — never «no longer in that group» over a list nobody read
    const { gid, at, why, awaitAt } = e.meta || {};
    const g = getGroup(gid);
    const parkedAs = cid; cid = nowOf(gid, cid, at);   // B-3a0a: the park keeps the id it was asked under
    const m = g && G.memberOf(g, cid);
    // a sender holds «sent in N s»: when the promise cannot be kept, the fall says why (LAW 3, 主开发's answer on P3) — never a silent drop. Only a report that carried the message is a silent end: the promise was kept, better
    if (!m || Number(m.joinedAt) > Number(at)) return { fall: 'it is no longer in that group', fallDetail: { why: 'left' } };   // (one that came in behind that place is not the one it was promised to: whoever opened the id of one that went on and left, or the same one, invited again)
    if (G.hadAlready(m, Number(at), Number(e.meta.fromAt ?? at))) return null;   // B-3a0a: a row that was two was handed it
    if (Number(m.reportedUpTo) >= Number(at)) return owedPastMarker(g, m, e);
    if (cid !== parkedAs) return { fall: 'it goes on under another id since', fallDetail: { why: 'id-changed' } };   // B-3a0a: NEVER TO THE ID IT HAD — whoever answers there now is another conversation. The fall asks for this wake again under the one it has (askedUnder)
    // a wait that knows its end says it (`forMs`): it is asked again then, and counts as no try
    const out = Math.max(0, ...flightsOf(g, cid).map(waitFor)); if (out > 0) return { wait: 'another wake of it is on its way', forMs: out };   // what it hands is not known yet
    const held = hour ? null : unanswered(g, cid, Number(at)); if (held) return { wait: 'it was handed these messages, and nothing confirmed it yet', forMs: held.forMs };   // the confirm ends this wake (settleOwed); one that never comes, and the wake goes
    let records; try { records = readLog(gid); } catch (err) { sayUnreadable(gid, err); return { wait: 'its group\'s messages could not be read just now — it waits and is asked again', held: true }; }   // r7157: held, never a fall over a log not read
    // THE VERDICT IS ASKED AGAIN AT THE FRAME (acceptance r2, P3, measured: a member who switched to next-turn after the park was woken and billed, under a lead that said «always»): the member's CURRENT mode decides whether an owed wake still fires, and the lead tells the truth. Any record still owed that wakes it is enough (an @ stands whatever the mode); an awaited reply is the asker's own request, until it mutes the group; so is a dispatch's brief (B-54e3 c3a: posted with no wake of its own, its worker compacted for it)
    const awaited = why === 'await' || why === 'both';
    let nowWhy = why;
    if (!(awaited || why === 'dispatch') || m.notify === 'mute') {
      const since = Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1;
      const stands = records.filter((r) => r && Number(r.at) > since && Number(r.at) <= Number(at)).map((r) => G.wakeVerdict(g, cid, r)).filter((v) => v.wake);
      if (!stands.length) return { fall: modeFall(m), fallDetail: { why: 'mode-changed' } };
      nowWhy = stands[stands.length - 1].why;
    }
    // …AND PER SENDER (r8, F1): a sender none of whose records this frame hands is told now, through the park's door; the frame goes for the rest.
    // NO SENDER RIDES ⇒ NO FRAME (r9, F1′): what the span hands is then only others' records, and each had its own road and
    // verdict (a refusal that named no wait or an undelivered wake: the member's next report, free; a spend refusal: the
    // owner's dial). A frame for them is a billed turn no promise of this entry holds: the entry falls whole, every sender told
    try {
      const heard = m.had ? sendersRide(g, m, e, Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1).heard : [];   // B-3a0a: their promise was kept, as the other row; the frame goes for the rest
      if (heard.length) { e.senders = e.senders.filter((s) => !heard.includes(s)); if (!e.senders.length) return null; }
      const j = sendersRide(g, m, e, Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1);
      if (j.unread.length && !j.carried) return { fall: modeFall(m), fallDetail: { why: 'mode-changed' } };
      if (j.unread.length && deliver && typeof deliver.fellOwedPart === 'function') deliver.fellOwedPart(cid, e, j.unread, modeFall(m), { why: 'mode-changed' });
    } catch (err) { (log.warn || log.log || (() => {})).call(log, `[groups] an owed frame's senders could not be read (${(err && err.message) || err})`); }
    const base = awaited ? G.awaitLead(awaitAt, why) : WAKE_LEAD[nowWhy] || 'You were woken', also = reachFor(g, cid, awaited ? { from: awaitAt, to: at } : null);
    const tell = tellIn(cid, { [gid]: Number(at) });   // row B-5418
    const rep = G.reportFor(g, records, cid, { budget: WAKE_BUDGET - (tell ? Buffer.byteLength(tell.words, 'utf-8') + 2 : 0), lead: `${base} (${causeOf(e.meta).lead}) — group messages (vibespace-msg):`, also });
    if (!rep) return { fall: 'no report would reach it' };   // the marker has not passed it, so nothing carried it: never a silent end (acceptance r4, P14)
    if (rep.fits === false) return { fall: 'the report does not fit a wake' };
    const shown = (Array.isArray(rep.lines) ? rep.lines : []).map((x) => x && x.rec).filter(Boolean);
    const rec = records.find((r) => r && Number(r.at) === Number(at) && !G.takenBackFrom(g, cid, r) && !G.hadAlready(m, Number(r.at))) || shown[shown.length - 1] || null;   // B-0ec4: never the card of a message taken back
    if (!rec) return { fall: 'no report would reach it' };
    const ran = midTurn(cid);   // row B-5418: as it goes out
    const way = noteOnItsWay(gid, cid, rep.upTo);   // B-0ec4
    if (tell) way.apart = tell.apart;   // row B-5418
    let went = null;
    const flight = takeFlight(g, cid); flight.handed = handedIn(records, m, rep.upTo, also); flight.out = performance.now();
    const self = !!(rec.author && rec.author.id === G.OWNER);
    const wc = wakeCardOf(rep, rec);
    return {
      text: tell ? `${rep.text}\n\n${tell.words}` : rep.text, kind: 'peer', fromName: `${displayName(g, rec.author.id)} · ${g.name}`, cardText: wc.text,
      group: { id: g.id, name: g.name, at: rec.at, from: self ? null : displayName(g, rec.author.id), self, via: 'wake', ...wc.authors },
      mark: { gid, upTo: rep.upTo },
      landed: async ({ lane = null, queued = false, since = null } = {}) => {
        if (queued) { went = true; flight.went = { lane, queued: true, since }; const told = store.audit({ kind: 'group-wake', groupId: gid, member: cid, why: nowWhy, ok: true, lane, reason: 'behind its running turn', refused: null, spendWhy: null }); try { await markQueued(gid, cid, rep.upTo, { since, held: way.from }); } finally { noMoreOnItsWay(way); } flight.over(); await told; return; }   // row B-8c64: an urgent one its program can only put behind the turn that runs there: waiting, not read, as a plain wake's (law 1)
        went = true; flight.went = { lane }; flight.landed = { from: way.from, upTo: rep.upTo, at: null, vids: e.meta.vids || [] };
        const told = store.audit({ kind: 'group-wake', groupId: gid, member: cid, why: nowWhy, ok: true, lane, reason: causeOf(e.meta).sent, refused: null, spendWhy: null });   // waited for after the mark, as a wake's own (r15646 (2))
        try { await markReported(gid, cid, rep.upTo, way.from, { into: wentInto({ lane }, ran) }); } finally { noMoreOnItsWay(way); }
        flight.over();
        await patchAwaits(gid, e.meta.vids, { wokeAt: now(), why: nowWhy });
        await told;
      },
      release: (r = null) => { if (!went) { if (mayHaveLanded(r)) way.at = now(); else noMoreOnItsWay(way); } flight.over(); },
    };
  }
  /** ROW B-3a0a: A WAKE THE PARK HELD UNDER THE ID A CONVERSATION HAD (the ladder's files keep it so) found nobody there, or somebody else, whatever that one can take, or nobody can say whose it is by the list of changed ids (row B-8893's mover, which takes such a wake along at the change, goes by that one). The promise is the row's, so it is parked again under the
   *  id that one has now: the same words, senders and awaited replies, one entry, its turn of the pace and of the spend gate as before. Not where the first frame may have been read, nor where the
   *  one that goes on cannot take it either: that fall is said, with the cause of that one. → true: parked · its {cause, why} · null */
  function askedUnder(gid, cid, e, extra) {
    const g = getGroup(gid), m = g && G.memberOf(g, cid), at = Number(e.meta && e.meta.at), why = G.owedOutcome(extra);
    if (!m || Number(m.reportedUpTo) >= at || !deliver || typeof deliver.parkOwedWake !== 'function' || why === 'may-have-landed' || !(extra.why === 'id-changed' || ['not-running', 'not-reachable', ...G.LIVE_FALLS].includes(why))) return null;
    let owed = null;
    try { for (const s of (Array.isArray(e.senders) && e.senders.length ? e.senders : [null])) owed = parkOwed(gid, cid, { retryInMs: 1, sender: s && nowOf(gid, s, at), reason: 'its conversation goes on under another id', text: e.text, meta: e.meta }); }
    catch (err) { (log.warn || log.log || (() => {})).call(log, `[groups] a ${e.meta && e.meta.keptFor ? 'kept' : 'paced'} wake of ${String(cid).slice(0, 8)} in ${gid} could not be asked for again under its new id: ${(err && (err.code || err.name)) || 'an error'}`); }
    return !!(owed && owed.parked) || (owed && owed.blocked) || null;
  }
  /** B-3a0a: a member that went on under another id AND LEFT has no row to ask any more; the line of its leaving says which ids it had → { id, name } | null */
  function leaverOf(g, id, at) {
    let recs; try { recs = readLog(g.id); } catch { return null; }
    const r = recs.find((x) => x && x.raw && Array.isArray(x.raw.was) && Number(x.at) > at && x.raw.was.some((w) => Array.isArray(w) && w[0] === id && at <= Number(w[1])));
    return r ? { id: r.raw.member, name: r.raw.name } : null;
  }
  /** ROW B-5418: A WAKE THAT WAITED FOR THE END OF A HOLD AND WAS NEVER TRIED, and its member's program ended meanwhile (the machine went down): «not running» is its first answer, as at a send, so a member that it names alone is
   *  owed a resume by that same road (endedWakeOf; how it ended is judged at the resume line). Each message of the entry for itself → the senders whose message is owed one, each by the id that it has now (a hold lasts for days: it may have been cleared, or resumed as another one, meanwhile). They had read that it goes in at the end of the hold: now they read, free, what a send to it says (`tells`, filed by the park) */
  function owedAtLift(g, cid, e) {
    const to = Number(e.meta && e.meta.at), from = e.meta && e.meta.fromAt != null && Number.isFinite(Number(e.meta.fromAt)) ? Number(e.meta.fromAt) : to, by = new Set((Array.isArray(e.senders) ? e.senders : []).map((s) => nowOf(g.id, s, to))), since = memberSince(G.memberOf(g, cid)), reach = reachFor(g, cid), owed = new Set();
    let recs = []; try { recs = readLog(g.id); } catch { return owed; }   // (not read: said as before)
    for (const r of recs) {
      const at = Number(r && r.at), who = r && r.author && nowOf(g.id, r.author.id, at); if (!(at >= from && at <= to && at > since) || !by.has(who) || !reach(r) || !(r.mentions || []).some((x) => x && nowOf(g.id, x.id, at) === cid)) continue;
      const p = endedWakeOf(g, cid, r, 'mention'); if (p && p.parked) owed.add(who);
    }
    return owed;
  }
  /** THE CHAIN NEVER STALLS SILENTLY (law 3): the message stays in the log (the member's next report carries it, free) and
   *  the FALL is said — the hub's journal + an audit row + a free notice on the SENDER's next turn (the park files it, on
   *  its not-reachable road). `taken`: the group log is this entry's stash, a stashed copy would arrive twice. */
  function owedFell(cid, e, extra = {}) {
    if (groupsPaused()) { sayGroupsPaused(); return; }   // B-f276 wall: never «it will not reach them» over a list nobody read (the deliverer holds a held wake: it never falls)
    const { gid, why, vids } = e.meta || {};
    const g = getGroup(gid);
    const parkedAs = cid, at = Number(e.meta && e.meta.at); cid = nowOf(gid, cid, at);
    const row = g && G.memberOf(g, cid), its = row && !(Number(row.joinedAt) > at) ? row : null, left = g && !its ? leaverOf(g, parkedAs, at) || (row && { id: cid }) : null;   // B-3a0a: the row it was promised to, or whoever had it and left (invited again since: it left all the same): never the name or the state of the one that opened its old id again
    if (left) { cid = left.id; extra = { ...extra, kind: 'left', why: 'left', reason: 'it is no longer in that group' }; }
    if (its && its.had) {   // …a sender whose messages it was handed as the other row was not let down (sendersRide)
      let heard = []; try { heard = sendersRide(g, its, e, Number.isFinite(its.reportedUpTo) ? its.reportedUpTo : its.joinedAt - 1).heard; } catch { }   // the log not read: said as before
      if (heard.length) { e = { ...e, senders: e.senders.filter((s) => !heard.includes(s)) }; if (!e.senders.length) { owedCancelled(cid, e); return { taken: true }; } }
    }
    const asked = its && cid !== parkedAs ? askedUnder(gid, cid, e, extra) : null; if (asked === true) return { taken: true };
    if (asked) extra = { ...extra, kind: asked.cause, why: asked.cause, reason: asked.why };   // …never what whoever answers at the old id now can take
    const outcome = G.owedOutcome(extra);
    const owed = its && extra.first === true && outcome === 'not-running' ? owedAtLift(g, cid, e) : null;
    const senders = [...new Set((Array.isArray(e.senders) ? e.senders : []).map((s) => nowOf(gid, s, e.meta && e.meta.at)))].filter((s) => !(owed && owed.has(s)));   // B-3a0a: the promise is told to the conversation that holds it
    const tells = owed && owed.size ? { tells: { to: [...owed].filter((s) => s !== G.OWNER), text: `Your message that wakes ${clipName(inertFrames(displayName(g, cid)))} (group "${clipName(inertFrames(g.name))}") waited for the end of a hold, and by then ${DW.senderWords('owed')}.` } } : {};
    const said = String(extra.reason || 'not sent'), all = !!tells.tells && !senders.length;   // (`all`: each message of it is owed a resume, so nothing of it fell)
    // what happens to the message is said as it IS: a member who left, muted, or whose mode no longer takes it reads nothing next turn (a log that cannot be read says the usual: its marker never moved)
    // …through the ONE reading (r7, P25), PER SENDER AND PAST THE MARKER (r8, F2, measured: another sender's handed @ in the same span told the fallen sender «reaches them on their next turn» about a line the marker had passed): only the fallen senders' OWN records the marker has not passed, as the member's next report would hand them
    let reaches = true;
    try {
      const mm = g && G.memberOf(g, cid);
      const to = Number(e.meta && e.meta.at), from = e.meta && e.meta.fromAt != null && Number.isFinite(Number(e.meta.fromAt)) ? Number(e.meta.fromAt) : to;
      const mine = new Set(senders);
      const since = mm ? memberSince(mm) : Infinity;
      const reach = reachFor(g, cid);
      reaches = !!mm && readLog(gid).some((r) => r && Number(r.at) >= from && Number(r.at) <= to && Number(r.at) > since && r.author && mine.has(r.author.id) && reach(r));
    } catch { }
    if (!all) (log.warn || log.log || (() => {})).call(log, `[groups] ${e.meta && e.meta.keptFor ? 'the kept wake' : 'the paced wake'} of ${String(cid).slice(0, 8)} in ${gid} ${outcome === 'may-have-landed' ? 'may have gone out and is not sent again' : 'was not sent'} (${outcome}): ${said} — the message ${reaches ? 'rides that member\'s next report' : 'stays in the group, it will not reach that member'}`);
    store.auditLater({ kind: 'group-wake', groupId: gid, member: cid, why, ok: false, lane: null, reason: said, refused: all ? 'ended' : outcome, spendWhy: extra.kind === 'spend-cap' ? (extra.why || null) : null });
    if (all) return { taken: true, ...tells };
    patchAwaits(gid, vids, (a) => ({ held: outcome, heldAt: Number.isFinite(a.heldAt) ? a.heldAt : now() })).catch(() => { });   // (one that was kept behind a turn's report was not told as held until now)
    const name = clipName(inertFrames(left && left.name ? G.cleanName(left.name) : g ? displayName(g, cid) : String(cid).slice(0, 8)));
    if (senders.includes(G.OWNER)) tellOwnerOwedFell(cid, gid, name, g ? clipName(inertFrames(g.name)) : gid, outcome, reaches, (e.meta && e.meta.keptFor) || null);
    return {
      taken: true, ...tells,
      notice: {
        to: senders.filter((s) => s && s !== G.OWNER && s !== cid),   // the owner has no conversation to tell: the journal + the audit row say it
        why: outcome === 'paced-out' ? outcome : `paced-${outcome}`,   // every one reads under the «held» heading, never «unreachable»
        outcome, name, reaches, command: `${gid}:${Number(e.meta && e.meta.at) || 0}`, where: g ? `group "${clipName(inertFrames(g.name))}"` : null,   // the park folds one sender's falls into ONE line from these
        said,   // the facts: the park's ONE words function writes the line (acceptance r6, P21)
      },
    };
  }
  /** SIGN-IN OFF THE OWNER HOLDS THE PROMISE TOO (acceptance r3, P12): a For-you item. ONE PER GROUP, naming the count (r4, P13: a bucket of 20 is a person's attention), opening the group it names (r5, P19), keeping every fall's truth class (r5, P16) and saying which messages will never be read. A spend refusal's item is the guard's own. */
  const OWNER_FALL_ITEMS_MAX = 5;   // past this many groups at once, the newest item names the others: it never floods the bucket
  function tellOwnerOwedFell(cid, gid, name, group, outcome, reaches, keptFor = null) {   // `keptFor`: its pace did not hold it, which paces the owner with sign-in off alone; a wake kept for another cause may be the owner's with sign-in on too (r18037)
    if (outcome === 'spend-cap' || !userTodos || typeof userTodos.add !== 'function') return;
    const KEY = `group-wake-falls:${gid}`;
    let items = [];
    try { items = typeof userTodos.snapshot === 'function' ? (userTodos.snapshot().open || []).filter((i) => i && i.sessionKey === 'channels' && i.action && String(i.action.key || '').startsWith('group-wake-falls:')) : []; } catch { items = []; }
    const mine = items.find((i) => i.action.key === KEY) || null;
    const overflow = !mine && items.length >= OWNER_FALL_ITEMS_MAX ? items[items.length - 1] : null;
    const open = mine || overflow;
    const causeKey = G.fallWhy;   // the ONE table (acceptance r6, P23)
    const prev = open && open.facts && open.facts.owedFalls;
    const f = prev ? JSON.parse(JSON.stringify(prev)) : { group, n: 0, counts: [], names: [], more: 0, mayNames: [], mayMore: 0, unread: [], unreadMore: 0, reach: 0, others: [] };
    f.paced = Number(prev ? prev.paced ?? prev.n : 0) + (keptFor ? 0 : 1);   // (an item from before this count held the pace's falls alone)
    if (overflow) {
      const o = f.others.find((r) => r.group === group);
      if (o) o.n++; else f.others.push({ group, n: 1 });
    } else {
      f.n++; if (keptFor === 'log-late') f.late = (f.late || 0) + 1;
      const row = f.counts.find((r) => r.cause === outcome);   // ROWS: the store's facts keep plain keys only, and a cause has a hyphen
      if (row) row.n++; else f.counts.push({ cause: outcome, n: 1 });
      const maybe = outcome === 'may-have-landed';
      const add = (list, moreKey, who) => { if (!f[list].includes(who)) { if (f[list].length < 5) f[list].push(who); else f[moreKey]++; } };
      add(maybe ? 'mayNames' : 'names', maybe ? 'mayMore' : 'more', name);
      if (reaches) f.reach++; else add('unread', 'unreadMore', name);
    }
    const whoOf = (list, more) => list.join(', ') + (more ? ` +${more}` : '');
    const may = (f.counts.find((r) => r.cause === 'may-have-landed') || { n: 0 }).n;
    const sure = f.n - may;
    const members = whoOf([...f.names, ...f.mayNames], f.more + f.mayMore);
    const note = f.paced > 0 ? i18nKey('With sign-in off your wakes are paced like an agent\'s. Each message stays in its group.') : i18nKey('Each message stays in its group.');
    const lines = [];
    const line = (key, params, english) => lines.push({ key, params, english });
    for (const r of f.counts) line(i18nKey('{n} — {why}'), { n: r.n, why: { key: causeKey(r.cause) } }, `${r.n} — ${causeKey(r.cause)}`);
    if (may) { const w = whoOf(f.mayNames, f.mayMore); line(i18nKey('The wake may already have reached {members}, so waking them again may start a second turn.'), { members: w }, `The wake may already have reached ${w}, so waking them again may start a second turn.`); }
    if (f.unread.length) { const w = whoOf(f.unread, f.unreadMore); const k = f.unread.length + f.unreadMore; line(i18nKey('{n} will not reach them: {members}'), { n: k, members: w }, `${k} will not reach them: ${w}`); }
    if (f.reach) line(i18nKey('{n} reach them on their next turn.'), { n: f.reach }, `${f.reach} reach them on their next turn.`);
    if (f.others.length) { const w = f.others.map((r) => `${r.group} (${r.n})`).join(', '); line(i18nKey('More fell in other groups: {groups}'), { groups: w }, `More fell in other groups: ${w}`); }
    if (f.late) line(i18nKey('{n} waited because the group\'s messages could not be read in time.'), { n: f.late }, `${f.late} waited because the group's messages could not be read in time.`);
    line(note, {}, note);
    const detail = lines.map((l) => l.english).join('\n');
    const single = f.n === 1 && !f.others.length;
    const singleMay = may === 1;
    const title = single
      ? (singleMay ? { key: i18nKey('{member} may have been woken in {group}: the wake was on its way and no answer came back'), params: { member: name, group }, english: `${name} may have been woken in ${group}: the wake was on its way and no answer came back` } : { key: i18nKey('{member} was not woken in {group}: {why}'), params: { member: name, group, why: { key: causeKey(outcome) } }, english: `${name} was not woken in ${group}: ${causeKey(outcome)}` })
      : may && sure ? { key: i18nKey('{may} of your wakes in {group} may have been woken, {sure} not sent: {members}'), params: { may, sure, group: f.group, members }, english: `${may} of your wakes in ${f.group} may have been woken, ${sure} not sent: ${members}` }
        : may ? { key: i18nKey('{n} of your wakes in {group} may have been woken: {members}'), params: { n: may, group: f.group, members }, english: `${may} of your wakes in ${f.group} may have been woken: ${members}` }
          : { key: i18nKey('{n} of your wakes in {group} were not sent: {members}'), params: { n: f.n, group: f.group, members }, english: `${f.n} of your wakes in ${f.group} were not sent: ${members}` };
    const i18n = { text: { key: title.key, params: title.params }, detail: lines.map((l) => ({ key: l.key, params: l.params })), source: { key: i18nKey('Channels') } };
    try {
      if (open && typeof userTodos.redrawItem === 'function') { userTodos.redrawItem((i) => i.id === open.id, { text: title.english, detail, facts: { owedFalls: f }, i18n }); return; }
      userTodos.add('channels', { origin: 'channels', text: title.english, action: { type: 'open-channel', adapterId: G.GROUP_ADAPTER_ID, convId: gid, key: KEY }, facts: { owedFalls: f }, detail, urgency: 'normal', by: 'agent', sessionName: 'Channels', i18n });
    } catch (err) { (log.warn || log.log || (() => {})).call(log, `[groups] the owner's item for a fallen paced wake in ${gid} could not be filed: ${(err && err.message) || err}`); }
  }
  /** a turn's report (or another wake) carried it: no second post, nothing billed; an awaited reply reads «answered» (another wake's: «woke», wokeWith) */
  function owedCancelled(cid, e) {
    const { gid, vids } = e.meta || {};
    patchAwaits(gid, vids, { heldAt: undefined, held: undefined }).catch(() => { });
  }
  /** WHOM A WAKE WOKE WITH WHAT IT AWAITED: a wake that landed just now, for whatever message, held an awaited reply (between the mark it was composed from and its own end): the asker's row says «woke».
   *  The reply a wake was sent for is written by its own road (awaitWakes, the park's `landed`). A frame that waits in a running turn's queue has woken nobody yet; a turn's report never did */
  function wokeWith(gid, g, who) {
    const landed = flightsOf(g, who).filter((f) => f.landed).map((f) => f.landed); if (!landed.length) return;
    const held = (at, vid) => landed.some((x) => at > x.from && at <= x.upTo && at !== x.at && !x.vids.includes(vid));
    const vids = Object.entries(g.awaits || {}).filter(([vid, a]) => a && a.by === who && Number.isFinite(a.answeredAt) && !Number.isFinite(a.wokeAt) && held(Number(a.answeredAt), vid)).map(([vid]) => vid);
    for (const a of answering) if (a.gid === gid && nowOf(gid, a.by, a.to) === who && held(a.to, a.vid)) vids.push(a.vid);   // …its poster has not come to that row yet
    if (vids.length) patchAwaits(gid, [...new Set(vids)], { wokeAt: now() }).catch(() => { });
  }
  /** the marker moved past what a parked wake owes ⇒ it rode that report: the park's cancel via 'prompt' (its own road) */
  function settleOwed(gid, who) {
    if (!deliver || typeof deliver.owedEntries !== 'function' || typeof deliver.retryTake !== 'function') return;
    const g = getGroup(gid);
    const m = g && G.memberOf(g, who);
    if (!m) return;
    wokeWith(gid, g, who);
    for (const member of idsOf(g, who)) {   // B-3a0a: a wake parked for the id it had is this member's too — the park keeps it under that id
      const covered = deliver.owedEntries(member, OWED).filter((e) => e.meta && e.meta.gid === gid && G.memberNow(g, member, e.meta.at) === who && Number(m.joinedAt) <= Number(e.meta.at) && Number(m.reportedUpTo) >= Number(e.meta.at));   // (…and was in the group then: one that came in since carried nothing of it, owedWords says so)
      // r7493 MUST 1: a HELD answer (the group's log could not be read) keeps the entry PARKED — neither rode nor fallen; its next frame asks again
      const rode = covered.filter((e) => { const end = owedPastMarker(g, m, e); if (end && end.held) return false; if (end && typeof deliver.fellOwed === 'function') { deliver.fellOwed(member, e, end.fall, end.fallDetail || {}); return false; } return true; });
      if (rode.length) deliver.retryTake(member, rode, { via: 'prompt' });
    }
    // a report that carried an awaited reply settles its record: «held» would be a lie now (acceptance r5, P20)
    const carried = Object.entries(g.awaits || {}).filter(([, a]) => a && a.by === who && Number.isFinite(a.heldAt) && !Number.isFinite(a.wokeAt) && Number(m.reportedUpTo) >= Number(a.answeredAt)).map(([vid]) => vid);
    if (carried.length) patchAwaits(gid, carried, { heldAt: undefined, held: undefined }).catch(() => { });
  }
  if (deliver && typeof deliver.registerOwedWake === 'function') deliver.registerOwedWake(OWED, { held: () => groupsPaused(), render: owedWords, ready: (cid, e) => logsReady([e && e.meta && e.meta.gid]), fell: owedFell, cancelled: owedCancelled, merge: mergeOwed, goes: (to, e) => { const g = getGroup(e.meta && e.meta.gid), was = [to]; for (const c of [...leaving].reverse()) if (was.includes(c.to)) was.push(c.from); return !!g && (was.slice(1).includes(e.cid) ? was.slice(1) : [to]).some((id) => !!G.memberOf(g, id)); } });   // `goes` (row B-8893): a wake goes on with its conversation once the group has it under that id, or will have it with its next step   // B-f276 1c (its read r1 M2): HELD while a group family is — set aside, no attempt, no fall
  if (deliver && typeof deliver.registerWakePacer === 'function') deliver.registerWakePacer(Object.assign((sender, e) => pacerFor(e && e.meta ? nowOf(e.meta.gid, sender, e.meta.at) : sender), { held: () => groupsPaused() }));   // B-f276 1c (M2): the pace's own files held ⇒ every paced wake aside (no pace asked, no force)
  /** `consent(n) → true | refusal` — asked of the number of wakes an act
   *  would cause, INSIDE the door, before anything is written. */
  /** `passed`: how many more it would have been, had nobody of them been on hold. A page that heard of no hold (one of the release before, open since) counted them in: what it confirmed is more than it gets, so it goes */
  const consentOf = (consent, n, passed = 0) => {
    if (typeof consent !== 'function') return null;
    const yes = (v) => v === true || !!(v && v.ok === true); let v = consent(n); if (!yes(v) && passed > 0 && yes(consent(n + passed))) v = true;
    return v === true || (v && v.ok === true) ? null : { ok: false, code: (v && v.code) || 'confirm-wakes', error: (v && v.error) || 'the wakes were not confirmed', wakes: n };
  };

  /** does its next report hand that member this message, as things are now? (`never` of a refused wake: it left, it muted the group, its rule asks for less since: «next turn» would not be true) */
  const stillGets = (gid, member, rec) => { const g = getGroup(gid), m = g && rowAt(g, member, rec.at); return !!m && !(Number(m.joinedAt) > Number(rec.at)) && reachFor(g, m.member)(G.recordsNow(g, [rec])[0]); };
  /** `mayWake(member) → true | {reason}` = the CALLER's pacing (the agent
   *  route's per-(sender, target) floor), asked of EVERY wake a post / an
   *  invite would cause — an @mention and `--wake` are one act, paced alike.
   *  A floored wake is not billed, is journaled, and is PARKED for the window's
   *  end (lane paced-wake-retry, `parkPaced`); only a refusal that names no wait
   *  leaves the message to that member's next report. */
  async function wakeAll(gid, rec, candidates, mayWake = null, { pressed = null, jump = null, jumpFor = null, since = tails.now() } = {}) {
    const woke = [], refused = [], later = [], queued = [], starting = [], onHold = [];
    let jumped = null;   // B-60a0: the ONE target's jump outcome (a jump names one agent: sendToAgent's own `to`)
    const waitsWhy = new Map();   // a refused stopped member → why its wake only waits (piece 7)
    const g0 = getGroup(gid);
    for (const c of candidates) {
      const g = getGroup(gid) || g0, m = G.memberNow(g, c, rec.at); [rec] = G.recordsNow(g, [rec]);   // B-3a0a: one whose id changed since the post is woken under the one it has
      if (jumpFor && jumpFor === c) jumpFor = m;
      const v = G.wakeVerdict(g, m, rec);
      const name = displayName(g, m);
      if (!v.wake) {
        const handed = v.why !== 'mute' && v.why !== 'own-message' && v.why !== 'not-member' && reachFor(g, m)(rec);
        if (jump && m === jumpFor) jumped = { level: jump, outcome: 'not-woken', code: v.why || null, handed };   // r12158 M2: said by its code — «next turn» only where it is handed
        if (handed) later.push({ member: m, name });
        continue;
      }   // verify r1 D3: never promise a `mention` member a next turn it is not handed (B-a354)
      if (passesHeld(g, m, rec)) { onHold.push({ member: m, name }); continue; }
      if (startsFor(gid, m, rec, v.why, { pressed, joins: true })) { starting.push({ member: m, name, why: v.why }); continue; }   // row B-5418: it is being started already, for the message before
      const urgent = !!(rec.raw && rec.raw.urgent) && !jump; if (urgent && mayWake && typeof mayWake.force === 'function') mayWake.force(m);   // row B-8c64: its slot is taken; the park's own floor joins it to one that has just gone
      const pace = typeof mayWake === 'function' && !urgent ? mayWake(m) : true;   // reserves the pace slot when it grants
      if (pace !== true && jump && m === jumpFor) {   // B-60a0: the route reserved this slot before its post — a jump is never parked as a plain wake
        jumped = { level: jump, outcome: 'refused', code: 'paced' };
        store.auditLater({ kind: 'group-wake', groupId: gid, member: m, why: v.why, ok: false, lane: null, reason: 'paced', refused: 'rate-floor', spendWhy: null, jump });
        refused.push({ member: m, name, why: v.why, reason: G.unparkedReason((pace && pace.rule) || 'floor'), refused: 'rate-floor' });
        continue;
      }
      // THE USER'S OWN WORD TO ONE ON HOLD, AND THE PACE KEEPS IT FOR SOME SECONDS (with no sign-in set their own wakes are paced): the hold ends with the press, as the line under the box said. Sent by a clock it is nobody's press any more, and waited for the hold's own end
      if (pace !== true && pressedByOwner(rec, pressed) && isHeld(m)) endsHold(m);
      if (pace !== true) {
        const owed = parkPaced(gid, m, rec, v.why, pace);
        const stopped = !owed && pace && pace.rule ? blockedBy(m) : null;
        const lifts = !!owed && owed.waitsLift === true;   // B-54e3 c3a: it joined one that waits for its account: no window ends for it, and it is said as that one's
        const reason = lifts ? G.liftReason(owed.why, packetAt(m), now()) : owed ? G.pacedReason(owed.retryInMs, pace.rule) : stopped ? G.blockedReason(stopped.why, pace.rule) : pace && pace.rule ? G.unparkedReason(pace.rule) : (pace && pace.reason) || 'rate floor';
        store.auditLater({ kind: 'group-wake', groupId: gid, member: m, why: v.why, ok: false, lane: null, reason, refused: 'rate-floor', spendWhy: null });
        refused.push({ member: m, name, why: v.why, reason, refused: lifts ? 'spend' : 'rate-floor', ...(lifts ? { parked: true, waits: String(owed.why) } : owed ? { parked: true, retryInMs: owed.retryInMs, retryAt: owed.retryAt } : {}) });
        continue;
      }
      const r = await wake(gid, m, rec, v.why, null, { pressed, since, ...(jump && m === jumpFor ? { jump } : {}) });
      if (r.jump) jumped = r.jump;
      if (r.ok && r.rides && typeof mayWake === 'function' && typeof mayWake.refund === 'function') { try { mayWake.refund(m); } catch { } }   // it started nothing: the slot goes back
      if (r.ok && r.queued && !r.rides) queued.push({ member: m, name, why: v.why, lane: r.lane, since: r.since });   // law 1: behind its running turn
      else if (r.ok) woke.push({ member: m, name, why: v.why, lane: r.lane, ...(r.intoTurn ? { intoTurn: true } : {}), ...(r.rides ? { rides: r.rides } : {}), ...(r.unsure ? { unsure: true } : {}) });   // `rides`: on its way with another frame already, no turn of its own (`unsure`: with no answer yet)
      else {
        if (r.notRunning && startsFor(gid, m, rec, v.why, { pressed })) { starting.push({ member: m, name, why: v.why }); continue; }   // (its pace slot stays: the turn is on its way)
        // piece 7: a stopped member a wake names alone is OWED a resume — its pace slot is KEPT (the owed wake is the billed
        // turn) and the sender holds «being resumed» (`parked`: the CLI's «held (not billed yet)» line)
        const kept = jump && m === jumpFor ? null : parkAsking(gid, m, rec, v.why, r);   // (a jump is never kept as a plain wake)
        const owe = r.notRunning && !kept ? endedWakeOf(g, m, rec, v.why, r.cardText) : null;
        if (owe && owe.parked && jumped && jump && m === jumpFor) jumped = { level: jump, outcome: 'owed' };   // B-60a0: a stopped target is served as the wake it is — its resume owed
        if (owe && owe.parked) { const x = { member: m, name, why: v.why, reason: DW.senderWords(r.unreachable ? 'unreachable' : 'owed'), refused: 'ended', parked: true, owed: true }, is = !r.unreachable && typeof deliver.endedCaseOf === 'function' ? await deliver.endedCaseOf(m) : null; if (is) x.reason = DW.senderWords('owed', { ended: is }); refused.push(x); continue; }   // row B-bb2e: the one case that holds, where it is known   // B-2566's remainder: the sender is told its MACHINE cannot be reached — never «ended» (the code stays the closed list's own)
        // not billed ⇒ the pace slot goes back (r2: a refused wake used to
        // floor the next legitimate one with words that said a turn was billed)
        if (typeof mayWake === 'function' && typeof mayWake.refund === 'function') { try { mayWake.refund(m); } catch { } }
        if (kept) { refused.push({ member: m, name, why: v.why, reason: kept.reason, refused: 'asking', parked: true, retryInMs: kept.retryInMs, retryAt: kept.retryAt }); continue; }
        const line = parkLift(gid, m, rec, v.why, r);   // B-54e3 c3a (M4)
        if (line) { refused.push({ member: m, name, why: v.why, reason: line.reason, refused: 'spend', parked: true, waits: line.waits }); continue; }
        const x = { member: m, name, why: v.why, reason: r.reason, refused: r.refused || null, ...(r.parked || stillGets(gid, m, rec) ? {} : { never: true }), ...(r.parked ? { parked: true, ...(r.waits ? { waits: r.waits } : {}), ...(Number(r.retryInMs) > 0 ? { retryInMs: r.retryInMs, retryAt: r.retryAt } : {}) } : {}) };
        if (owe && owe.code) waitsWhy.set(x, owe.code);
        refused.push(x);
      }
    }
    // …and the stopped members a wake did NOT resume are told why, after the ladder's own words (the design: «k members are
    // ended; it rides their next turn»)
    const fanned = [...waitsWhy].filter(([, c]) => c === 'fan_out').length;
    for (const [x, c] of waitsWhy) if (c === 'fan_out') x.reason = `${x.reason} — ${DW.senderWords(c, { count: fanned })}`;
    return { woke, refused, later, queued, ...(starting.length ? { starting } : {}), ...(onHold.length ? { onHold } : {}), ...(jumped ? { jump: jumped } : {}) };
  }
  /** ROW B-5418: WHO IS STOPPED IS STARTED BY WHAT THE PERSON WRITES TO IT in a group of its team (src/server/room-starts.js) → true: its start is under way, and this message goes to it then. A message alone: whoever is taken into a group is not started
   *  by it. An archived one is not (`putAway`: its end is not told in the minute after its stop), nor one whose conversation is gone, nor one that is of another team by now. `joins`: only where a start of it is under way in this group */
  function startsFor(gid, member, rec, why, { pressed = null, joins = false } = {}) {
    const g = getGroup(gid), its = g && (g.team || g.of); if (!G.ofOneTeam(g) || (its && teamAt(member) !== its) || (rec && rec.raw && rec.raw.kind && rec.raw.kind !== 'message') || !rec || !(rec.author && rec.author.id === G.OWNER) || !isPress(pressed) || (joins ? !roomStarts.starting(gid, member) : livenessNow(member).state !== 'stopped' || putAway(member))) return false;
    return roomStarts.ask({ gid, member, key: memberKey(member), name: displayName(g, member) }, async () => { const is = getGroup(gid), m = G.memberNow(is, member, rec.at), row = G.deliveryOf(is, rec, { liveness: livenessNow }).find((d) => d.member === m); if (!row || row.state !== 'waiting') return { ok: true }; const r = await wakeOrPark(gid, m, rec, why, null, { pressed }); return r.parked ? { ok: true } : r; });   // (carried by the turn of the one before, or it left: nothing is owed; kept for a moment, as any wake may be: it is on its way)
  }

  // ── the verbs ────────────────────────────────────────────────────────────
  /** Create a group. `by` = a conversation id or the owner; every invitee is
   *  resolved within `by`'s reach (atomic: one miss refuses the whole call);
   *  each invitee gets the invite record (with the context) and is woken as
   *  an invite unless `quiet`. */
  async function createGroup({ by, name, members = [], context = '', quiet = false, mayWake = null, consent = null, pressed = null } = {}) {
    if (!(by === G.OWNER || G.isCid(by))) return { ok: false, code: 'bad-member', error: 'this session has no conversation id yet — send after its first turn' };
    const resolved = [];
    for (const ref of members) {
      const r = resolveMember(ref, by);
      if (!r.ok) return r;
      if (!resolved.some((x) => x.cid === r.cid)) resolved.push(r);
    }
    const names = {};
    for (const r of resolved) names[r.cid] = r.name;
    if (by !== G.OWNER) names[by] = (sessionOf(by) || {}).name || null;
    const ctx = G.cleanText(context);
    let recs = [];
    const res = await store.groups.update(async (gr) => {
      let id; do { id = G.newGroupId(rand()); } while (gr.groups[id]);
      const made = G.makeGroup({ id, name, createdBy: by, at: now(), members: resolved.map((r) => r.cid), names });
      if (!made.group) return made;
      const g = made.group, of = amongTeam(g.members.map((m) => m.member)); if (of) Object.assign(g, { person: by === G.OWNER, of });   // (row B-5418: also one that the person makes, of members of one team alone: it stands among that team's rooms, and its lead reads it)
      const refusal = consentOf(consent, quiet ? 0 : resolved.filter((r) => { const inv = { author: { id: by }, raw: { kind: 'invite', member: r.cid, wake: true } }; return G.wakeVerdict(g, r.cid, inv).wake && !passesHeld(g, r.cid, inv); }).length);
      if (refusal) return refusal;
      recs.push(await appendIn(g, { author: by, text: `${displayName(g, by)} created the group "${g.name}"`, raw: { kind: 'create', by } }));
      for (const r of resolved) recs.push(await appendIn(g, { author: by, text: inviteText(g, by, r.cid, ctx), raw: { kind: 'invite', by, member: r.cid, name: displayName(g, r.cid), context: ctx, wake: !quiet } }));
      gr.groups[id] = g;
      if (by === G.OWNER) ownerSaw(gr, g);
      return { ok: true, group: g };
    });
    if (!res.ok) return res;
    announce([res.group.id], recs);
    const invites = recs.filter((x) => x.raw.kind === 'invite');
    let woke = [], refused = [], queued = [], onHold = []; const since = tails.now();
    for (const rec of invites) { const w = await wakeAll(res.group.id, rec, [rec.raw.member], mayWake, { pressed, since }); woke = woke.concat(w.woke); refused = refused.concat(w.refused); queued = queued.concat(w.queued); onHold = onHold.concat(w.onHold || []); }
    return { ok: true, group: view(getGroup(res.group.id)), woke, refused, queued, ...(onHold.length ? { onHold } : {}), quiet: !!quiet };
  }
  function inviteText(g, by, cid, ctx) {
    return `${displayName(g, by)} added ${displayName(g, cid)}${ctx ? ' — ' + ctx : ''}`;
  }

  /** Invite into an existing group (members only; reach checked; a duplicate
   *  is a no-op WITH a word; N invitees = N wakes unless `quiet`). */
  async function invite({ by, group: ref, members = [], context = '', quiet = false, mayWake = null, consent = null, pressed = null } = {}) {
    const rg = resolveGroup(ref, by);
    if (!rg.ok) return rg;
    const resolved = [];
    for (const m of members) {
      const r = resolveMember(m, by);
      if (!r.ok) return r;
      if (!resolved.some((x) => x.cid === r.cid)) resolved.push(r);
    }
    if (!resolved.length) return { ok: false, code: 'bad-member', error: 'name at least one session to invite' };
    const ctx = G.cleanText(context);
    const recs = [], already = [];
    const res = await store.groups.update(async (gr) => {
      // every transition FIRST (atomic: one refusal writes nothing), the log after
      let g = gr.groups[rg.group.id];
      const joined = [];
      for (const r of resolved) {
        const t = G.addMember(g, { member: r.cid, by, at: now(), name: r.name });
        if (t.ok === false) return t;
        if (t.noop) { already.push(displayName(g, r.cid)); continue; }
        g = t.group;
        joined.push(r.cid);
      }
      const refusal = consentOf(consent, quiet ? 0 : joined.filter((cid) => { const inv = { author: { id: by }, raw: { kind: 'invite', member: cid, wake: true } }; return G.wakeVerdict(g, cid, inv).wake && !passesHeld(g, cid, inv); }).length);
      if (refusal) return { ...refusal, group: view(gr.groups[rg.group.id]) };
      if (joined.length && typeof g.person === 'boolean' && !(g.of ? joined.every((cid) => teamAt(cid) === g.of) : amongTeam(g.members.map((m) => m.member)))) { if (g.person === false) ownerSaw(gr, g); if (g.of) g = ROOM.goesOut(g, now()); delete g.person; }   // somebody from outside is in it: it is no team's own from here on, and the person is in it as in every group: what stood there before is nothing new
      for (const cid of joined) recs.push(await appendIn(g, { author: by, text: inviteText(g, by, cid, ctx), raw: { kind: 'invite', by, member: cid, name: displayName(g, cid), context: ctx, wake: !quiet } }));
      gr.groups[g.id] = g;
      if (by === G.OWNER) ownerSaw(gr, g);
      return { ok: true, group: g };
    });
    if (!res.ok) return res;
    if (recs.length) announce([res.group.id], recs);
    let woke = [], refused = [], queued = [], onHold = []; const since = tails.now();
    for (const rec of recs) { const w = await wakeAll(res.group.id, rec, [rec.raw.member], mayWake, { pressed, since }); woke = woke.concat(w.woke); refused = refused.concat(w.refused); queued = queued.concat(w.queued); onHold = onHold.concat(w.onHold || []); }
    return { ok: true, group: view(getGroup(res.group.id)), added: recs.map((r) => displayName(res.group, r.raw.member)), already, woke, refused, queued, ...(onHold.length ? { onHold } : {}), quiet: !!quiet };
  }

  /** leave (self) / kick (creator or owner) — a pair that drops to one is archived. */
  async function remove({ by, group: ref, member = null, kick = false } = {}) {
    const rg = resolveGroup(ref, by);
    if (!rg.ok) return rg;
    let target = kick ? null : by;
    if (kick) {
      const hit = memberRef(rg.group, member);
      if (!hit.ok) return hit;
      target = hit.member;
    }
    let rec = null;
    const res = await store.groups.update(async (gr) => {
      const g0 = gr.groups[rg.group.id];
      const t = G.removeMember(g0, { member: target, by, at: now(), kick });
      if (t.ok === false) return t;
      const who = displayName(g0, target), was = G.wasOf(G.memberOf(g0, target));   // `was` (B-3a0a): the ids it had, each with its last place: what waits for it under one is told by its name
      rec = await appendIn(t.group, { author: by, text: kick ? `${displayName(g0, by)} removed ${who}` : `${who} left${t.event.archived ? ' — the group is archived' : ''}`, raw: { kind: kick ? 'kick' : 'leave', by, member: target, name: who, archived: t.event.archived, ...(was.length ? { was } : {}) } });
      gr.groups[g0.id] = t.group;
      return { ok: true, group: t.group, archived: t.event.archived };
    });
    if (!res.ok) return res;
    for (const id of idsOf(rg.group, target)) landings.delete(rg.group.id + '|' + id);
    announce([res.group.id], [rec]);
    if (G.outNow(res.group) && !res.archived) await settleRooms();   // row B-5418: whoever was of the team no more went: it may be the team's again
    return { ok: true, group: view(getGroup(res.group.id) || res.group), archived: res.archived };
  }

  async function renameGroup({ by, group: ref, name } = {}) {
    const rg = resolveGroup(ref, by);
    if (!rg.ok) return rg;
    let rec = null;
    const res = await store.groups.update(async (gr) => {
      const t = G.rename(gr.groups[rg.group.id], { name, by });
      if (t.ok === false) return t;
      if (t.noop) return { ok: true, group: t.group, noop: t.noop };
      rec = await appendIn(t.group, { author: by, text: `${displayName(t.group, by)} renamed the group to "${t.group.name}"`, raw: { kind: 'rename', by, from: t.event.from } });
      gr.groups[t.group.id] = t.group;
      return { ok: true, group: t.group };
    });
    if (!res.ok) return res;
    if (rec) announce([res.group.id], [rec]);
    return { ok: true, group: view(res.group), noop: res.noop || null };
  }

  async function archiveGroup({ by, group: ref } = {}) {
    const rg = resolveGroup(ref, by, { archived: true });
    if (!rg.ok) return rg;
    let rec = null;
    const res = await store.groups.update(async (gr) => {
      const t = G.archive(gr.groups[rg.group.id], { by, at: now() });
      if (t.ok === false) return t;
      if (t.noop) return { ok: true, group: t.group, noop: t.noop };
      rec = await appendIn(t.group, { author: by, text: `${displayName(t.group, by)} archived the group (the log is kept)`, raw: { kind: 'archive', by } });
      gr.groups[t.group.id] = t.group;
      return { ok: true, group: t.group };
    });
    if (!res.ok) return res;
    if (rec) announce([res.group.id], [rec]);
    return { ok: true, group: view(res.group), noop: res.noop || null };
  }

  /** ROW B-5418: THE PERSON JOINS A GROUP THAT A TEAM MADE AMONG ITSELF, or leaves it again; or a member brings the person in (`by`; its right is asked where it asks). The log says so. What was said before the
   *  person came in counts as read: from that line on, not from the first one ever written there */
  const personLine = (g, by, into) => { const own = by === G.OWNER; return { author: by, text: into ? (own ? 'User joined the group' : `${displayName(g, by)} brought the user in`) : 'User left the group', raw: { kind: 'person', by, in: into, own } }; };
  async function setPerson({ by, group: ref, into } = {}) {
    const rg = resolveGroup(ref, by); if (!rg.ok) return rg;
    let rec = null;
    const res = await store.groups.update(async (gr) => {
      const t = G.setPerson(gr.groups[rg.group.id], { into, by }); if (t.ok === false) return t;
      if (t.noop) return { ok: true, group: t.group, noop: t.noop };
      const mine = by === G.OWNER; if (!mine) ownerSaw(gr, t.group);
      rec = await appendIn(t.group, personLine(t.group, by, into));
      gr.groups[t.group.id] = t.group; if (mine) ownerSaw(gr, t.group);
      return { ok: true, group: t.group };
    });
    if (!res.ok) return res;
    if (rec) announce([res.group.id], [rec]);
    return { ok: true, group: view(res.group), noop: res.noop || null };
  }

  async function setNotify({ by, group: ref, member = null, notify } = {}) {
    const rg = resolveGroup(ref, by);
    if (!rg.ok) return rg;
    let target = by;
    if (member !== null && member !== undefined) {
      const hit = memberRef(rg.group, member);
      if (!hit.ok && hit.code === 'ambiguous') return hit;
      target = hit.ok ? hit.member : member;   // an unknown member is the model's not-member refusal
    }
    const res = await store.groups.update((gr) => {
      const t = G.setNotify(gr.groups[rg.group.id], { member: target, notify, by });
      if (t.ok === false) return t;
      gr.groups[t.group.id] = t.group;
      return { ok: true, group: t.group, noop: t.noop || null };
    });
    if (!res.ok) return res;
    if (!res.noop) announce([res.group.id]);
    return { ok: true, group: view(res.group), member: target, notify, noop: res.noop };
  }

  /** Post a message. `from` = a member or the owner. Every @ is resolved NOW
   *  (B-ff04: `G.scanAts` — an id behind each, its places in the words; an @
   *  that names nobody, or two, is refused before anything is written);
   *  `at` (`--at <name|id>`, repeatable) names members explicitly — one the
   *  words do not already @ is written in front; `mentions` = the places the
   *  owner's @-picker chose by id; `wake:true` (`--wake`) @mentions every OTHER
   *  member — an explicit act, each one a billed turn through the ladder. */
  async function post({ group: ref, from, text, wake: wakeEveryone = false, mayWake = null, consent = null, at: atRefs = [], mentions: picked = [], awaitReply: awaits = false, pressed = null, jump = null, jumpFor = null, handed = false, report: told = null, urgent = false, plain = false, set = false } = {}) {   // `set` (row B-5418): the text is VibeSpace's own and set in lines, which whoever reads it keeps · `urgent` (row B-8c64): its sender's word, whoever that is
    const since = tails.now();   // (its wakes ask a log anew that failed before this: logsReady)
    const given = String(text == null ? '' : text);
    if (!given.trim()) return { ok: false, code: 'bad-request', error: 'an empty message' };
    if (Buffer.byteLength(given, 'utf-8') > TEXT_MAX) return { ok: false, code: 'bad-request', error: 'message too large (16KB cap) — write a file and send its path instead' };
    const rg = resolveGroup(ref, from);
    if (!rg.ok) return rg;
    let rec = null, came = null;
    // row B-8c64: a person may have taken the word away, from all or from this conversation: it goes as a plain wake then, and its sender is told
    const by = urgent && from !== G.OWNER ? urgentBy(from, rg.group) : null, may = by ? require('./urgent-watch.js').may(by) : null, calls = !!may && may.ok !== false; if (by && !calls) wakeEveryone = true;
    // lane bl-msg B-3e61: the belt in its MESSAGE mode BEFORE the @-scan — a mention's place is read on the words the log keeps (a
    // mask before it moves it), and `masked` = what was masked (the head as written), told to the sender; appendIn's belt is the
    // sink's own and finds nothing more (idempotent)
    const masked = [];
    const mw = memberWords(getGroup(rg.group.id));
    const body = belt.maskForSink(given, { dataDir, message: true, said: masked, mentions: mw });
    const scrubbed = Math.max(0, marksIn(body) - marksIn(given));   // B-4f7f: the spans the scrub changed, said back as a count
    // the owner's @-picker places (start / end on the words as typed) moved by what the belt masked before each — its prefix, masked
    const picks = body === given || !Array.isArray(picked) ? picked : picked.map((x) => {
      const ps = Number(x && x.start), pe = Number(x && x.end);
      if (!Number.isInteger(ps) || !Number.isInteger(pe) || ps < 0 || pe > given.length) return x;
      const d = belt.maskForSink(given.slice(0, ps), { dataDir, message: true, mentions: mw }).length - ps;
      return { ...x, start: ps + d, end: pe + d };
    });
    const answers = [];   // the awaited replies this line is, until their askers are woken (`answering`)
    const reads = logsReady([rg.group.id], POST_LOG_WAIT_MS);   // begun beside its line: whoever is told of it asks the log next
    const res = await store.groups.update(async (gr) => {
      const g = gr.groups[rg.group.id];
      if (!g || g.archivedAt) return { ok: false, code: 'archived', error: `group "${rg.group.name}" is archived` };
      if (!(from === G.OWNER || G.memberOf(g, from))) return { ok: false, code: 'not-member', error: 'only a member can post' };
      const named = g.members.map((m) => ({ member: m.member, name: displayName(g, m.member) }));
      const scan = told || plain ? { mentions: [] } : G.scanAts(body, named, { explicit: picks });   // (a report is for the person: a name in it calls nobody)
      const atNo = told || plain ? null : G.atRefusal(scan, named);
      if (atNo) return { ...atNo, group: view(g) };
      const front = [];
      for (const a of Array.isArray(atRefs) ? atRefs : []) {
        const hit = memberRef(g, a);
        if (!hit.ok) return { ok: false, code: hit.code === 'ambiguous' ? 'ambiguous-mention' : 'unknown-mention', error: `--at: ${hit.error} — nothing was sent`, candidates: hit.candidates || named.map((m) => ({ conversationId: m.member, name: m.name })), group: view(g) };
        if (!scan.mentions.some((x) => x.id === hit.member) && !front.includes(hit.member)) front.push(hit.member);
      }
      let words = body;
      let mentions = scan.mentions;
      if (front.length) {
        let lead = '';
        const added = front.map((id) => { const name = displayName(g, id); const s = lead.length; lead += `@${name} `; return { id, name, pos: [[s, s + 1 + name.length]] }; });
        for (const m of mentions) m.pos = m.pos.map(([s, e]) => [s + lead.length, e + lead.length]);
        words = lead + body;
        mentions = added.concat(mentions);
      }
      if (wakeEveryone) for (const m of named) if (m.member !== from && !mentions.some((x) => x.id === m.member)) mentions.push({ id: m.member, name: m.name });
      mentions = mentions.filter((x) => x.id !== from);
      const taker = from === G.OWNER && !mentions.length ? takerIn(g) : null, said = { kind: 'message', ...(set === true ? { set: true } : {}), ...(calls ? { urgent: true } : {}), ...(taker ? { for: taker } : {}), ...(told ? { report: true, ...told } : {}) };   // row B-5418: the person named nobody, in a group of a team
      const asked = { author: { id: from }, mentions, raw: said }, others = g.members.map((m) => m.member).filter((m) => m !== from), wakes = G.wakesPlanned(g, asked, others.filter((m) => !passesHeld(g, m, asked))), refusal = consentOf(consent, wakes, G.wakesPlanned(g, asked, others) - wakes);
      // r3: the refusal CARRIES the view the count was made against (live
      // names), so the panel repaints before its next click instead of
      // counting against the names it drew (a renamed member = 409 for ever)
      if (refusal) return { ...refusal, group: view(g) };
      const cur = G.memberOf(g, from), unasked = from === G.OWNER ? (g.alone ? { ok: false, code: 'in-its-chat', error: 'what the user says to this member alone is typed in its own chat: nothing was sent' } : null) : tooSoon(g, cur, { named: mentions.length > 0, told: !!told }); if (unasked) return { ...unasked, group: view(g) };
      if (told && !G.personIn(g)) { ownerSaw(gr, g); g.person = true; came = await appendIn(g, personLine(g, from, true)); }   // …and the person is brought in by it
      if (cur) cur.name = displayName(g, from);   // refresh the snapshot the report prints when the session is gone
      // B-eba8: an AGENT asks to be woken by the first reply (the owner is woken by nothing — never an await)
      const asks = !!awaits && from !== G.OWNER;
      rec = await appendIn(g, { author: from, text: words, mentions, raw: asks ? (at) => ({ kind: 'message', ...(calls ? { urgent: true } : {}), await: { by: from, at, until: at + G.AWAIT_MS } }) : said });
      if (asks) { g.awaits = pruneAwaits(g.awaits, rec.at); g.awaits[rec.vendorId] = { ...rec.raw.await }; }
      countTalk(g, rec, mentions, handed);
      if (from === G.OWNER) ROOM_OWED.note(g, rec); else ROOM_OWED.spoke(cur, rec);   // row B-5418: whom it asks, or what it answers
      if (from === G.OWNER) ownerSaw(gr, g);
      if (from === G.OWNER && !G.personIn(g)) g.person = true;   // whoever writes in it is in it
      for (const [by, [vid, e]] of openAwaits(g, from, rec.at)) if (rec.at <= Number(e.until)) answers.push({ gid: g.id, by, from: Number(e.at), to: rec.at, vid });
      for (const a of answers) answering.add(a);
      return { ok: true, group: g };
    }).catch((e) => { for (const a of answers) answering.delete(a); throw e; });
    if (!res.ok) return res;
    const its = calls ? require('./urgent-watch.js').said(by) : null;
    let w, aw;
    try {
      if (reads) await reads;
      announce([res.group.id], [came, rec].filter(Boolean));
    if (told) return { ok: true, group: view(getGroup(res.group.id)), message: rec, masked, scrubbed, brought: !!came, woke: [], refused: [], later: [], queued: [] };
      const others = res.group.members.map((m) => m.member).filter((m) => m !== from);
      w = await wakeAll(res.group.id, rec, others, mayWake, { pressed, since, ...(jump ? { jump, jumpFor } : {}) });
      aw = await awaitWakes(res.group.id, rec, w, mayWake, !!wakeEveryone, { pressed, since });
    } finally { for (const a of answers) answering.delete(a); }
    return { ok: true, group: view(getGroup(res.group.id)), message: rec, masked, scrubbed, woke: w.woke, refused: w.refused, later: w.later, queued: w.queued, ...(w.starting ? { starting: w.starting } : {}), ...(w.onHold ? { onHold: w.onHold } : {}), ...(by ? { urgent: calls ? { today: (its && its.today) || 1 } : { off: may.why } } : {}), awaited: aw, ...(w.jump ? { jump: w.jump } : {}) };
  }
  /** ROW B-5418, the owner's word: A MEMBER SPEAKS FIRST TO THE PERSON ONLY WITH THE RIGHT, AND EVERYBODY MAY ANSWER. In the room of the whole team a line that names no member is for the person; in a group of its own a team talks as it likes, and only
   *  bringing the person in is speaking first. Asked in the very write, for a right may have gone meanwhile → a refusal | null: it may */
  function tooSoon(g, m, { named, told }) {
    if (g.alone) { const at = Number((chatOf(m.member) || {})._userInputAt) || 0; if (at > (Number(m.answersFrom) || 0)) { m.answersFrom = at; m.answers = ROOM_OWED.ANSWERS_MAX; } }   // (whoever the person wrote to in its own chat may answer here too, as often as in a group)
    if (g.team || g.alone ? (named && !g.alone) || (m && m.answers > 0) : !told || G.personIn(g)) return null;
    const team = g.team || g.alone || g.of || teamOf(m.member); let may = null, lead = null; try { may = speaksFirst(team, m.member); lead = leadNow(team); } catch { /* nobody can say */ } if (may) return null;
    if (may === null) return { ok: false, code: 'not-ready', error: 'who may speak first to the user in this team cannot be told now: nothing was sent, ask again in a moment' };
    return { ok: false, code: 'no-right', error: `${g.team ? 'in the room of the whole team a line that names no member is for the user, and the user wrote nothing to you there that waits for an answer' : g.alone ? 'the user wrote nothing in your own chat that waits for an answer' : 'the user is not in this group'}. To speak first to the user is a right in a team ("report"), and this conversation does not have it: nothing was sent. ${lead ? `Tell your lead: vibespace-msg send ${lead} "..."` : 'Nobody leads this team now'}${g.team ? ', or name the member it is for with @' : ''}` };
  }
  /** ROW B-5418: A REPORT TO THE PERSON, by an agent of a team (data/bin/vibespace-team report). `to`: "team" = the room of the whole team, "user" = the person alone (its own small group, src/team-room.js), or a group that the team's members made among themselves, by its id or name. It is a line of that group: it wakes
   *  nobody, an @ in it calls nobody, it names its files by their paths (nobody here reads them), and it brings the person in where the person is not */
  async function report({ from, to, text, files = [], host = null, job = null, card = null } = {}) {   // `job`: the id of a background job that said it for that conversation (its name is read where it is shown, and kept nowhere) · `card`: it stands in that one's own chat too, in the middle of a turn that went on (./marked-midway.js)
    const team = teamOf(from) || null, ref = String(to || '').trim(); if (!team) return { ok: false, code: 'not-in-team', error: 'this conversation is in no team that is at work: nothing was sent' };
    let g = null; if (ref === 'team') { g = Object.values(all()).find((x) => x.team === team && !x.archivedAt && G.memberOf(x, from)) || null; if (!g) return { ok: false, code: 'not-ready', error: 'the room of the whole team is not there yet: nothing was sent, ask again in a moment' }; }
    else if (ref === 'user') { g = ROOM.aloneOf(all(), team, from); if (!g || g.archivedAt) return { ok: false, code: 'not-ready', error: 'where you report to the user alone is not there yet: nothing was sent, ask again in a moment' }; }
    else { const rg = resolveGroup(ref, from); if (!rg.ok) return rg; g = rg.group; if (!G.ofOneTeam(g) && !g.alone) return { ok: false, code: 'not-of-team', error: `"${g.name}" is no group of your team alone, and the user is in it as in any other: vibespace-msg send ${g.id} "..." says it there. Nothing was sent` }; }
    // THE SAME WORDS IN ONE TURN ARE ONE MESSAGE: it marked them for the person and runs this command with them as well, and the mark was said for it by then (./marked-midway.js), or the other way round
    const turn = g.alone && !files.length ? Number((chatOf(from) || {})._turnOpenedAt) || 0 : 0; if (turn && g.lastText && Number(g.lastAt) >= turn) { const p = await readPage({ by: G.OWNER, group: g.id, limit: 1 }), m = p && p.ok ? p.records[p.records.length - 1] : null, flat = (w) => String(w || '').replace(/\s+/g, ' ').trim(); if (m && m.author && m.author.id === from && Number(m.at) >= turn && flat(m.text) === flat(text)) return { ok: true, group: view(g), message: m, already: true }; }
    const paths = files.map((f) => belt.maskForSink(String(f), { dataDir, message: true }));
    return post({ group: g.id, from, text, report: { ...(job ? { job: String(job) } : {}), ...(card ? { card: String(card) } : {}), ...(paths.length ? { filePaths: paths, ...(host ? { host } : {}) } : {}) } });
  }
  /** row B-5418: one more of its kind between two of a team, in the group's own record and in this very write. A count that fails takes no message with it */
  function countTalk(g, rec, mentions, handed) {
    const from = rec.author.id; if (from === G.OWNER) return; if (rec.raw.report || (g.team && !mentions.length)) return;   // (what is for the person is no talk between two of the team)
    try {
      const others = g.members.map((m) => m.member).filter((id) => id !== from), named = !g.pair && mentions.length > 0;
      const talk = TALK.withMessage(g.talk, { from, to: named ? mentions.map((m) => m.id) : others, kind: handed ? 'handed' : g.pair ? 'direct' : named ? 'named' : 'group', at: rec.at, day: dayIn(rec.at), teamOf }); if (talk) g.talk = talk;
    } catch (e) { const cause = (e && (e.code || e.name)) || 'an error'; (log.warn || log.log || (() => {})).call(log, `[groups] ${g.id}: a message between two of a team was not counted (${cause})`); }
  }
  /** who of that team wrote to whom in the seven days up to `day`, today where none is said (src/team-talk.js pairsOf), each under the id it has now. `here(id)`: is it in the team still, or was it then */
  const talkIn = (team, here, day = null) => TALK.pairsOf(Object.values(all()), { team, day: day || dayIn(now()), here, nowOf: (g, id) => (g.members.find((m) => m.member === id || G.wasOf(m).some(([was]) => was === id)) || { member: id }).member });
  /** …the evenings of which that can be told, today's last */
  const talkDays = (team) => TALK.evenings(Object.values(all()), { team, today: dayIn(now()) });
  /** an await entry is kept a day past its `until` (read's clause), then dropped on the next write */
  function pruneAwaits(awaits, at) {
    const out = {};
    for (const [k, e] of Object.entries(awaits && typeof awaits === 'object' ? awaits : {})) if (e && Number(e.until) + 86400e3 > at) out[k] = e;
    return out;
  }
  /** whom a line of `from` at `at` answers: each asker's newest await that is still open → Map(asker → [vid, entry]) */
  function openAwaits(g, from, at) {
    const open = new Map();
    for (const [vid, e] of Object.entries((g && g.awaits) || {})) {
      if (!e || e.by === from || !(Number(e.at) < at) || Number.isFinite(e.answeredAt) || Number.isFinite(e.takenAt)) continue;   // takenAt (B-0ec4): the asker took its own question back
      const prev = open.get(e.by);
      if (!prev || Number(prev[1].at) < Number(e.at)) open.set(e.by, [vid, e]);
    }
    return open;
  }
  /** B-eba8: THE REPLY to an awaited record — `G.awaitVerdict` per asker (its newest open await in this group), the
   *  wake through the SAME `wake()` (the ladder, spendReason peer-message), the entry stamped in the groups door:
   *  `answeredAt` by the first reply whatever the verdict, `wokeAt` when a wake carried it (one already made by
   *  wakeAll — a mention / always / --wake — CONSUMES it: never a second billed turn), `heldAt` when the ladder or the
   *  pace refused (a ladder refusal waits for next-turn; a paced one is PARKED, `held: 'paced'` (`'asked'`: parkAsking, `'account'`: parkLift), and its landing stamps
   *  `wokeAt` — lane paced-wake-retry — both said on the record's line). */
  async function awaitWakes(gid, rec, w, mayWake, replyWake, { pressed = null, since = tails.now() } = {}) {
    const g0 = getGroup(gid);
    const from = rec.author && rec.author.id && nowOf(gid, rec.author.id, rec.at);   // B-3a0a: its id may have changed while this was posted
    if (!g0 || !g0.awaits || !from) return [];
    const open = openAwaits(g0, from, rec.at);
    const out = [];
    for (const [asked, [vid, e]] of open) {
      const asker = nowOf(gid, asked, rec.at);   // B-3a0a
      if (G.takenBackFrom(getGroup(gid), asker, rec)) continue;   // B-0ec4: its sender took the reply back while an earlier asker was woken
      // a wake wakeAll ALREADY made (the replier's --wake, an @mention, always) carried this reply: it CONSUMES the await —
      // judged before its marker moved, never a second billed turn
      const madeBy = w.woke.concat(w.queued || []).find((x) => x.member === asker), made = !!madeBy;   // a queued wake carries the reply too (law 1)
      const v = made ? { wake: true, why: replyWake ? 'both' : 'mention' } : G.awaitVerdict(g0, { raw: { kind: 'message', await: e } }, { author: { id: from }, at: rec.at, wake: replyWake }, { entry: e, liveness: livenessNow });
      const patch = { answeredAt: rec.at, verdict: v.why };
      if (v.wake && (v.why === 'await' || v.why === 'both' || v.why === 'mention')) {
        if (made) Object.assign(patch, madeBy.rides === 'turn' || madeBy.unsure ? {} : { wokeAt: now(), why: v.why });   // (a turn of the asker's own has it: answered, nobody woken. With no answer yet: the wake kept behind it says when it goes)
        else {
          const pace = typeof mayWake === 'function' ? mayWake(asker) : true;
          const owed = pace === true ? null : parkPaced(gid, asker, rec, v.why, pace, { awaitAt: e.at, vid });
          const r = pace === true ? await wake(gid, asker, rec, v.why, e.at, { pressed, vid, since }) : { ok: false, reason: (pace && pace.reason) || 'rate floor', refused: owed ? (owed.waitsLift ? 'account' : 'paced') : 'rate-floor' };
          if (r.ok) Object.assign(patch, r.rides === 'turn' || r.unsure ? {} : { wokeAt: now(), why: v.why });
          if (!r.ok || r.rides) {
            if (pace === true && typeof mayWake === 'function' && typeof mayWake.refund === 'function') { try { mayWake.refund(asker); } catch { } }
          }
          if (!r.ok) {
            const kept = parkAsking(gid, asker, rec, v.why, r, { awaitAt: e.at, vid }), line = kept ? null : parkLift(gid, asker, rec, v.why, r, { awaitAt: e.at, vid });
            const stoppedNow = r.parked || kept || line || owed ? null : blockedBy(asker);
            Object.assign(patch, { heldAt: now(), held: kept ? 'asked' : line || (r.parked && r.refused === 'spend') ? 'account' : stoppedNow ? stoppedNow.cause : r.refused || r.reason || 'refused' });
          }
        }
      }
      await store.groups.update((gr) => { const g = gr.groups[gid]; if (g && g.awaits && g.awaits[vid] && !G.takenBackFrom(g, asker, rec)) g.awaits[vid] = { ...g.awaits[vid], ...patch }; });   // B-0ec4: a reply taken back meanwhile answers nothing — the asker waits on
      out.push({ member: asker, vendorId: vid, why: v.why, woke: Number.isFinite(patch.wokeAt), held: patch.held || null });
    }
    if (out.length) announce([gid], null, null, { pending: false });
    return out;
  }

  /** the logs that count what the end of `cid` loses: of every group still open where something waits for it → as logsReady */
  const endReads = (cid) => logsReady(Object.values(all()).filter((g) => { const m = g.archivedAt ? null : G.memberOf(g, cid); return !!m && Number(g.lastAt) > memberSince(m); }).map((g) => g.id));
  /**
   * A CONVERSATION THAT ENDED (lane pair-group-fate): the sidebar archive or gone. Inside ONE groups door: the ledger
   * row, then every live group it is in — a PAIR is closed (the `closed` record, authored by the ended member so the
   * other one's next report carries it ONCE, with the count of its messages that were not delivered), a multi-member
   * group gets one `ended` record (its rows read undeliverable). Idempotent: a cid already in the ledger with the
   * same `why` re-logs nothing. ONE broadcast. THAT IT HAS ENDED IS ITS CALLER'S VERDICT (sweepEnded: never of one that
   * runs); one that is started since, while this waits for a log or for its turn at the store, has not: nothing more is said.
   */
  async function onConversationEnded(cid, { why = 'archived', at = null } = {}) {
    if (groupsPaused()) { sayGroupsPaused(); return groupsPausedAnswer(); }   // B-f276: its first act drops held frames — never over a list nobody read
    const ran = !!sessionOf(cid), started = () => !ran && !!sessionOf(cid);
    try { deliver?.noteConversationEnded?.(cid, why); } catch { }   // lane queued-is-not-woke round 3: its held frames leave at the act, said (never reloaded at every boot)
    if (!G.isCid(cid) || !G.ENDED_WHYS.includes(why)) return { ok: false, closed: [], marked: [] };
    // AN END THAT CHANGES NOTHING WRITES NOTHING AND ANNOUNCES NOTHING (lane groups-sweep-on-change): the ledger already says
    // this end, and no unarchived group would close (a pair) or be told (a multi-member group it was not said in) — no store
    // update (groups.json rewritten), no broadcast (the full list rebuilt for every page)
    {
      const cur = store.groups.live() || {};
      const prev = cur.ended && cur.ended[cid];
      const said = !!(prev && prev.why === why);
      const touches = Object.values(cur.groups || {}).some((g) => g && !g.archivedAt && G.memberOf(g, cid) && (g.pair || !said));
      if (said && !touches) return { ok: true, closed: [], marked: [], unchanged: true };
    }
    // 主开发 r15646 (1): A LOG THAT REFUSES THE LINE IS ITS OWN GROUP's MATTER, said by the refusal's code: the other groups are told, the ledger row
    // is set after them, and the sweep goes on to the next conversation. A pair not told stays open and is closed by a later sweep; a larger
    // group is not asked again (its rows read «ended» all the same)
    const waitsFor = (g) => { const m = G.memberOf(g, cid); return !!m && Number(g.lastAt) > memberSince(m); };   // only then is anything of its log lost to it
    const reads = endReads(cid); if (reads) await reads;
    const endLine = (g, line) => appendIn(g, line).catch((e) => { (log.warn || log.log || (() => {})).call(log, `[groups] ${g.id}: the line that a member ended was not written (${(e && (e.code || e.name)) || 'error'}) — the other groups are told`); return null; });
    const closed = [], marked = [], recs = [];
    await store.groups.update(async (gr) => {
      if (started()) return store.groups.unchanged;
      gr.ended = gr.ended && typeof gr.ended === 'object' ? gr.ended : {};
      const prev = gr.ended[cid];
      const when = Number(at) || now();
      // B-574d: the ledger row is set LAST, in the turn after the last group's line — a write of an older change owed meanwhile never says
      // «ended» of a conversation whose groups were not told; a stop in between is told again by the next sweep, as a stop before it is
      const entry = prev && prev.why === why ? prev : { why, at: when };
      const atE = Number(entry.at) || when;
      for (const g of Object.values(gr.groups)) {
        if (started()) return undefined;
        const m = G.memberOf(g, cid);
        if (!m || g.archivedAt || g.alone) continue;
        if (!g.pair && prev && prev.why === why) continue;   // already said in this group
        const since = Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1;
        const take = unreceivedFor(g, cid);   // the unread count's rule (r8, F3): a muted member's messages were not delivered either; its record filter too (r9, F3′)
        let lost = 0; if (waitsFor(g)) try { lost = readLog(g.id).filter((r) => r && Number(r.at) > since && !(r.author && r.author.id === cid) && take(r)).length; } catch (e) { sayUnreadable(g.id, e); lost = 0; }   // r7157: a log not read counts nothing lost by name (the words omit the count)
        const name = displayName(g, cid);
        if (g.pair) {
          const rec = await endLine(g, { author: cid, text: G.endedText({ name, why, n: lost, closed: true }), raw: { kind: 'closed', member: cid, why, lost } }); if (!rec) continue;
          recs.push(rec);
          const t = G.closePair(g, { member: cid, why, at: atE });
          if (t.group && t.event) { gr.groups[g.id] = t.group; closed.push(g.id); }
        } else {
          const rec = await endLine(g, { author: cid, text: G.endedText({ name, why, n: lost }), raw: { kind: 'ended', member: cid, why, lost } }); if (!rec) continue;
          recs.push(rec);
          marked.push(g.id);
        }
      }
      if (!started()) gr.ended[cid] = entry;
      return undefined;
    });
    const changed = closed.concat(marked);
    if (changed.length) announce(changed, recs);   // an announce names what changed — a ledger row alone changed no group: nothing is sent
    return { ok: true, closed, marked };
  }
  /** ROW B-5418 (主开发 r18281): THE ROOMS OF THE TEAMS FOLLOW THE TEAMS (the rule: src/team-room.js) — asked behind each change of a Task Group and at the start, and it writes only where one does not stand
   *  as its team has it. The teams are read in the turn that asks for the write: a conversation that went on under another id by then is moved first in that same write (followIds), so its row goes along and is
   *  neither closed nor opened anew. WHO LEFT IS SAID IN THE LOG, for a message's line reads there that somebody was gone (the model's departuresAfter); not twice: an archived one's end is said already.
   *  A member that came in is said nowhere, and nobody is woken by any of it */
  const calledNow = (cid) => { const s = sessionOf(cid); return s ? s.name || null : savedName(cid); };
  const begunIn = new Map();   // window id → the team it was opened in before it had a conversation: all that is said in it is of that team. Kept until its conversation has its room there, or the window is of that team no more
  /** from when on the talk with `cid` is of `team`: from its first word where it began there. A COPY of another conversation has that one's words above its own, which are none of the team's: from where the copy begins. That is its window's own start, where the person's first message made it; one that its program made before
   *  anything was said in it (Codex) may have written the old words anew at that time: from now, for nothing of its own was said yet */
  const sinceIn = (cid, team) => {
    const s = sessionOf(cid), w = s && s.webuiId; if (!w || begunIn.get(w) !== team) return now();
    const own = sessionAt(w), copy = !!own && !!(own._forkRequested || own._forkSourceId || (Array.isArray(own.forkedFrom) ? own.forkedFrom.length : own.forkedFrom)); return !copy ? 0 : (own._userInputAt && Number(own.createdAt)) || now();
  };
  async function settleRooms() {
    const teams = teamsNow(); if (teams && !teams.length && !Object.values(all()).some((g) => g && (g.team || g.alone || g.of))) return { rooms: [], none: true };   // (asked behind every change of any Task Group, and most have no team)
    if (teams) for (const [w, id] of [...begunIn]) { const t = teams.find((x) => x.id === id), its = live().find((s) => s.webuiId === w); if (!t || !((t.windows || []).includes(w) || (its && (t.members || []).includes(its.cid)))) begunIn.delete(w); }
    for (const t of teams || []) for (const w of t.windows || []) begunIn.set(w, t.id);
    const asked = { at: now(), nameOf: calledNow, runs: (cid) => !!sessionOf(cid) };
    if (!teams || !inPass(() => teams.some((t) => ROOM.goesAlong(all(), t, { ask: true }).length) || ROOM.due(all(), teams, asked).length)) return { rooms: [] };
    const rooms = [], recs = [], roomed = [];
    await store.groups.update(async (gr) => {
      for (const t of teams) { const along = ROOM.goesAlong(gr.groups, t); for (const id of along) forgetCounts(id, [...new Set((t.went || []).flatMap(([from, to]) => [from, to]))]); rooms.push(...along); }   // (a member whose chat was cleared: its place in the team's groups goes along first, before anybody gets one anew)
      for (const x of ROOM.due(gr.groups, teams, asked)) {
        const how = { at: now(), nameOf: calledNow, backendOf: (cid) => String(memberKey(cid) || '').split(':')[0] || null, sinceOf: sinceIn, make: () => { let id; do { id = G.newGroupId(rand()); } while (gr.groups[id]); return id; } }, stood = x.room ? gr.groups[x.room] : null, s = x.made ? ROOM.settledMade(stood, x.to, how) : x.alone ? ROOM.settledAlone(stood, x.to, x.alone, how) : ROOM.settled(stood, x.to, how), g = s.group, was = gr.groups[g.id];
        gr.groups[g.id] = g; rooms.push(g.id); if (!was || s.joins) ownerSaw(gr, g); if (!was && x.alone) roomed.push(x.alone);
        for (const cid of s.left) {
          if (endedOf(cid)) continue;
          const name = displayName(was, cid), ids = G.wasOf(G.memberOf(was, cid));
          try { recs.push(await appendIn(g, { author: cid, text: `${name} left`, raw: { kind: 'leave', by: cid, member: cid, name, archived: false, ...(ids.length ? { was: ids } : {}) } })); }
          catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] ${g.id}: the line that a member left the team was not written (${(e && (e.code || e.name)) || 'error'})`); }
        }
      }
      return rooms.length ? undefined : store.groups.unchanged;
    });
    for (const cid of roomed) { const s = sessionOf(cid); if (s && s.webuiId) begunIn.delete(s.webuiId); }
    if (rooms.length) announce(rooms, recs);
    return { rooms };
  }
  let roomsOwed = false;   // …and what changed while a file of theirs was not read follows at the read
  const roomsAtLift = () => { if (roomsOwed || !store.whenRead) return; roomsOwed = true; store.whenRead(GROUP_FAMILIES, () => { roomsOwed = false; doors.settleRooms().catch((e) => (log.warn || log.log || (() => {})).call(log, `[groups] the teams' rooms were not settled at the read (${(e && (e.code || e.name)) || 'error'})`)); }); };
  /** The archive was LIFTED (the owner un-archived it), or IT RUNS, whatever its row says: the ledger row goes — its rows
   *  wait again (a closed pair stays closed, and what was lost in it stays lost: a new `send` makes a new pair), and its next end is said anew, with its own day. */
  async function onConversationRevived(cid) {
    let moved = false;
    const lifts = (st) => { const e = st.ended && st.ended[cid]; return !!e && (e.why === 'archived' || !!sessionOf(cid)); };
    if (!lifts(store.groups.live() || {})) return false;   // nothing to lift: nothing written
    await store.groups.update((gr) => { if (!lifts(gr)) return store.groups.unchanged; delete gr.ended[cid]; moved = true; return undefined; });
    if (moved) sayAgain([cid]);
    return moved;
  }
  /** the pages hear again of the open groups these are in: never the full list for nothing */
  const sayAgain = (cids) => { const touched = cids.length ? Object.values(all()).filter((g) => !g.archivedAt && cids.some((cid) => G.memberOf(g, cid))).map((g) => g.id) : []; if (touched.length) announce(touched, null, null, { pending: false }); };
  /** BOTH IDS IN ONE GROUP, one of them there for what names it alone: its place passes the lines it was never handed, and the other one may wait for them still. → the stretches
   *  that wait for one of the two and that neither was handed, as the log and the two rows say it before the move (a log not read: none, the two places decide). Past 50 the two
   *  oldest become one: what lies between them is handed over once more, nothing is lost */
  function unheardOf(g, from, to) {
    const rows = [from, to].map((id) => G.memberOf(g, id)); if (!rows.every(Boolean) || !rows.some((m) => ['mention', 'mute'].includes(m.notify))) return [];
    const state = rows.map((m) => { const hears = unreceivedFor(g, m.member); return (r) => { const t = Number(r.at); return G.hadAlready(m, t) ? 'had' : m.notify === 'mute' || !hears(r) ? null : t > memberSince(m) ? 'waits' : t >= m.joinedAt ? 'had' : null; }; });
    let recs = [], last = null; const out = []; try { recs = readLog(g.id); } catch (e) { sayUnreadable(g.id, e); }
    for (const r of recs) {
      const s = state.map((f) => f(r));
      if (s.includes('had')) last = null; else if (s.includes('waits')) { if (last) last[1] = Number(r.at); else out.push(last = [Number(r.at) - 1, Number(r.at)]); }
    }
    while (out.length > 50) { const [a, b] = out.splice(0, 2); out.unshift([a[0], b[1]]); }
    return out;
  }
  let moving = null, leaving = [];   // `leaving`: the changes whose step stands next, for who asks in the very turn of the hook (row B-8893's mover)
  const behindMove = (fn) => async (...a) => { while (moving) await moving; return fn(...a); };
  const BEHIND_MOVE = ['create', 'invite', 'leave', 'kick', 'rename', 'archive', 'setNotify', 'post', 'sendToAgent', 'findOrCreatePair', 'wake', 'takeBack', 'ownUnread', 'settleRooms', 'setPerson', 'report'];
  /** ROW B-3a0a (主开发 r16993): A CONVERSATION GOES ON UNDER ANOTHER ID — a resume brought it back so — AND ITS PLACE IN EVERY GROUP GOES WITH IT, at the change, told by the
   *  one id-change hook after its one verdict (src/server/task-groups-wiring.js followIdChange). One body, one step, one write: the rows of every group, an archived one's too
   *  (the model's memberGoesOn), the pace's times as sender and as target, and what this process holds by the id: what is on its way, what waits for a turn, the counts.
   *  NOTHING IS WRITTEN TO A LOG, NOBODY IS WOKEN AND NO CONVERSATION IS TOLD ANYTHING BY IT: the next report hands over what waits, once.
   *  A change to the groups may be landing at that moment (a message whose line is being written): the move is its next step, and a door asked under the new id waits for it (`behindMove`).
   *  ROW B-f2a0 (主开发 r17366 / r17367): the change stands in the list of them (`idChanges`), and the groups' file has the number of the last one it followed (`followed`), in the write that holds the
   *  move. So the moves are the FIRST STEP of every write (store.groups.first; no further than what had changed when that write was asked for), this one only asks for one now: at the change, as this engine is made, and first at the lift of a hold. What a held file has
   *  under the earlier id is of before the change: nobody is asked again whether that id lives now, whoever opened it since is another conversation and is a member where it was let in since.
   *  → { inGroups } = in how many it is a member; { held, whenRead } while a file of theirs is not read: they follow at the read, before whatever waits behind this answer */
  function conversationMoved(from, to) {
    if (!G.isCid(from) || !G.isCid(to) || from === to) return { inGroups: 0 };
    if (groupsPaused()) { sayGroupsPaused(); followAtRead(); return { inGroups: 0, held: true, whenRead: (fn) => store.whenRead && store.whenRead(GROUP_FAMILIES, fn) }; }
    const due = ids ? ids.owes(store.groups.live()) : [], upTo = due.findLastIndex((c) => c.from === from && c.to === to) + 1;   // (two changes in one hold: its rows have the first id still; what changed after this one says nothing of it)
    const names = [...due.slice(0, upTo).reduceRight((of, c) => (of.has(c.to) ? of.add(c.from) : of), new Set([from]))];
    const inGroups = Object.values(all()).filter((g) => !g.alone && names.some((id) => G.memberOf(g, id))).length;
    if (ids) followIds(); else askStep([{ from, to }], (gr) => (goesOn(gr, from, to) ? undefined : store.groups.unchanged));
    return { inGroups };
  }
  const ids = idChanges ? idChanges.keeper('the message groups', () => { if (!groupsPaused()) followIds(); }) : null;
  if (ids) store.groups.first((gr, upTo) => { const r = ids.follow(gr, (c) => goesOn(gr, c.from, c.to), { upTo }); return r.save; }, ids.mark);
  function followIds() { askStep(ids.owes(store.groups.live()), () => store.groups.unchanged); }
  let atRead = false;
  function followAtRead() { if (!ids || atRead || !store.whenRead) return; atRead = true; store.whenRead(GROUP_FAMILIES, () => { atRead = false; followIds(); }); }
  let toTell = [];   // the groups somebody went on in: told once the write is over
  /** one write asked for, and from this very turn on it is known what is about to go: `moving` (the doors wait for it), `leaving` */
  function askStep(way, body) {
    let done; const step = new Promise((r) => { done = () => { if (moving === step) moving = null; if (leaving === way) leaving = []; r(); }; });
    moving = step; leaving = way;
    store.groups.update((gr) => { try { return body(gr); } finally { done(); } })
      .catch((e) => { done(); (log.warn || log.log || (() => {})).call(log, `[groups] a conversation that goes on under another id: ${toTell.length ? 'its groups were not written (they hold it in memory, and the next write takes it along)' : 'its groups were not moved'} (${(e && (e.code || e.name)) || 'an error'})`); })
      .then(() => { const l = [...new Set(toTell)]; toTell = []; if (l.length) announce(l); });
  }
  /** one change, in the groups' file and in what this process holds by the id → in how many groups */
  function goesOn(gr, from, to) {
    const c = ids ? ids.all().changes.filter((x) => x.from === from && x.to === to).pop() : null, small = Object.values(gr.groups).filter((g) => g.alone && G.memberGoesOn(g, from, to, [], c ? c.at : now())).map((g) => g.id);   // row B-5418: the talk with one member alone, by the hour of the change
    const moved = Object.values(gr.groups).filter((g) => G.memberGoesOn(g, from, to, unheardOf(g, from, to))).map((g) => g.id);
    const pace = store.pace.live(), next = G.paceGoesOn(pace, from, to); if (next) store.pace.set(next);
    moved.push(...small);
    for (const [k, xs] of [...onWay]) if (xs[0] && xs[0].member === from) { onWay.delete(k); for (const x of xs) x.member = to; const k2 = xs[0].gid + '|' + to; onWay.set(k2, [...(onWay.get(k2) || []), ...xs].slice(-200)); }
    if (orphanQueued.has(from)) { orphanQueued.set(to, [...(orphanQueued.get(to) || []), ...orphanQueued.get(from)]); orphanQueued.delete(from); }
    for (const gid of moved) forgetCounts(gid, [from, to]);
    toTell.push(...moved);
    // a wake that waited for one of two rows, of words the other one read: it rode. In the move's own turn, before a timer or the write's landing: one that comes due meanwhile would be told as not sent
    if (moved.length) Promise.resolve().then(() => { for (const gid of moved) settleOwed(gid, to); }).catch((e) => (log.warn || log.log || (() => {})).call(log, `[groups] a conversation that goes on under another id: the wakes it has read already were not settled (${(e && (e.code || e.name)) || 'an error'})`));
    return moved.length;
  }
  /** …AND UNDER WHICH ID DOES IT STAND HERE, for one that speaks for it (a job posts as the conversation that owns it, also where the change came before this rule and its groups name
   *  the earlier id still): `ids` = [{ id, until }], the present one first; a row under an earlier id is its own only where it joined while that was its name: whoever opened the old
   *  id again and was invited is another conversation. While one runs under an earlier id it speaks for itself there, and nobody speaks beside it under that name. `ref` = the group asked about (its id, its name, or the agent whose direct group is meant): one group may name it by an
   *  earlier id and the next by the present one, so each is asked for itself; none: anywhere at all. → an id | null (nowhere, or not read) */
  const standsAs = (ids, ref = null) => {
    if (groupsPaused()) return null;
    const named = (id) => { const g = resolveGroup(ref, id, { archived: true }), t = g.ok ? null : resolveTarget(ref, id); return g.ok ? g.group : t.ok && t.kind === 'agent' ? findPair(id, t.cid) : null; };
    const hit = (ids || []).find(({ id, until }) => (until === Infinity || !sessionOf(id)) && (ref ? [named(id)] : Object.values(all())).some((g) => { const m = g && G.memberOf(g, id); return !!m && m.joinedAt <= until; }));
    return hit ? hit.id : null;
  };
  /** THE STANDING RULE (boot, after restoreSessions, and every archive): every member of a live group is asked the
   *  wiring's `liveness` — archived / gone ⇒ `onConversationEnded`; a ledger row whose archive was lifted, or of one that runs ⇒ revived.
   *  Idempotent (a closed group is never re-logged). Never on the caller's tick, in SWEEP_SLICE_MS slices (lane ci-351-reds). */
  async function sweepEnded() {
    await nextTurn();   // never on the caller's tick (the boot's listen callback)
    const seen = new Set();
    const out = { closed: [], marked: [], revived: [] };
    for (const g of Object.values(all())) for (const m of g.members) seen.add(m.member);
    for (const cid of Object.keys(store.groups.live().ended || {})) seen.add(cid);
    // lane roster-per-pass: ONE judge per sweep — the transcript trees read once (the wiring's forSweep), the roster once
    // per synchronous segment (src/server/roster-pass.js); a reader without forSweep is asked per id as before
    let judge = liveness;
    if (typeof liveness.forSweep === 'function') { try { judge = (await liveness.forSweep()) || liveness; } catch { judge = liveness; } }
    // each id judged right before its act, in seen's order, as before; the ids judged between two awaits (a slice's
    // yield, an act) are ONE synchronous segment and read ONE roster (inPass) — an act's writes are seen by the next
    const ids = [...seen];
    let i = 0, sliceAt = sliceClock();
    const liveGroupsOf = () => {   // the members of the unarchived groups, read once per segment (an act's writes end the segment)
      let inLive = null, inPair = null;
      const fill = () => { inLive = new Set(); inPair = new Set(); for (const g of Object.values(all())) if (!g.archivedAt) for (const m of g.members) { inLive.add(m.member); if (g.pair) inPair.add(m.member); } };
      const has = (cid) => { if (!inLive) fill(); return inLive.has(cid); };
      has.pair = (cid) => { if (!inLive) fill(); return inPair.has(cid); };   // …in an unarchived PAIR (where an end closes the group)
      return has;
    };
    // the act a verdict asks for (the rule as before): archived / gone ⇒ end (unless already said and in no live group);
    // a lifted archive, or one that runs ⇒ revive; else nothing. An end ALREADY SAID (the same why) changes something only in a live PAIR —
    // it closes it; in a live multi-member group onConversationEnded skips it as said — so it is no act there, and a «gone»
    // that changes nothing is never asked again (round 2's small: a gone member that stays in a live multi-member group
    // cost one fresh walk every steady sweep)
    const decide = (cid, lv, hasLiveGroup) => {
      const st = lv && lv.state;
      const e = endWritten(cid);
      if (st === 'archived' || st === 'gone') {
        const hasLive = hasLiveGroup(cid);   // = Object.values(all()).some((g) => !g.archivedAt && G.memberOf(g, cid))
        if (!e || e.why !== st || (hasLive && hasLiveGroup.pair(cid))) return { cid, end: { why: st, at: lv.at || null } };
      } else if (e && (st === 'running' || (e.why === 'archived' && st === 'stopped'))) return { cid, revive: true };
      return null;
    };
    const nextAct = () => {
      const hasLiveGroup = liveGroupsOf();
      for (; i < ids.length; i++) {
        if (sliceClock() - sliceAt >= SWEEP_SLICE_MS) return { yield: true };
        const cid = ids[i];
        let lv = null;
        try { lv = judge(cid); } catch { lv = null; }
        const act = decide(cid, lv, hasLiveGroup);
        if (act) { i++; return act; }
      }
      return null;
    };
    for (;;) {
      let act = inPass(nextAct);
      if (!act) break;
      if (act.yield) { await nextTurn(); sliceAt = sliceClock(); continue; }
      // B-574d: an end counts what was not delivered, from logs that may have to be read first. They are waited for BEFORE the verdict that acts: an archive lifted meanwhile is no end
      const reads = act.end ? endReads(act.cid) : null;
      if (reads) {
        await reads; sliceAt = sliceClock();
        const cid = act.cid;
        act = inPass(() => { let lv = null; try { lv = judge(cid); } catch { } return decide(cid, lv, liveGroupsOf()); });
        if (!act) continue;
      }
      // round 2 — A «GONE» VERDICT IS TRUE WHEN IT ACTS: the sweep's index is the disk at its start; a gone candidate is
      // asked again (the reader's confirm: the disk and the roster NOW, off the loop) and the act is what THAT answer asks
      if (act.end && act.end.why === 'gone' && typeof judge.confirm === 'function') {
        let lv2 = null;
        try { lv2 = await judge.confirm(act.cid); } catch { lv2 = null; }
        const cid = act.cid;
        act = inPass(() => decide(cid, lv2, liveGroupsOf()));
        if (!act) continue;
      }
      if (act.end) { const r = await onConversationEnded(act.cid, act.end); out.closed.push(...r.closed); out.marked.push(...r.marked); }
      else if (await onConversationRevived(act.cid)) out.revived.push(act.cid);
    }
    { const known = [...inDoubt].filter((cid) => !awaited(cid)); for (const cid of known) inDoubt.delete(cid); sayAgain(known.filter((cid) => endedOf(cid))); }   // …that did not come back: its row, which stood all the time, is an end again
    return out;
  }

  /** `send <agent>`: the two-member group of these two, found or created (the
   *  same pair is always the same group — idempotent), then an ordinary post.
   *  D2's default applies to pairs too: next-turn unless the receiver chose
   *  otherwise or the sender passes `wake` (= an @, a billed turn).
   *  `create:false` (a Background Work job posting as its owner conversation)
   *  posts only into a pair that ALREADY exists — a job never makes a group. */
  async function sendToAgent({ from, to, text, wake: w = false, create = true, mayWake = null, consent = null, at = [], awaitReply: aw = false, jump = null, handed = false, urgent = false, plain = false, set = false } = {}) {   // `plain` (row B-5418): VibeSpace carries somebody's question or answer to its lead or its member, and an @ in it calls nobody
    const ended = endedOf(to) ? endedRefusal(to, from) : null;
    if (ended) return ended;
    const r = resolveMember(to, from);
    if (!r.ok) return endedRefusal(to, from) || r;
    const shown = r.name || to;
    // fb-f48717393b (主开发 r2235): the refusal NAMES the target and the reason, and says what differs from a target that works: a
    // job posts only into a direct group its owner conversation ALREADY has — `pairs` counts the owner's OPEN direct groups (a
    // conversation's end archives its direct groups, so an ended partner's is not counted once its end is recorded)
    if (!create && !findPair(from, r.cid)) {
      const pairs = Object.values(all()).filter((g) => !g.archivedAt && g.pair && g.pair.includes(from)).length;
      return { ok: false, code: 'job-token', why: 'no-pair', target: { conversationId: r.cid, name: shown }, pairs, error: `no direct group with "${shown}" exists yet, and a job token never creates one — start it from the conversation that owns this job (vibespace-msg send "${shown}" "…"), then the job can post into it` };
    }
    const pair = await findOrCreatePair(from, r.cid, r.name);
    if (!pair.ok) return pair;
    while (moving) await moving;   // B-3a0a: either of the two may have gone on under another id while the pair was written
    const now2 = (id) => nowOf(pair.group.id, id, pair.place);
    const p = await post({ group: pair.group.id, from: now2(from), text, wake: w || !!jump, urgent, mayWake, consent, at, awaitReply: aw, handed, plain, set, ...(jump ? { jump, jumpFor: now2(r.cid) } : {}) });   // B-60a0: a jump is always a wake
    return p.ok ? { ...p, pairCreated: pair.created } : p;
  }
  /** `send <agent>` to a conversation that ENDED is refused BY NAME (lane pair-group-fate) — only an agent `by` shared
   *  a group with (its member rows), so the answer is no oracle; null when `ref` names no ended conversation. */
  function endedRefusal(ref, by) {
    const r = String(ref || '').trim();
    if (!r) return null;
    for (const g of Object.values(all())) {
      if (!G.memberOf(g, by) && by !== G.OWNER) continue;
      for (const m of g.members) {
        if (m.member === by || !(m.member === r || (m.name && G.cleanName(m.name) === r))) continue;
        const e = endedOf(m.member);
        if (!e) continue;
        const name = displayName(g, m.member);
        const date = e.at ? OF.day(e.at) : 'an earlier day';
        return { ok: false, code: 'ended', error: `${name}'s conversation ended on ${date} (${e.why === 'gone' ? 'it is gone' : 'archived'}) — nothing can read it`, conversationId: m.member };
      }
    }
    return null;
  }
  /** The live (unarchived) two-member group of a and b, or null. */
  function findPair(a, b) {
    if (!G.isCid(a) || !G.isCid(b) || a === b) return null;
    const key = G.pairKey(a, b);
    return Object.values(all()).find((g) => !g.archivedAt && g.pair && G.pairKey(g.pair[0], g.pair[1]) === key) || null;
  }
  async function findOrCreatePair(a, b, bName = null) {
    if (!G.isCid(a) || !G.isCid(b) || a === b) return { ok: false, code: 'bad-member', error: 'a direct group needs two different conversations' };
    const key = G.pairKey(a, b);
    const found = findPair(a, b);
    const place = (g) => Number(g.lastAt) || 0;   // where the pair stood (B-3a0a)
    if (found) return { ok: true, group: found, created: false, place: place(found) };
    let rec = null;
    const res = await store.groups.update(async (gr) => {
      const again = Object.values(gr.groups).find((g) => !g.archivedAt && g.pair && G.pairKey(g.pair[0], g.pair[1]) === key);
      if (again) return { ok: true, group: again, created: false, place: place(again) };
      let id; do { id = G.newGroupId(rand()); } while (gr.groups[id]);
      const names = { [a]: (sessionOf(a) || {}).name || null, [b]: bName || (sessionOf(b) || {}).name || null };
      const made = G.makeGroup({ id, name: '', createdBy: a, at: now(), members: [b], names, pair: true });
      if (!made.group) return made;
      const of = amongTeam([a, b]); if (of) Object.assign(made.group, { person: false, of });
      rec = await appendIn(made.group, { author: a, text: `${displayName(made.group, a)} started a direct conversation with ${displayName(made.group, b)}`, raw: { kind: 'create', by: a } });
      gr.groups[id] = made.group;
      return { ok: true, group: made.group, created: true, place: place(made.group) };
    });
    if (res.ok && res.created) announce([res.group.id], [rec]);
    return res;
  }

  /** On-purpose history read (`read <group> [--before <ts>]`) — the report
   *  never carries pre-join history; this does, because the member asked. */
  function pageAsk({ by, group: ref, before = null, limit = 50 } = {}) {
    const rg = resolveGroup(ref, by, { archived: true });
    if (!rg.ok) return rg;
    const opts = { limit: Math.max(1, Math.min(READ_MAX, Number(limit) || 50)) };
    if (Number.isFinite(Number(before)) && before !== null && before !== '') { opts.before = Number(before); }
    return { ok: true, group: rg.group, by, place: Number(rg.group.lastAt) || 0, opts };
  }
  function pageOf({ group, by: asked, place }, records) {
    const by = asked === G.OWNER ? asked : G.memberNow(getGroup(group.id) || group, asked, place);   // B-3a0a: its id may have changed while the page was read
    const rg = resolveGroup(group.id, by, { archived: true }); if (!rg.ok) return rg;   // …and it may have left, or the group be gone
    const g = rg.group;
    if (by !== G.OWNER) noteReadByItself(g, by, records);
    // (`unread`, as the list says it: behind a lost connection, and in a window that a layout laid again, this page is all that a window hears of its group, and the person's first touch marks as read what is new in it)
    return { ok: true, group: { ...view(g, records.map((r) => r.vendorId)), ...(by === G.OWNER ? { unread: ownerUnread(g) } : {}) }, records: records.map((r) => G.recordFor(g, by, r)) };   // B-0ec4: a member reads who took a message back from it and when, never its words
  }
  // r7157: the window's and the agent's read answer a log not read BY NAME, as a platform conversation's page does — never «no messages»
  const pageUnread = (gid, e) => { sayUnreadable(gid, e); return { ok: false, code: 'page-unreadable', error: 'this group\'s messages could not be read just now — nothing was read; try again' }; };
  const inTime = (p, ms) => new Promise((resolve, reject) => { const t = setTimeout(() => reject(Object.assign(new Error('the page did not come back in time'), { code: 'ELATE' })), ms); if (t.unref) t.unref(); p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); });
  /** THE PAGE, for the window and the agent's own read: from memory, else read off the loop, however far back it lies, and refused by name past `pageWaitMs`. Who asks for the same page while it
   *  is being read waits for that read: a slow disk is not asked the same thing again at each try. */
  const pages = new Map();
  async function readPage(o) {
    const p = pageAsk(o);
    if (!p.ok) return p;
    const key = [p.group.id, p.place, p.opts.limit, p.opts.before ?? ''].join('|');
    let page = pages.get(key);
    if (!page) { page = readFoldedAsync(p.group.id, { ...p.opts, windowBytes: WARM_WINDOW_BYTES }).finally(() => { pages.delete(key); }); pages.set(key, page); }
    try { return pageOf(p, (await inTime(page, pageWaitMs)).records); } catch (e) { return pageUnread(p.group.id, e); }
  }

  /** ROW B-5418: WHAT A CONVERSATION OF A TEAM MAY READ BACK OF IT (data/bin/vibespace-team history; the rule: src/team-room.js readable) → { ok, team, leads, rooms: [{ id, what, of, name, members: [name], archived, last, spans: the times in which what was said there is for it }] } | a refusal.
   *  Asked at each page, and again behind a wait: the person may have said meanwhile that another one leads */
  function roomsFor(by) {
    const team = teamOf(by) || null; if (!team) return { ok: false, code: 'not-in-team', error: 'this conversation is in no team that is at work: nothing was read' };
    const t = (teamsNow() || []).find((x) => x.id === team); if (!t) return { ok: false, code: 'not-ready', error: 'who is in this team cannot be told now: nothing was read, ask again in a moment' };
    const leads = leadNow(team) === by, rows = ROOM.readable(all(), team, { by, leads, here: t.members });
    return { ok: true, team, leads, rooms: rows.filter((r) => r.spans.length).map(({ group: g, what, of, spans }) => { const to = spans[spans.length - 1][1]; return { id: g.id, what, of, name: of ? displayName(g, of) : g.name, members: g.members.map((m) => displayName(g, m.member)), archived: !!g.archivedAt || to < Infinity, last: Math.min(Number(g.lastAt) || g.createdAt, to), spans }; }) };
  }
  /** …AND FOR THE PERSON'S PAGE (./team-said.js): { ones: each member's own talk with the person, the lead's first, among: the rooms in which they speak to each other, each with the times in which it is the team's, here: who came when } | null: no such team, or nobody can say */
  function talksOf(team) {
    const t = (teamsNow() || []).find((x) => x.id === team); if (!t) return null; const lead = leadNow(team), rows = ROOM.readable(all(), team, { by: lead, leads: true, here: t.members }), keyOf = (cid, g) => memberKey(cid) || `${(g && g.backend) || 'claude'}:${cid}`;
    const ones = rows.filter((r) => r.what === 'user').map(({ group: g, of }) => ({ id: g.id, key: keyOf(of, g), cid: of, backend: g.backend || 'claude', lead: of === lead, archived: Number(g.archivedAt) || !!g.archivedAt })).sort((a, b) => b.lead - a.lead);
    const among = rows.filter((r) => r.what !== 'user' && r.spans.length).map(({ group: g, what, spans }) => ({ id: g.id, what, name: g.name, members: g.members.map((m) => m.member), keys: Object.fromEntries(g.members.map((m) => [m.member, keyOf(m.member)])), lastAt: Number(g.lastAt) || 0, createdAt: Number(g.createdAt) || 0, createdBy: g.createdBy || null, spans }));
    const room = ROOM.roomOf(all(), team); return { ones, among, here: room ? room.members.map((m) => ({ cid: m.member, key: keyOf(m.member), at: Number(m.joinedAt) || 0 })) : [] };
  }
  /** …one page of such a room, the oldest first, as many lines as `most` characters hold (the talk with the person alone stands in a chat: src/server/private-rooms.js pageFor). Whoever is in it has read what it was shown, as with `read`; whoever leads and is not in it moves no mark of anybody's, and is shown
   *  a message that was taken back as a newcomer is → { ok, room, records, more, next: what the page before is asked `before` } */
  async function roomPage({ by, room, before = null, limit = 50, most = Infinity } = {}) {
    const mine = () => { const r = roomsFor(by), x = r.ok && r.rooms.find((y) => y.id === room); return x ? { ok: true, room: x } : r.ok ? { ok: false, code: 'no-room', error: 'there is no such room that this conversation may read' } : r; };
    const was = mine(); if (!was.ok) return was; const n = Math.max(1, Math.min(READ_MAX - 1, Number(limit) || 50));
    try {
      let top = Number(before) > 0 ? Number(before) : Infinity, page = [];
      for (const [from, to] of [...was.room.spans].reverse()) {   // what was said there in a time that is not for it is passed over, and the page begins below it
        if (from >= top) continue; top = Math.min(top, to);
        page = (await inTime(readFoldedAsync(room, { limit: n + 1, ...(top < Infinity ? { before: top } : {}), windowBytes: WARM_WINDOW_BYTES }), pageWaitMs)).records; if (page.some((m) => Number(m.at) >= from)) break;   // off the loop, as every page (readPage)
      }
      const is = mine(); if (!is.ok) return is; const x = is.room, g = getGroup(x.id), got = page.filter((m) => x.spans.some(([a, b]) => Number(m.at) >= a && Number(m.at) < b)), records = ROOM.fits(got.slice(-n), most);   // …and whether it may read there is asked again behind that wait
      if (G.memberOf(g, by)) noteReadByItself(g, by, records);
      return { ok: true, room: x, records: records.map((m) => G.recordFor(g, by, m)), more: got.length > records.length || (page.length > n && x.spans[0][0] < Number(page[0].at)), next: records.length ? Number(records[0].at) : null };
    } catch (e) { sayUnreadable(room, e); return { ok: false, code: 'page-unreadable', error: 'what was said there could not be read just now: nothing was read, try again' }; }
  }

  /** B-0ec4: WHAT A MEMBER'S OWN `read` SHOWED IT that no report had handed it yet — kept on its row (PURE sawAdd), because its sender may
   *  no longer take that back. In memory from this very step (`justRead`), on disk through the one door; a page that holds nothing new
   *  writes nothing. */
  const justRead = new Map();   // `${gid}|${member}` → [[from, to], …] not on the row yet
  const justReadOf = (g, member) => idsOf(g, member).flatMap((id) => justRead.get(g.id + '|' + id) || []);   // B-3a0a: a page read under the id it had
  function noteReadByItself(g, by, records) {
    const m = G.memberOf(g, by);
    if (!m || !records.length) return;
    const since = memberSince(m), key = g.id + '|' + by;
    const news = (r) => ![null, by].includes(G.spokenBy(r)) && (Number(r.at) > since || !!G.queuedFor(m, Number(r.at))) && !G.takenBackFrom(g, by, r) && !G.sawRecord(m, Number(r.at)) && !G.sawRecord({ saw: justReadOf(g, by) }, Number(r.at));
    if (!records.some(news)) return;
    const page = [Number(records[0].at), Number(records[records.length - 1].at)];
    justRead.set(key, [...(justRead.get(key) || []), page]);
    store.groups.update((gr) => {
      const g2 = gr.groups[g.id], m2 = rowAt(g2, by, page[1]);
      if (m2) m2.saw = G.sawAdd(m2, page[0], page[1]);
      const left = (justRead.get(key) || []).filter((x) => x !== page);
      if (left.length) justRead.set(key, left); else justRead.delete(key);
    }).catch((e) => (log.warn || log.log || (() => {})).call(log, `[groups] what ${String(by).slice(0, 8)} read in ${g.id} could not be kept on disk (${(e && e.code) || 'an error'}) — this process still knows it`));
  }

  /** B-0ec4 — the index takes `recs` ([{id, at}]) away from `member` (inside the door), and what hangs on them follows: a REPLY taken back
   *  from the one who awaited it answers nothing (that await is open again), a QUESTION taken back from everyone awaits nobody. */
  function takeFrom(g, recs, member, { at, by, maybe = false }) {
    if (!g.takenBack || typeof g.takenBack !== 'object') g.takenBack = {};
    for (const r of recs) {
      const e = Object.prototype.hasOwnProperty.call(g.takenBack, r.id) ? g.takenBack[r.id] : (g.takenBack[r.id] = { by, of: {} });
      if (!Object.prototype.hasOwnProperty.call(e.of, member)) e.of[member] = { at, ...(maybe || r.maybe ? { maybe: true } : {}) };
      for (const a of Object.values(g.awaits || {})) if (a && a.by === member && Number(a.answeredAt) === Number(r.at)) for (const k of ['answeredAt', 'verdict', 'wokeAt', 'why', 'heldAt', 'held']) delete a[k];
      const asked = g.awaits && g.awaits[r.id];
      if (asked && !Number.isFinite(asked.takenAt) && G.deliveryOf(g, { vendorId: r.id, at: r.at, author: { id: by } }, { liveness: livenessNow }).every((x) => x.state === 'taken-back')) asked.takenAt = at;
    }
  }
  /** …and what this process remembers of those members' waiting messages is counted again */
  function forgetStrip(gid, m) { const hit = previewMemo.get(m); if (hit) { hit.parts.delete(gid); hit.open = true; } }   // the strip asks this one group anew
  function forgetCounts(gid, members) { for (const m of members) { unreadMemo.delete(gid + '|' + m); forgetStrip(gid, m); } }
  /** B-0ec4 — THE WAKES PARKED FOR A MESSAGE TAKEN BACK (inside the door, right after the index): one the pace held (its span) and the one
   *  resume owed to a stopped member (its deliveries). Nothing left that asked for it ⇒ it ends, silently: no fall, no notice, no turn.
   *  Another's message still stands ⇒ it goes for that one, under that one's name. */
  function withdrawWakes(g, member, records) {
    if (!deliver || typeof deliver.withdrawOwed !== 'function') return;
    const recordOf = (meta) => { let l = records; if (meta.gid !== g.id) { try { l = readLog(meta.gid); } catch { l = []; } } return l.find((r) => r && Number(r.at) === Number(meta.at)) || null; };
    const nameOfWake = (gid, r) => { const x = getGroup(gid); return x && r ? `${displayName(x, r.author.id)} · ${x.name}` : null; };
    for (const as of idsOf(g, member)) deliver.withdrawOwed(as, OWED, (e, ended) => {   // B-3a0a: also what is parked under an id it had
      if (ended) {
        const metas = Array.isArray(e.metas) ? e.metas : e.meta ? [e.meta] : [];
        const taken = (m) => { if (!m || m.gid !== g.id || G.memberNow(g, as, m.at) !== member) return false; const r = recordOf(m); return !!r && !!G.takenBackFrom(g, member, r); };
        const left = metas.filter((m) => !taken(m));
        if (left.length === metas.length) return null;
        const unnamed = (Number(e.deliveries) || 1) > metas.length;   // older deliveries fell off the entry's list: somebody else may still be owed it
        const producers = Array.isArray(e.producers) ? e.producers : [e.producer];
        const ours = left.filter((m) => m && m.gid);
        if (!left.length && !unnamed && producers.every((p) => p === OWED)) return 'end';
        const newest = ours.length ? ours[ours.length - 1] : null, r = newest ? recordOf(newest) : null;
        const still = new Set(ours.map((m) => { const x = recordOf(m); return x && x.author && x.author.id; }));
        const authors = new Set(metas.filter(taken).map((m) => recordOf(m).author.id)), whoNow = (s) => G.memberNow(g, s, (metas.filter(taken).pop() || {}).at);
        return { metas: left, meta: left[0] || null, deliveries: Math.max(1, (Number(e.deliveries) || 1) - (metas.length - left.length)), producers: ours.length || unnamed ? producers : producers.filter((p) => p !== OWED),
          senders: (Array.isArray(e.senders) ? e.senders : []).filter((s) => !authors.has(whoNow(s)) || still.has(whoNow(s))), fromName: newest ? nameOfWake(newest.gid, r) : null, cardText: r ? String(r.text || '').slice(0, 2000) : null };
      }
      const meta = e.meta || {};
      if (meta.gid !== g.id || G.memberNow(g, as, meta.at) !== member) return null;
      const to = Number(meta.at), from = meta.fromAt != null && Number.isFinite(Number(meta.fromAt)) ? Number(meta.fromAt) : to;
      if (!(to <= Number((records[records.length - 1] || {}).at))) return null;   // a newer message, not in the log read here, asked for it too: judged at its frame (owedWords)
      const span = records.filter((r) => r && Number(r.at) >= from && Number(r.at) <= to && !(r.author && r.author.id === member));
      const gone = (r) => !!G.takenBackFrom(g, member, r);
      if (!span.some(gone)) return null;
      const vids = (meta.vids || []).filter((v) => g.awaits && g.awaits[v] && Number.isFinite(g.awaits[v].answeredAt));   // a reply taken back opened its await again
      const lost = vids.length < (meta.vids || []).length;
      // PER SENDER, never by the member's mode alone: another's promise («sent in N s») that a mode change broke since is told at the frame
      // (owedPastMarker / owedWords), it never ends here unsaid. A sender rides on when nothing of its own was taken back, or when what is left
      // still asks for a wake — or when none of its messages asks for one now, so which of them did is not known
      const bare = { ...g, takenBack: null };
      const asks = (r) => G.wakeVerdict(bare, member, r).wake || vids.some((v) => Number(g.awaits[v].answeredAt) === Number(r.at));
      const rides = (mine) => { const left = mine.filter((r) => !gone(r)); return left.length === mine.length || (left.length > 0 && (left.some(asks) || !(lost || mine.some(asks)))); };
      const by = (r) => (r.author && r.author.id) || null;
      const senders = Array.isArray(e.senders) ? e.senders : [];
      const riding = senders.filter((s) => rides(span.filter((r) => by(r) === G.memberNow(g, s, to))));
      if (senders.length ? !riding.length : !rides(span)) return 'end';
      const stands = span.filter((r) => !gone(r) && (!senders.length || riding.some((s) => G.memberNow(g, s, to) === by(r))));
      const awaited = meta.why === 'await' || meta.why === 'both';
      const waking = stands.filter(asks), last = waking[waking.length - 1];
      return { senders: riding, meta: { ...meta, vids, ...(stands.length ? { fromAt: Number(stands[0].at), at: Number(stands[stands.length - 1].at) } : {}),
        ...(awaited && !vids.length ? { why: (last && G.wakeVerdict(g, member, last).why) || 'mention', awaitAt: null } : {}) } };
    });
  }

  const TAKE_IDS_MAX = 200;   // one call names (or finds) at most this many messages
  /** the pair group of `by` with the conversation it names, also when that one is STOPPED (what waits there waits longest): only `by`'s own
   *  open pairs are looked at, by id or by the name the pair shows — nothing `by` is not a member of is ever answered about */
  function ownPairOf(ref, by) {
    const r = String(ref || '').trim();
    const mine = Object.values(all()).filter((g) => !g.archivedAt && g.pair && g.pair.includes(by));
    const other = (g) => g.pair.find((c) => c !== by);
    const byId = mine.find((g) => other(g) === r);
    if (byId) return byId;
    const named = mine.filter((g) => displayName(g, other(g)) === r);
    return named.length === 1 ? named[0] : null;
  }
  /**
   * B-0ec4 — AN AGENT TAKES BACK ITS OWN MESSAGE THAT ITS RECEIVER HAS NOT READ (the owner's word, r15152). THE LAWS:
   *   · only the sender's own: `by` is the record's author, a conversation, never the person's records and never through the person's door;
   *     it is found by the two doors a send passes (resolveTarget; its own pair when the receiver is stopped), nothing wider;
   *   · only while unread, judged per receiver by ONE verdict (PURE takeBackVerdict: deliveryOf's row, what the member read by itself, what
   *     is on its way) inside the groups' one serialized write, in the step that marks it — so there is one winner, by order;
   *   · the log is append-only: the record and its words stay, the index says from whom it was taken, when and by whom. That member reads
   *     who and when in its place; everybody else reads the record;
   *   · nobody is woken or resumed for it: no report, wake, count or strip holds it (each asks the index), and what was parked for it alone ends;
   *   · a copy that already left for the member's queue is asked back out through the ladder (queued-wakes takeBack): WHOLE or not at all, and
   *     the wrapper's answer decides. What its wake cost stays counted, the pace gives nothing back.
   * @param ids the messages by their record id or their instant in the log (the number `read` prints), or null = the messages of `by` there that nobody has read and somebody waits for (waitsUnread, the set the send's count names: the newest TAKE_IDS_MAX; `older` = how many more wait)
   * @returns {ok:true, group:{id, name, pair}, at, messages:[{id, at, text, of:[{member, name, state:'taken-back' | 'asked' | 'too-late', why?, at?, maybe?}]}], latest?, older?, notOnDisk?} | a refusal
   */
  async function takeBack({ by, to: ref, ids = null } = {}) {
    if (!G.isCid(by)) return { ok: false, code: 'bad-member', error: 'a message is taken back by the conversation that sent it' };
    const t = resolveTarget(ref, by);
    const g0 = t.ok ? (t.kind === 'group' ? t.group : findPair(by, t.cid)) : t.code === 'ambiguous' ? null : ownPairOf(ref, by);
    if (!g0) return t.ok ? { ok: true, group: null, at: now(), messages: [] } : t;   // reachable, but nothing was ever sent there
    const gid = g0.id, place = Number(g0.lastAt) || 0;   // where the group stood when it was asked (B-3a0a)
    const want = ids == null ? null : [...new Set((Array.isArray(ids) ? ids : [ids]).map(String))];
    if (want && want.length > TAKE_IDS_MAX) return { ok: false, code: 'too-many', error: `one call names at most ${TAKE_IDS_MAX} messages (${want.length} were named) — nothing was taken back` };
    let step = null, unkept = false;
    for (let turn = 1; ; turn++) {
      let records;
      try { records = (await readFoldedAsync(gid, { limit: LOG_READ })).records; }
      catch (e) { sayUnreadable(gid, e); return { ok: false, code: 'page-unreadable', error: 'this group\'s messages could not be read just now — nothing was taken back; try again' }; }
      step = null; unkept = false;
      // A WRITE THE STORAGE REFUSED IS NOT A TAKE-BACK THAT FAILED: the marks stand in memory and are written when the storage can (the
      // store's own law), so the frames are asked back too and the answer says `notOnDisk`. A closure that never ran took nothing back
      try { await store.groups.update((gr) => { step = inPass(() => judgeTake(gr.groups[gid], { by: nowOf(gid, by, place), want, records: G.recordsNow(gr.groups[gid], records), last: turn >= 4 })); return step.marked && step.marked.length ? undefined : store.groups.unchanged; }); }   // refused, too late, or a frame's (its own answer marks it): nothing to write
      catch (e) { if (!step) throw e; unkept = !step.refusal && !step.again; }
      if (!step.again) break;   // a message landed while the log was read: read again, so a frame is judged over every record it holds
    }
    if (step.refusal) return step.refusal;
    if (step.marked.length) announce([gid], null, null, { taken: step.messages.map((m) => m.id) });
    await Promise.all(step.frames.map(async (f) => {
      let r = null;
      const ids = deliver && typeof deliver.takeQueued === 'function' ? idsOf(getGroup(gid), f.member) : [];   // B-3a0a: the ladder keeps a frame under the id it was handed to
      try { for (const as of ids) { r = await deliver.takeQueued(as, { gid, upTo: f.upTo }, { by, at: step.at, recs: f.recs }); if (!r || r.no !== 'not-known') break; } }
      catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] a queued copy could not be asked back (${(e && (e.code || e.name)) || 'an error'})`); }
      for (const [i, row] of f.rows.entries()) {
        if (r && r.done) Object.assign(row, { state: 'taken-back', at: step.at, ...(r.maybe || f.recs[i].maybe ? { maybe: true } : {}) });
        else if (r && r.unknown) Object.assign(row, { state: 'asked' });
        else Object.assign(row, { state: 'too-late', why: (r && r.no) || 'not-now' });
      }
    }));
    if (step.frames.length) { try { await store.groups.update(() => store.groups.unchanged); } catch { unkept = true; } }   // the frames' own marks were handed to this door first: what this waits for is theirs
    const taken = step.messages.filter((m) => m.of.some((x) => x.state !== 'too-late'));
    const told = taken.length ? store.audit({ kind: 'take-back', groupId: gid, recordIds: taken.map((m) => m.id), by, at: step.at, taken: taken.reduce((n, m) => n + m.of.filter((x) => x.state === 'taken-back').length, 0), asked: taken.reduce((n, m) => n + m.of.filter((x) => x.state === 'asked').length, 0) }) : null;   // B-574d (主开发 r15483): an act that takes away goes on, its line owed; its sender hears of it once the line is written
    const g = getGroup(gid) || g0;
    await told;
    return { ok: true, group: { id: gid, name: view(g).name, pair: !!g.pair }, at: step.at, messages: step.messages, ...(step.latest ? { latest: step.latest } : {}), ...(step.older ? { older: step.older } : {}), ...(unkept && taken.length ? { notOnDisk: true } : {}) };
  }
  /** one receiver's verdict over its row, with what the row does not know yet: what is on its way to it, what it read a moment ago */
  const verdictNow = (g, rec, d) => G.takeBackVerdict(g, d.member, rec, { ...onItsWayOf(g, d.member), saw: justReadOf(g, d.member), row: d });
  /** B-0ec4 unit 2 — WHICH OF A SENDER'S OWN MESSAGES WAIT UNREAD: ONE RULE, TWO READERS (主开发 r15536). The count a send's answer says
   *  (ownUnread) and an ask that names no message (judgeTake) both ask THIS, so the command that the count names takes what was counted and
   *  nothing else: a message NOBODY has read, with somebody who waits for it or has it in the queue. Read = by a report, by a wake or by the
   *  member's own `read`; one that may have been read counts as read, and so does one whose receiver has left the group since (it may have read
   *  it before it went). A member that is muted, archived or gone waits for nothing. A message that some receiver has read is taken back from
   *  the others ONLY BY ITS NAME. It does not say that a copy can still be had: one on its way to a turn, or in a wake that is not its alone,
   *  is told so by the answer. `records` = the group's newest, as read → (record) => boolean */
  function waitsUnread(g, records) {
    const moves = records.filter((r) => r && r.raw && (r.raw.kind === 'leave' || r.raw.kind === 'kick' || r.raw.kind === 'invite'));   // of the whole log only this is asked here: who left since
    return (rec) => {
      const rows = G.deliveryOf(g, rec, { log: moves, liveness: livenessNow });
      if (!rows.some((d) => d.state === 'waiting' || d.state === 'queued')) return false;
      return !rows.some((d) => { const v = verdictNow(g, rec, d); return d.state === 'left' || d.maybe || v.no === 'read' || v.maybe; });
    };
  }
  /** …HOW MANY of them, for the answer of a send (from two up), so that an agent takes an order back instead of repeating it. The newest records
   *  only (OWN_LOOK), read off the loop; `more` = that look was full, so there may be others behind it. A log that cannot be read says nothing. */
  const OWN_LOOK = 100;
  async function ownUnread(gid, by) {
    const none = { n: 0, more: false };
    let records;
    try { records = (await readFoldedAsync(gid, { limit: OWN_LOOK })).records; } catch { return none; }
    const g = getGroup(gid);
    if (!g || g.archivedAt || !G.memberOf(g, by)) return none;
    return inPass(() => { const waits = waitsUnread(g, records); return { n: records.filter((r) => G.spokenBy(r) === by && waits(r)).length, more: records.length >= OWN_LOOK }; });
  }
  /** B-0ec4 unit 2: WAS A MESSAGE TAKEN BACK FROM EVERYBODY, FOR CERTAIN? The identical-text floor asks this of the last message a sender sent
   *  somewhere: it stands for what was sent and still stands, or may have been read (`maybe`: the same order would reach that receiver twice).
   *  Read from the marks as they are now, so a copy its queue gave back later, and one taken back in an earlier ask, count like the others.
   *  `rec` = {vendorId, at, author}, as the post answered it */
  function takenBackWhole(gid, rec) {
    const g = getGroup(gid), rows = g && rec ? inPass(() => G.deliveryOf(g, rec, { liveness: livenessNow })) : [];
    return rows.length > 0 && rows.every((d) => d.state === 'taken-back' && !d.maybe);
  }
  /** the take-back's one step inside the groups door: every verdict, the marks, the wakes parked for them; the frames to ask back go out after it */
  function judgeTake(g, { by, want, records, last }) {
    if (!g || g.archivedAt) return { refusal: { ok: false, code: 'archived', error: 'that group is archived — nothing in it is delivered any more' } };
    if (!G.memberOf(g, by)) return { refusal: { ok: false, code: 'not-member', error: 'only a member can take its own message back' } };
    const seenTo = records.length ? Number(records[records.length - 1].at) : 0;
    if (Number(g.lastAt) > seenTo && !last) return { again: true };
    const at = now();
    const own = records.filter((r) => G.spokenBy(r) === by);
    // unnamed: older than every member's marker and every held frame is read by all, and not looked at
    const floors = g.members.filter((m) => m.member !== by).map((m) => Math.min(memberSince(m), ...(Array.isArray(m.queued) ? m.queued : []).map((q) => (q && Number.isFinite(q.from) ? q.from : -Infinity))));
    const floor = floors.length ? Math.min(...floors) : Infinity;
    const named = (id) => { const rec = own.find((r) => r.vendorId === id) || own.find((r) => String(r.at) === id) || null; return { id: rec ? rec.vendorId : id, rec }; };
    const rowsOf = (rec, log = []) => G.deliveryOf(g, rec, { log, liveness: livenessNow });
    // …and of the rest exactly what the send's count counts (waitsUnread): the newest TAKE_IDS_MAX of them go, `older` = how many wait behind
    const waits = waitsUnread(g, records), open = want ? [] : own.filter((r) => Number(r.at) > floor && waits(r));
    const picked = want ? want.map(named).filter((p, i, xs) => xs.findIndex((x) => x.id === p.id) === i) : open.slice(-TAKE_IDS_MAX).map((rec) => ({ id: rec.vendorId, rec }));
    const older = open.length - picked.length;
    const said = (rec, of) => ({ id: rec.vendorId, at: rec.at, text: String(rec.text || ''), of });
    const wanted = new Set(picked.filter((p) => p.rec).map((p) => p.id)), stay = new Set();   // `stay`: named, yet NOT taken from that member and not read by it either — its frame goes for it, so nothing else comes out of that frame
    const frames = new Map(), marks = new Map(), messages = [];
    let room = G.TAKEN_MAX - Object.keys(g.takenBack || {}).length;
    for (const { id, rec } of picked) {
      if (!rec) { messages.push({ id, at: null, text: '', unknown: true, of: [] }); continue; }   // not in this group's newest messages, or not this sender's: one answer for both
      const known = Object.prototype.hasOwnProperty.call(g.takenBack || {}, id);
      let entered = known;
      const of = [];
      for (const d of rowsOf(rec)) {
        const row = { member: d.member, name: d.name };
        of.push(row);
        const v = verdictNow(g, rec, d);
        if (v.no) { if (v.no === 'on-its-way' || v.no === 'shares-frame') stay.add(d.member + '|' + id); Object.assign(row, { state: 'too-late', why: v.no, ...(Number.isFinite(v.at) ? { at: v.at } : {}), ...(v.maybe ? { maybe: true } : {}) }); continue; }
        if (!entered && room <= 0) { stay.add(d.member + '|' + id); Object.assign(row, { state: 'too-late', why: 'full' }); continue; }
        if (!entered) { entered = true; room--; }
        if (v.do === 'mark') { const unsure = v.maybe ? { maybe: true } : {}; Object.assign(row, { state: 'taken-back', at, ...unsure }); const l = marks.get(d.member) || []; l.push({ id, at: rec.at, ...unsure }); marks.set(d.member, l); continue; }
        const key = d.member + '|' + v.upTo;
        const f = frames.get(key) || { member: d.member, upTo: v.upTo, recs: [], rows: [] };
        f.recs.push({ id, at: rec.at, ...(v.maybe ? { maybe: true } : {}) }); f.rows.push(row); frames.set(key, f);
      }
      messages.push(said(rec, of));
    }
    const out = [];
    for (const f of frames.values()) {
      const others = f.upTo > seenTo ? null : G.frameOthers(g, f.member, f.upTo, records, new Set([...wanted].filter((id) => !stay.has(f.member + '|' + id))));
      if (others && !others.length) { out.push(f); continue; }
      for (const row of f.rows) Object.assign(row, { state: 'too-late', why: others ? 'shares-frame' : 'not-now' });
    }
    for (const [member, recs] of marks) { takeFrom(g, recs, member, { at, by }); withdrawWakes(g, member, records); }
    if (marks.size) { forgetCounts(g.id, marks.keys()); try { dispatchLedger.takenBack([...marks.values()].flat().map((r) => r.id)); } catch (e) { (log.warn || log.log || (() => {})).call(log, `[groups] the dispatch ledger could not forget a brief taken back (${(e && (e.code || e.name)) || 'an error'})`); } }
    const newest = want || messages.length ? null : own[own.length - 1];   // nothing waits: what became of the newest one is the answer
    // …worded by the log's own rows, whole (`maybe`, `why`, `stopped`; asked over the same log as the rule, so a receiver that left since is said as left), with what they do not know yet: read by the receiver's own `read`, or gone out once unconfirmed
    const became = (d) => { const v = verdictNow(g, newest, d); return v.no === 'read' && d.state !== 'handed' ? { member: d.member, name: d.name, state: 'handed', at: null } : { member: d.member, name: d.name, state: d.state, at: d.at, ...(d.why ? { why: d.why } : {}), ...(d.stopped ? { stopped: true } : {}), ...(d.maybe || v.maybe ? { maybe: true } : {}) }; };
    return { at, messages, frames: out, marked: [...marks.keys()], ...(!want && older > 0 ? { older } : {}), ...(newest ? { latest: said(newest, rowsOf(newest, records).map(became)) } : {}) };
  }

  /**
   * "CLEAR CONTENT…" — THE door for group messages (2026-09-28). The log is
   * APPEND-ONLY (invariant 1 of channel-store), so a clear WRITES, it never
   * rewrites: one REPLACEMENT record per cleared record — `{vendorId:'gx-…',
   * at: the clear's instant, author: the clearer, text:'', raw:{kind:'cleared',
   * of:<vendorId>, by}}` — appended in the groups door, then the record is named
   * in the group's `cleared` index (`{vendorId: {at, by}}`, groups.json) that
   * every page applies even when it does not reach the replacement. Log FIRST,
   * index SECOND, like appendIn. Neither moves `lastAt` (a clear is not
   * activity: no unread, no report, no re-sort); `lastText` becomes the sentence
   * when the cleared record was the newest (`lastCleared`). THE ORIGINAL LINE
   * STAYS ON DISK: a group log is never rolled or trimmed (trim runs on adapter
   * logs only), so there is no roll to compact it on — every reader shows the
   * cleared text, the bytes remain in msgs/groups/<id>.ndjson. Each vendorId is
   * found with the store's findRecord (a batch past 8 reads the log once),
   * asked `allow(record)` (the caller's PURE clearVerdict). ONE audit line
   * (kind + ids + by, never words), ONE announce carrying the cleared records.
   * @returns {ok:true, cleared:[vid], already:[vid], unknown:[vid], refused:[{id, code, why, status}], records:[cleared]} | a refusal
   *  ({ok:false, code:'not-found'} no such group; {ok:false, code:'unreadable'} its log could not be read — nothing cleared)
   */
  async function clearMessages({ group: gid, ids, by = G.OWNER, at = null, allow = null } = {}) {
    const g0 = getGroup(gid);
    if (!g0) return { ok: false, code: 'not-found', error: `no group ${String(gid).slice(0, 40)}` };
    const want = [...new Set((Array.isArray(ids) ? ids : [ids]).map(String))];
    const out = { ok: true, cleared: [], already: [], unknown: [], refused: [], records: [] };
    // look every record up OUTSIDE the door (a read), decide inside it — row B-5ab4 unit 2c (主开发 r6615): OFF THE LOOP, the store's one
    // walk for the set (only the lines naming these records parsed); a read that fails clears NOTHING and is refused by name
    // («unreadable» — the door's «failed»), never «not found» for a record that is there (the deletion law's read, r6783)
    let found;
    try { found = await originalsOfAsync(gid, want); } catch (err) { log.warn && log.warn(`[groups] a clear could not read its group's log (${gid}): ${(err && err.message) || err} — nothing was cleared`); return { ok: false, code: 'unreadable', error: `the group's log could not be read (${(err && err.code) || 'error'}) — nothing was cleared` }; }
    const stamp = Number.isFinite(at) ? at : now();
    const byWho = by === G.OWNER ? 'owner' : String(by);
    await store.groups.update(async (gr) => {
      const g = gr.groups[gid];
      if (!g) return;
      if (!g.cleared || typeof g.cleared !== 'object') g.cleared = {};
      const fresh = [];
      for (const vid of want) {
        const [rec] = G.recordsNow(g, [found.get(vid)]);   // B-3a0a: whose it is, asked by the id that one has now
        if (!rec) { out.unknown.push(vid); continue; }
        if (g.cleared[vid]) { out.already.push(vid); continue; }
        const v = allow ? allow(rec) : { ok: true };
        if (!v || !v.ok) { out.refused.push({ id: vid, code: (v && v.code) || 'not_yours', why: (v && v.why) || '', status: (v && v.status) || 403 }); continue; }
        fresh.push(rec);
      }
      if (!fresh.length) return;
      const repl = fresh.map((r) => makeRecord({
        adapterId: A, convId: gid, vendorId: `gx-${stamp.toString(36)}-${(++seq).toString(36)}`, at: stamp,
        author: { id: by, name: by === G.OWNER ? 'User' : displayName(g, by), isSelf: by === G.OWNER, isBot: false },
        text: '', raw: { kind: RC.REPLACEMENT_KIND, of: r.vendorId, by: byWho },
      }));
      try { await store.appendRecords(A, gid, repl); } catch (e) { tails.forget(gid); throw e; }   // the log FIRST…
      for (const r of fresh) g.cleared[r.vendorId] = { at: stamp, by: byWho };   // …the index SECOND, and the kept log in the same step
      for (const r of repl) tails.tell(gid, r);
      for (const m of g.members) forgetStrip(gid, m.member);   // what a strip showed of this group holds the words still, and goes on being shown while its log is read
      if (fresh.some((r) => Number(r.at) === Number(g.lastAt))) { g.lastText = RC.CLEARED_TEXT; g.lastCleared = true; g.lastRaw = null; }
      for (const r of fresh) { out.cleared.push(r.vendorId); out.records.push(RC.clearedRecord(r, { kind: 'group-message', by: byWho, at: stamp })); }
    });
    if (out.cleared.length) {
      const told = store.audit({ kind: 'clear', groupId: gid, recordIds: out.cleared, by: byWho, at: stamp });   // B-574d (主开发 r15483): its place in the file is now; the words leave every held copy first, the clearer hears of it once the line is written
      // the delivery ladder's stash (data/msg-stash.json): a wake a codex member's wrapper could not queue
      // is handed back to the ladder WHOLE (the report text, a line per record) and drained into that
      // member's next turn — every line of a held report that repeats a cleared record's words goes
      // (verify r3; the engine itself never stashes a wake, the wrapper's hand-back does)
      try { if (deliver && typeof deliver.redactStash === 'function') deliver.redactStash((e) => redactHeldReport(e, gid, out.cleared.map((vid) => found.get(vid)))); } catch (err) { log.warn && log.warn('[groups] ladder stash rewrite failed:', err && err.message); }
      announce([gid], null, out.records.map((record) => ({ groupId: gid, vendorId: record.vendorId, record })));
      try { noteClearedNeedles(gid, out.cleared.map((vid) => found.get(vid)).filter(Boolean)); } catch { heldNeedles.delete(gid); }   // B-b291: the set grows without a read
      // the .197 integration: a member's chat card of a cleared message re-words (its ring copy lost the words too)
      try { onCleared(gid, out.cleared.map((vid) => found.get(vid)).filter(Boolean).map((r) => `${gid}:${Number(r.at)}`)); } catch (err) { log.warn && log.warn('[groups] the group cards were not re-worded:', err && err.message); }
      await told;
    }
    return out;
  }
  /** THE JUDGE's OWN LOOKUP (the ladder's judge and the search's synchronous set — callers that cannot await): the ORIGINAL records
   *  `vids` name in group `gid` (the replacement records are never an original). Row B-5ab4 unit 2c (主开发 r6615): the store's
   *  walk for the set BOUNDED to the newest 64 MiB of the log — never the whole log on the loop (the release read it whole past 8
   *  ids). → {map: Map(vendorId → record | null), whole} — `whole` false when the bound stopped the walk or the read failed (some
   *  original may stand unread: the set is PARTIAL, C1). Shared by the judge below (verify r4) — the ONLY readers that may see an
   *  original after its clear, and neither serves it: the clear returns cleared copies, the judge only matches. */
  function originalsOf(gid, vids) {
    const want = [...new Set((Array.isArray(vids) ? vids : [vids]).map(String))];
    if (typeof store.findRecordsBounded === 'function') {
      const r = store.findRecordsBounded(A, gid, want);
      const ok = !!(r && r.records instanceof Map) && !r.failed;
      return { map: new Map(want.map((v) => { const x = ok ? r.records.get(v) : null; return [v, x && !RC.isReplacement(x) ? x : null]; })), whole: ok && !r.past };
    }
    return { map: new Map(want.map((v) => { const x = store.findRecord(A, gid, v); return [v, x && !RC.isReplacement(x) ? x : null]; })), whole: false };   // a store with no walk: each found by id, never said whole
  }
  /** originalsOf's ASYNC twin (B-b291, the reader's F4): the clear's lookup and the search index's set at a boot, OFF THE LOOP —
   *  row B-5ab4 unit 2c (主开发 r6615): the store's ONE WALK for the set (windows from the end, only a line naming a wanted id parsed
   *  and its OWN id compared — C3), ended when every id is found or at the log's first byte: always WHOLE (an id it did not find is
   *  not in the log). Never every record in memory (the release read the log whole, limit 1e7). A read that fails THROWS. */
  async function originalsOfAsync(gid, vids) {
    const want = [...new Set((Array.isArray(vids) ? vids : [vids]).map(String))];
    const m = typeof store.findRecordsAsync === 'function' ? await store.findRecordsAsync(A, gid, want) : new Map(want.map((v) => [v, store.findRecord(A, gid, v)]));
    return new Map(want.map((v) => { const x = m.get(v); return [v, x && !RC.isReplacement(x) ? x : null]; }));
  }
  /**
   * "CLEAR CONTENT…" — THE LADDER'S JUDGE (lane-redact verify r4, 2026-09-28, reproduced): the delivery ladder asks this
   * of EVERY entry it stashes (`deliver.registerStashJudge` below). The door's own rewrite takes the held reports queued
   * at the clear — but a wake report a codex member's wrapper hands BACK later (a queued wake dropped by Stop / removed
   * from the queue: an unbounded window, past a restart too) re-enters the queue WHOLE with the record's pre-clear words.
   * A report names its group `(<gid>)`; every group it names whose `cleared` index is not empty lends its originals
   * (read from the log — the bytes stay, the index says which are cleared; cached per group by the index's size) and
   * `redactHeldReport` replaces each line that repeats a cleared record's witness. Store-backed, never a memory of past
   * clears. null = nothing of a cleared record.
   */
  // gid → {n: the index's size when read, recs: the witnesses only ({text: first 40 code points}, of every form a copy writes),
  // keys: the cleared records' card keys, wholes: digests of each whole form ({h, n}) — never the records' words (B-b291)
  const heldNeedles = new Map();
  const PARTIAL_RETRY_MS = 10 * 60 * 1000;   // a set a log read could not complete is read again after this
  const foldWs = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const wholeDigest = (f) => crypto.createHash('sha256').update(f).digest('base64').slice(0, 22);
  /** B-b291 (+ the reader's F3): the forms a cleared record's words take in a copy — its own bytes, a report line's
   *  (G.reportWords: folded, cut, belted — a control character is a space there, a format character gone) and a card's
   *  (GC.normalizeCard: control characters out, TEXT_MAX) — each folded; their witnesses and whole digests. */
  function clearedForms(gid, r) {
    const raw = String((r && r.text) || '');
    const card = GC.normalizeCard({ group: { id: gid, at: Number(r && r.at) || 1 }, text: raw });
    const forms = [...new Set([raw, G.reportWords(raw), card ? card.text : ''].map(foldWs).filter(Boolean))];
    return { w: [...new Set(forms.map((f) => RC.clearWitness(f)))], h: forms.map((f) => ({ h: wholeDigest(f), n: f.length })) };
  }
  function needlesOf(gid, recs, n, partial) {
    const forms = recs.map((r) => clearedForms(gid, r));
    return { n, partial, at: now(), recs: [...new Set(forms.flatMap((f) => f.w))].map((text) => ({ text })), keys: recs.map((r) => `${gid}:${Number(r.at)}`), wholes: forms.flatMap((f) => f.h) };
  }
  const clearedVids = (g) => (g && g.cleared && typeof g.cleared === 'object' ? Object.keys(g.cleared).slice(0, REPLACEMENT_READ_MAX) : []);
  const needlesFresh = (c, vids) => !!c && c.n === vids.length && !(c.partial && now() - c.at > PARTIAL_RETRY_MS);
  /** A group's cleared witnesses (+ the cards' keys `<group>:<record instant>` + the whole digests), read from the log once
   *  per size of its index (a set missing a record — a read that failed — is read again after PARTIAL_RETRY_MS). */
  function clearedNeedles(gid, vids) {
    let c = heldNeedles.get(gid);
    if (!needlesFresh(c, vids)) {
      const { map, whole } = originalsOf(gid, vids);
      c = needlesOf(gid, [...map.values()].filter(Boolean), vids.length, !whole);
      heldNeedles.set(gid, c);
    }
    if (c.partial) refillNeedles(gid, vids);   // row B-5ab4 unit 2c (C2): the whole set read off the loop — one a group
    return c;
  }
  /** B-0ec4 unit 2 (主开发 r15536 (b)): …AS IT IS AT HAND, for a delivery that is PARKED: it is asked at a timer, at a prompt and at the park's
   *  door, and none of these walks a log on the loop. Not there, or not whole ⇒ «partial», and the set is read off the loop for the next ask */
  function needlesAtHand(gid, vids) {
    const c = heldNeedles.get(gid);
    if (c && c.n === vids.length && !c.partial) return c;
    refillNeedles(gid, vids);
    return { partial: true };
  }
  /** row B-5ab4 unit 2c (主开发 r6615 C2): ONE REFILL IN FLIGHT A GROUP — the set a bounded read left partial, read WHOLE off the loop
   *  (originalsOfAsync); it lands only if no clear moved the group's set meanwhile. A refill that FAILS is said once (its own line)
   *  and asked again at the NEXT judge that finds the set partial — never in a loop, never by a timer. */
  const needleRefills = new Map();   // gid → the refill in flight
  const refillSaid = new Set();   // 2c's cure (r6878): the groups whose failing refill was said — said once until one lands
  function refillNeedles(gid, vids) {
    if (needleRefills.has(gid)) return;
    const want = vids.slice();
    let again = false;   // the chain's last commit (主开发 r7024): a clear that landed DURING this walk moved the set — read once more after it
    const run = (async () => {
      try {
        const m = await originalsOfAsync(gid, want);
        if (clearedVids(all()[gid]).length !== want.length) { again = true; return; }   // a clear landed meanwhile: this set is stale — ONE more refill after this one (below)
        heldNeedles.set(gid, needlesOf(gid, [...m.values()].filter(Boolean), want.length, false));
        refillSaid.delete(gid);
        // row B-5ab4 unit 2c's cure (主开发 r6878): the refill LANDED — the search index is handed the WHOLE set now (the clears'
        // notice road: its rows of that group judged again, its «may be partial» word lifted); no card is re-worded (no keys)
        try { onCleared(gid, []); } catch (e) { log.warn && log.warn(`[groups] the search index was not handed the whole cleared set (${gid}): ${(e && e.message) || e}`); }
      } catch (err) {
        // r7092 (a): a walk that THREW while a clear landed during it — the clear's own refill ask was dropped (this one was in
        // flight), so the set moved is asked for ONCE more, as on the abandon road; a walk that keeps failing with no clear asks none
        try { if (clearedVids(all()[gid]).length !== want.length) again = true; } catch { again = false; }
        if (!refillSaid.has(gid)) { refillSaid.add(gid); log.warn && log.warn(`[groups] a cleared group's set could not be read off the loop (${gid}): ${(err && err.message) || err} — its held wakes stay held; read again at the next judge`); }   // said ONCE until one lands (r6878)
      } finally {
        needleRefills.delete(gid);
        // r7024: the clear that moved the set asked for no refill (this one was in flight) — so ONE more starts now, for the set as it
        // stands, while the cache is not whole; still one refill a group at a time, no timer. Only a clear landing during a walk asks
        // for the next one, so when clears stop the last refill lands and hands the WHOLE set to the search index (its notice)
        if (again) { const v = clearedVids(all()[gid]); const c = heldNeedles.get(gid); if (v.length && (!c || c.partial || c.n !== v.length)) refillNeedles(gid, v); }
      }
    })();
    needleRefills.set(gid, run);
  }
  /** THE CLEAR'S OWN RECORDS grow the set without a read (the reader's F4: a group past 8 clears read its whole log at
   *  every later clear); a set that was not whole before is dropped (the next ask reads it). */
  function noteClearedNeedles(gid, recs) {
    const vids = clearedVids(all()[gid]);
    const c = heldNeedles.get(gid) || (vids.length === recs.length ? { n: 0, partial: false, recs: [], keys: [], wholes: [] } : null);
    if (!c || c.partial || c.n + recs.length !== vids.length) { heldNeedles.delete(gid); return; }
    const add = needlesOf(gid, recs, vids.length, false);
    heldNeedles.set(gid, { ...add, recs: [...new Map([...c.recs, ...add.recs].map((x) => [x.text, x])).values()], keys: [...c.keys, ...add.keys], wholes: [...c.wholes, ...add.wholes] });
  }
  function judgeHeldEntry(e, { parked = false } = {}) {
    if (e && typeof e.text !== 'string' && typeof e.cardText === 'string') return judgeHeldCard(e);   // B-0ec4 unit 2
    if (!e || typeof e.text !== 'string' || !e.text.includes('(')) return null;
    if (groupsPaused()) return { keep: true };   // B-f276 A3 (M4): which lines were cleared cannot be read now — kept until it can (the deliverer judges it again at every read)
    let out = null;
    for (const [gid, g] of Object.entries(all())) {
      const vids = clearedVids(g);
      if (!vids.length || !e.text.includes(`(${gid})`)) continue;
      const c = parked ? needlesAtHand(gid, vids) : clearedNeedles(gid, vids);
      // row B-5ab4 unit 2c (主开发 r6615 C1): A CLEARED RECORD's WORDS NEVER REACH AN AGENT WHILE THE SET IS PARTIAL — the entry is
      // KEPT (the deliverer judges it again at every read) until the refill makes the set whole; the release redacted only what
      // it had found and delivered the rest. (The STASH keeps it. A parked text is passed over for one round, conversation-deliver `keptUntil`: its next ask finds the set)
      if (c.partial) return { keep: true };
      const r = redactHeldReport({ ...e, ...(out || {}) }, gid, c.recs);
      if (r) out = { ...(out || {}), ...r };
    }
    return out;
  }
  /** B-0ec4 unit 2 — …AND OF A CARD THAT IS PARKED ALONE (a wake owed to a stopped member, `cardHolds` below), where the clear's own rewrite could
   *  not reach it: it stood in a file that was not read then, or it is parked now with words composed before the clear. Only a clear made
   *  since the oldest message it is for can have left words on it (an older one was the sentence already when the card was written). A set
   *  that is not at hand takes the card: the message is in the log, and no wake waits for a card */
  function judgeHeldCard(e) {
    const of = new Map();
    for (const m of cardFacts(e)) of.set(m.gid, Math.min(of.has(m.gid) ? of.get(m.gid) : Infinity, Number(m.at) || 0));
    if (of.size && groupsPaused()) return { cardText: null };
    for (const [gid, since] of of) {
      const g = all()[gid], vids = clearedVids(g);
      if (!vids.some((v) => !(Number(g.cleared[v] && g.cleared[v].at) < since))) continue;
      const c = needlesAtHand(gid, vids);
      if (c.partial || cardHolds(e, gid, [...c.recs, ...c.keys.map((k) => ({ at: Number(k.slice(gid.length + 1)) }))])) return { cardText: null };
    }
    return null;
  }
  if (deliver && typeof deliver.registerStashJudge === 'function') deliver.registerStashJudge(judgeHeldEntry);
  /** A held report (one stash entry) that names group `gid`: every LINE that carries a cleared record's
   *  words (the report writes each record's text whitespace-collapsed, possibly cut — the first 40 code
   *  points of the collapsed text are the witness) becomes the sentence; null when nothing matched. */
  function redactHeldReport(e, gid, recs) {
    if (e && typeof e.cardText === 'string' && typeof e.text !== 'string') return cardHolds(e, gid, recs) ? { cardText: null } : null;
    if (!e || typeof e.text !== 'string' || !e.text.includes(`(${gid})`)) return null;
    const text = RC.redactWitnessLines(e.text, recs.map((r) => RC.clearWitness(r && r.text)));
    return text === null ? null : { text };
  }
  /** B-0ec4 — A WAKE OWED TO A STOPPED MEMBER HOLDS NO REPORT, ONLY A CARD (so does a delivery that rides it): the words of the message that asked
   *  for it, or of the several its report carried. Its deliveries name the group; the card holds a cleared record's words when it was made
   *  for that record or repeats its first words (a word or two: as a word of its own). In doubt it goes: the message itself is in the log */
  const cardFacts = (e) => [e.meta, ...(Array.isArray(e.metas) ? e.metas : [])].filter((m) => m && m.gid);
  function cardHolds(e, gid, recs) {
    const metas = cardFacts(e).filter((m) => m.gid === gid), card = ` ${e.cardText.replace(/\s+/g, ' ').trim()} `;
    return metas.length > 0 && recs.some((r) => { const w = RC.clearWitness(r && r.text); return !!r && (metas.some((m) => Number(m.at) === Number(r.at)) || (!!w && card.includes(w.length >= 4 ? w : ` ${w} `))); });
  }
  /** B-b291: WHAT THE SEARCH INDEX MAY NOT HOLD — per group whose cleared index is not empty (`gid`: that group only):
   *  the cleared records' card keys and their witnesses (the ladder judge's, cached with it). Words leave this engine
   *  only as witnesses, never as records; the index keeps them in memory, never on its disk. */
  const copyOf = (c) => ({ keys: c.keys.slice(), witnesses: c.recs.map((r) => r.text), wholes: c.wholes.map((x) => ({ ...x })), ...(c.partial ? { partial: true } : {}) });   // 2c's cure (主开发 r6878): a partial set is never handed over as whole
  function clearedCopies(gid = null, { cachedOnly = false } = {}) {
    const out = {};
    for (const [id, g] of Object.entries(all())) {
      if (gid && id !== gid) continue;
      const vids = clearedVids(g);
      if (!vids.length) continue;
      const c = cachedOnly ? (needlesFresh(heldNeedles.get(id), vids) ? heldNeedles.get(id) : null) : clearedNeedles(id, vids);
      if (c) out[id] = copyOf(c);
    }
    return out;
  }
  /** The whole set with no synchronous log read — what a starting search worker is handed (one group at a time) →
   *  {groups, partial}: a group whose log could not be read is named in `partial` and never cached (asked again). */
  async function clearedCopiesAsync() {
    const out = {}, partial = [];
    for (const [id, g] of Object.entries(all())) {
      const vids = clearedVids(g);
      if (!vids.length) continue;
      let c = heldNeedles.get(id);
      // row B-5ab4 unit 2c's cure (主开发 r6878): a cached PARTIAL set (the bounded twin's, on a healthy long log) is never what a
      // starting worker is handed as whole — the refill in flight is awaited, else the walk reads it; a failure names the group partial
      if (c && c.partial && needleRefills.has(id)) { try { await needleRefills.get(id); } catch { } c = heldNeedles.get(id); }
      if (!needlesFresh(c, vids) || c.partial) {
        let recs;
        try { recs = [...(await originalsOfAsync(id, vids)).values()].filter(Boolean); } catch (e) { log.warn && log.warn(`[groups] a cleared group's log was not read (${id}): ${e && e.message}`); partial.push(id); continue; } // never cached: the ladder's judge and the next ask read it again
        c = needlesOf(id, recs, vids.length, false); heldNeedles.set(id, c);   // row B-5ab4 unit 2c: the walk reads to the first byte — whole
      }
      out[id] = copyOf(c);
    }
    return { groups: out, partial };
  }

  /** The OWNER opened / touched a group's window (g3): its read mark moves to
   *  the newest record. Broadcasts ONLY when the mark moved (an unchanged value
   *  is not a dirty signal — the channels markRead lesson, r2). `chat` (row
   *  B-5418): seen in the member's own chat, where its answer stands and its
   *  reports do not: they are new still. */
  async function markRead({ group: ref, chat = false } = {}) {
    const rg = resolveGroup(ref, G.OWNER, { archived: true });
    if (!rg.ok) return rg;
    let moved = false;
    await store.groups.update((gr) => {
      const g = gr.groups[rg.group.id];
      if (!g) return;
      const before = (gr.ownerRead && Number(gr.ownerRead[g.id])) || 0;
      if (chat) { if (!answerNew(g, before)) return store.groups.unchanged; g.said = { ...g.said, seen: true }; moved = true; return; }
      ownerSaw(gr, g);
      moved = Number(gr.ownerRead[g.id]) !== before;
    });
    if (moved) announce([rg.group.id]);
    return { ok: true, moved };
  }

  /** The LIVE agent sessions the owner may pick for a group (g3's New group /
   *  Invite dialogs): conversation id, name and the Task Groups the session
   *  belongs to — the SAME roster reach is judged over (the owner reaches
   *  every live session). Structure only; the client words it. */
  function liveRoster() {
    return live().map((s) => ({ cid: s.cid, name: s.name ? G.cleanName(s.name) || null : null, groups: GM.livingOf(s.groups), ...(isHeld(s.cid) ? { held: true } : {}) }));
  }

  /** The groups a conversation belongs to, each with its unread count. */
  function listFor(cid) { return inPass(() => listForNow(cid)); }
  function listForNow(cid) {
    const out = [];
    for (const g of Object.values(all())) {
      const m = G.memberOf(g, cid);
      if (!m || g.alone) continue;
      const unread = G.lostTo(g, cid) ? 0 : unreadFor(g, cid, memberSince(m));
      out.push({ ...view(g), unread, notify: m.notify });
    }
    return out.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
  }

  /**
   * The next-turn REPORTS for one conversation, under ONE byte budget (the
   * caller hands what is left of the 9600 B inline cap). Newest group first;
   * a group that does not fit waits for the next turn (its marker unmoved) and
   * is NAMED on a trailing line. Muted memberships yield nothing.
   * THE WHOLE SECTION is under `budget` — head, every report, and the trailer
   * (at most WAITING_NAMED groups named, the rest counted): a report that
   * would push the section over is taken back out (its marker unmoved) until
   * it fits (2026-09-23 verifier: 60 long-named groups made a 4096 B section
   * 18 579 B, capInline trimmed it after the markers had moved).
   * @returns {{text, marks:[{groupId, upTo, cards?}], cards}} — commit the
   *   marks with `commitReports` once the text is actually handed out (it
   *   draws each mark's cards, then stamps it). `{preview:true}` commits
   *   nothing: `marks` is empty and `pending` lists every waiting message
   *   (its text is composed only for a caller that names a `budget`).
   */
  function reportsForTurn(cid, { budget = null, preview = false, aside = false, fresh = false, news = false } = {}) {
    if (groupsPaused()) return { text: '', marks: [], cards: [] };   // B-f276 A3 (r566 #6): nothing while paused — the reports wait, no marker moves; the first turn after the lift carries them once
    if (preview) return previewFor(cid, budget, fresh);
    const out = composeReports(cid, budget === null ? TURN_BUDGET : budget, aside, news);
    for (const mk of out.marks) if (mk.words) mk.from = noteOnItsWay(mk.groupId, cid, mk.upTo, now()).from;   // B-0ec4: handed to a turn from here — the marker follows its confirm
    return out;
  }
  /** B-0ec4: THE REPORT DID NOT GO (it did not fit the answer, the hand-over was refused before its frame) — its messages wait again */
  function reportsNotSent(cid, marks) { givenBack((marks || []).filter((mk) => mk && mk.words).map((mk) => turnsOnItsWay(mk.groupId, cid, mk.upTo)).filter(Boolean)); }
  const turnsEnd = (gid, cid, upTo) => { const x = turnsOnItsWay(gid, cid, upTo); if (x) noMoreOnItsWay(x); };
  /** THE CARDS a shown report carries (lane group-report-card): one per group MESSAGE the member was shown, oldest
   *  first — the sender, the words it was shown (whole, or cut as its line was), the group — and the count of the
   *  older records the report did not show on the oldest card ("… and N more"; the agent's own pointer counts the
   *  same). A system record (an invite, a rename) rides the report and renders no card. */
  function cardsOf(g, rep, via = 'report') {
    const shown = (rep && Array.isArray(rep.lines) ? rep.lines : []).filter((x) => x && x.rec && ((x.rec.raw && x.rec.raw.kind) || 'message') === 'message' && String(x.body || '').trim());
    const cards = shown.map((x) => {
      const a = x.rec.author || {};
      const self = a.id === G.OWNER;
      const from = self ? null : (a.name || a.id || null);
      return { fromName: from, text: String(x.body), group: { id: g.id, name: g.name, at: x.rec.at, from, self, via, cut: !!x.cut, more: 0 } };
    });
    if (cards.length && Number(rep.clipped) > 0) cards[0].group.more = Number(rep.clipped);
    return cards;
  }
  /** PREVIEW (the strip above the composer): `pending` = every group message waiting for this member's next turn (not only the ones that would fit), committing NOTHING (no marks are
   *  handed out — a preview is never committable). A caller that names a `budget` gets the text a turn would get under it as well; the strip draws none and names none. Memoised a
   *  GROUP (`parts`) against the facts it reads — its `lastAt` (the log is append-only: a new record moves it), the member's marker, its notify mode, the awaited rows, what was
   *  cleared — so a post reads the one group it is in, and the session list's broadcast none twice. A group whose log memory does not hold is not counted yet: what was known to wait
   *  there goes on being shown, its log is read off the loop and the strip is told (shownLog). A log that did not read is asked again when its group changes, never on
   *  the strip's tick (a mount may hold the loop before it fails); `unread` names its group, and who asks `fresh` (B-0ec4: a hand-over that
   *  must know whether anything waits) has it read now. */
  const previewMemo = new Map();   // cid → {sig, value, open, parts: gid → {sig, rows, open?, unread?}}; `open`: not counted yet or not read, so the next look asks (shownLog says at no cost that a log failed)
  const partSig = (g, m, cid) => `${g.id}:${Number(g.lastAt) || 0}:${memberSince(m)}:${m.notify}:${m.notify === 'mention' ? reachSig(g, cid) : ''}:${g.cleared ? Object.keys(g.cleared).length : 0}`;   // the awaited rows too (r8, U1): an awaited reply's stamp moves no lastAt; nor does a clear
  function pendingSig(cid) {
    const parts = [];
    for (const g of Object.values(all())) { const m = G.memberOf(g, cid); if (m) parts.push(partSig(g, m, cid)); }
    return parts.join('|');
  }
  /** the messages of one group's log that wait for `cid` */
  function pendingOf(g, cid, since, records) {
    const reach = reachFor(g, cid), out = [];   // the strip waits for what the report hands, an awaited reply included (r7, P25)
    for (const r of records) {
      if (!r || !(Number(r.at) > since) || (r.author && r.author.id === cid) || ((r.raw && r.raw.kind) || 'message') !== 'message' || !reach(r)) continue;   // B-a354: a `mention` member waits only for what @mentions it
      const self = !!(r.author && r.author.id === G.OWNER);
      out.push({ groupId: g.id, groupName: g.name, at: r.at, from: self ? null : ((r.author && (r.author.name || r.author.id)) || null), self, text: String(r.text == null ? '' : r.text).slice(0, PENDING_TEXT_MAX) });
    }
    return out;
  }
  function pendingParts(cid, had, fresh) {
    const parts = new Map();
    for (const g of Object.values(all())) {
      const m = G.memberOf(g, cid);
      if (!m || m.notify === 'mute' || g.closed) continue;   // lane pair-group-fate: a CLOSED pair's entries are nobody's to wait for
      const since = memberSince(m);
      if (!((Number(g.lastAt) || 0) > since)) continue;
      const sig = partSig(g, m, cid), old = had && had.get(g.id);
      if (old && old.sig === sig && !old.open) { parts.set(g.id, old); continue; }
      let log = null, unread = false;
      try { log = fresh ? readLog(g.id) : shownLog(g); } catch (e) { sayUnreadable(g.id, e); unread = true; }   // r7157: the strip lists nothing it could not read (the window says why)
      parts.set(g.id, log ? { sig, rows: pendingOf(g, cid, since, log) } : { sig, open: true, unread, rows: unread || !old ? [] : old.rows.filter((r) => Number(r.at) > since) });
    }
    return parts;
  }
  function previewFor(cid, budget, fresh = false) {
    const sig = pendingSig(cid) + '#' + (Number(budget) || 0);
    const hit = previewMemo.get(cid);
    if (hit && hit.sig === sig && !hit.open) return hit.value;
    const r = budget === null ? { text: '', cards: [] } : composeReports(cid, budget);
    const parts = pendingParts(cid, hit && hit.parts, fresh), all2 = [...parts.values()], unread = [...parts].filter(([, p]) => p.unread).map(([gid]) => gid);
    const value = { text: r.text, marks: [], cards: r.cards, pending: all2.flatMap((p) => p.rows).sort((a, b) => a.at - b.at), ...(unread.length ? { unread } : {}), preview: true };   // `unread`: the groups whose log could not be read — how many wait is not known
    previewMemo.delete(cid);
    previewMemo.set(cid, { sig, value, parts, open: all2.some((p) => p.open) });
    if (previewMemo.size > 1000) previewMemo.delete(previewMemo.keys().next().value);
    return value;
  }
  function composeReports(cid, budget, aside = false, news = false, own = news ? null : aside ? 'begins' : true) {   // `news`: only where messages wait: that the person had last words alone is no reason for a frame of its own (row B-5418) · `own`: whose that turn is. It is asked but for one that the person begins: the hub's own continue may go on with the person's
    const cands = [];
    for (const g of Object.values(all())) {
      const m = G.memberOf(g, cid);
      if (!m || m.notify === 'mute' || G.lostTo(g, cid)) continue;   // a direct group that closed as it ended: their sender was told that these were not delivered, and may have written them again
      if (flights.has(g.id + '|' + cid)) continue;   // its wake's frame carries them (lane stash-any-turn)
      if (G.wasOf(m).some(([id]) => flights.has(g.id + '|' + id))) continue;   // …one that went out under the id it had (B-3a0a)
      const since = Number.isFinite(m.reportedUpTo) ? m.reportedUpTo : m.joinedAt - 1;
      if (!((g.lastAt || 0) > since)) continue;
      cands.push(g);
    }
    // row B-5418: the person had only the last words of a turn there: said once, in a turn that the person did not begin and that does not carry a new line of the person's from there
    const once = aside ? ROOM_OWED.rowsOf(all(), cid, now()).filter((r) => r.m.wordsOnly && !ROOM_OWED.askedOf(r.m).some((x) => !x.aside)) : [], onceLine = ROOM_OWED.tellWordsOnly(forAgent(once)), onceMarks = once.map((r) => ({ groupId: r.id, told: r.m.wordsOnly }));
    if (!cands.length) return onceLine && !news && Buffer.byteLength(onceLine, 'utf-8') <= (Number(budget) || 0) ? { text: onceLine, marks: onceMarks, cards: [] } : { text: '', marks: [], cards: [] };
    cands.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    const cap = Math.min(TURN_BUDGET, Number(budget) || 0);
    const head = '### Group messages since your last turn (vibespace-msg — nobody was woken for these; reply only if it helps)' + (aside ? '\n' + ASIDE_LINE : '');
    // the trailer's reserve is MEASURED (r2): the widest line it can be —
    // the three longest clipped names, every candidate counted — never a guess
    const widest = cands.slice().sort((a, b) => Buffer.byteLength(clipName(inertFrames(b.name)), 'utf-8') - Buffer.byteLength(clipName(inertFrames(a.name)), 'utf-8'));
    const trailerReserve = cands.length > 1 ? Buffer.byteLength(waitingLine(widest), 'utf-8') + 2 : 0;   // a lone group can never need the trailer
    // …and what is told beside the lines themselves: at its widest, where the reports keep room for themselves
    const wide = [(tellIn(cid, Object.fromEntries(cands.map((g) => [g.id, Infinity])), own) || {}).words, onceLine].filter(Boolean).join('\n\n'), beside = wide && cap - Buffer.byteLength(wide, 'utf-8') >= 3 * MIN_REPORT_ROOM;
    let room = cap - Buffer.byteLength(head, 'utf-8') - trailerReserve - (beside ? Buffer.byteLength(wide, 'utf-8') + 2 : 0);
    const entries = [], quiet = [], waiting = [];
    const notRead = new Set();   // r7390 (7): the waiting groups whose log could not be read (the trailer says so)
    for (const g of cands) {
      if (room < MIN_REPORT_ROOM) { waiting.push(g); continue; }
      // r7157: a log not read is NEVER «nothing to say» — that moved the marker past messages never delivered: the group WAITS
      let lgR; try { lgR = readLog(g.id); } catch (e) { sayUnreadable(g.id, e); notRead.add(g.id); waiting.push(g); continue; }
      const rep = G.reportFor(g, lgR, cid, { budget: Math.min(G.REPORT_BUDGET, room), also: reachFor(g, cid) });
      if (!rep) { quiet.push({ groupId: g.id, upTo: g.lastAt }); continue; }   // only its own messages since — nothing to say, move the marker
      if (rep.fits === false) { waiting.push(g); continue; }
      entries.push({ g, text: rep.text, mark: { groupId: g.id, upTo: rep.upTo, words: true, cards: cardsOf(g, rep) } });   // words (B-0ec4): this mark's report hands messages out (a quiet one only moves the marker)
      room -= Buffer.byteLength(rep.text, 'utf-8') + 2;
    }
    let told = null;
    const compose = () => {
      told = beside && entries.length ? tellIn(cid, Object.fromEntries(entries.map((e) => [e.g.id, e.mark.upTo])), own) : null;
      if (!entries.length && !waiting.length) return beside && !news ? onceLine : '';
      const parts = [head, ...entries.map((e) => e.text)];
      if (waiting.length) parts.push(waitingLine(waiting, WAITING_NAMED, notRead));
      if (beside) parts.push(...[told && told.words, onceLine].filter(Boolean));
      return parts.join('\n\n');
    };
    let text = compose();
    while (entries.length && Buffer.byteLength(text, 'utf-8') > cap) {
      waiting.unshift(entries.pop().g);   // taken back: its marker stays, it is named as waiting
      text = compose();
    }
    // no report fits (r2, 2026-09-23 verifier: the fullest prompts got SILENCE
    // — the design names a group that does not fit): the head + the trailer
    // alone, fewer names if even that is too wide; no marker moves
    if (!entries.length && waiting.length) {
      text = '';
      for (let n = WAITING_NAMED; n >= 0 && !text; n--) {
        const t = [head, waitingLine(waiting, n, notRead)].join('\n\n');
        if (Buffer.byteLength(t, 'utf-8') <= cap) text = t;
      }
    }
    const cards = entries.flatMap((e) => e.mark.cards).sort((a, b) => a.group.at - b.group.at); if (told) for (const e of entries) e.mark.apart = told.apart;
    return { text, marks: [...entries.map((e) => e.mark), ...quiet, ...(beside && onceLine && text.includes(onceLine) ? onceMarks : [])], cards };
  }
  /** The trailer: at most WAITING_NAMED groups named (each name clipped), the
   *  rest counted — bounded whatever the names are. */
  function waitingLine(waiting, nameAtMost = WAITING_NAMED, notRead = null) {
    // r7390 (7): a group whose log could not be read is said AS SUCH — never «with new messages: read them» (that read answers the
    // refusal); with none, the line is the release's byte for byte. The names stay bounded: at most `nameAtMost` in all
    const unread = notRead && notRead.size ? waiting.filter((g) => notRead.has(g.id)) : [];
    const fresh = unread.length ? waiting.filter((g) => !notRead.has(g.id)) : waiting;
    const part = (list, at, count, tail) => {
      const named = list.slice(0, at).map((g) => `"${clipName(inertFrames(g.name))}" ${g.id}`);
      const more = list.length - named.length;
      return `${list.length} ${count} — ${named.length ? named.join(', ') : 'none named here'}${more > 0 ? ` +${more} more` : ''} — ${tail}`;
    };
    const parts = [];
    if (fresh.length) parts.push(part(fresh, nameAtMost, 'more group(s) with new messages', 'arrive on your next turn, or vibespace-msg read <group>'));
    if (unread.length) parts.push(part(unread, Math.max(0, nameAtMost - Math.min(nameAtMost, fresh.length)), 'group(s) whose messages could not be read just now', 'asked again on your next turn'));
    return `(${parts.join('; ')})`;
  }
  /** The report was handed out: its CARDS first (lane group-report-card — synchronously, before any await, so they
   *  land in the chat while the hook's answer is composed: under the message that carried them, oldest first,
   *  through THE ladder's card door, which keys each (group, record) once), then the markers. */
  async function commitReports(cid, marks, { handOver = null, into = false } = {}) {   // `handOver`: a person's press handed them to a running turn (src/server/stash-handover.js): each card names it (src/group-card.js, row B-74e3) · `into` (row B-5418): it went into a turn that ran
    const cards = [];
    for (const mk of marks || []) for (const c of (mk && Array.isArray(mk.cards) ? mk.cards : [])) cards.push(c);
    cards.sort((a, b) => a.group.at - b.group.at);
    if (cards.length) cid = nowOf(cards[0].group.id, cid, cards[0].group.at);   // B-3a0a: its id changed as the turn began
    if (cards.length && !(deliver && typeof deliver.emitPeerCard === 'function')) (log.warn || log.log || (() => {})).call(log, `[groups] ${cards.length} group message card(s) for ${String(cid).slice(0, 8)} not drawn — no card door wired`);
    else for (const c of cards) { try { deliver.emitPeerCard(cid, { fromName: c.fromName, text: c.text, kind: 'group', group: c.group, ...(handOver ? { handOver } : {}) }); } catch (e) { (log.warn || log.log || (() => {})).call(log, '[groups] a group message card failed:', e && e.message); } }
    const told = (marks || []).filter((mk) => mk && mk.told); if (told.length) await store.groups.update((gr) => { let n = 0; for (const mk of told) { const m = rowAt(gr.groups[mk.groupId], cid, mk.told); if (m && m.wordsOnly === mk.told) { delete m.wordsOnly; n++; } } return n ? undefined : store.groups.unchanged; });   // row B-5418
    for (const mk of (marks || []).filter((x) => !told.includes(x))) { try { await markReported(mk.groupId, cid, mk.upTo, mk.from, { into, apart: mk.apart }); } finally { turnsEnd(mk.groupId, cid, mk.upTo); } }
  }

  // warm the unread memo off the boot path (B-b17f: at 300 groups × 2 000 records the old warm-up held the loop 80–100 ms
  // per turn for 8 s at every start — four groups per turn, each log read in full once for the owner and once per member).
  // Now ONE read per group, through the store's ASYNC tail (WARM_WINDOW_BYTES windows, each parsed in its own turn), shared
  // by the owner and every member; a group is counted only if nothing landed in it during the read (its lastAt and its
  // cleared index unchanged) — else the next reader counts it, as before the warm-up reached it. A turn between groups.
  (function warm() {
    const turn = () => new Promise((r) => { const h = setImmediate(r); if (h && h.unref) h.unref(); });
    const whos = (g) => [...(G.personIn(g) ? [[G.OWNER, ownerReadOf(g.id)]] : []), ...g.members.map((m) => [m.member, memberSince(m)])];
    const clearedN = (g) => (g.cleared && typeof g.cleared === 'object' ? Object.keys(g.cleared).length : 0);
    // a group is counted from its read only if nothing landed in it during the read (its lastAt and cleared index unchanged)
    const countFrom = (id, records, lastAt, cl) => { const now2 = getGroup(id); if (!now2 || (Number(now2.lastAt) || 0) !== lastAt || clearedN(now2) !== cl) return false; for (const [who, since] of whos(now2)) unreadFor(now2, who, since, G.recordsNow(now2, records)); return true; };
    const STUCK = Symbol('stuck');
    const bounded = (rd) => new Promise((resolve, reject) => { const t = setTimeout(() => resolve(STUCK), warmReadBoundMs); if (t && t.unref) t.unref(); rd.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); }); });
    // should 1: the read past its bound — said ONCE by name; the group answers «not counted yet» until its read lands, then it is
    // counted and the list said (a read that fails at last, or a record that landed meanwhile: the next reader counts it, as before)
    const stuck = (id, rd, lastAt, cl) => {
      stuckIds.add(id);
      try { log.warn && log.warn(`[groups] the boot warm-up could not read the log of group ${id} within ${Math.round(warmReadBoundMs / 1000)} s — its unread counts say «not counted yet» until the read lands; the other groups go on`); } catch { }
      rd.then((v) => { stuckIds.delete(id); countFrom(id, v.records, lastAt, cl); }, () => { stuckIds.delete(id); })
        .then(() => { if (coldAsked.has(id) && !(coldIds && coldIds.size)) { coldAsked.delete(id); announce([id], null, null, { pending: false }); } })
        .catch((e) => { try { log.warn && log.warn(`[groups] counting group ${id} after its late warm read failed: ${(e && e.message) || e} — the next reader counts it`); } catch { } });   // its read's own S1: never an unheard rejection
    };
    try { coldIds = new Set(Object.keys(all())); } catch { coldIds = null; }   // the groups of the start (a later one is never cold)
    (async () => {
      await turn();
      let ids; if (coldIds) ids = [...coldIds]; else { try { ids = Object.keys(all()); } catch { return; } }   // no start set (the store unread at create): as before
      for (const id of ids) {
        try {
          const g = getGroup(id);
          if (!g) continue;
          const lastAt = Number(g.lastAt) || 0, cl = clearedN(g);
          if (!whos(g).some(([who, since]) => unreadOwed(g, who, since))) continue;   // every count known: nothing to read
          const rd = readFoldedAsync(id, { limit: LOG_READ, windowBytes: WARM_WINDOW_BYTES });
          const got = await bounded(rd);
          if (got === STUCK) { stuck(id, rd, lastAt, cl); continue; }   // should 1: never held by one read — it lands later
          countFrom(id, got.records, lastAt, cl);
        } catch { /* an unreadable log: the next reader counts it */ }
        finally { if (coldIds) coldIds.delete(id); }   // passed: counted, nothing owed, a record landed during the read, unreadable (the next reader counts it) or stuck (cold until it lands)
        await turn();
      }
    })().catch(() => { }).finally(() => {
      coldIds = null;
      try { if (typeof onWarmed === 'function') onWarmed(); } catch { }
      const asked = [...coldAsked].filter((id) => !stuckIds.has(id));   // a stuck group is said when its read lands
      for (const id of asked) coldAsked.delete(id);
      if (!asked.length) return;
      announce(asked, null, null, { pending: false });   // the counts a reader was answered null for, said once (no pending moved)
    });
  })();

  // B-f276 A2 (主开发 r487): THE CENSUS OF THE GROUPS ENGINE'S DOORS while a family it reads is held — every key of the API below
  // is a row (scripts/test-channel-groups.mjs is red on a key without one); THE ONE WRAPPER (src/channel-store.js pauseDoorsOf).
  const GROUP_HELD_DOORS = {
    pausedState: ['allow', 'sync', 'the pause itself: the held families by name — never a verdict on what they hold'],
    onConversationEnded: ['paused', 'async', 'a conversation ended: drops its held frames and rewrites its rows — never over a list nobody read; the end sweep runs again at the lift (r1588 (4))'],
    onConversationRevived: ['paused', 'async', 'a conversation back: rewrites its rows in groups.json'],
    conversationMoved: ['allow', 'sync', 'a conversation goes on under another id: while a family is held it moves nothing and says so with what fires at the read — the groups follow the change there, first of all'],
    standsAs: ['allow', 'sync', 'under which of its ids a conversation is a member: while held it answers none, and the door that asks is itself refused by name'],
    sweepEnded: ['paused', 'async', 'the boot / user-state sweep: ends rows of conversations it finds ended — asked again at the lift (r1588 (4))'],
    settleRooms: ['paused', 'async', 'the rooms of the teams: opens, closes and rewrites them — never over a list nobody read; asked again at the lift'],
    endedOf: ['refused', 'sync', 'refused while paused (no allow row): whether a conversation has ended (its row, and that it does not run) — while held it answers not ended, which ends nothing'],
    endedRefusal: ['refused', 'sync', 'refused while paused (no allow row): the words of an ended member — read only'],
    fateAt: ['refused', 'sync', 'what became of the message of one instant for a member — refused, so an urgent one that waits is never called heard'],
    readWaiting: ['refused', 'async', 'what waits for a conversation — refused, so the wait-watch’s reading fails and it ends nothing (never an empty answer)'],
    waitingReads: ['refused', 'sync', 'refused while paused (no allow row): the reading counters only'],
    list: ['refused', 'sync', 'the owner’s / an agent’s group list — an empty list would read as «no groups»'],
    aloneList: ['refused', 'sync', 'where the members of teams report to the person alone — an empty list would read as «nothing was said»'],
    aloneAt: ['refused', 'sync', 'whose small room it is — null would read as «it is none»'],
    roomsFor: ['refused', 'sync', 'what a team’s conversation may read back — a short list would read as «nothing was said»'],
    talksOf: ['refused', 'sync', 'the talks of a team for the person’s page — a short list would read as «nothing was said»'],
    roomPage: ['refused', 'async', 'a page of a team’s room — «no such room» over a list nobody read'],
    listFor: ['refused', 'sync', 'an agent’s groups — an empty list would read as «you are in no group»'],
    markRead: ['refused', 'async', 'a read mark: a groups.json write'],
    liveRoster: ['allow', 'sync', 'the live sessions (not a held family): the same answer held or not'],
    pacerFor: ['allow', 'sync', 'a producer’s pacer (主开发 r1143 (6)): while a family is held its wake answers WAIT inside (store-blocked, asked again in 60 s) — never a grant over floors nobody read, never a throw a producer cannot read'],
    noteRoster: ['paused', 'sync', 'a roster broadcast'],
    get: ['refused', 'sync', 'one group — an absent one would read as «no such group»'],
    resolveGroup: ['refused', 'sync', 'a group by id or name — «no such group» over a list nobody read'],
    resolveMember: ['allow', 'sync', 'a name among the live conversations (not a held family): the same answer held or not'],
    resolveTarget: ['refused', 'sync', 'the send door’s target — «no such group» over a list nobody read'],
    reach: ['allow', 'sync', 'a reach verdict from the live sessions’ Task Groups and their opened reach (the roster) — it never reads groups.json'],
    sharesGroup: ['allow', 'sync', 'two live sessions share a Task Group (the roster) — it never reads groups.json'],
    dispatchLedger: ['allow', 'const', 'the dispatch ledger’s own door object (not a function: never wrapped) — its reads come only from the dispatch road, which is refused while paused'],
    create: ['refused', 'async', 'a new group: a groups.json write'],
    invite: ['refused', 'async', 'members added: a groups.json write and wakes'],
    leave: ['refused', 'async', 'a member leaves: a groups.json write'],
    kick: ['refused', 'async', 'a member removed: a groups.json write'],
    rename: ['refused', 'async', 'a groups.json write'],
    archive: ['refused', 'async', 'a groups.json write'],
    setPerson: ['refused', 'async', 'the person joins or leaves a group of a team: a groups.json write'],
    report: ['refused', 'async', 'a line to the person in a group of a team: a log append and a groups.json write'],
    setNotify: ['refused', 'async', 'a member’s notify mode: a groups.json write'],
    post: ['refused', 'async', 'a group message: a log append, a groups.json write and wakes'],
    sendToAgent: ['refused', 'async', 'a direct message: a pair found or made, a post and a wake'],
    maskPreview: ['allow', 'sync', 'what the secret belt would hide in a text (r19842): of the groups it reads the members’ names alone, and with none of them it hides more, never less; the post behind it is refused'],
    findPair: ['refused', 'sync', 'a direct pair — none would read as «no direct group exists yet»'],
    wake: ['refused', 'async', 'a member woken for its report (B-ef83 unit 1 (i): an owed compaction’s wake at the spend gate’s lift): a delivery and a groups.json write — refused while the families are held'],
    findOrCreatePair: ['refused', 'async', 'a pair made: a groups.json write'],
    readPage: ['refused', 'async', 'a page of a group’s log, read off the loop — «no such group» over a list nobody read'],
    logsReady: ['allow', 'sync', 'the logs a turn, a hand-over or a list is about to ask, read off the loop first: nothing to wait for while held (the door that asks behind it answers for itself)'],
    clearMessages: ['refused', 'async', 'a log rewrite and a groups.json write'],
    takeBack: ['refused', 'async', 'a message its sender takes back: a groups.json write over marks nobody read'],
    ownUnread: ['refused', 'async', 'how many of a sender’s messages wait unread — a count over marks nobody read; the answer to a send then names none'],
    talkDays: ['refused', 'sync', 'which evenings of a team can be shown — none over records nobody read'],
    talkIn: ['refused', 'sync', 'how much the members of a team write to each other — «nothing» over records nobody read'],
    takenBackWhole: ['refused', 'sync', 'whether a message was taken back from everybody — «no» or «yes» over marks nobody read'],
    reportsNotSent: ['allow', 'sync', 'a composed report that did not go: the engine’s own memory, no family'],
    clearedCopies: ['refused', 'sync', 'what was cleared — «nothing» over a list nobody read would un-redact; the search worker asks again'],
    clearedCopiesAsync: ['refused', 'async', 'the same, off the loop'],
    reportStarts: ['allow', 'sync', 'a turn whose report will hand over what waits is about to start: the engine’s own memory, no family'],
    turnBegan: ['allow', 'sync', 'a turn began, what it carries is what its report holds: the engine’s own memory, no family'],
    reportsForTurn: ['allow', 'sync', 'answers NOTHING while paused (the reports wait, no marker moves): the first turn after the lift carries them once'],
    commitReports: ['refused', 'async', 'the markers after a turn carried reports: a groups.json write'],
    WAKE_BUDGET: ['allow', 'const', 'a constant — answers the same held or not'],
    TURN_BUDGET: ['allow', 'const', 'a constant — answers the same held or not'],
    MIN_REPORT_ROOM: ['allow', 'const', 'a constant — answers the same held or not'],
  };
  const doors = pauseDoorsOf({
    pausedState: () => (groupsPaused() ? { code: 'store-blocked', error: groupsPausedWords(), held: store.heldOf(GROUP_FAMILIES) } : null),
    onConversationEnded, onConversationRevived, conversationMoved, standsAs, sweepEnded, settleRooms, endedOf, endedRefusal,
    fateAt,
    readWaiting, waitingReads: () => waitReads,   // lane queued-is-not-woke laws 2 + 3, shape C: the reading (src/server/wait-watch.js)
    list, aloneList, aloneAt, listFor, markRead, liveRoster, pacerFor, noteRoster, talksOf, get: (id) => { const g = getGroup(id); return g ? view(g, null) : null; }, resolveGroup, resolveMember, resolveTarget, reach,
    sharesGroup, dispatchLedger,   // lane worker-dispatch verify r1 ④ / ②
    create: createGroup, invite, leave: (o) => remove({ ...o, kick: false }), kick: (o) => remove({ ...o, kick: true }),
    rename: renameGroup, archive: archiveGroup, setPerson, setNotify, post, report, maskPreview, sendToAgent, findPair, findOrCreatePair, wake: wakeOrPark, readPage, logsReady, roomsFor, roomPage, takeBack, ownUnread, takenBackWhole, talkIn, talkDays, clearMessages, clearedCopies, clearedCopiesAsync,
    reportsForTurn, reportsNotSent, reportStarts, turnBegan, commitReports,
    WAKE_BUDGET, TURN_BUDGET, MIN_REPORT_ROOM,
  }, GROUP_HELD_DOORS, { held: groupsPaused, error: groupsPausedError, answer: groupsPausedAnswer, say: sayPausedDoor });
  for (const k of BEHIND_MOVE) doors[k] = behindMove(doors[k]);
  if (ids) { if (groupsPaused()) followAtRead(); else followIds(); }   // row B-f2a0: what changed and was not followed before this start
  return doors;
}

module.exports = { create, WAKE_BUDGET, TURN_BUDGET, MIN_REPORT_ROOM, TEXT_MAX, ASIDE_LINE };
