'use strict';
/**
 * DELIVERIES RESUME THEIR ADDRESSEE — PURE (the manager design's piece 7, lane paced-wake-retry; 主开发 2026-11-17).
 *
 * THE RULE (the owner NARROWED it, 主开发 2026-11-17 04:56Z, from a fleet user's worry — a FORGOTTEN background task waking a
 * conversation that person had ended, and spending without that person knowing):
 *   1. a conversation a RESTART ended (its kept record says `dead-socket-at-boot`) — a delivery resumes it (this replaces
 *      «Resume all»);
 *   2. a conversation ended ON PURPOSE (a person's Terminate, an agent's end verb — ALIKE) — resumed ONLY when the DELIVERING
 *      job or schedule carries the person's GRANT («may wake its conversation when that conversation was ended on purpose»;
 *      GRANT_FIELD on the job row, default no, written only through the person's doors — 主开发 05:02Z: the person says it ONCE
 *      per job or schedule and it holds, never a card per ending). Without it the delivery WAITS. No record, or any other end
 *      ⇒ it waits (unknown is not a restart). A peer's wake resumes only a restart-ended conversation.
 *
 * WHY: agents register jobs, schedules and reminders in the product; until this piece their result or reminder reached only a
 * conversation that was RUNNING — the ladder typed the case «not running» and stashed it (src/server/conversation-deliver.js),
 * which is the whole reason a fleet user pressed «Resume all» to stay reachable.
 *
 * THE RUNG, NOT A SECOND QUEUE: the words are stashed exactly as before (durable, both stores); the conversation is then owed ONE
 * wake — an owed entry in the ladder's own retry park (`held.why: 'ended'`, beside the pace's `'paced'`), one per conversation
 * however many deliveries wait. Its attempt, finding no live inbox, goes to piece 4's ONE LINE (src/server/resume-line.js: at
 * most two starts at a time) instead of falling «not running». At its start the GATE below runs before anything spawns.
 *
 * This module is the arithmetic only: which delivery owes a wake (`owesWake`), how the conversation ended and what that allows
 * (`endedHow`, `endedRule`), the person's grants as the Terminate confirm lists them (`wakeChoiceRows`), the gate's order
 * and answer (`gate`), the resume verb's rules as a delivery reads them (`deliveryResumeVerdict`), and the words each party is
 * told (`senderWords`, `journalWords`, `waitingRow`, `resumedLine`, FRAME_TAIL). No clock, no store, no I/O.
 */
const R = require('./resume-line.js');

/** THE REASONS A WAKE OF AN ENDED ADDRESSEE MAY PASS UNDER — the producers' OWN, never a new one (the brief: «no new spend
 *  reason»): a job's result / a schedule's reminder → 'job-notification'; an agent's message to ONE addressee with a wake →
 *  'peer-message'. A person's For-you answer resumes through its own attended road (src/server/inbox-reopen.js), not here. */
const WAKE_REASONS = Object.freeze(['job-notification', 'peer-message']);

/** The kinds of a job event that RESUME its owner (the brief's list): a result (done / failed / out of memory), a missed one-time
 *  schedule, a task a machine restart interrupted (until this piece that told nobody), and a schedule's reminder (with its one
 *  catch-up fire after a restart). …And whatever its sender calls urgent (row B-8c64, 主开发 r19590), to the job's own owner: under the reason of a job's notice, asked of the gate as an urgent one. */
const JOB_KINDS = Object.freeze(['result', 'missed', 'interrupted', 'reminder']);

/**
 * DOES THIS DELIVERY OWE ITS ENDED ADDRESSEE A WAKE? `d` = { producer: 'jobs' | 'groups' | 'channel' | 'outbox' | 'handback' |
 * 'retry' | …, kind (jobs: one of JOB_KINDS | 'subscriber'), wake (an agent message's own --wake), addressees (how many members the
 * wake names), archived }. Owed is not resumed: HOW the conversation ended decides at the line (`endedRule`).
 * → { owe: true, reason } | { owe: false, code } — `code` says which of the brief's «only waits» it is; the sender is told it.
 */
function owesWake(d = {}) {
  const x = d || {};
  if (x.archived === true) return { owe: false, code: 'archived' };
  if (x.producer === 'jobs') {
    if (x.kind === 'subscriber') return { owe: false, code: 'subscriber_copy' };
    return JOB_KINDS.includes(x.kind) || x.urgent === true ? { owe: true, reason: 'job-notification' } : { owe: false, code: 'not_a_result' };
  }
  if (x.producer === 'groups') {
    if (x.wake !== true) return { owe: false, code: 'no_wake' };
    return Number(x.addressees) === 1 ? { owe: true, reason: 'peer-message' } : { owe: false, code: 'fan_out' };
  }
  if (x.producer === 'channel') return { owe: false, code: 'channel' };
  return { owe: false, code: 'only_waits' };
}

/**
 * THE RESUME VERB'S RULES, AS A DELIVERY READS THEM — piece 4's own, UNCHANGED (主开发 12:46Z, MUST 1 — money: a wake authorises
 * ONE turn, a goal runs many: a codex thread with an active goal continues by itself the moment it is resumed, before the
 * hand-over takes its hold, and claude's goal continues from its Stop hook after the counted turn — none of those turns is a row
 * of the spend table). An active goal, a CLI timer mark, an unknown goal on a harness that continues by itself, archived, «needs a
 * page»: the words WAIT and the ended row says why (a person resumes it).
 * → { ok: true } | { ok: false, code, why }
 */
function deliveryResumeVerdict(facts = {}, harness = {}) {
  const v = R.resumeVerdict(facts, harness);
  // A DELIVERY RESUMES ONLY A KIND IT CAN HAND ITS WORDS TO (主开发 2026-11-20 04:07Z): a kind whose own row takes no message
  // mid-session is never reopened by a delivery — the words stay stashed for its next prompt, said as stashed
  if (v.ok && harness && harness.midSession === false) return { ok: false, code: 'no_mid_session', why: 'its agent takes no message mid-session — the words wait for its next prompt' };
  return v.ok ? { ok: true } : { ok: false, code: v.code, why: v.why };
}

/** the kept record's reason a RESTART wrote (src/server/boot-restore.js STOP_DEAD_SOCKET — a record with no reason predates the
 *  field and was written by that same road: boot-restore's stoppedSessions reads it so) */
const RESTART_REASON = 'dead-socket-at-boot';
const ENDED_REASON = 'ended';   // piece 3's reason for an end on purpose, beside `endedBy`
const AFTER_ERROR_REASON = 'exited-after-error';   // B-882d: the process ended by itself after the vendor's error ended its turn (src/server/boot-restore.js)
const BY_ITSELF_REASON = 'exited-by-itself';   // B-882d's wider gap (主开发 r9145 / r9147): its process ended BY ITSELF while the hub ran — how (its code, its signal, or «not known») and when (src/server/boot-restore.js STOP_EXITED_BY_ITSELF)
/** the words toward an AGENT of how it ended by itself (主开发 r9147 (5)): ONLY the facts — the code or the signal, and the time (UTC, the record's
 *  own instant); never a line its CLI printed (the record's `detail` is the person's, drawn on the page only) and no new text of a CLI at all */
function byItselfWhy(b, at) {
  const x = b && typeof b === 'object' ? b : {};
  const when = Number(at) > 0 ? new Date(Number(at)).toISOString().replace(/\.\d{3}Z$/, 'Z') : 'at a time not known';
  const how = typeof x.signal === 'string' && /^SIG[A-Z0-9]{1,12}$/.test(x.signal) ? `signal ${x.signal}` : Number.isInteger(x.code) ? `exit code ${x.code}` : 'how is not known';
  return `it ended by itself (${how}, ${when})`;
}
const MAY_RUN_REASON = 'may-run';   // B-0bd4 U2 (主开发 r7574 (b)): not stopped — its CLI may still run on its machine (boot-restore STOP_MAY_RUN)
/** THE GRANT, on a job or schedule row (the jobs engine's record): true = it may wake its owner conversation when that conversation
 *  was ended on purpose. Absent = no. */
const GRANT_FIELD = 'wakesEndedOwner';
/** a plain agent token's write of the grant, refused BY NAME — naming the doors that exist TODAY (主开发 12:46Z: until the
 *  proposal card's tip exists beside this one, no word promises a card; that unit adds the propose sentence with its bound door) */
const GRANT_REFUSAL = 'refused: an agent cannot set wakesEndedOwner (may this job wake its conversation after that conversation was ended on purpose) — the person sets it (the Terminate confirm, the job\'s row in Background Work), or a manager key holding the verb jobs.wakeGrant; or propose it to the person: vibespace-job propose-wake <id> "one sentence why" (one card, one press approves; you read the answer at your next turn)';
// …at a REGISTRATION no job id exists yet: the recipe that works there is the registration's own flag (the cure's law 9)
const GRANT_REFUSAL_CREATE = 'refused: an agent cannot set wakesEndedOwner when it registers a job — propose it to the person instead: add --propose-wake "one sentence why" to the same command (one card, one press approves; you read the answer at your next turn)';

/**
 * HOW IT ENDED, from the kept record's meta (`m` = boot-restore keptRecordOf(key).meta, or null when nothing was kept):
 * → { kind: 'restart' | 'person' | 'agent' | 'unknown', at, by, name, why? }
 * The comparison is on the reason's VALUE (the design: never «it has a sentence»). `endedBy` is piece 3's (its lane writes it).
 */
function endedHow(m = null) {
  if (!m || typeof m !== 'object') return { kind: 'unknown', at: null, by: null, name: null, why: 'no record of how it ended was kept' };
  const reason = m.stopReason == null ? RESTART_REASON : String(m.stopReason);
  const at = Number(m.stoppedAt) || null;
  if (reason === RESTART_REASON) {
    // B-882d (主开发 r7847 (b)): a dead run's record whose OWN facts could not be read at the boot (a read that failed, bytes that did not
    // parse, no answer within the probe's bound) — how it ended is NOT KNOWN: nothing starts it by itself
    if (m.deadFacts === 'unread') return { kind: 'unknown', at, by: null, name: null, why: 'its run\'s own wrapper file could not be read at the boot — how it ended is not known' };
    return { kind: 'restart', at, by: null, name: null };
  }
  // B-882d (主开发 r7552): its record states the vendor's error (another party's words, bounded) and how many such exits since a turn of
  // it ended well — a record that does not state its count is «not known», never guessed
  if (reason === AFTER_ERROR_REASON) {
    const a = m.afterError && typeof m.afterError === 'object' ? m.afterError : null;
    const count = a && Number.isInteger(a.count) && a.count >= 1 ? a.count : null;
    if (!count) return { kind: 'unknown', at, by: null, name: null, why: 'its record of an exit after the vendor\'s error states no count' };
    // r7701 (2): STARTED — the wake road marks the record (durably) before its ONE start; a marked record that stands again means its run
    // ended by some road (seen or not — a hub that was down sees no teardown) before any turn of it ended well
    return { kind: 'after_error', at, by: null, name: null, count, started: Number.isFinite(Number(a.startedAt)) && Number(a.startedAt) > 0, error: String(a.error || '').slice(0, 300) };
  }
  // B-882d's wider gap: HOW it ended by itself, from its record — it waits until it is resumed (nothing starts it by itself, nothing is billed)
  if (reason === BY_ITSELF_REASON) return { kind: 'by_itself', at, by: null, name: null, why: byItselfWhy(m.byItself, at) };
  if (reason === MAY_RUN_REASON) { const k = m.mayRun && typeof m.mayRun === 'object' ? m.mayRun : {}; return { kind: 'may-run', at, by: null, name: null, pid: Number.isSafeInteger(k.pid) && k.pid > 0 ? k.pid : null, machine: k.machine ? String(k.machine) : (m.host ? String(m.host) : null) }; }   // B-0bd4 U2
  const e = m.endedBy && typeof m.endedBy === 'object' ? m.endedBy : null;
  if (reason === ENDED_REASON) return { kind: e && e.kind === 'agent' ? 'agent' : e && e.kind === 'person' ? 'person' : 'on_purpose', at, by: e && (e.actorId || e.by) ? String(e.actorId || e.by) : null, name: e && e.name ? String(e.name) : null };   // piece 3's endedBy {kind, actorId, name}
  return { kind: 'unknown', at, by: null, name: null, why: `its record says «${reason}», not a restart` };
}

/** who ended it, in the words the journal and the sender read (agent-facing English; the page renders its own) */
function whoEnded(how) {
  if (!how) return 'someone';
  if (how.kind === 'person') return 'a person (Terminate)';
  if (how.kind === 'agent') return how.name ? `the agent «${how.name}»` : 'an agent';
  if (how.kind === 'on_purpose') return 'a person or an agent (the record does not say which)';
  return 'an unknown cause';
}

/**
 * WHAT HOW-IT-ENDED ALLOWS, for the deliveries an owed wake carries (`deliveries` = the park entry's `metas`, each a job's with
 * `jobId` and — read from the job's row AT THE LINE, never at the park — `granted`; a peer's carries `gid`).
 * → { ok: true, rule: 'restart' | 'granted', jobs: [granted job ids] } | { ok: false, code, why }
 *   restart     ⇒ every owed delivery resumes it, no grant needed (rule 1);
 *   on purpose  ⇒ (a person's Terminate or an agent's end, ALIKE) only a delivering job or schedule carrying the GRANT (rule 2) —
 *                 a peer's wake never;
 *   unknown     ⇒ never: it waits (unknown is not a restart).
 */
function endedRule(how, deliveries = []) {
  const h = how || endedHow(null);
  if (h.kind === 'restart') return { ok: true, rule: 'restart', jobs: [] };
  // B-882d: ONE start by a waiting delivery after the vendor's error; it ended the same way again before a turn of it ended well ⇒ none
  if (h.kind === 'after_error') {
    if (h.count === 1 && !h.started) return { ok: true, rule: 'after-error-once', jobs: [] };
    // r7701 fresh read 6/7: MARKED but not seen ending again — how its run ended is NOT KNOWN (a hub that was down, a start that never ran,
    // or it runs now under another window): its own words, true in each case — never «it stopped again»
    if (h.count === 1 && h.started) return { ok: false, code: 'after_error_started', why: 'it may have been started once after the vendor\'s error — nothing waiting starts it again; resume it yourself if it is not running' };
    // r7701 (4): words toward an AGENT (the sender's refusal, the job's journal) carry the code's sentence, never the vendor's own words
    return { ok: false, code: 'stopped_again', why: 'it stopped again before any turn of it ended well, after the vendor\'s error had stopped it — resume it yourself; nothing waiting starts it again' };
  }
  if (h.kind === 'person' || h.kind === 'agent' || h.kind === 'on_purpose') {
    const jobs = [...new Set((deliveries || []).filter((d) => d && d.jobId && d.granted === true).map((d) => String(d.jobId)))];
    if (jobs.length) return { ok: true, rule: 'granted', jobs };
    return { ok: false, code: 'ended_on_purpose', why: `it was ended on purpose by ${whoEnded(h)}, and what is waiting does not have the person's permission to wake it` };
  }
  // B-882d's wider gap (主开发 r9147 (5)): it ended BY ITSELF — refused under a code of its own, its words the facts only (exit code or signal, when)
  if (h.kind === 'by_itself') return { ok: false, code: 'ended_by_itself', why: `${h.why || 'it ended by itself'} — it waits until it is resumed` };
  // B-0bd4 U2 (主开发 r7574 (b), bound 2): THE MAY-RUN MARK — never woken (a start beside a writer that may live is two writers): it waits, in the mark's words
  if (h.kind === 'may-run') return { ok: false, code: 'may_run', why: `it was not stopped: ${h.pid ? `pid ${h.pid}` : 'its agent CLI'} on ${h.machine || 'its machine'} may still be running it — it waits until a Resume there is admitted (that pid read gone; a look first: only this conversation\'s agent CLI is ever ended)` };
  return { ok: false, code: 'ended_unknown', why: `${h.why || 'how it ended is not known'} — it waits until it is resumed` };
}

/** row B-8656 (主开发 r18506; the owner, 2026-12-27: what was started before a clear stays with the conversation before it, and no turn begins by itself): ITS WINDOW WENT ON WITHOUT IT. Nothing that waits for it starts it, no
 *  job and no schedule with the person's grant either, whatever an earlier end left on record. The code (src/server/cleared-line.js leftSince) → the words toward an agent and the journal */
const LEFT_WHY = Object.freeze({ cleared: 'a person cleared this conversation; what waits for it is there when somebody opens it', went_on: 'its terminal went on with another conversation; what waits for it is there when somebody opens it' });

/**
 * THE ROWS THE PERSON'S DOORS LIST (the Terminate confirm, the proposal card — 主开发 05:02Z): `facts` = one per registered job or
 * schedule, as the jobs engine hands them ({id, label: the engine's ONE accessor's name (jm.labelOf — never a record's raw name,
 * test-architecture §93), schedule?, nextFireAt?, grant}) → [{ id, name, kind: 'schedule' | 'job', nextAt, grant }], soonest
 * next fire first, none last. `grant` = the STORED grant (default false).
 */
function wakeChoiceRows(facts = []) {
  const rows = (facts || []).filter((f) => f && f.id).map((f) => ({ id: String(f.id), label: String(f.label || f.id), kind: f.schedule ? 'schedule' : 'job', nextAt: Number(f.nextFireAt) || null, grant: f.grant === true, by: f.grant === true && f.grantBy ? { kind: f.grantBy.kind === 'key' ? 'key' : 'person', name: f.grantBy.name || null, at: Number(f.grantBy.at) || null } : null }));
  rows.sort((a, b) => (a.nextAt == null) - (b.nextAt == null) || (a.nextAt || 0) - (b.nextAt || 0) || a.label.localeCompare(b.label));
  return rows.map(({ label, ...r }) => ({ ...r, name: label }));   // the row's `name` IS the accessor's label (§93: no record name is read here)
}

/**
 * THE GATE, IN ORDER, at the wake's turn on the line — BEFORE anything spawns (the design «Deliveries to an ended conversation»):
 *   0. the conversation can be resumed by a delivery at all (`verdict` = deliveryResumeVerdict);
 *   0b. HOW IT ENDED allows it (`ended` = endedRule: a restart, or a delivering job carrying the person's grant — else it waits, said);
 *   1. WHO PAYS can be named (`identity` — the guard refuses an identity it cannot name: its own fail-closed rule);
 *   2. the account it would bill is NOT at its limit (`limit` = the pool engine's quotaVerdictFor: {usable, blockedUntil}) —
 *      otherwise it WAITS and the row says until when (a judge's break: thirty chains coming back into a limit would arm a
 *      continue each and could no longer be ended);
 *   3. the spend guard, as a PROBE that takes no hold, under the delivery's OWN reason (`probe` = authorize({hold:false})).
 * → { go: true, rule } | { go: false, code: piece 4's verdict code (goal_active · timer_marked · goal_unknown · archived ·
 *   needs_a_page) | 'ended_on_purpose' | 'ended_unknown' | 'identity' | 'limit' | 'spend', why, until? }
 */
function gate({ verdict = null, ended = null, identity = null, limit = null, probe = null } = {}) {
  const v = verdict || { ok: true };
  if (!v.ok) return { go: false, code: v.code || 'cannot_resume', why: v.why || v.code || 'it cannot be resumed without a page' };
  const e = ended || endedRule(null);
  if (!e.ok) return { go: false, code: e.code || 'ended_unknown', why: e.why || 'how it ended is not known' };
  if (!identity || !identity.key) return { go: false, code: 'identity', why: 'the account its next turn would bill cannot be named' };
  if (limit && limit.unread === true) return { go: false, code: 'limit_unread', why: limit.why || 'its account\'s limit could not be read' };   // a reading that FAILED — never a turn on a guess (no reading at all stays the guard's)
  if (limit && limit.usable === false) return { go: false, code: 'limit', why: 'its account is at its limit', until: Number(limit.blockedUntil) || null };
  if (!probe || probe.ok !== true) return { go: false, code: 'spend', why: (probe && (probe.reason || probe.why)) || 'the spend ceiling refused this turn' };
  return { go: true, rule: e.rule || null };
}

/** The hand-over's own last sentence for a resumed addressee (the design, word for word): the agent learns why it is running. */
const FRAME_TAIL = 'This conversation had been ended and was resumed to hand you this. Background tasks and timers it had before are gone.';

/** WHAT THE SENDER IS TOLD (the design) — the SENDER is an agent (a job's owner hears its own job; a peer hears its send's
 *  answer), so these are agent-facing words, never through the dictionaries (CLAUDE.md i18n: t() is for chrome a person reads).
 *  `outcome` = 'resuming' | 'owed' (judged at the line by how it ended) | 'refused' | 'failed' | an owesWake `code` (it only
 *  waits). → the sentence */
function senderWords(outcome, { why = '', count = 0, ended = null } = {}) {
  if (outcome === 'owed' && ended) return owedWords(ended);
  switch (outcome) {
    case 'resuming': return 'the conversation was ended — it is being resumed and gets this as a turn';
    case 'owed': return 'the conversation was ended — if it was resumed under another id since, nothing is started for this: write to the one that goes on; if a restart ended it, it is resumed and gets this as a turn; if it was ended on purpose, this waits for its next turn; if a person cleared it, nothing starts it, and this is there when somebody opens it';
    case 'unreachable': return 'the machine this conversation runs on cannot be reached — this is kept and goes out when it replies';   // B-2566's remainder
    case 'refused': return `the conversation was ended — it was not resumed (${why || 'refused'}); this waits for its next turn`;
    case 'failed': return `the conversation was ended — the resume failed (${why || 'unknown'}); this waits for its next turn`;
    case 'fan_out': return `${Number(count) || 0} member(s) are ended; this rides their next turn`;
    case 'archived': return 'the conversation is archived; this waits until it is un-archived and runs again';
    default: return 'the conversation is ended; this waits for its next turn';
  }
}

/** WHICH CASE HOLDS for one that wakes a conversation which has ended (row B-bb2e, 主开发 r18514): asked as its wake is parked, by the very questions that its start is asked by at the line (src/server/delivery-wake.js owedCaseOf), in their
 *  order. `archived` · `went`: wentOnOver's answer · `left`: src/server/cleared-line.js leftSince's code · `how`: endedHow's. → { is, why? }, or null: not known now, and the sender hears all the cases. A person's grant is a job's, never a
 *  message's (endedRule) */
function owedCase({ archived = false, went = null, left = null, how = null } = {}) {
  if (archived === true) return { is: 'archived' };
  if (went) return went.code === 'id_changed' ? { is: 'moved' } : went.outcome === 'refused' ? { is: 'waits', why: went.why } : null;
  if (left) return Object.hasOwn(LEFT_WHY, left) ? { is: left } : null;
  const r = endedRule(how, []); if (r.ok) return { is: r.rule === 'restart' ? 'restart' : 'once' };
  return r.code === 'ended_on_purpose' ? { is: 'on_purpose' } : { is: 'waits', why: r.why };
}
/** …and its words. The wake of one that a restart ended may wait for hours (a limit, a hold), and somebody may resume it by hand under another id meanwhile: that alone is said beside it */
const FIRST = 'should somebody resume it under another id before that, write to the one that goes on';
function owedWords({ is, why = '' }) {
  switch (is) {
    case 'archived': return senderWords('archived');
    case 'moved': return 'the conversation was ended and resumed under another id since — nothing is started for this: write to the one that goes on';
    case 'restart': return `a restart ended the conversation — it is resumed and gets this as a turn; ${FIRST}`;
    case 'once': return `the conversation ended after its vendor's error — it is resumed once more and gets this as a turn; ${FIRST}`;
    case 'on_purpose': return 'the conversation was ended on purpose — this waits for its next turn';
    case 'cleared': return 'a person cleared the conversation — nothing starts it, and this is there when somebody opens it';
    case 'went_on': return 'the terminal of the conversation went on with another one — nothing starts it, and this is there when somebody opens it';
    case 'waits': return `the conversation is not running: ${why || 'how it ended is not known'}`;
    default: return senderWords('owed');
  }
}

/** THE JOB JOURNAL's wake line — the `wake` lane, carrying the conversation's link (the person opens it from the Delivery log). */
function journalWords(outcome, { why = '' } = {}) {
  if (outcome === 'resuming') return { lane: 'wake', ok: true, key: 'resumed its ended owner to deliver this', params: {} };
  return { lane: 'wake', ok: false, key: 'its owner is ended and was not resumed: {why}', params: { why } };
}

/** THE ROW, THE BAR AND THE SIDEBAR CARD of an ended conversation with words waiting (the design): «{n} notices are waiting for it»,
 *  and after a refused wake «{n} notices are waiting — not resumed: {why}» (a limit says until when through `until`, an epoch the
 *  PAGE renders in the viewer's zone). n = 0 ⇒ null (nothing is drawn). */
function waitingRow(n, refusal = null) {
  const count = Number(n) || 0;
  if (count <= 0) return null;
  if (!refusal) return { key: '{n} notices are waiting for it', params: { n: count } };
  if (refusal.code === 'limit' && refusal.until) return { key: '{n} notices are waiting — not resumed: its account is at its limit until {when}', params: { n: count }, until: refusal.until };
  return { key: '{n} notices are waiting — not resumed: {why}', params: { n: count, why: refusal.why || '' } };
}

/**
 * RULE 3 — EVERY WAKE BY A DELIVERY IS SEEN: the line the resumed conversation's window shows until somebody has seen it (row B-ae0a:
 * src/server/delivery-wake-line.js; no For-you item per wake). `what` = the names of what resumed it (a job's or schedule's name; a peer's name), `at` = the
 * instant (the PAGE renders it in the viewer's zone), `by` = who GRANTED it when the conversation was ended on purpose (the
 * job row's wakeGrantBy: {kind: 'person' | 'key', name}) — the line names it (主开发 05:13Z). → { key, params, at, by? } | null
 */
function resumedLine(what = [], at = null, { by = null, afterError = false } = {}) {
  const shown = shownNames(what);
  if (!shown || !Number(at)) return null;
  // B-882d: the ONE start a waiting delivery may make after the vendor's error — said as that, with what happens next
  if (afterError) return { key: 'Started {when} after the vendor\'s error to deliver: {what} — once; if it stops the same way again, only your Resume starts it', params: { what: shown }, at: Number(at), afterError: true };
  if (by && by.kind === 'person') return { key: 'Resumed {when} to deliver: {what} — you allowed it', params: { what: shown }, at: Number(at), by: { kind: 'person' } };
  if (by && by.kind === 'key') return { key: 'Resumed {when} to deliver: {what} — allowed by the key «{by}»', params: { what: shown, by: String(by.name || by.by || 'a key') }, at: Number(at), by: { kind: 'key', name: by.name || null } };
  return { key: 'Resumed {when} to deliver: {what}', params: { what: shown }, at: Number(at) };
}

/** …the names in it: three, each once, and how many more there are (`of` = how many it is about, where two may have one name, or one has none; every one of them: the sheet a press on the line opens, src/server/delivery-wake-line.js) */
function shownNames(what = [], of = 0) {
  const names = [...new Set((what || []).map((x) => String(x || '').trim()).filter(Boolean))], shown = names.slice(0, 3), more = Math.max(names.length, of) - shown.length;
  return shown.length ? shown.join(', ') + (more > 0 ? ` +${more}` : '') : '';
}

/** the BARE peer frame's lead (the sender's and the group's names — peer-chosen words: the hand-over BELTS them at the frame) */
function peerLead(fromName) { return `${String(fromName || '').trim() || 'an agent'} sent it a message with a wake`; }

/** RULE 3 when the hand-over is refused or fails AFTER the resume (主开发 12:46Z): the now-live conversation says why — the words
 *  wait for its next turn. → { key, params, at, refused: {code} } (the page words the code) */
function resumedRefusedLine(what = [], at = null, { code = 'handover_failed', why = '' } = {}) {
  return { key: 'Resumed {when} to deliver: {what} — but the hand-over was refused: {why}', params: { what: shownNames(what) || '—', why: String(why || '').slice(0, 200) }, at: Number(at) || null, refused: { code } };
}

/** THE ONE CONDITION of «it was sent, and nobody can say whether it was read» (主开发 r16352): a post whose frame WENT and got no verdict — its
 *  write timed out on this machine (after the connect: src/peer-messaging.js), or a paired machine's answer was lost. `r` = the ladder's
 *  answer. It decides the MARK on the job notices the frame carried (jobs.js `heldOf` / `noteUnanswered`); whoever counts the turn such a
 *  frame may have started asks it too, so the two cannot part. A PARKED answer is not this: the retry park posts it again by its own table. */
function sentUnanswered(r) { return !!r && r.ok !== true && r.parked !== true && (r.unanswered === true || (r.phase === 'write' && r.reason === 'timeout')); }
/** MAY THE AGENT HAVE READ A PARKED ENTRY ALREADY — a try of its own went and got no verdict (its attempt row says so: `sentUnanswered`), or a
 *  hand-over's frame that carried it did (`unanswered` on the entry) — and the mark it then carries wherever it is taken to: the ladder's park
 *  and the jobs' own list read the one rule here */
function mayHaveRead(e) { return !!e && (e.unanswered === true || (Array.isArray(e.attempts) && e.attempts.some((a) => sentUnanswered(a)))); }
function readMark(e) { return mayHaveRead(e) ? { maybeDelivered: true, unanswered: true } : {}; }

/** WHICH LINE MAY BE A REPEAT, in the agent's own text (a frame that carries several, a prompt's list): from the entry's held record, by its cause.
 *  Before, only a card for the person said it. `partly`: a wake whose words are read anew at each try — what came since is news */
function repeatMark(held) { return !held || held.maybeDelivered !== true ? '' : held.partly === true ? '(part of it may have reached you already) ' : held.unanswered === true ? '(sent before, no answer came back) ' : '(may have reached you already) '; }

/** row B-8893: THE REFUSALS AN ENDED ROW SAYS ALSO WITH NO COUNT. The conversation goes on under another id, or may: what was sent to it is in its message group, or moved with the change, so under the
 *  old id nothing waits that could be counted — and a person looking at the earlier row still has to learn why nothing started it (主开发 r16961 (c)). */
const SAID_ALONE = new Set(['id_changed', 'id_not_shown', 'still_runs_there', 'look_unheard',   // (the last two, row B-de11: a program that VibeSpace does not know runs it, or nobody could look)
  'mode_not_known', 'no_mode_fits', 'agent_off', 'team_here_only', 'not_ready', 'settings_not_allowed', 'settings_unread', 'lead_in_terminal', 'set_by_person']);   // (row B-5418: a member of a team that a message of the team did not start, src/team-opening.js WAKE_CODES: the message is in its group)

module.exports = { owedCase, LEFT_WHY, SAID_ALONE, sentUnanswered, mayHaveRead, readMark, repeatMark, WAKE_REASONS, peerLead, resumedRefusedLine, JOB_KINDS, RESTART_REASON, ENDED_REASON, AFTER_ERROR_REASON, BY_ITSELF_REASON, GRANT_FIELD, GRANT_REFUSAL, GRANT_REFUSAL_CREATE, owesWake, endedHow, endedRule, whoEnded, wakeChoiceRows, deliveryResumeVerdict, gate, FRAME_TAIL, senderWords, journalWords, waitingRow, resumedLine, shownNames };
