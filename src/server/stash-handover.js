'use strict';
/**
 * WHAT IS WAITING FOR AN AGENT — VISIBLE, AND HANDED OVER ON REQUEST (ORCH; the owner, 2026-09-27: "能看到，只是会
 * 堆积到我下次发消息给它，这个有点 confusing，因为我在界面里完全看不到'有消息在 queue'这件事情").
 *
 * Two stores hold notices for a conversation until its next context injection: the delivery ladder's durable stash
 * (src/server/conversation-deliver.js) and the Background Work engine's own (src/jobs.js). Nothing said so. This
 * module is the one place that
 *   - SUMMARIZES both for a live session (`summaryFor(s)` → PURE src/stash-summary.js `summarize`) — the `stash`
 *     fact of the `active-sessions` payload (src/lib/sidebar.js LIVE_SESSION_FACTS, carried-only), which the chat's
 *     strip above the composer and the sidebar card's hint draw;
 *   - RE-PUBLISHES it when either store changes (`changed()` — the two stores' hooks call it; ONE debounced
 *     `broadcastActiveSessions` per burst, never one per write);
 *   - HANDS the whole stash over NOW on the user's click (`POST /api/sessions/:id/stash/hand-over`, cookie only — an
 *     agent's bearer is 403 `agent_forbidden`): the entries are READ (not taken), rendered as ONE message (the same
 *     blocks the next injection would have carried: agent-routes `renderMsgStash` + job-model `renderNotifStash`),
 *     delivered through THE ladder under spend reason `stash-handover` (the spend authorizer inside it — a refusal
 *     answers by name and leaves the stash exactly as it was), and only what was DELIVERED is drained (a notice
 *     that arrived meanwhile keeps waiting). ONE ladder call ⇒ at most ONE ledger row.
 *
 * VERIFY (channel-jump, 2026-09-27 — both reproduced on the real ladder):
 *   - ONE HAND-OVER IN FLIGHT PER CONVERSATION. Two clicks (a double click, two tabs, a click during a slow remote
 *     post) were two ladder calls: two copies delivered, two ledger rows. `inflight` holds the running hand-over per
 *     conversation; a second call answers `in_flight` by name (the id and its start) and touches nothing.
 *   - THE ENTRIES ARE CLAIMED WHILE THE LADDER RUNS. The user's own message drains the stash at its injection
 *     (agent-routes prompt-context / task-context, a full `drainStash` / `drainNotifs`); while the hand-over awaited
 *     the post, that drain took the same entries and the receipt reached the agent TWICE. Both stores now have a
 *     claim door (`claimStash` / `claimNotifs`): a full drain leaves a claimed entry in place, the claim is released
 *     in `finally` — after the by-identity drain on success, untouched on a refusal.
 *   - `billed` rides the fact (the strip's "starts a turn"): a claude session mid-turn is still CHARGED (its inbox
 *     queues the message and runs it as its own turn — the ladder's `cli-inbox` law), so "no cost" is read off the
 *     harness's lane (`notificationDelivery(caps) === 'steer'` while a turn runs), never off `turn` alone.
 *   - >2 job results spill to the read file like the injection does, so an elided middle is not lost;
 *     `held_for_next_turn` names the wrapper-predates-steering refusal (it is not "unreachable").
 *
 * VERIFY r2 (channel-jump, 2026-09-27 — the exactly-once round; each reproduced before its fix):
 *   - A RESTART MID-HAND-OVER RE-DELIVERED. The claim lived in memory; the entries stayed on disk; the SIGTERM
 *     shutdown flushed and exited while the post was on its way; the next boot's injection carried the frame the CLI
 *     had already taken. Now (a) every hand-over has an ID (`ho-…`) that its frame's text carries; (b) the claim is
 *     the entry's own `ho:<id>` stamp in BOTH stores, waited for off the loop before the post (claimLanded; since
 *     B-574d no store is flushed for it); (c) the answer after a delivery waits for the drain's landing the same way
 *     (the 500 ms / 2 s debounce after it was a second window); (d) the shutdown
 *     WAITS for a hand-over in flight (`settle()`, bounded) so a SIGTERM restart is exactly-once by construction;
 *     (e) a stamp a dead process left (SIGKILL / OOM inside the socket round-trip) is RELEASED at boot, by name in
 *     the log — a repeat is visible and traceable by its id, a loss would be silent.
 *   - THE CODEX `ok:false` RE-STASH COLLAPSED N ENTRIES INTO ONE. The wrapper echoes the frame's whole text; the
 *     consumer stashed it as ONE notice — "1 VibeSpace notice" for five, and the job results left their own store for
 *     good. `delivered` remembers each hand-over's original entries (both stores, 10 min); the consumers ask
 *     `deliver.restoreFrame(cid, text)` first — a frame naming a remembered hand-over restores the ORIGINALS.
 *   - THE FACT SAYS WHAT A HAND-OVER WOULD DO: `inFlight` (another client's click is on its way — the strip disables
 *     its button and says so), `held` (the entries a hand-over under its budget would NOT carry — the strip names
 *     them, the result and the toast name the rest), `reachable` (a harness whose lane is stash-only has no hand-over
 *     — no dead button; the strip says the notices ride the next message).
 *
 * VERIFY r3 (channel-jump, 2026-09-27 — reproduced through the real codex consumer):
 *   - A PEER'S WORDS RESTORED A HAND-OVER. `restoreHandedOver` matched the tag ANYWHERE in the echoed text, and a
 *     tag is a string anyone can write: a PEER frame whose text quoted "(hand-over ho-…)" of a hand-over this hub
 *     still remembered, handed back by the wrapper (a Stop dropped it), restored the three entries the agent had
 *     ALREADY received and stashed nothing of the peer's message — a duplicate and a lost promise, keyed on a
 *     string a peer chose. Now a frame is the hand-over's ONLY when it IS the frame: the delivered record keeps the
 *     exact text the ladder wrote (the wrappers echo it verbatim) and the restore requires equality; any other text
 *     carrying a tag is stashed as itself by the caller. An originals-less record (the cap evicted every entry
 *     mid-flight) answers 0 once, so the frame is kept as one notice instead of dropped.
 *   - THE DOOR SHUTS BEFORE THE WAIT. `settle()` waited for the hand-overs in flight at the SIGTERM instant; a press
 *     during that wait (≤ 5 s) started one nobody waited for — its stamp on disk at exit, its ledger row after the
 *     flush. `close()` refuses every later press by name (`restarting`: the server is restarting, the notices keep
 *     waiting); server.js calls it first, then settles.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const TF = require('./turn-facts.js');   // PURE: does a turn run there, or may one (not known is not at rest)
const SR = require('../store-read.js');   // r3003 (c), lane hub-loop-stalls: stash-handover.json under the store-read law…
const HOLD = require('../store-read-hold.js');   // …and its hold (lane bl-jobs's helper): a failed read held, never read as «nothing remembered»
const { CLEARED_TEXT } = require('../record-clear.js');   // "Clear content…": the sentence a cleared record's copy reads
const S = require('../stash-summary.js');
const { sentUnanswered, SAID_ALONE } = require('../delivery-wake.js');   // PURE: a frame that went and got no verdict
const { standsOf } = require('./waiting-follow.js');   // what an entry says of its time, kept by the copy a hand-over leaves (row B-8893)
const SA = require('../spend-authorizer.js');   // PURE (B-b189): which lift covers what a refused hand-over waits for
const { capsOf, notificationDelivery } = require('../backend-caps.js');
const WF = require('./wrapper-files.js');   // r10175 (4): the advert word — the HELD copy of the side file's caps (r10645 R6: heldWrapperCaps)
/** r10175 (4) / r10645 (the must): does THIS conversation's strip say «typed turns only»? A SENTENCE IS SAID ONLY ON WHAT IS KNOWN: its harness
 *  row takes a turn's context through its WRAPPER's ask (`contextAsk: 'wrapper'` — agy, acp) AND its wrapper's caps STATE that it makes no
 *  peer ask (`peerAsk: false`). A missing word says nothing: the release 2.369.439's wrappers make the peer ask and carry no word, and a
 *  wrapper from before B-ea39 writes the very same caps — the hub cannot tell them apart, so neither is told «typed only». No copy held,
 *  no sentence. PURE: the row and capsOfMeta's answer in, a boolean out. */
function typedOnlyOf(row, wc) {
  return !!row && row.contextAsk === 'wrapper' && !!wc && wc.reason === 'ok' && !!wc.frameFile && wc.peerAsk === false;
}
const { vibespaceNoticeText } = require('../notification-senders.js');   // the ladder heads every notification with it: the frame text the wrapper echoes is the HEADED one
const GC = require('../group-card.js');   // lane group-report-card: a waiting group message as the summary reads an entry
const { addressableId } = require('../claude-lock-capture.js');   // the groups engine's member id = the conversation's OWN id (a pending fork has none)
const { CLAIM_TAG } = require('../turn-carry.js');   // the mark of an answer's claim on what it told
const RN = require('../refresh-note.js');   // PURE (lane refresh-live-sessions): 「刷新所有活着的会话」 — which conversations take the note, its bound
const { toAgentText: agentText } = require('../peer-text.js');   // THE belt on the typed note before it reaches an agent's context
/** The name the hand-over speaks under — a VibeSpace notification SENDER (src/notification-senders.js lists it). */
const FROM_NAME = 'VibeSpace notices';

const isAgentBearer = (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String((req.headers && req.headers.authorization) || ''));
const { pressBearer, pressOf, isPress } = require('../write-origin.js');   // lane owner-press-attended: the hand-over is an ATTENDED door — no bearer of any kind
const HANDOVER_MAX_ENTRIES = 30;       // conversation-deliver's STASH_CAP — every entry in one message
const HANDOVER_MAX_BYTES = 12 * 1024;
const CLAIM_LAND_MS = 3000;   // B-574d U3b (主开发 r7856, R2): how long a hand-over's post waits OFF the loop for its claim's landing
const HANDOVER_LAND_MS = 20000;   // the census cure (finding 11): how long a hand-over's reply waits for its drained job notices to land
/** How long a delivered hand-over's originals are remembered for a frame that comes back. The wrapper's DELIVERY
 *  verdict lands within the ladder's SETTLE_TTL_MS (120 s) — but a frame QUEUED behind a running turn (the steer
 *  refused: a review / compact turn) is handed back by a Stop or a queue removal ANY time before that turn ends,
 *  and a codex turn runs for as long as it runs (verify r4: the 10-minute memory forgot a hand-over the user
 *  stopped 15 minutes in — the echo restored nothing and the frame became one clipped notice). A day, bounded by
 *  DELIVERED_MAX records; the memory is ON DISK (`data/stash-handover.json`, the r2 stamps' law: a restart between
 *  the delivery and the echo forgot every record in-process). */
const DELIVERED_TTL_MS = 24 * 60 * 60 * 1000;
const DELIVERED_MAX = 50;
const DELIVERED_FILE = 'stash-handover.json';
/** The frame's own name for its hand-over (the text the wrapper echoes back carries it). */
const HANDOVER_TAG_RE = /\(hand-over (ho-[a-z0-9]+-[a-z0-9]+)\)/;
const frameSha = (t) => crypto.createHash('sha256').update(String(t || '').trim()).digest('hex');
/** B-6b6b: which hand-over a frame is, for whoever keeps it and has to clear its words: it is known by these two from then on (`meta.over`) → { id, sha } | null */
const overOf = (text) => { const m = HANDOVER_TAG_RE.exec(String(text || '')); return m ? { id: m[1], sha: frameSha(text) } : null; };
/** Does a frame NAME job `id`? The id as a whole token, whatever stands around it (lane-redact verify r3 on the merged
 *  tree, reproduced): a frame carries a jobs-store notification as `- 09-28 10:00 jb-… name: text` but a LADDER entry
 *  (a codex wrapper's hand-back of the job's own notification) as `[VibeSpace Background Work] task "name" (jb-…):
 *  …\nDetails: vibespace-job poll jb-…. …` — `' jb-… '` matched the first form only, so a spent record whose frame
 *  carried the second kept the job's name and words on disk after the clear. */
const namesJob = (text, id) => new RegExp('(^|[^\\w-])' + String(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])').test(text);
const STATUS = Object.freeze({ msg_stash_unread: 503, claim_not_saved: 503, agent_forbidden: 403, no_session: 404, no_conversation: 409, nothing_waiting: 409, in_flight: 409, held_for_next_turn: 409, spend_refused: 429, unreachable: 409, unavailable: 503, restarting: 503, not_mid_turn: 409, not_steerable: 409, stopping: 409, unconfirmed: 409, too_long: 409, awaiting_word: 409 });
/** B-02a3: the group hand-over's budget (the frame the running turn takes — the next-turn report's own composition, bounded
 *  like the stash's hand-over), how long a press waits for the wrapper's word «handed», and how long a late word still
 *  settles it (the marks are committed only on that word). */
const GROUP_HANDOVER_BYTES = 12 * 1024;
const GROUP_HANDED_WAIT_MS = 3000;
const GROUP_LATE_MS = 60 * 1000;
/** B-02a3 cure: the spend ceiling is WIRED where the hub builds this door (server.js passes `getSpendGuard: () => spendGuard`, the usage
 *  engine's own instance) — never looked up here: the first cut read `require('./usage-pool-engine.js').spendGuard`, which that module
 *  does not export (it is on create()'s result), so every press in production was refused «not wired». An unwired door refuses,
 *  and says so once (scripts/test-spend-paths §2c: every injected guard is passed at every construction site). */

function create({ activeSessions, buffersDir = null, getDeliver = () => null, getJobs = () => null, getGroups = () => null, getChannels = () => null, beforeOf = (s) => require('./cleared-line.js').beforeOf(s) /* row B-8656 */, seenBefore = (s, id, n) => { const h = require('./hints-seen.js').current(); return h ? h.saysBefore(s, id, n) : n > 0; } /* row B-5e94 */, broadcastSessions = () => {}, renderMsgStash, renderNotifStash, log = console, debounceMs = 300, now = () => Date.now(), schedule = (fn, ms) => { const t = setTimeout(fn, ms); if (t && t.unref) t.unref(); return t; }, dataDir = null, writer = null, getSendUserInput = () => null, getSpendGuard = () => null, groupHandedWaitMs = GROUP_HANDED_WAIT_MS, wakeBootGraceMs = 60 * 1000, handoverLandMs = HANDOVER_LAND_MS, claimLandMs = CLAIM_LAND_MS } = {}) {
  const cidOf = (s) => (s && (s.backendSessionId || s.claudeSessionId)) || null;
  const jobsReady = () => { try { const jm = getJobs(); return jm && typeof jm.peekNotifs === 'function' ? jm : null; } catch { return null; } };
  let seq = 0;
  const mint = () => `ho-${now().toString(36)}-${(++seq).toString(36)}`;

  /** What a hand-over may TAKE of what waits. ANOTHER ANSWER'S WORDS ARE PASSED BY (src/turn-carry.js RIDERS: «CLAIMED while staged … a hand-over …
   *  passes them by»): an entry that carries `ho` was told to the agent by an answer whose confirm is still to come (that claim ends with it, at
   *  the next answer, or at its bound), or is in a post on its way. Taken here as well, the agent read the same words twice and one more turn was
   *  billed; and this hand-over's mark, written over the answer's, hid from the words' sender that they had gone out once (`wentOut`). All three
   *  stores: the list, the jobs' notices, the park */
  function entriesOf(cid) {
    const w = allWaiting(cid), free = (e) => !!e && !e.ho;
    return { msg: w.msg.filter(free), jobs: w.jobs.filter(free), retry: w.retry, passed: [...w.msg, ...w.jobs].filter((e) => !free(e)) };
  }
  /** Both stores' entries for one conversation (the SAME objects the drains take): what the strip says waits — a claimed one of the list and of the
   *  jobs' notices with them; a claimed PARKED one is left out as ever (`retry` below: the park's own timer has it once its claim ends). */
  function allWaiting(cid) {
    const d = getDeliver();
    const msg = cid && d && typeof d.stashEntries === 'function' ? d.stashEntries(cid) : [];
    const jm = jobsReady();
    const jobs = cid && jm ? jm.peekNotifs(cid) : [];
    // THE PARKED ONES (lane notify-retry): the ladder's retry park, in the stash's shape (`_retry` = the original) —
    // the fact counts them as `retrying`, a hand-over carries them (and takes them out of the park)
    const retry = cid && d && typeof d.retryEntries === 'function' ? d.retryEntries(cid).filter((e) => e && !e.ho) : [];
    return { msg, jobs, retry };
  }
  /** Would handing over NOW open a billed turn? Free only where the harness's lane FOLDS a notification into the
   *  turn already running (codex steer); a claude inbox queues it and runs it as its own turn (charged, deferred). */
  function billedFor(s) {
    try { return !(notificationDelivery(capsOf(s && s.backend)) === 'steer' && !!(s && s._isStreaming)); } catch { return true; }
  }
  /** Is there a live lane a hand-over could take at all? A harness whose notification lane is `stash` (opencode / a
   *  shell) has none — the strip offers no button for it (a button that always refuses is a greyed hint). */
  /** r10175 (4): THE STRIP's SENTENCE, TRUE PER CONVERSATION — said only where its wrapper STATES it makes no peer ask (r10645). It reads
   *  the HELD copy of the caps and nothing else (r10645 R6: this runs at every list broadcast — never a file read on the loop): no copy
   *  held, nothing is said. */
  function typedOnlyFor(s) {
    try {
      if (!s || !buffersDir || !s._webuiId || capsOf(s.backend).contextAsk !== 'wrapper') return false;
      return typedOnlyOf(capsOf(s.backend), WF.heldWrapperCaps(buffersDir, s._webuiId));
    } catch { return false; }
  }
  function reachableFor(s) {
    try { return notificationDelivery(capsOf(s && s.backend)) !== 'stash'; } catch { return false; }
  }
  /** What one frame has room for. Of what was filed for the end of a hold the list keeps more than thirty, and its end brings as many as the bytes hold: each further frame is a further turn */
  const roomOf = (msg) => ({ maxEntries: HANDOVER_MAX_ENTRIES + msg.filter(SA.filedForHold).length, maxBytes: HANDOVER_MAX_BYTES, behind: (e) => cameBack.has(e), first: (e) => callsUrgent(e && e._retry), follows: true });
  /** the entries of a frame that the program handed back, in this hub's memory: among what waited for the end of a hold, which goes in from the oldest on, they stand behind what was in no frame yet, or each further turn would bring them again */
  const cameBack = new WeakSet();
  /** The entries a hand-over under its budget would NOT carry (the same render the hand-over does — a dry run). */
  function heldOf(msg) {
    if (!msg.length) return 0;
    try { return renderMsgStash(msg, roomOf(msg)).rest.length; } catch { return 0; }
  }
  /** What a hand-over now would LEAVE (the strip's «more are held»): past its budget, and — beside something it takes — what another answer holds. */
  function leavesOf(both) {
    const list = [...both.retry, ...both.msg], free = list.filter((e) => !e.ho), claimed = list.length - free.length + both.jobs.filter((n) => n.ho).length;
    return heldOf(free) + (free.length || both.jobs.some((n) => !n.ho) ? claimed : 0);
  }
  /** THE GROUP MESSAGES WAITING for this conversation's next turn (lane group-report-card): the groups engine's
   *  PREVIEW (`reportsForTurn(cid, {preview:true})` — commits nothing, memoised), as summary entries (source 'group').
   *  They live in the engine, not in a stash: a hand-over never carries them (they ride the next turn, whoever starts it — lane stash-any-turn);
   *  B-02a3: while the agent is mid-turn the strip's GROUP press hands them to the running turn (handOverGroups below). */
  function groupEntriesOf(s) {
    try {
      const ge = getGroups();
      const cid = addressableId(s);   // a pending fork carries its parent's id — its strip is not the parent's
      if (!cid || !ge || typeof ge.reportsForTurn !== 'function') return [];
      const pv = ge.reportsForTurn(cid, { preview: true });
      return ((pv && Array.isArray(pv.pending)) ? pv.pending : []).map(GC.pendingEntry).filter(Boolean);
    } catch (e) { log.warn?.(`[stash] group preview failed: ${(e && e.message) || e}`); return []; }
  }
  /** THE ENDED ROWS' WAITING FACT (the manager design's piece 7: «{n} notices are waiting for it», after a refused wake «—
   *  not resumed: {why}»): one entry per conversation that is NOT running and has words waiting in either store, keyed by its
   *  conversation id → {n, code, until} (the page words it; `code` = the owed wake's last refusal, null when none was asked).
   *  Row B-8893: one that was not started because it goes on under another id is told with n = 0 too, nothing waiting under its own.
   *  Reads only the conversations a store names — never every row. */
  function waitingAll() {
    const d = getDeliver(), jm = jobsReady();
    // r3299 row 7 (the law's «never none»): the stash HELD — the ended rows' fact carries it (`__stashUnread`: every stopped row says the hold, never «nothing waiting»)
    const unread = !!(d && typeof d.stashHeld === 'function' && d.stashHeld());
    const mark = (o) => (unread ? Object.assign(o, { __stashUnread: { code: 'msg_stash_unread' } }) : o);
    const cids = new Set([...((d && typeof d.stashCids === 'function') ? d.stashCids() : []), ...((jm && typeof jm.notifCids === 'function') ? jm.notifCids() : []), ...((d && typeof d.refusedAloneCids === 'function') ? d.refusedAloneCids() : [])]);
    if (!cids.size) return mark({});
    const live = runningCids(), out = {};
    for (const cid of cids) {
      if (live.has(cid)) continue;
      // COUNTS only (主开发 12:46Z): this runs on GET /api/sessions — no gate pass, no view re-judge, nothing written
      const n = countOf(cid);
      const a = d && typeof d.endedAnswerOf === 'function' ? d.endedAnswerOf(cid) : null;
      if (!n && !(a && SAID_ALONE.has(a.code))) continue;   // (row B-8893: a refusal that is said with no count)
      out[cid] = { n, code: (a && a.code) || (a && a.outcome === 'failed' ? 'failed' : null), until: (a && a.until) || null, ...(a && a.pool ? { pool: a.pool } : {}) };   // r6490: a no-member answer's pool rides to the row
    }
    return mark(out);
  }
  /** THE ONE COUNT of what waits for a conversation that is not running: the messages kept for it, its jobs' notices, and what the ladder will offer again */
  function countOf(cid) {
    const d = getDeliver(), jm = jobsReady();
    try { return ((d && typeof d.stashCount === 'function') ? d.stashCount(cid) : 0) + ((jm && typeof jm.notifCount === 'function') ? jm.notifCount(cid) : 0) + ((d && typeof d.retryWaitingCount === 'function') ? d.retryWaitingCount(cid) : 0); } catch { return 0; }
  }
  /** …is the whole of it read now? One of the three may be held (its file cannot be read, or a hub that has just started has not read it yet), and then the sum is too small (主开发 r18506). Each lift sends the list of live windows again:
   *  the two of the ladder by themselves, the jobs' by this ask, once */
  let atRead = false;
  function countsAll() {
    const d = getDeliver(), jm = jobsReady(); if (d && ((typeof d.stashHeld === 'function' && d.stashHeld()) || (typeof d.retryHeldState === 'function' && d.retryHeldState()))) return false;
    if (atRead || !jm || typeof jm.afterRead !== 'function') return !atRead;
    let now = true; atRead = true; jm.afterRead(() => { atRead = false; if (!now) changed(); }, { notices: true }); now = false; return !atRead;
  }
  const runningCids = () => { const live = new Set(); for (const s of activeSessions.values()) { const c = cidOf(s); if (c) live.add(c); } return live; };
  /** WHAT WAITS FOR THE CONVERSATIONS THIS WINDOW WENT ON FROM (row B-8656, 主开发 r18488): what was started before a clear stays with the conversation that started it, the new one is told nothing, and the window
   *  says so in one line (src/lib/window-standing-view.js waitsLine). By the one count, of each that runs nowhere here, the newest first → [{ id, n, name? }] | null: nothing waits, or a number could be too small now */
  function waitsBefore(s) {
    const out = [], before = beforeOf(s); let live = null; if (!before.length || !countsAll()) return null;
    for (const { id, name } of before) {
      const n = countOf(id), news = seenBefore(s, id, n); if (!n || !news || (live ||= runningCids()).has(id)) continue;   // (row B-5e94: not what a person has put away already, on any page)
      out.push({ id, n, ...(name ? { name } : {}) });
    }
    return out.length ? out : null;
  }
  /** The `stash` session fact (null = nothing waits); `billed` = the strip's "starts a turn"; `inFlight` = a hand-over
   *  is on its way (another client's click); `held` = what one hand-over would leave; `reachable` = a hand-over exists
   *  AND has something to carry (lane group-report-card: group messages alone are not handed over — no button). */
  function summaryFor(s) {
    // B-6721 (the cure's fresh read, ALSO CURED): a PENDING FORK carries its parent's id — its strip offered the parent's stash and its
    // «Hand over» billed the parent's notices from the fork's window; the fact is the session's OWN conversation's, or none
    const cid = ownCidOf(s);
    if (!cid) return null;
    noteLive(cid);   // B-6721: a live session of a conversation owed a wake (a resume, a restore) arms its chain — the payload is built for every live session; a pending fork (its parent's id) never
    try {
      const both = allWaiting(cid);
      const groups = groupEntriesOf(s);
      const packet = capWaits(cid) || both.retry.some((e) => e.held && e.held.kind === 'packet') || groups.length ? require('./spend-guard.js').packetAt(cid) : null;   // row B-8c64: when what waits for a full limit goes
      const sum = S.summarize({ msg: [...both.retry, ...both.msg, ...groups], jobs: both.jobs, packet });
      const d = getDeliver();
      // r10175 (3): THE PERSON's COUNT of the drops at the cap — on the strip until the person opens it (POST …/stash/dropped-seen)
      const dr = d && typeof d.droppedOf === 'function' ? d.droppedOf(cid) : null;
      const drop = dr && dr.person && Number(dr.person.n) > 0 ? { dropped: Number(dr.person.n), droppedCap: Number(dr.person.cap) || null } : {};
      // B-f276 1b: entries KEPT (their reach cannot be judged now — a channels file, or a group's folder, not read) are counted, never hidden: beside
      // others the strip names them; alone they are the strip (no press — nothing can be handed over until they can be judged)
      const kept = d && typeof d.stashKeptCount === 'function' ? d.stashKeptCount(cid) : 0;
      // row B-5e94: …of them those nobody can place, told apart: they wait for no read, so the person sees whose words they are (never of one whose words are not judged yet) and may put them away: those that Details shows, up to the newest of them (`upTo`), and `held` more are said
      const lost = kept && typeof d.placeless === 'function' ? d.placeless(cid) : null, its = lost && S.summarize({ msg: lost.entries }), away = its ? { placeless: { n: lost.n, upTo: its.previews.at(-1).at, previews: its.previews, held: its.previewsHeld } } : {};
      if (!sum && kept > 0) return { count: 0, kept, ...away, items: [], billed: false, inFlight: false, held: 0, reachable: false };
      // r3003 (a): the stash HELD (its file could not be read) is said ON THE STRIP — never «nothing waiting»: its entries wait unread;
      // a torn lift names where the damaged bytes are kept (their base name) — never «restore that copy»
      const unread = d && typeof d.stashUnreadWords === 'function' ? d.stashUnreadWords() : null;
      const torn = !unread && d && typeof d.stashTorn === 'function' && !(typeof d.stashTornActed === 'function' && d.stashTornActed(cid)) ? d.stashTorn() : null;   // round wozyl97qk (d): until this conversation's next turn or hand-over
      const stashFacts = unread ? { stashUnread: { code: 'msg_stash_unread' } } : torn ? { stashTorn: { copy: torn.copy } } : {};
      if (!sum && (unread || torn)) return { count: 0, items: [], billed: false, inFlight: false, held: 0, reachable: false, ...stashFacts };
      if (!sum && drop.dropped) return { count: 0, items: [], ...drop, billed: false, inFlight: false, held: 0, reachable: false };   // r10175 (3): a drop alone is the strip
      if (sum && unread) return { ...sum, ...stashFacts, billed: billedFor(s), inFlight: !!inflight.has(cid), held: leavesOf(both), reachable: false };   // nothing is handed over while held
      return sum ? { ...sum, ...stashFacts, ...(kept > 0 ? { kept, ...away } : {}), ...(s.host ? { groupHandover: false } : {}), billed: billedFor(s), inFlight: inflight.has(cid), held: leavesOf(both), ...(typedOnlyFor(s) ? { typedOnly: true } : {}), ...drop, reachable: reachableFor(s) && (both.msg.length + both.jobs.length + both.retry.length) > 0, ...(d && typeof d.handoverArmed === 'function' && d.handoverArmed(cid) ? { armed: true } : {}) } : null;
    } catch (e) { log.warn?.(`[stash] summary failed: ${(e && e.message) || e}`); return null; }
  }

  // THE ARMED HAND-OVER RUNS AT THE TURN END (R3): the ladder says a turn ended; if the injection armed a hand-over for
  // this conversation (its notices did not fit the prompt), it runs now as ONE message under 'stash-retry' — unless a
  // post landed within the ladder's floor, in which case it waits the floor out and re-checks (idle, live, something
  // still waiting; a turn running again re-arms for its own end). Refusals are logged; the stash is untouched.
  // `owed` (B-b189): the hand-over a lift asks again. It stays in `armedHeld` until its own run goes, so one that a press made meanwhile, or
  // may have made, asks nothing; it goes only while a notice as old as its refusal still waits (`upTo`; or one of its own, `sids`): what came later is no turn's reason.
  // It is asked under the id its conversation has by then (`owed.cid`, row B-8893: marksGo moves it with the other marks)
  async function runArmed(cid, why, deferred = false, owed = null) {
    if (!owed || armedHeld.get(owed.cid) !== owed) return armedRun(cid, why, deferred, owed);
    return whileLifting(owed, () => armedRun(cid, why, deferred, owed).catch((e) => { if (armedHeld.get(owed.cid) === owed) armedHeld.delete(owed.cid); throw e; }));
  }
  async function armedRun(cid, why, deferred, owed) {
    if (owed) cid = owed.cid;
    const over = () => { if (owed && armedHeld.get(owed.cid) === owed) armedHeld.delete(owed.cid); };
    const waits = () => { owed.asking = false; owed.due = true; };   // asked at the end of what is on its way (handOverEnded), or of the turn that runs
    if (owed && armedHeld.get(cid) !== owed) return;
    const d = getDeliver();
    const wid = ownWidOf(cid);   // B-6721: by the ladder's predicate (a pending fork listed before its live parent was picked)
    const s = wid != null ? activeSessions.get(wid) : null;
    // B-54e3 c3a: words owed to a lift by themselves (`sids`), and no session of it stands at that lift, or one that takes nothing yet: it may be starting anew just now (a restart, its account changed) — looked at again, AWAY_LOOKS times, before they are left to its next turn
    if (d && !closed && owed && owed.sids && (!s || (typeof d.peerReachable === 'function' && !d.peerReachable(cid))) && (owed.away = (owed.away || 0) + 1) <= AWAY_LOOKS) { const f = { cid: marking(cid) }; floors.add(f); schedule(() => { floors.delete(f); runArmed(f.cid, why, true, owed).catch(over); }, AWAY_LOOK_MS); return; }
    const nothing = () => { over(); if (owed && isCap(owed)) capOver(cid, false); };   // row B-8c64: this lift made no hand-over: what the park held for it is told its lift again, or it would wait for good
    if (!d || !s) { armMisses.delete(cid); nothing(); if (owed) log.log?.(`[stash] ${cid}: it does not run now — its waiting notices go with its next turn, not by themselves`); return; }
    const floor = Number(d.RETRY_FLOOR_MS) || 30 * 1000;
    const since = typeof d.sincePost === 'function' ? d.sincePost(cid) : Infinity;
    if (since < floor) { const f = { cid: marking(cid) }; floors.add(f); schedule(() => { floors.delete(f); runArmed(f.cid, why, true, owed).catch(over); }, floor - since); return; }   // the floor: never two posts inside it
    if (deferred || owed) {
      const was = owed && heldBy(cid, owed);
      const sm = summaryFor(s);
      if (!sm || (sm.dropped && !(Number(sm.count) > 0))) { armMisses.delete(cid); nothing(); return; }     // drained meanwhile (a prompt, a click); r10645: a drop alone is nothing to hand over
      if (owed && onItsWay(cid)) { waits(); return; }
      if (was && !was.length) { nothing(); log.log?.(`[stash] ${cid}: nothing the gate had held is owed here any more — what came since waits for its next turn, no turn is started for it`); return; }
      if (deferred && TF.mayRun(s)) { if (owed) waits(); else if (typeof d.armStashHandover === 'function') d.armStashHandover(cid, why); return; }   // a turn runs again: its own end runs this
      if (was && was.every((e) => e.ho)) {   // an answer carries it now: told, it is gone; lost, the chain comes back for it (r15703). A line that came since starts no turn
        nothing();
        const again = comeBack(cid, was);
        log.log?.(`[stash] ${cid}: what the gate had held is in an answer already on its way — ${again ? 'looked at again by itself, should nobody confirm that answer' : 'should nobody confirm that answer, it goes with the next prompt'}`);
        return;
      }
    }
    over();
    const began = stampOf(cid), passed = [], r = await handOver(wid, { auto: why === LIFTED ? LIFTED : true, passed });
    cid = nowOf(cid, began);   // row B-8893: its conversation may have gone on under another id meanwhile
    if (r && r.code === 'claim_not_saved') { armAgain(cid, why, r); return; }
    armMisses.delete(cid);
    if (r && r.code === 'spend_refused' && SA.hasLift(r)) {   // B-574d: the gate could not judge — asked once more at that hold's lift, re-checked as after the floor
      log.log?.(`[stash] ${cid}: the armed hand-over ${why === LIFTED ? 'at its lift' : 'after the turn end'} was not made — the spend gate could not judge (${r.why}); asked again once when that hold lifts, unless the next prompt takes the notices first`);
      const own = owed && owed.upTo < 0, meant = [...((owed && owed.sids) || []), ...((armedHeld.get(cid) || {}).sids || [])];   // `own`: of its own notices alone — what else waits here waits for a prompt
      armedHeld.set(marking(cid), { cid, held: String(r.why), places: r.places || null, why, upTo: own ? -1 : Math.max(0, ...noticesOf(cid).map(tsOf)), sids: meant.length ? new Map(meant) : null }); waitForLift(r.why, r.places); return;
    }
    if (r && r.ok) passed.push(...pastFrame(cid));
    const again = !!r && (r.ok || r.code === 'in_flight') && comeBack(cid, passed);   // what another answer holds was left to it: looked at again by itself (nobody may type there); a press on its way took the rest, and a press comes back for nothing
    if (r && r.ok) log.log?.(`[stash] ${cid}: ${r.delivered} waiting notice(s) ${why === LIFTED ? 'posted as a message at the lift of what had held them' : 'posted as a message after the turn ended'} (hand-over ${r.id}, lane ${r.lane || '?'}${r.held ? `, ${r.held} more held` : ''})`);
    else log.log?.(`[stash] ${cid}: the armed hand-over ${why === LIFTED ? 'at its lift' : 'after the turn end'} was ${r && r.cameBack ? 'handed back' : 'not made'} — ${(r && r.code) || 'unknown'}: ${(r && r.error) || ''} (the notices keep waiting; ${again ? 'looked at again by itself' : 'the next prompt re-arms it'})`);
  }
  /** B-574d SET TWO (主开发 r15177): AN ARMED HAND-OVER WHOSE CLAIM WAS NOT ON DISK IN TIME POSTED NOTHING, AND IS ARMED AGAIN — nobody may type in
   *  that conversation, so no prompt would come to do it. A turn that ends meanwhile takes the arm, as any; else its own timer does, at the
   *  wake chain's longer steps (30 s, 1, 2, 5, 10 min). One timer a conversation; said once, at the first miss in a row */
  /** B-574d (主开发 r17823): …AND SO DOES A WAKE'S CHAIN, FOR AS LONG AS THE DISK REFUSES: nothing was posted, nothing was charged, and what waits is dropped by nobody. An hour of it is said ONCE in For
   *  you, by the sentence a press gets (sayWakeWaiting). THE FIRST HAND-OVER WHOSE CLAIMS ARE ALL ON THE DISK ENDS THE SPELL AND THAT ITEM (diskTook, 主开发 r17856), on either road and whatever the post
   *  then answers: the disk is well, and the item says that it is not. Half an hour in which none was refused ends the spell too (what waited went another way) */
  const DISK_SAY_MS = 60 * 60 * 1000, DISK_SPELL_MS = 30 * 60 * 1000;
  const diskHeld = new Map();   // cid → { at: since when, last: the last refusal, said }
  function heldByDisk(cid) {
    const t = now(), was = diskHeld.get(cid), h = was && t - was.last <= DISK_SPELL_MS ? was : { at: t, last: t, said: false };
    h.last = t; diskHeld.set(marking(cid), h);
    for (const [c, x] of diskHeld) if (t - x.last > DISK_SPELL_MS) diskHeld.delete(c);
    if (h.said || t - h.at < DISK_SAY_MS) return;
    const jm = jobsReady();
    try { h.said = !!(jm && typeof jm.sayWakeWaiting === 'function' && jm.sayWakeWaiting(cid, { unsaved: true })); } catch { }
  }
  function diskTook(cid) { const jm = jobsReady(); diskHeld.delete(cid); try { if (jm && typeof jm.diskTook === 'function') jm.diskTook(cid); } catch { } }
  const armMisses = new Map();   // cid → { n: misses in a row, timer, cid: whose it is now (marksGo) }
  const floors = new Set();      // { cid }: an armed hand-over that waits the floor out
  function armAgain(cid, why, r) {
    const d = getDeliver();
    const m = armMisses.get(cid) || { n: 0, timer: false }; m.cid = marking(cid); armMisses.set(cid, m); m.n++; heldByDisk(cid);
    const armed = !closed && !!d && typeof d.armStashHandover === 'function' && d.armStashHandover(cid, why);   // no live inbox now: nothing to arm
    if (m.n === 1) log.log?.(`[stash] ${cid}: the armed hand-over after the turn end was not made — ${r.code}: ${r.error} (${armed ? `tried again by itself, first in ${WAKE_STEPS_MS[1] / 1000} s, then at longer steps` : 'the next prompt re-arms it'})`);
    if (!armed || m.timer) return;
    m.timer = true;
    schedule(() => { m.timer = false; const a = d.takeArmedHandover(m.cid); if (a) runArmed(m.cid, a.why, true).catch(() => { }); }, WAKE_STEPS_MS[Math.min(m.n, WAKE_STEPS_MS.length - 1)]);
  }
  { const d0 = getDeliver(); const due = async (cid) => { const a = typeof d0.takeArmedHandover === 'function' ? d0.takeArmedHandover(cid) : null, o = armedHeld.get(cid); if (a && o && o.due && !onItsWay(cid)) armedHeld.delete(cid); if (a) await (o && armedHeld.get(cid) !== o ? whileLifting(o, () => runArmed(cid, a.why)) : runArmed(cid, a.why)); else if (o && o.due && !onItsWay(cid)) await askArmed(o, false); }; if (d0 && typeof d0.onTurnEnd === 'function') d0.onTurnEnd(due); TF.onRests((s) => { const cid = addressableId(s); if (cid) due(cid).catch((e) => log.warn?.(`[stash] ${cid}: what waited for its end was not asked (${(e && (e.code || e.name)) || 'an error'})`)); }); }   // (r16946) the prompt's own arm hands over whatever waits, and is owed anew by itself where it is held: the owed one beside it would ask for the same notices twice. Under a press on its way it stays: that arm meets the press and asks nothing, and a press that is not made comes back for nothing

  // ── B-6721: A STASHED WAKE WAKES ITS CONVERSATION ONCE IT RUNS AGAIN, OR FOR YOU SAYS IT WAITS ─────────────────────────────
  // (fb-708fa798a0, measured in the journal: a one-shot fired at 08:30 while its conversation was not running — «no live
  // inbox … pid-gone», stashed; the conversation was resumed at 09:18 and heard nothing until a prompt hours later: the
  // stash waits for a prompt, and nobody typed one.) A conversation OWED A WAKE (the jobs engine's `wakeOwed`: stashed
  // not-running, or held by the 30 s floor — B-2fa2) gets ONE chain of LOCAL checks (no vendor, nothing posted while away):
  //   · a live, reachable, idle session ⇒ THE AUTOMATIC HAND-OVER (`handOver(wid, { auto: 'reachable' })` — the turn end's
  //     exactly-once road: one in flight per conversation, its entries claimed, its record kept) under its OWN reason
  //     `stash-reachable`, its own words; the jobs engine's floor counts it;
  //   · a live session not yet taking frames (its CLI starting) ⇒ the next step (5 s, 30 s, 1, 2, 5, 10 min); a turn running ⇒
  //     a look every 30 s (its end, or a later look, carries it);
  //   · AWAY (no live session) ⇒ For you says the notices wait (`sayWakeWaiting` — once a waiting episode) and the chain ENDS:
  //     it is armed again when a live session of the conversation is seen (`summaryFor`, built for every live session — a
  //     resume, a restore) or a write of either store owes it again; nothing polls a conversation that is gone;
  //   · a refusal (the spend ceiling, a next-turn hold, nothing waiting) ⇒ the chain ENDS, said in the journal (the notices
  //     ride the next prompt, as before).
  // A conversation whose check is RUNNING is never armed again from a hook (`wakeBusy`), and a chain that ENDED stays QUIET
  // (`wakeQuiet`: why, and the newest owed notice it saw) — the hand-over's own changed() re-armed a fresh step-0 chain on every
  // refusal (the fresh read's must: a 5 s loop with no end). A quiet conversation is armed again only by something NEW: a notice
  // newer than the one it saw, or — after AWAY — a live session of it (a refusal is never retried while nothing changed).
  const WAKE_STEPS_MS = [5 * 1000, 30 * 1000, 60 * 1000, 2 * 60 * 1000, 5 * 60 * 1000, 10 * 60 * 1000];
  const WAKE_BUSY_STEP = 1;   // a turn running: the 30 s step
  const WAKE_MISS_MAX = 12;   // looks in a row whose hand-over could not post (some 80 minutes): the chain ends
  const wakeMisses = new Map();   // cid → { n, at }: such looks so far, for the owed notices up to `at` (a newer one is counted from its own first look)
  const wakeChains = new Map();   // cid → { step, at, left }: the conversation's next check is scheduled, and when (no words; `left`: for words left to an answer alone)
  const wakeBusy = new Set();     // cid: its check is running
  // ROW B-8893: THESE MARKS GO ON WITH THE CONVERSATION TOO (src/server/waiting-follow.js, with what waits for it), and so do those of an armed hand-over (armMisses, armedHeld, floors): the look
  // that is to come, what ended one, the words a road comes back for. They are of this start alone, and theirs is the conversation that had the id when one was last set there
  const markedAt = new Map();     // cid → when that was
  /** now, for a mark of this conversation: behind every change of its id that is known (waiting-follow.js stamp) */
  const stampOf = (cid) => { const d = getDeliver(), t = now(); try { return d && typeof d.stamp === 'function' ? d.stamp(cid, t) : t; } catch { return t; } };
  const marking = (cid) => { markedAt.set(cid, stampOf(cid)); return cid; };
  /** what the conversation that had the id `cid` at `at` is called now (not known just now: that id, and the next ask of everything moves its marks) */
  const nowOf = (cid, at) => { const d = getDeliver(); let to = null; try { to = d && typeof d.nameNow === 'function' ? d.nameNow(cid, at) : null; } catch { to = null; } return to || cid; };
  function marksGo(from, to) {
    const noticeOf = (x) => Number(x.at) || Number(x.upTo) || 0, goes = (m) => { const v = m.get(from), had = m.get(to); m.delete(from); if (v && (!had || noticeOf(v) > noticeOf(had))) m.set(to, v); };   // two of one kind: the one of the newer notice
    const spell = diskHeld.get(from); if (spell) spell.said = false;   // what For you said, it said of the earlier id, and that item is closed as the notices go (src/jobs.js followNames): the next refusal says it of this one
    goes(wakeQuiet); goes(wakeMisses); goes(armedHeld); goes(diskHeld);
    const owed = armedHeld.get(to); if (owed) owed.cid = to;   // B-b189: also while it is asked, or waits for another one's end
    const words = leftTo.get(from), misses = armMisses.get(from), chain = wakeChains.get(from);
    leftTo.delete(from); armMisses.delete(from); wakeChains.delete(from); markedAt.delete(from);
    if (words) leftTo.set(to, new Set([...(leftTo.get(to) || []), ...words]));
    if (misses) { misses.cid = to; if (!armMisses.has(to)) armMisses.set(to, misses); }
    for (const f of floors) if (f.cid === from) f.cid = to;
    if (chain) armWake(to, chain.step, Math.max(0, chain.at - now()), chain.left);   // the same look, when it was to come
    marking(to);
    return true;
  }
  const marks = {
    waiting: () => [...markedAt].filter(([cid]) => [wakeQuiet, wakeMisses, wakeChains, leftTo, armMisses, armedHeld].some((m) => m.has(cid)) || [...floors].some((f) => f.cid === cid) || (markedAt.delete(cid), false)).map(([cid, at]) => ({ cid, e: { filedAt: at }, shown: false, went: (to) => marksGo(cid, to) })),
    moved: () => changed(),
    after: () => keepNewestRefresh(true),   // two notes of one kind may stand in one queue now
  };
  { const d0 = getDeliver(), tie = (d) => { if (d && typeof d.followWith === 'function') d.followWith(marks); }; if (d0) tie(d0); else schedule(() => tie(getDeliver()), 0); }
  const wakeQuiet = new Map();    // cid → { why: 'away' | 'refused' | 'handed' | 'held', at, held?, before?, places? }: its chain ended; `at` = the newest owed notice it saw; `held` = the hold whose lift checks it again, `before` = the quiet that hold came upon (quietUntilLift), `places`: whose lift, where the hold is a place's
  // THE WAKE'S SESSION BY THE LADDER'S PREDICATE (主开发's round wdtmcza5y, the must): a PENDING FORK carries its parent's id —
  // never the parent's window (addressableId: «never a pending fork»); its payload arms nothing, its window is never checked
  // nor handed over (else a fork kept a stopped parent's chain stepping out to every 10 minutes for as long as it stayed pending)
  const ownCidOf = (s) => addressableId(s);
  function ownWidOf(cid) { try { for (const [wid, x] of activeSessions) if (ownCidOf(x) === cid) return wid; } catch { } return null; }
  const owedOf = (cid) => { const jm = jobsReady(); try { return jm && !jm.readOnly && typeof jm.wakeOwed === 'function' ? jm.wakeOwed(cid) : []; } catch { return []; } };   // a read-only engine's drain writes nothing: never armed
  const newestOf = (owed) => owed.reduce((m, n) => Math.max(m, Number(n && n.ts) || 0), 0);
  // WORDS LEFT TO ANOTHER ANSWER (主开发 r15703; the unit's two readers). A road that goes by itself passes by what an answer holds (entriesOf).
  // Confirmed, those words are told and gone. LOST — nobody confirmed that answer, and its claim ended at the next one or at its bound (five
  // minutes) — they wait again, and nobody may type there: the road COMES BACK for them on this chain, a look every 30 s as beside a running
  // turn, whichever road left them (the automatic one after a turn, the owed wake, a resumed conversation's). For the words it PASSED BY and
  // nothing else: while none of them is free nothing is posted; what went out in a frame is not posted again, also when the agent hands it back
  // (stillLeft, pastQuiet); what was refused by name, or whose conversation ended, is let go (quiet). In memory: after a restart they ride the
  // next prompt, free
  const leftTo = new Map();   // cid → Set(entry): passed by, and not handed over since
  /** row B-8893: an answer holds it still, and `w` (what waits here) does not have it: it stands under the id this conversation had when it was passed by, or here behind a gate that keeps it. It goes on, or is
   *  handed out, once it is free */
  function heldBefore(e, w) {
    if (!e || !e.ho || w.msg.includes(e) || w.jobs.includes(e)) return false;
    const d = getDeliver(), jm = jobsReady();
    return !!(d && typeof d.stashHas === 'function' && d.stashHas(e)) || !!(jm && !jm.readOnly && jm.pendingNotifs instanceof Map && [...jm.pendingNotifs.values()].some((q) => Array.isArray(q) && q.includes(e)));
  }
  /** what was passed by and still stands in the list or the jobs' notices — never read from a store's hook (peekNotifs judges, and may stash) */
  function leftOf(cid) {
    const set = leftTo.get(cid);
    if (!set) return [];
    const jm = jobsReady(), w = allWaiting(cid), still = [...w.msg, ...(jm && jm.readOnly ? [] : w.jobs)].filter((e) => set.has(e));   // a read-only engine's drain writes nothing: never come back for (owedOf)
    for (const e of set) if (heldBefore(e, w)) still.push(e);
    if (still.length) leftTo.set(cid, new Set(still)); else leftTo.delete(cid);
    return still;
  }
  /** `words` were passed by → does anything passed by still stand (held by the answer, by a press on its way, or free again) */
  function leave(cid, words) {
    if (words.length) leftTo.set(marking(cid), new Set([...(leftTo.get(cid) || []), ...words]));
    return leftOf(cid).length > 0;
  }
  /** a frame went out, or may have: of what was left only what THIS hand-over passed by is left still. Its words are told (a frame the agent hands
   *  back gives the SAME entries back: they are not come back for), and what fell past its budget rides the next prompt, as any rest (not what waited for the end of a hold: pastFrame). What somebody
   *  else holds under an earlier id of this conversation no frame of this one can carry: it is left still (heldBefore); what this one, `id`, holds there it has carried */
  function stillLeft(cid, passed, id) { const set = leftTo.get(cid), w = set && allWaiting(cid); if (set) for (const e of set) if (SA.filedForHold(e) && !e.ho) continue; else if (!passed.includes(e) && (e.ho === id || !heldBefore(e, w))) set.delete(e); }
  /** WHAT WAITED FOR THE END OF A HOLD AND FOUND NO ROOM in the frame that brought the rest (roomOf) follows by itself, behind that turn, in as many as its length asks for: whoever wrote it read that it goes in
   *  then. The agent may read it in the turn it has (vibespace-msg stash), and then nothing follows. Only what was in no frame yet: one that its program hands back is not posted again */
  const pastFrame = (cid) => { const d = getDeliver(); return d && typeof d.stashEntries === 'function' ? d.stashEntries(cid).filter((e) => SA.filedForHold(e) && !e.ho && !cameBack.has(e)) : []; };
  /** → does a look come back */
  function comeBack(cid, words) { if (closed || !leave(cid, words || [])) return false; armWake(cid, WAKE_BUSY_STEP, null, true); return true; }
  /** the notices owed a wake that an answer or a hand-over holds now */
  const owedHeld = (cid) => { const jm = jobsReady(); try { return jm && !jm.readOnly && typeof jm.wakeOwed === 'function' ? jm.wakeOwed(cid, { claimed: true }) : []; } catch { return []; } };
  /** the quiet that still binds this conversation (a session it did not see lifts it) covers a notice no newer than the one it saw: handed over, and
   *  given back by the agent, or refused by name — no look takes it up again, though the chain stands for other words */
  function quietAt(cid) { const q = wakeQuiet.get(cid), wid = ownWidOf(cid); return q && (wid == null || (q.wid === wid && q.why !== 'away')) ? q.at : -1; }
  function pastQuiet(cid) { const at = quietAt(cid); return (n) => (Number(n && n.ts) || 0) > at; }
  /** what a look hands over for: the notices owed a wake that no quiet covers, and what was passed by and is free again */
  function dueOf(cid) {
    const owed = owedOf(cid).filter(pastQuiet(cid));
    return [...owed, ...leftOf(cid).filter((e) => !e.ho && !owed.includes(e))];
  }
  /** may a hook arm this conversation now? — something owed, no chain, no check running, and nothing that ENDED it unchanged:
   *  a quiet conversation is lifted by a NEWER owed notice, or by a live session it did not see (after AWAY any live session; after a
   *  refusal or a wake that landed, a NEW one — a resume: the read's must, a refusal's quiet outlived the session) */
  function mayArm(cid, wid = null) {
    if (!cid || closed || wakeBusy.has(cid) || (wakeChains.has(cid) && !wakeChains.get(cid).left)) return false;   // a chain that stands for words left alone never holds up a notice owed a wake
    const owed = owedOf(cid);
    if (!owed.length) return false;
    const q = wakeQuiet.get(cid);
    if (q && newestOf(owed) <= q.at && !(wid != null && (q.why === 'away' || q.wid !== wid))) return false;
    wakeQuiet.delete(cid);
    return true;
  }
  function armOwedWakes(fromStep = 0) {
    const jm = jobsReady();
    if (closed || !jm || !(jm.pendingNotifs instanceof Map)) return;
    for (const cid of jm.pendingNotifs.keys()) if (mayArm(cid)) armWake(cid, fromStep);
  }
  /** a payload built for a session: only a session IN the map arms (the hub builds one for every live session — a resume, a restore) */
  function noteLive(cid) { const wid = ownWidOf(cid); if (wid != null && mayArm(cid, wid)) armWake(cid, 0); }
  const quiet = (cid, why, at = newestOf(owedOf(cid))) => { wakeMisses.delete(cid); if (why !== 'handed' && why !== 'held') leftTo.delete(cid); wakeQuiet.set(marking(cid), { why, at, wid: ownWidOf(cid) }); };   // away, or refused by name: what was left is not asked for again (held: the gate could not judge — the lift asks for all of it)
  // B-574d (主开发 r15568 (1)): A WAKE REFUSED ONLY BECAUSE THE SPEND GATE COULD NOT JUDGE (its record's own write, its lock, a settings
  // read) is owed to that hold's LIFT, as every other turn nobody typed is (r4320): quiet until then, checked again once, at the lift —
  // never by a step of the chain, never quiet for good while a newer notice does not come. The hand-over ARMED at a turn's end (runArmed)
  // is owed to it the same way (`armedHeld`): its prompt is over, nothing else would ask for it before the next one. Neither waits INSIDE
  // the ladder (`atLanding: false`): its claim is given back at the refusal, and the lift renders the frame anew
  // B-b189 (主开发 r16772): «who pays cannot be told» lifts PLACE by place (a pool's link, or one conversation's own: `places`) — another one's lift
  // asks nothing here. An armed one asked beside a hand-over on its way, or while a turn runs, is asked at that one's end (`due`); one that a
  // hand-over made meanwhile, or whose frame may have been read, is owed no more (handOverEnded). A person's press is never owed: it was
  // answered to the person. In memory: a restart leaves the notices to the next prompt, or to the wake they owe, as before
  const armedHeld = new Map();   // cid → { cid: whose it is now (marksGo), held: the hold's why, places, why: what armed the hand-over, upTo: the newest notice that waited then (-1: none but its own), sids: the notices that wait for that lift by themselves, and since when (liftOwed); asking: its lift was said, its run is set; due: it runs at the end of what is on its way }
  const tsOf = (e) => Number(e && e.ts) || 0, noticesOf = (cid) => { const w = allWaiting(cid); return [...w.msg, ...w.jobs, ...w.retry]; };   // one an answer holds too: its claim may end with nobody told
  const owes = (q, e) => tsOf(e) <= q.upTo || !!(q.sids && e && q.sids.has(e.sid));
  const heldBy = (cid, q) => noticesOf(cid).filter((e) => owes(q, e));   // of what waits, what stood at that refusal
  /** ROUND 893 (主开发 r18356): «IT GOES BY ITSELF» IS SO FOR AS LONG AS THIS MEMORY HAS THE WAIT. A channel's row asks it of its stash entry (channels-engine wakeWaits): is it armed for a lift, or in the
   *  hand-over that lift started? Behind a restart nothing is, and the row says «held» again. Where a wait ends and its entries still lie here, the engine is told once, and an open page draws their rows again */
  const lifting = new Set();   // the waits of `armedHeld` whose run is on its way, and what a hand-over took until its row has that stamp
  const stoodThen = (q, sid) => { const d = getDeliver(); return q.upTo >= 0 && !!d && typeof d.stashEntries === 'function' && d.stashEntries(q.cid, { filed: true }).some((e) => e.sid === sid && tsOf(e) <= q.upTo); };   // under an arm for all that waited at a refusal; `filed`: a row that is drawn judges no entry
  const waitsForLift = (sid) => [...lifting, ...armedHeld.values()].some((q) => !!(q.sids && q.sids.has(sid)) || stoodThen(q, sid)) || [...leftTo.values()].some((set) => [...set].some((e) => e.sid === sid && SA.filedForHold(e)));   // (…or past the frame of a hold's end, and on its way in the next)
  function liftOver(cid, q) {
    const left = closed ? [] : noticesOf(cid).filter((e) => owes(q, e) && !waitsForLift(e.sid));
    if (left.length) try { const ch = getChannels(); if (ch && typeof ch.noteLiftOver === 'function') ch.noteLiftOver(left); } catch (e) { log.warn?.(`[stash] ${cid}: the channels rows could not hear that their wait is over — ${(e && (e.code || e.name)) || 'error'}`); }
  }
  async function whileLifting(q, run) { const at = stampOf(q.cid); lifting.add(q); try { return await run(); } finally { lifting.delete(q); liftOver(nowOf(q.cid, at), q); } }
  const LIFTED = 'lifted', AWAY_LOOKS = 2, AWAY_LOOK_MS = 30 * 1000;
  /** B-54e3 c3a (主开发 r16118 (A), M5): A MESSAGE WHOSE DELIVERY WAITED ITS TEN SECONDS FOR THE TURN BEFORE IT ON ITS ACCOUNT, OR FOR WHAT THE HUB KNOWS OF WHO PAYS, and was filed
   *  here: the lift hands it over, once, with all that waits for that conversation; without it an idle conversation would hear nothing until somebody typed there. An older notice, which
   *  waits for a prompt, is no reason of its own (`sids`). One armed already keeps what it is armed for, and waits for the newest refusal */
  function liftOwed(cid, { why, places = null, sid } = {}) {
    if (closed || !sid) return;
    const q = armedHeld.get(cid), sids = new Map([...((q && q.sids) || []), [sid, now()]]);
    if (q) Object.assign(q, { sids, ...(q.asking ? {} : { held: String(why), places }) }); else armedHeld.set(marking(cid), { cid, held: String(why), places, why: LIFTED, upTo: -1, sids });
    log.log?.(`[stash] ${cid}: a message to it was not sent yet (${why}) — it waits here, and is handed over once when that lifts, unless a prompt takes it first`);
    waitForLift(String(why), places);
  }
  /** …and a hand-over's frame that its program gave back while its team holds the conversation: all of it, messages and jobs' notices (up to the newest, `upTo`), goes in at the end of that hold */
  function comesBackHeld(cid, { why, places = null }, upTo) {
    if (closed) return; const q = armedHeld.get(cid);
    if (q) Object.assign(q, { upTo: Math.max(q.upTo, upTo), ...(q.asking ? {} : { held: String(why), places }) }); else armedHeld.set(marking(cid), { cid, held: String(why), places, why: LIFTED, upTo, sids: null });
    waitForLift(String(why), places);
  }
  // ROW B-8c64: WHAT WAITS HERE FOR A FULL LIMIT GOES IN ONE PACKET with what the ladder's park holds for the same conversation: at that lift this hand-over takes both (the ladder leaves its own marked, `onPacket`).
  // `capDue`: its lift was said and it has not run yet (a turn runs there): its place in the line is kept so long, looked at again each time the chain looks
  const capDue = new Map(), CAP_DUE_MS = 2 * 60 * 1000, isCap = (q) => !!(q && q.held && SA.isPacketWhy(q.held));   // (a hold of its team's too: one packet at its end)
  const capWaits = (cid) => (capDue.get(cid) || 0) > now() || isCap(wakeQuiet.get(cid)) || [...armedHeld.values()].some((q) => q.cid === cid && isCap(q));
  const capSoon = (cid) => { if (capDue.has(cid)) capDue.set(cid, now() + CAP_DUE_MS); };
  const capOver = (cid, went) => { const due = capDue.delete(cid); if (went ? leftOf(cid).length || pastFrame(cid).length : !due) return; const d = getDeliver(); if (d && typeof d.capAgain === 'function') d.capAgain(cid); };   // it was not made: what the park held for it is told its lift again. Made, and nothing of its own is left to come (asked of the list itself: what is past the first part is noted a moment later): what the frames had no room for of the park's is told it as well
  const offCap = [require('./spend-guard.js').keepsCapWait(capWaits)];
  { const d0 = getDeliver(); if (d0 && typeof d0.onPacket === 'function') offCap.push(d0.onPacket(capWaits)); if (d0 && typeof d0.onLiftOwed === 'function') d0.onLiftOwed(liftOwed); if (d0 && typeof d0.keepsLifts === 'function') d0.keepsLifts(waitsForLift); }
  /** …and what an earlier hub filed for the end of a hold (`owes`, on the entry): the hold may stand for days, so a start of the hub waits for that end anew. Asked behind the start's first minute, when the holds are read and the
   *  conversations stand again: one that ended meanwhile is over at that question (spend-guard waitsFor), and they go in then. A reason that is in memory alone has no such mark, and its notices wait for a prompt, as before */
  const filedForHold = () => { const d = closed ? null : getDeliver(); return d && typeof d.stashCids === 'function' && typeof d.stashEntries === 'function' ? [...d.stashCids()].flatMap((cid) => d.stashEntries(cid, { filed: true }).filter(SA.filedForHold).map((e) => [cid, e])) : []; };
  const owedFromDisk = () => { if (filedForHold().length) schedule(() => { for (const [cid, e] of filedForHold()) liftOwed(cid, { why: e.owes.why, places: e.owes.places || null, sid: e.sid }); }, BOOT_GRACE_MS); };
  let offGateLift = null;
  // …but a conversation its own WAKE resumed is owed its words by that wake until the wake ends (r10846: the park's entry, its session on
  // it): EVERY look of the chain leaves them to it and looks again in 30 s — not only the one at a lift: that wake's claim is given back while it
  // is held, and a look that came between its lift and its hand-over took the words, and the wake was told «failed» over words this chain posted.
  // A wake SET ASIDE by its producer or over kept entries alone (`waitsHeld`) hands nothing over for now: what else is owed there is this chain's
  const parkOwns = (cid) => { const d = getDeliver(); try { return !!(d && typeof d.endedEntries === 'function' && d.endedEntries(cid).some((e) => e && e.resumedAs && !e.waitsHeld)); } catch { return false; } };
  /** …and the quiet it comes upon stands again at the lift (主开发 r16751): a notice the agent handed back, or one refused by name, is covered by that one,
   *  and a look held for OTHER words must not have it posted once more */
  function quietUntilLift(cid, why, places = null) {
    const q = wakeQuiet.get(cid), before = !q || quietAt(cid) < 0 ? null : q.held ? q.before : q;
    quiet(cid, 'held'); Object.assign(wakeQuiet.get(cid), { held: String(why), before, places }); waitForLift(why, places);
  }
  function waitForLift(why, places = null) {
    if (closed) return;   // the stop took the listener down: the next start's own roads ask what it left
    const SG = require('./spend-guard.js');
    if (!offGateLift) offGateLift = SG.onGateFree(({ whys = [], places: at = null } = {}) => {
      const lifts = (q) => !!q.held && whys.includes(q.held) && SA.liftCovers(at, q.places);
      for (const c of new Set([...[...wakeQuiet].filter(([, q]) => isCap(q) && lifts(q)).map(([c1]) => c1), ...[...armedHeld].filter(([, q]) => isCap(q) && !q.asking && lifts(q)).map(([c1]) => c1)])) capDue.set(c, now() + CAP_DUE_MS);
      for (const [c, q] of [...wakeQuiet]) if (lifts(q)) { if (q.before) wakeQuiet.set(c, q.before); else wakeQuiet.delete(c); if (mayArm(c)) armWake(c, 0, 0); else if (leftOf(c).length || owedHeld(c).some((n) => n.ho === CLAIM_TAG)) armWake(c, 0, 0, true); }   // a look for words left to an answer alone is owed to the lift too, and for a notice an answer took meanwhile (nothing else is owed a wake there)
      for (const [c, q] of [...armedHeld]) if (!q.asking && lifts(q)) { if (onItsWay(c)) q.due = true; else askArmed(q); }   // one on its way: at its end
      for (const c of [...capDue.keys()]) if (!wakeChains.has(c) && !wakeBusy.has(c) && !onItsWay(c) && ![...armedHeld.values()].some((q) => q.cid === c)) capOver(c, false);   // row B-8c64: …and one where neither a look nor a hand-over is set (a prompt took what this side held)
      if (!armedHeld.size && ![...wakeQuiet.values()].some((q) => q.held)) stopLiftWait();
    });
    SG.noteGateWait(why, places);
  }
  /** its run, at the lift or at the end of what it waited for; one that throws is owed no more (never `asking` for good) */
  function askArmed(q, deferred = true) {
    q.due = false; q.asking = true;
    return runArmed(q.cid, q.why, deferred, q).catch((e) => { if (armedHeld.get(q.cid) === q) armedHeld.delete(q.cid); log.warn?.(`[stash] ${q.cid}: the armed hand-over asked at the lift failed — ${(e && (e.code || e.name)) || 'error'}`); });
  }
  /** a hand-over's end, whoever asked for it: made, handed back by the agent, or its frame never answered for, or its road threw behind it (it may have been read: a second
   *  post is a second billed turn) ⇒ the armed one is owed no more; else, its lift said meanwhile ⇒ it is asked now.
   *  Owed no more ⇒ what it PASSED BY and the refusal had held too (`upTo`) is come back for first (主开发 r16942): it stands in an answer whose
   *  confirm may never come, and a press comes back for nothing.
   *  `cid`: what its conversation is called now, not the id it was claimed under (row B-8893) */
  function handOverEnded(cid, r, passed = [], since = 0) {   // `since`: when it was claimed
    if (r && r.code === 'spend_refused' && SA.hasLift(r) && !SA.isPacketWhy(r.why)) capSoon(cid); else capOver(cid, !!(r && r.ok));   // row B-8c64: held for a moment by something else, the turn before it on its account: it goes at that lift, and what the park holds with it, in one turn
    const q = armedHeld.get(cid), was = { ...q };
    if (!q) return;
    const ends = !!r && (r.ok || r.cameBack || r.unanswered === true || r.threw), left = ends ? passed.filter((e) => owes(q, e)) : [];
    if (left.length) comeBack(cid, left);
    if (r && r.ok && SA.isHoldWhy(q.held)) comeBack(cid, pastFrame(cid));
    const later = ends && q.sids ? [...q.sids].filter(([sid, at]) => at > since && noticesOf(cid).some((e) => e.sid === sid)) : [];   // filed for a lift while that one was on its way: no part of it
    if (later.length) Object.assign(q, { why: LIFTED, upTo: -1, sids: new Map(later) });
    else if (ends) armedHeld.delete(cid);
    if (ends) liftOver(cid, was);
    if ((!ends || later.length) && q.due && !closed) askArmed(q);
  }
  function stopLiftWait() { if (offGateLift) { offGateLift(); offGateLift = null; } }
  const bootAt = now();
  const BOOT_GRACE_MS = wakeBootGraceMs;   // a session the boot re-attaches late (a keeper's, a device's) is not AWAY in the boot's first minute
  function armWake(cid, step, ms = null, left = false) {   // `left`: for words passed by alone
    // ONE chain a conversation, and the SOONER look of two (each look sees everything due): a chain whose steps have grown to ten minutes holds up
    // neither a new notice nor words passed by a moment ago
    const cur = wakeChains.get(cid), wait = ms != null ? ms : WAKE_STEPS_MS[Math.min(step, WAKE_STEPS_MS.length - 1)], rec = { step, at: now() + wait, left: left && (!cur || cur.left) };
    if (cur && rec.at >= cur.at) { cur.left = rec.left; return; }
    wakeChains.set(marking(cid), rec);
    schedule(() => { if (wakeChains.get(cid) !== rec) return; wakeChains.delete(cid); tryWake(cid, step).catch((e) => log.warn?.(`[stash] ${cid}: a wake check failed — ${(e && (e.code || e.name)) || 'error'}`)); }, wait);
  }
  async function tryWake(cid, step) {
    if (closed || wakeBusy.has(cid)) return;
    wakeBusy.add(cid);
    const began = stampOf(cid);
    let next = null, made = false;   // [step, ms] — armed AFTER the check, never from a hook inside it · `made`: a hand-over went
    try {
      const jm = jobsReady();
      if (!dueOf(cid).length && leave(cid, owedHeld(cid).filter((n) => n.ho === CLAIM_TAG).filter(pastQuiet(cid)))) { next = [WAKE_BUSY_STEP, null]; return; }   // an answer holds what it was owed for: the chain goes on until that answer has ended
      if (!dueOf(cid).length) { wakeMisses.delete(cid); if (!owedOf(cid).length && !owedHeld(cid).length) wakeQuiet.delete(cid); try { if (jm && jm.wakeSettled) jm.wakeSettled(cid); } catch { } return; }
      const d = getDeliver(), wid = ownWidOf(cid), s = wid != null ? activeSessions.get(wid) : null;
      if ((!d || !s) && now() - bootAt < BOOT_GRACE_MS) { next = [step + 1, null]; return; }   // the boot's first minute: sessions still attaching
      if (!d || !s) { try { if (jm && jm.sayWakeWaiting) jm.sayWakeWaiting(cid); } catch { } quiet(cid, 'away'); return; }   // AWAY: said once, the chain ends
      // B-2566's remainder (r1277 (5)): its machine is known AWAY — no knock (no connect, no authorization); looked at here, locally,
      // at the longest step; the link back lets the hand-over post (a post that lands is the machine's word for the held wake)
      if (typeof d.unreachableOf === 'function' && d.unreachableOf(cid)) { next = [WAKE_STEPS_MS.length - 1, null]; return; }
      if (typeof d.peerReachable === 'function' && !d.peerReachable(cid)) { next = [step + 1, null]; return; }   // live, not taking frames yet
      if (parkOwns(cid)) { next = [WAKE_BUSY_STEP, null]; return; }   // its own wake hands them over, however long that takes: nothing is asked of the gate here
      if (TF.mayRun(s)) { next = [WAKE_BUSY_STEP, null]; return; }
      const floor = Number(d.RETRY_FLOOR_MS) || 30 * 1000;
      const since = typeof d.sincePost === 'function' ? d.sincePost(cid) : Infinity;
      if (since < floor) { next = [step, Math.min(floor, floor - since)]; return; }   // the ladder's floor: never two posts inside it (a clock stepped back never lengthens the wait)
      const handed = Math.max(quietAt(cid), newestOf(owedOf(cid))), passed = [];   // never below the quiet that binds: what that one covers may be in an answer now
      const r = await handOver(wid, { auto: 'reachable', passed });
      const more = !!r && (r.ok || r.code === 'in_flight') && leave(cid, passed);   // beside it an answer held more: passed by, looked at again
      if (r && r.ok) {
        made = true;
        log.log?.(`[stash] ${cid}: ${r.delivered} waiting notice(s) were posted as a message once the conversation could take them (hand-over ${r.id}, lane ${r.lane || '?'})`);
        // QUIET at the newest notice this wake carried (the read's must: a frame the wrapper hands back RESTORES those entries — still
        // owed — and a fresh chain re-posted, billed, every ~30 s); a NEWER notice, or a new session, lifts it
        quiet(cid, 'handed', handed);
        if (owedOf(cid).some((n) => (Number(n && n.ts) || 0) > handed)) next = [0, null]; else { try { if (jm && jm.wakeSettled) jm.wakeSettled(cid); } catch { } }
        if (!next && more) next = [WAKE_BUSY_STEP, null];
        return;
      }
      // the frame WRITTEN and then the post failed (a write-phase timeout): it may have landed — the chain ENDS (the round's should: a
      // second post 30 s later is a second billed turn for one notice); the notices ride the next prompt, as a refusal's do
      if (r && r.code === 'unreachable' && r.unanswered === true) { log.log?.(`[stash] ${cid}: the hand-over's frame was written but the post did not complete (phase write) — it may have reached the agent: not posted again; the notices ride its next prompt`);
        // QUIET at the newest notice the frame CARRIED: one stashed while it was out rode nothing — it was surely not sent, and gets a look of its own
        quiet(cid, 'refused', handed); if (owedOf(cid).some((n) => (Number(n && n.ts) || 0) > handed)) next = [0, null]; return; }
      // B-574d: the frame came BACK while the hand-over waited for its record — refused by the agent's own wrapper: posted again it would be refused again, billed
      if (r && r.cameBack) { log.log?.(`[stash] ${cid}: the agent handed the message of hand-over ${r.id} back undelivered — not posted again; the notices ride its next prompt`); quiet(cid, 'refused'); return; }
      // A CONVERSATION THAT RUNS AND WHOSE POST FAILS EVERY TIME is not looked at for ever (round 497): so many misses in a row end the chain, as a refusal does
      if (r && r.code === 'claim_not_saved') { heldByDisk(cid); next = [step + 1, null]; return; }   // B-574d SET TWO: nothing was posted — the next step asks the disk again, and every one after it
      if (r && r.code === 'unreachable') {
        const was = wakeMisses.get(cid), at = newestOf(owedOf(cid)), n = was && was.at === at ? was.n + 1 : 1;
        wakeMisses.set(cid, { n, at });
        if (n >= WAKE_MISS_MAX) { log.log?.(`[stash] ${cid}: ${n} looks in a row could not hand the waiting notices over (the last: ${r.code}) — not tried again by itself; they ride its next prompt`); quiet(cid, 'refused'); return; }
      }
      if (r && (r.code === 'unreachable' || r.code === 'in_flight')) { next = [step + 1, null]; return; }
      if (r && r.code === 'spend_refused' && SA.hasLift(r)) { log.log?.(`[stash] ${cid}: the notices waiting for the conversation were not handed over — ${SA.isCapWhy(r.why) ? 'the limit for turns nobody typed is used up' : r.why === 'team-pay' ? 'its money for an account billed by use is used up' : r.why === 'team-day' ? 'its team has used its share of the day' : r.why === 'team-busy' ? 'as many of its team are at work as were set' : SA.isHoldWhy(r.why) ? 'it is on hold in its team' : 'the spend gate could not judge'} (${r.why}); asked again once when that hold lifts, unless its next prompt takes them first`); leave(cid, passed); quietUntilLift(cid, r.why, r.places); return; }   // what it passed by is looked for at the lift too: the notice it was asked for may be gone by then
      log.log?.(`[stash] ${cid}: the notices waiting for the conversation were not handed over — ${(r && r.code) || 'unknown'}: ${(r && r.error) || ''} (they ride its next prompt; nothing retries them until something changes)`);
      quiet(cid, 'refused');
    } finally {
      const held = wakeQuiet.get(cid); wakeBusy.delete(cid); if (next || (held && held.held && !isCap(held))) capSoon(cid); else capOver(cid, made);
      const to = nowOf(cid, began); if (to !== cid) marksGo(cid, to);   // row B-8893: its conversation went on under another id while this look ran
      if (next && !closed) armWake(to, next[0], next[1], !owedOf(to).some(pastQuiet(to)));
    }
  }

  let timer = null;
  /** A store changed: re-publish the session list once per burst. */
  function changed() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; armOwedWakes(); try { broadcastSessions(); } catch (e) { log.warn?.(`[stash] re-publish failed: ${(e && e.message) || e}`); } }, debounceMs);   // B-6721: a write that owes a wake arms its conversation's chain — once per burst
    if (timer.unref) timer.unref();
  }

  const inflight = new Map();   // cid → {id, at, p, since}: the running hand-over (ONE per conversation); `since`: when it was claimed, for its id may change until it ends (row B-8893)
  /** is one on its way for this conversation? Also one begun under an earlier id of it: it stands under that one until it ends */
  const onItsWay = (cid) => inflight.has(cid) || [...inflight].some(([was, x]) => nowOf(was, x.since) === cid);
  /** what a claim held goes along with a changed id at the end of the turn of the loop in which it is given back (waiting-follow.js followSoon): whoever asks what waits under the id of now asks behind that */
  const goneAlong = () => new Promise((r) => { setImmediate(r); });
  let closed = false;           // verify r3: the shutdown shut the door — no hand-over starts after it
  const delivered = new Map();  // id → {cid, msg, jobs, at, text, restored?}: a delivered hand-over's originals, for a frame that comes back
  // THE MEMORY IS ON DISK (verify r4): the record is a delivery's bookkeeping like the r2 stamps — in-process it died
  // with a restart, and the wrapper's echo after the boot found nothing to restore (the frame then rode the next
  // injection as one 400-char line: 5 channel messages and a job result, gone). tmp+rename; unreadable = empty.
  const file = dataDir ? path.join(dataDir, DELIVERED_FILE) : null;
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  /** the file's records into `delivered` (a record is a hand-over's only with its conversation, its exact frame text and a NUMERIC
   *  instant — a junk `at` (verify r5: a string is never older than the TTL's cut, NaN < cut is false, so it lived until the count
   *  bound)); `keep` = ids already in memory (memory's record wins) → the ids loaded */
  function loadRecords(obj, keep = null) {
    const ids = [];
    for (const [id, rec] of Object.entries(obj || {})) {
      if (keep && keep.has(id)) continue;
      if (rec && typeof rec === 'object' && rec.cid && (typeof rec.text === 'string' || typeof rec.textSha === 'string') && Number(rec.at) > 0) { delivered.set(id, { ...rec, at: Number(rec.at), msg: Array.isArray(rec.msg) ? rec.msg : [], jobs: Array.isArray(rec.jobs) ? rec.jobs : [] }); ids.push(id); }
    }
    return ids;
  }
  // r3003 (c), lane hub-loop-stalls — THE STORE-READ LAW (the release: ANY failed read or torn bytes = empty, and the next hand-over's
  // write replaced the file with its one record: every earlier hand-over's originals gone — their frames, handed back, came back as
  // one clipped notice — and a put-back's only copy of job notifications with them). Through store-read's answer to the hold
  // (src/store-read-hold.js, code `handover_memory_unread`). HELD: nothing is written over the file (persistDelivered); a new hand-over's
  // record lives in memory (said once a hold); a frame handed back for a hand-over memory does not name is KEPT in the stash as itself,
  // marked `about.handover`, and a stash gate keeps it (not handed out, the wake waits) until the memory reads; a clear reaches memory's
  // records now and the file's at the lift. LIFTED: the file's records, memory's after them (memory's wins on an id), written once; the
  // file's put-backs of job notifications put back; every kept frame judged again (its originals restored, or handed out as itself).
  // TORN: kept aside once by the helper, then empty (the records' loss said by the copy's name).
  const memHold = file ? HOLD.create({ file, valid: isObj, code: 'handover_memory_unread', aside: (m) => file + '.corrupt-' + m,
    words: (h) => `the memory of delivered hand-overs could not be read (${h && h.code}) — VibeSpace reads it again by itself every few minutes. Nothing was lost or changed: nothing is written over it, and a message handed back for an earlier hand-over waits until it reads`,
    log: (l) => log.warn?.(`[stash] ${l}`), onLift: (v, facts) => liftMemory(v, facts) }) : null;
  const memHeld = () => !!(memHold && memHold.held());
  const clearsHeld = [];   // (match, scope) of a clear made while held: it reaches the file's records at the lift
  // r3772 (should): BOUNDED — clears are a person's acts, CLEARS_HELD_MAX a hold; over it the oldest goes, said. The door's match is kept
  // as the door gave it (the groups engine's clear names no ids: its match is the clear), in memory only, never on disk. A restart before
  // the read loses them — said once a hold: the file's record then keeps the cleared words on disk until its 24 h end; they never reach
  // an agent (every restore judges each original again: conversation-deliver judgeEntry, the jobs store's judge)
  const CLEARS_HELD_MAX = 32;
  let clearsSaid = false;
  let heldNewSaid = false;   // the ONE journal line a hold for the records memory keeps
  if (file) {
    let read = null;
    try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }   // ENOENT = a first boot, nothing to say
    const a = SR.storeAnswer(read, { valid: isObj });
    if (memHold.start(a) === 'data') loadRecords(a.value);
  }
  // "CLEAR CONTENT…" (the lane-redact merge onto 2.369.196): this memory is a COPY of held words — a delivered hand-over's
  // originals (the ladder's entries: a group wake's report, a codex hand-back; the jobs store's notifications) and the
  // frame that carried them, on disk for 24 h and restored into both stores when the frame comes back. A clear reaches
  // it through the ladder's door (`registerRedactor`, called by redactStash with the door's match + scope): an original
  // the match names, or a job notification of a cleared job (`scope.jobIds`), reads the sentence; a record whose
  // originals OR frame carried those words keeps only the frame's DIGEST — the echo is still recognised (`sameFrame`),
  // restored as the now-cleared originals, and the words leave the disk.
  /** Does any of these entries read the cleared sentence (a ladder entry's text / sender label, a job notification's
   *  text / name)? Asked when a delivery lands: such an entry was cleared while its post was on its way. */
  const readsCleared = (msg, jobs) => (msg || []).some((e) => e && (String(e.text || '').includes(CLEARED_TEXT) || String(e.fromName || '').includes(CLEARED_TEXT)))
    || (jobs || []).some((n) => n && (n.text === CLEARED_TEXT || n.jobName === CLEARED_TEXT));
  function sameFrame(rec, echoed, sha = null) {   // `sha`: the digest of a frame whose words its keeper has cleared (overOf)
    if (sha) return (typeof rec.text === 'string' ? frameSha(rec.text) : rec.textSha) === sha;
    if (typeof rec.text === 'string') return echoed.trim() === rec.text.trim();
    return typeof rec.textSha === 'string' && frameSha(echoed) === rec.textSha;
  }
  function redactDelivered(match, scope = {}) {
    if (memHeld()) {   // r3003 (c): HELD — the file's records are judged by this clear at the lift
      clearsHeld.push({ match, scope });
      if (clearsHeld.length > CLEARS_HELD_MAX) { clearsHeld.shift(); log.warn?.(`[stash] more than ${CLEARS_HELD_MAX} clears while the memory of delivered hand-overs is held — the oldest no longer reaches the file's records at the lift (its words stay on disk there until the record's 24 h end; they never reach an agent)`); }
      if (!clearsSaid) { clearsSaid = true; log.warn?.('[stash] a clear made while the memory of delivered hand-overs is held reaches its records in memory now and the file\'s at the lift — a restart before the read loses it: the file\'s records then keep the cleared words on disk until their 24 h end (they never reach an agent: every restore judges each original again)'); }
    }
    const ids = new Set(Array.isArray(scope && scope.jobIds) ? scope.jobIds.map(String) : []);
    const ask = (e) => { let r = null; try { r = typeof match === 'function' ? match(e) : null; } catch { r = null; } return r && typeof r === 'object' ? r : null; };
    let n = 0;
    for (const rec of delivered.values()) {
      let hit = false;
      for (const e of rec.msg || []) {
        const r = e && ask(e);
        if (!r) continue;
        if (typeof r.text === 'string') e.text = r.text;
        if (typeof r.fromName === 'string') e.fromName = r.fromName;
        hit = true;
      }
      for (const j of rec.jobs || []) {
        if (!j || !ids.has(String(j.jobId))) continue;
        j.jobName = CLEARED_TEXT; j.text = CLEARED_TEXT; hit = true;
      }
      // B-574d: while a hand-over waits for its record's landing the originals ARE the list's and the jobs' own entries — the clear's door
      // rewrote them a moment ago, so the match no longer names them: an original that reads the sentence takes the frame's words too
      if (!hit && typeof rec.text === 'string' && readsCleared(rec.msg, rec.jobs)) hit = true;
      // a SPENT record (restored: its originals are back in their stores) keeps only its frame — judged by the frame itself
      if (!hit && typeof rec.text === 'string') {
        if (ask({ source: 'agent', kind: 'notification', fromName: FROM_NAME, text: rec.text })) hit = true;
        else for (const id of ids) if (namesJob(rec.text, id)) { hit = true; break; }
      }
      if (!hit) continue;
      n++;
      if (typeof rec.text === 'string') { rec.textSha = frameSha(rec.text); delete rec.text; }
    }
    if (n) { clearsMade++; persistDelivered(); }
    else if (file && SW().pending(file)) clearsMade++;   // a record forgotten a moment ago still stands in the file: that write is waited for too (主开发 r15681; the list and the park the same way)
    return n;
  }
  /** B-574d: THE CLEAR'S ANSWER WAITS FOR THIS FILE TOO (record-clear.js whenStored): null = every clear made here is on disk; else
   *  `(answer) → …`, its landing told on the writer's synchronous road (a clear still waiting at the stop answers inside the exit's flush).
   *  The write is handed now, so without this the person read «cleared» while the words still stood in the file. Counted, never one flag:
   *  a landing that carries an earlier clear says nothing of one made since. HELD (the file not read), a clear reaches its records at the
   *  lift: whether they hold the words is not known, and nothing is written — «not on disk yet» is the answer, at once */
  let clearsMade = 0, clearsLanded = 0;
  const clearLanding = () => (file && clearsHeld.length && memHeld() ? (answer) => answer(false) : !file || clearsMade <= clearsLanded ? null : (answer, { press = false } = {}) => {
    const at = clearsMade, told = (ok) => { if (ok) clearsLanded = Math.max(clearsLanded, at); answer(!!ok); };
    try { SW().durable(file, { timeoutMs: 20000, press, answer: told }).catch(() => { }); } catch { told(false); }
  });
  // B-574d (lane lg-store-writes, 主开发 r15056) — THE MEMORY IS ONE STORE OF THE STORE WRITER, ON EVERY ROAD ('stash-handover.write', on the
  // writer's ANSWER LANE, as its two siblings the list and the park are): persistDelivered HANDS it at every act (urgent: the memory's next
  // write; the loop never waits), the bytes are made when the writer TAKES them (memory is the truth: a burst of acts is ONE write), 0600.
  // A failed write is SAID ONCE A SPELL with what memory holds, its heal once; the writer writes it again by itself (this module's own clock,
  // U3a's, is gone). HELD: refused — nothing is written over a file that could not be read; the lift writes. THE ORDER BETWEEN THE THREE
  // FILES IS KEPT BY LANDINGS: a hand-over delivered waits OFF the loop for its record's landing before the list, the park and the jobs'
  // file let go (finishHandOver); a restore's originals leave the record at the landing of the store that took them (U1, the moved2 cure 2)
  const SW = () => writer || require('../store-writer.js').storeWriter();
  let memFailing = null;   // {at, n, code}: a failing spell, said once
  const owedCounts = () => { let recs = 0, owe = 0; for (const r of delivered.values()) { recs++; if (r && r.msgOwed && Array.isArray(r.msg) && r.msg.length) owe++; } return { recs, owe }; };
  const memProduce = () => {
    if (memHeld()) throw Object.assign(new Error('stash-handover.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' });
    return JSON.stringify(Object.fromEntries(delivered));
  };
  const memWritten = (ok, err) => {
    if (ok) {
      if (memFailing) log.log?.(`[stash] the memory of delivered hand-overs is on disk again (${memFailing.n} failed write${memFailing.n === 1 ? '' : 's'} since ${new Date(memFailing.at).toISOString()})`);
      memFailing = null; return;
    }
    const code = (err && err.code) || 'an error';
    if (code === 'EHELD' || code === 'EDROPPED') return;   // the hold says itself; a write the writer DROPPED is made again by itself (r12547 F1), never «could not be saved»
    if (!memFailing) {
      memFailing = { at: now(), n: 0, code };
      const { recs, owe } = owedCounts();
      log.warn?.(`[stash] the memory of delivered hand-overs could not be saved to disk (${code}) — its ${recs} record${recs === 1 ? '' : 's'}${owe ? ` (${owe} owing the list their messages)` : ''} held in memory only: the store writer writes it again on its own clock, lost if VibeSpace restarts before it is written`);
    }
    memFailing.n++; memFailing.code = code;
  };
  /** HANDED: the memory's next write — the loop never waits. → false while HELD (memory keeps it; the lift writes) */
  function persistDelivered() {   // a declaration: the timed-store census reads its site by name (test-architecture §72)
    if (!file) return true;
    if (memHold && !memHold.writable('a write of the hand-over memory')) {   // HELD: never over a file that could not be read
      if (!heldNewSaid && delivered.size) { heldNewSaid = true; log.warn?.(`[stash] the memory of delivered hand-overs could not be read — ${delivered.size} record${delivered.size === 1 ? ' is' : 's are'} kept in memory only until it reads (a restart before then loses them: a frame handed back for one is then kept as one notice)`); }
      return false;
    }
    SW().dirty(file, { name: 'stash-handover.write', produce: memProduce, onWritten: memWritten, mode: 0o600, rank: 0, urgent: true, answers: true });
    return true;
  }
  /** row B-333c (主开发 r19514): THE CONVERSATIONS ARE DELETED: what was handed over to them in the last day goes, with the frames that carried it → how many; null: held unread (its caller keeps the debt) */
  function dropConversation(ids) {
    if (memHeld()) return null;
    const mine = [...delivered].filter(([, r]) => ids.includes(r.cid)).map(([id]) => id);
    for (const id of mine) delivered.delete(id);
    if (mine.length) persistDelivered();
    return mine.length;
  }
  /** the memory as it is NOW, on disk — waited for OFF the loop, bounded → Promise<boolean> (false while HELD, at a failed write, or still in
   *  flight at the bound) */
  const whenMemoryOnDisk = ({ timeoutMs = 3000 } = {}) => {
    if (!file) return Promise.resolve(true);
    if (memHeld()) return Promise.resolve(false);
    if (!SW().pending(file)) return Promise.resolve(true);
    return SW().durable(file, { timeoutMs }).then((ok) => !!ok, () => false);
  };
  /** read only — no view reads it yet (a Diagnostics row would; r6960); never sent to a producer */
  const memoryHealth = () => { const { recs, owe } = owedCounts(); return { durable: !memFailing && !memHeld() && !(file && SW().pending(file)), error: memFailing ? memFailing.code : null, held: memHeld(), failures: memFailing ? memFailing.n : 0, since: memFailing ? memFailing.at : null, records: recs, owing: owe }; };

  /** The TTL, then the count bound. Over the bound a SPENT record goes first (verify r5: it holds no originals — it
   *  only answers a second echo of the same frame), then the oldest; a LIVE record evicted by the bound is said by
   *  name — its frame, if it ever comes back, is kept as one notice under the injection's block budget, so the
   *  loss is a clip the log can trace, never a silence. A record READ FROM THE FILE is not too old before the start has asked it what it
   *  shows delivered (takeOutDelivered, B-574d): after a day's stop those entries were told again — nor while the LIST is held: it is asked at its lift */
  let proofAsked = true;
  const listHeld = () => { try { const d = getDeliver && getDeliver(); return !!(d && typeof d.stashHeld === 'function' && d.stashHeld()); } catch { return false; } };
  function forget() {
    const cut = now() - DELIVERED_TTL_MS;
    let n = 0;
    // a record still HOLDING a put-back's copy (jobsOwed — the moved2 cure 2) is never forgotten: it is the copy's only home
    const held = (rec) => !!(rec && ((rec.jobsOwed && rec.jobs && rec.jobs.length) || (rec.msgOwed && rec.msg && rec.msg.length)));   // U1: a record owing the list its messages too
    for (const [id, rec] of delivered) if (rec.at < cut && !held(rec) && (rec.restored || (proofAsked && !listHeld()))) { delivered.delete(id); n++; }
    if (delivered.size > DELIVERED_MAX) for (const [id, rec] of delivered) { if (delivered.size <= DELIVERED_MAX) break; if (rec.restored && !held(rec)) { delivered.delete(id); n++; } }
    while (delivered.size > DELIVERED_MAX) {
      let id = null; for (const [k, r] of delivered) if (!held(r)) { id = k; break; }
      if (id == null) break;
      const rec = delivered.get(id);
      delivered.delete(id); n++;
      log.warn?.(`[stash] hand-over ${id} (${rec && rec.cid}, ${(rec && (rec.msg.length + rec.jobs.length)) || 0} originals) forgotten by the ${DELIVERED_MAX}-record bound — a frame handed back for it is kept as one notice${rec && !rec.restored && (!proofAsked || listHeld()) ? '; what it delivered may be told again (this start had not asked it yet)' : ''}`);
    }
    return n;
  }
  if (delivered.size) proofAsked = false;
  if (forget()) persistDelivered();
  /** THE KEPT COPY IS DROPPED ONLY ON THE LANDING (lane lg-store-writes, the moved2 cure 2 — its must 1): the job notifications put
   *  back go through the jobs store's writer, so this memory keeps its copy (`jobsOwed`, on disk here) until the store holding
   *  them LANDS (jm.afterNotifsLanded — the step that cannot be undone rides the landing); a kill first ⇒ the next start puts
   *  the copy back (putBackHeld), never lost and never twice (restoreNotifs skips the same job at the same instant) */
  function keepUntilLanded(rec, jm) {
    if (!rec.jobs.length) { delete rec.jobsOwed; return; }
    rec.jobsOwed = true;
    if (!jm || typeof jm.afterNotifsLanded !== 'function') return;   // the jobs store not up yet: the start's pass puts it back
    const copy = rec.jobs;
    try { jm.afterNotifsLanded(() => { if (rec.jobs !== copy) return; rec.jobs = []; delete rec.jobsOwed; persistDelivered(); changed(); }); }
    catch (e) { log.warn?.(`[stash] the kept job notifications wait for the next start: ${(e && e.message) || e}`); }
  }
  /** A START PUTS BACK EVERY COPY STILL HELD (the moved2 cure 2): a record whose put-back had not landed when the last process
   *  stopped — its job notifications go back into the jobs store (by job and instant, no duplicate) and ride that landing again.
   *  The jobs store comes up after this module: asked again each second, a minute at most, said when it never came. */
  function putBackHeld(tries = 0, only = null) {
    const held = [...delivered.values()].filter((r) => r && r.jobsOwed && r.jobs.length && (!only || only.has(r)));
    if (!held.length) return;
    const jm = jobsReady();
    if (!jm || typeof jm.restoreNotifs !== 'function') { if (tries < 60) schedule(() => putBackHeld(tries + 1, only), 1000); else log.warn?.(`[stash] ${held.length} hand-over cop${held.length === 1 ? 'y' : 'ies'} of job notifications still held — the jobs store never came up; kept for the next start`); return; }
    let n = 0;
    for (const rec of held) { n += jm.restoreNotifs(rec.cid, rec.jobs); keepUntilLanded(rec, jm); }
    log.log?.(`[stash] the last process stopped before ${held.length} hand-over put-back(s) landed — ${n} job notification(s) put back (none twice)`);
    changed();
  }
  if (delivered.size) schedule(() => putBackHeld(0), 0);
  /** B-574d U1 (lane lg-store-writes, 主开发 r6888) — THE ORDER BETWEEN THE DELIVERY'S FILES: a restore puts a hand-over's originals back
   *  in the list of messages waiting (msg-stash.json); this record lets them go only on THAT list's landing (deliver.whenStashLanded),
   *  owed meanwhile (`msgOwed`, on disk here). A kill first ⇒ the next start puts them back (putBackMsgOwed), never twice (the list
   *  skips an entry whose id it holds), never lost */
  function keepMsgUntilLanded(rec, copy, d) {
    rec.msgOwed = true;
    const letGo = (now) => { if (rec.msg !== copy) return; rec.msg = []; delete rec.msgOwed; if (!now) { persistDelivered(); changed(); } };
    if (!d || typeof d.whenStashLanded !== 'function') { letGo(true); return; }
    d.whenStashLanded(letGo);
  }
  function putBackMsgOwed(tries = 0, only = null) {
    const owed = [...delivered.values()].filter((r) => r && r.msgOwed && Array.isArray(r.msg) && r.msg.length && (!only || only.has(r)));
    if (!owed.length) return 0;
    const d = getDeliver && getDeliver();
    if (!d || typeof d.restoreStash !== 'function') { if (tries < 60) schedule(() => putBackMsgOwed(tries + 1, only), 1000); else log.warn?.(`[stash] ${owed.length} hand-over record${owed.length === 1 ? '' : 's'} still owe the list their messages and the delivery never came up — kept here until the next start`); return 0; }
    let n = 0, skipped = 0;
    // r6893 (1): an original a LATER hand-over already delivered from memory (its record holds the same id, not restored) is not put back;
    // one a turn's own injection took from memory before this start is not seen here — it may come a second time (a duplicate, never a loss).
    // LATER by its own instant: an EARLIER unrestored record (a kill before its claim landed: told again, then handed back) proves nothing here
    const deliveredLater = (rec) => { const ids = new Set(); for (const r of delivered.values()) if (r !== rec && !r.restored && r.at > rec.at && Array.isArray(r.msg)) for (const m of r.msg) if (m && m.sid) ids.add(m.sid); return ids; };
    for (const rec of owed) { const copy = rec.msg, later = deliveredLater(rec), back = copy.filter((m) => !(m && m.sid && later.has(m.sid))); skipped += copy.length - back.length; if (back.length) { const c0 = typeof d.stashCount === 'function' ? d.stashCount(rec.cid) : null; const k = d.restoreStash(rec.cid, back, { keptBy: 'handover' }); n += c0 != null ? Math.max(0, d.stashCount(rec.cid) - c0) : k; } keepMsgUntilLanded(rec, copy, d); }   // r6934 (1): what was really PUSHED (the list's own count before and after; it skips an id it holds)
    persistDelivered(); changed();
    const heldNow = typeof d.stashHeld === 'function' && !!d.stashHeld();
    // r6934 (3): «may come a second time» only when one WAS put back — an original a turn of the last life took (the list held or failing
    // is why it was owed) comes again only if it is pushed here; nothing pushed, nothing comes twice
    log.log?.(`[stash] the last process stopped before ${owed.length} restore${owed.length === 1 ? '' : 's'} landed in the list — ${n} message${n === 1 ? '' : 's'} put back${heldNow ? ' into memory (the list is held: on disk at its lift)' : ''} (none the list already holds)${skipped ? `, ${skipped} not (a later hand-over delivered ${skipped === 1 ? 'it' : 'them'})` : ''}${n ? '; one a turn of the last life took from memory may come a second time' : ''}`);
    return n;
  }
  if (delivered.size) schedule(() => putBackMsgOwed(0), 0);
  /** B-574d (lane lg-store-writes, 主开发 r15056 (6)) — THE RECORD ON DISK IS THE PROOF OF DELIVERY: a process killed after a hand-over's record
   *  landed and before the list's or the jobs' drain did left the entries there under that hand-over's CLAIM; the start released the claim
   *  and they were told a second time. Now what an UNRESTORED record names leaves: the list's entry by its own id (`sid`), a job's notice by
   *  its job and instant — never by text; an entry whose id the record does not hold stays. AND ONLY WHERE THAT STORE'S FILE STILL HELD THE
   *  HAND-OVER'S OWN CLAIM (its `releasedAtBoot`): a frame handed back puts its originals back with NO claim, and the record's own mark may be
   *  the write that did not land — an unrestored record then names entries that wait again, never told: by the id alone they would be lost.
   *  No claim in the file (it never landed, or the drain or the put-back did) = nothing is taken. Taken from the queues as they are
   *  (`takeTold`), never through a view that keeps some back now. Asked at the start, at the list's lift, at this memory's, and when the jobs
   *  engine has read both its files (after the hub listens; a file held then: at its lift) */
  function takeOutDelivered() {
    const d = getDeliver && getDeliver(), jm = jobsReady();
    const proven = [...delivered].filter(([, r]) => r && !r.restored);
    if (!proven.length) return 0;
    const claimed = (store, cid, id) => Array.isArray(store.releasedAtBoot) && store.releasedAtBoot.some((x) => x && x.cid === cid && Array.isArray(x.ids) && x.ids.includes(id));
    let msgs = 0, notices = 0; const by = [];
    for (const [id, rec] of proven) {
      let k = 0;
      if (rec.msg.length && d && typeof d.takeTold === 'function' && claimed(d, rec.cid, id)) {
        const took = d.takeTold(rec.cid, new Set(rec.msg.map((m) => m && m.sid).filter(Boolean)));
        if (took.length) { noteChannelsHandedOver(rec.cid, took); msgs += took.length; k += took.length; }
      }
      if (rec.jobs.length && jm && typeof jm.takeTold === 'function' && claimed(jm, rec.cid, id)) {
        const took = jm.takeTold(rec.cid, new Set(rec.jobs.map((n) => n && `${n.jobId}\u0000${n.ts}`)));
        notices += took.length; k += took.length;
      }
      if (k) by.push(id);
    }
    if (by.length) {
      log.log?.(`[stash] the last process stopped before ${by.length} delivered hand-over${by.length === 1 ? '' : 's'} left the waiting lists (${by.join(', ')}) — ${msgs} message${msgs === 1 ? '' : 's'} and ${notices} job notice${notices === 1 ? '' : 's'} its record shows delivered taken out, not told again`);
      changed();
    }
    return msgs + notices;
  }
  /** …the list's now, the jobs' once their engine has read both its files (its own door: now when it has, else at that read) — the records
   *  read from the file are asked by then, and age from there (forget) */
  const takeOutAtReads = () => {
    const last = () => { if (closed) return; takeOutDelivered(); proofAsked = true; if (forget()) persistDelivered(); };
    const jm = jobsReady();
    if (!jm || typeof jm.afterRead !== 'function') { last(); return; }
    takeOutDelivered();
    jm.afterRead(last, { notices: true });
  };
  if (delivered.size) schedule(() => takeOutAtReads(), 0);
  /** r3003 (c): THE KEPT FRAMES (a frame handed back while this memory was held, `about.handover`): the stash gate keeps them while
   *  held — neither handed out nor changed (B-f276's keep: the wake's claim waits) — and lets them through once it reads */
  const echoGate = (cid, e) => (e && e.about && typeof e.about.handover === 'string' && memHeld() ? { keep: true } : null);
  { const d0 = getDeliver(); if (d0 && typeof d0.registerStashGate === 'function') d0.registerStashGate(echoGate); else schedule(() => { const d = getDeliver(); if (d && typeof d.registerStashGate === 'function') d.registerStashGate(echoGate); }, 0); }
  /** row B-8893: a record of delivery keeps the id its frame went out under; the agent's wrapper hands the frame back under the one the conversation has now */
  const ofNow = (rec, cid) => rec.cid === cid || nowOf(rec.cid, Number(rec.since) || rec.at) === cid;   // `since`: when it was claimed, for its id may have changed while it was posted
  /** every kept frame judged again (the memory reads): its hand-over remembered, the frame its own and not restored yet ⇒ the
   *  ORIGINALS restored (each as itself), THEN the kept frame taken out; its own and already restored ⇒ a second echo, handled as the
   *  release handles one (taken out, never handed out); else it goes as itself (its mark dropped, on disk too) — said.
   *  r3772 (must 1): two echoes kept while held (or an earlier life's two copies) gave the originals back AND handed the frame out —
   *  the same messages and job results twice. (must 2): the frame was taken out BEFORE its originals were restored, with no catch: a
   *  throw left the frame out and only some originals back; now a throw leaves the frame as itself (never lost), said by a count.
   *  (should) a readable start whose deliver is not wired yet asks again each second, a minute at most */
  function settleEchoes(tries = 0) {
    const d = getDeliver();
    if (!d || typeof d.stashCids !== 'function' || typeof d.stashEntries !== 'function') {
      if (closed) return 0;
      if (tries < 60) schedule(() => settleEchoes(tries + 1), 1000); else log.warn?.('[stash] the kept frames of hand-overs could not be judged — the deliver ladder never came up; they wait for the next start');
      return 0;
    }
    let n = 0, again = 0, failed = 0, unmarked = 0;
    for (const cid of d.stashCids()) {
      for (const e of d.stashEntries(cid).filter((x) => x && x.about && typeof x.about.handover === 'string' && !x.ho)) {
        const id = e.about.handover, rec = delivered.get(id), text = String(e.text || '');
        const sha = e.about.sha || null, ours = !!rec && ofNow(rec, cid) && sameFrame(rec, text, sha);
        if (ours && rec.restored) {
          if (typeof d.drainStash === 'function') d.drainStash(cid, new Set([e]));
          again++;
          log.log?.(`[stash] ${cid}: the frame kept for hand-over ${id} came back again — already restored (${rec.restored}): taken out, not handed out`);
        } else if (ours) {
          let k = 0, threw = null;
          try { k = restoreHandedOver(cid, text, { kind: e.kind || null, maybe: !!e.held && e.held.unanswered === true, over: sha ? { id, sha } : null, held: e.held && e.held.capHeld ? e.held : null }); } catch (err) { threw = err; }
          if (threw) {
            failed++;
            if (!rec.restored) rec.restored = -1;   // spent: a later echo of the frame never restores a part twice
            persistDelivered();   // r3995 (should): …and on disk, so a restart never restores it again
            delete e.about; unmarked++;
            log.warn?.(`[stash] ${cid}: the originals of hand-over ${id} could not all be restored (${(threw && threw.message) || threw}) — the kept frame goes as itself, never lost`);
          } else if (k > 0) {
            if (typeof d.drainStash === 'function') d.drainStash(cid, new Set([e]));
            log.log?.(`[stash] ${cid}: the frame kept for hand-over ${id} while the memory was held — ${k} original${k === 1 ? '' : 's'} restored, each as itself, then the frame taken out`);
          } else {
            delete e.about; unmarked++;
            log.log?.(`[stash] ${cid}: the frame kept for hand-over ${id} while the memory was held — none to restore: it goes as one notice`);
          }
        } else { delete e.about; unmarked++; log.log?.(`[stash] ${cid}: the frame kept for hand-over ${id} — ${rec ? 'not its frame' : 'not remembered after the read either'}: it goes as itself`); }
        n++;
      }
    }
    if (unmarked && typeof d.flush === 'function') { try { d.flush({ stop: false }); } catch (err) { log.warn?.(`[stash] the kept frames' marks could not be dropped on disk: ${(err && err.message) || err}`); } }   // the mark dropped in memory is dropped on disk too
    if (failed) log.warn?.(`[stash] ${failed} kept frame${failed === 1 ? '' : 's'} whose originals could not all be restored — each goes as itself`);
    if (again) log.log?.(`[stash] ${again} kept frame${again === 1 ? '' : 's'} echoed again after the restore — taken out, none handed out`);
    if (n) changed();
    return n;
  }
  if (file && !memHeld()) schedule(() => settleEchoes(), 0);   // an earlier life's kept frames whose lift never came: judged at a readable start
  /** the hold LIFTED: the file's records (null: torn bytes kept aside — none), memory's after them (memory's record wins on an id),
   *  the clears made while held, the bounds, ONE write handed (a kept frame restored after it rides the same one or the next; a dropped mark is the
   *  list's own write — settleEchoes' d.flush); the file's put-backs of job notifications put back; the kept frames judged */
  function liftMemory(v, facts) {
    const mine = new Set(delivered.keys());
    const ids = v ? loadRecords(v, mine) : [];
    if (ids.length) { const all = [...delivered]; delivered.clear(); for (const [id, r] of all) if (!mine.has(id)) delivered.set(id, r); for (const [id, r] of all) if (mine.has(id)) delivered.set(id, r); }   // the file's first, memory's after them
    for (const c of clearsHeld.splice(0)) { try { redactDelivered(c.match, c.scope); } catch (e) { log.warn?.(`[stash] a clear made while the hand-over memory was held could not reach its records: ${(e && e.message) || e}`); } }
    if (ids.length) proofAsked = false;   // B-574d: asked below (takeOutAtReads), then they age
    forget();
    persistDelivered();
    heldNewSaid = false; clearsSaid = false;
    const owed = new Set(ids.map((id) => delivered.get(id)).filter((r) => r && r.jobsOwed && r.jobs.length));
    if (owed.size) schedule(() => putBackHeld(0, owed), 0);
    const msgOwed = new Set(ids.map((id) => delivered.get(id)).filter((r) => r && r.msgOwed && r.msg.length));   // U1: a restore owed to the list, too
    if (msgOwed.size) schedule(() => putBackMsgOwed(0, msgOwed), 0);
    log.log?.(`[stash] the memory of delivered hand-overs read again: ${facts && facts.setAside ? `torn bytes, kept aside as ${facts.setAside} — no earlier record could be read` : `${ids.length} record${ids.length === 1 ? '' : 's'} back`}${mine.size ? `, ${mine.size} made meanwhile after them` : ''}`);
    takeOutAtReads();   // B-574d: what the file's unrestored records name, before a kept frame gives originals back
    settleEchoes();
    changed();
  }
  /** Hand the whole stash over now — ONE message through the ladder, reason `stash-handover`. */
  async function handOver(webuiId, { auto = false, pressed = null, passed = null } = {}) {   // `passed`: takes the entries it passed by (never in the answer: a press's goes to the page)
    const s = activeSessions && activeSessions.get(String(webuiId));
    if (!s) return { ok: false, code: 'no_session', error: 'no such live session' };
    const cid = ownCidOf(s);   // B-6721: a pending fork (its parent's id) has no conversation of its own yet — never the parent's hand-over
    if (!cid) return { ok: false, code: 'no_conversation', error: 'this session has no conversation yet' };
    if (closed) return { ok: false, code: 'restarting', error: 'the server is restarting — the notices keep waiting for the agent’s next turn' };
    const cur = inflight.get(cid);
    if (cur && passed) passed.push(...(cur.passed || []));   // the running one took what was free: what IT passed by is this road's to come back for
    if (cur) return { ok: false, code: 'in_flight', error: `a hand-over for this conversation is already in progress (${cur.id}, started ${Math.max(0, now() - cur.at)} ms ago)`, id: cur.id, since: cur.at };
    const id = mint();
    const rec = { id, at: now(), since: stampOf(cid), p: null, passed: passed || [], sent: false };   // `sent`: its frame was handed to the ladder
    inflight.set(cid, rec);
    changed();   // the fact says `inFlight` to every client
    rec.p = handOverNow(s, cid, id, { auto, pressed, passed: rec.passed, sends: () => { rec.sent = true; } });
    let r = null;
    try { return (r = await rec.p); } finally { const to = nowOf(cid, rec.since); if (to !== cid) await goneAlong(); if (inflight.get(cid) === rec) inflight.delete(cid); handOverEnded(to, r || (rec.sent ? { threw: true } : null), rec.passed, rec.at); changed(); }   // it threw: behind its frame that one may have landed, before it nothing went and what was owed stays
  }
  /** THE TWO HALVES OF A HAND-OVER (piece 7 split them so a resumed conversation's hand-over is the SAME road): PREPARE reads
   *  both stores BY CONVERSATION (no live session needed), renders what a frame would carry and CLAIMS it — the `ho:<id>`
   *  stamp, handed to both stores' writer — and POST waits for that to land (claimLanded, bounded), sends ONE frame through
   *  the ladder, drains exactly what went out and releases the claims (also on a refusal). */
  const callsUrgent = (x) => !!(x && x.urgent && !x.plain);   // row B-8c64: what its sender calls urgent, and no person took the word from since it lies there
  function prepareHandOver(cid, id) {
    const d = getDeliver();
    if (!d || typeof d.deliverToConversation !== 'function') return { ok: false, code: 'unavailable', error: 'the delivery ladder is not wired on this instance' };
    const jm = jobsReady();
    // r3003 (a): the stash HELD — refused BY NAME (never «nothing is waiting»: its entries wait unread, handed over once it reads)
    if (d && typeof d.stashHeld === 'function' && d.stashHeld()) return { ok: false, code: 'msg_stash_unread', status: 503, error: d.stashUnreadWords() };
    const { msg: stashed, jobs, retry, passed } = entriesOf(cid);   // passed: what it leaves to another answer
    const msg = [...retry, ...stashed];   // a parked notification rides the same frame — the oldest wait first
    const left = leftTo.get(cid); if (left) msg.sort((a, b) => left.has(a) - left.has(b));   // what was passed by and is free again fits first (the budget keeps the end): the frame that comes back for it carries it
    if (retry.some((v) => callsUrgent(v._retry))) msg.sort((a, b) => callsUrgent(a._retry) - callsUrgent(b._retry));   // row B-8c64: …and before that an urgent one: this frame's turn is started for it
    if (!msg.length && !jobs.length) {   // nothing of it is free: what waits is in another answer's hands — that is no «nothing waits», and nothing is posted
      const claimed = passed.length + (typeof d.retryEntries === 'function' ? d.retryEntries(cid).filter((e) => e && e.ho).length : 0);
      if (claimed) return Object.defineProperty({ ok: false, code: 'in_flight', claimed, error: `what waits for this conversation (${claimed}) is in an answer already on its way to it — it waits again if nobody confirms that answer` }, 'passed', { value: passed });   // for the road that asked: in no copy of this answer, and none that goes to the page
    }
    if (!msg.length && !jobs.length) return { ok: false, code: 'nothing_waiting', error: 'nothing is waiting for this conversation', kept: d && typeof d.stashKeptCount === 'function' ? d.stashKeptCount(cid, { lifts: true }) : 0 };   // B-f276 1a: entries KEPT (their reach cannot be judged now) are not nothing — the wake's line waits for them
    const pm = msg.length ? renderMsgStash(msg, roomOf(msg)) : { text: '', shown: [], rest: [] };
    const shownParked = pm.shown.filter((e) => e && e._retry);
    const shownStashed = pm.shown.filter((e) => e && !e._retry);
    // WHY THEY WAITED (R4): the held kinds of everything this frame carries, ONE sentence on the card's head
    const why = S.heldWhyOf([...pm.shown.map((e) => S.heldKeyOf(e && e.held)), ...jobs.map((n) => S.heldKeyOf(n && n.held))].filter(Boolean));   // verify r2: a may-have-landed entry names a possible repeat
    // >2 job results: the untruncated history goes to the read file too (the injection's rule) — an elided middle points at it
    let spillPath = null;
    if (jobs.length > 2 && jm && typeof jm.spillNotifs === 'function') { try { spillPath = jm.spillNotifs(cid, jobs) || null; } catch { spillPath = null; } }
    const jobsText = jobs.length ? renderNotifStash(jobs, { budget: 4096, spillPath }) : '';
    const text = [pm.text, jobsText].filter(Boolean).join('\n\n');
    if (!text) return { ok: false, code: 'nothing_waiting', error: 'nothing is waiting for this conversation' };
    const n = pm.shown.length + (jobsText ? jobs.length : 0);
    const held = pm.rest.length + passed.length;   // past its budget, and in another answer's hands
    // THE CLAIM: what this hand-over is about to deliver is spoken for — the injection's full drain leaves it; the
    // stamp is handed here, and the post waits for it to be on disk (claimLanded: what goes on past the bound is said there)
    const releases = [];
    if (shownStashed.length && typeof d.claimStash === 'function') releases.push(d.claimStash(cid, shownStashed, id));
    const parkClaim = shownParked.length && typeof d.claimRetry === 'function' ? d.claimRetry(cid, shownParked, id, { handed: true }) : null;   // the park's timer skips a claimed entry; handed: the post waits for its landing off the loop (claimLanded)
    if (parkClaim) releases.push(parkClaim);
    if (jobsText && jm && typeof jm.claimNotifs === 'function') releases.push(jm.claimNotifs(cid, jobs, id));
    return { ok: true, at: stampOf(cid), d, jm, text, n, held, passed, why, pm, shownStashed, shownParked, parkClaim, jobs, jobsText, releases, words: wordsOf({ shownStashed, shownParked, jobs }) };
  }
  /** the words and the sender names of what a claim holds, AS THEY STAND in their stores (a clear rewrites these very entries in place) */
  /** whose words the turn starts with, for the turn log: of several, the oldest one's sender (a job's notice: that job) */
  function starterIn({ shownStashed = [], shownParked = [], jobs = [] }) {
    const l = [...shownStashed.map((e) => ({ at: e.ts, by: e.starter })), ...shownParked.map((v) => { const e = v._retry || v; return { at: e.saidAt || e.firstAt, by: e.starter }; }), ...jobs.map((x) => ({ at: x.at || x.ts, by: { kind: 'job', id: x.jobId || null, name: x.jobName || null } }))].filter((x) => x.by).sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));
    return l.length ? { starter: l[0].by } : {};
  }
  function wordsOf({ shownStashed, shownParked, jobs }) { return JSON.stringify([...shownStashed, ...shownParked.map((v) => v._retry || v)].map((e) => [e.text, e.fromName]).concat(jobs.map((n) => [n.text, n.jobName]))); }
  const wordsMoved = (prep) => typeof prep.words === 'string' && wordsOf(prep) !== prep.words;
  /** the places whose lift a refusal waits for (B-b189) ride the answer for the hub's own roads alone (what is owed here, a wake's line): not
   *  enumerable, so no page is sent them */
  const withPlaces = (places, out) => (places ? Object.defineProperty(out, 'places', { value: places }) : out);
  /** The ladder answered `r` for `frame`: a refusal answers by name (the stash exactly as it was); a delivery drains exactly
   *  what went out and remembers the frame. The CALLER spells its own ladder call — the reason literal on that very line (the
   *  spend census pairs a site with the literal it reads there) — and releases the claims in its `finally`. */
  async function finishHandOver(cid, id, prep, frame, r) {   // (async — the census cure's finding 11: its reply may wait for the drained notices' landing)
    const urgent = r && r.ok && r.queued && r.queuedId ? (prep.jobs || []).filter((x) => x && x.urgent && x.rt) : [], d0 = urgent.length ? getDeliver() : null; if (d0 && typeof d0.urgentBehind === 'function') d0.urgentBehind(cid, r.queuedId, urgent[0].urgent, urgent.map((x) => x.rt));   // row B-8c64: its program put them behind the turn that runs there: given to it, and not heard yet
    const { d, jm, held, shownStashed, shownParked, jobs, jobsText } = prep;
    {
      if (r && (r.ok || r.unanswered || (r.phase === 'write' && r.reason === 'timeout'))) stillLeft(nowOf(cid, prep.at), prep.passed || [], id);   // written and never answered: it may have landed, as the wake chain's own rule says; a socket that closed mid-write left nothing
      if (!r || !r.ok) {
        if (r && (r.unanswered || r.phase === 'write')) for (const e of shownStashed) if (e.ref || (e.about && e.about.wake === true && sentUnanswered(r))) e.wentOut = true;   // B-0ec4: it may have landed — a sender that takes the words back later is told so (written with the claim's release), and a channel's wake owed to its lift counts for good (settleOwed)
        if (r && r.refused === 'spend') return withPlaces(r.places, { ok: false, code: 'spend_refused', id, error: r.reason || 'the spend ceiling refused this turn', why: r.why || null, retryAfter: r.retryAfter || 0, identity: r.identity || null, cap: r.cap == null ? null : r.cap, ...(r.capUnset ? { capUnset: true } : {}), ...(r.pool ? { pool: String(r.pool).slice(0, 80) } : {}) });
        if (r && (r.refused === 'wrapper-no-steer' || r.refused === 'no-wake')) return { ok: false, code: 'held_for_next_turn', id, error: r.reason || 'held for the conversation’s next prompt' };
        if (r && r.code === 'inbox_not_open') return { ok: false, code: 'inbox_not_open', id, error: r.reason || 'its inbox did not open on its machine' };
        if (r && r.code === 'registry_unread') return { ok: false, code: 'registry_unread', id, error: r.reason || 'its machine could not read its conversations\' registry' };   // B-95fc follow-up: said by name   // B-95fc U2: the machine's wait ran out (nothing posted, nothing charged)
        // EVERY road's hand-over ends here (the chain, a resumed wake's, a turn's end, a press): a frame that WENT with no verdict (its write
        // timed out here, or a paired machine's answer was lost) MAY have been read — its job notices say so from here on, in their own file,
        // and are owed no wake any more: no chain, no new session, no next start posts them again by itself (a second billed turn for one
        // notice); a prompt or a later frame carries them
        const unanswered = sentUnanswered(r);
        if (unanswered && jobsText && jm && typeof jm.noteUnanswered === 'function') jm.noteUnanswered(cid, jobs);
        if (unanswered && shownParked.length && typeof d.noteRetryUnanswered === 'function') d.noteRetryUnanswered(cid, shownParked);   // a parked one keeps its own table: its next try says that it may be a repeat
        return { ok: false, code: 'unreachable', id, error: (r && r.reason) || 'the agent could not be reached — the notices keep waiting for its next turn', phase: (r && r.phase) || null, unanswered };   // B-6721: a frame written before a timeout, or a device's post sent and never answered, may have landed
      }
      // DELIVERED. THE RECORD OF DELIVERY IS HANDED FIRST (B-574d, 主开发 r15056), with the originals: the entries themselves, still standing
      // CLAIMED in the list, the park and the jobs' file (the claim is the holding form: a typed turn passes them by, a second press is
      // refused, the cap never takes one). The hand-over waits OFF the loop for that record's landing, bounded (recordLanded), and only
      // then do the three let go — so, ONCE THAT RECORD LANDED, a kill at any step leaves the originals in their own files, in the record, or
      // in both: with the record on disk the next start takes them out (takeOutDelivered; a parked one it lists as «may have landed»), without
      // it they wait again (a repeat, free, never a loss). Past the bound (a stalled or refused write) the three let go all the same: they WERE
      // delivered, and a frame handed back is restored from memory — only a kill before the write lands leaves it one notice (recordLanded says it)
      // a parked entry leaves the park (its hold given back — this hand-over billed its own turn) and is remembered as
      // a plain entry: a frame that comes back restores it as a WAITING notice, never as one still being retried. Its id is the one its fall
      // into the list would give it (`p-<park id>`, r9915): the same message put back AND fallen after a kill stands in the list once
      const parkedAsPlain = shownParked.filter((v) => v._retry).map((v) => ({ e: v._retry, mark: v.held && v.held.unanswered === true ? { maybeDelivered: true, unanswered: true } : {} })).map(({ e, mark }) => ({ source: 'agent', ...(e.id != null && String(e.id) ? { sid: `p-${String(e.id).slice(0, 80)}` } : {}), kind: e.kind, fromName: e.fromName || null, text: e.text, ts: Number(e.saidAt) || e.firstAt, held: { kind: 'not-reachable', attempts: (e.attempts || []).length, ...mark }, ...standsOf(e) }));
      // the exact frame the ladder wrote (headed as a notification) — the wrapper echoes it verbatim, and equality is
      // what makes a frame OURS (verify r3: a tag alone is a string a peer can write)
      const rec = { cid, msg: [...parkedAsPlain, ...shownStashed], jobs: jobsText ? jobs.slice() : [], since: prep.at, at: now(), text: vibespaceNoticeText(frame) };
      delivered.set(id, rec);
      // "CLEAR CONTENT…" (lane-redact verify r3, reproduced): a clear that landed WHILE the post was on its way rewrote
      // these very entries in their stores (both doors ran before this record existed, so `redactDelivered` had nothing
      // to touch) — yet the frame the ladder wrote still carried the words. An entry that reads the sentence now was
      // cleared mid-flight: the record keeps the frame's DIGEST only (the echo is still recognised — `sameFrame`).
      if (readsCleared(rec.msg, rec.jobs)) {
        rec.textSha = frameSha(rec.text); delete rec.text;
        if (wordsMoved(prep)) log.log?.(`[stash] ${cid}: hand-over ${id} was on its way when a clear reached its entries — the frame is remembered by its digest only (the words it carried reached the agent as a turn)`);
      }
      forget();
      persistDelivered();
      if (rec.jobs.length && jm && typeof jm.noteHandedOver === 'function') { try { jm.noteHandedOver(cid, frame); } catch { } }   // B-6721: the engine's 30 s floor counts this delivery (from the post, not from the record's landing)
      if (rec.msg.length || rec.jobs.length) await recordLanded(cid, id);
      // THE SAME FRAME HANDED BACK INSIDE THAT WAIT (the wrapper's ok:false): restoreHandedOver marked the record restored and gave the
      // entries back — they stand in the list and the jobs' file, their claims gone, and WAIT AGAIN: a drain now would lose them. Only
      // the park lets its copy go (the list took the plain one). Not delivered, and never posted again by itself (`cameBack`)
      const back = !!rec.restored;
      const tookParked = shownParked.length && typeof d.retryTake === 'function' ? d.retryTake(cid, new Set(shownParked), { via: 'hand-over', lane: r.lane || null, behind: r.queued && r.queuedId ? { queued: true, queuedId: r.queuedId } : null }) : [];
      if (back) { changed(); return { ok: false, code: 'unreachable', id, cameBack: true, error: 'the agent handed the message back undelivered — the notices wait for its next turn' }; }
      // take exactly what went out; what arrived meanwhile keeps waiting
      const tookStashed = shownStashed.length ? d.drainStash(cid, new Set(shownStashed), { by: 'hand-over' }) : [];
      noteChannelsHandedOver(cid, tookStashed);
      const tookJobs = jobsText && jm ? jm.drainNotifs(cid, new Set(jobs)) : [];
      const out = { ok: true, id, delivered: tookParked.length + tookStashed.length + tookJobs.length, held, lane: r.lane || null, steered: r.steered === true, remaining: S.summarize(allWaiting(cid)) };
      // THE HAND-OVER HOLDS ITS REPLY BEHIND THE JOBS' DRAIN'S LANDING (the census cure's hunt, finding 11 — 主开发 19:44Z): the job
      // notices it drained are not on disk at the writer's bound ⇒ the reply waits for them (bounded); still not ⇒ the reply says so, as a
      // fact (`drainOnDisk: false`) and never as `notOnDisk` (主开发 r15167): the page's words for that say a restart undoes the act, and a
      // restart hands nothing over again — the record of delivery is on disk already (above); nothing is left for the person to do.
      // The LIST's drain and the park's leave are handed (U3b, U4) and not waited for: the same record covers them
      if (tookJobs.length && tookJobs.landed === false && typeof jm.whenNotifsLanded === 'function') {
        // the writer's own bound answers; a timer of our own beside it (a writer that never answers a bound never holds the reply for good;
        // NOT unref'd: the reply is awaited — an unref'd timer let a process with nothing else alive end with the hand-over unanswered)
        let raceT = null, L = null;   // (the move check's small 2 + its read's should: our own timer is cleared however the race ends — a landing, a bound, a rejection)
        try { L = await Promise.race([jm.whenNotifsLanded({ timeoutMs: handoverLandMs }), new Promise((r) => { raceT = setTimeout(() => r({ landed: false }), handoverLandMs + 50); })]); }
        catch { L = { landed: false }; }
        finally { if (raceT) clearTimeout(raceT); }
        if (!(L && L.landed)) { changed(); return { ...out, drainOnDisk: false }; }
      }
      changed();
      return out;
    }
  }
  /** R4 (lane owner-press-attended): a channel block a refused wake left in the list reached the agent — its row's «last wake held» clears
   *  now (the channels engine stamps that wake `handedOverAt`), not at the rule's next successful wake */
  function noteChannelsHandedOver(cid, took) {
    const q = { cid, upTo: -1, sids: new Map((took || []).filter((e) => e && waitsForLift(e.sid)).map((e) => [e.sid, 0])) }, stamped = () => { lifting.delete(q); };   // one that a lift sent is said to go until its row has the stamp, never «held» for the length of a write
    try { const ch = getChannels(); if (ch && typeof ch.noteHandedOver === 'function') { lifting.add(q); ch.noteHandedOver(cid, took).finally(stamped).catch((e) => log.warn?.(`[stash] ${cid}: the channels row could not take the hand-over — ${(e && e.message) || e}`)); } } catch { stamped(); }
  }
  /** B-574d (主开发 r15056): a hand-over's RECORD on disk before anything lets its originals go — waited for off the loop, at most the
   *  claim's own bound. Not landed by then (a slow storage, a failed write): said, and what it delivered is let go all the same (it WAS
   *  delivered); the record lands by itself. HELD: memory only, said once a hold (persistDelivered) → landed */
  async function recordLanded(cid, id) {
    let ok = false;
    try { ok = await whenMemoryOnDisk({ timeoutMs: claimLandMs }); } catch { ok = false; }
    if (!ok && !memHeld()) log.warn?.(`[stash] ${cid}: the record of hand-over ${id} ${memFailing ? `could not be written (${memFailing.code})` : `is not on disk within ${Math.round(claimLandMs / 100) / 10} s`} — held in memory, written by itself; what it delivered leaves the waiting lists all the same; a frame handed back after a crash before it lands is kept as one notice`);
    return ok;
  }

  /** B-574d U3b (lane lg-store-writes, 主开发 r7856): THE CLAIM IS HANDED to the store writer — the loop never waits on it — and THE POST
   *  WAITS OFF THE LOOP for its landing, bounded (R2: claimLandMs, 3 s): the stamp is on disk before the frame leaves (verify r2). Not on
   *  disk by the bound (a slow storage, a failed write, the list held): said as a claim that could not be written always was, and the post
   *  goes on — a crash before it lands delivers the entries again at the next start: a duplicate, never a loss (they ride the next prompt, free).
   *  B-574d SET TWO (主开发 r15056, point 5): A PARKED ENTRY'S CLAIM IS THE OTHER LAW (r9100's) — the park posts by itself, so a crash after the
   *  post and before that claim is on disk posts the entry again at the next start, BILLED. Not landed inside the same bound: NOTHING IS
   *  POSTED, everything keeps waiting (the releases run in the caller's `finally`), and the press is told (`claim_not_saved`). The park held
   *  unread posts: its entries are in memory only. All waits run beside each other, one bound. → null: post | the refusal
   *  A JOB'S NOTICE (主开发 r17823) is under the one law or the other: owed a WAKE, or a copy whose original still lies in the park, it is posted by itself after a crash, billed ⇒ the
   *  park's (the next look asks again, for as long as the disk refuses: heldByDisk); any other rides the next prompt, free ⇒ the list's
   *  A CLEAR MADE BEFORE THE FRAME LEFT REACHES IT (B-574d, r15177's law at this wait): what a claim holds was rendered when it was taken — a
   *  resumed conversation's before its whole start — and the frame went with the words of then, after the person had read «cleared». The claim is
   *  given back and taken again in one turn of the loop (`prep` rewritten in place: its holders' releases follow), and waited for again */
  async function claimLanded(cid, id, prep) {
    for (;;) {
      const unsaved = await claimOnDisk(cid, id, prep);
      if (unsaved || !prep || !wordsMoved(prep)) return unsaved;
      for (const rel of prep.releases) { try { rel(); } catch { } }
      const next = prepareHandOver(cid, id);
      if (!next.ok) return { ...next, id };
      next.at = prep.at;   // row B-8893: whose it is, is asked by when it was first claimed
      Object.assign(prep, next);
      log.log?.(`[stash] ${cid}: a clear reached the entries of hand-over ${id} before its frame left — the frame is made anew with what they say now`);
    }
  }
  async function claimOnDisk(cid, id, prep) {
    const d = prep && prep.d, late = `is not on disk within ${Math.round(claimLandMs / 100) / 10} s`, some = (k) => `${k} entr${k === 1 ? 'y' : 'ies'}`;
    if (!prep || !d) return null;
    const { jm } = prep, jobs = prep.jobsText && jm && typeof jm.whenClaimOnDisk === 'function' ? prep.jobs : [], waking = jobs.length && typeof jm.landsFirst === 'function' ? jm.landsFirst(cid, { claimed: true }).filter((n) => jobs.includes(n)) : [];
    const told = jobs.length ? jm.whenClaimOnDisk({ timeoutMs: claimLandMs }) : { landed: true };
    const park = prep.parkClaim && typeof prep.parkClaim.onDisk === 'function' ? Promise.resolve(prep.parkClaim.onDisk({ timeoutMs: claimLandMs })).then((v) => v === true, () => false) : true;
    let ok = true;   // the message list's claim
    if (prep.shownStashed && prep.shownStashed.length && typeof d.whenStashOnDisk === 'function') {
      try { ok = await d.whenStashOnDisk({ timeoutMs: claimLandMs }); } catch { ok = false; }
      if (!ok) { const h = typeof d.stashHealth === 'function' ? d.stashHealth() : null;   // a write that FAILED is said as failed, never as late
        log.warn?.(`[stash] ${cid}: the claim of hand-over ${id} (${some(prep.shownStashed.length)}) ${h && h.since ? `could not be written (${h.failedAs || 'an error'})` : late} — held in memory, the post goes on; a crash before it lands re-delivers them`); }
    }
    const jobsOn = await told, by = jobsOn.why ? `could not be written (${jobsOn.why})` : late, parked = await park;
    if (ok && jobsOn.landed && parked && prep.releases.length) diskTook(nowOf(cid, prep.at));   // every claim it made is there (r17856)
    if (!jobsOn.landed && !waking.length) log.warn?.(`[stash] ${cid}: the claim of hand-over ${id} on ${some(jobs.length)} of job results ${by} — held in memory, the post goes on; a crash before it lands tells them again, with a prompt`);
    if (parked && (jobsOn.landed || !waking.length)) return null;
    if (parked) log.warn?.(`[stash] ${cid}: the claim of hand-over ${id} on ${some(waking.length)} of job results ${by} — nothing is posted (a crash after the post would post ${waking.length === 1 ? 'it' : 'them'} again, billed); all of it keeps waiting`);
    else log.warn?.(`[stash] ${cid}: the claim of hand-over ${id} on ${some(prep.shownParked.length)} still being retried ${typeof prep.parkClaim.failing === 'function' && prep.parkClaim.failing() ? 'could not be written' : late} — nothing is posted (a crash after the post would post ${prep.shownParked.length === 1 ? 'it' : 'them'} again, billed); all of it keeps waiting`);
    return { ok: false, code: 'claim_not_saved', id, error: 'the hand-over could not be saved to disk in time, so nothing was sent — the notices keep waiting' };
  }
  async function handOverNow(s, cid, id, { auto = false, pressed = null, passed = [], sends = () => { } } = {}) {
    const prep = prepareHandOver(cid, id);
    passed.push(...(prep.passed || []));
    if (!prep.ok) return prep;
    // r2: the ATTENDED reason only on the door's press (write-origin isPress) — a hand-over nobody pressed is the gated twin
    const { d } = prep;
    try {
      const unsaved = await claimLanded(cid, id, prep);   // U3b: off the loop, bounded — inside the try: a throw past it still releases the claims
      if (unsaved) return unsaved;   // B-574d SET TWO: a parked entry's claim not on disk — nothing is posted
      for (const e of prep.passed || []) if (!passed.includes(e)) passed.push(e);   // made anew after a clear: what THAT claim passed by is come back for too
      const { text, n } = prep;   // read AFTER the wait: a clear meanwhile made them anew (claimLanded)
      // R3 (lane notify-retry): the AUTO hand-over runs at a turn end for what that prompt's context could not carry —
      // its own declared reason, spelled literally beside the user's (the spend census reads the literal)
      let frame = auto === 'reachable'   // B-6721: the conversation can take them now — everything the stash holds (a hand-over carries all)
        ? `VibeSpace delivers the ${n} notice(s) that were waiting for this conversation (hand-over ${id}):\n\n${text}`
        : auto === LIFTED   // B-54e3 c3a: they were held for the turn before them on its account, or for a reading of who pays
        ? `VibeSpace delivers the ${n} notice(s) that waited until a turn could be started here (hand-over ${id}):\n\n${text}`
        : auto
        ? `VibeSpace delivers the ${n} notice(s) that did not fit your previous prompt's context (hand-over ${id}):\n\n${text}`
        : `The user handed over the ${n} notice(s) that were waiting for your next turn (hand-over ${id}):\n\n${text}`;
      const waited = auto ? prep.shownParked.map((e) => Number(e.held && e.held.capAt) || 0).filter(Boolean) : []; if (waited.length) frame += require('../spend-packets.js').waitedTail(Math.min(...waited), now());   // row B-8c64
      let r = null;
      const cardText = S.handoverCardText(n, text, { why: prep.why });   // 2026-09-28: the card carries the notices behind an expander (handoverFacts), not the count alone; R4: its head says why they waited
      try {
        sends();
        const urgent = [...prep.shownParked.map((v) => v._retry || v), ...(prep.jobs || [])].find((x) => callsUrgent(x) && require('./urgent-watch.js').may(x.urgent).ok !== false) || null;   // row B-8c64: one its sender called urgent, and that waited, in the jobs' store or in the ladder's park: it starts the turn, and the others ride in it
        r = urgent && auto
          ? await d.deliverToConversation(cid, frame, { kind: 'notification', letIn: letInOf(prep), spendReason: 'urgent', urgentBy: urgent.urgent, fromName: FROM_NAME, cardText, atLanding: false, ...starterIn(prep) })
          : auto === 'reachable' || auto === LIFTED   // B-6721: the wake of a conversation that can take its notices now — its own declared reason
          ? await d.deliverToConversation(cid, frame, { kind: 'notification', letIn: letInOf(prep), spendReason: 'stash-reachable', fromName: FROM_NAME, cardText, atLanding: false, ...starterIn(prep) })
          : !isPress(pressed)
          ? await d.deliverToConversation(cid, frame, { kind: 'notification', letIn: letInOf(prep), spendReason: 'stash-retry', fromName: FROM_NAME, cardText, atLanding: false, ...starterIn(prep) })
          : await d.deliverToConversation(cid, frame, { kind: 'notification', spendReason: 'stash-handover', fromName: FROM_NAME, cardText });
      } catch (e) { r = { ok: false, reason: (e && e.message) || String(e) }; }
      return await finishHandOver(cid, id, prep, frame, r);   // awaited INSIDE the try: the claims are released only after the drain's landing wait
    } finally {
      for (const rel of prep.releases) { try { rel(); } catch { } }
    }
  }
  // ── THE HAND-OVER OF A RESUMED CONVERSATION (the manager design's piece 7, lane paced-wake-retry) ─────────────────────────
  // A delivery found its addressee ENDED and the gate admitted its wake: the waiting entries are CLAIMED first (before the
  // resume, so the resume's own start injection — SessionStart's drain — leaves them), then the conversation is resumed (it sends
  // nothing), then ONE hand-over posts everything waiting as ONE message under the DELIVERY's own reason (the charging call
  // holds: the ladder authorizes it as the turn it is), ending with the design's sentence. Exactly once across a hub restart by
  // the claim's own construction (the stamp is released at boot; the park offers the wake to the line again).
  /** → {ok:true, id, prep} — the claim taken | {ok:false, code, error} (nothing waiting, a hand-over in flight, restarting).
   *  `bare`: a wake whose words live OUTSIDE the stash (a peer's message with a wake: the GROUP LOG holds it, and the groups
   *  engine's report rides the prompt hook of whatever turn starts next — lane stash-any-turn): with nothing stashed the claim
   *  is still taken, empty, so the hand-over posts the ONE frame that starts that turn (one turn, one charge — the report is
   *  never copied into the frame: it would arrive twice). */
  /** how many group messages wait for this conversation's next turn (the strip's own preview: what the report would hand) — 0 when
   *  none, null when it cannot be told now (no groups engine, a held family answers no `pending`, a group's log that does not read) */
  function groupsWaitingFor(cid) {
    try { const ge = getGroups(); if (!ge || typeof ge.reportsForTurn !== 'function') return null; const pv = ge.reportsForTurn(cid, { preview: true, fresh: true }); return pv && Array.isArray(pv.pending) && (pv.pending.length || !pv.unread) ? pv.pending.length : null; } catch { return null; }
  }
  function reportStarts(cid) { try { const ge = getGroups(); return ge && typeof ge.reportStarts === 'function' ? ge.reportStarts(cid) : null; } catch { return null; } }
  function claimForWake(cid, { bare = false, back = false, sessionId = null } = {}) {   // `back`: nobody asks again (a late start at a hold's lift): what an answer holds is come back for. `sessionId`: the session it was resumed as — claimed is what waits under the id that one has now (row B-8893), and `cid` of the answer says it
    cid = (sessionId && activeSessions && addressableId(activeSessions.get(String(sessionId)))) || cid;
    if (!cid) return { ok: false, code: 'no_conversation', error: 'no conversation' };
    if (closed) return { ok: false, code: 'restarting', error: 'the server is restarting — the notices keep waiting' };
    const cur = inflight.get(cid);
    if (cur && back) { const w = allWaiting(cid); comeBack(cid, [...w.msg, ...w.jobs].filter((e) => e.ho === cur.id).concat(cur.passed || [])); }   // it carries the words now: should it fail, nobody else would hand them over (gone in its frame, they are left no more: stillLeft)
    if (cur) return { ok: false, code: 'in_flight', error: `a hand-over for this conversation is already in progress (${cur.id})`, id: cur.id };
    const id = mint();
    let prep = prepareHandOver(cid, id);
    // line 547's small (主开发 r2853): A WAKE NOBODY TYPED THAT HAS NOTHING NEW STARTS NO TURN — a BARE claim (a peer's wake: its words are in
    // the group log, its report rides the turn) is taken only while that log holds something UNSEEN for this conversation; with nothing
    // waiting it is refused by name (nothing_waiting), never an empty billed turn — on this road (a file held across a restart lost the
    // record of a resume made while held) and every other. Unknown (no groups engine, a held family) ⇒ the claim as before.
    if (!prep.ok && (prep.code === 'nothing_waiting' || prep.claimed) && bare && groupsWaitingFor(cid) !== 0) prep = { ok: true, d: getDeliver(), jm: jobsReady(), text: '', n: 0, held: 0, why: null, pm: { text: '', shown: [], rest: [] }, shownStashed: [], shownParked: [], jobs: [], jobsText: '', releases: [], passed: prep.passed || [], bare: true, at: stampOf(cid) };
    if (!prep.ok && prep.claimed && back) comeBack(cid, prep.passed);   // its own answer carries them: lost, nobody else would hand them over
    if (!prep.ok) return prep;
    inflight.set(cid, { id, at: now(), since: prep.at, p: null, passed: prep.passed || [] });
    changed();
    return { ok: true, id, prep, cid };
  }
  /** After the resume: the claimed frame, under the delivery's reason ('job-notification' | 'peer-message' — each spelled as a
   *  literal for the spend census), with the design's last sentence. → handOver's own answers. */
  async function handOverWake(cid, claimed, { reason, tail = '', lead = '', from = null, card = null, inboxWaitMs = 0, sessionId = null, heldMeans = null, urgentBy = null } = {}) {   // `urgentBy` (row B-8c64): who called it urgent: its turn is one
      // `heldMeans` (B-b189): what a held refusal means to this caller's turn, for the refusal's words
    if (!claimed || !claimed.ok) return { ok: false, code: 'no_claim', error: 'nothing was claimed' };
    const { id } = claimed;
    let { prep } = claimed;
    // row B-8893: the resumed program may go on under another id at any of these waits. What was claimed stands under this one until the claim ends; whom the frame is for, whose message groups wait and under which id the
    // rest is come back for is asked of the one it has by then: of its own session (`sessionId`) while that stands, else of the list of changed ids
    let of = cid, began = prep.at; const here = () => (sessionId && activeSessions && addressableId(activeSessions.get(String(sessionId)))) || nowOf(of, began);
    let doneP = null, ended = null;
    const cur0 = inflight.get(cid);
    if (cur0 && cur0.id === id) cur0.p = new Promise((res) => { doneP = res; });   // a graceful stop (settle) waits for this hand-over
    // a BARE claim (nothing stashed: a peer's wake whose words are in the group log) says why it was resumed; the group
    // messages themselves come in this turn's own report. Made AFTER both waits: a clear since a claim made `prep` anew (claimLanded)
    const frameOf = () => (prep.bare
      ? `This conversation had been ended. VibeSpace resumed it (hand-over ${id}): ${agentText(String(lead || 'a message was sent to it with a wake'), { kind: 'line', max: 300 })} — the messages waiting for it are in this turn's group report.${tail ? '\n\n' + tail : ''}`   // the lead names a peer and a group: belted
      : `This conversation had been ended. VibeSpace resumed it to hand you the ${prep.n} notice(s) that were waiting (hand-over ${id}):\n\n${prep.text}${tail ? '\n\n' + tail : ''}`);
    try {
      const unsaved = await claimLanded(cid, id, prep);   // U3b: the resumed conversation's post waits for its claim the same way (off the loop, bounded)
      if (unsaved) return unsaved;   // B-574d SET TWO, the same law; the posting mark before this call is the park's own later write: landed, the claim is on disk with it
      // B-0ec4: line 547's law AT THE LAST DOOR — the claim was taken before the resume, and what it was for may be gone since (taken back,
      // or handed by another road): an empty billed turn is started for nobody, also by a start the park no longer knows (a late one). WHAT
      // CAME WHILE IT WAS BEING RESUMED was told this start hands it over (a job's result stashed meanwhile): then the hand-over is for that —
      // claimed here, under this same id, and the frame says those words
      if (prep.bare && groupsWaitingFor(here()) === 0) {
        of = here(); began = stampOf(of);   // a bare claim holds nothing under the earlier id: this one is made where the conversation is now
        const since = prepareHandOver(of, id);
        if (since.claimed) comeBack(here(), since.passed);   // its own answer carries them: lost, nobody else would hand them over
        // …its message groups may still know it by the id it had (that is said, never that nothing waits): no frame, for the report of its turn is read by the id of now
        if (!since.ok && since.code === 'nothing_waiting' && of !== cid && groupsWaitingFor(cid) > 0) return { ok: false, code: 'waits_under_earlier_id', id, error: 'its message group still knows it by the id it had before: the message waits there' };
        if (!since.ok) return since.code === 'nothing_waiting' ? { ok: false, code: 'nothing_waiting', id, error: 'nothing is waiting for this conversation any more' } : { ...since, id };
        prep = claimed.prep = since;
        const unsavedSince = await claimLanded(of, id, prep);
        if (unsavedSince) return unsavedSince;   // the same law for the claim made here (B-574d SET TWO): not on disk in time, nothing is posted
      }
      const { d } = prep, frame = frameOf(); ended = { threw: true };   // from here on its frame may have gone
      let r = null;
      const to = here(), starts = prep.bare ? reportStarts(to) : null;   // B-0ec4: from here on the report of the turn this frame starts is on its way
      const cardText = prep.bare ? String(card || lead || '') : S.handoverCardText(prep.n, prep.text, { why: prep.why });
      const fromName = (prep.bare && from) || FROM_NAME;   // a bare wake's card is the message that woke it (the design: «shows the … message card that woke it»)
      try {
        const wait = { ...starterIn(prep), ...(Number.isFinite(inboxWaitMs) && inboxWaitMs > 0 ? { inboxWaitMs } : {}), ...(heldMeans ? { heldMeans } : {}), ...(letInOf(prep) ? { letIn: letInOf(prep) } : {}) };   // B-95fc U2: a conversation resumed on a paired machine — that machine waits for its inbox
        r = urgentBy
          ? await d.deliverToConversation(to, frame, { kind: 'notification', spendReason: 'urgent', urgentBy, fromName, cardText, atLanding: false, ...wait })
          : reason === 'peer-message'
          ? await d.deliverToConversation(to, frame, { kind: 'notification', spendReason: 'peer-message', fromName, cardText, atLanding: false, ...wait })
          : await d.deliverToConversation(to, frame, { kind: 'notification', spendReason: 'job-notification', fromName, cardText, atLanding: false, ...wait });
      } catch (e) { r = { ok: false, reason: (e && e.message) || String(e) }; }
      if (starts) starts(r);
      const out = ended = await finishHandOver(of, id, prep, frame, r);   // awaited INSIDE the try: the claims are released only after the drain's landing wait
      if (out.ok) comeBack(here(), prep.passed);   // what an answer of its last run held stayed out of this frame
      return out;
    } finally {
      for (const rel of prep.releases) { try { rel(); } catch { } }
      const to = here(); if (to !== cid) await goneAlong();
      const cur = inflight.get(cid); if (cur && cur.id === id) { inflight.delete(cid); handOverEnded(to, ended, [], cur.at); }
      if (doneP) doneP();
      changed();
    }
  }
  /** A refused gate or a failed resume: the claim is given back untouched — the words keep waiting. */
  function releaseWake(cid, claimed) {
    if (!claimed || !claimed.ok) return;
    for (const rel of claimed.prep.releases) { try { rel(); } catch { } }
    const cur = inflight.get(cid), to = nowOf(cid, claimed.prep.at); if (cur && cur.id === claimed.id) { inflight.delete(cid); if (to === cid) handOverEnded(cid, null); else goneAlong().then(() => handOverEnded(to, null)); }
    changed();
  }
  /** A delivered frame came back undelivered (the wrapper's `ok:false`): if its text names a hand-over this hub
   *  remembers, put the ORIGINAL entries back in their own stores — returns how many; 0 = not ours (the caller stashes
   *  the frame as itself). `meta.kind` = the PATH the wrapper echoes for the frame (`kind` / `peerKind`): a frame that
   *  went as a PEER's message is never a hand-over, whatever its text (verify r4 — the belt under text equality: an
   *  agent can quote the whole frame, verbatim, to a peer); an older wrapper echoes none (null = not judged).
   *  `meta.maybe` (B-b79a): its program gave no answer, so it MAY have gone in: each entry goes back marked as one of a frame nobody answered
   *  for (`noteUnanswered`'s mark: its next line says so, and it is owed no wake) */
  function restoreHandedOver(cid, text, meta = {}) {
    const echoed = String(text || '');
    const over = (meta && meta.over) || null, m = over ? [null, over.id] : HANDOVER_TAG_RE.exec(echoed);
    if (!m) return 0;
    if (meta && meta.kind === 'peer') { log.log?.(`[stash] ${cid}: a PEER frame names hand-over ${m[1]} — stashed as itself`); return 0; }
    const rec = delivered.get(m[1]);
    // r3003 (c): HELD — a hand-over this memory does not name MAY be in the file that could not be read (unknown is held): the frame
    // is kept in the stash as ITSELF (on disk there), marked, and the gate below keeps it — not handed out, the wake waits — until the
    // memory reads; then its originals are restored (each as itself) or it goes as itself. Answered 1: the caller stashes nothing
    if (!rec && memHeld()) {
      const d = getDeliver();
      if (d && typeof d.stashFor === 'function') {
        // r3772 (must 1): the same frame for the same hand-over already kept (a Stop AND a queue removal both report it) — handled, kept once
        try { if (typeof d.stashPeek === 'function' && d.stashPeek(cid).some((x) => x && x.about && x.about.handover === m[1] && String(x.text || '').trim() === echoed.trim())) { log.log?.(`[stash] ${cid}: hand-over ${m[1]}'s frame echoed again while the memory is held — already kept, kept once`); return 1; } } catch { /* the peek is a belt: a failed one keeps the frame again, judged at the lift */ }
        let st = null; try { st = d.stashFor(cid, { source: 'agent', kind: (meta && meta.kind) || null, fromName: (meta && typeof meta.fromName === 'string' && meta.fromName) || FROM_NAME, text: echoed, lift: (meta && meta.lift) || null, about: { handover: m[1], ...(over ? { sha: over.sha } : {}) }, ...(meta && meta.maybe === true ? { held: { kind: 'not-reachable', maybeDelivered: true, unanswered: true } } : meta && meta.held ? { held: meta.held } : {}) }); }   // r3772 (should): the wrapper's own sender label, as the release's re-stash
        catch (e) { log.warn?.(`[stash] ${cid}: a frame naming hand-over ${m[1]} could not be kept while the hand-over memory is held (${(e && e.message) || e}) — stashed as itself`); return 0; }
        log.log?.(`[stash] ${cid}: a frame names hand-over ${m[1]} while the memory of delivered hand-overs cannot be read — kept as itself, not handed out, until it reads${st && st.stored === false ? ` — in memory only, not on disk yet (${st.why || 'the list did not land it'})` : ''}`);   // U5 (r6989): what stashFor answered
        return 1;
      }
    }
    if (!rec) { log.log?.(`[stash] ${cid}: a frame names hand-over ${m[1]}, which this hub no longer remembers (forgotten, or delivered before a boot that lost the memory) — kept as one notice`); return 0; }   // verify r5: never silent
    if (!ofNow(rec, cid)) return 0;
    // THE FRAME IS OURS ONLY WHEN IT IS THE FRAME (verify r3): the tag is a string any peer can write into a message
    // of its own; the echoed text must be the one the ladder wrote for this id, whole
    if (!sameFrame(rec, echoed, over && over.sha)) { log.log?.(`[stash] ${cid}: a frame names hand-over ${m[1]} but is not its text — stashed as itself`); return 0; }
    // the same frame echoed twice (a Stop AND a queue removal both report it): restored once, the second echo is
    // handled (never a blob of the copy) — the record stays, marked, until its TTL
    if (rec.restored) { log.log?.(`[stash] ${cid}: hand-over ${m[1]} echoed again — already restored (${rec.restored})`); return rec.restored; }
    let k = 0;
    const d = getDeliver();
    // line 886's small follow (主开发 r3995): THE RESTORE SAYS HOW FAR IT GOT — the ladder's originals once back are the record's no more
    // (`rec.msg` emptied at once); a throw of the jobs store AFTER them leaves its notifications OWED (put back on the jobs store's own road,
    // by job and instant — never twice) and the frame is taken out for what came back; only a restore where NOTHING landed throws to the
    // caller (the frame then goes as itself: it carries them all)
    // B-574d — THE RECORD SAYS «HANDED BACK» BEFORE EITHER STORE IS TOUCHED (restored, and what it owes each store), its write handed first and
    // waited for in the list's own call, before the list's (`first`; a frame of job notices alone: handed, the next write of its lane):
    // killed from there on, the next start puts back what is still owed, none twice. Inside the memory's own spell (a wait for it ran out less
    // than thirty seconds ago) it is not waited for again and the list may land first: the list's file then holds the entries with NO claim,
    // which the start never takes out (takeOutDelivered). Marked
    // after them, a record on disk without its mark beside a claim still in a store's file read as DELIVERED: the start took out what the
    // agent never got. Nothing came back at all (a throw): the marks go, the frame goes as itself
    // (each goes back where it stood, under the id its frame went out under, and on from there with the conversation: row B-8893)
    const jm = jobsReady(), toList = !!(rec.msg.length && d && typeof d.restoreStash === 'function');
    for (const e of rec.msg) if (e && typeof e === 'object') cameBack.add(e);
    if (meta && meta.held) for (const e of rec.msg) e.held = { ...(e.held || {}), ...meta.held };   // B-6b6b: taken back for a lowered spending cap: each message is held for that, and kept past the list's own bound (what an earlier send said of it stays; a job's notice goes back into the jobs' own list, under that list's bound, as before its hand-over)
    if (meta && meta.maybe === true) {
      for (const e of rec.msg) e.held = { kind: 'not-reachable', ...(e.held || {}), maybeDelivered: true, unanswered: true };
      if (jm && typeof jm.noteUnanswered === 'function') jm.noteUnanswered(rec.cid, rec.jobs); else for (const n of rec.jobs) n.held = { kind: 'not-running', ...(n.held || {}), maybeDelivered: true, unanswered: true };
    }
    const its = [...rec.msg, ...rec.jobs], lift = (meta && meta.lift && meta.lift.why && meta.lift) || null; if (lift) for (const e of rec.msg) e.owes = { why: String(lift.why), places: lift.places || null };   // its team holds the conversation: as stashFor marks one of its own (a start of the hub reads it; a job's notice is asked about by the start itself)
    if (meta && meta.letIn) for (const e of [...rec.msg, ...rec.jobs]) e.letIn = String(meta.letIn);   // row B-60a0 (r19549): their frame went to that machine, so its list has let them in: letInOf
    rec.restored = rec.msg.length + rec.jobs.length || -1;
    if (toList) rec.msgOwed = true;
    if (rec.jobs.length) rec.jobsOwed = true;
    const handed = persistDelivered();   // HELD: false — the release's words
    const unmark = () => { delete rec.restored; delete rec.msgOwed; delete rec.jobsOwed; persistDelivered(); };
    if (toList) {
      const copy = rec.msg;
      try { k += d.restoreStash(rec.cid, copy, handed ? { keptBy: 'handover-handed', first: file } : {}); } catch (e) { unmark(); throw e; }   // r7045 (1): never «kept on disk» before it landed
      keepMsgUntilLanded(rec, copy, d);   // U1 (r6888): the originals leave this record only on the list's landing
    }
    let jobsThrew = null;
    if (rec.jobs.length && jm && typeof jm.restoreNotifs === 'function') {
      try { k += jm.restoreNotifs(rec.cid, rec.jobs); }
      catch (e) { if (!(k > 0)) { unmark(); throw e; } jobsThrew = e; }
    }
    rec.restored = k || -1; if (!rec.msgOwed) rec.msg = [];   // spent: the ladder's originals are back in its store (landed — or kept here, owed, until it lands)
    if (!jobsThrew) keepUntilLanded(rec, jm);
    else { log.warn?.(`[stash] ${cid}: hand-over ${m[1]} — its messages are back, its job notifications could not be put back now (${(jobsThrew && jobsThrew.message) || jobsThrew}): owed, put back on the jobs store's road`); schedule(() => { try { putBackHeld(0, new Set([rec])); } catch (e2) { log.warn?.(`[stash] ${cid}: the owed job notifications of hand-over ${m[1]} wait for the next start (${(e2 && e2.message) || e2})`); } }, 0); }
    persistDelivered();
    log.log?.(`[stash] ${cid}: hand-over ${m[1]} came back undelivered — ${k} entr${k === 1 ? 'y' : 'ies'} restored, each as itself`);
    if (k > 0 && lift) comesBackHeld(cid, lift, Math.max(...its.map(tsOf)));
    changed();
    // nothing to restore (the cap evicted every original while the post was on its way): the FIRST echo answers 0 so
    // the caller keeps the frame as one notice rather than dropping it; a second echo is handled (-1)
    return k;
  }
  /** B-02a3 — HAND THE GROUP MESSAGES TO THE RUNNING TURN (主开发's ruling (1), 2026-11-18). A person's press, only while the
   *  agent is mid-turn: the groups engine's own next-turn report for this member (`reportsForTurn`, aside — the echo guard's
   *  words), headed as handed-over group messages (never the person's words) through the one belt for a peer's text, goes to
   *  the running turn by the road an Enter takes (THE typing path, origin 'group-handover' — it refuses, writing nothing,
   *  when no turn runs, a Stop is settling, or this conversation's Enter does not hand a message to its running turn). It is
   *  SETTLED AS RECEIVED (`commitReports`: the marks move, the cards draw) only when the wrapper says it was handed — its
   *  `input_handover handed` with no message ids (the frame carries none; claude-stream-json reads it into
   *  `session._groupHandover`); no word ⇒ the marks stay and the messages ride the next turn as before. The spend authorizer
   *  is asked first under the attended reason: in the one edge where the turn was already finishing, the CLI runs the
   *  frame right after it as a turn of its own (what an Enter does then) — a person's turn, the attended tally, never the
   *  unattended caps. An idle agent keeps today's words: no press starts a turn. */
  const groupInflight = new Map();   // cid → {id, at}
  let unwiredSaid = false;
  async function handOverGroups(webuiId, { pressed = null } = {}) {
    const s = activeSessions && activeSessions.get(String(webuiId));
    if (!s) return { ok: false, code: 'no_session', error: 'no such live session' };
    const cid = addressableId(s);
    if (!cid) return { ok: false, code: 'no_conversation', error: 'this session has no conversation yet' };
    if (closed) return { ok: false, code: 'restarting', error: 'the server is restarting — the group messages keep waiting for the agent’s next turn' };
    if (!isPress(pressed)) return { ok: false, code: 'not_a_person', error: 'the group hand-over is a person’s press' };
    const cur = groupInflight.get(cid);
    if (cur) return { ok: false, code: 'in_flight', error: `a group hand-over for this conversation is already in progress (${cur.id})`, id: cur.id, since: cur.at };
    const waiting = s._groupHandover && s._groupHandover.state === null && now() - s._groupHandover.at < GROUP_LATE_MS ? s._groupHandover : null;   // r1 should 4: one hand-over at a time, until its word or its minute
    if (waiting) return { ok: false, code: 'awaiting_word', error: `the last group hand-over (${waiting.id}) still waits for the agent's word — the group messages keep waiting`, id: waiting.id, since: waiting.at, retryAfter: Math.max(1000, GROUP_LATE_MS - (now() - waiting.at)) };
    if (s.host) return { ok: false, code: 'not_steerable', error: 'this conversation runs on another machine — the group messages ride its next turn' };   // r1 should 6: a remote wrapper's door is not read here. B-3336 COUPLING (主开发 r794): ONLY a conversation on another machine has two feeds of its stream, so this refusal is what keeps a device-taken turn-live from starting a turn — it is lifted ONLY together with a stream sequence (row B-3336's design (B))
    const ge = getGroups();
    const sendUserInput = getSendUserInput();   // THE typing path (the spend census's typed-send primitive: this site is gated by the authorizer below)
    if (!ge || typeof ge.reportsForTurn !== 'function' || typeof ge.commitReports !== 'function' || typeof sendUserInput !== 'function') return { ok: false, code: 'unavailable', error: 'the groups engine or the typing path is not wired on this instance' };
    const id = `gh-${now().toString(36)}-${(++seq).toString(36)}`;
    groupInflight.set(cid, { id, at: now() });
    changed();
    let notSent = null;   // B-0ec4: the report's marks until its frame is given to the typing path — an end before that hands them back (their senders may take them back again)
    try {
      const reads = typeof ge.logsReady === 'function' ? ge.logsReady(cid) : null;   // r17942: what waits is read off the loop first where memory does not hold it
      if (reads) { await reads; if (closed) return { ok: false, code: 'restarting', error: 'the server is restarting — the group messages keep waiting for the agent’s next turn' }; }
      let rep = null;
      try { rep = ge.reportsForTurn(cid, { budget: GROUP_HANDOVER_BYTES, aside: true, news: true }); } catch (e) { rep = null; log.warn?.(`[stash] ${cid}: the group report could not be composed — ${(e && e.message) || e}`); }
      const marks = rep && Array.isArray(rep.marks) ? rep.marks : [];
      notSent = marks;
      if (!rep || !rep.text) return { ok: false, code: 'nothing_waiting', error: 'no group message is waiting for this conversation' };
      if (!marks.length) return { ok: false, code: 'too_long', error: 'the waiting group messages do not fit one hand-over — they ride the next turn' };   // r1 note: nothing fit the budget
      const n = marks.reduce((a, m) => a + (m && Array.isArray(m.cards) ? m.cards.length : 0), 0);
      // THE MONEY (the ruling): asked BEFORE the frame leaves, under the attended reason — a refusal writes nothing
      const spendGuard = getSpendGuard();
      let v = null;
      const ask = { spendReason: 'group-handover', session: s, cid };   // the ATTENDED site (scripts/test-spend-paths §2b reads the literal; the press guard above fences it)
      try { v = spendGuard && typeof spendGuard.authorize === 'function' ? spendGuard.authorize({ reason: ask.spendReason, session: s, cid }) : null; }
      catch (e) { return { ok: false, code: 'spend_refused', id, error: 'the spend authorizer failed: ' + ((e && e.message) || e) }; }   // fail closed
      if (!v && !unwiredSaid) { unwiredSaid = true; log.warn?.('[stash] the group hand-over has no spend guard wired (getSpendGuard) — every press is refused until the hub passes one'); }
      if (!v || v.ok === false) return { ok: false, code: 'spend_refused', id, error: v ? (v.why === 'no-member' ? `this conversation has no account: place it — pick an account for it in pool "${String(v.pool || 'the pool').slice(0, 80)}" (Manage Agents → «Members & placement…»); the group messages keep waiting` : v.why === 'payer-unknown' ? `VibeSpace cannot tell now which account this conversation would be billed to — nothing was started; press again in a moment, or pick an account of pool "${String(v.pool || 'the pool').slice(0, 80)}" for it on its account chip (if the page says the pick moves it at its next restart, end it and resume it); the group messages keep waiting` : `the spend ceiling refused this turn${v.why ? ` (${String(v.why).slice(0, 40)})` : ''}`) : 'the spend authorizer is not wired', why: (v && v.why) || null, ...(v && (v.why === 'no-member' || v.why === 'payer-unknown') ? { pool: String(v.pool || '').slice(0, 80) } : {}), retryAfter: (v && v.retryAfter) || 0, identity: v && v.identity ? { key: v.identity.key, name: v.identity.name || v.identity.key } : null };
      const frame = agentText(`${GC.handOverHead(id)}\n\n${rep.text}`, { kind: 'block', max: GROUP_HANDOVER_BYTES + 1024 });   // whose it is the conversation's file does not say, and VibeSpace's record of what it sent does (src/server/user-input.js); its cards name the press (row B-74e3)
      // the wrapper's word, read by claude-stream-json off `input_handover` records with no message ids (only this frame has none)
      let sayHanded = null;
      const handed = new Promise((res) => { sayHanded = res; });
      const pend = { id, at: now(), state: null, said(state) {
        if (state === 'handed' && !pend.state) { pend.state = 'handed'; ge.commitReports(cid, marks, { handOver: { id, of: n }, into: true }).then(() => changed(), (e) => log.warn?.(`[stash] ${cid}: group hand-over ${id} was handed but its marks could not be committed — ${(e && e.message) || e} (the messages may ride the next turn again)`)); sayHanded('handed'); return; }
        if (state === 'own-turn' && pend.state === 'handed') { pend.state = 'own-turn'; try { if (spendGuard && typeof spendGuard.note === 'function') spendGuard.note({ reason: ask.spendReason, session: s, identity: v.identity || null, hold: v.hold || null }); } catch (e) { log.warn?.(`[stash] ${cid}: the attended turn of group hand-over ${id} was not tallied — ${(e && e.message) || e}`); } }
        if (state === 'own-turn' || state === 'landed' || state === 'kept') { if (s._groupHandover === pend) s._groupHandover = null; }
      } };
      s._groupHandover = pend;
      schedule(() => { if (s._groupHandover === pend) s._groupHandover = null; }, GROUP_LATE_MS);   // a word later than this settles nothing
      notSent = null;
      const told = { back: () => {   // row B-b4bf: a Stop took it back before any connection had it (src/server/user-input.js heldBack): the messages wait for the next turn, as before the press, however late that word comes
        if (s._groupHandover === pend) s._groupHandover = null;
        try { ge.reportsNotSent?.(cid, marks); } catch (e) { log.warn?.(`[stash] ${cid}: what its report named could not be given back (${(e && (e.code || e.name)) || 'an error'})`); }
        sayHanded('back'); changed();
      } };
      const r = sendUserInput(String(webuiId), frame, { origin: 'group-handover', steer: true, told });   // its door: the running turn (the typing path writes it only there)
      if (!r || !r.ok) {
        if (s._groupHandover === pend) s._groupHandover = null;
        const byName = !!r && ['not_mid_turn', 'not_steerable', 'stopping'].includes(r.code);
        if (byName) notSent = marks;   // refused by its door, nothing written; an agent that could not be reached may have been given part of it
        return { ok: false, code: byName ? r.code : 'unreachable', id, error: (r && r.error) || 'the agent could not be reached — the group messages keep waiting for its next turn' };
      }
      const word = await Promise.race([handed, new Promise((res) => schedule(() => res(null), groupHandedWaitMs))]);
      if (word === 'back') return { ok: false, code: 'stopping', id, error: 'Stop was pressed before they went — the group messages keep waiting for the agent\'s next turn' };
      if (word !== 'handed') return { ok: false, code: 'unconfirmed', id, error: `the agent did not say it took the group messages within ${Math.round(groupHandedWaitMs / 1000)} s — they stay waiting for its next turn (a later word still settles them)` };
      log.log?.(`[stash] ${cid}: ${n} group message(s) handed to the running turn (group hand-over ${id})`);
      return { ok: true, id, delivered: n, lane: 'steer' };
    } finally {
      if (notSent && notSent.length) { try { ge.reportsNotSent?.(cid, notSent); } catch (e) { log.warn?.(`[stash] ${cid}: what its report named could not be given back (${(e && (e.code || e.name)) || 'an error'})`); } }
      groupInflight.delete(cid);
      changed();
    }
  }
  /** 「刷新所有活着的会话」 (lane refresh-live-sessions): ONE note into every LIVE conversation's next turn, through the
   *  stash — the next-turn door the browser handback uses: free, never a wake, never the spend guard. The plan is PURE
   *  (src/refresh-note.js) over this server's live sessions plus `others` — the stopped / read-only conversations the
   *  pressing client has open, which it can only SKIP (a client never makes a conversation live; they are counted).
   *  An earlier press's note still waiting is replaced, never doubled: the new one is stored first, then the old one
   *  is taken out by identity (a failed write loses neither). → `{ok, queued, replaced, skipped, failed, ids}` | refusal. */
  /** r3919 (the class): THE REFRESH NOTE's REPLACE ACROSS THE HOLD — while the list was unread, an earlier press's note waiting IN it could not
   *  be taken out (memory only was seen), so the lift's merge kept both (one ref, two texts — r3663's rule). At the lift the NEWEST refresh
   *  note of each conversation stays and the older go: the agent never reads a stale note after the new one */
  function keepNewestRefresh(gone = false) {
    const d = getDeliver();
    if (!d || typeof d.stashCids !== 'function' || typeof d.stashEntries !== 'function' || typeof d.drainStash !== 'function') return 0;
    let n = 0;
    for (const cid of d.stashCids()) {
      let notes = [];
      try { notes = d.stashEntries(cid).filter((e) => RN.isRefreshEntry(e) && !e.ho); } catch { notes = []; }
      if (notes.length < 2) continue;
      const newest = notes.reduce((a, b) => ((Number(b.ts) || 0) >= (Number(a.ts) || 0) ? b : a));
      try { d.drainStash(cid, new Set(notes.filter((e) => e !== newest))); n += notes.length - 1; }
      catch (e) { log.warn?.(`[stash] ${cid}: an older refresh note could not be taken out at the list's read — ${(e && e.message) || e}`); }
    }
    if (n) log.log?.(`[stash] ${gone ? 'what waited for a conversation went on with it' : 'the list of waiting messages read again'}: ${n} older refresh note${n === 1 ? '' : 's'} taken out — the newest of each conversation stays`);
    return n;
  }
  { const d0 = getDeliver(); if (d0 && typeof d0.onStashLift === 'function') d0.onStashLift(() => { takeOutDelivered(); keepNewestRefresh(); owedFromDisk(); }); }
  owedFromDisk();
  function refreshLive(note, { others = [] } = {}) {
    if (closed) return { ok: false, code: 'restarting', error: 'the server is restarting — nothing was queued' };
    const d = getDeliver();
    if (!d || typeof d.stashFor !== 'function' || typeof d.stashEntries !== 'function') return { ok: false, code: 'unavailable', error: 'the delivery ladder is not ready' };
    const waitingOf = (cid) => { try { return d.stashEntries(cid).filter((e) => RN.isRefreshEntry(e) && !e.ho); } catch { return []; } };
    const rows = [];
    for (const [id, s] of activeSessions) {
      if (!s || s.isTmuxView) continue;   // a tmux view is its session's second face, never a conversation of its own
      const cid = addressableId(s);
      rows.push({ id, conversationId: cid, state: 'live', queued: !!cid && waitingOf(cid).length > 0 });
    }
    for (const o of (Array.isArray(others) ? others : []).slice(0, 200)) {
      const cid = o && typeof o.conversationId === 'string' ? o.conversationId.slice(0, 200) : '';
      if (cid) rows.push({ id: 'open:' + cid, conversationId: cid, state: o.state === 'read-only' ? 'read-only' : 'stopped' });
    }
    const plan = RN.refreshPlan(rows, note);
    if (plan.error) return { ok: false, code: plan.error === 'empty' ? 'empty_note' : 'note_too_long', error: plan.error === 'empty' ? 'the note is empty' : `the note is longer than ${RN.REFRESH_NOTE_MAX} characters` };
    const cidOfRow = new Map(rows.map((r) => [r.id, r.conversationId]));
    const text = agentText(plan.text, { kind: 'block', max: RN.REFRESH_NOTE_MAX });
    const ids = [];
    let replaced = 0, failed = 0, notOnDisk = 0, keptN = 0;   // keptN: r8176 (3) — KEPT, the list's write waiting on a slow storage
    for (const id of plan.queue) {
      const cid = cidOfRow.get(id);
      const old = waitingOf(cid);
      try { const st = d.stashFor(cid, { source: 'agent', kind: 'notification', fromName: RN.REFRESH_FROM, ref: RN.REFRESH_REF, text }); if (st && st.stored === false && st.taken) notOnDisk++; else if (st && st.stored === false && st.kept) keptN++; }   // r3919 (the class): TAKEN while the list is unread — counted and said
      catch (e) { failed++; log.warn?.(`[stash] refresh note for ${id} not queued — ${(e && e.message) || e}`); continue; }
      if (old.length) { try { d.drainStash(cid, new Set(old)); replaced++; } catch (e) { log.warn?.(`[stash] the earlier refresh note for ${id} could not be taken out — ${(e && e.message) || e}`); } }
      ids.push(id);
    }
    log.log?.(`[stash] refresh note queued for ${ids.length} live conversation(s) (${replaced} replaced, ${plan.skipped.length} skipped, ${failed} failed)${notOnDisk ? ` — ${notOnDisk} taken, not on disk: the list of messages waiting could not be read (an earlier note waiting in it is replaced when it reads)` : ''}${keptN ? ` — ${keptN} kept in memory, not on disk yet: the list's write waits on a slow storage (each goes at its conversation's next turn)` : ''}`);
    return { ok: true, queued: ids.length, replaced, skipped: plan.skipped.length, failed, ids, ...(notOnDisk ? { notOnDisk: true, takenCount: notOnDisk } : {}) };   // r3988 (should): `notOnDisk` the boolean the page's and the CLI's «not on disk» test reads; the count beside it
  }

  /** Shutdown: wait (bounded) for every hand-over in flight — a SIGTERM restart is then exactly-once by construction
   *  (the drain after a delivery is on disk before the process exits). */
  /** Shutdown, step one: no hand-over starts from here on (a press during the wait below would be one nobody
   *  waited for — verify r3). Idempotent; `settle()` is step two. */
  function close() { closed = true; stopLiftWait(); for (const off of offCap) off(); armedHeld.clear(); if (memHold) memHold.stop(); }
  /** B-574d U3a: THE STOP — close(), then a failure of the record's write still open is said ONCE with what it costs (the exit's own flush of
   *  the store writer tries it a last time, and names it when it fails) */
  let stopSaid = false;
  function closeView() { close(); if (!memFailing || stopSaid) return; stopSaid = true; const { recs, owe } = owedCounts(); log.warn?.(`[stash] the stop came while the memory of delivered hand-overs could not be saved (${memFailing.code}, ${memFailing.n} failed write${memFailing.n === 1 ? '' : 's'}) — ${recs} record${recs === 1 ? '' : 's'}${owe ? ` and the messages ${owe} of them owe the list` : ''} lost with this stop unless its last write lands`); }
  function settle(maxMs = 5000) {
    const ps = [...inflight.values()].map((r) => r.p).filter(Boolean);
    if (!ps.length) return Promise.resolve(0);
    return Promise.race([Promise.allSettled(ps).then(() => ps.length), new Promise((res) => { const t = setTimeout(() => res(-ps.length), maxMs); if (t.unref) t.unref(); })]);
  }

  // R4 (lane owner-press-attended — userW's five presses left three journal lines, and a refusal that was not the spend
  // ceiling left none): a PRESS the hand-over refused for any other reason is said ONCE per (conversation, code) per
  // 5 min in the journal — with how many the window swallowed — and counted in telemetry every time, like the spend one
  // (that one is spend-guard's: `[spend] refused …`, event `spend-refused`). r4 (accept-r3 confirmed 0): a spend refusal
  // with NO `why` is the authorizer's own failure — spend-guard wrote no line for it, so this one does (the toast names it)
  const REFUSAL_LOG_MS = 5 * 60 * 1000;
  const refusalSpoke = new Map();   // `${cid}|${code}` -> {at, more}
  function noteRefusal(webuiId, r) {
    if (!r || r.ok || (r.code === 'spend_refused' && r.why)) return;
    try { global.__vsEvent?.('stash-handover-refused', String(r.code || 'failed')); } catch { }
    const s = activeSessions && activeSessions.get(String(webuiId));
    const conv = cidOf(s) || String(webuiId);
    const sig = conv + '|' + r.code;
    const t0 = now();
    const last = refusalSpoke.get(sig) || { at: 0, more: 0 };
    if (last.at && t0 - last.at <= REFUSAL_LOG_MS) { last.more++; return; }
    refusalSpoke.set(sig, { at: t0, more: 0 });
    if (refusalSpoke.size > 400) refusalSpoke.clear();
    log.log?.(`[stash] hand-over refused for conversation ${conv} — ${r.code}: ${r.error || 'no reason given'}${last.more ? ` (+${last.more} more in the 5 min after the previous line)` : ''}`);
  }

  /** r10175 (3): the person OPENED the strip — its count of the drops at the cap leaves (the agent's line, if not yet told, stays) */
  function droppedSeen(id) {
    const s = activeSessions.get(String(id));
    const cid = s ? ownCidOf(s) : null;
    const d = getDeliver();
    if (!cid || !d || typeof d.seenDropped !== 'function') return { ok: false, code: 'no_session', error: 'no such conversation here' };
    const cleared = d.seenDropped(cid) === true;
    if (cleared) changed();
    return { ok: true, cleared };
  }
  function register(app) {
    app.post('/api/sessions/:id/stash/hand-over', async (req, res) => {
      try {
        if (pressBearer(req.headers)) return res.status(403).json({ error: 'the user’s hand-over — not an agent route', code: 'agent_forbidden' });
        // r2: AN ATTENDED DOOR IS A PERSON'S DOOR — the press is minted for a person on this page only; a header-less script is
        // refused by name (its only effect here would be the press)
        const press = pressOf(req);
        if (!press) return res.status(403).json({ error: 'the hand-over is a press on this instance’s own page — a request with no page (a script) cannot make one', code: 'not_a_person' });
        const r = await handOver(String(req.params.id), { pressed: press });
        if (!r.ok) {
          noteRefusal(String(req.params.id), r);
          if (r.retryAfter) res.setHeader('Retry-After', String(Math.max(1, Math.ceil(Number(r.retryAfter) / 1000) || 1)));
          return res.status(STATUS[r.code] || 400).json(r);
        }
        res.json(r);
      } catch (e) { res.status(500).json({ error: (e && e.message) || String(e) }); }
    });
    // B-02a3: the group hand-over — the hand-over's own press checks (no bearer, a person's page)
    app.post('/api/sessions/:id/stash/hand-over-groups', async (req, res) => {
      try {
        if (pressBearer(req.headers)) return res.status(403).json({ error: 'the user’s hand-over — not an agent route', code: 'agent_forbidden' });
        const press = pressOf(req);
        if (!press) return res.status(403).json({ error: 'the hand-over is a press on this instance’s own page — a request with no page (a script) cannot make one', code: 'not_a_person' });
        const r = await handOverGroups(String(req.params.id), { pressed: press });
        if (!r.ok) {
          noteRefusal(String(req.params.id), r);
          if (r.retryAfter) res.setHeader('Retry-After', String(Math.max(1, Math.ceil(Number(r.retryAfter) / 1000) || 1)));
          return res.status(STATUS[r.code] || 400).json(r);
        }
        res.json(r);
      } catch (e) { res.status(500).json({ error: (e && e.message) || String(e) }); }
    });
    // r10175 (3): the person opened the strip — the count of the drops at the cap leaves (a person's press, like the hand-over)
    app.post('/api/sessions/:id/stash/dropped-seen', (req, res) => {
      try {
        // no press minted: opening the strip starts no turn and spends nothing (test-spend-paths §2b) — every bearer refused, the page's own
        if (pressBearer(req.headers)) return res.status(403).json({ error: 'the person’s strip — not an agent route', code: 'agent_forbidden' });
        const r = droppedSeen(String(req.params.id));
        res.status(r.ok ? 200 : 404).json(r);
      } catch (e) { res.status(500).json({ error: (e && e.message) || String(e) }); }
    });
    // lane refresh-live-sessions: the user's 「刷新所有活着的会话」 — cookie only, like the hand-over (an agent never queues
    // a note into every conversation); body `{ text, others: [{conversationId, state}] }`
    app.post('/api/sessions/refresh-note', (req, res) => {
      try {
        if (isAgentBearer(req)) return res.status(403).json({ error: 'the user’s refresh — not an agent route', code: 'agent_forbidden' });
        const b = req.body || {};
        const r = refreshLive(b.text, { others: b.others });
        if (!r.ok) return res.status(STATUS[r.code] || 400).json(r);
        res.json(r);
      } catch (e) { res.status(500).json({ error: (e && e.message) || String(e) }); }
    });
  }

  armOwedWakes(1);   // B-6721: AT BOOT — what a stopped hub left owed a wake is looked at from the 30 s step (restored sessions attach first)
  /** B-f276 1a: the park's ONE door, asked by the resume line's start (a producer held while the wake waited in the line) */
  function heldWhyOfWake(entry) { const d = getDeliver(); return d && typeof d.heldWhyOf === 'function' ? d.heldWhyOf(entry) : null; }
  return { dropConversation, waitingAll, waitsBefore, summaryFor, billedFor, reachableFor, changed, handOver, heldWhyOfWake, claimForWake, handOverWake, releaseWake, handOverGroups, groupInFlight: (cid) => groupInflight.has(cid), refreshLive, register, entriesOf, restoreHandedOver, redactDelivered, settleEchoes, takeOutDelivered, clearLanding, whenMemoryOnDisk, memoryHealth, memoryHeld: () => (memHold ? memHold.held() : null), memoryUnreadWords: () => (memHold ? memHold.words() : null), memoryTorn: () => (memHold ? memHold.torn() : null), memoryReadAgain: () => (memHold ? memHold.again() : Promise.resolve(false)), close: closeView, settle, isClosed: () => closed, inFlight: (cid) => inflight.has(cid), inFlightCount: () => inflight.size, _delivered: delivered };
}

/** PURE. Row B-60a0 (r19549): the one machine that has let in ALL that a hand-over's frame carries (each of it went there in an earlier frame, and came back), or null: then that machine's list is asked as for any other (conversation-deliver.js goesThere) */
function letInOf({ shownStashed = [], shownParked = [], jobs = [], jobsText = '' } = {}) {
  const its = [...shownStashed, ...shownParked.map((v) => v._retry || v), ...(jobsText ? jobs : [])].map((e) => e.letIn || null);
  return its[0] && its.every((x) => x === its[0]) ? its[0] : null;
}

module.exports = { create, letInOf, overOf, namesJob, typedOnlyOf, STATUS, FROM_NAME, HANDOVER_MAX_ENTRIES, HANDOVER_MAX_BYTES, HANDOVER_TAG_RE, DELIVERED_TTL_MS, DELIVERED_MAX, DELIVERED_FILE, GROUP_HANDOVER_BYTES, GROUP_HANDED_WAIT_MS, GROUP_LATE_MS };
