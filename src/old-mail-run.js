'use strict';
/**
 * r9873 U2 (lane lg-providers): THE OLDER MAILS' RUN — PURE. No file, no vendor call, no clock of its own: every answer is the caller's
 * placed order. This first part is U1's hand-off (主开发 r10010 (1)): THE LANDING's FORM in ONE place — the reserved name a mail with no
 * body row keeps its formatted part under in the cache, and what the run hands the store for one mail. The engine's read looks the
 * part up by this name, the run lands through keptBodyLanding, the suites call both (never a literal).
 */
const KEPT_BODY_PREFIX = 'body:';
/** the RESERVED name of a mail's kept formatted part (no vendor id has this form: Gmail's parts are part:<n>, a picture inline:<k>) */
function keptBodyName(vendorId) { return `${KEPT_BODY_PREFIX}${String(vendorId)}`; }
/** is this cache id a reserved part (never a vendor's attachment)? */
function isKeptBodyName(id) { return typeof id === 'string' && id.startsWith(KEPT_BODY_PREFIX) && id.length > KEPT_BODY_PREFIX.length; }
/** THE LANDING of one mail's formatted part → {att, msg, data, mime, textFrom} | null. r10010 (2) NO FACT, NO GUESS: a part is landed only
 *  with the plain-or-html fact the run read from the vendor's own parts; without one there is nothing to land. */
function keptBodyLanding(rec, html, fact) {
  if (!rec || rec.vendorId == null || String(rec.vendorId) === '' || (fact !== 'plain' && fact !== 'html')) return null;
  const data = Buffer.isBuffer(html) ? html : Buffer.from(String(html == null ? '' : html), 'utf8');
  return { att: keptBodyName(rec.vendorId), msg: String(rec.vendorId), data, mime: 'text/html', textFrom: fact };
}
// ── THE STEPPER (r9873 U2; 主开发 r10280 — the ten lines as written, with its rulings) ─────────────────────────────────────────
// Every answer below is the caller's placed order: the adapter's own judgements, the cache's ledger, the vendor's reply, the counts and
// the instant. Nothing here reads a file, asks a vendor or reads a clock. ONE run a hub, its end line written ONCE (r10280 (5)).
// THE CONTRACT U3 STANDS ON (主开发 r10363 (5) (6) — sentences until U3 wires the landing):
//  · «a kept part» means a part kept WITH its fact (plain or html in the cached part's own meta): a landing cut short between the bytes
//    and their record (a stop between the cache's rename and its meta) leaves the mail STILL OWED — owedOf's keptPart is placed so.
//  · the landing hands the store the cache budget of the moment of the put (the engine's attachmentBudgetBytes(), read again AT the put,
//    never the store's own default): under a limit the person set the run lands nothing (orderVerdict's «limit-set»), so the run never
//    pushes a person's own file out to make room for parts nobody asked for.
//  · (主开发 r10498, for U3b and U3c) THE CALLER WRITES EVERY MAIL A VERDICT HANDS BACK — afterOdd's `mail`, its `restore`, nextOf's
//    `clamped` — and the row (its words, its mails, their states before the strikes) in the SAME write as the struck mail's state, before
//    the next ask: a restart inside a row leaves no strike that is never restored. hubVerdict and the write of `running` are ONE serialized
//    step (two verdicts read against a stale running place would both say go). The hold's `words` are a vendor's text: escaped wherever a
//    person reads them. The order is never built from every mail at every step (r10434 (i): a cursor and the exceptions).
//  · (主开发 r10584) the vendor's own 404 reaches the Gmail adapter's fault with its status inside the fault's detail: the caller hands
//    THAT status over (classify reads `status`), or every deleted mail becomes a hold of the whole run. A «hub-not-found» hold carries no
//    mark of its mail: if one mail repeats it, U3c ends or skips that mail after one hold. r10434 (i)'s cursor: U3b's
//    stepNext walks the store's order after the cursor in the first pass and the exception rows alone after it — nextOf only over the rows.

/** the ENDS a mail can have (M3): its own, kept in the run's state; «kept» is no end — it is the cache's part itself */
const ENDS = Object.freeze(['gone', 'plain-found', 'over', 'part-by-id', 'removed', 'outside', 'refused']);   // U3c unit B (r11190 2 (i)): «part-by-id» = a formatted part the vendor serves by its own id (not in the thread's read) — told apart from «over» (past the size bound), so a later unit may ask for exactly those
/** r10434 (U3a, line 3): THE STATE's SIDE FAILS CLOSED — any end the state holds, even a name this build does not know (a typo, a name
 *  a newer build wrote), is an END: the mail is never asked again, and the end line counts it under its own name. r10498 (2): a value of
 *  the WRONG TYPE (a number, an object) is an end too — never «owed» (endOf counts it «unreadable»). */
function hasEnd(end) { return end !== null && end !== undefined && end !== ''; }
/** the HOLDS (M3): the run stops where it is and asks nothing; none counts against a mail */
const HOLDS = Object.freeze(['vault-locked', 'signin-dead', 'scope-narrowed', 'refresh-failed', 'rate-minute', 'rate-day', 'account-changed',
  'pace-abort', 'store-error', 'disk-low', 'disk-unread', 'limit-set', 'history-bounded', 'account-unanswered', 'account-refused', 'hub-not-found',
  'scope-query', 'labels-not-found', 'labels-list-failed', 'scope-changed']);   // U3c unit B (r11290 / r11335): a scope the run can only hold, by its own name — lifted when the scope's words change
/** r10584: THE STATE READ BACK FAILS CLOSED, EVERY FIELD — a value not of its own kind is read as ONE STEP FROM THE MAIL's END, never as
 *  «first met» and never as nought (a count that fails open asks a mail at every pass for ever): a strike count that is not a whole
 *  number ≥ 0 reads REFUSE_AT − 1 — nothing (null) among them, and a count LEFT OUT beside a strike's time or pass (the stepper writes
 *  the three together); only a mail with no count and no strike at all is never struck (0). A «rowed» mark set to anything but false
 *  (or left out) reads as marked — nothing (null) among them. */
const struckOf = (m) => !!m && ((m.lastStrikeAt !== null && m.lastStrikeAt !== undefined) || (m.lastStrikePass !== null && m.lastStrikePass !== undefined));
function strikesOf(m) {
  const s = m && m.strikes;
  if (s === undefined && !struckOf(m)) return 0;   // never struck: no count and no strike's time or pass
  return typeof s === 'number' && Number.isInteger(s) && s >= 0 ? s : REFUSE_AT - 1;
}
function rowedOf(m) { const r = m && m.rowed; return r !== undefined && r !== false; }
/** r10363 (3): THE PROVIDER's QUOTA AND RATE REASONS — each a HOLD, never a strike; each name as the provider's own published pages spell
 *  it (exact case): Gmail's «Resolve errors» page (403, domain usageLimits: rateLimitExceeded, userRateLimitExceeded, dailyLimitExceeded;
 *  domainPolicy), Google Calendar's error page (403, usageLimits: quotaExceeded), the APIs' ErrorReason enum (RATE_LIMIT_EXCEEDED,
 *  RESOURCE_QUOTA_EXCEEDED) and AIP-193 (status RESOURCE_EXHAUSTED, HTTP 429). The caller places EVERY reason the reply carries (the
 *  legacy errors' reasons, the ErrorInfo reasons, the status name), a string or a list. */
const RATE_MINUTE_REASONS = Object.freeze(['rateLimitExceeded', 'userRateLimitExceeded', 'RATE_LIMIT_EXCEEDED', 'RESOURCE_EXHAUSTED']);
const RATE_DAY_REASONS = Object.freeze(['dailyLimitExceeded', 'quotaExceeded', 'RESOURCE_QUOTA_EXCEEDED']);
/** r10434 (U3a, line 4, point 7): the scope row keeps only names a Google page gives for an ACCOUNT's reach — domainPolicy (Gmail's page)
 *  and ACCESS_TOKEN_SCOPE_INSUFFICIENT (the ErrorReason enum: «the provided access token doesn't have at least one of the acceptable
 *  scopes»). insufficientPermissions and forbidden are dropped: Gmail's page names neither, and the one Google page that spells both
 *  (Cloud Storage's status codes) gives ONE resource's access — they take M4's road like any refusal no row names. */
const SCOPE_REASONS = Object.freeze(['domainPolicy', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT']);
/** r10498 (6): THE ROWS NO ADAPTER REACHES TODAY — the Gmail adapter hands over only the first legacy reason (errors[0].reason), never the
 *  ErrorInfo reasons nor the status name: these names match nothing until U3c hands those over (its own line) */
const UNREACHED_TODAY = Object.freeze(['RATE_LIMIT_EXCEEDED', 'RESOURCE_EXHAUSTED', 'RESOURCE_QUOTA_EXCEEDED', 'ACCESS_TOKEN_SCOPE_INSUFFICIENT']);
/** r10434 (iii): the same unnamed refusal on this many DIFFERENT mails in a row, while the account answers, is the account's */
const STREAK_AT = 3;
/** M4 (r10280 (1)): an ODD answer counts against a mail only when a live read of the account followed it, once a pass, and at least
 *  STRIKE_GAP_MS after the one before (a bad minute at the vendor never ends a mail for good); at the third the mail ends «refused» */
const REFUSE_AT = 3, STRIKE_GAP_MS = 15 * 60e3;
/** the run's asks (r10280 (4)): one full conversation read for both kinds; the live read (r10280 (2)): the account's cheapest */
const COST = Object.freeze({ conversation: 120, live: 1 });
/** L10: one account at a time a hub, six asks a minute a hub (the live read among them) */
const HUB_ASKS_PER_MIN = 6;

/** L1 — IS THIS MAIL OWED A BODY? `maybe` = the adapter's own keptTextMaybe(record) (never re-typed); `keptPart` = the cache's ledger
 *  holds a part under its reserved name WITH its fact (r10363 (5): a part with no fact — a landing cut short — is not kept: owed; a part
 *  trimmed later is no longer there: owed again); `end` = its own end, if any */
function owedOf({ maybe = false, keptPart = false, end = null } = {}) {
  return maybe === true && keptPart !== true && !hasEnd(end);
}

/** M3 — THE ONE TABLE: a reply → {cls: 'ok' | 'end' | 'hold' | 'odd', why}. `answer` = {ok: true} | {end: name} (judged by the caller from
 *  the reply: no formatted part → 'plain-found', past the byte bound → 'over', …) | {hold: name} (the hub's own door) | {code, status,
 *  reason} (the vendor's answer: `code` = the ADAPTER's own judgement, its ChannelError code — 'not-found', 'auth-expired', 'rate-limited',
 *  'forbidden', 'transport', 'vendor-error' — handed over, never re-typed (r10434, line 4)) | {error} (no answer: a transport failure).
 *  An ABSENT field and a NULL one are both absent (r10434, line 3: a caller that fills defaults turns nothing into a hold). The vendor's
 *  OWN 404 for that id is «gone» — never the hub's. A refusal (a 403, the adapter's «forbidden») that no row names — no reason, or a
 *  reason no row holds — goes M4's road (odd, marked `refusal`, with its own `words`): the account's live read decides (r10431 (4)). */
function classify(answer) {
  const a = answer && typeof answer === 'object' ? answer : {};
  if (a.ok === true) return { cls: 'ok', why: 'ok' };
  if (typeof a.end === 'string' && ENDS.includes(a.end) && a.end !== 'refused') return { cls: 'end', why: a.end };
  if (typeof a.hold === 'string' && HOLDS.includes(a.hold)) return { cls: 'hold', why: a.hold };
  // r10363 (2) FAIL CLOSED: a hold or an end the table does not know (a typo, a new hub-side hold with no row, «refused» handed in as an
  // answer) is a HOLD by name — never an odd answer that would strike every mail for a hub-side reason
  if (a.hold != null) return { cls: 'hold', why: 'unknown-hold', name: String(a.hold) };
  if (a.end != null) return { cls: 'hold', why: 'unknown-end', name: String(a.end) };
  const st = Number(a.status), code = typeof a.code === 'string' ? a.code : '';
  const reasons = (Array.isArray(a.reason) ? a.reason : [a.reason]).filter((r) => typeof r === 'string' && r !== '');
  const any = (names) => reasons.some((r) => names.includes(r));
  if (st === 404) return { cls: 'end', why: 'gone' };   // r10498 (4): «gone» ONLY on the vendor's own 404 for that id
  if (code === 'not-found') return { cls: 'hold', why: 'hub-not-found' };   // the adapter's not-found with no 404 is the HUB's (gmail.js throws it with no status): never a mail's end
  if (code === 'auth-expired' || st === 401) return { cls: 'hold', why: 'signin-dead' };
  if (code === 'rate-limited' || st === 429 || st === 403) {   // r10363 (3): the provider's quota and rate refusals are holds
    // U3c unit C (C4): the vendor's STATED wait rides the hold (its Retry-After, in seconds — a positive finite number, else none)
    const ra = Number(a.retryAfterSec), waitMs = Number.isFinite(ra) && ra > 0 ? Math.round(ra * 1000) : null;
    if (any(RATE_DAY_REASONS)) return { cls: 'hold', why: 'rate-day', ...(waitMs ? { waitMs } : {}) };
    if (code === 'rate-limited' || st === 429 || any(RATE_MINUTE_REASONS)) return { cls: 'hold', why: 'rate-minute', ...(waitMs ? { waitMs } : {}) };
  }
  const refused = code === 'forbidden' || st === 403;
  if (refused && any(SCOPE_REASONS)) return { cls: 'hold', why: 'scope-narrowed' };
  if (refused) return { cls: 'odd', why: 'refused', refusal: true, words: reasons.length ? reasons.join(' · ') : (st > 0 ? `http-${st}` : 'refused') };   // r10498 (5): words never empty   // r10431 (4): M4's road, the live read decides
  return { cls: 'odd', why: code === 'transport' ? 'no-answer' : Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };   // a 5xx, a transport failure, any other answer
}

/** M4 (主开发 r10363 (1)) — MAY THIS MAIL BE ASKED NOW? THREE SEPARATE VISITS MEAN THREE ASKS: a mail set aside after its strike is NOT
 *  ASKED AGAIN in the same pass, nor before STRIKE_GAP_MS after that strike. `mail` = {strikes, lastStrikeAt, lastStrikePass} →
 *  {go: true} | {wait: 'set-aside', until, why: 'same-pass' | 'gap'} (`until` = the first instant it may be asked, in a later pass). */
/** the strike time as every verdict reads it: a number not later than now; a time later than now (a clock set back, r10434 line 1) or a
 *  value that is not a number (r10498 (2): never NaN, which would let every gap pass) reads as NOW */
function strikeAtOf(m, now) {
  const raw = m.lastStrikeAt;
  return typeof raw === 'number' && Number.isFinite(raw) && raw <= Number(now) ? raw : Number(now);
}
function mayAsk(mail, { pass = 0, now = 0 } = {}) {
  const m = mail || {};
  if (m.lastStrikeAt === null || m.lastStrikeAt === undefined) return { go: true };
  const at = strikeAtOf(m, now);
  const until = at + STRIKE_GAP_MS;
  if (m.lastStrikePass === pass) return { wait: 'set-aside', until, why: 'same-pass' };
  if (Number(now) < until) return { wait: 'set-aside', until, why: 'gap' };
  return { go: true };
}

/** r10434 (U3a, line 1) + r10498 (1): THE CLAMP — a strike time later than now, or one that is not a number, becomes now, so a clock set
 *  back holds a mail at most one gap. THE VERDICTS HAND IT BACK THEMSELVES (afterOdd's `mail`, nextOf's `clamped`): a caller that writes
 *  what a verdict hands back cannot forget it. → the mail (the same object when nothing changes) */
function clampFuture(mail, now = 0) {
  const m = mail || {};
  if (m.lastStrikeAt === null || m.lastStrikeAt === undefined) return m;
  const at = strikeAtOf(m, now);
  return at === m.lastStrikeAt ? m : { ...m, lastStrikeAt: at };
}

/** r10434 (iii), as r10498 restates it — THE ROW OF UNNAMED REFUSALS: classify's answer for the ask just made → the row as it stands after
 *  it (null: broken). Only an unnamed refusal (classify's `refusal`) keeps a row; any other answer — kept, an end, a hold, any other odd
 *  reply — breaks it. Which mails JOIN it is afterOdd's: (L1) only a mail met for the FIRST time (no strike of its own, never in a row
 *  that held); (L2) a hold of this kind never forms twice on the same mails; (L3) the rule costs at most STREAK_AT asks a hold beyond the
 *  plain road (each refused mail three asks). */
function streakOf(streak, c) {
  return c && c.cls === 'odd' && c.refusal === true ? (streak || null) : null;
}

/** M4 — AFTER AN ODD ANSWER and the live read the run asked for it: `mail` = {strikes, lastStrikeAt, lastStrikePass}; `liveOk` = the live
 *  read answered; `pass` = the walk's pass; `now` = the placed instant; `id` = the mail's id; `c` = classify's answer; `streak` = the row
 *  streakOf left → {mail, next: 'hold' | 'aside' | 'refused', notBefore?, why?, words?, restore?, streak}. A failed live read is a HOLD
 *  («account-unanswered») and counts nothing. A strike counts only where mayAsk let the ask go (once a pass, STRIKE_GAP_MS after the one
 *  before); struck, the mail is set ASIDE until `notBefore` — nextOf never hands it out before then. r10434 (iii): THE SAME UNNAMED REFUSAL
 *  ON THREE DIFFERENT MAILS IN A ROW, while the account answers, is the ACCOUNT's: the run HOLDS («account-refused», by the refusal's own
 *  `words`), the third mail is not struck, and `restore` hands back the row's earlier mails as they stood before their strikes (the caller
 *  writes them: the streak's strikes are not counted). */
function afterOdd(mail, { liveOk = false, pass = 0, now = 0, id = null, c = null, streak = null } = {}) {
  const m = clampFuture({ lastStrikeAt: null, lastStrikePass: null, ...(mail || {}) }, now);   // r10498 (1): the clamp handed back; a count left out stays out (strikesOf reads it)
  if (liveOk !== true) return { mail: m, next: 'hold', why: 'account-unanswered', streak: null };
  const refusal = c && c.cls === 'odd' && c.refusal === true;
  const key = id === null || id === undefined || id === '' ? null : String(id);   // r10498 (2): a mail with no id is never a key
  const words = refusal ? (String(c.words || '') || 'refused') : '';
  const firstMet = strikesOf(m) === 0 && !rowedOf(m);   // r10498 (L1, L2): met for the FIRST time, never in a row that held
  // a row read back is held to its KIND and its SIZE (r10584): words a text, fewer than STREAK_AT mails, each a distinct id, the states an object
  const rowOk = !!(streak && typeof streak === 'object' && typeof streak.words === 'string' && Array.isArray(streak.ids) && streak.ids.length < STREAK_AT
    && streak.ids.every((k) => typeof k === 'string' && k !== '') && new Set(streak.ids).size === streak.ids.length
    && streak.before && typeof streak.before === 'object' && !Array.isArray(streak.before));
  const joins = refusal && firstMet && key !== null;
  const same = joins && rowOk && streak.words === words && !streak.ids.includes(key);
  const row = joins ? (same ? streak : { words, ids: [], before: {} }) : null;
  if (row && row.ids.length + 1 >= STREAK_AT) {   // the account's refusal: the row's earlier mails handed back as they stood, each on its own road from now on (L2)
    const restore = {}; for (const k of row.ids) {   // only the mails the row truly names; a state of the wrong kind comes back one step from its end
      if (!Object.prototype.hasOwnProperty.call(row.before, k)) continue;
      const was = row.before[k];
      restore[k] = was && typeof was === 'object' && !Array.isArray(was) ? { ...was, rowed: true } : { strikes: REFUSE_AT - 1, lastStrikeAt: null, lastStrikePass: null, rowed: true };
    }
    return { mail: { ...m, rowed: true }, next: 'hold', why: 'account-refused', words, restore, streak: null };
  }
  const counts = mayAsk(m, { pass, now }).go === true;
  if (!counts) return { mail: m, next: 'aside', notBefore: strikeAtOf(m, now) + STRIKE_GAP_MS, streak: row };
  const strikes = strikesOf(m) + 1;   // r10584: a count of the wrong kind is one step from the end, never nought
  const out = { ...m, strikes, lastStrikeAt: Number(now), lastStrikePass: pass };
  const next = row ? { words, ids: [...row.ids, key], before: { ...row.before, [key]: m } } : null;
  if (strikes >= REFUSE_AT) return { mail: { ...out, end: 'refused' }, next: 'refused', streak: next };
  return { mail: out, next: 'aside', notBefore: Number(now) + STRIKE_GAP_MS, streak: next };
}

/** M5 — THE PLACE KEPT for a restart: in the walk's order, the first mail with neither its part kept nor an end of its own; a mail passed
 *  by or set aside stops it there (a restart never passes it by). It is never which mail to ask: that is nextOf. → its index (the set's
 *  length when every mail has its end) */
function placeOf(order) {
  const list = Array.isArray(order) ? order : [];
  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (!(x.keptPart === true || hasEnd(x.end))) return i; }
  return list.length;
}
/** M4 + M5 (主开发 r10363 (1)) — THE NEXT ASK: `order` = the set in the walk's order, each {keptPart, end, mail}; `pass` = the walk's pass
 *  now; `now` = the placed instant. → {ask: index, pass} — the first owed mail mayAsk lets go in this pass, else in the next pass (this
 *  one has nothing left to ask: the next begins) | {wait: 'set-aside', until} — only mails set aside are left: THE RUN WAITS, ASKING
 *  NOTHING, until the earliest of them may be asked (the module's own time, never a caller's pause) | {done: true} — every mail has its end */
function nextOf(order, { pass = 0, now = 0 } = {}) {
  const list = Array.isArray(order) ? order : [];
  const open = (x) => !(x.keptPart === true || hasEnd(x.end));
  // r10498 (1): every owed mail whose strike time had to be clamped is HANDED BACK clamped — the caller writes it, so a wait never slides
  const clamped = [];
  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (open(x) && x.mail) { const cm = clampFuture(x.mail, now); if (cm !== x.mail) clamped.push({ index: i, mail: cm }); } }
  let owed = 0;
  for (const p of [pass, pass + 1]) {
    for (let i = 0; i < list.length; i++) {
      const x = list[i] || {};
      if (!open(x)) continue;
      owed++;
      if (mayAsk(x.mail, { pass: p, now }).go === true) return { ask: i, pass: p, clamped };
    }
    if (owed === 0) return { done: true, clamped };
  }
  // r10434 (U3a, line 3): the earliest time by a FOLD, never a spread — a very large owed set cannot throw
  let until = Infinity;
  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (open(x)) until = Math.min(until, mayAsk(x.mail, { pass: pass + 1, now }).until); }
  return { wait: 'set-aside', until, clamped };
}
/** M5 — THE END: written only when EVERY mail of the set has its own end (a kept part, found gone, found plain, refused, over, removed,
 *  outside) — never «still owed»; written ONCE (`written` = the run's state says it was). → {done, write, counts} */
function endOf(order, { written = false } = {}) {
  const counts = { kept: 0, gone: 0, 'plain-found': 0, refused: 0, over: 0, removed: 0, outside: 0 };
  let done = true;
  for (const x0 of Array.isArray(order) ? order : []) {
    const x = x0 || {};
    if (x.keptPart === true) counts.kept++;
    else if (hasEnd(x.end)) { const k = typeof x.end === 'string' ? x.end : 'unreadable'; counts[k] = (counts[k] || 0) + 1; }
    else done = false;
  }
  return { done, write: done && written !== true, counts };
}

/** L7 — MAY THE RUN ASK NOW? → {go: true} | {wait: why}. It waits only behind work that could ask now — a walk a person turned on, a file
 *  the account's fetch by itself holds READY (its own ready test) — never behind a timer; then behind a storage limit the person set (M2:
 *  nothing lands while one is set), its share (the background share left must cover the ask's WHOLE cost; below one ask the run is held,
 *  by name) and the pace (the account's pace idle). */
function orderVerdict({ personWalk = false, readyFile = false, limitSet = false, shareLeft = 0, ask = 'conversation', paceIdle = true } = {}) {
  if (personWalk === true) return { wait: 'person-walk' };
  if (readyFile === true) return { wait: 'ready-file' };
  if (limitSet === true) return { wait: 'limit-set' };
  if (!(Number(shareLeft) >= (COST[ask] || COST.conversation))) return { wait: 'share-held' };
  if (paceIdle !== true) return { wait: 'pace' };
  return { go: true };
}

/** L8 — IS THIS CONVERSATION IN THE ACCOUNT's COVERAGE? By the THREAD's labels (the union of its messages' labels in the one full
 *  conversation read — a per-message judge would drop a person's own sent replies). `scope` = {kind: 'inbox' | 'all' | 'labels' | 'query',
 *  ids}: inbox — the thread carries INBOX; all — any thread but spam and trash; labels — the thread carries one of the ids (the names
 *  mapped to ids by one labels.list, the caller's); query — the account's run HOLDS (no judge named for a search scope). → 'in' | 'outside' | 'hold' */
function coverageOf(scope, threadLabels) {
  const sc = scope && typeof scope === 'object' ? scope : { kind: 'inbox' };
  const L = new Set(Array.isArray(threadLabels) ? threadLabels.map(String) : []);
  if (sc.kind === 'query') return 'hold';
  if (sc.kind === 'all') return L.has('SPAM') || L.has('TRASH') ? 'outside' : 'in';
  if (sc.kind === 'labels') return (Array.isArray(sc.ids) ? sc.ids : []).some((id) => L.has(String(id))) ? 'in' : 'outside';
  return L.has('INBOX') ? 'in' : 'outside';
}

/** L10 — THE HUB's DOOR: ONE run a hub (nothing here starts a second), ONE account at a time, at most six asks a minute a hub (the live
 *  read among them). `running` = the account the run is on now (null: none); `runningHeld` = that account's run is HELD now (r10363 (4):
 *  a held account GIVES UP the one running place, so one account on a long hold — a sign-in dead, a limit set, a query scope — never
 *  makes every other account wait for good); `asksLastMinute` = the hub's asks of this run in the last 60 s (the caller counts on its
 *  clock). → {go: true, running} | {wait: why}. r10434 (U3a, line 2): every go NAMES the running account, and the caller writes it —
 *  the account let in while the running one is held BECOMES the running one, and the held one, when its hold lifts, waits behind it:
 *  never two accounts at once. `runningDone` = the running account's run has ENDED (its end line written): its place is free (r10498 (3)). */
function hubVerdict({ account = null, running = null, runningHeld = false, runningDone = false, asksLastMinute = 0 } = {}) {
  // r10498 (3): the running place knows a run is DONE as it knows a run is held — an account whose run ended never keeps the slot
  if (running !== null && running !== account && runningHeld !== true && runningDone !== true) return { wait: 'another-account' };
  if (Number(asksLastMinute) >= HUB_ASKS_PER_MIN) return { wait: 'hub-minute' };
  return { go: true, running: account };
}

// ── U3c unit C (主开发 r11120 C1 / C3 / C4; r10434 (iv)): WHAT A HOLD ASKS OF A PERSON, ITS RETRIES, THE WORKING LINE's FIGURE ─────────
/** r10434 (iv): A HOLD A PERSON MUST LIFT asks NOTHING while it stands — a person's act on that account (a sign-in, an edit, a
 *  Reconnect, the storage limit changed) starts the run again — and is the ONE line the account's own page says (C1; the storage limit's
 *  is a quiet WAIT, the person's own choice: r15475). */
const PERSON_HOLDS = Object.freeze(['signin-dead', 'scope-narrowed', 'limit-set', 'state-unreadable', 'account-refused']);
/** r10434 (iv): A HOLD THAT CAN LIFT BY ITSELF — a rate (the minute's, the day's), an odd reply whose live read was refused
 *  (account-unanswered), a token refresh that failed, a pace that gave up the call — says NOTHING while it waits (C1) and is tried again
 *  (C4). Every other hold (the hub's own: another hub, an owner that cannot be read, the store, the disk, the vault, a setting, the
 *  scope's, an unknown name) is neither: not on this ladder (some are looked at again once an hour: HUB_RETRY_HOLDS), and never an END
 *  written by the retries (an end is a write of the state — one the store refuses, or one that would end the run for the hub that owns it). */
const SELF_HOLDS = Object.freeze(['rate-minute', 'rate-day', 'account-unanswered', 'refresh-failed', 'pace-abort']);
/** 主开发 r15475: A HOLD OF THE HUB's OWN THAT CAN PASS — its disk nearly full, its disk not read, its storage failing a read or a write — is
 *  TRIED AGAIN ONCE AN HOUR (HUB_RETRY_MS since it was met) and SAID on the account's own page in ONE quiet line (`wait`: never counted as
 *  the account needing the person). Before, each stood in silence until the hub's next start: a disk with room again, and a run that waited
 *  for a restart nobody knew it needed. No count and no end: the DISK is looked at, no call made (DISK_HOLDS); the storage's makes at most
 *  one ask an hour. NOT among them, each with its reason: another hub's (the run is that hub's), an owner that cannot be read (its listing
 *  is kept until the next start), a vendor's «not found» that names no mail (r10584), an account purged under its ask («account-changed»:
 *  its removal drops the run), an unknown name. */
const HUB_RETRY_HOLDS = Object.freeze(['disk-low', 'disk-unread', 'store-error']);
const DISK_HOLDS = Object.freeze(['disk-low', 'disk-unread']);
const HUB_RETRY_MS = 3600e3;
/** is a hub's own hold, met `heldMs` ago, tried again now? (a time not known is never «long enough») */
function hubRetryDue(why, heldMs) { return HUB_RETRY_HOLDS.includes(why) && typeof heldMs === 'number' && heldMs >= HUB_RETRY_MS; }
/** C4: A STREAK — a try is one meeting of a hold that lifts by itself (the ask that met it, and its live read where it has one), WHICHEVER
 *  such hold it is (主开发 r11839 M1), with no progress between. 主开发 r11970 (B): A STREAK ENDS THE RUN for that account ONLY AT A MEETING
 *  THAT IS BOTH THE SIXTH OR LATER AND A DAY OR MORE AFTER THE STREAK's FIRST MEETING (RETRY_STREAK_MS) — a busy first sync, minute limits
 *  stating a minute, a day's limit met late in a streak: none ends it before the day has passed. Between meetings, up to the fifth: the
 *  vendor's stated wait, else 15 minutes doubling (15, 30, 60, 120, 240) — and for A DAY's RATE 1 hour doubling (1, 2, 4, 8, 16 h: 主开发
 *  r11656), never less than that step whatever wait is stated (r11839 M3); FROM THE SIXTH MEETING ON every wait is AT LEAST the ladder's
 *  LAST step (4 h; a day's rate 16 h). So a day of a streak holds at most 12 meetings (five, then one at least every four hours until a day
 *  has passed) — at worst each the ask's three calls and the live read's two: 60 calls. A stated wait is held to RETRY_MAX_WAIT_MS (a day). */
const RETRY_TRIES = 6, RETRY_BASE_MS = 15 * 60e3, RETRY_DAY_BASE_MS = 3600e3, RETRY_MAX_WAIT_MS = 24 * 3600e3, RETRY_STREAK_MS = 24 * 3600e3, RETRY_N_MAX = 1000;
/** C4 — A SELF HOLD MET (again). `tries` = the meetings of ANY hold that lifts by itself before this one, with no progress between (0:
 *  its first — 主开发 r11839 M1: two such holds met in turn are ONE count, so no run asks for ever); `waitMs` = the vendor's stated wait
 *  (classify's), if any; `now` = the hub's clock; `since` = the streak's first meeting (the state's, or none). → {retry: {why, n, until,
 *  since}} (the count, the instant the hold is lifted and the streak's first meeting — the state carries all three: a restart neither
 *  forgets them nor asks early; the wait follows the ladder of the hold met NOW) | {end: why} (the sixth or a later meeting, a day or more
 *  after the streak's first — r11970 (B): the run ENDS for that account under the name of the hold met then) | {none: true} (not a self
 *  hold: no retry here). A DAY's rate waits the LONGER of the stated wait and its ladder's step (r11839 M3: a day's limit that states a
 *  minute is still tried across more than a day); every other self hold takes the stated wait where there is one. */
function retryVerdict({ why = '', tries = 0, waitMs = null, now = 0, since = null } = {}) {
  if (!SELF_HOLDS.includes(why)) return { none: true };
  const n = (Number.isSafeInteger(tries) && tries >= 0 ? tries : RETRY_TRIES - 1) + 1;   // a count that is not a count reads as the sixth (fail closed: never a try for ever — the day still decides, and every wait is the last step's)
  const t = Number(now);
  // r11970 (B): the streak's FIRST meeting — kept with the count; none known (a count the lined unit or its follow wrote, or a first
  // meeting) → THIS meeting: the streak's day is counted from here, so an end can only come later than the law, never earlier
  const first = Number.isFinite(since) && since <= t ? since : t;
  if (n >= RETRY_TRIES && t - first >= RETRY_STREAK_MS) return { end: why };
  const stated = Number.isFinite(waitMs) && waitMs > 0 ? Math.min(waitMs, RETRY_MAX_WAIT_MS) : 0;
  const base = (why === 'rate-day' ? RETRY_DAY_BASE_MS : RETRY_BASE_MS);
  const ladder = base * 2 ** (Math.min(n, RETRY_TRIES - 1) - 1);   // the ladder's steps; from the fifth on, its last
  const step = why === 'rate-day' ? Math.max(stated, ladder) : (stated || ladder);
  const wait = n >= RETRY_TRIES ? Math.max(step, base * 2 ** (RETRY_TRIES - 2)) : step;   // r11970 (B): from the sixth meeting on, never under the ladder's LAST step
  return { retry: { why, n: Math.min(n, RETRY_N_MAX), until: t + wait, since: first } };
}
/** r11656 (3): AN END THAT IS NOT THE RUN's OWN COMPLETION — the class of the hold it ended under, as the page says it in a person's words
 *  (one sentence a class): 'rate' (the minute's or the day's), 'unanswered', 'refresh', 'pace'; anything else (a version this build does
 *  not know, the folder gone) → null */
function stopClassOf(ended) {
  if (ended === 'rate-minute' || ended === 'rate-day') return 'rate';
  if (ended === 'account-unanswered') return 'unanswered';
  if (ended === 'refresh-failed') return 'refresh';
  if (ended === 'pace-abort') return 'pace';
  return null;
}
/** C4 — THE STATE's RETRY read back: {why, n, until, since?} of its own kind, else null (an end, a count and a time not of their kind fail
 *  closed: stateRead holds the whole state by name; `since` absent = a count written before r11970 — its streak begins at its next
 *  meeting). `now` bounds a time set ahead (a clock stepped back): never later than now + the longest wait. */
function retryOf(r, now = 0) {
  if (!isPlainRetry(r)) return null;
  return { why: r.why, n: r.n, until: Math.min(r.until, Number(now) + RETRY_MAX_WAIT_MS), ...(Number.isFinite(r.since) ? { since: r.since } : {}) };
}
function isPlainRetry(r) { return !!r && typeof r === 'object' && !Array.isArray(r) && SELF_HOLDS.includes(r.why) && Number.isSafeInteger(r.n) && r.n >= 1 && r.n <= RETRY_N_MAX && Number.isFinite(r.until) && (r.since === undefined || Number.isFinite(r.since)); }
/** C3 — THE WORKING LINE's FIGURE: owed CONVERSATIONS at the run's own pace — `perMin` = the asks a minute the hub's six let go with the
 *  calls an ask reserves (HUB_ASKS_PER_MIN − the ask's worst: an ask goes only while the minute holds fewer than six with its worst
 *  added). `owed` = the store's count (null: it could not be counted) → {minutes: m} under an hour | {hours: h} (rounded to the nearest
 *  whole hour, at least 1) | null (said without a figure) */
function convsPerMin(worstCalls) { return Number.isSafeInteger(worstCalls) && worstCalls >= 1 && worstCalls < HUB_ASKS_PER_MIN ? HUB_ASKS_PER_MIN - worstCalls : null; }
function workingFigure(owed, perMin) {
  if (!(Number.isSafeInteger(owed) && owed >= 0) || !(Number.isSafeInteger(perMin) && perMin >= 1)) return null;
  const minutes = Math.max(1, Math.ceil(owed / perMin));
  return minutes < 60 ? { minutes } : { hours: Math.max(1, Math.round(minutes / 60)) };
}
/** 主开发 r15488: WHAT ONE KEPT TEXT TAKES ON THE DISK, said beside the working line once KEPT_MEAN_FROM mails are kept (fewer say little of the
 *  rest) — the state's own bytes over its own count → whole KB in two figures (so the line moves with the size, never with every mail) |
 *  null (too few, or the size not known: keptAdd). A reading, never an estimate; nothing of the run is decided by it. */
const KEPT_MEAN_FROM = 100;
function keptMeanKb(state) {
  if (!isPlain(state) || !isCount(state.kept) || state.kept < KEPT_MEAN_FROM || !isCount(state.bytes)) return null;
  const kb = Math.max(1, Math.round(state.bytes / state.kept / 1024)), step = 10 ** Math.max(0, String(kb).length - 2);
  return Math.round(kb / step) * step;
}

/** L1's FACT, derived from the vendor's reply of now (PURE): a NON-EMPTY plain part carried INLINE gives «plain» (the old ingest kept it
 *  as the text), else «html» (the formatted part's words, or the snippet that stood in: a plain part served by attachment id, an empty
 *  one, none). `plainInline` = the inline text/plain body decoded (null when none, or served by attachment id). */
function factOf({ plainInline = null } = {}) {
  return typeof plainInline === 'string' && plainInline.trim().length > 0 ? 'plain' : 'html';
}

// ── U3b (主开发 r10434 (i) (ii), lines 1 and 2): THE RUN's STATE — AS LARGE AS ITS EXCEPTIONS, NEVER AS LARGE AS THE MAILBOX ─────────────
// One small file an account, named by the account's ID (never its address): <the channels folder>/<the account's id>/old-mail.json. A KEPT
// mail has NO row (its own part's fact says it is kept); the place is a CURSOR (the last mail the first pass passed, in the store's own
// order); a row exists only for a mail that struck or ended without a kept body. Passes after the first walk the ROWS alone (a fold over
// the exceptions, never over the mailbox). The caller writes every state a step hands back, and an EXCEPTION (a strike, an end, a row's
// restore, a clamp) is on disk BEFORE the next ask is chosen; a kept mail only moves the cursor (owed, never awaited): a restart re-offers
// at most the mails kept since the last write, and the store's order gives none of them (kept is not owed) but the ONE ask in flight.
const STATE_V = 1;
const STATE_FILE = 'old-mail.json';
const OWNER_PREFIX = 'old-mail.owner.';
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;   // a SAFE whole number: past 2^53 a pass + 1 is the same pass (the run would wait for ever)
const isPlain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** THE STATE THE START WRITES (L10's ledger road, U3c): pass 1, the cursor before the first mail, no rows; `bytes` = what the kept mails
 *  counted in `kept` take on the disk (r15488) */
function stateNew() { return { v: STATE_V, pass: 1, cursor: null, firstDone: false, kept: 0, bytes: 0, written: false, rows: {}, row: null }; }
/** r15488: `n` mails kept and their size, onto a state being made. A mail counted whose size is not told — or a state that has none (an
 *  earlier build's, a field not a count) — leaves the size NOT KNOWN for good: a mean is never made of a part. */
function keptAdd(st, n, bytes) {
  st.kept += n;
  if (n > 0) { const sum = isCount(st.bytes) && isCount(bytes) ? st.bytes + bytes : null; if (isCount(sum)) st.bytes = sum; else delete st.bytes; }
}
/** line 1 — ONE READ of the state → {state} | {missing: true} (a missing state starts NOTHING: only the start writes one) | {hold:
 *  'state-unreadable'} (a read that failed, a text that is no object, a top field not of its own kind — held by name, a person's to lift
 *  (r10434 (iv)); never started afresh) | {ended: 'state-version'} (a version this build does not know reads as ENDED, r9715's table).
 *  `read` = {value} (the parsed text) | {missing: true} | {error}. A mail's own row fails closed field by field (strikesOf, rowedOf,
 *  hasEnd); the run's row is judged by afterOdd at its use. `bytes` alone never holds the run: one that is no count reads as not known (it
 *  feeds a sentence, r15488). */
function stateRead(read) {
  if (!read || read.missing === true) return { missing: true };
  if (read.error || !isPlain(read.value)) return { hold: 'state-unreadable' };
  const v = read.value;
  if (v.v !== STATE_V) return { ended: 'state-version' };
  const ok = isCount(v.pass) && v.pass >= 1 && (v.cursor === null || (typeof v.cursor === 'string' && v.cursor !== '')) && typeof v.firstDone === 'boolean'
    && isCount(v.kept) && typeof v.written === 'boolean' && isPlain(v.rows) && Object.values(v.rows).every(isPlain)
    && (v.ended === undefined || v.ended === null || (typeof v.ended === 'string' && v.ended !== ''))   // U3c unit C (C4): the hold's name a run ENDED under
    && (v.retry === undefined || v.retry === null || isPlainRetry(v.retry));   // C4: a self hold's count and its lift's instant
  if (!ok) return { hold: 'state-unreadable' };
  const state = { v: STATE_V, pass: v.pass, cursor: v.cursor, firstDone: v.firstDone, kept: v.kept, ...(isCount(v.bytes) ? { bytes: v.bytes } : {}), written: v.written, rows: { ...v.rows }, row: v.row === undefined ? null : v.row, ...(typeof v.ended === 'string' ? { ended: v.ended } : {}), ...(isPlainRetry(v.retry) ? { retry: { why: v.retry.why, n: v.retry.n, until: v.retry.until, ...(Number.isFinite(v.retry.since) ? { since: v.retry.since } : {}) } } : {}) };   // r11970 (B): the streak's first meeting read back with its count
  return typeof v.ended === 'string' ? { ended: v.ended, state } : { state };   // an end under a hold's name: never asked again, its counts still read (C2)
}
/** THE NEXT ASK, the cursor's form (r10434 (i); r10498: the order is never built from every mail at every step). `page` = the store's
 *  next owed mails AFTER the cursor, in its own order, each {id, keptPart} (U3c's door: a mail with a kept part is not owed; the caller
 *  gives a few, never the mailbox). → {ask: id, pass} | {firstDone: true} (the store has no owed mail after the cursor: the first pass is
 *  over — write it, then step again) | nextOf's {wait} / {done} over the ROWS alone, with its `clamped` as ids. */
function stepNext(state, { page, now } = {}) {   // r10956 M1: no default page — a page not handed is not an empty one
  // r11014 T2 — M1's CLASS: no default of this step reads «not handed» as a value — a state that is not one, or a clock not handed, HOLDS
  if (!isPlain(state) || !isPlain(state.rows)) return { hold: 'store-error' };
  if (typeof now !== 'number' || !Number.isFinite(now)) return { hold: 'store-error' };
  const st = state;
  if (st.firstDone !== true) {
    // r10956 M1 — NOT READ IS NEVER EMPTY: a page that is not a list (a missing page too) HOLDS under the store's name; only a list with
    // nothing in it ends the first pass (else every mail after the cursor would never be asked, and the end said as true)
    if (!Array.isArray(page)) return { hold: 'store-error' };
    const list = page;
    if (!list.length) return { firstDone: true };   // ONLY an empty page ends the first pass — a page whose mails are all passed by never does
    let past = null;
    for (const x of list) {
      if (!x || typeof x.id !== 'string' || x.id === '') return { hold: 'store-error' };   // the store's order of the wrong kind: held, never guessed
      const r = st.rows[x.id];
      if (x.keptPart === true || (r && (hasEnd(r.end) || r.lastStrikePass === st.pass))) { past = x.id; continue; }   // kept, its end stands, or struck in this pass
      return { ask: x.id, pass: st.pass, first: true };
    }
    return { advance: past };   // the cursor moves past them (written, not awaited) and the store gives the next page
  }
  const ids = Object.keys(st.rows);
  const list = ids.map((id) => ({ id, mail: st.rows[id], end: st.rows[id].end }));
  const v = nextOf(list, { pass: st.pass, now });
  const clamped = (v.clamped || []).map((c) => ({ id: ids[c.index], mail: c.mail }));
  if (v.ask !== undefined) return { ask: ids[v.ask], pass: v.pass, clamped };
  return { ...v, clamped };
}
/** THE STATE AFTER ONE ASK (PURE): `id` = the mail asked; `out` = {kept: true, n?} | {end: why, n?} | {odd: afterOdd's verdict} | {hold} ; `n` = the
 *  owed mails the ask landed (its conversation's read lands every one, the asked mail's own end or not); `pass`
 *  = the ask's pass. → {state, land} — `land` true: an EXCEPTION, on disk BEFORE the next ask (the struck mail, the run's row, a row's
 *  restore — ONE write); false: a kept mail, the cursor alone (owed, not awaited). In the first pass the cursor moves past the mail. A
 *  HOLD (classify's) settles nothing: the state as it stood, the cursor unmoved — the mail is asked again when the hold lifts. `out.bytes` =
 *  what those `n` take on the disk (keptAdd: not told, the size is not known from there on). */
function stateAfter(state, { id, out, pass, first = false } = {}) {
  if (out && out.hold !== undefined) return { state, land: false };
  // r11014 T2 — an outcome not handed, or none of the four kinds, or a pass that is not one, HOLDS (the state as it stood, the cursor
  // unmoved): never a cursor moved past a mail it never asked; `first` moves the cursor only when it is exactly true
  const known = !!out && (out.kept === true || out.end !== undefined || !!out.odd || out.skip === true);
  if (!known || !isCount(pass) || pass < 1 || !isPlain(state)) return { state, land: false, hold: 'store-error' };
  const st = { ...state, rows: { ...state.rows } };
  if (pass !== st.pass) st.pass = pass;
  if (first === true) st.cursor = id;
  if (out.skip === true) return { state: st, land: false };   // stepNext's advance: the cursor alone
  // a kept mail and an end BREAK the run's row (no refusal); a kept mail lands its write only when it changes an exception — its own row
  // gone, or a row broken (a restart must never bring back a row a kept mail broke: refused · kept · refused · refused holds nothing)
  if (out.kept === true) { if (st.rows[id]) delete st.rows[id]; keptAdd(st, Number.isSafeInteger(out.n) && out.n >= 0 ? out.n : 1, out.bytes);   // U3c unit C (C2): the mails the ask landed (one ask lands its conversation's owed mails)
    st.row = null; return { state: st, land: !!state.rows[id] || state.row !== null }; }
  if (out.end !== undefined) { st.rows[id] = { ...(st.rows[id] || {}), end: String(out.end) }; if (Number.isSafeInteger(out.n) && out.n > 0) keptAdd(st, out.n, out.bytes);   // r11839 (small): the asked mail ended, yet other owed mails of its conversation landed in that ask — they count
    st.row = null; return { state: st, land: true }; }
  const r = out.odd;
  if (!r) return { state: st, land: false };
  for (const [k, was] of Object.entries(r.restore || {})) st.rows[k] = was;
  st.rows[id] = r.mail;
  st.row = r.next === 'hold' ? null : (r.streak || null);
  return { state: st, land: true };
}
/** the CLAMPED strike times a step handed back (stepNext's `clamped`, by id) written into the rows → {state, land} (r10498 (1): written
 *  before the ask, so a wait never slides) */
function stateClamped(state, clamped) {
  const list = Array.isArray(clamped) ? clamped.filter((c) => c && typeof c.id === 'string' && state.rows[c.id]) : [];
  if (!list.length) return { state, land: false };
  const st = { ...state, rows: { ...state.rows } };
  for (const c of list) st.rows[c.id] = c.mail;
  return { state: st, land: true };
}
/** THE END over the exceptions: done when the first pass is over and every row has its end; the counts by name (kept = the state's count). */
function stateEnd(state) {
  const st = isPlain(state) ? state : stateNew();   // r11014 T2: a state not handed is never ended (stateNew: its first pass not over) — nothing said
  const e = endOf(Object.values(st.rows).map((m) => ({ end: m.end })), { written: st.written });
  const done = st.firstDone === true && e.done;
  return { done, write: done && st.written !== true, counts: { ...e.counts, kept: st.kept } };
}
/** line 2 — NEVER TWO RUNS ACROSS HUB PROCESSES: the owner is a GENERATION of marks, each an EXCLUSIVE create of
 *  <account's folder>/old-mail.owner.<g> holding {pid, start, bootId} (the process and ITS start). `marks` = the generations read, each
 *  {g, pid, start, bootId} or {g, unreadable: true}; `self` = this process's mark; `verdictOf(mark)` = src/proc-identity.js's verdict.
 *  → {own: g} (the newest is ours) | {take: g + 1} (none, or the newest one's process is gone — its pid recycled, a zombie, another boot:
 *  the exclusive create of the next generation; one taker wins, the other meets the file) | {hold: 'another-hub'} (a live owner, or one
 *  this process cannot judge — never taken) | {hold: 'owner-unreadable'} (a mark, or the folder's listing, that cannot be read). Before
 *  EVERY ask the owner checks that no generation after its own exists.
 *  r10956 S5 — WHAT THE SCHEME ASSUMES: ONE MACHINE A DATA FOLDER (a mark of another boot reads gone: right where a pod is rebuilt, wrong
 *  for two machines on one folder at once) and HARD LINKS (the exclusive create is a link; where a file system has none the create is a
 *  check and then a write: the mark READ BACK after a take, compared before the run is owned, NARROWS the race of two takers and does not
 *  close it — each may read back its own mark before the other's lands, and the check at each ask compares generation numbers only —
 *  r11014 T4). */
function ownerVerdict(marks, { self = null, verdictOf = () => 'unknown' } = {}) {
  if (!Array.isArray(marks)) return { hold: 'owner-unreadable' };   // r11014 T2: marks not read are never «no marks» (which would take)
  const list = marks.filter((m) => m && Number.isInteger(m.g) && m.g >= 1);
  if (!list.length) return { take: 1 };
  const top = list.reduce((a, b) => (b.g > a.g ? b : a));
  if (top.unreadable === true) return { hold: 'owner-unreadable' };   // r10956 S1: a refusal names its door — a mark (or the folder's listing) that cannot be read, never «another hub»
  if (self && top.pid === self.pid && top.start === self.start && top.bootId === self.bootId) return { own: top.g };
  let v;
  try { v = verdictOf(top); } catch { v = 'unknown'; }
  return v === 'gone' || v === 'pid-recycled' || v === 'zombie' ? { take: top.g + 1 } : { hold: 'another-hub' };
}

module.exports = { KEPT_BODY_PREFIX, keptBodyName, isKeptBodyName, keptBodyLanding,
  ENDS, HOLDS, RATE_MINUTE_REASONS, RATE_DAY_REASONS, SCOPE_REASONS, UNREACHED_TODAY, REFUSE_AT, STRIKE_GAP_MS, STREAK_AT, COST, HUB_ASKS_PER_MIN,
  PERSON_HOLDS, SELF_HOLDS, HUB_RETRY_HOLDS, DISK_HOLDS, HUB_RETRY_MS, hubRetryDue, RETRY_TRIES, RETRY_BASE_MS, RETRY_DAY_BASE_MS, RETRY_MAX_WAIT_MS, RETRY_STREAK_MS, RETRY_N_MAX, convsPerMin, retryVerdict, retryOf, stopClassOf, workingFigure, KEPT_MEAN_FROM, keptMeanKb,
  hasEnd, strikesOf, rowedOf, owedOf, classify, mayAsk, clampFuture, streakOf, afterOdd, placeOf, nextOf, endOf, orderVerdict, coverageOf, hubVerdict, factOf,
  STATE_V, STATE_FILE, OWNER_PREFIX, stateNew, stateRead, stepNext, stateAfter, stateClamped, stateEnd, ownerVerdict };
