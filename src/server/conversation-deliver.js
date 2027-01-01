'use strict';
// ONE delivery ladder for "get a message into a conversation" (2.362.0,
// B-274d/B-dfd2) — extracted from jobs-wiring so background-job notifications
// and agent-to-agent messages ride the SAME implementation (CS law: transport
// is selected inside, callers never branch). Rungs, in order (the experimental
// rung 0 — the VibeSpace channel socket — was removed in 2.369.202, B-df40):
//   1. LOCAL CLI inbox — scan this machine's ~/.claude/sessions registry
//   2. REMOTE machine — conversation-index names the owner host; that host's
//      agentd runs the SAME findPeer+postToPeer against ITS registry via the
//      'peer-post' device op (capability-gated; daemon-first doctrine — no
//      ssh-script twin: any host we deliver to can run the daemon)
//   3. STASH — durable per-conversation queue (data/msg-stash.json), drained
//      into the conversation's next context injection. Machine-agnostic by
//      construction: remote sessions' hooks already call back to this hub.
// Envelope is CHANNEL-READY (owner direction 2026-08-20): every stashed entry
// carries {source, kind?, fromName, text, ts} (kind = notification/peer, the PATH — S3 verify F3) — 'agent' today; Gmail/Lark/Slack
// connectors later feed the same ladder with their own source tags.
const fs = require('fs');
const path = require('path');
const DELETED = require('./deleted-list.js');   // row B-333c: what a person has deleted is told nothing any more
const { CLEARED_TEXT } = require('../record-clear.js');
const SR = require('../store-read.js');   // B-f276's remainder (lane bl-windows): the park's file under THE STORE READ
const HOLD = require('../store-read-hold.js');   // …and its hold: msg-stash.json under the law
const { capsOf, notificationDelivery } = require('../backend-caps.js');
const { wrapperCaps } = require('./wrapper-files.js');
const { vibespaceNoticeText, withoutNoticeHead } = require('../notification-senders.js'); // lane S3: every kind:'notification' delivery opens with the ONE head naming VibeSpace as the speaker
// verify r6 (lane channel-withdraw, 2026-09-27): THE ONE PREDICATE behind "which live session carries this conversation" —
// a pending fork carries its PARENT's id, and the raw lookups below (rung 1.5, the charged identity; the since-removed
// channel-socket rung 0 was the third) handed the parent's frame to the fork's wrapper and the parent's turn to the fork's credential slot
const { addressableId } = require('../claude-lock-capture.js');
const TF = require('./turn-facts.js'), { endFacts } = TF;   // PURE (row B-5418): does a turn run there, or may one; what is known of a turn as its end is heard
const { jumpHead, jumpLostText } = require('../jump-kill.js');   // B-60a0 U3: the agent's line a chat wrapper writes before a jump's words — the sent record names both spellings
const queuedWakes = require('./queued-wakes.js');
const { linkDownWord, isStarting, modeOnItsWay, modeSettles } = require('./input-road.js');   // r18753: a jump to a machine whose link is down is refused by name
const { overOf, namesJob } = require('./stash-handover.js');   // B-6b6b: a clear on what is kept of a frame that waits
const belt = require('../agent-output-belt.js'); // lane agent-output-sinks: the sink belt — a stashed message a recipient / the disk sees never carries a credential in the clear
const stashSummary = require('../stash-summary.js'); const { kindOf: stashKindOf } = stashSummary; // PURE: an entry's kind (a peer's by its sender's name, VibeSpace's own by its path)
const { owedOutcome, LIVE_FALLS, FALL_WHY, RESEND_HELPS, JUMP_LEVELS } = require('../channel-groups.js');   // lane paced-wake-retry: a fall's cause and its words, from the ONE list
const { RESERVE_TTL_MS, isAttended } = require('../spend-authorizer.js'); // the park re-judges a parked delivery's authorization once its hold's TTL has passed (lane notify-retry)
const { sentUnanswered, mayHaveRead, readMark, repeatMark } = require('../delivery-wake.js');   // B-574d (主开发 r16352): the one condition of «it was sent, and nobody can say whether it was read»
const { agentSpendWords } = require('../spend-words.js');   // B-ef83 unit 2 (r4696): THE ONE DOOR for a verdict's words to a caller that is not a person
const { SAID_ALONE } = require('../delivery-wake.js');   // row B-8893: the refusals an ended row says with no count
const { isThirdPartyAccount } = require('../provider-ids.js');   // B-698b: a provider of a third party is no account of the list, and has a home of its own

const STASH_CAP = 30; // per-conversation; oldest fall off
// `about` on a stashed entry (lane channel-threads verify r3): its producer's description of where the words came
// from, OPAQUE to this module and bounded — past the bound (or unserializable) it is `{oversize:true}`, which a gate
// withholds (never delivered unjudged). See the stash gate.
const ABOUT_MAX_BYTES = 8192;
function aboutOf(a) {
  if (!a || typeof a !== 'object') return null;
  let s = null;
  try { s = JSON.stringify(a); } catch { return { oversize: true }; }
  if (!s || s.length > ABOUT_MAX_BYTES) return { oversize: true };
  return JSON.parse(s);
}
// How long a written frame waits for the wrapper's own verdict before it stops
// being settleable (see `steersIntoRunningTurn`). The wrapper answers on the
// same stdin round-trip, and its own slowest rung is a 30 s `thread/queue/add`
// budget, so 120 s is >4× the longest legitimate wait: past it the frame is
// STRANDED (a wrapper that died between our write and its reply), and a
// stranded frame must be dropped rather than left to absorb the next message's
// answer — mis-settling a later delivery is how a free steer gets charged and
// a billed queue-add does not.
const SETTLE_TTL_MS = 120 * 1000;

// THE RETRY PARK (lane notify-retry, 2026-10-01 — the owner: "以前这个是自动唤醒的啊 怎么现在开始排队要我手动发了？").
// ONE 5-second attempt used to decide for ever: a local peer post that timed out while the CLI's pid LIVED was
// stashed for the next prompt, and a conversation nobody types into never heard its job finish. MEASURED on the
// primitive (src/peer-messaging.js): a unix-socket connect completes at the syscall or fails at once (a full
// backlog answers EAGAIN, never a hang), so a bare "timeout" was our own loop not hearing a completed connect
// before the timer. Either way the frame did not land and the CLI is alive — a TRANSIENT miss. Such a delivery is
// PARKED here (data/msg-retry.json, beside the stash): the SAME text is posted again at that conversation's next
// TURN END (the stdout consumers' `result` / `task_complete` — noteTurnEnd) and on a bounded backoff while idle —
// 30 s, 1, 2, 5, 10 min, then every 10 min, ≤ 60 min from the first miss — after which it falls to the producer's
// stash with the reason named (`not-reachable`: the agent did not accept it). A miss on a DEAD pid / a socket
// nobody serves stashes at once as before, typed `not-running`. The money: the authorization the first attempt
// took is HELD on the parked entry and converted when the retry lands — ONE billed wake, never two; it is
// re-judged (asked again) only once the hold's TTL has passed. The ladder's own floor — no retry post within
// RETRY_FLOOR_MS of the last SUCCESSFUL post to that conversation — is pacing; the jobs engine's 30 s floor and
// the spend authorizer are untouched.
const RETRY_STEPS_MS = [30 * 1000, 60 * 1000, 2 * 60 * 1000, 5 * 60 * 1000, 10 * 60 * 1000];
const RETRY_MAX_MS = 60 * 60 * 1000;
// THE SECOND JUDGE OF THE BOUND (verify r2, reproduced): the wall clock can step BACK (a VM restored from a snapshot, an NTP
// step after a sleep) — a parked entry's `firstAt` was then two hours in the future, the 60-min bound could not pass for
// three hours, the backoff timer slept until the clock caught up, and every turn end posted the frame again (50 attempts).
// So a future stamp is RE-BASED to now at every schedule and attempt (said once), and the schedule is bounded by ATTEMPTS
// too: 3× the attempts the timer alone makes inside the hour — whichever judge expires first
const RETRY_TIMER_ATTEMPTS = (() => { let t = 0, n = 1; for (let i = 0; ; i++) { t += RETRY_STEPS_MS[Math.min(i, RETRY_STEPS_MS.length - 1)]; if (t > RETRY_MAX_MS) break; n++; } return n; })();   // 10 with the steps above
const RETRY_MAX_ATTEMPTS = 3 * RETRY_TIMER_ATTEMPTS;
const RETRY_FLOOR_MS = 30 * 1000;
const FLOOR_DROP_WINDOW_MS = RETRY_MAX_MS;   // verify r4: a floor witness from the future is dropped once; a second within this window is re-based (the clock keeps going back)
const RETRY_TERMINAL_BUSY_MS = 3000;   // a terminal session that wrote output this recently is read as busy (its turn state is unknown)
// ONE WAKE CARRIES EVERYTHING WAITING (verify r1 N1d, reproduced: five parked notices for one conversation became five
// posts = five billed wakes, one every 30 s by the floor; a busy agent with a job every half hour would have paid one
// turn per notice). An attempt for a conversation takes EVERY parked entry of it into ONE frame — the hand-over's shape
// and bounds (the renderer is injected; the rest stay parked for the next frame) — under ONE authorization.
const RETRY_FRAME_MAX_ENTRIES = STASH_CAP;
const RETRY_FRAME_MAX_BYTES = 12 * 1024;
const RETRY_FRAME_PACED_HEADING = '### Messages VibeSpace held for the wake pace';   // lane paced-wake-retry: a frame that carries a wake the pace refused says so
const OWED_MIN_WAIT_MS = 1000;   // a pace that refuses again re-schedules by its own wait, never under a second (never a tight loop)
const RETRY_FRAME_HEADING = '### Notices VibeSpace could not deliver at once (the agent was busy)';   // the frame's own heading (a hand-over's says "unreachable" — this agent was not)
// A TRY THAT WENT AND GOT NO VERDICT (主开发 r16356): the agent may have read it, so the next frame says so — of the whole message where it goes
// alone, of the lines it is true for in a frame of several (whose heading then claims no «busy» either: nobody knows)
const REPEAT_TAIL = 'VibeSpace sent this before and no answer came back, so it may have reached you already (if so, it is a repeat).';
const REPEAT_TAIL_PARTLY = 'VibeSpace tried to send this before and no answer came back, so part of it may have reached you already.';   // a wake the pace held: its words are read anew at each try, and what came since is news
const RETRY_FRAME_HEADING_REPEAT = '### Notices VibeSpace could not deliver at once';
const HEARD = require('./heard-marks.js');   // `meanwhile`: whose lines are being read out that were said while nobody listened
const TURNS = require('./turn-log.js'), { starterOfSend, sender } = require('../turn-lines.js');   // the turn log: each post says who it is from, before its program's record tells it by a name alone
/** who a delivery is from · of a frame of several, the oldest one's sender */
const starterOf = (opts, reason) => starterOfSend({ starter: opts.starter, by: opts.by, reason, attended: isAttended(reason), fromName: opts.fromName || null, channel: opts.channel || null });
const whoseWords = (opts, reason) => (opts.starter || opts.by || opts.channel ? sender(starterOfSend({ starter: opts.starter, by: opts.by, reason: opts.channel ? 'channel-message' : reason, fromName: opts.fromName || null, channel: opts.channel || null })) : null);   // …of words that wait now: whose they are, whoever pressed to send them
const starterIn = (entries) => { const e = [...entries].sort((a, b) => (Number(a.saidAt || a.firstAt) || 0) - (Number(b.saidAt || b.firstAt) || 0)).find((x) => x && (x.starter || (x.producer === 'groups' && x.senders && x.senders[0]))); return e ? e.starter || { kind: 'agent', id: String(e.senders[0]), name: e.fromName || null } : null; };
const FROM_NAME = 'VibeSpace notices';   // the hand-over's sender (src/notification-senders.js lists it; stash-handover's FROM_NAME): the batch card reads like a hand-over's
// BOUNDED, AND THE DROP IS SAID (verify r1 N1e, reproduced: 100 parks for one conversation = 100 entries, 58 KB, no cap —
// the stash beside it caps at STASH_CAP and names an eviction). The park holds STASH_CAP per conversation: the oldest
// waiting entry falls to its producer's stash as `not-reachable` with `evicted: true` (never dropped, never silent)
const HOLD_CAP = 300;   // what one conversation that is on hold in its team keeps waiting for the end of it: of the park, and of the list beside it
const { filedForHold } = require('../spend-authorizer.js');
const RETRY_CAP = STASH_CAP;   // the hand-over's sender (src/notification-senders.js lists it): the batch card reads like a hand-over's

// THE SPEND CEILING ON THIS LADDER (design-account-hardening §4.4c / P9).
// Rungs 0-2 all put a message into a LIVE agent session: when that session is
// idle the CLI opens a BILLED TURN for it, exactly as if somebody had typed.
// Nine conversations can be parked on one subscription, so the jobs engine's
// 30s-per-conversation flood floor bounds pacing and nothing else.
// A REFUSAL HERE LOSES NOTHING: the caller stashes (rung 3) and the message is
// injected into the conversation's next context — the same words, riding a turn
// that was going to happen anyway. That is why this gate is safe to fail
// CLOSED and why its refusal is not a dropped promise.
// WHO PAYS, when the ladder cannot see a live local session: a REMOTE
// conversation bills that machine's own binding, which this server genuinely
// cannot name. It is charged to a NAMED bucket (`host:<id>` / `unattributed`)
// rather than guessed at or waved through — the instance/day ceiling still
// applies to it, and the name says what we do not know.
function create({ dataDir, peerMsg, getHosts, getConvIndex, serverSetting, activeSessions, emitPeerCard, authorizeSpend = null, noteSpend = null, releaseSpend = null, spendStands = null, linesUp = null, keepSpendHolds = null, reservationState = null, waitingReservations = null, waitingOverCap = null, onStashChange = () => { }, log = () => { }, retryClock = null, renderBatch = null, writer = null, getAccounts = null, modeWaitMs = undefined, clearLandMs = 20000, stampLandMs = 3000 }) {   // renderBatch (verify r1 N1d): the hand-over's renderer (agent-routes renderMsgStash), injected — a batch of parked entries goes out as ONE frame in its shape
  const stashFile = path.join(dataDir, 'msg-stash.json');
  // ROW B-0848: every lookup of a program's inbox in this file passes over a terminal whose program has gone on (src/server/window-standing.js inboxes): the registry names what a program runs NOW, and nothing
  // is posted into a window that is nobody. `inTerminal`: an open terminal may be running it and no window holds it as its own (a terminal of a paired machine too, whose machine has an inbox for it); its words wait and its wake stays owed, asked again each minute, until that
  // terminal ends or goes on
  peerMsg = require('./window-standing.js').inboxes(peerMsg, { sessions: activeSessions, holds: (cid) => !!localSessionFor(cid), now: () => clock.now() });
  // …nor into one of a paired machine that was called for by another conversation than the one it shows, until its machine has said which one it runs (row B-8656: `inDoubt`). That is seconds, a minute at the most while its link stands: such a window runs, so no wake of it is owed as of an
  // ended one; its words wait for its next turn, and a group's wake is kept in the park and goes once that is known (`asking`: groups-engine parkAsking)
  const inDoubt = (s) => require('./window-standing.js').current().inDoubt(s);   // (…or of a Codex terminal of this computer, whose locks are asked the same: row B-9a0f)
  const inTerminal = (cid) => { const s = cid ? localSessionFor(cid) : null; return s ? inDoubt(s) : !!cid && !!require('../window-standing.js').windowMayRun(activeSessions, cid); };
  const whyInTerminal = (cid) => { const s = localSessionFor(cid); return !s ? TERMINAL_WHY : s.host ? DOUBT_WHY : DOUBT_HERE_WHY; }, DOUBT_WHY = 'the machine of this terminal is being asked which conversation runs in it now: nothing is sent into it before the answer', DOUBT_HERE_WHY = 'VibeSpace is looking up which conversation runs in this terminal now: nothing is sent into it before that is known';
  const TERMINAL_WHY = 'an open terminal may be running this conversation: nothing is sent into that terminal and no second copy is started; it waits until that terminal ends, or no longer has it open';
  // B-f276 family (主开发 r3003 (a), lane hub-loop-stalls): THE STORE-READ LAW (src/store-read-hold.js). The release read ANY failure of
  // this file — a failed read, torn bytes — as an EMPTY stash, and the next write (the hub's own stop, any stash or drain) wrote it
  // over: every message, job result and receipt waiting for a conversation's next turn gone, said nowhere. HELD: nothing is written
  // over the file (r3720: an entry stashed meanwhile is TAKEN into memory, a ref'd one too — its producer is told «taken, not on disk»,
  // `{stored:false, taken:true, why}`), a road that DECIDES from the stash's SILENCE (stashPeek: a receipt's fate) is told «unknown» (the
  // hold's refusal: it decides nothing) — a road that needs only a HIT (a dedupe, a cap) peeks memory (`{memory:true}`: an entry
  // found is evidence; a miss stays unknown, r3919), the hand-over is refused by name and the conversation's strip says so (stash-handover), and the file is read
  // again off the loop. LIFTED: the entries read — each judged again by the stores that own their words (a clear made while held
  // reaches them), a hand-over stamp of an earlier process released — then what memory took meanwhile after them, written once.
  // TORN BYTES: kept aside once (msg-stash.json.corrupt-<mark>), then the stash starts from what memory holds; `__tornAt` (a
  // reserved key, like `__slots`) remembers the instant: a receipt stashed before it is «unknown» to the reconcile that reads the
  // stash's silence as «handed» (src/server/channels-outbound.js) — r3019's remover law, across restarts.
  const STASH_SHAPE = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const liftListeners = new Set();   // round wozyl97qk (e): who hears the hold's lift (onStashLift)
  // r3720 (主开发 — the side copy goes, the page ruled r3722): WHILE HELD, WHAT COMES IS KEPT IN MEMORY ONLY — no file of any kind beside the
  // list, the list never written over. Every producer is told «taken, not on disk: lost if the hub restarts before the list reads again» (a
  // receipt too: its card says it, and the reconcile reads a receipt it cannot find after a restart as UNKNOWN). Memory's entries are handed
  // out at a prompt while held — DELIVERY BEFORE ORDER: each frame carries its own time stamp, the order's witness; one handed out while held
  // may arrive before older ones still in the unread list. Only the CLAIM waits (it must read the list's own entries). THE LIFT: the list's
  // entries, then memory's (never twice — by the acceptance id `sid`, or by a producer's ref AND its text; one entry a slot), ONE write.
  const RUN_TAG = Math.random().toString(36).slice(2, 8);
  let sidSeq = 0, memOnly = 0, memOnlySaid = 0;
  const mintSid = () => `s-${Date.now().toString(36)}-${RUN_TAG}-${(++sidSeq).toString(36)}`;
  /** the id an entry is given when it is accepted (kept for its life: the merge never adds it twice) */
  const sidOf = (e) => (e && typeof e === 'object' ? (e.sid || (e.sid = mintSid())) : null);
  /** «a conversation's name»: EVERY loop over the stash's names asks it — a reserved key (`__slots`, `__tornAt`, any `__…`) is never
   *  counted, handed over, trimmed or drawn */
  const isConvName = (k) => typeof k === 'string' && k.length > 0 && !k.startsWith('__');
  /** the hold that stands now (the list's) — null when it reads */
  const heldHold = () => (stashHold.held() ? stashHold : null);
  const isHeld = () => !!heldHold();
  let tornAway = false;   // row B-5e94: a person put the torn line away, on every page (it is one list for all the conversations)
  const tornActed = new Set();   // round wozyl97qk (d): the conversations whose next turn or hand-over came after a torn lift — their strip no longer says it
  let stash = {};
  const stashHold = HOLD.create({ file: stashFile, valid: STASH_SHAPE, code: 'msg_stash_unread', aside: (mark) => stashFile + '.corrupt-' + mark,
    words: (h) => `the messages waiting for the conversations' next turns could not be read (${h && h.code}) — VibeSpace reads them again by itself every few minutes. Nothing that waits was lost or changed: nothing is written over the file, and they go to their conversations once it reads`,
    log: (l) => log('[deliver] ' + l), onLift: (v, facts) => liftStash(v, facts) });
  { let read0; try { read0 = { text: fs.readFileSync(stashFile, 'utf-8') }; } catch (error) { read0 = { error }; }
    const a0 = SR.storeAnswer(read0, { valid: STASH_SHAPE });
    if (stashHold.start(a0) === 'data') stash = a0.value; }
  // lane queued-is-not-woke laws 2 + 3 (shape C): THE KEYED SLOTS' MEMORY — per (conversation, slot), the set its entry carried
  // when it was last HANDED — rides the stash file beside the queues under one reserved key (a release that reads this
  // file drops it: it keeps queues only)
  const takeReserved = (o) => {
    const sl = o && o.__slots && typeof o.__slots === 'object' && !Array.isArray(o.__slots) ? o.__slots : {};
    const ta = o && Number.isFinite(o.__tornAt) ? o.__tornAt : null;
    const dr = o && o.__dropped && typeof o.__dropped === 'object' && !Array.isArray(o.__dropped) ? o.__dropped : {};   // r10175 (3): the drops at the cap
    if (o) for (const k of Object.keys(o)) if (!isConvName(k)) delete o[k];   // every reserved name out — never a conversation
    return { sl, ta, dr };
  };
  let slots = {}, tornAt = null, dropped = {};
  { const r = takeReserved(stash); slots = r.sl; tornAt = r.ta; dropped = r.dr; }
  const stashBody = () => JSON.stringify(Object.keys(slots).length || tornAt != null || Object.keys(dropped).length ? { ...stash, ...(Object.keys(slots).length ? { __slots: slots } : {}), ...(tornAt != null ? { __tornAt: tornAt } : {}), ...(Object.keys(dropped).length ? { __dropped: dropped } : {}) } : stash);
  // THE LEFTOVER UNIT (主开发 r10175 (3)): A DROP AT THE CAP IS A WAITING FACT — per conversation two halves: the AGENT's ({n, from (≤3
  // names), oldestTs} — ONE line in its next injection, taken under that turn's confirm) and the PERSON's ({n} — a count on the strip,
  // taken when the strip is opened). Only the 30-entry cap's drops: the held-entries cap keeps its own words. A receipt keeps its event.
  // r10645 R5: THE DROP IS TOLD ONCE AND TRUE — the agent's half counts its drops (`seq`) under an identity of its own (`since`); a line
  // tells up to a number of them, and its confirm takes only past what an earlier confirm took (a second answer that composed the same
  // line takes nothing); the drops counted after a line are then said by their COUNT ALONE (`anon`: their names and time were never kept
  // apart from the ones told) until a line tells them whole
  let dropMint = 0;
  /** the cap that what fell just now fell off: of what waits for the end of a hold as much is kept as a hold has room for (capUnclaimed) */
  const capOf = (gone) => (gone.every((e) => filedForHold(e) && !(e.held && e.held.maybeDelivered)) ? HOLD_CAP : STASH_CAP);
  function noteDropped(cid, gone) {
    if (!cid || !gone || !gone.length) return;
    const oldest = Math.min(...gone.map((e) => Number(e && e.ts) || Date.now()));
    const d = dropped[cid] || (dropped[cid] = { agent: null, person: null, at: follows.stamp(cid, Date.now()) });   // `at`: since when (row B-8893: whose they are by now)
    const a = d.agent || { n: 0, from: [], oldestTs: oldest, seq: 0, since: `${Date.now().toString(36)}-${(++dropMint).toString(36)}` };
    if (!(Number(a.seq) > 0)) a.seq = Number(a.n) || 0;   // r10701: a half the unit alone wrote (no sequence) counts from its own count
    a.n += gone.length; a.seq = (Number(a.seq) || 0) + gone.length;
    if (!a.anon) {
      a.oldestTs = Math.min(Number(a.oldestTs) || oldest, oldest);
      for (const e of gone) { const nm = String((e && (e.fromName || e.source)) || 'unknown').slice(0, 300); if (a.from.length < 3 && !a.from.some((x) => String(x).slice(0, 80) === nm.slice(0, 80))) a.from.push(nm); }   // whole (a clear finds a job's name by the name itself, redactStash); the line cuts each at 80, so two alike up to there are one
    }
    const cap = capOf(gone); a.cap = cap;   // the line names the cap from here — never a number typed twice
    d.agent = a;
    d.person = { n: ((d.person && Number(d.person.n)) || 0) + gone.length, cap };
  }
  /** the drop fact of ONE conversation — a copy: { agent: {n, from, oldestTs} | null, person: {n} | null } | null */
  const droppedOf = (cid) => (dropped[cid] ? JSON.parse(JSON.stringify(dropped[cid])) : null);
  /** the agent's line was CARRIED (its turn confirmed): exactly the drops told leave — a drop counted since it was told stays (r10645 R5:
   *  by its count alone); a confirm of a line of another half, or of a line an earlier confirm already took, takes nothing */
  function takeDroppedAgent(cid0, told) {
    const cid = told && told.since && !((dropped[cid0] || {}).agent || {}).since ? Object.keys(dropped).find((c) => dropped[c].agent && dropped[c].agent.since === told.since) || cid0 : cid0;   // row B-8893: gone on with its conversation since the line was told
    const d = dropped[cid];
    if (!d || !d.agent || !told || !(Number(told.upTo) > 0) || (told.since || null) !== (d.agent.since || null)) return false;   // r10701: a missing mark is none
    const a = d.agent, upTo = Number(told.upTo);
    if (!(upTo > (Number(a.takenTo) || 0))) return false;
    const left = (Number(a.seq) || 0) - upTo;
    if (left <= 0) d.agent = null;
    else { a.n = left; a.takenTo = upTo; a.anon = true; a.from = []; a.oldestTs = null; }
    if (!d.agent && !d.person) delete dropped[cid];
    handStash();   // B-574d: a drop at the cap told to its conversation — handed: nobody reads whether it is on disk, so the loop never waits
    return true;
  }
  /** the person opened the strip: the count leaves (the agent's line, if not yet told, stays) */
  function seenDropped(cid) {
    const d = dropped[cid];
    if (!d || !d.person) return false;
    d.person = null;
    if (!d.agent) delete dropped[cid];
    handStash();   // B-574d: …seen on the strip — handed the same way
    return true;
  }
  // A CLAIM THE PREVIOUS PROCESS DID NOT SETTLE (channel-jump verify r2, 2026-09-27): an entry stamped `ho:<id>` was
  // being handed over when the server stopped. The shutdown path WAITS for a hand-over in flight (server.js
  // `stashView.settle`), so a stamp here means the process died mid-post (SIGKILL / OOM) inside the socket
  // round-trip — whether the CLI took the frame is unknown. RELEASED (they wait again), by name in the log: a lost
  // notice is silent, a repeated one is visible and traceable by its hand-over id.
  const releasedAtBoot = [];
  const releaseClaims = (obj) => {
    const out = [];
    for (const [cid, q] of Object.entries(obj)) {
      if (!isConvName(cid) || !Array.isArray(q)) { delete obj[cid]; continue; }
      const ids = new Set();
      for (const e of q) if (e && e.ho) { const wake = e.ho !== 'carry' && !!e.about && e.about.wake === true; ids.add(e.ho); delete e.ho; if (e.ref || wake) e.wentOut = true; }   // wentOut (B-0ec4): it may have been read — its sender is told so; a channel's wake in a hand-over's post counts as sent (settleOwed)
      if (ids.size) out.push({ cid, ids: [...ids], n: q.length });
    }
    return out;
  };
  releasedAtBoot.push(...releaseClaims(stash));
  // U3b: the start's release is written once the list's store is made below (writeStashNow), through the store writer as every road
  // lane report-mark-on-ack: a `carry` claim is an UNCONFIRMED ANSWER's (src/turn-carry.js) — it posts no frame, so its line
  // names no hand-over to look for; a hand-over's keeps its words; both on one conversation are named apart
  const claimedWords = (ids) => {
    const ho = ids.filter((x) => x !== 'carry'), carry = ho.length < ids.length, both = carry && ho.length > 0;
    const who = [carry ? 'an unconfirmed answer\'s claim (carry)' : '', ho.length ? `a hand-over (${ho.join(', ')})` : ''].filter(Boolean).join(' and ');
    const why = [carry ? 'an answer\'s claim posts no frame — the answer that told them may have reached the conversation, so the next one may tell them again' : '', ho.length ? `a duplicate is possible if the frame landed; check the conversation for "hand-over ${ho[0]}"` : ''].filter(Boolean).join('; ');
    return `${who} ${both ? 'were' : 'was'} in flight when the previous server stopped — ${both ? 'their' : 'its'} entries wait again (${why})`;
  };
  for (const r of releasedAtBoot) log(`[deliver] ${r.cid}: ${claimedWords(r.ids)}`);
  // `true` when the file holds what memory holds; a failed write is logged AND answered (verify r4: a ref'd entry's
  // producer must hear the truth — see stashFor)
  // verify r5 (2026-09-27): the LAST failure is remembered (`stashHealth`) and a failed write is RETRIED on its own
  // clock — a transient refusal (a full disk cleared a minute later) heals without waiting for the next mutation
  // r3988 (A) THE STASH's OWN WORD THAT AN ENTRY IS IN THE FILE: the (conversation, ref) pairs the LAST write that LANDED held — read only
  // through stashOnDisk (THE ONE CLEARER of a receipt's «not on disk» asks it). 主开发 r5319 (1): beside each ref, the WORDS of its entries in that
  // write — a producer's receipts may share ONE ref (an app proposal's failed run, then its Try again's outcome), so `stashOnDisk(cid, ref, text)`
  // judges THIS receipt (an older one of the same ref on disk is not it); without `text`, any entry of the ref, as before. A refused write (held) or a failed one changes nothing: the
  // last landed list still says what is on disk. `landListeners` hear a write that lands after a spell of none landing (held, or failing) —
  // the lift's write that lands, or its retry's: never a lift whose write failed
  const refsOf = (o) => { const m = new Map(); for (const c of Object.keys(o || {})) if (isConvName(c) && Array.isArray(o[c])) { for (const e of o[c]) if (e && e.ref) for (const id of e.filedFor && e.filedFor !== c ? [c, e.filedFor] : [c]) { let r = m.get(id); if (!r) m.set(id, (r = new Map())); const k = String(e.ref); let t = r.get(k); if (!t) r.set(k, (t = new Set())); t.add(String(e.text || '')); } } return m; };   // (row B-8893: one that went on with its conversation is found by the id it was filed under too: its producer asks by that one)
  let onDiskRefs = stashHold.held() ? new Map() : refsOf(stash);
  let landingOwed = !!stashHold.held();
  const landListeners = new Set();
  const stashOnDisk = (cid, ref, text) => { const s0 = onDiskRefs.get(String(cid)); const t = s0 && s0.get(String(ref)); return !!t && (text === undefined || t.has(String(text))); };
  // r4023 (D)(i) NOTHING IS JUDGED INSIDE A WRITE: the landing is told on the loop's NEXT turn (setImmediate) — after the act that caused the
  // write has said its own word (a drain's «drained», an eviction's «evicted» are emitted right after its write, in the same turn); the lift
  // tells its own listeners (afterLift), so a write that lands AT the lift owes no landing besides (one reconcile, one journal line)
  let liftingNow = false;
  // B-574d U1 (lane lg-store-writes, 主开发 r6888) — THE ORDER BETWEEN THE DELIVERY'S THREE FILES: a copy leaves its file only on the
  // LANDING of the file that took it. whenStashLanded(fn) runs fn(true) at once when the list's last write landed and nothing is owed
  // (no failed or held write since, no write waiting on its debounce); else fn(false) on the loop's turn after the NEXT write of the
  // list that lands (a retry's, a lift's, any act's — the bytes are the whole list in memory, so they hold the copy, or the turn that
  // took it). A kill before that leaves the copy in its own file: a duplicate at worst, never a loss
  const stashLandWaiters = [];
  // B-574d U5 (lane lg-store-writes, 主开发 r6989) — THE LIST's ANSWERS ARE TRUE AT EVERY DOOR: a door that writes the list answers what the write
  // did — stored, or «not on disk» with its why (stashFor's own words) — beside the field its readers already read (an older reader that
  // does not know `stored` behaves as on the release). `fellAnswer`: the list's answer to a park entry's fall, kept by the entry (never in a file)
  const fellAnswer = new WeakMap();
  // U5's follow (主开发 r7045): the ONE «not on disk» sentence — one message or a batch (`many`), and the retry park's road (`parkKeeps`:
  // the park still holds the copy on disk until the list lands — never «lost»)
  const notOnDiskWhy = ({ many = false, parkKeeps = false } = {}) => {
    if (stashInFlight && !isHeld() && !parkKeeps) return `not on disk yet — the queue's write waits on a slow storage and is written by itself (a stop waits for it); ${many ? 'they are' : 'this one is'} lost only if VibeSpace crashes before it lands`;   // r8169 (4) / r8176 (2): true for every reason it is said for
    const cause = isHeld() ? 'the list of messages waiting for conversations could not be read' : `the queue could not be saved to disk (${(lastWriteError && lastWriteError.message) || 'write failed'})`;
    if (parkKeeps) return `not in the list's file yet — ${cause}; the retry park keeps it on disk until the list lands (a restart delivers it again, never loses it)`;
    if (isHeld()) return `taken, not on disk: ${cause} — ${many ? 'they are' : 'this one is'} lost if VibeSpace restarts before that list reads again (unless that conversation's next turn takes ${many ? 'them' : 'it'} first)`;
    return `${cause} — held in memory only: ${many ? 'they are' : 'it is'} lost if VibeSpace restarts before that conversation's next turn`;
  };
  // B-574d U3b (lane lg-store-writes, 主开发 r7856 / r7888) — THE LIST IS ONE STORE OF THE STORE WRITER, ON EVERY ROAD ('msg-stash.write', on
  // the writer's ANSWER LANE). The drain, a claim and its release, the gate and the owed notice are HANDED (urgent: the list's next
  // write; the loop never waits); the doors that answer «stored» at once (stashFor, stashSlot, restoreStash, the lift, the start's release,
  // the stop) and a clear (a person's act) keep their write through the writer's SYNCHRONOUS flush on the answer lane — it waits at most for one small write of that
  // lane, never a large store's. ONE WRITER OF THE FILE: a handed write still in flight never lands older bytes over a write that answered.
  // What LANDED is the list's word (r3988 (A)): the refs of the bytes the writer TOOK (made at its write), given at THEIR landing
  const SW = () => writer || require('../store-writer.js').storeWriter();
  let madeRefs = null;
  // U1 through the writer's landing: fn(true) at once when nothing of the list is owed; else fn(false) on the loop's turn after the landing
  // of the state owed NOW (its version: a write already in flight with older bytes never counts), or — the list held — the lift's landing
  const whenStashLanded = (fn) => {
    if (typeof fn !== 'function') return false;
    if (stashHold.held()) { stashLandWaiters.push(fn); return false; }
    if (!landingOwed && !SW().pending(stashFile)) { fn(true); return true; }
    SW().afterLanding(stashFile, () => { setImmediate(() => { try { fn(false); } catch (err) { log('[deliver] a step waiting on the list\'s landing threw:', err && err.message); } }); }, { what: 'a copy leaving its file at the list\'s landing', timeoutMs: null });
    return false;
  };
  /** U3b: the list as it is NOW, on disk — waited for OFF the loop, bounded (a hand-over's claim before its post, R2: 3 s) → Promise<boolean>:
   *  false while HELD (memory only), at a failed write, or still in flight at the bound */
  const whenStashOnDisk = ({ timeoutMs = 3000 } = {}) => {
    if (stashHold.held()) return Promise.resolve(false);
    if (!landingOwed && !SW().pending(stashFile)) return Promise.resolve(true);
    return SW().durable(stashFile, { timeoutMs }).then((ok) => !!ok, () => false);
  };
  const noteLanded = () => {
    if (stashLandWaiters.length) { const ws = stashLandWaiters.splice(0); setImmediate(() => { for (const fn of ws) { try { fn(false); } catch (err) { log('[deliver] a step waiting on the list\'s landing threw:', err && err.message); } } }); }   // U1: every landing, not only the first after a spell
    if (!landingOwed) return;
    landingOwed = false;
    if (liftingNow) return;
    setImmediate(() => { for (const fn of landListeners) { try { fn(); } catch (err) { log('[deliver] a landing listener failed:', err && err.message); } } });
  };
  let lastWriteError = null, stashInFlight = false;   // stashInFlight: the last door's write was left at its bound still IN FLIGHT (r8169 (4))
  /** the list's bytes, made when the writer TAKES them (memory is the truth: a burst of changes is ONE write). HELD: refused — nothing is
   *  written over a file that could not be read (r3720); the lift writes */
  const stashProduce = () => {
    if (stashHold.held()) throw Object.assign(new Error('msg-stash.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' });
    const body = stashBody(); madeRefs = refsOf(stash); return body;
  };
  /** the writer's answer for a write of the list: LANDED — the refs of THOSE bytes are the list's word, its waiters hear it; FAILED — said,
   *  owed: the writer writes it again on its own clock (an empty queue too: a stale file would re-deliver at boot) */
  const stashWritten = (ok, err) => {
    stashInFlight = false;   // r8169 (4): the write in flight answered (landed, or failed)
    if (ok) { spellLanded(stashFile); lastWriteError = null; if (madeRefs) onDiskRefs = madeRefs; noteLanded(); return; }
    landingOwed = true;
    if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — owed, never «could not be saved to disk» (no last error)
    if (!(err && err.code === 'EHELD')) { lastWriteError = { at: Date.now(), message: String((err && (err.message || err.code)) || err).slice(0, 240), code: (err && err.code) || null, name: (err && err.name) || null }; log('[deliver] stash persist failed:', (err && (err.code || err.name)) || 'an error'); }   // the thread's answer carries its code alone; r14791 (C): the journal hears its code, else its name — the message (bounded) stays for the person's words (notOnDiskWhy, stashHealth)
  };
  /** HANDED: the list's next write (urgent, no debounce) — the loop never waits. → false while HELD (memory keeps it; the lift writes) */
  function handStash() {   // a declaration: the timed-store census reads its site by name (test-architecture §72)
    if (!stashHold.writable('a write of the messages waiting for conversations')) { landingOwed = true; return false; }   // HELD: never over a file that could not be read — what comes is kept in memory (r3720); the lift writes
    SW().dirty(stashFile, { name: 'msg-stash.write', produce: stashProduce, onWritten: stashWritten, mode: 0o600, rank: 0, urgent: true, answers: true, memory: true });   // memory: its producer keeps the refs of what it made — the owed() door never runs it
    return true;
  }
  // B-574d SET TWO (lane lg-store-writes, 主开发 r15056) — A DOOR THAT ANSWERS AT ONCE WAITS A SHORT TIME, ONCE A SPELL. The writer's own bound is
  // a third of the stop's grace (30 s under systemd, 10 s in a pod): on a storage that does not answer, ONE message to a conversation held the
  // whole loop that long, and the next message again. Now such a door waits AT_ONCE_MS at most — one number for the list and the park. A wait that RAN OUT (the write still in flight; a write that FAILED answers at once and opens nothing) opens the
  // file's SPELL: inside it a door hands its write and answers «not on disk yet» at once. The spell ends at the file's first landing, but
  // never before SPELL_FLOOR_MS from the miss: a disk that takes 600 ms a write would end it at every landing and the next door would pay
  // again. So these doors hold the loop one bound in thirty seconds at most, for each file. A stamp before a post waits off the loop
  // (stampLanded); one that missed its bound opens the park's spell for the doors too.
  // A wait spent behind ANOTHER store's hung write opens the spell too: no door asks again inside it, and the writer's own clock moves
  // that write aside at one second (store-writer.js watchHung), so what was handed here goes on
  const AT_ONCE_MS = 500, SPELL_FLOOR_MS = 30000;
  const spells = new Map();   // file → { at, landed }: a door's wait for it ran out at `at`; landed since?
  const nowMs = () => (retryClock || performance).now();   // the machine's steady clock: a wall clock set back would keep a spell open for as long as the step
  const openSpell = (file) => { const was = spells.get(file), s = { at: nowMs(), landed: false, again: !!was && was.landed && nowMs() - was.at < SPELL_FLOOR_MS }; spells.set(file, s); if (file !== stashFile && file !== retryFile) SW().afterLanding(file, () => { s.landed = true; }, { what: 'the end of a wait that ran out', timeoutMs: null }); };   // the list and the park say their own landing (spellLanded)
  const spellLanded = (file) => { const s = spells.get(file); if (s) s.landed = true; };
  // a stamp alone waits again after a landing (r9153), off the loop (stampLanded). `again`: that wait ran out too, inside the floor of the one
  // before it — a disk that lands every write later than a post waits for it: each landing started the post again, a write and an event at
  // each, for as long as the disk stayed slow. Then the rest of the floor stands for the stamps → the milliseconds left of it, 0 when none does
  const slowLeft = (file) => { const s = spells.get(file); return s && s.again ? Math.max(0, s.at + SPELL_FLOOR_MS - nowMs()) : 0; };
  const inSpell = (file) => { const s = spells.get(file); if (!s) return false; if (!s.landed || nowMs() - s.at < SPELL_FLOOR_MS) return true; spells.delete(file); return false; };
  const ranOut = (left) => !!left && /still held by the storage|^the bound was spent$/.test(String(left.why || ''));
  const folderRefused = () => { const w = SW().whyNotDurable(stashFile); return !!w && w.code === 'EFOLDER'; };   // another store's write found the folder replaced: the writer tells every store of it, and nothing is written there
  /** A DOOR THAT ANSWERS «stored» AT ONCE: handed, then the writer's synchronous flush of the list on its answer lane, AT_ONCE_MS at most and
   *  once a spell. → landed now; not landed (its write still in flight) = owed: it lands by itself, and its landing tells the listeners.
   *  `full`: the start's release and the stop keep the writer's own bound (nothing waits behind them).
   *  `first`: another file whose owed write goes BEFORE the list's (a restore: the hand-over memory's mark), under the same one bound and in
   *  a pass of its own — a pass that names both waits for the list's write in flight first, however long that one hangs; its spell is its own */
  const writeStashNow = (waitedBy = 'msg-stash.json: a door that answers at once', { first = null, full = false } = {}) => {
    let r = null, room = full ? null : AT_ONCE_MS;   // null: the writer's own bound
    for (const f of first ? [first, stashFile] : [stashFile]) {
      const skip = !full && inSpell(f);
      if (f === stashFile && !handStash()) return false;
      if (skip) { if (f !== stashFile) continue; landingOwed = true; stashInFlight = !lastWriteError && !folderRefused(); return false; }   // the file's own last word: no failure since = in flight; a failed write stays one, and a folder refused since is no write at all
      try { r = SW().flushSync([f], { waitedBy, ...(room === null ? {} : { budgetMs: room }) }); }
      catch (e) { if (f !== stashFile) continue; stashWritten(false, e); return false; }
      if (f !== stashFile) { room = Math.max(1, (r.budgetMs - r.ms) || 1); if (!full && !r.deferred && ranOut((r.left || []).find((x) => x.file === f))) openSpell(f); }
    }
    const left = r && !r.deferred ? (r.left || []).find((x) => x.file === stashFile) : null;
    const landed = !!r && !r.deferred && !left;
    // r8169 (4) / r8176 (2): NOT LANDED AT THE BOUND ≠ FAILED — named POSITIVELY: its write still held by the storage (in flight, on a
    // sidelined thread, or behind the lane's held write) or the bound spent before it was posted: the store stays owed and is written by
    // itself. A refused folder (nothing is written there), a failed write or bytes that could not be made: no write at all
    stashInFlight = !landed && ranOut(left);
    if (stashInFlight && !full) openSpell(stashFile);
    if (!landed) landingOwed = true;
    return landed;
  };
  // r5164 (2), a silence of the release: the start's release of a dead process's claims that did not reach the disk was an EMPTY catch.
  // Said by name now, the stash's health says it, and the store writer writes it again by itself (the next start would release the same
  // claims again with the same lines: nothing is lost, the entries wait again in memory)
  if (releasedAtBoot.length && stashHold.writable('the release of an earlier hand-over') && !writeStashNow('msg-stash.json: the start\'s release of an earlier hand-over', { full: true })) {
    log(`[deliver] the release of the earlier hand-over claims of ${releasedAtBoot.length} conversation${releasedAtBoot.length === 1 ? '' : 's'} could not be saved to disk (${(lastWriteError && lastWriteError.code) || 'not landed yet'}) — the entries wait again in memory; the file still holds the claims, so the next start releases them again; the store writer writes it again by itself`);
  }
  /** Is the file behind the queue current? `{durable, error}` — a producer's reply can say so. */
  // 主开发 r5164 (2), a silence of the release: the health read only the last write's ERROR — while the list is HELD (unread: every write
  // refused, what comes kept in memory) it answered «durable» over a file nothing is written to. A hold and an owed landing count now;
  // a failed write answers as before (durable false, its error), a healed one durable again
  const stashHealth = () => { const held = !!stashHold.held(), owed = !held && !lastWriteError && landingOwed; return { durable: !lastWriteError && !held && !landingOwed, error: lastWriteError ? lastWriteError.message : held ? 'the list of messages waiting for conversations could not be read — nothing is written over it until it reads' : owed ? 'a write is owed: it has not landed yet' : null, since: lastWriteError ? lastWriteError.at : null, ...(lastWriteError && lastWriteError.code ? { code: lastWriteError.code } : {}), ...(lastWriteError ? { failedAs: lastWriteError.code || lastWriteError.name || null } : {}), ...(held ? { held: true } : {}), ...(owed ? { owed: true } : {}) }; };
  // SIGTERM/SIGINT belt (review-caught): a debounced-only write loses a
  // just-stashed "queued" promise on the ROUTINE restart path — same law as
  // every other data/*.json store.
  const flush = (why = 'a message stashed for a conversation\'s next turn', how = {}) => writeStashNow(`msg-stash.json: ${why}`, how);

  // THE STASH'S OWN EVENTS (2026-09-27, the owner: "我在界面里完全看不到有消息
  // 在 queue"): a producer that stashed an entry with a `ref` (the channels
  // engine: a receipt's proposal id) is told when that entry is DRAINED into
  // the conversation's next message and when it is stashed (again — the
  // drain's budget handed it back), so its surface can say whether the agent
  // knows yet. Listeners are synchronous and never break the stash.
  const stashListeners = new Set();
  function onStash(fn) { if (typeof fn !== 'function') return () => {}; stashListeners.add(fn); return () => stashListeners.delete(fn); }
  // `('evicted', cid, entries, {held})` (verify r2, 2026-09-27): the cap
  // dropped an entry with a ref — it was NEVER read; without this the producer
  // would say "waiting" for good, and a boot reconcile that finds it gone would
  // read it as drained. `held` = the queue's length after the drop.
  function emitStash(ev, cid, entries, extra = {}) {
    // `unwritten` (verify r5) is for EVERY entry — a listener that names the disk failure to the user hears it once per stash
    // B-574d's read mark (主开发 r15483 (3)): an entry that says where its words came from (`about`) is told when it is DRAINED too — a
    // watch's messages reached their agent (the channels engine marks the conversation read) — and when it goes unsent (`evicted` by the cap, `dropped`
    // by a gate): a wake its lift owed was none (主开发 r18187). `extra.by` = 'hand-over' where a drain follows a hand-over, not a prompt
    const withRef = ev === 'unwritten' ? (entries || []).filter(Boolean) : (entries || []).filter((e) => e && (e.ref || (['drained', 'evicted', 'dropped'].includes(ev) && e.about)));
    if (!withRef.length) return;
    for (const fn of stashListeners) { try { fn(ev, cid, withRef, extra); } catch (e) { log('[deliver] a stash listener threw:', e && e.message); } }
  }
  // THE CAP EVICTS THE OLDEST UNCLAIMED ENTRY, NEVER A CLAIMED ONE (channel-jump verify r4, 2026-09-27 — reproduced:
  // 30 arrivals while a hand-over of 7 was on its way evicted all 7 CLAIMED entries; the press then answered
  // "delivered: 0" for the 7 the agent received, the delivered record kept no originals, and the wrapper's later
  // echo of that frame restored nothing — 7 entries became one 400-char stub). A claimed entry is being delivered:
  // it leaves by the hand-over's own drain (or is released, unclaimed, and falls off with the next arrivals like
  // any other). The store may exceed the cap by the claimed count while a hand-over is in flight (≤ the hand-over's
  // own HANDOVER_MAX_ENTRIES). ONE helper — its RETURN (the entries it dropped, unclaimed by construction) is what
  // stashFor's `evicted` event carries (the .195 merge, lane channel-withdraw verify r2 + channel-jump r4): the cap is
  // the ONE place an entry leaves the queue undelivered, so it is the one place `evicted` is said — a fate never reads
  // "evicted" for a receipt a hand-over delivered, and a restore never trims.
  // B-f276 1a (主开发 r596): A KEPT ENTRY IS NEVER EVICTED BY THE CAP — a judge that could not judge it (`judgeOwed`) or a gate that
  // kept it ({keep}) holds it for a producer whose file is held; kept entries have their OWN bound, HELD_CAP a conversation: past it the
  // oldest kept entry falls, said on the same eviction road (its own `evicted` event and log line, in the held cap's words) — never a silent growth over a hold of days
  const HELD_CAP = 200;
  function capUnclaimed(q, cid = null) {
    // a keyed slot or words a lowered cap took back are never «kept» here: the cap never counts nor drops them (below), so the held
    // cap neither (the fresh read's nit: they were subtracted from `over` uncounted, and the held cap could drop them)
    const keptE = (e) => !!(e && !e.slot && !(e.held && e.held.capHeld === true) && (e.judgeOwed || (cid && isKept(cid, e))));
    // the cap counts the UNCLAIMED entries (when every slot is claimed, a newcomer is the only unclaimed one — a
    // cap over the whole store would evict exactly the entry that just arrived); the oldest unclaimed fall off.
    // A MAY-HAVE-LANDED COPY GIVES WAY FIRST (notify-retry verify r3, reproduced: a park entry claimed by a hand-over when
    // the previous server died fell into a FULL stash as may-have-landed and the cap dropped the OLDEST real entry to
    // make room for it — a certain miss displaced by a possible repeat). At the cap, the unclaimed entries whose frame
    // may already have reached the agent (`held.maybeDelivered`) fall before any other, oldest first; then the oldest
    // unclaimed as before. The same rule in the jobs engine's store (src/jobs.js capUnclaimedNotifs)
    const keptDrops = [];
    { let k = q.filter((e) => keptE(e) && !e.ho).length - HELD_CAP; for (let i = 0; i < q.length && k > 0;) { if (keptE(q[i]) && !q[i].ho) { keptDrops.push(...q.splice(i, 1)); k--; } else i++; } }
    keptDrops.heldCap = keptDrops.length;   // how many fell off the held cap (first in the list): stashFor says them in that cap's own words
    // WHAT WAITS FOR THE END OF A HOLD IS NONE OF THE THIRTY: a hold stands for days, and whoever wrote read that it goes in then. HOLD_CAP of its own, as the park has; past that the oldest of it falls, said with that number
    const holdE = (e) => filedForHold(e) && !e.slot && !(e.held && (e.held.capHeld === true || e.held.maybeDelivered)) && !keptE(e);
    { let k = q.filter((e) => holdE(e) && !e.ho).length - HOLD_CAP; for (let i = 0; i < q.length && k > 0;) { if (holdE(q[i]) && !q[i].ho) { keptDrops.push(...q.splice(i, 1)); k--; } else i++; } }
    let over = q.filter((e) => !(e && e.ho) && !keptE(e)).length - STASH_CAP;
    over -= q.filter((e) => e && e.slot && !e.ho).length;   // a KEYED SLOT entry (lane queued-is-not-woke, shape C: the sender's one waiting entry) is never counted and never dropped
    const capHeld = (e) => !!(e && e.held && e.held.capHeld === true) || holdE(e);   // B-0a33 (2): words a lowered cap took back out of a wrapper's queue — never dropped (bounded by queued-wakes' 50 per conversation)
    over -= q.filter((e) => capHeld(e) && !e.ho && !e.slot).length;
    const dropped = keptDrops;
    if (over <= 0) return dropped;
    for (const pass of [(e) => !!(e.held && e.held.maybeDelivered), () => true]) {
      for (let i = 0; i < q.length && over > 0;) {
        if (!q[i] || q[i].ho || q[i].slot || capHeld(q[i]) || keptE(q[i]) || !pass(q[i])) { i++; continue; }
        dropped.push(...q.splice(i, 1)); over--;
      }
    }
    return dropped;
  }
  function stashFor(cid, envelope) {
    if (DELETED.isGone(cid)) return { stored: false, why: 'a person deleted this conversation', gone: true };   // row B-333c
    const q = stash[cid] || (stash[cid] = []);
    // a RE-STASHED entry (the drain's budget handed it back) keeps its own ts so the next drain shows it in order
    // `kind` = the PATH (S3 verify F3): the drain heads a notification and draws its card by it — never by the sender's NAME, which a peer chooses
    const kind = envelope.kind === 'notification' || envelope.kind === 'peer' ? envelope.kind : null;
    // `about` (lane channel-threads verify r3): the producer's own description of where the words came from — the
    // stash gate below judges it at every read (opaque here; bounded)
    const about = aboutOf(envelope.about);
    const entry = { source: envelope.source || 'agent', ...(kind ? { kind } : {}), ...(envelope.ref ? { ref: String(envelope.ref).slice(0, 200) } : {}), ...(envelope.letIn ? { letIn: String(envelope.letIn).slice(0, 160) } : {}), ...(about ? { about } : {}), ...(envelope.held && typeof envelope.held === 'object' && envelope.held.kind ? { held: { ...envelope.held } } : {}), fromName: envelope.fromName || null, ...(envelope.starter && envelope.starter.kind ? { starter: sender(envelope.starter) } : {}), text: kind ? String(envelope.text || '') : belt.maskForSink(String(envelope.text || ''), { dataDir, message: true }), ts: Number(envelope.ts) > 0 ? Number(envelope.ts) : Date.now() };   // `held` (lane notify-retry): why the producer could not deliver it — the hand-over's words read it
    // row B-8893 (主开发 r17058): `ts` is the time of the WORDS. Where the producer gave one, when the entry was FILED is said beside it (`filedAt`), or what a copy that goes on brings along (`stands`)
    if (envelope.stands) Object.assign(entry, standsOf(envelope.stands)); else { const now = Date.now(), its = follows.stamp(cid, now); if (Number(envelope.ts) > 0 || its > now) entry.filedAt = its; }
    const tried = envelope.stands ? null : missOf(cid, 'list', (x) => x.text.endsWith(String(envelope.text || ''))); if (tried && tried.starter && !entry.starter) entry.starter = tried.starter; if (tried && !follows.stays(cid, tried.wall)) { entry.filedAt = tried.wall; follows.followSoon(); }   // …and what a first try did not deliver waits since that try began
    if (envelope.stands && !envelope.parkId && !follows.stays(cid, entry.filedAt)) follows.followSoon();   // row B-f271: …so does what its producer files as of a time before a change of that id (a comment for a stopped owner: doc-engine)
    // "Clear content…" (verify r4): the stores judge the entry BEFORE it is written — a frame handed back after the clear
    // (see judgeEntry) is held as the sentence, never as the words the clear already took
    // ONE MESSAGE, ONE DELIVERY (主开发 r9915): a copy that falls from the park keeps the PARK entry's own id as its acceptance id, so a hub
    // ended inside the park's one write after the list landed (the copy in both files) adds it at the next start's fall ONCE — the list
    // already holds that id; the copy counts as taken (the park lets it go at the list's landing). A hub of the release .436 reads `p-…` as an id
    const parkSid = envelope.parkId != null && String(envelope.parkId) ? `p-${String(envelope.parkId).slice(0, 80)}` : null;   // the journal names this id only, never the envelope
    if (parkSid) entry.sid = parkSid;
    const until = envelope.lift || (tried && tried.lift && SA.isHoldWhy(tried.lift.why) ? tried.lift : null), owes = until && until.why ? { why: String(until.why), places: until.places || null } : null; if (owes) entry.owes = owes;   // its team holds the conversation (its caller says so, or the try that has just missed knows it): it goes in at that end, by itself; on the entry, for the hold may outlast this hub (src/server/stash-handover.js)
    sidOf(entry);   // r3326: the id it is given at acceptance (the merge never adds it twice)
    // (r10072 (5): `entry` is not in the list yet — the one comparison is with what the list holds.) An owed wake merged into the same park id
    // in a later start (parkOwedWake / foldOwedTwins) that falls again is the SAME message: its words ride the list's copy (sayOwedFall takes
    // an owed fall first)
    if (parkSid && q.some((x) => x && x.sid === parkSid)) {
      log(`[deliver] ${cid}: ${parkSid} is in the list already (handed by the previous run before its park's leave landed) — not added twice`);
      return !stashHold.held() && !landingOwed && !SW().pending(stashFile) ? { stored: true, why: null } : { stored: false, why: notOnDiskWhy() };
    }
    if (judgeEntry(entry)) log(`[deliver] ${cid}: a held entry named a cleared record — stored as the cleared sentence`);
    const before = q.slice();   // the take-back below restores the queue EXACTLY (the cap may drop from anywhere between claimed entries)
    q.push(entry);
    // THE CAP (channel-jump verify r4): the oldest UNCLAIMED entries fall off, a claimed (`ho`) one never does.
    // an eviction is SAID (channel-jump verify r6): the injection walks newest-first, so under sustained arrivals the
    // OLDEST entries are the ones held turn after turn — and the cap then drops exactly those, while the strip's count
    // stays at the cap. A loss the log can trace, never a silence — and (withdraw verify r2) an `evicted` event below.
    // B-f276 1a (the read's must 3): the cap's kept rule reads a FRESH verdict — whenever the cap would bite, the gate judges the whole
    // queue first (the newcomer too): a conversation nobody reads (not running) and the first arrival after a restart (the marks are
    // memory) never evict an entry the gate keeps
    if (q.filter((e) => e && !e.ho).length > STASH_CAP) gateQueue(cid, { write: false });
    const evicted = capUnclaimed(q, cid);
    // r10175 (3): the 30-entry cap's drops (after the held cap's own, which capUnclaimed puts first) become a waiting fact — noted
    // BEFORE the write below, so the fact lands with the queue it was taken from (a take-back undoes it)
    const droppedBefore = dropped[cid] ? JSON.parse(JSON.stringify(dropped[cid])) : null;
    noteDropped(cid, evicted.slice(Number(evicted.heldCap) || 0));
    // AN ENTRY WHOSE PRODUCER TRACKS ITS FATE IS DURABLE BEFORE THE PRODUCER IS TOLD (verify r3, 2026-09-27):
    // a `ref` means somebody records "stored for the next message" off the `stashed` event below — under the
    // 500 ms debounce a SIGKILL / OOM inside that window left the outbox saying `stashed` over a file without
    // the entry, and the next boot's reconcile read the missing entry as "handed with an earlier message"
    // (constructed: the receipt gone, the card said Handed). One synchronous write per owner decision.
    // verify r4: …and when that write FAILS the producer is told so (a throw), never "stashed" — the entry is taken
    // back out (a stashed-in-memory-only receipt the outbox called stored was read as "handed with an earlier
    // message" by the next boot's reconcile, exactly the r3 shape through a full disk instead of the debounce)
    // verify r5: EVERY entry is written the moment it is stashed and its producer hears the verdict — a peer message
    // (`msg send`, a window-share request, a handback) rode the debounce: under the same failed write its sender
    // was told "queued", the entry lived in memory only and vanished at the next restart with one log line. ONE
    // outcome for every producer: on disk, or `{stored:false, why}`. An entry WITHOUT a ref has no other home, so it
    // STAYS in memory (delivered at the next turn while this process lives; the file is retried on its own clock)
    // and the caller relays the truth; an entry WITH a ref has one (the card) and is taken back (r4).
    // r3720: HELD, a ref'd entry is TAKEN into memory like the rest (its producer is told «not on disk»); only a failed write of a list that reads takes it back
    // r8169 (4): at the bound with the list's write still IN FLIGHT the entry is KEPT and answered «not on disk yet» (those bytes may land:
    // taken back, a crash after that landing would deliver it and the producer's own retry again — twice); only a FAILED write takes it back
    const stored = flush();
    if (!stored && entry.ref && !stashHold.held() && !stashInFlight) {
      q.splice(0, q.length, ...before);   // the take-back: the entry out, whatever the cap dropped back in its place
      if (droppedBefore) dropped[cid] = droppedBefore; else delete dropped[cid];   // r10175 (3): nothing was dropped after all
      if (!q.length) delete stash[cid];
      stashChanged(cid);
      throw new Error(`the stash could not be written to disk (${path.basename(stashFile)}) — the entry was not stored`);
    }
    // the journal names an evicted entry by its KIND, a peer by its sender's name — never by a label VibeSpace composed
    // from a record (`Background Work · <the job's name>`): every console line rides the server's ring into each incident
    // captured later, past a "Clear content…" of that job (lane-redact verify r8)
    // B-f276 1a: the held-entries cap's drops (capUnclaimed puts them first) are said in that cap's own words, never as the 30-entry cap's
    const keptOff = evicted.heldCap ? evicted.splice(0, evicted.heldCap) : [];
    if (keptOff.length) log(`[deliver] ${cid}: ${keptOff.length} oldest kept entr${keptOff.length === 1 ? 'y' : 'ies'} (it could not be judged now) fell off the held-entries cap of ${HELD_CAP} a conversation — never delivered`);
    const sentOff = evicted.filter((e) => e.held && e.held.maybeDelivered).length;   // those may have been read: only the others were never delivered (as the jobs' own cap says it)
    if (evicted.length) log(`[deliver] ${cid}: ${evicted.length} oldest waiting entr${evicted.length === 1 ? 'y' : 'ies'} fell off the ${capOf(evicted)}-entry cap (${evicted.map((e) => `${e.source}:${stashKindOf(e)} ${new Date(Number(e.ts) || 0).toISOString()}${e.held && e.held.maybeDelivered ? ' — a may-have-landed copy, gave way first' : ''}`).join('; ')}) — ${!sentOff ? 'never delivered' : sentOff < evicted.length ? 'the others never delivered' : 'not sent again'}`);
    emitStash('stashed', cid, [entry]);
    const due = owes || (tried && tried.lift) || null, lift = due ? { lift: entry.sid } : {};   // …said to the producer too: the entry a lift will hand over by itself, a turn nobody typed (主开发 r18187)
    if (due) for (const fn of [...liftOwedListeners]) { try { fn(cid, { ...due, sid: entry.sid }); } catch (e) { log('[deliver] a listener of what waits for a lift threw:', (e && (e.code || e.name)) || 'error'); } }
    if (keptOff.length) emitStash('evicted', cid, keptOff, { held: q.length, heldCap: HELD_CAP });
    if (evicted.length) emitStash('evicted', cid, evicted, { held: q.length });
    stashChanged(cid);
    if (!stored) { const why = notOnDiskWhy();   // r7045 (3): the one sentence
    const taken = isHeld(), kept = !taken && stashInFlight; if (taken) noteMemOnly(); emitStash('unwritten', cid, [entry], { why, ...(taken ? { taken: true } : {}), ...(kept ? { kept: true } : {}) }); return { stored: false, why, ...lift, ...(taken ? { taken: true } : {}), ...(kept ? { kept: true } : {}) }; }   // r8176 (3): KEPT (its write waits on a slow storage) is one word for every producer, as TAKEN is   // r3919: `taken` = the list is held, the entry is in memory and goes at the next prompt (told, not failed)
    return { stored: true, why: null, ...lift };
  }
  // THE STASH IS VISIBLE (2026-09-27, the owner: "我在界面里完全看不到'有消息在 queue'这件事情"): every write and
  // every drain says so — the hub re-publishes the conversation's `stash` session fact (src/stash-summary.js) and the
  // chat's strip above the composer follows it. Never throws into the ladder.
  const stashChanged = (cid) => { if (cid && capHad.has(cid) && !forCap(cid)) { capHad.delete(cid); require('./spend-guard.js').noteCapWaitOver(cid); }   /* row B-8c64: a prompt took what waited for its packet, or an urgent one did */ keptDrawn.delete(cid); try { onStashChange(cid); } catch (e) { log('[deliver] stash change hook failed:', e.message); } };
  // THE STASH GATE (lane channel-threads verify r3, IDENTITY — reproduced over the real channels engine, this stash and
  // the real injection, agent-routes drainStashUnderCap): a producer files what a CONVERSATION said for an agent's next
  // turn while the agent may see that conversation — a channel watcher's held wake (the message text), a proposal's
  // receipt (the title, the vendor id), a reaction digest; the owner then removes the agent's access; every `read`
  // answered the uniform not-found, and the agent's next prompt drained all three WHOLE. Reach is asked at the LAST
  // moment, here: an entry carrying `about` (its producer's own description of where the words came from — opaque to
  // this module) is judged by every registered gate whenever the queue is READ for delivery or display
  // (`stashEntries` / `stashPeek` — the injection, the hand-over and the strip all read through them): `null` keeps it
  // (asked again at the next read), `{drop:true}` takes it out undelivered (a ref'd or claimed entry is never dropped —
  // its producer / hand-over tracks it — it is re-worded instead), `{text, fromName?}` replaces its words and it is
  // judged no more. A gate that THROWS withholds (fail closed). One synchronous write, one change signal.
  const stashGates = new Set();
  function registerStashGate(fn) { if (typeof fn !== 'function') return () => {}; stashGates.add(fn); return () => { stashGates.delete(fn); }; }
  const WITHHELD_TEXT = 'A VibeSpace notification waiting for this conversation was withheld — where it came from no longer reaches you.';
  // B-f276 (主开发 r520): THE FOURTH VERDICT {keep} — an entry whose reach cannot be judged NOW (a channel file is held: unknown is
  // never an orphan) is neither delivered nor changed: it stays in its place, in its order, its stored bytes untouched (keep writes no
  // text), and every take (stashEntries, a full drain, the stash wake) passes over it; the next read judges it again and, once it
  // can, hands it over ONCE. The mark is memory only — one gate pass's answer, never written.
  const keptNow = new Map();   // cid → Set<entry> kept by the last gate pass
  // ROW B-8893 — WHAT WAITS GOES ON WITH ITS CONVERSATION (主开发 r17058; src/server/waiting-follow.js moves it, src/task-membership.js `heldFor` says where): the
  // list, the retry park and the few marks beside them stand under a conversation's id, and a resume may give it another. Asked by the hook of an id change
  // (task-groups-wiring followIdChange), at a start once the names are known, and at the end of whatever held a thing: a claim, a post, a held file
  const { standsOf, wentOn: standsNow } = require('./waiting-follow.js'), { standsSince } = require('../task-membership.js');
  /** since when the session that has the id `cid` now has run (null: none does here) */
  const beganOf = (cid) => { const s = localSessionFor(cid); return s ? Number(s.createdAt) || 0 : null; };
  const follows = require('./waiting-follow.js').create({ log, closed: () => retryClosed });
  /** may this be handed out under `cid` now (waiting-follow.js keeps)? */
  const keepsFor = (cid) => follows.keeps(cid, beganOf(cid));
  // A FIRST TRY IS ON ITS WAY FOR SECONDS, and what it did not deliver is filed when it has missed: by the park, by the wake an ended conversation is owed, by its caller's stash. It has waited
  // since the ladder was entered, and is dated by that: dated by its miss, words on their way while their conversation went on under another id stood under the earlier one for good. A miss is
  // kept in mind until this turn of the loop is over, for every caller files at once: no caller hands a time about
  const liftOwedListeners = new Set(); let liftKeeper = null;   // …and who has them in mind (src/server/stash-handover.js waitsForLift)
  const justMissed = new Map();   // cid → [{ text, at (the park's clock), wall, from (whose words: its card's name), ended (its answer: the conversation runs nowhere, so a wake may be owed), lift (B-54e3 c3a: { why, places } — refused only for now, by what the hub knows of who pays or for the turn before it: owed to that lift), by: who filed after it already }]
  function noteMiss(cid, text, at, wall, { from = null, ended = false, lift = null, starter = null } = {}) {   // `starter`: whose words they are, for the entry its caller files now
    const m = { text: String(text == null ? '' : text), at, wall, from: String(from || ''), ended, lift, starter, by: new Set() }, l = justMissed.get(cid) || []; l.push(m); justMissed.set(cid, l);
    setImmediate(() => { l.splice(l.indexOf(m), 1); if (!l.length && justMissed.get(cid) === l) justMissed.delete(cid); });
  }
  /** the try that has just missed and for which `by` (the list, a wake) files now, or null: `is` says which it can be. The list: one of these words (a caller may file less than it sent: a peer's words without
   *  the line that says whose they are). A wake keeps no words: one of the same sender that found nobody; a try the park kept, or another sender's, lends it no date. Two may miss in one turn of the loop,
   *  one from before a change and one from after it, and their callers go on in that order: each is taken once by each */
  function missOf(cid, by, is) { const m = (justMissed.get(cid) || []).find((x) => !x.by.has(by) && is(x)) || null; if (m) m.by.add(by); return m; }
  /** a post that began at `since` is over. Where its conversation went on meanwhile, the floor it stamped (later than the change) is that one's too, and everything is asked. Whoever opened the earlier
   *  id again keeps the floor as well: it may be that one's own post, and a floor only ever holds one back */
  function postOver(cid, since) {
    if (follows.stays(cid, since)) return;
    const at = lastPostAt.get(cid), to = at ? follows.nameNow(cid, since) : null;
    if (to && to !== String(cid)) lastPostAt.set(to, Math.max(at, lastPostAt.get(to) || 0));
    follows.followSoon();
  }
  const sameMessage = (a, b) => !!(a && b && a !== b && ((a.sid && a.sid === b.sid) || (a.ref && a.ref === b.ref && String(a.text || '') === String(b.text || ''))));   // mergeQueues' own rule
  /** one entry of the list, from the queue of `from` to that of `to`, by its time. The same message there already: that one stays. One entry a slot: the newer. No cap: it is not a new one */
  function entryGoes(e, from, to, at) {
    const q = stash[from], there = stash[to] || []; if (!q || !q.includes(e) || e.ho) return false;
    const twin = there.find((x) => sameMessage(x, e)), slot = !twin && e.slot ? there.find((x) => x && x.slot === e.slot) : null, stays = twin || (slot && (slot.ho || Number(slot.ts) >= Number(e.ts)) ? slot : null);
    const left = q.filter((x) => x !== e); if (left.length) stash[from] = left; else delete stash[from];
    if (stays) { if (twin && e.wentOut) twin.wentOut = true; return true; }
    standsNow(e, from, at);
    stash[to] = [...there.filter((x) => x !== slot), e].sort((a, b) => (Number(a && a.ts) || 0) - (Number(b && b.ts) || 0));
    return true;
  }
  /** what a keyed slot handed last (wait-watch: the same set is not told twice): the newer of the two */
  function slotGoes(from, slot, to, at) {
    const m = slots[from] && slots[from][slot]; if (!m) return false;
    delete slots[from][slot]; if (!Object.keys(slots[from]).length) delete slots[from];
    const had = (slots[to] || {})[slot]; if (!had || Number(had.at) < Number(m.at)) (slots[to] || (slots[to] = {}))[slot] = { ...m, namedAt: at };
    return true;
  }
  /** the drops at the cap that nobody was told of yet: added to what stands there. A line told and not confirmed yet names its half by `since`: the half that goes on keeps it (takeDroppedAgent) */
  function dropsGo(from, to, at) {
    const d = dropped[from]; if (!d) return false;
    delete dropped[from]; const t = dropped[to];
    if (!t) { dropped[to] = { ...d, namedAt: Number(at) || 0 }; return true; }
    if (d.agent && !t.agent) t.agent = d.agent;
    else if (d.agent) { const a = t.agent, b = d.agent, times = [a.oldestTs, b.oldestTs].map(Number).filter((x) => x > 0); a.n = Number(a.n) + Number(b.n); a.seq = (Number(a.seq) || 0) + Number(b.n); if (a.anon || b.anon) { a.anon = true; a.from = []; a.oldestTs = null; } else { a.from = [...new Set([...a.from, ...b.from])].slice(0, 3); if (times.length) a.oldestTs = Math.min(...times); } }
    if (d.person) t.person = { ...d.person, ...(t.person || {}), n: Number(d.person.n) + ((t.person && Number(t.person.n)) || 0) };
    return true;
  }
  const dropsSince = (d) => { const m = /^([0-9a-z]{6,10})-/.exec(String((d.agent && d.agent.since) || '')); return { namedAt: d.namedAt, filedAt: d.at || (m ? parseInt(m[1], 36) : 0) }; };
  follows.add({
    waiting: () => [
      ...Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c])).flatMap((cid) => stash[cid].filter((e) => e && typeof e === 'object' && !e.ho).map((e) => ({ cid, e, is: 'messages', went: (to, at) => entryGoes(e, cid, to, at) }))),
      ...Object.keys(slots).flatMap((cid) => Object.keys(slots[cid] || {}).map((slot) => ({ cid, e: { filedAt: slots[cid][slot].at, namedAt: slots[cid][slot].namedAt }, key: slots[cid][slot], went: (to, at) => slotGoes(cid, slot, to, at) }))),
      ...Object.keys(dropped).map((cid) => ({ cid, e: dropsSince(dropped[cid]), key: dropped[cid], went: (to, at) => dropsGo(cid, to, at) })),
    ],
    moved: (cids, kept) => {
      if (cids.length) handStash();   // the two queues of a move are one write
      for (const cid of new Set([...cids, ...kept])) stashChanged(cid);
      for (const cid of cids) if ((stash[cid] || []).length > STASH_CAP) log(`[deliver] ${cid}: ${stash[cid].length} entries wait after its messages followed it (cap ${STASH_CAP}): none is dropped by that, the oldest fall off with the next arrivals`);
    },
    lifted: () => { rejudgeKept(); },
  });
  const isKept = (cid, e) => { const k = keptNow.get(cid); return !!(k && k.has(e)); };
  /** row B-333c (主开发 r19514): A CONVERSATION IS DELETED: the messages that wait for its next turn, the one its next start would carry, what a drop at the cap still owed it, and the deliveries that are tried again, a wake it is owed among them (that one could
   *  START it again). Its producers hear `dropped`, as of an entry that a gate takes away → how many went; null: a list is held unread (its caller keeps the debt, and nothing is taken away) */
  function dropConversation(cid) {
    if (stashHold.held() || retryHeld) return null;
    const waits = stash[cid] || [], tried = retry[cid] || [], n = waits.length + tried.length, had = waits.length || slots[cid] || dropped[cid];
    delete stash[cid]; delete slots[cid]; delete dropped[cid]; keptNow.delete(cid);
    for (const e of [...waits, ...tried]) releaseHoldOf(e);   // a turn that will not run is none that was spent
    if (had) handStash();
    if (tried.length) { delete retry[cid]; handRetry(); }
    if (n) emitStash('dropped', cid, [...waits, ...tried]);
    for (const e of tried) emitRetry('dropped', cid, e, { attempts: Array.isArray(e.attempts) ? e.attempts.length : 0, deleted: true });   // (who sent it says so at its place, and keeps no copy for a conversation that is no more)
    if (had || tried.length) { log(`[deliver] ${cid}: ${n} waiting entr${n === 1 ? 'y' : 'ies'} dropped: the conversation was deleted`); stashChanged(cid); }
    return n;
  }
  const keptDrawn = new Map();   // …and by the FIRST pass after a change was told: what the pages were drawn from. A look of one page alone (it connects) moves the last pass, and tells no other page
  const sameKept = (a, b) => (a ? a.size : 0) === (b ? b.size : 0) && [...(a || [])].every((e) => b.has(e));
  function gateQueue(cid, { write = true } = {}) {
    const q = stash[cid];
    const keeps = q && q.length ? keepsFor(cid) : null;   // row B-8893: whose it is by now is not shown, or cannot be asked
    if (!q || !q.length || (!stashGates.size && !q.some((e) => e && (e.judgeOwed || keeps(e))))) { keptNow.delete(cid); return; }
    const kept = new Set();
    const dropped = [];
    let changed = false;
    const memo = new Map();   // ONE pass: a gate may remember what it looked up for this queue (verify r3: the cost)
    for (let i = 0; i < q.length;) {
      const e = q[i];
      // B-f276 A3: an entry whose words a judge could not judge (its store's file held) is judged AGAIN at every read — kept until it can,
      // then judged (a clear reaches it) and handed over once; never delivered with words nobody judged
      if (e && typeof e === 'object' && e.judgeOwed && !judges.length) { kept.add(e); i++; continue; }   // B-f276 1a: no judge registered yet (the boot) — still owed, never handed unjudged
      if (e && typeof e === 'object' && e.judgeOwed) { delete e.judgeOwed; const hit = judgeEntry(e, { owed: true }); if (e.judgeOwed) { if (hit) changed = true; kept.add(e); i++; continue; } changed = true; }   // still owed ⇒ no write
      if (e && typeof e === 'object' && !e.ho && keeps(e)) { kept.add(e); i++; continue; }
      if (!e || typeof e !== 'object' || !e.about) { i++; continue; }
      let v = null;
      for (const fn of stashGates) {
        try { v = fn(cid, e, memo) || null; } catch (err) { log('[deliver] a stash gate threw — the entry is withheld:', err && err.message); v = { drop: true }; }
        if (v) break;
      }
      if (!v) { i++; continue; }
      if (v.keep) { kept.add(e); i++; continue; }   // B-f276: unknown now — neither delivered nor changed
      changed = true;
      if (v.drop && !e.ref && !e.ho) { dropped.push(...q.splice(i, 1)); continue; }
      e.text = typeof v.text === 'string' && v.text ? v.text : WITHHELD_TEXT;
      if (v.fromName !== undefined) e.fromName = v.fromName;
      e.withheld = true;
      delete e.about;
      i++;
    }
    if (kept.size) keptNow.set(cid, kept); else keptNow.delete(cid);
    if (!keptDrawn.has(cid)) keptDrawn.set(cid, kept);
    if (!changed) return;
    if (!q.length) delete stash[cid];
    if (dropped.length) log(`[deliver] ${cid}: ${dropped.length} waiting entr${dropped.length === 1 ? 'y was' : 'ies were'} withheld (${dropped.map((e) => `${e.source}`).join('; ')}) — the producer says where the words came from no longer reaches that conversation`);
    if (dropped.length) emitStash('dropped', cid, dropped);
    if (!write) return;   // stashFor's own ONE flush and change signal carry it (B-f276 1a: a take-back after a failed flush leaves nothing of it on disk)
    handStash();   // U3b: handed — the loop never waits
    stashChanged(cid);
  }
  // A CLAIM (channel-jump verify, 2026-09-27 — reproduced: the user's own message landed while a hand-over was
  // awaiting the ladder's post; the injection's full drain took the same entries and the receipt reached the agent
  // TWICE). The hand-over CLAIMS the entries it is about to deliver: a full drain (the injection routes) leaves a
  // claimed entry in place — it is spoken for, not waiting for a turn — and the claim is released when the hand-over
  // settles (delivered ⇒ taken by identity; refused ⇒ released, exactly as it was).
  // verify r2: THE CLAIM IS THE ENTRY'S OWN `ho` STAMP, WRITTEN THROUGH TO DISK SYNCHRONOUSLY (was: an in-memory Set a
  // restart forgot while the entries stayed on disk ⇒ the next boot's injection re-delivered what the post had
  // carried). The stamp is the hand-over's id; the loader above releases what a dead process left stamped.
  function claimStash(cid, entries, id = null) { if (tornAt != null) tornActed.add(cid);   // (d): this conversation's next turn or hand-over — the torn line has been seen

    const mine = (Array.isArray(entries) ? entries : []).filter((e) => e && typeof e === 'object');
    const tag = id ? String(id) : 'ho';
    for (const e of mine) { sidOf(e); e.ho = tag; }   // B-574d (主开发 r15167): and its own id, where it had none (a keyed slot's entry, an older file's) — the record of delivery names it by that id, and a start takes out only what it can name
    // a claim write that FAILS (the .195 merge, withdraw's checklist ⑧) leaves the `ho` stamp in memory only: a crash
    // before the retry re-delivers at the next boot — a duplicate, never a loss — and is named here, never silent
    if (mine.length && !handStash()) log(`[deliver] ${cid}: the claim of hand-over ${tag} (${mine.length} entr${mine.length === 1 ? 'y' : 'ies'}) could not be written — held in memory; a crash before the retry re-delivers them`);
    let released = false;
    // `wentOut` (B-0ec4; a queued frame's words only, `ref`): an answer that told them left and nobody confirmed it — they wait again and may
    // have been read (a hand-over marks its own: only a post that ended with no word)
    return () => { if (released) return; released = true; let n = 0; for (const e of mine) if (e.ho === tag) { delete e.ho; if (tag === 'carry' && e.ref) e.wentOut = true; n++; } if (n && !handStash()) log(`[deliver] ${cid}: the release of hand-over ${tag} could not be written — held in memory`); if (n) follows.followSoon(); };   // row B-8893: its conversation may have another id since the claim
  }
  function claimedCount(cid) { return (stash[cid] || []).filter((e) => e && e.ho).length; }
  /** Drain a conversation's stash; `only` (a Set of entries read by `stashEntries`) takes exactly those — the
   *  hand-over's "what I delivered" — and keeps whatever arrived meanwhile. A full drain keeps every CLAIMED entry
   *  (a hand-over in flight owns it — see `claimStash`). EVERY drain persists SYNCHRONOUSLY (verify r2): a drain is
   *  a delivery, and a debounced write after it left a 500 ms window in which a killed process re-delivered at its
   *  next boot; a drain happens once per turn, the write is small. */
  function drainStash(cid, only = null, { by = null } = {}) { if (tornAt != null) tornActed.add(cid);   // (d): this conversation's next turn or hand-over — the torn line has been seen

    if (!(only instanceof Set)) gateQueue(cid);   // B-f276: a full drain judges first — a kept entry stays
    // row B-8893: told under an id they have left since (`filedFor`): each is taken where it stands, never told twice
    const far = only instanceof Set ? [...only].filter((e) => e && e.filedFor && !(stash[cid] || []).includes(e)) : [];
    if (far.length) return [[cid, [...only].filter((e) => !far.includes(e))], ...Object.keys(stash).filter((c) => c !== cid && isConvName(c) && Array.isArray(stash[c])).map((c) => [c, far.filter((e) => stash[c].includes(e))])].flatMap(([id, list]) => (list.length ? drainStash(id, new Set(list), { by }) : []));
    const q = stash[cid] || [];
    if (!q.length) return q;
    const byId = only instanceof Set;
    if (byId || q.some((e) => e && (e.ho || isKept(cid, e)))) {
      const mine = byId ? (e) => only.has(e) : (e) => !(e && e.ho) && !isKept(cid, e);   // B-f276 1a (the read's must 4): by id = exactly what went out, kept since or not
      const took = q.filter(mine);
      const keep = q.filter((e) => !mine(e));
      if (keep.length) stash[cid] = keep; else delete stash[cid];
      for (const e of took) if (e && e.ho) delete e.ho;   // what went out carries no claim into a restore
      noteSlotsHanded(cid, took);
      if (took.length) { handStash(); stashChanged(cid); emitStash('drained', cid, took, { by }); }   // U3b: handed — the loop never waits (a kill before its landing delivers again: a duplicate, never a loss)   // `drained` names what was TAKEN, never the whole queue (withdraw r4 + the .195 merge)
      return took;
    }
    noteSlotsHanded(cid, q);
    delete stash[cid]; handStash(); stashChanged(cid);
    emitStash('drained', cid, q);
    return q;
  }
  /** B-574d: the entries a record of delivery names, by their own ids — out of the queue whatever the gate would keep (they were handed over
   *  already), never one a hand-over holds now → what left */
  function takeTold(cid, sids) {
    const told = Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c])).flatMap((c) => stash[c].filter((e) => e && !e.ho && e.sid && sids.has(e.sid)));   // row B-8893: under whatever id each stands by now (an entry's own id is one in the whole list)
    return told.length ? drainStash(cid, new Set(told), { by: 'hand-over' }) : [];
  }
  /** does this very entry still stand in the list, under whatever id? */
  const stashHas = (e) => Object.keys(stash).some((c) => isConvName(c) && Array.isArray(stash[c]) && stash[c].includes(e));
  /** the conversations holding an entry in `slot`, or a set it handed (the watch asks them when their set empties) */
  const slotHolders = (slot) => [...new Set([...Object.keys(stash).filter((cid) => isConvName(cid) && Array.isArray(stash[cid]) && stash[cid].some((e) => e && e.slot === slot)), ...Object.keys(slots).filter((cid) => slots[cid] && slots[cid][slot])])];
  /** a keyed slot's entry that went out: its set is the one it HANDED (written with the drain's own stash write). `at`: since when that entry stood here, so what it handed goes where the
   *  entry would have gone, also where its conversation got another id while an answer held it (row B-8893) */
  function noteSlotsHanded(cid, took) {
    for (const e of took || []) if (e && e.slot) { const at = standsSince(e) || Date.now(); (slots[cid] || (slots[cid] = {}))[e.slot] = { handed: e.setKey || '[]', at }; if (!follows.stays(cid, at)) follows.followSoon(); }
  }
  /** is the entry of this slot in somebody's hands under an EARLIER id of `cid`? It goes on when they let go, or what it handed does */
  const slotHeldBefore = (cid, slot) => Object.keys(stash).some((c) => c !== cid && isConvName(c) && Array.isArray(stash[c]) && stash[c].some((e) => e && e.slot === slot && e.ho && follows.nameNow(c, standsSince(e)) === cid));
  /** ONE ENTRY PER (conversation, slot), REPLACED IN PLACE (lane queued-is-not-woke laws 2 + 3, shape C — the sender's one
   *  waiting entry, 主开发 13:35Z / 13:42Z a). Never counted against STASH_CAP, never evicted, so it never evicts; rendered
   *  whole (`whole`). It is filed again ONLY when its `set` differs from the entry standing there, or — with none there —
   *  from the set it last HANDED (never the same set twice). `envelope` null: the slot's entry leaves (nothing left to say).
   *  A slot entry claimed by a hand-over in flight is left alone (the next call decides). `forget` with a null envelope: the
   *  set it handed is forgotten too (the set emptied — the same member waiting again is a new wait). `about`: judged by the gate at
   *  every read, as stashFor's (B-7169: what a conversation's older messages were; its producer reads it back to renew the entry). → {filed, removed} */
  function stashSlot(cid, slot, envelope, { set = [], forget = false } = {}) {
    if (!cid || !slot) return { filed: false, removed: false };
    const setKey = JSON.stringify([...new Set((set || []).map(String))].sort());
    if (follows.due()) follows.follow({ say: true });   // row B-8893: what it handed under an earlier id is asked for first
    const q = stash[cid] || [];
    if (q.some((e) => e && e.slot === slot && e.ho) || slotHeldBefore(cid, slot)) return { filed: false, removed: false };
    const i = q.findIndex((e) => e && e.slot === slot);
    if (!envelope) {
      const forgot = !!(forget && slots[cid] && slots[cid][slot]);
      if (forgot) { delete slots[cid][slot]; if (!Object.keys(slots[cid]).length) delete slots[cid]; }
      if (i < 0) { if (forgot) handStash(); return { filed: false, removed: false, forgot }; }
      q.splice(i, 1); if (!q.length) delete stash[cid];
      const stored = writeStashNow('msg-stash.json: a keyed slot'); stashChanged(cid);
      return { filed: false, removed: true, forgot, stored, ...(stored ? {} : { why: notOnDiskWhy() }) };   // U5: what the write did
    }
    const handed = ((slots[cid] || {})[slot] || {}).handed;
    if (i >= 0 ? q[i].setKey === setKey : handed === setKey) return { filed: false, removed: false };
    const now = Date.now(), its = follows.stamp(cid, now), about = aboutOf(envelope.about), entry = { source: envelope.source || 'agent', kind: 'notification', ...(about ? { about } : {}), fromName: envelope.fromName || 'VibeSpace', text: String(envelope.text == null ? '' : envelope.text), ts: now, ...(its > now ? { filedAt: its } : {}), whole: true, slot: String(slot), setKey };
    if (i >= 0) q[i] = entry; else (stash[cid] = q).push(entry);
    const stored = writeStashNow('msg-stash.json: a keyed slot'); stashChanged(cid);
    return { filed: true, removed: false, stored, ...(stored ? {} : { why: notOnDiskWhy() }) };   // U5 (r6989): what the write did — «filed» alone said it whatever the write did
  }
  /** Put drained entries BACK, each as itself (the hand-over's frame came back undelivered — verify r2: the codex
   *  wrapper's `peer_message_result ok:false` used to re-stash the ONE combined text as ONE notice; 5 became 1 and the
   *  job results left their own store for good). Order by ts, NO cap (verify r4, below), one change signal. */
  function restoreStash(cid, entries, { keptBy = null, first = null } = {}) {   // U5: keptBy 'handover' — the hand-over memory keeps the originals owed ON DISK (U1: a start's put-back); 'handover-handed' — it holds them too, its own write handed (B-574d: a frame just handed back) and waited for here, before the list's (`first`)
    const mine = (Array.isArray(entries) ? entries : []).filter((e) => e && typeof e === 'object');
    if (!cid || !mine.length) return 0;
    const q = stash[cid] || (stash[cid] = []);
    for (const e of mine) {
      delete e.ho; sidOf(e); judgeEntry(e);
      if (e.slot) { const mem = (slots[cid] || {})[e.slot]; if (mem && mem.handed === e.setKey) delete slots[cid][e.slot]; if (q.some((x) => x !== e && x && x.slot === e.slot)) continue; }   // shape C: it was not handed; a newer slot entry wins
      if (!q.includes(e) && !filedUnder(cid).some((x) => x && x !== e && x.sid && x.sid === e.sid)) q.push(e);   // U1 (r6888): never twice by its id — a start's put-back of a copy the list already holds
    }   // judged at the write like every entry (verify r4)
    q.sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0));
    // NO cap here (verify r4): the restored entries are the OLDEST, so trimming would evict exactly what came back
    // while answering "restored". They wait as if the hand-over had never happened; the next arrival's cap applies.
    if (q.length > STASH_CAP) log(`[deliver] ${cid}: ${q.length} entries wait after a restore (cap ${STASH_CAP}) — the oldest fall off with the next arrivals`);
    const stored = writeStashNow('msg-stash.json: a restore', { first });   // a restore answers «stored» at once (U5): the answer lane's synchronous flush
    stashChanged(cid);
    // a ref'd entry back in the queue is WAITING again (the .195 merge, withdraw's checklist ⑤): without `stashed` its
    // producer's card kept "handed" over a receipt the agent never got; no `evicted` — a restore never trims (jump r4)
    emitStash('stashed', cid, mine);
    follows.followSoon();   // row B-8893: its conversation may have another id since the frame went out
    const keptWhy = { handover: 'not in the list\'s file yet — the hand-over memory keeps them on disk, owed, until the list lands (a restart does not lose them: the next start puts them back)', 'handover-handed': 'not in the list\'s file yet — the hand-over memory holds them too and is being written; they are lost only if VibeSpace ends before either lands' }[keptBy] || null;
    if (!stored) { const taken = isHeld(); if (taken) for (let i = 0; i < mine.length; i++) noteMemOnly(); emitStash('unwritten', cid, mine, { ...(keptWhy ? { kept: keptBy } : {}), why: keptWhy || notOnDiskWhy({ many: true }),...(taken ? { taken: true } : {}) }); }   // r3919 (should): while held, the hold's own words and count
    return mine.length;
  }
  // A FRAME THAT CAME BACK (verify r2): the two stdout consumers re-stash a delivered frame the wrapper could not run.
  // A frame that names a hand-over the hub still remembers is restored as its ORIGINAL entries (the restorer is the
  // hand-over module's — it holds both stores' delivered sets); any other frame is stashed as itself by the caller.
  const restorers = [];
  function registerFrameRestorer(fn) { if (typeof fn === 'function') restorers.push(fn); }
  function restoreFrame(cid, text, meta = {}) {
    meta = { ...meta, letIn: hostOf(cid), lift: holdOwes(cid) };   // (`lift`: its team holds the conversation: what came back goes in at that end)
    for (const fn of restorers) { try { const n = fn(cid, text, meta); if (n) return n; } catch (e) { log('[deliver] frame restore failed:', e.message); } }
    return 0;
  }
  function stashCount(cid) { return (stash[cid] || []).length; }
  /** row B-5e94: WHAT NOBODY CAN PLACE among them (follows.notShown: it is kept for good, handed to no agent), but for one whose words are not judged yet. A person sees whose words they are and may put them away → { n, entries: the oldest first } or null */
  function placeless(cid) { gateQueue(cid); const its = (stash[cid] || []).filter((e) => isKept(cid, e) && !e.ho && !e.judgeOwed && follows.notShown(e)).sort((a, b) => (Number(a.ts) || 0) - (Number(b.ts) || 0)); return its.length ? { n: its.length, entries: its } : null; }
  /** …put away by a person's press, up to the newest that the page showed and no more than `most` of them, the oldest first: they leave the list for good, and whoever sent one hears that nobody read it (`by: 'person'`) → how many */
  function putAway(cid, { upTo, most = Infinity } = {}) {
    const its = placeless(cid), go = new Set(its ? its.entries.filter((e) => (Number(e.ts) || 0) <= Number(upTo)).slice(0, most) : []); if (!go.size) return 0;
    const left = stash[cid].filter((e) => !go.has(e)); if (left.length) stash[cid] = left; else delete stash[cid];
    log(`[deliver] ${cid}: ${go.size} notice${go.size === 1 ? '' : 's'} that nobody could place ${go.size === 1 ? 'was' : 'were'} put away by a person, read by no agent`);
    handStash(); stashChanged(cid); emitStash('evicted', cid, [...go], { by: 'person' });
    return go.size;
  }
  /** B-f276 1a: how many of a conversation's entries the last gate pass KEPT (the wake's claim: every entry kept ⇒ it waits, never ends).
   *  `lifts`: only those a read can still free (row B-8893): what nobody can place is kept for good, and a wake that waited for it would be asked for ever */
  function stashKeptCount(cid, { lifts = false } = {}) { gateQueue(cid); return (stash[cid] || []).filter((e) => isKept(cid, e) && !(lifts && follows.notShown(e))).length; }
  /** row B-96a4: a read that landed among the Task Groups may decide what the last pass KEPT. Each such queue is judged now, and where the kept ones are not the
   *  last pass's, or not those the pages were drawn from, the strip is drawn again: a folder's read is no change of the stash, so nothing else would say it.
   *  Answers how many queues moved. */
  function rejudgeKept() {
    let moved = 0;
    for (const cid of new Set([...keptNow.keys(), ...[...keptDrawn].filter(([, k]) => k.size).map(([id]) => id)])) {
      const was = [keptNow.get(cid), keptDrawn.get(cid)]; gateQueue(cid); const now = keptNow.get(cid);
      if (was.every((k) => sameKept(k, now))) continue;
      moved++; stashChanged(cid);
    }
    return moved;
  }
  /** "CLEAR CONTENT…" (verify r3, 2026-09-28): a held entry that carries a cleared record's words
   *  loses them. `match(entry) → null | {text?, fromName?}` is asked of every queued entry (every
   *  conversation); a non-null answer replaces those fields. A codex owner conversation's wrapper hands
   *  a notification / a group wake it could not queue back here WHOLE (stdout/codex-events.js), so a
   *  clear of the job / the message it carried must reach this file too. Returns the count rewritten. */
  // THE HOLDERS OF A HELD ENTRY'S COPY PAST ITS DRAIN (the lane-redact merge onto 2.369.196): the stash hand-over keeps a
  // delivered hand-over's ORIGINAL entries + its frame text for 24 h (src/server/stash-handover.js `delivered`, on disk in
  // data/stash-handover.json) so a frame the wrapper hands back is restored as itself — a copy of the same words. Each
  // registered holder is asked with the SAME match after the queue, plus the door's own `scope` (a job clear: `jobIds`,
  // for the jobs-store originals a ladder match never sees). Never throws into the door.
  const redactors = [];
  function registerRedactor(fn) { if (typeof fn === 'function') redactors.push(fn); }
  /** B-574d SET TWO — THE CLEAR'S ANSWER WAITS FOR THESE TWO FILES (record-clear.js whenStored, beside the stores it waits for): null = every
   *  clear made here is on disk; else `(answer) → …`, told ONCE on the writer's synchronous road (a clear still waiting at the stop answers
   *  inside the exit's flush). Before, the loop itself waited, and a miss was silent: «cleared», with the words still in the file. A file HELD
   *  (not read): whether it holds the words is not known, and nothing is written over it — «not on disk yet», at once */
  const clearsOwed = new Map();   // file → the number of its newest clear not on disk yet (counted: an earlier clear's landing says nothing of a later one)
  let clearsMade = 0;
  const owesClear = (file) => { const at = ++clearsMade; clearsOwed.set(file, at); SW().afterLanding(file, () => { if (clearsOwed.get(file) === at) clearsOwed.delete(file); }, { what: 'a clear of the words it held', timeoutMs: null }); };
  const clearLanding = () => (stashHold.held() || retryHeld || queued.fileState().unread ? (answer) => answer(false) : clearsOwed.size ? (answer, { press = false } = {}) => { SW().whenDurable([...clearsOwed.keys()], { timeoutMs: clearLandMs, press }, answer); } : null);   // 20 s, the clear's other stores' own bound: under the CLI's 30 s call
  function redactStash(match, scope = {}) {
    let n = 0;
    const touched = new Set();
    for (const [cid, q] of Object.entries(stash)) {
      if (!isConvName(cid) || !Array.isArray(q)) continue;
      for (const e of q) {
        let r = null;
        try { r = match(e); } catch { r = null; }
        if (!r || typeof r !== 'object') continue;
        if (typeof r.text === 'string') e.text = r.text;
        if (typeof r.fromName === 'string') e.fromName = r.fromName;
        n++; touched.add(cid);
      }
    }
    // …AND THE NAMES OF WHAT THE CAP DROPPED (`__dropped`, in the same file; the conversation's next injection tells them): the matcher is asked
    // about each as an entry of that sender with no text of its own
    for (const [cid, d] of Object.entries(dropped)) {
      const a = d && d.agent;
      if (!a || !Array.isArray(a.from)) continue;
      let hit = false;
      const from = a.from.map((fromName) => { let r = null; try { r = match({ source: 'agent', kind: 'notification', fromName, text: '' }); } catch { r = null; } if (!r || typeof r.fromName !== 'string') return fromName; hit = true; return r.fromName; });
      if (hit) { a.from = [...new Set(from)]; n++; touched.add(cid); }
    }
    // THE PARK IS A COPY TOO (notify-retry verify r1, found by the record-clear census and reproduced): a cleared job's
    // words sat in its parked entry and the retry posted them after the clear. The same matcher judges the park's
    // entries; a notification keeps the ladder's head on the sentence (the post is a frame, not a drain row); the
    // card text (a summary of the words) is dropped — the landing card draws the sentence
    let parked = 0;
    // B-0ec4: A WAKE'S OTHER HOLDERS OF WORDS — the deliveries that ride it (`riders`: each one's name and card; one of them may take the wake
    // over, words and all) and the jobs its deliveries name (`metas`: a job's name, and what it said — a parked notice is handed to the next
    // prompt from there, never from its text). Asked of the entry itself and of each rider, by the same matcher
    const jobIds = (scope && Array.isArray(scope.jobIds) ? scope.jobIds : []).map(String), clearRiders = ridersCleared(match, new Set(jobIds));
    for (const [cid, q] of Object.entries(retry)) {
      for (const e of q) {
        const more = clearRiders(e);
        let r = null;
        try { r = match(e); } catch { r = null; }
        if (!r || typeof r !== 'object') { if (more) { n++; parked++; touched.add(cid); } continue; }
        if (typeof r.text === 'string') { if (typeof e.text === 'string') e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }   // B-0ec4: a wake that holds no text gets none (its next card would pass for a report's)
        if (r.cardText === null) {   // a wake that holds a card alone (B-0ec4): none of its words is on any wire, but the card of a hand-over that is being posted is drawn at its end
          e.cardText = null; n++; parked++; touched.add(cid);
          if (e.posting) log(`[deliver] ${cid}: ${e.id} was cleared while its hand-over was being posted — the card of that turn may still show the words before the clear`);
          continue;
        }
        if (typeof r.fromName === 'string') e.fromName = r.fromName;
        // THE WORDS ARE ON THE WIRE (verify r2, reproduced): an entry whose frame is in flight carried the words before the
        // clear — the clear cannot recall them (the CLI's transcript holds the frame). SAID here, and the landing card is
        // built from the entries' words as they stand (the cleared sentence), with `recorded` = the frame as written
        // …unless its stamp is still waited for (B-574d r15177): nothing left yet, and that frame is rendered anew
        if (stamping.has(e)) stamping.set(e, true);
        else if (e.inflight) { e.clearedInFlight = true; log(`[deliver] ${cid}: ${e.id} was cleared while its frame was on the wire — the frame carried the words before the clear (the transcript keeps them); the card will draw the cleared sentence`); }
        n++; parked++; touched.add(cid);
      }
    }
    // AN OWED WAKE'S WORDS ARE ITS PRODUCER'S, rendered before its stamp was waited for: its entry holds none of them for a matcher to read, so ANY
    // clear meanwhile has its frame rendered anew (B-574d r15177)
    for (const e of stamping.keys()) if (isOwed(e)) stamping.set(e, true);
    // THE PARK'S HANDING COPY TOO (the census cure's hunt, finding 9 — 主开发 19:44Z: the clear reaches the parked copy too): an entry
    // that left the park for the jobs store is still WRITTEN into msg-retry.json until its taker's store lands (`handing`) — the same
    // matcher rewrites it, so a kill before that landing never brings the cleared words back from the file at the next boot
    for (const e of handing) {
      const more = clearRiders(e);
      let r = null;
      try { r = match(e); } catch { r = null; }
      if (!r || typeof r !== 'object') { if (more) { n++; parked++; } continue; }
      if (typeof r.text === 'string') { if (typeof e.text === 'string') e.text = e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text; e.cardText = null; }
      if (r.cardText === null) e.cardText = null;
      if (typeof r.fromName === 'string') e.fromName = r.fromName;
      n++; parked++;
    }
    // …and a start past the line's bound (B-0ec4): in no file, but its frame draws its card
    for (const cid of [...lateStarts.keys()]) for (const e of lateOf(cid)) {
      const more = clearRiders(e);
      let r = null;
      try { r = match(e); } catch { r = null; }
      if (r && typeof r === 'object') { e.cardText = null; if (typeof r.fromName === 'string') e.fromName = r.fromName; n++; } else if (more) n++;
    }
    // B-574d SET TWO (主开发 r15056, point 8): both files are HANDED — the loop never waits; the clear's own answer waits for them (clearLanding)
    // …AND FOR WORDS THAT LEFT A MOMENT AGO (主开发 r15681): an entry a turn took, a wake that ended is in no memory any more, but its file holds it
    // until the write that takes it out lands — a file with a write still on its way is waited for too, and nothing more is written for it
    const leaving = (file) => !!SW().pending(file);
    if (parked ? handRetry() : leaving(retryFile)) owesClear(retryFile);
    // B-6b6b: …AND WHAT WAITS IN A WRAPPER'S QUEUE: its words stand in the ledger's file (the wrapper's own copy is out of reach, as a frame on the wire is), and those of a notice nobody has answered yet
    // may be written there. A hand-over's frame is filed under no job's name, so it is asked by the jobs it names too, and is known by its digest from then on: it comes back as what it was made of, cleared there.
    // Nor is the frame of several parked notices: each of its `parts` is asked, and the frame is said anew from them, so the others stay in it
    const cleared = (e) => {
      if (e.parts) { let hit = false; const parts = e.parts.map((p) => { const r = cleared(p); if (!r || typeof r.text !== 'string') return p; hit = true; return { ...p, text: r.text, ...(typeof r.fromName === 'string' ? { fromName: r.fromName } : {}) }; }); return hit ? { text: vibespaceNoticeText(plainRows(parts)), parts } : null; }
      const over = e.kind !== 'notification' ? null : e.over || overOf(e.text), r = match(e) || (over && jobIds.some((id) => namesJob(e.text, id)) ? { text: CLEARED_TEXT } : null);
      return r && typeof r.text === 'string' ? { ...r, text: e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text, over } : r;
    };
    if (queued.redact(cleared) || leaving(queued.file)) owesClear(queued.file);
    for (const q of unsettled.values()) for (const { notice } of q) if (notice) queued.clearFrame(notice, cleared);
    // a clear is written at once and the conversation's `stash` fact re-published (the strip above its composer
    // draws a peer's NAME — a cleared job's `Background Work · <name>` label must not outlive the clear there)
    if (n ? handStash() : leaving(stashFile)) owesClear(stashFile);
    for (const cid of touched) stashChanged(cid);
    for (const fn of redactors) { try { fn(match, scope || {}); } catch (e) { log('[deliver] a stash-copy redactor threw:', e && e.message); } }
    return n;
  }
  /** the clear of what a parked delivery holds beside its own words (redactStash above, judgeParked below): `match` = the clear's matcher, `cleared` = the ids of the jobs it takes → (entry) → whether anything went */
  const ridersCleared = (match, cleared) => {
    const clearRiders = (e) => {
      let any = false;
      for (const m of [...metasOf(e), e.meta]) {
        if (!m || !cleared.has(String(m.jobId))) continue;
        if (m.jobName && m.jobName !== CLEARED_TEXT) { m.jobName = CLEARED_TEXT; any = true; }   // the word, never nothing: a conversation resumed for this job alone still says that something woke it (resumedLine)
        if (m.ev && m.ev.what && m.ev.what !== CLEARED_TEXT) { m.ev.what = CLEARED_TEXT; any = true; }
        if (m === e.meta && isEnded(e) && e.held.reason) { e.held.reason = ''; any = true; }   // why that job asked: its own words
      }
      for (const d of Array.isArray(e.riders) ? e.riders : []) {
        let r = null;
        try { r = match(d); } catch { r = null; }
        if (r && typeof r === 'object') { d.cardText = null; if (typeof r.fromName === 'string') d.fromName = r.fromName; any = true; }
        if (clearRiders(d)) any = true;
      }
      return any;
    };
    return clearRiders;
  };
  // EVERY ENTRY IS JUDGED AT ITS WRITE (lane-redact verify r4, 2026-09-28, reproduced): the clear's `redactStash` rewrites
  // what is QUEUED at that instant — but a frame the wrapper hands BACK later re-enters this queue WHOLE with the words it
  // was given before the clear: a queued notification / group wake dropped by Stop or removed from the codex queue
  // (`peer_message_result ok:false`, an UNBOUNDED window — hours behind a long turn, and past a server restart, since the
  // wrapper's queue outlives this process) through the two stdout consumers' `restoreFrame → 0 → stashFor`, and a
  // delivery that misses while the door runs (the ladder's own `stashFor` after an awaited rung). So the stores that own
  // the words are asked at every stash write (`registerStashJudge`: the jobs engine by the job ids a text names +
  // `clearedAt`, the groups engine by the group a report names + its `cleared` index) — STORE-BACKED, never a memory of
  // past clears, so a hand-back that lands after a restart is judged the same. A judge answers `null` or `{text?,
  // fromName?}`; never throws into the write.
  const judges = [];
  const threwSaid = new WeakMap();   // B-f276 1a: owed entry → the judges whose throw over it was said (memory: a boot says it again, once)
  function registerStashJudge(fn) { if (typeof fn === 'function') judges.push(fn); }
  function judgeEntry(entry, { owed = false } = {}) {
    let hit = false;
    for (const fn of judges) {
      let r = null, threw = false;
      // B-f276 1b (主开发 r809 (3)) THE JUDGES' CONTRACT, worded: a judge's {keep} is its OWN, entry by entry (it answers keep only for an
      // entry of its store); ANY judge's THROW while an owed entry is judged again keeps it — fail closed, said once per (entry, judge)
      try { r = fn(entry); } catch (e) { threw = true; const said = owed ? threwSaid.get(entry) : null; if (!said || !said.has(fn)) log('[deliver] a stash judge threw:', e && e.message); if (owed) { if (said) said.add(fn); else threwSaid.set(entry, new Set([fn])); entry.judgeOwed = true; } r = null; }   // B-f276 1a: re-judging an owed entry, a throw keeps it (unknown is never delivered), said once per (entry, judge)
      if (owed && !threw) { const said = threwSaid.get(entry); if (said) said.delete(fn); }   // it answered: a later throw of it is said again
      if (!r || typeof r !== 'object') continue;
      if (r.keep === true) { entry.judgeOwed = true; continue; }   // B-f276 A3: the store that owns the words cannot judge now (its file is held) — kept until it can
      if (typeof r.text === 'string') entry.text = r.text;
      if (typeof r.fromName === 'string') entry.fromName = r.fromName;
      hit = true;
    }
    return hit;
  }
  /** B-0ec4 unit 2 — …AND A PARKED DELIVERY WHERE THE CLEAR'S OWN HANDS COULD NOT REACH IT (redactStash rewrites what memory holds at that
   *  moment): it came from a file — one that could not be read when the clear was made, or that an earlier process left — or it is parked only
   *  now, with words written before the clear (the clear came while its frame was on the wire). The same judges, asked of the entry and of
   *  every delivery that rides it; about a parked one a judge may also name the jobs cleared since (`jobIds`). A judge that throws takes a card
   *  alone (its message is in the log), a text stays as at the stash's write. → {any: something went, keep: a judge cannot say yet} */
  function judgeParked(e) {
    const jobIds = new Set();
    let keep = false;
    const ask = (x) => {
      let out = null;
      for (const fn of judges) {
        let r = null;
        try { r = fn({ ...x, ...(out || {}) }, { parked: true }); } catch (e) { log(`[deliver] a judge of a parked delivery threw (${(e && (e.code || e.name)) || 'an error'})`); r = typeof x.text !== 'string' && x.cardText ? { cardText: null } : null; }
        if (!r || typeof r !== 'object') continue;
        if (r.keep === true) keep = true;
        for (const id of Array.isArray(r.jobIds) ? r.jobIds : []) jobIds.add(String(id));
        for (const k of ['text', 'fromName']) if (typeof r[k] === 'string') out = { ...(out || {}), [k]: r[k] };
        if (r.cardText === null) out = { ...(out || {}), cardText: null };
      }
      return out;
    };
    for (const x of [e, ...(Array.isArray(e.riders) ? e.riders : [])]) ask(x);   // which of its jobs: their facts go first, then the label is judged by those that stand (clearJobs' own order)
    let any = ridersCleared(ask, jobIds)(e);
    const r = ask(e) || {}, to = {};
    if (typeof r.text === 'string' && typeof e.text === 'string') Object.assign(to, { text: e.kind === 'notification' ? vibespaceNoticeText(r.text) : r.text, cardText: null });
    if (r.cardText === null) to.cardText = null;
    if (typeof r.fromName === 'string') to.fromName = r.fromName;
    for (const [k, v] of Object.entries(to)) if ((e[k] ?? null) !== v) { e[k] = v; any = true; }   // one that reads the sentence already lost nothing now
    return { any, keep };
  }
  /** …asked once, of every judge there is, for every entry that came from a file: at the lift of its hold, and at the first attempt of its
   *  conversation after a start (the stores that judge are made after this one). One a judge cannot say anything about yet is asked again at
   *  the next attempt, and so is one that was parked at such a moment (`askLater`). A TEXT among these is passed over meanwhile, ONE ROUND AND
   *  NEVER MORE (主开发 r15546): for RETRY_FLOOR_MS from the first such answer neither a prompt nor an attempt takes it; what was not at hand is
   *  read off the loop, and the next ask finds it. After that it goes as it is. The round is a time, not a count of asks: one prompt asks this
   *  door twice, and the strip at every list */
  const toAsk = new WeakMap();   // entry → how many judges were asked (none here = nothing to ask)
  const askLater = (e) => { toAsk.set(e, 0); };
  const askOf = (from, to) => { if (toAsk.has(from) && toAsk.get(from) !== judges.length) askLater(to); };   // …and one that folds into another leaves its question with the wake that holds its words now
  const keptAt = new WeakMap();   // entry → when a judge first could not say, asked at a prompt or at an attempt
  const askFiled = (e) => { const n = judges.length; if (!n || !toAsk.has(e) || toAsk.get(e) === n) return false; const v = judgeParked(e); if (!v.keep) toAsk.set(e, n); else if (typeof e.text === 'string' && !keptAt.has(e)) keptAt.set(e, clock.now()); return v.any; };
  const keptUntil = (e) => { const at = toAsk.has(e) && toAsk.get(e) !== judges.length ? keptAt.get(e) : undefined, now = clock.now(); return at <= now && now < at + RETRY_FLOOR_MS ? at + RETRY_FLOOR_MS : 0; };   // 0 = it goes (answered, its round is over, or the clock went back)
  function askParked(cid) {
    let n = 0;
    for (const e of retry[cid] || []) if (e && askFiled(e)) n++;
    if (n) { log(`[deliver] ${cid}: ${n} parked deliver${n === 1 ? 'y' : 'ies'} named a cleared record — kept as the cleared sentence`); handRetry(); stashChanged(cid); }
  }
  /** A READ of one conversation's held entries (2026-09-27 verify: the
   *  channels engine's boot reconcile asks whether a receipt is still
   *  waiting). Copies; never drains, never re-orders. */
  // r3919 (the class): `{memory:true}` — a road that needs only a HIT (the hand-back's dedupe, the reaction digest's caps) reads what memory
  // holds while the list is held: an entry FOUND is evidence; a miss is not absence (the unread list may hold one) and decides nothing
  /** row B-8893: what a producer FILED under `cid`, wherever it waits now: under that id, or gone on with its conversation (the SAME objects; `drainStash` takes each where it stands) */
  function filedUnder(cid) { const id = String(cid); return [...(stash[id] || []), ...Object.keys(stash).filter((c) => c !== id && isConvName(c) && Array.isArray(stash[c])).flatMap((c) => stash[c].filter((e) => e && e.filedFor === id))]; }
  function stashPeek(cid, { memory = false, filed = false } = {}) { const hh = heldHold(); if (hh && !memory) hh.refuse('reading the messages waiting for this conversation'); gateQueue(cid); return (filed ? filedUnder(cid) : stash[cid] || []).map((e) => ({ ...e })); }   // HELD: a road that DECIDES from the stash's silence is told «unknown» (r3104 (a)). `filed`: filedUnder
  /** ONE ENTRY, ONCE (r3329 (2)): `incoming`'s entries after `base`'s — an entry whose acceptance id (`sid`) or producer `ref` the base
   *  already holds is never added again; a slot entry of `incoming` (not in a hand-over) replaces the base's entry of the same slot (round
   *  wozyl97qk (c): the agent never reads one notice twice). → the count added */
  function mergeQueues(base, incoming) {
    let n = 0;
    for (const cid of Object.keys(incoming)) {
      if (!isConvName(cid) || !Array.isArray(incoming[cid]) || !incoming[cid].length) continue;
      const q0 = Array.isArray(base[cid]) ? base[cid] : [];
      // r3663 (1): never by a producer's ref alone (one ref carries different messages: the refresh note's, a doc-edit note's for its file, an
      // app outcome's) — by the acceptance id, or by the ref AND its text together (the same receipt stashed again)
      const keyOf = (e) => JSON.stringify([e.ref, String(e.text == null ? '' : e.text)]);
      const sids = new Set(q0.map((e) => e && e.sid).filter(Boolean)), same = new Set(q0.filter((e) => e && e.ref).map(keyOf));
      const add = incoming[cid].filter((e) => e && typeof e === 'object' && !(e.sid && sids.has(e.sid)) && !(e.ref && same.has(keyOf(e))));
      const slotsIn = new Set(add.filter((e) => e.slot && !e.ho).map((e) => e.slot));
      const kept = q0.filter((e) => !(e && e.slot && !e.ho && slotsIn.has(e.slot)));
      if (add.length || kept.length !== q0.length) base[cid] = [...kept, ...add];
      n += add.length;
    }
    return n;
  }
  /** THE LIST's HOLD LIFTED (r3003 (a), r3720): the list's entries (null: torn bytes kept aside — none) — each judged again by the stores
   *  that own their words, an earlier process's hand-over stamps released — then MEMORY's after them (every entry accepted while held and
   *  not handed out; never twice), ONE write. The merge is that one write; the steps after it are each their own try (afterLift) */
  function liftStash(v, facts) {
    // r3919 (small): THE MERGE IN A TRY THAT KEEPS THE HOLD — computed beside memory (nothing of `stash` is replaced until it ends); a
    // throw takes the hold again (the helper read it as lifted): nothing is written over the list, memory stays as it was, the ladder reads again
    let read, r, released, took, kept = 0;
    try {
      read = STASH_SHAPE(v) ? v : {};
      r = takeReserved(read);
      released = releaseClaims(read);
      for (const q of Object.values(read)) for (const e of q) { try { judgeEntry(e); } catch { } }
      for (const q of Object.values(read)) kept += q.length;
      took = mergeQueues(read, stash);
    } catch (err) {
      log(`[deliver] the stash's lift could not merge the list with memory (${(err && err.message) || err}) — held again: nothing is written over the list; it is read again`);
      try { stashHold.start({ state: 'unreadable', error: { code: 'lift-merge-failed' } }); } catch (e2) { log('[deliver] the stash could not be held again:', e2 && e2.message); }
      return;
    }
    for (const x of released) { releasedAtBoot.push(x); log(`[deliver] ${x.cid}: ${claimedWords(x.ids)}`); }
    stash = read;
    slots = { ...r.sl, ...slots };
    for (const [c, d] of Object.entries(r.dr || {})) if (!dropped[c]) dropped[c] = d;   // r10175 (3): memory's own drop facts win
    tornAt = facts && facts.setAside ? Date.now() : (r.ta != null ? r.ta : tornAt);
    liftingNow = true;
    let ok = false;
    try { ok = writeStashNow('msg-stash.json: the lift'); } finally { liftingNow = false; }   // ONE write to the list — landed, its listeners are the lift's own (afterLift); failed, the landing stays owed
    log(`[deliver] the stash read again: ${facts && facts.setAside ? `torn bytes, kept aside as ${facts.setAside} — none of its entries could be read` : `${kept} entr${kept === 1 ? 'y' : 'ies'} back`}${took ? `, ${took} accepted meanwhile after them` : ''}${ok ? '' : ' — its write failed (retried on its own clock)'}`);
    afterLift();
  }
  /** after the list reads: every strip told once, the owed wakes the hold set aside due NOW (never at their next minute's ask) and the park
   *  armed, the lift's listeners (the receipt reconcile) — each step its own try: a throw in one never stops the next */
  function afterLift() {
    memOnly = 0; memOnlySaid = 0;
    const step = (which, fn) => { try { fn(); } catch (err) { log(`[deliver] the stash's lift — ${which} failed:`, err && err.message); } };   // which: the step's own words (B-ae8c)
    step('the strips', () => { for (const cid of Object.keys(stash)) if (isConvName(cid)) stashChanged(cid); stashChanged(null); });
    follows.followSoon();   // row B-8893: an id may have changed before this list read
    step('the owed wakes', () => { const dueAt = clock.now(); for (const q of Object.values(retry)) for (const e of q) if (e && e.waitsHeld && (e.waitsHeld.stash || e.waitsHeld.by === 'stash-wake') && !e.inflight) e.nextAt = dueAt; scheduleRetry(); });
    for (const fn of liftListeners) step('a lift listener', fn);
  }
  /** r3329 (4) / r3720 (6): an entry kept in memory only while the list is held — the journal COUNTS every one, never names one (no
   *  conversation, no words): a line at the first, again at each doubling, the whole count at the stop or written at the lift */
  function noteMemOnly() {
    memOnly++;
    if (memOnly < Math.max(1, memOnlySaid * 2)) return;
    memOnlySaid = memOnly;
    log(`[deliver] the messages waiting for conversations could not be read — ${memOnly} entr${memOnly === 1 ? 'y' : 'ies'} taken into memory only this hold (a restart before the list reads loses what is still waiting): their producers were told`);
  }
  /** the hub's stop: the last write; what memory still holds UNHANDED while the list is unread is counted (r3728), never named */
  function flushAtStop({ stop = true } = {}) {
    if (!stop) return handStash();   // B-574d: the hand-over memory's lift drops its marks on disk — handed: nobody reads the answer
    const ok = flush('the list\'s own flush (the stop)', { full: true });   // server.js asks it once the exit has begun: the writer owes it to the exit's passes (the list is of its first one); asked outside an exit, the writer's own bound
    // r3728: what memory still holds UNHANDED at this moment — never the hold's acceptances (one handed out at a prompt is not lost)
    const unhanded = isHeld() ? Object.keys(stash).filter(isConvName).reduce((n, c) => n + (Array.isArray(stash[c]) ? stash[c].length : 0), 0) : 0;
    if (unhanded) log(`[deliver] the stop while the messages waiting for conversations are unread: ${unhanded} entr${unhanded === 1 ? 'y' : 'ies'} taken this hold and not handed out ${unhanded === 1 ? 'is' : 'are'} lost with this process (their producers were told)`);
    return ok;
  }
  /** one read again of the held list → true when it reads */
  async function stashReadAgain() { if (stashHold.held()) await stashHold.again(); return !isHeld(); }
  /** The entries waiting for a conversation (the SAME objects — `drainStash(cid, new Set(these))` takes them). Every
   *  read passes the stash gate first (verify r3): what a revoked reach no longer covers is never handed out. */
  function stashEntries(cid, { filed = false } = {}) { gateQueue(cid); return filed ? filedUnder(cid) : (stash[cid] || []).filter((e) => !isKept(cid, e)); }   // B-f276: a kept entry is not handed out · `filed`: a producer looks for what IT filed under that id, wherever it stands, to take it back (row B-8893)

  // ── THE RETRY PARK (see the header constants) ──────────────────────────────
  const clock = retryClock || { now: () => Date.now(), setTimeout: (fn, ms) => { const t = setTimeout(fn, ms); t.unref?.(); return t; }, clearTimeout: (t) => clearTimeout(t) };
  const retryFile = path.join(dataDir, 'msg-retry.json');
  let retry = {};
  // A TORN FILE IS SET ASIDE, NEVER SILENTLY EMPTY (verify r1 N5, reproduced: a torn msg-retry.json read as {} without a
  // word and the next park overwrote its bytes). The bytes move to `msg-retry.json.corrupt-<ts>` (never unlinked — the
  // channel store's rule) with ONE named log line; the park starts empty and the next write makes a fresh file.
  // B-f276's remainder (lane bl-windows, 主开发 r1702 / r2407 — «a parked wake dropped silently»): THE STORE READ (src/store-read.js).
  // The release read a FAILED read (EIO, EACCES, ETIMEDOUT…) as a fresh park: the next park wrote over the file, and every wake
  // the last run had parked — a billed send, a paced wake, a wake owed to an ended conversation — was gone, unsaid. Now a read
  // that failed is NO ANSWER: the park is HELD. Nothing is written over the file; the park works in memory (a miss is still
  // parked and attempted — said: not on disk until the file reads); the file is read again OFF the loop at the park's own roads
  // (a new park, a turn end), never sooner than the store read's own gap after the last read, never by a timer of its own; once it
  // reads, its entries are adopted exactly as the boot adopts them and join the live park. Torn bytes are set aside as before
  // (the read again's off the loop) — and a set-aside that fails leaves them HELD (their only copy), never written over.
  let retryHeld = null;   // { code, why, at, tries, readAt, saidWrite, lasting, asideFailed } while msg-retry.json could not be read
  const RETRY_VALID = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const retryWhy = (a) => (a.code === 'did not parse' ? String((a.error && a.error.message) || 'did not parse') : 'not an object');   // the release's words for torn bytes
  const retryAsideName = () => `${retryFile}.corrupt-${new Date(clock.now()).toISOString().replace(/[:.]/g, '-')}`;   // ONE name for torn bytes (the boot's set-aside and the read again's)
  const RETRY_LASTING = new Set(['EACCES', 'EPERM', 'EISDIR', 'ENOTDIR', 'ELOOP', 'not set aside']);
  /** one read → the store read's answer (an EMPTY file is a fresh park, as before) */
  function retryAnswer(read) {
    if (read && read.error == null && read.text != null && String(read.text).trim() === '') return { state: 'missing', writable: true };
    return SR.storeAnswer(read, { valid: RETRY_VALID });
  }
  function holdRetry(a) {
    const was = retryHeld, code = String(a.code || 'unreadable');
    retryHeld = { code, why: String(a.why || 'the read failed'), at: was ? was.at : clock.now(), tries: (was ? was.tries : 0) + 1, readAt: was ? was.readAt : clock.now(), saidWrite: !!(was && was.saidWrite), lasting: RETRY_LASTING.has(code), asideFailed: !!a.asideFailed || !!(was && was.asideFailed) };
    if (!was) log(`[deliver] data/msg-retry.json could not be read (${code}) — the retry park is HELD: the file is kept as it is and nothing is written over it; the park works in memory (a wake parked now is not on disk until the file reads) and the file is read again at the next park and the next turn end, never on a timer${retryHeld.lasting ? ' — a cause that does not pass by itself: check the file and its access' : ''}`);
  }
  {
    let read;
    try { read = { text: fs.readFileSync(retryFile, 'utf-8') }; } catch (e) { read = { error: e }; }   // the boot's own read (before the first loop turn)
    let a = retryAnswer(read);
    if (a.state === 'corrupt') {
      const aside = retryAsideName();
      let moved = false;
      try { fs.renameSync(retryFile, aside); moved = true; log(`[deliver] data/msg-retry.json could not be read (${retryWhy(a)}) — set aside as ${aside} (${String(read.text).length} bytes kept); the retry park starts empty`); }
      catch (e) { log(`[deliver] data/msg-retry.json could not be read (${retryWhy(a)}) and could not be set aside (${e && e.message}) — its bytes are its only copy: HELD, never written over`); }
      a = SR.afterSetAside(a, moved ? path.basename(aside) : null);
      if (a.state === 'unreadable') a = { ...a, asideFailed: true };
    }
    if (a.state === 'data') retry = a.value;
    else if (a.state === 'unreadable') holdRetry(a);
  }
  let retrySeq = 0;
  // B-54b7 (主开发 r734 (3)): A PARK ID IS UNIQUE BY CONSTRUCTION — this park's own token beside the clock and its count (a process that
  // restarted inside the same millisecond, or under a clock stepped back, minted the previous process's id: its count starts at 1 again)
  const retryRun = require('crypto').randomBytes(4).toString('hex');
  const retryListeners = new Set();
  const turnEndListeners = new Set(), turnFailedListeners = new Set();
  const lastPostAt = new Map();   // cid → the last SUCCESSFUL post's instant (the park's own floor)
  const floorDrops = new Map();   // cid → the instant its floor witness was last DROPPED for a backward clock (verify r4: the second within the hour re-bases)
  const floorRebaseSaidAt = new Map();   // cid → when the re-base was last said
  let parkTimer = null;
  // THE WAKE OWED (lane paced-wake-retry, 2026-11-07 — the owner: «目前 wake 的消息如果被节流排队了，节流时间到了会自动发出吗？… 那这样
  // 会不会导致我需要做自动化任务从此卡住了？»). A wake the wake PACE refused is parked HERE beside a transient miss, with
  // `held.why = 'paced'` and its own schedule: the first retry at the pace window's end, then the backoff and the 60-min /
  // attempt bounds. It differs from a transient entry in three ways, each because a transient entry's frame already left
  // once and an owed wake's never has:
  //   · IT HOLDS NO WORDS. The producer's own store keeps them (the group log, the stash) and `render` reads them as the
  //     frame leaves — so a clear reaches them, a later message rides along, and a turn that carried them is what cancels
  //     the retry (render ⇒ null ⇒ retryTake via 'prompt'). Being wordless it is listed to no drain and no hand-over.
  //   · THE PACE RE-JUDGES IT. `wakePacer(sender)(cid)` is asked at the attempt (a grant is the wake's slot; a post that
  //     did not land refunds it); a refusal re-schedules by its new wait. An owed entry riding a transient's frame asks nothing.
  //   · IT MAY LIVE ON ANY RUNG. A paced target may be a codex wrapper or another machine's, so with no local inbox the
  //     frame goes down the ladder itself, never to `not-running`.
  // The money is the park's: the first attempt authorizes (a paced wake authorized nothing when it was refused), the hold
  // stays on the entry across a transient miss, ONE charge at the landing.
  // THE OWNER'S RULE (the addendum, 2026-11-07): rate limiting is allowed, the ORIGINAL INTENTION is honoured — a request
  // made as a wake WAKES within a bound, never a silent downgrade to «a queue». So this entry has a HARD UPPER BOUND and a
  // WAKE at the end of it: past the 60 minutes (or the attempts) the pace is no longer asked — the frame goes, stamped. The
  // only earlier fulfilment is a better one (a turn the target started carried the words: cancelled). The only outright
  // refusal is the spend gate's, the owner's own dial: the guard files it in For you, the sender hears it on its next turn.
  // A frame that cannot land (a conversation gone, a CLI that never accepts) falls at the bound, said (`paced-out`).
  const isOwed = (e) => !!(e && e.held && e.held.why === 'paced');
  const keptOther = (e) => isOwed(e) && !!e.meta && !!e.meta.keptFor;   // kept for another cause than its pace (groups-engine KEPT_FOR, whatever the word): nothing here says that the pace held it
  // WHAT AN OWED WAKE'S INSTANT IS THE END OF: a wait its producer named (a turn nobody confirmed yet, a log that came late), or the pace, the steps, the floor. In memory alone: after a start of the hub each keeps its instant
  const waitNamed = new WeakSet();
  const stoodFor = (e, wait) => { if (wait) waitNamed.add(e); else waitNamed.delete(e); };
  // THE WAKE OWED TO AN ENDED CONVERSATION (the manager design's piece 7, lane paced-wake-retry, 2026-11-17 — the owner: deliveries
  // resume an ended conversation by default). A job's result / a schedule's reminder to its owner, or a wake an agent sent to ONE
  // addressee, found the conversation ENDED: its words are stashed exactly as before (the producer's own store, durable) and the
  // conversation is owed ONE wake — this entry, ONE per conversation however many deliveries wait. It is a RUNG of this park,
  // never a second queue: it holds no words (the stashes do), asks no pace (THE ONE LINE and the spend guard are its pace), and its
  // attempt does not post — it is handed to the hub's resume line (`registerEndedWake`), whose start asks the account's limit and
  // the spend guard (a probe) BEFORE anything spawns, then claims the stashes, resumes, and hands everything over as ONE message.
  // ANY answer ends the entry (delivered, refused, failed — said to the sender, the journal and the row): no timer retries; the
  // next eligible delivery, a person's Resume or a granted resume asks again (the design: «No timer retries»).
  const isEnded = (e) => !!(e && e.held && e.held.why === 'ended');
  /** A FIRST TRY THE GATE COULD NOT JUDGE, and nothing tried since, by the park or by a person's hand-over that got no answer (主开发 r16886, r16909): whether its conversation runs is no fact of the ledger's, and
   *  nobody has looked yet. At the lift it goes as a first try goes, its local inbox first, else the WHOLE ladder, and what that finds is its producer's FIRST answer */
  const onlyHeld = (e) => !!e && !isOwed(e) && !isEnded(e) && Array.isArray(e.attempts) && e.attempts.length > 0 && e.attempts.every((a) => a && a.phase === 'spend');
  const neverTried = (e) => onlyHeld(e) && !mayHaveRead(e);
  /** …and the same of a wake whose words are its producer's (a group's): a hold of the gate kept it (`liftWaited`, set at that lift), and nothing was posted of it. One that waited for the pace alone falls as it always did */
  const keptAlone = (e) => isOwed(e) && !mayHaveRead(e) && e.attempts.every((a) => a && (a.phase === 'pace' || a.phase === 'spend')), heldAlone = (e) => keptAlone(e) && e.liftWaited === true, firstTry = (e) => neverTried(e) || heldAlone(e);
  // ROW B-8c64 (主开发 r19430 to r19436): A FULL LIMIT IS A WAIT WITH A LIFT, like a gate that could not judge: what it refuses is marked `waitsLift` here, and src/server/spend-guard.js says when
  // that conversation's packet goes (its place is `cap:<conversation>`). All that waits here for it goes in that ONE frame. `packet`: its lift was said, its turn is asked for
  const SP = require('../spend-packets.js');
  const packWaits = (e) => !!(e && e.waitsLift && SA.isPacketWhy(e.waitsLift.why)), holdWaits = (e) => !!(e && e.waitsLift && SA.isHoldWhy(e.waitsLift.why));   // …and like one that its team holds (piece 3 of spending): all of it goes in one packet at the lift
  const capWaits = (e) => !!(e && e.waitsLift && SA.isCapWhy(e.waitsLift.why)), forCap = (cid) => (retry[cid] || []).some((e) => e && (e.capAt || capWaits(e) || e.packet || e.along));   // `capAt`: words that a full limit held once keep their place in its line whatever holds them by then (the turn before them on their account, a ledger not written yet)
  const capHad = new Set(), packetHands = new Set();   // where something waited for one · fn(cid): the stash's hand-over has words of its own for that packet, and takes these along
  const calls = (e) => !!(e && e.urgent && !e.plain), urgentIn = (entries) => { const e = entries.find(calls); return e ? e.urgent : null; };   // …and what its sender calls urgent starts the turn of a frame it is in: { cid, from, name }
  const reasonOf = (entries) => (urgentIn(entries) ? 'urgent' : (entries.find((e) => e.capAt) || entries[0]).spendReason), heldFrom = (entries) => { const at = entries.map((e) => Number(e.capAt) || 0).filter(Boolean); return at.length ? Math.min(...at) : null; };   // `heldFrom`: since when a full limit holds the oldest of them
  const plainHands = new Set();
  /** …asked once more before each try (the yes of an earlier try, given to an urgent turn, goes back with the word): a person may have taken the word away since (src/server/urgent-watch.js may). What lies here then goes as an ordinary one, and waits for a full limit like any */
  function askUrgent(cid) { for (const e of retry[cid] || []) if (calls(e) && !e.inflight) { let v = null; try { v = require('./urgent-watch.js').may(e.urgent); } catch { v = null; } if (v && v.ok === false) { releaseHoldOf(e); e.charged = null; e.plain = true; e.spendReason = e.producer === 'jobs' ? 'job-notification' : 'peer-message'; for (const fn of plainHands) { try { fn(cid, e); } catch (err) { log(`[deliver] ${cid}: whoever shows what is urgent was not told: ${(err && err.code) || 'an error'}`); } } log(`[deliver] ${cid}: ${e.id} was called urgent, and a person took that word away meanwhile: it goes as an ordinary one`); } } }
  /** when it was SAID, on every road and in every frame, and what a frame is sorted by. `firstAt` is another number, the clock of a retry's bound: it moves with each hold */
  const saidAt = (e) => Number(e.saidAt) || Number(e.filedAt) || Number(e.firstAt) || 0;
  const owedProducers = new Map();   // producer → {render(cid, e) → words|null, fell?(cid, e, extra) → true, cancelled?(cid, e)}
  let wakePacer = null;              // (sender, entry) → mayWake — the groups engine's persisted pacer, ONE ledger
  const parkBootAt = clock.now();    // the instant this process's park came up (`unready`'s own bound)
  /** a producer not registered yet (the boot's window before the groups engine exists) is skipped, never judged: the belt paces it */
  const unready = (e) => isOwed(e) && !owedProducers.has(e.producer);
  let retryClosed = false;           // shutdown: no new post leaves (closeRetries)
  const retryInFlight = new Set();   // the attempt promises in flight (settleRetries waits for them)
  // THE ENTRIES A PRODUCER TOOK INTO ITS OWN STORE whose store has not LANDED yet (lane lg-store-writes, the moved2 cure 2 — the
  // jobs store writes through the store writer): gone from the park in memory (no taker here sees them), STILL in its file until
  // the producer's landing — a kill first finds the park's copy, never neither (the step that cannot be undone rides the landing)
  const handing = new Set();
  // B-574d U4 (lane lg-store-writes, 主开发 r8948) — THE PARK IS ONE STORE OF THE STORE WRITER ('msg-retry.write', on the writer's ANSWER
  // LANE, as the list is since U3b). Its probe (test-zz-probe-lgsw-park, never lined) read ONE synchronous replace of the whole file ON
  // THE LOOP per act — ten parks were ten writes, a second of a held loop at a slow storage's 100 ms. Now THREE KINDS OF DOOR, by name:
  //  · HANDED (handRetry — the writer's next write, urgent; the loop never waits): every move, result, sweep, fold, the resume line's
  //    LINE stamp, a hand-over's claim and its release, a prompt's take; a burst of changes is ONE write (the writer takes memory as it
  //    stands then — the 50 ms coalescing of the merges is its own now);
  //  · A DOOR THAT ANSWERS «parked» AT ONCE (writeRetryNow — handed, then the writer's synchronous flush on its answer lane, bounded: it
  //    waits at most for one small write of that lane, never a large store's): a delivery's park, a paced wake's park and its move, a
  //    stopped conversation's first wake, a person's clear; not landed at the bound = owed (it lands by itself);
  //  · A STAMP ON DISK BEFORE A POST (R4: the plain post's claim, the ladder's post, the resume line's posting mark): handed, its own
  //    landing waited for OFF the loop (stampLanded, B-574d r15177: it was a synchronous wait as a park's), on the answer lane (never behind a
  //    large store's write); not landed at the bound = the post does not go, the stamp is owed (it lands by itself).
  // ONE WRITER OF THE FILE: the bytes are made when the writer TAKES them (memory is the truth; the `handing` entries ride them). A failed
  // write is said ONCE A SPELL with what it holds (主开发 r5164 (2)) and written again by the writer on its own clock — the park's own
  // clock is gone.
  let parkFailing = null;   // r5164 (2): a failed park write, said once a spell (the writer writes it again)
  const parkedCount = (o) => Object.values(o).reduce((k, q) => k + (Array.isArray(q) ? q.length : 0), 0);
  /** the park's bytes, made when the writer TAKES them. HELD: refused — nothing is written over a file that could not be read */
  const retryProduce = () => {
    if (retryHeld) throw Object.assign(new Error('msg-retry.json is held (its read failed) — nothing is written over it until it reads'), { code: 'EHELD' });
    for (const [cid, q] of Object.entries(retry)) if (!Array.isArray(q) || !q.length) delete retry[cid];
    let out = retry;
    if (handing.size) { out = { ...retry }; for (const e of handing) out[e.cid] = [...(out[e.cid] || []), e]; }
    return JSON.stringify(out);
  };
  /** the writer's answer for a write of the park: LANDED — on disk again (said once after a failing spell); FAILED — said once a spell */
  const retryWritten = (ok, err) => {
    if (ok) {
      spellLanded(retryFile);
      if (stampSpell) setImmediate(endStampSpell);   // r9153: the landing ends a stamp spell (the next turn: never inside the writer's answer)
      if (parkFailing) { log(`[deliver] the retry park is on disk again (${parkFailing.n} failed write${parkFailing.n === 1 ? '' : 's'} since ${new Date(parkFailing.at).toISOString()})`); parkFailing = null; }
      return;
    }
    if (err && err.code === 'EHELD') return;   // the hold says itself (handRetry)
    if (err && err.code === 'EDROPPED') return;   // r12547 F1 (主开发 r12594 (B)): a write the WRITER DROPPED (EDROPPED: not posted, or its thread lost) is written again by itself — no failing spell, never «could not be saved to disk — held in memory only» (a stamp put back meanwhile posts at the re-made landing)
    if (!parkFailing) {
      parkFailing = { at: clock.now(), n: 0 };
      const n = parkedCount(retry) + handing.size;
      log(`[deliver] the retry park could not be saved to disk (${(err && err.code) || 'an error'}) — its ${n} parked entr${n === 1 ? 'y is' : 'ies are'} held in memory only: ${retryClosed ? 'the stop\'s own write, so they are lost with this stop' : 'lost if VibeSpace restarts before it is written; the store writer writes it again on its own clock'}`);
    }
    parkFailing.n++;
  };
  /** HANDED: the park's next write (urgent, no debounce) — the loop never waits. → false while HELD (memory keeps it; the lift writes) */
  function handRetry() {   // a declaration: the timed-store census reads its site by name (test-architecture §72)
    if (retryHeld) {   // B-f276's remainder: the file could not be read — NOTHING is written over it (said once a hold)
      if (!retryHeld.saidWrite) { retryHeld.saidWrite = true; log('[deliver] the retry park is not written: data/msg-retry.json is HELD (it could not be read) — nothing is written over it until it reads; what is parked now lives in memory'); }
      return false;
    }
    SW().dirty(retryFile, { name: 'msg-retry.write', produce: retryProduce, onWritten: retryWritten, mode: 0o600, rank: 0, urgent: true, answers: true });
    return true;
  }
  /** A DOOR THAT ANSWERS «parked» AT ONCE: handed, then the writer's synchronous flush of the park on its answer lane (bounded). → landed
   *  now; not landed at the bound = owed (its write lands by itself) */
  // B-574d SET TWO (主开发 r15056): it waits AT_ONCE_MS at most (the list's own number, above), once a spell: inside it a door hands its write and
  // does not wait. A stamp that missed its own bound (stampLanded, below) opens the same spell. A healthy landing of the park took a median
  // of 0.80 ms and at the longest 33.65 ms over twenty landings of a 10 KB park on the test kit at load 37 (the measure test-msg-retry-held ⑮
  // prints at every run): the bound is thirteen times the longest. The stop alone keeps the writer's bound (`budgetMs: null`)
  const writeRetryNow = (waitedBy = 'msg-retry.json: a park that answers at once', { budgetMs = AT_ONCE_MS } = {}) => {
    const skip = budgetMs > 0 && inSpell(retryFile);
    if (!handRetry() || skip) return false;
    let r = null;
    try { r = SW().flushSync([retryFile], { waitedBy, ...(budgetMs > 0 ? { budgetMs } : {}) }); } catch (e) { retryWritten(false, e); return false; }
    const left = r && !r.deferred ? (r.left || []).find((x) => x.file === retryFile) : null;
    if (budgetMs > 0 && ranOut(left)) openSpell(retryFile);
    return !!r && !r.deferred && !left;
  };
  /** the park as it is NOW, on disk — waited for OFF the loop, bounded → Promise<boolean> (false while HELD, at a failed write, or still
   *  in flight at the bound) */
  const whenRetryOnDisk = ({ timeoutMs = 3000 } = {}) => {
    if (retryHeld) return Promise.resolve(false);
    if (!SW().pending(retryFile)) return Promise.resolve(true);
    return SW().durable(retryFile, { timeoutMs }).then((ok) => !!ok, () => false);
  };
  /** THE PARK's STATE AS IT IS AT THIS CALL, ITS OWN LANDING — handed, never flushed → a wait `({timeoutMs}) → Promise<boolean>`: on disk by then?
   *  (never the park's newest state: a later change still on its way takes nothing back; a write that FAILED answers false at once). HELD: null */
  const handedLanding = (what) => {
    if (!handRetry()) return null;
    let landed = false;
    const own = SW().afterLanding(retryFile, () => { landed = true; }, { what, timeoutMs: null });
    return ({ timeoutMs = 3000 } = {}) => (landed ? Promise.resolve(true) : Promise.race([own, SW().durable(retryFile, { timeoutMs })]).then(() => landed, () => landed));
  };
  // B-574d (主开发 r15177) — A STAMP BEFORE A POST IS WAITED FOR OFF THE LOOP: the three stamps (the plain post's claim, the ladder's post, the resume
  // line's posting mark) are handed and their own landing awaited, `stampLandMs` (3 s) at most, as a hand-over's claim waits. r9181 gave them
  // 500 ms ON the loop, and a disk that took 700 ms for each write never posted a parked notice by itself. Not landed at the bound, or its
  // write FAILED: the post does not go (r9100), the spell opens and the landing starts it again (r9153). A HELD park (never written over, by
  // design): true, its stamp is not tried — the hold's own law
  const stampLanded = async (what) => {
    const wait = handedLanding(what);
    if (!wait || await wait({ timeoutMs: stampLandMs })) return true;
    if (!parkFailing) openSpell(retryFile);   // late, never failed: the doors wait for nothing meanwhile either
    return false;
  };
  // BOOT: the previous process's holds are gone (the guard is in-memory) — every parked entry is re-judged at its
  // next attempt. An entry stamped `inflight` was being posted when that process stopped: its frame MAY HAVE LANDED
  // (a connect + write on a live socket completes in milliseconds; the stamp is cleared only after the post) — it is
  // NEVER posted again (verify r1 N2, reproduced: the boot re-posted a landed frame = the same notice twice, two billed
  // turns; the CLI's own dedup is "identical to the previous message from this sender", and a restarted hub is a new
  // sender). It falls to the producer's stash at the first sweep, typed not-reachable with `maybeDelivered`, so the
  // next prompt carries it for free. A graceful stop never leaves one: server.js waits for the posts in flight
  // (closeRetries / settleRetries, the hand-over's shape).
  /** THE BOOT's ADOPTION of a parked file's entries (the stamps of a process that stopped) — at the start, and at a HELD file's
   *  read again (B-f276's remainder): the same judgments either way. → {notes, waitedOut} */
  /** ONE MESSAGE, ONE DELIVERY — THE ATTEMPT's OWN LOOK AT THE LIST (主开发 r10072 (1)). A park entry a PREVIOUS run left (adopted here)
   *  whose copy the list already holds (`p-<its id>`: that run handed it to the list for any reason — the cap, a conversation not running,
   *  its attempts used up, a spend gate — and ended before its park's leave landed) is never posted and never falls: it leaves the park as
   *  TAKEN BY THE LIST, one journal line naming the id only, its leave on the list's landing where the list is not on disk. Judged at the
   *  attempt, before any fall or frame: the list is in memory by then — read synchronously at create, before the park is adopted and before
   *  any attempt — or lifted. While the list is HELD (unread) nothing is judged and those PLAIN entries are not posted (NOT READ IS NEVER
   *  EMPTY: an unread list may hold the copy): the floor again, judged at the next attempt. An OWED wake is not held here: its words are read
   *  from its producer's own store at the attempt, and that hook already knows an unread list (the stash-wake's «unknown»). An entry parked in THIS run is never looked at (its own
   *  fall left the park in memory) → the number taken, or null while the list is held */
  const listUnchecked = new WeakSet();
  function takenByList(cid) {
    const q = retry[cid];
    const mine = Array.isArray(q) ? q.filter((e) => e && listUnchecked.has(e)) : [];
    if (!mine.length) return 0;
    if (stashHold.held()) return null;
    const sids = new Set(Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c])).flatMap((c) => stash[c].map((x) => x && x.sid)).filter(Boolean));   // under whatever id it stands by now (row B-8893): an entry's own id is one in the whole list
    for (const e of mine) listUnchecked.delete(e);
    const hit = mine.filter((e) => !e.inflight && !e.ho && e.id != null && sids.has(`p-${String(e.id).slice(0, 80)}`));
    if (!hit.length) return 0;
    for (const e of hit) { removeRetry(e); handing.add(e); log(`[deliver] ${cid}: p-${String(e.id).slice(0, 80)} is in the list already (a previous run handed it there before its park's leave landed) — taken by the list: not posted, not fallen`); }
    leaveParkWhenLanded(hit, !landingOwed && !SW().pending(stashFile) ? [] : [(step) => { whenStashLanded(() => step()); }]);
    return hit.length;
  }
  function adoptRetryDoc(doc) {
    for (const q of Object.values(doc || {})) if (Array.isArray(q)) for (const e of q) if (e && typeof e === 'object') { listUnchecked.add(e); askLater(e); }   // r10072 (1): looked at once against the list; B-0ec4 unit 2: …and asked once of the clears
    const notes = [], heldAtStart = new Set();
    let waitedOut = 0;
    for (const [cid, q] of Object.entries(doc)) {
      if (!Array.isArray(q)) { delete doc[cid]; continue; }
      for (const e of q.slice()) {   // a copy: a posting wake leaves `q` inside the loop
        if (!e || typeof e !== 'object') continue;
        if (e.charged) e.charged.hold = null;
        { const h = e.waitsLift || e.along; if (h && require('../spend-authorizer.js').isPacketWhy(h.why)) heldOut(e, h, clock.now(), 0); }   // row B-8c64: a full limit held it (or its team), also while no hub ran: that is none of a retry's hour
        if (e.waitsLift && require('../spend-authorizer.js').isHoldWhy(e.waitsLift.why) && Array.isArray(e.waitsLift.places) && e.waitsLift.places.length) heldAtStart.add(cid);   // (one that is on hold in its team waits on: that hold is on the disk, and only its own end lets this go. Asked below, for it may have ended while no hub ran)
        else if (e.waitsLift || e.along) { delete e.waitsLift; delete e.along; e.nextAt = clock.now(); } delete e.packet;   // B-ef83 unit 1: owed to an earlier process's lift — this start's own road asks it ONCE
        if (isOwed(e)) { delete e.paceRefusals; delete e.forceRefusedAt; waitedOut++; }   // its schedule starts again here (owedEnd)
        // A WAKE WHOSE FRAME WAS BEING POSTED (主开发 14:26Z — a hard kill between the post and the entry's end): its frame MAY have
        // landed — said, NEVER offered to the line again (a second resume and a second frame = two billed turns for one delivery);
        // the words the hand-over had claimed are released by the stash's own boot and ride the next turn (the park's own rule
        // for its in-flight entries)
        if (isEnded(e) && e.withdrawn) { notes.push(`${cid}: ${e.id} (a wake owed to an ended conversation) — its sender had taken the message back: it is not offered again`); q.splice(q.indexOf(e), 1); continue; }   // B-0ec4
        if (isEnded(e) && e.posting) { notes.push(`${cid}: ${e.id} (a wake owed to an ended conversation) was POSTING its hand-over when the previous server stopped — its frame may have landed: it is not offered again (the words left waiting ride the conversation's next turn)`); q.splice(q.indexOf(e), 1); continue; }
        if (e.inflight && isEnded(e)) { notes.push(`${cid}: ${e.id} (a wake owed to an ended conversation) was in the resume line when the previous server stopped — it posted nothing here (the hand-over is exactly-once by its own claim), so it is offered to the line again`); delete e.inflight; e.nextAt = 0; continue; }
        if (e.inflight) { notes.push(`${cid}: ${e.id} was being posted when the previous server stopped — its frame may have landed, so it is handed to the stash at the first sweep and never posted again`); delete e.inflight; e.maybeDelivered = true; e.nextAt = 0; }
        // A HAND-OVER'S CLAIM IS THE SAME STAMP (verify r2, reproduced): an entry stamped `ho:<id>` was riding a hand-over's
        // frame when the process died inside that post. The stash releases ITS claimed entries at boot (they wait again); a
        // park entry nobody released was invisible to every door — the timer, the turn end, the bound, the hand-over's view
        // all skip a claimed one — and sat in the file for ever, counted as "being retried". It joins its stash siblings:
        // handed to the stash at the first sweep as may-have-landed, never posted by the park again
        if (e.ho) { notes.push(`${cid}: ${e.id} was claimed by ${e.ho === 'carry' ? 'an unconfirmed answer (carry) when the previous server stopped — the answer that told it may have reached the conversation' : `hand-over ${e.ho} when the previous server stopped — its frame may have landed`}, so it is handed to the stash at the first sweep (its siblings wait there) and never posted again`); delete e.ho; e.maybeDelivered = true; e.nextAt = 0; }
      }
    }
    if (heldAtStart.size) setImmediate(() => { if (!retryClosed) for (const cid of heldAtStart) capAgain(cid); });   // (behind the hub's own wiring: the keeper of the holds is there by then)
    return { notes, waitedOut };
  }
  {
    const { notes, waitedOut } = adoptRetryDoc(retry);
    if (Object.keys(retry).length) handRetry();
    for (const n of notes) log(`[deliver] ${n}`);
    if (waitedOut) log(`[deliver] ${waitedOut} paced wake${waitedOut === 1 ? '' : 's'} waited through the downtime — paced out from this boot, never dumped at once`);
    const n = Object.values(retry).reduce((a, q) => a + q.length, 0);
    if (n) log(`[deliver] ${n} parked deliver${n === 1 ? 'y waits' : 'ies wait'} for retry from the previous server`);
  }
  // B-f276's remainder: THE HELD PARK READ AGAIN — off the loop, one read at a time (past RETRY_REREAD_BOUND_MS a new read may start:
  // a read that never settles on a dead mount keeps none from reading for ever — never more than RETRY_REREADS_MAX at once, each
  // holds a thread every file read of the hub shares), never sooner than SR.retryDelay after the last one (30 s doubling to 5 min),
  // at the park's own roads (a new park, a turn end) — NO timer of its own
  let retryReading = null, retryReads = 0, retryReadAt = 0, retryAsiding = false;
  const endedSettledHeld = new Map();   // line 494's follow (r2695 (1)): cid → the outcome of its ended wake that SETTLED while the park was held — until the lift
  /** line 529's small (r2795): THE RECORD IS STICKY AND COMPLETE — once a wake for the conversation was delivered or is running while
   *  the file is held it says so until the lift, whatever outcome comes after, and by every road (the line's answer, its late road) */
  function noteSettledHeld(cid, outcome) {
    if (!retryHeld || !cid) return;
    const was = endedSettledHeld.get(cid);
    if (was === 'delivered' || was === 'running') return;   // sticky: a later failure never writes over a delivery
    endedSettledHeld.set(cid, outcome || 'ended');
  }
  const RETRY_REREAD_BOUND_MS = 30_000, RETRY_REREADS_MAX = 2;
  function rereadRetry() {
    const H = retryHeld;
    if (!H || retryClosed) return null;
    if (retryAsiding) return retryReading;   // a set-aside's rename is out: its own outcome settles the hold — no read starts meanwhile (r2550 (1)(2), carried)
    const now = clock.now();
    if (retryReading) { if (now - retryReadAt < RETRY_REREAD_BOUND_MS || retryReads >= RETRY_REREADS_MAX) return retryReading; }
    else if (now - Number(H.readAt || 0) < SR.retryDelay(H.tries)) return null;
    H.readAt = now; retryReadAt = now; retryReads++;
    const p = fs.promises.readFile(retryFile, 'utf-8').then((text) => ({ text }), (error) => ({ error }))
      .then((read) => { retryReads--; return retryHeld ? applyRetryRead(read) : null; })   // the first answer while held wins
      .catch((e) => log('[deliver] the held retry park\'s read again failed:', e && e.message))
      .finally(() => { if (retryReading === p) retryReading = null; });
    retryReading = p;
    return p;
  }
  /** a read again's answer: data → the file's entries join the park; not there → lifted (nothing of the last run); a failed read →
   *  still held; torn bytes → set aside OFF the loop (one at a time), then lifted — or HELD when the set-aside fails */
  function applyRetryRead(read) {
    if (retryAsiding) return null;   // line 494's follow (its round's smalls): a set-aside's rename is out — its own end settles the hold (never «not there» from a read that met the moved file)
    const a = retryAnswer(read);
    if (a.state === 'unreadable') { holdRetry(a); return null; }
    if (a.state === 'corrupt') {
      retryAsiding = true;
      const aside = retryAsideName();
      return fs.promises.rename(retryFile, aside).then(() => true, (e) => { log(`[deliver] data/msg-retry.json could not be read (${retryWhy(a)}) and could not be set aside (${e && e.message}) — still HELD, never written over`); return false; })
        .then((moved) => {
          retryAsiding = false;
          if (!retryHeld) return null;
          const b = SR.afterSetAside(a, moved ? path.basename(aside) : null);
          if (b.state === 'unreadable') { holdRetry({ ...b, asideFailed: true }); return null; }
          liftRetry(`did not parse — set aside as ${path.basename(aside)} (its bytes kept)`, null);
          return null;
        });
    }
    liftRetry(a.state === 'data' ? 'reads again' : 'is not there (nothing of the last run is parked)', a.state === 'data' ? a.value : null);
    return null;
  }
  function liftRetry(how, doc) {
    const H = retryHeld;
    if (!H) return;
    retryHeld = null;
    let n = 0;
    if (doc) {
      const { notes, waitedOut } = adoptRetryDoc(doc);
      const liftAt = clock.now();
      // B-0ec4 unit 2: a clear made while the file could not be read is told to its entries now — before any of them folds into another, and before the lift's one write
      for (const q of Object.values(doc)) for (const e of q) if (e && typeof e === 'object') askFiled(e);
      for (const [cid, q] of Object.entries(doc)) {
        if (!q.length) continue;
        if (readoptDone) for (const e of q) if (e && e.waitsReadopt) { delete e.waitsReadopt; e.nextAt = clock.now(); }   // the settle ran while the file was held: it runs now
        // r2695 (3): THE BOUND COUNTS FROM THE LIFT for what waited through the hold, as the boot's does from the boot (owedEnd)
        for (const e of q) if (e && typeof e === 'object') e.boundFrom = liftAt;
        // r2695 (1) THE MONEY: one wake per conversation across the lift — the file's ended wake folds into memory's in the resume
        // line, or into the one that settled while held (delivered / running: that resume carried every word waiting)
        const mem = retry[cid] || [];
        const live = mem.find((x) => isEnded(x) && x.inflight);
        const settled = endedSettledHeld.get(cid);
        const keep = [];
        for (const e of q) {
          if (isEnded(e)) for (const s of lateOf(cid)) onStart(s, withRiders(e), false);   // B-0ec4: a start past the line's bound hands over for this one too (it holds the claim: one in the line may be turned away by it)
          if (isEnded(e) && live) askOf(e, live);   // B-0ec4 unit 2
          if (isEnded(e) && live && live.withdrawn) { takeOverStart(live, withRiders(e)); log(`[deliver] ${cid}: the held file's wake owed to the ended conversation (${e.id}) takes over ${live.id}, the resume of a message taken back`); continue; }   // …and so does the one in the line whose own message was taken back
          if (isEnded(e) && (live || settled === 'delivered' || settled === 'running')) {
            if (live) { const f = withRiders(e); for (const x of f.senders || []) if (!live.senders.includes(x)) live.senders.push(x); live.reasons = { ...reasonsOf(f), ...reasonsOf(live) }; live.producers = mergeProducers(live, f); live.metas = [...metasOf(f), ...metasOf(live)].slice(-ENDED_METAS); live.deliveries = (Number(live.deliveries) || 1) + (Number(f.deliveries) || 1); }
            log(`[deliver] ${cid}: the held file's wake owed to the ended conversation (${e.id}) folds into ${live ? `${live.id}, in the resume line now` : `the resume made while the file was held (${settled})`} — one wake per conversation, never a second resume for the same words`);
            if (!live) emitRetry('wake', cid, e, { outcome: settled, why: 'its words rode the resume made while the park\'s file was held (folded at the lift)', code: null, until: null, sessionId: null, attempts: Array.isArray(e.attempts) ? e.attempts.length : 0 });   // r2795 small: its producers keep an answer for the folded entry
            continue;
          }
          keep.push(e);
        }
        if (!keep.length) continue;
        retry[cid] = [...keep, ...mem];   // the file's (older) entries FIRST: a twin fold keeps the older entry's first miss
        n += keep.length;
        stashChanged(cid);
      }
      for (const x of notes) log(`[deliver] ${x}`);
      if (waitedOut) log(`[deliver] ${waitedOut} paced wake${waitedOut === 1 ? '' : 's'} of the held file waited through the hold — paced out from now, never dumped at once`);
    }
    endedSettledHeld.clear();
    log(`[deliver] data/msg-retry.json ${how} — the retry park's hold is lifted (held ${Math.round((clock.now() - H.at) / 1000)} s)${n ? `; ${n} parked deliver${n === 1 ? 'y' : 'ies'} of the last run join the park` : ''}`);
    handRetry();
    scheduleRetry();
    follows.followSoon();   // row B-8893: an id may have changed before this file read
    stashChanged(null);   // row B-8656: a window says how much waits for the conversation before a clear only while all of it can be read (stash-handover.js waitsBefore)
  }
  function onRetry(fn) { if (typeof fn !== 'function') return () => { }; retryListeners.add(fn); return () => retryListeners.delete(fn); }
  /** `fn(ev, cid, entry, extra)` — parked | attempt | delivered | fell; for `fell` a listener answering `true` TOOK
   *  the entry (the producer stashed it in its own store); nobody ⇒ this ladder's stash. Synchronous, never throws
   *  into the park. A taker whose store lands LATER answers `{taken: true, ride(step)}` (fell, and dropped by its judge
   *  with a held line): the park's copy stays in msg-retry.json until `ride` runs the step (the moved2 cure 2). */
  function emitRetry(ev, cid, entry, extra = {}, riders = null) {
    let taken = false;
    for (const fn of retryListeners) {
      try {
        const r = fn(ev, cid, entry, extra);
        if (r === true) taken = true;
        else if (r && typeof r === 'object' && r.taken) { taken = true; if (riders && typeof r.ride === 'function') riders.push(r.ride); }   // the moved2 cure 2: a store that lands later
      } catch (e) { log('[deliver] a retry listener threw:', e && e.message); }
    }
    return taken;
  }
  /** the park's copy of entries a producer took leaves the FILE once every taker's store landed (`riders` — each `ride(step)`
   *  runs step at its landing); none ⇒ now */
  function leaveParkWhenLanded(entries, riders) {
    if (!riders.length) { for (const e of entries) handing.delete(e); handRetry(); return; }
    let left = riders.length;
    const one = () => { if (--left > 0) return; for (const e of entries) handing.delete(e); handRetry(); };
    for (const r of riders) { try { r(one); } catch (err) { log('[deliver] a landing ride threw — the park\'s copy leaves now:', err && err.message); one(); } }
  }
  function onTurnEnd(fn) { if (typeof fn !== 'function') return () => { }; turnEndListeners.add(fn); return () => turnEndListeners.delete(fn); }
  function onTurnFailed(fn) { if (typeof fn !== 'function') return () => { }; turnFailedListeners.add(fn); return () => turnFailedListeners.delete(fn); }
  /** The target's turn state as this server knows it: a chat session's authoritative streaming flag; a terminal
   *  session is read busy only by recent output (unknown ⇒ null) — the R2 measurement rides every attempt. */
  function busyOf(cid) {
    const s = localSessionFor(cid);
    if (!s) return null;
    // a chat session's "busy" is evidence (a record set the flag). "idle" is the default of the flag, and a RESTORED session wires it before any
    // record: that read as "target mid-turn: no" (verify r1 N3, reproduced). Where nobody has said it since, it is said as unknown (src/server/turn-facts.js
    // unread); a chat that this hub started itself and that nobody has written to runs nothing
    if (s.mode === 'chat') return s._isStreaming === true ? true : (TF.unread(s) ? null : false);
    const at = Number(s._lastPtyDataAt) || 0;
    return at && clock.now() - at < RETRY_TERMINAL_BUSY_MS ? true : null;
  }
  const machineTurnFor = (cid) => { try { const s = localSessionFor(cid); if (s) s._machineInputAt = Date.now(); } catch { } };
  const armTurnFor = (cid) => {
    try {
      const s = localSessionFor(cid);
      if (!s) return () => { };
      const prev = s._machineInputAt;
      s._machineInputAt = Date.now();
      const at = s._machineInputAt;
      return () => { if (s._machineInputAt === at) s._machineInputAt = prev; };
    } catch { return () => { }; }
  };
  function retryQueue(cid) { return retry[cid] || (retry[cid] = []); }
  function retryCount(cid) { return (retry[cid] || []).length; }
  function retryPeek(cid) { return (retry[cid] || []).map((e) => ({ ...e })); }
  /** the park's view of a conversation: entries in the STASH's shape (the summary / the hand-over / the drains read
   *  them beside the stash), each carrying its original under `_retry` (the SAME object — `retryTake` takes it). */
  // verify r1 (N1c, reproduced): an entry whose post is IN FLIGHT is not waiting — it is being delivered this instant. The
  // view used to list it, the hand-over claimed + took it, posted its own frame carrying it, and the retry's post landed
  // too: the same notice twice, TWO billed turns. An in-flight entry is invisible to every taker (it is back in the
  // view if its post fails), and the claim / take doors refuse it by construction
  // lane jobs-addressed-push r4 — A PRODUCER RE-ASKS BEFORE ITS PARKED COPY IS DELIVERED (the retry park's twin of the stash
  // gates above): every road that delivers a parked entry reads the park through `retryEntries` (the prompt drain's view, the
  // stash hand-over) or `attemptRetry` (the turn end, the backoff timer) — each asks the entry's PRODUCER's judge first.
  // `false` ⇒ the entry is DROPPED: no post, no wake, no stash (its held authorization given back), said in the log and to the
  // producer ('dropped'). A judge that throws withholds (fail closed, like a stash gate). A producer that registered no judge
  // is owed exactly as before; an in-flight or claimed entry is never judged (its post / hand-over tracks it).
  const retryJudges = new Map();   // producer → (cid, entry) => boolean
  function registerRetryJudge(producer, fn) { if (!producer || typeof fn !== 'function') return () => {}; retryJudges.set(producer, fn); return () => { if (retryJudges.get(producer) === fn) retryJudges.delete(producer); }; }
  function judgeRetries(cid) {
    const q = retry[cid];
    if (!q || !q.length || !retryJudges.size) return;
    const dropped = [], keeps = keepsFor(cid);   // row B-aaf5: one that is kept here, for nobody can say yet whose it is, is not judged by whoever has this id now: its producer may know its reader under the new one already
    for (const e of q.slice()) {
      if (!e || e.inflight || e.ho || aside(e) || keeps(e)) continue;   // B-f276 1a: a held wake is not judged (its producer's file is held)
      const fn = retryJudges.get(e.producer);
      if (!fn) continue;
      let owed = false, threw = false;
      try { owed = fn(cid, e) !== false; } catch (err) { log(`[deliver] ${cid}: the ${e.producer} retry judge threw — ${e.id} is withheld:`, err && err.message); owed = false; threw = true; }
      if (owed) continue;
      releaseHoldOf(e); removeRetry(e); handing.add(e); dropped.push(threw ? Object.assign(e, { _judgeThrew: true }) : e);
    }
    if (!dropped.length) return;
    log(`[deliver] ${cid}: ${dropped.length} parked entr${dropped.length === 1 ? 'y is' : 'ies are'} no longer owed (its producer's judge) — dropped: no post, no wake, no stash (${dropped.map((e) => `${e.producer} ${e.id}`).join('; ')})`);
    // the moved2 cure 2's hunt (3): a judge that HELD a copy as a line of its own store (the jobs store's `unknown`) — the park's
    // copy leaves the file only on that store's landing; the others leave now. B-54b7 (主开发 r576): EACH taken entry leaves at ITS OWN
    // taker's landing, as the fall road's one (a batch's one shared countdown kept every copy of it in the file until its last rider ran:
    // a cap's eviction freed nothing, and a boot during a hold grew the park); the untaken leave in one write
    // its re-read's should 2: a taken entry's leave writes the file ONCE for every entry of the batch that leaves in the same pass (a
    // landing runs its steps together: thirty whole-file writes in a row on the main thread was the cost) — a late leave keeps a copy the
    // jobs store already holds, never neither (its id is known on disk)
    const leaveNow = [];
    let writeOwed = false;
    const leaveOne = (e, riders) => {
      let left = riders.length;
      const one = () => { if (--left > 0) return; handing.delete(e); if (writeOwed) return; writeOwed = true; queueMicrotask(() => { writeOwed = false; handRetry(); }); };
      for (const r of riders) { try { r(one); } catch (err) { log('[deliver] a landing ride threw — the park\'s copy leaves now:', err && err.message); one(); } }
    };
    for (const e of dropped) { const threw = !!e._judgeThrew; delete e._judgeThrew; const riders = []; emitRetry('dropped', cid, e, { attempts: e.attempts.length, ...(threw ? { threw: true } : {}), ...(neverTried(e) ? { first: true } : {}) }, riders); if (riders.length) leaveOne(e, riders); else leaveNow.push(e); }   // r5: a judge that threw is said as such
    if (leaveNow.length) leaveParkWhenLanded(leaveNow, []);
    stashChanged(cid);
  }
  /** how many parked notices a conversation's next hand-over would carry — a COUNT, never judged (the ended row's fact reads it on a GET) */
  function retryWaitingCount(cid) { return (retry[cid] || []).filter((e) => e && !isEnded(e) && !e.inflight && !e.maybeDelivered && !isOwed(e) && !e.ho).length; }
  function retryEntries(cid) {
    askParked(cid);   // B-0ec4 unit 2
    judgeRetries(cid);
    const keeps = keepsFor(cid);   // row B-8893: as an entry of the list is kept (gateQueue)
    return (retry[cid] || []).filter((e) => e && !keeps(e) && !keptUntil(e) && !isEnded(e) && !e.inflight && !e.maybeDelivered && !isOwed(e) && !waitsStart(e)).map((e) => ({ source: 'retry', kind: e.kind, fromName: e.fromName || null, text: e.text, ts: saidAt(e), held: { kind: capWaits(e) || e.along || e.packet ? 'packet' : 'retrying', ...(e.capAt ? { capAt: e.capAt } : {}), nextAt: e.nextAt, attempts: e.attempts.length, phase: (e.attempts[e.attempts.length - 1] || {}).phase || null, busy: (e.attempts[e.attempts.length - 1] || {}).busy ?? null, producer: e.producer || null, meta: e.meta || null, ...readMark(e) }, ho: e.ho || undefined, _retry: e }));
  }
  /** the bound's own words: «did not accept» is a thing nobody knows once a try got no verdict */
  const boundWords = (e, what, n) => `${mayHaveRead(e) ? `${what} was not confirmed` : `the agent did not accept ${what}`} in ${n} attempts`;
  function noteRetryUnanswered(cid, entries) { for (const x of Array.isArray(entries) ? entries : []) { const e = x && x._retry ? x._retry : x; if (inPark(e)) e.unanswered = true; } }   // written with that hand-over's release of its claim, which follows at once
  /** A TURN THAT MAY HAVE RUN IS COUNTED (主开发 r16352, r16356): one notice, one hold — the FIRST try that got no verdict books it (`counted`, on
   *  disk with that try), and the frame that lands later asks the gate for a unit of its own: two possible turns, two units. A later try with no
   *  verdict books nothing more; a try the agent refused by an answer books nothing at all; a fall gives back only what was never booked */
  function countUnanswered(cid, entries, charged) {
    if (!entries.some((e) => !e.counted)) return;
    for (const e of entries) e.counted = true;
    if (!charged) return;
    if (noteSpend) { try { noteSpend({ reason: charged.reason, session: localSessionFor(cid), identity: charged.identity, hold: charged.hold, ...(charged.by ? { by: charged.by } : {}) }); } catch (err) { log('[deliver] spend accounting failed:', (err && (err.code || err.name)) || 'error'); } }
    charged.hold = null;
  }
  function releaseHoldOf(e) {
    if (e && e.charged && e.charged.hold && releaseSpend) { try { releaseSpend({ reason: e.charged.reason, identity: e.charged.identity, hold: e.charged.hold }); } catch (err) { log('[deliver] releasing the parked hold failed:', err.message); } }
    if (e && e.charged) e.charged.hold = null;
  }
  const inPark = (e) => !!(e && retry[e.cid] && retry[e.cid].includes(e));
  // ROW B-8893, THE PARK'S SIDE OF THE MOVE (src/server/waiting-follow.js): what is parked, and the marks of a conversation that stand beside it
  const sameParked = (a, b) => a !== b && !isOwed(a) && !isEnded(a) && !isOwed(b) && !isEnded(b) && a.producer === b.producer && a.text === b.text && !!(a.meta && b.meta && a.meta.jobId && a.meta.jobId === b.meta.jobId && a.meta.ev && b.meta.ev && a.meta.ev.at === b.meta.ev.at);   // one event told to two ids that are one conversation's
  /** one entry, to the queue of `to`. Its marks go along (its tries, its hold, its bound, when it is due): it is owed as it was, once. The wake of an ended conversation that finds a start of
   *  `to` under way rides that one; two of one kind there are one at the next attempt, as ever (attemptEnded, foldOwedTwins). `goes(to, e)`, a producer's own word (registerOwedWake): false =
   *  what it wakes for still stands under the earlier id */
  function parkGoes(e, to, at) {
    const from = e.cid; if (!inPark(e) || e.inflight || e.ho || unready(e)) return false;
    const ps = producersOf(e), goes = ps.map((p) => { const h = owedProducers.get(p); if (!h || typeof h.goes !== 'function') return true; try { return h.goes(to, e) !== false; } catch { return false; } });
    if (ps.length && !goes.some(Boolean)) return null;
    const there = retry[to] || [], twin = there.find((x) => x && sameParked(x, e)), starts = isEnded(e) ? startsOf(to) : [], said = endedAnswers.get(from);
    if (twin) { releaseHoldOf(e); if (e.counted) twin.counted = true; if (mayHaveRead(e)) twin.unanswered = true; }
    removeRetry(e);
    if (isEnded(e) && said && said.outcome === 'waits') { endedAnswers.delete(from); if (!endedAnswers.has(to)) endedAnswers.set(to, said); }
    if (twin) return true;
    for (const s of starts) onStart(s, withRiders(e));   // (one past the line's bound hands over for this one too: as parkEndedWake has it)
    if (starts.some(inPark)) return true;
    standsNow(e, from, at); e.cid = to;
    retry[to] = [...there, e].sort((a, b) => (Number(a && a.firstAt) || 0) - (Number(b && b.firstAt) || 0));
    if (isOwed(e)) foldOwedTwins(to);
    return true;
  }
  follows.add({
    waiting: () => [
      ...Object.keys(retry).flatMap((cid) => retry[cid].filter((e) => e && typeof e === 'object' && !e.inflight && !e.ho).map((e) => ({ cid, e, is: 'wakes', went: (to, at) => parkGoes(e, to, at) }))),
      ...[...armedHandover].map(([cid, a]) => ({ cid, e: { filedAt: a.at, namedAt: a.namedAt }, shown: false, went: (to, at) => { armedHandover.delete(cid); if (!armedHandover.has(to)) armedHandover.set(to, { ...a, namedAt: at }); return true; } })),
      ...[...lastPostAt].map(([cid, at]) => ({ cid, e: { filedAt: at }, shown: false, went: (to) => { lastPostAt.delete(cid); lastPostAt.set(to, Math.max(at, lastPostAt.get(to) || 0)); return true; } })),   // the floor between two posts is the conversation's
    ],
    moved: (cids, kept) => { if (cids.length) { handRetry(); scheduleRetry(); } for (const cid of new Set([...cids, ...kept])) stashChanged(cid); },
    lifted: () => { let n = 0; for (const q of Object.values(retry)) for (const e of q) if (e && e.waitsHeld && e.waitsHeld.names && !e.inflight) { e.nextAt = clock.now(); n++; } if (n) scheduleRetry(); },   // set aside while the names could not be asked: judged now, not at its next minute
  });
  /** a post that found nobody: those of `entries` that still stand under `cid`. The others went on with their conversation while it was on its way, and are tried there now, or are one there with their like (sameParked) */
  function stillHere(cid, entries) {
    follows.follow({ say: true });
    const went = entries.filter((e) => inPark(e) && e.cid !== cid); for (const e of went) e.nextAt = clock.now();
    if (went.length) { handRetry(); scheduleRetry(); }
    return entries.filter((e) => inPark(e) && e.cid === cid);
  }
  function removeRetry(e) {
    const q = retry[e.cid];
    if (!q) return;
    const i = q.indexOf(e);
    if (i >= 0) q.splice(i, 1);
    if (!q.length) delete retry[e.cid];
  }
  // A HELD AUTHORIZATION IS GIVEN BACK ON ITS OWN TTL, never on a reschedule: the hold binds the ceiling like a
  // charge, so a parked slot must not refuse the account's real turns for the hour a park can last — but inside
  // the TTL a turn-end attempt converts it without asking again (ONE authorization), so it is released only when
  // the guard would expire it anyway (a hair before, so the guard's "expired with no charge" census stays clean)
  const HOLD_RELEASE_MARGIN_MS = 5 * 1000;
  const holdDueAt = (e) => (e && e.charged && e.charged.hold ? (Number(e.charged.holdAt) || 0) + RESERVE_TTL_MS - HOLD_RELEASE_MARGIN_MS : Infinity);
  /** A STAMP IN THE FUTURE IS THE CLOCK'S, NOT THE ENTRY'S (verify r2): `firstAt` / `holdAt` ahead of now are re-based to now,
   *  a `nextAt` further off than the longest step is pulled to the entry's own step — the bound and the backoff keep
   *  counting from the moment the leap was seen; said once per entry. Runs at every schedule and attempt. */
  function repairClock() {
    const now = clock.now();
    const maxStep = RETRY_STEPS_MS[RETRY_STEPS_MS.length - 1];
    let n = 0;
    for (const [cid, q] of Object.entries(retry)) for (const e of q) {
      if (!e || typeof e !== 'object') continue;
      const back = Math.max(Number(e.firstAt) - now, e.charged ? Number(e.charged.holdAt) - now : 0, Number(e.nextAt) - now - maxStep);
      if (!(back > 0)) continue;
      if (Number(e.firstAt) > now) e.firstAt = now;
      if (e.charged && Number(e.charged.holdAt) > now) e.charged.holdAt = now;
      if (Number(e.nextAt) > now + maxStep) e.nextAt = now + RETRY_STEPS_MS[Math.min(Math.max(0, e.attempts.length - 1), RETRY_STEPS_MS.length - 1)];
      n++;
      log(`[deliver] ${cid}: ${e.id} was stamped ${Math.round(back / 60000)} min in the future — the clock went back; its first miss, hold and next attempt are re-based to now (the 60-min bound counts from here)`);
    }
    // THE FLOOR'S WITNESS TOO (verify r3, reproduced): `lastPostAt` is this process's memory of the last LANDED post; a
    // clock that stepped back after one left it in the future, `since` read negative, every attempt for the length of
    // the step hit the floor and rescheduled (120 times over an hour), and the entry expired without ever being posted.
    // A witness ahead of now is no witness: it is DROPPED (a floor re-based to now would hold the next frame 30 s for a
    // post that, by this clock, never happened — the "held instead of woken" shape the lane exists to end) and said once
    // …ONCE AN HOUR (verify r4, reproduced: a clock that KEEPS stepping back — two time daemons fighting — found every
    // witness in the future, dropped it at every attempt and posted seven frames in the same millisecond, seven billed
    // wakes with no floor between them; the money was bounded only by the spend ceiling). The first drop stands; a
    // second future witness within the hour of it is RE-BASED to now instead (one floor held — the lesser harm while
    // the clock misbehaves), said once an hour
    for (const [cid, at] of lastPostAt) {
      if (!(at > now)) continue;
      const prevDrop = floorDrops.get(cid) || 0;
      if (prevDrop && now - prevDrop < FLOOR_DROP_WINDOW_MS) {
        lastPostAt.set(cid, now); n++;
        const saidAt = floorRebaseSaidAt.get(cid) || 0;
        if (!(saidAt && now - saidAt < FLOOR_DROP_WINDOW_MS)) { floorRebaseSaidAt.set(cid, now); log(`[deliver] ${cid}: the last landed post was stamped in the future again within the hour — the clock keeps going back; the witness is re-based to now (one floor held, not dropped) and this is said once an hour`); }
        continue;
      }
      floorDrops.set(cid, now); lastPostAt.delete(cid); n++;
      log(`[deliver] ${cid}: the last landed post was stamped ${Math.round((at - now) / 60000)} min in the future — the clock went back; the witness is dropped (no floor)`);
    }
    if (n) handRetry();
    return n;
  }
  const readsFirst = new Set();   // the conversations whose due wakes wait for what their producer reads first (runDueRetries): no timer is armed for them meanwhile, the end of that wait tries them
  /** schedule the one park timer at the earliest due attempt or hold release */
  function scheduleRetry() {
    if (parkTimer) { clock.clearTimeout(parkTimer); parkTimer = null; }
    if (retryClosed) return;
    repairClock();
    let due = Infinity;
    for (const [cid, q] of Object.entries(retry)) for (const e of q) {
      if (!e || e.inflight) continue;   // an in-flight entry arms nothing (its hold is the post's; a due hold on it re-armed the timer at 0 ms)
      if (holdDueAt(e) < due) due = holdDueAt(e);
      if (!e.ho && !e.waitsReadopt && !e.waitsLift && !waitsStart(e) && !readsFirst.has(cid) && Number(e.nextAt) < due) due = Number(e.nextAt);   // a wake waiting for the re-adoption arms no timer
    }
    if (!Number.isFinite(due)) return;
    parkTimer = clock.setTimeout(() => { parkTimer = null; runDueRetries().catch((e) => log('[deliver] retry sweep failed:', e && e.message)); }, Math.max(0, due - clock.now()));
  }
  async function runDueRetries() {
    repairClock();
    const now = clock.now();
    let changed = false;
    for (const q of Object.values(retry)) for (const e of q) if (e && !e.inflight && holdDueAt(e) <= now) { releaseHoldOf(e); changed = true; }   // never an in-flight entry's (verify r1): the post's own outcome converts or keeps it within seconds
    if (changed) handRetry();
    const due = [];
    for (const [cid, q] of Object.entries(retry)) if (!readsFirst.has(cid) && q.some((e) => e && !e.inflight && !e.ho && !e.waitsReadopt && !e.waitsLift && !waitsStart(e) && Number(e.nextAt) <= now)) due.push(cid);
    const dueOf = (cid) => (retry[cid] || []).filter((e) => e && !e.inflight && !e.ho && !e.waitsReadopt && !e.waitsLift && !waitsStart(e) && Number(e.nextAt) <= clock.now());
    const wasDue = new Set(due.flatMap(dueOf));   // r16886: what the belt below judges — a wake that came to be owed INSIDE this sweep (its first try found the conversation ended) has had no pass yet: it goes on the next timer, never 30 s later
    const belt = (cids) => {
      let belted = 0;
      for (const cid of cids) for (const e of (retry[cid] || [])) if (wasDue.has(e) && !e.inflight && !e.ho && !e.waitsReadopt && !e.waitsLift && !waitsStart(e) && Number(e.nextAt) <= clock.now()) { e.nextAt = clock.now() + RETRY_STEPS_MS[0]; belted++; }
      if (belted) { handRetry(); log(`[deliver] ${belted} parked entr${belted === 1 ? 'y was' : 'ies were'} still due after the sweep — paced to ${RETRY_STEPS_MS[0] / 1000} s (a sweep that moves nothing must not re-arm at once)`); }
    };
    const tryDue = async (cid) => {
      putBackNow.delete(cid);
      await runAttempt(cid, 'timer');   // one frame per conversation: a due entry carries the not-yet-due ones along
      if (putBackNow.delete(cid)) await runAttempt(cid, 'timer');   // B-574d (r15177): its ground moved while its stamp was waited for: judged again NOW, once a sweep (a second put-back is the belt's)
      if (putBackNow.delete(cid)) for (const e of retry[cid] || []) wasDue.add(e);   // …of every wake in that frame, the ones it carried along too: put back at «now» by turns, two of them would ask again without a pause (主开发 r18187)
    };
    const apart = [];
    for (const cid of due) {
      // B-f276 1a (the fourth read's must): a conversation whose due wakes are ALL held is asked by THE DOOR ALONE — never a whole attempt
      // dragging its other wakes in once a minute (their pace asked, rows, writes, events, a force come early); a wake the door lifts is
      // due at once and runs in this conversation's attempt, here
      const d = dueOf(cid);
      if (d.length && d.every(aside)) { asideHeld(cid); if (!dueOf(cid).some((e) => !aside(e))) continue; }
      // B-574d (r18035): a wake whose words are read first waits for that read ALONE: a slow log of one group holds back no other conversation's wake
      const { reads } = owedReads(cid);
      if (reads) {
        readsFirst.add(cid);
        const p = reads.then(() => tryDue(cid)).then(() => belt([cid]), (err) => { log(`[deliver] ${cid}: a due wake that waited for its words failed (${(err && err.code) || 'an error'}): it stays and is tried again`); belt([cid]); }).finally(() => { readsFirst.delete(cid); retryInFlight.delete(p); scheduleRetry(); });
        retryInFlight.add(p); apart.push(p); continue;
      }
      await tryDue(cid);
    }
    // THE BELT (verify r1): an entry still due after its conversation's pass was not moved by anything above — it is
    // paced to the first step, never left to re-arm the timer at 0 ms (a hot loop is the one failure a park must not have)
    belt(due.filter((cid) => !readsFirst.has(cid)));
    scheduleRetry();
    if (apart.length) await Promise.all(apart);
  }
  /** the one that gives way where too many wait: the oldest, never one that its producer holds, and one its sender calls urgent (row B-8c64) only where nothing else is left */
  /** WHAT COMES FOR ONE THAT IS ON HOLD IS KEPT: a hold may stand for days, so what waits for its end is no part of the thirty a conversation keeps, up to HOLD_CAP of its own; past that the oldest of them falls, as any */
  const keptByHold = (cid, e) => holdWaits(e) && (retry[cid] || []).filter(holdWaits).length <= HOLD_CAP;
  const oldestToGo = (l) => l.find((x) => !x.waitsHeld && !calls(x)) || l.find((x) => !x.waitsHeld);
  /** `opts` = the ladder call's own (the relay of its caller's fromName / cardText / group / retry) */
  function parkRetry(cid, text, opts, { kind, spendReason, charged, attempt, waitsLift = null, urgent = null }) {
    const now = clock.now();
    rereadRetry();   // B-f276's remainder: a HELD park's file read again at the park's own road (no-op when it reads)
    const e = { id: `rt-${now.toString(36)}-${retryRun}-${++retrySeq}`, cid, text, fromName: opts.fromName || null, cardText: opts.cardText || null, kind, ...(opts.group ? { group: opts.group } : {}), ...(whoseWords(opts, spendReason) ? { starter: whoseWords(opts, spendReason) } : {}), spendReason, producer: (opts.retry && opts.retry.producer) || null, meta: (opts.retry && opts.retry.meta) || null,
      charged: charged ? { reason: charged.reason, identity: charged.identity ? { key: charged.identity.key, name: charged.identity.name || charged.identity.key } : null, hold: charged.hold || null, holdAt: now, ...(charged.by ? { by: charged.by } : {}) } : null,
      filedAt: Number(opts.since) || follows.stamp(cid, now), saidAt: Math.min(now, Number(opts.retry && opts.retry.meta && opts.retry.meta.ev && opts.retry.meta.ev.at) || now), firstAt: now, attempts: [attempt], nextAt: now + RETRY_STEPS_MS[0], retries: 0, ...(waitsLift ? { waitsLift } : {}), ...(urgent ? { urgent } : {}) };   // B-ef83 unit 1's cure: a held first try's mark rides the write that parks it
    if (sentUnanswered(attempt)) countUnanswered(cid, [e], e.charged);
    if (judgeParked(e).keep) askLater(e);   // B-0ec4 unit 2: a clear made while its frame was on the wire found it nowhere
    if (!follows.stays(cid, e.filedAt)) follows.followSoon();   // row B-8893: so did a change of its conversation's id
    retryQueue(cid).push(e); if (capWaits(e)) { capHad.add(cid); e.capAt = now; }   // `capAt`: since when a full limit holds it
    writeRetryNow();
    scheduleRetry();
    stashChanged(cid);
    emitRetry('parked', cid, e, { nextAt: e.nextAt, phase: attempt.phase, busy: attempt.busy, late: attempt.late || 0 });
    // the cap counts the entries WAITING (not in flight, not claimed) and the oldest of them falls — said by name with its
    // age. An entry in flight or claimed is spoken for and lands or returns within seconds; counting it made a thirty-first
    // park, arriving while thirty were on the wire, the only waiting entry — evicted at once and called "the oldest",
    // though the frame landed a second later and it would have ridden the next one (verify r2, reproduced)
    // …nor one marked may-have-landed at boot (verify r3): it is leaving at the first sweep, and evicting it here would
    // call a possible repeat "the oldest waiting" and stash it without the may-have-landed word
    const waiting = () => (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !x.maybeDelivered && !keptByHold(cid, x));
    if (waiting().length > RETRY_CAP) asideHeld(cid);   // B-f276 1a (the read's must 1): the door first — a held wake is never the cap's victim (fellRetry would fall it over its producer's held file)
    for (let victim; waiting().length > RETRY_CAP && (victim = oldestToGo(waiting()));) {   // B-ef83 unit 1's cure (r4410 MUST 2): a wake waiting on the gate's lift is the cap's as at the release — only a producer-held wake (waitsHeld) is never its victim
      log(`[deliver] ${cid}: the retry park holds ${RETRY_CAP} waiting per conversation — ${victim.id} (the oldest waiting, parked ${Math.round((now - Number(victim.firstAt || now)) / 1000)} s ago${(retry[cid] || []).length - waiting().length ? `; ${(retry[cid] || []).length - waiting().length} more on the wire, claimed or leaving`: ''}) falls to the stash, evicted`);
      fellRetry(victim, 'not-reachable', `the retry park holds ${RETRY_CAP} per conversation — the oldest falls to the stash`, { evicted: true });
    }
    return e;
  }
  /** PARK A WAKE THE PACE REFUSED → {parked, id, retryAt, retryInMs, merged} | null (shutting down: nothing will retry it).
   *  ONE entry per (producer, key): a second paced wake moves the same entry — two paced wakes = ONE frame, one wake. */
  function parkOwedWake(cid, { producer, key, retryInMs, spendReason = 'peer-message', kind = 'peer', fromName = null, sender = null, reason = 'paced', text = 'A wake VibeSpace held for the pace', meta = null, merge = null, lift = null, urgent = null } = {}) {   // `urgent` (row B-8c64): it goes at once; `lift` (B-54e3 c3a): {why, places} — refused by the gate for moments, not by the pace: asked at that lift, once, never by a timer
    if (!cid || !producer) return null;   // shutting down parks too: the file holds the debt, the next boot fires it (scheduleRetry arms nothing while closed)
    rereadRetry();   // B-f276's remainder: a HELD park's file read again at the park's own road (no-op when it reads)
    // THE ONE GATE, in the door every park goes through (acceptance r6, P22, measured: the receipt road parked with no gate, so a live agy drafter was promised «sends it in N s» and was then called «not running»): a wake that could not fire is never parked, and the answer says why
    const blocked = wakeBlock(cid);
    if (blocked) { log(`[deliver] ${cid}: a ${meta && meta.keptFor ? 'kept' : 'paced'} wake is not parked, it could not fire (${blocked.cause}): ${blocked.why}`); return { parked: false, blocked }; }
    const now = clock.now();
    const at = urgent ? now : now + Math.max(OWED_MIN_WAIT_MS, Number(retryInMs) || 0), waits = !lift && !!(meta && meta.keptFor);
    const same = (retry[cid] || []).find((x) => isOwed(x) && x.producer === producer && x.key === key && !x.inflight && !x.ho && !x.maybeDelivered);   // one on the wire already carries the older words: this wake is its own
    if (same) {
      same.meta = typeof merge === 'function' ? merge(same.meta, meta) : meta; if (urgent) { Object.assign(same, { urgent, urgentAt: now, spendReason: 'urgent' }); delete same.plain; if (capWaits(same)) { heldOut(same, same.waitsLift); delete same.waitsLift; } }
      if (sender && !same.senders.includes(sender)) same.senders.push(sender);
      // The sooner instant stands. One its ACCOUNT refused brings it forward too, for the clock of the other cause may be minutes off and that lift looks at marked entries alone: asked in a second, it
      // meets its account by its own road, is marked there and goes at the lift (主开发 r18217). One marked already waits for its lift, and no clock moves it
      if (!lift || !same.waitsLift) { if (!(Number(same.nextAt) <= at)) { same.nextAt = at; stoodFor(same, waits); } }
      writeRetryNow();
      scheduleRetry();
      if (urgent) emitRetry('parked', cid, same, { nextAt: same.waitsLift ? null : same.nextAt, phase: 'pace', busy: null, late: 0 });   // row B-8c64: whoever shows what is not heard knows it from now on
      return { parked: true, id: same.id, ...(same.waitsLift || lift ? { waitsLift: true, why: String((same.waitsLift || lift).why) } : { retryAt: same.nextAt, retryInMs: Math.max(0, same.nextAt - now) }), merged: true };   // by what THAT entry waits for (主开发 r18187)
    }
    const e = { id: `rt-${now.toString(36)}-${retryRun}-${++retrySeq}`, cid, text, fromName, cardText: null, kind, spendReason, producer, key, meta, senders: sender ? [sender] : [], held: { why: 'paced', reason: String(reason).slice(0, 200) }, charged: null, filedAt: follows.stamp(cid, now), saidAt: Math.min(now, Number(meta && meta.at) || now), firstAt: now, attempts: [{ at: now, reason: String(reason).slice(0, 200), phase: 'pace', busy: null, late: 0, why: 'first' }], nextAt: at, retries: 0, ...(lift ? { waitsLift: { why: String(lift.why), since: now, ...(lift.places ? { places: lift.places } : {}) } } : {}), ...(urgent ? { urgent } : {}) };
    retryQueue(cid).push(e); stoodFor(e, waits); if (capWaits(e)) { capHad.add(cid); e.capAt = now; }
    writeRetryNow();
    scheduleRetry();
    stashChanged(cid);
    emitRetry('parked', cid, e, { nextAt: lift ? null : e.nextAt, phase: 'pace', busy: null, late: 0 });
    if (lift) { if (SA.isHoldWhy(lift.why)) e.holdTold = now; saidLift([e], lift.why, now); }   // the mark rode the one write above; a hold is told in the answer
    else if (!urgent) log(`[deliver] ${cid}: ${keptOther(e) ? 'a wake is kept' : 'a wake the pace refused is parked for the window\'s end'} (${e.id}, sent in ${Math.ceil((at - now) / 1000)} s): ${String(reason).slice(0, 200)}`);
    const waiting = () => (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !x.maybeDelivered && !keptByHold(cid, x));
    if (waiting().length > RETRY_CAP) asideHeld(cid);   // B-f276 1a: the door first — the oldest NOT held falls; held wakes are bounded by their own key (one per producer and key)
    for (let victim; waiting().length > RETRY_CAP && (victim = oldestToGo(waiting()));) fellRetry(victim, 'not-reachable', `the retry park holds ${RETRY_CAP} per conversation — the oldest falls to the stash`, { evicted: true });
    return { parked: true, id: e.id, ...(lift ? { waitsLift: true, why: String(lift.why) } : { retryAt: e.nextAt, retryInMs: at - now }), merged: false };
  }
  /** A FALL THE PRODUCER FOUND OUTSIDE THE PARK'S OWN ATTEMPT (a marker moved past a record no report carried, acceptance r6, P24): the same door, so the same words reach the sender.
   *  (B-f276 1a: it is the producer's own reading of its own store — a producer that says held never calls it; a held mark does not stop it) */
  function fellOwed(cid, e, reason, detail = {}) {
    if (e && !e.inflight && isOwed(e) && retry[cid] && retry[cid].includes(e)) { fellRetry(e, 'not-reachable', reason, detail); stashChanged(cid); scheduleRetry(); }
  }
  // B-f276 1a (主开发 r596): THE PRODUCER SAYS «HELD» — `hooks.held(cid, entry)` (optional, one hook at the registration): true = the
  // producer's own file is held, so whether the wake still reaches anyone cannot be judged. ONE DOOR asks it (shape B — the fresh read
  // of shape A found a check on each road missed three roads and broke the cap's loop): `asideHeld(cid)` runs FIRST in every attempt
  // and in both park caps, for every owed wake and every wake owed to an ENDED conversation (each producer it carries). A held wake is
  // SET ASIDE — one mark, `waitsHeld {since, why, by, kept}`, on disk — and every road passes over a marked entry (`aside`): no fall (not
  // running, no inbox, may have landed, the bound, the cap), no judge, no force, no render, no post, no resume. While held it is asked
  // again every HELD_STEP_MS by the door alone, in memory only (no write, no attempt row, no event); at the lift its bound clock is moved
  // by the hold (`liftHeld`) and it goes at once. A held() that throws is unknown = held. fellRetry is never asked to refuse:
  // what it is handed it falls (its callers' contract). What waits is bounded by its own key: one owed wake per (producer, key), one
  // ended wake per conversation (the parks merge them).
  const HELD_STEP_MS = 60_000;
  // B-574d (lane lg-store-writes): A PRODUCER THAT HAS NOT READ ITS OWN FILES YET (the jobs engine reads them 1.5 s after the hub listens, the
  // park runs at once): its entries WAIT, in memory only — no fall, no judge, no post, no timer — until it says it has started; then what is
  // due goes at once. Tried before it, a fall was booked on an engine with no record in memory. A wake owed to an ENDED conversation merges
  // its producers: it waits only while EVERY one of them has not started (the held law of `heldWhy`) — or while one has not, once the
  // resume's gate has said it cannot judge without it (`startAsked`: whether a person lets that producer's job wake it)
  const notStarted = new Set(), startAsked = new Set();
  function holdRetryProducer(producer) { if (producer) notStarted.add(producer); return () => { const cids = Object.keys(retry).filter((c) => (retry[c] || []).some(waitsStart)); if (!notStarted.delete(producer)) return; for (const c of cids) stashChanged(c); scheduleRetry(); }; }
  const waitsStart = (e) => { if (!e || !notStarted.size) return false; const ps = producersOf(e); return !ps.length ? notStarted.has(e.producer) : startAsked.has(e.id) ? ps.some((p) => notStarted.has(p)) : ps.every((p) => notStarted.has(p)); };
  const aside = (x) => !!(x && (x.waitsHeld || x.waitsLift || waitsStart(x)));   // B-ef83 unit 1: a wake owed to the gate's lift is passed over the same way
  // B-ef83 unit 1 (主开发 r4320 / r4323): A WAKE THE GATE COULD NOT JUDGE IS KEPT, never felled. A park entry (a parked frame, a paced wake,
  // an ended conversation's owed wake) — and a first try's wake for a caller that parks (`opts.retry`) — whose spend ask was refused ONLY
  // because the gate could not judge (src/spend-authorizer.js HELD_WHYS: the ledger's lock kept by another process — a restart's seconds —
  // or unwritable / unreadable, the ledger or the settings unread) is MARKED `waitsLift {why, since}` on disk and passed over by every road
  // (no attempt, no bound, no fall, no timer — as a wake waiting for the re-adoption). It is asked ONCE at the lift of the hold that
  // refused it (spend-guard onGateFree), through its OWN road: the pace and the caps as any attempt — a cap then refuses it AS A CAP (it
  // falls, never owed again); refused held again (another hold of the family stands) it is owed to that hold's lift. Its words stay where
  // they are; a turn that carries them ends the entry by the park's own roads (never a wake for words that rode a turn). A boot asks a
  // mark the last process left ONCE (adoptRetryDoc). A person's press never reaches this road (an attended verdict is never held).
  // r16886: a first try kept here goes at its lift as a first try goes (`neverTried`): its local inbox, else the WHOLE ladder; «not running» is its producer's first answer
  const SA = require('../spend-authorizer.js');
  // B-b189: «who pays cannot be told» lifts by PLACE (the pool, or one conversation's own link — spend-guard payerLifted): `places` says whose
  // link the entry waits for (any of them lifts it), where the refusal named them; one that names none is asked at any lift of its why
  function waitLift(entries, why, at = clock.now(), places = null) {
    const marked = (entries || []).filter(inPark);
    if (!marked.length) return 0;
    for (const e of marked) { e.waitsLift = { why: String(why), since: at, ...(places ? { places } : {}) }; delete e.inflight; if (SA.isCapWhy(why)) delete e.packet;   /* its turn has come and stands: another hold than a full limit's is no new wait for it */ if (capWaits(e)) { capHad.add(e.cid); e.capAt = e.capAt || at; } }
    handRetry();
    return saidLift(marked, why, at);
  }
  /** the saying of a mark (law h) — its event, its journal line, the senders' notice — with NO write (the mark is already on disk) */
  function saidLift(marked, why, at = clock.now()) {
    if (!marked.length) return 0;
    // law (h): the senders of a kept owed wake are told the TRUTH at the refusal — not woken yet, held, asked again at the lift — where
    // today's words told them it fell (the fall's notice road: their own stash, read on their next turn). B-574d: for the ledger's own write
    // only once that write has FAILED or hangs, and once a wake — a wait of milliseconds is over before the sender's next turn reads of it,
    // and a busy hour asks the same wake again at more than one landing. One that fails AFTER the mark is said then (ledgerStuck). B-54e3 c3a:
    // the same where what the hub knows of who pays was too old, or the turn before it on its account is out: over within seconds, and what is not read for a minute is said
    const unwritten = why === 'ledger-unwritten', tells = (e) => { if (SA.isCapWhy(why)) return false; /* its sender was told in the answer, with the time */ if (SA.isHoldWhy(why)) { if (e.holdTold) return false; e.holdTold = at; return true; } /* …once a hold: whoever was told in the answer bears the mark already */ if (SA.isPictureWhy(why)) { if (e.unwrittenTold || !require('./spend-guard.js').pictureWaitsLong(e.waitsLift && e.waitsLift.places)) return false; e.unwrittenTold = at; return true; } if (!unwritten) return true; if (e.unwrittenTold || !require('./spend-guard.js').ledgerWaitsLong()) return false; e.unwrittenTold = at; return true; };
    for (const e of marked) if (isOwed(e) && Array.isArray(e.senders) && tells(e)) tellSenders(e, why, at);
    for (const e of marked) emitRetry('held', e.cid, e, { why: String(why), lift: true, attempts: Array.isArray(e.attempts) ? e.attempts.length : 0 });
    { const pk = SA.isCapWhy(why) ? require('./spend-guard.js').packetAt(marked[0].cid) : null; log(`[deliver] ${marked[0].cid}: ${marked.map((e) => e.id).join(', ')} not woken yet — ${SA.isCapWhy(why) ? `the limit for turns nobody typed is ${pk ? 'used up' : 'set to 0 or left empty'} (${why}); kept${pk ? `, all that waits here goes together${pk.at ? ` at about ${new Date(pk.at).toISOString()}` : ' when a place comes free'}` : ' until it is raised, or a prompt takes it'}` : why === 'team-pay' ? 'its money for an account billed by use is used up; kept, and all that waits here goes together when the user gives more' : why === 'team-day' ? 'its team has used its share of the day; kept, and all that waits here goes together with the next day' : why === 'team-busy' ? 'as many of its team are at work as were set; kept, and all that waits here goes together when its turn comes' : SA.isHoldWhy(why) ? 'it is on hold in its team; kept, and all that waits here goes together when that ends' : `the spend gate could not judge (${why}); kept, asked again ONCE when that hold lifts`}`); }
    stashChanged(marked[0].cid);
    scheduleRetry();
    // B-574d: the refusal may be some loop turns old (an ended conversation's wake is asked inside the resume line) — a lift that passed
    // before this mark stood is said again
    require('./spend-guard.js').noteGateWait(why, marked[0].waitsLift ? marked[0].waitsLift.places || null : null);
    return marked.length;
  }
  /** the words of a kept owed wake to the agents that asked for it: their own stash, read on their next turn (free) */
  function tellSenders(e, why, at) {
    const name = (e.meta && (e.meta.name || e.meta.memberName)) || e.fromName || null;
    sayToSenders(e, `${name ? `Your wake of ${name}` : 'A wake you asked for'} is not sent yet: ${SA.isPictureWhy(why) ? 'who would pay for its conversation could not be read lately (picture-old).' : String(why) === 'payer-unknown' ? 'which account its conversation would be billed to cannot be told just now (payer-unknown).' : why === 'team-pay' ? 'it runs on an account billed by use, and what it may spend there is used up: it begins when the user gives more (team-pay).' : why === 'team-day' ? 'its team has used what it may use a day, and it begins with the next day (team-day).' : why === 'team-busy' ? 'as many of its team are at work as may be at the same time, and it begins in its turn (team-busy).' : SA.isHoldWhy(why) ? 'it is on hold in its team: nothing starts there that the user did not type (on-hold).' : `the spend gate could not judge just now (${why} — its record of turns nobody typed is ${why === 'ledger-unwritten' ? 'not on disk yet' : 'held, a restart\'s seconds or another VibeSpace process'}).`} It is asked again once, by itself, when that hold lifts. The message is in the group and reaches them on their next turn (free).`, at, { held: { kind: 'spend-cap', why: SA.isPictureWhy(why) ? 'picture-old' : String(why), lift: true } });
  }
  /** …each of them that is at work (`owes`: and is not left out; `e.away`: also one that does not run just now, as the notice of a fall is filed for its next turn), in its own stash → who took it */
  function sayToSenders(e, text, at, more = {}, owes = () => true) {
    const took = [];
    for (const to of (e.senders || []).filter((x) => x && (e.away === true || localSessionFor(x)) && owes(x))) { try { stashFor(to, { source: 'agent', kind: 'notification', fromName: FROM_NAME, text, ts: at, ...more }); took.push(to); } catch (err) { log(`[deliver] the held notice could not reach ${String(to).slice(0, 8)}: ${err && err.message}`); } }
    return took;
  }
  /** B-574d (主开发 r16329): the ledger's write FAILED, or hangs, after a wake was marked for its landing — the senders nothing was said to
   *  while it was a matter of milliseconds are told now, each wake once. B-54e3 c3a: `why` 'picture-old', of the wakes `places` names */
  function ledgerStuck({ why = 'ledger-unwritten', places = null } = {}) {
    if (retryClosed) return;
    const at = clock.now(); let n = 0;
    for (const q of Object.values(retry)) for (const e of q) if (e && e.waitsLift && (e.waitsLift.why === why || (SA.isPictureWhy(why) && SA.isPictureWhy(e.waitsLift.why))) && SA.liftCovers(places, e.waitsLift.places) && !e.unwrittenTold && isOwed(e) && Array.isArray(e.senders)) { e.unwrittenTold = at; tellSenders(e, why, at); n++; }
    if (n) handRetry();
  }
  /** the lift of a hold of the family: every wake owed to THAT hold is due now, ONCE (its own road asks the gate again) */
  function gateLifted({ whys = [], at = clock.now(), places = null } = {}) {
    if (retryClosed) return 0;   // a closed park (a stopping hub) answers no lift: the next start's own road asks what it left
    let n = 0;
    for (const [cid, q] of Object.entries(retry)) { const hands = whys.some(SA.isPacketWhy) && q.some(packWaits) && !q.some((e) => calls(e) && !e.inflight && !e.ho) && [...packetHands].some((fn) => { try { return fn(cid) === true; } catch { return false; } }); for (const e of q) {
      if (!e || !e.waitsLift || !whys.includes(e.waitsLift.why)) continue;
      if (!SA.liftCovers(places, e.waitsLift.places)) continue;   // B-b189: another pool's link lifted — this one stays owed to its own
      const cap = packWaits(e); delete e.holdTold; if (cap && hands && !isOwed(e) && !isEnded(e)) continue;   // row B-8c64: ONE packet — the hand-over that has more for it takes this along (never where an urgent one lies here: it goes at once, into a running turn too, and that hand-over waits for the turn's end); a group's message is told by the report of that same turn, or goes behind the floor
      // the bound clock moved by the hold, as a producer's hold is (liftHeld): the time the gate could not judge never fells it at its lift
      const span = Math.max(0, at - Math.max(Number(e.waitsLift.since) || at, parkBootAt));
      e.firstAt = Math.max(Number(e.firstAt || at), parkBootAt) + span;
      if (Number(e.boundFrom) > 0) e.boundFrom = Number(e.boundFrom) + span;
      if (e.resumedAs) e.resumedAs.from = at;   // r10993 T2: the mark's clock restarts at the lift
      delete e.waitsLift; if (isOwed(e)) e.liftWaited = true; if (cap) e.packet = true; e.nextAt = clock.now() + (cap && hands && !isEnded(e) ? RETRY_FLOOR_MS : 0); n++;
    } }
    if (!n) return 0;
    handRetry();
    log(`[deliver] the spend gate's hold lifted (${whys.join(', ')}) — ${n} wake${n === 1 ? '' : 's'} owed to it asked again, each once, by its own road`);
    scheduleRetry();
    return n;
  }
  const offCapKeeper = require('./spend-guard.js').keepsCapWait(forCap);
  /** the hand-over that was to take them along did not: what is still marked here is told its lift again, or stands in the line anew */
  function capAgain(cid) { const by = new Map(); for (const e of retry[cid] || []) if (packWaits(e) && !e.inflight && !e.ho) by.set(e.waitsLift.why, e.waitsLift.places || null); for (const [why, places] of by) require('./spend-guard.js').noteGateWait(why, places); }
  /** ROW B-8c64: WHAT AN URGENT ONE TAKES ALONG — it starts the turn anyway, so what waits there for a packet rides in it. Their mark is laid aside for this one attempt (`along`) and stands again where it did not carry them */
  function takeAlong(cid) { const q = retry[cid] || [], at = clock.now(); if (q.some((e) => calls(e) && !e.inflight && !e.ho && !aside(e))) for (const e of q) if (capWaits(e) && !isEnded(e) && !e.inflight && !e.ho) { heldOut(e, e.waitsLift, at); e.along = { ...e.waitsLift, since: at }; delete e.waitsLift; } }
  /** the bound's clock moved by a hold, as at its lift: the time a full limit held it is none of a retry's hour */
  function heldOut(e, hold, at = clock.now(), from = parkBootAt) { const span = Math.max(0, at - Math.max(Number(hold.since) || at, from)); e.firstAt = Math.max(Number(e.firstAt || at), from) + span; if (Number(e.boundFrom) > 0) e.boundFrom = Number(e.boundFrom) + span; }
  function leftAlong(cid) { let n = 0; for (const e of retry[cid] || []) if (e && e.along && !e.inflight) { if (!e.waitsLift) e.waitsLift = e.along; delete e.along; n++; } if (n) { handRetry(); scheduleRetry(); capAgain(cid); } }
  /** …and an urgent one that is answered before it is parked, for its conversation does not run or takes no message now: said to whoever shows it (src/server/urgent-watch.js) → its id, which the keeper of its words lays beside them */
  const unheardHands = new Set();
  function notParked(cid, { urgent, producer = null, meta = null }, why) {
    const e = { id: `un-${clock.now().toString(36)}-${retryRun}-${++retrySeq}`, cid, urgent, producer, meta, firstAt: clock.now() };
    for (const fn of unheardHands) { try { fn(cid, e, why); } catch (err) { log(`[deliver] an urgent notice that was not heard could not be shown: ${(err && err.code) || 'an error'}`); } }
    return e.id;
  }
  /** …and one that its program was to take into the running turn and could only put behind it: known when the program says so */
  const behindHands = new Set();
  function putBehind(cid, id, urgent, ids = []) { for (const fn of behindHands) { try { fn(cid, { id, urgent, ids }); } catch (err) { log(`[deliver] an urgent message that waits behind a turn could not be shown: ${(err && err.code) || 'an error'}`); } } }
  /** WHAT ITS SENDER CALLS URGENT (row B-8c64, 主开发 r19430 to r19432): first onto the disk, as a parked entry, then ONE frame at once with all that waits there, also into a running turn (attemptRetry: its stamp is on
   *  the disk before the post, so a hub that ends between the two posts it neither twice nor never; its floor of thirty seconds joins, and that floor's end sends). One road for a job's notice and for an agent's message */
  async function goesUrgent(cid, e) {
    let said = null; const off = onRetry((ev, _c, x, extra) => { if (x === e && (ev === 'delivered' || ev === 'fell' || ev === 'dropped')) said = { ev, ...extra }; return false; });
    try { await runAttempt(cid, 'urgent'); } finally { off(); }
    if (said && said.ev === 'delivered') return { ok: true, told: true, lane: said.lane || 'message', kind: e.kind, peerName: said.peerName || null, ...(said.queued ? { queued: true, since: Number.isFinite(said.since) ? said.since : null } : {}) };
    if (said) return { ok: false, told: true, lane: 'message', reason: said.reason || 'it could not be delivered', stashed: true, fell: true, id: e.id, why: said.why || said.kind || null, ...(said.kind === 'spend-cap' ? { refused: 'spend' } : {}), ...(said.kind === 'not-running' ? { notRunning: true, ...(said.unreachable ? { unreachable: true, hostId: said.hostId || null, since: said.since } : {}) } : {}) };
    const w = e.waitsLift || null;
    return { ok: false, told: true, lane: 'message', parked: true, id: e.id, reason: w ? `not woken yet — ${SA.isCapWhy(w.why) ? `the limit for turns nobody typed is set to 0 or left empty (${w.why}), and no turn goes past that` : agentSpendWords({ why: w.why, detail: w.why })}; kept, and sent by itself` : 'not woken yet; kept, and sent by itself in a moment', retryAt: w ? null : e.nextAt, ...(w ? { waitsLift: true, why: w.why, refused: 'spend' } : {}) };
  }
  /** …of a producer that keeps the words itself (a group's log): its owed wake, at once → as above | { ok: false, blocked } */
  async function urgentWake(cid, o) {
    const p = parkOwedWake(cid, { ...o, spendReason: 'urgent', retryInMs: 0, reason: 'urgent' }); if (!p) return { ok: false, reason: 'the server is restarting' };
    if (p.blocked) { const c = p.blocked.cause; return { ok: false, reason: p.blocked.why, notRunning: c === 'not-running', blocked: p.blocked, urgentId: notParked(cid, o, c === 'not-running' ? (p.blocked.why === TERMINAL_WHY ? 'in-terminal' : unreachableOf(cid) ? 'machine-away' : 'not-running') : c === 'moving' ? 'slow' : 'no-inbox') }; }
    const e = (retry[cid] || []).find((x) => x.id === p.id); return e ? goesUrgent(cid, e) : { ok: true, told: true, lane: null };
  }
  const offGateFree = require('./spend-guard.js').onGateFree(gateLifted);   // r4410 (g): its off handle, taken at the park's close
  const offLedgerStuck = require('./spend-guard.js').onLedgerStuck(ledgerStuck);
  const producersOf = (e) => (isEnded(e) ? (Array.isArray(e.producers) ? e.producers : [e.producer]) : isOwed(e) ? [e.producer] : []).filter(Boolean);
  /** → {why, by} (by = the producer that said held) | null */
  function heldWhy(e) {
    // round wozyl97qk MUST 1: THE STASH ITSELF HELD (its file could not be read) — a wake that meets it STAYS OWED (set aside, as a kept one is):
    // its hand-over would be refused (msg_stash_unread) and the wake ended «failed» for good; it goes at the lift (the lift arms the park)
    if (isEnded(e) && isHeld()) return { why: 'the messages waiting for conversations could not be read now (their file is held)', by: null, stash: true };   // r3326: ENDED wakes only (a live one posts to its inbox, no claim)
    // row B-8893: the list that says which conversation goes on under another id cannot be read, so whether this one may start could not be judged (delivery-wake.js wentOn): no place in the line meanwhile. One its own wake resumed already (`resumedAs`) is that session's while it runs: that hand-over asks no name
    const resumed = isEnded(e) && !!e.resumedAs && !!activeSessions && activeSessions.has(String(e.resumedAs.sessionId));
    if (isEnded(e) && !resumed && require('./groups-hold.js').held()) return { why: 'what its conversation is called now is not known: the Task Group list, which keeps the earlier ids of a conversation, could not be read', by: null, names: true };
    // …and so of any that is older than what runs under its id now (keepsFor), for whatever reason the names are not known: never posted to whoever has that id (a wake owed to an ended one: attemptEnded)
    if (!isEnded(e) && !follows.known() && keepsFor(e.cid)(e)) return { why: 'what its conversation is called now is not known yet: the Task Group list keeps the earlier ids of a conversation', by: null, names: true };
    if (inTerminal(e.cid)) return { why: whyInTerminal(e.cid), by: null, terminal: true };
    const ps = producersOf(e);
    let first = null, every = ps.length > 0;
    for (const p of ps) {
      const h = owedProducers.get(p);
      let said = null;
      if (h && typeof h.held === 'function') {
        let v = false;
        try { v = h.held(e.cid, e); } catch { said = { why: `its producer «${p}» could not say whether it can judge it (its held() threw) — unknown is held`, by: p }; }
        // a held() is SYNC: `true` = held; a PROMISE (an async hook) answers nothing now — unknown is held, said by name (never «held for ever» unsaid)
        if (!said && v && typeof v.then === 'function') { try { v.then(null, () => { }); } catch { } said = { why: `its producer «${p}» answered held() with a promise (it must answer at once) — unknown is held`, by: p }; }
        else if (!said && v === true) said = { why: `its producer «${p}» cannot judge it now (its file is held)`, by: p };
      }
      if (said) { if (!first) first = said; } else every = false;
    }
    // B-f276 1b (主开发 r809 (1)): a wake owed to an ENDED conversation MERGES its producers — it waits only when EVERY one of them says
    // held: one producer's hold never stops another's delivery (B's job result resumes the conversation while A is held; A's kept
    // entries do not go out anyway, and A's words in its own store are read only when it can)
    if (first && (!isEnded(e) || every)) return first;
    // THE PACE'S OWN FILE (registerWakePacer's `held`): an owed wake is paced by it — while it cannot be read, no pace is asked, no force
    if (isOwed(e) && wakePacer && typeof wakePacer.held === 'function') {
      let v = false;
      try { v = !!wakePacer.held(e.cid, e); } catch { v = true; }
      if (v) return { why: 'its wake pace cannot be read now (its file is held)', by: null, pace: true };
    }
    // the line found nothing but KEPT entries for an ended wake (`kept`): it waits while the stash still keeps one
    if (e.waitsHeld && e.waitsHeld.kept && stashKeptCount(e.cid, { lifts: true }) > 0) return { why: e.waitsHeld.why, by: null };
    const w = e.waitsHeld && e.waitsHeld.start; if (w && clock.now() < w.until && startStillHeld(e.cid, w)) return { why: e.waitsHeld.why, by: null };
    return null;
  }
  /** row B-0848: ITS START WAS REFUSED FOR A TERMINAL (its program runs that conversation, which no window here shows; or a person's word on it is not written yet). To know that again is a whole start, with a look at
   *  every program of this computer: not each minute, but after five, fifteen, then thirty, and at the next minute where what it waits for is over: that terminal has ended, or went on to another conversation; what was
   *  owed is written (the vault was unlocked); a conversation that might run still on a paired machine is back here, resumed by a person, or known to run there no longer (row B-0b2c, `away`; `on`: the machine that start would have been on, for one that may run HERE is no hindrance to a start here). How often it was refused is kept in the entry → the mark's own fields */
  const START_AGAIN_MS = [300_000, 900_000, 1_800_000];
  function tookByStart(e, r) { e.startRefused = (Number(e.startRefused) || 0) + 1; return { start: { until: clock.now() + START_AGAIN_MS[Math.min(e.startRefused, START_AGAIN_MS.length) - 1], ...(r.outside ? { outside: true } : r.inId ? { inId: String(r.inId), ids: runsAt(r.inId) } : r.out ? { out: true } : r.code === require('../resume-line.js').STILL_RUNS ? { away: true, ...(r.on ? { on: String(r.on) } : {}) } : {}) } }; }
  /** what the window may run, as one word (`ids` of the mark: as it stood when the start was refused, for a start can meet a terminal of which its own window does not know yet what it runs) · null: it has ended */
  const runsAt = (id) => { const s = activeSessions && activeSessions.get(String(id)); return s ? require('../window-standing.js').mayRunIds(s).join() : null; };
  const awayStill = (cid, on = null) => { if (localSessionFor(cid)) return false; try { return typeof endedHook?.awayYet !== 'function' || endedHook.awayYet(cid, on) === true; } catch { return true; } };
  const startStillHeld = (cid, w) => { if (w.outside) return !localSessionFor(cid); if (w.away) return awayStill(cid, w.on || null); if (!w.inId) return w.out ? require('./window-standing.js').current().owesYet(cid) : true; const now = runsAt(w.inId); return !activeSessions || (now !== null && (now === w.ids || now.split(',').includes(cid))); };
  /** row B-de11 (主开发 r18011): ITS START MET A PROGRAM THAT VIBESPACE DOES NOT KNOW, one that somebody started by hand, or could not look whether there is one. A start that nobody pressed ends none, so what was sent waits:
   *  that program has no way to it (our hook answers only a conversation that VibeSpace started). It is asked again at the pace above, and at the next minute where a person brought the conversation back meanwhile.
   *  `outside`, on the wake itself and so on disk with it: 'still_runs_there' | 'look_unheard'. The conversation's row says it for as long as the wake is owed (outsideOf) */
  function outsideSaid(e, r) { e.outside = String(r.outside); delete e.agains; tellOutside(e); }
  const outsideOf = (cid) => { const e = (retry[cid] || []).find((x) => isEnded(x) && x.outside); return e ? { outcome: 'waits', code: e.outside, why: (e.waitsHeld && e.waitsHeld.why) || null, until: null, at: Number(e.waitsHeld && e.waitsHeld.since) || 0 } : null; };
  /** row B-5418: …and so does one that waits because whether it is a member of a team could not be told as its start was asked for (`team` of the mark): it is asked again each minute, by itself */
  const teamUnread = (cid) => { const e = (retry[cid] || []).find((x) => isEnded(x) && x.waitsHeld && x.waitsHeld.team === true); return e ? { outcome: 'waits', code: 'not_ready', why: e.waitsHeld.why, until: null, at: Number(e.waitsHeld.since) || 0 } : null; };
  /** …and the agents whose message it is hear where it waits, each once a cause (`outsideTold`: who was told which), in their own stash, read on their next turn (free): one who joins later at once, one who does not run at a later refusal */
  function tellOutside(e) {
    const all = withRiders(e), unread = e.outside === 'look_unheard', name = metasOf(all).map((m) => m && m.memberName).find(Boolean), told = e.outsideTold || (e.outsideTold = {});
    const text = `The conversation your message was to wake${name ? ` (${name})` : ''} was not started: ${unread ? 'whether another program runs it could not be looked at just now' : 'a program that VibeSpace does not know runs it, or may, and a wake ends no program'}. Your message is kept for its next turn. VibeSpace looks again by itself from time to time.`;
    for (const to of sayToSenders(all, text, clock.now(), {}, (x) => !(told[x] || []).includes(e.outside))) told[to] = [...(told[to] || []), e.outside];
  }
  /** the deliverer's answer for one wake, asked by the resume line's start just before its claim (src/server/delivery-wake.js) */
  function heldWhyOf(e) { const h = e && typeof e === 'object' ? heldWhy(e) : null; return h ? h.why : null; }
  /** the ONE writer of the mark → true when it was set now (the caller writes the file once) */
  function setAside(e, why, at = clock.now(), extra = {}) {
    e.nextAt = at + HELD_STEP_MS;
    if (e.waitsHeld) return false;
    e.waitsHeld = { since: at, why: String(why || 'held').slice(0, 200), ...extra };
    return true;
  }
  /** the ONE lift: the bound clock (owedEnd counts from max(firstAt, the boot)) moves by the hold since max(since, the boot); an ENDED
   *  wake's hour counts from firstAt alone, so one lifted after a restart starts a fresh hour — it goes to the line at once anyway */
  function liftHeld(e, at = clock.now()) {
    e.firstAt = Math.max(Number(e.firstAt || at), parkBootAt) + Math.max(0, at - Math.max(Number(e.waitsHeld && e.waitsHeld.since) || at, parkBootAt));
    delete e.waitsHeld;
    if (e.resumedAs) e.resumedAs.from = at;   // r10993 T2: the mark's clock restarts at the lift
    e.nextAt = at;
  }
  function asideHeld(cid) {
    const q = retry[cid];
    if (!Array.isArray(q) || !q.length) return 0;
    const at = clock.now();
    const marked = [], lifted = [];
    for (const e of q) {
      if (!e || e.inflight || e.ho || !(isOwed(e) || isEnded(e) || e.waitsHeld || !follows.known())) continue;   // (a plain one is held for the names alone)
      const h = heldWhy(e);
      if (h) { if (setAside(e, h.why, at, h.by ? { by: h.by } : h.pace ? { pace: true } : h.stash ? { stash: true } : h.names ? { names: true } : h.terminal ? { terminal: true } : {})) marked.push(e); continue; }
      if (!e.waitsHeld) continue;
      // the producer that said held is not registered yet (the boot's window): unknown is held — the mark stays until it registers
      // B-f276 1c (主开发 r809 (2)): a mark the PACE said (its file held) stays until the pacer registers — unknown is held, never a wake
      // posted unpaced in the boot's window (the same hour bound as a producer's)
      if ((e.waitsHeld.by && !owedProducers.has(e.waitsHeld.by)) || (e.waitsHeld.pace && typeof wakePacer !== 'function')) {
        if (at - parkBootAt <= RETRY_MAX_MS) { e.nextAt = at + HELD_STEP_MS; continue; }
        delete e.waitsHeld; e.nextAt = at; lifted.push(e); continue;   // past the boot's hour: the mark gives way, its bound clock not moved — the unready road says it
      }
      liftHeld(e, at);   // a hold across a restart: the boot rebased the bound already — only the hold since it is credited
      lifted.push(e);
    }
    if (!marked.length && !lifted.length) return 0;
    handRetry();
    if (lifted.length) scheduleRetry();   // a lifted wake goes at once, whichever road asked the door
    if (marked.length) log(`[deliver] ${cid}: ${marked.length} wake${marked.length === 1 ? '' : 's'} set aside, held — ${marked[0].waitsHeld.why} (${marked.map((e) => e.id).join(', ')}): no fall, no post, asked again every ${HELD_STEP_MS / 1000} s`);
    if (lifted.length) log(`[deliver] ${cid}: ${lifted.length} held wake${lifted.length === 1 ? '' : 's'} can be judged again (${lifted.map((e) => e.id).join(', ')}) — on their way, the bound moved by the hold`);
    stashChanged(cid);
    return marked.length + lifted.length;
  }
  function registerOwedWake(producer, hooks) { if (producer && hooks && typeof hooks.render === 'function') { owedProducers.set(producer, hooks); scheduleRetry(); follows.followSoon(); } }
  /** `fn.held(cid, entry)` (optional, B-f276 1a): true = the pace's own file is held — the ONE door sets every owed wake aside (no pace, no force) */
  function registerWakePacer(fn) { if (typeof fn === 'function') { wakePacer = fn; scheduleRetry(); } }
  // ── THE WAKE OWED TO AN ENDED CONVERSATION (piece 7; see isEnded) ──────────────────────────────────────────────────────
  let endedHook = null;   // (cid, entry) → Promise<{outcome: 'delivered' | 'refused' | 'failed', why?, code?, until?}> — the hub's resume line (server.js)
  /** The hub wires its ONE LINE here; an entry parked before it (the boot) waits for it. `fn.awayYet(cid, on)` (optional): may it run still on another machine than `on` (null = this one), which has not answered? */
  function registerEndedWake(fn) { if (typeof fn === 'function') { endedHook = fn; scheduleRetry(); } }
  /** row B-bb2e: which of the cases of an ended conversation holds, for the one whose wake was parked just now (src/server/delivery-wake.js owedCaseOf, handed in as `fn.caseOf`) → Promise<the case | null: not known> */
  async function endedCaseOf(cid) { try { return (typeof endedHook?.caseOf === 'function' && await endedHook.caseOf(cid)) || null; } catch { return null; } }
  /** the stores chain's two roads (主开发 02:59Z): the boot's re-adoption of the machines' left-running conversations SETTLED (the wiring's
   *  adoptedRemote) — every wake that waited for it runs now, ONCE (a later refusal is that attempt's own answer) */
  let readoptDone = false;
  function readoptSettled() { readoptDone = true; let n = 0; for (const q of Object.values(retry)) for (const e of q) if (e && e.waitsReadopt) { delete e.waitsReadopt; e.nextAt = clock.now(); n++; } if (n) { log(`[deliver] the re-adoption settled — ${n} wake(s) that waited for it go now`); handRetry(); scheduleRetry(); } return n; }
  /** The owed wakes of a conversation (COPIES): the row's «not resumed» line reads the last answer off the producers, not here. */
  function endedEntries(cid) { return (retry[cid] || []).filter((e) => isEnded(e) && !e.withdrawn).map((e) => ({ ...e })); }
  /** A producer whose delivery found the conversation ENDED, after it stashed the words (they are durable before this): the
   *  conversation is owed ONE wake. The caller has asked the PURE src/delivery-wake.js `owesWake` (only an eligible delivery,
   *  never archived). A conversation that RUNS is never parked here (its own rungs carry the delivery). A second
   *  delivery while one is owed rides it (`deliveries` counts them; the hand-over carries every word waiting; `producers` names
   *  every producer that asked — a peer's wake keeps its words in the group log, so the hand-over may start the turn with no
   *  stash; `cardText` = the message that woke it, for that card). → {parked, id, merged?, live?} */
  function parkEndedWake(cid, { producer, spendReason, kind = 'notification', fromName = null, cardText = null, sender = null, reason = '', meta = null, urgent = null } = {}) {   // `urgent` (row B-8c64, 主开发 r19590): who calls it so. It is resumed as an urgent one, neither held nor counted by a limit
    if (!cid || !producer || !spendReason) return { parked: false, why: 'no conversation, producer or reason' };
    rereadRetry();   // B-f276's remainder: a HELD park's file read again at the park's own road (no-op when it reads)
    if (hostsHeld() && !localSessionFor(cid) && ownerHostOf(cid)) return { parked: false, live: true, held: true };   // B-95fc U1: a held list makes only a REMOTE owner «unknown» — nothing parked for it (round w00h341sv: a conversation the index calls LOCAL is parked as before)
    const delivery = { producer, spendReason, kind, fromName, cardText: cardText ? String(cardText).slice(0, 2000) : null, sender, meta: meta ? { ...meta } : null, ...(urgent ? { urgent } : {}) };
    const tried = missOf(cid, 'wake', (x) => x.ended && x.from === String(fromName || ''));   // before its words are judged: a clear may take that name away
    const judged = judgeParked(delivery), holds = (e) => { if (judged.keep) askLater(e); };   // B-0ec4 unit 2: words written before a clear that came while this was on its way here; a judge that cannot say yet is asked again of the wake that holds them
    if (judged.any) { ({ fromName, cardText } = delivery); if (meta && meta.jobId) reason = ''; }
    meta = delivery.meta;
    // row B-8893: the try that found it ended may have begun before its conversation went on under another id. Then this is that one's: it rides nothing of whoever has this id now, and goes at the end of this turn of the loop.
    // Which it is cannot be asked, and the one that runs here began after that try: owed by itself, until the list says it. And it rides no wake here that is somebody else's, or that nobody can place (owedHere)
    const its = tried && follows.nameNow(cid, tried.at), went = !!tried && (its === null ? beganOf(cid) > tried.at : its !== String(cid));
    const inside = inTerminal(cid) && !localSessionFor(cid);   // row B-8656: a terminal may run it and no window holds it as its own: nothing is sent into that one, also where it stands on a paired machine that has an inbox for it
    const same = went ? null : (retry[cid] || []).find((x) => isEnded(x) && owedHere(cid, x)), live = !went && !inside && liveForWake(cid), own = same && !same.withdrawn ? same : null;
    for (const e of went ? [] : startsOf(cid)) if (live || e !== own) { onStart(e, delivery); holds(e); }   // B-0ec4: a start that runs hands this one's words over too (its own entry takes it below)
    if (live) return { parked: false, live: true };   // B-95fc U1: a remote conversation its machine said ended is not «live»
    if (same && !own) {   // B-0ec4: its start runs and the message it was for was taken back — the start is this delivery's now
      log(`[deliver] ${cid}: ended — owed ONE wake (${same.id}, ${producer} under ${spendReason}): it takes over the resume of a message taken back`);
      return { parked: true, id: same.id, merged: true, inLine: true };
    }
    // B-2566's remainder (r1277): a wake owed while its machine cannot be reached carries that on ITSELF (`away`, written with the
    // entry) — the hold stands from what is durable, read with the link's state, so a restart changes nothing
    // (row B-8656: and so does one that waits for a paired machine's terminal: once that has ended or gone on, whether it runs is that machine's own word)
    const away = (() => { const u = unreachableOf(cid), hid = !u && inside ? ownerHostOf(cid) : null; return u ? { hostId: u.hostId, since: u.since, at: clock.now() } : hid ? { hostId: hid, since: clock.now(), at: clock.now() } : null; })();
    if (same) {
      if (away && !same.away) same.away = away;
      if (sender && !same.senders.includes(sender)) same.senders.push(sender);
      same.reasons = { [producer]: spendReason, ...reasonsOf(same) };
      same.producers = mergeProducers(same, { producer });
      if (meta) same.metas = [...metasOf(same), meta].slice(-ENDED_METAS);
      if (!same.cardText && cardText) { same.cardText = String(cardText).slice(0, 2000); same.fromName = fromName || same.fromName; }
      same.deliveries = (Number(same.deliveries) || 1) + 1; holds(same);
      if (urgent) { same.urgentWake = urgent; if (capWaits(same)) { heldOut(same, same.waitsLift); delete same.waitsLift; same.nextAt = clock.now(); scheduleRetry(); } }   // row B-8c64: the turn it is owed is an urgent one now
      if (same.waitsHeld && same.waitsHeld.kept) { liftHeld(same); scheduleRetry(); }   // B-f276 1a: new words — the kept-only wait ends
      if (same.outside) tellOutside(same);   // row B-de11: …and whoever joins one that waits for a program to end hears so
      handRetry();
      log(`[deliver] ${cid}: another delivery for the ended conversation rides the wake it is already owed (${same.id}${same.inflight ? ', in the resume line' : ''})`);
      return { parked: true, id: same.id, merged: true, inLine: !!same.inflight };
    }
    const now = clock.now();
    const e = { id: `rt-${now.toString(36)}-${retryRun}-${++retrySeq}`, cid, text: null, fromName, cardText: cardText ? String(cardText).slice(0, 2000) : null, kind, spendReason, producer, producers: [producer], key: null, meta, metas: meta ? [meta] : [], senders: sender ? [sender] : [], held: { why: 'ended', reason: String(reason || '').slice(0, 200) }, charged: null, filedAt: tried ? tried.at : follows.stamp(cid, now), firstAt: now, nextAt: now, attempts: [], deliveries: 1 , ...(away ? { away } : {}), ...(urgent ? { urgentWake: urgent } : {}) };
    if (!follows.stays(cid, e.filedAt)) follows.followSoon();   // row B-8893: owed since the try that found it ended began
    holds(e);
    retryQueue(cid).push(e);
    writeRetryNow();
    scheduleRetry();
    stashChanged(cid);
    emitRetry('wake-owed', cid, e, { producer, spendReason });
    log(`[deliver] ${cid}: ended — owed ONE wake (${e.id}, ${producer} under ${spendReason}): it goes to the resume line`);
    return { parked: true, id: e.id, merged: false };
  }
  /** B-0ec4 — A START THAT RUNS BELONGS TO WHOEVER STILL ASKS FOR IT. Its hand-over is the one turn that carries every word waiting, so every
   *  delivery that asks for this conversation while it runs is written on its wake (`riders`), whatever that delivery is told: «its next turn
   *  carries the words» (the start's own reopen made it live), or a wake of its own (which such a start turns away: it holds the claim). A
   *  take-back of the wake's own message then leaves the start to them. A wake whose message was taken back keeps its place, marked
   *  `withdrawn`, until its start has answered (it hands nothing over): the first delivery that asks meanwhile takes it over, on disk before
   *  it is told so (the mark may have landed: a boot drops a wake that carries it). A wake that comes back from a held file asks in the same
   *  way (its file is written once, at the lift's end). Riders leave with the wake alone — an answer that keeps it owed keeps them. */
  /** `e`, which stands under `c`, is owed to the conversation called `cid` now (row B-8893: a start may give it another id before it answers, and the earlier one may be opened again). Not known just now: by where it stands */
  const stillOf = (c, e, cid) => { const its = follows.nameNow(c, standsSince(e)); return (its === null ? c : its) === String(cid); };
  /** …to the one that has the id it stands under, and that is shown: one wake is enough for two such */
  const owedHere = (c, e) => stillOf(c, e, c) && !follows.notShown(e);
  const startsOf = (cid) => [...Object.keys(retry).flatMap((c) => retry[c].filter((x) => isEnded(x) && x.inflight && !x.posting && stillOf(c, x, cid))), ...lateFor(cid)];   // in the resume line, and past its bound
  const onStart = (e, d, now = true) => { if (e.withdrawn) { takeOverStart(e, d); if (now) writeRetryNow(); } else { e.riders = [...(Array.isArray(e.riders) ? e.riders : []), d].slice(-ENDED_METAS); handRetry(); } };
  function takeOverStart(e, d) {
    delete e.withdrawn; delete e.riders; delete e.reasons; delete e.urgentWake; if (d.urgent || d.urgentWake) e.urgentWake = d.urgent || d.urgentWake;
    Object.assign(e, { producer: d.producer, ...(d.reasons ? { reasons: d.reasons } : {}), producers: mergeProducers(d, {}), spendReason: d.spendReason, kind: d.kind, fromName: d.fromName || null, cardText: d.cardText || null, senders: sendersOf(d), meta: metasOf(d)[0] || null, metas: metasOf(d), deliveries: Number(d.deliveries) || 1 });
    handRetry(); stashChanged(e.cid);
    emitRetry('wake-owed', e.cid, e, { producer: d.producer, spendReason: d.spendReason });
  }
  /** the reason each of its producers asks for its turn under: the wake is charged under its first one's, and under a remaining one's once the
   *  first one's message was taken back */
  const reasonsOf = (x) => x.reasons || (x.producer ? { [x.producer]: x.spendReason } : {});
  /** …the wake as it stands with everyone who rides it — what a take-back is judged over */
  const withRiders = (e) => { const rs = Array.isArray(e.riders) ? e.riders : []; return rs.length ? { ...e, reasons: Object.assign({}, ...rs.map(reasonsOf), reasonsOf(e)), metas: [...metasOf(e), ...rs.flatMap(metasOf)], producers: rs.reduce((a, r) => mergeProducers({ producers: a }, r), mergeProducers(e, {})), senders: [...new Set([...sendersOf(e), ...rs.flatMap(sendersOf)])], deliveries: rs.reduce((n, r) => n + (Number(r.deliveries) || 1), Number(e.deliveries) || 1) } : e; };
  const sendersOf = (x) => (Array.isArray(x.senders) ? x.senders : x.sender ? [x.sender] : []);   // a park entry, or one delivery's own facts
  const lateStarts = new Map();   // cid → [entry] — owed wakes that left the park at the line's own bound while their start may still answer (noteLateWake, or forgetLateStart when it answers with no hand-over)
  /** …while it may: ONE WHOSE END NEVER COMES IS OVER after LATE_START_MS (the park's own hour), or with its conversation
   *  (noteConversationEnded; one kept under an earlier id goes by its hour) — from then on nobody rides it, no take-back is judged over it, and its answer makes no wake owed again */
  const LATE_START_MS = RETRY_MAX_MS;
  const lateOf = (cid) => { const all = lateStarts.get(cid) || [], l = all.filter((x) => Math.abs(clock.now() - x.lateAt) < LATE_START_MS); if (l.length < all.length) { if (l.length) lateStarts.set(cid, l); else lateStarts.delete(cid); } return l; };
  /** …of this conversation, under whichever id it began (stillOf) */
  const lateFor = (cid) => [...lateStarts.keys()].flatMap((c) => lateOf(c).filter((e) => stillOf(c, e, cid)));
  const noteLate = (cid, e) => { for (const c of [...lateStarts.keys()]) lateOf(c); e.lateAt = clock.now(); lateStarts.set(cid, [...lateOf(cid), e].slice(-5)); };
  const notLate = (cid, e) => { const l = (lateStarts.get(cid) || []).filter((x) => x !== e); if (l.length) lateStarts.set(cid, l); else lateStarts.delete(cid); };
  /** every delivery's own facts an owed wake carries — each producer finds ITS deliveries in the answer (`wake`) whichever
   *  producer asked first (a job's result and a peer's wake ride one wake); the newest ENDED_METAS are kept */
  const ENDED_METAS = 50;
  const metasOf = (x) => (Array.isArray(x.metas) ? x.metas : x.meta ? [x.meta] : []);
  /** every producer an owed wake carries (an entry written before `producers` existed names its one `producer`) */
  function mergeProducers(a, b) { const out = Array.isArray(a.producers) ? [...a.producers] : a.producer ? [a.producer] : []; for (const p of (Array.isArray(b.producers) ? b.producers : [b.producer])) if (p && !out.includes(p)) out.push(p); return out; }
  /** r10846 L1 — WHO MADE IT RUN: the conversation a wake's OWN reopen resumed (`mark` = the entry's `resumedAs`, set at the line's
   *  «not-posted» answer, on disk with the park) runs by ANOTHER HAND once a turn ended on it (this attempt is that turn's end — the
   *  wake posted nothing), a turn runs on it now, or another session is live for it → those words; null: only the wake made it live */
  function otherHandOf(cid, mark, why) {
    if (why === 'turn-end') return 'a turn ended on it after its wake resumed it';
    // row B-8893: that session may go on under another id by now, and somebody may have opened the earlier one again: their session is no hand on it
    const its = activeSessions ? activeSessions.get(String(mark.sessionId)) : null, on = addressableId(its), s = on && on !== String(cid) ? its : localSessionFor(cid);
    if (!s) return null;
    if (activeSessions && its !== s) return 'another session runs it';
    return TF.turnKnown(s) && TF.turnOf(s) !== 'idle' ? 'a turn runs on it' : null;
  }
  /** r10846 L1 — THE MARK (r10937 F1: one mark, one meaning): the wake's OWN reopen of `r.sessionId`, on the entry — written at the
   *  reopen's ANSWER (markEndedResumed, the start's seam) and again at a «not-posted» answer (`miss`: counted for L2's bound); the park's
   *  next write carries it and no posting mark lands without it. `at` (the wake's own first resume) and the misses are CARRIED when a
   *  later reopen marks another session (r10937 F2 (b)); the window line's facts ride with it */
  function markResumed(e, r, { miss = false, reopen = false } = {}) {
    const was = e.resumedAs || null;
    // r10993 T2: `reopens` — each reopen's answer of this wake, CARRIED across restarts (the count that ends a hub that restarts again and
    // again); `from` — the mark's clock restarted at a lift (the time the wake was held is not its own, as the park's firstAt)
    e.resumedAs = { sessionId: String(r.sessionId), at: was ? Number(was.at) || clock.now() : clock.now(), tries: (was ? Number(was.tries) || 0 : 0) + (miss ? 1 : 0), reopens: (was ? Number(was.reopens) || 0 : 0) + (reopen ? 1 : 0), ...(was && Number(was.from) > 0 ? { from: Number(was.from) } : {}), rule: r.rule || (was && was.rule) || null, grantBy: r.grantBy || (was && was.grantBy) || null, jobs: Array.isArray(r.jobs) ? r.jobs.slice(0, ENDED_METAS) : (was && was.jobs) || [] };
  }
  /** r10937 — THE RESUME IS THE WAKE'S FROM THE MOMENT THE REOPEN ANSWERS: the start's seam (delivery-wake startOne → seams.markResumed)
   *  marks the entry in flight with the session its reopen answered and hands the park's next write; a stop after that write landed
   *  reads the mark at the next boot (the again road owes the words); a stop before it is the window that remains. → true when marked */
  function markEndedResumed(cid, facts) {
    // r10993 T4: EACH MARK FINDS ITS OWN ENTRY — the start hands its entry's id (a late start asks no mark at all: delivery-wake)
    const e = (retry[cid] || []).find((x) => isEnded(x) && x.inflight && (!facts || !facts.id || x.id === facts.id));
    if (!e || !facts || !facts.sessionId) return false;
    markResumed(e, facts, { reopen: true });
    handRetry();
    return true;
  }
  /** r10846 L2 / r10993 T2 — the road's BOUND: the park's own two judges — RETRY_MAX_ATTEMPTS posting marks missed, or RETRY_MAX_MS
   *  counted AS THE PARK COUNTS ITS OWN: from the later of the wake's first resume, this process's start, a lift (a hub down for an
   *  hour, a wake held for an hour, is not an hour of this road); the reopens' count is the start's (delivery-wake WAKE_REOPENS_MAX) */
  const markFrom = (m, e) => Math.max(Number(m.at) || 0, Number(m.from) || 0, parkBootAt, Number(e && e.boundFrom) || 0);
  const resumedSpent = (m, e) => (Number(m.tries) || 0) >= RETRY_MAX_ATTEMPTS || clock.now() - markFrom(m, e) >= RETRY_MAX_MS;
  /** …and its end SAYS WHAT HAPPENED: misses only where misses happened */
  function resumedEndWhy(m, e) {
    const n = Number(m.tries) || 0, min = Math.round((clock.now() - markFrom(m, e)) / 60000);
    return `it was resumed as ${m.sessionId}, but ${n ? `its posting mark did not land on disk in ${n} tr${n === 1 ? 'y' : 'ies'} over ${min} min` : `its words were not handed over in ${min} min`} — the message waits for its next turn (sending anything starts it)`;
  }
  /** The attempt's first rung: a conversation that runs again leaves its owed wake (the next turn carries the words); else the
   *  oldest owed entry goes to the line (twins merge into it — ONE wake per conversation), marked in flight while there. */
  function attemptEnded(cid, why = null, { runs = false } = {}) {
    // B-574d: a wake refused at its hand-over's own door waits for the lift ASIDE, its own session on it: a turn that ends on that session
    // meanwhile is another hand's all the same (otherHandOf) — the mark leaves now, and the lift finds a conversation that runs again
    if (why === 'turn-end') { const used = (retry[cid] || []).filter((x) => isEnded(x) && !x.inflight && x.waitsLift && x.resumedAs); if (used.length) { for (const x of used) delete x.resumedAs; log(`[deliver] ${cid}: ${otherHandOf(cid, {}, why)} while that wake waited for the spend gate — the words ride that hand's turns`); handRetry(); } }
    const ends = (retry[cid] || []).filter((x) => isEnded(x) && !x.inflight && !x.ho && !x.waitsReadopt && !aside(x));   // a wake that waits for the re-adoption runs at its settle (readoptSettled); a held one (B-f276 1a) at the lift
    const waiting = (retry[cid] || []).filter((x) => isEnded(x) && !x.inflight && !x.ho && x.waitsReadopt && !aside(x));   // …unless it runs again first (a person resumed it): then that is its answer too
    if (!ends.length && !waiting.length) return;
    if (hostsHeld() && !localSessionFor(cid) && ownerHostOf(cid)) { for (const e of [...ends, ...waiting]) e.nextAt = clock.now() + 30e3; handRetry(); scheduleRetry(); return; }   // B-95fc U1: a held list ENDS NOTHING (bl-jobs: never «running» with nobody to carry it) — asked again after the read
    // B-2566's remainder — THE LAW (主开发 r1277): a wake held for a machine that did not reply ends «running» ONLY on that machine's
    // own word about THAT conversation (a delivery that landed there; its own answer: it runs ⇒ running, it ended ⇒ the resume line),
    // never on the link's word alone and never on the absence of a mark; the hold stands from the entry's own `away` (durable)
    const held = [...ends, ...waiting].filter((e) => e.away && e.away.hostId);
    if (held.length && !localSessionFor(cid)) { judgeAway(cid, held[0].away.hostId, [...ends, ...waiting]); return; }
    // r10846 — THE STAMP LAW AT THE RESUME LINE (主开发): a conversation the WAKE ITSELF resumed is owed its words by that wake. While only
    // its own reopen made it live (the entry's `resumedAs`), the attempt hands the frame to THAT session (delivery-wake startAgain:
    // never a second reopen while it lives); «it runs again» only where ANOTHER HAND made it run (otherHandOf) — the mark leaves then
    let own = ends.find((x) => x.resumedAs && x.resumedAs.sessionId) || null;
    const other = own ? otherHandOf(cid, own.resumedAs, why) : null;
    if (own && other) { log(`[deliver] ${cid}: the conversation its wake resumed as ${own.resumedAs.sessionId} runs by another hand (${other}) — the words ride that hand's turns`); for (const x of ends) delete x.resumedAs; own = null; handRetry(); }
    // row B-48e8: …and where nothing says that it runs but that a paired machine may carry it, that machine is asked first (`runs`: it has just said so). A start can be held for longer than its word «it ended there» is good, and then it would end here as «its next turn carries the words», with nobody to carry them and nobody told
    const may = runs || own || ends.some((x) => x.outside) ? null : claimAlone(cid);
    if (may) { judgeAway(cid, may, [...ends, ...waiting]); return; }
    // row B-de11: …not one that waits for a program which VibeSpace does not know: only a session here runs it again. That its machine said «it ended here» is good for ten minutes, and then a paired machine reads as «it may run»: the wake would end as «its next turn carries the words», with nobody to carry them
    if (!own && (ends.some((x) => x.outside) ? !!localSessionFor(cid) : runs || liveForWake(cid))) {
      // row B-8893: that is said of the one it is owed to. One nobody can place is refused, as its start would refuse it (its words in the list are kept, a message group's stand in its log); one that goes on from here waits for its move, and while the names are not known any that is older than what runs waits for them
      const kept = keepsFor(cid), NOT_SHOWN = 'it may be owed to a conversation that was resumed under another id since, and what VibeSpace keeps of its earlier ids does not show it: what waits is kept';
      for (const e of [...ends, ...waiting]) { if (!kept(e)) endEnded(e, { outcome: 'running', why: 'it runs again — its next turn carries the words' }); else if (follows.notShown(e)) endEnded(e, { outcome: 'refused', code: 'id_not_shown', why: NOT_SHOWN }); else e.nextAt = clock.now() + 30e3; }
      if (retry[cid]) { handRetry(); scheduleRetry(); }
      return;
    }
    if (!ends.length) return;
    if (!endedHook) return;   // the line is not wired yet (the boot): registerEndedWake schedules the attempt again
    // row B-8893: two may be owed under one id, for two conversations: the one that went on from it, and whoever opened it again. One start at a time (the hand-over refuses a second under the same id), and neither rides the other's
    const later = (l) => { for (const x of l) x.nextAt = clock.now() + 30e3; };
    if ((retry[cid] || []).some((x) => isEnded(x) && x.inflight)) { later(ends); handRetry(); scheduleRetry(); return; }
    const e = own || ends[0], twins = owedHere(cid, e) ? ends.filter((x) => x !== e && owedHere(cid, x)) : [];
    later(ends.filter((x) => x !== e && !twins.includes(x)));
    for (const t of twins) { for (const x of t.senders) if (!e.senders.includes(x)) e.senders.push(x); e.reasons = { ...reasonsOf(t), ...reasonsOf(e) }; e.producers = mergeProducers(e, t); e.metas = [...metasOf(e), ...metasOf(t)].slice(-ENDED_METAS); if (!e.cardText && t.cardText) { e.cardText = t.cardText; e.fromName = t.fromName || e.fromName; } e.deliveries = (Number(e.deliveries) || 1) + (Number(t.deliveries) || 1); if (t.urgentWake && !e.urgentWake) e.urgentWake = t.urgentWake; if (Array.isArray(t.riders)) e.riders = [...(Array.isArray(e.riders) ? e.riders : []), ...t.riders].slice(-ENDED_METAS); askOf(t, e); removeRetry(t); }
    // r10846 L2: BOUNDED, AND THE END IS TRUE — the producers told what the window says since the last miss (never «running»)
    if (e.resumedAs && resumedSpent(e.resumedAs, e)) { const m = e.resumedAs; endEnded(e, { outcome: 'failed', code: 'stamp-not-landed', why: resumedEndWhy(m, e), sessionId: m.sessionId }); return; }
    e.inflight = clock.now();
    e.attempts.push({ at: e.inflight, reason: 'handed to the resume line', phase: 'line', busy: null, late: 0, why: 'ended' });
    handRetry();
    let p;
    try { p = Promise.resolve(endedHook(cid, e)); } catch (err) { p = Promise.resolve({ outcome: 'failed', why: (err && err.message) || String(err) }); }
    const done = p.then((r) => r || { outcome: 'failed', why: 'the line gave no answer' }, (err) => ({ outcome: 'failed', why: (err && err.message) || String(err) }))
      .then((r) => {
        if (e.outside && !(r && (r.outside || r.outcome === 'again'))) delete e.outside;   // row B-de11: this start met no such program
        delete e.inflight;
        if (r && r.code === 'start_bound') noteLate(cid, e);   // B-0ec4: its start may still answer — a take-back finds it here, and so does a delivery that asks meanwhile
        if (e.withdrawn) { removeRetry(e); handRetry(); stashChanged(cid); return; }   // B-0ec4: its message was taken back while it stood in the line, and nobody took the start over
        if (r && r.code === 'taken-back') { e.nextAt = clock.now(); handRetry(); scheduleRetry(); return; }   // …somebody did, after the start had answered «taken back»: asked again, for them (a session it resumed is handed the frame: `resumedAs`)
        // LOOK AGAIN (主开发 12:46Z): the wake joined a resume already in the line (a key's) — its answer was no delivery's; the
        // next attempt finds it running (the words ride its next turn) or puts it on the line anew. Bounded: the third ends it.
        if (r && r.outcome === 'again' && (e.agains = (Number(e.agains) || 0) + 1) < 3) { e.nextAt = clock.now(); handRetry(); scheduleRetry(); return; }
        // B-574d (主开发 r15177): the hub's stop began while its mark was waited for — no miss of the disk: owed as it stands, its own resume marked, for the next start
        if (r && r.outcome === 'not-posted' && r.code === 'hub-stopping') { if (e.attempts.length && e.attempts[e.attempts.length - 1].phase === 'line') e.attempts.pop(); if (r.sessionId) markResumed(e, r); e.nextAt = clock.now(); handRetry(); return; }
        if (r && r.outcome === 'not-posted') { if (e.attempts.length && e.attempts[e.attempts.length - 1] && e.attempts[e.attempts.length - 1].phase === 'line') e.attempts.pop(); if (r.sessionId) markResumed(e, r, { miss: true }); stampNotLanded(cid, [e], 'the resume line\'s hand-over'); return; }   // r9100 (a): its posting mark did not land — never handed over; r10846: the wake's OWN resume marked (its next attempt hands over to that session)
        // the stores chain's two roads (主开发 02:59Z): refused ONLY because the boot's re-adoption of the machines' left-running conversations has
        // not settled — the wake STAYS OWED (kept on disk, marked), runs ONCE at the settle (readoptSettled), never on a timer; the row says so
        // B-f276 1a: the line found NOTHING BUT KEPT entries (their reach cannot be judged now): the wake stays owed, set aside, and goes
        // when the stash keeps none (or a new delivery brings words) — never ended «nothing is waiting» over entries that wait
        if (r && r.outcome === 'held') { if (e.attempts.length && e.attempts[e.attempts.length - 1] && e.attempts[e.attempts.length - 1].phase === 'line') e.attempts.pop(); const hh = r.code === 'kept' ? null : heldWhy(e); if (r.code === 'not-started' && producersOf(e).some((p) => notStarted.has(p))) startAsked.add(e.id); /* it waits for that start, in memory */ else setAside(e, r.why || 'every entry waiting for it is kept (its reach cannot be judged now)', clock.now(), r.code === 'kept' ? { kept: true } : hh && hh.by ? { by: hh.by } : hh && hh.stash ? { stash: true } : hh && hh.terminal ? { terminal: true } : r.outside ? tookByStart(e, r) : r.team ? { team: true } : ['in-terminal', require('../resume-line.js').STILL_RUNS].includes(r.code) ? tookByStart(e, r) : {}); endedAnswers.delete(e.cid); if (r.outside) outsideSaid(e, r); handRetry();   /* no refusal: the row keeps «{n} notices are waiting for it» — true */ stashChanged(e.cid); scheduleRetry(); return; }
        // B-574d: …and refused at its hand-over's own door, AFTER its reopen and its posting mark: NOTHING was posted — the mark comes off (a hard
        // kill during the wait reads an owed wake, never «it may have landed»), and the lift hands the frame, rendered anew, to THAT session
        if (r && r.outcome === 'refused' && r.code === 'spend' && SA.hasLift({ why: r.spendWhy, places: r.places }) && r.sessionId) { delete e.posting; markResumed(e, r); }
        if (r && r.outcome === 'refused' && r.code === 'spend' && SA.hasLift({ why: r.spendWhy, places: r.places })) { if (e.attempts.length && e.attempts[e.attempts.length - 1] && e.attempts[e.attempts.length - 1].phase === 'line') e.attempts.pop(); endedAnswers.set(e.cid, { outcome: 'waits', code: r.spendWhy === 'payer-unknown' ? 'payer-unknown' : SA.isLineWhy(r.spendWhy) ? 'spend-next' : SA.isCapWhy(r.spendWhy) ? 'spend-packet' : 'spend-held', why: r.why || null, until: null, at: clock.now() }); waitLift([e], r.spendWhy, clock.now(), r.places || null); return; }   // B-ef83 unit 1: kept, asked at the lift
        // row B-8893: its conversation went on under another id while this wake stood in the line, or by its own resume: it is owed to that one, and asked there anew, through the gate. Not one whose
        // frame was on the wire (its answer is the end of it), and not one the line gave up on (its start may still answer)
        if (r && !['delivered', 'running', 'dropped', 'held', 'waits'].includes(r.outcome) && !['start_bound', 'handover_failed'].includes(r.code) && follows.follow({ say: true }) && (!inPark(e) || e.cid !== cid)) {
          delete e.agains; endedAnswers.delete(cid);
          if (inPark(e)) { delete e.posting; if (r.sessionId) markResumed(e, r); e.nextAt = clock.now(); }   // nothing was posted: a hub that stops now must not read «its frame may have landed»
          handRetry(); scheduleRetry(); stashChanged(cid);
          return;
        }
        if (r && r.outcome === 'waits') { e.waitsReadopt = true; endedAnswers.set(e.cid, { outcome: 'waits', code: r.code || 'readopt-pending', why: r.why || null, until: null, at: clock.now() }); if (readoptDone) { delete e.waitsReadopt; e.nextAt = clock.now(); } handRetry(); stashChanged(e.cid); scheduleRetry(); return; }
        endEnded(e, r && r.outcome === 'again' ? { outcome: 'failed', why: r.why } : r);
      });
    retryInFlight.add(done);
    done.finally(() => { retryInFlight.delete(done); follows.followSoon(); });
  }
  /** ANY answer ends an owed wake (no timer retries — the design): said once in the log and to the producers (`wake`). */
  /** the LAST answer an owed wake got, per conversation, while it stays unresumed (the row's «— not resumed: {why}»; in memory:
   *  a boot forgets it, the next delivery asks again). A delivery or a running conversation clears it. */
  const endedAnswers = new Map();   // cid → {outcome, code, why, until, pool?, at}
  function endedAnswerOf(cid) { return endedAnswers.get(cid) || outsideOf(cid) || teamUnread(cid); }
  /** THE POSTING MARK (主开发 14:26Z): the start is about to post the wake's hand-over — the entry is stamped durably, NOW, so a hard kill
   *  before its end leaves «maybe delivered» at the next boot, never a second resume. → true when the entry was marked. */
  async function markEndedPosting(cid) {
    const e = (retry[cid] || []).find((x) => isEnded(x) && x.inflight);
    if (!e) return false;
    // r10937 F3: the LAST DOOR before the frame asks the same reader of another hand — a turn that started after the rung judged (a
    // boot before the live sessions were adopted, a person's message during the inbox wait): its words ride that turn, no frame, no charge
    const another = () => !!(e.resumedAs && e.resumedAs.sessionId && otherHandOf(cid, e.resumedAs, null));
    if (another()) return 'another-hand';
    e.posting = clock.now();
    const landed = !stampSpellOpen() && await stampLanded('the resume line\'s posting mark');
    if (!landed && !retryClosed) { delete e.posting; return 'not-landed'; }   // R4: on disk before the hand-over; r9100 (a): the line does not hand over
    // …and again once the mark's wait is over: the loop turned meanwhile (B-574d r15177). The hub's stop began, the mark landed or not (r15417: no miss
    // counted, no refusal line in the window): no frame leaves after it, the next start hands it over
    if (retryClosed || another()) { delete e.posting; handRetry(); return retryClosed ? 'closing' : 'another-hand'; }
    return true;
  }
  /** THE RECORD SAYS WHAT HAPPENED (piece 7, place-8 follow-up — 主开发 2026-11-20 04:50Z): a wake whose start answered AFTER the line's
   *  bound was ended here «failed»; its rest ran anyway and handed over or gave the claim back by name. Its own end is said once more on
   *  the same roads (the journal, the producers' `wake`, the ended row's answer): the last line a person reads is what happened.
   *  `e` = the owed entry the park handed to the line (its producers and metas). → true when said. */
  function noteLateWake(cid, e, r = {}) {
    if (!cid || !e || !r) return false;
    const known = lateOf(cid).includes(e);
    notLate(cid, e); delete e.lateAt;
    if (e.withdrawn && r.outcome !== 'delivered') { log(`[deliver] ${cid}: the late start of ${e.id} handed nothing over — its sender had taken the message back`); return true; }   // B-0ec4
    if (known && r.code === 'taken-back') {   // …and somebody took it over between that answer and this word: owed again, for them, and its next attempt hands the frame to the session it resumed
      if (r.sessionId) markResumed(e, r);
      e.nextAt = clock.now(); retryQueue(e.cid).push(e); writeRetryNow(); scheduleRetry(); follows.followSoon();
      return true;
    }
    if (r.outcome === 'delivered' || r.outcome === 'running') noteSettledHeld(cid, r.outcome);   // line 529's small (r2795 (a)): a resume whose rest delivered AFTER the line's bound is a delivery for the record too
    if (r.outcome === 'refused' || r.outcome === 'failed') endedAnswers.set(cid, { outcome: r.outcome, code: r.code || null, why: r.why || null, until: r.until || null, ...(r.pool ? { pool: String(r.pool).slice(0, 80) } : {}), at: clock.now() });   // r6490: the answer keeps its pool (the no-member row names it)
    else endedAnswers.delete(cid);
    log(`[deliver] ${cid}: the wake owed to the ended conversation (${e.id}) — its start answered after the line's bound, and then: ${r.outcome || 'ended'}${r.why ? ': ' + r.why : ''}`);
    emitRetry('wake', cid, e, { outcome: r.outcome || 'failed', why: r.why || null, code: r.code || null, until: r.until || null, sessionId: r.sessionId || null, attempts: Array.isArray(e.attempts) ? e.attempts.length : 0, late: true });
    stashChanged(cid);
    return true;
  }
  /** B-0ec4: a start that answered after the line's bound with nothing to hand over (refused, or it did not start): its end was said at the bound */
  function forgetLateStart(cid, e) { notLate(cid, e); }
  /** the conversation runs again (a turn started, a delivery landed): its last refusal is history — never an old one after a later end */
  function clearEndedAnswer(cid) { endedAnswers.delete(cid); }
  /** row B-8893: the conversations whose row says why no delivery started them also where nothing waits under their id (src/delivery-wake.js SAID_ALONE). Once a session of its own stands under
   *  that id again the sentence is history, also where that one ends without a turn: somebody has opened the one they meant */
  function refusedAloneCids() {
    const out = []; for (const [cid, a] of endedAnswers) if (SAID_ALONE.has(a.code)) { if (localSessionFor(cid)) clearEndedAnswer(cid); else out.push(cid); }
    for (const cid of Object.keys(retry)) if ((outsideOf(cid) || teamUnread(cid)) && !out.includes(cid) && !localSessionFor(cid)) out.push(cid);   // (row B-de11, row B-5418)
    return out;
  }
  /** the conversations a stash entry waits for (the ladder's own stash) — the row's count reads these few, never every row */
  function stashCids() { return Object.keys(stash).filter((cid) => isConvName(cid) && Array.isArray(stash[cid]) && stash[cid].length > 0); }
  function endEnded(e, r = {}) {
    if (!retry[e.cid] || !retry[e.cid].includes(e)) return;
    noteSettledHeld(e.cid, r.outcome);   // line 494's follow (r2695 (1)) + line 529's small (r2795): the file's older wake for this conversation folds into this settle at the lift
    if (r.outcome === 'refused' || r.outcome === 'failed') endedAnswers.set(e.cid, { outcome: r.outcome, code: r.code || null, why: r.why || null, until: r.until || null, ...(r.pool ? { pool: String(r.pool).slice(0, 80) } : {}), at: clock.now() });   // r6490: the answer keeps its pool
    else endedAnswers.delete(e.cid);
    removeRetry(e);
    handRetry();
    log(`[deliver] ${e.cid}: the wake owed to the ended conversation (${e.id}, ${Number(e.deliveries) || 1} deliver${(Number(e.deliveries) || 1) === 1 ? 'y' : 'ies'}) — ${r.outcome || 'ended'}${r.why ? ': ' + r.why : ''}`);
    emitRetry('wake', e.cid, e, { outcome: r.outcome || 'failed', why: r.why || null, code: r.code || null, until: r.until || null, sessionId: r.sessionId || null, attempts: e.attempts.length });
    stashChanged(e.cid);
    scheduleRetry();
  }
  /** B-0ec4 — A MESSAGE WAS TAKEN BACK BY ITS SENDER: the wakes parked for it are judged by the producer that asked for them. `judge(entry,
   *  ended)` → 'end' (nothing it was asked for stands: it leaves the park, silently — no fall, no notice, nobody resumed; a reservation goes
   *  back to the guard, a pace slot does not), a patch (another's words still stand: it goes for those), or null (not concerned). One on
   *  the wire, or posting its hand-over, is left: on its way. One in the resume line is judged with those who ride it, and is marked: its
   *  start reads `withdrawn` at its doors (src/server/delivery-wake.js), also a start that answers after the line's bound. → how many changed */
  function withdrawOwed(cid, producer, judge) {
    const leaveTo = (e, asked, v) => {
      Object.assign(e, v); delete e.riders;
      if (!Array.isArray(v.producers)) return;
      const why = reasonsOf(asked), first = v.producers.includes(e.producer) ? e.producer : v.producers.find((p) => why[p]);
      e.reasons = Object.fromEntries(v.producers.filter((p) => why[p]).map((p) => [p, why[p]]));
      if (first && why[first]) Object.assign(e, { producer: first, spendReason: why[first] });
    };
    let n = 0; const moved = new Set([cid]);
    for (const e of [...(retry[cid] || []), ...Object.keys(retry).filter((c) => c !== cid).flatMap((c) => retry[c].filter((x) => x && x.filedFor === cid))]) {   // row B-8893: its producer may ask by the id it filed it under
      const ended = isEnded(e), cid = e.cid;
      const asked = ended ? withRiders(e) : e;
      if (ended ? !mergeProducers(asked, {}).includes(producer) || e.posting || e.ho || e.withdrawn : !(isOwed(e) && e.producer === producer) || e.inflight || e.ho || e.maybeDelivered) continue;
      let v = null;
      try { v = judge(asked, ended); } catch (err) { log(`[deliver] ${cid}: ${e.id}: its producer could not judge it after a take-back (${(err && (err.code || err.name)) || 'an error'}) — it stands`); continue; }
      if (!v) continue;
      n++; moved.add(cid);
      if (v !== 'end') { leaveTo(e, asked, v); continue; }
      releaseHoldOf(e);
      e.withdrawn = clock.now();
      if (ended && e.inflight) delete e.riders; else removeRetry(e);
      if (ended) endedAnswers.delete(cid);
      emitRetry('withdrawn', cid, e, { ended });
      log(`[deliver] ${cid}: the wake it was owed (${e.id}, ${ended ? 'a resume' : keptOther(e) ? 'kept' : 'held for the pace'}) ends — its sender took the message back`);
    }
    for (const e of new Set([...lateOf(cid), ...lateFor(cid)])) {   // (by the id it was asked for under as well: whoever takes a message back knows that one)
      const asked = withRiders(e);
      if (e.withdrawn || !mergeProducers(asked, {}).includes(producer)) continue;
      let v = null;
      try { v = judge(asked, true); } catch { v = null; }
      if (v) { if (v === 'end') { e.withdrawn = clock.now(); delete e.riders; } else leaveTo(e, asked, v); n++; }
    }
    if (n) { handRetry(); for (const c of moved) stashChanged(c); scheduleRetry(); }
    return n;
  }
  /** the owed entries of a producer for a conversation (the SAME objects — `retryTake` takes them) */
  function owedEntries(cid, producer) { return (retry[cid] || []).filter((e) => isOwed(e) && e.producer === producer && !e.inflight); }
  /** …AND THAT WAIT WAS OVER BEFORE ITS TIME (a report that was given back): those of `producer` it held are looked at now. One the pace holds keeps the pace's instant, one set aside its lift */
  function waitOver(cid, producer, which) {
    const over = owedEntries(cid, producer).filter((e) => waitNamed.has(e) && !aside(e) && which(e));
    if (over.length) rescheduleMany(over, clock.now(), 'over');
    return over.length;
  }
  /** THE HARD BOUND (the owner's rule): this entry's wake is due NOW, whatever the pace says */
  // …AND A BACKLOG THAT WAITED THROUGH DOWNTIME IS PACED OUT FROM THE BOOT (acceptance r2, P2, measured: a two-hour downtime made 11 owed wakes overdue at once, all forced in 5 ms, 11 stamps in a minute against the sender's 8; r3, P11, measured: rebasing only an hour that had ENDED left a cliff, a 59.5-min downtime still forced 3 within the minute): the hour counts from this boot, so after a restart the bound is never nearer than the pace needs
  const boundStart = (e) => Math.max(Number(e.firstAt || 0), parkBootAt, Number(e.boundFrom || 0));   // line 494's follow (r2695 (3)): an entry adopted at a held file's lift counts from the lift
  const owedEnd = (e) => boundStart(e) + RETRY_MAX_MS;
  const owedOverdue = (e) => clock.now() >= owedEnd(e) || (Number(e.paceRefusals) || 0) >= RETRY_MAX_ATTEMPTS;
  /** The pace, asked once per frame: the first sender it grants pays the frame's slot. Past the bound (`force`) it is not asked:
   *  the slot is stamped, so the ledger still counts the wake. → {ok, refund?} | {ok:false, retryInMs, reason} */
  function askOwedPace(cid, entries, { force = false } = {}) {
    if (typeof wakePacer !== 'function') return { ok: true };
    if (force) {
      for (const e of entries) for (const sender of Array.isArray(e.senders) ? e.senders : []) {
        try { const pacer = wakePacer(sender, e); if (pacer && typeof pacer.force === 'function') { const fr = pacer.force(cid); if (fr && typeof fr === 'object' && fr.ok === false) return { ok: false, forceRefused: true, retryInMs: Number(fr.retryInMs) > 0 ? Number(fr.retryInMs) : HELD_STEP_MS, reason: String(fr.why || fr.reason || 'no reason given') };   /* B-f276 1a (the read's must 2): a force the pacer REFUSES is no force */ return { ok: true, forced: true, refund: (o) => { try { if (pacer.refund) pacer.refund(cid, o); } catch { } } }; } }
        catch (err) { log('[deliver] the wake pace could not stamp a wake past its bound (it goes anyway):', err && err.message); }
      }
      return { ok: true, forced: true };
    }
    let wait = Infinity, reason = null, asked = 0;
    for (const e of entries) for (const sender of Array.isArray(e.senders) ? e.senders : []) {
      asked++;
      let pacer = null, v = null;
      try { pacer = wakePacer(sender, e); v = pacer ? pacer(cid) : true; }
      catch (err) { log('[deliver] the wake pace threw at a retry (held, the next attempt asks again):', err && err.message); v = { reason: `the wake pace failed (${(err && err.message) || err})`, retryInMs: RETRY_STEPS_MS[0] }; }
      if (v === true) return { ok: true, refund: (o) => { try { if (pacer && pacer.refund) pacer.refund(cid, o); } catch { } } };
      const w = Number(v && v.retryInMs);
      if (w > 0 && w < wait) wait = w;
      reason = (v && (v.rule || v.reason)) || reason;
    }
    if (!asked) return { ok: true };
    return { ok: false, retryInMs: Number.isFinite(wait) ? wait : RETRY_STEPS_MS[0], reason: reason || 'rate floor' };
  }
  const postAttempts = (e) => e.attempts.filter((a) => a && a.phase !== 'pace').length;
  /** an owed wake's next step on the backoff, never past its bound: the last attempt is AT the bound; 0 = the bound has passed */
  const owedStep = (e, st) => Math.min(st, Math.max(0, owedEnd(e) - clock.now()));
  const owedSpent = (e, st) => owedStep(e, st) <= 0 || postAttempts(e) >= RETRY_MAX_ATTEMPTS;
  /** ONE LINE PER SENDER (acceptance r4, P13, measured: 22 falls were 22 notices, and two real receipts fell off the sender's 30-entry stash cap: a stash is a person's attention, never a log sink). While a sender's notice waits unread, every later fall folds into it: the count, the reasons counted, the names. */
  // THE FOLD KEEPS EVERY FALL'S TRUTH CLASS (acceptance r5, P16, measured: «NOT sent … send again» about a frame that may have landed, the exact second billed turn P4 forbids): may-have-landed is its own count in its own words, and «send again» is said only when every folded fall is a sure miss
  const whoOf = (names, more) => names.join(', ') + (more ? ` +${more} more` : '');
  // …AND ONE FUNCTION WRITES EVERY LINE, the single fall and the fold (acceptance r6, P21, measured: a lone may-have-landed fall never reached the fold's words and still said «send again»): `fileOwedNotice` is the only caller, and a producer hands over facts, never a sentence
  const fallLabel = (c) => (LIVE_FALLS.includes(c) ? FALL_WHY[c] : c);
  function owedFallsText(f) {
    const may = Number(f.counts['may-have-landed']) || 0;
    const sure = f.n - may;
    const parts = [];
    const one = f.n === 1 ? f.one : null;
    if (one) {
      const who = one.name ? `Your wake of ${one.name}${one.where ? ` in ${one.where}` : ''}` : 'A wake you asked for';
      const said = one.said ? `: ${one.said}` : '';
      parts.push(may ? `${who} may have been woken already (${one.outcome})${said}. Waking them again may start a second turn.` : `${who} was NOT sent (${one.outcome})${said}.`);
      if (one.name) parts.push(`${one.reaches === false ? 'The message stays in the group, it will not reach them' : 'The message is in the group and reaches them on their next turn (free)'} — if a chain waits on them, check on it${may ? ' before you wake anyone again' : RESEND_HELPS.includes(one.outcome) ? ' or send again' : ''}.`);   // «send again» only where a second wake may land (r7 + r8's nits)
      return parts.join(' ');
    }
    if (sure) {
      const reasons = Object.entries(f.counts).filter(([c]) => c !== 'may-have-landed').map(([c, k]) => `${fallLabel(c)} ×${k}`).join(', ');
      const who = whoOf(f.names, f.more);
      parts.push(`${sure} of your wakes ${sure === 1 ? 'was' : 'were'} NOT sent (${reasons})${who ? `: ${who}` : ''}.`);
    }
    if (may) { const who = whoOf(f.mayNames, f.mayMore); parts.push(`${may} of your wakes may have been woken already (the wake was on its way and no answer came back)${who ? `: ${who}` : ''}. Waking them again may start a second turn.`); }
    if (f.newest) parts.push(f.commands.length > 1 ? `They came from ${f.commands.length} of your messages, the newest in ${f.newest}.` : `They came from your message in ${f.newest}.`);
    const fate = !f.noReach ? 'The messages are in their groups and reach them on their next turn (free)' : !f.reach ? 'The messages stay in their groups, they will not reach them' : `The messages are in their groups: ${f.reach} reach them on their next turn (free), ${f.noReach} will not reach them`;
    const helps = Object.keys(f.counts).filter((c) => c !== 'may-have-landed').some((c) => RESEND_HELPS.includes(c));
    parts.push(`${fate} — if a chain waits on them, check on it${may ? ' before you wake anyone again' : helps ? ' or send again' : ''}.`);
    return parts.join(' ');
  }
  function fileOwedNotice(to, n) {
    const open = (stash[to] || []).find((x) => x && !x.ho && x.held && x.held.owedFalls);
    const outcome = n.outcome || 'not-sent';
    const f = open ? open.held.owedFalls : { n: 0, counts: {}, names: [], more: 0, mayNames: [], mayMore: 0, commands: [], newest: null, reach: 0, noReach: 0, one: { name: n.name || null, where: n.where || null, said: n.said || null, outcome, reaches: n.reaches } };
    f.n++;
    f.counts[outcome] = (Number(f.counts[outcome]) || 0) + 1;
    const maybe = outcome === 'may-have-landed';
    const list = maybe ? f.mayNames : f.names;
    if (n.name && !list.includes(n.name)) { if (list.length < 5) list.push(n.name); else if (maybe) f.mayMore++; else f.more++; }
    if (n.reaches === false) f.noReach++; else f.reach++;
    if (n.command && !f.commands.includes(n.command)) { f.commands.push(n.command); if (f.commands.length > 32) f.commands.shift(); }
    if (n.where) f.newest = n.where;
    const text = owedFallsText(f);
    if (!open) {
      stashFor(to, { source: 'agent', kind: 'notification', fromName: FROM_NAME, text, ts: clock.now(), held: { kind: 'not-reachable', why: n.why || 'paced-out', owedFalls: f } });
      return;
    }
    open.held.why = 'paced-fell';
    open.text = text;
    handStash();
    stashChanged(to);
  }
  /** ONE ENTRY PER (producer, key), ONE REPORT IN A FRAME (acceptance r3, P10, measured: a paced wake that arrived while its group's frame was on the wire made a second entry, as it must, the frame carries the older words; when that post missed, both survived and the next frame carried the same report twice). The older entry keeps its first miss, its hold and its attempts; the newer's record and senders fold into it. Runs at every attempt and after a frame that did not land. */
  function foldOwedTwins(cid) {
    const q = retry[cid];
    if (!Array.isArray(q)) return 0;
    const seen = new Map();
    let n = 0;
    for (const e of [...q]) {
      if (!isOwed(e) || unready(e) || e.inflight || e.ho || e.maybeDelivered || aside(e)) continue;
      const k = `${e.producer}|${e.key}`;
      const first = seen.get(k);
      if (!first) { seen.set(k, e); continue; }
      const h = owedProducers.get(e.producer);
      first.meta = h && typeof h.merge === 'function' ? h.merge(first.meta, e.meta) : e.meta;
      for (const s of Array.isArray(e.senders) ? e.senders : []) if (!first.senders.includes(s)) first.senders.push(s);
      first.nextAt = Math.min(Number(first.nextAt) || Infinity, Number(e.nextAt) || Infinity);
      if (e.counted) first.counted = true;   // its turn that may have run is booked, and its words may have been read: the entry that goes on knows both
      if (mayHaveRead(e)) first.unanswered = true;
      if (calls(e) && !calls(first)) { Object.assign(first, { urgent: e.urgent, spendReason: 'urgent' }); delete first.plain; }   // row B-8c64
      releaseHoldOf(e);
      removeRetry(e);
      n++;
    }
    if (n) { handRetry(); log(`[deliver] ${cid}: ${n} owed wake${n === 1 ? '' : 's'} folded into the entry of the same group (one entry, one report in a frame)`); }
    return n;
  }
  /** an owed wake that could not go this time (no inbox at this instant, its words unreadable, a hand-over carrying them): an attempt on the backoff, the last AT the bound, then a fall that is SAID — every owed entry is bounded, whatever stopped it */
  function owedMiss(entries, { reason, phase, why, kind = 'not-reachable' }) {
    const at = clock.now();
    const keep = [];
    let step = Infinity;
    for (const e of entries) {
      e.attempts.push({ at, reason: String(reason).slice(0, 200), phase, busy: null, late: 0, why });
      const st = RETRY_STEPS_MS[Math.min(Math.max(0, postAttempts(e) - 1), RETRY_STEPS_MS.length - 1)];
      if (owedSpent(e, st)) { fellRetry(e, kind, `${reason} (for ${Math.round((at - Number(e.firstAt || 0)) / 60000)} min)`, { expired: true }); continue; }
      step = Math.min(step, owedStep(e, st)); keep.push(e);
    }
    if (keep.length) rescheduleMany(keep, at + step, why);
  }
  /** THE CAUSE OF A FALL, read from the target's state AT the fall (acceptance r6, P23, measured: parked while reachable, its session then a terminal: every road kept `not-running` and the owner read «its conversation is not running» about a running one). fellRetry is the door of every road (park, attempt, peer miss), so this is the one place: a wake that fell for want of a lane is said as what the session is. A transient entry falls as it always did (law 4). */
  function fallCause(e, kind) { return isOwed(e) && kind === 'not-running' ? liveStateOf(e.cid) : null; }
  function fellRetry(e, kind, reason, detail = {}) {
    if (isEnded(e)) { endEnded(e, { outcome: 'dropped', why: reason, code: kind }); return; }   // piece 7: wordless — the stashes keep the words
    // `first`: nothing was tried before this — «not running» is then the producer's first answer (r16886: it takes its road for an ended conversation, once). Said to the producers alone, never in the held record
    const first = typeof detail.first === 'boolean' ? detail.first : firstTry(e);
    if ('first' in detail) { detail = { ...detail }; delete detail.first; }
    const state = fallCause(e, kind);
    if (state) { kind = state.cause; reason = state.why; }
    if (isOwed(e) && detail.expired) { reason = `paced-out — ${reason}`; detail = { ...detail, why: 'paced-out' }; }   // law 3: the schedule ran out on a wake the pace held
    if (!detail.maybeDelivered) detail = { ...detail, ...readMark(e) };   // what the agent may have read falls as that: a notice's next hand-over says so and no look posts it again by itself; a wake's sender is told «may have been woken», never «NOT sent»
    releaseHoldOf(e);
    removeRetry(e); handing.add(e);   // the moved2 cure 2's hunt (2): its file copy leaves once its taker's store landed (below)
    const extra = { kind, reason, attempts: e.attempts.length, phase: (e.attempts[e.attempts.length - 1] || {}).phase || null, busy: (e.attempts[e.attempts.length - 1] || {}).busy ?? null, ...detail, ...(first && kind === 'not-running' ? { first: true } : {}) };
    log(`[deliver] ${e.cid}: ${e.id} falls to the stash after ${e.attempts.length} attempt${e.attempts.length === 1 ? '' : 's'} — ${kind}: ${reason}`);
    const riders = [];
    let taken = emitRetry('fell', e.cid, e, extra, riders);
    if (isOwed(e) && sayOwedFall(e, extra)) taken = true;
    if (!taken) { let st = null; try { st = stashFor(e.cid, { source: 'agent', kind: e.kind, fromName: e.fromName || null, ...(starterIn([e]) ? { starter: starterIn([e]) } : {}), text: e.text, ts: saidAt(e), parkId: e.id, stands: e, held: { kind: LIVE_FALLS.includes(kind) ? 'not-reachable' : kind, ...detail } }); } catch (err) { log('[deliver] the fallen entry could not be stashed:', err && err.message); } fellAnswer.set(e, st ? { stored: st.stored === true, why: st.why || null } : { stored: false, why: notOnDiskWhy() }); if (!(st && st.stored === true)) riders.push((step) => { whenStashLanded(() => step()); }); }   // U1 (r6888): not on disk yet (a failed or held write) — the park keeps its copy until the list lands
    leaveParkWhenLanded([e], riders);
    stashChanged(e.cid);
  }
  /** WHAT A FALL OF AN OWED WAKE SAYS, to whom (law 3): the producer's own store keeps the words (`taken`); each SENDER hears
   *  the fall on its next turn, free (this road's `not-reachable`, never a wake). One door for a whole fall (fellRetry) and
   *  for the part of an entry whose senders no frame carries (fellOwedPart). → taken */
  function sayOwedFall(e, extra) {
    let said = null;
    const h = owedProducers.get(e.producer);
    try { said = h && typeof h.fell === 'function' ? h.fell(e.cid, e, extra) : null; } catch (err) { log('[deliver] an owed wake\'s producer threw at its fall:', err && err.message); }
    // a producer that said nothing (none registered, or its `fell` threw): the park says it in its own words, to the live senders — law 3 is every owed entry's
    const outcome = owedOutcome(extra);
    const n = (said && said.notice) || (said ? null : { to: (Array.isArray(e.senders) ? e.senders : []).filter((s) => s && localSessionFor(s)), why: outcome === 'paced-out' ? outcome : `paced-${outcome}`, outcome, said: extra.reason });
    if (n) for (const to of Array.isArray(n.to) ? n.to : []) { try { fileOwedNotice(to, n); } catch (err) { log(`[deliver] the notice of a fallen wake could not reach ${String(to).slice(0, 8)}: ${err && err.message}`); } }
    const t = said && said.tells; if (t && t.text) sayToSenders({ senders: t.to, away: true }, t.text, clock.now());   // (row B-5418: whose message is owed a resume reads that, and never «NOT sent»; `to`: by the ids they have now, where the entry has those of the day they wrote)
    return said === true || !!(said && said.taken === true);
  }
  /** THE SENDERS A FRAME WILL NOT CARRY (acceptance r8, F1, measured: one entry, two senders, the member's mode changed —
   *  the frame went for the other sender's @ and the plain line's sender, promised «sent in N s», heard nothing): their part
   *  of the entry falls, SAID, through the same door; the entry goes on for the rest. Their await rows are not this part's. */
  function fellOwedPart(cid, e, senders, reason, detail = {}) {
    const who = (Array.isArray(senders) ? senders : []).filter((s) => e && Array.isArray(e.senders) && e.senders.includes(s));
    if (!e || !isOwed(e) || !who.length || !(retry[cid] && retry[cid].includes(e))) return 0;
    e.senders = e.senders.filter((s) => !who.includes(s));
    handRetry();
    const extra = { kind: 'not-reachable', reason, attempts: e.attempts.length, phase: 'render', busy: null, ...detail, ...readMark(e) };
    log(`[deliver] ${cid}: ${e.id}: ${who.length} of its senders fall, the frame does not carry their messages — ${reason}`);
    sayOwedFall({ ...e, senders: who, meta: { ...(e.meta || {}), vids: [] } }, extra);
    return who.length;
  }
  /** THE FRAME of a batch: one entry goes out as its own original text (the SAME delivery); several go out as ONE
   *  frame in the hand-over's shape, bounded like a hand-over (`rest` stays parked for the next frame). */
  // THE OLDEST RIDE FIRST (verify r2, reproduced: 16 notices parked over an hour, the agent busy throughout — the frame
  // kept the NEWEST twelve under its 12 KiB and left the four oldest parked; 30 s later the next frame found the oldest
  // past the 60-min bound and dropped it to the stash: the one that waited longest was the one that never rode a
  // retry, and the agent read the newer first). The batch is in time order and the cut keeps its head; the rest follow
  // in the next frame after the floor, still in time order — never split, never dropped by the frame itself.
  // ROW B-8c64: WHAT ITS SENDER CALLS URGENT IS IN ITS OWN FRAME FIRST, then the oldest, up to the bound: behind four long notices that wait for a full limit it was cut out, and what was left asked for a place of that limit.
  // `parts` (B-6b6b): what such a frame was made of, each with its sender: a clear of ONE of them finds it in the ledger (redactStash)
  const plainRows = (views) => views.map((v) => `- ${repeatMark(v.held)}${v.fromName || 'VibeSpace'}: ${withoutNoticeHead(v.text)}`).join('\n');
  function retryFrameOf(batch, wordsOf = (e) => e) {
    if (batch.length === 1) return { text: mayHaveRead(batch[0]) ? `${wordsOf(batch[0]).text}\n\n${isOwed(batch[0]) ? REPEAT_TAIL_PARTLY : REPEAT_TAIL}` : wordsOf(batch[0]).text, shown: batch, rest: [], body: null };
    const paced = batch.some(isOwed), cold = batch.some(neverTried);   // cold: one of them was never tried (the gate held it) — no cause is said for all of them
    const bare = cold || batch.some(keptOther);   // (…nor where one was kept for another cause than its pace, row B-8656)
    const views = [...batch].sort((a, b) => calls(b) - calls(a) || saidAt(a) - saidAt(b)).map((e) => ({ source: 'agent', kind: wordsOf(e).kind, fromName: wordsOf(e).fromName || null, text: wordsOf(e).text, ts: saidAt(e), ...(isOwed(e) ? { whole: true } : {}), ...(mayHaveRead(e) ? { held: { ...readMark(e), ...(isOwed(e) ? { partly: true } : {}) } } : {}), _retry: e }));   // an owed report is never cut to a line: its landing moves the markers (D1)
    let pm = null;
    if (typeof renderBatch === 'function') { try { pm = renderBatch(views, { maxEntries: RETRY_FRAME_MAX_ENTRIES, maxBytes: RETRY_FRAME_MAX_BYTES, keep: 'oldest', heading: paced && !bare ? RETRY_FRAME_PACED_HEADING : bare || batch.some(mayHaveRead) ? RETRY_FRAME_HEADING_REPEAT : RETRY_FRAME_HEADING }); } catch (err) { log('[deliver] batch render failed (joining plainly):', err && err.message); pm = null; } }
    if (!pm || !Array.isArray(pm.shown) || !pm.shown.length) {
      const shownV = views.slice(0, RETRY_FRAME_MAX_ENTRIES);
      pm = { text: plainRows(shownV), shown: shownV, rest: views.slice(shownV.length) };
    }
    const shown = pm.shown.map((v) => v._retry), parts = pm.shown.map(({ source, kind, fromName, text, held }) => ({ source, kind, fromName, text, ...(held ? { held } : {}) }));
    const rest = (pm.rest || []).map((v) => v._retry);
    const body = String(pm.text || '');
    // the lead counts every line that says it: a wake the pace held too, whose words are read anew at each try (part of it may be news)
    const sent = shown.filter(mayHaveRead), again = sent.length, every = again === shown.length;
    const repeat = again ? ` — ${every ? 'they were' : `${again} of them ${again === 1 ? 'was' : 'were'}`} sent before and no answer came back, so ${every ? 'they' : again === 1 ? 'that one' : 'those'} may have reached you already${sent.some(isOwed) ? ', in whole or in part' : !every && again === 1 ? ' (if so, it is a repeat)' : ' (if so, they are repeats)'}` : '';
    if (paced) return { text: vibespaceNoticeText(`${shown.length} message(s) VibeSpace held${bare ? '' : ' for the wake pace'}${repeat}:\n\n${body}`), shown, rest, body, parts };
    return { text: vibespaceNoticeText(`${shown.length} notice(s) VibeSpace could not deliver earlier${repeat || (cold ? '' : ' (the agent did not accept them at once)')}:\n\n${body}`), shown, rest, body, parts };
  }
  /** why a frame of several was held, as its card says it: the pace's word for its wakes; with one that was never tried among them, no cause but the wait (and that some may have been read, where one may) */
  function frameWhy(shown) {
    const cold = shown.some(neverTried), kinds = shown.map((e) => (mayHaveRead(e) && (cold || !isOwed(e)) ? 'maybe-unanswered' : isOwed(e) ? 'paced' : 'retrying')); if (shown.some(keptOther)) return stashSummary.heldWhyOf([...kinds, 'paced', 'retrying']);
    return !cold && shown.some(isOwed) ? stashSummary.HELD_WHY.paced : stashSummary.heldWhyOf(cold ? [...kinds, 'paced', 'retrying'] : kinds);
  }
  /** What an owed wake's producer reads before it can say the words: `hooks.ready(cid, entry)` (optional; the groups engine's log, row B-574d) → null where it has them, else a promise
   *  that settles, bounded by the producer. The attempt waits for it, so the words are never a refusal that only a cold memory made. WHERE ONE IS DUE, THE DUE ONES ALONE ARE WAITED FOR: one
   *  that rides along early (`later`) and is not read yet stays for its own time, its read begun. So does one that is set aside, whatever its old instant says: nothing here can use it, and at its lift
   *  its log is there (主开发 r18217). A turn's end that finds none due waits for all the others. → {reads: a promise | null, later} */
  function owedReads(cid) {
    const q = (retry[cid] || []).filter((e) => e && !e.inflight && !e.ho), owed = q.filter(isOwed); if (q.some((e) => e.waitsHeld)) asideHeld(cid);   // (the door first: one that it lifts here is due, its log waited for as any)
    const due = (e) => !aside(e) && Number(e.nextAt) <= clock.now(), some = q.some((e) => !e.waitsReadopt && due(e)), reads = [], later = new Set();
    for (const e of owed) { let r = null; try { const p = owedProducers.get(e.producer); r = p && typeof p.ready === 'function' ? p.ready(cid, e) : null; } catch { } if (r && (aside(e) || (some && !due(e)))) later.add(e); else if (r) reads.push(r); }
    return { reads: reads.length ? Promise.allSettled(reads) : null, later };
  }
  /** ONE attempt for a conversation: every parked entry of it (unclaimed, not in flight) in ONE frame. The pid first
   *  (gone ⇒ not-running at once), the floor, the money (an entry's held authorization still inside its TTL, else ONE
   *  fresh verdict for the frame — a refusal falls the frame's entries as a first attempt's would), then the post. */
  async function attemptRetry(cid, why, later = null) {   // `later`: those whose words are not read yet and whose time has not come (owedReads); null: not asked yet
    if (retryClosed) return;   // shutting down: no new post leaves (the ones in flight are waited for)
    if (!later) { const r = owedReads(cid); if (r.reads) { await r.reads; return attemptRetry(cid, why, r.later); } later = r.later; }
    if (follows.due()) follows.follow({ say: true });   // row B-8893: before anything is posted, or falls, under an id its conversation may have left
    askUrgent(cid); takeAlong(cid);   // row B-8c64
    asideHeld(cid);   // B-f276 1a: THE DOOR, before any road — a held wake is set aside (every road below passes over it)
    askParked(cid);   // B-0ec4 unit 2: the clears a start's own file never heard of
    judgeRetries(cid);   // lane jobs-addressed-push r4: the turn end's and the timer's attempt ask each entry's producer first
    attemptEnded(cid, why);   // piece 7: a wake owed to an ENDED conversation goes to the resume line (or leaves: it runs again); r10846: a turn's end is another hand's
    const tk = takenByList(cid);   // r10072 (1): a previous run's entry whose copy the list holds leaves as taken — before any fall or frame
    for (const e of (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !isEnded(x) && !aside(x) && !unready(x) && keepsFor(cid)(x) && follows.notShown(x))) fellRetry(e, 'not-reachable', 'its conversation may have been resumed under another id since, and what VibeSpace keeps of its earlier ids does not show whose this is');   // row B-8893: its words wait in the list, kept there (a wake owed to an ended one is refused by its start: delivery-wake.js wentOn)
    // a producer that never came up in a whole hour of this process: nothing here can send it — said, like every owed entry's end (D4)
    for (const e of (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !aside(x) && unready(x) && clock.now() - boundStart(x) > RETRY_MAX_MS)) fellRetry(e, 'not-reachable', `nothing on this server can send it (its producer «${e.producer}» never came up)`, { expired: true });
    for (const e of (retry[cid] || []).filter((x) => x && x.maybeDelivered && !x.inflight && !x.ho && !aside(x) && !unready(x))) fellRetry(e, 'not-reachable', 'it was being posted when the previous server stopped — its frame may have landed, so it is not posted again', { maybeDelivered: true });
    // THE BOUND HOLDS AT EVERY ATTEMPT (verify r1 N5, reproduced: an entry two hours old at boot — a downtime — was posted and
    // billed): a parked entry past RETRY_MAX_MS from its first miss is not posted, at a boot, a late timer or a turn end
    // — but a wake WAITING for the re-adoption's settle (waitsReadopt) is outside the bound: it runs once at the settle, however long the store stays held
    repairClock();   // a future stamp never holds the bound off (verify r2)
    // r16886: …but the hour is a RETRY's. A first try the gate held and nobody made (its hold outlasted the hour, then a start), for a conversation this hub
    // sees ENDED, is no late frame: its fall is the first answer, and its owner is owed the wake, as every wake owed to an ended conversation outlives a downtime
    const firsts = () => (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !aside(x) && neverTried(x) && clock.now() - Number(x.firstAt || 0) > RETRY_MAX_MS);   // whether it runs, and where, is looked up for these alone
    // row B-48e8: …and a paired machine's claim alone is no «it runs» here either: it is asked first. While nothing is known (the machines list cannot be read, or it gives no answer), the message is no late one
    const far = firsts().length ? claimAlone(cid) : null;
    if (far && linkOf(far) === 'offline') markUnreachable(far);
    else if (far) {
      const said = hostsHeld() ? undefined : await askThere(cid, far, []);
      if (retryClosed) return;
      if (said === undefined && (hostsHeld() || linkOf(far) === 'online')) { rescheduleMany(firsts(), clock.now() + AWAY_HOLD_MS, 'floor'); return; }
    }
    const untried = firsts();
    if (untried.length && !liveForWake(cid)) { const away = unreachableOf(cid); for (const e of untried) fellRetry(e, 'not-running', away ? 'its machine cannot be reached' : 'the conversation is no longer running', away ? { unreachable: true, hostId: away.hostId, since: away.since } : {}); }
    for (const e of (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !aside(x) && !isOwed(x) && !x.waitsReadopt && clock.now() - Number(x.firstAt || 0) > RETRY_MAX_MS)) fellRetry(e, 'not-reachable', `the retry schedule's ${RETRY_MAX_MS / 60000} min bound passed ${Math.round((clock.now() - Number(e.firstAt || 0)) / 60000)} min after the first miss (${e.attempts.length} attempt${e.attempts.length === 1 ? '' : 's'})`, { expired: true });
    // the second judge: the attempts themselves (a turn end attempts regardless of the backoff; a clock that lies cannot run them for ever)
    for (const e of (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !aside(x) && !isOwed(x) && x.attempts.length >= RETRY_MAX_ATTEMPTS)) fellRetry(e, 'not-reachable', `${boundWords(e, 'the message', e.attempts.length)} (the schedule's ${RETRY_MAX_ATTEMPTS}-attempt bound) over ${Math.round((clock.now() - Number(e.firstAt || 0)) / 60000)} min`, { expired: true });
    foldOwedTwins(cid);
    let all = (retry[cid] || []).filter((e) => e && !isEnded(e) && !e.inflight && !e.ho && !aside(e) && !unready(e) && !later.has(e));
    if (tk === null) {   // the list HELD: a previous run's entry is not posted before the list is read against it (the floor again)
      const wait = all.filter((e) => listUnchecked.has(e) && !isOwed(e));   // a plain entry only (an owed wake's producer reads its own store)
      if (wait.length) { rescheduleMany(wait, clock.now() + RETRY_FLOOR_MS, 'floor'); all = all.filter((e) => !wait.includes(e)); }   // r10118 (1): only what was put back leaves this attempt (an owed wake goes on)
    }
    const kept = all.filter(keptUntil);   // B-0ec4 unit 2: a text no judge can speak for yet, one round
    if (kept.length) { rescheduleMany(kept, Math.min(...kept.map(keptUntil)), 'floor'); all = all.filter((e) => !kept.includes(e)); }
    if (!all.length) return;
    const now = clock.now();
    const peer = peerMsg.findPeer(cid);
    // r16909: one a person handed over in the wait, never answered, whose conversation RUNS and has no inbox here at this instant (its wrapper, its machine, its CLI restarting):
    // not posted again by itself, and never told as «not running»
    const read = peer ? [] : all.filter((e) => onlyHeld(e) && mayHaveRead(e));
    if (read.length && liveForWake(cid)) { for (const e of read) fellRetry(e, 'not-reachable', 'it was handed over and no answer came back; it runs with no inbox on this machine now'); all = all.filter((e) => !read.includes(e)); if (!all.length) return; }
    // an owed wake's target may live on another rung (a codex wrapper, another machine): the ladder itself carries that frame — and that of a first try the gate held (r16886)
    const byLadder = (e) => isOwed(e) || neverTried(e), ladderRoad = !peer && all.some(byLadder) && !!(findRpcPeer(cid) || inboxHostOf(cid));
    if (ladderRoad) { for (const e of all.filter((x) => !byLadder(x))) fellRetry(e, 'not-running', 'the conversation is no longer running (no live inbox on this machine)'); all = all.filter(byLadder); }
    else if (!peer) {
      // ROW B-5418: NOBODY ANSWERS THERE AND IT IS ON HOLD (the machine went down under the hold, before what the pace kept had been asked for): the gate is asked only where somebody answers, so the hold is asked here. What was never tried
      // waits for its end as all the rest does; then «not running» is its first answer. Told as not sent now, nothing would be left to go in when the hold ends
      const hold = holdOwes(cid), kept = hold ? all.filter((e) => keptAlone(e) || neverTried(e)) : []; if (kept.length) { waitLift(kept, hold.why, now, hold.places); all = all.filter((e) => !kept.includes(e)); if (!all.length) return; }
      // a LIVE session with no inbox at this instant (its CLI restarting) keeps an owed wake on the backoff, to the bound; a conversation that is gone, or whose harness takes no message mid-session, cannot be woken: said now
      const live = all.some(byLadder) ? liveWithoutLane(cid) : null;
      const stays = all.some(isOwed) && !live && !!localSessionFor(cid);
      for (const e of all) if (!(stays && isOwed(e))) { if (live && neverTried(e)) fellRetry(e, 'not-reachable', live); else fellRetry(e, 'not-running', (isOwed(e) && live) || 'the conversation is no longer running (no live inbox on this machine)'); }   // a first try into one that RUNS and takes no message now: the stash keeps it, as the ladder's own answer has it — never «not running»
      if (!stays) return;
      owedMiss(all.filter(isOwed), { reason: 'the conversation\'s session has no live inbox', phase: 'no-inbox', why, kind: 'not-running' });
      return;
    }
    const since = now - (lastPostAt.get(cid) || 0);
    if (since < RETRY_FLOOR_MS) { rescheduleMany(all, (lastPostAt.get(cid) || now) + RETRY_FLOOR_MS, 'floor'); return; }
    // THE WAKE OWED: its words are read NOW, from the producer's own store (null ⇒ nothing is owed any more: a turn's report
    // carried it — the retry is cancelled, no post, no charge); the producer's flight mark holds until this attempt settled
    const words = new Map();
    try {
      for (const e of all.filter(isOwed)) {
        let w = null, threw = null;
        try { w = owedProducers.get(e.producer).render(cid, e, { hour: clock.now() >= owedEnd(e) }); } catch (err) { threw = err; log(`[deliver] ${cid}: ${e.id}: the words of an owed wake could not be read (${err && err.message}) — on the backoff, to its bound`); }
        if (threw) { owedMiss([e], { reason: `its words could not be read: ${threw.message || threw}`, phase: 'render', why }); continue; }
        if (!w) retryTake(cid, [e], { via: 'prompt' });
        else if (w.fall) fellRetry(e, 'not-reachable', w.fall, w.fallDetail || {});
        // B-574d (r18100): a wait that names its end is asked again then, and is no try: the steps do not grow over it. AT ITS HOUR A WAKE GOES (the owner's rule; 主开发 r18217): no such wait passes it, and the
        // producer, told that it has come (`hour`), names only what is over in moments, a frame that is going out right now
        else if (w.wait && w.forMs > 0) { const at = clock.now(), hour = owedEnd(e), next = at + Math.max(OWED_MIN_WAIT_MS, w.forMs); rescheduleMany([e], at < hour ? Math.min(next, hour) : next, 'waits'); }
        else if (w.wait) owedMiss([e], { reason: w.wait, phase: 'wait', why });   // B-f276 1a: a producer's HOLD is said by its held() hook alone (the door above), never by a render's answer
        else words.set(e, w);
      }
      all = all.filter((e) => !isOwed(e) || words.has(e));
      if (!all.length) return;
      const wordsOf = (e) => words.get(e) || e;
      // THE PACE RE-JUDGES A FRAME THAT WOULD OPEN A TURN ON THE OWED WAKES ALONE (a transient entry's frame is going anyway: they ride it, free)
      let grant = null;
      if (all.every(isOwed)) {
        const late = all.some(owedOverdue), force = late || all.some((e) => e.packet || calls(e));   // row B-8c64: a packet's turn has come, an urgent one goes at once: no pace is asked, its slot is stamped
        const p = askOwedPace(cid, all, { force });
        if (!p.ok) {
          const at = clock.now();
          const wait = Math.max(OWED_MIN_WAIT_MS, Number(p.retryInMs) || 0);
          // B-f276 1a (the reads' must 2): A REFUSED FORCE IS NO FORCE, SAID ONCE — its first refusal is one attempt row, one write, one
          // event and one line; while the pacer keeps refusing (its own file held), the wake is asked again at the pacer's own time (never
          // past the longest step) in memory only: no row, no write, no event, no line, never clamped to the bound already passed, never a pace refusal
          if (p.forceRefused) {
            const first = all.filter((e) => !e.forceRefusedAt);
            const step = Math.min(wait, RETRY_STEPS_MS[RETRY_STEPS_MS.length - 1]);   // never past the longest step: repairClock pulls a later stamp back (a write and a «the clock went back» line each time)
            for (const e of all) e.nextAt = at + step;
            if (first.length) {
              for (const e of first) {
                e.forceRefusedAt = at;
                e.attempts.push({ at, reason: String(p.reason).slice(0, 200), phase: 'pace', busy: null, late: 0, why });
                if (e.attempts.length > RETRY_MAX_ATTEMPTS) { const i = e.attempts.findIndex((a, n) => n > 0 && a && a.phase === 'pace'); if (i > 0) e.attempts.splice(i, 1); }
              }
              handRetry();
              stashChanged(cid);
              for (const e of first) emitRetry('attempt', e.cid, e, { why: 'paced', nextAt: e.nextAt, attempts: e.attempts.length });
              log(`[deliver] ${cid}: the frame of ${all.map((e) => e.id).join(', ')} (${all.filter(owedOverdue).length} past the hard bound) — the pacer refused the force (${String(p.reason).slice(0, 120)}): no post; asked again in ${Math.ceil(step / 1000)} s, said once`);
            }
            scheduleRetry();
            return;
          }
          let next = at + wait;
          for (const e of all) {
            e.attempts.push({ at, reason: String(p.reason).slice(0, 200), phase: 'pace', busy: null, late: 0, why });
            // the file stays bounded by trimming PACE rows only (acceptance r2, P6): `postAttempts` feeds the backoff and the post limit, so a trimmed post would reset the one and hold off the other
            if (e.attempts.length > RETRY_MAX_ATTEMPTS) { const i = e.attempts.findIndex((a, n) => n > 0 && a && a.phase === 'pace'); if (i > 0) e.attempts.splice(i, 1); }
            if (why === 'timer') e.paceRefusals = (Number(e.paceRefusals) || 0) + 1;   // a turn end's early look is no retry of the schedule
            next = Math.min(next, owedEnd(e));   // the last retry is AT the bound, and there the wake goes
          }
          rescheduleMany(all, next, 'paced');
          return;
        }
        for (const e of all) delete e.forceRefusedAt;   // B-f276 1a: a force granted ends the refusal's «said once»
        if (late) log(`[deliver] ${cid}: ${all.map((e) => e.id).join(', ')} reached the hard bound of a paced wake — it goes now, past the pace (the wake was asked for; only the spend gate may refuse it)`);
        grant = p;
      }
      const giveBack = (o) => { if (grant && grant.refund) { grant.refund(o); grant = null; } };
      const frame = retryFrameOf(all, wordsOf); { const held = frame.shown.map((e) => Number(e.capAt) || 0).filter(Boolean); if (held.length) frame.text += SP.waitedTail(Math.min(...held), clock.now()); }   // row B-8c64
      // WHAT A FRAME DOES NOT CARRY IS FREE FOR THE TURN IT OPENS (acceptance r2, P1, measured: `rest` kept its producer's mark through the post, the woken turn's report found it marked and carried nothing — a second billed wake, 3 posts / 3 authorizations against 2 / 2): only what this frame carries sits out; the rest is released BEFORE the post, and a turn that carries it cancels its retry
      for (const e of frame.rest) { const w = words.get(e); if (w) { words.delete(e); try { if (typeof w.release === 'function') w.release(); } catch { } } }
    const shown = frame.shown;
    const own = (l) => { for (const e of l) if (e.along) delete e.inflight; return l.filter((e) => !e.along); };   // row B-8c64: what only rode along is not refused with it
    const settleOwed = async (lane, waits = null) => { for (const e of shown) { const w = words.get(e); if (w && typeof w.landed === 'function') { try { await w.landed({ lane, ...(waits || {}) }); } catch (err) { log(`[deliver] ${cid}: ${e.id}: the producer could not book a landed wake: ${err && err.message}`); } } } };
    // THE LADDER'S ROAD: its own gate authorizes, its own rung posts + draws the card; a miss is an attempt on the backoff
    if (ladderRoad) {
      const one = shown.length === 1 ? wordsOf(shown[0]) : null;
      const ladderOpts = one ? { starter: starterIn(shown), kind: one.kind, spendReason: reasonOf(shown), fromName: one.fromName || null, cardText: one.cardText || (mayHaveRead(shown[0]) ? one.text : null), ...(one.group ? { group: one.group } : {}), ...(one.channel ? { channel: one.channel } : {}), ...(urgentIn(shown) && one.mark ? { wakeMark: one.mark } : {}) } : { starter: starterIn(shown), kind: 'notification', spendReason: reasonOf(shown), fromName: FROM_NAME, parts: frame.parts, ...(urgentIn(shown) ? { wakeMarks: shown.map((e) => wordsOf(e).mark).filter(Boolean) } : {}), cardText: stashSummary.handoverCardText(shown.length, frame.body, { why: frameWhy(shown) }) };
      const back = await stampedFor(cid, shown, now, 'the ladder\'s post stamp');   // R4: on disk before the post; r9100 (a): not landed ⇒ not posted
      if (back) { giveBack({ attempted: false }); putBack(cid, shown, back, 'the ladder\'s post'); return; }
      let r;
      try { r = await deliverToConversation(cid, frame.text, { ...ladderOpts, packs: true, heldSince: heldFrom(shown), urgentBy: urgentIn(shown), counted: shown.every((e) => e.counted === true) }); }   // counted: an earlier try of these got no verdict and stands in the ledger (`missed` below; countUnanswered's rule)
      catch (err) { r = { ok: false, reason: err.message }; }
      for (const e of shown) delete e.inflight;
      if (r && r.ok) {
        const waits = urgentIn(shown) && r.queued === true ? { queued: true, since: Number.isFinite(r.since) ? r.since : null, queuedId: r.queuedId || null } : null;   // row B-8c64: its program could only put it behind the turn that runs there: written, and not heard
        for (const e of shown) { e.retries = e.attempts.length; removeRetry(e); }
        handRetry();
        log(`[deliver] ${cid}: ${shown.map((e) => e.id).join(', ')} ${waits ? 'put behind its running turn' : 'delivered on retry'} (${why}, via the ladder's ${r.lane || 'lane'}; the wake ${shown.some(keptOther) ? 'that was kept' : 'the pace held'})`);
        const at = clock.now();
        for (const e of shown) emitRetry('delivered', cid, e, { lane: r.lane || null, peerName: r.peerName || null, attempts: e.attempts.length + 1, why, deliveredAt: at, parkedFor: at - e.firstAt, via: 'message', ...(shown.length > 1 ? { frame: shown.length } : {}), ...(waits || {}) });
        await settleOwed(r.lane || null, waits);
        stashChanged(cid);
        scheduleRetry();
        return;
      }
      giveBack({ attempted: true });
      if (sentUnanswered(r)) for (const e of shown) e.counted = true;   // counted by the ladder at the first such try
      for (const e of shown) { const w = words.get(e); if (w) w.missed = r; }   // B-0ec4: whether the words may have left the hub is its producer's to read (release)
      if (r && r.refused === 'spend' && SA.hasLift(r)) { waitLift(own(shown), r.why, clock.now(), r.places || null); return; }   // B-ef83 unit 1: the gate could not judge — kept, asked at its lift
      if (r && r.refused === 'spend') { for (const e of own(shown)) fellRetry(e, 'spend-cap', r.reason || 'spend budget', { why: r.why || undefined, identity: r.identity ? String(r.identity.name || r.identity.key) : undefined, cap: Number.isFinite(Number(r.cap)) && r.cap != null ? Number(r.cap) : undefined, retryAfter: Number(r.retryAfter) > 0 ? Number(r.retryAfter) : undefined, capUnset: r.capUnset === true ? true : undefined }); return; }   // B-0a33 (3)
      if (r && r.notRunning) {
        const here = stillHere(cid, shown), aside = r.inTerminal ? here.filter(isOwed) : [];   // AN OPEN TERMINAL MAY RUN IT, and that was not so at this try's own door (asideHeld): it came while the stamp was written. Set aside as the door does, never felled for it (主开发 r18037)
        for (const e of aside) setAside(e, r.reason, clock.now(), { terminal: true });
        if (aside.length) { handRetry(); log(`[deliver] ${cid}: ${aside.map((e) => e.id).join(', ')} set aside at its post, held — ${r.reason}: no fall, no post, asked again every ${HELD_STEP_MS / 1000} s`); scheduleRetry(); stashChanged(cid); }
        for (const e of here) if (!aside.includes(e)) fellRetry(e, 'not-running', r.reason || 'the conversation is no longer running', neverTried(e) && r.unreachable === true ? { unreachable: true, hostId: r.hostId || null, since: r.since } : {});
        return;
      }
      const attempt = { at: now, reason: (r && r.reason) || 'unknown', phase: (r && r.phase) || null, busy: null, late: 0, why, ...(sentUnanswered(r) ? { unanswered: true } : {}) };   // the other machine's lost answer has no phase of its own
      let step = Infinity;
      const keep = frame.rest.filter((e) => retry[cid] && retry[cid].includes(e));   // a turn the post opened may have carried them already
      for (const e of shown) {
        if (!isOwed(e)) { fellRetry(e, 'not-reachable', attempt.reason, sentUnanswered(r) ? { maybeDelivered: true, unanswered: true } : {}); continue; }   // a first try that missed on this rung has no schedule: its words go to the stash, as at the ladder's own answer
        e.attempts.push({ ...attempt });
        const st = RETRY_STEPS_MS[Math.min(Math.max(0, postAttempts(e) - 1), RETRY_STEPS_MS.length - 1)];
        if (owedSpent(e, st)) { fellRetry(e, 'not-reachable', `${boundWords(e, 'the wake', postAttempts(e))} over ${Math.round((clock.now() - e.firstAt) / 60000)} min`, { expired: true }); continue; }
        step = Math.min(step, owedStep(e, st)); keep.push(e);
      }
      if (!Number.isFinite(step)) step = RETRY_STEPS_MS[0];   // every one of the frame fell: what it left over goes at the first step
      foldOwedTwins(cid);
      if (keep.length) rescheduleMany(keep.filter((e) => retry[cid] && retry[cid].includes(e)), clock.now() + step, why);
      return;
    }
    // ONE authorization for ONE frame: an entry's hold still inside its TTL, else asked ONCE for the frame (a restart
    // dropped the holds, or the TTL passed) — judged against the ceiling as it stands now
    let charged = null;
    const urgentBy = urgentIn(shown);
    if (!urgentBy) for (const e of shown) if (e.charged && e.charged.hold && now - (e.charged.holdAt || 0) <= RESERVE_TTL_MS) {
      if (typeof spendStands === 'function' && !spendStands({ hold: e.charged.hold, session: localSessionFor(cid) })) { releaseHoldOf(e); continue; }   // B-54e3 c3a (M4): another turn went on that account since, or it would bill another one now: that yes is given back and a new one asked
      charged = e.charged; break;
    }
    if (authorizeSpend && !charged) {
      const session = localSessionFor(cid);
      const prev = shown.find((e) => e.charged && e.charged.identity);
      const identity = session ? null : (prev && prev.charged.identity) || { key: '__unattributed__', name: 'unattributed conversation' };
      const spendReason = reasonOf(shown);
      let v = null;
      try { v = authorizeSpend({ reason: spendReason, session, identity, cid, owed: true, packs: true, heldSince: heldFrom(shown) }); }   // `owed`: the park keeps what is refused held (B-b189: the words a person reads say so)
      catch (err) { log('[deliver] spend authorizer threw at a retry (refusing, the stash keeps the message):', err.message); giveBack({ attempted: true }); for (const e of shown) fellRetry(e, 'spend-cap', 'spend authorizer failed: ' + err.message); return; }   // FAIL CLOSED
      if (v && v.ok === false) {
        const cap = v.why === 'hour-cap' ? v.limits?.perIdentityHour : v.why === 'day-cap' ? v.limits?.perIdentityDay : v.why === 'instance-cap' ? v.limits?.perInstanceDay : null;
        giveBack({ attempted: true });
        if (SA.hasLift(v)) { waitLift(own(shown), v.why, clock.now(), v.places || null); return; }   // B-ef83 unit 1: the gate could not judge — kept, asked at its lift
        for (const e of own(shown)) fellRetry(e, 'spend-cap', `spend budget: ${agentSpendWords(v)}`, { why: v.why, identity: v.identity ? String(v.identity.name || v.identity.key) : undefined, cap: Number.isFinite(Number(cap)) ? Number(cap) : undefined, retryAfter: Number(v.retryAfter) > 0 ? Number(v.retryAfter) : undefined, capUnset: v.capUnset === true ? true : undefined });   // B-0a33 (3)
        return;
      }
      charged = { reason: spendReason, identity: (v && v.identity) ? { key: v.identity.key, name: v.identity.name || v.identity.key } : identity, hold: (v && v.hold) || null, holdAt: now, ...(urgentBy ? { by: urgentBy } : {}) };
      shown[0].charged = charged;   // ONE entry carries the frame's fresh verdict (the others keep their own, released on landing)
    }
    const back = await stampedFor(cid, shown, now, 'the post\'s claim stamp');   // the claim door: a process that dies inside the post leaves the stamp, the next boot says so (R4); r9100 (a): a stamp that did not land ⇒ the post does not go (its fresh charge given back)
    // the inbox it has NOW: its CLI may have started again while the stamp was waited for — or it ENDED: no post, and the attempt that follows at once says so by today's own road (no live inbox: its words are kept)
    const picked = !back && modeOnItsWay(localSessionFor(cid)) && !await modeSettles(localSessionFor(cid), modeWaitMs);   // …and a mode that was picked goes before it, as on the ladder's own road (`modeFirst`)
    const to = back || picked ? null : peerMsg.findPeer(cid);
    // …and WHO PAYS NOW (B-54e3 c3a, M2): the pool may have moved it in that wait — not the account that was judged: not posted, and asked anew at once
    const moved = !!to && !!(charged && charged.hold) && typeof spendStands === 'function' && !spendStands({ hold: charged.hold, session: localSessionFor(cid), fresh: true });
    if (!to || moved) {
      if (charged && charged.holdAt === now && shown[0].charged === charged) { releaseHoldOf(shown[0]); shown[0].charged = null; }   // only THIS attempt's fresh verdict
      giveBack({ attempted: false });
      for (const e of shown) delete e.inflight;
      putBack(cid, shown, back || (picked ? { at: clock.now() + 5000, why: 'mode' } : { at: clock.now(), why: moved ? 'account' : 'no-inbox' }), 'the post');
      return;
    }
    const busy = busyOf(cid);
    const undo = armTurnFor(cid), one = shown.length === 1 ? wordsOf(shown[0]) : { kind: 'notification', fromName: FROM_NAME }, notPosted = noteInboxPost(cid, { text: frame.text, kind: one.kind, fromName: one.fromName || null }), notSent = TURNS.sent(localSessionFor(cid), { by: starterIn(shown) || starterOf({}, reasonOf(shown)), w: reasonOf(shown), text: frame.text, name: one.fromName || null, joins: true });
    let r;
    try { r = await peerMsg.postToPeer(to, frame.text); } catch (err) { r = { ok: false, reason: err.message, transient: false }; }
    for (const e of shown) delete e.inflight;
    if (!(r && r.ok)) { notPosted(); notSent(); }
    if (r && r.ok) {
      lastPostAt.set(cid, clock.now());
      machineTurnFor(cid);
      if (charged && noteSpend) { try { noteSpend({ reason: charged.reason, session: localSessionFor(cid), identity: charged.identity, hold: charged.hold, ...(charged.by ? { by: charged.by } : {}) }); } catch (err) { log('[deliver] spend accounting failed:', err.message); } }
      for (const e of shown) { if (e.charged && e.charged !== charged) releaseHoldOf(e); e.charged = null; e.retries = e.attempts.length; removeRetry(e); }
      handRetry();
      // THE CARD DRAWS THE WORDS AS THEY STAND, `recorded` IS THE FRAME AS WRITTEN (verify r2, reproduced: a clear that landed
      // while the post was on the wire left the single card's `recorded` = the cleared sentence — the rebuild then rendered
      // the transcript's record AND replayed the card, two cards — and the batch card's body, rendered before the post,
      // still showed the cleared words). A cleared entry's card says the sentence; the frame's own text is what dedups
      const clearedMid = shown.filter((e) => e.clearedInFlight);
      if (shown.length === 1) { const one = wordsOf(shown[0]); try { emitPeerCard?.(cid, { fromName: one.fromName || null, text: one.cardText || one.text, recorded: frame.text, kind: one.kind, ...(one.group ? { group: one.group } : {}) }); } catch (err) { log('[deliver] card emit failed:', err.message); } }
      else {
        let body = frame.body;
        if (clearedMid.length) { try { body = retryFrameOf(shown, wordsOf).body; } catch { body = null; } }   // the same set, re-rendered from the words as they stand now
        const heldWhy = frameWhy(shown);
        try { emitPeerCard?.(cid, { fromName: FROM_NAME, text: stashSummary.handoverCardText(shown.length, body, { why: heldWhy }), recorded: frame.text, kind: 'notification' }); } catch (err) { log('[deliver] card emit failed:', err.message); }
      }
      if (clearedMid.length) log(`[deliver] ${cid}: ${clearedMid.map((e) => e.id).join(', ')} landed after a clear reached ${clearedMid.length === 1 ? 'it' : 'them'} mid-flight — the frame carried the words before the clear; the card draws the cleared sentence`);
      const ids = shown.map((e) => e.id).join(', ');
      log(`[deliver] ${cid}: ${ids} delivered on retry (${why}, ${shown.length === 1 ? `attempt ${shown[0].attempts.length + 1}` : `${shown.length} notices in ONE frame`}, phase ${r.phase || '?'}, ${Number(r.elapsedMs) || 0} ms, target mid-turn: ${busy === null ? 'unknown' : busy ? 'yes' : 'no'}${frame.rest.length ? `; ${frame.rest.length} more stay parked for the next frame` : ''})`);
      const at = clock.now();
      for (const e of shown) emitRetry('delivered', cid, e, { lane: 'message', peerName: peer.name || null, attempts: e.attempts.length + 1, why, deliveredAt: at, parkedFor: at - e.firstAt, via: 'message', ...(shown.length > 1 ? { frame: shown.length } : {}) });
      await settleOwed('message');
      stashChanged(cid);
      scheduleRetry();
      return;
    }
    undo();
    giveBack({ attempted: true });   // the wake did not go out: the pair's floor goes back, the attempt stays in the sender's minute (the pace's own rule)
    for (const e of shown) { const w = words.get(e); if (w) w.missed = r; }   // B-0ec4: as on the ladder's road
    for (const e of shown) delete e.clearedInFlight;   // the frame did not land: the words before the clear reached nobody — the retry carries the sentence
    const attempt = { at: now, reason: (r && r.reason) || 'unknown', phase: (r && r.phase) || null, busy, late: Number(r && r.late) || 0, why }, firsts = new Set(r && r.transient ? [] : shown.filter(firstTry));   // `firsts`: as the ladder's own first answer has it — «not running» only where the inbox itself was gone
    for (const e of shown) e.attempts.push({ ...attempt });
    if (sentUnanswered(attempt)) countUnanswered(cid, shown, charged);
    log(`[deliver] ${cid}: ${shown.map((e) => e.id).join(', ')} retry (${why}${shown.length > 1 ? `, ${shown.length} in one frame` : ''}) failed: ${attempt.reason} (phase ${attempt.phase || '?'}, ${Number(r && r.elapsedMs) || 0} ms${attempt.late ? `, our loop was ${attempt.late} ms late` : ''}, target mid-turn: ${busy === null ? 'unknown' : busy ? 'yes' : 'no'})`);
    // an owed wake keeps its schedule while its session lives (a CLI restarting); a transient entry falls as it always did
    const gone = !(r && r.transient) || !peerMsg.findPeer(cid);
    const stays = gone && !!localSessionFor(cid) && !liveWithoutLane(cid);
    const left = gone ? stillHere(cid, shown) : shown;   // row B-8893
    if (gone) { for (const e of left) if (!(stays && isOwed(e))) fellRetry(e, 'not-running', attempt.reason, { first: firsts.has(e) }); if (!stays || !left.some(isOwed)) return; }
    // the bound is on the SCHEDULE: an entry whose next attempt would fall past RETRY_MAX_MS from its first miss is not
    // retried; the frame's survivors share ONE next instant (the most eager step among them — a failed frame costs nothing)
    let step = Infinity;
    const keep = frame.rest.filter((e) => retry[cid] && retry[cid].includes(e));   // the entries beyond the frame's bound wait with the frame: a failed frame moves EVERY entry, or the timer re-arms at 0 ms for ever (verify r1: reproduced as a hot loop); one a turn carried meanwhile is gone
    for (const e of left) {
      if (gone && !isOwed(e)) continue;   // fell above
      const st0 = RETRY_STEPS_MS[Math.min(Math.max(0, postAttempts(e) - 1), RETRY_STEPS_MS.length - 1)];   // a pace refusal is no post: the backoff counts posts (a transient entry's attempts are all posts)
      const st = isOwed(e) ? owedStep(e, st0) : st0;   // an owed wake's last attempt is AT its bound
      if (isOwed(e) ? owedSpent(e, st0) : clock.now() + st - e.firstAt > RETRY_MAX_MS || e.attempts.length >= RETRY_MAX_ATTEMPTS) { fellRetry(e, 'not-reachable', `${boundWords(e, 'the message', e.attempts.length)} over ${Math.round((clock.now() - e.firstAt) / 60000)} min${e.attempts.length >= RETRY_MAX_ATTEMPTS ? ` (the schedule's ${RETRY_MAX_ATTEMPTS}-attempt bound)` : ''}`, { expired: true }); continue; }
      step = Math.min(step, st); keep.push(e);
    }
    if (!Number.isFinite(step)) step = RETRY_STEPS_MS[0];   // as on the ladder's road
    foldOwedTwins(cid);
    if (keep.length) rescheduleMany(keep.filter((e) => retry[cid] && retry[cid].includes(e)), clock.now() + step, why);
    } finally { for (const w of words.values()) { try { if (typeof w.release === 'function') w.release(w.missed || null); } catch { } } }
  }
  /** the survivors of one frame share one next instant: one write, one timer, one fact change, an `attempt` each */
  // 主开发 r9100 (a) THE MONEY POINT: A POST WHOSE STAMP DID NOT LAND IS NOT POSTED. The boot never posts again what may have gone (an
  // entry stamped `inflight`); a post whose stamp is only OWED (the write failed, or the storage held it past the answer lane's bound) and
  // a hard kill inside it would be posted again at the next start — a second billed turn. So the frame is put back for a short step,
  // never posted, no attempt counted, the fresh charge and the pace's grant given back; said once a spell with the park's own words.
  // A HELD park (its file unreadable: B-f276) keeps its own law — nothing is written over it BY DESIGN, so its stamp is never tried;
  // what a restart re-delivers then is the hold's own legs' (the older file's wake finds the claim empty) — the money point is a write
  // that was TRIED and did not land (failed, or held past the answer lane's bound)
  // 主开发 r9153 — A STALL MUST NOT MULTIPLY THE WAITS (each stamp's was a synchronous flush then; off the loop since B-574d r15177, where a sweep
  // of many conversations would still wait one bound after the other). So the wait is paid ONCE A
  // SPELL: after a stamp did not land, while the park's write is still pending at the writer or failing, a post of ANY conversation is put back
  // at once with NO wait; the LANDING (the writer's own word that the park is on disk again) ends the spell and starts every
  // put-back frame; the step is only the fallback and grows within a spell (5 s doubled to 60 s, a conversation's own tries); said ONCE a
  // spell — its opening, and its end with the count
  const STAMP_STEP_MS = 5000, STAMP_STEP_MAX_MS = 60000;
  let stampSpell = null;   // { at, n, entries } while a stamp did not land
  const stampTries = new Map();   // cid → put-backs in this spell
  const stampSpellOpen = () => (!!stampSpell && (!!parkFailing || !!SW().pending(retryFile))) || slowLeft(retryFile) > 0;   // B-574d: …or two stamps in a row missed their bound inside the floor
  // B-574d (主开发 r15177) — THE LOOP TURNS WHILE A STAMP IS WAITED FOR, so what the post was made from may have changed when it lands. Its entries
  // stand `inflight` meanwhile: no prompt, no hand-over and no other attempt takes them. → null: on disk and nothing changed, the post goes;
  // else why it is put back (`at`: when it is tried again) — LATE: the stamp did not land (r9100); the park SHUT: no post leaves after the stop
  // began; a CLEAR reached an entry: the frame was rendered before it, so it is rendered anew (never the cleared words); another road POSTED
  // to this conversation: the floor again, never two posts inside it; its id CHANGED: it is judged anew, and goes on with it
  const stamping = new Map();   // entry → a clear reached it while its stamp was waited for
  async function stampedFor(cid, entries, at, what) {
    for (const e of entries) { e.inflight = at; stamping.set(e, false); }
    const landed = !stampSpellOpen() && await stampLanded(what);
    const cleared = entries.filter((e) => stamping.get(e)).length;
    for (const e of entries) stamping.delete(e);
    const floor = lastPostAt.has(cid) ? lastPostAt.get(cid) + RETRY_FLOOR_MS : 0;
    const back = retryClosed ? { at: clock.now(), why: 'the hub stops' } : !landed ? { late: true } : cleared ? { at: clock.now(), why: 'cleared' } : floor > clock.now() ? { at: floor, why: 'floor' } : null;
    const left = !back && entries.some(keepsFor(cid));   // row B-8893: …or its conversation has another id by now, and somebody may have opened this one again
    if (back || left) for (const e of entries) delete e.inflight;
    return back || (left ? { at: clock.now(), why: 'renamed' } : null);
  }
  const putBackNow = new Set();   // cid → its frame is tried again in this same sweep (runDueRetries), never left to the belt's thirty seconds
  function putBack(cid, entries, back, what) {
    if (back.late) return stampNotLanded(cid, entries, what);
    if (back.at <= clock.now()) putBackNow.add(cid);
    rescheduleMany(entries, back.at, back.why);
  }
  function stampNotLanded(cid, entries, what) {
    if (!stampSpell) {
      stampSpell = { at: clock.now(), n: 0, entries: new Set() };
      log(`[deliver] ${cid}: ${what} of ${entries.map((e) => e.id).join(', ')} is NOT posted — its stamp did not land on disk (${parkFailing ? 'the park\'s writes fail' : 'still in flight at the bound'}): a post without it could go again after a hard kill (a second billed turn). Until the park is on disk again every post is put back with no wait (paid once a spell), its step growing from ${STAMP_STEP_MS / 1000} s to ${STAMP_STEP_MAX_MS / 1000} s`);
    }
    const tries = (stampTries.get(cid) || 0) + 1; stampTries.set(cid, tries);
    const step = Math.min(STAMP_STEP_MAX_MS, STAMP_STEP_MS * 2 ** (tries - 1));
    stampSpell.n += entries.length; for (const e of entries) stampSpell.entries.add(e);
    rescheduleMany(entries, clock.now() + step, 'stamp-not-landed');
  }
  /** the park is on disk again (the writer's landing): the spell ends — said with its count — and every frame it put back goes now */
  function endStampSpell() {
    if (!stampSpell) return;
    const sp = stampSpell; stampSpell = null; stampTries.clear();
    const back = [...sp.entries].filter((e) => inPark(e) && !e.inflight);
    const rest = slowLeft(retryFile);   // B-574d: a disk that lands each write too late: the floor's end, never the next landing
    for (const e of back) e.nextAt = clock.now() + rest;
    log(`[deliver] the retry park is on disk again: ${sp.n} post${sp.n === 1 ? ' was' : 's were'} put back in this spell (${Math.round((clock.now() - sp.at) / 1000)} s) — ${!back.length ? 'none waits' : rest ? `they go in ${Math.ceil(rest / 1000)} s (this storage lands the park later than a post waits for it, twice in a row)` : 'they go now'}`);
    if (back.length) { handRetry(); scheduleRetry(); }
  }
  function rescheduleMany(entries, at, why) {
    for (const e of entries) { e.nextAt = at; stoodFor(e, why === 'waits'); }
    handRetry();
    scheduleRetry();
    if (entries.length) stashChanged(entries[0].cid);
    for (const e of entries) emitRetry('attempt', e.cid, e, { why, nextAt: at, attempts: e.attempts.length });
  }
  // SHUTDOWN (verify r1 N2): the door shuts, then the posts in flight are waited for (bounded) — the hand-over's shape
  // ONE ATTEMPT IN FLIGHT PER CONVERSATION (verify r3, reproduced): the floor is read off the last LANDED post, so a
  // turn end arriving while a frame was still on the wire posted a second frame 5 ms behind it — two billed wakes
  // inside the 30 s the floor exists to keep apart. A second attempt for the same conversation waits for the one in
  // flight, then re-asks the floor (the landed frame re-stamped it: the newcomer rides 30 s later, in its own frame)
  const attempting = new Map();   // cid → the attempt promise in flight
  async function runAttempt(cid, why) {
    while (attempting.has(cid)) { try { await attempting.get(cid); } catch { } }
    const began = follows.stamp(cid, clock.now()), p = attemptRetry(cid, why);
    attempting.set(cid, p);
    retryInFlight.add(p);
    try { await p; } finally { leftAlong(cid); retryInFlight.delete(p); if (attempting.get(cid) === p) attempting.delete(cid); if (retryClosed) releaseParkedHolds(); else { postOver(cid, began); if (retry[cid]) follows.followSoon(); } }
  }
  /** B-574d: AT THE STOP (closeRetries) and at an error the hub still sees (server.js), what waits in the park has not run: its place in the
   *  ceiling goes back before the spend ledger's own stop, or the next start counts it as left open and counts it again when it runs. A post
   *  in flight keeps its own (it may run) until it comes back */
  function releaseParkedHolds() { for (const q of Object.values(retry)) for (const e of Array.isArray(q) ? q : []) if (e && !e.inflight) releaseHoldOf(e); }
  function closeRetries() {
    retryClosed = true;
    try { offGateFree(); offLedgerStuck(); offCapKeeper(); } catch { }   // B-ef83 unit 1's cure (r4410 (g)): a closed park hears no lift
    releaseParkedHolds();
    // line 494's follow (r2695 (2)): A STOP WHILE HELD — what was parked in memory is not written (the file is kept as it is): said, with its count
    if (retryHeld) { const n = Object.values(retry).reduce((a, q) => a + (Array.isArray(q) ? q.length : 0), 0); if (n) log(`[deliver] the retry park stops HELD (data/msg-retry.json could not be read): ${n} deliver${n === 1 ? 'y' : 'ies'} parked during the hold lived in memory only and ${n === 1 ? 'is' : 'are'} not written — the file is kept as it is`); }
    // U4: THE STOP's WRITE IS ONE WRITE (r5235 should) — what the store writer still owes of the park, flushed on its answer lane now; a
    // last write that does not land is said by name (r5164 (2)): what memory alone held is lost with this stop
    if (!retryHeld && SW().pending(retryFile) && !writeRetryNow('msg-retry.json: the stop', { budgetMs: null })) { const n = parkedCount(retry); log(`[deliver] the retry park stops NOT on disk: its last write did not land — ${n} parked entr${n === 1 ? 'y' : 'ies'} held in memory only ${n === 1 ? 'is' : 'are'} lost with this stop`); }
    if (parkTimer) { clock.clearTimeout(parkTimer); parkTimer = null; }
  }
  function retryInFlightCount() { return retryInFlight.size; }
  /** resolves the number settled (negative: the deadline passed with that many still in flight — stamped on disk, the boot hands them to the stash) */
  function settleRetries(maxMs = 5000) {
    const ps = [...retryInFlight];
    if (!ps.length) return Promise.resolve(0);
    const t0 = Date.now();   // B-574d U4: «settled» = the posts' ends ON DISK too — their removal is handed now, so the park's landing is waited for within the same bound (a graceful stop never leaves an in-flight stamp)
    return Promise.race([Promise.allSettled(ps).then(() => whenRetryOnDisk({ timeoutMs: Math.max(0, maxMs - (Date.now() - t0)) }).then((landed) => { if (!landed) log(`[deliver] the posts in flight settled (${ps.length}) but the retry park's last write did NOT land within the bound (${parkFailing ? 'its writes fail' : 'still in flight'}) — what it holds lands by itself, or is lost with a hard stop`); return ps.length; }, () => ps.length)), new Promise((res) => { const t = setTimeout(() => res(-ps.length), maxMs); if (t.unref) t.unref(); })]);
  }
  /** A TURN ENDED on a live local session (server.js wraps the pool engine's noteTurnEnd): every parked delivery of
   *  that conversation is attempted now, then the registered turn-end listeners (the stash hand-over's auto arm). */
  async function noteTurnEnd(session, rec = null) {   // `rec`: the record that ended it (row B-5418: how it ended is read there)
    let cid = null;
    rereadRetry();   // B-f276's remainder: a HELD park's file read again at the park's own road (no-op when it reads)
    try { cid = session ? addressableId(session) : null; } catch { cid = null; }
    if (!cid) return;
    const facts = endFacts(session);   // row B-5418: read now. By the time a listener is asked the next turn may have begun
    // the listeners FIRST (R3: an armed hand-over carries the parked entries too — ONE frame, ONE authorization; it
    // claims and takes them), then whatever is still parked is posted by itself
    for (const fn of turnEndListeners) { try { await fn(cid, session, rec, facts); } catch (e) { log('[deliver] a turn-end listener threw:', e && e.message); } }
    await runAttempt(cid, 'turn-end');   // ONE frame for everything still parked
    scheduleRetry();
  }
  /** ROW B-5418: A TURN THAT ITS PROGRAM FAILED (a Codex turn: no other end record follows it) is told to whoever keeps what a turn owes, and to nobody else: the pool has its own reading of that record, and the park and the hand-over their own steps.
   *  `rec`: that record, which its reader has judged: no try of its own follows · `late`: it came out of a backlog */
  function noteTurnFailed(session, rec = null, { late = false } = {}) {
    let cid = null; try { cid = session ? addressableId(session) : null; } catch { cid = null; }
    if (!cid) return;
    const facts = { ...endFacts(session), ...(late ? { late } : {}) };
    for (const fn of turnFailedListeners) { try { fn(cid, session, rec, facts); } catch (e) { log('[deliver] a listener for a failed turn threw:', (e && (e.code || e.name)) || 'an error'); } }
  }
  /** the hand-over / a drain took these parked entries (`retryEntries` views or their originals): their holds go
   *  back, they leave the park, the producer hears `delivered` with `via` */
  function retryTake(cid, entries, { via = 'hand-over', lane = null, behind = null } = {}) {   // `behind`: { queued, queuedId }: its program put that frame behind the turn that runs there: an urgent one is not heard yet
    const mine = [];
    for (const x of (entries instanceof Set ? [...entries] : Array.isArray(entries) ? entries : [])) { const e = x && x._retry ? x._retry : x; if (inPark(e) && !e.inflight) mine.push(e); }   // never one in flight (verify r1). (row B-8893: by the id it stands under now, here and in the two doors below: it may have gone on since it was read)
    if (!mine.length) return [];
    for (const e of mine) { releaseHoldOf(e); delete e.ho; removeRetry(e); }
    handRetry();
    for (const e of mine) emitRetry('delivered', e.cid, e, { lane, attempts: e.attempts.length, via, deliveredAt: clock.now(), parkedFor: clock.now() - e.firstAt, ...(behind && calls(e) ? behind : {}) });
    for (const e of mine) if (isOwed(e)) { const h = owedProducers.get(e.producer); try { if (h && typeof h.cancelled === 'function') h.cancelled(e.cid, e); } catch (err) { log('[deliver] an owed wake\'s producer threw at its cancel:', err && err.message); } }
    for (const id of new Set([cid, ...mine.map((e) => e.cid)])) stashChanged(id);
    scheduleRetry();
    return mine;
  }
  /** a hand-over CLAIMS parked entries like stash entries (the `ho` stamp on disk): the park skips them until released */
  // B-574d SET TWO (主开发 r15056, point 5): `handed` = the caller waits OFF the loop for this claim (a hand-over, before its post) — the write is
  // handed, never flushed, and the release carries `onDisk({timeoutMs})`: is THIS claim on disk? Its own landing, not the park's newest state (a
  // later change still on its way takes nothing back). The park HELD unread: true — its entries live in memory only, no later start can post
  // one from the file. Without it (a typing turn's claim: its answer cannot wait) the short bounded flush, as every door that answers at once
  function claimRetry(cid, entries, id = null, { handed = false } = {}) {
    const tag = id ? String(id) : 'ho';
    const mine = [];
    for (const x of (Array.isArray(entries) ? entries : [])) { const e = x && x._retry ? x._retry : x; if (inPark(e) && !e.inflight) { e.ho = tag; mine.push(e); } }   // never one in flight (verify r1)
    let released = false, landing = null;
    if (mine.length && !handed) writeRetryNow('msg-retry.json: a typing turn\'s claim');   // B-574d U4: a claim is a stamp before the act it speaks for (as R4's three); its release is handed
    else if (mine.length) landing = handedLanding('a hand-over\'s claim of parked entries');
    const release = () => { if (released) return; released = true; let n = 0; for (const e of mine) if (e.ho === tag) { delete e.ho; n++; } if (n) { handRetry(); scheduleRetry(); follows.followSoon(); } };
    release.onDisk = (o) => (landing ? landing(o) : Promise.resolve(true));
    release.failing = () => !!parkFailing;   // a claim not on disk is said as failed or as late, whichever it is
    return release;
  }
  scheduleRetry();
  // THE ARMED HAND-OVER (R3): a prompt's injection could not carry the waiting notices under the inline cap (the
  // 10 KiB hook payload holds the tools / rules first) — for a LIVE local conversation the drain arms a hand-over
  // that the turn end runs through the ladder (src/server/stash-handover.js, spendReason 'stash-retry'), instead of
  // "wait for the next prompt", which for a conversation nobody types into is never. In memory: a restart loses an
  // arm, and the next prompt's drain re-arms it.
  const armedHandover = new Map();   // cid → {at, why}
  function armStashHandover(cid, why = 'inline-cap') {
    if (!cid || !turnEndListeners.size) return false;
    let peer = null;
    try { peer = peerMsg.findPeer(cid); } catch { peer = null; }
    if (!peer) return false;
    armedHandover.set(cid, { at: follows.stamp(cid, clock.now()), why });
    stashChanged(cid);
    return true;
  }
  function handoverArmed(cid) { return armedHandover.has(cid); }
  function takeArmedHandover(cid) { const a = armedHandover.get(cid) || null; if (a) { armedHandover.delete(cid); stashChanged(cid); } return a; }
  /** ms since the last SUCCESSFUL post to this conversation on any live rung (Infinity: none this process). 0 while a parked post waits for its stamp
   *  (B-574d r15177): it goes at the landing, and a hand-over's claim lands with it — two billed turns in one instant otherwise */
  function sincePost(cid) { for (const e of stamping.keys()) if (e.cid === cid) return 0; const at = lastPostAt.get(cid); return at ? clock.now() - at : Infinity; }

  // THE REGISTRY'S VERDICT (lane peer-registry-identity): rung 1 asks for the record that passes the process-identity
  // check (src/peer-messaging.js lookupPeer) AND for why none did, so the journal can tell "stale registrations only" (a
  // pid reused after a reboot, a socket gone) from "not running". A stub with findPeer alone answers the plain lookup.
  function lookPeer(cid) {
    if (typeof peerMsg.lookupPeer === 'function') return peerMsg.lookupPeer(cid);
    return { peer: peerMsg.findPeer(cid), candidates: 0, stale: 0, why: '' };
  }
  const staleOnly = (look) => `stale registration(s) only — pid reused / socket absent (${look.why})`;

  // rung 1.5 helper: a LIVE local chat session whose backend declares the
  // 'rpc-queue' peer-delivery lane AND whose wrapper adverts caps.peerMessage
  // in its own sidecar (capability law: gate on what the process wrote, never
  // on version guesses; negative verdicts are never cached — this is a fresh
  // stateless read per attempt).
  // B-60a0 U3: ONE finder for the wrapper a frame is written into — the exclusions are every rung's and every verdict's (r13239 (2)),
  // the lane and the process's own word the only difference: findRpcPeer (the rpc-queue lane, a wrapper that takes a peer frame) and
  // findChatJumper (Claude's cli-inbox lane — its CLI inbox carries every other message — a chat wrapper that adverts a jump level).
  function findWrapperPeer(cid, lane, takes, { far = false } = {}) {   // `far` (r18712): the wrapper of a chat whose agent runs on another machine too: it runs here, and says itself what it serves there
    if (!activeSessions) return null;
    try {
      for (const [wid, s] of activeSessions) {
        if (addressableId(s) !== cid) continue;   // verify r6: a pending fork (its parent's id) is never the wrapper this frame is written into
        if (s.mode !== 'chat' || !s.pty || (s.host && !far)) continue;   // B-60a0 U3 fence 7: a TERMINAL conversation has no chat wrapper — no level
        if (s._moveHold) continue;   // r11718 U2 (L1): a conversation being MOVED takes no frame — held (liveStateOf: cause 'moving')
        if (capsOf(s.backend).peerDelivery !== lane) continue;
        if (isStarting(s)) continue;   // row B-fea9: its wrapper stands and does not read yet: as one that has not written what it serves — whoever waits for it asks again, and nothing is written, so nothing cut counts as delivered
        const wc = wrapperCaps(path.join(dataDir, 'session-buffers'), wid, s.socketPath);
        if (!takes(wc, s)) continue;
        return { wid, s, wc };
      }
    } catch { }
    return null;
  }
  // row B-60a0 (r19526): …AND ONE WHOSE PROGRAM RUNS ON ANOTHER MACHINE (Codex by ssh), where its wrapper says that it takes a message over a link (`peerThere`): that wrapper runs here. Until then every message to it
  // was asked of that machine's own inboxes, which are Claude's alone: it reached nobody, and its sender read that the conversation does not run
  function findRpcPeer(cid) { return findWrapperPeer(cid, 'rpc-queue', (wc, s) => !!wc.peerMessage && (!s.host || !!wc.peerThere), { far: true }); }
  function findChatJumper(cid) { return findWrapperPeer(cid, 'cli-inbox', (wc) => Array.isArray(wc.jumpLevels) && wc.jumpLevels.length > 0, { far: true }); }

  // THE MISS SAYS WHICH (lane agy-peer-wake, 2026-10-24 — the owner's wake of a LIVE Antigravity conversation answered
  // «no live inbox … on any reachable machine», read everywhere as "not running"): a conversation that IS running here
  // with no live lane is said as running — its harness takes no message mid-session (a stash-only row), or its RUNNING
  // process predates the lane (a wrapper whose own sidecar adverts no peerMessage — an agy wrapper started before the
  // lane existed): only that one is cured by a restart. Off the caps row + the process's own advert, never a backend id;
  // a cli-inbox harness keeps the old words (no registration = its CLI is not there). null = say nothing new.
  // lane paced-wake-retry: the state and its cause, THE ONE READER (acceptance r6, P23): the gate and the fall both ask this
  function liveWithoutLane(cid) { const st = liveStateOf(cid); return st ? st.why : null; }
  function liveStateOf(cid) {
    const s = localSessionFor(cid);   // THE addressing predicate (verify r6) — this only asks how that session is reachable
    if (!s || (s.host && capsOf(s.backend).peerDelivery !== 'rpc-queue')) return null;   // (one there whose harness takes a message by its CLI's own inbox: that machine answers for it)
    // r11718 U2 (L1): A CONVERSATION BEING MOVED to another account (its row written, its end under way) is RUNNING for this ladder and no
    // lane reaches it now: the message is HELD (the stash keeps it; the wake waits for the block to lift) and reaches it once it runs there
    if (s._moveHold) return { cause: 'moving', why: 'this conversation is being moved to another account — the message is kept and reaches it once it runs there' };
    try {
      const lane = capsOf(s.backend).peerDelivery;
      if (lane === 'stash-only' || s.form === 'interactive') return { cause: 'no-mid-session', why: "this conversation is running, but its agent takes no message mid-session" };
      if (lane !== 'rpc-queue' || !s.pty) return null;
      if (s.mode !== 'chat') return { cause: 'terminal', why: "this conversation is running in a terminal, where its agent takes no message mid-session" };
      let wid = null;
      for (const [w, x] of activeSessions) if (x === s) { wid = w; break; }
      const wc = wid ? wrapperCaps(path.join(dataDir, 'session-buffers'), wid, s.socketPath) : null;
      if (wc && wc.reason !== 'no-sidecar' && !wc.peerMessage) return { cause: 'predates', why: "this conversation is running, but its agent's process predates live messages — restart the session to receive them at once" };
      if (wc && s.host && wc.peerMessage && !wc.peerThere) return { cause: 'predates', why: "this conversation is running on another machine, and the VibeSpace process that runs it here takes none for it (a Codex conversation takes them once its session was restarted)" };
    } catch { }
    return null;
  }

  // B-95fc U1 — A REMOTE CONVERSATION THAT ENDED, as its machine said (peer-state live:false): the park's «live» reads it, never
  // ownerHostOf's optimistic «reachable» alone. In memory, cid → {at, hostId}; an answer is good for REMOTE_ENDED_MS, a post that lands
  // there clears it. An OLDER agent (no peer-state in its hello) is never asked: its conversation keeps today's road (stashed, no wake)
  // and the person reads why (the ended answer «agent_older» — the row's «not resumed: its device agent is older: update it»)
  const REMOTE_ENDED_MS = 10 * 60e3;
  const remoteEnded = new Map();
  const isRemoteEnded = (cid) => { const e = remoteEnded.get(cid); if (!e) return false; if (clock.now() - e.at < REMOTE_ENDED_MS) return true; remoteEnded.delete(cid); return false; };
  // B-2566's remainder (主开发 r1147 / r1149) — A PAIRED MACHINE THAT CANNOT BE REACHED is not «live» either: the remote rung's
  // bounded connect got no handle (nothing was posted) AND the machines list's own classifier (hosts.linkState — never a probe)
  // calls it 'offline'. Fresh for the bound an ended reply has; a post that lands, or a link that comes back, clears it. A machine
  // the list knows nothing of ('unknown': an ssh host with no facts) is never marked — no evidence is not evidence. hid → {at: the
  // newest evidence, since: when it fell silent (the dial facts' lastDisconnectAt when the list kept one, else the first miss)}
  const unreachable = new Map();
  // a HELD machines list cannot say (its linkState answers 'offline' for the pool's dark-source defense): unknown here — a held list
  // marks nothing and keeps a mark only for its bound (the hold's own rule: a remote owner is «unknown», never ended)
  const linkOf = (hid) => { if (hostsHeld()) return 'unknown'; try { const h = getHosts?.(); return h && typeof h.linkState === 'function' ? h.linkState(hid) : 'unknown'; } catch { return 'unknown'; } };
  const silentSinceOf = (hid) => { const h = pairingOf(hid).host; const d = h && h.dial; const off = Number(d && d.lastDisconnectAt) || 0; return off > (Number(d && d.lastConnectAt) || 0) ? off : 0; };
  function markUnreachable(hid) {
    if (!hid || linkOf(hid) !== 'offline') return null;
    const now = clock.now(), was = unreachable.get(hid), off = silentSinceOf(hid);
    const e = { at: now, since: was ? Math.min(was.since, off || was.since) : (off || now) };   // r1397 (5): a flap never moves the outage's start
    unreachable.delete(hid); unreachable.set(hid, e);
    if (unreachable.size > 200) unreachable.delete(unreachable.keys().next().value);
    return e;
  }
  // the bound an ended reply has holds while the list can no longer say; while it still calls the machine offline the mark stands —
  // an owed wake held overnight is kept until the machine replies (never ended «running» ten minutes after the last miss)
  function hostUnreachable(hid) {
    const e = hid ? unreachable.get(hid) : null;
    if (!e) return null;
    const link = linkOf(hid);
    if (link === 'online') { unreachable.delete(hid); return null; }   // the link came back
    if (clock.now() - e.at < REMOTE_ENDED_MS || link === 'offline') return e;
    unreachable.delete(hid); return null;
  }
  /** the park's wakes owed while their machine could not be reached (their own durable `away`) */
  const awayHeldOf = (cid) => (retry[cid] || []).filter((e) => e && isEnded(e) && e.away && e.away.hostId);
  /** → {hostId, since} while this conversation's machine cannot be reached, else null — the park's «live» reads it. Fresh evidence
   *  (the rung's own miss), or what is DURABLE: a wake parked for it while it was away, read with the link's state (r1277: a restart
   *  changes nothing — the empty map of a new process is never «reachable») */
  function unreachableOf(cid) {
    if (!cid || localSessionFor(cid)) return null;
    const hid = ownerHostOf(cid), e = hostUnreachable(hid);
    if (e) return { hostId: hid, since: e.since };
    const h = awayHeldOf(cid)[0];
    return h && linkOf(h.away.hostId) !== 'online' ? { hostId: h.away.hostId, since: Number(h.away.since) || null } : null;
  }
  /** → {since: THIS outage's start, held: wakes still owed its word} while machine `hid` is away or has not yet answered for a
   *  conversation held for it, else null. `since` is the dial facts' disconnect when the list keeps one (r1277 (3): never an earlier
   *  outage's entry), else the rung's first miss, else the oldest held wake's */
  function machineAwayOf(hid) {
    if (!hid) return null;
    const m = hostUnreachable(hid);
    let held = 0, first = Infinity;
    for (const q of Object.values(retry)) for (const e of q || []) if (e && isEnded(e) && e.away && e.away.hostId === hid) { held++; first = Math.min(first, Number(e.away.since) || Infinity); }
    if (!m && !held) return null;
    // the held wakes end only on the machine's word, so the oldest of them starts THIS outage (r1397 (5): never the last flap's
    // disconnect); with none held, the dial facts' disconnect, else the rung's first miss
    return { since: Number.isFinite(first) ? first : (silentSinceOf(hid) || (m ? m.since : clock.now())), held };
  }
  /** a wake's `away` is over: the machine gave its word about this conversation (a delivery landed; its answer) — written (durable) */
  function clearAway(cid) { wordlessSince.delete(cid); let n = 0; for (const e of retry[cid] || []) if (e && e.away) { delete e.away; n++; } if (n) handRetry(); return n; }
  /** row B-48e8: …and it begins, on each of these that waits still: durable, so every bound of the hold counts for it */
  function holdFor(hid, all) { const at = clock.now(), since = (hostUnreachable(hid) || {}).since || at; let n = 0; for (const e of all) if (!e.away && !e.inflight && inPark(e)) { e.away = { hostId: hid, since, at }; n++; } if (!n) return; handRetry(); log(`[deliver] ${all[0].cid}: its machine gave no word of it just now — ${n} wake${n === 1 ? ' is' : 's are'} held until it does`); }
  const AWAY_HOLD_MS = 60e3;
  const awayAsking = new Map();   // cid → the ask on its way
  /** THE HOLD and THE ASK (r1277). Away (the link not online): held — its next look in a minute, moved in memory only (r1277 (1): the
   *  park's file is written when something durable changes, never once a minute for a machine in a drawer). The link back: the
   *  machine is ASKED about this conversation (peer-state, one ask at a time); its answer ends the hold — it runs ⇒ «running», it
   *  ended ⇒ the resume line; no answer ⇒ still held; an OLDER agent (no peer-state) gives no answer — a delivery that lands is its
   *  word. A machine no longer paired: the wake is refused by name (the words wait for the conversation to be opened). */
  function judgeAway(cid, hid, all) {
    if (pairingOf(hid).reply === 'gone') { for (const e of all) endEnded(e, { outcome: 'refused', code: 'unpaired', why: 'its machine is no longer paired — open the conversation to read what waits for it' }); return; }   // r1645: only the store's own «gone»; «cannot say» keeps the wake
    for (const e of all) e.nextAt = clock.now() + AWAY_HOLD_MS;
    scheduleRetry();
    if (hostsHeld()) return;   // r1730 (2): a HELD list ends NOTHING, on every road (an owner no one machine can be named for reaches here past attemptEnded's held return)
    const link = linkOf(hid);
    // row B-48e8: nobody was held for this machine yet, its own «it ended there» has only grown old. It is asked at once, also where the list has no word of its link; one that is away, or that does not answer, holds the wake from here on (`holdFor`, on the wake itself)
    if (!all.some((e) => e.away)) { if (link === 'offline') { markUnreachable(hid); holdFor(hid, all); } else askThere(cid, hid, all); return; }
    // THE LAW, COMPLETED (r1397 (1)): where a machine CANNOT say — no device link to ask ('unknown': an ssh-only machine; asked once more at that bound all the same, row B-48e8), or an agent
    // with no such op (older) — the release's road stands for it: the link's word, once it has stood a bound; the row says why
    if (link === 'unknown') { const from = Math.max(...all.map((e) => Number(e.away && (e.away.at || e.away.since)) || Number(e.firstAt) || 0)); if (from && clock.now() - from >= REMOTE_ENDED_MS) askThere(cid, hid, all, 'no_link'); return; }
    if (link !== 'online') { wordlessSince.delete(cid); return; }
    const older = wordlessSince.get(cid);
    if (older != null) { if (clock.now() - older >= REMOTE_ENDED_MS) releaseWordless(cid, all, 'agent_older'); return; }
    askThere(cid, hid, all);
  }
  /** …THE ONE ASK of that machine about this conversation, one at a time. `last`: the bound has passed, so where nothing is said now either, the release's road, with that code → what it said ({live}; null = an older agent; undefined = nothing) */
  function askThere(cid, hid, all, last = null) {
    if (awayAsking.has(cid)) return awayAsking.get(cid);
    awayAsking.set(cid, null); const anew = !all.some((e) => e.away);
    const p = (async () => {
      let st;
      try { const dm = await getHosts().deviceBounded(hid, 6000); st = await remoteStateOf(dm, cid, hid); }
      catch { st = undefined; markUnreachable(hid); }
      finally { awayAsking.delete(cid); }
      if (retryClosed) return;   // r1397 (4): an answer landing during a stop hands nothing to the resume line
      const left = all.filter((e) => !e.inflight && inPark(e)); if (!st && last) { if (left.length) releaseWordless(cid, left, st === null ? 'agent_older' : last); return st; }
      if (!st) holdFor(hid, all);   // (row B-48e8: nothing was said, so nothing is known: held as for one that is away)
      if (st === null) { if (!wordlessSince.has(cid)) { wordlessSince.set(cid, clock.now()); if (wordlessSince.size > 500) wordlessSince.delete(wordlessSince.keys().next().value); } return st; }   // an older agent: it cannot say — the bound starts
      if (!st) return st;   // no answer: still held — its next look in a minute
      if (st.live === false) { remoteEnded.delete(cid); remoteEnded.set(cid, { at: clock.now(), hostId: hid }); if (remoteEnded.size > 500) remoteEnded.delete(remoteEnded.keys().next().value); }
      else remoteEnded.delete(cid);
      unreachable.delete(hid);   // (it answered)
      log(`[deliver] ${cid}: its machine ${anew ? 'was asked for it again' : 'answered for it after being away'} — ${st.live === false ? 'it ended there: the resume line' : 'it runs there: its next turn and the hand-over carry the words'}`);
      clearAway(cid);
      attemptEnded(cid, null, { runs: st.live !== false });
      return st;
    })();
    if (awayAsking.has(cid)) awayAsking.set(cid, p);   // (not one that was over at once: no machines list)
    retryInFlight.add(p); p.finally(() => retryInFlight.delete(p));
    return p;
  }
  /** the conversations whose machine is online but whose OLDER agent cannot say (cid → since when) — the bound before the release's road */
  const wordlessSince = new Map();
  const WORDLESS_WHY = {
    no_link: 'whether it runs cannot be asked of its machine — the words wait for its next turn',
    agent_older: 'its device agent is older: update it — the words wait for its next turn',
  };
  /** the release's road for a machine that cannot give its word (r1397 (1)): the hold ends «running» as before this unit, and the
   *  row says WHY (its ended answer, read by the conversation's «not resumed» line) */
  function releaseWordless(cid, all, code) {
    wordlessSince.delete(cid);
    clearAway(cid);
    const why = WORDLESS_WHY[code];
    for (const e of all) endEnded(e, { outcome: 'running', code, why });
    endedAnswers.set(cid, { outcome: 'refused', code, why, until: null, at: clock.now() });
    log(`[deliver] ${cid}: its machine cannot say whether it runs (${code}) — the release's road after ${Math.round(REMOTE_ENDED_MS / 60e3)} min: ${why}`);
  }

  const saidOlder = new Set();
  // B-95fc follow-up (主开发 r491): a machine whose conversations' registry cannot be read is said ONCE a machine in the journal (unknown, by name)
  const saidUnread = new Set();
  const sayUnread = (hid, why) => { if (saidUnread.has(hid)) return; saidUnread.add(hid); if (saidUnread.size > 200) saidUnread.delete(saidUnread.values().next().value); log(`[deliver] ${hid}: its machine could not read its conversations' registry (${String(why || '').slice(0, 160)}) — what it runs there is unknown; the words wait (never «not running»)`); };
  async function remoteStateOf(dm, cid, hid) {
    if (!dm || typeof dm.peerState !== 'function') return null;
    let st;
    // U2: an owed wake is parked only for a machine that can ALSO wait for the resumed CLI's inbox (peer-post-wait) — else its
    // hand-over would post before that inbox opened; such an agent is an older one here (both ride the same agent update)
    const caps = typeof dm.helloInfo === 'function' ? (dm.helloInfo() || {}).capabilities : null;
    try { st = Array.isArray(caps) && !caps.includes('peer-post-wait') ? null : await dm.peerState(cid); } catch (e) { if (/could not be read/.test(String((e && e.message) || ''))) sayUnread(hid, String(e.message)); return undefined; }   // the link dropped or the op failed: unknown (today's road); a registry the machine cannot read is SAID (follow-up)
    if (st === null) {   // an older agent: never asked — said once per machine, and the person reads why
      if (!saidOlder.has(hid)) { saidOlder.add(hid); if (saidOlder.size > 200) saidOlder.delete(saidOlder.values().next().value); log(`[deliver] ${hid}: its device agent is older — it cannot say whether a conversation ended there; the words wait for its next turn (update the agent)`); }
      if (!endedAnswers.has(cid)) endedAnswers.set(cid, { outcome: 'refused', code: 'agent_older', why: 'its device agent is older: update it — the words wait for its next turn', until: null, at: clock.now() });
    }
    else if (st) { const a = endedAnswers.get(cid); if (a && a.code === 'agent_older') endedAnswers.delete(cid); }   // round w00h341sv: the agent was updated — its «older» word leaves
    return st;
  }
  /** a HELD machines list (hosts.json not read): who owns a remote conversation is unknown — nothing is parked, nothing is ended */
  const hostsHeld = () => { try { const h = getHosts?.(); return !!(h && typeof h.held === 'function' && h.held()); } catch { return false; } };
  /** the park's «live» for an owed wake: a session here, or a machine that may carry it — unless that machine said it ended there,
   *  or cannot be reached (B-2566's remainder: the rung found no handle and the machines list calls it offline) */
  const liveForWake = (cid) => !!localSessionFor(cid) || (peerReachable(cid) && !isRemoteEnded(cid) && !unreachableOf(cid));   // B-2566: nor one its machine cannot be reached
  /** row B-48e8: the machine by whose claim ALONE it reads so: no session here, no inbox of this machine, and nothing that machine said of it lately. null = something here says that it runs, or nothing does */
  function claimAlone(cid) { if (localSessionFor(cid) || !liveForWake(cid) || findRpcPeer(cid)) return null; try { if (peerMsg.findPeer(cid)) return null; } catch { } return ownerHostOf(cid); }

  // rung 2 helper: which registered machine owns this conversation? null =
  // local/unknown (the local rung already ran by the time this is asked).
  /** THE PAIRING READ (主开发 r1645) — ONE function, THREE replies, written against the store's own contract (src/hosts.js get: the
   *  machine's record; it THROWS code host_not_found for a machine the list READ gone; a HELD list throws hosts-unread):
   *  {reply: 'paired', host} · {reply: 'gone'} · {reply: 'unknown'} (cannot say: no list, a held list, a read that failed any other
   *  way). EVERY reader of a machine in this engine asks it — the owner's claim, a held wake's machine, the silence's start, the
   *  machine's name; none reads the store itself (test-peer-state ⑮'s census; test-hosts-held-census holds its one lookup) */
  function pairingOf(hid) {
    const UNKNOWN = { reply: 'unknown' };
    let hosts;
    try { hosts = getHosts?.(); } catch { return UNKNOWN; }
    if (!hid || !hosts || typeof hosts.get !== 'function') return UNKNOWN;
    try { if (typeof hosts.held === 'function' && hosts.held()) return UNKNOWN; } catch { return UNKNOWN; }
    try { const host = hosts.get(hid); return host ? { reply: 'paired', host } : UNKNOWN; }
    catch (e) { return e && e.code === 'host_not_found' ? { reply: 'gone' } : UNKNOWN; }   // the store's own CODE for a machine it READ gone (r1730 (1))
  }
  function ownerHostOf(cid) {
    try {
      const hosts = getHosts?.();
      const idx = getConvIndex?.();
      if (!hosts || !idx) return null;
      // the B-f276 remainder's cure (主开发 23:20Z): a HELD machines list answers «unknown», never «gone» — the claim stands, the
      // remote rung meets the hold by name and the stash keeps the message (it was told «not running» on the local rung's miss)
      const hid = idx.ownerHost(cid, (id) => pairingOf(id).reply !== 'gone');   // r1645: the one pairing read — only a machine the list READ gone drops the claim
      return hid && hid !== 'local' ? hid : null;
    } catch { return null; }
  }

  /** row B-60a0: …THE MACHINE WHOSE OWN INBOXES MAY HOLD IT. Those are Claude's (src/peer-messaging.js): a conversation that a window here runs and whose harness takes a message through its wrapper has none there, and that machine's «no inbox» would be read as «it does not run» */
  /** row B-60a0 (r19549): …the machine that has let these words in already, where they come back from a frame that went there (`letIn`, on what is kept): their hand-over asks its list no second time */
  function hostOf(cid) { const s = localSessionFor(cid); return (s && s.host && String(s.host)) || null; }
  const machineName = (hid) => { const h = pairingOf(hid).host; return String((h && (h.name || h.id)) || hid || '').slice(0, 80); };
  /** that machine's «Hub automation» list, as it stands: 'nobody' | 'ask' | 'everyone', or null (no asker is wired) */
  const listThere = (hid) => { try { const a = getHosts?.().hubActs; return (a && a.policyFor(hid).policy) || null; } catch { return null; } };
  function inboxHostOf(cid) { const s = localSessionFor(cid); return s && capsOf(s.backend).peerDelivery === 'rpc-queue' ? null : ownerHostOf(cid); }

  // ── EVERY frame we wrote on the rpc rung, awaiting the wrapper's verdict ───
  // Keyed by conversation id. An entry carries `withheld` = the charge this
  // ladder did NOT make because it predicted the frame would be steered into a
  // turn already running (null when the frame was charged on the spot).
  //
  // EVERY frame is tracked, not only the predicted-free ones (r2 round 2): the
  // wrapper answers in the order we wrote, so a queue holding only SOME of the
  // frames puts an earlier message's answer against a later message's entry —
  // a charged peer message written first would consume the notification's
  // entry and charge it, and the notification's own answer would then find an
  // empty queue.
  const unsettled = new Map();   // cid -> [{withheld, at, qid, notice}]
  const SETTLED = { carried: 'charged', queued: 'queued', back: 'undelivered' };   // what the ledger made of an answer, in settleRpcDelivery's words
  // THE QUEUED WAKE (lane queued-is-not-woke, law 1): a frame written to a wrapper whose conversation is IN A TURN waits in
  // that wrapper's queue — it is not «woke», not «read», not charged until a turn carries it (src/server/queued-wakes.js)
  // reservationState: the guard's word before any marked copy; stashHas: a handed-back frame's words still wait (round 4)
  const queued = queuedWakes.create({ dataDir, noteSpend, releaseSpend, reservationState, waitingReservations, waitingOverCap, pull: (cid, item, holder) => pullQueued(cid, item, holder), stashHas: (cid, ref) => filedUnder(cid).some((e) => e && e.ref === ref), takeStash: (cid, ref) => takeStashed(cid, ref), log, writer });
  /** B-0ec4: THE WORDS OF A FRAME THAT CAME BACK, OUT OF THE STASH FOR GOOD — its sender took it back. Neither «drained» (that is «read»: the
   *  frame's entry would be carried) nor «evicted» is said: the entry's own end is (queued-wakes settleTaken). → 'taken' | 'maybe' (taken,
   *  but it had gone out once and nobody confirmed it) | 'claimed' (an answer or a hand-over holds it right now: on its way) | 'none' | 'held' (the stash's file could not be read: nothing is known) */
  function takeStashed(cid, ref) {
    const mine = filedUnder(cid).filter((e) => e && e.ref === ref);
    if (mine.some((e) => e.ho)) return 'claimed';
    if (isHeld()) return 'held';
    if (!mine.length) return 'none';
    for (const id of Object.keys(stash).filter((c) => isConvName(c) && Array.isArray(stash[c]) && stash[c].some((e) => mine.includes(e)))) {   // (row B-8893: one that went on with its conversation too)
      const keep = stash[id].filter((e) => !mine.includes(e));
      if (keep.length) stash[id] = keep; else delete stash[id];
      stashChanged(id);
    }
    handStash();
    return mine.some((e) => e.wentOut) ? 'maybe' : 'taken';
  }
  // B-60a0 U3 follow (主开发 r13973 J6): a frame whose card rides its carry (the chat-jump rung's) — drawn now, once
  // the card's kind: a notification's stays one, every other kind is drawn as a peer's (r14000: named, a limit)
  queued.onCarried((cid, pub, extra) => { if (extra && extra.card) { try { emitPeerCard?.(cid, { ...extra.card, kind: extra.card.kind === 'notification' ? 'notification' : 'peer' }); } catch (e) { log('[deliver] card emit failed:', e.message); } } });
  // r13989 road (ii): the hub's own hand-back of a TOLD jump says its «did not run» line (the wrapper's own words, src/jump-kill.js) —
  // where the wrapper ended without a word (a signal, a crash, a machine gone); ONE line a jump (queued-wakes lostOf)
  // r14000 P3: in the page's own language — the card carries the key the page already words for this code (jumpLostText spells it, the
  // sender a quote), its English the fallback
  queued.onHandedBack((cid, pub, extra) => { if (extra && extra.lost) { try { emitPeerCard?.(cid, { fromName: FROM_NAME, text: jumpLostText({ sender: extra.lost.sender, lost: 'ended' }), kind: 'notification', i18n: { key: jumpLostText({ sender: '{sender}', lost: 'ended' }), params: { sender: { quote: extra.lost.sender } } } }); } catch (e) { log('[deliver] lost line emit failed:', e.message); } } });
  // r18712 (a): A JUMP OF WHICH NOBODY CAN SAY WHETHER IT RAN is given to nobody again: its sender hears it on the next turn, in its own stash, and decides
  // (r18753: whether it runs at this moment or not, a restart of the box ends both at once: nothing else is left of the words)
  queued.onUnsure((cid, pub, { from }) => {
    const text = `VibeSpace: it is not known whether ${pub.peerName || 'the agent'} ran the message you sent with --jump: no word of it came back. It is not sent again by itself. Look first${pub.mark ? ` (vibespace-msg read ${pub.mark.gid})` : ''}, then send it again if it is still needed.`;
    try { stashFor(from, { source: 'agent', kind: 'notification', fromName: FROM_NAME, text, ts: clock.now() }); } catch (e) { log(`[deliver] ${cid}: a jump of which nobody can say whether it ran, and its sender could not be told: ${(e && (e.code || e.name)) || 'an error'}`); }
  });
  // B-0a33 (2): a settings write that moved the caps re-judges the frames already waiting AT ONCE (src/routes/persistence.js)
  require('./spend-guard.js').onLimitsWritten(() => { try { queued.rejudge({ fresh: true }); } catch (e) { log('[deliver] re-judging the waiting frames failed:', e.message); } });
  /** B-0a33: TAKE A WAITING FRAME BACK OUT of its wrapper's queue — the wrapper's own `remove` verb (the person's queue edit);
   *  the wrapper hands the words back (a mode-less peer_message_result) and queued-wakes' hand-back road stashes them. Only the
   *  process that holds it, only a wrapper whose own advert serves `remove`. → true (asked) | 'no-remove' (the process that
   *  holds it is here and too old to serve `remove`) | false (not asked now: no process here, or another one). */
  function pullQueued(cid, item, holder) {
    const rpc = findRpcPeer(cid);
    if (!rpc || !item) return false;
    if (holder && rpc.wc && rpc.wc.pid && String(rpc.wc.pid) !== String(holder)) return false;   // another process: never its queue
    if (!(Array.isArray(rpc.wc.queueVerbs) && rpc.wc.queueVerbs.includes('remove'))) return 'no-remove';
    try { rpc.s.pty.write(JSON.stringify({ type: 'queue-op', op: 'remove', id: String(item) }) + '\n'); return true; }
    catch (e) { log('[deliver] taking a queued frame back out failed: ' + e.message); return false; }
  }
  /** Give a withheld frame's authorization hold back to the guard (r5). A
   *  stranded frame gets it too: the wrapper died holding our money open, and
   *  the guard's own TTL would give it back anyway — this just does it the
   *  moment we KNOW, instead of leaving it to a timeout. */
  function giveBack(entry) {
    const rec = entry && entry.withheld;
    if (!rec || !rec.hold || !releaseSpend) return;
    try { releaseSpend(rec); } catch (e) { log('[deliver] releasing the spend hold failed:', e.message); }
    entry.withheld = { ...rec, hold: null };   // B-698b: given back once; who pays is known still, should its answer come after all
  }
  /** r12958's named cure (lane lg-providers; r13019, r13025): A FRAME A LOAD HELD COUNTS ITS SETTLE BOUND FROM THE LANDING. The Codex
   *  wrapper answers no frame while its resume loads (every input waits on its ready gate) and says «loaded» BEFORE the gate opens —
   *  so the answer of a frame written during the load always comes AFTER the loading fact went (src/server/stdout/codex-events.js
   *  keeps `_resumeLoad` on the session while the load stands). An entry written while its conversation's session loads carries THAT
   *  SESSION (`load`): it lives while that session still loads (and still lives here), and at ITS landing (`noteLoadLanded(session)`,
   *  from that record) its clock starts again — the wrapper's answer then settles ITS OWN entry: a held charge is counted when the
   *  frame opened a turn, never given back at a bound the load used up. The entries are found BY THE SESSION, never by an id read at
   *  the landing: a fork carries its parent's id until after its «loaded» (its own id comes with the thread's meta that follows), and
   *  the write's id and the answer road's are spelled in two orders. A load that ENDED (no turn will run) or a wrapper that died
   *  gives no landing: the entry leaves at the bound and its hold is given back */
  const loadingSessionFor = (cid) => { try { const s = localSessionFor(cid); return s && s._resumeLoad ? s : null; } catch { return null; } };
  const stillLoading = (s) => { try { if (!s || !s._resumeLoad || !activeSessions) return false; for (const [, x] of activeSessions) if (x === s) return true; } catch { } return false; };
  const liveEntry = (e, now) => now - e.at < SETTLE_TTL_MS || stillLoading(e.load);
  function noteLoadLanded(session, { now = Date.now() } = {}) {
    if (!session) return;
    for (const [, q] of unsettled) for (const e of q) if (e.load === session) { e.at = now; delete e.load; e.kept = true; }
  }
  /** r13238 (2): A LOAD THAT ENDS WITHOUT LANDING (ended by its cause; the session's end on each road) — no turn will run for the
   *  frames it held: their entries are given back NOW, once, never at the conversation's next frame (an entry of a cancelled load
   *  can then never take the first answer of the next) */
  function noteLoadGone(session) {
    if (!session) return;
    for (const [cid, q] of unsettled) {
      if (!q.some((e) => e.load === session)) continue;
      const keep = [];
      for (const e of q) { if (e.load !== session) { keep.push(e); continue; } if (e.qid) queued.unanswered(e.qid); else neverRan(cid, e); }
      if (keep.length) unsettled.set(cid, keep); else unsettled.delete(cid);
    }
  }
  /** r13238 (1): A HOLD OUTLIVES ITS ENTRY — the spend guard asks, at each of its own judgments (it has no clock of its own), which
   *  holds this ladder still owes a settle: the withheld hold of an entry a load marked while that session still loads and lives,
   *  and of an entry the landing handed on while it lives by its clock. Any other entry's hold keeps the guard's TTL (its entry dies
   *  first); an entry whose session left the live map is never named, so nothing keeps a hold for good */
  const owedHolds = (now = Date.now()) => {
    const ids = [];
    for (const [, q] of unsettled) for (const e of q) { const h = e.withheld && e.withheld.hold; if (h && ((e.load && stillLoading(e.load)) || (e.kept && now - e.at < SETTLE_TTL_MS))) ids.push(h); }
    return ids;
  };
  try { if (typeof keepSpendHolds === 'function') keepSpendHolds(owedHolds); } catch { log('[deliver] the spend guard\'s hold keeper could not be named — a hold a load keeps past the guard\'s 3 minutes can lapse'); }
  /** B-6b6b: A NOTICE THAT IS TO GO INTO THE RUNNING TURN HAS NO ENTRY IN THE LEDGER (`notice`: what one needs, its words among it) UNTIL ITS WRAPPER SAYS THAT IT WAITS. From there on it is a
   *  frame like any other that waits: its hold becomes the reservation, and where its process ends its words come back. So it is where nobody can say what became of it: no answer in time
   *  (its hold went back, or lapses), its process gone → the entry's id */
  function waitsAfterAll(cid, e) { const n = e.notice; e.notice = null; const id = queued.noteWritten(cid, { ...n, charged: e.withheld, into: true }).id; if (e.withheld && e.withheld.by) putBehind(cid, id, e.withheld.by); return id; }   // (its hold may be no more: its unit is taken all the same, by who pays)
  /** …and one that a conversation's load held never ran: no turn is asked for before the load is over (its hold goes back, its words ride the next turn, unmarked) */
  function neverRan(cid, e) { giveBack(e); const own = e.notice; e.notice = null; if (own) backAsItWas(cid, own); }
  const backAsItWas = (cid, e, maybe = false) => heldBackStash(cid)(null, { text: e.text, frame: e.text, kind: e.kind, fromName: e.fromName, over: e.over, maybe });
  const noAnswer = (cid, e) => { if (e.qid) queued.unanswered(e.qid); else if (e.notice) queued.unanswered(waitsAfterAll(cid, e)); };
  function noteFrameWritten(cid, withheld, qid = null, notice = null, text = '') {   // `text`: its words, by whose digest an «undelivered» finds its own place (settleRpcDelivery)
    if (!cid) return;
    const now = Date.now();
    const q = (unsettled.get(cid) || []).filter((e) => liveEntry(e, now) || (noAnswer(cid, e), false));
    const held = loadingSessionFor(cid);
    q.push({ withheld: withheld || null, at: now, ...(text ? { digest: queued.digestOf(text) } : {}), ...(qid ? { qid } : {}), ...(notice ? { notice } : {}), ...(held ? { load: held } : {}) });
    unsettled.set(cid, q);
    if (unsettled.size > 200) {           // bounded: a wrapper that never answers must not grow this
      for (const [k, v] of unsettled) if (!v.some((e) => liveEntry(e, now))) { unsettled.delete(k); for (const e of v) noAnswer(k, e); }
    }
  }
  /** THE WRAPPER'S OWN VERDICT settles one written frame.
   *  `mode` is what data/bin/codex-chat-wrapper.js reports on
   *  `peer_message_result`: 'steered' (folded into the running turn — free, so
   *  the withheld charge is dropped) vs 'queued'/'turn' (its own billed turn,
   *  so a withheld charge is made NOW).
   *
   *  A MODE-LESS ANSWER IS NOT AN ANSWER ABOUT OUR FRAME (r2 round 2,
   *  reproduced). The wrapper has six `peer_message_result` emitters and the
   *  split is exact: the three `ok:true` ones carry `mode`, and all three
   *  `ok:false` ones carry `text` and no mode — and TWO of those three are
   *  about a DIFFERENT, earlier message (a queued peer item dropped by Stop or
   *  removed from the queue, handed back to the ladder to re-stash). Consuming
   *  on them shifted the wrong entry: a Stop landing between our write and the
   *  wrapper's reply made a real `thread/queue/add` — a billed turn — free.
   *  So a mode-less result settles nothing ('not-ours'); the third one (the
   *  wrapper's own delivery failure) then strands its frame, which is charged
   *  nothing and expires at SETTLE_TTL_MS. The census of those six emitters is
   *  an assert in scripts/test-spend-paths.mjs — the rule is the producer's,
   *  not an assumption about it.
   *  SINCE B-6b6b an `ok:false` that IS the frame's first answer says so (mode
   *  «undelivered»): it takes its own frame's place here, which else was left to
   *  the next frame's answer. Mode-less is a word about an earlier one alone.
   *  Its place is found by its words, not at the head of the line: a Stop gives
   *  one back while an earlier one is out and not answered yet. One that has no
   *  place here any more takes none.
   *  AN ANSWER THAT COMES AFTER THE TIME (B-698b; the link to its machine was
   *  down): with nothing younger out it is the oldest one's. Its hold went back,
   *  who pays is known still: «turn» is counted now, and so is one that waits.
   *
   *  Called from src/server/stdout/codex-events.js, which already consumes this
   *  record — PROPERTY ACCESS on the lazy ref, never a call (the mk() Proxy
   *  lesson). Unknown cid = no-op. */
  function settleRpcDelivery(cid, { ok = true, mode = null, did = null, text = null, maybe = false, now = Date.now() } = {}) {
    if (!mode) return 'not-ours';
    const q = unsettled.get(cid), its = localSessionFor(cid);
    // ROW B-5418: THE HUB BEFORE THIS ONE WROTE IT, and who waited for the answer went with that hub. The ledger still has the frame: an answer that was said while nobody listened, or that comes where nothing of this hub is out, is the oldest of those's. (One that it did not take has its words with it, and is found by them: noteHandedBack)
    if (ok !== false && (!q || !q.length || (its && HEARD.meanwhile.has(its)))) { const [was] = queued.unansweredBefore(cid); if (was) return SETTLED[queued.answer(was, { ok, mode, did })] || null; }
    if (!q || !q.length) return null;
    // a STRANDED frame (older than one wrapper round-trip by a wide margin) may
    // not absorb this answer — drop it and keep looking
    let e = null, own = mode === 'undelivered' && text ? q.findIndex((c) => c.digest === queued.digestOf(text)) : null; const late = [];
    if (own === -1) return 'not-ours';   // it has no place here any more (a frame written past its time took it out: noteFrameWritten): the ledger knows it by its words, and no other frame's place is its
    if (own !== null) [e] = q.splice(own, 1);   // (however late: a start is waited for as long as this line waits)
    else while (q.length) { const c = q.shift(); if (liveEntry(c, now)) { e = c; break; } if (!c.qid) giveBack(c); late.push(c); }
    if (!q.length) unsettled.delete(cid);
    if (!e && late.length) e = late.shift();
    for (const c of late) noAnswer(cid, c);
    if (!e) return null;
    if (e.qid) return SETTLED[queued.answer(e.qid, { ok, mode, did })] || null;
    if (e.notice && ok !== false && mode === 'queued') { queued.answer(waitsAfterAll(cid, e), { ok, mode }); return e.withheld ? 'charged' : 'already-charged'; }
    if (!e.withheld) return 'already-charged';
    if ((ok === false ? maybe : mode !== 'steered') && noteSpend) {
      // it did NOT steer: the notification became its own turn after all — or may have (`maybe`: the program never answered): not known is counted
      try { noteSpend(e.withheld); } catch (err) { log('[deliver] spend accounting failed:', err.message); }
      return 'charged';
    }
    // NO TURN WAS OPENED — the wrapper confirmed the steer, or it never
    // delivered at all and the caller re-stashes. Either way the hold this
    // frame carried has to go back: it was authorized, and it did not spend.
    giveBack(e);
    return ok === false ? 'undelivered' : 'free';
  }

  /** The LIVE LOCAL session carrying this conversation, if any — the only
   *  thing on this machine that can name the credential slot a turn would
   *  bill. (findRpcPeer answers a narrower question: a codex session whose
   *  wrapper adverts the peer lane.) */
  // ── THE QUEUED WAKE MEETS THE TRUTH AGAIN (lane queued-is-not-woke round 2) ──
  /** The conversation's wrapper process is GONE (session-stdout's teardown; the boot sweep): every frame it held is handed
   *  back BY THE HUB to the next-turn road (the stash — delivered once, at the next turn) and its reservation returned. */
  /** ITS TEAM HOLDS IT NOW (src/server/member-holds.js): what comes back out of its program's queue meanwhile waits for the end of that hold, in one packet with whatever else came, and not for a next prompt; a wake was asked for it once, and its
   *  hold on the budget went back with it: the end asks for one turn anew → { why, places } | null */
  const holdOwes = (cid) => { try { const h = require('./member-holds.js').heldNow(localSessionFor(cid) || null, cid); return h ? { why: h.how === 'unread' ? 'hold-unread' : 'on-hold', places: [`hold:${h.id}`] } : null; } catch { return null; } };
  /** the hub's own hand-back: the words to the stash WITH a ref (its drain names the frame — the row reads «read» only then) */
  const heldBackStash = (cid) => (e, w) => { const notice = w.kind === 'notification', held = !!(w.held && w.held.kind);
    if (notice && restoreFrame(cid, w.frame || w.text, { kind: w.kind, fromName: w.fromName || null, maybe: w.maybe === true, over: w.over || null, held: held ? w.held : null })) return;   // B-6b6b: a hand-over's frame is its original entries, here too, each held where a cap holds it
    const again = notice && w.maybe === true ? { kind: 'not-reachable', maybeDelivered: true, unanswered: true } : null;   // …and a notice says by its mark that it may be a repeat, as one does that its wrapper gave back
    stashFor(cid, { source: 'agent', kind: notice ? 'notification' : 'peer', fromName: w.fromName || null, text: again ? w.frame : w.text, ref: w.ref, letIn: hostOf(cid), lift: holdOwes(cid), ...(again || held ? { held: again || w.held } : {}) }); };   // B-0a33 (2): `held` = taken back for a lowered cap
  /** WHAT WENT INTO A PROGRAM'S OWN INBOX (row B-2f5a; 主开发 r18778 (f), r19275, r19360). Taken there it is «read» for its sender. But a prompt that opens a turn, and that a Stop reaches in the hook on it, is read by nobody and is in
   *  no record. Its wrapper says so (`prompt_cut`), and WHOSE it was is said as well, not read from an order of things: `prompts`, a digest of its words, as our own hook named it. The hub posted them, so the hub has the words;
   *  they wait for the next turn as what may be a repeat. Two and more that waited for a running turn to end are ONE prompt (主开发 r19399, recorded): its digest is of their words put together, one line end between them, in the order they came (queued-wakes runOf). Each comes back by itself.
   *  Where NOBODY NAMED IT (hooks switched off, a hook or a wrapper from before this, a Stop that came before the hook had read its input), or what was named is none of these, nobody can say which: all that may be waiting goes back, but what the model has spoken behind (`read`): twice, never nowhere.
   *    noted BEFORE the post is written (its prompt may come before the post has answered), taken out again where it fails
   *    `rested`: the program has said since that it rests, its inbox empty: read. One that met that word on the way was not, so it is kept until the program rests once more, for a cut that names it
   *  For a chat alone: nobody hears a terminal's turns. The list goes with the program. At most INBOX_KEPT a conversation */
  const inboxPosts = new Map(), INBOX_KEPT = 20, keepPosts = (cid, l) => { if (l.length) inboxPosts.set(cid, l); else inboxPosts.delete(cid); };
  function noteInboxPost(cid, m) {
    const s = localSessionFor(cid), e = { ...m, digest: queued.digestOf(m.text), rested: false };
    if (!s || s.mode !== 'chat') return () => { };
    keepPosts(cid, (inboxPosts.get(cid) || []).concat(e).slice(-INBOX_KEPT));
    if (inboxPosts.size > 500) inboxPosts.delete(inboxPosts.keys().next().value);
    return () => keepPosts(cid, (inboxPosts.get(cid) || []).filter((x) => x !== e));
  }
  function inboxRests(cid) { const l = (inboxPosts.get(cid) || []).filter((e) => !e.rested); for (const e of l) e.rested = true; keepPosts(cid, l); }
  function notePromptCut(cid, { n = 1, prompts = [], read = [] } = {}) {
    const all = inboxPosts.get(cid) || [], left = all.slice(), out = (es) => { for (const e of es) left.splice(left.indexOf(e), 1); return es; };
    const take = (d) => { const e = left.find((x) => !x.rested && x.digest === d) || left.find((x) => x.digest === d), run = e ? null : queuedWakes.runOf(left.map((x) => x.text), d); return out(e ? [e] : run ? left.slice(...run) : []); };   // of two with the same words the older one
    const named = prompts.map(take), sure = named.length > 0 && named.every((es) => es.length);
    if (!sure) read.forEach(take);
    const lost = named.flat().concat(sure ? [] : left.filter((e) => !e.rested)).sort((x, y) => all.indexOf(x) - all.indexOf(y));
    keepPosts(cid, all.filter((e) => !lost.includes(e)));
    for (const e of lost) heldBackStash(cid)(null, { text: queuedWakes.REPEAT_HEAD + e.text, frame: e.text, kind: e.kind, fromName: e.fromName, maybe: true });
    log(`[deliver] ${cid}: a Stop came before the prompt of a turn was checked (${n} message(s) by the program's word): ${!lost.length ? "nothing of this hub's waited in its inbox" : `${lost.length} that went into its inbox wait for the next turn${sure ? '' : `: all that may have waited there, for ${prompts.length ? 'what was named is none of them' : 'nobody named it'}`}`}`);
    return lost.length;
  }
  /** WHO HOLDS IT: the wrapper process of the conversation's live session (its own sidecar's pid); null = no process;
   *  undefined = it cannot be told (nothing is judged). A frame the old process held is never «carried» by another. */
  function holderOf(cid) {
    const s = localSessionFor(cid);
    if (!s || !s.pty) return null;
    try {
      let wid = null;
      for (const [w, x] of activeSessions || []) if (x === s) { wid = w; break; }
      const wc = wid ? wrapperCaps(path.join(dataDir, 'session-buffers'), wid, s.socketPath) : null;
      return wc && wc.pid ? String(wc.pid) : undefined;
    } catch { return undefined; }
  }
  /** B-698b: WHOSE QUEUE THAT IS. What a program keeps for a thread is a file of the HOME it runs under, and each account has one of its own: the machine, and the account its process really holds (a pool's: the member
   *  it was started on; a third party's provider is known by its id alone, for no list of accounts has it; an account that is the other machine's own login runs in that machine's home). null: it cannot be named
   *  (the account is gone, no member was noted, or its window went back into a run whose account nobody has read) */
  function homeOf(s) {
    if (!s) return null;
    const id = s._accountId;
    let key = null;
    if (!id || id === 'subscription' || id === 'machine' || s._billingHow === 'host-login') key = !id && s._valuesNotKnown === true ? null : 'machine';
    else if (isThirdPartyAccount(id)) key = id;
    else { let a = null; try { a = getAccounts ? getAccounts().get(id) : null; } catch { a = null; } key = !a ? null : a.type === 'pooled' ? s._heldPoolMember || null : a.id; }
    return key ? `${s.host || ''}|${key}` : null;
  }
  /** …and a conversation that is open in a terminal window: nobody lists that queue there, so what waits in it is handed out with what else waits, as a prompt of it asks for that (agent-routes drainStashUnderCap) */
  function handOutUnlisted(cid) {
    const s = localSessionFor(cid);
    return s && s.mode !== 'chat' ? queued.handOut(cid, heldBackStash(cid), 'its conversation is open in a terminal window, which does not say what waits there') : 0;
  }
  function checkHolder(cid) {
    const back = queued.noteHolder(cid, holderOf(cid), heldBackStash(cid));
    if (back.length) log(`[deliver] ${cid}: ${back.length} queued frame(s) handed back by the hub — the process that held them is gone or replaced; they ride the next turn, but for a jump that may have run: its sender is told`);
  }
  // a held-back frame's words were HANDED by the stash (its drain names the ref) ⇒ that record is read now
  onStash((ev, cid, entries, extra) => {
    try {
      const by = new Map(); for (const e of entries || []) if (e) { const id = e.filedFor || cid; by.set(id, [...(by.get(id) || []), e.ref]); }   // row B-8893: that record keeps the id the frame was handed back under
      if (ev === 'drained') for (const [id, refs] of by) queued.noteStashDrained(id, refs);
      else if (ev === 'evicted') for (const [id, refs] of by) queued.noteStashEvicted(id, refs, extra && extra.by === 'person' ? 'put away by a person' : 'its cap');   // round 3: an evicted hand-back leaves (said)
    } catch (e) { log('[deliver] queued stash note failed:', e.message); }
  });
  const turnStartListeners = new Set(), processGoneListeners = new Set();
  /** Is a process alive? true / false / undefined (cannot be told) — a FACT about the holder's process, never «not attached yet». */
  const pidAlive = (pid) => { const n = Number(pid), stands = () => !require('../proc-identity.js').hasEnded(n); if (!Number.isInteger(n) || n <= 0) return undefined; try { process.kill(n, 0); return stands(); } catch (e) { return e && e.code === 'ESRCH' ? false : e && e.code === 'EPERM' ? stands() : undefined; } };
  function noteProcessGone(cid, why = 'its process is gone') {
    if (!cid) return [];
    for (const fn of processGoneListeners) { try { fn(cid); } catch (e) { log('[deliver] a listener for the end of a program threw:', (e && e.code) || 'an error without a code'); } }   // row B-5418: a turn that is cut short by it has no end record
    inboxPosts.delete(cid);   // B-2f5a: what it had in its inbox went with it
    // B-6b6b: nobody answers any more what was written to it, so none of it may take an answer of the next process for its own. A notice may have gone in; the ledger judges its own frames; else the hold goes back
    const out = unsettled.get(cid) || [], left = out.filter((e) => !stillLoading(e.load));   // (what a load holds: noteLoadGone, on each of these roads)
    if (left.length) { const rest = out.filter((e) => !left.includes(e)); if (rest.length) unsettled.set(cid, rest); else unsettled.delete(cid); for (const e of left) if (e.notice) waitsAfterAll(cid, e); else if (!e.qid) giveBack(e); }
    const back = queued.handBackGone(cid, heldBackStash(cid), why);
    if (back.length) log(`[deliver] ${cid}: ${back.length} queued frame(s) handed back by the hub (${why}) — they ride the next turn, but for a jump that may have run: its sender is told`);
    return back;
  }
  /** a notice's words came back before any other answer (the wrapper could not deliver it): they are not handed back a second time as its process ends. Its caller stashes them → false; true: they were cleared meanwhile,
   *  and what is left of them is stashed here */
  function noticeCame(cid, text, maybe) {
    const digest = queued.digestOf(text), e = (unsettled.get(cid) || []).find((x) => x.notice && x.notice.digest === digest), own = e && e.notice;
    if (own) e.notice = null;
    if (!own || queued.digestOf(own.text) === digest) return false;
    backAsItWas(cid, own, maybe === true); return true;
  }
  /** A session (re)attached — at boot or a reconnect: a wrapper that holds frames of ours is ASKED for its queue (the
   *  queue-resync verb its sidecar adverts), so an entry its turn carried while the hub was down settles from the answer. */
  function noteAttached(session) {
    try {
      const cid = addressableId(session);
      if (!cid || !session.pty || !queued.heldCids().includes(cid)) return false;
      let wid = null;
      for (const [w, x] of activeSessions || []) if (x === session) { wid = w; break; }
      const wc = wid ? wrapperCaps(path.join(dataDir, 'session-buffers'), wid, session.socketPath) : null;
      if (!wc || !wc.queueResync) return false;
      session.pty.write(JSON.stringify({ type: 'queue-resync' }) + '\n');
      return true;
    } catch (e) { log('[deliver] queue re-ask failed:', e.message); return false; }
  }
  /** At boot (after a grace for the restore) and on demand: each conversation holding frames — no live process ⇒ handed
   *  back by the hub; a live one ⇒ asked for its queue. */
  function sweepQueued() {
    for (const cid of queued.heldCids()) {
      const s = localSessionFor(cid);
      if (s && s.pty) { noteAttached(s); continue; }
      // round 3: no attached process is NOT «gone» (a pipe session joins late; a re-attach backoff nulls the pty) — the holder's
      // pid decides: alive ⇒ kept (asked at its attach); dead ⇒ the guard's word (converted = it ran), else unknown (counted)
      const r = queued.bootSettle(cid, { alive: pidAlive, converted: (id) => { try { return reservationState ? reservationState(id) : null; } catch { return null; } }, stash: heldBackStash(cid) });
      if (r.length) log(`[deliver] ${cid}: at boot ${r.length} held frame(s) settled (${r.join(', ')}) — their process ended while the hub was down`);
    }
  }
  if (queued.heldCids().length) { const t = clock.setTimeout(() => { try { sweepQueued(); } catch (e) { log('[deliver] queued sweep failed:', e.message); } }, 60 * 1000); t?.unref?.(); }
  // round 4: the age bound in a running hub — hourly, unref'd, on the REAL timer (never the retry clock: its tests read every
  // timer armed on it), so an entry kept at boot whose wrapper never attaches leaves too
  const ageTick = () => { try { queued.ageOut(); } catch (e) { log('[deliver] queued age check failed:', e.message); } const t = setTimeout(ageTick, 3600 * 1000); t?.unref?.(); };
  { const t = setTimeout(ageTick, 3600 * 1000); t?.unref?.(); }

  function localSessionFor(cid) {
    if (!activeSessions) return null;
    try {
      for (const [, s] of activeSessions) if (addressableId(s) === cid) return s;   // verify r6: never a pending fork — the parent's turn was charged to the fork's slot when the fork came first
    } catch { }
    return null;
  }
  /** B-60a0 (主开发 r12130 / r12131): A JUMP's VERDICT — the sender's level against what the target's harness can do NOW, read
   *  by the send route BEFORE anything is posted and again by the ladder at its door (the target's turn may begin between).
   *  A conversation ANOTHER machine of this hub runs (paired to it, or reached by ssh) is this hub's own: ONE level reaches it, «now», for a chat that
   *  this hub runs there, whose own wrapper adverts it (r18712) and whose link stands as far as is known (r18753); every other is REFUSED, as a level no wrapper serves; a target with no turn
   *  running (idle or stopped; one of which that is not known is judged as a busy one, r19887) is SERVED as the wake it is, its level unused; a busy target whose harness
   *  takes a message into its running turn (the descriptor's 'cli-inbox': the CLI reads it at its next step) is served at
   *  the gap that way; every other level on a busy target waits for a wrapper that serves it — refused with its words, never
   *  a plain message in its place.
   *  B-60a0 U2 (主开发 r12997): a busy target whose RUNNING wrapper adverts the level (its side file's jumpLevels: the process's own
   *  word, never its harness's name or a version) is served by that wrapper — the rpc rung writes the frame with the level (outcome
   *  'jump'); a wrapper that adverts none (every one before U2) is refused as before.
   *  r13239 (2): ONE PREDICATE — the verdict serves a level only on the wrapper the rpc rung will write into (findRpcPeer: its own
   *  exclusions — a pending fork, a move in flight, a wrapper whose own word names no peer frame (over a link: `peerThere`) — are the verdict's too),
   *  so the route never judges served what the door then refuses.
   *  → { ok: true, outcome: 'idle'|'into-turn'|'jump' } | { ok: false, code, why } */
  function jumpVerdict(cid, level) {
    if (!JUMP_LEVELS.includes(level)) return { ok: false, code: 'bad-jump', why: `a jump's level is one of ${JUMP_LEVELS.join(', ')}` };
    const s = localSessionFor(cid);
    // r12158 S2: ONE RULE for a conversation another machine runs, whichever record the hub holds of it — a local record of a far
    // session (its `host`) or only a machine's claim (ownerHostOf): refused, but for ONE LEVEL (r18712): «now», for a chat that this hub runs there and whose own wrapper adverts it
    // (data/bin/chat-wrapper.js jumpLevels: a program that names the messages it takes, on the device agent's road). An idle one is the wake it is
    const far = s ? !!s.host : !!ownerHostOf(cid), there = far && s && level === 'now' ? findRpcPeer(cid) || findChatJumper(cid) : null;
    if (far && !(there && there.wc.jumpLevels.includes(level))) return { ok: false, code: 'jump-unserved', why: `it runs on another machine of this hub (one paired to it, or one it reaches by ssh), and ${level === 'now' ? (s && capsOf(s.backend).peerDelivery === 'rpc-queue' ? isStarting(s) ? 'it is still starting: ask again in a moment' : 'a jump does not reach it: «now» is served there to a chat alone, whose VibeSpace process says so (one started before VibeSpace was updated does once its session was restarted)' : 'a jump does not reach it: «now» is served there only to a chat whose agent has named a message it took (vibespace-docs msg says which do)') : `a «${level}» jump does not reach that machine`} — nothing was sent; send it without --jump` };
    if (there && linkDownWord(s)) return { ok: false, code: 'jump-unserved', why: 'the connection to its machine is down right now, and a jump has to be given at once — nothing was sent; send it without --jump and it goes the way this conversation takes any message' };
    if (there && listThere(s.host) === 'nobody') return { ok: false, code: 'jump-unserved', why: `${require('../hub-act-policy.js').refusalText('hub_act_denied', { machine: machineName(s.host), kind: 'input', reason: 'nobody' })} — nothing was sent; without --jump it is posted and waits for its next turn` };   // r19549: whoever set Never meant every agent's words there
    if (!s) return { ok: true, outcome: 'idle', stopped: true };   // r12158 S1: not running here nor there — its resume owed: the level never acts
    if (s.form === 'interactive') return { ok: false, code: 'jump-unserved', why: 'it runs in a terminal that VibeSpace drives (Chat (interactive)), and what others send it waits for the next prompt its person sends: no jump reaches it — nothing was sent; send it without --jump' };   // row B-1c52: its harness row says cli-inbox, and that inbox is closed for this form
    const busy = busyOf(cid); if (busy === false) return { ok: true, outcome: 'idle' };
    // NOT KNOWN IS NOT IDLE (主开发 r19887): the level was dropped here, its message waited behind a turn that ran on, and its sender read that no turn ran. Where nobody can say, whoever can see it is handed the level: a program that reads the message at its next step,
    // or a wrapper that serves the level and looks for itself (no turn runs: the message runs as the wake it is). Nobody can: refused by name, for nothing would be stopped
    if (level === 'gap' && capsOf(s.backend).peerDelivery === 'cli-inbox') return { ok: true, outcome: 'into-turn' };
    // B-60a0 U2: its running wrapper serves the level — asked only on the lane whose frame carries one (the descriptor's 'rpc-queue': the
    // rung that writes the wrapper's own frame); the advert is the process's word, never its harness's name. r13239 (2): the rung's own predicate
    const rpc = findRpcPeer(cid);
    if (rpc && (rpc.wc.jumpLevels || []).includes(level)) return { ok: true, outcome: 'jump' };
    // B-60a0 U3: a cli-inbox conversation's RUNNING chat wrapper that adverts the level serves it by its own road (the chat-jump rung's predicate)
    const cj = rpc ? null : findChatJumper(cid);
    if (cj && cj.wc.jumpLevels.includes(level)) return { ok: true, outcome: 'jump' };
    return { ok: false, code: 'jump-unserved', why: `${busy ? 'its turn is running' : 'whether its turn is running is not known here'} and its harness cannot take a «${level}» jump yet — nothing was sent, and nothing was stopped; send it without --jump and it goes the way this conversation takes any message` };
  }

  /** One delivery attempt down the ladder. Returns {ok, lane, kind, peerName?,
   *  hostId?, reason?} — the caller decides whether a miss stashes (jobs and
   *  agent-msg both do; a future fire-and-forget source may not).
   *  opts.fromName/opts.cardText label the CHAT CARD the server renders on a
   *  successful post (2.363.0): the CLI records server-posted injections with
   *  a body-less origin (unregistered poster), so the delivery site is the
   *  ONLY party that can render the message visibly in the live window.
   *  opts.kind TYPES THE ORIGIN (2026-09-07, owner: "系统通知默认应该是steering的"):
   *    'notification' — VibeSpace itself speaking: a Background Work event, a
   *                     system notice. Nobody is waiting for a reply, so on a
   *                     harness whose notification lane is 'steer'
   *                     (backend-caps notificationDelivery) it joins the
   *                     RUNNING turn instead of becoming its own billed one.
   *    'peer'         — a human/agent message from another session (default):
   *                     it is somebody's message, it gets its own turn.
   *  The ladder only TAGS the frame — the receiving wrapper owns the lane
   *  decision, because only it knows whether a turn is running right now. */
  const NOT_RUNNING_WORDS = 'no live inbox for this conversation on any reachable machine';
  async function deliverToConversation(cid, text, opts = {}) {
    if (DELETED.isGone(cid)) return { ok: false, lane: 'message', kind: opts.kind === 'notification' ? 'notification' : 'peer', refused: 'deleted', code: 'conversation_deleted', reason: 'a person deleted this conversation' };   // row B-333c: nothing is posted, kept or tried again, and nothing starts it
    // Unknown/absent origin = 'peer', the conservative lane (an older caller
    // never silently gains the steer behaviour).
    const kind = opts.kind === 'notification' ? 'notification' : 'peer';
    // VIBESPACE SPEAKS AS ITSELF (lane S3, naive-user study 2): the CLI frames
    // every server post as "Another Claude session sent a message", so a
    // notification that did not say who it was read as a peer — the assistant
    // answered the user's own browser handback with "I received a message from
    // another Claude session". Every kind:'notification' producer's words open
    // with the ONE head here, at the ONE site they all pass (the card strips it
    // again: src/notification-senders.js noticeBody). A peer's words are theirs.
    if (kind === 'notification') text = vibespaceNoticeText(text);
    // `noWake` (Channels P3, design §9.3): deliver ONLY where it costs
    // nothing — the rpc rung's predicted-free steer into a turn already
    // running — and otherwise refuse with `refused:'no-wake'` so the caller
    // stashes for the next turn. It changes the FALLBACK, not the accounting:
    // the authorization below is still taken with a hold, because "this
    // frame joins the running turn" is a prediction the wrapper's own verdict
    // settles (settleRpcDelivery) — a wrong prediction becomes a real charge
    // through the same mechanism. claude's cli-inbox is deferred, not free,
    // so `noWake` never touches rungs 0/1/2.
    const noWake = opts.noWake === true;
    // B-8228 (主开发 r5935): A NO-WAKE DELIVERY IS NEVER PARKED FOR A RETRY — a park entry keeps no «no wake», and its retry posts at the
    // lift (or at the next start) as a turn nobody typed. The retry is dropped HERE, at the one door every caller passes: a held gate
    // answers its refusal (the caller stashes the words for the next turn), and no later caller can hand both again
    if (noWake && opts.retry) opts = { ...opts, retry: null };
    // B-60a0 (主开发 r12131): A JUMP is judged again HERE, at the one door every delivery passes, before the spend gate holds
    // anything (the route judged it before its post; the target's turn may have begun since). Refused: nothing held, nothing
    // charged — the posted message rides the target's next turn, and the sender is told so
    // r12158 M1: HERE the message is already POSTED (it rides the target's next turn) — the door's refusal has its OWN words, never the
    // route's «nothing was sent; send it without --jump» (an agent that obeyed would send it twice)
    const doorRefusal = { ok: false, lane: 'message', kind, refused: 'jump', code: 'jump-door', reason: 'by the time the jump reached it, it could not take that level (its turn had begun, or it runs elsewhere now) — the message is posted and reaches it on its next turn; nothing was billed and the level was not used' };
    let jumpServed = null;   // B-60a0 U2: the level THIS delivery hands the target's running wrapper (its advert names it; the target busy here)
    if (opts.jump != null) {
      const jv = jumpVerdict(cid, String(opts.jump));
      if (!jv.ok) return doorRefusal;
      if (jv.outcome === 'jump') {
        // 主开发 r12159 (1), A LAW OF THE ROW: a level that ACTS is never served to a sender whose fence was skipped (the target stopped at
        // the route, busy here) — the engine asks the shared Task Group at the wake itself (`jumpShared`); not shared, or not asked: refused
        // here, nothing held, the message posted for the next turn. r13016 (1): where the running wrapper serves the level by its own road,
        // EVERY level stops the running turn (the gap too, at a step's close) — so every level is fenced here
        if (opts.jumpShared !== true) return { ok: false, lane: 'message', kind, refused: 'jump', code: 'jump-door-reach', reason: 'by the time the jump reached it, its turn had begun, and a jump that stops a running turn is served only to a conversation in one of its Task Groups — the message is posted and reaches it on its next turn; nothing was billed and the level was not used' };
        jumpServed = String(opts.jump);
      }
    }
    if (inTerminal(cid)) return { ok: false, lane: 'message', kind, reason: whyInTerminal(cid), notRunning: true, inTerminal: true, ...(localSessionFor(cid) ? { asking: true } : {}), ...(opts.urgent && !noWake ? { unheard: localSessionFor(cid) ? 'slow' : 'in-terminal', urgentId: notParked(cid, { urgent: opts.urgent, producer: (opts.retry && opts.retry.producer) || null, meta: (opts.retry && opts.retry.meta) || null }, localSessionFor(cid) ? 'slow' : 'in-terminal') } : {}) };   // nothing posted, nothing charged: the caller keeps the words as for a conversation that does not run
    if (opts.urgent && !noWake) return goesUrgent(cid, parkRetry(cid, text, opts, { kind, spendReason: 'urgent', charged: null, attempt: { at: clock.now(), reason: 'urgent: onto the disk first', phase: 'spend', busy: null, late: 0, why: 'first' }, urgent: opts.urgent }));   // row B-8c64
    // THE CEILING (see the header). `spendReason` types the producer for the
    // budget's journal/inbox; jobs pass 'job-notification', agent messaging
    // 'peer-message'. An unknown/absent reason is 'peer-message', the same
    // conservative default the lane itself uses.
    const spendReason = opts.spendReason && typeof opts.spendReason === 'string' ? opts.spendReason : 'peer-message';
    let charged = null;
    if (authorizeSpend) {
      const session = localSessionFor(cid);
      // the owner-host lookup is only needed for the NAMED fallback bucket —
      // a live local session answers the question by itself
      const hid0 = session ? null : ownerHostOf(cid);
      const identity = session ? null : { key: hid0 ? 'host:' + hid0 : '__unattributed__', name: hid0 ? `conversation on ${hid0}` : 'unattributed conversation' };
      let v = null;
      try { v = authorizeSpend({ reason: spendReason, session, identity, cid, owed: opts.retry && typeof opts.retry === 'object' ? true : opts.heldMeans || false, inLine: opts.inLine === true, packs: opts.packs === true, heldSince: opts.heldSince || null }); }   // `owed` (B-b189): a caller that parks is kept for the lift, below; `heldMeans`: what becomes of one that is not, where its reason's row says otherwise
      catch (e) { log('[deliver] spend authorizer threw (refusing, the stash keeps the message):', e.message); return { ok: false, reason: 'spend authorizer failed: ' + e.message, refused: 'spend' }; } // FAIL CLOSED (P8)
      // a spend refusal is TYPED for the stash (5b ①): the caller's held
      // entry names the slot and the ceiling it hit, so the panel can say why
      if (v && v.ok === false) {
        const cap = v.why === 'hour-cap' ? v.limits?.perIdentityHour : v.why === 'day-cap' ? v.limits?.perIdentityDay : v.why === 'instance-cap' ? v.limits?.perInstanceDay : null;
        // 主开发 r16886: WHETHER A CONVERSATION RUNS IS NO FACT OF THE LEDGER'S. Where nothing runs it — no session here, no inbox, no wrapper, no
        // machine that may carry it — a held turn is answered as the ladder answers it below, for every caller that may open one: the producer's road for an ENDED
        // conversation asks the gate itself (its resume), and waits for the lift there. Parked, it fell at the lift, and nobody was resumed for it
        if (SA.hasLift(v) && !noWake && !localSessionFor(cid) && !peerReachable(cid)) return { ok: false, reason: NOT_RUNNING_WORDS, notRunning: true };
        // B-ef83 unit 1 (iv): a first try's wake the gate could not judge, for a caller that PARKS (`opts.retry`): parked by the same road
        // as a transient miss and kept for the lift (waitLift) — never stashed and lost: a wake asked in a restart's seconds had no later turn
        if (SA.hasLift(v) && opts.retry && typeof opts.retry === 'object') {
          // r4410 MUST 2: what waits on a lift for one conversation never passes the park's own cap — parked by parkRetry, whose cap
          // loop fells the OLDEST waiting past it (its words to the stash by the fall's own road), exactly as at the release. With no
          // room at all (every waiting entry a producer's held one, never the cap's victim) it is NOT parked: the release's answer
          // stands (the caller stashes, capped) — never «parked» for an entry that would fall at once (r4410 (e))
          const waitingNow = () => (retry[cid] || []).filter((x) => x && !x.inflight && !x.ho && !x.maybeDelivered);
          if (waitingNow().length < RETRY_CAP || waitingNow().some((x) => !x.waitsHeld)) {
            const at = clock.now();
            const e = parkRetry(cid, text, opts, { kind, spendReason, charged: null, attempt: { at, reason: agentSpendWords(v), phase: 'spend', busy: null, late: 0, why: 'first' }, waitsLift: { why: String(v.why), since: at, ...(v.places ? { places: v.places } : {}) } });
            if (retry[cid] && retry[cid].includes(e)) {
              saidLift([e], v.why);   // the mark rode parkRetry's one write: said, nothing written again
              return { ok: false, lane: 'message', reason: SA.isPacketWhy(v.why) ? `not woken yet — ${agentSpendWords(v)}; kept, and sent together with what else waits there` : `not woken yet — the spend gate could not judge (${v.why}); kept, asked again when it lifts`, parked: true, id: e.id, retryAt: null, ...(v.packet ? { packet: v.packet } : {}), phase: 'spend', busy: null, late: 0, waitsLift: true, refused: 'spend', why: v.why, ...(SA.isHoldWhy(v.why) ? { retryAfter: v.retryAfter || 0 } : {}) };
            }
            // B-ef83 unit 2 (a) (主开发 r4606): GONE after the park's own aside — parkRetry's asideHeld turned every other waiting entry
            // a producer's held one, so this entry was the cap's victim at once and its words went to the stash by the fall's own road
            // (its producer took them, or the park's stash): said so, `stashed`, never «parked» (r4410 (e)) and never a second stash
            const fa = fellAnswer.get(e), memOnly = !!(fa && fa.stored === false);   // U5 (r6989): the list's own answer to the fall
            // r7045 (2): said AFTER parkRetry's own write — while the park holds the copy on disk (U1: it leaves only on the list's landing) the
            // words say so, never «lost»; a park that is held or failing keeps it in memory too: the list's own words stand
            const fallWhy = memOnly ? (!retryHeld && !parkFailing ? notOnDiskWhy({ parkKeeps: true }) : fa.why) : null;
            return { ok: false, lane: 'message', reason: `fell at once — the retry park is full of held wakes; its words are in the stash${memOnly ? ` — ${fallWhy}` : ''} (the spend gate could not judge: ${v.why})`, fell: true, stashed: true, ...(fa ? { stored: !memOnly, ...(memOnly ? { storeWhy: fallWhy } : {}) } : {}), id: e.id, retryAt: null, phase: 'spend', busy: null, late: 0, refused: 'spend', why: v.why };
          }
        }
        // B-ef83 unit 2's cure (主开发 r4668, law (b) on every road): a HELD verdict's words are code-only — its detail names another
        // process's id and host (spend-authorizer's ledger-held-elsewhere), and this reason reaches a sending agent and a job's notice
        // B-b189: the pool a person is sent to rides the answer, and the places whose lift asks again (read by the retry park and the stash's hand-over)
        const no = { ok: false, reason: `spend budget: ${agentSpendWords(v)}`, refused: 'spend', why: v.why, retryAfter: v.retryAfter || 0, identity: v.identity ? { key: v.identity.key, name: v.identity.name || v.identity.key } : null, cap: Number.isFinite(Number(cap)) ? Number(cap) : null, ...(v.capUnset ? { capUnset: true } : {}), ...(v.pool ? { pool: String(v.pool).slice(0, 80) } : {}), ...(v.packet ? { packet: v.packet } : {}) };   // B-0a33 (3): an empty cap is said as itself
        return v.places ? Object.defineProperty(no, 'places', { value: v.places }) : no;   // a place can hold the hub's own id of a conversation: for the hub's own roads alone, in no copy and none that is sent (r16942)
      }
      // CHARGE WHAT YOU AUTHORIZED (r4, reproduced). `identity` is null on the
      // local-session branch, and handing that null to the charge made
      // `spend-guard.note()` run `identityOf(session)` A SECOND TIME, at charge
      // time — the one question this design exists to have exactly one answer
      // to, asked twice, with a re-point allowed in between. The rpc rung makes
      // the gap wide on purpose: the charge is DEFERRED to settleRpcDelivery,
      // up to SETTLE_TTL_MS (120 s) later, and a codex session's slot follows
      // the pool DEFAULT (the per-session pass skips codex), which the engine
      // re-decides on its 30 s timer. MEASURED with the real guard + real
      // ladder, cap 1/hour, identityOf flipping A→B across that window: three
      // deliveries authorized on A (which was debited 0, so its ceiling never
      // bound) and debited to B, which was never asked and now refuses its own
      // legitimate unattended turns. The PURE verdict already carries the slot
      // it measured — throwing it away was the whole defect.
      charged = { reason: spendReason, session, identity: (v && v.identity) || identity, hold: (v && v.hold) || null, ...(opts.urgentBy ? { by: opts.urgentBy } : {}) };
    }
    // ONE RELEASE POINT (r5, reproduced). `authorize()` HOLDS the slot it
    // authorized, and the hold binds like a charge until somebody says what
    // happened — which is what stops five deliveries dispatched in one pass
    // from all reading the same pre-charge counts (measured: 5 delivered
    // against a cap of 2, sequentially 1). Every exit that neither charged the
    // frame nor handed it to the settle queue must give the hold back, and the
    // ladder has NINE such exits plus two throwing catches: enumerating them is
    // the fragility this `finally` removes. `money.settled` is set by the
    // sites that DID take responsibility for it — `spent()`, `missed()` and the
    // predicted-free rpc branch.
    const money = { settled: !charged };
    try {
      // CHARGED WHERE THE FRAME LEAVES US. For rungs 0/1/2 that is the delivery;
      // for the rpc-queue rung the wrapper may still answer `ok:false` and the
      // caller re-stashes, so that one over-charges by one turn in the failure
      // case. Deliberate: the conservative direction for money is to assume the
      // turn happened.
      //
      // THE ONE EXCEPTION IS A DELIVERY THAT OPENS NO TURN (r2, reproduced).
      // `notificationDelivery(caps) === 'steer'` + a turn already running means
      // the wrapper folds this notification INTO that turn — it carries only
      // itself, the queue is untouched, and no second turn is billed. Charging it
      // spends the ceiling on nothing: 12 mid-turn Background Work notifications
      // exhaust one subscription's hour and the NEXT auto-resume continue — which
      // does cost money — is refused with 'hour-cap'. Everything else still
      // charges: claude's cli-inbox QUEUES a mid-turn delivery and then runs it as
      // its own billed turn (deferred, not free — src/peer-messaging.js states the
      // CLI's semantics), and a codex `peer` frame is `thread/queue/add`, which is
      // likewise its own turn afterwards. The exception is a fact about the LANE,
      // read off the caps row, never a backend id.
      // THE TURN THIS OPENS IS NOBODY'S TYPING (design-communication-panel
      // §22 D2): stamped on the live local session at every rung that hands it
      // the frame, so prompt-context can tell the next UserPromptSubmit is a
      // machine turn — its next-turn group reports ride it under the echo guard's
      // words (lane stash-any-turn: they no longer wait for the owner's own).
      const machineTurn = () => { try { const s = localSessionFor(cid); if (s) s._machineInputAt = Date.now(); } catch { } };
      // THE STAMP PRECEDES THE FRAME (lane group-report-card — reproduced on a real page: the CLI takes the inbox
      // frame and starts the turn, and that turn's UserPromptSubmit hook asks prompt-context, while `postToPeer` is
      // still waiting out its 150 ms before it resolves — the stamp `spent()` makes after the post came too late, the
      // machine turn read as the user's and was handed the next-turn group report, the woken message included). Every
      // rung that posts to a live session stamps BEFORE the post; a post that did not land gives the stamp back (only
      // if nothing stamped since), so a failed wake never holds the reports of the user's own next turn.
      const armTurn = () => {
        try {
          const s = localSessionFor(cid);
          if (!s) return () => { };
          const prev = s._machineInputAt;
          s._machineInputAt = Date.now();
          const at = s._machineInputAt;
          const notSent = TURNS.sent(s, { by: starterOf(opts, spendReason), w: spendReason, text, name: opts.fromName || null, joins: true });   // …and for the turn log: who it is from, before its program tells it by a name alone
          return () => { notSent(); if (s._machineInputAt === at) s._machineInputAt = prev; };
        } catch { return () => { }; }
      };
      const spent = () => { machineTurn(); lastPostAt.set(cid, clock.now()); if (!charged) return; money.settled = true; if (noteSpend) { try { noteSpend(charged); } catch (e) { log('[deliver] spend accounting failed:', e.message); } } };
      // B-574d (主开发 r16352): A FRAME THAT WENT AND GOT NO VERDICT KEEPS ITS ONE UNIT — it may have started a turn, and the ceiling counts a turn
      // that may have run. THE ONE CONDITION that marks it «may have been read» for its sender decides this too (delivery-wake `sentUnanswered`),
      // so the two never part: a frame refused by an answer, one whose write failed by its own error and one that never connected give the unit
      // back below. The unit alone: the floor's stamp and the machine's turn are a landed post's. A PARKED miss is not this — the park owns its hold —
      // and a try the park sends up this ladder (an owed wake for another machine) is one of many for one wake: the first with no verdict is counted, the
      // later ones are not (`opts.counted`), as in the park's own tries
      const missed = (a) => { if (charged && opts.counted !== true && sentUnanswered(a)) { money.settled = true; if (noteSpend) { try { noteSpend(charged); } catch (e) { log('[deliver] spend accounting failed:', (e && (e.code || e.name)) || 'error'); } } } return a; };
      // `kind` rides the card (S3 verify F3): a peer's card is never a VibeSpace notice, whatever its name or first sentence.
      // verify r6 (S2): `recorded` = the exact text the CLI's transcript now holds for this delivery — a first-attach rebuild
      // renders THAT record and skips the held card (normalizers.replayCard), never both; the card's own text may be a summary
      // `group` (lane group-report-card): a group WAKE's card names the sender → the group (src/group-card.js; the card door keys it)
      const cardOk = () => { try { emitPeerCard?.(cid, { fromName: opts.fromName || null, text: opts.cardText || text, recorded: text, kind, ...(opts.channel ? { channel: opts.channel } : {}), ...(opts.group ? { group: opts.group } : {}) }); } catch (e) { log('[deliver] card emit failed:', e.message); } };   // `channel` (B-c127): a channel notice's conversation — its name is the card's link
      // row B-60a0 (主开发 r19549): WHAT GOES INTO A CHAT ON ANOTHER MACHINE THROUGH ITS WRAPPER HERE IS AN ACT THERE, as a post to its CLI's inbox is, and asks the same first: that machine's «Hub automation» list (the kind «input», the
      // same words, one card, one line of its Activity). Never: whoever set that meant every agent's words there, not Claude's alone. Not asked again for words that it has let in already (`letIn`: they came back, and are handed over), but for a Never set since.
      // And its link: down, as far as is known, nothing is written or charged. The wrapper would keep the frame, and nobody could say of it whether it waits or runs. `unreachable`: a job's result is owed its wake for it, as for a machine that is away
      // → null: it goes, and `sayThere` writes the act down · the refusal
      let sayThere = () => { };
      const whoAsks = () => (require('../device-acts.js').validBy(opts.by) ? opts.by : isAttended(spendReason) ? 'human:owner' : require('../device-acts.js').bySystem(spendReason));   // …in one name on either road
      const goesThere = async (s, lane) => {
        const hid = String(s.host), over = (no) => ({ ok: false, lane, kind, hostId: hid, ...no, ...(jumpServed ? { refused: 'jump', code: no.code || 'jump-door' } : {}) });
        const away = () => (linkDownWord(s) ? over({ unreachable: true, since: Number(s._remoteState && s._remoteState.at) || null, reason: 'the connection to its machine is down right now' }) : null);
        const gone = away(); if (gone) return gone;
        let hosts = null; try { hosts = getHosts?.(); } catch { }
        const DA = require('../device-acts.js'), act = { op: 'peer-post', cid, text, by: whoAsks() };
        try { if (!await require('./hub-act-ask.js').askFirst(hosts, hid, act, { consent: opts.letIn === hid && listThere(hid) !== 'nobody' })) sayThere = () => { try { hosts?.noteAct?.(hid, DA.lineOf({ at: Date.now(), payload: act, by: act.by, ok: true })); } catch { /* the act's own line is a report */ } }; }
        catch (e) { return over({ code: (e && e.code) || 'hub_act_denied', reason: (e && e.message) || 'refused' }); }
        return away() || (jumpServed && !jumpVerdict(cid, jumpServed).ok ? doorRefusal : null);
      };
      // A MODE THAT WAS PICKED GOES FIRST: this message opens a turn, and that turn runs in what was picked before it. So it waits for the pick's own end, some seconds at the most; where that is longer it is a miss that is tried again, and nothing was written
      const modeFirst = async () => {
        const s = localSessionFor(cid); if (!modeOnItsWay(s) || await modeSettles(s, modeWaitMs)) return null;
        const reason = 'a permission mode that was picked for it has not reached its program yet: nothing was sent before it';
        if (opts.retry && typeof opts.retry === 'object') { const e = parkRetry(cid, text, opts, { kind, spendReason, charged, attempt: { at: clock.now(), reason, phase: 'mode', busy: busyOf(cid), late: 0, why: 'first' } }); money.settled = true; return { ok: false, lane: 'message', reason, parked: true, id: e.id, retryAt: e.nextAt, phase: 'mode' }; }
        return missed({ ok: false, lane: 'message', reason, phase: 'mode' });
      };
      { const no = await modeFirst(); if (no) return no; }
      // rung 1: this machine's CLI inbox registry
      let undo1 = null, notPosted = () => { };
      try {
        const look = noWake || jumpServed ? null : lookPeer(cid);   // B-60a0 U2: a served jump goes only to the wrapper that serves it
        const peer = look && look.peer;
        if (!peer && look && look.stale > 0) log(`[deliver] ${cid}: no live inbox on this machine — ${staleOnly(look)}`);
        if (peer) {
          undo1 = armTurn();
          const busy = busyOf(cid);
          notPosted = noteInboxPost(cid, { text, kind, fromName: opts.fromName || null });
          const r = await peerMsg.postToPeer(peer, text);
          if (r.ok) { spent(); cardOk(); return { ok: true, lane: 'message', kind, peerName: peer.name || null, ...(busy === true ? { intoTurn: true } : busy === null && opts.jump != null ? { turnUnknown: true } : {}) }; }   // `turnUnknown`: a jump that the program reads at its next step, if a turn runs at all · intoTurn (lane queued-is-not-woke): the CLI takes it INTO its running turn — charged as master (ruled)
          undo1(); notPosted();
          const where = `phase ${r.phase || '?'}, ${Number(r.elapsedMs) || 0} ms${Number(r.late) > 0 ? `, our loop was ${Number(r.late)} ms late` : ''}, target mid-turn: ${busy === null ? 'unknown' : busy ? 'yes' : 'no'}`;
          // THE RETRY PARK (see the header): a TRANSIENT miss while the pid still lives is parked for the caller
          // that opted in (`opts.retry`), never stashed — the park now owns the authorization hold
          if (r.transient === true && opts.retry && typeof opts.retry === 'object' && peerMsg.findPeer(cid)) {
            const e = parkRetry(cid, text, opts, { kind, spendReason, charged, attempt: { at: clock.now(), reason: r.reason, phase: r.phase || null, busy, late: Number(r.late) || 0, why: 'first' } });
            money.settled = true;
            log(`[deliver] local peer post to ${peer.socketPath} failed: ${r.reason} (${where}) — parked for retry at ${new Date(e.nextAt).toISOString()} (${e.id}; the next turn end posts it sooner)`);
            return { ok: false, lane: 'message', reason: r.reason, parked: true, id: e.id, retryAt: e.nextAt, phase: r.phase || null, busy, late: Number(r.late) || 0 };
          }
          // "not running" is said ONLY when no record passes (re-judged after the miss — the CLI may have exited between the
          // lookup and the post); a record that still passes refused with its own socket, which is NOT "not running"
          let verdict = '';
          if (!r.transient) {
            let again = null;
            try { again = lookPeer(cid); } catch { again = null; }
            verdict = again && again.peer ? ` — the socket refused the post, though a registration still passes its identity check (pid ${again.peer.pid}${again.peer.identity ? `, ${again.peer.identity}` : ''}${again.why ? `; ${again.why}` : ''})`
              : again && again.stale > 0 ? ` — the socket is not served: ${staleOnly(again)}`
                : ' — the socket is not served: the conversation is not running';
          }
          log(`[deliver] local peer post to ${peer.socketPath} failed: ${r.reason} (${where})${verdict}`);
          return missed({ ok: false, lane: 'message', reason: r.reason, phase: r.phase || null, busy, ...(r.transient ? {} : { notRunning: true }) });
        }
      } catch (e) { if (undo1) undo1(); notPosted(); return { ok: false, reason: e.message }; }
      // rung 1.5: backend-declared RPC lane (REGISTRY-gated: capsOf(backend)
      // .peerDelivery === 'rpc-queue', never a backend-id branch — a third
      // backend claims this lane by declaring the cap + serving the contract).
      // The wrapper owns the app-server connection: idle ⇒ it starts a billed
      // turn (claude-inbox parity), busy ⇒ thread/queue/add runs it after the
      // current turn. The frame carries fromName + cardText (P1, design-
      // harness-plugins §1): the WRAPPER records the user message with a
      // `webui_peer` marker built from them and the codex normalizer renders
      // THAT record as the labelled peer card — live (buffer) and on rebuild
      // (rollout twin, marker-blind dedup). Deliberately NO cardOk() here,
      // unlike the other lanes: ① the record already renders, so an in-memory
      // card on top would double-render live; ② a stdin write succeeding is not
      // a delivery — the wrapper may still report ok:false, which re-stashes
      // and re-renders at drain, so a card emitted now would be a phantom.
      { const at = findRpcPeer(cid), no = at && at.s.host ? await goesThere(at.s, 'rpc-queue') || await modeFirst() : null; if (no) return no; }
      const rpc = findRpcPeer(cid);   // (looked for anew: the owner may have been asked for a minute)
      if (rpc) {
        // The PREDICTION (see `spent`): this frame joins the turn already running
        // and opens none. It is only a prediction — the turn can end between this
        // check and the wrapper's RPC, and a review/compact turn is not steerable
        // — so the wrapper's own `peer_message_result{mode}` SETTLES it: a steer
        // that fell back to 'queued'/'turn' is charged then (settleRpcDelivery).
        // ROW B-8c64: WHAT ITS SENDER CALLS URGENT JOINS THE TURN THAT RUNS, whoever wrote it, by the lane a notice takes (its frame goes as one). A program that
        // cannot be steered, or an older wrapper, puts it behind that turn: the answer says so (`queued`), and nobody calls it heard before a turn has taken it.
        const urgentHere = !!opts.urgentBy && !jumpServed && rpc.s._isStreaming === true, steers = notificationDelivery(capsOf(rpc.s.backend)) === 'steer', rides = urgentHere && steers && rpc.wc.notificationSteer ? 'notification' : kind;
        const steerLane = rides === 'notification'
          && steers
          && !!rpc.s._isStreaming && !(urgentHere && !rpc.wc.notificationSteer);
        // THE OLD-WRAPPER SKEW (B-d963, the owner saw two queued). The lane
        // above is the HARNESS's; THIS process may predate it — a wrapper
        // spawned before the verb table (its sidecar names no `queueVerbs`)
        // answers a notification frame with thread/queue/add, a BILLED turn
        // after the running one. Its own advert is read BEFORE the write
        // (wrapperCaps, never a version number) and the miss is TYPED so the
        // caller stashes: the notification then rides the next prompt and the
        // drain site renders its chat card. Only while a turn runs — an idle
        // old wrapper opens a turn exactly as a new one does. The hold goes
        // back in `finally` (no frame, no turn).
        if (steerLane && !rpc.wc.notificationSteer) {
          return { ok: false, lane: 'rpc-queue', kind, refused: 'wrapper-no-steer', reason: "this session's agent predates notification steering — delivering now would queue a billed turn after the running one; held for the conversation's next prompt (restart the session to receive notifications mid-turn)" };
        }
        const steersIntoRunningTurn = steerLane;
        // no free lane right now ⇒ noWake refuses here rather than opening a
        // turn (the frame is not written; the hold goes back in `finally`)
        if (noWake && !steersIntoRunningTurn) return { ok: false, lane: 'rpc-queue', reason: rpc.s._isStreaming ? 'this message would not join the running turn — a delivery now would open a billed turn after it' : TF.unread(rpc.s) ? 'whether a turn runs there cannot be told right now — a delivery now may open a billed turn' : 'no turn is running to join — a delivery now would open a billed turn', refused: 'no-wake' };
        // a bound on a money record refuses at the send, by name (round 2) — before any frame, the hold given back in `finally`
        const queuedFull = !steersIntoRunningTurn && TF.mayRun(rpc.s) ? queued.full(cid) : null;
        if (queuedFull) return { ok: false, lane: 'rpc-queue', kind, refused: 'queued-full', reason: queuedFull };
        // r13239 (3): THE TRY HOLDS THE WRITE ALONE — what follows a WRITTEN frame can never hand the message on again (a throw in its
        // bookkeeping fell through to the door's refusal, or on the plain road to the next rung: one message, two deliveries)
        let written = false;
        try {
          rpc.s.pty.write(JSON.stringify({ type: 'peer-message', text, fromName: opts.fromName || null, cardText: opts.cardText || null, kind: rides, ...(opts.channel ? { channel: opts.channel } : {}), ...(opts.group ? { group: opts.group } : {}), ...(jumpServed ? { jump: jumpServed, jumpId: opts.jumpId != null ? String(opts.jumpId).slice(0, 80) : null } : {}) }) + '\n');   // B-60a0 U2: the level and the posted message's own id, only where its wrapper serves it
          written = true;
        } catch (e) { log('[deliver] rpc-queue write failed (falling through): ' + e.message); }
        if (written) {
          const afterWrite = (what, fn, fallback = null) => { try { return fn(); } catch (e) { log(`[deliver] rpc-queue: the ${what} after a written frame failed (${(e && (e.code || e.name)) || 'an error'}) — the frame stands, nothing is handed on`); return fallback; } };   // r13244: by its code, else its name — never its message
          sayThere();
          afterWrite('turn log', () => TURNS.sent(rpc.s, { by: starterOf(opts, spendReason), w: spendReason, text, name: opts.fromName || null, rides: steersIntoRunningTurn }));
          afterWrite('sent record', () => { require('./sent-record.js').noteFor(rpc.s, { text, kind: rides === 'notification' ? 'notice' : 'peer' }); });   // B-9a2e: the rpc-queue road's own record (a codex rollout keeps no peer mark) — VibeSpace's own notice is a notice, never a peer's frame   // `group`: the wrapper's marker carries it (lane group-report-card) — an older wrapper ignores it and draws the fromName card
          // EVERY frame joins the settle queue, charged or not — the wrapper
          // answers in write order, so a queue holding only the predicted-free
          // ones would hand this frame's answer to the next frame's entry.
          // the settle queue now owns this hold: it is charged when the wrapper
          // says the frame opened a turn after all, and released when it confirms
          // the steer — so the money is NOT settled here, it is handed on
          if (steersIntoRunningTurn) { machineTurn(); money.settled = true; afterWrite('settle note', () => noteFrameWritten(cid, charged, null, { text, digest: queued.digestOf(text), kind, fromName: opts.fromName || null, since: Number.isFinite(rpc.s._turnOpenedAt) ? rpc.s._turnOpenedAt : null, peerName: rpc.s.name || null, holder: rpc.wc && rpc.wc.pid ? String(rpc.wc.pid) : null, home: homeOf(rpc.s), waitKey: `${rpc.s.backend || 'claude'}:${cid}`, parts: opts.parts || null, idsAtWrite: queued.idsNow(cid) }, text)); }
          else if (TF.mayRun(rpc.s)) {
            // IN A TURN, or nobody can tell (lane queued-is-not-woke, law 1): the wrapper QUEUES this frame behind the running turn — said as
            // waiting, the group's mark held, the charge OWED until a turn carries it (or released when it is handed back)
            machineTurn(); lastPostAt.set(cid, clock.now()); money.settled = true;
            const since = Number.isFinite(rpc.s._turnOpenedAt) ? rpc.s._turnOpenedAt : null;   // the turn it waits behind (acp-events / codex-events stamp it)
            const qe = afterWrite('queued note', () => queued.noteWritten(cid, { charged, text, kind, fromName: opts.fromName || null, mark: opts.wakeMark || null, marks: opts.wakeMarks || null, since, peerName: rpc.s.name || null, holder: rpc.wc && rpc.wc.pid ? String(rpc.wc.pid) : null, home: homeOf(rpc.s), waitKey: `${rpc.s.backend || 'claude'}:${cid}`, ...(jumpServed ? { jump: { level: jumpServed, sender: opts.fromName ? String(opts.fromName).slice(0, 200) : 'another session', from: opts.jumpFrom || null } } : {}) }));   // the hold becomes the RESERVATION; the holder = the wrapper process that took it (round 2)
            afterWrite('settle note', () => noteFrameWritten(cid, null, qe ? qe.id : undefined, null, text));
            return { ok: true, lane: 'rpc-queue', kind, steered: false, queued: true, since, queuedId: qe ? qe.id : null, peerName: rpc.s.name || null, ...(jumpServed ? { jumpHanded: jumpServed } : {}) };
          }
          else { spent(); afterWrite('settle note', () => noteFrameWritten(cid, null, null, null, text)); }
          return { ok: true, lane: 'rpc-queue', kind, steered: steersIntoRunningTurn, peerName: rpc.s.name || null, ...(jumpServed ? { jumpHanded: jumpServed } : {}) };
        }
      }
      // B-60a0 U3 (主开发 r13948 / r13950): THE CHAT-JUMP RUNG — a Claude conversation whose RUNNING chat wrapper adverts the level (its own
      // side file's caps.jumpLevels) takes the jump by that wrapper's road: ONE `peer-message` frame with the level and the posted record's
      // id, written into the wrapper — never also its CLI inbox (rung 1 skipped a served jump above: the message rides the jump frame
      // ALONE). The target is busy here (the verdict served the level): the frame waits for the stop, so its money is the queued road's
      // own — the authorization becomes the RESERVATION (queued.noteWritten), settled by the wrapper's `peer_result` (the claude reader
      // feeds it, as acp-events does): carried when the frame's turn starts (ONE billed turn), returned when it is handed back. Claude's
      // CLI echoes no stdin prompt, so the live card is this rung's (cardOk); the transcript's own record of the frame is told by the
      // sent record (kind 'peer', both spellings: the wrapper writes the agent's line before the words when its jump stopped a turn).
      { const at = jumpServed ? findChatJumper(cid) : null, no = at && at.s.host ? await goesThere(at.s, 'chat-jump') || await modeFirst() : null; if (no) return no; }
      const cj = jumpServed ? findChatJumper(cid) : null;
      if (cj && cj.wc.jumpLevels.includes(jumpServed)) {
        const queuedFull = queued.full(cid);
        if (queuedFull) return { ok: false, lane: 'chat-jump', kind, refused: 'queued-full', reason: queuedFull };
        let written = false;
        try {
          // r13987 road (a): a KILL carries the hub's own ask rules as DATA (src/agent-tool-rules.js) — the restart's one builder places them by its own mode
          const asks = jumpServed === 'kill' ? (() => { const AT = require('../agent-tool-rules.js'); return { rules: AT.claudeAskRules(), modes: [...AT.ASK_RULE_MODES], allow: AT.claudeAllowRules() }; })() : null;
          cj.s.pty.write(JSON.stringify({ type: 'peer-message', text, fromName: opts.fromName || null, cardText: opts.cardText || null, kind, jump: jumpServed, jumpId: opts.jumpId != null ? String(opts.jumpId).slice(0, 80) : null, ...(asks ? { asks } : {}) }) + '\n');
          written = true;
        } catch (e) { log('[deliver] chat-jump write failed: ' + e.message); }
        if (written) {
          const afterWrite = (what, fn, fallback = null) => { try { return fn(); } catch (e) { log(`[deliver] chat-jump: the ${what} after a written frame failed (${(e && (e.code || e.name)) || 'an error'}) — the frame stands, nothing is handed on`); return fallback; } };
          sayThere(); machineTurn(); lastPostAt.set(cid, clock.now()); money.settled = true;
          const since = Number.isFinite(cj.s._turnOpenedAt) ? cj.s._turnOpenedAt : null;
          const sender = opts.fromName ? String(opts.fromName).slice(0, 200) : 'another session', from = opts.jumpFrom || null;   // the wrapper's own spelling of the sender; `from`: its conversation
          afterWrite('turn log', () => TURNS.sent(cj.s, { by: starterOf(opts, spendReason), w: spendReason, text, name: opts.fromName || null }));
          afterWrite('sent record', () => { const SRD = require('./sent-record.js'); SRD.noteFor(cj.s, { text, kind: 'peer' }); SRD.noteFor(cj.s, { text: `${jumpHead(jumpServed, sender)}\n${text}`, kind: 'peer' }); });
          // r13973 J6: ONE CARD A MESSAGE — its live card is drawn when a turn CARRIES the frame (queued.onCarried, below), never at this
          // write: a jump that never runs is handed back and its words drawn once, by the drain of the turn that carries them
          const qe = afterWrite('queued note', () => queued.noteWritten(cid, { charged, text, kind, fromName: opts.fromName || null, mark: opts.wakeMark || null, since, peerName: cj.s.name || null, holder: cj.wc && cj.wc.pid ? String(cj.wc.pid) : null, waitKey: `${cj.s.backend || 'claude'}:${cid}`, jump: { level: jumpServed, sender, from }, card: { cardText: opts.cardText || null, channel: opts.channel || null, group: opts.group || null } }));
          afterWrite('settle note', () => noteFrameWritten(cid, null, qe ? qe.id : undefined));
          return { ok: true, lane: 'chat-jump', kind, steered: false, queued: true, since, peerName: cj.s.name || null, jumpHanded: jumpServed };
        }
      }
      // B-60a0 U2: a jump its wrapper serves that the rpc rung did not take (its frame not written) is refused here by the door's own
      // words — never handed on as a plain message in its place (the message is posted and rides the next turn)
      if (jumpServed) return doorRefusal;
      // rung 2: the owning machine's daemon posts to ITS local registry
      if (noWake) return { ok: false, reason: 'no free lane for this conversation — a delivery now would open a billed turn', refused: 'no-wake' };
      const hid = inboxHostOf(cid);
      let undo2 = null; notPosted = () => { };
      if (hid) {
        try {
          const hosts = getHosts?.();
          // BOUNDED connect (review-caught): plain device() rides the full
          // ~2.7min retry ladder on a down host — a send request must fall to
          // the stash rung honestly instead (the background connect still heals).
          const as = whoAsks();
          const dm = await (hosts.deviceBounded ? hosts.deviceBounded(hid, 6000, { by: as }) : hosts.device(hid, { by: as }));   // row B-0577: the way there in the same name as the message
          undo2 = armTurn();
          // lane device-act-audit: the sender when the caller names it (vibespace-msg: agent:<cid>), else the delivery's own reason — a reason only a
          // person's press selects (`attended`) is the person's act there (row B-1bcc)
          // B-95fc U2: a hand-over to a conversation just resumed THERE (opts.inboxWaitMs) — the machine waits for its own inbox, then
          // posts once; one authorization and one charge either way, and a wait that ran out charges nothing (undo2, the ladder's finally)
          const waitMs = Number.isFinite(opts.inboxWaitMs) && opts.inboxWaitMs > 0 ? opts.inboxWaitMs : 0;
          notPosted = noteInboxPost(cid, { text, kind, fromName: opts.fromName || null });   // its wrapper is here, and says of a cut there what it says of one here
          const r = await dm.peerPost({ cid, text, by: as, ...(waitMs ? { waitMs } : {}) });
          if (r && r.ok) { remoteEnded.delete(cid); unreachable.delete(hid); clearAway(cid); }   // B-95fc U1: it runs there again (B-2566: its machine answered for it — the held wake's word)
          if (r && r.ok) { spent(); cardOk(); return { ok: true, lane: 'remote-message', kind, peerName: r.peerName || null, hostId: hid, ...(Number.isFinite(r.waited) ? { waited: r.waited } : {}) }; }
          undo2(); notPosted();
          if (r && r.code === 'inbox_not_open') return { ok: false, lane: 'remote-message', hostId: hid, code: 'inbox_not_open', reason: String(r.reason || 'its inbox did not open on that machine') };
          if (r && r.code === 'registry_unread') { sayUnread(hid, r.reason); return { ok: false, lane: 'remote-message', hostId: hid, code: 'registry_unread', reason: String(r.reason || 'its machine could not read its conversations\' registry') }; }   // B-95fc follow-up: said by name — never «not running», never «its inbox did not open»
          // B-95fc U1: THE MACHINE ANSWERS FOR ITS OWN INBOX — asked only of an agent that advertises peer-state (an older one never: an
          // unknown op hangs; its road stays as today, said once); the miss is «not running» ONLY on its reply that the conversation
          // runs nowhere there — never a machine that could not be reached, never a CLI still starting
          const there = r && /no live inbox/.test(String(r.reason || '')) ? await remoteStateOf(dm, cid, hid) : undefined;
          if (there && there.live === false) { remoteEnded.delete(cid); remoteEnded.set(cid, { at: clock.now(), hostId: hid }); if (remoteEnded.size > 500) remoteEnded.delete(remoteEnded.keys().next().value); return { ok: false, lane: 'remote-message', hostId: hid, reason: (r && r.reason) || 'no live inbox for this conversation on that machine', notRunning: true, remoteEnded: true }; }
          return { ok: false, lane: 'remote-message', hostId: hid, reason: (r && r.reason) || 'remote daemon could not reach the inbox' };
        } catch (e) {
          if (undo2) undo2(); notPosted();
          // capability gate / daemon down — an honest miss, the stash covers it. B-6721: a request that LEFT and never got its
          // answer — the hub's own request timeout, a link lost — may have been posted by the device: `unanswered` says so to its
          // caller; never a capability gate, a policy refusal or an error the device ANSWERED (nothing was posted: round w8g2bt5bs)
          const unanswered = !!undo2 && !!e && (e.code === 'link_lost' || e.message === 'peer-post timeout');
          // B-2566's remainder: no handle at all (nothing posted) on a machine the list calls offline — UNREACHABLE: typed «not running»
          // (the park keeps what is owed and holds it until the machine replies), its own word beside it (never an ended conversation)
          const away = !undo2 ? markUnreachable(hid) : null;
          if (away) return { ok: false, lane: 'remote-message', hostId: hid, reason: e.message, notRunning: true, unreachable: true, since: away.since };
          return missed({ ok: false, lane: 'remote-message', hostId: hid, reason: e.message, ...(unanswered ? { unanswered: true } : {}) });
        }
      }
      const live = liveWithoutLane(cid);
      if (live) return { ok: false, reason: live };   // RUNNING, so never `notRunning` (lane agy-peer-wake): the stash keeps it for the next turn
      return { ok: false, reason: NOT_RUNNING_WORDS, notRunning: true };   // typed: the conversation is not running (lane notify-retry — `not-reachable` is reserved for an agent that did not accept)
    } finally {
      // …AND THIS IS THE ONLY PLACE IT IS GIVEN BACK. `money.settled` is raised
      // by the sites that took responsibility for the hold — `spent()` (it
      // became a turn), `missed()` (it may have become one) and the predicted-free
      // rpc branch (the settle queue owns it now). Everything else — the local peer post that failed, the remote
      // daemon that could not reach the inbox, the "no live inbox anywhere"
      // stash, and both throwing catches — authorized a turn that never
      // happened, and a hold nobody gives back refuses real turns for its whole
      // TTL. Enumerating those exits is the fragility this `finally` removes.
      // It stays INSIDE deliverToConversation on purpose: the rungs must sit in
      // the same function as the gate, which is what test-spend-paths' §2
      // per-site census measures (a helper the gate merely calls is exactly the
      // shape it exists to catch).
      if (!money.settled && charged && charged.hold && releaseSpend) {
        try { releaseSpend(charged); } catch (e) { log('[deliver] releasing the spend hold failed:', e.message); }
      }
    }
  }

  // THE STASH AS AN OWED WAKE'S STORE (a channel receipt the pace held, sign-in off): the entry waits in the stash — its reach
  // gate, its clear, the prompt's drain and a hand-over all stand — and the park owes the ONE wake; the frame takes it out
  registerOwedWake('stash-wake', {
    // B-f276 1a (the read's should): its receipt KEPT by the gate (its reach cannot be judged now) ⇒ held — set aside on every road (the
    // not-running fall, the no-inbox miss, the bound), never only at the render; it goes once the gate hands the receipt over
    held(cid, e) { const ref = e && e.meta && e.meta.ref; if (!ref || stashEntries(cid).some((x) => x && x.ref === ref)) return false; if (isHeld() && !(stash[cid] || []).some((x) => x && x.ref === ref)) return true;   /* r3663 (2): its entry may wait in the unread list — unknown is held, never «carried» */ return (stash[cid] || []).some((x) => x && x.ref === ref && isKept(cid, x)); },
    render(cid, e) {
      const same = stashEntries(cid).filter((x) => x && e.meta && x.ref === e.meta.ref);
      const ent = same.find((x) => !x.ho);
      if (!ent) return same.length ? { wait: 'a hand-over is carrying it' } : null;   // gone = a prompt or a hand-over carried it; claimed = one is on its way, its miss would give it back
      const kind = ent.kind === 'peer' ? 'peer' : 'notification';
      const body = `VibeSpace held this wake for the wake pace:\n\n${ent.text}`;
      // ONE ROAD (acceptance r1, D2, measured: the turn this frame opens drained the same entry while the post sat in its 150-ms grace — the words twice, two cards): the frame CLAIMS it, invisible to a drain until the post settled; a miss gives it back
      const release = claimStash(cid, [ent], `owed:${e.id}`);
      return { text: kind === 'notification' ? vibespaceNoticeText(body) : body, kind, fromName: ent.fromName || null, cardText: ent.text, landed: async () => { drainStash(cid, new Set([ent])); }, release };
    },
    fell: () => true,   // the stash already holds it, the receipt's own card says so
    goes: (to, e) => !(stash[e.cid] || []).some((x) => x && e.meta && x.ref === e.meta.ref),   // row B-8893: with the entry it wakes for (the list goes first)
  });
  /** WHAT STOPS A WAKE OF THIS CONVERSATION FROM FIRING AT ALL → {cause, why} (its cause from the ONE list, its own words), or null when one could (P13): a reachable inbox, wrapper or owning machine, or a live session whose CLI may be back in a moment. A live session the lane cannot reach mid-session says so, never «not running» (acceptance r5, P18: the agy-peer-wake invariant). THE GATE: `parkOwedWake` asks it, so every park does; the doors that must speak before they park ask it too */
  function wakeBlock(cid) {
    try {
      if (peerReachable(cid)) return null;
      const live = liveStateOf(cid);
      if (live) return live;
      const s = localSessionFor(cid);
      if (!s && inTerminal(cid)) return { cause: 'not-running', why: TERMINAL_WHY };   // (one in doubt runs: a wake of it is set aside until its machine has answered, heldWhy)
      // B-cd4b (主开发 r587): a restored survivor whose batched attach still waits (`_attachPending`, src/server/boot-restore.js) is
      // RUNNING — counted live here, never «not running»; the send the wake leads to attaches it (or names why it could not)
      return s && (s.pty !== null || typeof s._attachPending === 'function') ? null : { cause: 'not-running', why: 'not running' };
    } catch { return null; }
  }
  function peerReachable(cid) {
    try { if (peerMsg.findPeer(cid)) return true; } catch { }
    { const r = findRpcPeer(cid); if (r) return !(r.s.host && linkDownWord(r.s)); }   // (one whose link is down takes none now: the look at what waits for it goes on, and none of it counts as a miss)
    return !!inboxHostOf(cid); // a remote owner MAY be reachable — optimistic preview, the ladder decides for real
  }
  /** THE LADDER AS EVERY PRODUCER CALLS IT (B-574d, 主开发 r15568 (1)): a delivery refused ONLY because the spend ledger's own write has not
   *  landed, and which the park did not keep, waits for that landing — a few milliseconds on a storage that answers — and goes through the
   *  WHOLE ladder again (its jump, its gate, its rungs judged anew), once a landing, never by a timer. Past the bound, or at once while
   *  that write FAILS, the refusal is the answer and its caller stashes the words, as at every other hold. The park's own retry
   *  (the inner function) never waits here: its mark is its road. `atLanding: false` = its caller asks again at the landing BY ITSELF (the
   *  stash's hand-overs) or waited for it BEFORE it took what it delivers (a connection's wake: spend-guard whenLedgerHasRoom): a claim, a
   *  posting mark or a frame already rendered is never held through the wait — a hub stopped in it would read «it may have landed» at its
   *  next start, and a «Clear content…» pressed in it would not reach the frame. The words of a waiting delivery are in memory alone: the
   *  stop ends the waits first (endLandingWaits) and waits for these as for a post in flight, so each caller reaches its stash before the
   *  last flush; a hub KILLED in that wait loses them, as it does a post on its way.
   *  B-54e3 c3a (M4): so does one refused for what the hub knows of who pays, or for the turn before it on its account: the lift of its own conversation, as long.
   *  Past it the words go to the stash as ever, and what its caller files there is OWED TO THAT LIFT (`lift` of its miss: the stash hands it over once, by itself,
   *  src/server/stash-handover.js). `owesLift` (主开发 r18187): its caller has others behind it — a channel conversation's one chain, which a person's own press stands on
   *  too, a list it walks — so that lift is not waited for HERE: the answer is given at once and the words are owed (the ledger's milliseconds are waited out). Not where
   *  the caller keeps such a wake itself (`parksPicture`: a group's), and never one that may wake nobody (`noWake`): it can start no turn, so it waits for no account, and
   *  a lift would start the turn it was not to start — its words wait for the next prompt at once, as at a yes that finds no turn to join */
  async function deliverAtLanding(cid, text, { atLanding = true, parksPicture = false, owesLift = false, ...opts } = {}) {
    const SG = require('./spend-guard.js'), from = Date.now();
    let r = await deliverToConversation(cid, text, opts);
    let whose = cid; const left = () => (!atLanding || !whose || !r || r.ok !== false || r.refused !== 'spend' || r.parked || r.fell ? 0 : r.why === 'ledger-unwritten' || (SA.isPictureWhy(r.why) && !parksPicture && !owesLift && opts.noWake !== true) ? from + SG.LEDGER_WAIT_MS - Date.now() : 0);
    if (!(left() > 0)) return r;
    // row B-8893: its conversation may go on under another id in that wait, and somebody open the earlier one again: each further call is to the one these words are for. Which that is cannot be asked: the refusal is the answer
    const again = () => { const began = beganOf(cid); whose = began !== null && began <= opts.since ? cid : follows.nameNow(cid, opts.since); return whose ? deliverToConversation(whose, text, opts) : r; };
    const p = (async () => { while (left() > 0 && await SG.whenItLifts(r, left())) r = await again(); })();
    retryInFlight.add(p);
    try { await p; } finally { retryInFlight.delete(p); }
    return r;
  }

  /** …and for a producer that takes its wake off a list ON DISK before it delivers (a connection's, spend-guard whenLedgerHasRoom): it waits HERE first for
   *  the turn before it on the account, or for a reading of who pays, by the gate's own answer to a question that holds nothing and starts nothing — `ms` at the
   *  most (0: asked once) → false while that is still what it waits for */
  async function whenItsTurn(cid, spendReason, ms = null, { inLine = false } = {}) {   // `inLine`: one of a person's press of many (spend-guard authorize)
    const SG = require('./spend-guard.js'), s = authorizeSpend ? localSessionFor(cid) : null;
    const v = s ? await SG.askAtLandings(() => { try { return authorizeSpend({ reason: spendReason, session: s, identity: null, cid, hold: false, inLine }); } catch { return null; } }, ms === null ? SG.NEXT_WAIT_MS : ms) : null;
    return !(v && v.ok === false && SA.isPictureWhy(v.why));
  }

  /** a press that wakes many (a connection's approval): does this one have to wait on its account for the turn before it (spend-guard `linesUp`)? One nobody can judge does not */
  const waitsInLine = (cid) => { const s = typeof linesUp === 'function' ? localSessionFor(cid) : null; try { return !!s && linesUp(s) === true; } catch { return false; } };

  /** WHAT THE USER PRESSES OR WRITES FOR A CONVERSATION THAT ITS TEAM HOLDS ENDS THAT HOLD FIRST, as a line typed to it does: it goes by the program's own inbox, where its wrapper cannot tell the user's from another agent's, and would stop it
   *  (src/program-hold.js). So the hold is over, and its wrapper has heard so, before the words go. Whoever is not held costs one look → null | the refusal, where that end could not be written */
  async function endsHold(cid) {
    const p = (() => { try { const K = require('./member-holds.js').shared(); return K ? K.personWrote(localSessionFor(cid) || null, cid) : null; } catch { return null; } })(); if (!p) return null;
    let r = null; try { r = await p; } catch { r = null; } if (r && (r.ok || r.code === 'not_held')) return null;
    log(`[deliver] ${cid}: the user's press waits for nothing, but the hold of its team could not be ended: nothing was sent`);
    return { ok: false, lane: null, refused: 'hold', reason: 'it is on hold in its team, and the end of that could not be written: nothing was sent, try again in a moment' };
  }
  /** …AND AS THEY REACH IT: when it was entered goes along, for the park and for what its caller files when it misses (missOf) */
  async function deliverDated(cid, text, { owesLift = false, ...opts } = {}) {
    const since = follows.stamp(cid, clock.now()), wall = follows.stamp(cid, Date.now()); let r = null;
    const reason = opts.spendReason || 'peer-message', stays = opts.noWake !== true && SA.isAttended(reason) ? await endsHold(cid) : null; if (stays) return stays;   // the user pressed it, or wrote it: its hold is over first
    const packs = opts.noWake !== true && opts.jump == null && (SP.goesInPackets(reason) || SA.isUrgent(reason));   // row B-8c64: every caller of these keeps what a full limit refuses — in the park, in the group's own, or in the stash, owed to its lift
    try { r = await deliverAtLanding(cid, text, { ...opts, owesLift, since, ...(packs ? { packs } : {}) }); return r; }
    finally {
      const lift = r && r.refused === 'spend' && (SA.isPictureWhy(r.why) || SA.isHoldWhy(r.why) || (packs && SA.isCapWhy(r.why) && r.places)) && !r.parked && !r.fell && !opts.parksPicture && opts.noWake !== true && (owesLift || opts.atLanding !== false) ? { why: r.why, places: r.places || null } : null;
      if (!(r && r.ok)) noteMiss(cid, text, since, wall, { from: opts.fromName, ended: !!(r && r.notRunning && !r.parked), lift, starter: whoseWords(opts, reason) }); postOver(cid, since);
    }
  }

  return {
    retryHeldState: () => (retryHeld ? { ...retryHeld } : null), _retryReading: () => retryReading,   // B-f276's remainder: the park held unread (a copy), its read again in flight
    urgentWake, urgentParked: () => Object.values(retry).flatMap((q) => q.filter(calls)), onPlain: (fn) => { plainHands.add(fn); return () => plainHands.delete(fn); }, urgentBehind: putBehind, onUrgentBehind: (fn) => { behindHands.add(fn); return () => behindHands.delete(fn); }, onUnheard: (fn) => { unheardHands.add(fn); return () => unheardHands.delete(fn); }, capAgain, onPacket: (fn) => { packetHands.add(fn); return () => packetHands.delete(fn); },   // row B-8c64
    deliverToConversation: deliverDated, whenItsTurn, waitsInLine, jumpVerdict, peerReachable, liveForWake, unreachableOf, machineAwayOf, machineNameOf: machineName, pairingOf: (hid) => pairingOf(hid).reply, stashFor, stashSlot, slotHolders, drainStash, stashCount, stashPeek, stashHealth, onStash,   // stashPeek: COPIES (the engine's boot reconcile); stashHealth: is the file current (withdraw r5); onStash: the ref'd entries' events (stashed / drained / evicted / unwritten)
    takeTold,   // B-574d: what a record of delivery names leaves the list at a start
    dropConversation,   // row B-333c: it is deleted
    droppedOf, takeDroppedAgent, seenDropped,   // r10175 (3): the drops at the cap — the agent's line, the person's count
    noteLoadGone,   // r13238 (2): a Codex load that ENDED without landing (its cause; the session's end on each road) — its frames' entries given back now
    noteLoadLanded,   // r13019 / r13025: a Codex resume landed (codex-events' «loaded» record, with ITS session) — the frames that session's load held count their settle bound from now
    stashEntries, stashHas, stashKeptCount, rejudgeKept, heldWhyOf, claimStash, claimedCount, restoreStash, registerFrameRestorer, restoreFrame, releasedAtBoot, flush: flushAtStop, holdOwes,
    // r3003 (a): the stash's hold — its facts (null: read), the person's words, a torn lift's copy and its instant, one read again
    stashHeld: () => { const h = heldHold(); return h ? h.held() : null; }, stashUnreadWords: () => { const h = heldHold(); return h ? h.words() : null; }, stashTorn: () => stashHold.torn(), stashTornAt: () => tornAt, stashReadAgain, stashRefusal: (what) => (heldHold() || stashHold).refusal(what),
    stashTornActed: (cid) => tornAway || tornActed.has(cid), tornSeen: () => { tornAway = true; }, placeless, putAway,   // row B-5e94
    onStashLift: (fn) => { if (typeof fn !== 'function') return () => { }; liftListeners.add(fn); return () => liftListeners.delete(fn); },
    // r3988 (A): the stash's own word that an entry is IN THE FILE (the last write that landed held it), and who hears a write land after none did
    stashOnDisk, whenStashLanded, whenStashOnDisk, whenRetryOnDisk, clearLanding, onStashLanded: (fn) => { if (typeof fn !== 'function') return () => { }; landListeners.add(fn); return () => landListeners.delete(fn); }, capUnclaimed, redactStash, registerRedactor, registerStashJudge,   // stashEntries: the SAME objects; claimStash / claimedCount: the hand-over's claim (a full drain leaves a claimed entry in place; the `ho` stamp is on disk); restoreStash / restoreFrame: a frame that came back is its original entries
    registerStashGate,   // verify r3 (lane channel-threads): a producer re-asks, at every read, whether an entry's `about` still reaches its conversation
    settleRpcDelivery,   // the wrapper's own peer_message_result settles a predicted-free steer
    // lane queued-is-not-woke (law 1): the wrapper's queue and turn edges, and a queued frame handed back — read off its records
    // fresh: the wrapper's own dated listing (round 4) — the only queue listing that can prove a frame did not run
    noteQueueItems: (cid, items, opts = {}) => { checkHolder(cid); queued.noteQueue(cid, items, holderOf(cid) || undefined, { fresh: !!(opts && opts.fresh), read: !!(opts && opts.read), keeps: !!(opts && opts.keeps), home: homeOf((opts && opts.session) || localSessionFor(cid)), stash: heldBackStash(cid) }); }, notePromptCut, noteProgramRests: inboxRests, noteProgramAnew: (cid) => { inboxPosts.delete(cid); }, noteTurnStarted: (cid) => { checkHolder(cid); queued.noteTurnStarted(cid); if (tornAt != null && !tornActed.has(cid)) { tornActed.add(cid); stashChanged(cid); } /* (d), row B-5e94: this conversation's next turn, also where nothing waits for it and so nothing is drained */ clearEndedAnswer(cid); for (const fn of turnStartListeners) { try { fn(cid); } catch (e) { log('[deliver] a turn-start listener threw:', e.message); } } },
    keepsLifts: (fn) => { liftKeeper = fn; }, waitsForLift: (sid) => { try { return !!(sid && liftKeeper && liftKeeper(sid)); } catch { return false; } },   // round 893: does this entry of the stash still wait for one? (its keeper's memory: nothing behind a restart)
    onLiftOwed: (fn) => { liftOwedListeners.add(fn); return () => liftOwedListeners.delete(fn); },   // B-54e3 c3a: a stored entry whose delivery was refused only for now → (cid, { why, places, sid })
    onTurnStarted: (fn) => { turnStartListeners.add(fn); return () => turnStartListeners.delete(fn); }, onProcessGone: (fn) => { processGoneListeners.add(fn); return () => processGoneListeners.delete(fn); }, noteConversationEnded: (cid, why) => { lateStarts.delete(cid); return queued.dropConversation(cid, why); }, onQueuedDropped: (fn) => queued.onDropped(fn), noteTurnEnded: (cid) => queued.noteTurnEnded(cid),
    noteHandedBack: (cid, text, reason, maybe, first) => queued.noteHandedBack(cid, text, reason, heldBackStash(cid), maybe, first) || noticeCame(cid, text, maybe), onCarried: (fn) => queued.onCarried(fn), onHandedBack: (fn) => queued.onHandedBack(fn),
    // B-0ec4: a frame its sender takes back (queued-wakes takeBack), what the wrapper answered to a queue edit, and the parked wakes of a message taken back
    takeQueued: (cid, mark, how) => { checkHolder(cid); return queued.takeBack(cid, mark, how); }, onQueuedTaken: (fn) => queued.onTaken(fn), queuedTakenLanded: (id) => queued.takenLanded(id), noteQueueOp: (cid, r) => queued.noteQueueOp(cid, r), withdrawOwed,
    queuedEntries: (cid) => queued.entriesFor(cid),
    queuedFileState: () => queued.fileState(), onQueuedFileState: (fn) => queued.onFileState(fn), queuedSetAside: () => queued.setAside(),   // B-e3fe follow-up: an unread msg-queued.json is said in For you, with the person's «set it aside»
    noteProcessGone, noteAttached, sweepQueued, handOutUnlisted,   // round 2: the wrapper gone ⇒ the HUB hands back; a (re)attach ⇒ the hub ASKS for the queue
    // row B-8893: the move itself (src/server/waiting-follow.js) with what else stands under a conversation's id (`followWith`: the hand-over's marks), and what an id is called now
    setNames: (n) => follows.setNames(n), followNames: (o) => follows.follow(o), followSoon: () => follows.followSoon(), followWith: (k) => follows.add(k), nameNow: (cid, at) => follows.nameNow(cid, at), stamp: (cid, now) => follows.stamp(cid, now),
    parkOwedWake, registerOwedWake, registerWakePacer, owedEntries, waitOver, wakeBlock, fellOwed, fellOwedPart,
    parkEndedWake, registerEndedWake, endedCaseOf, readoptSettled, noteLateWake, forgetLateStart, endedEntries, endedAnswerOf, refusedAloneCids, stashCids, retryWaitingCount, markEndedPosting, markEndedResumed,   // piece 7: a wake owed to an ENDED conversation — a rung of the park, handed to the hub's resume line
      // lane paced-wake-retry: a wake the pace refused is owed — parked for the window's end
    onRetry, onTurnEnd, noteTurnEnd, onTurnFailed, noteTurnFailed, retryPeek, retryEntries, noteRetryUnanswered, retryTake, registerRetryJudge, holdRetryProducer, claimRetry, retryCount, RETRY_STEPS_MS, RETRY_MAX_MS, RETRY_MAX_ATTEMPTS, RETRY_FLOOR_MS, RETRY_CAP, closeRetries, releaseParkedHolds, settleRetries, retryInFlightCount, armStashHandover, handoverArmed, takeArmedHandover, sincePost,   // R3: the hand-over a turn end runs for what the prompt could not carry   // THE RETRY PARK (lane notify-retry): a transient local miss on a live pid, retried at the turn end + on the backoff, ONE authorization
    _unsettledCount: (cid) => (unsettled.get(cid) || []).length,
    // exposed for the stash-drain sites: a drained message enters the agent's
    // context invisibly — the drain site emits the same card the live lanes do
    emitPeerCard: (cid, card) => { try { emitPeerCard?.(cid, card); } catch { } },
  };
}

module.exports = { create };
