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

/** the ENDS a mail can have (M3): its own, kept in the run's state; «kept» is no end — it is the cache's part itself */
const ENDS = Object.freeze(['gone', 'plain-found', 'over', 'removed', 'outside', 'refused']);
/** the HOLDS (M3): the run stops where it is and asks nothing; none counts against a mail */
const HOLDS = Object.freeze(['vault-locked', 'signin-dead', 'scope-narrowed', 'refresh-failed', 'rate-minute', 'rate-day', 'account-changed',
  'pace-abort', 'store-error', 'disk-low', 'limit-set', 'history-bounded']);
/** M4 (r10280 (1)): an ODD answer counts against a mail only when a live read of the account followed it, once a pass, and at least
 *  STRIKE_GAP_MS after the one before (a bad minute at the vendor never ends a mail for good); at the third the mail ends «refused» */
const REFUSE_AT = 3, STRIKE_GAP_MS = 15 * 60e3;
/** the run's asks (r10280 (4)): one full conversation read for both kinds; the live read (r10280 (2)): the account's cheapest */
const COST = Object.freeze({ conversation: 120, live: 1 });
/** L10: one account at a time a hub, six asks a minute a hub (the live read among them) */
const HUB_ASKS_PER_MIN = 6;

/** L1 — IS THIS MAIL OWED A BODY? `maybe` = the adapter's own keptTextMaybe(record) (never re-typed); `keptPart` = the cache's ledger
 *  holds a part under its reserved name (a part trimmed later is no longer there: owed again); `end` = its own end, if any */
function owedOf({ maybe = false, keptPart = false, end = null } = {}) {
  return maybe === true && keptPart !== true && !ENDS.includes(end);
}

/** M3 — THE ONE TABLE: a reply → {cls: 'ok' | 'end' | 'hold' | 'odd', why}. `answer` = {ok: true} | {end: name} (judged by the caller from
 *  the reply: no formatted part → 'plain-found', past the byte bound → 'over', …) | {hold: name} (the hub's own door) | {status, reason}
 *  (the vendor's HTTP answer) | {error} (no answer: a transport failure). The vendor's OWN 404 for that id is «gone» — never the hub's. */
function classify(answer) {
  const a = answer && typeof answer === 'object' ? answer : {};
  if (a.ok === true) return { cls: 'ok', why: 'ok' };
  if (typeof a.end === 'string' && ENDS.includes(a.end) && a.end !== 'refused') return { cls: 'end', why: a.end };
  if (typeof a.hold === 'string' && HOLDS.includes(a.hold)) return { cls: 'hold', why: a.hold };
  const st = Number(a.status), reason = String(a.reason || '');
  if (st === 404) return { cls: 'end', why: 'gone' };
  if (st === 401) return { cls: 'hold', why: 'signin-dead' };
  if (st === 429 || (st === 403 && /^(rateLimitExceeded|userRateLimitExceeded)$/.test(reason))) return { cls: 'hold', why: 'rate-minute' };
  if (st === 403 && reason === 'dailyLimitExceeded') return { cls: 'hold', why: 'rate-day' };
  if (st === 403 && /^(insufficientPermissions|forbidden)$/.test(reason)) return { cls: 'hold', why: 'scope-narrowed' };
  return { cls: 'odd', why: Number.isFinite(st) && st > 0 ? `http-${st}` : 'no-answer' };   // a 5xx, a transport failure, any other answer
}

/** M4 — AFTER AN ODD ANSWER and the live read the run asked for it: `mail` = {strikes, lastStrikeAt, lastStrikePass}; `liveOk` = the live
 *  read answered; `pass` = the walk's pass; `now` = the placed instant → {mail, next: 'hold' | 'aside' | 'refused'}. A failed live read
 *  is a HOLD (the account does not reply now) and counts nothing. A strike counts once a pass and STRIKE_GAP_MS after the one before;
 *  struck, the mail is set ASIDE: the walk moves on and comes back to it at the end of its pass (never three asks back to back). */
function afterOdd(mail, { liveOk = false, pass = 0, now = 0 } = {}) {
  const m = { strikes: 0, lastStrikeAt: null, lastStrikePass: null, ...(mail || {}) };
  if (liveOk !== true) return { mail: m, next: 'hold' };
  const counts = m.lastStrikePass !== pass && (m.lastStrikeAt === null || Number(now) - Number(m.lastStrikeAt) >= STRIKE_GAP_MS);
  if (!counts) return { mail: m, next: 'aside' };
  const strikes = m.strikes + 1;
  const out = { ...m, strikes, lastStrikeAt: Number(now), lastStrikePass: pass };
  if (strikes >= REFUSE_AT) return { mail: { ...out, end: 'refused' }, next: 'refused' };
  return { mail: out, next: 'aside' };
}

/** M5 — THE PLACE: in the walk's order, the first mail with neither its part kept nor an end of its own; a mail passed by or set aside
 *  stops it there. → its index (the set's length when every mail has its end) */
function placeOf(order) {
  const list = Array.isArray(order) ? order : [];
  for (let i = 0; i < list.length; i++) { const x = list[i] || {}; if (!(x.keptPart === true || ENDS.includes(x.end))) return i; }
  return list.length;
}
/** M5 — THE END: written only when EVERY mail of the set has its own end (a kept part, found gone, found plain, refused, over, removed,
 *  outside) — never «still owed»; written ONCE (`written` = the run's state says it was). → {done, write, counts} */
function endOf(order, { written = false } = {}) {
  const counts = { kept: 0, gone: 0, 'plain-found': 0, refused: 0, over: 0, removed: 0, outside: 0 };
  let done = true;
  for (const x0 of Array.isArray(order) ? order : []) {
    const x = x0 || {};
    if (x.keptPart === true) counts.kept++;
    else if (ENDS.includes(x.end)) counts[x.end]++;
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
 *  read among them). `running` = the account the run is on now (null: none); `asksLastMinute` = the hub's asks of this run in the last
 *  60 s (the caller counts on its clock). → {go: true} | {wait: why} */
function hubVerdict({ account = null, running = null, asksLastMinute = 0 } = {}) {
  if (running !== null && running !== account) return { wait: 'another-account' };
  if (Number(asksLastMinute) >= HUB_ASKS_PER_MIN) return { wait: 'hub-minute' };
  return { go: true };
}

/** L1's FACT, derived from the vendor's reply of now (PURE): a NON-EMPTY plain part carried INLINE gives «plain» (the old ingest kept it
 *  as the text), else «html» (the formatted part's words, or the snippet that stood in: a plain part served by attachment id, an empty
 *  one, none). `plainInline` = the inline text/plain body decoded (null when none, or served by attachment id). */
function factOf({ plainInline = null } = {}) {
  return typeof plainInline === 'string' && plainInline.trim().length > 0 ? 'plain' : 'html';
}

module.exports = { KEPT_BODY_PREFIX, keptBodyName, isKeptBodyName, keptBodyLanding,
  ENDS, HOLDS, REFUSE_AT, STRIKE_GAP_MS, COST, HUB_ASKS_PER_MIN, owedOf, classify, afterOdd, placeOf, endOf, orderVerdict, coverageOf, hubVerdict, factOf };
