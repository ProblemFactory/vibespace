'use strict';
/**
 * CHANNEL CAPABILITIES — THE ONE PLACE THAT ANSWERS "DOES THIS CONTROL EXIST"
 * AND "WHICH LANE IS THIS CONVERSATION ON RIGHT NOW"
 * (docs/design-communication-panel.zh.md §4, §6.4, §12.5).
 *
 * PURE — imports NOTHING. Four consumers read the same records and each reads
 * its own face, but the FOLDING happens here and only here:
 *
 *   panel            freshnessClaim(caps, laneState(...)|scanState(...), entry, now)
 *                    offers(...) for the send control, identityWarning(caps)
 *   ingest engine    laneState(...).pollCadence  — the tick's cadence
 *                    laneState(...).carryContent — content vs cursor kick, i.e.
 *                                                  fence 12's coalescing gate
 *   filter/assign    offers(...) — an assignment that can never send is a lie
 *   spend authorizer NOTHING, deliberately: the receive mode does not change
 *                    the money decision, only the arrival instant.
 *
 * TWO AXES, MODELLED NOT FLATTENED (r3/Q3):
 *
 *   axis 1  HOW MESSAGES ARRIVE — `caps.receive` push | poll | scan, plus the
 *           per-platform `caps.scanSources` / `caps.scanLatency` /
 *           `caps.historyBySource` upper bounds for the scan lane.
 *   axis 2  WHAT MAY BE SENT AND AS WHOM — `caps.sendAs` (a static UPPER
 *           BOUND) narrowed per conversation by the adapter's `convCaps()`.
 *
 * THE LAW BOTH RESOLVERS OBEY: a declaration is an UPPER BOUND and a
 * resolution may only NARROW it. `convCaps.sendAs` must be a subset of
 * `caps.sendAs`; `scanState().source` may never be wider than
 * `caps.scanSources[platform]` (store > ui > null). Otherwise "we have never
 * verified sending on this platform" could be undone by one optimistic
 * runtime answer.
 *
 * WHY `laneState` EXISTS AT ALL (r4): "which lane is carrying this
 * conversation, is it alive, may it carry content" is ONE fact that lives in
 * THREE stores — a static declaration (`caps`), a per-DEPLOYMENT claim on the
 * adapter record (`push.claimedExclusive`, measured by `push.missRate`,
 * withdrawn by `push.demotedAt`) and a per-conversation observation
 * (`entry.lane`). All three storage sites stay — a claim, a measurement and an
 * observation are different facts — but there is exactly ONE answer, and its
 * precedence is written down:
 *
 *     DEMOTED  >  LIVE  >  CLAIM,   and `unknown` never carries content.
 *
 * Before that rule the product could demote a lane on the adapter row and keep
 * carrying content through it, and the freshness chip drew `live` off a static
 * declaration — the `opencode-events` round-4 lesson ("a lane that lies about
 * `active` is worse than no lane, because it switches the fallback OFF").
 *
 * `scanState` is that same law on the other lane (r5/r6), with ONE deliberate
 * exception that keeps it from becoming the thing it guards against: A REFUSED
 * READ DOES NOT SILENTLY FALL BACK TO `'ui'`. `tcc-denied` is a NAMED answer
 * with `source: null`; falling back would swap a 15-second lane for a
 * 5-minute one behind the user's back, and the latency number on the
 * conversation row is this whole class's honesty contract.
 */

/** `convCaps` is a CACHE, not a stored fact (design §5 invariant 7): it is the
 *  result of a vendor round trip, so it cannot be re-derived locally. It pays
 *  for its exemption with a TTL and an honest degrade, never with a pass. */
const CONV_CAPS_TTL_MS = 6 * 60 * 60 * 1000;

/** The same price for `scan.hostFacts` (r6): platform, client presence, store
 *  path and read grant are a (possibly cross-machine) round trip too, and a
 *  frozen answer keeps drawing "15 s" over a lane that fails every pass. */
const HOST_FACTS_TTL_MS = 6 * 60 * 60 * 1000;

/** Liveness needs POSITIVE evidence: connected AND something heard inside this
 *  window. OURS, not a vendor constant — no push transport has been run in
 *  this tenant yet (design §21), so P1 measures it and this is the bound we
 *  are willing to be wrong in the SAFE direction on (too short = we fall back
 *  to polling, which is the behaviour a lane with no claim gets anyway). */
const PUSH_HEARTBEAT_MS = 90 * 1000;

/** Ordering of scan sources, widest first. A resolution may move DOWN this
 *  list and never up. */
const SCAN_SOURCE_ORDER = ['store', 'ui'];

/** §6.4's EXCLUSIVITY MEASUREMENT (`push.missRate`). Exclusivity is ASSERTED
 *  by the operator (`push.claimedExclusive`), MEASURED here and WITHDRAWN by
 *  the engine: while the lane CARRIES CONTENT, every record first seen by the
 *  reconciliation POLL rather than by push is a record push missed, and a
 *  genuinely exclusive lane misses none. Crossing PUSH_MISS_THRESHOLD over at
 *  least PUSH_MISS_MIN_SAMPLES demotes the lane to kick mode. The window is
 *  ROLLING — the last PUSH_MISS_MIN_KEEP records or the last 24 h, whichever
 *  is LARGER (r4): in kick mode push carries nothing, so a lifetime ratio
 *  tends to 1.0 by construction and would pin a demoted lane above the line
 *  for ever; and ticks where `laneState().carryContent` is false contribute
 *  NO samples at all (the engine's rule — this module only does arithmetic).
 *  A demotion is never retracted by these numbers: only the party that made
 *  the claim re-declares it (the adapter row's "re-declare to retry"). */
const PUSH_MISS_THRESHOLD = 0.02;
const PUSH_MISS_MIN_SAMPLES = 20;
const PUSH_MISS_WINDOW_MS = 24 * 60 * 60 * 1000;
const PUSH_MISS_MIN_KEEP = 200;
/** A memory bound on the batches kept, never a measurement rule. */
const PUSH_MISS_MAX_BATCHES = 2000;
/** The three values `push.claimedExclusive` may hold; `unknown` (declare
 *  nothing) is the conservative default — a cursor kick, never content. */
const PUSH_CLAIMS = Object.freeze(['exclusive', 'shared', 'unknown']);

/** The batches inside the rolling window at `now`: everything newer than
 *  24 h, extended BACKWARDS until PUSH_MISS_MIN_KEEP records are covered. */
function pushWindow(samples, now) {
  const list = (Array.isArray(samples) ? samples : []).filter((s) => s && num(s.at) !== null && Number(s.n) > 0).slice();
  list.sort((a, b) => Number(a.at) - Number(b.at));
  const from = Number(now) - PUSH_MISS_WINDOW_MS;
  let i = list.length, covered = 0;
  while (i > 0 && (Number(list[i - 1].at) >= from || covered < PUSH_MISS_MIN_KEEP)) { i--; covered += Number(list[i].n); }
  return list.slice(i);
}
/** Add ONE batch `{at, n, p}` (`n` judgeable records, `p` of them first seen
 *  by the poll) and trim to the window. Pure: returns a new array. */
function pushSamplesAdd(samples, { at, n, p } = {}) {
  const nn = Math.max(0, Math.round(Number(n) || 0));
  const pp = Math.min(nn, Math.max(0, Math.round(Number(p) || 0)));
  const list = (Array.isArray(samples) ? samples : []).slice();
  if (!nn) return list;
  list.push({ at: Number(at) || 0, n: nn, p: pp });
  const kept = pushWindow(list, Number(at) || 0);
  return kept.length > PUSH_MISS_MAX_BATCHES ? kept.slice(kept.length - PUSH_MISS_MAX_BATCHES) : kept;
}
/** `{rate, total, missed, enough, batches}` over the window at `now`. */
function pushMissRate(samples, now) {
  const w = pushWindow(samples, now);
  let total = 0, missed = 0;
  for (const s of w) { total += Number(s.n); missed += Number(s.p); }
  return { rate: total ? missed / total : 0, total, missed, enough: total >= PUSH_MISS_MIN_SAMPLES, batches: w.length };
}
/** Should the engine demote NOW. Never true for a lane already demoted (the
 *  counters are not the trigger that clears one either). */
function pushDemotionVerdict(push, now) {
  const p = push || {};
  const m = pushMissRate(p.samples, now);
  return { demote: !p.demotedAt && m.enough && m.rate > PUSH_MISS_THRESHOLD, ...m, threshold: PUSH_MISS_THRESHOLD, minSamples: PUSH_MISS_MIN_SAMPLES };
}

/** THE ADAPTER ROW'S PUSH SENTENCE — structure in (`adapterView().push` +
 *  the resolved lane), words out, `t()` injected because the digest is
 *  broadcast to every client while the language is per device. Says the
 *  lane's STATE and, when demoted, the REASON with its numbers. */
function pushLaneText(push, lane, { t = defaultT, now = null, coldSeconds = COLD_MAX_SEC } = {}) {
  const p = push || {};
  const l = lane || {};
  const pct = (r) => (Math.round(Number(r) * 1000) / 10).toString();
  if (p.enabled === false) return p.optIn ? t('push off (available — turn it on under Push…)') : t('push off');
  if (p.demotedAt) {
    const d = p.demoted || {};
    return t('push is not exclusive here — fell back to cursor kicks, polling returned to the fast cadence ({missed} of {total} records, {pct}%, were first seen by the reconciliation poll)', { missed: d.missed || 0, total: d.total || 0, pct: pct(d.rate || 0) });
  }
  if (p.state === 'unavailable') {
    // THE REMEDY BY CODE (2026-09-26): the lane's own `why` is an English
    // sentence for the log; the card says what to DO in the device's words.
    // A code this table does not know falls back to the lane's words.
    const text = pushUnavailableText(p.lastStateCode, { t, words: p.unavailableWords });
    return text || t('push unavailable: {why}', { why: p.lastStateWhy || t('unknown') });
  }
  if (!p.state) return t('push not started — it starts while the account is connected and turned on');
  if (l.via === 'push' && l.live && l.carryContent) return t('push live — carrying messages (declared exclusive); polling reconciles every {age} as a safety net', { age: humanAge(coldSeconds) });
  if (l.via === 'push' && l.live) return p.claimedExclusive === 'shared' ? t('push live — cursor kicks only (declared shared)') : t('push live — cursor kicks only (exclusivity not declared)');
  // Connected but silent past the heartbeat window: the resolver reads it as
  // dead (positive evidence only) and polling is back at the fast cadence.
  if (p.state === 'live' && l.why === 'push-dead') {
    const age = num(p.lastEventAt) !== null && num(now) !== null ? humanAge(ageS(p.lastEventAt, Number(now))) : '';
    return age ? t('push silent for {age} — polling at the fast cadence until it speaks', { age }) : t('push silent — polling at the fast cadence until it speaks');
  }
  return t('push {state} — polling at the fast cadence', { state: p.state });
}

/** A push lane parked `unavailable`, in words, BY ITS CODE — the words are the
 *  LANE'S OWN DECLARATION (lane dc-channels-blocks: each live lane declares
 *  `UNAVAILABLE_WORDS` {code → i18n key} beside the codes it parks with, its
 *  adapter module exports them as `unavailableWords`, the account view carries
 *  them while the lane is unavailable). '' for a code nobody declared. */
function pushUnavailableText(code, { t = defaultT, words = null } = {}) {
  const k = words && typeof words === 'object' && Object.prototype.hasOwnProperty.call(words, String(code || '')) ? words[String(code || '')] : null;
  return typeof k === 'string' && k ? t(k) : '';
}

// ── lane channel-row-notices (the owner 2026-10-23, on his Channels window: 「这个提示最好不要常驻了，很丑陋；然后为啥我这里提示
// 需要重新授权，重新授权干啥？」) — THE NOTICE GRAMMAR OF AN ACCOUNT ROW: a standing state is ONE short line that can be put
// away (its details behind ⓘ, the steps on the setup card and in Diagnostics — the row never carries commands); a line that
// suggests a re-authorization names what it adds and what works meanwhile — never a bare "needs re-authorization".
/** THE PUSH LANE'S ROW NOTICE — null while the lane is healthy, switched off or not started (the row says nothing); else
 *  `{sig, line, details, verb}`: `sig` = the state a dismissal remembers (a CHANGED state is shown again — another code, a
 *  new demotion; a restart that parks the lane with the same code is not a change), `line` = the one short line, `details`
 *  = the ⓘ fold's lines (the cause in words, the numbers — never a command), `verb` = 'redeclare' for a demotion (cleared
 *  by the party that made the claim), else null. `steps` = this account type declares its setup steps (the setup card). */
function pushLaneNotice(push, lane, { t = defaultT, now = null, steps = false } = {}) {
  const p = push || {};
  if (p.enabled === false) return null;
  if (p.demotedAt) {
    return { sig: `demoted:${Number(p.demotedAt) || 0}`, line: t('Real-time push fell back to cursor kicks — polling is back at the fast cadence'), details: [pushLaneText(p, lane, { t, now })], verb: 'redeclare' };
  }
  if (p.state !== 'unavailable') return null;
  const code = String(p.lastStateCode || '');
  // the lane's own CAUSE words (short, no command), else its declared remedy, else its log sentence verbatim
  const cause = pushUnavailableText(code, { t, words: p.unavailableCauses }) || pushUnavailableText(code, { t, words: p.unavailableWords }) || (p.lastStateWhy ? t('push unavailable: {why}', { why: p.lastStateWhy }) : '');
  const details = [cause, t('Nothing is lost: every message still arrives by polling.')].filter(Boolean);
  if (steps) details.push(t('How to turn it on: the account type’s setup card, under «Real-time push — optional» — and the Diagnostics report.'));   // its door: channels-panel pushNoticeParts
  return { sig: `unavailable:${code || 'unknown'}`, line: t('Real-time push is off — messages are polled (every 30 s – 15 min)'), details, verb: null };
}
/** THE CASES a re-authorization line is drawn for — each with the reasons (codes) its words know (reauthWhyText's table). */
const REAUTH_WHYS = Object.freeze({
  'read-only': Object.freeze(['send-scope-not-granted']),
  'more-pending': Object.freeze(['paged-consent']),
  expiring: Object.freeze(['expires', 'renewals-stopped', 'overdue']),
});
/** THE FEATURE FAMILIES a vendor's permission belongs to (its module's `scopeFamily(scope)` answers one of these) — the words
 *  a re-authorization line names its gain by. */
const SCOPE_FAMILIES = Object.freeze(['calendar', 'docs', 'contacts', 'mail', 'approval', 'attendance', 'tasks', 'meetings', 'minutes', 'messages', 'okr', 'hr', 'search', 'other']);
function scopeFamilyText(family, { t = defaultT } = {}) {
  switch (String(family || '')) {
    case 'calendar': return t('calendar');
    case 'docs': return t('docs and sheets');
    case 'contacts': return t('contacts');
    case 'mail': return t('mail');
    case 'approval': return t('approvals');
    case 'attendance': return t('attendance');
    case 'tasks': return t('tasks');
    case 'meetings': return t('meetings');
    case 'minutes': return t('Minutes');
    case 'messages': return t('messages');
    case 'okr': return t('OKRs');
    case 'hr': return t('HR');
    case 'search': return t('search');
    default: return t('other');
  }
}
/** `[{family, n}]` — the families of `scopes` by the vendor's `familyOf`, most permissions first (a tie in table order). */
function scopeFamilies(scopes, familyOf) {
  const by = new Map();
  for (const s of Array.isArray(scopes) ? scopes : []) {
    let k = null;
    try { k = typeof familyOf === 'function' ? familyOf(String(s)) : null; } catch { k = null; }
    const fam = SCOPE_FAMILIES.includes(k) ? k : 'other';
    by.set(fam, (by.get(fam) || 0) + 1);
  }
  return [...by].map(([family, n]) => ({ family, n })).sort((a, b) => b.n - a.n || SCOPE_FAMILIES.indexOf(a.family) - SCOPE_FAMILIES.indexOf(b.family));
}
/** A permission as a person reads it — one that is a URL (Google's) is said by its last part. */
function scopeWord(scope) {
  const s = String(scope || '');
  const m = /^https?:\/\/\S+\/([^/\s]+)$/.exec(s);
  return m ? m[1] : s;
}
/** THE RE-AUTHORIZATION LINE'S WORDS — what one more consent ADDS and what works MEANWHILE; never a bare "needs
 *  re-authorization". `kind` = the case, `reason` = its code (REAUTH_WHYS), `facts`:
 *    read-only / send-scope-not-granted   {scopes} the send permission the sign-in lacks (it still reads)
 *    more-pending / paged-consent          Lark's paged consent: {n} permissions left in all, {next} the NEXT page's size
 *                                          (one Re-authorize asks one page — the owner, 2026-10-23: «继续授权以获取应用下一组权限
 *                                          （xxx 个），总计剩余 yyy 个权限»), {pages} pages left, {chain} one press walks them
 *                                          all (lane lark-consent-chain), {families} [{family, n}] the next page's gain,
 *                                          {api} the account's raw API is granted to an agent (the road that uses them)
 *    expiring / expires | renewals-stopped | overdue   {eta} worded by the caller's clock
 *  → `{text, warn, fold}`: warn only once overdue; `fold` = the line lives under the row's ⓘ (an optional consent nothing
 *  shipped is known to need). A case or reason the table does not know says '' — nowhere rather than bare. */
function reauthWhyText(kind, reason, facts = {}, { t = defaultT } = {}) {
  const f = facts && typeof facts === 'object' ? facts : {};
  const none = { text: '', warn: false, fold: true };
  const k = String(kind || ''), r = String(reason || '');
  if (!Object.prototype.hasOwnProperty.call(REAUTH_WHYS, k) || !REAUTH_WHYS[k].includes(r)) return none;
  const count = (v) => Math.max(0, Math.floor(Number(v) || 0));
  if (k === 'read-only') {
    const s = (Array.isArray(f.scopes) ? f.scopes : []).filter((x) => typeof x === 'string' && x).map(scopeWord);
    return { text: s.length ? t('Readable — replying needs one more re-authorization (the {scopes} permission is missing)', { scopes: s.join(' + ') }) : t('Readable — replying needs one more re-authorization (the send permission is missing)'), warn: false, fold: false };
  }
  if (k === 'more-pending') {
    const n = count(f.n), next = count(f.next), pages = count(f.pages);
    if (!n) return none;
    const fams = (Array.isArray(f.families) ? f.families : []).filter((x) => x && SCOPE_FAMILIES.includes(x.family) && Number(x.n) > 0);
    const named = fams.filter((x) => x.family !== 'other').slice(0, 4).map((x) => scopeFamilyText(x.family, { t }));
    const what = named.length ? named.join(t(', ')) + (fams.length > named.length ? '…' : '') : '';
    const paged = !f.chain && !(next && next >= n);   // one Re-authorize asks ONE page and more are (or may be) left
    const head = f.chain && pages > 1 ? t('Re-authorize once to add the remaining {n} permissions ({pages} pages, one agreement each)', { n, pages })
      : next && next < n ? t('Re-authorize to get the app\'s next group of permissions ({next}) — {n} left in all', { next, n })
      : next ? t('Re-authorize to get the app\'s remaining {n} permissions', { n })
      : t('Re-authorize to get the app\'s next group of permissions — {n} left in all', { n });
    const gain = !what ? t('{head} (which ones is learned at that re-authorization)', { head })
      : f.api ? t('{head} — with it an agent can use {what} through the API', { head, what })
      : paged ? t('{head} — the next group: {what}', { head, what }) : t('{head} — {what}', { head, what });
    // ADDENDUM 1: LED (shown) when an agent holds the account's raw API and the gain is known; else under ⓘ
    return { text: t('{line}; sending and receiving messages work as they do now', { line: gain }), warn: false, fold: !(f.api && what) };
  }
  if (r === 'overdue') return { text: t('The sign-in has expired — one re-authorization brings it back'), warn: true, fold: false };
  const eta = String(f.eta || '');
  if (!eta) return none;
  return { text: r === 'renewals-stopped' ? t('Renewals stopped — the sign-in expires in {eta}; one re-authorization before then keeps it', { eta }) : t('The sign-in expires in {eta} — one re-authorization before then keeps it', { eta }), warn: false, fold: false };
}
/** A number, or `null` for ANYTHING that is not one. `Number(null)` is 0 and
 *  `Number('')` is 0, so a bare `Number.isFinite(Number(v))` turns "we were
 *  never told" into the epoch — which then renders as an age of 56 years and,
 *  worse, as a `measuredAt` a TTL can compare against. Absence is not zero. */
const num = (v) => (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isFinite(Number(v)) ? null : Number(v));
const ageS = (then, now) => (num(then) === null ? null : Math.max(0, Math.round((now - Number(then)) / 1000)));

/** The `t()` this module falls back to when no translator is injected: the
 *  English key WITH its params substituted, exactly as src/lib/i18n.js does
 *  for a missing translation. A default that dropped the params would ship
 *  `within {age}` to anyone who called the resolver without a translator —
 *  including every node-side consumer and this module's own suite. */
const defaultT = (s, params) => (params ? String(s).replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : String(s));

/**
 * WHICH LANE IS CARRYING THIS CONVERSATION RIGHT NOW.
 *
 *   caps          the adapter's static declaration
 *   adapterRecord data/channels/adapters.json row — { push: { enabled,
 *                 claimedExclusive, state, lastEventAt, demotedAt, demotedWhy } }
 *   entry         the per-conversation index entry (its `lane` half)
 *   now           epoch ms — passed, never read from a clock in here
 *
 * -> { via, carryContent, live, pollCadence, why }
 *
 * `via` is the lane ACTUALLY carrying records, never the declared one: a
 * demoted or dead push lane answers `via:'poll'`, because that is where the
 * records come from and the chip must draw what is true.
 */
function laneState(caps, adapterRecord, entry, now, { feed = null } = {}) {
  const c = caps || {};
  const l = baseLane(c, adapterRecord, now);
  // lane lark-search-poll (§2.8): a live EXCLUSIVE push lane wins (`reconcile`); else a CARRYING change feed — fresh,
  // measured complete — answers the poll lane at the relaxed cadence (`pollCadence:'feed'`); else today's answer.
  // Positive evidence only: a feed that is behind, backing off, measuring or demoted carries nothing.
  if (l.via === 'scan' || l.pollCadence === 'reconcile') return l;
  const fo = feed && typeof feed === 'object' ? feed : {};
  const fs = feedState(c, adapterRecord, now, fo);
  // lane channel-feed-authority (OWNER'S LAW 2026-10-06: fetch the updates, never ask each conversation): an AUTHORITATIVE
  // feed (Gmail's history.list — the vendor's own sync primitive) carrying ⇒ `feed-only`: no per-row timer at all
  if (fs.carrying) return { via: 'poll', carryContent: false, live: false, pollCadence: feedAuthoritative(c) ? 'feed-only' : 'feed', why: 'feed', feedSeconds: feedBoundSec(fo) };
  return l;
}
function baseLane(c, adapterRecord, now) {
  const push = (adapterRecord && adapterRecord.push) || {};
  const receive = c.receive === 'push' || c.receive === 'scan' ? c.receive : 'poll';

  if (receive === 'scan') {
    // A scan pass IS a batch, exactly like a poll pass (r6) — so it never
    // carries content through fence 12's coalescing window, and opening that
    // window here would buy 60 s of latency for nothing.
    return { via: 'scan', carryContent: false, live: false, pollCadence: 'fast', why: 'scan' };
  }
  // An OPT-IN push lane (`caps.pushOptIn`, Gmail's Pub/Sub pull — decision 20:
  // available but off by default) is the poll lane until the record says
  // `push.enabled === true`; every other push lane is on unless switched off.
  if (receive !== 'push' || push.enabled === false || (c.pushOptIn && push.enabled !== true)) {
    return { via: 'poll', carryContent: false, live: false, pollCadence: 'fast', why: 'poll' };
  }

  // 1. DEMOTED — the product withdrew its own claim. Only the party that MADE
  //    the claim may take the demotion back (a re-declaration in the connect
  //    wizard); the counter must never do it, because the evidence that would
  //    clear it is exactly what a kick-mode lane cannot produce.
  if (push.demotedAt) return { via: 'poll', carryContent: false, live: false, pollCadence: 'fast', why: 'demoted' };

  // 2. LIVE — positive evidence only: the socket says live AND we heard
  //    something inside the heartbeat window.
  const live = push.state === 'live' && num(push.lastEventAt) !== null && now - Number(push.lastEventAt) <= PUSH_HEARTBEAT_MS;
  if (!live) return { via: 'poll', carryContent: false, live: false, pollCadence: 'fast', why: 'push-dead' };

  // 3. CLAIM — and `unknown` (the DEFAULT: declare nothing and you get the
  //    conservative behaviour) is a cursor kick, never content.
  if (push.claimedExclusive === 'exclusive') return { via: 'push', carryContent: true, live: true, pollCadence: 'reconcile', why: 'exclusive' };
  if (push.claimedExclusive === 'shared') return { via: 'push', carryContent: false, live: true, pollCadence: 'fast', why: 'kick-shared' };
  return { via: 'push', carryContent: false, live: true, pollCadence: 'fast', why: 'kick-unknown' };
}

/**
 * WHICH SOURCE IS THIS SCAN LANE READING — the same law on the other lane.
 *
 *   hostFacts  the adapter record's `scan.hostFacts` — { platform,
 *              clientInstalled, storePath, grant, why, at }, the answer a
 *              `channels-scan-store` round trip gave for ONE machine
 *
 * Precedence: FACTS FRESH > PLATFORM DECLARATION > CLIENT PRESENT > READ GRANT
 * > `'ui'` — freshness first because every level below it reads `hostFacts`,
 * and a stale record makes all four answer what the machine looked like THEN.
 */
function scanState(caps, adapterRecord, hostFacts, now) {
  const c = caps || {};
  const dead = (why) => ({ via: 'scan', source: null, history: null, carryContent: false, why, latencySeconds: null, storePath: null, grant: (hostFacts && hostFacts.grant) || null, hostFactsAgeSeconds: ageS(hostFacts && hostFacts.at, now) });
  if (c.receive !== 'scan') return dead('no-source');

  // 1. FRESHNESS. No facts at all, or older than the TTL, is not an answer
  //    about this machine — it is an answer about a machine at some past time.
  const at = num(hostFacts && hostFacts.at);
  if (!hostFacts || at === null || now - at > HOST_FACTS_TTL_MS) return dead('host-facts-stale');

  // 2. PLATFORM DECLARATION — the upper bound. A platform the adapter never
  //    declared has no lane at all.
  const declared = (c.scanSources && c.scanSources[hostFacts.platform]) || null;
  if (!SCAN_SOURCE_ORDER.includes(declared)) return dead('no-source');

  // 3. CLIENT PRESENT. "Not installed" is a NAMED refusal, never an empty
  //    scan — an empty result is byte-identical to "we are not looking"
  //    (fence 8).
  if (!hostFacts.clientInstalled) return dead('client-not-installed');

  // 4. THE USER'S OWN CHOICE, but only as a NARROWING: picking `'ui'` where
  //    `'store'` is declared is a choice the wizard offers; picking `'store'`
  //    where only `'ui'` is declared is the widening this law forbids.
  const chosen = (adapterRecord && adapterRecord.scan && adapterRecord.scan.chosenSource) || null;
  if (chosen === 'ui' && declared === 'store') return resolved(c, 'ui', 'user-chose-ui', hostFacts, now);

  if (declared === 'ui') {
    // The adapter's own scanHost() says WHY there is no store here; a library
    // the vendor encrypted and a platform with no desktop client are
    // different facts and the wizard renders different steps for them.
    return resolved(c, 'ui', hostFacts.why === 'store-encrypted' ? 'store-encrypted' : 'no-store-on-platform', hostFacts, now);
  }

  // 5. READ GRANT. `granted` is NEVER trusted across a pass — the op's own
  //    EPERM is the authority and a revoked grant re-files as `tcc-denied` —
  //    but within this resolution it is what decides.
  if (hostFacts.grant === 'granted') return resolved(c, 'store', 'store', hostFacts, now);
  return dead('tcc-denied');
}

function resolved(caps, source, why, hostFacts, now) {
  return {
    via: 'scan',
    source,
    history: (caps.historyBySource && caps.historyBySource[source]) || null,
    carryContent: false,
    why,
    latencySeconds: (caps.scanLatency && num(caps.scanLatency[source])) ?? null,
    storePath: source === 'store' ? (hostFacts.storePath || null) : null,
    grant: hostFacts.grant || null,
    hostFactsAgeSeconds: ageS(hostFacts.at, now),
  };
}

/**
 * IS THIS ADAPTER AUTHENTICATED RIGHT NOW — resolved, never asserted (r2).
 *
 * The digest used to publish `state: rec.auth && rec.auth.expiresAt ?
 * 'connected' : 'connected'` — a ternary whose two branches are the same
 * string, so an expired or never-authenticated adapter was announced to the
 * panel as connected. That is a claim the product cannot check, shipped on the
 * one surface that is supposed to say whether a lane can serve.
 *
 * The answer comes from the TWO facts the adapter record already holds, in the
 * order of how much they prove:
 *
 *   1. THE LAST PASS'S OWN VERDICT. `lastPass.code === 'auth-expired'` is the
 *      vendor refusing us — measured, not projected. It outranks a token whose
 *      stamped expiry has not arrived yet (a revoked or rotated credential
 *      carries a perfectly future `expiresAt`, exactly like a wiped claude
 *      login does — src/login-state.js's whole reason for existing).
 *   2. THE STAMPED EXPIRY, which is a claim about the future and is only ever
 *      believed once it has PASSED.
 *
 * With no credential at all the answer is `'unknown'`, never `'connected'`:
 * the P0a fake adapters authenticate against nothing, and saying so is the
 * point. `now` is a parameter, like every other resolver here.
 */
function authState(adapterRecord, now, { lastPass = undefined, adapterState = null } = {}) {
  const a = (adapterRecord && adapterRecord.auth) || {};
  const lp = lastPass === undefined ? (adapterRecord && adapterRecord.lastPass) || null : lastPass;
  const expiresAt = num(a.expiresAt);
  // lane vault-e2e-password-fix-r2: the sign-in (or the app credential) is SEALED and the vault is LOCKED — asked before
  // everything else, because every answer below would be a wrong sentence ("expired", "no usable client") about a
  // credential that is fine and merely closed until a person unlocks
  if (adapterState && adapterState.state === 'vault-locked') return { state: 'vault-locked', why: 'vault-locked', expiresAt };
  // The adapter's OWN answer, when the engine has one (design §14.3): an
  // application credential that was withdrawn — the cluster env removed, the
  // user's keys cleared — makes the adapter `needs-credentials` however fresh
  // its token record looks, because a Lark tenant token is re-minted from the
  // app secret on every call and a Google refresh needs the client secret.
  // It is asked FIRST: nothing below can be true of an adapter that cannot
  // build a request at all.
  if (adapterState && adapterState.state === 'needs-credentials') {
    // `why` is the store's English sentence (the contract); `whyCode` +
    // `whyParams` are the same fact as STRUCTURE for the client to word —
    // an adapter that resolves its own credential (the fake fixtures) has no
    // `credential` facts on its digest row, so this is the only path (a3 i18n).
    return { state: 'needs-credentials', why: adapterState.why || 'no-credentials', whyCode: adapterState.whyCode || null, whyParams: adapterState.whyParams || null, expiresAt: null, missing: Array.isArray(adapterState.missing) ? adapterState.missing.slice() : [] };
  }
  // The adapter's own `needs-reauth` (P1: a refresh token past its lifetime,
  // or a refresh the vendor answered `invalid_grant`) is a REFUSAL, so it is
  // honoured like `needs-credentials`; its own `connected` is NOT — a stub can
  // say that, only the record's evidence can (the r2 rule below).
  if (adapterState && adapterState.state === 'needs-reauth') {
    const at = num(adapterState.expiresAt);
    return { state: 'expired', why: adapterState.why || 'needs-reauth', expiresAt: at === null ? expiresAt : at };
  }
  if (lp && lp.ok === false && lp.code === 'auth-expired') return { state: 'expired', why: 'last-pass-refused', expiresAt };
  if (expiresAt !== null && expiresAt <= now) return { state: 'expired', why: 'token-expired', expiresAt };
  const hasCredential = !!(a.tokenEnc || expiresAt !== null || (Array.isArray(a.scopes) && a.scopes.length));
  if (!hasCredential) return { state: 'unknown', why: 'never-authenticated', expiresAt: null };
  return { state: 'connected', why: null, expiresAt };
}

/** WHY A SEND ROW COULD NOT BE RESOLVED — a closed set (lane gmail-reply-known, 2026-10-05: an old listed Gmail
 *  thread had no reply box because ONE metadata read was rate-limited, and the open's re-ask swallowed the refusal,
 *  so the foot said "not known yet" for ever). The engine writes `{read:'unknown', sendAs:[], why, at, retryAt}`
 *  with one of these when the conversation's lookup was refused: the ChannelError codes the adapters throw, plus
 *  the engine's own `backoff` (the account's vendor back-off; the owner's Retry is exempt) and `not-connected`. */
const CONV_CAPS_FAIL_WHYS = Object.freeze(['rate-limited', 'backoff', 'not-connected', 'vendor-error', 'auth-expired', 'vault-locked']);

/**
 * A DEAD SIGN-IN, SAID WHERE THE PERSON LOOKS (lane channel-reauth-visible — userW inc-mvl9qdru-dlew, B-f1bb: every Gmail
 * account's refresh was refused at 07:14 PT and the person saw no standing sign; a hub Lark sign-in revoked at 06:46 PT sat
 * behind a LOW "3 consecutive failed passes (vendor-error)" line for 7 h). The engine keeps `rec.signinDead = {cause,
 * since, item, at}` from the FIRST pass the vendor refuses as `auth-expired` until the first pass that goes through; the
 * account view carries the three facts below, and every surface (the rail badge, the For-you row, the account's red line,
 * the agent's list / read) words them from here.
 *
 * SIGNIN_CAUSES — why the sign-in died, a closed set the adapters name in `err.detail.cause` (or the facts it reads):
 *   refresh-refused     the vendor refused the refresh token (Google `invalid_grant`, a Lark refusal of the grant)
 *   revoked-elsewhere   Lark 20064: the same user signed in to the same app elsewhere (another VibeSpace) — this one retired
 *   token-expired       the refresh token's own lifetime ended / none was granted
 *   client-refused      the vendor refused the OAuth client itself (Google `invalid_client`)
 *   client-missing      the account's OAuth client is no longer configured on this instance
 *   consent-unfinished  the person's re-authorize ended without a sign-in (timed out, cancelled, refused)
 *   refresh-lost        lane lark-refresh-stall: the refresh's answer was LOST after it left (the hub's loop held, a cut
 *                       socket) and the vendor had spent its single-use refresh token — the refusal that followed is this,
 *                       never `revoked-elsewhere`; `heldMs` = the stall the lost answer waited through (the words name it);
 *                       r2: `heldWhy` = what the hub's witness saw hold the loop in that window (STALL_WITNESSES), else none
 *   refused-at-first-use lane lark-refresh-stall r2: a consent LANDED on a dead sign-in and the vendor refused the new
 *                       sign-in's first request with no cause of its own (the account verified it and it failed)
 */
const SIGNIN_CAUSES = Object.freeze(['refresh-refused', 'revoked-elsewhere', 'token-expired', 'client-refused', 'client-missing', 'consent-unfinished', 'refresh-lost', 'refused-at-first-use', 'client-changed']);   // B-166e: + client-changed
/** lane lark-refresh-stall r2: what a stall's words may NAME as its cause — only what the hub's own witness measured in that
 *  window: 'disk' = the slow synchronous fs calls loop-blame timed cover at least half of it. Nothing else is a cause word
 *  (CPU work, a GC, an unwrapped wait are not told apart — the words then say the length alone). */
const STALL_WITNESSES = Object.freeze(['disk']);
/** PURE: the witness of a stall `heldMs` long — `calls` = loop-blame's slow sync fs calls `{at, ms}` (wall clock), `windows` =
 *  the HOLD's own spans `[{from, to}]` (wall clock) the request's live clock measured. 'disk' when the calls cover at least
 *  half of the stall INSIDE those spans, else null; no span ⇒ null (r3, acceptance r2: a window anchored at the instant the
 *  loss was recorded missed a disk hold 19 s before it, and credited a CPU hold to the disk reads of the live wait after it). */
function stallWitnessOf(calls, { heldMs = 0, windows = null } = {}) {
  const ms = num(heldMs);
  if (ms === null || ms < 1000 || !Array.isArray(calls) || !Array.isArray(windows)) return null;
  let covered = 0;
  for (const w of windows) {
    const from = num(w && w.from), to = num(w && w.to);
    if (from === null || to === null || to <= from) continue;
    for (const c of calls) { const a = num(c && c.at), d = num(c && c.ms); if (a !== null && d !== null) covered += Math.max(0, Math.min(a + d, to) - Math.max(a, from)); }
  }
  return covered >= ms / 2 ? 'disk' : null;
}
/** PURE: a dead sign-in failure's stall facts for `speakSignin` — `{heldMs, heldWhy}` (both null when it names none). */
function signinStallOf(err) {
  const d = (err && err.detail) || {};
  return { heldMs: num(d.heldMs) || null, heldWhy: STALL_WITNESSES.includes(d.heldWhy) ? d.heldWhy : null };
}
/** Is this vendor failure a DEAD SIGN-IN? `auth-expired`, except the engine's own race words (a disconnect that landed
 *  while the request waited — `tokenDropped`: the owner's act, said by the disconnect itself). A vault-locked read is
 *  `vault-locked` (the vault's own banner), never this. */
function signinDeadOf(err) {
  if (!err || err.code !== 'auth-expired') return false;
  return !(err.detail && err.detail.tokenDropped);
}
/** The cause a dead sign-in's failure names (null = not known — the words say only that it expired). */
function signinCauseOf(err) {
  const d = (err && err.detail) || {};
  if (SIGNIN_CAUSES.includes(d.cause)) return d.cause;
  if (d.clientRefused || d.reason === 'invalid_client') return 'client-refused';
  if (d.needsCredentials) return 'client-missing';
  if (d.reason === 'invalid_grant') return 'refresh-refused';
  return null;
}
/** THE ACCOUNT VIEW'S THREE FACTS: `authState` = 'expired' (a dead sign-in) | 'pending' (dead, and a consent is in
 *  flight now) | 'ok' (no dead sign-in is known); `authCause` = a SIGNIN_CAUSES code or null; `authSince` = when the
 *  first refused pass landed (ms) or null. `running` = a consent flow of this account is in flight. lane lark-refresh-stall:
 *  `authHeldMs` rides a `refresh-lost` (the stall its words name). */
function signinView(rec, { running = false } = {}) {
  const d = rec && rec.signinDead && typeof rec.signinDead === 'object' ? rec.signinDead : null;
  // lane lark-refresh-stall r2: a consent landed on a dead sign-in and its first request has not answered yet — the row is
  // green with the verifying word (`authVerifying`), `authSince` = the landing
  const v = !d && rec && rec.signinVerifying && typeof rec.signinVerifying === 'object' ? rec.signinVerifying : null;
  if (!d) return v ? { authState: 'ok', authCause: null, authSince: num(v.since), authVerifying: true } : { authState: 'ok', authCause: null, authSince: null };
  return { authState: running ? 'pending' : 'expired', authCause: SIGNIN_CAUSES.includes(d.cause) ? d.cause : null, authSince: num(d.since), ...(d.cause === 'refresh-lost' && num(d.heldMs) ? { authHeldMs: num(d.heldMs), ...(STALL_WITNESSES.includes(d.heldWhy) ? { authHeldWhy: d.heldWhy } : {}) } : {}) };
}
/** lane lark-refresh-stall: a stall in the person's unit (r2, acceptance r1: no hour unit made 36 h «2160 min», and 59 999 ms
 *  read «60 s»): seconds under a minute, minutes under 2 h (one decimal under ten), hours from 2 h, days from 2 days (one
 *  decimal); null under a second (no stall was measured). */
function stallSpanOf(ms) {
  const v = num(ms);
  if (v === null || v < 1000) return null;
  const one = (x) => Math.round(x * 10) / 10;
  const s = Math.round(v / 1000);
  if (s < 60) return { seconds: s };
  if (v < 2 * 3600e3) { const m = v / 60000; return { minutes: m < 10 ? one(m) : Math.round(m) }; }
  if (v < 2 * 86400e3) return { hours: one(v / 3600e3) };
  return { days: one(v / 86400e3) };
}
/** The words of a `refresh-lost` per unit — r2: the length FIRST (the fact the person needs), one level of parentheses at
 *  most in any surface (the item wraps the cause in its own), vendor-free in every language (the item's {kind} names it),
 *  and a cause word only from the witness (`disk`). */
const STALL_WORDS = Object.freeze({
  seconds: "the hub stalled {seconds} s while refreshing the sign-in, and its single-use refresh token was used up",
  minutes: "the hub stalled {minutes} min while refreshing the sign-in, and its single-use refresh token was used up",
  hours: "the hub stalled {hours} h while refreshing the sign-in, and its single-use refresh token was used up",
  days: "the hub stalled {days} days while refreshing the sign-in, and its single-use refresh token was used up",
});
const STALL_WORDS_DISK = Object.freeze({
  seconds: "the hub stalled {seconds} s on slow disk / NAS calls while refreshing the sign-in, and its single-use refresh token was used up",
  minutes: "the hub stalled {minutes} min on slow disk / NAS calls while refreshing the sign-in, and its single-use refresh token was used up",
  hours: "the hub stalled {hours} h on slow disk / NAS calls while refreshing the sign-in, and its single-use refresh token was used up",
  days: "the hub stalled {days} days on slow disk / NAS calls while refreshing the sign-in, and its single-use refresh token was used up",
});
/** The cause in the person's words (an English t() key; '' = none known). `heldMs` = a `refresh-lost`'s stall, `heldWhy` its
 *  witness. The engine passes a `t` that answers `{key, params}` — the For-you item carries the words as structure. */
function signinCauseText(cause, { t = defaultT, heldMs = null, heldWhy = null } = {}) {
  switch (String(cause || '')) {
    case 'refresh-lost': {
      const s = stallSpanOf(heldMs);
      if (s) { const unit = Object.keys(s)[0]; return t((heldWhy === 'disk' ? STALL_WORDS_DISK : STALL_WORDS)[unit], s); }
      return t("the answer to the sign-in's refresh was lost on the way, and its single-use refresh token was used up");
    }
    case 'refused-at-first-use': return t('the new sign-in was refused at its first request');
    case 'refresh-refused': return t('the vendor refused the refresh token');
    case 'revoked-elsewhere': return t('your account signed in to this app from another VibeSpace');
    case 'token-expired': return t('the sign-in reached the end of its lifetime');
    case 'client-refused': return t('the vendor refused the OAuth client');
    case 'client-missing': return t('its OAuth client is no longer set up here');
    case 'client-changed': return t('the OAuth client under its name was replaced after this sign-in');   // B-166e
    case 'consent-unfinished': return t('the sign-in was not finished');
    default: return '';
  }
}
/** THE ACCOUNT'S RED LINE (the Channels window, under its row): «Sign-in expired — re-authorize · <cause> · since
 *  <time>», or, while a consent is in flight, «Re-authorizing… (in the tab that opened)». `when` words an instant (the
 *  client's own clock words); '' for an account that is not dead. */
function signinLineText(a, { t = defaultT, when = null } = {}) {
  const st = a && a.authState;
  if (st === 'pending') return t('Re-authorizing… (in the tab that opened)');
  if (st === 'ok' && a.authVerifying === true) return t('Signed in — verifying with its first request…');   // lane lark-refresh-stall r2
  if (st !== 'expired') return '';
  const bits = [t('Sign-in expired — re-authorize')];
  const c = signinCauseText(a.authCause, { t, heldMs: a.authHeldMs, heldWhy: a.authHeldWhy });
  if (c) bits.push(c);
  const w = num(a.authSince) !== null && typeof when === 'function' ? when(num(a.authSince)) : '';
  if (w) bits.push(t('since {time}', { time: w }));
  return bits.join(' · ');
}

/**
 * THE per-conversation capability cache, resolved against its own age
 * (design §4, r4). Past the TTL it degrades to `unknown` — which `offers()`
 * already renders as "not offered + a reason", so the degrade needs no new
 * vocabulary. Without this a week-old `sendAs:['user']` (cached before the
 * user left that group) still draws the composer and still lets an assignment
 * be built, which manufactures exactly the proposal that can never be sent.
 */
function convCapsState(cached, now, ttlMs = CONV_CAPS_TTL_MS) {
  const e = cached && typeof cached === 'object' ? cached : null;
  const at = num(e && e.at);
  if (!e || at === null || now - at > ttlMs) return { read: 'unknown', sendAs: [], why: e ? 'stale' : 'unknown', at: at, ageSeconds: ageS(at, now), threads: null, reactions: null };
  const read = ['yes', 'no', 'unknown'].includes(e.read) ? e.read : 'unknown';
  // lane channel-threads (spec §2.5): the two NARROWING rows the adapter resolved for this conversation —
  // `null` when the cache predates them (a control whose row is unknown is not offered, the r4 rule)
  const threads = e.threads && typeof e.threads === 'object' ? { replyInto: e.threads.replyInto === true, mode: e.threads.mode || null, why: e.threads.why || null } : null;
  const reactions = e.reactions && typeof e.reactions === 'object' ? { read: e.reactions.read === true, add: e.reactions.add === true, why: e.reactions.why || null } : null;
  // lane lark-upload-preflight: the FILES row (an account whose sign-in cannot upload) — `null` = the adapter does not narrow files
  const files = e.files && typeof e.files === 'object' ? { send: e.files.send === true, why: e.files.why || null, requiredScopes: Array.isArray(e.files.requiredScopes) ? e.files.requiredScopes.slice(0, 8).map(String) : [] } : null;
  const failed = read === 'unknown' && CONV_CAPS_FAIL_WHYS.includes(e.why) ? { retryAt: num(e.retryAt) } : {};   // when the engine asks again by itself (null: an owner step is needed)
  return { read, sendAs: Array.isArray(e.sendAs) ? e.sendAs.slice() : [], why: e.why || null, at, ageSeconds: ageS(at, now), threads, reactions, ...(files ? { files } : {}), ...failed };
}

/** The reasons a control is not offered, in the order they are checked.
 *  lane channel-threads: `thread-reply` (reply INTO a thread), `react` /
 *  `unreact` (the account's user adds / removes its own reaction),
 *  `read-reactions` (the chips have a source). */
const OFFER_WHAT = ['send-as-user', 'send-as-bot', 'fetch-attachment', 'read', 'thread-reply', 'react', 'unreact', 'read-reactions', 'send-attachment', 'recall'];
/** A capability row an adapter did not declare reads as none (fail closed — spec §6.5). */
const threadsRow = (c) => (c && c.threads && typeof c.threads === 'object' ? c.threads : { read: 'none', replyInto: false, listing: 'none' });
const reactionsRow = (c) => (c && c.reactions && typeof c.reactions === 'object' ? c.reactions : { read: 'none', add: false, remove: 'none', vocabulary: 'names', custom: 'none', perMessageMax: null });
/** lane channels-proposals-recall: the WRITE half of a recall — `canRecall` ({windowSec}: the vendor takes back a message
 *  the account's user sent, within that many seconds of sending; null = no window said) over the READ half
 *  (`revisions.recall`: the store learns a recall). Both rows or none: a recall the store could never show is not offered. */
const recallRowOf = (c) => (c && c.revisions && typeof c.revisions === 'object' && c.revisions.recall === true && c.canRecall && typeof c.canRecall === 'object' ? c.canRecall : null);

/**
 * DOES THIS CONTROL EXIST — the only question the composer, the approval card
 * and the assignment editor ask. BOTH the static declaration and the
 * per-conversation resolution must allow it; `unknown` is `offered:false` with
 * a reason, NEVER "allowed".
 */
function offers(caps, convCaps, what, now = Date.now()) {
  const c = caps || {};
  const resolved = convCapsState(convCaps, now);
  if (!OFFER_WHAT.includes(what)) return { offered: false, why: 'unknown-capability' };

  if (what === 'read') {
    if (resolved.read === 'yes') return { offered: true, why: null };
    return { offered: false, why: resolved.why || (resolved.read === 'no' ? 'not-a-member' : 'unknown') };
  }
  // lane lark-upload-preflight (userW inc-muxsy69b-mjg1): SENDING a file — the declared `sendAttachments` row AND the
  // resolved files row (the HELD scopes: Lark needs an upload scope beside the send pair); a refusal names the scopes
  if (what === 'send-attachment') {
    if (!c.sendAttachments) return { offered: false, why: 'attachments-not-offered' };
    if (resolved.read !== 'yes') return { offered: false, why: resolved.why || 'unknown' };
    const f = resolved.files || null;
    if (f && f.send !== true) return { offered: false, why: f.why === 'send-scope-not-granted' ? f.why : 'attachments-not-sendable', requiredScopes: Array.isArray(f.requiredScopes) ? f.requiredScopes.slice(0, 8).map(String) : [] };
    return { offered: true, why: null };
  }
  if (what === 'fetch-attachment') {
    if (c.attachments !== 'fetch') return { offered: false, why: 'attachments-not-fetchable' };
    return resolved.read === 'yes' ? { offered: true, why: null } : { offered: false, why: resolved.why || 'unknown' };
  }
  // lane channel-threads (spec §2.4) — the NARROW law unchanged: the declaration AND this conversation's own
  // resolved row must both allow it; a row the cache does not hold (stale / unknown / predating it) is not offered
  if (what === 'thread-reply') {
    const t = threadsRow(c);
    if (!t.replyInto) return { offered: false, why: t.read === 'none' ? 'no-threads' : 'thread-reply-not-declared' };
    // replying into a thread is a SEND: the conversation must offer sending as some identity first
    const send = offers(c, convCaps, 'send-as-user', now).offered || offers(c, convCaps, 'send-as-bot', now).offered;
    if (!send) { const u = offers(c, convCaps, 'send-as-user', now); return { offered: false, why: u.why || 'unknown' }; }
    if (!resolved.threads) return { offered: false, why: resolved.why || 'unknown' };
    if (!resolved.threads.replyInto) return { offered: false, why: resolved.threads.why || 'topic-forbidden' };
    return { offered: true, why: null };
  }
  if (what === 'react' || what === 'unreact') {
    const r = reactionsRow(c);
    if (what === 'react' ? !r.add : r.remove !== 'own') return { offered: false, why: r.read === 'none' ? 'no-reactions' : 'react-not-declared' };
    if (resolved.read === 'no') return { offered: false, why: resolved.why || 'not-a-member' };
    if (!resolved.reactions) return { offered: false, why: resolved.why || 'unknown' };
    if (!resolved.reactions.add) return { offered: false, why: resolved.reactions.why || 'reactions-scope-not-granted' };
    return { offered: true, why: null };
  }
  // lane channels-proposals-recall: taking back the USER's own message acts AS the user — the declared row AND this
  // conversation's own send-as-user resolution (a chat the user left, a sign-in without the send scopes: not offered)
  if (what === 'recall') {
    if (!recallRowOf(c)) return { offered: false, why: 'recall-not-declared' };
    const u = offers(c, convCaps, 'send-as-user', now);
    return u.offered ? { offered: true, why: null } : { offered: false, why: u.why || 'unknown' };
  }
  if (what === 'read-reactions') {
    const r = reactionsRow(c);
    if (r.read === 'none') return { offered: false, why: 'no-reactions' };
    if (resolved.read === 'no') return { offered: false, why: resolved.why || 'not-a-member' };
    if (!resolved.reactions) return { offered: false, why: resolved.why || 'unknown' };
    if (!resolved.reactions.read) return { offered: false, why: resolved.reactions.why || 'reactions-scope-not-granted' };
    return { offered: true, why: null };
  }

  const as = what === 'send-as-user' ? 'user' : 'bot';
  const declared = Array.isArray(c.sendAs) ? c.sendAs : [];
  if (!declared.includes(as)) return { offered: false, why: declared.length ? 'not-declared-for-this-identity' : 'read-only-adapter' };
  // The resolution may only NARROW: intersect, so an adapter answering wider
  // than its own declaration can never widen a control (and the contract
  // suite fails that adapter outright).
  if (!resolved.sendAs.includes(as)) return { offered: false, why: resolved.why || 'unknown' };
  return { offered: true, why: null };
}

/**
 * WHAT THE RECIPIENT WILL SEE, said at the moment of authorization (§9.5).
 * `unknown` warns exactly as loudly as `marked`: an unverified claim about
 * whose name appears on a message is not a reason to say nothing.
 *
 * THIS RESOLVER RETURNS STRUCTURE; `identityWarningText()` RENDERS IT (r2) —
 * see `freshnessClaim` below for why. `verbatim` is the ADAPTER's own sentence
 * and is shown as-is: it is a statement about a vendor's UI, not product
 * chrome, so it is never translated and it is the one string that may travel
 * on the wire already spelled out.
 */
function identityWarning(caps) {
  const c = caps || {};
  const mark = ['none', 'marked', 'unknown'].includes(c.identityMarking) ? c.identityMarking : 'unknown';
  if (mark === 'none') return { level: 'none', marking: mark, verbatim: '' };
  return { level: 'warn', marking: mark, verbatim: c.identityMarkingText ? String(c.identityMarkingText) : '' };
}

/**
 * HOW A SEND'S TEXT IS CARRIED (lane bl-mail, agent feedback fb-5c2d190c69, 主开发 r6017) — the capability row's `sendText`:
 * `plain` = the vendor shows the characters as typed (Lark's msg_type text, Gmail's text/plain), so Markdown marks reach the
 * reader literally; absent = the row says nothing (no note). Rendering Markdown there is NOT done (an optimization, parked).
 * `markdownMarksOf(text)` → the marks a reader would see as typed — bold `**` / `__`, strike `~~`, a code fence ```, inline
 * code `, a heading `#` at a line's start, a `[text](url)` link — each once, in that order (a list's `- ` and a quote's `> `
 * read the same as plain text: not counted). `plainTextNote(caps, text)` → `{marks}` when the ROW says plain and the text
 * holds any, else null: driven by the row, never by an adapter's name. The agent's reply / compose answer and the approval
 * card both say it (the proposal is still filed: the person approving it sees the text exactly as it will be sent).
 */
const MD_MARKS = Object.freeze([
  ['**', /\*\*[^*\n]+\*\*/], ['__', /__[^_\n]+__/], ['~~', /~~[^~\n]+~~/], ['```', /^```/m], ['`', /`[^`\n]+`/],
  ['#', /^#{1,6}[ \t]+\S/m], ['[text](url)', /\[[^\]\n]+\]\([^)\s]+\)/],
]);
function markdownMarksOf(text) {
  const s = String(text == null ? '' : text);
  return MD_MARKS.filter(([, re]) => re.test(s)).map(([m]) => m);
}
function plainTextNote(caps, text) {
  if (!caps || caps.sendText !== 'plain') return null;
  const marks = markdownMarksOf(text);
  return marks.length ? { marks } : null;
}

/**
 * WHY SENDING IS NOT OFFERED, in words (P4). The `why` is the adapter's own
 * reason (§4's enum plus `send-scope-not-granted`, the P4 state where the
 * platform can send but the held consent lacks the send permission — the
 * sentence says what unlocks it, never a greyed control). An unknown reason
 * is shown verbatim rather than hidden.
 */
function sendWhyText(why, { t = defaultT } = {}) {
  switch (String(why || 'unknown')) {
    case 'send-scope-not-granted': return t('sending needs the send permission on the connected app — reconnect (Re-authorize) to allow drafts and sending; some apps must also enable their send permissions and publish a version first');
    case 'read-only-adapter': return t('this channel is read-only');
    case 'read-only-mailbox': return t('this conversation is read-only');
    case 'not-a-member': return t('you are not a member of this conversation');
    // design 012 (Slack S1): a conversation the vendor narrows by its own state
    case 'archived': return t('this channel is archived');
    case 'frozen': return t('this channel is frozen');
    case 'read-only-channel': return t('only some people may post in this channel');
    case 'thread-only-channel': return t('in this channel you may only reply in threads');
    case 'team-access-not-granted': return t('your organization has not granted this app access to this conversation');
    case 'org-team-not-granted': return t('the app is installed for the whole organization but not granted to this workspace — Re-authorize from a workspace the app is added to');   // lane slack-org-team-id
    case 'restricted': return t('your workspace\'s settings do not allow this');
    case 'ekm': return t('your organization\'s key management hides this content');
    case 'missing-scope': return t('the app was installed without a permission this needs — add it on the app\'s page and paste the new token (Re-authorize)');
    case 'token-revoked': return t('the token was revoked or the app was removed — paste a new token (Re-authorize)');
    case 'left-group': return t('you left this conversation');
    case 'bot-not-in-chat': return t('the bot is not in this chat');
    case 'not-declared-for-this-identity': return t('this identity cannot send on this channel');
    // lane gmail-reply-known: a lookup that was REFUSED names why (CONV_CAPS_FAIL_WHYS) — the engine asks again by itself
    case 'rate-limited': return t('the vendor is rate-limiting this account — it is asked again by itself');
    case 'backoff': return t('this account is paused after repeated vendor errors — it is asked again by itself');
    case 'vendor-error': return t('the vendor did not answer whether you can reply — it is asked again by itself');
    case 'auth-expired': return t('this account\'s sign-in expired — Re-authorize');
    case 'not-connected': return t('this account is not connected — Re-authorize');
    case 'vault-locked': return t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)');   // lane vault-e2e-password-fix-r2
    case 'checking': return t('checking whether you can reply…');
    case 'stale': return t('the send capability has not been re-checked recently');
    case 'unknown': return t('the send capability is not known yet');
    // r6 verify F1 / F3 (2026-09-28): a reply's target, re-judged at approval
    case 'reply-anchor-gone': return t('the message this reply answers is no longer a stored message of this conversation — nothing was sent');
    case 'reply-envelope-missing': return t('this reply was proposed before its recipients were resolved — ask the agent to propose it again');
    case 'reply-envelope': return t('who this reply goes to could not be resolved');
    default: return String(why);
  }
}

/** THE WINDOW'S FOOT WHILE THE SEND ROW IS NOT RESOLVED (lane gmail-reply-known). A lookup in flight — or about to be:
 *  the window's open re-asks an unknown / stale row — reads "Checking…" (never the raw word); a REFUSED lookup names
 *  why, when it is asked again (`retryAt`, the engine's own timer) and offers Retry (+ Re-authorize where the sign-in
 *  is the fix). `null` = a RESOLVED refusal — the caller's "Read-only here ({why})". */
function sendFoot(cc, why, { t = defaultT, vendor = '', checking = false } = {}) {
  const w = String(why || 'unknown');
  if (checking || w === 'unknown' || w === 'stale') return { state: 'checking', why: w, text: t('Checking whether you can reply…'), retry: false, reauth: false };
  if (!CONV_CAPS_FAIL_WHYS.includes(w)) return null;
  const v = vendor || t('The vendor');
  const said = w === 'rate-limited' ? t('{vendor} is rate-limiting this account — the reply box returns when it answers', { vendor: v })
    : w === 'backoff' ? t('This account is paused after repeated vendor errors — the reply box returns when it answers')
      : w === 'vault-locked' ? t('The vault is locked — unlock it first (Unlock… at the top of the page; For you names what is waiting on it)')   // r2: never "expired"
      : w === 'auth-expired' ? t('This account\'s sign-in expired — Re-authorize to reply')
        : w === 'not-connected' ? t('This account is not connected — Re-authorize to reply')
          : t('{vendor} did not answer whether you can reply here', { vendor: v });
  const at = cc ? num(cc.retryAt) : null;
  const text = at ? t('{sentence} (retrying at {time})', { sentence: said, time: hhmm(at) }) : said;
  return { state: 'failed', why: w, text, retryAt: at, retry: true, reauth: w === 'auth-expired' || w === 'not-connected', unlock: w === 'vault-locked' };
}

/** WHY REPLYING INTO A THREAD IS NOT OFFERED, in words (lane channel-threads,
 *  spec §2.7) — the thread pane's read-only line. A send reason (the pane's
 *  reply is a send) falls through to `sendWhyText`. */
function threadWhyText(why, { t = defaultT } = {}) {
  switch (String(why || 'unknown')) {
    case 'topic-forbidden': return t('This group does not allow replies in threads');
    case 'no-threads': return t('this channel has no threads');
    case 'thread-reply-not-declared': return t('this channel cannot reply into a thread');
    case 'no-threads-here': return t('this channel does not allow threads');
    case 'thread-not-loaded': return t('this thread is not loaded yet — opening it loads it');
    default: return sendWhyText(why, { t });
  }
}
/** WHY A REACTION CONTROL IS NOT OFFERED (react / unreact / the chips' source),
 *  in words — the strip's line and the agent's refusal. `scopes` = what unlocks
 *  reading them (the adapter's `reactionsGrant`), named where it is known. */
function reactWhyText(why, { t = defaultT, scopes = null, refused = null, vendor = '' } = {}) {
  switch (String(why || 'unknown')) {
    // owner ruling (2026-09-28): the chips, the window's line and the card say ONE sentence — the account's own
    // evidence first (the last consent DROPPED the scope because the vendor refused it), else one Re-authorize
    case 'reactions-scope-not-granted':
      if (Array.isArray(refused) && refused.length) return refusedScopeText(refused, { t, vendor });
      return scopes && scopes.length ? t('Reactions can be read after one Re-authorize ({scopes})', { scopes: scopes.join(' + ') }) : t('Reactions can be read after one Re-authorize');
    case 'no-reactions': return t('This channel has no reactions');
    case 'react-not-declared': return t('this channel cannot add reactions');
    case 'policy-off': return t('agent reactions are turned off for this account');
    case 'read-only-adapter': return t('this channel is read-only');
    default: return sendWhyText(why, { t });
  }
}

/** THE VENDOR REFUSED AN OPTIONAL SCOPE (owner ruling 2026-09-28): the last consent was narrowed ONCE because the
 *  vendor's page refused it (Lark 20027 — the app has not enabled it) — said by name, never a silent narrower consent. */
function refusedScopeText(scopes, { t = defaultT, vendor = '' } = {}) {
  return t('{vendor} refused {scopes} — enable it in the app console and Re-authorize', { vendor: vendor || t('The vendor'), scopes: (Array.isArray(scopes) ? scopes : []).join(' + ') });
}
/** THE ACCOUNT'S REACTIONS-READ LINE (owner ruling 2026-09-28): the card's, the window's and the chips' words while the
 *  HELD sign-in lacks the read scope. `grant` = the engine's `reactionsGrant` view ({scopes, missing, refused,
 *  wanted}); '' when nothing is missing or the account turned reading off. */
function reactReadText(grant, { t = defaultT, vendor = '' } = {}) {
  const g = grant && typeof grant === 'object' ? grant : {};
  const missing = Array.isArray(g.missing) ? g.missing : [];
  if (!missing.length || g.wanted === false) return '';
  return reactWhyText('reactions-scope-not-granted', { t, scopes: missing, refused: Array.isArray(g.refused) ? g.refused : null, vendor });
}

/** The sentence for an `identityWarning`. Rendered where the LANGUAGE is
 *  known — see `freshnessText`. */
function identityWarningText(warn, { t = defaultT } = {}) {
  const w = warn || {};
  if (w.level !== 'warn') return '';
  if (w.verbatim) return t(String(w.verbatim));   // B-3dc8 r6552 (5): the adapter's own sentence in the reader's language (each has its zh and ja rows)
  return w.marking === 'marked'
    ? t('The recipient sees this as sent by the app, not by you.')
    : t('It is not verified whose name the recipient sees on this message.');
}

/**
 * HOW FRESH IS THIS ROW — the number the panel draws, and the only thing a
 * user needs when deciding whether to hand something to this lane.
 *
 * `laneOrScan` is the answer from `laneState()` or `scanState()`; the union is
 * discriminated by `via`, which BOTH now answer (r6) so no caller has to sniff
 * which keys happen to be present. `now` is passed because this function
 * answers "how long ago", and every sibling resolver in this tree takes its
 * clock as an argument.
 *
 * IT RETURNS STRUCTURE — `{kind, state, seconds}` — AND NOTHING ELSE (r2).
 * It used to compose the sentence too, and the ingest engine called it with no
 * translator, so the chip this feature calls its honesty contract shipped
 * ENGLISH-ONLY to a zh/ja UI: nine human-visible strings left the server as
 * DATA, which is precisely why the build's i18n-check (a src/lib/ literal
 * scan) could never see them. And the server structurally CANNOT fix it by
 * taking a translator: language is per DEVICE (localStorage) while this digest
 * is BROADCAST to every client at once. So the sentence is rendered where the
 * language is known — `freshnessText()` below, called by the panel and the
 * window with their own `t`.
 *
 * `kind` drives the chip's colour; `state` names WHICH sentence, because
 * `kind` alone collapses distinct answers ('not scanning' and 'not scanned
 * yet' are both `scanned`+`seconds:null`, 'reconciling' and 'polling' are both
 * `within`+`seconds:null`) and a renderer that cannot tell them apart is back
 * to inventing the difference.
 *
 * A ROW NOTHING WILL FETCH SAYS SO (r3). A disabled adapter's rows are
 * refused by the tick and the pass alike, so they answer the lane's own `off`
 * vocabulary ("not polling") — `why` names the silencing fact. Since
 * 2026-09-26 (a linked account is an aggregated IM) there is NO `tracked`
 * gate: every conversation is fetched, at the cadence `cadenceFor()` resolves
 * for it — so the claim IS that cadence (hot / warm / cold by activity, or
 * the owner's override), and a PAUSED override says `paused` rather than an
 * age it will not keep. A stale `tracked` flag on an entry is ignored.
 */
function freshnessClaim(caps, laneOrScan, entry, now, { enabled = true, cadence = null, tiers = null, watched = false } = {}) {
  const c = caps || {};
  const l = laneOrScan || {};
  const lane = (entry && entry.lane) || {};
  const off = (why) => ({ kind: l.via === 'scan' ? 'scanned' : 'within', state: 'off', seconds: null, why });

  if (!enabled) return off('adapter-disabled');

  if (l.via === 'scan') {
    const secs = ageS(lane.lastScanAt, now);
    if (!l.source) return off(l.why || 'no-source');
    if (secs === null) return { kind: 'scanned', state: 'never', seconds: null };
    return { kind: 'scanned', state: 'aged', seconds: secs };
  }
  if (l.via === 'push' && l.live && l.carryContent) {
    return { kind: 'live', state: 'live', seconds: ageS(lane.lastPushAt, now) };
  }
  // Everything else — poll, a kick-mode push lane, a demoted or dead one — is
  // carried by polling, so the claim is the row's RESOLVED cadence
  // (`cadenceFor`: the owner's override, else its activity tier, the push
  // safety net folded in), never the lane the adapter declared.
  const cad = cadence || cadenceFor(c, l, entry, now, { tiers, watched });
  if (cad.paused) return { kind: 'within', state: 'paused', seconds: null };
  if (cad.seconds === null || cad.seconds === undefined) return { kind: 'within', state: 'unknown', seconds: null };
  // lane lark-search-poll: a CARRYING feed's claim is its own bound (every + overlap) — never the relaxed safety net it
  // no longer depends on; an open window's hot poll is shorter and is what it claims
  const fb = l.pollCadence === 'feed' || l.pollCadence === 'feed-only' ? num(l.feedSeconds) : null;
  if (fb !== null && (fb < cad.seconds || !cad.seconds)) return { kind: 'within', state: 'bound', seconds: fb, tier: cad.tier || null, source: 'feed' };
  return { kind: 'within', state: 'bound', seconds: cad.seconds, tier: cad.tier || null, source: cad.source };
}

// ── THE CADENCE A CONVERSATION IS POLLED AT (2026-09-26) ──────────────────
/** The design's defaults (§6.2); every one is a SETTING the engine hands in
 *  (`channels.pollHotSec` / `pollWarmSec` / `pollColdSec` /
 *  `hotRecentMinutes` / `warmRecentHours`). */
const TIER_DEFAULTS = Object.freeze({ hotSec: 30, warmSec: 300, coldSec: 900, hotRecentMinutes: 60, warmRecentHours: 24, relaxedSec: 300 });
/** The owner's ceiling: "30 minutes is too long — 15 at most". No setting and
 *  no override may push a conversation past it. */
const COLD_MAX_SEC = 900;
/** The owner's per-conversation override choices ("Refresh every ▸"). */
const REFRESH_CHOICES = Object.freeze([30, 60, 300, 900, 'paused']);
const validRefresh = (v) => REFRESH_CHOICES.includes(v);

/** hot | warm | cold for ONE entry: open in a window (`watched`) or a message
 *  inside the hot window ⇒ hot; inside the warm window ⇒ warm; else cold. */
function pollTier(entry, now, { tiers = null, watched = false } = {}) {
  const T = { ...TIER_DEFAULTS, ...(tiers || {}) };
  if (watched) return 'hot';
  const last = num(entry && entry.lastAt);
  if (last === null) return 'cold';
  const age = Number(now) - last;
  if (age <= Number(T.hotRecentMinutes) * 60e3) return 'hot';
  if (age <= Number(T.warmRecentHours) * 3600e3) return 'warm';
  return 'cold';
}
/** lane scheduler-census-index (B-7978): the LAST instant `pollTier` (unwatched) still answers what it answers at
 *  `now` — hot / warm hold while the message's age stays within its window (inclusive), cold forever (Infinity). The
 *  scheduler card's census re-judges a row only once the clock passes this (src/channel-census.js `rowClock`). */
function tierUntil(entry, now, { tiers = null } = {}) {
  const T = { ...TIER_DEFAULTS, ...(tiers || {}) };
  const last = num(entry && entry.lastAt);
  if (last === null) return Infinity;
  const age = Number(now) - last;
  if (age <= Number(T.hotRecentMinutes) * 60e3) return last + Number(T.hotRecentMinutes) * 60e3;
  if (age <= Number(T.warmRecentHours) * 3600e3) return last + Number(T.warmRecentHours) * 3600e3;
  return Infinity;
}
/**
 * THE ONE CADENCE RESOLVER — the scheduler's due time and the freshness chip
 * both read it, so the chip cannot claim a number the tick does not keep.
 *   override (`entry.refresh.every`: 30 | 60 | 300 | 900 | 'paused') >
 *   the push safety net (push live AND carrying content ⇒ the cold tier) >
 *   the activity tier;
 * then clamped to [the adapter's `pollInterval.floor`, COLD_MAX_SEC].
 * → `{seconds|null, tier, source:'override'|'push-safety'|'tier', paused}`.
 */
function cadenceFor(caps, laneOrScan, entry, now, { tiers = null, watched = false } = {}) {
  const T = { ...TIER_DEFAULTS, ...(tiers || {}) };
  const floor = Math.max(1, num(caps && caps.pollInterval && caps.pollInterval.floor) || 1);
  const clamp = (v) => Math.min(COLD_MAX_SEC, Math.max(floor, Math.round(Number(v))));
  const tier = pollTier(entry, now, { tiers: T, watched });
  const ov = entry && entry.refresh && typeof entry.refresh === 'object' ? entry.refresh.every : null;
  if (ov === 'paused') return { seconds: null, tier, source: 'override', paused: true };
  if (validRefresh(ov)) return { seconds: clamp(ov), tier, source: 'override', paused: false };
  const l = laneOrScan || {};
  const cold = clamp(T.coldSec);
  if (l.pollCadence === 'reconcile') return { seconds: cold, tier, source: 'push-safety', paused: false };
  // lane channel-feed-authority: an AUTHORITATIVE carrying feed names every changed conversation — a row it did not name
  // is not polled by a timer (0 s = never due by the clock); an open window (`watched`) keeps the hot refresh (the owner
  // looking). The feed's named rows, a kick, the owner's press and the owed marks are due by the engine, not by this.
  if (l.pollCadence === 'feed-only') {
    if (watched) return { seconds: clamp(T.hotSec), tier, paused: false, source: 'tier' };
    return { seconds: 0, tier, source: 'feed', paused: false };
  }
  const secs = tier === 'hot' ? T.hotSec : tier === 'warm' ? T.warmSec : T.coldSec;
  // lane lark-search-poll (owner decision 4, 2026-09-28: "5 minutes, not 15"): a CARRYING change feed relaxes every
  // row to AT LEAST the relaxed safety net (`channels.relaxedPollSec`, 300) — a cold row stays cold, never polled MORE
  // — while an open window (`watched`) keeps the hot tier: the index lag must not slow what the owner is reading
  if (l.pollCadence === 'feed') {
    if (watched) return { seconds: clamp(T.hotSec), tier, source: 'tier', paused: false };
    return { seconds: clamp(Math.max(Number(secs), Number(T.relaxedSec) || TIER_DEFAULTS.relaxedSec)), tier, source: 'feed-safety', paused: false };
  }
  return { seconds: clamp(secs), tier, source: 'tier', paused: false };
}

/** THE LEARNED BUDGET SENTENCE (lane gmail-quota-share): the vendor refused this account's quota, so its polling
 *  slowed itself (src/channel-budget.js) — the ceiling of the setting, WHEN the vendor refused (the shared bucket
 *  named as a POSSIBILITY: another instance cannot be seen from here) and when it is back at the setting.
 *  `budget.learned` = {ceiling, setting, refusedAt, fullAt} from the account row; '' at the setting. */
function learnedBudgetText(budget, { t = defaultT, vendor = '' } = {}) {
  const l = budget && budget.learned;
  if (!l || !(Number(l.ceiling) < Number(l.setting))) return '';
  const hm = (ms) => { const d = new Date(Number(ms)); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const unit = budget.unit === 'quota-unit' ? t('quota units') : t('requests');
  const args = { n: Math.round(Number(l.ceiling)), m: Math.round(Number(l.setting)), unit, back: Number(l.fullAt) > 0 ? hm(l.fullAt) : '—' };
  if (Number(l.refusedAt) > 0) return t("Polling at {n} of {m} {unit}/min — {vendor} refused this account's quota at {time}; another instance may be polling the same account · back to {m} by {back}", { ...args, vendor: vendor || t('The vendor'), time: hm(l.refusedAt) });
  return t('Polling at {n} of {m} {unit}/min · back to {m} by {back}', args);
}

/** B-5ab4 step 3A U2 (lane lg-providers, 主开发 r6564 / r6571): THE EARLIER-MESSAGES WALK on the account card — PURE words over the
 *  account row's `walkKind`, `walkWhy`, `walkBounded`, `walk` (the engine's walkView) and `walkLogBytes`. → `{lines: [{text, warn}],
 *  verb: 'start'|'stop'|null}`; no `walkKind` and no `walkWhy` ⇒ nothing (a walk of its own still to come); `walkWhy` ⇒ its one
 *  line, no control; the hub keeping history bounded ⇒ its one line, the control NOT drawn (r6571 (2)). The words: on = «fetching
 *  earlier messages»; done = «all earlier messages are here (as far as the vendor serves them)», or, when a failure or a refusal
 *  ended some conversations, «finished — some conversations ended early» (a warning; r7111 (5)); a vendor's limit by its own words;
 *  never a percentage (r6571). `stamp(ms)` words an instant as a day; `size(bytes)` words a size. */
/** A held walk's why, in the person's words (literal keys: the dictionaries and the extractor read each). */
function walkWaitText(code, { t = defaultT, facts = null, size = (b) => `${Math.round(b / 1048576)} MB` } = {}) {
  switch (code) {
    case 'budget': case 'share': return t("waiting for the vendor's budget");
    case 'live': return t('the live sync first');
    case 'backoff': return t('the vendor asked to slow down');
    case 'vault-locked': return t('the vault is locked — For you names what waits on it; Unlock… there');   // the vault-words law: told, and where to unlock
    case 'disk':   // the by-itself floor (主开发 r6592): both numbers when it pauses; an unread disk said as unread
      if (facts && facts.unread) return t("the disk's free space could not be read");
      if (facts && Number(facts.free) >= 0 && Number(facts.floor) > 0) return t('the disk is nearly full — {free} free, under the floor of {floor}', { free: size(Number(facts.free)), floor: size(Number(facts.floor)) });
      return t('the disk is nearly full');
    case 'disabled': return t('the account is turned off');
    case 'bounds': return t('keeping is bounded on this hub');
    case 'failed': return t('the vendor did not answer — trying again later');
    // U1's cure (主开发 r7111 (1) (4)): every wait a step or the hold now writes on the record has its words
    case 'vendor-limit': return t('the vendor said its limit — waiting the time it asked');
    case 'sign-in': return t('the sign-in expired — sign in again on this account');
    case 'account-changed': return t('the account changed while a page was fetched — asking again');
    case 'live-sync': return t('waiting for the live sync to read these conversations first');
    case 'not-supported': return t('this account no longer offers its earlier messages');
    // U1's second cure (主开发 r7267) and its readers: the store's pause, an unread log, a page still being saved, a page not saved, an error
    case 'index-held': return t('the channels are paused on this hub');
    case 'log-unread': return t("this conversation's stored messages could not be read — nothing is asked");
    case 'log-not-messages': return t("this conversation's oldest stored line is not a message — nothing is asked");
    case 'record-unknown': return t('its record is of a kind this version does not read — kept as it is');   // the one writer's cure (r7509): a record of another shape, held   // the one writer (r7395): a head that parses but is no message
    case 'page-landing': return t('a page is still being saved');
    case 'not-saved': return t('a page came but could not be saved on this computer — waiting before trying again');
    case 'error': return t('the walk met an error — it looks again in a minute');
    case 'held': return t('the hub holds it for now — it looks again by itself');   // r7863: the engine's hold with no why of its own (`String(a.why || 'held')`)
    default: return '';
  }
}
/** The words of a walk's END the one writer names (src/walk-step.js): its own three in the person's language; any other (a
 *  vendor's refusal, «missing-scope») keeps the words the record carries. */
function walkEndText(limit, { t = defaultT } = {}) {
  const l = limit || {};
  switch (l.code) {
    case 'counters-full': return t('too many conversations waited at once — fetching again starts anew');
    case 'sign-in': return t('the sign-in expired three times in a row — sign in again, then fetch again');
    case 'not-saved': return t('pages could not be saved on this computer, four times in a row — fetch again later');
    default: return String(l.words || l.code || '');
  }
}
/** B-5ab4 unit 3, C4c (lane lg-providers, 主开发 r9356): THE ARCHIVE's WORDS on a MAIL account's card — the all-mail walk (the
 *  engine's coldWalkView: on, phase, why, counts, share, perDay, archived, ownerKnown). The first words say what the press does and
 *  its COST from numbers the hub holds: the share (in the vendor's units — no percentage, r6571) and the RATE (threads a day), never a
 *  total (r9356 (1)); the older mail's list is
 *  ordered by when each thread BEGAN (fork 2); a hold by its cause; threads that could not be read; an end by its name (the
 *  manifest's bound, another mailbox's archive, an earlier link's, the owner's identity unknown). Literal keys only. */
function coldWaitText(code, { t = defaultT, facts = null, size } = {}) {
  if (code === 'archive-not-ready') return t('the archive of older mail is being read');
  if (code === 'archive-busy') return t('the archive of older mail is busy — it is tried again');
  return walkWaitText(code, { t, facts, size });
}
function coldEndText(why, { t = defaultT, max = 0 } = {}) {
  switch (why) {
    case 'owner-unknown': return t("this account's mailbox identity is not known — sign in to it again");
    case 'held': return t("another mailbox's archive is in this account's folder — nothing of it is shown");
    case 'adoptable': return t('an archive of this same mailbox from an earlier link is here — it is not shown yet');
    case 'manifest-full': return t('the archive holds at most {max} landings and is full — nothing was dropped', { max: Number(max).toLocaleString('en-US') });
    case 'archive-full': return t('the archive has no room for more — nothing was dropped');
    case 'account-id': return t("this account's id is too long for the archive — nothing of it can be kept");   // r9469 (b): a refusal that never clears
    case 'not-supported': return t('this account no longer offers its earlier mail');
    default: return t('it could not go on');
  }
}
/** r9356 (5): AN ACCOUNT's REMOVAL KEEPS ITS ARCHIVE of older mail (the kind's rule: nothing of it is deleted by a removal or a Stop) —
 *  the confirm says so WITH ITS SIZE (the engine's coldWalkView.archiveBytes, summed at each landing); '' for an account with none. */
function archiveKeptText(a, { t = defaultT } = {}) {
  const w = a && a.walk;
  const b = w && w.kind === 'all-mail' ? Number(w.archiveBytes) || 0 : 0;
  if (!(b > 0)) return '';
  const size = b >= 1073741824 ? `${(b / 1073741824).toFixed(1)}\u00a0GB` : b >= 1048576 ? `${Math.max(1, Math.round(b / 1048576))}\u00a0MB` : `${Math.max(1, Math.round(b / 1024))}\u00a0KB`;
  // B-5ab4 (主开发 r13975 (A), r13977 K3): WHAT IS TRUE FOR THIS ARCHIVE, from ITS OWN facts — a kind whose row takes back, the archive
  // read and served by the store, its manifest's owner mark known, and no fuller earlier archive of the same mailbox (then THIS one is
  // what a re-add takes back, src/server/channels-auth.js takeBackOf); anything not known keeps the release's words
  const truth = w.archiveTruth && typeof w.archiveTruth === 'object' ? w.archiveTruth : {};
  if (w.takeBack === true && truth.read === true && truth.served === true && truth.markKnown === true && truth.fuller === false) return t('Its archive of older mail ({size}) stays on this server — a removal never deletes it, and if this same mailbox is added back, it is shown again.', { size });
  // r9469 (f): TRUE WORDS TODAY — the archive stays on disk, and no card reaches it again (the adoption of the same mailbox is not built)
  return t('Its archive of older mail ({size}) stays on this server — a removal never deletes it, and nothing shows it again, even if this mailbox is added back.', { size });
}
/** r9469 (the round's must): WHICH MAIL THE WALK FETCHES — the account's own Mailbox setting, said in that setting's own words (the
 *  adapter's option labels: the dictionaries hold them); the walk lists by that same setting, as it stands at each page. */
function coversText(o, { t = defaultT } = {}) {
  const v = o && typeof o === 'object' ? o : {};
  // the adapter's own scopeOf (src/channels/gmail.js; the short round's should, r9523): a custom query on an unset or default scope IS
  // the query scope — so raw record options are told what the walk lists by, as the applied options are
  const q = String(v.query || '').trim();
  const raw = typeof v.scope === 'string' ? v.scope : '';
  const scope = !raw || raw === 'inbox' ? (q && q !== 'label:INBOX' ? 'query' : 'inbox') : raw;
  if (scope === 'all') return t('All mail (not spam or trash)');
  if (scope === 'labels') return `${t('These labels')}: ${String(v.labels || '').trim() || 'INBOX'}`;
  if (scope === 'query') return `${t('A search query')}: ${q || 'label:INBOX'}`;
  return t('Inbox');
}
/** B-5ab4 (主开发 r13975): an archive's size in the removal confirm's own form (GB / MB / KB, a no-break space) */
const archiveSizeText = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(1)}\u00a0GB` : b >= 1048576 ? `${Math.max(1, Math.round(b / 1048576))}\u00a0MB` : `${Math.max(1, Math.round(b / 1024))}\u00a0KB`);
function coldWalkLines(x, { t = defaultT, size, segsMax = 16384 } = {}) {
  const w = x.walk || {};
  const c = w.counts || {};
  const kept = Number(c.landed) || 0, unread = Number(c.unnamed) || 0;
  // r9469 (e): said where the press is — a walk the owner started goes on, also after a restart or an update, until the owner stops it
  const order = { text: t("The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it. It goes on in the background, also after a restart, until you stop it; nothing is deleted."), warn: false };
  // r9469 (the must): what it fetches — the account's own setting, how to fetch more, what a change does
  const what = coversText(x.options, { t });
  const covers = { text: t("It fetches what this account's Mailbox setting covers: {what}. To fetch more, widen that setting in this account's settings; a change applies from the next page, and nothing already kept is removed.", { what }), warn: false };
  // r9523 (the short round's must): AFTER AN END THERE IS NO NEXT PAGE — a widened setting is fetched only by a new press. A done walk
  // says what it fetched (the setting it listed under, kept on the record) and that a new fetch takes more once the setting is widened;
  // an end that still offers the press names what that press would fetch NOW (the setting may have changed since)
  const coversNow = { text: t("A new fetch takes what this account's Mailbox setting covers now: {what}; to fetch more, widen that setting first — what is kept is skipped.", { what }), warn: false };
  const then = w.covered ? coversText(w.covered, { t }) : null;
  const fetched = then !== null && then === what
    ? [{ text: t("It fetched what this account's Mailbox setting covers: {what}. To fetch more, widen that setting, then fetch again — a new fetch skips what is kept.", { what }), warn: false }]
    : [...(then !== null ? [{ text: t("It fetched what this account's Mailbox setting covered then: {what}.", { what: then }), warn: false }] : []), coversNow];
  // r9356 (1): the RATE from numbers the hub holds (the background's share of the account's minute, a thread's units) — no total, and
  // the share in the vendor's own units (the walk card words no percentage, r6571)
  const rate = () => t('about {n} threads a day, at the {units} vendor units a minute this account gives the background', { n: (Number(w.perDay) || 0).toLocaleString('en-US'), units: (Number(w.share && w.share.unitsPerMin) || 0).toLocaleString('en-US') });
  // r9469 (b): words that promise only what happens — a new fetch lists them again only once this one has ended (a press after a Stop
  // goes on from where it stopped)
  // r9523's should: an end with NO press promises no new fetch — the plain count
  const unreadLine = (mode = 'so-far') => {
    if (!(unread > 0)) return [];
    const n = unread.toLocaleString('en-US');
    return [{ text: mode === 'again' ? t('{n} threads could not be read — a new fetch lists them again', { n }) : mode === 'plain' ? t('{n} threads could not be read', { n }) : t('{n} threads could not be read so far', { n }), warn: true }];
  };
  if (w.foreign) return { lines: [{ text: t("This account's earlier-mail record is of a kind this version does not read — it is kept as it is, and nothing is fetched."), warn: true }], verb: null };
  if (w.ownerKnown === false && !w.on) return { lines: [{ text: t("This account's mailbox identity is not known, so its earlier mail cannot be kept — sign in to it again."), warn: true }], verb: null };
  if (x.walkBounded && !w.on) return { lines: [{ text: t('Keeping is bounded on this hub, so earlier mail is not fetched — the next trim would delete it.'), warn: false }], verb: null };
  if (w.on) {
    const head = w.phase === 'hold' ? t('Fetching earlier mail is paused') : t('Fetching earlier mail');
    const why = w.phase === 'hold' && w.why ? coldWaitText(w.why, { t, facts: w.facts || null, size }) : null;
    return { lines: [{ text: `${head} — ${t('{n} threads kept', { n: kept.toLocaleString('en-US') })} · ${rate()}${why ? ` — ${why}` : ''}`, warn: false }, ...unreadLine(), covers, order], verb: 'stop' };
  }
  if (w.phase === 'ended') {
    // nothing a new press could change — and the identity's end only while the identity is still unknown (r9469 (b): known again ⇒ the press is back)
    const stays = ['held', 'adoptable', 'manifest-full', 'archive-full', 'account-id'].includes(w.why) || (w.why === 'owner-unknown' && w.ownerKnown !== true);
    return { lines: [{ text: `${t('Fetching earlier mail ended: {words}', { words: coldEndText(w.why, { t, max: segsMax }) })} — ${t('{n} threads kept', { n: kept.toLocaleString('en-US') })}`, warn: true }, ...unreadLine(stays ? 'plain' : 'again'), ...(stays ? [] : [coversNow])], verb: stays ? null : 'start' };
  }
  if (w.phase === 'done') return { lines: [{ text: `${t('All earlier mail is listed')} — ${t('{n} threads kept', { n: kept.toLocaleString('en-US') })}`, warn: false }, ...unreadLine('again'), ...fetched, order], verb: 'start' };
  // a press after a Stop goes on from where it stopped — under the setting as it stands then (a changed one lists from its own first
  // page): «from the next page» stays true; and it goes on until stopped, also after a restart (the short round's should)
  if (w.phase === 'stopped') return { lines: [{ text: `${t('Fetching earlier mail stopped')} — ${t('{n} threads kept', { n: kept.toLocaleString('en-US') })} · ${t('a new press goes on from where it stopped')}`, warn: false }, ...unreadLine(), covers, order], verb: 'start' };
  // never pressed: WHAT the press does and what it costs (the rate; the hub holds no count of the mailbox's threads), WHICH mail (the
  // account's own setting, r9469), and that it goes on until stopped (r9469 (e))
  // B-5ab4 (主开发 r13975 (iv) (ii)): THE TAKE-BACK's ONE LINE, on this card until a walk of the new link runs, and the one clause for
  // another earlier archive of this mailbox left held (stored, its size, not shown)
  // r13977 K4: THE BUTTON STAYS ON ITS OWN LINE — the panel hangs the verb's button on the FIRST line, so the fetch line leads and the
  // take-back's lines follow it; K5: the clause for a link whose listing of earlier archives was not read in time
  const tb = w.takenBack && typeof w.takenBack === 'object' ? w.takenBack : null;
  const back = tb ? [{ text: t('The archive of older mail this mailbox left at an earlier link ({size}) is shown again.', { size: archiveSizeText(Number(tb.bytes) || 0) }), warn: false },
    ...(Array.isArray(tb.heldOthers) ? tb.heldOthers : []).map((o) => ({ text: t('Another archive of this mailbox from an earlier link ({size}) stays stored and is not shown.', { size: archiveSizeText(Number(o && o.bytes) || 0) }), warn: false }))] : [];
  const notRead = w.takeBackUnread === true ? [{ text: t('An earlier archive of this mailbox may stand on this server; it was not read now.'), warn: false }] : [];
  return { lines: [{ text: `${t("Fetch all earlier mail: every earlier thread's title, people and date is read in the background, so new mail always comes first")} — ${rate()}`, warn: false }, ...back, ...notRead, covers, order], verb: 'start' };
}
function walkLines(a, { t = defaultT, stamp = (ms) => new Date(ms).toISOString().slice(0, 10), size = (b) => `${Math.round(b / 1048576)} MB` } = {}) {
  const x = a || {};
  if (x.walkKind === 'all-mail') return coldWalkLines(x, { t, size });   // B-5ab4 unit 3, C4c: the mail account's archive words
  if (!x.walkKind) {
    if (x.walkWhy === 'made-here') return { lines: [{ text: t('Nothing earlier exists at a vendor to fetch — these messages are made here.'), warn: false }], verb: null };
    if (x.walkWhy === 'all-mail-later') return { lines: [{ text: t('Fetching all earlier mail is not here yet.'), warn: false }], verb: null };   // 主开发 r6606
    return { lines: [], verb: null };
  }
  // r7958 (2): A WALK THAT IS ON HAS ITS STOP IN EVERY STATE — on a hub since switched to bounded keeping it is drawn (paused, «keeping is
  // bounded on this hub») with its Stop; only a walk that is not on reads the bounded line, with no control (r6571 (2))
  if (x.walkBounded && !(x.walk && x.walk.on)) return { lines: [{ text: t('Keeping is bounded on this hub, so earlier messages are not fetched — the next trim would delete them.'), warn: false }], verb: null };
  const w = x.walk || null;
  const lines = [];
  const failedOf = (w0) => Number(w0.convs && w0.convs.failed) || 0;   // U1's cure (r7111 (5)): the conversations a failure or a refusal ended, counted apart
  const counts = (w0) => (failedOf(w0) > 0
    ? t('{done} of {all} conversations done ({failed} ended early), {n} messages fetched', { done: Number(w0.convs && w0.convs.done) || 0, all: Number(w0.convs && w0.convs.all) || 0, failed: failedOf(w0), n: Number(w0.fetched) || 0 })
    : t('{done} of {all} conversations done, {n} messages fetched', { done: Number(w0.convs && w0.convs.done) || 0, all: Number(w0.convs && w0.convs.all) || 0, n: Number(w0.fetched) || 0 }));
  const oldest = (w0) => (Number(w0.oldestAt) > 0 ? t('oldest day reached {date}', { date: stamp(Number(w0.oldestAt)) }) : '');
  const tail = (w0) => [counts(w0), oldest(w0)].filter(Boolean).join(' · ');
  let verb = 'start';
  if (!w) lines.push({ text: t('Earlier messages are fetched only as you scroll up.'), warn: false });
  else if (w.foreign) return { lines: [{ text: t("This account's earlier-messages record is of a kind this version does not read — it is kept as it is, and nothing is fetched."), warn: true }], verb: null };   // r7509: held in place, no switch
  else if (w.on) {
    // r7958: a hold that came while the account's wait stands is said by ITS cause (turned off, the vault), the wait kept on the record
    const held = w.waitingFacts && w.waitingFacts.held ? String(w.waitingFacts.held) : null;
    const why = held || w.waitingWhy;
    // r7958 (主开发's look): on a card whose own line already says the cause WITH its door (the vault's Unlock, the account's Enable), the
    // walk's line says the cause alone, in the card's own word — never the way said twice, never two words for one state
    const onCard = why === 'disabled' && x.enabled === false ? t('disabled') : why === 'vault-locked' && x.auth && x.auth.state === 'vault-locked' ? t('the vault is locked') : null;
    const ww = onCard || walkWaitText(why, { t, facts: w.waitingFacts || null, size });
    const wait = ww ? ` — ${ww}` : '';
    // the one writer (主开发 r7394 (1)): a hold is its own phase — the card says «paused» and why, never «fetching»
    lines.push({ text: `${w.phase === 'hold' || held ? t('Fetching earlier messages is paused') : t('Fetching earlier messages')} — ${tail(w)}${wait}`, warn: false });
    verb = 'stop';
  } else if (w.limit) lines.push({ text: t('Fetching earlier messages ended: {words}', { words: walkEndText(w.limit, { t }) }), warn: true });
  else if (w.doneAt && failedOf(w) > 0) lines.push({ text: `${t('Fetching earlier messages finished — some conversations ended early')} — ${tail(w)}`, warn: true });   // r7111 (5): never «all here» over a failure
  else if (w.doneAt) lines.push({ text: `${t('All earlier messages are here (as far as the vendor serves them)')} — ${tail(w)}`, warn: false });
  else lines.push({ text: `${t('Fetching earlier messages stopped')} — ${tail(w)}`, warn: false });
  // r7863 (3): never a part stated as the whole — a listing cut or a log not read is «at least»
  if (Number(x.walkLogBytes) > 0) lines.push({ text: x.walkLogPartial ? t('At least {size} of messages kept on this hub for this account', { size: size(Number(x.walkLogBytes)) }) : t('{size} of messages kept on this hub for this account', { size: size(Number(x.walkLogBytes)) }), warn: false });
  return { lines, verb };
}
/** B-7169 (主开发 r17285): WHAT WAS MISSED EARLIER IS BEING FETCHED — one quiet line on the account's card while anything of it is left (the engine's `missed`:
 *  {days, perDay, checking?}), in the words of the older mails' run: a hold a PERSON must lift is its own sentence, one that lifts by itself says nothing. `checking` =
 *  of none of it is it known that anything was missed: then the line says no more than that. '' = nothing left. */
function missedLineText(a, { t = defaultT } = {}) {
  const m = a && a.missed;
  if (!m || !(Number(m.days) > 0)) return '';
  const st = a.auth && a.auth.state, k = Number(m.perDay) || 0, n = Number(m.days);
  if (m.checking) return a.enabled === false || (st && st !== 'connected') ? '' : n > 1 ? t('Checking whether messages were missed earlier — about {n} days (at most {k} requests a day).', { n, k }) : t('Checking whether messages were missed earlier — less than a day (at most {k} requests a day).', { k });
  if (a.enabled === false) return t('Messages missed earlier wait: this account is turned off.');
  if (st === 'vault-locked') return t('Messages missed earlier wait: the vault is locked.');
  if (st && st !== 'connected') return t('Messages missed earlier wait: sign in to this account again to fetch them.');
  return n > 1 ? t('Fetching messages missed earlier — about {n} days (at most {k} requests a day).', { n, k }) : t('Fetching messages missed earlier — less than a day (at most {k} requests a day).', { k });
}
/** r7863 / r7958 (2): THE WINDOW's ⋯ ITEM for one conversation's walk — 'fetch' | 'stop' | null, from the account's row as the panel
 *  keeps it (`{kind, bounded, walk, enabled}`). FIRST the Stop: this conversation's own walk that is on has «Stop» in EVERY state
 *  (the hub's keeping since bounded, the account turned off — the card draws its Stop there too). Inside the account's walk nothing
 *  (the card's Stop says it). Then «Fetch», only where a walk can run: the adapter has one, the hub keeps history, the account is on
 *  and its record is of a shape this version reads; else nothing. */
function walkCoversOf(ws, convId) {
  const w = ws && ws.walk;
  if (!w || !w.on) return null;
  if (w.scope === 'account') return 'account';
  return w.scope && Array.isArray(w.scope.convs) && w.scope.convs.includes(String(convId)) ? 'own' : null;
}
function walkMenuOf(ws, convId) {
  const c = walkCoversOf(ws, convId);
  if (c === 'own') return 'stop';   // r7958 (2): the Stop first, whatever the gates say
  if (c === 'account') return null;
  if (ws && ws.kind === 'all-mail') return null;   // B-5ab4 unit 3: a mail thread has no walk of its own (the account's card has it)
  if (!ws || !ws.kind || ws.bounded || ws.enabled === false || (ws.walk && ws.walk.foreign)) return null;
  return 'fetch';
}
/** r7863 (4): THE PRESS's TOAST says what the card says — a refusal as itself (`errorText`, the panel's words for an answer), else the
 *  card's own first line over the answer's walk (a press on a held walk: «paused» and why, never «fetching»). */
function walkPressToast(r, { t = defaultT, row = {}, stamp, size, errorText = (x) => String((x && x.error) || 'refused') } = {}) {
  if (!r || r.error || r.ok === false) return { type: 'error', text: errorText(r) };
  if (!r.walk) return null;
  const wl = walkLines({ ...row, walk: r.walk }, { t, ...(stamp ? { stamp } : {}), ...(size ? { size } : {}) });
  const first = wl.lines[0];
  return first ? { type: first.warn ? 'warn' : 'info', text: first.text } : null;
}

/** U3c unit C (主开发 r11120 C1–C3): THE OLDER MAILS' RUN, said on the account's OWN page — the row's `oldMail` (the engine builds it
 *  off the loop; nothing while the run is dark) → its ONE quiet line, or ''. Never a card, a push, a toast or an item.
 *  C1 — a hold a PERSON must lift, its own sentence (a hold that lifts by itself says nothing); the account's refusal carries the
 *  vendor's own words (another party's text: cleaned and bounded by the engine, set as text by the page). C2 — the end lines (the page
 *  shows them until the person has seen the page once). C3 — the working line: owed conversations at the run's pace (three a minute: the
 *  hub's six less the three calls an ask reserves), minutes under an hour, no figure where they could not be counted; once a hundred
 *  mails are kept, what one takes on the disk (r15488). A WAIT (r15475): the storage limit a person set, the hub's own (its disk, its
 *  storage), and the account's turn (r15490). */
function oldMailLineText(v, { t = defaultT, vendor = '' } = {}) {   // `vendor` = the account's vendor as the page names it (§83: no vendor id spelled here)
  if (!v || typeof v !== 'object') return '';
  if (v.line === 'hold') {
    if (v.why === 'account-refused') return t("{vendor} refuses this account's older mail texts: “{words}”.", { words: String(v.words || ''), vendor });
    if (v.why === 'signin-dead') return t('Older mails wait: sign in to this account again to fetch their full text.');
    if (v.why === 'scope-narrowed') return t("Older mails wait: this account's access no longer covers reading mail.");
    if (v.why === 'state-unreadable') return t('Older mails are paused: their progress could not be read.');
    return '';
  }
  if (v.line === 'wait') {   // 主开发 r15475: a wait the person need do nothing about — said, never counted as the account needing them (oldMailNeedsYou)
    if (v.why === 'limit-set') return t('Older mails wait while a storage limit is set; remove it to keep their full text.');   // 主开发 r11656 (1): the run waits while a limit is SET (unit B's verdict): the words follow it
    if (v.why === 'disk-low') return t("Older mails wait: this server's disk is nearly full. They go on by themselves once there is room; it is checked every hour.");
    if (v.why === 'disk-unread') return t("Older mails wait: the free space of this server's disk could not be read. It is tried again every hour.");
    if (v.why === 'store-error') return t('Older mails wait: this server could not read or write its storage. It is tried again every hour.');
    if (v.why === 'turn') return t("Older mails wait their turn: another account's are being fetched first.");   // r15490: one account at a time
    return '';
  }
  if (v.line === 'end') {
    const kept = Number(v.kept) || 0, refused = Number(v.refused) || 0;
    // 主开发 r11656 (3): an end that is NOT the run's own completion says so first — why in a person's words, then the counts as they stood
    const stop = v.stopped === 'rate' ? t("Fetching the full text of older mails stopped before it finished: {vendor} kept limiting how often this account may be read.", { vendor }) : v.stopped === 'unanswered' ? t("Fetching the full text of older mails stopped before it finished: this account kept not answering.") : v.stopped === 'refresh' ? t("Fetching the full text of older mails stopped before it finished: this account's sign-in could not be renewed.") : v.stopped === 'pace' ? t("Fetching the full text of older mails stopped before it finished: this account's own pace kept turning its reads away.") : '';
    const a = kept === 1 ? t('The full text of 1 older mail was fetched.') : t('The full text of {n} older mails was fetched.', { n: kept.toLocaleString('en-US') });
    if (!refused) return stop ? `${stop} ${a}` : a;
    const b = refused === 1 ? t('{vendor} refused 1 older mail; it keeps the text it had.', { vendor }) : t('{vendor} refused {n} older mails; they keep the text they had.', { n: refused.toLocaleString('en-US'), vendor });
    return stop ? `${stop} ${a} ${b}` : `${a} ${b}`;
  }
  if (v.line === 'working') {
    const f = v.figure, k = Number.isSafeInteger(v.perMin) && v.perMin >= 1 ? v.perMin : '?';
    // 主开发 r15488: what one kept text takes, a second sentence once the run has kept a hundred (keptMeanKb: a reading, never an estimate)
    const mean = Number.isSafeInteger(v.meanKb) && v.meanKb >= 1 ? ` ${t('Those kept so far take about {size} each.', { size: v.meanKb < 1024 ? `${v.meanKb} KB` : `${(v.meanKb / 1024).toFixed(1)} MB` })}` : '';
    if (f && Number.isSafeInteger(f.hours)) return (f.hours === 1 ? t('Fetching the full text of older mails — about 1 hour (at most {k} conversations a minute).', { k }) : t('Fetching the full text of older mails — about {n} hours (at most {k} conversations a minute).', { n: f.hours, k })) + mean;
    if (f && Number.isSafeInteger(f.minutes)) return (f.minutes === 1 ? t('Fetching the full text of older mails — about 1 minute (at most {k} conversations a minute).', { k }) : t('Fetching the full text of older mails — about {n} minutes (at most {k} conversations a minute).', { n: f.minutes, k })) + mean;
    return t('Fetching the full text of older mails — how long it takes could not be counted (at most {k} conversations a minute).', { k }) + mean;
  }
  return '';
}
/** 主开发 r11839 M2: THE END LINE IS MARKED SEEN ONLY WHERE IT WAS DRAWN VISIBLE (PURE; the panel holds the memory). `v` = the row's oldMail;
 *  `open` = the account's section is drawn OPEN (a folded section's notes are hidden by the page); `shownHere` = this tab drew it visible
 *  already; `seen` = the account's seen mark (user state), `seenRead` = that mark was read (a held list writes nothing whole over the
 *  hub's). → {draw, mark}: `draw` = the line goes on the page (into a folded section too: hidden there, and still owed); `mark` = THIS
 *  draw writes the seen mark — only a draw into an open section (the first after the person unfolds it, or the unfold press itself). A
 *  line that is not an end is never marked (a hold, the working line: drawn while they stand). */
/** 主开发 r11970 (A): THE LINE IS DRAWN WHERE THE PERSON CAN SEE IT ONLY WHEN EVERY FOLD ABOVE IT IS OPEN — the account's section AND the
 *  whole «Accounts» part (a folded part hides every section in it): the `open` handed to oldMailSeenStep. */
function oldMailLineOpen({ sectionFolded = false, partFolded = false } = {}) { return sectionFolded !== true && partFolded !== true; }
function oldMailSeenStep(v, { open = true, shownHere = false, seen = null, seenRead = false } = {}) {
  if (!v || typeof v !== 'object' || v.line !== 'end') return { draw: true, mark: false };
  if (shownHere) return { draw: true, mark: false };   // drawn visible in this tab already: it stands here (the tab's life)
  if (seenRead && seen === v.sig) return { draw: false, mark: false };   // seen before (this tab or another): gone
  if (!open) return { draw: true, mark: false };   // a folded section: hidden — never seen, nothing written
  return { draw: true, mark: seenRead === true };
}

/** THE VENDOR BUDGET SENTENCE (§6.2) — `{unit, limit, exhausted, waiting,
 *  resetInSeconds}` from the account row; empty while the budget holds. */
function budgetText(budget, { t = defaultT } = {}) {
  const b = budget || {};
  if (!b.exhausted) return '';
  const unit = b.unit === 'quota-unit' ? t('quota units') : t('requests');
  const args = { n: b.limit, unit, k: Number(b.waiting) || 0, s: Math.max(0, Math.round(Number(b.resetInSeconds) || 0)) };
  // WHO SPENT IT (2026-09-26, lane R2 verify): an agent's refreshes count
  // against the same minute — the card names them when they took a part
  const byAgents = Math.round(Number(b.spentBy && b.spentBy.agent) || 0);
  // lane R5: a PACED account names its per-second figure beside the minute's (drain rule 18)
  const r = Number(b.perSec) > 0 ? Math.round(Number(b.perSec) * 100) / 100 : 0;
  // verify r3 (T2 ②): the per-second bucket admits `burst` at once — a sliding minute holds up to {n} + {b}, and the
  // words say so when the bucket is wider than one request (the minute's figure alone read as the ceiling it is not)
  const bu = Number(b.burst) > 1 ? Math.round(Number(b.burst) * 100) / 100 : 0;
  if (r && bu) {
    if (byAgents > 0) return t('Vendor budget reached — {n} {unit}/min (at most {r}/s, {b} at once) for this account, {a} of them by agent refreshes; {k} conversations waiting, next refresh in {s} s', { ...args, r, b: bu, a: byAgents });
    return t('Vendor budget reached — {n} {unit}/min (at most {r}/s, {b} at once) for this account; {k} conversations waiting, next refresh in {s} s', { ...args, r, b: bu });
  }
  if (r) {
    if (byAgents > 0) return t('Vendor budget reached — {n} {unit}/min (at most {r}/s) for this account, {a} of them by agent refreshes; {k} conversations waiting, next refresh in {s} s', { ...args, r, a: byAgents });
    return t('Vendor budget reached — {n} {unit}/min (at most {r}/s) for this account; {k} conversations waiting, next refresh in {s} s', { ...args, r });
  }
  if (byAgents > 0) return t('Vendor budget reached — {n} {unit}/min for this account, {a} of them by agent refreshes; {k} conversations waiting, next refresh in {s} s', { ...args, a: byAgents });
  return t('Vendor budget reached — {n} {unit}/min for this account; {k} conversations waiting, next refresh in {s} s', args);
}

/** The account's PASS STATE as the card says it (2026-09-26, lane R2
 *  verify): `lastOkAt` = the last GOOD pass (a failed pass stamps `lastPass`
 *  too, and the card printed it as "last sync" while nothing was fetched),
 *  and — from the FIRST failure, not the third — `note` naming the code and
 *  when the next attempt runs (`backoffUntil`, the engine's in-memory
 *  back-off). `{lastOkAt, note}`; `note` is '' while the last pass was good. */
function passStateText(account, { t = defaultT, now = Date.now() } = {}) {
  const a = account || {};
  const lp = a.lastPass || null;
  const lastOkAt = Number(a.lastOkAt) > 0 ? Number(a.lastOkAt) : null;
  if (!lp || lp.ok !== false) return { lastOkAt, note: '' };
  const code = errorCodeText(lp.code || 'failed', { t });
  const until = Number(a.backoffUntil) || 0;
  const s = until > now ? Math.max(1, Math.ceil((until - now) / 1000)) : 0;
  // lane R5: a vendor RATE refusal is a short wait said by the VENDOR's name
  // (a declared label — `vendor` on the account view — worded by the device's
  // t(); "the vendor" when none is declared): "Google is limiting the rate ·
  // resuming in 12 s", never "paused" and never a failure count
  if (lp.code === 'rate-limited') {
    const vendor = a.vendor ? t(String(a.vendor)) : t('The vendor');
    return { lastOkAt, rate: true, note: s ? t('{vendor} is limiting the rate · resuming in {s} s', { vendor, s }) : t('{vendor} is limiting the rate · resuming at the next pass', { vendor }) };
  }
  return { lastOkAt, note: s ? t('{code} — retrying in {s} s', { code, s }) : t('{code} — retrying at the next pass', { code }) };
}

/** THE FIRST READ (lane R5): while an account's conversations are read for
 *  the first time (`scheduler.firstIngest` = {done, total, etaSec}) the card
 *  says how far it is and, at the account's pace, about how long the rest
 *  takes — the answer to "why is it slow" is a number, not a stall. '' once
 *  every conversation was read once. */
function firstReadText(scheduler, { t = defaultT } = {}) {
  const f = scheduler && scheduler.firstIngest;
  if (!f || !(Number(f.total) > 0) || Number(f.done) >= Number(f.total)) return '';
  const head = t('reading for the first time · {n}/{m} conversations', { n: Number(f.done) || 0, m: Number(f.total) });
  const eta = Number(f.etaSec);
  if (!(eta > 0)) return head;
  // verify r3: past 90 minutes the wait is said in hours and minutes ("about 5 h 49 min left", "about 2 h left") —
  // "about 349 min left" was said but nobody reads a wait that way
  const min = Math.ceil(eta / 60);
  let tail;
  if (eta < 60) tail = t('under a minute left');
  else if (min < 90) tail = t('about {min} min left', { min });
  else { const h = Math.floor(min / 60), m = min % 60; tail = m ? t('about {h} h {min} min left', { h, min: m }) : t('about {h} h left', { h }); }
  return `${head} · ${tail}`;
}

/** The sentence for a `freshnessClaim`. ONE producer per string, and the
 *  `t()` literals live here so the extractor finds them — but it is called
 *  from the CLIENT, which is the only place that knows the language. A claim
 *  whose `state` we do not recognise says so; it never guesses a number. */
function freshnessText(claim, { t = defaultT, short = false } = {}) {
  const f = claim || {};
  const age = () => humanAge(f.seconds);
  switch (f.state) {
    // `off` is one state with two lanes' words: a scan lane that is not
    // reading and a poll/push row nothing polls (untracked, or its adapter
    // disabled) are the same claim — no evidence is being gathered — so the
    // kind picks the verb and the state picks the sentence.
    case 'off': return f.kind === 'scanned' ? t('not scanning') : t('not polling');
    // `short`: the row PILL's words. The pill is drawn WHOLE (it never shrinks
    // or ellipsizes — the title yields), so its width budget lives HERE: every
    // pill word ≤ 82 px at 9/600 in the runner's face (DejaVu Sans), which
    // leaves the title design §4's 60 px in the 188 px panel's 148 px line.
    // "refresh paused" is 89 px in DejaVu Sans (79 in this box's Noto Sans):
    // the .185 mirror drew "refresh pau…" (2.369.186). Measured per face ×
    // language by test-channels-e2e ⑯; the sentence stays whole in the pill's
    // tooltip and everywhere else.
    case 'never': return short ? t('no scan yet') : t('not scanned yet');
    case 'aged': return short ? t('{age} ago', { age: age() }) : t('scanned {age} ago', { age: age() });
    case 'live': return t('live');
    case 'reconciling': return t('reconciling');
    case 'paused': return short ? t('paused') : t('refresh paused');
    case 'unknown': return t('polling');
    case 'bound': return t('within {age}', { age: age() });
    // B-f37d C4a (主开发 r8567): a thread read from the account's older mail — no lane carries it until it is opened (never «unknown»)
    case 'older': return short ? t('older mail') : t('older mail — checked for new mail once it is opened');
    default: return t('unknown');
  }
}

/**
 * THE CODE VOCABULARY, IN WORDS (a3 i18n, 2026-09-18). The digest carries
 * CODES — `auth.why`, `lane.why`, `lastPass.code`, a wake's delivery `lane`,
 * a scan `source`, a held wake's `refused` — and the panel used to print them
 * raw (`needs re-authorization (token-expired)`, `SCAN · NO-STORE-ON-PLATFORM`).
 * Each composer below is the ONE place a code becomes a sentence, called by
 * the client with its own `t` (the freshnessText rule); a code the table does
 * not know is shown verbatim rather than hidden — a new code is a new row.
 */
function authWhyText(why, { t = defaultT } = {}) {
  switch (String(why || '')) {
    case 'token-expired': return t('the login expired');
    case 'refresh-token-expired': return t('the refresh token expired');
    case 'refresh-refused': return t('the vendor refused to refresh the login');
    case 'client-changed': return t('the OAuth client under its name was replaced after this sign-in');   // B-166e cure: the stamp's own cause (signinCauseText's words)
    case 'no-refresh-token': return t('no refresh token was granted');
    case 'last-pass-refused': return t('the last pass was refused as expired');
    case 'needs-reauth': return t('the vendor asks for a new consent');
    case 'never-authenticated': return t('never connected');
    case 'no-credentials': return t('no application credential');
    case '': return '';
    default: return String(why);
  }
}
/** `lane.why` (laneState / scanState) — why THIS lane is the one carrying the row. */
function laneWhyText(why, { t = defaultT } = {}) {
  switch (String(why || '')) {
    case 'scan': return t('scan');
    case 'poll': return t('poll');
    case 'demoted': return t('push demoted — polling');
    case 'push-dead': return t('push silent — polling');
    case 'exclusive': return t('push, exclusive');
    case 'kick-shared': return t('push nudges the cursor (shared)');
    case 'kick-unknown': return t('push nudges the cursor');
    case 'feed': return t('new-message search');
    case 'store': return t('local store');
    case 'user-chose-ui': return t('the client UI (chosen)');
    case 'no-store-on-platform': return t('no local store on this platform');
    case 'store-encrypted': return t('the local store is encrypted');
    case 'client-not-installed': return t('the client is not installed');
    case 'host-facts-stale': return t('host facts are stale');
    case 'tcc-denied': return t('access to the store was denied');
    case 'no-source': return t('no source');
    case '': return '';
    default: return String(why);
  }
}
/** A CHANNEL_ERROR_CODES entry (the registry's closed set) in words. */
function errorCodeText(code, { t = defaultT } = {}) {
  switch (String(code || '')) {
    case 'auth-expired': return t('login expired');
    case 'vault-locked': return t('vault locked');   // lane vault-e2e-password-fix-r2: never "login expired"
    case 'rate-limited': return t('rate limited');
    case 'not-found': return t('not found');
    case 'forbidden': return t('forbidden');
    case 'transport': return t('transport failure');
    case 'vendor-error': return t('vendor error');
    case 'disk-full': return t('this computer\'s disk is full');   // the chain's follow (主开发 r6836 (3)): never «vendor error»
    case 'too-large': return t('too large');
    case 'send-not-available': return t('sending not available');
    case 'not-supported': return t('not supported');
    case 'lost-at-boot': return t('lost at restart');
    case 'failed': return t('failed');
    case '': return '';
    default: return String(code);
  }
}
/** A delivery LANE (the conversation delivery ladder's answer) in words. */
function deliveryLaneText(lane, { t = defaultT } = {}) {
  switch (String(lane || '')) {
    case 'message': return t('a message into the session');
    case 'channel': return t('the channel socket');
    case 'rpc-queue': return t('the queue of the running turn');
    case 'user-inbox': return t('the For you tray'); // the lane CODE keeps its name; the words name the button the user sees (S3 verify F6)
    case 'remote-message': return t('a message on the owning machine');
    case 'stash': return t('the next-turn stash');
    case 'none': return t('nowhere');
    case '': return '';
    default: return String(lane);
  }
}
/** A scan SOURCE (`store` | `ui`) in words. */
function scanSourceText(source, { t = defaultT } = {}) {
  switch (String(source || '')) {
    case 'store': return t('the local store');
    case 'ui': return t('the client UI');
    case '': return '';
    default: return String(source);
  }
}
/** Why a wake was HELD (the engine's `refused` code beside its sentence). */
function wakeRefusalText(refused, { t = defaultT } = {}) {
  switch (String(refused || '')) {
    case 'no-live-session': return t('no live session in the group — kept for its next turn');
    case 'pacing': return t('the daily wake cap is reached — kept for later');
    case 'unwired': return t('no delivery ladder is wired');
    case 'error': return t('the delivery ladder threw');
    case 'spend': return t('the spend budget refused it');
    case 'payer-unknown': return t('VibeSpace could not tell which account it would be billed to');   // B-b189: src/spend-words.js wakeRefusedCode
    case 'spend-next': return t('another turn nobody typed was out on the same account, and such turns go one at a time');   // B-54e3 c3a
    case 'row-unwritten': return t('its wake could not be recorded (the store write failed) — kept for its next turn');   // verify r4
    case 'stash-failed': return t('it could not be stored for the next turn (the disk write failed) — the receipt stays on this card');   // verify r4
    // verify r5: the ladder's other closed codes were shown RAW ("wrapper-no-steer") on the card and the chip
    case 'wrapper-no-steer': return t("this session's agent predates notification steering — delivering mid-turn would open a billed turn; kept for its next turn (restart the session to receive them mid-turn)");
    case 'no-wake': return t('no turn was running to join — delivering now would open a billed turn; kept for its next turn');
    case 'access-removed': return t('the notification was removed while it was on its way');
    case 'member-gone': return t('the member left the group while it was on its way — kept for the next one');
    case 'still-reading': return t('a Task Group it may be in is still being read — kept, and judged again once that is read');   // row B-96a4
    case 'stopped-meanwhile': return t('its conversation has stopped — kept for a day at most, and judged again once it is back');   // …its hits were kept for that read, and it stopped
    case 'receipt-still-reading': return t('a Task Group it may be in is still being read — it is not woken for this later: the receipt goes with its next message once that is read');   // …a decider's «wake it now»
    case 'refused': return t('refused');
    case '': return '';
    default: return String(refused);
  }
}

// ── THE CHANGE FEED (lane lark-search-poll, B-5aab, 2026-09-28 — design §27) ───────────────
/** Feed modes / defaults as the resolver reads them (the arithmetic is src/channel-feed.js's; this module imports
 *  nothing, so the two numbers it needs are restated and pinned equal by test-channel-caps). */
const FEED_MODES = Object.freeze(['measuring', 'carrying', 'demoted']);
const FEED_DEFAULTS = Object.freeze({ everySec: 30, overlapSec: 60 });
/** The adapter's declared change feed (`caps.changeFeed`), or null. */
const changeFeedRow = (c) => (c && c.changeFeed && typeof c.changeFeed === 'object' ? c.changeFeed : null);
/** lane channel-feed-authority: the feed's AUTHORITY — `authoritative` (the vendor's own change log: Gmail's history.list;
 *  carrying from its first good answer, it replaces every per-row timer) | `measured` (Lark's search: coverage measured,
 *  never promised — carrying only once measured complete, and then only relaxes the rows). Undeclared = measured. */
const FEED_AUTHORITIES = Object.freeze(['authoritative', 'measured']);
const feedAuthoritative = (c) => { const d = changeFeedRow(c); return !!d && d.authority === 'authoritative'; };
/** The last instant the account's SCOPES changed or a consent landed (inc-muk9jj0j-rel3) — never `auth.updatedAt`,
 *  which every hourly refresh moves. ONE spelling: the engine's `credentialChangedAt` delegates here. */
function credentialChangedAt(rec) {
  return Math.max(Number(rec && rec.auth && rec.auth.scopesAt) || 0, Number(rec && rec.lastAuthAt) || 0);
}
/** The feed's claim (seconds): one tick plus the overlap — the time a message may take to be found. */
function feedBoundSec(o = {}) {
  const every = num(o && o.everySec) !== null ? Number(o.everySec) : FEED_DEFAULTS.everySec;
  const ov = num(o && o.overlapSec) !== null ? Math.max(30, Number(o.overlapSec)) : FEED_DEFAULTS.overlapSec;
  return every + ov;
}
/** The feed carries only while its last good page is younger than this (src/channel-feed.js `freshMs`). */
function feedFreshMs(o = {}) {
  const every = num(o && o.everySec) !== null ? Number(o.everySec) : FEED_DEFAULTS.everySec;
  const ov = num(o && o.overlapSec) !== null ? Math.max(30, Number(o.overlapSec)) : FEED_DEFAULTS.overlapSec;
  return Math.max(180e3, (3 * every + ov) * 1000);
}
/** Missed answers IN A ROW before the feed's wait is said as "not answering" while its last page is still fresh — the
 *  engine's FAILURES_BEFORE_LOUD (channels-engine.js), spelled here because this module imports nothing (verify r1). */
const FEED_LOUD_STRIKES = 3;
/** A shape park's offending field lists (lane lark-p2p), bounded: ≤ 3 lists × ≤ 6 names in the field alphabet. */
function shapeFields(v) {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 16).map((l) => (Array.isArray(l) ? l.slice(0, 6).filter((x) => typeof x === 'string' && /^[A-Za-z0-9_.]{1,64}$/.test(x)) : [])).filter((l) => l.length).slice(0, 3);
}
/** HH:MM of an instant on this device's clock face (a PURE default; the panel passes its locale's). */
function hhmm(ms) {
  const d = new Date(Number(ms));
  if (!Number.isFinite(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
/**
 * IS THE FEED ON, AND IS IT CARRYING THIS ACCOUNT — the ONE answer (§2.8). Positive evidence only:
 *   off        not declared / the account disabled / the owner's option `off` / the HELD sign-in lacks the scope
 *              (the gate is the held scope, never a probing call — zero search requests)
 *   refused    the vendor refused the SEARCH (its scope, an ignored time window, a shape) — lifted by a credential
 *              change (a Re-authorize) or its own `retryAt`
 *   backoff    the vendor is limiting the search (a 429 on ITS tier; why 'rate-limited') or the search is not answering
 *              (a 5xx / a timeout — verify r1; why 'failed') — the per-conversation polling carries on either way
 *   never      on, never ran · behind  its last good page is older than the fresh bound
 *   measuring | carrying | demoted     the measurement's mode (only `carrying` relaxes anything)
 * → { on, carrying, fresh, state, why, mode, scope, … }
 */
function feedState(caps, rec, now, { everySec = FEED_DEFAULTS.everySec, overlapSec = FEED_DEFAULTS.overlapSec } = {}) {
  const d = changeFeedRow(caps);
  const base = { on: false, carrying: false, fresh: false, state: 'off', why: null, mode: null, scope: d ? d.scope || null : null };
  if (!d) return { ...base, why: 'not-declared' };
  const r = rec && typeof rec === 'object' ? rec : {};
  if (r.enabled === false) return { ...base, why: 'adapter-disabled' };
  if (d.option && r.options && r.options[d.option] === 'off') return { ...base, why: 'option-off' };
  const held = Array.isArray(r.auth && r.auth.scopes) ? r.auth.scopes.map(String) : [];
  if (d.scope && !held.includes(d.scope)) {
    const refusedBy = Array.isArray(r.auth && r.auth.refusedScopes) ? r.auth.refusedScopes.map(String) : [];
    return { ...base, why: 'scope-not-granted', consentRefused: refusedBy.includes(d.scope) };
  }
  const f = r.feed && typeof r.feed === 'object' ? r.feed : {};
  // an AUTHORITATIVE feed is not measured: its mode is `carrying` by declaration — still positive evidence only (a fresh
  // good answer below; never run / behind / backing off / refused carries nothing)
  const mode = d.authority === 'authoritative' ? 'carrying' : FEED_MODES.includes(f.mode) ? f.mode : 'measuring';
  const ref = f.refused && typeof f.refused === 'object' ? f.refused : null;
  if (ref) {
    const lifted = credentialChangedAt(r) > (Number(ref.at) || 0) || (Number(ref.retryAt) > 0 && Number(now) >= Number(ref.retryAt));
    if (!lifted) return { ...base, state: 'refused', why: String(ref.code || 'refused'), mode, requiredScopes: Array.isArray(ref.requiredScopes) ? ref.requiredScopes.slice(0, 8) : [], retryAt: num(ref.retryAt), at: num(ref.at), fields: shapeFields(ref.fields) };
  }
  const on = { ...base, on: true, mode };
  // verify r1: the back-off says WHICH wait it is — the vendor limiting the search (a 429) or the search not answering (a
  // 5xx / a timeout / a refused shape: the feed's own failure ladder), never "limiting" for a search that is down.
  // lane lark-p2p verify r1: a LONE missed answer (fewer than FEED_LOUD_STRIKES in a row) while the last good page is
  // still fresh is not "not answering" — the feed delivered a window inside its bound (a 504 / 200 alternation read "is
  // not answering" on 235 of 240 ticks while a window completed every 30 s); the card keeps the mode's line. A 429, or a
  // row of three, or a stale last page, is said as the wait it is.
  const freshOk = Number(f.lastOkAt) > 0 && Number(now) - Number(f.lastOkAt) <= feedFreshMs({ everySec, overlapSec });
  const lone = f.backoffWhy === 'failed' && (Number(f.strikes) || 0) < FEED_LOUD_STRIKES && freshOk;
  // lane gmail-feed-gap (B-5134): an AUTHORITATIVE feed holding its cursor (`feed.carrying` — a PERSISTED fact with its
  // `since`, stamped by a good page, cleared only by a refusal) CARRIES THROUGH A GAP: a silence (asleep, a restart, an
  // outage) is a catch-up from the cursor and a back-off is a park by name — never a fall to the per-row tiers (which
  // was ONE whole-index pass: 10 000 due rows / 10 101 vendor calls measured). Silence is never evidence of misses.
  const cursorHeld = d.authority === 'authoritative' && !!f.carrying && typeof f.carrying === 'object' && Number(f.carrying.since) > 0 && Number(f.lastOkAt) > 0;
  const gapCarry = cursorHeld ? { carrying: true, since: Number(f.carrying.since), gapSince: Number(f.lastOkAt) } : {};
  if (Number(f.backoffUntil) > Number(now) && !lone) return { ...on, state: 'backoff', why: f.backoffWhy === 'failed' ? 'failed' : 'rate-limited', until: Number(f.backoffUntil), ...gapCarry };
  if (!(Number(f.lastOkAt) > 0)) return { ...on, state: 'never' };
  if (Number(now) - Number(f.lastOkAt) > feedFreshMs({ everySec, overlapSec })) return cursorHeld ? { ...on, state: 'catching-up', ageSeconds: ageS(f.lastOkAt, Number(now)), ...gapCarry } : { ...on, state: 'behind', ageSeconds: ageS(f.lastOkAt, Number(now)) };
  return { ...on, fresh: true, state: mode, carrying: mode === 'carrying' };
}
/**
 * THE CARD'S FEED LINE — `view` = the engine's `adapterView().feed` ({state, why, mode, everySec, relaxedSec,
 * measured: {total, missed, rate}, requiredScopes, until, scope}). '' where nothing needs saying (not declared,
 * disabled, or the scope is missing — the grants line says the one Re-authorize).
 */
function feedText(view, { t = defaultT, vendor = '', now = Date.now(), clock = hhmm } = {}) {
  const v = view && typeof view === 'object' ? view : {};
  const V = vendor || t('The vendor');
  const every = Number(v.everySec) || FEED_DEFAULTS.everySec;
  switch (v.state) {
    case 'off':
      return v.why === 'option-off' ? t('New-message search is off — each chat is checked on its own') : '';
    case 'refused':
      if (v.why === 'forbidden') return t('Search is off: {vendor} refused {scopes} — enable it in the app console, publish a version, then Re-authorize', { vendor: V, scopes: (Array.isArray(v.requiredScopes) && v.requiredScopes.length ? v.requiredScopes : [v.scope || 'search:message']).join(' + ') });
      if (v.why === 'time-range-ignored') return t('Search is off: {vendor} ignored its time window — each chat is checked on its own', { vendor: V });
      // lane lark-p2p (2026-09-30): the search ANSWERS, but this version cannot read its hits — said with WHAT it could
      // not read (the owner's card said nothing while 241 260 hits were dropped as malformed)
      if (v.why === 'shape') {
        const names = [...new Set(shapeFields(v.fields).flat())];
        return names.length
          ? t("{vendor}'s search answers, but its hits have a shape this version does not read (missing or unreadable: {fields}) — the single-chat feed is off until an update; each chat is checked on its own", { vendor: V, fields: names.join(', ') })
          : t("{vendor}'s search answers, but its hits have a shape this version does not read — the single-chat feed is off until an update; each chat is checked on its own", { vendor: V });
      }
      return t('Search is off: {vendor} answered in a shape this version does not read — each chat is checked on its own', { vendor: V });
    case 'backoff': {
      const s = Math.max(1, Math.ceil((Number(v.until) - Number(now)) / 1000));
      // lane gmail-feed-gap: a cursor feed's park is a catch-up waiting by name — no chat is read on its own meanwhile
      if (v.carrying && Number(v.gapSince) > 0) return t('Catching up since {time} — {vendor} asked the change feed to wait; it resumes from where it stopped at {until}', { vendor: V, time: clock(Number(v.gapSince)), until: clock(Number(v.until)) });
      if (v.why === 'failed') {
        // lane lark-p2p: the back-off SAYS its count, its kind and its END — "until 03:28", never a countdown the card
        // freezes at (a card is drawn once per broadcast)
        const n = Math.floor(Number(v.strikes) || 0);
        const time = clock(Number(v.until));
        // verify r1: "in a row" needs a row — a single missed answer (every lone 504, a 30 s wait) reads as "is not
        // answering — until HH:MM", never "1× in a row"
        if (n >= 2 && (!v.strikeWhy || v.strikeWhy === 'transport')) return t("{vendor}'s search did not answer {n}× in a row — each chat is checked on its own until {time}", { vendor: V, n, time });
        // verify r3: a search that ANSWERS, with something that is not a search page (the envelope judge's `envelope` strike
        // kind: a changed API, a proxy page, a captive portal), is never "not answering" — the card says what it is
        if (v.strikeWhy === 'envelope') {
          if (n >= 2) return t("{vendor}'s search answered {n}× in a row with something that is not a search page — each chat is checked on its own until {time}", { vendor: V, n, time });
          return t("{vendor}'s search answered with something that is not a search page — each chat is checked on its own until {time}", { vendor: V, time });
        }
        if (n >= 2) return t("{vendor}'s search failed {n}× in a row — each chat is checked on its own until {time}", { vendor: V, n, time });
        return t("{vendor}'s search is not answering — each chat is checked on its own until {time}", { vendor: V, time });
      }
      return t('{vendor} is limiting the search · resuming in {s} s', { vendor: V, s });
    }
    case 'never': return t('New messages: searching for the first time');
    case 'behind': return t('Search is behind — each chat is checked on its own until it catches up');
    // lane gmail-feed-gap: a cursor feed after a gap — ONE walk from where it stopped, never a read of every chat
    case 'catching-up': return t('Catching up since {time} — the change feed resumes from where it stopped', { time: clock(Number(v.gapSince)) });
    // lane lark-search-miss (owner 2026-10-11 「老有这个提示是咋回事 能根治吗？」): the measurement's state is ONE quiet line
    // that changes only on a FLIP — the demoted line says the flip's own numbers and class (`lastFlip`), never the live rate
    // (a line re-worded every pass is a nag); the live numbers, the named misses and the topic checks are its tooltip
    // (`feedFactsText`)
    case 'measuring': return t('New messages: a search every {s} s + each chat checked (confirming)', { s: every });
    case 'carrying': return t('New messages: a search every {s} s (checked: it misses nothing)', { s: every });
    case 'demoted': {
      const lf = v.lastFlip && typeof v.lastFlip === 'object' && v.lastFlip.to === 'demoted' ? v.lastFlip : null;
      if (!lf) return t('New messages: a search every {s} s + each chat checked (confirming)', { s: every });
      return t('New messages: a search every {s} s + each chat checked (the search missed {pct}%, {cls})', { s: every, pct: pctOf(lf.rate), cls: missClassWord(lf.cls, { t }) });
    }
    default: return '';
  }
}
const pctOf = (r) => (Math.round(Number(r || 0) * 1000) / 10).toString();
/** lane lark-search-miss: a miss class (src/channel-feed.js MISS_CLASSES) in words — `n` = the seconds the search last
 *  looked at it after it was written (a lag row), `type` = its message type (an excluded-type row). */
function missClassWord(cls, { t = defaultT, n = null, type = null } = {}) {
  switch (cls) {
    case 'lag': return Number.isFinite(Number(n)) && n !== null ? t('younger than the index lag ({n} s)', { n: Math.round(Number(n)) }) : t('the index lag');
    case 'thread': return t('a thread reply');
    case 'bot': return t('a bot message');
    case 'excluded-type': return type ? t('a message type the search does not return ({type})', { type: String(type).slice(0, 32) }) : t('a message type the search does not return');
    case 'excluded-chat': return t('a chat type the search excludes');
    case 'gap': return t('older than the window (a gap)');
    default: return t('cause unknown');
  }
}
/**
 * lane lark-search-miss: THE FEED LINE'S FACTS (its tooltip — the line itself says the state once): the live measurement,
 * how each chat is checked, the learned overlap, the classes the search does not return (named, not counted), the last
 * MISS_SHOW_MAX named misses with their class, and the topic checks (`feedThreadsText` — "checked for new threads N
 * times, found M": it left the row). '' when there is nothing to say.
 */
function feedFactsText(view, { t = defaultT, clock = hhmm } = {}) {
  const v = view && typeof view === 'object' ? view : {};
  const lines = [];
  const m = v.measured || {};
  const total = Math.max(0, Math.floor(Number(m.total) || 0)), missed = Math.max(0, Math.floor(Number(m.missed) || 0));
  if (total > 0) lines.push(t('Measured: the search missed {missed} of {total} messages ({pct}%)', { missed, total, pct: pctOf(m.rate) }));
  if (v.state === 'carrying') lines.push(t('Each chat is also checked every {min} min', { min: Math.max(1, Math.round((Number(v.relaxedSec) || 300) / 60)) }));
  else if (v.state === 'measuring' || v.state === 'demoted') lines.push(t('Each chat is checked on its own until {n} full polling cycles pass without a miss', { n: 3 }));
  const ov = Math.round(Number(v.overlapSec) || 0);
  if (v.lagLearned && ov > (Number(v.overlapSettingSec) || 0)) lines.push(t('The search window overlaps by {s} s — learned from {n} messages the search had not indexed yet', { s: ov, n: Math.max(1, Math.floor(Number(v.lagLearned.n) || 0)) }));
  const nc = v.missUncounted && typeof v.missUncounted === 'object' ? Object.entries(v.missUncounted).filter(([, n]) => Number(n) > 0) : [];
  if (nc.length) lines.push(t('Not counted (the search does not return them): {list}', { list: nc.map(([k, n]) => `${missClassWord(k, { t })} ×${Math.floor(Number(n))}`).join(', ') }));
  const rows = Array.isArray(v.misses) ? v.misses.slice(-20) : [];
  if (rows.length) {
    lines.push(t('The last messages the search did not find:'));
    for (const x of rows.slice().reverse()) lines.push(`${clock(Number(x && x.at) || 0)} · ${String((x && x.msgType) || '?').slice(0, 32)} — ${missClassWord(x && x.cls, { t, n: x ? x.searchAgeSec : null, type: x ? x.msgType : null })}`);
  }
  const th = feedThreadsText(v, { t });
  if (th) lines.push(th);
  return lines.join('\n');
}
/** Hits the search returned that this version could not read, BELOW the park (lane lark-p2p): said with the fields, so
 *  a feed that drops some of what it finds is never silent. '' when none were dropped. Verify r2: the count is the LAST
 *  HOUR's (`counters.malformedRecent`, the engine's ring), never the cumulative `malformed` — two stray items in one minute
 *  used to stay on the card as "4 search hits could not be read" for ever; a view without the recent count says nothing. */
function feedUnreadableText(view, { t = defaultT } = {}) {
  const c = view && view.counters && typeof view.counters === 'object' ? view.counters : null;
  const n = c ? Math.floor(Number(c.malformedRecent) || 0) : 0;
  if (!n) return '';
  const names = [...new Set(shapeFields(c.malformedFields).flat())];
  return names.length ? t('{n} search hits could not be read in the last hour (missing or unreadable: {fields})', { n, fields: names.join(', ') }) : t('{n} search hits could not be read in the last hour', { n });
}
/**
 * THE THREAD MEASUREMENT, said (lane lark-threads A5, 2026-10-01): whether the search's hits carry a thread id at all
 * (`threadHits`), what the hits the chat reads did not find turned out to be when read one by one (`missingFetched` —
 * thread replies the search indexes; `missingRefused`; `missingOther`), and the recent-roots rechecks (`rechecks`,
 * `recheckWidened`). Unmeasured on the real vendor until the owner's instance runs — this ONE sentence is how it
 * answers. '' before the feed read a page and before any recheck.
 */
function feedThreadsText(view, { t = defaultT } = {}) {
  const c = view && view.counters && typeof view.counters === 'object' ? view.counters : null;
  if (!c) return '';
  const n = (k) => Math.max(0, Math.floor(Number(c[k]) || 0));
  const parts = [];
  if (n('pages') > 0) parts.push(n('threadHits') ? t('{n} search hits named a thread', { n: n('threadHits') }) : t('no search hit has named a thread yet'));
  const byId = n('missingFetched') + n('missingRefused') + n('missingOther');
  if (byId) parts.push(t('{f} of {n} messages the chats did not list were thread replies, read one by one', { f: n('missingFetched'), n: byId }));
  if (n('missingWaiting')) parts.push(t('{n} waiting to be read one by one', { n: n('missingWaiting') }));   // verify r2 ②: a queue the owner can see (≤ 5 a tick)
  if (n('rechecks')) parts.push(t('{n} chat checks for new threads found {w}', { n: n('rechecks'), w: n('recheckWidened') }));
  return parts.length ? t('Threads: {parts}', { parts: parts.join(' · ') }) : '';
}
/** The single-chat catch-up (§2.7), said once it ran: how many single chats the first run found. */
function feedCatchUpText(cu, { t = defaultT } = {}) {
  const c = cu && typeof cu === 'object' ? cu : null;
  if (!c) return '';
  const d = Number(c.days) || 7;
  if (!c.done) return t('Looking for single chats from the last {d} days…', { d });
  const n = Number(c.found) || 0;
  if (!n) return '';
  return c.bounded ? t('Found {n} single chats from the last {d} days — quieter ones appear with their next message', { n, d }) : t('Found {n} single chats from the last {d} days', { n, d });
}
/** B-2f6c: HOW FAR BACK a cursor feed read after a gap (a dead sign-in, a Disconnect, a restart) — its `lastCatchUp`
 *  {at, gapMs, touched, walked} said on the account card for CATCHUP_SAY_FOR_MS after a gap a person asks about («did I
 *  miss mail?», ≥ CATCHUP_SAY_GAP_MS); `walked` = the gap ended in a reseed (the vendor's history was gone): no count, every
 *  conversation is checked; `stamp` words an instant on the device's clock. */
const CATCHUP_SAY_GAP_MS = 30 * 60 * 1000;
const CATCHUP_SAY_FOR_MS = 24 * 3600 * 1000;
/** B-7169: a long stop's messages were searched for topics, and not all of them were looked through: said for as long as the line below */
function feedTopicsText(v, { t = defaultT, stamp = (ms) => new Date(ms).toISOString(), now = Date.now() } = {}) {
  const s = v && v.topics && typeof v.topics === 'object' ? v.topics : null;
  if (!s || !(Number(s.from) > 0) || !(Number(s.to) > Number(s.from)) || !(now - Number(s.at) <= CATCHUP_SAY_FOR_MS)) return '';
  return t('Not every message between {from} and {to} could be looked through for replies in threads. Open a thread to load what it misses', { from: stamp(Number(s.from)), to: stamp(Number(s.to)) });
}
function feedResumeText(v, { t = defaultT, stamp = (ms) => new Date(ms).toISOString(), now = Date.now() } = {}) {
  const c = v && v.lastCatchUp && typeof v.lastCatchUp === 'object' ? v.lastCatchUp : null;
  const at = c ? Number(c.at) : 0, gap = c ? Number(c.gapMs) : 0;
  if (!(at > 0) || !(gap >= CATCHUP_SAY_GAP_MS) || now - at > CATCHUP_SAY_FOR_MS) return '';
  const n = Math.max(0, Math.floor(Number(c.touched) || 0)), time = stamp(at - gap);
  if (c.walked) return t('Catching up from {time} — every conversation is checked once', { time });   // a reseed (an expired history, a lost cursor, an overflow): no count — and the walk may run on
  if (!n) return t('Caught up from {time} — no new messages', { time });
  return n === 1 ? t('Caught up from {time} — 1 conversation had new messages', { time }) : t('Caught up from {time} — {n} conversations had new messages', { time, n });
}
/** What ONE Re-authorize adds (owner ruling 2026-09-28, lane lark-search-poll §5.3): every declared grant whose
 *  scopes the sign-in does not hold, the account WANTS (its option is not off), and the vendor did not refuse — ONE
 *  sentence, one verb; a scope the vendor refused at the consent is named with the console step instead.
 *  `grants` = the engine's `adapterView().grants` ([{what: 'reactions'|'feed', scopes, missing, refused, wanted}]). */
function grantsText(grants, { t = defaultT, vendor = '' } = {}) {
  const list = Array.isArray(grants) ? grants.filter((g) => g && g.wanted !== false && Array.isArray(g.missing) && g.missing.length) : [];
  // lane lark-minutes-scopes: the app's enabled permissions the last consent's page did not reach (a count) — the next Re-authorize
  const more = Array.isArray(grants) ? grants.find((g) => g && g.what === 'more' && Number(g.n) > 0) : null;
  // lane lark-upload-scope-split: a narrowed consent lost the upload scope while another HELD one still carries files
  // (Lark: a legacy token holding the deprecated V2) — said by name with "still works", never a warning
  const kept = Array.isArray(grants) ? grants.find((g) => g && g.what === 'files' && g.wanted !== false && Array.isArray(g.missing) && !g.missing.length && Array.isArray(g.dropped) && g.dropped.length) : null;
  const keptText = kept ? t('{vendor} refused {scopes} — sending files still works', { vendor: vendor || t('The vendor'), scopes: kept.dropped.join(' + ') }) : '';
  if (!list.length && !more) return { text: keptText, warn: false };
  // lane channel-row-notices: ONLY the paged consent's rest — an optional line that says it is optional (the owner's Lark row)
  if (!list.length && !keptText) return reauthWhyText('more-pending', 'paged-consent', { n: more.n, next: more.next, pages: more.pages, chain: more.chain, families: more.families, api: more.api }, { t });
  const refused = [];
  const adds = [];
  let filesOff = null;
  for (const g of list) {
    const r = (Array.isArray(g.refused) ? g.refused : []).filter((x) => g.missing.includes(x));
    // …and none held: sending files is off, said as such (the asked scope enabled brings it back)
    if (r.length && g.what === 'files') filesOff = r;
    else if (r.length) refused.push(...r);
    else adds.push(g.what);
  }
  // lane lark-threads (B1/B5, MEASURED): `people` = reading people's profiles (who left a chat, the nickname, the department)
  if (more) adds.push('more');
  // lane lark-minutes-scopes: `minutes` = reading 妙记 (a minute, its transcript, its recording) — Lark's own name in each language
  // lane channel-row-notices (the owner: one Re-authorize asks ONE page — never «另外 N 项» when more pages are left)
  const moreWords = (m) => { const n = Number(m.n) || 0, next = Number(m.next) || 0; return m.chain || (next && next >= n) ? t('{n} more of the permissions your app has enabled', { n }) : next ? t('the app\'s next group of permissions ({next} of the {n} left)', { next, n }) : t('the app\'s next group of permissions ({n} left in all)', { n }); };
  const words = { reactions: t('reading reactions'), feed: t('new-message search and single chats'), people: t('reading people\'s profiles'), files: t('sending files'), minutes: t('reading Minutes and their recordings'), more: more ? moreWords(more) : '' };
  const parts = [];
  if (refused.length) parts.push(refusedScopeText([...new Set(refused)], { t, vendor }));
  if (filesOff) parts.push(t('Sending files is off: {vendor} refused {scopes} — enable it in the app console and Re-authorize', { vendor: vendor || t('The vendor'), scopes: filesOff.join(' + ') }));
  if (adds.length) parts.push(t('One more re-authorization adds: {what} — sending and receiving work without it', { what: adds.map((w) => words[w] || String(w)).join(' · ') }));
  if (keptText) parts.push(keptText);
  return { text: parts.join(' · '), warn: refused.length > 0 || !!filesOff };
}
// ── lane channel-names-readable (userW inc-muyrhqtj-ys0z): WHETHER PEOPLE'S NAMES CAN BE READ on an account ─────────
// The adapter's people warm-up answers `{unreadable: {why, missing}}` (the sign-in holds no profile permission) or
// `{ok: n}` (n profiles read); the account KEEPS the fact and every surface words it from here — nothing vendor-named.
const NAMES_WHYS = Object.freeze(['scopes']);
/** The kept fact after one answer `r`: `undefined` = unchanged (no write), `null` = cleared (a profile was read), else
 *  `{ok: false, why, missing, at}` — set at the first refusal; the same refusal again changes nothing. */
function namesVerdict(prev, r, at) {
  const p = prev && typeof prev === 'object' && prev.ok === false ? prev : null;
  if (r && r.unreadable && typeof r.unreadable === 'object') {
    const why = NAMES_WHYS.includes(r.unreadable.why) ? r.unreadable.why : 'scopes';
    const missing = (Array.isArray(r.unreadable.missing) ? r.unreadable.missing : []).filter((x) => typeof x === 'string' && x && x.length <= 120).slice(0, 8);
    if (p && p.why === why && (p.missing || []).join('\n') === missing.join('\n')) return undefined;
    return { ok: false, why, missing, at: Number(at) || 0 };
  }
  if (r && Number(r.ok) > 0) return p ? null : undefined;
  return undefined;
}
/** The fact as the account view carries it (null = readable or not known to be unreadable). */
function namesView(fact) {
  if (!fact || typeof fact !== 'object' || fact.ok !== false) return null;
  return { ok: false, why: NAMES_WHYS.includes(fact.why) ? fact.why : 'scopes', missing: (Array.isArray(fact.missing) ? fact.missing : []).slice(0, 8), at: Number(fact.at) || 0 };
}
/** THE CAPABILITY ROW's word: `readable` | `unreadable(<why>)`. */
function namesRow(fact) {
  const v = namesView(fact);
  return v ? `unreadable(${v.why})` : 'readable';
}
/** The account card's note line ('' while readable). */
function namesText(view, { t = defaultT } = {}) {
  return view && view.ok === false ? t('People\'s names and pictures cannot be read on this account — re-authorize to add the contact permission') : '';
}
/** The search's empty state when the account's names cannot be read ('' while readable). */
function namesSearchText(view, { t = defaultT } = {}) {
  return view && view.ok === false ? t('No match — people\'s names cannot be read on this account (re-authorize), so a search by a person\'s other name finds nothing') : '';
}
/** The words of a born conversation that has no title yet (never the raw vendor id — §3.3). */
function untitledText(kind, { t = defaultT } = {}) {
  return kind === 'dm' ? t('Single chat') : t('New conversation');
}

/** Seconds to a short human string. Deliberately tiny and local: this module
 *  imports nothing, and the panel renders whatever it is handed. */
function humanAge(s) {
  const n = Number(s);
  if (!Number.isFinite(n)) return '';
  if (n < 60) return `${Math.round(n)}s`;
  if (n < 3600) return `${Math.round(n / 60)}m`;
  if (n < 86400) return `${Math.round(n / 3600)}h`;
  return `${Math.round(n / 86400)}d`;
}

/** lane lark-consent-chain (the owner 2026-10-23: 「不能一次性打开所有吗？」): the account row's words while ONE press walks a
 *  vendor's consent pages — «Authorizing page 2/3… (in the tab that opened)»; '' for no chain (`chain` = the engine's
 *  adapterView().consentChain {page, total}). */
function consentChainText(chain, { t = defaultT } = {}) {
  const c = chain && typeof chain === 'object' ? chain : null;
  const page = c ? num(c.page) : null, total = c ? num(c.total) : null;
  if (!(page >= 1 && total >= 2 && page <= total)) return '';
  return t('Authorizing page {page}/{total}… (in the tab that opened)', { page, total });
}
/** B-5ab4 part B unit 2 (lane bl-vault; r6592 F1 / A8): THE ACCOUNT CARD's LINE on attachments fetched BY THEMSELVES — said only
 *  while they are HELD: paused under the disk's floor (F1's two numbers when the read gave them), paused with the disk unread (A2),
 *  or waiting on the vendor (its «slow down», its refusal's back-off, the background share of its minute) with the seconds left, or some of
 *  them on this computer's disk (the saved messages could not be read), without.
 *  '' while it runs, while it is off (the size 0), or with no view. `auto` = the engine's autoView(account). */
function autoFetchText(auto, { t = defaultT, vendor = '' } = {}) {
  const a = auto && typeof auto === 'object' ? auto : null;
  if (!a || num(a.mb) === 0) return '';
  const gb = (n) => `${Math.round(n / 107374182.4) / 10} GB`;   // r6592's own form: «4.1 GB free; it pauses below 5 GB»
  const p = a.paused && typeof a.paused === 'object' ? a.paused : null;
  if (p && p.why === 'low') {
    const free = num(p.free), floor = num(p.floor);
    return free !== null && floor > 0 ? t('Automatic attachment download: paused — the disk is low ({free} free; it pauses below {floor})', { free: gb(free), floor: gb(floor) })
      : t('Automatic attachment download: paused — the disk is low');
  }
  if (p && p.why === 'unread') return t('Automatic attachment download: paused — the disk\'s free space could not be read');
  const w = a.waiting && typeof a.waiting === 'object' ? a.waiting : null, n = w ? num(w.sec) : null;
  if (!w || !(n > 0) || w.code === 'pace') return '';   // the pace's idle time (the account's own reads go first): no words — the card says those reads
  if (w.code === 'rate-limited') return t('Automatic attachment download: waiting — {vendor} asked to slow down ({n} s)', { vendor, n });
  if (w.code === 'backoff') return t('Automatic attachment download: waiting — {vendor} refused the last fetch; it tries again ({n} s)', { vendor, n });
  if (w.code === 'saved-messages-unread') return t('Automatic attachment download: some files wait — the saved messages could not be read just now; it tries again by itself');
  return t('Automatic attachment download: waiting — the background share of {vendor}\'s minute is spent ({n} s)', { vendor, n });
}
/** B-5ab4 part B unit 2 (lane bl-vault; r6592's picture): the ACCOUNT CARD's kept line — «Attachments kept: 1,234 files · 3.2 GB» — from
 *  the engine's autoView(account).kept (unit 1's tally, read off the loop); '' before the first count or with nothing kept. */
function autoKeptText(auto, { t = defaultT } = {}) {
  const k = auto && typeof auto === 'object' && auto.kept && typeof auto.kept === 'object' ? auto.kept : null;
  const n = k ? num(k.files) : null, b = k ? num(k.bytes) : null;
  if (!(n > 0) || b === null) return '';
  const size = b >= 1073741824 ? `${(b / 1073741824).toFixed(1)}\u00a0GB` : b >= 1048576 ? `${Math.round(b / 1048576)}\u00a0MB` : `${Math.max(1, Math.round(b / 1024))}\u00a0KB`;   // r8529: a size and its unit stay on one line (a no-break space)
  return n === 1 ? t('Attachments kept: 1 file · {size}', { size }) : t('Attachments kept: {n} files · {size}', { n: n.toLocaleString('en-US'), size });
}
/** B-5ab4 unit 2's form follow (主开发 r8539 (1)): the ACCOUNT CARD's «not read» line — how many conversations the keep pass PASSED BY,
 *  their history unreadable (their files are not fetched by themselves); '' with none. */
function autoUnreadText(auto, { t = defaultT } = {}) {
  const n = auto && typeof auto === 'object' ? num(auto.unread) : null;
  if (!(n > 0)) return '';
  return n === 1 ? t('History not read: 1 conversation — its files are not fetched by themselves') : t('History not read: {n} conversations — their files are not fetched by themselves', { n: n.toLocaleString('en-US') });
}
/** B-3774 (b), lane lg-providers (主开发 r8076 (2)): the files AGENTS fetched through the account's api door — ITS OWN figure beside the
 *  attachments' («Fetched by agents: 3 files · 12 MB»), never read as one with them; '' with none. `auto` = the engine's autoView(account). */
function agentsKeptText(auto, { t = defaultT } = {}) {
  const k = auto && typeof auto === 'object' && auto.agents && typeof auto.agents === 'object' ? auto.agents : null;
  const n = k ? num(k.files) : null, b = k ? num(k.bytes) : null;
  if (!(n > 0) || b === null) return '';
  const size = agentsSizeText(b);
  return n === 1 ? t('Fetched by agents: 1 file · {size}', { size }) : t('Fetched by agents: {n} files · {size}', { n: n.toLocaleString('en-US'), size });
}
// r8529's law on the same card (the pick meets it): a size and its unit stay on one line — a no-break space, as the kept line's
const agentsSizeText = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(1)}\u00a0GB` : b >= 1048576 ? `${Math.round(b / 1048576)}\u00a0MB` : `${Math.max(1, Math.round(b / 1024))}\u00a0KB`);
/** B-3774 (b) (主开发 r8076 (1)): the account removal's sentence COUNTING the files agents fetched through its api door, said BEFORE the
 *  press, whatever its retention — the card's own figure in the same words; '' when there are none. */
function agentsGoText(auto, { t = defaultT } = {}) {
  const k = auto && typeof auto === 'object' && auto.agents && typeof auto.agents === 'object' ? auto.agents : null;
  const n = k ? num(k.files) : null, b = k ? num(k.bytes) : null;
  if (!(n > 0) || b === null) return '';
  const size = agentsSizeText(b);
  return n === 1 ? t('The file agents fetched through its API ({size}) is deleted from this server with it.', { size }) : t('The {n} files agents fetched through its API ({size}) are deleted from this server with it.', { n: n.toLocaleString('en-US'), size });
}
/** THE ACCOUNT REMOVAL's CONFIRM, ASSEMBLED (主开发 r8076 (1), r8348 must 2): the sentence of its retention (purge-on-remove takes the local copy;
 *  else the message logs stay), then — WHATEVER the retention — the count of the files agents fetched through its api door. PURE: the dialog shows
 *  exactly this. `a` = the account's digest row (retention, auto), `provider` = its vendor's name. */
function accountRemoveWords(a, { t = defaultT, provider = '' } = {}) {
  const words = accountRemoveOwnWords(a, { t, provider });
  // B-5ab4 unit 3 (主开发 r9356 (5); its train form): a mail account's archive of older mail is KEPT — said last, with its size, the same join
  const kept = archiveKeptText(a, { t });
  return kept ? t('{first} {then}', { first: words, then: kept }) : words;
}
/** the removal's own words (B-3774 (b): its retention's sentence, then the agents' files) — accountRemoveWords joins the archive's after them */
function accountRemoveOwnWords(a, { t = defaultT, provider = '' } = {}) {
  const purge = !!(a && a.retention === 'purge-on-remove');
  const base = purge ? t('The account record, its conversation list AND its local copy go away: the saved messages, the fetched files and its ended outbox proposals are deleted from this server ({provider}\'s terms ask for it). Nothing is deleted on {provider}.', { provider }) : t('The account record and its conversation list go away (the message logs stay on disk). Nothing is deleted on {provider}.', { provider });
  const ag = agentsGoText(a && a.auto, { t });
  // the two sentences meet THROUGH THE DICTIONARY (主开发 r8780; the row browser-fit's join reads): en a space, zh and ja none after «。»
  return ag ? t('{first} {then}', { first: base, then: ag }) : base;
}
/** B-3774 (b) (主开发 r9198 must 2): a removal's warning that ALSO names the agents' files that stayed — each branch of the dialog's
 *  answer (a local copy left, the fetch times held, a journal owed) says it after its own words. Those words end with no stop, so the
 *  two meet through the dictionary's SENTENCE join («{first}. {second}»: en a stop and a space, zh and ja «。»); PURE */
function withApiLeft(text, r, { t = defaultT } = {}) {
  return r && r.apiLeft ? t('{first}. {second}', { first: text, second: t('The files agents fetched through it could not be removed from disk now either') }) : text;
}
/** B-5ab4 part B unit 2 (lane bl-vault; r6592 A3's picture): a TILE's word for a file found LARGER THAN THE SIZE fetched by itself —
 *  «Larger than 200 MB — fetched when you open it», the size the find was made under (`keptState.over.size`, bytes). '' for no such
 *  find, once the file is kept (a person's open fetched it), or when the platform no longer serves it (unit 1's own word). */
function overSizeText(ks, { t = defaultT } = {}) {
  const k = ks && typeof ks === 'object' ? ks : null;
  const o = k && k.over && typeof k.over === 'object' ? k.over : null;
  if (!o || k.kept || k.gone) return '';
  const b = num(o.size);
  const mb = b > 0 ? Math.round(b / 1048576) : 0, size = mb >= 1024 && mb % 1024 === 0 ? `${mb / 1024} GB` : `${mb} MB`;
  // r7334: a file a fetch by itself gave up on — its tries by itself (failures and low-disk cuts, one total) at their bound: said only
  // there (`stopped`); below it no tile word (it is asked again by itself)
  if ((o.by === 'failures' || o.by === 'disk') && !o.stopped) return '';
  // r7336 / r7437 (7): an open BOUNDED on this account (the road in memory, or no open floor wired) — THE SIZE CHECK FIRST: the tile never
  // promises what the open refuses (the size the find knows: its stated length, or the bytes a cut had received)
  const max = num(o.max), mmb = max > 0 ? Math.round(max / 1048576) : 0, maxWords = mmb >= 1024 && mmb % 1024 === 0 ? `${mmb / 1024} GB` : `${mmb} MB`;
  const known = Math.max(num(o.bytes), o.by === 'disk' ? num(o.received) : 0);
  if (max > 0 && o.by !== 'memory' && known > max) return t('Larger than {size} — more than this connection can fetch', { size: maxWords });
  if (o.by === 'failures' || o.by === 'disk') return o.by === 'failures' ? (num(o.tries) > 0 ? t('Not fetched by itself (it was tried {n} times) — fetched when you open it', { n: num(o.n) + num(o.tries) }) : t('Not fetched by itself (it failed {n} times) — fetched when you open it', { n: num(o.n) || 3 })): t('Not fetched by itself (the disk was low) — fetched when you open it');
  // r7197 MUST 3: a find of the road's MEMORY bound (an adapter that answers the whole body in memory) is never «fetched when you open
  // it» — an open meets the same bound: the tile says what is true
  if (o.by === 'memory') return b > 0 ? t('Larger than {size} — more than this connection can fetch', { size }) : t('Larger than this connection can fetch');
  if (!(b > 0)) return t('Larger than the size fetched by itself — fetched when you open it');
  return t('Larger than {size} — fetched when you open it', { size });
}
/** lane lark-signin-dialog (the owner 2026-10-26: his Re-authorize dialog finished 77 s after the consent LANDED — it waited for
 *  the pass after it): THE END OF A CONSENT as the sign-in dialog reads it off ONE account's `channels-updated` row. The engine
 *  stamps `lastAuthAt` when a consent lands (success or failure), so a stamp other than `base` (the row's when the consent
 *  began) IS the end: `{fail}` = the refusal the row says (`lastAuthError`), else `{token, user}` — whatever `auth.state`
 *  says: the account's health is the card's, decided by the pass that follows; the dialog never waits on it. null = not
 *  ended yet. */
function consentEndOf(row, base = null) {
  const r = row && typeof row === 'object' ? row : null;
  if (!r || !r.lastAuthAt || r.lastAuthAt === base) return null;
  if (r.lastAuthError) return { fail: String(r.lastAuthError) };
  return { token: r.id || null, user: (r.auth && r.auth.user) || null };
}
/** lane lark-consent-chain, ADDENDUM 1 (the owner: 「lark 授权窗口那个什么 11 项权限的提示没用了吧？」): may the sign-in dialog offer
 *  THE NARROWING ROW («Sign in without …» — a vendor that refuses a WHOLE consent naming a scope its app has not enabled:
 *  Lark 20027, said on the vendor's own page only) for the press that drops `scopes`? Only where that refusal CAN happen:
 *  the consent asks the built-in floor because the app's own list could not be read (`scopesFrom: 'floor'`, `why` = what
 *  the read answered), or the list WAS read and the floor still names a scope it lacks (`lacking`) that this press drops.
 *  A consent asking only what the app enabled (`scopesFrom: 'app'`, nothing of it lacking) is never refused that way — no
 *  row. A flow that says neither (another vendor, an older server) keeps the row. → {show, from, why}. */
function narrowRowVerdict(flow, scopes = []) {
  const f = flow && typeof flow === 'object' ? flow : {};
  const list = Array.isArray(scopes) ? scopes : [];
  const from = f.scopesFrom === 'app' || f.scopesFrom === 'floor' ? f.scopesFrom : null;
  if (!list.length) return { show: false, from, why: null };
  if (from === 'floor') return { show: true, from, why: typeof f.scopesWhy === 'string' && f.scopesWhy ? f.scopesWhy.slice(0, 300) : null };
  if (from === 'app') { const lacking = new Set(Array.isArray(f.lacking) ? f.lacking : []); return { show: list.some((x) => lacking.has(x)), from, why: null }; }
  return { show: true, from: null, why: null };
}

module.exports = {
  oldMailLineText,   // U3c unit C (lane lg-providers, 主开发 r11120 C1–C3): the older mails' run on the account's own page
  oldMailSeenStep,   // r11839 M2: the end line marked seen only where it was drawn visible
  oldMailLineOpen,   // r11970 (A): every fold above the line open — the section's and the Accounts part's
  consentChainText, narrowRowVerdict,   // lane lark-consent-chain
  autoFetchText,   // B-5ab4 part B unit 2 (lane bl-vault): the account card's line on the fetch by itself
  autoKeptText, agentsKeptText, agentsGoText, accountRemoveWords, withApiLeft, overSizeText,   // B-5ab4 part B unit 2 (lane bl-vault): the card's kept line; a tile's «larger than the size»
  autoUnreadText,   // the form's follow (主开发 r8539 (1)): the card's «history not read» line
  consentEndOf,   // lane lark-signin-dialog
  sendWhyText, threadWhyText, reactWhyText, reactReadText, refusedScopeText,
  CONV_CAPS_TTL_MS, HOST_FACTS_TTL_MS, PUSH_HEARTBEAT_MS, SCAN_SOURCE_ORDER, OFFER_WHAT,
  PUSH_MISS_THRESHOLD, PUSH_MISS_MIN_SAMPLES, PUSH_MISS_WINDOW_MS, PUSH_MISS_MIN_KEEP, PUSH_CLAIMS,
  laneState, scanState, convCapsState, offers, authState, recallRowOf,
  SIGNIN_CAUSES, signinDeadOf, signinCauseOf, signinView, signinCauseText, signinLineText, stallSpanOf, STALL_WITNESSES, stallWitnessOf, signinStallOf,   // lane channel-reauth-visible; stallSpanOf …: lane lark-refresh-stall
  identityWarning, identityWarningText, freshnessClaim, freshnessText, humanAge,
  markdownMarksOf, plainTextNote,   // lane bl-mail (fb-5c2d190c69): how a send's text is carried
  // 2026-09-26: the per-conversation cadence, the override choices, the vendor budget + push remedies
  walkLines, missedLineText, walkWaitText, walkEndText, walkMenuOf, walkCoversOf, walkPressToast, coldWalkLines, coldEndText, coldWaitText, archiveKeptText, coversText,   // B-5ab4 step 3A U2: the earlier-messages walk's card words
  TIER_DEFAULTS, COLD_MAX_SEC, REFRESH_CHOICES, validRefresh, pollTier, tierUntil, cadenceFor, budgetText, learnedBudgetText, passStateText, firstReadText, pushUnavailableText,
  authWhyText, laneWhyText, errorCodeText, deliveryLaneText, scanSourceText, wakeRefusalText,
  pushWindow, pushSamplesAdd, pushMissRate, pushDemotionVerdict, pushLaneText,
  // lane channel-row-notices: the push lane's one-line notice + the re-authorization line's words
  pushLaneNotice, REAUTH_WHYS, SCOPE_FAMILIES, scopeFamilies, reauthWhyText,
  // lane lark-search-poll: the change feed's one lane answer + its words
  FEED_MODES, FEED_DEFAULTS, feedState, FEED_AUTHORITIES, feedAuthoritative, feedText, feedFactsText, missClassWord, feedCatchUpText, feedTopicsText, feedResumeText, CATCHUP_SAY_GAP_MS, CATCHUP_SAY_FOR_MS, grantsText, untitledText, credentialChangedAt, feedBoundSec, feedFreshMs, changeFeedRow,
  // lane lark-p2p: a shape park's bounded field lists + the unreadable-hits line; verify r1: the lone-miss bound
  shapeFields, feedUnreadableText, FEED_LOUD_STRIKES,
  // lane lark-threads (A5): the thread measurement's one sentence
  feedThreadsText,
  // lane gmail-reply-known: why a send row was not resolved (closed) + the window's foot while it is not
  CONV_CAPS_FAIL_WHYS, sendFoot,
  // lane channel-names-readable: whether people's names can be read (the kept fact, its row word, its sentences)
  NAMES_WHYS, namesVerdict, namesView, namesRow, namesText, namesSearchText,
};
