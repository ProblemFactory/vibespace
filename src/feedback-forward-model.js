'use strict';
// AGENT FEEDBACK — THE FORWARD (lane feedback-forward, the owner 2026-10-20: 「这个功能本来就是给你用的，你自己开发个处理流程」).
// `vibespace-feedback` files into THIS instance's data/feedback.json; the maintainer reads ONE inbox on the maintainer hub.
// An instance with a telemetry forward target (telemetry.forwardUrl / forwardToken, else VIBESPACE_TELEMETRY_FORWARD_URL /
// _TOKEN — the fleet pods carry the env) forwards every NEW report to the target's POST /api/feedback/forward; the hub
// keeps it beside its own with `origin`; the maintainer's mark comes back as a PULL (the origin has no inbound door from
// the hub): the origin asks GET /api/feedback/forward/marks?since= at boot and every 6 h. The I/O is
// src/server/feedback-forward.js (the origin's outbox + pull) and src/routes/feedback.js (the hub's two doors); this file
// is the rules both sides share:
//   · forwardDoors(url)          → { forward, marks } off the telemetry forward URL (…/api/telemetry/ingest ⇒ the same hub)
//   · wireBody(row, origin)      → what rides the forward: the public row (no reporter list) + `origin {instance, id, version}`
//   · validateForward(body)      → the RECEIVER's judgment of a forwarded body — the agent's three fields through the same
//                                  validate as a local report, the facts as the store keeps them, the origin's id shape
//   · outboxPush(queue, item)    → the bounded outbox (≤ LIMITS.outboxMax unsent; the OLDEST goes, counted)
//   · backoffMs(fails)           → the outbox's hold after consecutive failed passes: 1 min, 2, 4 … 1 h
//   · answerOf(text) / sendVerdict(status, answer, report) → sent (the hub's own answer, read whole) | drop (the hub refused THIS record
//                                  for good, by a code that can be true of `report`) | no-door (the target has no feedback door: the outbox
//                                  PAUSES for it) | refused (the target, or what stands before it, refuses or is no hub: the
//                                  report is kept — row B-5786) | retry; answerWord(status, answer) → that answer in a word
//   · nextDue(queue, now, door, asked) → the report asked next: the fewest tries, then the oldest (row B-5786: one refused report
//                                  never stands before the rest); earlyLook(pause, run, queue) → a report never refused may
//                                  go though the target is paused for refusing (fewer than three different ones were refused);
//                                  marksGo(pause, run) → the marks may be asked then too; asideMs(x) → an hour, then a day
//   · refusalRun(run, status, now, seen) / refusalVerdict(run, now) → the refused passes in a row, and whether they PAUSE the
//                                  outbox now (row B-5786: a target that keeps refusing is said, never retried for ever)
//   · refusalSaid(run)           → { reason, status, count }: the pause's reason and its words, from the same answers
//   · stillAhead(until, now, most) → an instant to wait for; one further ahead than its longest time is over (a wrong clock)
//   · pauseHolds(pause, target, now) → the no-door pause still holds (the same door, the same answered version, the day)
//   · pauseWords(facts)          → the pause in words: the log line and the owner's ONE low For-you notice
//   · admit(list, record)        → the hub's room for a forwarded record: handled records make place, an open one never does —
//                                  `full` instead (the door's 503: the origin keeps the report), and the hub's own reports
//                                  always have LIMITS.ownRoom places
//   · marksAnswer(records, key, since) → the marks ONE origin may read (its own forwarded records), paged by `markedAt`
//   · markOf(record) / applyMark(record, mark) → the mark the hub answers / the origin's record with it applied
// The origin is known by its KEY (an origin key minted on the origin, sent as a header; the hub keeps its hash only): the
// fleet shares ONE forward token (deploy/helm values: «ONE shared token»), so the token cannot name an instance — the key
// does, and a hub answers an origin only the marks of the records forwarded with its key. PURE: imports only the model.
const M = require('./feedback-model.js');

const LIMITS = Object.freeze({
  outboxMax: 200,               // unsent reports an instance holds (data/feedback-outbox.json); past it the OLDEST goes, counted
  backoffMinMs: 60e3,           // a failed pass holds the outbox 1 min, then 2, 4, 8 … (consecutive failures; an answer resets)
  backoffMaxMs: 3600e3,         // … never more than 1 h between two passes
  sendTimeoutMs: 10e3,          // one forward / one marks page
  marksEveryMs: 6 * 3600e3,     // the mark-back pull: every 6 h …
  marksBootMs: 60e3,            // … and 1 min after the boot
  marksPage: 200,               // marks per answer (the origin asks again while `more`) …
  marksPages: 10,               // … at most 10 pages per pull
  perOrigin: 200,               // forwarded reports the hub keeps per origin (past it THAT origin's longest handled goes; all open ⇒ full)
  ownRoom: 100,                 // places of the hub's ring that open FORWARDED reports never take: its own reports' (row B-5786)
  bodyMax: 64 * 1024,           // the forward door's body, read only after the token is judged
  reprobeMs: 24 * 3600e3,       // lane feedback-forward-404: a target with NO feedback door is asked again once a day
  // row B-5786 (主开发 r12132): A TARGET THAT KEEPS REFUSING IS SAID, never retried in silence for ever — the same pause as no-door
  refusedRun: 3,                // 401 answered this many times IN A ROW pauses: the hub's own forward door never answers 401 (a
                                // bad credential is its 403, a collector off its 404) — a 401 is a layer IN FRONT refusing this
                                // instance, which waiting does not cure; three in a row (the backoff spaces them 1, then 2 min) is
                                // no blip. ONE alone still retries (a credential being changed)
  refusedSpanMs: 24 * 3600e3,   // 403 (the hub's own «bad credential») answered in a row for LONGER than this pauses: a forward
                                // credential changed for the fleet reaches each pod at its next deploy, within the day; past a
                                // day of hourly 403s it is a refusal, and the pause asks again daily (the same cadence)
  notHubSpanMs: 3600e3,         // a target whose answer is NO HUB'S (a page, a redirect) for this long pauses: a page shown while something
                                // is being put in order goes by itself, and must not cost the reports a day
  refusedReports: 3,            // different reports asked in ONE pass before it is a refused pass (主开发 r15050): one taken among them ⇒
                                // the refusal was the other's own, and that one alone is set aside (`aside`): an hour, then a day each
  declinedMax: 200,             // the reports the hub refused for good, kept by id with its code (their filer's list says it)
});
/** lane feedback-forward-404: the header a hub answers its release in, after the collector's token (the forward doors and
 *  the telemetry ingest) — a paused origin asks again at once when the version its target answers changes */
const VERSION_HEADER = 'X-VibeSpace-Version';
/** an origin key: `fk_` + 32 random bytes base64url — minted once on the origin (data/feedback-outbox.json) */
const KEY_RE = /^fk_[A-Za-z0-9_-]{43}$/;
/** the hub's name for an origin: the key's sha256, 16 hex digits (the key itself is never stored on the hub) */
const KEY_ID_RE = /^[0-9a-f]{16}$/;
/** a report id as a store mints it */
const ID_RE = /^fb-[0-9a-f]{10}$/;
const INGEST_TAIL = '/api/telemetry/ingest';

/** the hub's two doors off the telemetry forward URL — the collector's ingest path names the hub (a prefix before it is
 *  kept: a hub behind /vs/…); any other path ⇒ the URL's own origin. Not http(s) / not a URL ⇒ null (nothing forwards) */
function forwardDoors(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  const p = u.pathname.replace(/\/+$/, '');
  const base = u.origin + (p.endsWith(INGEST_TAIL) ? p.slice(0, -INGEST_TAIL.length) : '');
  return { forward: base + '/api/feedback/forward', marks: base + '/api/feedback/forward/marks' };
}

/** what rides the forward: the public row (never the reporter list) + who the origin is */
function wireBody(row, origin) {
  const r = row || {};
  return {
    text: r.text, about: r.about || '', kind: r.kind || 'other', at: r.at, count: Number(r.count) || 1,
    session: { id: (r.session && r.session.id) || null, name: (r.session && r.session.name) || null },
    group: r.group ? { id: r.group.id || null, name: r.group.name || null } : null,
    harness: r.harness || null,
    origin: { instance: (origin && origin.instance) || null, id: r.id, version: (origin && origin.version) || null },
  };
}

const lineOf = (s, n) => { const v = M.cleanLine(s); return v ? Array.from(v).slice(0, n).join('') : null; };
/** the RECEIVER's judgment of a forwarded body → { ok, value: {text, about, kind, at, count, facts, origin} } | a refusal */
function validateForward(body, now) {
  const b = body && typeof body === 'object' ? body : {};
  const v = M.validate({ text: b.text, about: b.about, kind: b.kind });
  if (!v.ok) return v;
  const o = b.origin && typeof b.origin === 'object' ? b.origin : {};
  if (typeof o.id !== 'string' || !ID_RE.test(o.id)) return { ok: false, code: 'origin_id_bad', error: 'origin.id is the report id the origin minted (fb- and 10 hex digits)' };
  const instance = lineOf(o.instance, M.LIMITS.name);
  if (!instance) return { ok: false, code: 'origin_instance_missing', error: 'origin.instance names the instance the report was filed on' };
  const v0 = o.version == null ? '' : String(o.version).trim();
  const version = M.RELEASE_RE.test(v0) ? v0 : null;   // a build that names no release (a dev checkout) forwards all the same
  const at = Number(b.at);
  const s = b.session && typeof b.session === 'object' ? b.session : {};
  const g = b.group && typeof b.group === 'object' ? b.group : null;
  return {
    ok: true,
    value: {
      ...v.value,
      at: Number.isFinite(at) && at > 0 && at <= now ? at : now,   // a report from the future is filed now
      count: Math.max(1, Math.min(1e6, Math.floor(Number(b.count)) || 1)),
      facts: { session: { id: s.id, name: s.name }, group: g && g.id ? { id: g.id, name: g.name } : null, harness: b.harness, instance: { name: instance, version } },
      origin: { instance, id: o.id, version },
    },
  };
}

/** the bounded outbox: an item already queued (same report id) is kept as it is; past outboxMax the OLDEST unsent goes
 *  (`gone` = their ids, so the drop is said by id) */
function outboxPush(queue, item) {
  const Q = Array.isArray(queue) ? queue.slice() : [];
  if (Q.some((x) => x && x.id === item.id)) return { queue: Q, dropped: 0, gone: [] };
  Q.push(item);
  const gone = [];
  while (Q.length > LIMITS.outboxMax) gone.push(Q.shift().id);
  return { queue: Q, dropped: gone.length, gone };
}

/** the hold after the `fails`-th consecutive failed pass: 1 min doubling, capped at 1 h */
function backoffMs(fails) {
  const n = Math.max(1, Math.floor(Number(fails)) || 1);
  return Math.min(LIMITS.backoffMaxMs, LIMITS.backoffMinMs * 2 ** Math.min(n - 1, 20));
}

/** row B-5786 (主开发 r15050): AN ANSWER IS THE HUB'S ONLY WHEN ITS BODY SAYS SO, READ WHOLE. A status alone comes from anything on the
 *  road: a sign-in page at 200, a proxy's 413, a relay that lost a header. → { read, body }: `read` false when the body did not come
 *  whole (no text, or JSON that opens and does not close), `body` the object it holds (null: a page, an empty answer) */
function answerOf(text) {
  if (typeof text !== 'string') return { read: false, body: null };
  try { const b = JSON.parse(text); return { read: true, body: b && typeof b === 'object' && !Array.isArray(b) ? b : null }; } catch { }
  return { read: !/^\s*[{[]/.test(text), body: null };
}
/** the hub's codes that judge THIS report (validateForward's and the door's body bound): the same report, the same answer for ever.
 *  Never `origin_id_bad` / `origin_instance_missing` / `origin_key_missing` / `body_bad`: this instance minted the id, so the word can only
 *  be the road's (a relay that lost the body's origin); the others judge the instance or the road too, so every report would go */
const REPORT_CODES = Object.freeze(['text_not_text', 'text_missing', 'text_too_long', 'about_not_text', 'about_too_long', 'kind_unknown', 'too_large']);
/** …and only when it can be true of the report as its instance holds it: a relay that loses the body, or its type, makes the hub read none
 *  and answer «text_missing» to every report; «too_large» of one that is not is the road's. `report` null: the code alone */
const claimHolds = (code, report) => {
  if (!report) return true;
  if (code === 'text_missing' || code === 'text_not_text') return typeof report.text !== 'string' || !M.cleanText(report.text);
  return code !== 'too_large' || Buffer.byteLength(JSON.stringify(report)) > LIMITS.bodyMax;
};
/** a code as a code is written: any other word of a target is never kept, logged or shown to an agent */
const CODE_RE = /^[a-z0-9_]{1,40}$/;
const codeOf = (answer) => { const c = answer && answer.body && answer.body.code; return typeof c === 'string' && CODE_RE.test(c) ? c : null; };
/** the hub took the report: its own answer since the door's first version (the stored id and whether it had it; or `self`) */
const isTaken = (b) => !!b && b.ok === true && (b.self === true || (typeof b.id === 'string' && ID_RE.test(b.id) && typeof b.duplicate === 'boolean'));

/** an answer (its status, its body as answerOf read it) → 'sent' (the hub's own «taken») | 'drop' (400 / 413 / 422 with a code that
 *  judges THIS report — a retry is the same answer) | 'no-door' (404 / 405 / 501: the target has NO feedback door — the fleet's
 *  telemetry collector, a hub before this door or with its collector off. lane feedback-forward-404: an hourly retry of «not here» is
 *  the same answer for ever, so the outbox PAUSES for that target — re-probed daily, the reports kept) | 'refused' (row B-5786: the
 *  target, or what stands before it, refuses or is no hub: 401 / 403, a 400 / 413 / 422 without such a code, a redirect — never
 *  followed —, a whole 2xx that is not the hub's, a code that cannot be true of `report`. Nothing is lost: the report is kept, the next
 *  one is asked, retried on the backoff until refusalVerdict pauses it) | 'retry' (no answer, 408, 429, 5xx, a body the verdict needs
 *  and that came cut: the backoff; the hub
 *  answers a report it already took as a duplicate) */
function sendVerdict(status, answer = null, report = null) {
  const s = Number(status) || 0;
  if (s >= 200 && s < 300) return !answer || !answer.read ? 'retry' : isTaken(answer.body) ? 'sent' : 'refused';
  if (s >= 300 && s < 400) return 'refused';
  if (s === 400 || s === 413 || s === 422) return !answer || !answer.read ? 'retry' : REPORT_CODES.includes(codeOf(answer)) && claimHolds(codeOf(answer), report) ? 'drop' : 'refused';
  if (s === 404 || s === 405 || s === 501) return 'no-door';
  if (s === 401 || s === 403) return 'refused';   // row B-5786: retried on the backoff until refusalVerdict says it pauses
  return 'retry';
}
/** an answer in a word, for the item's `lastWhy` and the journal: the code, else what the status means here; '' = no answer at all */
function answerWord(status, answer = null) {
  const s = Number(status) || 0, code = codeOf(answer);
  if (!s) return '';
  if (code) return code;
  const needsBody = (s >= 200 && s < 300) || s === 400 || s === 413 || s === 422;
  if (needsBody && (!answer || !answer.read)) return `${s}, its answer cut`;
  return s < 400 ? `${s}, not a hub's answer` : String(s);
}

/** row B-5786 (r15050): THE NEXT REPORT TO ASK — due (never one set aside alone for this door before its day), not yet asked in this pass,
 *  the FEWEST TRIES first, then the oldest: no one report stands before the rest, whatever it makes the target answer. → item | null */
function nextDue(queue, now, door, asked = new Set()) {
  let best = null;
  for (const x of queue || []) {
    if (asked.has(x.id) || asideUntil(x, door, now) > now) continue;
    const a = Number(x.tries) || 0, b = best ? Number(best.tries) || 0 : 0;
    if (!best || a < b || (a === b && (Number(x.firstAt) || 0) < (Number(best.firstAt) || 0))) best = x;
  }
  return best;
}
/** an instant this module wrote as `now` plus at most `most`: further ahead than that, the clock that wrote it was wrong — 0, it is over */
const stillAhead = (until, now, most) => { const t = Number(until) || 0; return t - now > most ? 0 : t; };
/** the instant a report set aside alone is asked again at this door (0: it is not set aside there, or — `now` given — not lawfully) */
const asideUntil = (x, door, now = Infinity) => (x && x.aside && x.aside.door === door ? stillAhead(x.aside.until, now, LIMITS.reprobeMs) : 0);
/** …and for how long (主开发 r15105): the first refusal may be the road's own bad minute — the backoff's longest hold; from the second, a day */
const asideMs = (x) => (Number(x.refusals) > 1 ? LIMITS.reprobeMs : LIMITS.backoffMaxMs);
/** row B-5786 (r15050): may a report NEVER REFUSED go while the target is paused for refusing? Yes until three different reports were
 *  refused in that run: fewer cannot tell a bad report from a target that refuses, and one bad report would hold every later one */
const neverRefused = (x) => !(Number(x.refusals) > 0);
function earlyLook(pause, run, queue) {
  if (!pause || (pause.reason !== 'refused' && pause.reason !== 'not-hub')) return false;
  return ((run && run.ids) || []).length < LIMITS.refusedReports && (queue || []).some(neverRefused);
}
/** …and may the marks be asked meanwhile (主开发 r15105)? While one or two bad reports made the pause, yes: they say nothing of the marks door.
 *  None refused in the run: that door's own refusals made the pause, and it waits as the reports do */
function marksGo(pause, run) {
  const n = ((run && run.ids) || []).length;
  return !!pause && pause.reason !== 'no-door' && n > 0 && n < LIMITS.refusedReports;
}

/** row B-5786: the refused PASSES IN A ROW → { status, count, since, ids, code, door, all } — a refusal of another status, or at another
 *  door, starts a new run (`run` null: none yet). `ids`: the different reports refused in it, at most LIMITS.refusedReports; `code`: the
 *  last answer's; `all` { count, since, said: [statuses] }: the refusals in a row at this door whatever their status (a target may refuse
 *  one report with 403 and the next with 400). Any answer that is not a refusal ends it (the caller drops it); no answer does not. PURE */
function refusalRun(run, status, now, { ids = [], code = null, door = null } = {}) {
  const s = Number(status) || 0, t = Number(now) || 0;
  const here = run && (!run.door || !door || run.door === door) ? run : null;   // another target starts its own run
  const on = here && Number(here.status) === s ? here : null;
  const from = (r) => (Number.isFinite(Number(r.since)) ? Number(r.since) : t);   // its start kept (0 included)
  const seen = [...new Set([...((here && here.ids) || []), ...ids])].slice(0, LIMITS.refusedReports);
  const a = here && (here.all || { count: here.count, since: here.since, said: [Number(here.status)] });
  const all = a ? { count: (Number(a.count) || 0) + 1, since: from(a), said: [...new Set([...(a.said || []), s])].slice(-4) } : { count: 1, since: t, said: [s] };
  return { status: s, count: on ? (Number(on.count) || 0) + 1 : 1, since: on ? from(on) : t, ids: seen, code, door, all };
}
/** row B-5786: does this run of refusals PAUSE the outbox now? Whatever was answered: once the target has refused for LIMITS.refusedSpanMs
 *  (the one bound of a 403); a page or a redirect: at LIMITS.refusedRun in a row that lasted LIMITS.notHubSpanMs; any other: at
 *  LIMITS.refusedRun in a row (each above: why). → 'pause' | 'retry'. PURE */
function refusalVerdict(run, now) {
  if (!run) return 'retry';
  if ((Number(now) || 0) - (Number((run.all || run).since) || 0) >= LIMITS.refusedSpanMs) return 'pause';
  if (Number(run.status) === 403 || (Number(run.count) || 0) < LIMITS.refusedRun) return 'retry';
  return Number(run.status) >= 400 || (Number(now) || 0) - (Number(run.since) || 0) >= LIMITS.notHubSpanMs ? 'pause' : 'retry';
}
/** row B-5786: what a run of refusals says in its pause → { reason, status, count }, all three of the SAME answers: one status answered
 *  LIMITS.refusedRun times in a row, else all the statuses the target refused with. `reason`: 'refused' at a 401 / 403 or at the hub's own
 *  code («400 origin_key_missing»), else 'not-hub' (a page at 2xx, a redirect, a proxy's own 400 / 413). PURE */
const denies = (s) => Number(s) === 401 || Number(s) === 403;
function refusalSaid({ status, code = null, count, all = null }) {
  if (all && all.said.length > 1 && count < LIMITS.refusedRun) return { reason: all.said.some(denies) ? 'refused' : 'not-hub', status: all.said.join(' / '), count: all.count };
  const coded = status >= 400 && !denies(status) && !!code && code !== String(status);
  return { reason: coded || denies(status) ? 'refused' : 'not-hub', status: coded ? `${status} ${code}` : status, count };
}

/** lane feedback-forward-404: the no-door pause holds while the door is the one that answered «not here», the target
 *  answers the version it answered then, and the day is not over — a new URL, a new version or the day's end lets ONE
 *  request through (the re-probe). pause = {door, version, pausedUntil}; target = {door (its forward door), version} */
function pauseHolds(pause, { door, version } = {}, now) {
  if (!pause || !door || pause.door !== door) return false;
  if ((pause.version || null) !== (version || null)) return false;
  return Number(now) < stillAhead(pause.pausedUntil, Number(now), LIMITS.reprobeMs);
}

const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs) — the client words the notice through t()
const PAUSE_TEXT = i18nKey('Agent feedback stays on this instance: {target} has no feedback door');
// row B-5786: the pause of a target that REFUSES this instance — its own true words (never «no door»)
const REFUSED_TEXT = i18nKey('Agent feedback stays on this instance: {target} refuses it');
const REFUSED_DETAIL = i18nKey('The telemetry forward target («Forward diagnostics to a central collector») answered {status} at its feedback door {count} times in a row: it refuses this instance, and waiting does not change that. The reports stay on this instance — {n} waiting to be forwarded (past {max} the oldest is dropped). VibeSpace asks the target again once a day and sends them when it takes them.');
const PAUSE_DETAIL = i18nKey('The telemetry forward target («Forward diagnostics to a central collector») answered {status} at its feedback door: it takes diagnostics, not agent feedback. The reports stay on this instance — {n} waiting to be forwarded (past {max} the oldest is dropped). VibeSpace asks the target again once a day and sends them when it takes them.');
// row B-5786 (主开发 r15050): the pause of a target whose answer is no hub's — a page at 200, a redirect: neither «no door» nor «refuses» is true
const NOT_HUB_TEXT = i18nKey('Agent feedback stays on this instance: {target} does not answer as a VibeSpace hub');
const NOT_HUB_DETAIL = i18nKey('The telemetry forward target («Forward diagnostics to a central collector») answered {status} at its feedback door {count} times in a row, but not as a VibeSpace hub does: maybe a sign-in page, a redirect or another app. The reports stay on this instance — {n} waiting to be forwarded (past {max} the oldest is dropped). VibeSpace asks the target again once a day and sends them when it takes them.');
/** the pause in words → { log (the instance's line, once per pause — the target by its KIND, `who`, never its address: r12139),
 *  text / detail / i18n (the owner's For-you notice, the address kept —
 *  `text` stays the same for one target: the store's dedupe key) } */
function pauseWords({ target, status, waiting, reason = 'no-door', count = 0, who = 'the telemetry forward target' } = {}) {
  const p = { target: String(target || ''), who: String(who || 'the telemetry forward target'), status: String(status || ''), n: Math.max(0, Number(waiting) || 0), max: LIMITS.outboxMax, count: Math.max(0, Number(count) || 0) };
  const fill = (t) => t.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m));
  const waits = `${p.n} record${p.n === 1 ? '' : 's'} waiting`;
  if (reason === 'refused') {   // row B-5786: a target that refuses this instance, in its own words
    return {
      log: `feedback forward paused: ${p.who} refuses this instance (${p.status}, ${p.count} in a row) — re-probed daily; ${waits}`,
      text: fill(REFUSED_TEXT), detail: fill(REFUSED_DETAIL),
      i18n: { text: { key: REFUSED_TEXT, params: { target: p.target } }, detail: [{ key: REFUSED_DETAIL, params: { status: p.status, count: p.count, n: p.n, max: p.max } }] },
    };
  }
  if (reason === 'not-hub') {
    return {
      log: `feedback forward paused: ${p.who} does not answer as a VibeSpace hub (${p.status}, ${p.count} in a row) — re-probed daily; ${waits}`,
      text: fill(NOT_HUB_TEXT), detail: fill(NOT_HUB_DETAIL),
      i18n: { text: { key: NOT_HUB_TEXT, params: { target: p.target } }, detail: [{ key: NOT_HUB_DETAIL, params: { status: p.status, count: p.count, n: p.n, max: p.max } }] },
    };
  }
  return {
    log: `feedback forward paused: ${p.who} has no feedback door (${p.status}) — re-probed daily; ${waits}`,
    text: fill(PAUSE_TEXT), detail: fill(PAUSE_DETAIL),
    i18n: { text: { key: PAUSE_TEXT, params: { target: p.target } }, detail: [{ key: PAUSE_DETAIL, params: { status: p.status, n: p.n, max: p.max } }] },
  };
}

/** the hub admits a forwarded record (row B-5786, 主开发 r15050): NO OPEN REPORT IS PUSHED OUT by another instance's — its origin was told
 *  «taken» and holds it no more. Past LIMITS.perOrigin from its origin, or past the ring (M.LIMITS.ring), HANDLED records make place,
 *  the longest handled first (the newest marks are the ones an origin has yet to pull). Nothing handled left, or fewer than
 *  LIMITS.ownRoom places free of open forwarded reports ⇒ { full: true }: nothing changed, the door answers 503 hub_full and the origin
 *  keeps the report (every release that forwards retries a 503). A forwarded report never folds into another (its mark goes back by
 *  its own id). → { list, dropped: [ids] } | { list, dropped: [], full: true } */
function admit(list, record) {
  const L = Array.isArray(list) ? list.slice() : [];
  const key = record.origin && record.origin.key;
  const mine = (r) => !!(key && r.origin && r.origin.key === key), forwarded = (r) => !!r.origin, any = () => true;
  const count = (f) => { let n = 0; for (const r of L) if (f(r)) n++; return n; };
  const open = (f) => count((r) => f(r) && !M.isHandled(r));
  if (open(mine) >= LIMITS.perOrigin || open(forwarded) >= M.LIMITS.ring - LIMITS.ownRoom || open(any) >= M.LIMITS.ring) return { list: L, dropped: [], full: true };
  const dropped = [];
  const place = (f) => { const k = M.longestHandled(L, f); dropped.push(L[k].id); L.splice(k, 1); };
  while (count(mine) >= LIMITS.perOrigin) place(mine);
  while (L.length >= M.LIMITS.ring) place(any);
  L.push(record);
  return { list: L, dropped };
}

/** the mark the hub answers for one forwarded record (the origin's id, never the hub's) */
function markOf(r) {
  return { id: r.origin.id, status: r.status === 'handled' ? 'handled' : 'open', version: r.handledVersion || null, note: r.handledNote || null, by: r.handledBy || null, at: Number(r.markedAt) || 0 };
}
/** the marks ONE origin may read: its own forwarded records marked after `since`, oldest mark first, a page at a time */
function marksAnswer(records, keyId, since) {
  const s = Number(since) || 0;
  const hits = (records || []).filter((r) => r && r.origin && r.origin.key === keyId && Number(r.markedAt) > s)
    .sort((a, b) => a.markedAt - b.markedAt);
  const page = hits.slice(0, LIMITS.marksPage).map(markOf);
  return { marks: page, next: page.length ? page[page.length - 1].at : s, more: hits.length > page.length };
}

/** the origin applies one mark to its own record → { ok, record, changed } | a refusal by name (the model's) */
function applyMark(record, mark, now) {
  const m = mark && typeof mark === 'object' ? mark : {};
  const status = m.status === 'handled' ? 'handled' : 'open';
  const same = record.status === status && (status === 'open' || ((record.handledVersion || null) === (m.version || null) && (record.handledNote || null) === (m.note || null)));
  if (same) return { ok: true, record, changed: false };
  const s = M.setStatus(record, status, { by: m.by || 'the maintainers', now, version: m.version, note: m.note });
  return s.ok ? { ok: true, record: s.record, changed: true } : s;
}

module.exports = { LIMITS, KEY_RE, KEY_ID_RE, ID_RE, CODE_RE, REPORT_CODES, VERSION_HEADER, forwardDoors, wireBody, validateForward, outboxPush, backoffMs, answerOf, sendVerdict, answerWord, nextDue, stillAhead, asideUntil, asideMs, neverRefused, earlyLook, marksGo, refusalRun, refusalVerdict, refusalSaid, pauseHolds, pauseWords, PAUSE_TEXT, PAUSE_DETAIL, REFUSED_TEXT, REFUSED_DETAIL, NOT_HUB_TEXT, NOT_HUB_DETAIL, admit, markOf, marksAnswer, applyMark };
