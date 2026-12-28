// Pooled pseudo-account AUTO-SWITCH decisions (B-6217 v2; EDF ranking v3).
// Pure functions — the engine in server.js feeds them the passive usage cache
// and acts on the verdict. ZERO API calls anywhere in this path (§ban-safety:
// decisions read data/usage-cache/*.json only — the cache the statusline hook
// / on-demand ⟳ already wrote; auto-switching must never become a scheduled
// quota poll).
//
// Semantics v3 (user-designed, 2026-08-09): quota is a PERISHABLE asset — any
// remaining expires at its window's reset. Drain the member whose weekly
// window resets SOONEST first (earliest-deadline-first): its quota is
// use-it-or-lose-it, while far-reset quota is storable. KEY FACT (user-
// confirmed + cache-verified ±1s): the model-scoped weekly caps (Fable) are
// COMPONENTS of the same 7-day window — same resetsAt — so each account has
// ONE weekly deadline and plain per-account EDF is optimal. The 5h bucket is
// a burst RATE limiter (refills ~33×/week), not a budget: it participates in
// the usability GATE only — ranking on it would degenerate into noise (every
// account's soonest reset would always be its 5h).
//
// Trigger tiers: exhaustion (<5% min-across-buckets) always switches; HOT
// pools additionally switch PROACTIVELY when another member's weekly deadline
// is strictly sooner (hot re-points are free — no restart; cold pools stay
// exhaustion-only because each switch restarts conversations).
// A proactive jump is held while the conversation's prompt cache is WARM
// (warmCache below): "free" means no restart, not no cost — a re-point
// cold-starts the cache and the next request re-bills the whole context.

// LOGIN LIFETIME (2026-09-07, src/login-expiry.js — PURE→PURE): quota is not
// the only way a member becomes unusable. A subscription's OAuth login session
// has its own ABSOLUTE deadline (refreshTokenExpiresAt); past it the CLI's
// refresh fails and every turn on that member dies. `readLogin(id)` is an
// OPTIONAL input here — absent (or answering 'unknown') means "no claim", and
// every decision below then behaves EXACTLY as it did before this input
// existed. That is deliberate: a harness that cannot read a login deadline
// must not have its members quietly demoted.
const { loginUsable, loginSwitchTarget, loginRank, loginWallPhrase, loginBlockedText, loginBlockedPhrase, loginAgeText } = require('./login-expiry.js');
// ── A LAPSED SUBSCRIPTION (2026-10-08, owner: "UCI Max 订阅到期没续费，系统会自动排除它吗？续费后不想重新添加").
// Production: the pool moved four conversations + its default ONTO a member whose subscription had been
// canceled (its cached readings looked fine — a lapse leaves no reading), the first turn failed with the
// CLI's "Your organization has disabled Claude subscription access for Claude Code", and the 10-minute
// in-memory auth mark (cleared early by any token REFRESH) let it attract placements again within minutes.
// A lapse is a DURABLE member state: the account record carries `serve: {state: 'lapsed', since, why,
// lastFail}` (accounts.setServeState — the atomic writer; membership, note, links and readings all kept),
// written only when the harness's CLOSED census of vendor sentences says so (quota.classifyServeFailure).
// The engine folds it into the readLogin info (`li.serve`), so every gate that already asks "can this
// member serve?" asks it too — but it is NOT a login: its own reason ('subscription-lapsed'), its own
// named list (`lapsedBlocked`), its own words. It never heals on a clock or a token refresh: only a
// reading of the member's OWN window measured after its last failure clears it (lapseCleared).
const SERVE_LAPSED = 'lapsed';
function memberLapsed(li) { return !!(li && li.serve && li.serve.state === SERVE_LAPSED); }
// THE EVIDENCE (verify r1 ②⑦, reproduced): a reading PRODUCED after the last failure, never a WRITE TIME — a
// statusline render re-stamps the cache's `fetchedAt` with the CLI's LAST (pre-lapse) numbers, and keying on that
// stamp cleared the lapse and walked the pool back onto it. `reading` = {at, source, fp, verified} of the member's
// OWN window: `verified` = a panel answer whose identity was verified just now; source 'rate-limit-event' = the API
// served a request on this window; else only numbers that MOVED since the failure (`fp` ≠ the one recorded at
// `lastFail`) are new — the same numbers re-stamped are the old reading.
function lapseCleared(serve, reading) {
  if (!serve || serve.state !== SERVE_LAPSED || !reading || typeof reading !== 'object') return false;
  const at = Number(reading.at), last = Number(serve.lastFail) || Number(serve.since) || 0;
  if (!(Number.isFinite(at) && last > 0 && at > last)) return false;
  if (reading.verified === true) return true;
  if (reading.source === 'rate-limit-event') return true;
  return !!(reading.fp && serve.fp && reading.fp !== serve.fp);
}
// The numbers of one cached reading, as a comparable string (what "moved" means above): each bucket's utilization +
// reset, the model caps by name. Fetch/write stamps and provenance are NOT in it — a re-stamp keeps the fingerprint.
function readingFingerprint(c) {
  if (!c || typeof c !== 'object') return '';
  const b = (x) => (x && typeof x === 'object' ? `${Number(x.utilization)}@${Number(x.resetsAt) || 0}` : '-');
  const scoped = Array.isArray(c.scopedWeekly) ? c.scopedWeekly.map((s) => `${String((s && s.name) || '').toLowerCase()}=${b(s)}`).sort().join(',') : '';
  const s = `5h:${b(c.fiveHour)}|7d:${b(c.sevenDay)}|${scoped}`;
  return s === '5h:-|7d:-|' ? '' : s;
}
// One failure answered with the lapse sentence ⇒ the record to persist. `episode` = a NEW lapse (the one
// the owner is told about); a repeat (a probe answering the same sentence) only moves `lastFail` (+ `fp`, the
// numbers the cache held at that failure — a later re-stamp of them is not evidence).
function serveAfterFailure(prev, { why = '', now = Date.now(), fp = '' } = {}) {
  const w = String(why || '').slice(0, 200);
  const f = String(fp || '').slice(0, 400);
  if (prev && prev.state === SERVE_LAPSED) return { serve: { state: SERVE_LAPSED, since: Number(prev.since) || now, why: String(prev.why || w), lastFail: now, fp: f }, episode: false };
  return { serve: { state: SERVE_LAPSED, since: now, why: w, lastFail: now, fp: f }, episode: true };
}
// AN EMPTY WINDOW IS NOT A CONSTRAINT AND NOT A DEADLINE (B-8b12, PURE→PURE).
// A window that has not started answers `resetsAt = now + windowDuration` on
// EVERY read — measured on this instance, 144 distinct "reset times" across 149
// consecutive reads of one codex bucket. Counting it as a bucket says the
// account has full headroom in a window nobody is spending in (harmless), but
// ranking on its reset makes it the earliest deadline forever, which is EDF's
// entire input. `src/quota-model.js` decides what an empty window is; this file
// only asks. The stamp rides the bucket because the derived legacy view puts it
// there — see toLegacyView.
//
// TWO QUESTIONS, TWO PREDICATES (r4). `bucketCounts` answers "may this bucket
// name a DEADLINE" and gates `weeklyDeadline`; `bucketStatesSpend` answers "did
// the vendor state a spend" and gates `bucketRemaining`. Asking the deadline
// predicate about the remaining made a fully FREE member read back as "no usage
// data" — see the essay in quota-model.js.
const { bucketCounts, bucketStatesSpend, RESET_GRACE_SEC, nowSecOf, resetLanded, memberProofState, windowDisplay, remaining: limitRemaining, applicableLimits, spendingWindows, windowRemaining } = require('./quota-model.js');
const { familyOfScopedBucket } = require('./model-family.js');
const { observationText } = require('./cli-caps.js'); // PURE: lane cli-self-measure — what the hub's own check of a new CLI saw, in words
const { capsOf } = require('./backend-caps.js'); // PURE: the harness row states its prompt-cache TTL (cacheTtlSecFor)
const { redactSecrets } = require('./secret-shapes.js');   // PURE: the journal doors' own reader of credential shapes (B-ae8c step two's follow, 主开发 r12353)
const { classifyAuthFailure } = require('./auth-failure-words.js'); // PURE (主开发 r10755): the CLI's auth-failure words, MOVED there as they stood so the device bundle carries them without this file; exported below as before — the SAME function

const SWITCH_THRESHOLD_PCT = 5;
// PER-BUCKET-KIND thresholds (2.268.2, user-designed: what matters is
// ABSOLUTE headroom, not relative — 1% of a 7d window ≈ $17 vs 1% of a 5h
// window ≈ $2-5, so 5% weekly ≈ $87 of buffer while 10% of 5h can be one
// long turn). hot = soft-exhaustion trigger for HOT pools (free re-points);
// hard = genuinely-unusable / candidate gate / cold pools' only trigger.
const THRESH = {
  fiveHour: { hot: 10, hard: 5 },
  weekly: { hot: 5, hard: 3 }, // 7d + scoped (Fable) — big windows, more slack
};
// A member with NO usable usage data ranks as if half-full: better than a
// known-exhausted target, worse than a known-good one. Members without a
// known deadline (unknown data / reset just passed) rank AFTER every member
// with a real deadline — EDF needs a deadline to promise anything.
const UNKNOWN_REMAINING_PCT = 50;
// A STATED RESET LANDS A MINUTE LATE (2026-09-18, owner: "每次恢复的时候似乎有时候会
// 抢跑，稍微等一分钟再发自动恢复可能更稳妥"). The instants this module reads come
// from the vendor's own readings and from the CLI's /usage panel, whose text
// names minutes ("resets 7:29pm") — so a stated reset can be up to ~60 s EARLY,
// and the vendor's clock may lag the stated instant on top. Journal, 09:59:15Z:
// the pool moved seven conversations onto a member 45 s before its stated 5h
// reset, fired the continue at once, and the vendor rejected it. A bucket whose
// stated reset has passed therefore counts as fresh only RESET_GRACE_SEC later,
// and every wait this module publishes (`blockedUntil`) ends that long after
// the stated instant — the reported `resetsAt` stays the stated one, so the arm
// card can still say when the reset IS and that the continue follows a minute
// after it. The number lives in src/quota-model.js (B-a4f1): the estimator's
// weekly roll waits the same minute, or its overlay undoes this one.
// Proactive (hot) switches require the candidate's deadline to be sooner by a
// real margin — absorbs the ±1s scoped-vs-7d rounding and cache skew.
const PROACTIVE_MARGIN_SEC = 3600;
// Exhaustion-tier anti-flap: the target must beat the current member's
// remaining by this much (two members leapfrogging inside the exhaustion band
// otherwise ping-pong every evaluation tick).
const MIN_GAIN_PCT = 3;
// THE SPARE LANE ON A RUNNING CONVERSATION (B-8a65 S5): a proactive 'spare-lane' move must free at
// least this many points of spare lane. Every such move cold-starts the conversation, and readings
// wobble: with the deadline tier refusing to move a conversation onto MORE spare lane, a two-member
// bounce would need a reading error over margin/4 on each side (±3.75 pt here) — never measured.
const SPARE_MOVE_MARGIN_PCT = 15;

// THE WARM CACHE (2026-09-22, owner: "如果一个对话最近在活跃（缓存还热）那就尽量不要切，
// 因为无缓启动要消耗大量额度"). Moving a conversation to another member COLD-STARTS
// it: the prompt cache belongs to the account that wrote it, so the next request
// re-bills the whole context at uncached prices. A PROACTIVE move ('edf' — the
// current member can still serve) of a conversation whose cache is still warm
// therefore spends the quota it was meant to save; the pool waits until the cache
// has gone cold on its own. A FORCED move ('exhausted' / 'login-expired' — the
// member cannot serve) is never held: a wall is a wall.
// THE TTL IS ONE FACT THE HUB STATES (lane cache-warmth-tiles, 2026-11-02). Until
// then it was «a property of the REQUEST model: a '[1m]' variant runs on the 1-hour
// cache, everything else on the 5-minute default» — the 2026-09-22 belief. Today a
// SUBSCRIPTION session's requests ride a ONE-HOUR TTL, re-timed at every request, and
// FIVE minutes once its account is in usage overage (paid with credits). So a plain
// claude conversation 20 minutes idle read COLD and a proactive move cold-started a
// still-warm cache (a fleet user measured such a rewrite at 40–80× the cost of a turn
// inside the hour). The harness row states the TTL (backend-caps `promptCache`); the
// model's name decides nothing. A harness without the row, or an API-key session (the
// fact covers subscription billing only), answers null = UNKNOWN: no hold, no colour.
// ONE reader: the pool's hold below and the session list's warmth fields
// (usage-pool-engine `cacheFactsOf`) both ask THIS, so the colour a person sees and the
// hold the pool applies never disagree.
function cacheTtlSecFor({ harness = 'claude', apiKey = false, onCredits = false } = {}) {
  const pc = capsOf(harness).promptCache;
  if (!pc || apiKey) return null;
  return onCredits ? pc.creditsTtlSec : pc.subscriptionTtlSec;
}
// THE CACHE IS OBSERVED, NOT INFERRED (lane cache-warmth-compact, amendment 1 — the owner, 2026-11-03: «缓存时间这个你没有个
// source of truth 吗？怎么感觉你都是按规则在猜？»). Every usage-carrying assistant record the CLI streams states its prompt
// cache's own facts — the same fields the hub already reads for COST:
//   · `cache_creation.ephemeral_1h_input_tokens` / `ephemeral_5m_input_tokens` > 0 ⇒ a prefix was WRITTEN with that TTL —
//     the TTL is a fact of the record, never of the billing state (1 h wins when a record wrote both: the next request
//     reads the hour's part, only the 5-minute tail would be re-written);
//   · `cache_read_input_tokens` > 0 ⇒ the request READ a cached prefix: the one direct observation of warmth there is;
//     a read re-times the entry at its CREATION TTL, so a read-only record keeps the TTL the conversation last wrote;
//   · read 0 with a creation > 0 on a conversation that had a cache ⇒ the previous prefix was NOT reused (expired, moved,
//     compacted, changed) — the cold start OBSERVED at the next request; a conversation's first write is 'created'.
// → {ttlSec (3600 | 300 | the last written TTL | null), observed ('read' | 'created' | 'cold' | null — a record that
// neither read nor wrote states nothing about the cache), read, created (tokens)}. `prev` = the conversation's last such
// fact (session `_cacheFact`). cacheTtlSecFor above is the FALLBACK, only while no record has stated a TTL.
function recordCacheFact(usage, prev = null) {
  const u = usage && typeof usage === 'object' ? usage : {};
  const cc = u.cache_creation && typeof u.cache_creation === 'object' ? u.cache_creation : {};
  const read = Math.max(0, Number(u.cache_read_input_tokens) || 0);
  const h1 = Math.max(0, Number(cc.ephemeral_1h_input_tokens) || 0), m5 = Math.max(0, Number(cc.ephemeral_5m_input_tokens) || 0);
  const created = Math.max(0, Number(u.cache_creation_input_tokens) || 0) || h1 + m5;
  const written = h1 > 0 ? 3600 : m5 > 0 ? 300 : null;
  const prevTtl = prev && Number(prev.ttlSec) > 0 ? Number(prev.ttlSec) : null;
  const hadCache = !!(prev && (prevTtl || prev.observed));
  const observed = read > 0 ? 'read' : created > 0 ? (hadCache ? 'cold' : 'created') : null;
  return { ttlSec: written || prevTtl, observed, read, created };
}
// warm while now − the conversation's last model request < its TTL, and the conversation is still on the member that
// served that request (`lost`: the cache lives where the request was served — usage-pool-engine cacheFactsOf compares
// the member noteModelRequest stamped with the member the one answer names now: servedMemberOf, the process's hold first, then
// the slot record — B-87fd (3) r9206; never the link alone).
// THE TURN LAW, BOUNDED BY THE CACHE (主开发, round 3 — round 2's «in a turn ⇒ warm» held a turn PAUSED on the owner
// warm all afternoon): a conversation is warm while a request is IN FLIGHT or while its last request is within the
// TTL. `inFlight` (turn-state requestInFlight: running — never 'requires_action') + `turnStartedAt` (the instant the
// newest request went out — every request's send, round 4: a follow-up after a long tool is a fresh write): a request in flight that went out AFTER the last stamped one — or with none stamped — is
// the cache's newest write, so it is warm for one TTL from its send (a 'running' state older than a TTL with no
// request stamped is stale, not warm). A paused turn has no request out: it ages by its stamp, like idle.
// → {warm, agoSec, ttlSec, inFlight?, lost?, unknown?}. `agoSec` = seconds since the cache's newest write we know of:
// the last stamped request, or — `inFlight: true` in the answer, set only when that is what keeps it warm — the
// instant the request in flight went out. No `inTurn` echo: the pool DEFAULT's hold stays the proactive one (its soft
// defer was dropped, 2.369.157); the per-session site adds `inTurn` itself.
// Nothing written and nothing in flight, or an unknown TTL ⇒ `warm:false, unknown:true` — never a plain false:
// unknown is no hold and no colour, never «cold» or «expired» (the hold is a cost saving, and nothing proven is there
// to save).
function warmCache({ lastRequestAt, cacheTtlSec, lost = false, inFlight = false, turnStartedAt = null, nowMs } = {}) {
  const ttlSec = Number(cacheTtlSec) > 0 ? Number(cacheTtlSec) : null;
  const last = Number(lastRequestAt), now = Number(nowMs);
  const stamped = Number.isFinite(last) && last > 0 && Number.isFinite(now);
  const sent = inFlight === true && Number(turnStartedAt) > 0 && Number.isFinite(now) ? Number(turnStartedAt) : 0;
  const byFlight = sent > (stamped ? last : 0); // the request in flight is newer than the last stamped one
  const at = byFlight ? sent : (stamped ? last : 0);
  const agoMs = at ? Math.max(0, now - at) : null;
  const agoSec = at ? Math.floor(agoMs / 1000) : null;
  if (!at || !ttlSec) return { warm: false, unknown: true, agoSec, ttlSec };
  const young = agoMs < ttlSec * 1000;
  if (byFlight) return { warm: young, agoSec, ttlSec, ...(young ? { inFlight: true } : {}) }; // it writes wherever it went
  return { warm: lost !== true && young, agoSec, ttlSec, ...(lost === true ? { lost: true } : {}) };
}
// IS THIS CONVERSATION IN A TURN RIGHT NOW (2026-09-22, the soft-exhaustion defer
// below). Two protocol facts, both owned by the stdout consumer: `_isStreaming`
// (an explicit turn-in-flight flag) and `_turnState` (the harness's OWN last
// word — 'requires_action' is a turn PAUSED on the user, not an ended one). A
// session with neither fact (a terminal-mode session: no stream to read) is NOT
// in a turn, so a soft move reaches it at once — ignorance never defers a move.
function conversationInTurn({ isStreaming, turnState } = {}) {
  return isStreaming === true || turnState === 'running' || turnState === 'requires_action';
}

// Remaining % for one bucket ({utilization: 0..1, resetsAt: unix seconds}).
// A reset that already PASSED means the window rolled over since the reading
// was captured — the stale utilization is meaningless and the bucket is full
// again (the passive cache only updates while a terminal session is active,
// so week-old readings are normal, not an error).
//
// ONE CLOCK AND ONE INEQUALITY (lane pool-silent-members, inc-mvsjhna7): a window whose stated reset is
// `resetsAt` has LANDED once `resetsAt + RESET_GRACE_SEC <= nowSec` — the same answer for every reader. Until
// then it was asked twice: here `reset + grace < nowSec` (landed) and in quotaVerdict `reset + grace > nowSec`
// (still to come), so at EXACTLY reset + grace — the second a timed auto-resume fire is armed for — a bucket was
// neither: still 1 % used AND no future reset, its member's wait 0 and dropped from the pool's min, and the fire
// re-armed for the next member's reset (a 5h reset at 13:00:00 → re-armed for another member's at 14:41). The engine's switch read a FRACTIONAL
// clock (now / 1000) where the verdict read a FLOORED one, so the two answered the same second differently.
// `nowSecOf` is the one clock every pool decision and verdict reads; `resetLanded` floors whatever it is handed
// (both live in src/quota-model.js beside RESET_GRACE_SEC — the estimator's weekly roll asks the same helper).
/** the instant a landed reset names, as the journal spells times ("20:00:00Z") */
function resetAtText(resetsAt) { const r = Number(resetsAt) || 0; return r > 0 ? new Date(r * 1000).toISOString().slice(11, 19) + 'Z' : '?'; }
function bucketRemaining(b, nowSec) {
  if (!b || typeof b !== 'object') return null;
  // A bucket the vendor never gave a number for makes no claim. An EMPTY one
  // DOES: it was stated at 0 % used, so it is 100 % free, and that is a fact
  // about headroom even though its sliding "reset" is worthless as a deadline
  // (`weeklyDeadline` asks `bucketCounts` for exactly that, three lines down).
  //
  // r3 asked the DEADLINE predicate here, and a brand-new account — both plan
  // buckets at 0 %, no reset, which is what a claude panel prints — came back
  // `known:false`, i.e. "no usage data": ranked at 50 %, reported `usable:null`,
  // and not settleable, so the pool STAYED on an exhausted member. Including it
  // cannot go the other way: this is a MIN, so a 100 %-free bucket can never
  // lift another bucket's 5 %.
  if (!bucketStatesSpend(b)) return null;
  const reset = Number(b.resetsAt) || 0;
  if (resetLanded(reset, nowSec)) return 100;   // landed — and given its minute to actually land (THE one inequality)
  const u = Number(b.utilization);
  if (!Number.isFinite(u)) return null;
  return Math.max(0, Math.min(100, Math.round((1 - u) * 10000) / 100)); // 2-decimal: (1-0.9)*100 is 9.999999999999998
}

// Remaining % for one account's cache entry = min across every known bucket
// (INCLUDING 5h — this is the usability gate: a 5h-exhausted account is
// rate-limited right now no matter how attractive its weekly economics).
function accountRemaining(cache, nowSec) {
  if (!cache || typeof cache !== 'object') return { remaining: null, known: false };
  const buckets = [bucketRemaining(cache.fiveHour, nowSec), bucketRemaining(cache.sevenDay, nowSec)];
  for (const b of Array.isArray(cache.scopedWeekly) ? cache.scopedWeekly : []) buckets.push(bucketRemaining(b, nowSec));
  const known = buckets.filter((v) => v != null);
  if (!known.length) return { remaining: null, known: false };
  return { remaining: Math.min(...known), known: true };
}

// The account's ONE weekly deadline: earliest FUTURE reset among the budget
// buckets (7d + scoped weeklies). In practice they are the SAME timestamp
// (scoped caps are components of the 7d window); min() is robustness against
// rounding. null = no timing information (unknown data or all resets passed —
// a just-rolled-over window's next reset is unknowable from a stale cache).
function weeklyDeadline(cache, nowSec) {
  if (!cache || typeof cache !== 'object') return null;
  const cands = [];
  // Empty windows are skipped HERE too, and this is the site that mattered: a
  // sliding reset is always ~one window away, so it wins every min() and
  // becomes the account's EDF deadline on every single evaluation.
  const push = (b) => { if (!bucketCounts(b)) return; const r = Number(b?.resetsAt) || 0; if (r > nowSec) cands.push(r); };
  push(cache.sevenDay);
  for (const b of Array.isArray(cache.scopedWeekly) ? cache.scopedWeekly : []) push(b);
  return cands.length ? Math.min(...cands) : null;
}

// Per-bucket remainings tagged by KIND (fiveHour vs weekly) — the threshold
// unit of the 2.268.2 layered scheme.
function bucketRems(cache, nowSec) {
  if (!cache || typeof cache !== 'object') return [];
  const out = [];
  // `label` is REPORTING-only (kind drives every threshold) but it is what
  // makes an honest message possible: "every member is out of quota" was
  // flatly wrong under the nested model — the truth is usually "every
  // member's <one model>'s weekly cap is spent, the 7-day budget still has
  // 40% left", which points at a completely different user action.
  // TWO QUESTIONS AGAIN, ON ONE ROW (r4). The row exists because the bucket
  // states a REMAINING; its `resetsAt` may only be published when the bucket
  // may name a DEADLINE. An empty window's "reset" slides with the clock, and
  // this field is what `quotaVerdict` turns into `blockedUntil` — i.e. into an
  // auto-resume arm time. Today a 100 %-free bucket can never be in the `dead`
  // list that reads it, so this is safe by CONSTRUCTION rather than by that
  // argument, which is the point: the argument would have to be re-made by
  // every future reader of this field.
  const push = (kind, b, label) => { const r = bucketRemaining(b, nowSec); if (r != null) out.push({ kind, remaining: r, label, resetsAt: bucketCounts(b) ? (Number(b?.resetsAt) || 0) : 0, ...(b && (b.guess === 'cap' || b.guess === 'unnamed') ? { guess: b.guess } : {}) }); };   // r8321 (3): a guessed mark rides its row
  push('fiveHour', cache.fiveHour, '5h');
  push('weekly', cache.sevenDay, '7d');
  for (const b of Array.isArray(cache.scopedWeekly) ? cache.scopedWeekly : []) push('weekly', b, String(b?.name || 'model cap'));
  return out;
}

// The WEEKLY remaining % — min over the budget buckets only (7d + scoped),
// deliberately WITHOUT the 5h. The reserve floor (D2) is a rule about the
// perishable weekly BUDGET; the 5h bucket is a burst RATE limiter that refills
// ~33×/week, so folding it in would bar a member for being momentarily busy.
// null = no weekly reading at all (ignorance is not a claim — P6).
function weeklyRemaining(brs) {
  const w = (brs || []).filter((b) => b.kind === 'weekly').map((b) => b.remaining);
  return w.length ? Math.min(...w) : null;
}

// THE SPARE LANE (B-8a65, owner 2026-10-02: 「如果一个claude session在用opus，自动选择账号的时候
// 优先选择fable用尽了的，避免占据fable额度（因为fable也要用全局额度）」). A member's SPARE lane is a
// model-scoped cap THIS request does not draw — the buckets the family projection set aside
// (model-family `projectCacheForFamily` → `spareScoped`). It is not a constraint, but it is
// fed by the same 7d window this request spends (Fable turns draw the plan lanes too), so a
// non-Fable conversation on a Fable-rich member burns the 7d that Fable headroom needs.
// MIN over the lanes that state a spend. Why MIN (design desk 2026-10-02, verify r1 L2): an
// UNUSED known-family cap — every member's Sonnet at 100 % because nobody here runs Sonnet —
// would read every member spare-rich under MAX and mute the rule; under MIN it is ignored.
// (A codename cap never gets here: an unknown family stays a CONSTRAINT, model-family.js.)
// Its known defect, kept on purpose: with TWO known lanes both in real use, a member with one
// spent lane reads "spent" though its other lane is rich. Measured 2026-10-02: 15/15 members
// carry only the Fable known lane, so MIN = MAX and the defect is unreachable. When a second
// known lane first appears in real readings, switch to "only lanes some pool member has spent
// on, then MAX" (~10 lines) — test-pool-auto spare (10) pins today's two-lane answer.
// null = no spare lane known (no projection, an unknown family, no number) — and null sorts
// as RICH: ignorance never jumps the queue.
function spareLaneOf(cache, nowSec) {
  let out = null;
  for (const b of cache && Array.isArray(cache.spareScoped) ? cache.spareScoped : []) {
    const r = bucketRemaining(b, nowSec);
    if (r != null && (!out || r < out.remaining)) out = { remaining: r, name: String(b.name || 'model cap') };
  }
  return out;
}
function spareLaneRemaining(cache, nowSec) { const l = spareLaneOf(cache, nowSec); return l ? l.remaining : null; }

// ── THE PROVIDER (q-053 P0b, lane pool-provider-aware; owner 2026-10-20 「号池的部分要重新设计一下，区分不同 provider，切换账号
// 本身也会影响 provider」 + decision ①: a move to ANOTHER provider is never automatic by default — 「切到 X 需要你同意」). A pool
// member carries its PROVIDER — a LABEL on the member, never a member itself: readings and rejections stay the credential
// SLOT's (CLAUDE.md «Pool/billing decisions»). Three rules, each OPTIONAL by input (`providerOf` absent ⇒ every verdict
// below is byte-identical — the readLogin rule):
//   1. A candidate must SERVE the conversation's model. A member of the conversation's OWN provider serves it by
//      construction (the conversation runs on that provider now: one provider, one list); a member of another provider
//      must RESOLVE the model in its own list (resolveModel) — none ⇒ not a candidate, named in `modelBlocked`.
//   2. A move across providers is COLD (hotSwitchFor: a re-point swaps the credential file, never a base URL or a model
//      env) and is never a voluntary move: only off a current member that cannot serve at all (the hard wall). Under the
//      pool's `crossProvider: 'never'` (the default) it is an OFFER — `crossOffer` on the blocked verdict, the engine's
//      For-you card; under `'allow'` it is the cold move itself (`cross`, `switchMode: 'cold'`).
//   3. The conversation's model is re-resolved against the new provider's list (`cross.toModel`); no match ⇒ rule 1.
// A provider WITHOUT readings (`fallbackOnly: true`, a third-party API row) never takes a voluntary move either: it is
// chosen only under `'allow'`, after every member that has readings (a same-provider one included). Its model (rule 3): the
// conversation's re-resolved in its list, else ITS default model (B-d578 F2, the pool's fallback member — a third party's models
// are its own); neither ⇒ rule 1.
// SEAM (P0a, lane provider-record): `resolveModel` follows design q-053 §1's record shape ({id, kind, label, models:[{id}],
// aliases, defaultModel, modelsSource}); once src/model-providers.js lands, these two delegate to its servesModel / resolveModel.
const CROSS_PROVIDER_MODES = Object.freeze(['never', 'allow']);
function crossProviderMode(v) { return CROSS_PROVIDER_MODES.includes(v) ? v : 'never'; }
// B-4373 step 2's last piece (主开发 r13915, the owner's decision of 2026-11-30): a MEMBER-BOUND pool's conversation that meets its
// wall is moved to another member with room — ASKED EACH TIME by default (a card: 'ask'), or by the pool itself under 'allow'
// (each move counted in the hourly limit; a person's own press is not). Anything else reads as the default.
const BOUND_MOVE_MODES = Object.freeze(['ask', 'allow']);
function boundMoveMode(v) { return BOUND_MOVE_MODES.includes(v) ? v : 'ask'; }
function providerKey(p) {
  if (p && typeof p === 'object') return String(p.id || p.kind || '') || null;
  return typeof p === 'string' && p ? p : null;
}
function providerLabel(p) {
  if (p && typeof p === 'object') return String(p.label || p.kind || p.id || '') || 'an unnamed provider';
  return typeof p === 'string' && p ? p : 'an unnamed provider';
}
/** Two members are ONE provider when their keys agree. An UNKNOWN provider (a member the store no longer knows — a deleted
 *  account, a decision with no provider input) is no claim either way: it agrees with any (the readLogin rule). */
function sameProvider(a, b) { const x = providerKey(a), y = providerKey(b); return x == null || y == null || x === y; }
function fallbackOnlyOf(p) { return !!(p && typeof p === 'object' && p.fallbackOnly === true); }
/** resolveModel(provider, model) → the provider's OWN model id for `model`, or null (it cannot serve it). No list
 *  (`modelsSource: 'none'`, or no rows) ⇒ null. No model asked ⇒ its `defaultModel` when it lists it. Otherwise, in
 *  order: the id itself; the id without a `[1m]`-style context suffix; the `aliases` table (opus / sonnet / haiku → an
 *  id that must be LISTED); a dated id the list names by its undated prefix (`claude-sonnet-4-5` → `…-20250929`). */
function resolveModel(provider, model) {
  if (!provider || typeof provider !== 'object' || provider.modelsSource === 'none') return null;
  const ids = (Array.isArray(provider.models) ? provider.models : []).map((r) => String((r && (typeof r === 'string' ? r : r.id)) || '').trim()).filter(Boolean);
  if (!ids.length) return null;
  const want = String(model || '').trim();
  if (!want) return provider.defaultModel && ids.includes(String(provider.defaultModel)) ? String(provider.defaultModel) : null;
  if (ids.includes(want)) return want;
  if (Array.isArray(provider.offered) && provider.offered.includes(want)) return want;   // a model its menu offers beside the list (src/model-providers.js withListed): served as it stands
  const bare = want.replace(/\s*\[[^\]]*\]$/, '');
  if (ids.includes(bare)) return bare;
  const al = provider.aliases && typeof provider.aliases === 'object' ? provider.aliases[bare.toLowerCase()] : null;
  if (typeof al === 'string' && ids.includes(al)) return al;
  return ids.find((id) => id.startsWith(bare + '-') && /^-\d{8}$/.test(id.slice(bare.length))) || null;
}
function servesModel(provider, model) { return resolveModel(provider, model) != null; }
/** How a move between two members is made: the pool's own hot rule between members of ONE provider, else 'cold' (the
 *  conversation restarts — a hot re-point swaps credential files, never a base URL or a model env). */
function hotSwitchFor(fromProvider, toProvider, hot) { return sameProvider(fromProvider, toProvider) ? hot : 'cold'; }

// Decide a switch for a pool. members = [{id, name}] (already login-filtered),
// readCache(id) → parsed cache entry or null. proactive/hot = hot pools:
// re-points are free, so they soft-exhaust at the RAISED per-kind thresholds
// and jump proactively toward sooner deadlines; cold pools only move at the
// hard thresholds (each switch restarts conversations). Returns null (stay)
// or {to, toName, fromRemaining, toRemaining, reason: 'exhausted'|'edf'}.
// pessimism = {accountId: pct} — OFFLINE-BIAS defense (2.297.0, design
// §Cross-device): an account whose spend partly flows through a machine that
// is ACTIVE but DARK (recent ledger events + link down) is systematically
// UNDER-estimated (its invisible burn keeps accruing), so its effective
// remaining is docked by pct on BOTH sides of a decision — the current
// target trips exhaustion earlier AND a dark-tainted candidate looks worse
// (switching ONTO invisible burn is as dangerous as staying on it).
// exclude = [accountId] — members this DECISION may not choose, whatever the
// caches say (2026-09-07 loop incident): a member that answered this exact
// session's continue with another limit rejection is not a candidate for the
// next 10 minutes. It is a per-SESSION fact (the per-session pass passes it;
// the pool-level decision never does) and it is deliberately separate from
// `pessimism`, which docks a percentage — "this one just said no to this
// conversation" is not a number, and docking it would let a big enough gap
// re-select it on the very next tick.
// EDF comparator — ONE implementation for the live decision AND the
// sealed-orders ranked snapshot the daemon holds (design §Pool management).
function edfCompare(a, b) {
  // THE SPARE LANE leads (B-8a65; owner Q1 = yes: it outranks the deadline): the member whose
  // spare lane has the LEAST left is spent first, so the members still rich in a cap this
  // request does not draw keep their 7d for the conversations that do. A row without the
  // field (the sealed orders, an unprojected view) ties here ⇒ the order below, unchanged.
  const spare = (a.spare ?? 100) - (b.spare ?? 100);
  if (spare) return spare;
  // LAST tiebreak only (2026-09-07): between two members the quota ranking
  // calls EQUAL, prefer the healthier LOGIN — an 'expiring' member ranks below
  // an equal 'ok' one. It can never reorder members the quota rules separate,
  // and with no login input every `loginPenalty` is 0, so the comparator is
  // byte-for-byte the old one (stable sort keeps the member-list order).
  const login = () => (a.loginPenalty || 0) - (b.loginPenalty || 0);
  if (a.deadline != null && b.deadline != null) {
    if (Math.abs(a.deadline - b.deadline) > 60) return a.deadline - b.deadline;
    return (b.eff - a.eff) || login();
  }
  if (a.deadline != null) return -1;
  if (b.deadline != null) return 1;
  return (b.eff - a.eff) || login();
}

// MANUAL PRIORITY (2026-09-28, owner: "手动切换整个池其实比较confusing，我建议移除这个功能，
// 或者做成'手动优先级'这样的概念" + the 17:22 decision). `priority` = an ORDERED list
// of member ids (the owner's preference, empty/null = automatic). Every SAFETY rule
// is identical in both modes (hard/soft bands, login gates, exclude, credits-last,
// reserve floor, overage) — priority only ORDERS what those rules leave: a listed
// member ranks before every unlisted one, earlier before later; unlisted members
// keep today's automatic order (EDF) among themselves. Empty ⇒ edfCompare, i.e.
// byte-identical verdicts. `priorityOrder(priority)` → a comparator.
function priorityRankOf(priority) {
  const list = Array.isArray(priority) && priority.length ? priority : null;
  if (!list) return null;
  const idx = new Map(list.map((id, i) => [id, i]));
  return (id) => (idx.has(id) ? idx.get(id) : list.length);
}
function priorityOrder(priority, base = edfCompare) {
  const rank = priorityRankOf(priority);
  return rank ? (a, b) => (rank(a.id) - rank(b.id)) || base(a, b) : base;
}

/** The ranked member snapshot pushed to the holding device (sealed orders):
 *  usable members in EDF order — the device executes a LOCAL fallback switch
 *  down this list only when it both sees a hard limit banner AND cannot
 *  reach the orchestrator. */
// ── THE PROVING SPAWN (lane reset-unproven, owner ruling «B吧», 2026-10-30) ────────────────────────────────────
// A member whose every stated window has reset since its last reading — or that was never read — stands on a GUESS
// (quota-model `memberProofState`): the roster shows it reset (unconfirmed), and nothing turns that into a reading but
// a turn on it. So a NEW conversation (a spawn — `placing`, the chooser only: a turn the owner starts and pays anyway)
// is placed on such a member, deterministically: the one with the OLDEST reading (never read = oldest; ties by id),
// ONE proof in flight per member — a member picked for proving ranks as it always has (no-deadline members last) until
// its first reading lands or PROVING_HOLD_MS pass, so three spawns in a row never pile onto one guess. MOVES are
// unchanged (EDF, the hot switch, every escape): a conversation never MOVES onto ignorance (the anti-flap law below).
// The in-flight marks are the ENGINE's (`proving: Map<id, sinceMs>`, src/server/usage-pool-engine.js) — an input, the
// clock is `nowSec`; omit it ⇒ byte-identical. A pinned conversation never reaches this rule (its pin wins).
const PROVING_HOLD_MS = 10 * 60e3;
const PROVING_WINDOW_WORDS = { '5h': '5-hour window', '7d': '7-day window' };
/** The window a proving verdict names: the one that reset LAST (the one a reading confirms the rest by); a tie prefers
 *  the weekly. → { label, kind, resetAt (ms) } | null (an unread member has none). */
function provingWindowOf(c, nowMs) {
  if (!c || typeof c !== 'object') return null;
  const rows = [['5h', '5h', c.fiveHour], ['7d', '7d', c.sevenDay], ...(Array.isArray(c.scopedWeekly) ? c.scopedWeekly : []).map((b) => [String((b && b.name) || 'model'), 'scoped', b])];
  let best = null;
  for (const [label, kind, b] of rows) {
    const d = windowDisplay(b, nowMs);
    if (d.state !== 'reset-unconfirmed') continue;
    if (!best || d.resetAt > best.resetAt || (d.resetAt === best.resetAt && kind !== '5h')) best = { label, kind, resetAt: d.resetAt };
  }
  return best;
}
/** The proving verdict in words (the engine's journal line; `when(ms)` words an instant):
 *  «placed on <name> to confirm its 7-day window reset on <date>; a reading follows its first turn». */
function provingText(d, { when = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + 'Z' } = {}) {
  const p = d && d.proving;
  if (!p) return '';
  // B-ae8c (主开发 r11965 / r11972): these words are the pool journal's alone (the engine's spawn line, its one caller) — the journal
  // names no person, so the member is said by its row's id, never its name
  const who = p.id || '?';
  if (p.state === 'marked') return `placed on ${who} — a person marked it reset, unconfirmed: this spawn is that mark's one proof; a reading follows its first turn`;   // 主开发 r6978
  if (p.state === 'unread' || !p.window) return `placed on ${who} — it has never been read; a reading follows its first turn`;
  const what = PROVING_WINDOW_WORDS[p.window.kind] || `${p.window.label} weekly limit`;
  return `placed on ${who} to confirm its ${what} reset on ${when(p.window.resetAt)}; a reading follows its first turn`;
}

// ── THE HELD PREDICATES (B-6a92 r2688 / r3136 / r3230; shared since B-d74f, 主开发 r5279 MUST 1): a reading the pool CANNOT read — the
// engine's held mark (a string: 'same-instant', 'unread'), or a file started again whose caps no enumerating reading has stated yet
// (src/usage-cache-write.js setAsideReading's stub, and every reading over it until one enumerates). ONE place: the decision holds such a
// member (never a target), the device list skips it, and the default's fallback never counts it as one that can serve now.
const restartedUnknown = (r) => { const sa = r && typeof r === 'object' ? r.startedAgain : null; return !!(sa && typeof sa === 'object' && !sa.enumerated); };
const markedHeld = (r) => !!(r && typeof r === 'object' && (typeof r.held === 'string' || restartedUnknown(r)));

// ── THE TIERS (B-87fd item (1), the owner's word «改成永远排最后», 主开发 r4711 / r4744 M1 + M2) ─────────────────────────────────
// ONE place says which tier a member stands in and the order the tiers are asked in, and EVERY walk takes its order from here:
// decidePoolSwitch, rankPoolMembers (the live evict path and the device's sealed orders) and soonestUsableMember (the default's
// fallback). Tier 0 = a member with quota; 1 = a usage-credits member (B-ad05: pay-per-use past its quota, the release's own rule,
// asked first of the two); 2 = a member BILLING PAID OVERAGE — «paying» is decided HERE, once, in whatever band its reading stands.
// A row «can serve now» when no bucket of its reading is under its hard bar (servesNow). RULE 3's ONE ORDER, on EVERY pool (row B-d74f,
// 主开发 r5239: with nobody paying too): a member that can serve now before every member that cannot, the tiers in order inside each
// half — so a tier whose every row is spent is passed over when a later tier holds a row that can serve now, and a walled ordinary
// member comes last (the default's fallback alone keeps one, to park on). With nobody paying, the two walks' answers differ from the
// release's only there (test-pool-tier-invariants I6 restated: the difference set, counted and pinned; the decision's answers do not).
const TIER_QUOTA = 0, TIER_CREDITS = 1, TIER_PAYING = 2;
const servesNow = (brs) => !brs.some((b) => b.remaining < THRESH[b.kind].hard);
function poolTiers({ creditsIds = null, payingIds = null, overageIds = null } = {}) {
  const credits = creditsIds && (typeof creditsIds.has === 'function' ? creditsIds : new Set(creditsIds));
  const paying = new Set([...(payingIds || []), ...(overageIds || [])]);
  const tierOf = (id) => ((credits && credits.has(id)) ? TIER_CREDITS : paying.has(id) ? TIER_PAYING : TIER_QUOTA);
  // orderOf(rows [{tier, live}]) → keyOf(row): where a row stands in the order. RULE 3 (主开发 r4780; on every pool since r5239, B-d74f):
  // ONE order for every walk — a member that can serve now before every member that cannot (a tier with none that can is passed over,
  // whichever tier), the tiers in order inside each half: ordinary, credits, paying that can serve; then credits and paying billing past
  // their quota; then a walled ordinary member. The release keyed the tier alone where nobody paid: its fallback parked the default on a
  // walled ordinary member before a credits member that could serve, its device list kept a spent credits member before one with quota.
  // (`rows` is kept for the callers' shape: the order no longer depends on who else pays.)
  const orderOf = (rows) => (r) => (r.live ? r.tier : r.tier === TIER_QUOTA ? TIER_PAYING + 3 : r.tier + 2);
  return { tierOf, orderOf, credits, paying };
}

/** r5491 (A): does a member BILL if a conversation goes on, or stays on, it now. The walks' one cost predicate, soonestUsableMember's
 *  row `costs`: a paying member, or a credits member past its quota or whose caps cannot be told. Never an ordinary member, and never
 *  a member whose sign-in cannot serve (it takes no turn). «Bills» rests on the vendor's reading alone: the engine's walkTierSets names
 *  a credits member where the reading's overage record says allowed, a paying one where it says in use (src/spend-authorizer.js
 *  overageState); a member whose reading says neither is an ordinary member here, as in the release. `billReadCache` (r5584 P1): the
 *  reader the question reads where the caller hands one — a conversation's pass hands the money gate's own (the engine's poolBillView: the
 *  conversation's family view of the reading, never an estimate), so the pass and the gate answer it alike; absent = `readCache`. → boolean */
function memberBills(id, { readCache, billReadCache = null, nowSec, readLogin = null, creditsIds = null, payingIds = null, overageIds = null } = {}) {
  if (typeof billReadCache === 'function') readCache = billReadCache;
  if (typeof id !== 'string' || !id || typeof readCache !== 'function') return false;
  const tier = poolTiers({ creditsIds, payingIds, overageIds }).tierOf(id);
  if (tier === TIER_QUOTA) return false;
  const li = readLogin ? (readLogin(id) || { state: 'unknown' }) : null;
  if (li && (!loginUsable(li) || memberLapsed(li))) return false;
  if (tier === TIER_PAYING) return true;
  const rd = readCache(id);
  return markedHeld(rd) || quotaVerdict(rd, nowSec, { tier: 'hard' }).usable === false;   // a held reading: its bill cannot be known
}
/** r5491 (A): does an answer leave the conversation (or the start) on a member that bills: where it lands (`to`), where a hold parks it
 *  (`holdTo`), else where it is (`currentId`: no switch, or a hold that names nobody) → boolean */
function answerBills(d, args = {}) {
  const at = (d && d.to) || (d && (d.reason === 'removed-hold' || d.reason === 'pool-waits') && d.holdTo) || args.currentId;
  return memberBills(at, args);
}

/**
 * decideStart({family, hinted, defaultStale, baseReadCache, pin, ...decidePoolSwitch's own args}) — THE START's ONE ENTRY (B-87fd item (1),
 * 主开发 r4986: A RESUME IS A START). The engine's chooser (src/server/usage-pool-engine.js poolChooserForModel) asks it for EVERY start it
 * makes — a new conversation, a resume by hand, each conversation of a resume-all — and test-pool-tier-invariants drives this same entry
 * for every kind of start. With nobody paying on the default it is the release's own call: a start with no model family (and a
 * default the pool still lists) stays on the default (→ null), else decidePoolSwitch with `placing` = a family the start NAMED (a
 * hinted one is a guess: no spare-lane placing on it). On a PAYING default the placing law binds every start (`starting`): a cold spawn
 * has no turn to cut, so the settle bar (a bar for MOVES) gives it no reason to bill. A guessed or unknown family is judged FAIL
 * CLOSED: on the unprojected reading (`baseReadCache`, every bucket the guess could mean), no proving spawn on a guess; when no member
 * can serve that way, the default stands. THE PIN ROAD (主开发 r5067): a start that carries a `pin` is the pinned placement's (explicit:
 * a spawn has no warm or settle bar) — a pin that CAN serve is honoured as before, whatever it costs (the person's own choice); a pin
 * that cannot serve is no pin for the placing: on a paying default the pinned placement's automatic rules carry the start's mark
 * (`starting`, a guess judged fail closed on the bare reading) and keep `pinned` (never a spare lane); where the default does not pay,
 * they are the release's own. → the decision, or null (the default).
 */
function decideStart({ family = null, hinted = false, defaultStale = false, baseReadCache = null, pin = null, ...args } = {}) {
  // r5491 (A): the release's start stands wherever it leaves the start on no member that bills
  if (args.billing === 'never') { const rel = decideStart({ ...arguments[0], billing: 'allow' }); if (!answerBills(rel, args)) return rel; }
  const tiers0 = poolTiers({ creditsIds: args.creditsIds, payingIds: args.payingIds, overageIds: args.overageIds });
  const pays = tiers0.tierOf(args.currentId) === TIER_PAYING;
  if (pin) return decidePinnedPlacement({ ...args, pin, explicit: true, ...(pays ? { starting: true, ...(!family || hinted ? { autoReadCache: baseReadCache || args.readCache } : {}) } : {}) });
  // THE OWNER's SETTING (B-87fd (1), r5472): under «never» a start never stays on a default that bills by itself — a credits default past
  // its quota (or whose caps cannot be told) is asked as a paying one is: placed on a member that bills nothing, else the pool waits
  // (r5525, small: the SAME predicate as every other road — memberBills; a credits default whose reading cannot be read is a bill that
  // cannot be known: no start there under «never»)
  const bills = pays || (args.billing === 'never' && tiers0.tierOf(args.currentId) === TIER_CREDITS && memberBills(args.currentId, args));
  if (!family && !defaultStale && !bills) return null;
  const asked = args.billing === 'never' ? { releaseAsked: true } : null;   // r5491 (A): the release's start was asked above, and it bills
  if (bills && (!family || hinted)) return decidePoolSwitch({ ...args, ...asked, readCache: baseReadCache || args.readCache, proving: null, placing: false, starting: true });
  return decidePoolSwitch({ ...args, ...asked, placing: !hinted, starting: bills });
}

function rankPoolMembers({ members, readCache, nowSec, readLogin = null, creditsIds = null, payingIds = null, overageIds = null, priority = null, providerOf = null, fromProvider = null, billing = 'allow' }) {
  const out = [];
  // THE PROVIDER (q-053 P0b): the snapshot is a list of HOT re-points the device makes by itself — a member of another
  // provider is a COLD move (hotSwitchFor) the owner must allow, and a fallback-only member is never a reflex target, so
  // neither is ever in it, whatever the pool's crossProvider says. `providerOf` absent ⇒ byte-identical.
  const provOf = typeof providerOf === 'function' ? providerOf : null;
  // USAGE CREDITS (B-ad05): a member whose org bills pay-per-use past 100 %
  // ranks after EVERY member with quota left — the daemon's reflex walks this
  // list top-down, so it may only reach a credits member with nothing else.
  // B-87fd (1) (主开发 r4711 / r4744): a member BILLING PAID OVERAGE walks in a tier of its OWN — the tiers' order from poolTiers; the
  // avoid-overage setting's set (`overageIds`) is read as the decision reads it (B-d74f, r5239 (4)); the one order on every pool
  const tiers = poolTiers({ creditsIds, payingIds, overageIds });
  const last = [];
  const lastTier = new Map();   // row → { tier, live } — kept OFF the row (the snapshot's rows are the release's)
  for (const m of members) {
    // A ranked snapshot is a list of FUTURE switch targets (the live evict
    // path picks ranked[0]; the daemon's sealed-orders reflex walks it while
    // this server is unreachable, possibly hours later) — so the NEAR window
    // applies here too: never hand anyone a login that is about to die.
    if (readLogin && (!loginSwitchTarget(readLogin(m.id)) || memberLapsed(readLogin(m.id)))) continue; // a lapsed subscription is never ranked (its stale cache would win)
    if (provOf && (!sameProvider(fromProvider, provOf(m.id)) || fallbackOnlyOf(provOf(m.id)))) continue;
    const c = readCache(m.id);
    // r3136 (the reader table, r3230): a member whose reading cannot be told (the door's mark, or a file started again whose caps no
    // enumerating reading stated) is no FUTURE switch target either — the live evict path picks ranked[0], the device walks the list
    if (markedHeld(c)) continue;   // the decision's own predicate (r5279: one place)
    const r = accountRemaining(c, nowSec);
    const br = bucketRems(c, nowSec);
    const row = { id: m.id, name: m.name, eff: r.known ? r.remaining : UNKNOWN_REMAINING_PCT, deadline: weeklyDeadline(c, nowSec), loginPenalty: readLogin ? loginRank(readLogin(m.id)) : 0 };
    // a credits member serves past its quota, so the hard floor does not gate
    // it — it is simply the last resort
    const tier = tiers.tierOf(m.id);
    // THE OWNER's SETTING (B-87fd (1), r5472): under «never» the device's list holds no member that bills — no paying member, no credits
    // member past its quota (the device's reflex walks only members that bill nothing; with none it stops at the wall)
    if (billing === 'never' && (tier === TIER_PAYING || (tier === TIER_CREDITS && !servesNow(br)))) continue;
    if (tier !== TIER_QUOTA) { const x = tier === TIER_CREDITS ? { ...row, credits: true } : { ...row, paying: true }; lastTier.set(x, { tier, live: servesNow(br) }); last.push(x); continue; }   // B-87fd (1): a paying member serves past its quota too, billed — its own tier
    if (r.known && br.some((b) => b.remaining < THRESH[b.kind].hard)) continue;
    out.push(row);
  }
  const order = priorityOrder(priority); // manual priority orders the snapshot too (the device walks it top-down)
  out.sort(order);
  const keyOf = tiers.orderOf([...lastTier.values()]);
  last.sort((x, y) => (keyOf(lastTier.get(x)) - keyOf(lastTier.get(y))) || order(x, y));
  return out.concat(last);
}

// B-37f9: THE TEN-SECOND EVALUATION GATE FOR KICKS (PURE — the engine only applies it). A KICK (src/server/usage-pool-engine.js
// kickPoolEval: every usage record, and a few readings — a rate_limit_event, a reset credit's answer that no person pressed, a re-read probe, the codex
// fresh window, a workflow tailer, the ledger's added rows) evaluates a pool again at most once per EVAL_GATE_MS after the pool's
// LAST EVALUATION — any pass that got past the pool's own guards. Only kicks: every other caller (the 30 s tick, a walled turn's
// end, the codex cold wall, the pre-fire first decision, the ledger's catch-up, a compaction's end, a person's reset-credit press) owes its decision and is never
// held by it. Open when forced, with no evaluation yet, and on a clock stepped BACK (a negative age never shuts a pool for the
// minutes the clock moved).
const EVAL_GATE_MS = 10000;
function evalGateOpen({ now, last = 0, force = false } = {}) {
  const at = Number(last) || 0;
  if (force || !(at > 0)) return true;
  const age = Number(now) - at;
  return age < 0 || !(age < EVAL_GATE_MS);
}

// readLogin = (accountId) => loginState info (src/login-expiry.js) or null.
// OPTIONAL: omit it and every rule below is inert — this function decides
// exactly as it did before logins were readable.
// reserveFloorPct = the EDF RESERVE FLOOR (design-account-hardening D2,
// setting `pool.reserveFloorPct`, 15 by default at the engine). A member whose
// WEEKLY remaining is below it is not a VOLUNTARY switch/placement target —
// EDF's job is to drain the soonest-expiring window, and the measured result
// was one member driven 60% → 95% in 12.4 hours, i.e. the policy operating with
// no floor in exactly the band where its inputs are least trustworthy. 0 =
// inert, and the parameter defaults to 0 so every existing caller decides
// EXACTLY as it did before this input existed (the readLogin rule).
// overageIds = members currently billing PAID OVERAGE (D3c, setting
// `pool.avoidOverageMembers`, default off): with overage on, `utilization`
// stays under 1 while every token costs real money, so the EDF ranking
// actively PREFERS the account that is spending dollars.
// Both are rules about VOLUNTARY moves only: a hard-dead current member may
// still escape onto them (liveness beats efficiency — the 2026-08-11 lesson),
// and the verdict SAYS which bar it landed on.
// creditsIds = members whose org has USAGE CREDITS enabled (B-ad05, always on —
// `overageState(cache).mode === 'allowed'`): past 100 % such a member keeps
// serving on pay-per-use billing instead of stopping, and nothing in the
// stream says so until the bill. It ranks BELOW every member with quota left:
// never a voluntary target while any quota-bearing member exists, a LAST
// RESORT only when the current member is hard-dead and the alternative would
// be 'no-members' (below even the scraps — a dying login or a reserve-floor
// member still spends quota the owner already paid for). A pool PARKED on
// one (current member is a credits member with nowhere else to go) answers
// `on-credits` instead of 'no-members' so the engine can say it is billing,
// not that it is stuck. Omit it and every decision is byte-identical.
// warm = warmCache(…) of the conversation(s) this decision would move, or null
// (2026-09-22): a warm cache holds the PROACTIVE 'edf' jump — answered
// `none('warm-cache', {agoSec, ttlSec, wouldTo, wouldToName})`. With `warm.inTurn` (the
// conversationInTurn fact) it ALSO defers a SOFT-band exhaustion move of a
// conversation that is mid-turn — `none('warm-soft-defer', {…, softBucket})`,
// the move owed at its first stop; the HARD band and a dead login are decided
// exactly as before. Omit it ⇒ byte-identical.
// membership = the pool's CONFIGURED member ids (accounts.poolMembership — the
// explicit list, or every same-backend subscription for an implicit pool,
// whatever their login state), or null (2026-09-28, owner: "如果用到一半把账号从
// 池里排除，不会第一时间触发切走"). MEMBERSHIP IS A PLACEMENT FACT, NOT A CANDIDATE
// FILTER: a `currentId` the pool no longer lists is a HARD wall for this
// decision — `reason: 'not-a-member'`, `band: 'hard'`, every conversation moves
// NOW, warm or mid-turn, with no gain floor and past the no-data hold (a removed
// member's quota is beside the point: the owner took it out). No candidate left
// ⇒ the existing blocked outcomes say it (`notMember: {id}`). It is a SEPARATE
// input from `members` on purpose: `members` is the DECISION list (logged-in,
// auth-failure-filtered), so a signed-out current member is missing from it and
// must keep its own 'login-expired' verdict + re-login words. Omit it (or list
// the current member) ⇒ byte-identical.
// priority = the pool's MANUAL PRIORITY (ordered member ids; empty/null =
// automatic — byte-identical). The earliest usable member takes the placement:
// an exhausted one ⇒ the next (the move's reason stays the cause, 'exhausted',
// with `placedBy: 'priority'`); a HIGHER-priority member that can SETTLE again
// ⇒ `reason: 'priority-return'` — at the conversation's NEXT STOP, never
// mid-turn (`warm.inTurn` ⇒ `none('priority-hold', {wouldTo…})`, owed at the
// first stop the engine already re-decides on), and NOT held by the warm cache
// (the owner's 17:22 decision: automatic keeps EDF + the warm hold; manual
// priority returns at the next stop). Return needs SETTLE (every bucket over its
// hot bar + MIN_GAIN): a member that just fell under the hard bar cannot flap
// back on an estimate's wobble. The proactive EDF tier runs only between members
// of EQUAL priority rank (both unlisted) — a listed member is never left for EDF.
// placing = this decision PLACES a new conversation (the spawn chooser, nobody else, B-8a65):
// a usable default is left for a settleable member with less SPARE lane (`reason:
// 'spare-lane'`, see THE SPARE LANE). Omit it ⇒ byte-identical. A HOT pool's proactive pass
// moves an idle running conversation the same way, past SPARE_MOVE_MARGIN_PCT (S5).
function decidePoolSwitch({ currentId, members, readCache, nowSec, proactive = false, hot = proactive, pessimism = {}, exclude = null, readLogin = null, reserveFloorPct = 0, overageIds = null, creditsIds = null, payingIds = null, warm = null, membership = null, priority = null, placing = false, pinned = false, providerOf = null, conversationModel = null, crossProvider = 'never', offer = true, proving = null, marked = null, readReading = null, roster = null, held = null, starting = false, billing = 'allow', explain = false }) {
  // r5491 (A), THE SETTING's LAW: «never» acts ONLY WHERE A BILL WOULD OTHERWISE BE MADE. The release's own answer is asked first and
  // stands, byte for byte, wherever it lands, parks or leaves the conversation on no member that bills (answerBills); only where it
  // bills does «never» answer. A pool with no member that can bill is the release on every road
  // (`releaseAsked`: decideStart has asked the release's START already and it bills — the decision under it answers by «never» at once)
  if (billing === 'never' && !arguments[0].releaseAsked) { const ask = arguments[0], rel = decidePoolSwitch({ ...ask, billing: 'allow' }); if (!answerBills(rel, ask)) return rel; }
  const prioRank = priorityRankOf(priority);
  const never = billing === 'never';   // B-87fd (1), the owner's setting (主开发 r5472): the pool never lands on a member that bills by itself
  const order = priorityOrder(priority);
  const excluded = exclude && exclude.length ? new Set(exclude) : null;
  // r3136 (主开发 r3146) — A MEMBER HELD: its reading is a mark with no numbers ({ held: 'unread' }: the usage reading file could
  // not be read), or a file that STARTED AGAIN after torn bytes and whose caps no enumerating reading has stated yet. Never a
  // target, never a proving pick; a START on a held default goes to the best measured member that can settle; a running
  // conversation on it is judged as on any unknown member — but A WALL IS A FACT ABOUT THE MEMBER: a held current that walled
  // THIS conversation (`exclude`) leaves as from any walled member. One predicate for ANY held mark (B-6a92's reviewed rule, .417)
  // — and ON THE BELT TOO (B-6a92 r2923): the move carries `escape: 'held-walled'`, the per-session dwell belt's escape (a known
  // walled member passes it by its 0 %, a held one has no percent to show). The escape rides EVERY held cause, so the engine's
  // notice names the cause it has (r3630: heldWallWhy — the same-instant words only where the pool's same-instant test says so)
  // (restartedUnknown / markedHeld: the module's held predicates above — one place for the decision and both walks, r5279)
  // `held(id)` (B-6a92 r2688) is passed by TESTS only: no engine call passes it — the engine's hold reaches here as the reading's mark
  const isHeld = (id) => (typeof held === 'function' && !!held(id)) || markedHeld(readCache(id)) || (typeof readReading === 'function' && markedHeld(readReading(id)));
  const curHeldStart = !!placing && isHeld(currentId);
  const curHeldWalled = !!excluded && excluded.has(currentId) && isHeld(currentId);
  // B-6a92 (主开发 r2688 (2)): a member HELD on another account's weekly instant — its reading is the engine's mark { held:
  // 'same-instant' } (a held string, as above), or the caller's `held(id)`: the pool reads NONE for it (its file froze and may be the
  // other account's numbers). A START on it names that cause: held-same-instant (r2855; a file that cannot be read: held-unread)
  const sameInstant = (r) => !!(r && typeof r === 'object' && r.held === 'same-instant');
  const curHeldSame = curHeldStart && ((typeof held === 'function' && !!held(currentId)) || sameInstant(readCache(currentId)) || (typeof readReading === 'function' && sameInstant(readReading(currentId))));
  const notMember = membership != null && !(typeof membership.has === 'function' ? membership : new Set(membership)).has(currentId);
  // `explain` keeps the historical contract (null = no switch) for every
  // existing caller and test, while letting the engine ask WHY nothing
  // happened — a pool sitting on a dead account must not be silent.
  const none = (why, extra) => (explain ? { to: null, reason: why, ...extra, ...(notMember ? { notMember: { id: currentId } } : {}) } : null);
  // Which buckets are actually holding this decision back, by name — plus, as
  // a SEPARATE named output, the current member's own dead LOGIN.
  //
  // ROUND-3 VERIFIER: round 1 prepended the login label into `deadBuckets`,
  // and the engine renders that array as "spent: <list>" followed by the quota
  // remedy ("until a window resets, you add a member, …"). So the one wall the
  // user can actually clear in 30 seconds was reported as a spent quota bucket
  // and the word "re-login" never appeared — the mirror of the round-2 defect
  // where `all-logins-expired` could only ever describe the OTHER members
  // (loginBlocked skips the current one BY CONSTRUCTION). A login is not a
  // bucket: it does not heal on a timer and it has a different fix, so it gets
  // its own field and `deadBuckets`/`liveBuckets` stay a pure QUOTA sentence.
  //
  // ROUND-2 VERIFIER (2026-09-13 r2, reproduced): a HOT pool's `exhausted` is
  // the SOFT (hot-raised) bar while these two arrays were split on the HARD
  // one, so a genuinely blocked pool whose current member sits in the 3-5 %
  // band named NO bucket at all — `Pool "P": no member can serve it — out of
  // quota.` — and that band is the whole reason a hot pool exists (提前切).
  // It breaks the standing law that every blocked outcome must SPEAK with
  // named buckets, on the one shape the law was written for.
  //
  // So there are THREE bands, not two: `dead` (< hard, genuinely unusable),
  // `low` (>= hard but under the hot bar — usable, and the reason we want to
  // move), and `live` (real headroom). For a pool that is NOT hot `soft ===
  // hard`, so `lowBuckets` is empty and `liveBuckets` is exactly what it has
  // always been — cold decisions are byte-identical BY CONSTRUCTION.
  const pct = (b) => `${b.label} ${Math.round(b.remaining)}%`;
  const softLine = (b) => (hot ? THRESH[b.kind].hot : THRESH[b.kind].hard);
  const bucketDetail = (brs) => ({
    ...(readLogin && !loginUsable(login(currentId)) ? { fromLogin: loginWallPhrase(login(currentId)) } : {}),
    ...(readLogin && memberLapsed(login(currentId)) ? { fromLapsed: { since: Number(login(currentId).serve.since) || null } } : {}),
    deadBuckets: brs.filter((b) => b.remaining < THRESH[b.kind].hard).map(pct),
    lowBuckets: brs.filter((b) => b.remaining >= THRESH[b.kind].hard && b.remaining < softLine(b)).map(pct),
    liveBuckets: brs.filter((b) => b.remaining >= softLine(b)).map(pct),
  });
  // Login facts, asked at most once per member per decision. `login(id)` is
  // always a real info object so downstream predicates never branch on null.
  const login = (id) => (readLogin ? (readLogin(id) || { state: 'unknown' }) : { state: 'unknown' });
  const dock = (id, brs) => brs.map((b) => ({ ...b, remaining: Math.max(0, b.remaining - (pessimism[id] || 0)) }));
  const dockRem = (id, r) => (r.known ? { ...r, remaining: Math.max(0, r.remaining - (pessimism[id] || 0)) } : r);
  const curCache = readCache(currentId);
  const cur = dockRem(currentId, accountRemaining(curCache, nowSec)); // min% — display/scraps comparison
  const curDeadline = weeklyDeadline(curCache, nowSec);
  const curLane = spareLaneOf(curCache, nowSec); // undocked: pessimism docks CONSTRAINTS, a spare lane is none
  const curSpare = curLane ? curLane.remaining : null;
  // the view KEPT a lane of a known family = this conversation's OWN model-scoped cap (Fable today): it is the kind of
  // conversation the spare lanes are kept FOR, so a proactive spare move never cold-starts it (verify r1: owner Q2 moves
  // a NON-Fable conversation; a vendor's second lane — Sonnet, Opus — must not start moving Fable conversations)
  const curOwnLane = !!(curCache && Array.isArray(curCache.scopedWeekly) && curCache.scopedWeekly.some((b) => familyOfScopedBucket(b && b.name)));
  const curBr = dock(currentId, bucketRems(curCache, nowSec));
  const soft = (b) => b.remaining < (hot ? THRESH[b.kind].hot : THRESH[b.kind].hard);
  const dead = (b) => b.remaining < THRESH[b.kind].hard;
  // The CURRENT member's login is dead ⇒ it cannot serve another turn no
  // matter what its quota cache says (the quota reading was true and is now
  // irrelevant). Treated exactly like hard exhaustion: escape now, take
  // scraps if that is all there is — and SPEAK the login as a named bucket,
  // because "out of quota" would send the user to wait for a reset when the
  // fix is a 30-second re-login.
  const curLogin = login(currentId);
  // a LAPSED subscription cannot serve either — judged exactly like a dead login (escape now, past the
  // no-data hold and the gain floor), and named apart from it (reason 'subscription-lapsed')
  const curLapsed = memberLapsed(curLogin);
  const curLoginDead = !loginUsable(curLogin) || curLapsed;
  // Per-KIND thresholds (user-designed): what matters is ABSOLUTE headroom —
  // a weekly bucket at 88% still holds ~$200, a 5h bucket at 90% one long
  // turn. exhausted = ANY bucket under its kind's (hot-raised) threshold.
  // B-87fd (1) (THE OWNER's WORD, 主开发 r4668 «改成永远排最后»): a member BILLING PAID OVERAGE — the engine's in-use set, read from
  // the raw reading, handed ALWAYS (`payingIds`), and the bar's own set when pool.avoidOverageMembers is on (`overageIds`) — is never
  // preferred over a member with quota left: PAYING IS ITS OWN LAST TIER (主开发 r4711) — left out of every earlier tier, asked only when
  // the quota members, the scraps and the credits members cannot serve (a tier whose every row is spent is passed over).
  // A conversation already on one is judged SOFT-exhausted: it moves to a quota member that can settle by the soft band's own rules
  // (in a turn it is never cut: owed to its stop), with none to a credits member's PREPAID quota by the same rules (the ruling,
  // r4711), and with neither it stays ('healthy', the release's own answer). The setting decides only whether a verdict names the
  // bar (toOverage / overageBlocked).
  const tiers = poolTiers({ creditsIds, payingIds, overageIds });
  const curPaying = tiers.tierOf(currentId) === TIER_PAYING;
  // r4744 M2: «paying» in WHATEVER band its reading stands — a paying member in its soft band takes every paying path (the move to a
  // quota member that can settle, the prepaid move, the stays); only a member that can no longer serve leaves by the hard band
  const curPayingOnly = curPaying && !(notMember || curLoginDead || curHeldWalled || (cur.known && curBr.some(dead)));
  // RULE 5 (r4780): a paying member that still TAKES turns (past its quota too: it bills) — it stays quietly with nowhere better
  const curPayingTakes = curPaying && !(notMember || curLoginDead || curHeldWalled);
  const exhausted = notMember || curLoginDead || curHeldWalled || (cur.known && curBr.some(soft)) || curPaying;
  const hardDead = notMember || curLoginDead || curHeldWalled || (cur.known && curBr.some(dead));
  // No data on the current target → we cannot judge exhaustion; staying put is
  // safer than flapping on ignorance (the ledger will teach us eventually).
  // A DEAD LOGIN is not ignorance, so it overrides the no-data hold: the file
  // says this member cannot authenticate, which is a fact, not a gap.
  // (a manual priority keeps asking: a return to a higher-priority member is not
  // a judgement about the CURRENT member, so its missing data is no reason to stay)
  // THE PROVING SPAWN asks first (see PROVING_HOLD_MS): an unread default is itself a guess a spawn may prove, so the
  // hold is answered after that rule — the verdict is 'no-data' exactly as before when it picks nobody
  const provingOn = !!placing && !pinned && proving != null;
  // r4986: a START on a paying member whose numbers are unknown (B-6a92's held mark) is no ignorance to stay on — it pays by its raw
  // reading's own fact, and the placing law below binds every start, as it binds a start that named its family (curHeldStart)
  const noDataHold = !cur.known && !proactive && !curLoginDead && !notMember && !prioRank && !curHeldStart && !curHeldWalled && !(starting && curPayingTakes);
  if (noDataHold && !provingOn) return none('no-data');
  if (!exhausted && !proactive && !prioRank && !placing) return none('healthy', { fromRemaining: cur.known ? cur.remaining : null });

  // Rank candidates by EDF: known weekly deadline ascending; same deadline
  // (±60s) → MORE remaining first (equal-deadline order can't change total
  // utilization — both expire together — so optimize for fewer switches);
  // no-deadline candidates (unknown / reset-passed-fresh) rank last, ordered
  // by effective remaining (unknown = 50, the v2 rule).
  const ranked = [];
  // NEAR-window candidates, kept SEPARATE (round-2 verifier): they are barred
  // from every voluntary move, but a member with 20 min of login beats a
  // member with zero, so a HARD-DEAD current target may still fall back here.
  const nearRanked = [];
  let excludedN = 0;
  let quotaBlockedN = 0;   // dropped by the QUOTA gate — a different wall, a different sentence
  // …and NAMED (lane pool-silent-members R2): the count named nobody — at 12:56 PT three members out of quota were
  // dropped unnamed and the notice blamed the spending limits. Each row: the member + its spent buckets + their resets.
  const quotaBlocked = [];  // [{id, name, buckets: [{label, remaining, resetsAt}]}]
  const rejectedMembers = []; // [{id, name}] — `exclude` (they just refused THIS conversation), named too
  const spentOf = (m, brs) => ({ id: m.id, name: m.name, buckets: brs.filter(dead).map((b) => ({ label: b.label, remaining: Math.round(b.remaining), resetsAt: Number(b.resetsAt) || 0, ...(b.guess ? { guess: b.guess } : {}) })) });
  const loginBlocked = []; // [{id, name, state, msLeft}] — named, never a silently short list
  const lapsedBlocked = []; // [{id, name, since}] — subscription inactive: never a candidate, named apart from logins
  const reserveBlocked = []; // [{id, name, remaining}] — held back by the reserve floor (D2)
  const overageBlocked = []; // [{id, name}] — billing paid overage (D3c)
  const creditsHeld = [];    // [{id, name}] — usage credits enabled: pay-per-use past 100 % (B-ad05)
  const creditsRanked = [];  // the same members as rows — the LAST resort, after the scraps
  const payingRanked = [];   // B-87fd (1) r4711: members billing paid overage — a tier of their own, after the credits members
  const creditsSettle = new Set();   // r4744: the credits members a VOLUNTARY move may land on (the release's settle bar) — kept off the rows
  const floor = Number(reserveFloorPct) > 0 ? Number(reserveFloorPct) : 0;
  const overage = overageIds && (typeof overageIds.has === 'function' ? overageIds : new Set(overageIds));
  const credits = tiers.credits;
  const curCredits = tiers.tierOf(currentId) === TIER_CREDITS;
  // THE PROVIDER (q-053 P0b, the three rules above resolveModel). `crossRows` = members held APART from every ranking:
  // another provider's (a cold move, the model re-resolved) and fallback-only ones (no readings) — chosen only off a
  // hard wall, and then only under 'allow'; under 'never' the best other-provider one is the OFFER (`crossOffer`).
  const provOf = typeof providerOf === 'function' ? providerOf : null;
  const curProv = provOf ? provOf(currentId) : null;
  const xMode = crossProviderMode(crossProvider);
  const modelBlocked = []; // [{id, name, provider, providerId, model}] — cannot serve this conversation's model (rule 1)
  const crossRows = [];
  // THE RESET MARK's PROOF AT A START (主开发 r6978): a member the engine names in `marked` (a person's standing mark on a plan lane, no proof
  // of it out, the press's own gates passing) that its OLD reading bars — spent, or held by the reserve floor — is kept aside here for the
  // proving branch ALONE: one more guess for one spawn. Every other gate (sign-in, provider, credits, paying, this conversation's walls) binds it
  const markedRows = [];
  const markedOf = (id, li) => !!(marked && typeof marked.has === 'function' && marked.has(id)) && (!readLogin || loginSwitchTarget(li));
  for (const m of members) {
    if (m.id === currentId) continue;
    if (isHeld(m.id)) continue;   // r3136 / B-6a92: its reading cannot be told (unread, or held on another account's instant) — never a target
    if (excluded && excluded.has(m.id)) { excludedN++; rejectedMembers.push({ id: m.id, name: m.name }); continue; } // just rejected this session — not a candidate
    let xRow = null;
    if (provOf) {
      const p = provOf(m.id);
      const other = !sameProvider(curProv, p);
      // (B-d578 F2) a FALLBACK provider serves with its OWN models: the conversation's model re-resolved there, else the provider's
      // default model (the scene page: «model sonnet → router-1»); a provider with neither is no candidate (rule 1, unchanged)
      const toModel = other ? (resolveModel(p, conversationModel) ?? (fallbackOnlyOf(p) ? resolveModel(p, '') : null)) : null;
      if (other && toModel == null) { modelBlocked.push({ id: m.id, name: m.name, provider: providerLabel(p), providerId: providerKey(p), model: conversationModel || null }); continue; }
      if (other || fallbackOnlyOf(p)) xRow = { cross: other, provider: providerLabel(p), providerId: providerKey(p), toModel, fallbackOnly: fallbackOnlyOf(p) };
    }
    // LOGIN GATE (2026-09-07). Two different refusals, ORDERED so each member
    // is attributed to the wall that actually stops it:
    //   dead login  — it cannot serve anything, for anyone: out, now
    //   quota dead  — a real wall of its own, even with a perfect login
    //   near expiry — it serves its OWN conversations fine; moving a
    //                 conversation ONTO a login with <30min left just buys a
    //                 second outage, so it is a LAST-RESORT target only.
    const li = login(m.id);
    if (readLogin && memberLapsed(li)) { lapsedBlocked.push({ id: m.id, name: m.name, since: Number(li.serve.since) || null }); continue; }
    if (readLogin && !loginUsable(li)) { loginBlocked.push({ id: m.id, name: m.name, state: li.state, msLeft: li.msLeft ?? null }); continue; }
    const c = readCache(m.id);
    const r = dockRem(m.id, accountRemaining(c, nowSec));
    const br = dock(m.id, bucketRems(c, nowSec));
    const eff = r.known ? r.remaining : UNKNOWN_REMAINING_PCT;
    if (xRow) {
      // held APART (THE PROVIDER): never a voluntary or a scraps target; a spent one or a login about to die is no target at all
      if (r.known && br.some(dead)) { quotaBlockedN++; quotaBlocked.push(spentOf(m, br)); continue; }
      if (readLogin && !loginSwitchTarget(li)) { loginBlocked.push({ id: m.id, name: m.name, state: li.state, msLeft: li.msLeft ?? null }); continue; }
      crossRows.push({ id: m.id, name: m.name, eff, known: r.known, remaining: r.known ? r.remaining : null, deadline: weeklyDeadline(c, nowSec), loginPenalty: loginRank(li), spare: spareLaneRemaining(c, nowSec), ...xRow });
      continue;
    }
    // USAGE CREDITS (B-ad05): the hard floor does not gate this member — it
    // serves past its quota, billed — so it is kept OUT of every ranking and
    // held as the last resort, quota-holding rows first (a credits member
    // that still has quota is not billing yet).
    const tier = tiers.tierOf(m.id);
    if (tier === TIER_CREDITS) {
      creditsHeld.push({ id: m.id, name: m.name });
      // r4744 (the ruling): a move OFF a paying member is a voluntary one, so its credits target clears the release's settle bar
      if (r.known && br.length > 0 && br.every((b) => b.remaining >= THRESH[b.kind].hot + MIN_GAIN_PCT) && (!readLogin || loginSwitchTarget(li))) creditsSettle.add(m.id);   // r4986 (b): its sign-in gate as an ordinary target's
      creditsRanked.push({ id: m.id, name: m.name, eff, known: r.known, settleOk: false, remaining: r.known ? r.remaining : null, weeklyRemaining: weeklyRemaining(br), deadline: weeklyDeadline(c, nowSec), loginPenalty: loginRank(li), spare: spareLaneRemaining(c, nowSec), barredWhy: 'credits', dead: r.known && br.some(dead) });
      continue;
    }
    // B-87fd (1) r4711: PAYING IS ITS OWN LAST TIER — a member billing paid overage serves past its quota (billed per token): out of
    // every earlier tier, kept as rows of its own; the bar is NAMED only with the setting on
    if (tier === TIER_PAYING) {
      if (overage && overage.has(m.id)) overageBlocked.push({ id: m.id, name: m.name });
      payingRanked.push({ id: m.id, name: m.name, eff, known: r.known, settleOk: false, remaining: r.known ? r.remaining : null, weeklyRemaining: weeklyRemaining(br), deadline: weeklyDeadline(c, nowSec), loginPenalty: loginRank(li), spare: spareLaneRemaining(c, nowSec), barredWhy: 'overage', paying: true, dead: r.known && br.some(dead) });
      continue;
    }
    if (r.known && br.some(dead)) { quotaBlockedN++; quotaBlocked.push(spentOf(m, br)); if (markedOf(m.id, li)) markedRows.push({ id: m.id, name: m.name, remaining: r.known ? r.remaining : null }); continue; } // gated: some bucket below its hard floor — can't serve
    // settleOk: every bucket clears its kind's HOT threshold + margin — a
    // voluntary move must land somewhere that won't itself soft-exhaust
    // (the 2.266.1 oscillation guard, now per-kind)
    const settleOk = r.known && br.length > 0 && br.every((b) => b.remaining >= THRESH[b.kind].hot + MIN_GAIN_PCT);
    const wk = weeklyRemaining(br);
    const row = { id: m.id, name: m.name, eff, known: r.known, settleOk, remaining: r.known ? r.remaining : null, weeklyRemaining: wk, deadline: weeklyDeadline(c, nowSec), loginPenalty: loginRank(li), spare: spareLaneRemaining(c, nowSec) };
    if (readLogin && !loginSwitchTarget(li)) { loginBlocked.push({ id: m.id, name: m.name, state: li.state, msLeft: li.msLeft ?? null }); nearRanked.push({ ...row, barredWhy: 'login-near' }); continue; }
    // PAID OVERAGE (D3c) is no SCRAP any more (B-87fd (1)): it stands in its own tier above, after the credits members (r4711)
    // RESERVE FLOOR (D2). Only a MEASURED weekly reading may bar a member:
    // an unknown one is ignorance, and ignorance is never a claim.
    // r4903 (主开发's ruling, by the owner's word): QUOTA HELD IN RESERVE IS USED BEFORE DOLLARS — leaving a paying member, and placing a
    // new conversation while the default pays, pass no floor (the settle bar and «never in a turn» still bind a MOVE); elsewhere as it is
    if (floor > 0 && wk != null && wk < floor && !curPayingTakes) { reserveBlocked.push({ id: m.id, name: m.name, remaining: wk }); nearRanked.push({ ...row, barredWhy: 'reserve-floor' }); if (markedOf(m.id, li)) markedRows.push(row); continue; }
    ranked.push(row);
  }
  // B-87fd item (1), THE OWNER's SETTING (主开发 r5465 / r5472, «甲，但是这个行为应该是可以调整的»): a pool set to NEVER bill by itself — no
  // automatic road lands on a member that bills. The paying tier is never asked (a paying member bills every turn it takes), a credits
  // member past its quota never, another provider's paying member never; a credits member INSIDE its quota bills nothing there and
  // stays a candidate. What it passed over is NAMED (`billingBlocked`), so the words say the pool waits by its own setting
  const billingBlocked = [];
  if (never) {
    for (const r of payingRanked) billingBlocked.push({ id: r.id, name: r.name, why: 'paying' });
    payingRanked.length = 0;
    for (let k = creditsRanked.length - 1; k >= 0; k--) if (creditsRanked[k].dead) { billingBlocked.push({ id: creditsRanked[k].id, name: creditsRanked[k].name, why: 'credits-past-quota' }); creditsRanked.splice(k, 1); }
    for (let k = crossRows.length - 1; k >= 0; k--) if (tiers.tierOf(crossRows[k].id) === TIER_PAYING) { billingBlocked.push({ id: crossRows[k].id, name: crossRows[k].name, why: 'paying' }); crossRows.splice(k, 1); }
  }
  const billingDetail = () => (billingBlocked.length ? { billingBlocked, waitsBySetting: true } : {});
  // THE ROSTER (R2): a member the pool LISTS that the candidate list lacks — no credential the pooled CLI can read (a
  // wiped login, a token file a CLI it was never measured with cannot be handed) — is NAMED with the store's reason
  // (accounts.poolRoster's `why`), never absent from a verdict: 8 of 14 never reached this loop on 10-28
  // `roster` = the list, or a function returning it — read ONLY when a decision is blocked (a proactive scan that finds
  // nowhere better never pays for a second read of every member's login)
  // (acceptance r2) a member the candidates lack for the ENGINE's reason — refused by the vendor (401×2 / 403 / ban, the
  // 10-min mark the engine's roster carries as `why.code: 'auth-failed'`) — is its OWN bucket with its own words; a row the
  // store calls placeable that the candidates lack anyway is «left out of this decision», never «re-login»
  const rosterDetail = () => {
    let list = null;
    try { list = typeof roster === 'function' ? roster() : roster; } catch { list = null; }
    if (!Array.isArray(list)) return {};
    const candIds = new Set((members || []).map((m) => m && m.id));
    const unplaceable = [], authFailed = [];
    for (const r of list) {
      if (!r || !r.id || r.id === currentId || candIds.has(r.id)) continue;
      const why = r.why || (r.placeable ? { code: 'held-out' } : null);
      if (why && why.code === 'auth-failed') { const at = Number(why.at) || 0; authFailed.push({ id: r.id, name: r.name || r.id, at, agoMin: at ? Math.max(0, Math.floor((Number(nowSec) * 1000 - at) / 60000)) : null }); continue; }
      unplaceable.push({ id: r.id, name: r.name || r.id, why });
    }
    return { ...(unplaceable.length ? { unplaceable } : {}), ...(authFailed.length ? { authFailed } : {}) };
  };
  const barDetail = () => ({
    ...(quotaBlocked.length ? { quotaBlocked } : {}),
    ...(rejectedMembers.length ? { rejectedMembers } : {}),
    ...(reserveBlocked.length ? { reserveBlocked, reserveFloorPct: floor } : {}),
    ...(overageBlocked.length ? { overageBlocked } : {}),
    ...(creditsHeld.length ? { creditsHeld } : {}),
    ...(lapsedBlocked.length ? { lapsedBlocked } : {}),
    ...(modelBlocked.length ? { modelBlocked } : {}),
  });
  ranked.sort(order);
  // members with readings first, then the fallback-only ones; the pool's own order inside each
  crossRows.sort((x, y) => ((x.fallbackOnly ? 1 : 0) - (y.fallbackOnly ? 1 : 0)) || order(x, y));
  const crossOf = (r) => ({ id: r.id, name: r.name, from: providerLabel(curProv), fromId: providerKey(curProv), to: r.provider, toId: r.providerId, model: conversationModel || null, toModel: r.toModel, fallbackOnly: !!r.fallbackOnly });
  // UNDER 'never' THE OWNER'S CARD (rule 2): the current member cannot serve at all and only another provider can —
  // the blocked verdict below names the best one (readings first) as the offer; nothing moves
  // (`offer: false` — a decision with no conversation behind it, the pool DEFAULT: there is nobody to ask about)
  const offerRow = provOf && offer && hardDead && !placing && xMode !== 'allow' ? crossRows.find((r) => r.cross) : null;
  const crossDetail = () => (provOf ? {
    ...(offerRow ? { crossOffer: crossOf(offerRow) } : {}),
    ...(crossRows.length ? { crossHeld: crossRows.map((r) => ({ id: r.id, name: r.name, provider: r.provider, providerId: r.providerId, toModel: r.toModel, fallbackOnly: !!r.fallbackOnly, cross: !!r.cross })) } : {}),
  } : {});
  nearRanked.sort(order);
  creditsRanked.sort((x, y) => ((x.dead ? 1 : 0) - (y.dead ? 1 : 0)) || order(x, y));
  payingRanked.sort((x, y) => ((x.dead ? 1 : 0) - (y.dead ? 1 : 0)) || order(x, y));   // B-87fd (1) r4711: the paying tier, the release's own order
  // THE PROVING SPAWN (PROVING_HOLD_MS above). Candidates = the members every VOLUNTARY gate admitted (`ranked`: a usable
  // login not about to die, not lapsed, not rejected, this provider, not a credits / overage / reserve-floor member, no
  // bucket under its hard bar) + the default itself when it can serve. Judged on the READING (`readReading`, never the
  // estimator's overlay), on the decision's own clock.
  if (provingOn) {
    const nowMs = Number(nowSec) * 1000;
    const readingOf = (id) => (typeof readReading === 'function' ? readReading(id) : readCache(id));
    const held = (id) => { const at = Number(typeof proving.get === 'function' ? proving.get(id) : null) || 0; return at > 0 && nowMs - at < PROVING_HOLD_MS; };
    const curOk = !exhausted && !curCredits && !curPaying && !(provOf && fallbackOnlyOf(curProv));
    const unproven = [];
    const curMarked = !curOk && !notMember && !curLoginDead && !curCredits && !curPaying && !isHeld(currentId) && !(provOf && fallbackOnlyOf(curProv)) && markedOf(currentId, login(currentId));   // a person marked the default itself reset
    const cands = [...(curOk || curMarked ? [{ id: currentId, name: (members || []).find((m) => m && m.id === currentId)?.name || null, remaining: cur.known ? cur.remaining : null, ...(curMarked ? { marked: true } : {}) }] : []), ...ranked, ...markedRows.map((r) => ({ ...r, marked: true }))];
    // THE OWNER'S MANUAL PRIORITY WINS (主开发's ruling, r2): proving ranks only among the members the order leaves EQUAL —
    // the best rank any candidate holds; the top listed member being unproven is simply what the order says
    const topRank = prioRank && cands.length ? Math.min(...cands.map((r) => prioRank(r.id))) : null;
    for (const r of cands) {
      if (topRank != null && prioRank(r.id) !== topRank) continue;
      if (held(r.id)) continue;
      if (isHeld(r.id)) continue;   // r3136 / B-6a92: a held member is never proved (nothing it reads can be written; a same-instant row's readings are archived)
      const c = readingOf(r.id);
      const state = r.marked ? 'marked' : memberProofState(c, nowMs);   // a person's mark: its old reading is what the mark contests
      if (state === 'proven') continue;
      unproven.push({ r, state, readAt: state === 'unread' ? 0 : (Number(c && c.fetchedAt) || 0), c });
    }
    unproven.sort((x, y) => (x.readAt - y.readAt) || (String(x.r.id) < String(y.r.id) ? -1 : String(x.r.id) > String(y.r.id) ? 1 : 0));
    const pick = unproven[0];
    if (pick) {
      const w = pick.state === 'unread' || pick.state === 'marked' ? null : provingWindowOf(pick.c, nowMs);
      return { to: pick.r.id, toName: pick.r.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: pick.r.remaining ?? null, reason: 'proving',
        proving: { id: pick.r.id, name: pick.r.name || null, state: pick.state, readAt: pick.readAt || null, window: w, stay: pick.r.id === currentId } };
    }
    if (noDataHold) return none('no-data');
  }
  // ESCAPE SCRAPS (round-2 verifier, reproduced: current hard-dead on 5h, the
  // only quota-healthy member 20 min from its login deadline ⇒ round 1 refused
  // to move AT ALL, a strict availability regression vs the shipped code). The
  // NEAR window is a rule about VOLUNTARY moves; it must never pin a
  // conversation to a member that is ALREADY dead. Only when the current
  // target is hard-dead and nothing else is left.
  const usingScraps = !ranked.length && hardDead && nearRanked.length > 0;
  // THE LAST RESORT (B-ad05): only a hard-dead current member, only with no
  // quota-bearing candidate AND no scrap left — and never a hop between two
  // credits members that are both spent (that would be a re-point for nothing
  // on every tick: the current one already serves on credits).
  // B-87fd (1) (主开发 r4711 / r4744): the last-resort tiers are asked in the order poolTiers states for THESE rows — the credits tier,
  // then the paying tier; a tier whose every row is spent is passed over when the other holds a row that can serve now. Each keeps its
  // hop guard: never between two spent credits members (the release's), never onto a spent paying member from one (r4714)
  const lastResort = !ranked.length && !nearRanked.length && hardDead;
  const lastRows = [...creditsRanked.map((r) => ({ tier: TIER_CREDITS, live: !r.dead })), ...payingRanked.map((r) => ({ tier: TIER_PAYING, live: !r.dead }))];
  const keyOf = tiers.orderOf(lastRows);
  const bestKey = (t) => Math.min(...lastRows.filter((r) => r.tier === t).map(keyOf));
  // RULE 4 (主开发 r4780): a member billing past its quota — a credits member (the release's own guard) or a paying one that still takes
  // turns — leaves only for a tier holding a member that can serve now: never billed onto billed, WHICHEVER tiers (no ping-pong)
  const curBilling = curCredits || curPayingTakes;
  const creditsOk = creditsRanked.length > 0 && !(curBilling && creditsRanked[0].dead);
  const payingOk = payingRanked.length > 0 && !(curBilling && payingRanked[0].dead);
  const usingCredits = lastResort && creditsOk && !(payingOk && bestKey(TIER_PAYING) < bestKey(TIER_CREDITS));
  const usingPaying = lastResort && payingOk && !usingCredits;
  const pool = usingScraps ? nearRanked : usingCredits ? creditsRanked : usingPaying ? payingRanked : ranked;
  // B-87fd (1) THE RULING (主开发 r4711): a conversation already on a member BILLING PAID OVERAGE, with no quota member able to take it,
  // MOVES to a usage-credits member that still holds PREPAID quota — by the release's soft-band rules: in a turn it is never cut, the
  // move is owed to its stop (warm-soft-defer, the hold); at its stop it goes. A scrap alone (under the reserve floor, a dying login)
  // keeps it where it is, and so does a credits member whose prepaid quota is spent (a hop from billed to billed is for nothing).
  // THE BAR (主开发 r4744): the move is a VOLUNTARY one, so the credits target clears the release's SETTLE bar, exactly as a quota target
  // does — beside a member that cannot settle, in either tier, it stays (a move worth a few turns costs two broken caches)
  const prepaid = curPayingOnly ? (creditsRanked.find((r) => creditsSettle.has(r.id)) || null) : null;
  const toPrepaid = (r) => ((warm && warm.inTurn)
    ? none('warm-soft-defer', { agoSec: warm.agoSec, ttlSec: warm.ttlSec, wouldTo: r.id, wouldToName: r.name, band: 'soft', fromRemaining: cur.known ? cur.remaining : null, softBucket: null, paying: true, ...bucketDetail(curBr) })
    : { to: r.id, toName: r.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: r.remaining, reason: 'overage', band: 'soft', ...(prioRank ? { placedBy: 'priority', priorityRank: prioRank(r.id) < priority.length ? prioRank(r.id) + 1 : null } : {}) });
  // r4903 M2 (主开发's ruling): A NEW CONVERSATION HAS NOTHING TO LOSE — the settle bar is a bar for moving a RUNNING conversation (a
  // cache and a turn to lose). A new one is never placed on a paying default while an ordinary or a credits member can serve now,
  // whichever band: the ordinary members first (one that settles, else the most headroom read, as the hard band picks), then a usage-
  // credits member that holds quota
  // r4986 (主开发's ruling): A RESUME IS A START — the law binds EVERY start the chooser makes (`starting`, decideStart below), a new
  // conversation, a resume by hand, each of a resume-all, with a model or without; `placing` keeps its spare-lane meaning of the hint
  if ((placing || starting) && curPayingTakes && !hardDead) {
    const known = ranked.filter((r) => r.known);
    const pick = ranked.find((r) => r.settleOk) || (known.length ? known.reduce((x, y) => (y.eff > x.eff ? y : x)) : ranked[0]) || creditsRanked.find((r) => !r.dead && r.loginPenalty < 2) || null;   // r4986 (b): a credits member whose sign-in is about to die is no place to start, as an ordinary one
    if (pick) return { to: pick.id, toName: pick.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: pick.remaining, reason: 'overage', band: 'soft', ...(prioRank ? { placedBy: 'priority', priorityRank: prioRank(pick.id) < priority.length ? prioRank(pick.id) + 1 : null } : {}) };
  }
  if (!pool.length) {
    if (prepaid) return toPrepaid(prepaid);
    // THE OWNER's SETTING: a conversation already ON a member that bills (a paying member that takes turns, a credits member past its
    // quota), with no member that bills nothing able to take it, is never sent on there by itself: it STOPS after its turn and WAITS
    // (`pool-waits`) — parked on `holdTo`, the free member usable soonest (a walled ordinary member: its own wall, armed for the reset),
    // exactly as a removed member's hold; with none the engine stops it unparked. A person's own press is not bound by any of this
    if (never && !notMember && (curPayingTakes || (curCredits && cur.known && curBr.some(dead)))) {
      const cands = (members || []).filter((m) => m && m.id !== currentId);
      const refused = new Set([...(excluded || []), ...loginBlocked.map((x) => x.id), ...lapsedBlocked.map((x) => x.id), ...cands.filter((m) => isHeld(m.id)).map((m) => m.id)]);
      const holdTo = soonestUsableMember({ members: cands, readCache, nowSec, priority, creditsIds: credits, payingIds: tiers.paying, readLogin, providerOf: provOf, fromProvider: curProv, conversationModel, crossProvider: xMode, refused, billing: 'never' });
      // (the answer is whole even without `explain`: the chooser asks without it, and a start must never fall back on the member that bills)
      if (!explain) return { to: null, reason: 'pool-waits', holdTo, waitsBySetting: true };
      return none('pool-waits', { holdTo, refusedIds: refused.size ? [...refused].sort() : undefined, billingBlocked, waitsBySetting: true, fromRemaining: cur.known ? cur.remaining : null, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...bucketDetail(curBr) });
    }
    // B-87fd (1): a member billing paid overage with NOWHERE to go stays — the release's own answer for it (it read healthy there):
    // 'healthy' to an ordinary decision, 'no-better' to a proactive scan — never a «no member can serve it»
    if (curPayingTakes && !proactive && !prioRank && !placing) return none('healthy', { fromRemaining: cur.known ? cur.remaining : null });
    // A HEALTHY CURRENT MEMBER IS NEVER "NO MEMBER CAN SERVE IT" (2026-09-13).
    // On a HOT pool the candidate ranking runs PROACTIVELY — before anyone has
    // asked whether the current member is exhausted — so an empty candidate
    // list says nothing at all about whether this pool can serve a turn. The
    // 2026-09-13 storm printed `no member can serve it — out of quota (still
    // available: 5h 100%, 7d 69%, Fable 45%)` three times about a pool whose
    // CURRENT member was healthy on every bucket: those "still available"
    // numbers ARE that member's, and the owner read the notice exactly as it
    // is written ("有账号有 Fable 额度但总是提示没有了"). The same verdict fed
    // auto-resume's `noteNoPoolTarget` ("no usable member left").
    // 'all-rejected' is gated too: those members rejected THIS conversation,
    // which matters only when the one it is sitting on cannot serve it either.
    // So the three actionable refusals may only be claimed when the current
    // member is EXHAUSTED (soft or hard); otherwise this is an ordinary
    // proactive scan that found nowhere better — `no-better`, which the engine
    // renders as nothing at all.
    if (curPayingTakes) return none('no-better', { fromRemaining: cur.known ? cur.remaining : null, noBetter: true, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...bucketDetail(curBr) });   // B-87fd (1): a proactive scan on a paying member that found nowhere — the release's answer for it
    if (!exhausted) return none('no-better', { fromRemaining: cur.known ? cur.remaining : null, noBetter: true, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...bucketDetail(curBr) });
    // RULE 5 (r4780): a member that can still serve, beside paying members only (a voluntary move never lands on one), stays quietly —
    // never the pool's blocked verdict while a paying member takes turns
    if (!hardDead && payingRanked.length) return none('no-better', { fromRemaining: cur.known ? cur.remaining : null, noBetter: true, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...bucketDetail(curBr) });
    // THE PROVIDER, 'allow' (rule 2): nothing of this provider can take it and the current member cannot serve at all —
    // the COLD move to the held-apart member (another provider's: the model re-resolved; a fallback-only one: last)
    if (provOf && hardDead && !placing && xMode === 'allow' && crossRows.length) {
      const best = crossRows[0];
      return { to: best.id, toName: best.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: best.remaining, reason: notMember ? 'not-a-member' : curLapsed ? 'subscription-lapsed' : curLoginDead ? 'login-expired' : 'exhausted', band: 'hard', ...(best.cross ? { switchMode: 'cold' } : {}), cross: crossOf(best), ...(curHeldWalled ? { escape: 'held-walled' } : {}), ...(prioRank ? { placedBy: 'priority', priorityRank: prioRank(best.id) < priority.length ? prioRank(best.id) + 1 : null } : {}) };
    }
    // SPEAK which wall we hit. 'all-logins-expired' is its own reason because
    // it points at a completely different action from 'no-members' (re-login
    // now vs wait for a quota window) — the 2.313.0 named-bucket rule. It may
    // only be claimed when the login gate is the ONLY thing that emptied the
    // list: round 1 let ONE login-blocked member outrank any number of
    // quota-dead ones and then sent the user to re-login accounts whose
    // logins were fine (round-2 verifier).
    const lapsedOnly = lapsedBlocked.length && !quotaBlockedN; // a LAPSED subscription alone emptied the list (its own reason, its own words)
    let why = excludedN ? 'all-rejected' : (loginBlocked.length && !quotaBlockedN) ? 'all-logins-expired' : lapsedOnly ? 'all-lapsed' : 'no-members';
    // PARKED ON CREDITS (B-ad05): the current member is a credits member, so
    // "no member can serve it" is false — it serves, billed pay-per-use. Say
    // THAT (the engine notices it once per 6 h per (pool, member)) and never
    // feed auto-resume's "no usable member left" clause with it.
    if (why === 'no-members' && curCredits) why = 'on-credits';
    // RULE 5 (主开发 r4780): beside members that PAY, a credits member that stays (never billed onto billed) still serves on credits —
    // say THAT, whatever else emptied the list (a lapsed member, say); with nobody paying the line above is the release's
    if (curCredits && payingRanked.length && why !== 'all-rejected') why = 'on-credits';
    // THE OWNER'S DECISION (2026-09-28, "全B"): a conversation on a member the pool no longer LISTS, with
    // nobody to take it over, is NOT kept running on that member — whatever kind it is (a subscription, a
    // pay-per-use credits member). It STOPS after its current turn and waits at a wall (`removed-hold`):
    // the engine parks its link on `holdTo` — the listed member usable soonest (soonestUsableMember), whose
    // own wall it then meets — and arms the ONE continue a member wake delivers. `to` stays null (nobody can
    // serve it), `blockedWhy` keeps the sentence's own reason (all-rejected / all-logins-expired / …).
    if (notMember) {
      const listed = membership == null ? null : (typeof membership.has === 'function' ? membership : new Set(membership));
      // r5279 MUST 2: the hold's walk is handed what THIS decision refused — the members it just excluded (a refusal of this
      // conversation), the ones whose sign-in cannot serve (loginBlocked, lapsedBlocked), the held ones (isHeld) and the members its
      // billed-onto-billed guard turned down (rule 4: here every credits and paying row is past its quota beside a billing current) —
      // never parked on while a member it did not refuse is listed; with all of them refused the release's own park stands, so the
      // conversation never keeps running on the removed member (全B) and never moves onto a bill the release did not make
      const cands = (members || []).filter((m) => m && m.id !== currentId && (!listed || listed.has(m.id)));
      const refused = new Set([...(excluded || []), ...loginBlocked.map((x) => x.id), ...lapsedBlocked.map((x) => x.id), ...(!creditsOk ? creditsRanked.filter((r) => r.dead).map((r) => r.id) : []), ...(!payingOk ? payingRanked.filter((r) => r.dead).map((r) => r.id) : []), ...cands.filter((m) => isHeld(m.id)).map((m) => m.id)]);
      const holdTo = soonestUsableMember({ members: cands, readCache, nowSec, priority, creditsIds: credits, payingIds: tiers.paying, readLogin, providerOf: provOf, fromProvider: curProv, conversationModel, crossProvider: xMode, refused, billing });
      return none('removed-hold', { holdTo, refusedIds: refused.size ? [...refused].sort() : undefined, ...billingDetail(), blockedWhy: why, fromRemaining: cur.known ? cur.remaining : null, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...rosterDetail(), ...bucketDetail(curBr), ...crossDetail() });
    }
    return none(why, { fromRemaining: cur.known ? cur.remaining : null, excluded: excludedN || undefined, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...billingDetail(), ...(why === 'on-credits' ? { onCredits: { id: currentId }, billing: hardDead } : {}), ...barDetail(), ...rosterDetail(), ...bucketDetail(curBr), ...crossDetail() });
  }

  // What we are moving ONTO, when the only thing left was a dying login — the
  // move happens, and the notice has to say the login still needs renewing.
  // WHAT we are moving ONTO when the only thing left was barred from
  // voluntary moves — and WHICH bar it was, because the three have different
  // fixes: a dying login needs a re-login, a reserve-floor member needs the
  // floor raised or quota to reset, an overage member is costing real money.
  // the candidates that were there but not BETTER (R2: «the best other member is at 3%» named one, never the rest) —
  // scraps / credits rows are already named by their own bar
  const notBetterDetail = () => (!usingScraps && !usingCredits && !usingPaying && ranked.length ? { notBetter: ranked.map((r) => ({ id: r.id, name: r.name, remaining: r.known ? Math.round(r.remaining) : null })) } : {});
  const scrapsInfo = (pick) => {
    if (usingCredits) return { toCredits: { id: pick.id, name: pick.name, dead: !!pick.dead } };
    // B-87fd (1): the bar NAMED only with the setting on; the landing MARKED always (r4903 M3: a paying landing is no alternative to a prepaid reset credit)
    if (usingPaying) return { ...(overage && overage.has(pick.id) ? { toOverage: { id: pick.id, name: pick.name } } : {}), toPaying: { id: pick.id, name: pick.name } };
    if (!usingScraps) return {};
    if (pick.barredWhy === 'overage') return { toOverage: { id: pick.id, name: pick.name } };
    if (pick.barredWhy === 'reserve-floor') return { toReserve: { id: pick.id, name: pick.name, remaining: pick.weeklyRemaining ?? null } };
    return { toLoginNear: { id: pick.id, name: pick.name, ...(loginBlocked.find((b) => b.id === pick.id) || {}) } };
  };
  const bestSettle = pool.find((r) => r.settleOk) || null;
  // r3136 / B-6a92 (r2688 (2)): a START on a held default goes to the best measured member that can settle (never ranked below the
  // copy; with none it stays, as any unknown default)
  if (curHeldStart && bestSettle) return { to: bestSettle.id, toName: bestSettle.name, fromRemaining: null, toRemaining: bestSettle.remaining, reason: curHeldSame ? 'held-same-instant' : 'held-unread', ...(prioRank ? { placedBy: 'priority', priorityRank: prioRank(bestSettle.id) < priority.length ? prioRank(bestSettle.id) + 1 : null } : {}) };
  // which rule ORDERED the target (reporting — the notices say "(priority #2)"):
  // present only under a manual priority, so automatic verdicts are byte-identical
  const placed = (pick) => (prioRank ? { placedBy: 'priority', priorityRank: prioRank(pick.id) < priority.length ? prioRank(pick.id) + 1 : null } : {});
  // THE OWNER's SETTING (B-87fd (1), r5472): a conversation ON a member that bills (a paying member that takes turns, a credits member past
  // its quota), beside a member that bills nothing and can serve now, LEAVES — whatever the voluntary-move bars say (a bar keeps a cache
  // warm; under «never» staying is the bill). Never cut mid-turn: the move is owed to its stop
  if (never && !notMember && pool === ranked && ranked.length && (curPayingTakes || (curCredits && cur.known && curBr.some(dead)))) {
    const knownR = ranked.filter((r) => r.known);
    const to = bestSettle || (knownR.length ? knownR.reduce((x, y) => (y.eff > x.eff ? y : x)) : ranked[0]);
    if (warm && warm.inTurn) return none('warm-soft-defer', { agoSec: warm.agoSec, ttlSec: warm.ttlSec, wouldTo: to.id, wouldToName: to.name, band: 'soft', fromRemaining: cur.known ? cur.remaining : null, softBucket: null, paying: true, waitsBySetting: true, ...bucketDetail(curBr) });
    return { to: to.id, toName: to.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: to.remaining, reason: 'overage', band: 'soft', waitsBySetting: true, ...placed(to) };
  }
  if (exhausted) {
    if (hardDead) {
      // genuinely unusable — any meaningfully-better member beats staying,
      // even one below the settle bar (scraps > nothing)
      // LIVENESS BEATS EFFICIENCY once the current target is genuinely dead.
      // ranked[0] is the EDF pick — soonest weekly deadline — which is the
      // right policy while we still have a CHOICE about when to burn quota.
      // It is the wrong pick when we have none: a member whose window just
      // ROLLED has no known deadline and therefore sorts LAST by design, so a
      // fully-fresh account was invisible as an escape hatch and the pool
      // stayed locked on a dead one until the user hit a limit (real incident
      // 2026-08-11, reproduced from the reporter's own usage cache: current at
      // 0% with a 100%-on-every-bucket member present returned null for hot
      // AND cold). Prefer the EDF-first member that can actually SETTLE; with
      // none, take the most headroom rather than the soonest deadline.
      // "Most headroom" only means something when the headroom was MEASURED:
      // an unknown member carries the fabricated UNKNOWN_REMAINING_PCT, which
      // would otherwise beat every real reading and turn "escape the dead
      // account" into "jump onto ignorance" (caught by the anti-flap test).
      const knownRanked = pool.filter((r) => r.known);
      const best = bestSettle || (knownRanked.length ? knownRanked.reduce((x, y) => (y.eff > x.eff ? y : x)) : pool[0]);
      // The anti-flap floor compares REMAINING QUOTA, which is meaningless
      // when the reason we must leave is a dead LOGIN (and `cur.remaining` is
      // null when that member has no cache at all — `null + 3` is 3, so the
      // old expression would have silently blocked every escape from an
      // unread member). A dead login always leaves.
      // …and a credits member's capacity is not its quota (it serves past
      // 100 %), so the gain floor does not apply to the last resort either.
      // …and a member the pool no longer lists is not a place to STAY at any
      // gain (2026-09-28): its remaining quota is the owner's to withhold.
      // r4986 (a): the gate stays (a move worth a point or two would hop back), but a paying member that still takes turns is no blocked
      // pool — «no better», never the word that reads it blocked (RULE 5)
      if (!curLoginDead && !notMember && !usingCredits && !usingPaying && best.eff <= cur.remaining + MIN_GAIN_PCT) return none(curPayingTakes ? 'no-better' : 'stuck', { fromRemaining: cur.remaining, bestRemaining: best.remaining, bestName: best.name || best.id, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...rosterDetail(), ...notBetterDetail(), ...bucketDetail(curBr) });
      // `reason` says why we LEFT (it gates the dwell-belt exemption and the
      // notice); `toLoginNear` says what we could get. Collapsing the two into
      // one string would have made a login-expired escape onto a scrap lose
      // its 180s-belt exemption.
      // band 'hard': a bucket under its HARD bar or a dead login — every
      // conversation moves NOW, warm or mid-turn (the owner's rule below never
      // reaches this branch).
      // a member the pool no longer LISTS leaves first: membership is the fact the
      // owner changed, whatever its login or quota also say
      return { to: best.id, toName: best.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: best.remaining, reason: notMember ? 'not-a-member' : curLapsed ? 'subscription-lapsed' : curLoginDead ? 'login-expired' : 'exhausted', band: 'hard', ...(curHeldWalled ? { escape: 'held-walled' } : {}), ...scrapsInfo(best), ...placed(best) };
    }
    // soft-exhausted (only a hot-raised threshold tripped): still usable,
    // so only move somewhere that can actually SETTLE
    // B-87fd (1): a paying member with no quota member able to settle STAYS — the release's own answer for it ('healthy'), never a
    // «no member can settle» (the engine files that as a blocked pool)
    if (!bestSettle && prepaid) return toPrepaid(prepaid);   // B-87fd (1) the ruling: no quota member can settle — the prepaid credits member, at its stop
    if (!bestSettle && curPayingOnly) return !proactive && !prioRank && !placing ? none('healthy', { fromRemaining: cur.known ? cur.remaining : null }) : none('no-better', { fromRemaining: cur.known ? cur.remaining : null, noBetter: true });
    if (!bestSettle && payingRanked.length) return none('no-better', { fromRemaining: cur.known ? cur.remaining : null, noBetter: true, ...bucketDetail(curBr) });   // RULE 5 (r4780): it can still serve; nobody settles; a paying member takes turns
    if (!bestSettle) return none('no-settleable', { fromRemaining: cur.known ? cur.remaining : null, loginBlocked: loginBlocked.length ? loginBlocked : undefined, ...barDetail(), ...rosterDetail(), ...notBetterDetail(), ...bucketDetail(curBr) });
    // THE FIRST STOP (2026-09-22, owner: "软耗尽的话 热对话切走时机晚一点，普通10%，热对话
    // 的话就5%这样。如果一个对话到达了冷对话切走的标准但还热着，就在停下来的第一时间切走。").
    // The soft band is still USABLE, so a conversation that is mid-turn with a
    // warm cache is not cut over mid-turn (the re-point cold-starts it): the move
    // is DEFERRED to its first stop — the engine re-decides at the turn boundary,
    // when `inTurn` is false and this branch returns the move (a cache still warm
    // at that instant is accepted). A cold conversation, or one not in a turn,
    // moves at once; the HARD band above never defers.
    // B-87fd (1) r4696 M2: leaving a PAYING member is a voluntary move the release never made on a cold pool — it waits for the
    // conversation's STOP like the priority return (held on «in a turn» alone, never on the cache's warmth): never cut mid-turn
    if (warm && warm.inTurn && (warm.warm || curPayingOnly)) {
      const tripped = curBr.filter(soft).sort((x, y) => (x.remaining - THRESH[x.kind].hot) - (y.remaining - THRESH[y.kind].hot))[0];
      return none('warm-soft-defer', {
        agoSec: warm.agoSec, ttlSec: warm.ttlSec, wouldTo: bestSettle.id, wouldToName: bestSettle.name, band: 'soft',
        fromRemaining: cur.known ? cur.remaining : null,
        softBucket: tripped ? { label: tripped.label, kind: tripped.kind, remaining: Math.round(tripped.remaining), hot: THRESH[tripped.kind].hot, hard: THRESH[tripped.kind].hard } : null,
        ...(curPayingOnly ? { paying: true } : {}),   // B-87fd (1): the soft band's reason is the member's paid overage
        ...bucketDetail(curBr),
      });
    }
    return { to: bestSettle.id, toName: bestSettle.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: bestSettle.remaining, reason: curPayingOnly ? 'overage' : 'exhausted', band: 'soft', ...placed(bestSettle) };
  }
  // THE PRIORITY RETURN (manual priority): the current member is usable, and a
  // member the owner ranked HIGHER can settle again (its window reset, a re-login,
  // a reset credit, a member wake) ⇒ back to it — at the conversation's next stop
  // (mid-turn ⇒ owed: 'priority-hold'), never held by the warm cache.
  if (prioRank && bestSettle && prioRank(bestSettle.id) < prioRank(currentId)) {
    const rank = prioRank(bestSettle.id) + 1;
    if (warm && warm.inTurn) return none('priority-hold', { wouldTo: bestSettle.id, wouldToName: bestSettle.name, priorityRank: rank, fromRemaining: cur.known ? cur.remaining : null });
    return { to: bestSettle.id, toName: bestSettle.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: bestSettle.remaining, reason: 'priority-return', placedBy: 'priority', priorityRank: rank };
  }
  // THE SPARE LANE (B-8a65). `spareGain` = how much more spare lane the current member holds than
  // the first member that can SETTLE (the order above already put the least-spare first) — between
  // members of EQUAL priority rank only; exhaustion and the priority return were answered first.
  //  · A SPAWN (`placing`, the chooser only) is a FREE placement — nothing warm, nothing to restart —
  //    so any gain takes it there (an unknown default reads rich). No margin: a spawn decides once.
  //  · A RUNNING conversation on a HOT pool (owner 2026-10-03, Q2 = yes — 「Opus 便宜」) moves too,
  //    but each move cold-starts it: only off a MEASURED spare lane (a cold start is never bought
  //    on ignorance), only for a gain over SPARE_MOVE_MARGIN_PCT, and only once it is idle — a warm
  //    cache holds it ('warm-cache'), a turn in flight holds it ('spare-hold'); asked again next cycle.
  //    A conversation whose view sets nothing aside (Fable, an unknown model, a standing reroute)
  //    has no spare lane anywhere, so this tier never moves it.
  const spareGain = bestSettle && (!prioRank || prioRank(currentId) === prioRank(bestSettle.id)) ? (curSpare ?? 100) - (bestSettle.spare ?? 100) : 0;
  const spareMove = () => ({ to: bestSettle.id, toName: bestSettle.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: bestSettle.remaining, reason: 'spare-lane', spareLane: { label: curLane ? curLane.name : null, from: curSpare, to: bestSettle.spare ?? null } });
  //    An UNKNOWN default (no spare reading) is no claim either way (verify r1): a spawn leaves it only for a member whose
  //    spare lane is MEASURED spent — under its hot bar, where that lane's own conversations would leave it anyway.
  const spareClaim = curSpare != null || (bestSettle != null && bestSettle.spare != null && bestSettle.spare < THRESH.weekly.hot);
  if (placing && spareGain > 0 && spareClaim) return spareMove();
  //    Never a PINNED conversation waiting off its pin (`pinned`, verify r1): the owner chose its member.
  if (proactive && !pinned && !curOwnLane && curSpare != null && spareGain > SPARE_MOVE_MARGIN_PCT) {
    if (warm && (warm.warm || warm.inTurn)) return none(warm.warm ? 'warm-cache' : 'spare-hold', { agoSec: warm.agoSec, ttlSec: warm.ttlSec, ...(warm.inFlight ? { inFlight: true } : {}), wouldTo: bestSettle.id, wouldToName: bestSettle.name, why: 'spare-lane' });
    return spareMove();
  }
  // Proactive tier (hot pools): jump to a strictly-sooner KNOWN deadline —
  // drain the soonest-expiring quota while the current target's keeps. Never
  // jump onto unknown data, never without a real deadline margin, and never
  // onto a member below the settle bar (the oscillation guard above).
  // …under a manual priority only between members of EQUAL rank (both unlisted):
  // a member the owner listed is never left for a sooner deadline
  // …and never onto MORE spare lane (B-8a65: the spare lane outranks the deadline — a conversation the
  // spare tier moved off a rich member is not dragged back by perishability; rows without one tie)
  if (proactive && bestSettle && bestSettle.deadline != null && curDeadline != null && bestSettle.known
      && curDeadline - bestSettle.deadline > PROACTIVE_MARGIN_SEC && (bestSettle.spare ?? 100) <= (curSpare ?? 100) && (!prioRank || prioRank(bestSettle.id) === prioRank(currentId))) {
    // …and never while the conversation's prompt cache is still warm: the jump
    // is VOLUNTARY, and a re-point cold-starts it (THE WARM CACHE, above). The
    // pool asks again next cycle; the cache goes cold on its own.
    if (warm && warm.warm) return none('warm-cache', { agoSec: warm.agoSec, ttlSec: warm.ttlSec, ...(warm.inFlight ? { inFlight: true } : {}), wouldTo: bestSettle.id, wouldToName: bestSettle.name });
    return { to: bestSettle.id, toName: bestSettle.name, fromRemaining: cur.known ? cur.remaining : null, toRemaining: bestSettle.remaining, reason: 'edf' };
  }
  return none('hold', { fromRemaining: cur.known ? cur.remaining : null });
}

/**
 * decidePinnedPlacement(opts) — THE CONVERSATION'S PIN (2026-09-28, owner: "你可以加一个
 * 手动overwrite这个会话的池对象选择功能…如果选择某个具体账号，那在这个账号耗尽之前就pin在这个账号
 * 下，刷新后也优先切到这个账号"). A pin is a PREFERENCE WITH AUTHORITY for ONE conversation
 * (the owner's 17:22 framing: a length-1 manual priority): PRECEDENCE — conversation pin >
 * pool priority order > automatic. `pin` = a member id (or {memberId}); null/absent ⇒
 * returns null and the caller decides exactly as before (decidePoolSwitch, byte-identical).
 *
 * The pinned member CAN SERVE (to stay) unless, in this order, it is NAMED:
 *   'pin-member-unknown'   not in the pool's membership (removed), or not a candidate
 *                          while its login reads usable (auth-failing)
 *   'pin-member-excluded'  it just refused THIS conversation (the caller's `exclude`)
 *   'pin-login-dead'       its login cannot serve a turn (signed out / expired — a member
 *                          the candidate list lacks for that reason included)
 *   'pin-exhausted'        a bucket of the conversation's family view under its HARD bar
 *   'pin-recovering'       (engine return only) over its hard bar but not yet SETTLED — it is not out
 *                          of quota; the automatic rules keep the conversation until it settles
 * Usable ⇒ on it: `{to:null, reason:'pin'}` — it STAYS, the soft band included (no EDF,
 * no most-remaining, no warm hold: nothing automatic decides a pinned conversation);
 * elsewhere + `explicit` (the owner's act, the route) ⇒ `{to: pin, reason:'pin'}` NOW,
 * mid-turn included (a manual choice is never held); elsewhere by the engine ⇒ a RETURN,
 * which needs the pin to SETTLE (every bucket over its hot bar + MIN_GAIN, a login that is
 * not about to die — the hysteresis that stops a flap on an estimate's wobble) ⇒
 * `{to: pin, reason:'pin-return', fromRemaining}` at the conversation's first stop, mid-turn ⇒
 * `{to:null, reason:'pin-hold', why:'pin-mid-turn', wouldTo}` — unless the member it runs on
 * is a WALL (removed / login dead / under its hard bar): then the return is an escape, NOW,
 * `{…'pin-return', band:'hard', escape:<why>}`; not yet settled ⇒ as if exhausted (the
 * automatic rules run, the pin waits).
 * Cannot serve ⇒ TODAY'S AUTOMATIC RULES (decidePoolSwitch with every input — priority
 * included — on `autoReadCache || readCache`) and the pin STAYS: `{…auto verdict,
 * reason:'pin-exhausted', autoReason: <auto's own reason>, pinWhy}` — the caller acts on
 * `autoReason` exactly as it acts on an unpinned verdict. Every verdict carries `pinned`
 * + `pinnedName`.
 */
function decidePinnedPlacement(opts = {}) {
  const { pin, currentId, members = [], readCache, nowSec, warm = null, readLogin = null, exclude = null, pessimism = {}, membership = null, explicit = false, autoReadCache = null, providerOf = null, conversationModel = null } = opts;
  const pinId = typeof pin === 'string' ? pin : (pin && typeof pin === 'object' && typeof pin.memberId === 'string' ? pin.memberId : null);
  if (!pinId) return null;
  const m = (members || []).find((x) => x && x.id === pinId) || null;
  const pinnedName = m ? m.name : pinId;
  // r5525 (1) / r5570 N4, A PERSON's PIN IS A PERSON's ACT — AND NOTHING MORE: under «never», a pin onto a member the pool lists that bills
  // (memberBills) keeps the release's OWN PIN ANSWER (the conversation stays on, returns to, or starts on its pin: the press said the money
  // first, r5294 / r5333). Any other answer — the pin cannot serve and the release would move it elsewhere — falls back under the pool's
  // real field: the pool never moves or starts a conversation on a member that bills which the person did not choose
  if (opts.billing === 'never' && !opts.pinAsked && m && (membership == null || (typeof membership.has === 'function' ? membership.has(pinId) : membership.includes(pinId))) && memberBills(pinId, opts)) {
    const rel = decidePinnedPlacement({ ...opts, billing: 'allow' });
    if (rel && (rel.to === pinId || (!rel.to && currentId === pinId))) return rel;
    return decidePinnedPlacement({ ...opts, pinAsked: true });
  }
  // THE PROVIDER (q-053 P0b): a pin of ANOTHER provider than the member the conversation runs on is the owner's own
  // choice (never a silent move) — but a COLD one, and only when that provider serves the conversation's model
  // (re-resolved; none ⇒ 'pin-model-not-served', named, and the automatic rules keep it)
  const provOf = typeof providerOf === 'function' ? providerOf : null;
  const pinProv = provOf ? provOf(pinId) : null;
  const pinOther = !!provOf && !!currentId && !sameProvider(provOf(currentId), pinProv);
  const pinModel = pinOther ? resolveModel(pinProv, conversationModel) : null;
  const pinCross = pinOther && pinModel != null ? { cross: { id: pinId, name: m ? m.name : pinId, from: providerLabel(provOf(currentId)), fromId: providerKey(provOf(currentId)), to: providerLabel(pinProv), toId: providerKey(pinProv), model: conversationModel || null, toModel: pinModel, fallbackOnly: fallbackOnlyOf(pinProv) }, switchMode: 'cold' } : {};
  const base = { pinned: pinId, pinnedName };
  const inMembership = membership == null || (typeof membership.has === 'function' ? membership.has(pinId) : membership.includes(pinId));
  const li = readLogin ? (readLogin(pinId) || { state: 'unknown' }) : { state: 'unknown' };
  const c = readCache(pinId);
  const r = accountRemaining(c, nowSec);
  const br = bucketRems(c, nowSec).map((b) => ({ ...b, remaining: Math.max(0, b.remaining - ((pessimism && pessimism[pinId]) || 0)) }));
  let why = null;
  // (a member the pool LISTS but the candidate list lacks is usually signed out — the candidates are
  // the logged-in ones — and a login that cannot serve is named as that, never as "unknown": verify r1)
  if (!inMembership) why = 'pin-member-unknown';
  else if (!m) why = readLogin && !loginUsable(li) ? 'pin-login-dead' : 'pin-member-unknown';
  else if (exclude && exclude.includes(pinId)) why = 'pin-member-excluded';
  else if (readLogin && memberLapsed(li)) why = 'pin-lapsed';
  else if (readLogin && !loginUsable(li)) why = 'pin-login-dead';
  else if (r.known && br.some((b) => b.remaining < THRESH[b.kind].hard)) why = 'pin-exhausted';
  else if (pinOther && pinModel == null) why = 'pin-model-not-served';
  if (!why) {
    if (currentId === pinId) return { to: null, reason: 'pin', held: true, ...base };
    if (explicit) return { to: pinId, toName: pinnedName, fromRemaining: null, toRemaining: r.known ? r.remaining : null, reason: 'pin', ...pinCross, ...base };
    const settled = r.known && br.length > 0 && br.every((b) => b.remaining >= THRESH[b.kind].hot + MIN_GAIN_PCT) && (!readLogin || loginSwitchTarget(li));
    if (settled) {
      // `fromRemaining` = what the member the conversation RUNS ON has left (verify r1): the
      // caller's dwell belt applies to a return like to every voluntary move — a pin whose
      // reading wobbles across its bars must not cold-start the conversation on every
      // evaluation — and exempts a move off a member under the hard bar, which this names
      const fc = currentId ? readCache(currentId) : null;
      const fr = accountRemaining(fc, nowSec);
      const dockCur = (pessimism && pessimism[currentId]) || 0;
      const fromRemaining = fr.known ? Math.max(0, fr.remaining - dockCur) : null;
      // A WALL IS A WALL FOR A PINNED CONVERSATION TOO (verify r1): the member it runs on is no
      // longer a member, cannot sign in, or has a bucket under its HARD bar (decidePoolSwitch's
      // own `hardDead`, the same three facts) ⇒ the return is an ESCAPE — NOW, mid-turn included,
      // on a pool that restarts to move as well. The return verdict used to pre-empt the automatic
      // rules here: mid-turn it answered 'pin-hold' and the turn ran into the wall; on a pool
      // without hot switching it was skipped and the conversation sat on the spent member.
      const curGone = !!currentId && membership != null && !(typeof membership.has === 'function' ? membership.has(currentId) : membership.includes(currentId));
      const curLapsed = !!currentId && !!readLogin && memberLapsed(readLogin(currentId));
      const curLoginDead = !!currentId && !!readLogin && !loginUsable(readLogin(currentId) || { state: 'unknown' });
      const curSpent = !!currentId && fr.known && bucketRems(fc, nowSec).some((b) => Math.max(0, b.remaining - dockCur) < THRESH[b.kind].hard);
      const escape = curGone ? 'not-a-member' : curLapsed ? 'subscription-lapsed' : curLoginDead ? 'login-expired' : curSpent ? 'exhausted' : null;
      if (escape) return { to: pinId, toName: pinnedName, fromRemaining, toRemaining: r.remaining, reason: 'pin-return', band: 'hard', escape, ...pinCross, ...base };
      if (warm && warm.inTurn) return { to: null, reason: 'pin-hold', why: 'pin-mid-turn', wouldTo: pinId, wouldToName: pinnedName, ...base };
      return { to: pinId, toName: pinnedName, fromRemaining, toRemaining: r.remaining, reason: 'pin-return', ...pinCross, ...base };
    }
    why = 'pin-recovering'; // can serve, but has not recovered enough to be RETURNED to — the automatic rules keep it for now (named apart from 'pin-exhausted': it is NOT out of quota, verify r2)
  }
  // (`pinned`: the automatic rules may carry it over a wall or a deadline, never for a spare lane — verify r1, B-8a65)
  const auto = decidePoolSwitch({ ...opts, readCache: autoReadCache || readCache, pinned: true, explain: true });
  return { ...(auto || { to: null, reason: 'hold' }), reason: 'pin-exhausted', autoReason: auto ? auto.reason : 'hold', pinWhy: why, ...base };
}

/**
 * soonestUsableMember({members, readCache, nowSec, priority, creditsIds}) — THE DEFAULT'S FALLBACK
 * (verify r2 of lane-pool-pin). The pool DEFAULT sits on a member the pool no longer lists and NO
 * member can take it over (the removal verdict found nobody). The default is where a NEW conversation
 * starts, so it must still name a member the pool LISTS — and the pick is a DECISION, never the
 * list's first entry (the store's no-engine fallback): the member usable SOONEST by the pool's own
 * hard bars (a reading that says usable, or no reading at all ⇒ now; else the reset its blocking
 * buckets wait for — `quotaVerdict(…, {tier:'hard'}).blockedUntil`, grace included; no stated reset
 * ⇒ last), then the owner's priority order, then the member-list order — inside RULE 3's ONE ORDER (poolTiers; on every pool since
 * B-d74f, 主开发 r5239): an ordinary member that can serve now first, then a usage-credits member that can (B-ad05: it bills only past
 * its quota), then a paying one (B-87fd (1), `payingIds`); then the credits and paying members billing past their quota; a walled
 * ordinary member last — EXCEPT where nobody pays and no candidate can serve now (r5252, reading B): there the release's own park, a
 * walled ordinary member before a credits member billing past its quota. `members` = the caller's candidates
 * (logged-in members the pool lists, the member being left excluded); `refused` (r5279 MUST 2, the removed-member hold) = the ones
 * the caller's decision refused: they come after every other candidate, the release's park among themselves. → id | null
 */
function soonestUsableMember({ members, readCache, nowSec, priority = null, creditsIds = null, payingIds = null, overageIds = null, readLogin = null, providerOf = null, fromProvider = null, conversationModel = null, crossProvider = 'never', refused = null, billing = 'allow' } = {}) {
  const rank = priorityRankOf(priority);
  const refusedSet = refused && (typeof refused.has === 'function' ? refused : new Set(refused));
  // THE PROVIDER (q-053 P0b): parking is a placement too — under 'never' never on another provider or a fallback-only
  // member; under 'allow' only one that serves the conversation's model, after every member of the same provider
  // (fallback-only last). `providerOf` absent ⇒ byte-identical.
  const provOf = typeof providerOf === 'function' ? providerOf : null;
  const xMode = crossProviderMode(crossProvider);
  const apart = (id) => {
    if (!provOf) return 0;
    const p = provOf(id);
    const other = !sameProvider(fromProvider, p);
    if ((other || fallbackOnlyOf(p)) && xMode !== 'allow') return -1;
    if (other && resolveModel(p, conversationModel) == null) return -1;
    return fallbackOnlyOf(p) ? 2 : other ? 1 : 0;
  };
  // a LAPSED subscription (verify r1 ④, r2 ①) is NEVER a pick — removing the default must never park the pool (and every
  // NEW conversation) on it; every candidate lapsed ⇒ null, exactly like a pool whose candidates are all signed out
  const lapsed = (id) => !!(readLogin && memberLapsed(readLogin(id)));
  const tiers = poolTiers({ creditsIds, payingIds, overageIds });   // B-87fd (1) (主开发 r4711 / r4744): the tiers' order, from the one place; the setting's set read as the decision reads it, and rule 3's one order on every pool (B-d74f, r5239)
  const rows = [];
  (members || []).forEach((m, i) => {
    if (!m || typeof m.id !== 'string' || lapsed(m.id)) return;
    const ap = apart(m.id);
    if (ap < 0) return;
    const rd = readCache(m.id);
    if (rd && typeof rd === 'object' && typeof rd.held === 'string') return;   // r3136 / B-6a92 (r2855): never parked on a member whose reading cannot be told (unread, or held on another account's instant)
    const v = quotaVerdict(rd, nowSec, { tier: 'hard' });
    const at = v.usable === false ? (v.blockedUntil || Infinity) : 0;
    // r5279: a reading whose caps cannot be told (MUST 1), and a sign-in that cannot serve (the decision's loginBlocked; a lapsed one never
    // reaches here), stay rows — a lone candidate is still the park — but neither is ever «can serve now»: the walk never goes where the
    // decision refuses or cannot know
    const li = readLogin ? (readLogin(m.id) || { state: 'unknown' }) : null;
    const tier = tiers.tierOf(m.id), signDead = !!(li && !loginUsable(li));
    // r5331 (MUST B): WHAT A ROW COSTS decides where a row that cannot be read stands. A credits or paying member whose caps cannot be
    // told (the decision's own held predicate: the stub, a spent reading over it) may be past its quota: never «can serve now», keyed as
    // one past its quota. An ordinary member that cannot be read, and any member whose sign-in cannot serve, bills nothing: never «can
    // serve now», but before every row that bills — the release's park stands against a bill (a lane's change never newly parks the
    // default on a billing member, r5252). No reading at all is what the decision takes it for (a candidate: its dead test needs one)
    const costUnknown = tier !== TIER_QUOTA && !signDead && restartedUnknown(rd);
    const freeUnknown = !costUnknown && at === 0 && (signDead || restartedUnknown(rd));
    const costs = !signDead && (tier === TIER_PAYING || (tier === TIER_CREDITS && (costUnknown || at !== 0)));
    rows.push({ id: m.id, at, tier, rank: rank ? rank(m.id) : 0, i, ap, costUnknown, freeUnknown, costs, signDead, unread: restartedUnknown(rd), ref: !!(refusedSet && refusedSet.has(m.id)) });
  });
  // THE OWNER's SETTING (B-87fd (1), r5472): under «never» no park lands on a member that bills (a paying member, a credits member past its
  // quota or whose bill cannot be known) — the release's park, the walled ordinary member that resets soonest; with none, nobody
  // r5491 (A): the release's own park stands wherever it is a member that bills nothing (the rows below it never move its pick)
  if (billing === 'never') { const relId = soonestUsableMember({ ...arguments[0], billing: 'allow' }); const rr = rows.find((r) => r.id === relId); if (!rr || !rr.costs) return relId; }
  if (billing === 'never') for (let k = rows.length - 1; k >= 0; k--) if (rows[k].costs) rows.splice(k, 1);
  for (const r of rows) r.live = r.at === 0 && !r.costUnknown && !r.freeUnknown && !r.ref;   // r5279: what the decision holds or refuses is never «can serve now» — the kept park then stands
  // READING B (主开发 r5252, row B-d74f): where nobody pays and NO candidate can serve now — no ordinary member, no usage-credits member
  // with quota left — the fallback keeps the RELEASE's park, byte for byte: a walled ordinary member before a credits member billing past
  // its quota. The fallback's pick is the pool's DEFAULT, where every later conversation starts: a default on the wall heals by itself at
  // its reset; one on a billing member would go on starting conversations on money (whether a pool may park there is the owner's choice)
  // r5279 MUST 3: judged per PROVIDER GROUP (`ap`, the sort's first key) — a live member of another provider (crossProvider 'allow')
  // never turns the release's park off for the group the pick comes from
  const lit = new Set(rows.filter((r) => !r.ref && (r.live || r.tier === TIER_PAYING)).map((r) => r.ap));
  const oneOrder = tiers.orderOf(rows);
  // the refused rows (the hold, r5331): among themselves the release's own park, as the walk keyed every row before B-d74f — the one
  // order where any row pays (a reading that says usable counted «can serve now»), else the tier
  const anyPaying = rows.some((r) => r.tier === TIER_PAYING);
  const parkKey = (r) => (!anyPaying ? r.tier : r.at === 0 ? r.tier : r.tier === TIER_QUOTA ? TIER_PAYING + 3 : r.tier + 2);
  const keyOf = (r) => (r.ref ? parkKey(r) : !lit.has(r.ap) ? r.tier : r.freeUnknown ? TIER_CREDITS + 0.5 : oneOrder(r));
  // r5279 MUST 2 / r5331 MUST A: `refused` = what the CALLER's decision refused (the removed-member hold hands its exclusions, its sign-in
  // blocks, its held members and its billed-onto-billed guard). INSIDE each provider group (the group first, as the release sorts: the
  // walk never leaves the conversation's provider because its own members were refused), a refused row comes after every row it did not
  // refuse that bills nothing, and before one that bills: the walk never goes where the decision refused while a member it did not refuse
  // is listed and free, and never onto a bill to avoid a refused member — then the release's own park stands
  const shelf = (r) => (!refusedSet || !refusedSet.size ? 0 : r.ref ? 1 : r.costs ? 2 : 0);
  rows.sort((x, y) => (x.ap - y.ap) || (shelf(x) - shelf(y)) || (keyOf(x) - keyOf(y)) || (x.at === y.at ? 0 : x.at < y.at ? -1 : 1) || (x.rank - y.rank) || (x.i - y.i));
  // r5441: A MEMBER THAT CANNOT SIGN IN (expired or signed out — the engine's callers hand such members: switchCandidates has no login
  // pre-filter) IS NEVER WHERE A DEFAULT IS PARKED WHILE A MEMBER OF ITS GROUP THAT BILLS NOTHING CAN SERVE NOW OR WILL HEAL BY ITSELF (a
  // walled ordinary member, at its reset): it neither serves nor heals without a person. Beside members that bill only, it stays where the
  // base parked it — a lane's change never newly parks the default on a bill (r5252)
  if (rows.length && rows[0].signDead) {
    const g = rows[0].ap;
    const heals = rows.find((r) => r.ap === g && !r.signDead && !r.ref && !r.costs && !r.unread && (r.live || (r.tier === TIER_QUOTA && r.at !== 0)));
    if (heals) return heals.id;
  }
  return rows.length ? rows[0].id : null;
}

/**
 * poolBlockedNotice(d, {poolName, currentName}) — THE sentence the hourly
 * "this pool is stuck" server-notice says. PURE, so the suite can assert the
 * STRING a user reads instead of only the decision object behind it.
 *
 * ROUND-3 VERIFIER, and the reason this is a function at all: the engine
 * composed this inline, so the only thing any test ever pinned was
 * `decidePoolSwitch`'s return value — and the branch where the wall is the
 * CURRENT member's dead login rendered it as a spent quota bucket ("spent:
 * login signed out") followed by the quota remedy ("until a window resets, you
 * add a member, or you move them off the pool"). The word "re-login" never
 * appeared, and the one account the user had to act on was the only one the
 * notice could not name. That notice repeats once per hour, per pool, forever,
 * because a dead login — unlike a quota wall — does not heal on a timer.
 *
 * THREE WALLS, and they can co-occur; each one may only claim what it knows:
 *   d.fromLogin            the CURRENT member's own login is dead (the account
 *                          the user must act on; NEVER in `loginBlocked`,
 *                          which skips the current member by construction)
 *   'all-logins-expired'   the login gate is the ONLY thing that emptied the
 *                          candidate list (round-2 rule)
 *   deadBuckets/lowBuckets/liveBuckets  the QUOTA sentence — buckets only,
 *                          never a login. THREE bands (r2): spent, nearly
 *                          spent (the hot pool's own bar), real headroom.
 */
// THE ROSTER'S WORDS (lane pool-silent-members R2): why a member the pool lists cannot take a NEW placement, from the
// store's facts (accounts.poolRoster → `why`). The remedy rides each one — the owner reads it once, beside the name.
function unplaceableText(why) {
  const w = why && typeof why === 'object' ? why : {};
  const cli = typeof w.cli === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(w.cli) ? w.cli : '?';
  switch (w.code) {
    // lane cli-self-measure: the hub CHECKS a new build itself (≈ 5 min) — the words follow its state; never «unmeasured»,
    // never «wait for the measurement» (the owner, 2026-11-09)
    case 'cli-unmeasured': {
      const l = w.local && typeof w.local === 'object' ? w.local : null;
      const typ = l && Number.isFinite(l.typicalMin) ? l.typicalMin : 5;
      if (l && l.state === 'checking') return `Claude Code ${cli} is being checked on this machine (about ${typ} min${Number.isFinite(l.elapsedMin) && l.elapsedMin > 0 ? `, started ${l.elapsedMin} min ago` : ''}${l.late ? ' — taking longer than usual' : ''}) — it rejoins the pool when the check passes`;
      if (l && l.state === 'fail') return `Claude Code ${cli} uses long-lived tokens differently (${observationText(l.reason)}) — re-login it to use it now`;
      if (l && (l.state === 'cannot-run' || l.state === 'aborted')) return `VibeSpace could not check Claude Code ${cli} on this machine (For you says why) — re-login it to use it now`;
      return w.file === false
        ? `no credential file in its folder, and Claude Code ${cli} is not in this VibeSpace's records yet — re-login, or a VibeSpace update places it`
        : `long-lived token only, and Claude Code ${cli} is not in this VibeSpace's records yet — re-login, or a VibeSpace update places it`;
    }
    // (acceptance r2) the LOCKED vault is the wall, never the login: the token is kept and written once it opens — the
    // deploy of this very fix restarts the hub (the vault locks), and «re-login» sent the owner to six needless logins
    case 'vault-locked': return 'the vault is locked — its long-lived token is kept and written to its folder once it opens (Unlock… at the top of the page; For you names what is waiting on it)';
    // NO TYPE YET (lane oat-add-door, acceptance r1 MUST 1 — the owner's law): the row never signed in; its sentence names the
    // guided door — sign in once, or choose the type where this hub offers it (`choose`) — never «re-login»
    case 'oat-not-in-folder': if (w.reason === 'no-scopes') return w.choose ? 'its long-lived token has no subscription type yet — sign in once, or choose the type' : 'its long-lived token has no subscription type yet — sign in once';
      return w.reason === 'pending'
      ? 'long-lived token kept, not written to its folder yet — the hub writes it within a minute of starting'
      : `long-lived token only, not written to its folder${typeof w.reason === 'string' && /^[a-z-]{1,40}$/.test(w.reason) ? ` (${w.reason})` : ''} — re-login`;
    case 'signin-refused': return 'its sign-in was refused — sign in again';   // row B-8764: the vendor's typed word: for good, no wait ends it
    case 'auth-failed': return `refused by the vendor${Number.isFinite(w.agoMin) ? ` ${w.agoMin} min ago` : ''} — retried after 10 min`;
    case 'lapsed': return 'its subscription is inactive — it rejoins once it answers again';
    case 'held-out': return 'signed in, but left out of this decision';
    case 'oat-expired': return 'its login and its long-lived token have both ended — re-login or re-mint the token';
    case 'oat-mismatch': return 'its long-lived token reads as another account\'s — re-mint it';
    case 'logged-out': return 'signed out (its login was wiped) — re-login';
    case 'expired': return 'its login has expired — re-login';
    case 'no-file': return 'no credential file in its folder — re-login';
    case 'unreadable': return 'its login could not be read';
    case 'leaving': return w.how === 'elsewhere' ? 'signed in to another account a moment ago — if this stays, sign in again' : w.how === 'unproven' ? 'newest sign-in could not be matched to the account — sign in again' : 'being removed just now';
    default: return 'not signed in — re-login';
  }
}
/** THE DOOR A WALL'S CAUSE OPENS (lane account-reset-door r2): 'unlock' = the vault's Unlock…, 'relogin' = a re-login (or a
 *  re-mint), 'oat-shape' = the guided door of a long-lived token with no subscription type yet (lane oat-add-door: sign in once,
 *  or choose it), null = nothing to press (it ends by itself). The ⟳ answer's `loginNeeded` is true ONLY for a 'relogin' cause, and
 *  the client's words (src/lib/account-wall-words.js wallWords) name the same door — test-account-reset-door pins the two. */
function wallDoor(why) {
  const w = why && typeof why === 'object' ? why : { code: String(why || '') };
  switch (w.code) {
    case 'vault-locked': return 'unlock';
    case 'oat-not-in-folder': return w.reason === 'pending' ? null : w.reason === 'no-scopes' ? 'oat-shape' : 'relogin';   // 'oat-shape' = the guided door (lane oat-add-door): never a re-login's
    case 'cli-unmeasured': return w.local && typeof w.local === 'object' && w.local.state === 'checking' ? null : 'relogin';   // its own sentence: «re-login it to use it now» unless the check is running (r3)
    case 'leaving': return w.how === 'elsewhere' || w.how === 'unproven' ? 'relogin' : null;   // a removal ends by itself; another account's sign-in is moved out by the page's next poll, else by a sign-in here; one nobody proved by a sign-in here
    case 'auth-failed': case 'lapsed': case 'held-out': case 'unreadable': return null;
    default: return 'relogin';
  }
}
/** Every member id a blocked verdict NAMES — in exactly one of its buckets (the roster census, test-account-verdicts) */
function namedMembersOf(d) {
  const ids = [];
  const take = (arr) => { for (const m of Array.isArray(arr) ? arr : []) if (m && m.id) ids.push(m.id); };
  for (const k of ['quotaBlocked', 'rejectedMembers', 'unplaceable', 'authFailed', 'loginBlocked', 'lapsedBlocked', 'reserveBlocked', 'overageBlocked', 'creditsHeld', 'modelBlocked', 'crossHeld', 'notBetter']) take(d && d[k]);
  return ids;
}
// THE NOTICE IS BOUNDED (acceptance r2, claim 1 (a): a 40-member roster was ONE 2 554-char toast, the same clause 14×):
// each bucket names its first NOTICE_NAMES_MAX members and «and N more»; members the pool cannot place for the SAME
// reason share ONE clause with their count; the full roster — one line per member — is poolBlockedDetail's
const NOTICE_NAMES_MAX = 3;
const namesOf = (list, fmt = (m) => m.name || m.id) => {
  const all = Array.isArray(list) ? list : [];
  const shown = all.slice(0, NOTICE_NAMES_MAX).map(fmt).join(', ');
  return all.length > NOTICE_NAMES_MAX ? `${shown} and ${all.length - NOTICE_NAMES_MAX} more` : shown;
};
/** the members the pool cannot place, one clause per reason: «acct-13: signed out …» / «6 accounts: <reason> (a, b, c and 3 more)» */
// ONE REASON SAID FOR MANY (acceptance r3: «14 accounts: … in ITS folder»): the grouped clause speaks of THEIR folders
const PLURAL = [['its long-lived token has no subscription type yet', 'their long-lived tokens have no subscription type yet'], ['it rejoins the pool', 'they rejoin the pool'], ['re-login it to use it now', 're-login one to use it now'], ['a VibeSpace update places it', 'a VibeSpace update places them'], ['its long-lived token is kept and written to its folder', 'their long-lived tokens are kept and written to their folders'],
  ['long-lived token kept, not written to its folder', 'long-lived tokens kept, not written to their folders'], ['long-lived token only', 'long-lived tokens only'],
  ['in its folder', 'in their folders'], ['to its folder', 'to their folders'], ['its login was wiped', 'their logins were wiped'],
  ['its subscription is inactive — it rejoins once it answers', 'their subscriptions are inactive — each rejoins once it answers'],
  ['its login and its long-lived token have both ended', 'their logins and long-lived tokens have both ended'],
  ['its long-lived token reads as another account\'s — re-mint it', 'their long-lived tokens read as another account\'s — re-mint them'],
  ['its sign-in was refused — sign in again', 'their sign-ins were refused — sign in again on each of them'],
  ['its login has expired', 'their logins have expired'], ['its login could not be read', 'their logins could not be read']];
const pluralOf = (w) => { let s = String(w); for (const [a, b] of PLURAL) if (s.includes(a)) s = s.split(a).join(b); return s; };
// 主开发 r8373 (the notices unit's first gate, test-architecture §78): THE PLURALS SAID LITERALLY — pluralOf turns a reason into its
// sentence for many at run time, and the page's dictionaries carry those sentences as keys: each is named here word for word, so
// the dead-text census sees it used (test-pool-auto holds this list equal to unplaceablePluralsOf, both ways)
const UNPLACEABLE_PLURALS = Object.freeze([
  'Claude Code {cli} is being checked on this machine (about {typ} min{started}{late}) — they rejoin the pool when the check passes',
  'Claude Code {cli} uses long-lived tokens differently ({obs}) — re-login one to use it now',
  'VibeSpace could not check Claude Code {cli} on this machine (For you says why) — re-login one to use it now',
  'long-lived tokens kept, not written to their folders yet — the hub writes it within a minute of starting',
  'long-lived tokens only, and Claude Code {cli} is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places them',
  'long-lived tokens only, not written to their folders{reason} — re-login',
  'no credential file in their folders — re-login',
  'no credential file in their folders, and Claude Code {cli} is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places them',
  'signed out (their logins were wiped) — re-login',
  'the vault is locked — their long-lived tokens are kept and written to their folders once it opens (Unlock… at the top of the page; For you names what is waiting on it)',
  'their logins and long-lived tokens have both ended — re-login or re-mint the token',
  'their logins could not be read',
  'their logins have expired — re-login',
  'their long-lived tokens have no subscription type yet — sign in once',
  'their long-lived tokens have no subscription type yet — sign in once, or choose the type',
  'their long-lived tokens read as another account\'s — re-mint them',
  'their sign-ins were refused — sign in again on each of them',
  'their subscriptions are inactive — each rejoins once it answers again',
]);
/** the reasons' sentences for many, as pluralOf makes them (UNPLACEABLE_PLURALS's twin) */
const unplaceablePluralsOf = () => [...new Set(Object.values(UNPLACEABLE_KEYS).filter((v) => pluralOf(v) !== v).map(pluralOf))];
function unplaceableClauses(list) {
  const groups = new Map();
  for (const m of Array.isArray(list) ? list : []) { const w = unplaceableText(m.why); if (!groups.has(w)) groups.set(w, []); groups.get(w).push(m); }
  return [...groups].map(([w, ms]) => (ms.length === 1 ? `${ms[0].name || ms[0].id}: ${w}` : `${ms.length} accounts: ${pluralOf(w)} (${namesOf(ms)})`)).join('; ');
}
/** Did the bounded notice CUT names («and N more»)? Then the toast is not the whole story, and the owner's copy of every
 *  member's line is a For-you item (acceptance r3 — the journal is a record, never the only copy) */
function poolNoticeCut(d) {
  const lists = ['reserveBlocked', 'overageBlocked', 'creditsHeld', 'lapsedBlocked', 'modelBlocked', 'quotaBlocked', 'authFailed', 'rejectedMembers', 'notBetter', 'crossHeld', 'loginBlocked'];
  if (lists.some((k) => Array.isArray(d && d[k]) && d[k].length > NOTICE_NAMES_MAX)) return true;
  const groups = new Map(); // the unplaceable clauses cut per reason (unplaceableClauses)
  for (const m of Array.isArray(d && d.unplaceable) ? d.unplaceable : []) { const w = unplaceableText(m.why); groups.set(w, (groups.get(w) || 0) + 1); }
  return [...groups.values()].some((n) => n > NOTICE_NAMES_MAX);
}
const authFailedText = (m) => `${m.name || m.id} (${Number.isFinite(m.agoMin) ? `${m.agoMin} min ago` : 'just now'} — retried after 10 min)`;
// THE POOL CARD WHILE THE HUB CHECKS A NEW CLAUDE CODE (lane cli-self-measure; acceptance r1 law G): an ADDITION beside the blocked
// notice — never in its place: everything poolBlockedNotice says (a spent bucket, a re-login, another wall) is still said under its
// own key; this line names the members the RUNNING check holds, about how long, and — only when those members are the only thing
// between this conversation and a placement (no other wall named) — that it continues by itself when the check passes (the PASS
// fires the pool's placeable edge). → {text, i18n: {key, params}, promise} or null (no member held by a running check).
const i18nKey = (s) => s;
/** `servable(id)` (the engine's quota verdict over the member's last reading): the PROMISE — «the conversations waiting continue by
 *  themselves» — is made only when a member the check holds could actually serve after a PASS (acceptance r2 item 6: a held member
 *  whose own reading is spent, or has none, makes no promise — the blocked words and the For-you item stand). No `servable` ⇒ none */
function poolCheckingNotice(d, { poolName = '', servable = null } = {}) {
  const held = (Array.isArray(d && d.unplaceable) ? d.unplaceable : []).filter((m) => m && m.why && m.why.code === 'cli-unmeasured' && m.why.local && m.why.local.state === 'checking');
  if (!held.length) return null;
  const l = held[0].why.local, w = held[0].why;
  const cli = typeof w.cli === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(w.cli) ? w.cli : '?';
  const n = held.length, typ = String(Number.isFinite(l.typicalMin) ? l.typicalMin : 5);
  const otherWalls = (Array.isArray(d && d.unplaceable) ? d.unplaceable.length : 0) - n + ['quotaBlocked', 'authFailed', 'rejectedMembers', 'loginBlocked', 'lapsedBlocked', 'modelBlocked', 'crossHeld', 'reserveBlocked', 'overageBlocked'].reduce((k, x) => k + (Array.isArray(d && d[x]) ? d[x].length : 0), 0);
  const promise = otherWalls === 0 && typeof servable === 'function' && held.some((m) => { try { return servable(m.id) === true; } catch { return false; } });
  const key = !promise ? (n === 1
    ? i18nKey('Pool "{pool}": checking the new Claude Code {v} on this machine — about {typ} min. If it passes, 1 account it holds rejoins the pool.')
    : i18nKey('Pool "{pool}": checking the new Claude Code {v} on this machine — about {typ} min. If it passes, {n} accounts it holds rejoin the pool.'))
    : n === 1
    ? i18nKey('Pool "{pool}": checking the new Claude Code {v} on this machine — about {typ} min. If it passes, 1 account rejoins the pool and the conversations waiting on it continue by themselves.')
    : i18nKey('Pool "{pool}": checking the new Claude Code {v} on this machine — about {typ} min. If it passes, {n} accounts rejoin the pool and the conversations waiting on it continue by themselves.');
  const params = { pool: String(poolName || ''), v: cli, typ, n: String(n) };
  return { text: key.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m)), i18n: { key, params }, promise };
}
// ── THE POOL's WORDS AS TEMPLATES (主开发 r8329 / r8373, lane bl-accounts) ──────────────────────────────────────────────────
// A pool notice is a SAID tree `{ key, params, then }`: `key` the English template (a t() key with zh and ja rows), each param a
// plain value (a name, a number — said verbatim), a said node, a LIST `{ list, more, sep }`, an INSTANT `{ when: ms, form }`, a
// DURATION `{ dur: ms }`, or the vendor's OWN WORDS `{ quote }` (never translated). The English the server sends beside it (the
// journal, a page of an older release) is the SAME tree filled (enOfSaid) — so the two cannot drift; the page words the tree in its
// own language (src/lib/notice-words.js noticeWords). The old string builders return that English, byte for byte as before.
const said = (key, params = {}, then = null) => ({ key, params, ...(Array.isArray(then) && then.length ? { then } : {}) });
const fillTpl = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const MORE_KEY = '{shown} and {n} more';
function enOfSaid(x, { when = null } = {}) {
  const go = (v) => enOfSaid(v, { when });
  if (x == null) return '';
  if (typeof x !== 'object') return String(x);
  if (x.quote != null) return String(x.quote);
  if (x.dur != null) return loginAgeText(Number(x.dur));
  if (x.when != null) {
    const ms = Number(x.when);
    if (x.form === 'iso') return new Date(ms).toISOString();
    try { return typeof when === 'function' ? when(ms) : resetAtText(Math.floor(ms / 1000)); } catch { return resetAtText(Math.floor(ms / 1000)); }
  }
  if (Array.isArray(x.list)) { const shown = x.list.map(go).join(x.sep === ';' ? '; ' : ', '); return x.more > 0 ? fillTpl(MORE_KEY, { shown, n: x.more }) : shown; }
  if (typeof x.key === 'string') {
    const p = {}; for (const [k, v] of Object.entries(x.params || {})) p[k] = go(v);
    const head = fillTpl(x.key, p);
    return Array.isArray(x.then) && x.then.length ? [head, ...x.then.map(go)].join(' ') : head;
  }
  return '';
}
/** the frame's `i18n` for a said tree (server.js serverNotice / notice-words noticeWords) */
const i18nOfSaid = (s) => (s && typeof s.key === 'string' ? { key: s.key, params: s.params || {}, ...(Array.isArray(s.then) && s.then.length ? { then: s.then } : {}) } : null);
/** a bounded list of members, as namesOf says it (its first NOTICE_NAMES_MAX, «and N more») → a LIST param, or null when empty */
const listOf = (arr, fmt = (m) => m.name || m.id, sep = ',') => {
  const all = Array.isArray(arr) ? arr : [];
  if (!all.length) return null;
  return { list: all.slice(0, NOTICE_NAMES_MAX).map(fmt), more: Math.max(0, all.length - NOTICE_NAMES_MAX), ...(sep === ';' ? { sep: ';' } : {}) };
};
// ONE MEMBER THE POOL CANNOT PLACE, by its store's code — unplaceableText's twin (the census holds the two equal, code by code)
const UNPLACEABLE_KEYS = Object.freeze({
  checking: 'Claude Code {cli} is being checked on this machine (about {typ} min{started}{late}) — it rejoins the pool when the check passes',
  started: ', started {n} min ago',
  late: ' — taking longer than usual',
  fail: 'Claude Code {cli} uses long-lived tokens differently ({obs}) — re-login it to use it now',
  cannotRun: 'VibeSpace could not check Claude Code {cli} on this machine (For you says why) — re-login it to use it now',
  noFileCli: 'no credential file in its folder, and Claude Code {cli} is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places it',
  tokenCli: 'long-lived token only, and Claude Code {cli} is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places it',
  vaultLocked: 'the vault is locked — its long-lived token is kept and written to its folder once it opens (Unlock… at the top of the page; For you names what is waiting on it)',
  noScopesChoose: 'its long-lived token has no subscription type yet — sign in once, or choose the type',
  noScopes: 'its long-lived token has no subscription type yet — sign in once',
  pending: 'long-lived token kept, not written to its folder yet — the hub writes it within a minute of starting',
  notWritten: 'long-lived token only, not written to its folder{reason} — re-login',
  reason: ' ({code})',
  authFailed: 'refused by the vendor{ago} — retried after 10 min',
  ago: ' {n} min ago',
  signInRefused: 'its sign-in was refused — sign in again',
  lapsed: 'its subscription is inactive — it rejoins once it answers again',
  heldOut: 'signed in, but left out of this decision',
  oatExpired: 'its login and its long-lived token have both ended — re-login or re-mint the token',
  oatMismatch: 'its long-lived token reads as another account\'s — re-mint it',
  loggedOut: 'signed out (its login was wiped) — re-login',
  expired: 'its login has expired — re-login',
  noFile: 'no credential file in its folder — re-login',
  unreadable: 'its login could not be read',
  leavingOut: 'being removed just now',
  leavingElsewhere: 'signed in to another account a moment ago — if this stays, sign in again',
  leavingUnproven: 'newest sign-in could not be matched to the account — sign in again',
  notSignedIn: 'not signed in — re-login',
});
function unplaceableSaid(why) {
  const K = UNPLACEABLE_KEYS, w = why && typeof why === 'object' ? why : {};
  const cli = typeof w.cli === 'string' && /^[0-9A-Za-z.+-]{1,40}$/.test(w.cli) ? w.cli : '?';
  switch (w.code) {
    case 'cli-unmeasured': {
      const l = w.local && typeof w.local === 'object' ? w.local : null;
      const typ = l && Number.isFinite(l.typicalMin) ? l.typicalMin : 5;
      if (l && l.state === 'checking') return said(K.checking, { cli, typ, started: Number.isFinite(l.elapsedMin) && l.elapsedMin > 0 ? said(K.started, { n: l.elapsedMin }) : '', late: l.late ? said(K.late) : '' });
      if (l && l.state === 'fail') return said(K.fail, { cli, obs: { quote: observationText(l.reason) } });
      if (l && (l.state === 'cannot-run' || l.state === 'aborted')) return said(K.cannotRun, { cli });
      return said(w.file === false ? K.noFileCli : K.tokenCli, { cli });
    }
    case 'vault-locked': return said(K.vaultLocked);
    case 'oat-not-in-folder': if (w.reason === 'no-scopes') return said(w.choose ? K.noScopesChoose : K.noScopes);
      return w.reason === 'pending' ? said(K.pending)
        : said(K.notWritten, { reason: typeof w.reason === 'string' && /^[a-z-]{1,40}$/.test(w.reason) ? said(K.reason, { code: w.reason }) : '' });
    case 'signin-refused': return said(K.signInRefused);
    case 'auth-failed': return said(K.authFailed, { ago: Number.isFinite(w.agoMin) ? said(K.ago, { n: w.agoMin }) : '' });
    case 'lapsed': return said(K.lapsed);
    case 'held-out': return said(K.heldOut);
    case 'oat-expired': return said(K.oatExpired);
    case 'oat-mismatch': return said(K.oatMismatch);
    case 'logged-out': return said(K.loggedOut);
    case 'expired': return said(K.expired);
    case 'no-file': return said(K.noFile);
    case 'unreadable': return said(K.unreadable);
    case 'leaving': return said(w.how === 'elsewhere' ? K.leavingElsewhere : w.how === 'unproven' ? K.leavingUnproven : K.leavingOut);
    default: return said(K.notSignedIn);
  }
}
/** one reason said for MANY (unplaceableClauses' plural): the singular template made plural by the same PLURAL rows */
const pluralSaid = (s) => (s && typeof s.key === 'string' ? { ...s, key: pluralOf(s.key) } : s);
const UNPLACEABLE_ONE = '{name}: {why}', UNPLACEABLE_MANY = '{n} accounts: {why} ({names})';
function unplaceableListSaid(list) {
  const groups = new Map();
  for (const m of Array.isArray(list) ? list : []) { const s = unplaceableSaid(m.why), w = enOfSaid(s); if (!groups.has(w)) groups.set(w, { s, ms: [] }); groups.get(w).ms.push(m); }
  const parts = [...groups.values()].map(({ s, ms }) => (ms.length === 1 ? said(UNPLACEABLE_ONE, { name: ms[0].name || ms[0].id, why: s }) : said(UNPLACEABLE_MANY, { n: ms.length, why: pluralSaid(s), names: listOf(ms) })));
  return parts.length ? { list: parts, more: 0, sep: ';' } : null;
}
// THE LOGIN WORDS of a member a re-login would bring back (login-expiry loginBlockedPhrase's twin, for the said tree)
const LOGIN_KEYS = Object.freeze({
  item: '{name} ({phrase})', expired: 'login expired', loggedOut: 'signed out', tokenEnds: 'long-lived token ends in {dur}', tokenEnding: 'long-lived token ending',
  expires: 'login expires in {dur}', expiring: 'login expiring', aMember: 'a member',
});
function loginPhraseSaid(m) {
  const K = LOGIN_KEYS, ms = m && m.msLeft;
  if (m && m.state === 'expired') return said(K.expired);
  if (m && m.state === 'logged-out') return said(K.loggedOut);
  if (m && m.state === 'oat-only') return typeof ms === 'number' && ms > 0 ? said(K.tokenEnds, { dur: { dur: ms } }) : said(K.tokenEnding);
  if (typeof ms === 'number' && ms > 0) return said(K.expires, { dur: { dur: ms } });
  return said(K.expiring);
}
const loginItemSaid = (m) => said(LOGIN_KEYS.item, { name: (m && (m.name || m.id)) || said(LOGIN_KEYS.aMember), phrase: loginPhraseSaid(m) });
// the current member's own dead login, as login-expiry loginWallPhrase says it (a node of its own: `d.fromLogin`)
const LOGIN_WALL_PHRASES = Object.freeze(['login is signed out', 'login session expired', 'login session is unusable']);
// THE BLOCKED NOTICE's templates (poolBlockedNotice's own sentences, one template each)
const BLOCKED_KEYS = Object.freeze({
  head: 'Pool "{pool}": {why}.',
  notMemberHead: 'Pool "{pool}": {cur} is no longer a member of the pool and no member can take over its conversations — {others}.',
  notMemberTail: 'Its conversations stop after their current turn and wait until a member can serve them — add a member to continue sooner.',
  othersLogins: 'every other member needs a re-login — {logins}', othersLapsed: 'every other member\'s subscription is inactive — {names}',
  othersRejected: 'every other member just refused this conversation', othersQuota: 'every other member is out of quota', othersQuotaLogins: 'every other member is out of quota or needs a re-login ({logins})',
  curLogin: '{cur}\'s {phrase} — no member can take over', curLoginSpent: '{cur}\'s {phrase} — no member can take over (its quota is also spent: {dead})',
  curLapsed: '{cur}\'s subscription is inactive — no member can take over',
  loginWall: 'no member can take it — {logins}', lapsedWall: 'no member can take it — the other members\' subscriptions are inactive ({names})',
  barsOnly: 'every other member is held back by your spending limits',
  noMembers: 'no member can serve it — {cur} is {what}', noMembersRest: 'no member can serve it — {cur} is {what} (still available: {live})',
  nowhere: 'nowhere better to go — {cur} is {what}', nowhereRest: 'nowhere better to go — {cur} is {what} (still available: {live})',
  spentLow: 'spent: {dead}; nearly spent: {low}', spent: 'spent: {dead}', low: 'nearly spent: {low}', outOfQuota: 'out of quota',
  alt: 'The best other member is at {pct}%.',
  also: 'Also needing a re-login: {logins}.',
  quota: 'Out of quota: {names}.', quotaItem: '{name} ({buckets})', quotaItemSpent: '{name} (spent)',
  bucket: '{label} {pct}%', bucketUntil: '{label} {pct}% until {when}',
  bucketGuess: '{bucket} — a guess: the refusal named no limit', bucketUnnamed: '{bucket} — refused for that model, no limit named',
  unplaceable: 'The pool cannot place: {clauses}.',
  authFailed: 'Refused by the vendor: {names}.', authItemAgo: '{name} ({n} min ago — retried after 10 min)', authItemNow: '{name} (just now — retried after 10 min)',
  rejected: 'Just refused this conversation: {names}.',
  heldApart: 'Held apart (another provider, or used only as a fallback): {names}.', providerItem: '{name} ({provider})', anotherProvider: 'another provider',
  notBetter: 'No better than {cur}: {names}.', notBetterItem: '{name} ({pct}%)',
  reserve: 'Held back by the {floor}% reserve floor: {names}.', reserveItem: '{name} ({pct}% weekly)',
  paying: 'Skipped because they are billing paid overage: {names}.',
  lapsedNote: 'Skipped because their subscription is inactive: {names}.',
  credits: 'Held back because they bill pay-per-use past their quota (usage credits): {names} — the pool falls back to them only once {cur} is fully spent.',
  waits: 'This pool waits by its own setting rather than bill: {names} would bill. To let it go on billed, change «When no account with quota left can take the work» in Manage Agents → «Members & placement…».',
  model: 'Cannot serve {model}: {names} — their provider has no such model.', itsModel: 'its model',
  cross: '{name} ({to}) can take it as {model} — a move to another provider restarts the conversation and waits for your OK in For you.',
  fixLogin: 'Re-login {cur} in Manage Agents.',
  fixLapsed: 'A member whose subscription is inactive rejoins by itself once it answers again — Re-check it in Manage Agents after renewing, or add a member.',
  fixLogins: 'Re-login those accounts in Manage Agents.', fixBars: 'Adjust them in Settings → Spending, or add a member.',
  fixQuota: 'Conversations on it will hit a limit until a window resets, you add a member, or you move them off the pool.',
});
/** THE BLOCKED NOTICE as a said tree — poolBlockedNotice is its English */
function poolBlockedSaid(d, { poolName = '', currentName = 'the current member' } = {}) {
  const K = BLOCKED_KEYS;
  const dead = (d?.deadBuckets || []).join(', ');
  const low = (d?.lowBuckets || []).join(', ');
  const live = (d?.liveBuckets || []).join(', ');
  const held = listOf(d?.reserveBlocked, (m) => said(K.reserveItem, { name: m.name || m.id, pct: Math.round(m.remaining) }));
  const heldNote = held ? said(K.reserve, { floor: d.reserveFloorPct, names: held }) : null;
  const paying = listOf(d?.overageBlocked);
  const payNote = paying ? said(K.paying, { names: paying }) : null;
  const waitsNames = d?.waitsBySetting ? listOf(d?.billingBlocked) : null;
  const waitsNote = waitsNames ? said(K.waits, { names: waitsNames }) : null;
  const creditsNames = listOf(d?.creditsHeld);
  const lapsedNames = listOf(d?.lapsedBlocked);
  const lapsedWall = d?.reason === 'all-lapsed';
  const lapsedNote = lapsedNames && !lapsedWall ? said(K.lapsedNote, { names: lapsedNames }) : null;
  const modelNames = listOf(d?.modelBlocked, (m) => said(K.providerItem, { name: m.name || m.id, provider: m.provider }));
  const modelNote = modelNames ? said(K.model, { model: (d.modelBlocked[0] && d.modelBlocked[0].model) || said(K.itsModel), names: modelNames }) : null;
  const xo = d?.crossOffer;
  const crossNote = xo ? said(K.cross, { name: xo.name || xo.id, to: xo.to, model: xo.toModel }) : null;
  const creditsNote = creditsNames ? said(K.credits, { names: creditsNames, cur: currentName }) : null;
  const bucketOf = (b) => {
    const base = said(b.resetsAt ? K.bucketUntil : K.bucket, { label: b.label, pct: Math.round(b.remaining), ...(b.resetsAt ? { when: { when: Number(b.resetsAt) * 1000 } } : {}) });
    return b.guess === 'unnamed' ? said(K.bucketUnnamed, { bucket: base }) : b.guess ? said(K.bucketGuess, { bucket: base }) : base;
  };
  const quotaOne = (m) => ((m.buckets || []).length ? said(K.quotaItem, { name: m.name || m.id, buckets: { list: m.buckets.map(bucketOf), more: 0 } }) : said(K.quotaItemSpent, { name: m.name || m.id }));
  const quotaNames = listOf(d?.quotaBlocked, quotaOne);
  const quotaNote = quotaNames ? said(K.quota, { names: quotaNames }) : null;
  const unplaceableClauses0 = unplaceableListSaid(d?.unplaceable);
  const unplaceableNote = unplaceableClauses0 ? said(K.unplaceable, { clauses: unplaceableClauses0 }) : null;
  const authFailed = listOf(d?.authFailed, (m) => (Number.isFinite(m.agoMin) ? said(K.authItemAgo, { name: m.name || m.id, n: m.agoMin }) : said(K.authItemNow, { name: m.name || m.id })));
  const authFailedNote = authFailed ? said(K.authFailed, { names: authFailed }) : null;
  const rejected = listOf(d?.rejectedMembers);
  const rejectedNote = rejected ? said(K.rejected, { names: rejected }) : null;
  const heldApart = listOf((d?.crossHeld || []).filter((m) => !(d?.crossOffer && d.crossOffer.id === m.id)), (m) => said(K.providerItem, { name: m.name || m.id, provider: m.provider || said(K.anotherProvider) }));
  const heldApartNote = heldApart ? said(K.heldApart, { names: heldApart }) : null;
  const notBetter = listOf(d?.notBetter, (m) => (m.remaining != null ? said(K.notBetterItem, { name: m.name || m.id, pct: Math.round(m.remaining) }) : (m.name || m.id)));
  const notBetterNote = notBetter ? said(K.notBetter, { cur: currentName, names: notBetter }) : null;
  const named = [quotaNote, unplaceableNote, authFailedNote, rejectedNote, heldApartNote, notBetterNote];
  const othersWalled = (d?.quotaBlocked || []).length + (d?.unplaceable || []).length + (d?.authFailed || []).length + (d?.rejectedMembers || []).length + (d?.loginBlocked || []).length
    + (d?.lapsedBlocked || []).length + (d?.modelBlocked || []).length + (d?.crossHeld || []).length + (d?.notBetter || []).length + (Number(d?.excluded) || 0);
  const barsOnly = !dead && !!(held || paying) && !othersWalled;
  const what = dead && low ? said(K.spentLow, { dead, low }) : dead ? said(K.spent, { dead }) : low ? said(K.low, { low }) : said(K.outOfQuota);
  const withRest = (dead || low) && live;
  const loginList = Array.isArray(d?.loginBlocked) ? d.loginBlocked : [];
  const logins = loginList.length ? { list: loginList.slice(0, NOTICE_NAMES_MAX).map(loginItemSaid), more: Math.max(0, loginList.length - NOTICE_NAMES_MAX) } : null;
  const keep = (xs) => xs.filter(Boolean);
  if (d?.notMember) {
    const r0 = d.reason === 'removed-hold' ? d.blockedWhy : d.reason;
    const others = r0 === 'all-logins-expired' ? said(K.othersLogins, { logins: logins || '' })
      : r0 === 'all-lapsed' ? said(K.othersLapsed, { names: lapsedNames || '' })
      : r0 === 'all-rejected' ? said(K.othersRejected)
      : logins ? said(K.othersQuotaLogins, { logins }) : said(K.othersQuota);
    return said(K.notMemberHead, { pool: poolName, cur: currentName, others }, keep([...named, heldNote, payNote, creditsNote, waitsNote, modelNote, crossNote, said(K.notMemberTail)]));
  }
  const loginWall = d?.reason === 'all-logins-expired';
  const curLapsedWall = !d?.fromLogin && !!d?.fromLapsed;
  const curLoginWall = !!d?.fromLogin;
  const why = curLoginWall
    ? said(dead ? K.curLoginSpent : K.curLogin, { cur: currentName, phrase: said(String(d.fromLogin)), ...(dead ? { dead } : {}) })
    : curLapsedWall ? said(K.curLapsed, { cur: currentName })
    : loginWall ? said(K.loginWall, { logins: logins || '' })
    : lapsedWall ? said(K.lapsedWall, { names: lapsedNames || '' })
    : barsOnly ? said(K.barsOnly)
    : d?.reason === 'no-members' ? said(withRest ? K.noMembersRest : K.noMembers, { cur: currentName, what, ...(withRest ? { live } : {}) })
    : said(withRest ? K.nowhereRest : K.nowhere, { cur: currentName, what, ...(withRest ? { live } : {}) });
  const alt = !loginWall && !curLoginWall && d?.bestRemaining != null ? said(K.alt, { pct: Math.round(d.bestRemaining) }) : null;
  const namedInWhy = loginWall && !curLoginWall;
  const also = !namedInWhy && logins ? said(K.also, { logins }) : null;
  const fix = curLoginWall ? said(K.fixLogin, { cur: currentName })
    : curLapsedWall || lapsedWall ? said(K.fixLapsed)
    : loginWall ? said(K.fixLogins)
    : barsOnly ? said(K.fixBars)
    : said(K.fixQuota);
  return said(K.head, { pool: poolName, why }, keep([alt, also, ...named, heldNote, payNote, lapsedNote, creditsNote, waitsNote, modelNote, crossNote, fix]));
}
// THE CREDITS NOTICE's templates
const CREDITS_KEYS = Object.freeze({
  head: 'Pool "{pool}" is running on {member}\'s usage credits — requests past its quota are billed pay-per-use; {why}. Move conversations off the pool, add a member, or exclude {member} from the pool in Manage Agents if you would rather it stopped.',
  headState: 'Pool "{pool}" is running on {member}\'s usage credits — requests past its quota are billed pay-per-use ({member}: {state}); {why}. Move conversations off the pool, add a member, or exclude {member} from the pool in Manage Agents if you would rather it stopped.',
  headStateRest: 'Pool "{pool}" is running on {member}\'s usage credits — requests past its quota are billed pay-per-use ({member}: {state} (still available: {live})); {why}. Move conversations off the pool, add a member, or exclude {member} from the pool in Manage Agents if you would rather it stopped.',
  remaining: '{pct}% remaining', onlyLeft: 'it was the only member left', othersOut: 'every other member is out of quota',
});
function poolCreditsSaid(d, { poolName = '', memberName = 'the current member' } = {}) {
  const K = CREDITS_KEYS, B = BLOCKED_KEYS;
  const dead = (d?.deadBuckets || []).join(', '), low = (d?.lowBuckets || []).join(', '), live = (d?.liveBuckets || []).join(', ');
  const state = dead && low ? said(B.spentLow, { dead, low }) : dead ? said(B.spent, { dead }) : low ? said(B.low, { low })
    : d?.toRemaining != null ? said(K.remaining, { pct: Math.round(d.toRemaining) }) : null;
  const rest = (dead || low) && live;
  const why = d?.toCredits ? said(K.onlyLeft) : said(K.othersOut);
  return state ? said(rest ? K.headStateRest : K.headState, { pool: poolName, member: memberName, state, ...(rest ? { live } : {}), why }) : said(K.head, { pool: poolName, member: memberName, why });
}
// THE ENGINE's OWN POOL NOTICES (usage-pool-engine): a member failing its sign-in, the pool's own wait, the offline reflex
const POOL_NOTICE_KEYS = Object.freeze({
  authStuck: 'Pool "{pool}": account {name} {state} and no other member can take over — re-login or replace it in Manage Agents.',
  authSwitched: 'Pool "{pool}": account {name} {state} — switched to {to}.',
  authFailing: 'is failing authentication ({why})', authLapsed: 'subscription inactive',
  authLogin: '{phrase} — re-login needed', authLoginEnded: '{phrase} (login session ended {when}) — re-login needed',
  waits: 'Pool "{pool}": {head} — every member that could take it bills, and this pool waits by its own setting rather than bill; {tail}', thePool: 'the pool',
  waitsAuthHead: 'account {name} {state}; the member it would move onto, {bills}, bills',
  waitsAuthTail: 'it stays where it is and nothing goes on by itself. re-login it, pin it to an account to go on now, or change «When no account with quota left can take the work» in Manage Agents → «Members & placement…».',
  waitsDefaultHead: 'its default account {name} bills, and no member that bills nothing can take its new conversations',
  waitsDefaultTail: 'a new conversation is refused by name until one can, and nothing goes on by itself. Pin it to an account to go on now, or change «When no account with quota left can take the work» in Manage Agents → «Members & placement…».',
  // a turn that ended on its account's sign-in (row B-8764): the pool goes on once; what stays, and what to do
  signInMoved: 'Pool "{pool}": the sign-in of {name} was refused, so the pool goes on with {to}. Sign in again on {name} in Manage Agents.',
  signInStays: 'Pool "{pool}": the sign-in of {name} was refused too, right after another account’s. The pool does not move on by itself again for now, and the conversation stays where it is. Sign in again in Manage Agents, or pick an account for it.',
  signInNobody: 'Pool "{pool}": the sign-in of {name} was refused, and the pool could not move the conversation to another account now. Sign in again on {name} in Manage Agents, or pick an account for the conversation.',
  signInPinned: 'The sign-in of {name} was refused. “{title}” is pinned to it, so it stays there. Sign in again on {name} in Manage Agents, or change the pin.',
  signInState: 'was refused at its sign-in',
  sealed: 'Pool {pool} switched to {to} by itself while the server was offline, at a limit (the sealed-orders reflex)',
});
/** every template of the pool's notices (the census: each has its zh and ja rows) */
function poolNoticeKeys() {
  const base = [...Object.values(UNPLACEABLE_KEYS), ...Object.values(LOGIN_KEYS), ...Object.values(BLOCKED_KEYS), ...Object.values(CREDITS_KEYS), ...LOGIN_WALL_PHRASES, ...Object.values(POOL_NOTICE_KEYS), MORE_KEY, UNPLACEABLE_ONE, UNPLACEABLE_MANY, '{a}, {b}', '{a}; {b}'];
  const plural = UNPLACEABLE_PLURALS.filter((k) => !base.includes(k));   // r8373: the literal list (its twin, unplaceablePluralsOf, is tested equal)
  return [...new Set([...base, ...plural])];
}

function poolBlockedNotice(d, { poolName = '', currentName = 'the current member', when = null } = {}) {
  // 主开发 r8329 / r8373: THE ENGLISH OF THE SAID TREE (poolBlockedSaid above holds every clause and its history: each template is the
  // sentence this function built, byte for byte) — the page words the same tree in its own language (src/lib/notice-words.js)
  return enOfSaid(poolBlockedSaid(d, { poolName, currentName }), { when });
}

/** THE FULL ROSTER behind a blocked notice (acceptance r2): ONE LINE PER MEMBER — the current one first, then every other
 *  member in its bucket with its own reason — never bounded (the notice's text is; this is what «and N more» stands for).
 *  The engine journals it beside the notice; the census (test-account-verdicts) reads every member here. → [line] */
// B-ae8c (主开发 r11972): `wordOf` words each member — the person's view its name (the default), the journal's its row id
function poolBlockedDetail(d, { currentName = 'the current member', when = null, wordOf = (m) => m.name || m.id } = {}) {
  const at = (sec) => { try { return typeof when === 'function' ? when(sec * 1000) : resetAtText(sec); } catch { return resetAtText(sec); } };
  const dead = (d?.deadBuckets || []).join(', '), low = (d?.lowBuckets || []).join(', ');
  const cur = d?.notMember ? 'no longer a member of the pool' : d?.fromLogin ? String(d.fromLogin) : d?.fromLapsed ? 'subscription inactive'
    : dead ? `spent: ${dead}${low ? `; nearly spent: ${low}` : ''}` : low ? `nearly spent: ${low}` : d?.fromRemaining != null ? `${Math.round(d.fromRemaining)}% left` : 'out of quota';
  const lines = [`${currentName} (current): ${cur}`];
  const each = (list, f) => { for (const m of Array.isArray(list) ? list : []) if (m) lines.push(`${wordOf(m)}: ${f(m)}`); };
  each(d?.quotaBlocked, (m) => `out of quota — ${(m.buckets || []).map((b) => `${b.label} ${Math.round(b.remaining)}%${b.resetsAt ? ` until ${at(b.resetsAt)}` : ''}`).join(', ') || 'spent'}`);
  each(d?.unplaceable, (m) => `the pool cannot place it — ${unplaceableText(m.why)}`);
  each(d?.authFailed, (m) => unplaceableText({ code: 'auth-failed', agoMin: m.agoMin }));
  each(d?.rejectedMembers, () => 'just refused this conversation');
  each(d?.loginBlocked, (m) => `needs a re-login — ${loginBlockedPhrase(m)}`);
  each(d?.lapsedBlocked, () => 'its subscription is inactive');
  each(d?.reserveBlocked, (m) => `held back by the ${d.reserveFloorPct}% reserve floor (${Math.round(m.remaining)}% weekly)`);
  each(d?.overageBlocked, () => 'skipped — it is billing paid overage');
  each(d?.creditsHeld, () => 'held back — it bills usage credits past its quota');
  each(d?.modelBlocked, (m) => `cannot serve ${m.model || 'its model'} (${m.provider || 'its provider'})`);
  each(d?.crossHeld, (m) => `held apart (${m.provider || 'another provider'}, or used only as a fallback)`);
  each(d?.notBetter, (m) => `no better than ${currentName}${m.remaining != null ? ` (${Math.round(m.remaining)}%)` : ''}`);
  return lines;
}

/**
 * poolCreditsNotice(d, {poolName, memberName}) — THE sentence the engine says
 * ONCE per (pool, member) per 6 h while a pool runs on a member's USAGE
 * CREDITS (B-ad05). PURE, like poolBlockedNotice, so the suite pins the
 * string. Two shapes feed it: `d.reason === 'on-credits'` (the pool is parked
 * there — `d`'s buckets are the credits member's own, from bucketDetail) and
 * `d.toCredits` (a last-resort switch just landed there — `d.toRemaining` is
 * all the decision knows about the target). The owner learned about this
 * billing from the bill; the sentence names the member, what it is billing
 * for, and the three ways out.
 */
function poolCreditsNotice(d, { poolName = '', memberName = 'the current member' } = {}) {
  return enOfSaid(poolCreditsSaid(d, { poolName, memberName }));   // 主开发 r8329 / r8373: the English of its said tree
}


// ── auto-cli quota refresh decision (2.329.0, owner-approved 2026-08-12 after
// the ToS explicit-permit argument; cadence made BURN-AWARE per the owner's
// "30min太慢, workflow快跑时容易挂") ──
// Pure: pick which accounts to ground-truth via `claude -p /usage` this tick.
// list: [{ key, fetchedAt, lastAttemptAt, estDriftPct, activeBurn,
//          projCrossInMs?, estBurnPtPerMin?, projReadCrossAt? }]
//   estDriftPct = max over buckets of |estimated - last reading| in POINTS —
//   the dead-reckoner's own signal that real burn happened since the reading.
//   activeBurn  = any estimated movement at all since fetchedAt.
// Rules: refresh when the ESTIMATE has drifted ≥ driftPct (a fast workflow
// burst trips this within minutes) OR the reading is older than maxAgeMs
// WITH activity since, OR — owner-directed 2026-08-13 — the reading is older
// than idleMaxAgeMs regardless of activity (idle accounts get a SLOW rung so
// the roster never shows week-stale numbers; the caller passes a per-tick
// RANDOMIZED idleMaxAgeMs in the 30–60min band so the cadence wanders instead
// of the metronomic fixed-interval pattern the ban postmortem flagged, and
// the official-binary channel is the whole §ban-safety posture). Per-account
// floor keeps bursts from hammering one account; one refresh per tick
// serializes the CLI spawns fleet-wide; drift beats stale-idle in priority,
// then oldest reading first.
// THE PROJECTION RULE (B-f69c ③, owner ruling ut-1c6c15a2db ③ — "1%/min 燃烧
// 40 分钟读一次不够"): the estimator's OWN projection may ask for the same fast
// rung — `projCrossInMs` is when the member's burn carries a bucket of a live
// conversation's family across its switch line (projectionCrossing), and when
// that lands BEFORE the next reading the rules above would take
// (`nextScheduledReadMs`: the age rung, or the drift rung at the current burn
// `estBurnPtPerMin`), the reading is taken now so the pool re-decides on a
// real number instead of meeting the line blind. It is the SAME rung under the
// SAME floor, backoff and one-per-tick serialization — event-driven by a
// projection, never a cadence — and it ranks first (the soonest crossing).
// THE PROJECTION'S OWN MEMORY (quota r1, the B-f69c ③ verifier, reproduced):
// the floor paces a spawn, it never limited the drift rung (which needs
// `driftPct` of movement between reads) — and the projection had no such
// self-limiter: after each reading the crossing is still ahead and still before
// the next scheduled read, so it was answered again every time the floor
// cleared (a slow 0.05 %/min approach: 7 reads before the line where the
// pre-B-f69c rule took none). The caller carries `projReadCrossAt` = the
// crossing INSTANT its last successful projection read was spent on; the same
// instant within PROJECTION_MOVE_MS (= the floor: the estimate's own wobble) is
// not asked again, a crossing that moved further is a new crossing. The drift,
// age and idle rungs are untouched by the memory.
// THE MEMORY IS THE BUCKET (quota r2, the r2 verifier's Poisson worlds): the
// crossing INSTANT is the burn window's noise — a 10-min trailing window over
// Poisson arrivals moves a 20-min crossing by ±9 min tick to tick (47-65 % of
// ticks move more than the band), so "a new crossing" was bought again at the
// floor cadence (4 reads before the line where a constant burn took 1; a
// 10-member fleet 42 projection reads in its first hour instead of 9). The
// loop now remembers WHICH BUCKET (the crossing's `label`) of WHICH WINDOW
// (its `resetsAt`) a successful projection read was spent on —
// `projReads = {label: {at, resetsAt, boughtAt}}` — and a bucket that already
// bought its reading is never asked again before its window resets (an
// unknown reset: PROJECTION_MEMORY_MS after the purchase). A second bucket is
// its own question (two families ⇒ two reads, alternation re-buys nothing).
// The instant band stays as a secondary guard across buckets.
// A PASSIVE READING IS THE READING (quota r2): the projection arm also needs
// the reading to be at least `floorMs` old — a statusline reading 30 s old is
// exactly the number a projection read would have bought, and since
// `fetchedAt` lives on disk this is also the rung's restart-proof floor.
// THE READ IS SPENT NEXT TO THE LINE (quota r3, the r3 verifier's placement
// worlds): with one read per bucket the rule used to spend it at the FIRST
// eligible tick — the moment the reading turned floor-old — i.e. as far from
// the line as the floor allowed (a 10 % / 0.05 %/min approach bought its read
// at min 43 for a line at min 80, so the estimate the pool met the line with
// was 37 min old). The projection arm now also needs the crossing inside
// PROJECTION_WINDOW_MS (= the floor + the lead, 10 min): the one read lands in
// the last window before the line, where PROJECTION_LEAD_SEC's promise (an
// early move covers exactly the stretch no fresh reading can) holds again.
// A read of ANY rung taken while the bucket's crossing is inside that window
// is the purchase too (the loop marks it) — a stale-idle read at min 42 is the
// same number a projection read at min 47 would buy.
// A RECORD THAT CANNOT BE A WINDOW IS NO MEMORY (quota r3): no vendor window
// is longer than 7 d, so a record whose resetsAt lies more than
// PROJECTION_RECORD_MAX_MS past its purchase (a ms-shaped resetsAt, a
// hand-edited file) is ignored and pruned — never a bucket silenced for good.
// A crossing that names a DIFFERENT known window than the record (a panel
// estimate corrected by an exact rate_limit_event, the next window) is a new
// question (beyond PROJECTION_MOVE_MS of disagreement).
const PROJECTION_MOVE_MS = 5 * 60e3;
const PROJECTION_WINDOW_MS = 2 * PROJECTION_MOVE_MS;
const PROJECTION_MEMORY_MS = 5 * 3600e3;
const PROJECTION_RECORD_MAX_MS = 8 * 86400e3;
/** Has this account's current projection bucket already bought its reading?
 *  PURE: `a.projLabel` / `a.projResetsAt` = the crossing now; `a.projReads` =
 *  the loop's memory `{label: {at, resetsAt, boughtAt}}`. */
function projectionBucketBought(a, now) {
  if (!a || a.projLabel == null || !a.projReads || typeof a.projReads !== 'object') return false;
  const rec = a.projReads[String(a.projLabel)];
  if (!rec || typeof rec !== 'object') return false;
  const reset = Number(rec.resetsAt) || 0, boughtAt = Number(rec.boughtAt) || 0;
  if (reset > 0 && reset * 1000 > boughtAt + PROJECTION_RECORD_MAX_MS) return false; // not a window any vendor has (quota r3)
  const cur = Number(a.projResetsAt) || 0;
  if (reset > 0 && cur > 0 && Math.abs(cur - reset) * 1000 > PROJECTION_MOVE_MS) return false; // the crossing is in ANOTHER window (quota r3)
  const until = reset > 0 ? reset * 1000 : boughtAt + PROJECTION_MEMORY_MS;
  return now < until;
}
/** The loop's memory after a SUCCESSFUL projection read of `pj` at `now`
 *  (expired records pruned) — PURE, so the loop and the suites share it. */
function projectionReadsAfter(reads, pj, now) {
  const out = {};
  for (const [k, r] of Object.entries(reads && typeof reads === 'object' ? reads : {})) {
    if (!r || typeof r !== 'object') continue;
    if (projectionBucketBought({ projLabel: k, projReads: { [k]: r } }, now)) out[k] = r;
  }
  if (pj && pj.label != null && Number.isFinite(Number(pj.inMs))) out[String(pj.label)] = { at: now + Number(pj.inMs), resetsAt: Number(pj.resetsAt) || 0, boughtAt: now };
  return out;
}
function nextScheduledReadMs(a, now, { driftPct = 4, maxAgeMs = 45 * 60e3, idleMaxAgeMs = 60 * 60e3 } = {}) {
  const age = now - ((a && a.fetchedAt) || 0);
  const byAge = Math.max(0, Math.min(a && a.activeBurn ? maxAgeMs - age : Infinity, idleMaxAgeMs - age));
  const burn = Number(a && a.estBurnPtPerMin) || 0;
  const byDrift = burn > 0 ? Math.max(0, ((driftPct - ((a && a.estDriftPct) || 0)) / burn) * 60e3) : Infinity;
  return Math.min(byAge, byDrift);
}
/** WHY this account is read this tick ('projection' | 'drift' | 'stale-active'
 *  | 'stale-idle'), or null — the ONE eligibility rule decideCliRefresh sorts
 *  and the loop's journal line names. */
function cliRefreshWhy(a, now, { floorMs = 5 * 60e3, driftPct = 4, maxAgeMs = 45 * 60e3, idleMaxAgeMs = 60 * 60e3, projMoveMs = PROJECTION_MOVE_MS, projWindowMs = PROJECTION_WINDOW_MS } = {}) {
  if (!a || !a.key) return null;
  if (now - (a.lastAttemptAt || 0) < floorMs) return null;
  const age = now - (a.fetchedAt || 0);
  const cross = a.projCrossInMs == null ? NaN : Number(a.projCrossInMs);
  if (Number.isFinite(cross) && cross > 0 && cross <= projWindowMs && age >= floorMs && cross < nextScheduledReadMs(a, now, { driftPct, maxAgeMs, idleMaxAgeMs })) {
    // ONE READING PER BUCKET (quota r2): a bucket whose window already bought
    // a projection read is never asked again; the r1 instant band (± projMoveMs
    // of the last bought instant) stays as the secondary guard. A reading
    // younger than the floor (a passive one) IS the reading — `age >= floorMs`.
    const bought = a.projReadCrossAt == null ? NaN : Number(a.projReadCrossAt);
    if (!projectionBucketBought(a, now) && !(Number.isFinite(bought) && Math.abs(now + cross - bought) <= projMoveMs)) return 'projection';
  }
  if ((a.estDriftPct || 0) >= driftPct) return 'drift';
  if (age >= maxAgeMs && a.activeBurn) return 'stale-active';
  return age >= idleMaxAgeMs ? 'stale-idle' : null;
}
function decideCliRefresh(list, now, { floorMs = 5 * 60e3, driftPct = 4, maxAgeMs = 45 * 60e3, idleMaxAgeMs = 60 * 60e3, maxPerTick = 1, projMoveMs = PROJECTION_MOVE_MS, projWindowMs = PROJECTION_WINDOW_MS } = {}) {
  const opts = { floorMs, driftPct, maxAgeMs, idleMaxAgeMs, projMoveMs, projWindowMs };
  const eligible = (list || []).map((a) => ({ a, why: cliRefreshWhy(a, now, opts) })).filter((x) => x.why);
  const proj = (x) => (x.why === 'projection' ? Number(x.a.projCrossInMs) : Infinity);
  // THE ASK ROTATES INSIDE A PACING SET (B-87fd identity unit 4, 主开发 r3680): a set's members carry ONE set of inputs (the set's
  // freshest reading, its one attempt floor), so they tie; the member whose OWN reading is oldest (`ownFetchedAt`) is asked — the
  // count stays the set's, and no member's own reading is left to freeze. An entry without it ties as before (the list's order)
  const own = (x) => Number(x.a.ownFetchedAt != null ? x.a.ownFetchedAt : (x.a.fetchedAt || 0)) || 0;
  eligible.sort((x, y) => (proj(x) - proj(y)) || ((y.a.estDriftPct || 0) - (x.a.estDriftPct || 0)) || ((x.a.fetchedAt || 0) - (y.a.fetchedAt || 0)) || (own(x) - own(y)));
  return eligible.slice(0, maxPerTick).map((x) => x.a.key);
}

// ── THE PROJECTION (B-f69c ③, 2026-09-23) ──────────────────────────────────
// The pool decides on the ESTIMATED view of NOW; between two readings that is
// the best it has, and at a fast burn it is not enough — a bucket 4 points
// above its line at 1 %/min is across it before any scheduled reading lands.
// `burn` = {fiveHour|sevenDay|'scoped:<name>': utilization per MINUTE} from
// the estimator (usage-estimator burnRates); an absent key is no claim.
// Two uses, both PURE here:
//   projectCacheAhead — the view `leadSec` from now: every bucket advanced by
//     its own burn, except a window that resets inside the lead (it refills;
//     advancing a spent number past its own reset would invent a wall) and an
//     empty window (nobody is spending in it — B-8b12);
//   projectionCrossing — when the soonest bucket crosses its switch line (the
//     hot bar on a hot pool, the hard bar otherwise), strictly in the FUTURE:
//     a bucket already under its line is the estimate's business, not a
//     projection's.
// THE WARM RULES STAND: the engine hands a projected view ONLY to a decision
// about a conversation whose prompt cache is COLD. A projection alone never
// moves a warm conversation — it can only buy the fresh reading (the auto-cli
// fast rung above) that the owner's warm-cache and first-stop rules then
// judge exactly as before.
// PROJECTION_LEAD_SEC is the fast rung's own floor: the longest a reading the
// projection asked for can be withheld by pacing — so an early move covers
// exactly the stretch no fresh reading can cover. It holds because the read is
// spent inside PROJECTION_WINDOW_MS of the line (quota r3), so the reading
// the crossing is judged on is at most the floor + the lead old.
const PROJECTION_LEAD_SEC = 300;
function _burnKey(kind, b) { return kind === 'scoped' ? 'scoped:' + String((b && b.name) || '').trim().toLowerCase() : kind; }
function projectCacheAhead(cache, burn, nowSec, leadSec = PROJECTION_LEAD_SEC) {
  if (!cache || typeof cache !== 'object' || !burn || !(leadSec > 0)) return cache;
  let moved = false;
  const adv = (b, key) => {
    if (!b || typeof b !== 'object') return b;
    const r = Number(burn[key]);
    if (!(r > 0) || b.state === 'empty' || !bucketStatesSpend(b)) return b;
    const u = Number(b.utilization);
    if (!Number.isFinite(u)) return b;
    const reset = Number(b.resetsAt) || 0;
    if (reset && reset <= nowSec + leadSec) return b; // it refills inside the lead
    moved = true;
    return { ...b, utilization: Math.min(1.2, u + (r * leadSec) / 60), projected: true };
  };
  const out = { ...cache, fiveHour: adv(cache.fiveHour, 'fiveHour'), sevenDay: adv(cache.sevenDay, 'sevenDay') };
  if (Array.isArray(cache.scopedWeekly)) out.scopedWeekly = cache.scopedWeekly.map((b) => adv(b, _burnKey('scoped', b)));
  if (!moved) return cache;
  out.projectedAheadSec = leadSec;
  return out;
}
function projectionCrossing(cache, burn, nowSec, { hot = false } = {}) {
  if (!cache || typeof cache !== 'object' || !burn) return null;
  const rows = [['fiveHour', cache.fiveHour, '5h', 'fiveHour'], ['weekly', cache.sevenDay, '7d', 'sevenDay']];
  for (const b of Array.isArray(cache.scopedWeekly) ? cache.scopedWeekly : []) rows.push(['weekly', b, String((b && b.name) || 'model cap'), _burnKey('scoped', b)]);
  let best = null;
  for (const [kind, b, label, key] of rows) {
    const rem = bucketRemaining(b, nowSec);
    const pctPerMin = (Number(burn[key]) || 0) * 100;
    if (rem == null || !(pctPerMin > 0) || (b && b.state === 'empty')) continue;
    const line = hot ? THRESH[kind].hot : THRESH[kind].hard;
    if (rem < line) continue; // already under: the estimate of NOW decides that
    const inSec = ((rem - line) / pctPerMin) * 60;
    const reset = bucketCounts(b) ? (Number(b.resetsAt) || 0) : 0;
    if (reset && reset <= nowSec + inSec) continue; // it refills before it gets there
    if (!best || inSec < best.inSec) best = { inSec: Math.round(inSec), label, kind, remaining: rem, line, pctPerMin: Math.round(pctPerMin * 100) / 100, band: hot ? 'soft' : 'hard', resetsAt: reset }; // resetsAt = the window the crossing is in (0 = unknown) — the auto-cli memory's key half
  }
  return best;
}

// ── quotaVerdict (2.369.0, owner-designed: "在账户系统里统一管理这个信息
// 的计算，纯基于剩余用量") — THE one verdict for "is this account usable
// right now, and if not, when does it unblock". Same THRESH table and the
// same bucketRems primitives as decidePoolSwitch — one source of truth, no
// twin. tier 'hot' = the usability line the owner set (5h<10%, weekly<5%);
// 'hard' = the pool candidate gate's stricter line. blockedUntil = MAX over
// the dead buckets' FUTURE resets (a session unblocks only when ALL dead
// buckets reset); 0 when any dead bucket's next reset is unknown — the
// caller PROBES instead of guessing (the passive cache legitimately loses a
// window's resetsAt when it rolls over: the next window's reset only exists
// after a fresh reading).
function quotaVerdict(cache, nowSec, { tier = 'hot' } = {}) {
  const brs = bucketRems(cache, nowSec);
  if (!brs.length) return { usable: null, known: false, blockedUntil: 0, dead: [], deadBuckets: [], until: null, reason: 'no usage data' };
  const line = (b) => THRESH[b.kind][tier];
  const dead = brs.filter((b) => b.remaining < line(b));
  if (!dead.length) {
    // a window that has just landed SAYS so («5h 100% (reset at 20:00:00Z)»): a member whose wait ended this second is
    // usable with its reason, never a null wait the pool's min drops (pool-silent-members R4)
    return { usable: true, known: true, blockedUntil: 0, dead: [], deadBuckets: [], until: null, reason: brs.map((b) => `${b.label} ${Math.round(b.remaining)}%${resetLanded(b.resetsAt, nowSec) ? ` (reset at ${resetAtText(b.resetsAt)})` : ''}`).join(' · ') };
  }
  // the wait ends RESET_GRACE_SEC after the LAST stated reset (a stated reset
  // that passed less than a minute ago still counts, it has not landed yet)
  // (a dead bucket's reset is never landed — resetLanded made it 100 % free — so this is «known» vs «unknown» only)
  const futureResets = dead.map((b) => (b.resetsAt && !resetLanded(b.resetsAt, nowSec) ? b.resetsAt + RESET_GRACE_SEC : 0));
  const blockedUntil = futureResets.every(Boolean) ? Math.max(...futureResets) * 1000 : 0;
  // B-73fe (2026-09-17): the verdict SAYS which bucket sets its wait. An
  // identity unblocks when the LAST of its dead buckets resets (c1206711 #2),
  // so `until` is that bucket — the one the arm card must name — and
  // `deadBuckets` are the rest of the story (the 5h that resets at 7am AND
  // the Fable cap at 2 % that keeps the member dead past it). Reporting only:
  // no threshold reads these.
  const deadBuckets = dead.map((b) => ({ label: b.label, kind: b.kind, remaining: Math.round(b.remaining), line: line(b), resetsAt: b.resetsAt && !resetLanded(b.resetsAt, nowSec) ? b.resetsAt : 0 })); // the STATED instant (the card names it); the grace lives in blockedUntil
  const last = blockedUntil ? deadBuckets.reduce((m, b) => (b.resetsAt > (m ? m.resetsAt : 0) ? b : m), null) : null;
  return {
    usable: false, known: true, blockedUntil,
    dead: dead.map((b) => b.label),
    deadBuckets,
    until: last ? { label: last.label, resetsAt: last.resetsAt } : null,
    reason: dead.map((b) => `${b.label} ${Math.round(b.remaining)}% < ${line(b)}%`).join(' · '),
  };
}

/** THE conversation label a pool notice shows — the SAME name the sidebar
 *  shows, resolved server-side. The user's custom rename lives in
 *  user-state.json `customNames`, keyed `<backend>:<backendSessionId>` (the
 *  client's getSessionKey), and is applied only in the sidebar merge; the live
 *  session object carries `.name` = the discovery/first-message name. A notice
 *  that reads `session.name` alone shows the first sentence of the chat instead
 *  of "B2B助手". PURE so test-pool-auto can pin it. customNames may be null.
 *  Precedence mirrors recordUsageAttribution's id (claudeSessionId first) and
 *  the client's legacy fallbacks (bare backend-session-id, then the webui id). */
function conversationDisplayName(session, customNames, fallbackId = '') {
  const s = session || {};
  const cn = customNames || {};
  const bsid = s.claudeSessionId || s.backendSessionId || null;
  const keys = [];
  if (bsid) keys.push(`${s.backend || 'claude'}:${bsid}`, bsid);
  if (s.sessionKey) keys.unshift(s.sessionKey);
  if (fallbackId) keys.push(fallbackId);
  for (const k of keys) {
    const v = k && Object.hasOwn(cn, k) ? cn[k] : null;
    if (v && String(v).trim()) return String(v).trim();
  }
  if (s.name && String(s.name).trim()) return String(s.name).trim();
  return fallbackId || '';
}

// ── THE MEMBER-BOUND POOL's TWO DECISIONS (B-4373 unit A — the coordinator's memo, its unit 1; r6755 / r6758) ──────────────
// A MEMBER-BOUND pool (backend-caps deriveMemberBound: a pool of a harness whose conversation lives in ONE account's own store) has
// no link and no default member: a conversation starts on ONE real account and stays there until a person's press moves it. These
// two decisions read ONLY what they are handed — no file, no clock but `nowSec`, no harness name, no vendor word. Per member:
// quota-model `remaining(set, { family: limitId })`; a null `limitId` (the model's limit is not known) means the minimum over every
// limit — judged by the tightest, never guessed.
//   CLASSES  ROOM (a stated room above 0) · UNREAD (its reading states nothing for the limit) · AT LIMIT (no room left in a window
//            of the limit, or a STANDING WALL of the account for that limit — any limit when the limit is unknown — until its reset)
//   ORDER    most room first (a tie: the members' order), then UNREAD in the members' order; AT LIMIT never — unless every member
//            is, then (the start only) the one whose limit lifts first
//   BASIS    'read' · 'tightest' (the limit unknown) · 'unread' · 'lifted-unread' (a window it rests on had a stated reset that has
//            PASSED with no reading since: never «read») · 'all-at-limit'
// An account the conversation LEFT at a wall (`left`: [{account, until}]) is no candidate for THAT conversation until the reset that
// wall stated, whatever a later reading says. A PINNED conversation (a named account, no pool mark) gets no answer. Every answer names
// the account that would pay (`member`) and the age of the reading it rests on (`readAt`, ms — the OLDEST instant of its windows).
const secOf = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? (n > 1e12 ? Math.floor(n / 1000) : n) : null; };
const msOf = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
/** one member's class for one limit (see above) → { cls: 'room'|'unread'|'at-limit', pct, readAt, liftsAt (s|null), lifted } */
function boundMemberFacts(m, { limitId = null, walls = [], nowSec }) {
  const set = { limits: Array.isArray(m && m.limits) ? m.limits : [] };
  const fam = typeof limitId === 'string' && limitId ? limitId : null;
  let wallUntil = null;
  for (const w of Array.isArray(walls) ? walls : []) {
    if (!w || w.account !== m.id) continue;
    if (fam && w.limitId && w.limitId !== fam) continue;   // a spent group never counts against the other group's conversation
    const u = secOf(w.until);
    if (u != null && u > nowSec && (wallUntil == null || u > wallUntil)) wallUntil = u;
  }
  let readAt = null, lifted = false, spentUntil = null, spentUnknown = false;
  for (const l of applicableLimits(set, { family: fam })) {
    for (const w of spendingWindows(l)) {
      const at = msOf(w.measuredAt) != null ? msOf(w.measuredAt) : msOf(l.fetchedAt);
      if (at != null && (readAt == null || at < readAt)) readAt = at;
      const rs = secOf(w.resetsAt);
      if (rs != null && rs <= nowSec) { lifted = true; continue; }
      const rem = windowRemaining(w, nowSec);
      if (rem != null && rem <= 0) { if (rs == null) spentUnknown = true; else if (spentUntil == null || rs > spentUntil) spentUntil = rs; }
    }
  }
  let r = null; try { r = limitRemaining(set, { family: fam, nowSec }); } catch { r = null; }
  if (wallUntil != null) return { cls: 'at-limit', pct: 0, readAt, liftsAt: spentUnknown ? null : Math.max(wallUntil, spentUntil || 0), lifted: false };
  if (!r || !r.known) return { cls: 'unread', pct: null, readAt: null, liftsAt: null, lifted: false };
  if (!(Number(r.remaining) > 0)) return { cls: 'at-limit', pct: 0, readAt, liftsAt: spentUnknown ? null : spentUntil, lifted: false };
  return { cls: 'room', pct: Number(r.remaining), readAt, liftsAt: null, lifted };
}
function boundClasses({ members = [], limitId = null, walls = [], left = [], nowSec = null, except = null } = {}) {
  const now = secOf(nowSec);
  if (now == null) throw new TypeError('decideBoundStart / decideBoundMove: nowSec (the caller\'s clock) is required — the decision reads no clock of its own');
  const gone = new Set((Array.isArray(left) ? left : []).filter((x) => x && typeof x.account === 'string' && (secOf(x.until) == null || secOf(x.until) > now)).map((x) => x.account));
  const room = [], unread = [], atLimit = [];
  (Array.isArray(members) ? members : []).forEach((m, i) => {
    if (!m || typeof m.id !== 'string' || !m.id || m.id === except || gone.has(m.id)) return;
    const f = boundMemberFacts(m, { limitId, walls, nowSec: now });
    (f.cls === 'room' ? room : f.cls === 'unread' ? unread : atLimit).push({ id: m.id, i, ...f });
  });
  room.sort((a, b) => (b.pct - a.pct) || (a.i - b.i));
  atLimit.sort((a, b) => ((a.liftsAt == null) - (b.liftsAt == null)) || ((a.liftsAt || 0) - (b.liftsAt || 0)) || (a.i - b.i));
  return { room, unread, atLimit, now };
}
const boundAnswer = (x, limitId) => (x.cls === 'room'
  ? { member: x.id, basis: x.lifted ? 'lifted-unread' : (limitId ? 'read' : 'tightest'), pct: x.pct, readAt: x.readAt, liftsAt: null }
  : { member: x.id, basis: 'unread', pct: null, readAt: null, liftsAt: null });
/** THE START (a new conversation on a member-bound pool). `members` = the pool's SIGNED-IN members in order, each {id, limits} (a typed
 *  reading's limits as held); `limitId` = the descriptor's quota.limitIdOf(model) (null: unknown); `walls` = the standing walls
 *  [{account, limitId, until s}]; `left` = the accounts this conversation left at a wall [{account, until s}]; `pinned`; `nowSec`.
 *  → null (pinned) | { member, basis, pct, readAt, liftsAt } | { member: null, basis: 'no-member' } */
function decideBoundStart({ members = [], limitId = null, walls = [], left = [], pinned = false, nowSec = null } = {}) {
  if (pinned) return null;
  const lid = typeof limitId === 'string' && limitId ? limitId : null;
  const { room, unread, atLimit } = boundClasses({ members, limitId: lid, walls, left, nowSec });
  if (room.length) return boundAnswer(room[0], lid);
  if (unread.length) return boundAnswer(unread[0], lid);
  if (atLimit.length) { const x = atLimit[0]; return { member: x.id, basis: 'all-at-limit', pct: 0, readAt: x.readAt, liftsAt: x.liftsAt }; }
  return { member: null, basis: 'no-member', pct: null, readAt: null, liftsAt: null };
}
/** THE MOVE (a conversation of the pool met a limit on `from`): the best OTHER member — never `from`, never an account it left, never
 *  one at its limit. Same inputs as the start, plus `from`. → null (pinned) | { member, basis, pct, readAt } |
 *  { member: null, basis: 'none', firstLift: { member, liftsAt } | null } (no other account has room: the first of them to lift) */
function decideBoundMove({ members = [], limitId = null, walls = [], left = [], pinned = false, from = null, nowSec = null } = {}) {
  if (pinned) return null;
  const lid = typeof limitId === 'string' && limitId ? limitId : null;
  const { room, unread, atLimit } = boundClasses({ members, limitId: lid, walls, left, nowSec, except: from });
  if (room.length) return boundAnswer(room[0], lid);
  if (unread.length) return boundAnswer(unread[0], lid);
  const first = atLimit.find((x) => x.liftsAt != null) || null;
  return { member: null, basis: 'none', pct: null, readAt: null, liftsAt: null, firstLift: first ? { member: first.id, liftsAt: first.liftsAt } : null };
}
/** THE CONTINUE AFTER THAT MOVE (主开发 r15151 / r15169), its facts judged before anything is read or sent: may the conversation go on by itself on
 *  the account it landed on? `enabled` = its own switch for automatic continue, now; `moved` = the move landed; `live` = the move ended a
 *  running CLI (a restart is due); `stop` = the stop the wall made {at: when its turn ended, since: when that turn began, failed: it ended in
 *  the error, person: a person pressed Stop in it}; `openedAt` = when the ended run's newest turn began (0: none known). A turn begun after
 *  the stop is the conversation's own: the stop is over. → {go: true, why: null} | {go: false, why}. The proof that the stopped message
 *  reached the conversation is read AFTER this (the harness's own `resume.stopReached`): no proof, no continue. */
function boundContinueVerdict({ enabled = false, moved = false, live = false, stop = null, openedAt = 0 } = {}) {
  const no = (why) => ({ go: false, why });
  if (moved !== true || live !== true) return no('not-moved');
  if (enabled !== true) return no('switched-off');
  if (!stop || !(Number(stop.at) > 0) || !(Number(stop.since) > 0)) return no('stop-not-known');
  if (stop.person === true) return no('person-stop');
  if (stop.failed !== true) return no('not-stopped-by-it');
  if (Number(openedAt) > Number(stop.at)) return no('later-turn');
  return { go: true, why: null };
}

// B-ae8c (主开发 r12001): THE JOURNAL'S WORD FOR AN ACCOUNT, ONE SPELLING — moved here from src/server/usage-pool-engine.js, bodies
// unchanged, so every file that prints an account in the journal (the engine, auto-resume, reading-repair) requires it from a PURE module
/** a group's name's KIND — 'org' | 'email' | 'acct' | null — past a harness's own prefix (the names' precedence and the retire's
 *  journal words read the one spelling) */
function nameKindOf(k) { const r = /^(?:[a-z][a-z0-9-]*:)?(org|email|acct):/.exec(String(k || '')); return r ? r[1] : null; }
/** B-ae8c (主开发 r11965 / r11972 W1): THE JOURNAL'S WORD FOR AN ACCOUNT — the one helper every journal line prints through where a
 *  name lookup stood. A row's id prints as itself; a name of the EMAIL kind, and any value holding an at-sign, prints as its KIND and
 *  never its value («email:…»; an org or acct kind keeps its code); nothing → «?» (as the lookup said). The journal is carried off the
 *  machine (src/opslog.js, the incident ring): no person's address in it, as personNameOf / rowWordOf / labelOf never printed one. */
function journalWordOf(v) {
  if (v == null || v === '') return '?';
  const s = String(v), k = nameKindOf(s);
  if (k === 'email' || s.includes('@')) return `${k || 'email'}:…`;
  return s;
}
/** B-ae8c step two (主开发 r12234, its follow r12353): THE JOURNAL'S WORDS FOR A FREE TEXT — an error's message, or a why that is a
 *  sentence and not a code, beside the journal's word for an account. In order: the input BOUNDED first (its head, FREE_TEXT_HEAD past
 *  the bound: a vendor's page of tens of kilobytes never reaches the pattern) and, where the head CUT the input, its LAST run dropped
 *  (the run the cut may have split — by construction, never part of an address before its at-sign: r12355); its
 *  credential shapes redacted by the doors' own reader (src/secret-shapes.js: a header's or a query's secret carries no at-sign);
 *  every run of line breaks and control characters ONE blank (one notice, one journal line); each run of non-blank characters that
 *  holds an at-sign its journal word for an address (journalWordOf: «email:…» — the runs split once, never a backtracking pattern);
 *  THEN the final cut (masked before it: a cut never leaves part of an address). A whole path stays (the two doors mask it). PURE. */
const FREE_TEXT_HEAD = 512;
const JOURNAL_SEP = /[\s\u0000-\u001f\u007f-\u009f\u2028\u2029]/;   // what ends a run: a blank, a line break, a control character
function journalTextOf(v, max = 160) {
  const all = String(v == null ? '' : v);
  let s = all.slice(0, max + FREE_TEXT_HEAD);
  if (all.length > s.length) { let e = s.length; while (e > 0 && !JOURNAL_SEP.test(s[e - 1])) e--; s = s.slice(0, e); }   // the cut's own run goes
  try { s = redactSecrets(s).text; } catch { }
  s = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').split(/(\s+)/).map((w) => (w.includes('@') ? journalWordOf(w) : w)).join('');
  return s.length > max ? `${s.slice(0, Math.max(1, max - 1))}…` : s;
}
/** B-ae8c (主开发 r11988 (1)): THE JOURNAL'S TWIN OF A READING-LAG REASON. src/reading-lag.js decideReadingTarget words the account by
 *  the key it is handed, raw (inside its mirror: byte-identical in data/bin/vibespace-usage, whose words stay). The key rides beside
 *  the words and the journal's twin says it as journalWordOf does — a row's id is itself, so most reasons come back unchanged. */
function lagReasonJournal(reason, key) {
  const s = String(reason == null ? '' : reason);
  if (key == null || key === '') return s;
  const k = String(key), w = journalWordOf(k);
  return w === k ? s : s.split(k).join(w);
}
module.exports = {
  decideBoundStart, decideBoundMove, // B-4373 unit A: the member-bound pool's two decisions (the memo's unit 1)
  boundContinueVerdict, // r15151: whether a conversation such a move restarted goes on by itself
  said, enOfSaid, i18nOfSaid, poolBlockedSaid, poolCreditsSaid, unplaceableSaid, poolNoticeKeys, BLOCKED_KEYS, POOL_NOTICE_KEYS, UNPLACEABLE_PLURALS, unplaceablePluralsOf,   // 主开发 r8329 / r8373: the pool's words as templates
  wallDoor, evalGateOpen, EVAL_GATE_MS,
  quotaVerdict, nowSecOf, resetLanded, resetAtText, unplaceableText, poolCheckingNotice, namedMembersOf, conversationDisplayName, priorityOrder, priorityRankOf, decidePinnedPlacement, memberBills, soonestUsableMember, poolTiers, decideStart,
  CROSS_PROVIDER_MODES, crossProviderMode, BOUND_MOVE_MODES, boundMoveMode, providerKey, providerLabel, sameProvider, fallbackOnlyOf, resolveModel, servesModel, hotSwitchFor,
  classifyAuthFailure, memberLapsed, lapseCleared, readingFingerprint, serveAfterFailure, SERVE_LAPSED, decideCliRefresh, cliRefreshWhy, nextScheduledReadMs, projectionBucketBought, projectionReadsAfter, PROJECTION_LEAD_SEC, PROJECTION_MOVE_MS, PROJECTION_WINDOW_MS, PROJECTION_MEMORY_MS, PROJECTION_RECORD_MAX_MS, projectCacheAhead, projectionCrossing, SWITCH_THRESHOLD_PCT, THRESH, RESET_GRACE_SEC, rankPoolMembers, UNKNOWN_REMAINING_PCT, PROACTIVE_MARGIN_SEC, MIN_GAIN_PCT, SPARE_MOVE_MARGIN_PCT, cacheTtlSecFor, recordCacheFact, warmCache, conversationInTurn, bucketRemaining, bucketRems, accountRemaining, weeklyDeadline, spareLaneRemaining, decidePoolSwitch, poolBlockedNotice, poolBlockedDetail, poolNoticeCut, NOTICE_NAMES_MAX, poolCreditsNotice, PROVING_HOLD_MS, provingText, provingWindowOf,
  nameKindOf, journalWordOf, journalTextOf, FREE_TEXT_HEAD, lagReasonJournal };   // B-ae8c (主开发 r12001): the journal's word for an account — one spelling, PURE
