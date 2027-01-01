'use strict';
/**
 * DELIVERIES RESUME THEIR ADDRESSEE — ORCH (the manager design's piece 7, lane paced-wake-retry; 主开发 2026-11-17). The PURE
 * arithmetic is src/delivery-wake.js; the owed wake itself is a rung of the ladder's retry park (src/server/conversation-deliver.js
 * `parkEndedWake` / `registerEndedWake`). This module is the one thing the park's rung hands an owed wake to:
 *
 *   onEndedWake(cid, entry) → Promise<{outcome: 'delivered' | 'refused' | 'failed', why?, code?, until?, sessionId?}>
 *
 * It puts the conversation on piece 4's ONE LINE (src/server/resume-line.js — at most two starts at a time, one entry per
 * conversation), and THE START it runs there is, in order, before anything spawns:
 *   0. IS IT STILL THE CONVERSATION OF THAT NAME (row B-8893, `wentOn`): one that goes on under another id since is not started again,
 *      nor one of which that is not known; asked a second time by the reopen, right before the create;
 *   0a. can a delivery resume it (piece 4's verdict UNCHANGED: an active goal, a timer mark, an unknown goal, archived, a
 *      terminal-only harness ⇒ it waits — PURE deliveryResumeVerdict);
 *   0b. HOW IT ENDED allows it (the owner's narrowed rule, 主开发 2026-11-17 04:56Z — PURE endedRule over the kept record): a
 *      restart ended it, or a person ended it and KEPT one of the waiting jobs to wake it; else it waits — nothing starts,
 *      nothing is billed, and the answer (with who ended it) goes to the journal;
 *   1. who pays: the kept record's account, resolved by the SPEND GUARD's own identity road (a session-shaped facts object
 *      carrying `_accountId`, exactly what a restored session carries) — never guessed; none ⇒ refused, said;
 *   2. the account's limit: the pool engine's ONE usability answer (`quotaVerdictFor` — what auto-resume's pre-fire gate spends
 *      on): not usable ⇒ it waits, and the row says until when;
 *   3. the spend guard as a PROBE (`authorize({hold: false})`) under the delivery's OWN reason — a refusal's journal, telemetry
 *      and For-you notice happen inside the guard, once;
 * then the stash hand-over's CLAIM (before the resume: its start injection leaves the claimed entries; a PEER's wake may claim
 * nothing — its words are in the group log and ride the report of the turn the hand-over starts), the RESUME (inbox-reopen:
 * the page's own resume road, headless, nothing sent), the wait for THAT session's inbox (it answers once its CLI started — a miss
 * gives the claim back, said by name), and ONE hand-over under the delivery's reason ending with the design's
 * sentence (the ladder authorizes and charges it as the turn it is — ONE ledger row). A refused gate or a failed resume gives the
 * claim back: the words keep waiting. The answer goes back to the park, which says it to the producers (`wake`).
 */
const D = require('../delivery-wake.js');
const { agentSpendWords } = require('../spend-words.js');   // B-ef83 unit 2 (r4696): THE ONE DOOR for a verdict's words to a caller that is not a person
const { hasLift, liftCovers } = require('../spend-authorizer.js');
const { STILL_RUNS, diskWaits } = require('../resume-line.js');
const { itemsOf } = require('./delivery-wake-line.js');
const SG = require('./spend-guard.js');   // the ledger's landing (B-574d)
/** who calls it urgent (row B-8c64): of an entry that is owed one, while no person has taken that word away → { cid, from, name } | null */
const callsUrgent = (entry) => (entry && entry.urgentWake && require('./urgent-watch.js').may(entry.urgentWake).ok !== false ? entry.urgentWake : null);
const BY = 'system:deliveries';   // the resume's actor in the activity log: «VibeSpace, by itself» (device-acts-dialog whoText) — never a person

/** THE RESUMED SESSION'S INBOX, waited for before the hand-over (place-8, 主开发 2026-11-20 03:35Z): the reopen answers at
 *  «created» — only the wrapper is spawned then — and a CLI answers to its inbox once it has STARTED (claude: its registry record
 *  and socket). Asked through `inboxOf` (inboxOfOver: the ladder's own reachability) at a doubling step up to 1 s, bounded
 *  by INBOX_WAIT_MS of steps waited. → {ok:true} | {ok:false, code, why}: `inbox_gone` (that session ended first), `no_mid_session`
 *  (it runs, but its agent takes no message mid-session — the ladder's own words), `inbox_not_open` (the bound passed) */
const openedOver = ({ inboxOf, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => { } }) => async (cid, sessionId) => {
  let waited = 0, step = 100, unread = null;
  for (;;) {
    let v = null;
    try { v = inboxOf(cid, sessionId); } catch (e) { v = null; if (!unread) { unread = String((e && e.message) || e).slice(0, 120); log(`[delivery-wake] ${cid}: its inbox could not be looked up (${unread}) — asked again until the bound`); } }
    if (v && v.open) return { ok: true, waited, remote: v.remote === true };
    if (v && v.gone) return { ok: false, code: 'inbox_gone', why: 'it ended before its agent opened its inbox' };
    if (v && v.never) return { ok: false, code: 'no_mid_session', why: String(v.why || 'its agent takes no message mid-session') };
    if (waited >= INBOX_WAIT_MS) return { ok: false, code: 'inbox_not_open', why: `its agent did not open its inbox within ${INBOX_WAIT_MS / 1000} s${unread ? ` (its inbox could not be looked up: ${unread})` : ''}` };
    await sleep(step); waited += step; step = Math.min(step * 2, 1000);
  }
};   // (row B-5418: …and what the person writes to a stopped member of a team waits the same way, src/server/room-starts.js)

function create({ resumeLine, seams, getStashHandover, spendGuard = null, identityOf = null, quotaVerdictFor = null, quotaVerdictAhead = null, usageCacheKeyFor = null, isPoolScope = () => false, jobGrantOf = () => false, noMemberOf = null, payerUnknownOf = null, now = () => Date.now(), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), caseWaitMs = CASE_WAIT_MS, log = () => { } } = {}) {
  /** The facts object the guard and the pool engine read for an ENDED conversation: the fields a RESTORED session carries
   *  (boot-restore: `_accountId: meta.accountId`, `host`, `backend`) — read off the KEPT RECORD's meta, nothing invented. */
  function payerOf(meta, backend, stated = null) {
    // WHICH ACCOUNT BILLS (主开发 12:46Z, the read — src/server/inbox-reopen.js + src/ws-create.js): the reopen spawns on the
    // conversation's STATED account (its saved settings, `sessionConfigs[key].account`), else on the account it is HELD on (the
    // kept record's — ws-create's «a resume that states no account goes to the account its conversation is held on»). The gate
    // judges exactly that one and HANDS it to the reopen, so the turn never lands on another account by this road (a pooled
    // account still places a member of THAT pool). A conversation on the CLI's own login keeps NO account id — the identity road
    // names that one too (the pool engine's wallSlotFor), so the facts go through whole and the GUARD's road decides who pays
    const accountId = stated ? String(stated) : meta && meta.accountId ? String(meta.accountId) : null;
    return { _accountId: accountId, accountId, host: (meta && meta.host) || null, backend: backend || 'claude', webuiId: null, ended: true };
  }
  /** the names of what this wake delivers (rule 3: the window says WHICH job or schedule) */
  function namesOf(entry) {
    const metas = Array.isArray(entry.metas) ? entry.metas : entry.meta ? [entry.meta] : [];
    const out = metas.map((m) => (m && m.jobName) || null).filter(Boolean);
    if ((Array.isArray(entry.producers) ? entry.producers : [entry.producer]).includes('groups') && entry.fromName) out.push(String(entry.fromName));
    return (Array.isArray(entry.riders) ? entry.riders : []).reduce((all, d) => all.concat(namesOf(d)), out);   // …and of whoever rides it (row B-ae0a): the one turn carries them all
  }

  // the owed wakes whose start passed the line's bound (resume-line's code start_bound): their late rest records its own end
  const late = new WeakSet();
  const inboxOpened = openedOver({ inboxOf: (...a) => seams.inboxOf(...a), sleep, log });

  /** THE CLAIM's answers that end a start before anything is posted — the line's start and the again road's (r10846), ONE text
   *  → null: claimed */
  function claimRefusal(claim) {
    // B-f276 1a: nothing but KEPT entries (their reach cannot be judged now) — the wake stays owed and goes at the lift; never «nothing is waiting»
    if (!claim.ok && claim.code === 'nothing_waiting' && Number(claim.kept) > 0) return { ok: false, outcome: 'held', code: 'kept', why: `${Number(claim.kept)} entr${Number(claim.kept) === 1 ? 'y waits' : 'ies wait'} for it whose reach cannot be judged now — it is resumed once they can be` };
    // round wozyl97qk MUST 1 (the belt): the stash HELD (its file could not be read) — the wake stays owed and goes at the lift, never «failed»
    if (!claim.ok && claim.code === 'msg_stash_unread') return { ok: false, outcome: 'held', code: 'held', why: String(claim.error || 'the messages waiting for conversations could not be read now').slice(0, 200) };
    // ANOTHER ANSWER HOLDS THE WORDS IT IS OWED FOR (src/turn-carry.js): nobody is resumed now, and the wake stays owed — the park sets it aside and asks again a minute later (that claim ends by itself: a confirm, the next answer, its bound)
    if (!claim.ok && claim.claimed) return { ok: false, outcome: 'held', code: 'claimed', why: String(claim.error || 'an answer already on its way holds what waits for it').slice(0, 200) };
    if (!claim.ok) return claim.code === 'nothing_waiting' ? { ok: false, outcome: 'refused', code: 'nothing_waiting', why: 'nothing is waiting for it any more' } : { ok: false, outcome: 'failed', code: claim.code, why: claim.error };
    return null;
  }
  const wentOn = wentOnOver(seams, log);   // row B-8893: is the conversation whose end is on record still called so
  const leftOf = (key, facts) => (typeof seams.leftSince === 'function' ? seams.leftSince(key, (facts && facts.kept && (facts.closedAt ?? facts.stoppedAt)) || 0) : null);
  function metaOf(facts) { return facts && facts.kept ? { stopReason: facts.stopReason || null, stoppedAt: facts.closedAt || facts.stoppedAt || null, endedBy: facts.endedBy || null, accountId: facts.accountId || null, host: facts.hostId || null, byItself: facts.byItself || null, afterError: facts.afterError || null, deadFacts: facts.deadFacts || null } : null; }   // B-882d: afterError
  /** WHICH CASE HOLDS for the one whose wake was parked just now (row B-bb2e; the words: src/delivery-wake.js owedCase): what its start will be asked, asked now and answered to the sender. Nothing is started, claimed or written. A record that
   *  does not answer within CASE_WAIT_MS, a list that cannot be read, a program not known yet → null, and the sender hears all the cases */
  async function owedCaseOf(cid) {
    try {
      const k = seams.keyOf(cid); if (!k || !k.sessionKey || k.guessed) return null;
      const key = k.sessionKey, archived = seams.isArchived(key); if (archived === null) return null;
      const facts = await within(seams.factsOf(key), caseWaitMs);
      return D.owedCase({ archived, went: wentOn(cid, key, facts), left: leftOf(key, facts), how: D.endedHow(metaOf(facts)) });
    } catch { return null; }
  }
  /** the line's START for one owed wake (runs at its turn: at most two at a time hub-wide) */
  async function startWithPlace(cid, entry, key, backend) {
    const place = { over: () => { } };   // row B-5418: the place this start takes of the key that opened the conversation, given back when it has ended (what runs is counted by itself)
    try { return await startOne(cid, entry, key, backend, place); } finally { place.over(); }
  }
  const LIMIT_ASKS = 3;
  /** `asked`: the account's limit as it was read for this start (B-54e3 c3a: that read is an await, so all of it is judged once more behind it, in the
   *  one run that ends with the claim) */
  async function startOne(cid, entry, key, backend, place, asked = null) {
    // r10993 T2: A COUNT THAT IS CARRIED — a wake whose own reopens each left a session that ended before its words were handed over
    // (across restarts) is not reopened past WAKE_REOPENS_MAX; its end says what happened
    const m0 = entry && entry.resumedAs;
    if (m0 && Number(m0.reopens) >= WAKE_REOPENS_MAX) return { ok: false, outcome: 'failed', code: 'resume-bound', why: `it was resumed ${Number(m0.reopens)} times by this wake and each resumed session ended before its words were handed over — it is not resumed again; the message waits for its next turn` };
    let facts = null;
    try { facts = await seams.factsOf(key); } catch (e) { facts = null; log(`[delivery-wake] ${cid}: its kept record could not be read — ${(e && e.message) || e}`); }
    // row B-7c5e: …and where it may run on another machine than this start's, that machine is asked first (within a bound of its own: a wake that has no answer is held, as before)
    if (facts && facts.kept && typeof seams.askAway === 'function') { try { await within(seams.askAway(cid, { hostId: facts.hostId || null }), ASK_WAIT_MS); } catch { } }
    // (row B-6631) …and where its record names no account and the default is paid by use: is the machine's own sign-in, on which it ran, still there?
    let signedOut = false; { const m = metaOf(facts); if (m && !m.accountId && !m.host && !m.forkPending && typeof seams.signedOutHere === 'function' && typeof seams.byUseNow === 'function' && seams.byUseNow(backend)) { try { signedOut = (await within(seams.signedOutHere(backend), ASK_WAIT_MS)) === true; } catch { signedOut = false; } } }
    // B-f276 1a: the park's door is asked AGAIN here — after the start's only awaits, before every refusal, with nothing async left before
    // the claim: a producer whose file became held while this wake waited in the line answers «held» — nothing is claimed, nothing
    // resumes, the park sets the wake aside until the lift. (A start that answers after the line's bound is the bound's own: ended «failed».)
    let heldNow = null;
    try { const sh0 = getStashHandover(); heldNow = sh0 && typeof sh0.heldWhyOfWake === 'function' ? sh0.heldWhyOfWake(entry) : null; } catch (e) { heldNow = `whether its producer can judge it could not be asked (${(e && e.message) || e}) — unknown is held`; }
    if (heldNow) return { ok: false, outcome: 'held', code: 'held', why: String(heldNow).slice(0, 200) };
    { const went = wentOn(cid, key, facts); if (went) return went; }   // row B-8893: at the line's turn, never at the park: its id may change while the wake waits
    // row B-8656 (主开发 r18506): …and a conversation that a person cleared since is started by nothing that waits for it: no grant is asked, nobody is asked to pay
    const leftNow = () => { const code = leftOf(key, facts); return code ? { ok: false, outcome: 'refused', code, why: D.LEFT_WHY[code] } : null; };
    { const gone = leftNow(); if (gone) return gone; }
    // the kept record read ONCE, through piece 4's reader (src/server/resume-line.js keptFacts): how it ended, who ended it, the account
    const meta = metaOf(facts);
    const verdict0 = D.deliveryResumeVerdict({ ...(facts || {}), archived: seams.isArchived(key) }, seams.rowOf(backend));
    const verdict = verdict0 && verdict0.code === 'archived' ? { ...verdict0, why: archivedWhy(key, verdict0.why) } : verdict0;
    const how = D.endedHow(meta);
    // the person's GRANT is read off each delivering job's row NOW (at the line), never remembered from the park
    const grantOf = (id) => { try { const g = jobGrantOf(id); return g && (g.granted === true || g.notRead === true) ? g : { granted: false, by: null }; } catch { return { granted: false, by: null }; } };
    const deliveries = (Array.isArray(entry.metas) ? entry.metas : entry.meta ? [entry.meta] : []).map((m) => { if (!m || !m.jobId) return m; const g = grantOf(m.jobId); return { ...m, granted: g.granted, grantBy: g.by, ...(g.notRead === true ? { grantNotRead: true } : {}) }; });
    const ended = D.endedRule(how, deliveries);
    // B-574d (lane lg-store-writes, 主开发 r15120): ended ON PURPOSE, and a job it carries is not read yet (the jobs engine reads its file after
    // the hub listens) — whether a person lets that job wake it is not known: the wake stays owed until that read, never refused for good
    if (!ended.ok && ended.code === 'ended_on_purpose' && deliveries.some((d) => d && d.grantNotRead)) return { ok: false, outcome: 'held', code: 'not-started', why: 'the job records are not read yet — whether a person lets its job wake it is judged once they are' };
    let stated = null, noted = false;   // `noted`: VibeSpace wrote that one there itself, as the conversation's terminal left it (row B-a2bc, src/stated-picks.js ⑫): billed as a stated one, but nobody picked it, so it gives way where it was removed
    try { stated = typeof seams.configAccountOf === 'function' ? seams.configAccountOf(key) : null; } catch { stated = null; }
    try { noted = !!stated && typeof seams.notedAccountOf === 'function' && seams.notedAccountOf(key) === stated; } catch { noted = false; }
    // NO account stated and NONE kept (主开发 14:26Z): the create would pick the account whose index lists the conversation
    // (ws-create's held-account rule — routes/sessions heldAccountOf, the SAME lookup) — resolved HERE and judged, so the limit
    // judged and the account the turn runs on are one; a harness that keeps its conversations per account and names none refuses
    let held = null;
    if (!stated && !(meta && meta.accountId)) { try { held = typeof seams.heldAccountOf === 'function' ? seams.heldAccountOf(key) : null; } catch { held = null; } }
    if (held && held.refuse) return { ok: false, outcome: 'refused', code: 'account_unknown', why: String(held.refuse).slice(0, 300) };
    // ROW B-a2bc (主开发 r17186, Q1): nothing picked for it and the account it last ran on was removed since: it starts on what a New Session takes today (`seams.goneRun`: the default, else this machine's own login). THAT one is judged and
    // handed to the reopen, with the word that the other gave way (`ranGone`: the create says it, in For you too). On another machine the default may not be used: nobody is named there, judged and started as any conversation of it that has no account
    const was = payerOf(meta, backend, stated || (held && held.accountId) || null), left = (!stated || noted) && was._accountId && typeof seams.goneRun === 'function' ? seams.goneRun(was._accountId, backend, was.host) : null;
    // (row B-6631) THE DEFAULT IS PAID BY USE: nothing that exists is moved there by itself. The wake is refused by that name, its words wait for the next turn, and the person reads it in For you. The same where nobody can say what it
    // ran on (`unknown`): the start would refuse it as well, and only the log would know. A record kept here that names no account is a run on this machine's own sign-in, and goes on there, unless that is gone (`signedOut`)
    const unknown = !left && !was._accountId && (signedOut || !(meta && !meta.host && !meta.forkPending)) && typeof seams.byUseNow === 'function' ? seams.byUseNow(backend) : null;
    const byUse = () => { try { if (typeof seams.askPayer === 'function') seams.askPayer(key, unknown || left.byUse, { known: !unknown, out: !!unknown && signedOut }); } catch (e) { log(`[delivery-wake] ${cid}: its person could not be asked who pays (${(e && e.code) || 'an error'})`); } return { ok: false, outcome: 'refused', code: 'default_by_use', why: `${unknown ? (signedOut ? 'it ran on this machine\'s own sign-in, which is gone' : 'nobody can say which account it last ran on') : 'the account it last ran on was removed'}, and the default is paid by use: nothing that exists is moved onto that by itself, so its person picks one at a Resume`, ended: how.kind, by: how.by || null }; };
    if ((unknown || (left && left.byUse)) && (verdict || { ok: true }).ok && (ended || D.endedRule(null)).ok) return byUse();
    const payer = left ? { ...was, _accountId: left.on, accountId: left.on } : was;
    // WHO IS JUDGED TO PAY (row B-8604): «this machine's login», picked for the conversation, is that login: a running conversation on it names no account, and its limit and its budget stand under the machine's own name. The reopen is
    // handed the pick as it stands (nothing named there would start it on the instance's default account)
    const bills = payer._accountId === 'subscription' ? { ...payer, _accountId: null, accountId: null } : payer;
    // B-87fd (3) (A) follow (主开发 r6464 1.(f)): THE FACT before any identity or the guard — a conversation whose pool has no member to
    // take it is refused BY THAT NAME, with its door (never «the account … cannot be named»); r6490 (b): AFTER the gate's own first two
    // answers, «archived» and «ended on purpose», as on the base (placing it would not send this wake anyway)
    // B-54e3 c3a (主开发 r16118 M2): this fact, whether who pays can be told, and who it is are ONE question, put to what the hub knows (spendGuard.looked: no disk
    // on the hub's loop); the guard is handed its ANSWER. What of it is not known is the guard's to refuse: this wake stays owed, and that lift asks it again
    const whoPays = () => {
      let nm = null; try { nm = typeof noMemberOf === 'function' ? noMemberOf(bills) : null; } catch { nm = null; }
      let pu = null; try { pu = typeof payerUnknownOf === 'function' ? payerUnknownOf(bills) : null; } catch { pu = { cause: 'unread' }; }
      let id = null; try { id = typeof identityOf === 'function' ? identityOf(bills) : null; } catch { id = null; }   // the guard's OWN identity road (the pool engine's fireIdentityFor)
      return { key: (id && id.key) || null, name: (id && id.name) || null, nm, pu, id };
    };
    const said = spendGuard && typeof spendGuard.looked === 'function' ? spendGuard.looked(whoPays) : { value: whoPays(), missing: null }, unsaid = said.missing ? { key: null, name: null, missing: said.missing, again: said.again } : null;
    const { nm, pu, id: identity } = unsaid ? { nm: null, pu: null, id: null } : said.value;
    if (nm && (verdict || { ok: true }).ok && (ended || D.endedRule(null)).ok) return { ok: false, outcome: 'refused', code: 'no-member', why: `this conversation has no account: place it — pick an account for it in pool "${String(nm.pool || 'the pool').slice(0, 80)}" (Manage Agents → «Members & placement…»)`, pool: String(nm.pool || '').slice(0, 80), ended: how.kind, by: how.by || null };
    // B-b189 (主开发 r16615 / r16625 (b)): WHO WOULD PAY CANNOT BE TOLD — the same place and order. Judged by the guard itself (its one word, its
    // notice, its lift armed), never «the account … cannot be named»; the wake stays OWED (`spendWhy`: the park keeps it) and is asked again
    // once, when the pool's link answers. A fact that throws is «not known»: the guard asks it again and closes
    const urgentBy = callsUrgent(entry);   // row B-8c64
    const askGuard = (identity) => spendGuard.authorize({ reason: urgentBy ? 'urgent' : entry.spendReason, session: bills, cid, identity, hold: false, owed: true, packs: true, heldSince: entry.capAt || null });   // the one probe: it holds nothing and starts nothing (`owed`: the park keeps this wake for the lift)
    if ((pu || unsaid) && (verdict || { ok: true }).ok && (ended || D.endedRule(null)).ok) {
      let v = null; try { v = askGuard(unsaid); } catch { v = null; }
      if (!(v && v.ok === true)) {
        const why = v && v.why && v.why !== 'payer-unknown' ? v.why : 'payer-unknown';
        return Object.defineProperty({ ok: false, outcome: 'refused', code: 'spend', why: agentSpendWords(v && v.why ? v : { why }), until: null, spendWhy: why, ended: how.kind, by: how.by || null }, 'places', { value: (v && v.places) || null });
      }
    }
    let limit = null;
    try {
      const scope = bills._accountId && isPoolScope(bills._accountId) ? bills._accountId : (usageCacheKeyFor ? usageCacheKeyFor(bills) : null), judged = !!(verdict.ok && ended.ok && identity);   // a wake that is refused already asks no limit
      const mine = asked && asked.scope === scope && !(asked.late && asked.n < LIMIT_ASKS) ? asked : null;
      // B-54e3 c3a: ITS LIMIT IS READ AHEAD, OFF THE LOOP, as the pools' own rounds read theirs (the engine's quotaVerdictAhead), fresh. A disk that does not answer within
      // that round's bound is asked again, LIMIT_ASKS times in all; then its limit is not known, and it waits by that name (the guard counts turns, it judges no limit)
      if (scope && judged && quotaVerdictAhead && !mine && (asked ? asked.n : 0) < LIMIT_ASKS) {
        const now1 = { scope, n: (asked ? asked.n : 0) + 1, q: null, threw: null, late: false };
        try { now1.q = await quotaVerdictAhead(scope, { session: bills }); } catch (e) { now1.threw = e || new Error('it threw'); now1.late = now1.threw.code === 'ETIMEDOUT'; }
        return startOne(cid, entry, key, backend, place, now1);
      }
      if (mine && mine.threw) throw mine.threw;
      const q = mine ? mine.q : scope && judged && quotaVerdictFor ? quotaVerdictFor(scope, { session: bills }) : null;
      limit = q ? (q.readingUnread ? { unread: true, why: `its account's usage reading cannot be told (${q.reason})` } : { usable: q.usable !== false, blockedUntil: Number(q.blockedUntil) || null }) : null;   // r3136: the reading's hold waits by name   // no reading at all: the guard's
    } catch (e) { limit = { unread: true, late: !!(e && e.code === 'ETIMEDOUT'), why: `its account's limit could not be read (${String((e && e.message) || e).slice(0, 120)})` }; log(`[delivery-wake] ${cid}: ${limit.why} — it waits`); }
    let probe = null;
    if (verdict.ok && ended.ok && identity && !(limit && (limit.usable === false || limit.unread))) {
      try { const v = askGuard(identity); probe = v && v.ok === true ? { ok: true } : { ok: false, reason: agentSpendWords(v), spendWhy: (v && v.why) || null, places: (v && v.places) || null }; }   // B-ef83 unit 1: the why rides (a held gate keeps the owed wake)
      catch (e) { probe = { ok: false, reason: (e && e.message) || String(e) }; }
    }
    const g = D.gate({ verdict, ended, identity, limit, probe });
    // B-54e3 c3a: a limit the disk did not answer for in time is NOT KNOWN, no refusal for good: the wake stays owed, set aside, and is asked again a minute later (conversation-deliver.js asideHeld). A reading that is there and cannot be read refuses it by name, as ever
    if (g.code === 'limit_unread' && limit.late) return { ok: false, outcome: 'held', code: 'held', why: g.why };
    // every answer carries `ok` / `why` too: a key's conversations.resume that JOINS this entry reads the wake's answer in its own shape
    if (!g.go) return Object.defineProperty({ ok: false, outcome: 'refused', code: g.code, why: g.why, until: g.until || null, ended: how.kind, by: how.by || null, ...(g.code === 'spend' && probe && probe.spendWhy ? { spendWhy: probe.spendWhy } : {}) }, 'places', { value: (g.code === 'spend' && probe && probe.places) || null });   // `places` (B-54e3 c3a): whose lift it waits for
    const sh = getStashHandover();
    if (!sh) return { ok: false, outcome: 'failed', why: 'the hand-over is not ready on this server' };
    // row B-5418: THE LIMIT OF THE KEY THAT OPENED IT holds for a start nobody pressed («at most N running at a time»): full, the words wait for its next turn; not known now, the wake stays owed
    const room = typeof seams.placeOf === 'function' ? seams.placeOf(cid) : { ok: true, over: () => { } };
    if (!room.ok) return room.code === 'not_ready' ? { ok: false, outcome: 'held', code: 'held', why: room.why } : { ok: false, outcome: 'refused', code: room.code, why: `${room.why}. The message waits for its next turn` };
    place.over = room.over;
    // a PEER's wake keeps its words in the group log (the report rides the prompt hook of the turn this hand-over starts):
    // its claim may be empty — the frame then starts that turn and says who woke it
    const peer = (Array.isArray(entry.producers) ? entry.producers : [entry.producer]).includes('groups');
    // B-0ec4: the message it was owed for was TAKEN BACK by its sender while it stood in the line (the park ended the wake) — nobody is resumed
    // for it, whatever else waits: that has its own road
    if (entry.withdrawn) return { ok: false, outcome: 'refused', code: 'taken-back', why: 'the message it was for was taken back by its sender' };
    const claim = sh.claimForWake(cid, { bare: peer });
    { const no = claimRefusal(claim); if (no) return no; }   // the claim's own answers (claimRefusal: only KEPT entries, the stash held, nothing waiting)
    // B-882d (主开发 r7701 (2)): AT MOST ONCE, WHATEVER HAPPENS TO THE HUB — the one start after the vendor's error MARKS its record (durably)
    // first: a marked record that stands again answers «stopped again», however its run ended (a hub that was down sees no teardown). A
    // mark not on disk starts nothing (the message waits); a start that did not happen takes the mark back
    const once = g.rule === 'after-error-once';
    const markStart = (on) => Promise.resolve(typeof seams.markAfterErrorStart === 'function' ? seams.markAfterErrorStart(key, on) : require('./boot-restore.js').markAfterErrorStart(key, on));
    // the take-back is AWAITED before the answer (fresh read 8): a wake judged next must not read the mark of a start that never happened —
    // and it is taken back ONLY WHEN NOTHING STARTED (r7847 (a)): no «created» seen and no session standing for the conversation; else the
    // mark stays (a run may be live: if it ends while the hub is down, the mark is what keeps it at one start)
    const standsWhy = (r) => { if (r && r.created === true) return 'its create answered before the failure'; if (r && r.sessionId) return 'a session stands for it'; if (typeof seams.sessionStands !== 'function') return 'whether a session stands could not be asked'; try { return seams.sessionStands(key) === true ? 'a session stands for it' : null; } catch { return 'whether a session stands could not be asked'; } };
    const nothingStarted = (r) => standsWhy(r) === null;
    const unmark = async (r = null) => { if (!once) return; if (!nothingStarted(r)) { log(`[delivery-wake] ${cid}: its start may have run (${standsWhy(r)}) — the start mark stays`); return; } let ok = false, gone = false; try { const back = await markStart(false); ok = back === true; gone = back === 'gone'; } catch { ok = false; } if (!ok) log(gone ? `[delivery-wake] ${cid}: its record was removed before the start mark's take-back landed — no row of it stands to say «May have started once»` : `[delivery-wake] ${cid}: its record's start mark was not written back on disk — this hub reads it unmarked; after a restart its row says «May have started once after the vendor's error» (only a Resume starts it)`); };   // r12821 T2: a removed record is said as removed
    if (once) {
      let marked = false;
      try { marked = (await markStart(true)) === true; } catch { marked = false; }
      if (!marked) { sh.releaseWake(cid, claim); return { ok: false, outcome: 'failed', code: 'unmarked', why: 'its record could not be marked before its one start after the vendor\'s error — nothing started; the message waits for a Resume' }; }
    }
    let r = null, went = null;
    // …and by whose messages it is started (`askedBy`, row B-5418): a member of a team whose mode the person picked by hand is started by one of them only where that mode fits under its lead
    const askedBy = [...new Set([entry, ...(Array.isArray(entry.riders) ? entry.riders : [])].flatMap((x) => (Array.isArray(x.senders) ? x.senders : x.sender ? [x.sender] : [])).filter(Boolean).map(String))];
    // 主开发 r16359: …named as what it is, a restart of the run that ended: it comes back with what that run had, never wider (the page's own restarts, src/ws-create.js).
    // Its id and its start are read from the very record the create reads again: that check proves here only that the record did not change in between
    const ran = facts && facts.run && facts.run.id ? { restartOf: facts.run.id, restartAt: facts.run.at || 0, accountJudged: true } : {};
    try { r = await seams.reopen({ sessionKey: key, cwd: (facts && facts.cwd) || '', hostId: (facts && facts.hostId) || undefined, askedBy, ...ran, ...(left ? { ranGone: was._accountId } : {}) }, { by: BY, accountId: payer._accountId || null, endsNone: true, still: (at) => { went = wentOn(cid, key, at && facts ? { ...facts, hostId: at.hostId } : facts); went ||= leftNow(); if (went && went.away && typeof seams.askAway === 'function') Promise.resolve(seams.askAway(cid, { hostId: at ? at.hostId : null })).catch(() => { }); return went; } }); }   // VibeSpace by itself — never a person's press; on the judged account. `still` (row B-8893): asked once more by the reopen, with nothing left to wait for before the create (the start's mark, the conversation list, the record: seconds, in which a person may resume it)
    catch (e) { r = { ok: false, why: (e && e.message) || String(e) }; }
    if (went) { await unmark(r); sh.releaseWake(cid, claim); return went; }   // …its id changed meanwhile: no create was asked, the mark is taken back, the claim given back
    // the stores chain's two roads (主开发 02:59Z): a wake refused ONLY because the re-adoption of the machines' left-running conversations
    // has not settled STAYS OWED (outcome 'waits'): the park keeps it and runs it once the re-adoption settles — never ended, never on a timer
    // row B-0848: an open terminal runs it, or may: nothing started, and the wake STAYS OWED, set aside by the park's own hold (src/server/conversation-deliver.js heldWhy) until that terminal ends, or no longer has it open
    if (r && r.ok === false && require('../window-standing.js').WAITS_FOR_WINDOW.includes(r.code)) { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'held', code: 'in-terminal', why: r.why || 'an open terminal may be running it', ...(r.inId ? { inId: r.inId } : {}), ...(r.code === 'resume-left-out' ? { out: true } : {}) }; }
    // row B-de11 (主开发 r18011): …or a program that VibeSpace does not know runs it, or whether one does could not be looked at: a start that nobody pressed ends no program (`endsNone`), so nothing started, and the wake STAYS OWED (`outside`)
    if (r && r.ok === false && (r.code === STILL_RUNS || r.look === true)) { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'held', code: r.code, outside: r.look === true ? 'look_unheard' : STILL_RUNS, why: r.why || 'another program may run it' }; }
    if (r && r.ok === false && r.code === 'readopt-pending') { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'waits', code: 'readopt-pending', why: 'it runs on a paired machine and waits for VibeSpace to re-adopt the conversations left running there (its record of the paired machines could not be read until now) — it goes by itself then' }; }
    // row B-5418: whether it is a member of a team, whose mode is then held against its lead's, is not known now: the wake stays owed
    if (r && r.ok === false && r.code === 'not_ready') { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'held', code: 'held', team: true, why: r.why }; }
    // row B-04b2 (主开发 r18974): …nor is it an end that the disk did not say in time whom it bills, or which machine it is on: nothing runs, its sender may have read that it is resumed, and the next try asks that disk anew
    if (diskWaits(r)) { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'held', code: 'held', why: 'the disk did not answer in time for its start: it is asked again by itself' }; }
    if (!r || !r.ok) { await unmark(r); sh.releaseWake(cid, claim); return { ok: false, outcome: 'failed', ...(r && /^held-(running|lost)$/.test(r.code || '') ? { code: r.code } : {}), ...(r && require('../team-opening.js').WAKE_CODES.includes(r.code) ? { code: r.code } : {}), why: (r && r.why) || 'the conversation did not start' }; }   // (held-running: B-fb3d — its terminal still runs on its paired machine; the waiting row says that; row B-5418: so does the one of a team's member that no mode let start, src/lib/wake-grant-rows.js)
    // MUST 3 (主开发 12:46Z): it was ALREADY running (a page resumed it under another id) — no hand-over, no «had been ended»
    // sentence into a live agent, no resumed mark: the claim goes back and the words ride the live roads
    if (r.already === true) { await unmark(r); sh.releaseWake(cid, claim); return { ok: true, outcome: 'running', sessionId: r.sessionId, already: true, why: 'it was already running — the words ride its next turn' }; }
    // THE LINE'S PLACE ENDS AT THE REOPEN (place-8, 主开发 2026-11-20 03:44Z, condition 1): the wait for THAT session's inbox and the
    // hand-over run OFF the line (handOverResumed) — a slow CLI on one machine never holds another conversation's resume by the bound.
    // A CLAIM TAKEN IS ALWAYS ENDED (主开发 04:07Z, the must): the rest STARTS HERE, whoever hears this answer — a start that answers after
    // the line's own bound (its answer dropped there) still hands over or gives the claim back by name; a throw gives it back
    const grantBy = g.rule === 'granted' ? ((deliveries.find((d) => d && d.granted && ended.jobs.includes(String(d.jobId))) || {}).grantBy || null) : null;
    // r10937 — THE RESUME IS THE WAKE'S FROM THE MOMENT THE REOPEN ANSWERS: the entry is marked with THIS session now (the park's next
    // write carries it), so whatever ends this process before the frame, the next one owes the words by the again road (startAgain)
    try { if (typeof seams.markResumed === 'function' && !late.has(entry)) seams.markResumed(cid, { id: entry.id, sessionId: r.sessionId, rule: g.rule || null, grantBy, jobs: ended.jobs || [] }); } catch (e) { log(`[delivery-wake] ${cid}: its resume could not be marked — ${(e && e.message) || e}`); }
    const rest = handOverResumed(cid, entry, { sh, claim, peer, r, rule: g.rule, grantBy, jobs: ended.jobs || [] }).catch((e) => restFailed(cid, sh, claim, r, e)).then((x) => {
      // THE RECORD SAYS WHAT HAPPENED (主开发 2026-11-20 04:50Z): the line gave up on this start (its bound) and the park ended the wake
      // «failed» — the late rest writes its OWN end to the same record (delivered, or the miss by name): the last line a person reads is true
      if (late.has(entry)) { late.delete(entry); try { if (typeof seams.noteLateWake === 'function') seams.noteLateWake(cid, entry, x); } catch (e) { log(`[delivery-wake] ${cid}: the late start's end could not be recorded — ${(e && e.message) || e}`); } }
      return x;
    });
    return { ok: true, outcome: 'resumed', sessionId: r.sessionId, rest };
  }
  /** a rest that THREW: the claim given back, said (the handler throws nothing: nobody may await a late rest) */
  function restFailed(cid, sh, claim, r, e) {
    const why = `it was resumed as ${r.sessionId}, but its hand-over failed (${String((e && e.message) || e).slice(0, 160)}) — the message waits for its next turn`;
    try { sh.releaseWake(cid, claim); log(`[delivery-wake] ${cid}: ${why}`); } catch { }
    return { ok: false, outcome: 'failed', code: 'handover_failed', why, sessionId: r.sessionId };
  }
  /** B-574d: ONE wait for the lift of a hold that refused a turn (each hold says its own; a landing already gone is said again: noteGateWait) */
  const liftOf = (why, places = null) => new Promise((resolve) => { const off = SG.onGateFree(({ whys = [], places: at = null } = {}) => { if (!whys.includes(why) || !liftCovers(at, places)) return; off(); resolve(); }); SG.noteGateWait(why, places); });   // `places` (B-b189): whose lift, where the hold is a place's
  /** r10846 L2: the words of a posting mark that did not land after the wake's own reopen — the inbox road's: the message waits */
  const notPostedWhy = (sid) => `it was resumed as ${sid}, but its posting mark did not land on disk — the message waits for its next turn (sending anything starts it)`;
  /** AFTER THE REOPEN, off the line (place-8): the wait for the resumed session's inbox, then ONE hand-over — or the claim back, said.
   *  `rule` / `grantBy` / `jobs` = the window line's facts; `again` = the again road (r10846: the session the wake itself resumed) */
  async function handOverResumed(cid, entry, { sh, claim, peer, r, rule, grantBy = null, jobs = [], again = false }) {
    // the kept record is NOT dropped here (主开发 2026-11-19 03:25Z, replacing MUST 2's drop): a reopen that answered is registration —
    // the copy goes at the hand-over turn's end (boot-restore consumeKeptOf) or by the stopped list's live check; a failed turn keeps it
    // THE HAND-OVER GOES TO THAT SESSION (place-8 — the law: a reopen that succeeded is never followed by «no live inbox» as an end):
    // it waits for the resumed session's inbox; a miss gives the claim back (the words keep waiting, owed to its next turn), said by name
    const inbox = await inboxOpened(cid, r.sessionId);
    // RULE 3: the line the window shows, with everything it is about: every name by its id, how the conversation had ended, who allowed its start (row B-ae0a, ./delivery-wake-line.js)
    const saysLine = (line) => { try { if (!line || typeof seams.noteResumed !== 'function') return; const items = itemsOf(entry), what = D.shownNames(items.map((x) => x.name), items.length) || line.params.what; seams.noteResumed(r.sessionId, { ...line, params: { ...line.params, what }, rule: rule || null, jobs: jobs || [], allowed: grantBy || null, items }); } catch (e) { const why = (e && (e.code || e.name)) || 'an error'; log(`[delivery-wake] ${cid}: the resumed line could not be set (${why})`); } };
    // B-0ec4: taken back while its session was being resumed — the session stands, idle; no frame, no turn, no charge. Asked AFTER the wait
    // alone: until then a delivery that asks for the conversation takes this start over (the park's `onStart`), claim and all
    const takenBack = { ok: true, outcome: 'running', code: 'taken-back', sessionId: r.sessionId, why: 'the message it was resumed for was taken back by its sender — nothing was handed over' };
    if (entry.withdrawn) { sh.releaseWake(cid, claim); return takenBack; }
    if (!inbox.ok) {
      sh.releaseWake(cid, claim);
      const missed = again && inbox.code === 'inbox_gone' ? 'it ended before its words were handed over' : inbox.why;   // r10846: the again road's session had its inbox
      const why = `it was resumed as ${r.sessionId}, but ${missed} — the message waits for its next turn${inbox.code === 'inbox_not_open' ? ' (sending anything starts it, or end and resume it)' : inbox.code === 'no_mid_session' ? ' (sending anything starts it)' : ''}`;
      const line = D.resumedRefusedLine(namesOf(entry), now(), { code: inbox.code, why });
      line.params.seconds = INBOX_WAIT_MS / 1000;   // the window's words name the bound (主开发 03:44Z condition 2)
      saysLine(line);
      return { ok: false, outcome: 'failed', code: inbox.code, why, sessionId: r.sessionId };
    }
    // the POSTING mark goes on the entry, durably, before the frame can land (a hard kill now ⇒ «maybe delivered» at the boot)
    let marked = null;   // r10993 T4: a LATE start (its entry already ended by the line's bound) asks no mark — never a newer wake's (the KNOWN LIMIT)
    try { if (typeof seams.markPosting === 'function' && !late.has(entry)) marked = await seams.markPosting(cid); } catch (e) { log(`[delivery-wake] ${cid}: the posting mark could not be written — ${(e && e.message) || e}`); }
    if (marked === 'another-hand') {   // r10937 F3: another hand made it run since the rung judged — its words ride that hand's turn: no frame, no charge
      sh.releaseWake(cid, claim);
      return { ok: true, outcome: 'running', sessionId: r.sessionId, why: 'it runs again — its next turn carries the words' };
    }
    if (marked === 'closing') {   // B-574d (主开发 r15177): the hub's stop began while the mark was waited for — the claim given back, the wake owed: the next start hands it over. No line in the window: nothing was refused
      sh.releaseWake(cid, claim);
      return { ok: false, outcome: 'not-posted', code: 'hub-stopping', why: 'the hub stops', sessionId: r.sessionId, rule: rule || null, grantBy, jobs };
    }
    if (marked === 'not-landed') {   // 主开发 r9100 (a): the mark did not land on disk — the hand-over does not go (a hard kill inside it would post it again at the next start); the claim given back
      sh.releaseWake(cid, claim);
      // r10846 L2: the window says what the inbox road says (the words wait for its next turn; sending anything starts it) — the park
      // marks the entry with THIS session and these facts (`resumedAs`) and its next attempt hands the frame to it: never a second reopen
      saysLine(D.resumedRefusedLine(namesOf(entry), now(), { code: 'stamp-not-landed', why: notPostedWhy(r.sessionId) }));
      return { ok: false, outcome: 'not-posted', code: 'stamp-not-landed', why: 'the posting mark did not land on disk', sessionId: r.sessionId, rule: rule || null, grantBy, jobs };
    }
    const hand = (c) => sh.handOverWake(c.cid || cid, c, { reason: entry.spendReason, urgentBy: callsUrgent(entry), tail: D.FRAME_TAIL, lead: peer ? D.peerLead(entry.fromName) : '', from: entry.fromName || null, card: entry.cardText || null, sessionId: r.sessionId, ...(inbox.remote ? { inboxWaitMs: INBOX_WAIT_MS } : {}), heldMeans: 'lift' });   // B-b189: held there, it is asked at the lift — by the park, or here (a late start)
    let ho = await hand(claim);
    // B-574d (主开发 r15568 (1)): REFUSED ONLY BECAUSE THE SPEND GATE COULD NOT JUDGE (the ledger's own write, its lock, the settings) — nothing
    // was posted and the wake stays owed: the park takes its posting mark off, keeps THIS session on it, asks once at that hold's lift
    // and hands the words over then (attemptEnded) — never inside this mark, never a second reopen. No window line: nothing was refused,
    // the strip says what waits. A LATE start has no entry in the park to wait in: it waits here for that hold's lift, in memory, its claim
    // given back meanwhile and taken anew (the frame says what waits THEN; a person's turn meanwhile leaves it nothing to claim)
    const heldFor = (h) => (h && h.code === 'spend_refused' && hasLift(h) ? h.why : null);
    if (heldFor(ho) && !late.has(entry)) return Object.defineProperty({ ok: false, outcome: 'refused', code: 'spend', spendWhy: ho.why, why: ho.error, sessionId: r.sessionId, rule: rule || null, grantBy, jobs }, 'places', { value: ho.places || null });
    while (heldFor(ho)) {
      await liftOf(heldFor(ho), ho.places || null);
      if (entry.withdrawn) return takenBack;   // …or in this wait (its claim was given back at the refusal), unless another delivery took the start over
      const anew = sh.claimForWake(cid, { bare: peer, back: true, sessionId: r.sessionId });   // under the id it has by then: a link may not answer for hours (row B-8893)
      if (anew.code === 'in_flight' || (anew.code === 'nothing_waiting' && !Number(anew.kept))) { ho = anew; break; }   // told while it waited for the lift, by an answer of its own (its confirm still to come, or in), or on their way by another hand-over (a turn's end that waited for the same lift): no frame, said below as at the last door
      const no = claimRefusal(anew);
      if (no) return { ...no, sessionId: r.sessionId };
      ho = await hand(anew);
    }
    // RULE 3: the wake is SEEN — the window's line and the System panel's row read this fact (no For-you item per wake)
    const seen = () => saysLine(D.resumedLine(namesOf(entry), now(), { by: grantBy, afterError: rule === 'after-error-once' }));   // B-882d
    if (ho && ho.ok) {
      seen();
      return { ok: true, outcome: 'delivered', sessionId: r.sessionId, delivered: ho.delivered || 0, rule: rule || null };
    }
    if (ho && (ho.code === 'nothing_waiting' || ho.code === 'in_flight')) seen();   // nothing is handed over, and it runs all the same: its window says what it was resumed for
    if (ho && ho.code === 'nothing_waiting') return { ok: true, outcome: 'running', code: 'nothing_waiting', sessionId: r.sessionId, why: 'nothing waits for it any more — nothing was handed over' };   // B-0ec4: the last door asked again
    if (ho && ho.code === 'in_flight') return { ok: true, outcome: 'running', code: 'claimed', sessionId: r.sessionId, why: `${ho.claimed ? 'an answer of its own' : 'another hand-over'} already carries what waited — nothing more was handed over` };   // the same door, the words told by the resumed session's own answer (or on their way): no second frame
    // the hand-over refused or failed AFTER the resume: the now-live conversation says why (the words wait for its next turn)
    // B-95fc follow-up (主开发 r491): the paired machine could not READ its conversations' registry — said by name, not as a closed inbox
    if (ho && ho.code === 'registry_unread') {
      const why = `it was resumed as ${r.sessionId}, but its machine could not read its conversations' registry — the message waits for its next turn`;
      saysLine(D.resumedRefusedLine(namesOf(entry), now(), { code: 'registry_unread', why }));
      return { ok: false, outcome: 'failed', code: 'registry_unread', why, sessionId: r.sessionId };
    }
    // B-95fc U2: the paired machine waited for the resumed CLI's inbox and it did not open — the same words as this machine's own wait
    if (ho && ho.code === 'inbox_not_open') {
      const why = `it was resumed as ${r.sessionId}, but its agent did not open its inbox within ${INBOX_WAIT_MS / 1000} s on its machine — the message waits for its next turn (sending anything starts it, or end and resume it)`;
      const line = D.resumedRefusedLine(namesOf(entry), now(), { code: 'inbox_not_open', why });
      line.params.seconds = INBOX_WAIT_MS / 1000;
      saysLine(line);
      return { ok: false, outcome: 'failed', code: 'inbox_not_open', why, sessionId: r.sessionId };
    }
    const code = ho && ho.code === 'spend_refused' ? 'spend' : 'handover_failed';
    const why = (ho && ho.error) || 'the hand-over did not land';
    saysLine(D.resumedRefusedLine(namesOf(entry), now(), { code, why }));
    return { ok: false, outcome: code === 'spend' ? 'refused' : 'failed', code, why, sessionId: r.sessionId };
  }

  /** r10846 / r10937 — THE STAMP LAW AT THE RESUME LINE (主开发): THE RESUME IS THE WAKE'S FROM THE MOMENT THE REOPEN ANSWERS. An entry
   *  marked `resumedAs` (at the reopen's answer, and at each «not-posted» miss) is owed its words by THIS wake — the line's start for it:
   *  · that session LIVES (a put-back in this process, or a restart it lived through — the line opens only once the boot adopted the
   *    live sessions): the claim, THAT session's inbox, the posting mark, then ONE frame — no gate asked again (the hand-over's own door
   *    authorizes and charges the one turn; nothing was charged before), NEVER a second reopen; its place in the line ends at once;
   *  · that session did NOT live (r10937 F2 (b)): the ordinary start again AS THE SAME WAKE — the gate, its spend probe as for any
   *    reopen, the claim, a reopen whose answer marks the entry anew, carrying the wake's first resume and its misses (one frame ever).
   *  Asked only while no other hand made it run (the park's first rung, otherHandOf — and its last door, the posting mark). */
  async function startAgain(cid, entry, key, backend) {
    const m = entry.resumedAs, sid = String(m.sessionId);
    // r10993 T1: «the session lived» is said of THE SESSION THE MARK NAMES (the reader's sessionGone: among the hub's sessions, standing),
    // never of the conversation's reach — a paired owner's conversation, one a person runs in a CLI outside the hub, reads «open»
    const goneOf = seams.inboxOf && typeof seams.inboxOf.sessionGone === 'function' ? seams.inboxOf.sessionGone : null;
    let v = null;
    try { v = goneOf ? { gone: goneOf(sid) === true } : seams.inboxOf(cid, sid); } catch { v = null; }   // a look that throws is no «gone»: the hand-over's own inbox wait asks again
    if (v && v.gone) { log(`[delivery-wake] ${cid}: the session its wake resumed (${sid}) did not live on — the ordinary start again, as the same wake`); return startWithPlace(cid, entry, key, backend); }
    const sh = getStashHandover();
    if (!sh) return { ok: false, outcome: 'failed', why: 'the hand-over is not ready on this server' };
    const peer = (Array.isArray(entry.producers) ? entry.producers : [entry.producer]).includes('groups');
    const claim = sh.claimForWake(cid, { bare: peer });
    const no = claimRefusal(claim);
    if (no) return no;
    const r = { sessionId: sid };
    // its rest runs OFF the line, as the start's does (the line's place ends at this answer)
    const handing = handOverResumed(cid, entry, { sh, claim, peer, r, rule: m.rule || undefined, grantBy: m.grantBy || null, jobs: Array.isArray(m.jobs) ? m.jobs : [], again: true }).catch((e) => restFailed(cid, sh, claim, r, e));
    return { ok: true, outcome: 'resumed', sessionId: sid, again: true, rest: handing };
  }

  /** the park's rung hands an owed wake here (src/server/conversation-deliver.js registerEndedWake) */
  /** B-0248 (c) r1092: the archived refusal's words — when the person's UN-ARCHIVE is owed and not on disk yet, said so (a person whose
   *  page shows it un-archived learns why a result waits) */
  const archivedWhy = (key, why) => { try { return typeof seams.unarchiveOwed === 'function' && seams.unarchiveOwed(key) ? 'archived; its un-archive is not saved yet' : why; } catch { return why; } };
  async function onEndedWake(cid, entry) {
    let k = seams.keyOf(cid);
    // row B-11fa: nothing in memory names its program (the kept records are read off the loop after a start): its record is asked, and by then the key says it. Never Claude's for one of another program
    // …within a bound of its own, for the line's stands behind it: a disk that does not answer leaves the wake owed, asked again a minute later (主开发 r16971 (4))
    if (k && k.guessed) {
      try { await within(seams.factsOf(k.sessionKey), RECORD_WAIT_MS); k = seams.keyOf(cid) || k; }
      catch (e) {
        log(`[delivery-wake] ${cid}: which program it is of could not be read (${(e && (e.code || e.name)) || 'an error'})`);
        if (e && e.code === NO_ANSWER) return { outcome: 'held', code: 'held', why: `which program it is of is not known: the record of how it ended did not answer within ${RECORD_WAIT_MS / 1000} s` };
      }
    }
    if (!k || !k.sessionKey) return { outcome: 'failed', why: 'no conversation key for it' };
    const key = k.sessionKey, backend = key.slice(0, key.indexOf(':')) || 'claude';
    const archived = seams.isArchived(key);
    if (archived === null) return { outcome: 'refused', code: 'store_unread', why: 'the conversation list could not be read — whether it is archived is not known' };   // B-225b R3: UNKNOWN refuses by name (the words keep waiting)
    if (archived) return { outcome: 'refused', code: 'archived', why: archivedWhy(key, 'it is archived') };
    const again = !!(entry && entry.resumedAs && entry.resumedAs.sessionId);   // r10846 / r10937: the session its own reopen resumed
    const start = () => (again ? startAgain(cid, entry, key, backend) : startWithPlace(cid, entry, key, backend));
    // B-0ec4: a start that answers AFTER the line's bound with no hand-over to run (refused, not started, running already) is late no more
    const over = (x) => { if (late.has(entry) && !(x && x.rest)) { late.delete(entry); try { if (typeof seams.forgetLateStart === 'function') seams.forgetLateStart(cid, entry); } catch { } } return x; };
    const q = resumeLine.submit({ target: key, by: null, payload: { run: async () => { try { return over(await start()); } catch (e) { over(null); throw e; } } } });
    if (!q.ok) return { outcome: 'refused', code: q.code, why: `the resume line refused it (${q.code}${q.count ? ', ' + q.count : ''})` };
    // JOINED a resume already in the line (a key's conversations.resume of the same conversation): its answer is the reopen's,
    // not a delivery's — wait for it, then the park LOOKS AGAIN (running ⇒ the words ride its next turn; else the line anew)
    if (q.joined) { try { await q.result; } catch { } return { outcome: 'again', why: 'a resume of this conversation was already in the line — looked again after it' }; }
    const r = await q.result;
    if (r && r.rest && typeof r.rest.then === 'function') return r.rest;   // place-8: the reopen freed its place in line; its wait and hand-over run on
    // the line's own bound answered first: a start that still answers runs its rest by itself (the claim is never dropped with the answer)
    if (r && r.ok === false && r.code === 'start_bound') late.add(entry);   // the line's own code (never its words): a start that still answers records its end
    if (r && r.ok === false && r.code === 'start_bound') log(`[delivery-wake] ${cid}: its start passed the line's bound — if it still answers, its hand-over runs then, or its claim is given back`);
    return r;
  }

  return { onEndedWake, owedCaseOf, payerOf };
}

/** How long a resumed session's inbox is waited for (place-8): a CLI that has not started in a minute is not starting. */
const INBOX_WAIT_MS = 60_000;
/** row B-11fa: how long a wake waits for the record that names its conversation's program, before it has a place in the line */
const RECORD_WAIT_MS = 20_000, ASK_WAIT_MS = 35_000, CASE_WAIT_MS = 1500, NO_ANSWER = 'NO_ANSWER';
const within = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(Object.assign(new Error('no answer in time'), { code: NO_ANSWER })), ms); if (t && t.unref) t.unref(); Promise.resolve(p).then(res, rej).finally(() => clearTimeout(t)); });
/** r10993 T2: the reopens a wake may make of one conversation before its end is said (the line's own «the third ends it», as a joined resume) */
const WAKE_REOPENS_MAX = 3;
/** seams.inboxOf over the ladder (place-8): (cid, sessionId) → {open} once the ladder can reach the conversation (peerReachable: a
 *  CLI's registry record, a wrapper's lane, an owning machine) · {gone, why} when THAT session ended first · {never, why} when it
 *  runs but its agent takes no message mid-session (the ladder's own words, wakeBlock) · {} not yet. GONE is the session no longer
 *  listed, or its attach pty exited AND its socket is gone: a pty that exited while the socket still answers is the re-attach
 *  window of a CLI still starting — not yet (主开发 2026-11-20 04:07Z). */
const socketAlive = (p) => { try { return !!p && require('fs').statSync(p).isSocket(); } catch { return false; } };
/** ONE REGISTRY READ A TICK, SHARED BY EVERY WAITING CONVERSATION (place-8, the round's should): the CLI registry's conversation ids
 *  (presence only — the full identity check stays the ladder's), read at most once per `tickMs` of `clock`; a read that fails is
 *  null (the wait then asks the ladder's full lookup). `read` → Set of ids. */
function sharedRegistryIds({ read = readRegistryIds, tickMs = 500, clock = () => Date.now() } = {}) {
  let at = -Infinity, ids = null;
  return () => { const t = clock(); if (ids === null || t - at >= tickMs) { at = t; try { ids = read(); } catch { ids = null; } } return ids; };
}
/** the registry's conversation ids as the CLI wrote them (~/.claude/sessions/<pid>.json `sessionId`) — src/peer-messaging.js's folder */
function readRegistryIds() {
  const fs = require('fs'), path = require('path'), dir = require('../peer-messaging.js').REGISTRY_DIR, ids = new Set();
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+\.json$/.test(f)) continue;
    try { const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (r && r.sessionId) ids.add(String(r.sessionId)); } catch { }
  }
  return ids;
}
function inboxOfOver({ deliver = () => null, activeSessions = null, isSocket = socketAlive, registryIds = sharedRegistryIds() } = {}) {
  const reader = (cid, sessionId) => {
    const d = deliver();
    if (!d || typeof d.peerReachable !== 'function') return { never: true, why: 'the delivery ladder is not ready on this server' };
    const s = activeSessions && activeSessions.get(sessionId);
    const gone = !s || (s.pty === null && !isSocket(s.socketPath));
    // a LOCAL session of a kind whose inbox is the CLI's registry: not listed in this tick's shared read ⇒ not yet (no full lookup)
    let listed = true;
    try { if (s && !s.host && require('../backend-caps.js').capsOf(s.backend).peerDelivery === 'cli-inbox') { const ids = registryIds(); listed = !ids || ids.has(String(cid)); } } catch { listed = true; }
    // B-95fc U2: a session on a PAIRED machine — the hub never polls that machine's registry over the link: its machine waits for
    // its own inbox inside the hand-over's post (peer-post waitMs), so the inbox is «open» here and the wait is the machine's
    if (s && s.host && d.peerReachable(cid)) return { open: true, remote: true };
    if (listed && d.peerReachable(cid)) return { open: true };
    if (gone) return { gone: true, why: 'its agent ended before it opened its inbox' };
    const b = typeof d.wakeBlock === 'function' ? d.wakeBlock(cid) : null;
    if (b && b.cause && b.cause !== 'not-running') return { never: true, why: String(b.why || b.cause) };
    return {};
  };
  /** r10993 T1: THE SESSION ITSELF — is it among the hub's sessions, and does it stand (its pty, else its socket): the again road's
   *  «did the session the wake reopened live» (never the conversation's reach) */
  reader.sessionGone = (sessionId) => { const s = activeSessions && activeSessions.get(sessionId); return !s || (s.pty === null && !isSocket(s.socketPath)); };
  return reader;
}

/**
 * THE MANAGER KEY'S VERB (主开发 2026-11-17 05:13Z — the owner: «the manager agent can do it for the person»): `jobs.wakeGrant
 * {job, grant}` sets or clears a job's or schedule's grant to resume its conversation after that conversation was ended on purpose.
 * The person gave the verb to the key — that IS the delegation; no second fence. The job's OWNER conversation must be one the key
 * reaches (the engine's ONE reach rule: opener / grant / instance — the owner by the name its conversation has now, groups-hold ownerNow). The row records the
 * key as who set it. `jobs` = () => the jobs engine; `keyNameOf(keyId)` = the key's name for the record (the window line says it). `lineageOf(cid)` = the owner's Task Group ancestors (lane lg-group-parents); `ownerFactsOf({ now, record })` → {groups, inherited, groupsUnreadable?, folderUnknown?} = both in ONE read: of the session that runs under the name it has `now`, as this key's other verbs judge a live target; where none runs, of the ended one by that name, and the job's own `record` of it = where it worked (endedGroupsOf says what of it is read; restack 416: the wiring's; a door with groups and no lineage reader wired reads them UNKNOWN).
 * `ownerListed({ now })` = before «two machines» is said of an ended one: is the conversation list as new as its end → Promise of true | false: not yet | 'paused': nothing reads it (row B-96a4, 主开发 r16888).
 */
function automationVerbs({ jobs = () => null, keyNameOf = () => null, groupsOf = () => [], lineageOf = null, ownerFactsOf = null, ownerListed = null } = {}) {
  return {
    'jobs.wakeGrant': async (args, { caller, keyId, identity, reach }) => {   // (async: THE ONE DOOR lands the change off the loop — src/jobs.js changeWakeGrants)
      const jm = jobs();
      if (!jm || !jm.ready) return { ok: false, code: 'not_ready', why: (jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) || 'the jobs engine is starting — try again in a moment' };   // B-f276 (s1126, r5017): the lock's hold by name
      // from the job to the verdict in ONE step: after a wait for the list all of it is asked again (the job may be gone, its conversation may run, or have another name)
      const judged = (read = true) => {   // `read`: whether the list is as new as the end (ownerListed); not so, «two machines» is not said yet
        const job = jm.jobs.get(args.job);
        if (!job) return { ok: false, code: 'not_found', why: 'no job by that id' };
        // REACH FIRST (主开发 12:46Z): the conversation that owns the job (a run's: its schedule's), judged by the engine's ONE reach
        // rule WITH that conversation's Task Groups — a job the key does not reach is told no more than that it exists
        const top = job.cronParent ? (jm.jobs.get(job.cronParent) || null) : job;
        // …by what that conversation is called NOW (groups-hold ownerNow, row B-34bd): what a key was given, or left out of, moved with it, and a key's opened row goes by that name too (automation-engine openedMoved)
        const H = require('./groups-hold.js'), unnamed = H.ownerUnread(top), owner = H.ownerNow(top);
        if (unnamed) return { ok: false, code: 'groups_unreadable', why: unnamed.error };
        let groups = [], inherited = [], unread = false, lost = false, old = false;   // lane lg-group-parents (restack 415): the owner's ancestors — a read that throws is null (unreadable, never «no parents»)
        if (typeof ownerFactsOf === 'function') { try { const f = owner ? ownerFactsOf({ now: owner, record: top.owner }) : null; unread = !!f && f.groupsUnreadable === true; old = unread && f.askAnew === true; lost = (unread && (f.folderUnknown === 'machines' && read !== true ? read : f.folderUnknown)) || false; groups = f && Array.isArray(f.groups) ? f.groups : []; inherited = !f ? [] : f.inherited === null ? null : Array.isArray(f.inherited) ? f.inherited : (groups.length ? null : []); } catch { groups = []; inherited = null; } }   // restack 416 (r311 (d)): groups and ancestors in ONE read
        else { try { groups = owner ? (groupsOf(owner) || []) : []; } catch { groups = []; } if (groups.length) { if (typeof lineageOf !== 'function') inherited = null; else { try { const l = lineageOf(owner); inherited = Array.isArray(l) ? l : null; } catch { inherited = null; } } } }   // (r311 (b)): groups with no reader wired are unknown
        const v = owner ? reach({ conversationId: owner, webuiId: null, groups, inherited: inherited || [], ...(inherited === null || unread ? { groupsUnreadable: true } : {}), ...(lost ? { folderUnknown: lost } : {}), ...require('./groups-hold.js').fact() }) : null;   // the hold's fact: while held the owner's groups are UNKNOWN   // lane lg-group-parents (restack 415): + the lineage
        if (!v || !v.ok) { const why = (v && (v.code === 'groups_unreadable' || v.code === 'team_member') && v.why) || '', two = why && v.code === 'groups_unreadable' && lost === 'machines';
          return { ok: false, code: (v && v.code) || 'not_granted', why: two ? `${why}; the person can still set it on the job's own card` : why || 'the key does not reach that job', ...(two || (why && old) ? { doubt: { now: owner } } : {}) }; }
        return { ok: true, job, owner };
      };
      let j = judged();
      if (j.doubt && typeof ownerListed === 'function') { let read = false; try { read = await ownerListed(j.doubt); } catch { /* not read */ } j = judged(read); }
      if (!j.ok) return { ok: false, code: j.code, why: j.why };
      const { job, owner } = j;
      if (job.cronParent) return { ok: false, code: 'bad_args', why: `${job.id} is a run of the schedule ${job.cronParent} — set the schedule's grant` };
      let name = null; try { name = keyId ? keyNameOf(keyId) : null; } catch { name = null; }
      const a = await jm.changeWakeGrants([{ job, grant: args.grant === true }], { by: { kind: 'key', by: identity || (keyId ? `automation:${keyId}` : 'automation'), name } });
      const r = (a.rows || [])[0] || {};
      if (!a.ok || !r.ok) return { ok: false, code: r.code || a.code || 'failed', why: r.error || a.error || a.why || 'refused', job: job.id, grant: r[D.GRANT_FIELD] === true };   // not_now: nothing was changed — said by name
      return { ok: true, code: !r.changed ? 'unchanged' : r[D.GRANT_FIELD] === true ? 'granted' : 'withdrawn', job: job.id, grant: r[D.GRANT_FIELD] === true, changed: !!r.changed, by: r.wakeGrantBy || null, owner };
    },
  };
}

/** B-882d (r7847 (a), r7934 (3)): DOES A SESSION STAND FOR THIS CONVERSATION NOW — the wiring's ONE seam (src/server/mounts-plugins-wiring.js;
 *  the one start's mark is taken back ONLY when none does). A key is `<backend>:<conversation id>`; a session stands when one of that
 *  backend ADDRESSES the id (claude-lock-capture addressableId: a pending fork addresses none — the stopped list's own rule). Ids are
 *  compared by their LAST label: a conversation id is a bare uuid, so a host-labelled spelling on either side (`<host>:<id>`) is the same
 *  conversation — never «none stands» because a label was added. A key it cannot read answers true (the mark stays: the safe side) */
function sessionStandsOver({ activeSessions = null, addressableId = null } = {}) {
  const addr = addressableId || require('../claude-lock-capture.js').addressableId;
  const bare = (x) => { const s = String(x); return s.slice(s.lastIndexOf(':') + 1); };
  return (key) => {
    const k = String(key || ''), i = k.indexOf(':');
    if (i <= 0 || !activeSessions || typeof activeSessions.values !== 'function') return true;
    const b = k.slice(0, i), id = bare(k.slice(i + 1));
    if (!id) return true;
    for (const s of activeSessions.values()) {
      if (!s || (s.backend || 'claude') !== b) continue;
      let a = null; try { a = addr(s); } catch { a = null; }
      if (a && bare(a) === id) return true;
    }
    return false;
  };
}
/** row B-8893 (主开发 r16958, r16961): IS THE CONVERSATION WHOSE END IS ON RECORD STILL CALLED `cid`? A resume as a copy (src/copied-from.js) gives it another id, and under that one it goes on. The
 *  record of how it ended stands under the old id, and the create knows a live session by the id it has now: so the old one would start again beside it, a billed turn nobody typed and two programs on
 *  one task. Asked of the Task Groups' list of those changes (`seams.namesNow`: src/server/groups-hold.js namesOver) by WHEN THE RUN THAT ENDED BEGAN, as its record says: a change since then took that
 *  conversation along; one from before it did not (the old id was opened again since as a conversation of its own, and this is its run). Never by a time of the wake or of a delivery: a lift moves the one,
 *  a group's message names a member by an id it may have lost long ago. STRICTLY AFTER that moment: a program speaks before its id can change, so no change of that run is lost by it, while one the update
 *  learned from two records may have come as late as the old id's next session began (src/task-membership.js laterSeed), and where that session is the run that ended the two are one number.
 *  A record that does not say when: by when it ended, as where a clock set back makes that the earlier of the two; neither: any change counts.
 *  FIRST, WHAT RUNS HERE (`seams.goesOnHere`: goesOnHereOver below): until row B-3a0a the list heard of no copy made while a fork of the earlier one waited for its first message
 *  (it shows that id: src/copied-from.js followVerdict said «original lives»), and such a session, which may run on over the update, says itself that it carries the conversation on.
 *  → null: it goes on · or the answer that starts nothing: not known just now (the wake stays owed) · another id's · it may be, and the list does not show it.
 *  Asked by whoever would start an ended conversation by itself: a wake (here) and the pool's own start of one it moved (row B-f271: usage-pool-engine goOnByHub, through the restart road) */
function wentOnOver(seams, log) {
  let namesFailed = false;   // the ask below threw: said once, till it answers again
  return (cid, key, facts) => {
    if (typeof seams.namesNow !== 'function' || !facts || facts.kept !== true) return null;   // (no record of an end: nothing starts anyway, «how it ended is not known»)
    const id = String(cid), began = Number(facts.run && facts.run.at) || 0, ended = Number(facts.stoppedAt) || 0;
    const another = { ok: false, outcome: 'refused', code: 'id_changed', why: 'it was resumed under another id since: the earlier one is not started again' };
    if (typeof seams.goesOnHere === 'function' && seams.goesOnHere(key, ended)) return another;
    // row B-0b2c, B-7c5e: …OR IT MAY RUN STILL, on a paired machine that said so, or that has not answered since this hub began: a home that several machines share has its transcript here too, and a start from an older end's record was a second program on it. Not asked where nothing says which machine the start would be on
    const away = typeof seams.runsAway === 'function' && facts.hostId !== undefined ? seams.runsAway(id, facts.hostId) : null;
    if (away && away.why === 'unread') return { ok: false, outcome: 'held', code: 'names_unread', why: 'VibeSpace is still reading which conversations ran when it last started, and this one may be among them' };
    if (away) return { ok: false, outcome: 'held', code: STILL_RUNS, away: away.why === 'gone' ? 'gone' : away.host ? true : 'here', on: facts.hostId || null, why: away.why === 'gone' ? 'it may still run on a machine that was removed from VibeSpace' : away.host ? 'it may still run on a paired machine: nothing has said yet that it ended there' : 'it may still run here: its window stands, and VibeSpace cannot look at it now' };
    const since = began && !(ended && ended < began) ? began + 1 : ended;
    let l = null; try { l = seams.namesNow([{ id, at: since, kept: true }]); namesFailed = false; }
    catch (e) { l = null; if (!namesFailed) log(`[delivery-wake] what an ended conversation is called now could not be asked (${(e && (e.code || e.name)) || 'error'}): until it can, none is started by itself`); namesFailed = true; }
    const called = Array.isArray(l) ? l[0] : null;
    if (!called || !called.id) return { ok: false, outcome: 'held', code: 'names_unread', why: 'what this conversation is called now is not known yet: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation' };
    if (called.maybe ? !called.maybe.some((x) => x !== id) : called.id === id) return null;   // (a list too long to keep every change says «maybe» of each older than what it keeps: with no other name beside it, nothing says that this one changed)
    return called.maybe ? { ok: false, outcome: 'refused', code: 'id_not_shown', why: 'it may have been resumed under another id since, and what VibeSpace keeps of its earlier ids does not show it: it is not started by itself' } : another;
  };
}
/** row B-8893: DOES A SESSION THAT RUNS HERE CARRY THIS CONVERSATION ON UNDER ANOTHER ID — the wiring's seam, asked by `wentOn` before the Task Groups' list. Such a session keeps the ids it was copied
 *  from, also over a restart of the hub (src/copied-from.js), and was opened AFTER the run that ended had ended (`endedAt`, as its record says): one opened before that stood beside a conversation that
 *  still ran, which stays itself. A session of another program, or one that shows the id itself, is none: the create's own guard sees the second. A window opened again under the new id keeps no
 *  earlier ones: from then on the list alone tells.  (key, endedAt) → true | false */
function goesOnHereOver(o) { const by = carrierOver(o); return (key, endedAt) => !!by(key, endedAt); }
/** …and WHICH ONE it is (row B-f271: a restart after an unexpected end asks it, src/server/unexpected-exit.js) → [its webui id, the session] | null */
function carrierOver({ activeSessions = null, addressableId = null } = {}) {
  const addr = addressableId || require('../claude-lock-capture.js').addressableId;
  const bare = (x) => { const s = String(x); return s.slice(s.lastIndexOf(':') + 1); };
  return (key, endedAt) => {
    const k = String(key || ''), i = k.indexOf(':'), id = i > 0 ? bare(k.slice(i + 1)) : '';
    if (!id || !activeSessions || typeof activeSessions.entries !== 'function') return null;
    for (const [sid, s] of activeSessions.entries()) {
      if (!s || (s.backend || 'claude') !== k.slice(0, i) || !Array.isArray(s.copiedFrom) || !s.copiedFrom.some((x) => typeof x === 'string' && bare(x) === id)) continue;
      const own = addr(s);
      if (own && bare(own) !== id && Number(s.createdAt) >= (Number(endedAt) || 0)) return [sid, s];
    }
    return null;
  };
}
module.exports = { create, openedOver, automationVerbs, inboxOfOver, sessionStandsOver, goesOnHereOver, carrierOver, wentOnOver, sharedRegistryIds, INBOX_WAIT_MS };
