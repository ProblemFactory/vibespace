'use strict';
// LOGIN-EXPIRY WATCH (2026-09-07) — the passive sweep that turns
// src/login-expiry.js's reading of each subscription's credential file into
// exactly three "For you" inbox items per login: 24 h left, 1 h left, expired.
//
// WHY IT EXISTS: until now VibeSpace only reacted AFTER a turn had already
// died — the pool's auth-failure eviction logged "[pool] auth-failure evict …"
// and moved the conversation to another member, so the user saw a dead turn,
// then it "worked again", and nobody was ever told to re-login. The expiry is
// READABLE HOURS IN ADVANCE (claudeAiOauth.refreshTokenExpiresAt is absolute
// and does not move with access-token refreshes), so the honest thing is to
// say it while the user can still act.
//
// §ban-safety: this sweep only READS FILES. No vendor call, no probe, no
// token use — the timer here is the same class as the existing long-lived
// token sweep in server.js (boot + interval, local reads, notice-deduped).
//
// ONCE-PER-THRESHOLD, ACROSS RESTARTS: the decision is the pure
// `reviewWarnings` transition; this module only persists its ledger
// (data/login-expiry.json, atomic tmp+rename like every other store) and
// files the item. A re-login (a different refreshTokenExpiresAt) drops the
// member's ledger, so all three warnings go silent again.
//
// RECOVERY (2026-09-07, measured on this instance): "goes silent again" was
// only half of it. Silencing FUTURE filings does nothing about the items
// ALREADY IN THE INBOX — the owner re-logged two members, their credential
// files carried fresh tokens and a deadline 29 days out, and the "For you"
// panel still listed `Claude login for "Fish Max" is signed out …` as OPEN,
// forever, until someone ticked it off by hand. An inbox item is a claim
// about the world; when the world stops matching it, the thing that filed it
// must retract it. So the ledger now remembers the item IDS it filed for each
// member's deadline, and a real re-login RESOLVES them through the store's own
// setStatus (which saves + broadcasts, so every open client updates live) and
// says so in the journal. Three things it must never do: reopen or re-resolve
// an item the USER already handled, touch an item filed by anything else (an
// agent's vibespace-ask — we only ever act on ids from our own ledger, and we
// re-check the item before touching it), or count a credentials REWRITE that
// keeps the same deadline as a re-login (see `reloggedIn`).
const fs = require('fs');
const OF = require('./owner-facts.js'); // lane agent-context-owner-facts (B-7960): a time the owner or an agent reads is in the owner's zone, named
const path = require('path');
const SR = require('../store-read.js');   // r3003 (d), lane hub-loop-stalls: login-expiry.json under the store-read law…
const HOLD = require('../store-read-hold.js');   // …and its hold: a failed read held, never read as «nothing filed yet»
const { loginAgeText, reviewWarnings, reloggedIn, shortSession, WARN_STAGES, ledgerExp, OAT_ONLY } = require('../login-expiry.js');
const { journalWordOf } = require('../account-pool-auto.js');   // B-ae8c (主开发 r12279, unit 3): the journal says a row by its id

// 5 min: the 1 h rung needs a cadence well under an hour, and a file stat +
// JSON.parse per subscription is cheap enough that this never shows up next
// to the discovery sweeps. (The oat sweep's 6 h cadence would sail past the
// 1 h threshold entirely — the same "a one-shot sweep sails past" note that
// made THAT one an interval.)
const SWEEP_MS = 5 * 60e3;
const BOOT_DELAY_MS = 25 * 1000; // after the account store + user-todos exist and boot has settled
// The inbox bucket for account-level items. Not a session: these belong to
// the INSTANCE, and the panel's jump lands on Manage Agents (the same shape
// the 'jobs' bucket uses for job-borne items).
const INBOX_KEY = 'accounts';
// 'oat-only' is LOW (2026-10-13): the row still serves on its long-lived token —
// only the usage refresh needs a re-login, so it is a note, never "sessions fail".
const URGENCY = { [OAT_ONLY]: 'low', '24h': 'normal', '1h': 'high', expired: 'urgent' };
// Who resolved it, for the panel's "recently resolved" tail. Not 'user' (the
// user did not tick it) and not 'agent' (no agent did anything) — the watch
// retracted its own claim, and the panel says "automatically".
const RESOLVED_BY = 'system';
// "We were watching across the login" — three sweeps of slack, so a tick that
// ran late (a busy event loop, an immediate post-login sweep landing just
// after a scheduled one) still counts as continuous observation.
const WITNESS_SWEEPS = 3;

// lane ui-language (the walk's chat-cards-3: this item stood English on a Chinese card): the SAME words as keys — the page
// words them in the reader's language; an instant rides as { at } (the page prints it in its own zone and format), a span as
// a unit key. The stored `text` stays the English above (UserTodoManager.add is idempotent BY TEXT).
const i18nKey = (s) => s;
const atOf = (ms) => (Number(ms) > 0 ? { at: Number(ms) } : { key: i18nKey('an unknown time') });
function spanOf(ms) {
  const v = Math.abs(Number(ms) || 0);
  if (v < 90 * 1000) return { key: i18nKey('{n} sec'), params: { n: Math.max(1, Math.round(v / 1000)) } };
  if (v < 90 * 60e3) return { key: i18nKey('{n} min'), params: { n: Math.round(v / 60e3) } };
  if (v < 36 * 3600e3) return { key: i18nKey('{n} h'), params: { n: Math.round(v / 3600e3) } };
  return { key: i18nKey('{n} days'), params: { n: Math.round(v / 86400e3) } };
}
/** The item's words as keys (the twin of itemTextFor, branch for branch). */
function itemWordsFor(stage, name, info, opts = {}) {
  const when = atOf(info.refreshExpiresAt);
  if (info?.state === OAT_ONLY) {
    const until = atOf(info.oatValidUntil);
    if (stage === OAT_ONLY) return { key: i18nKey('Claude login for "{name}" ended {when} — its sessions keep running on the long-lived token (valid until {until}); only the usage refresh (⟳) needs a re-login in Manage Agents'), params: { name, when, until } };
    return { key: i18nKey('The long-lived token for "{name}" ends in {left} ({until}) and its login already ended — re-mint the token or re-login in Manage Agents'), params: { name, left: spanOf(info.msLeft), until } };
  }
  if (info?.oatExpired) return { key: i18nKey('Claude login and the long-lived token for "{name}" have both ended (token {until}) — every session on it fails; re-mint the token or re-login in Manage Agents'), params: { name, until: atOf(info.oatValidUntil) } };
  if (info?.state === 'logged-out') {
    return typeof info.msLeft === 'number' && info.msLeft <= 0
      ? { key: i18nKey('Claude login for "{name}" is signed out — the CLI cleared its tokens (its login session ended {when}); re-login it in Manage Agents'), params: { name, when } }
      : { key: i18nKey('Claude login for "{name}" is signed out — the CLI cleared its tokens; re-login it in Manage Agents'), params: { name } };
  }
  if (stage === 'expired' || info?.state === 'expired') return { key: i18nKey('Claude login for "{name}" expired {when} — re-login it in Manage Agents'), params: { name, when } };
  const fits = typeof info.msLeft === 'number' && typeof opts.spanMs === 'number' && opts.spanMs >= info.msLeft && shortSession(opts.spanMs);
  return fits
    ? { key: i18nKey('Claude login for "{name}" expires in {left} ({when}) — re-login it in Manage Agents (its last login session lasted only ~{span} — this org\'s session policy may be short)'), params: { name, left: spanOf(info.msLeft), when, span: spanOf(opts.spanMs) } }
    : { key: i18nKey('Claude login for "{name}" expires in {left} ({when}) — re-login it in Manage Agents'), params: { name, left: spanOf(info.msLeft), when } };
}
/** The detail's lines as keys (the twin of the English detail below). */
function detailWordsFor(a, info) {
  const ended = typeof info.msLeft === 'number' && info.msLeft <= 0;
  const state = { 'oat-only': i18nKey('login ended, long-lived token valid'), 'logged-out': i18nKey('signed out'), expired: i18nKey('expired'), expiring: i18nKey('expiring') }[info.state];
  return [
    { key: i18nKey('Account: {name}'), params: { name: a.name || a.id } },
    info.state === OAT_ONLY || ended ? { key: i18nKey('Login session ended: {when}'), params: { when: atOf(info.refreshExpiresAt) } } : { key: i18nKey('Login session ends: {when}'), params: { when: atOf(info.refreshExpiresAt) } },
    ...(info.state === OAT_ONLY ? [{ key: i18nKey('Long-lived token valid until: {until}'), params: { until: atOf(info.oatValidUntil) } }] : []),
    { key: i18nKey('State: {state}'), params: { state: state ? { key: state } : String(info.state || '') } },
    info.state === OAT_ONLY
      ? { key: i18nKey('This account\'s OAuth login and its long-lived token are two separate facts. Its own sessions start on the token, so they keep running; the usage refresh (⟳) reads the usage panel, which needs the OAuth login (the token is inference-only), and a POOL cannot use the token (a pooled session reads the login file). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.') }
      : { key: i18nKey('A Claude subscription login has its own absolute lifetime — refreshing the access token does NOT extend it. When it runs out the CLI cannot refresh, every turn on this account fails, and VibeSpace can only route around it (pooled sessions) or stop (everything else). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.') },
  ];
}

function fmtWhen(ms) {
  if (!ms) return 'an unknown time';
  try { return OF.when(ms); } catch { return 'an unknown time'; }
}

/** The item text for a rung. Includes the ACCOUNT NAME and the EXPIRY TIME
 *  (the spec's two facts) and is STABLE for a given expiry, because
 *  UserTodoManager.add is idempotent BY TEXT — a stable text means a re-file
 *  can never mint a second item, and the ledger means it is never re-filed
 *  anyway. Text carries the absolute time, not "in 24h", for the same reason:
 *  an item read tomorrow must not lie about when it was written.
 *
 *  BRANCH ON THE STATE, NOT THE RUNG (round-3 verifier). `warnStageFor` maps
 *  BOTH 'expired' and 'logged-out' onto the terminal 'expired' rung — the rung
 *  answers "how urgent", the state answers "what happened". A wiped credential
 *  file is produced by ANY unrecoverable refresh (a revoked or rotated session,
 *  an explicit logout in an isolated dir), not only by the deadline passing,
 *  and the CLI KEEPS refreshTokenExpiresAt when it blanks the tokens — so that
 *  deadline can still be in the FUTURE. Round 1 then filed an `urgent` item
 *  saying the login "expired" at a date weeks out, while the chip on the very
 *  same account row (loginExpiryChipHtml, which does branch on the state)
 *  correctly said "login signed out". Two surfaces, one record, opposite
 *  claims. The deadline is not dropped — it rides in `detail`, next to the
 *  state — and it is still quoted here when it is genuinely in the past. */
function itemTextFor(stage, name, info, opts = {}) {
  const when = fmtWhen(info.refreshExpiresAt);
  // LOGIN and TOKEN are two facts: an oat-only row speaks about the token it lives on
  if (info?.state === OAT_ONLY) {
    const until = fmtWhen(info.oatValidUntil);
    if (stage === OAT_ONLY) return `Claude login for "${name}" ended ${when} — its sessions keep running on the long-lived token (valid until ${until}); only the usage refresh (⟳) needs a re-login in Manage Agents`;
    return `The long-lived token for "${name}" ends in ${loginAgeText(info.msLeft)} (${until}) and its login already ended — re-mint the token or re-login in Manage Agents`;
  }
  if (info?.oatExpired) return `Claude login and the long-lived token for "${name}" have both ended (token ${fmtWhen(info.oatValidUntil)}) — every session on it fails; re-mint the token or re-login in Manage Agents`;
  if (info?.state === 'logged-out') {
    const ended = typeof info.msLeft === 'number' && info.msLeft <= 0 ? ` (its login session ended ${when})` : '';
    return `Claude login for "${name}" is signed out — the CLI cleared its tokens${ended}; re-login it in Manage Agents`;
  }
  if (stage === 'expired' || info?.state === 'expired') return `Claude login for "${name}" expired ${when} — re-login it in Manage Agents`;
  const left = loginAgeText(info.msLeft);
  // A measured span only describes THIS session while it is at least as long
  // as what is still left of it. A recorded 2 h span under a deadline 20 h
  // away is a leftover from some earlier login, not a policy — say nothing.
  const fits = typeof info.msLeft === 'number' && typeof opts.spanMs === 'number' && opts.spanMs >= info.msLeft;
  return `Claude login for "${name}" expires in ${left} (${when}) — re-login it in Manage Agents${fits ? shortSessionHint(opts.spanMs) : ''}`;
}

/** THE SESSION-POLICY HINT, on the 24 h / 1 h rungs only (2026-09-07).
 *
 *  "Re-login it" is advice that reads very differently depending on whether
 *  this account's logins last three weeks or one day: on a 24 h org SSO
 *  policy, the user is going to be back here tomorrow, and knowing THAT is
 *  the difference between "I'll do it later" and "I should ask IT". So when
 *  we have MEASURED this member's last login session and it came in under
 *  SHORT_SESSION_MS, the item says so.
 *
 *  It is a HINT and it says so ("may be"): we measured ONE session of ONE
 *  member, which is evidence about an org policy, not a reading of it. And it
 *  is only ever built from `measureLoginSpan`'s witnessed number — the naive
 *  version of this (deadline − credential-file mtime) reports a healthy
 *  30-day login as a 20-hour one, because every access-token refresh rewrites
 *  that file while the deadline stays put. Nothing to measure ⇒ nothing said.
 */
function shortSessionHint(spanMs) {
  if (!shortSession(spanMs)) return '';
  return ` (its last login session lasted only ~${loginAgeText(spanMs)} — this org's session policy may be short)`;
}

/** MEASURE the login session's full length, or answer null.
 *
 *  span = refreshTokenExpiresAt − the credential file's LOGIN write. The
 *  deadline is on disk; the login write is not, so it has to be witnessed
 *  against the OBSERVATION log (`seen`, one row per subscription, written on
 *  every sweep — as opposed to `members`, which only holds accounts we have
 *  something to say about):
 *   · the log confirmed this member ONE sweep ago (`seen.at`) and that was
 *     recent — we were actually watching, not booting after a week off;
 *   · the deadline CHANGED since then — an access-token refresh rewrites the
 *     file but never moves refreshTokenExpiresAt, so a new deadline can only
 *     have come from a login;
 *   · the file was written after that confirmation — so the write we are
 *     looking at is the one inside the window where the deadline changed.
 *  Together those pin the login write to a window one sweep wide, which is
 *  the whole error bar on the number. Miss any of them and we say nothing:
 *  a wrong "your sessions are ~2 h" is worse than no hint at all. */
function measureLoginSpan(info, seen, now, gapMs) {
  // Only a LIVE login has a session length: a wiped record INHERITS its
  // deadline rather than creating one, so it can never be a measurement.
  if (info?.state !== 'ok' && info?.state !== 'expiring') return null;
  const exp = info?.refreshExpiresAt ?? null;
  const w = typeof info?.writtenAt === 'number' && Number.isFinite(info.writtenAt) ? info.writtenAt : null;
  const at = typeof seen?.at === 'number' && Number.isFinite(seen.at) ? seen.at : null;
  if (exp == null || w == null || at == null) return null;
  if (now - at > gapMs) return null;          // the ledger was not running across the login
  if ((seen.exp ?? null) === exp) return null; // nothing was created — same session
  if (w < at) return null;                     // the file predates our last look
  const span = exp - w;
  // Sanity rails: a span of seconds is a clock artefact, and a span of a year
  // is not a login session either.
  return span > 60e3 && span < 400 * 86400e3 ? span : null;
}

/**
 * create(deps) — the standard factory (docs: 拆分 P1-P3 discipline).
 *   accounts   AccountManager (loginStateOf + list)
 *   userTodos  UserTodoManager (the "For you" inbox vibespace-ask writes to)
 *   dataDir    where the ledger lives
 *   log        console.log-shaped
 *   now        injectable clock (the suite drives the ladder on a fake one)
 */
function create({ accounts, userTodos, dataDir, log = () => {}, now = () => Date.now(), sweepMs = SWEEP_MS, writer = null } = {}) {
  let heldSaid = false;   // the held sweep is said once an unread episode
  const file = path.join(dataDir, 'login-expiry.json');
  let ledger = {};       // accountId → { exp, sent: [...], items: [{id,text}] } — what we have SAID
  // THE OBSERVATION LOG, separate from the warning ledger (2026-09-07):
  // accountId → { exp, at, spanMs? } for EVERY subscription, rewritten every
  // sweep. `ledger` is deliberately sparse — a healthy member has nothing to
  // remember and its row is dropped — but that is exactly the member whose
  // NEXT login we need to have witnessed in order to measure the session
  // length. Two different questions, two stores; conflating them either
  // resurrects "the ledger row is kept forever" or makes the measurement
  // impossible for every account that is not already in trouble.
  let seen = {};
  // WHEN THIS LEDGER STARTED WATCHING (round-2 verifier). A login that died
  // BEFORE this instant, and is no longer recent, is a PRE-EXISTING CONDITION
  // — its surface is the permanent red chip in Manage Agents, not an event
  // inbox. Without it the first sweep after the upgrade filed an `urgent` item
  // for every login that had ever died: three on the instance this was built
  // on, dead 15 h, 116 h and 700 h, none of them a routing member. Persisted,
  // so the grace is spent exactly once per install and a real death two
  // minutes before the upgrade still speaks.
  let since = null;
  // r5919 / r6005: «equal to the disk» is the WRITER's fact — the record tells it what its read gave (below) and hands keyOf: contentKey
  let timer = null;
  // r3003 (d), lane hub-loop-stalls — THE STORE-READ LAW (the release: ANY failed read or torn bytes = a fresh install — the next sweep
  // re-filed every warning already filed, lost the item ids a re-login retracts, reset `since` and the measured session lengths, then
  // saved that over the file). Through store-read's answer to the hold (src/store-read-hold.js, code `expiry_warnings_unread`). HELD: the
  // sweep (the clock's pass AND the follow-up sweep after a re-login — the login itself is never refused, its retraction waits for the
  // lift) files, retracts and drops NOTHING (said once a hold) and nothing is written over the file;
  // LIFTED: the ledger as at a start, then ONE sweep at once (a warning the hold delayed goes now). TORN: kept aside once, then empty —
  // and THE INBOX IS THE SECOND WITNESS: each warning is filed under the store's identity (itemKey: account, rung, deadline), so the
  // re-file of a warning already in For you is that item (its words follow the time left), never a second one
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  function load(parsed) {
    ledger = {}; seen = {}; since = null;
    if (parsed && typeof parsed === 'object' && parsed.members && typeof parsed.members === 'object') ledger = parsed.members;
    if (parsed && parsed.seen && typeof parsed.seen === 'object') seen = parsed.seen;
    if (parsed && Number.isFinite(parsed.since)) since = parsed.since;
  }
  let storeHeldSaid = false;
  const hold = HOLD.create({ file, valid: isObj, code: 'expiry_warnings_unread', aside: (m) => file + '.corrupt-' + m,
    words: (h) => `the record of the login warnings already filed could not be read (${h && h.code}) — VibeSpace reads it again by itself every few minutes. Nothing was lost or changed: nothing is written over it, and a new login warning waits until it reads`,
    log: (l) => log(`[login-expiry] ${l}`), onLift: (v) => { load(v); storeHeldSaid = false; if (timer) { try { sweep(); } catch (e) { log('[login-expiry] the sweep at the lift failed:', e.message); } } } });
  // B-0248 step 2 unit 5 (lane bl-loop-b, 主开发 r4147): the record is THE STORE WRITER's (save, below) — a suite's own writer, else the
  // process's. A second watch over this file in ONE process (a suite's restart) reads what the writer still OWES it, never the older file
  const W = () => writer || require('../store-writer.js').storeWriter();
  const owedNow = () => { try { const w = W(); return typeof w.owed === 'function' ? w.owed(file) : null; } catch { return null; } };
  { let read; const owed = owedNow(); if (owed != null) read = { text: owed }; else try { read = { text: fs.readFileSync(file, 'utf-8') }; } catch (error) { read = { error }; }
    const a = SR.storeAnswer(read, { valid: isObj });
    if (hold.start(a) === 'data') load(a.value);
    try { const w = W(); if (typeof w.landedRead === 'function') w.landedRead(file, hold.held() || owed != null ? null : a.state === 'data' || a.state === 'missing' ? contentKey() : null); } catch { } }   // r5919: what the start read (missing: the empty default)

  // 主开发 r5919 (A START DOES NOT WRITE WHAT IT ONLY READ): the record's CONTENT known on disk — as the start READ it (a missing file: none),
  // then each write that LANDED. A sweep whose content is that content writes nothing (every start's sweep of a record it only read).
  // `since` IS content, not a stamp to drop (r5919 (d)): it dates the install's first watch and silences deaths older than it — a start
  // that did not persist it would let the NEXT start stamp a later one and silence a login that died in the gap (its log line false), so
  // it is written ONCE, at the install's first sweep, and never again (it never changes after)
  function contentKey() { return JSON.stringify({ version: 1, since, members: ledger, seen }); }
  function save() {
    // Atomic (tmp+rename): a torn ledger would either replay every warning or
    // suppress the real one — both are the exact failure this feature exists
    // to prevent.
    // B-0248 step 2 unit 5 (lane bl-loop-b, 主开发 r4147): the temp, write and rename are THE STORE WRITER's, on its thread. The release
    // wrote them ON THE LOOP at every 5-minute sweep (its `seen` changes each sweep), and on slow storage a rename holds the loop its whole
    // delay (the page bl-loop-b/b0248-page.md, row 9). The bytes are made AT the write (the newest record); a failed write is said by the
    // writer and written again; one owed at a stop is written by the hub's exit (server.js shutdown: the writer's exitFlush)
    if (!hold.writable('a write of the login warnings record')) return;   // HELD: never over a file that could not be read
    try { W().dirty(file, { name: 'login-expiry.write', mode: 0o600, keyOf: contentKey, produce: () => JSON.stringify({ version: 1, since, members: ledger, seen }, null, 2) }); }
    catch (e) { log('[login-expiry] ledger write failed:', e.message); }
  }
  /** the record as memory holds it is on disk — true when written, false when the writer's write failed or passed its bound (it stays
   *  owed); at once when nothing is owed (a suite's restart and its readers wait on it) */
  const whenWritten = () => { try { return Promise.resolve(W().durable(file)).then((ok) => ok !== false, () => false); } catch { return Promise.resolve(false); } };

  /** RETRACT the items THIS WATCH filed for THIS member's previous deadline.
   *  Returns { n, remaining } — n resolved now, remaining = the records we
   *  could not act on (a store error; the row keeps them so the next sweep
   *  retries). Records for items that are GONE or already resolved are simply
   *  dropped: not ours to manage any more, and never reopened. */
  function resolveFiled(entry) {
    const recs = Array.isArray(entry?.items) ? entry.items : [];
    if (!recs.length) return { n: 0, remaining: [] };
    if (userTodos && userTodos.isHeldUnread?.()) return { n: 0, remaining: recs };   // B-44f3: For you held unread — «gone» is unread there: keep every record (the next sweep after the read judges them)
    let n = 0; const remaining = [];
    for (const rec of recs) {
      if (!rec || typeof rec.id !== 'string') continue;
      let it = null;
      try { it = userTodos.get(rec.id); } catch (e) { log('[login-expiry] inbox read failed:', e.message); remaining.push(rec); continue; }
      // Already handled BY THE USER (done/dismissed), or pruned away. Leave
      // it exactly as it is — re-resolving is noise and reopening would undo
      // someone's decision.
      if (!it || it.status !== 'open') continue;
      // Belt: only ever an item in OUR bucket whose text is still the one we
      // filed. The id came from our own ledger, so this can only fire if the
      // store re-used it — but "never touch an item filed by anything else"
      // is a promise, and a promise gets a check, not a comment.
      if (it.sessionKey !== INBOX_KEY || (rec.text && it.text !== rec.text)) continue;
      try { userTodos.setStatus(rec.id, 'done', RESOLVED_BY); n++; }
      catch (e) { log('[login-expiry] could not clear the inbox item:', e.message); remaining.push(rec); }
    }
    return { n, remaining };
  }

  /** ONE pass over every subscription account. Returns { emitted, resolved }
   *  (the suite asserts on this; production ignores it). */
  // `factsSince`: the instant the timer's own settle confirmed from (round wldn7whag: passed through). It is NEVER the module's
  // `since` — the ledger's birth, «watching since»: a parameter of that name shadowed it, so the birth was never persisted and
  // every death after it read as pre-existing, filed silent (主开发 r2067)
  function sweep({ since: factsSince } = {}) {
    const emitted = [], resolved = [];
    // r3003 (d): THE RECORD UNREAD — which warnings were filed (and which items a re-login retracts) is unknown: nothing is filed, retracted
    // or dropped (a warning waits — the read again is minutes away; filing now could file it twice); the clock's pass and the routes' sweep after a re-login (its retraction goes at the lift's sweep)
    { const h = hold.held(); if (h) { if (!storeHeldSaid) { storeHeldSaid = true; log(`[login-expiry] sweep skipped — the record of the login warnings already filed could not be read (${h.code || 'unread'}); nothing filed, retracted or dropped until it reads`); } return { emitted, resolved, held: true }; } }
    // r3044 (4): THE LIST UNREAD — nothing is alive or dead by its silence: the sweep files, retracts and drops NOTHING (its
    // «drop rows for accounts that no longer exist» would delete every warning and every measured session length)
    const listHeld = (() => { try { return typeof accounts.held === 'function' ? (accounts.held() || null) : null; } catch { return { code: 'held-unknown' }; } })();
    if (listHeld) { if (!heldSaid) { heldSaid = true; log(`[login-expiry] sweep skipped — the accounts list could not be read (${listHeld.code || 'unread'}); nothing filed or dropped until it reads`); } return { emitted, resolved, held: true }; }
    heldSaid = false;
    let rows = [];
    try { rows = accounts.list().accounts || []; } catch (e) { log('[login-expiry] roster read failed:', e.message); return { emitted, resolved }; }
    const t = now();
    if (since == null) since = t; // first sweep of a fresh install — everything already dead predates us
    const alive = new Set();
    for (const a of rows) {
      // Subscriptions only: an API key / oat record has no OAuth login
      // session, and a POOL is its members (each already visited on its own
      // row — warning twice about one login would be noise).
      if (a.type !== 'subscription') continue;
      alive.add(a.id);
      let info = null;
      // THE DECISION ROAD (B-360d, 主开发 r1221 — the timer row): the kept facts confirmed within its bound (the timer awaited the
      // confirmation off the loop); null = not read / unreadable / not confirmed: NO notice and NO retraction this sweep
      try { info = accounts.decisionLoginStateOf(a.id, t, factsSince != null ? { since: factsSince } : {}); } catch { info = null; }
      if (!info) continue;
      const name = a.name || a.id;   // the For-you item's words (its text, its params, its detail)
      const word = journalWordOf(a.id);   // B-ae8c (r12279): the journal's — the row's id, never the name a person gave it
      const exp = info.refreshExpiresAt ?? null;
      let prev = ledger[a.id] || null;
      // ── MEASURE the login session's length, against the observation log.
      // `spanMs` outlives the deadline it was measured on: it describes the
      // ORG's session policy, not one session.
      // ONE definition of "a new login session started" — the same predicate
      // that decides the retraction below, asked of the observation log.
      const prevSeen = seen[a.id] || null;
      let span = prevSeen?.spanMs ?? null;
      if (reloggedIn(info, prevSeen?.exp ?? null)) {
        const measured = measureLoginSpan(info, prevSeen, t, WITNESS_SWEEPS * sweepMs);
        if (measured != null) span = measured;
      }
      // (A re-login onto a SHORTER org policy hands back an EARLIER deadline
      // than the one we warned about — which is why `reloggedIn` asks whether
      // the deadline CHANGED, not whether it grew.)
      seen[a.id] = { exp, at: t, ...(span != null ? { spanMs: span } : {}) };
      // ── RE-LOGIN: retract before deciding. `reviewWarnings` is about to drop
      // this row (a new deadline is a new ledger) and the item ids live in it,
      // so the recovery has to happen while we still hold them.
      if (prev && reloggedIn(info, prev.exp ?? null)) {
        const { n, remaining } = resolveFiled(prev);
        prev = { ...prev, items: remaining };
        if (n) {
          resolved.push({ id: a.id, n });
          log(`[login-expiry] ${word}: re-logged in — ${n} warning${n === 1 ? '' : 's'} cleared`);
          try { global.__vsEvent?.('login-expiry-recovered', `${journalWordOf(a.id)}:${n}`); } catch { }
        }
      }
      // Item ids belong to the deadline they were filed for; a new deadline
      // starts an empty list (the old one was just retracted above).
      // The LEDGER's deadline (login-expiry ledgerExp): an oat-only row counts its token down.
      const lexp = ledgerExp(info);
      // A dead login that is now carried by a valid token: the items filed for the dead login
      // ("every session fails") are no longer true — retract them before the token's ledger starts.
      if (prev && info.state === OAT_ONLY && (prev.exp ?? null) !== lexp && Array.isArray(prev.items) && prev.items.length) {
        const { n, remaining } = resolveFiled(prev);
        prev = { ...prev, items: remaining };
        if (n) { resolved.push({ id: a.id, n }); log(`[login-expiry] ${word}: login ended but a long-lived token carries it — ${n} warning${n === 1 ? '' : 's'} cleared`); }
      }
      const sameLedger = !!prev && (prev.exp ?? null) === lexp;
      const carryItems = sameLedger && Array.isArray(prev.items) ? prev.items : [];
      const { emit, entry, suppressed } = reviewWarnings(info, prev, t, { watchingSince: since });
      // The warning row stays only while it still carries something we have
      // SAID: rungs already fired, or item ids not yet retracted.
      if (entry || carryItems.length) ledger[a.id] = { exp: lexp, sent: [], ...(entry || {}), items: carryItems };
      else delete ledger[a.id];
      if (suppressed) log(`[login-expiry] ${word}: login already dead before this ledger existed (ended ${fmtWhen(info.refreshExpiresAt)}) — recorded, not filed`);
      if (!emit) continue;
      const text = itemTextFor(emit, name, info, { spanMs: span });
      try {
        const filedItem = userTodos.add(INBOX_KEY, {
          origin: 'login', // B-328d
          text,
          urgency: URGENCY[emit] || 'normal',
          by: 'agent',
          sessionName: 'Manage Agents',
          // r3003 (d): THE INBOX IS THE SECOND WITNESS — the store's ONE identity for a server producer (user-todos «sameCopy»): this
          // account's rung for this deadline. A record torn and started empty (or a write that never landed) re-files it as the SAME item —
          // its words follow the time left, it is never filed twice — and its id goes back into the ledger for the retraction
          itemKey: `login-expiry:${a.id}:${emit}:${lexp ?? 'none'}`,
          i18n: { text: itemWordsFor(emit, name, info, { spanMs: span }), detail: detailWordsFor(a, info), source: { key: i18nKey('Manage agents') } },
          // Same tense rule as the text: a deadline in the past "ended", one
          // in the future "ends" — a wiped record can carry either.
          detail: info.state === OAT_ONLY
            ? `Account: ${a.name || a.id}\nLogin session ended: ${fmtWhen(info.refreshExpiresAt)}\nLong-lived token valid until: ${fmtWhen(info.oatValidUntil)}\nState: ${info.state}\n\n`
              + 'This account\'s OAuth login and its long-lived token are two separate facts. Its own sessions start on the token, so they keep running; '
              + 'the usage refresh (⟳) reads the usage panel, which needs the OAuth login (the token is inference-only), and a POOL cannot use the token '
              + '(a pooled session reads the login file). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.'
            : `Account: ${a.name || a.id}\nLogin session ${typeof info.msLeft === 'number' && info.msLeft <= 0 ? 'ended' : 'ends'}: ${fmtWhen(info.refreshExpiresAt)}\nState: ${info.state}\n\n`
            + 'A Claude subscription login has its own absolute lifetime — refreshing the access token does NOT extend it. '
            + 'When it runs out the CLI cannot refresh, every turn on this account fails, and VibeSpace can only route around it '
            + '(pooled sessions) or stop (everything else). Re-login from Manage Agents → the account\'s ⋯ menu → Re-login on this machine.',
        });
        // Remember WHICH item, so a re-login can retract exactly this one.
        if (filedItem?.id && ledger[a.id]) ledger[a.id].items = [...(ledger[a.id].items || []).filter((r) => r && r.id !== filedItem.id), { id: filedItem.id, text: filedItem.text || text }];
        if (filedItem?.existing) { log(`[login-expiry] ${word}: ${emit} warning already in For you — the same item (its key), not filed again`); continue; }
        emitted.push({ id: a.id, stage: emit });
        log(`[login-expiry] ${word}: ${emit} warning filed (login ends ${fmtWhen(info.refreshExpiresAt)})`);
        try { global.__vsEvent?.('login-expiry-warned', `${journalWordOf(a.id)}:${emit}`); } catch { }
      } catch (e) {
        // The inbox refused it (per-session open cap). Roll the rung back so
        // the NEXT sweep tries again — silently marking it sent would be the
        // no-silent-failures violation this whole feature is about. `prev` is
        // the POST-retraction row, so a rollback never resurrects item ids we
        // already resolved in this same sweep.
        if (prev) ledger[a.id] = prev; else delete ledger[a.id];
        log('[login-expiry] could not file the inbox item:', e.message);
      }
    }
    // Drop rows for accounts that no longer exist (removed / migrated).
    for (const id of Object.keys(ledger)) if (!alive.has(id)) delete ledger[id];
    for (const id of Object.keys(seen)) if (!alive.has(id)) delete seen[id];
    save();
    return { emitted, resolved };
  }

  function start() {
    if (timer) return;
    timer = setTimeout(function tick() {
      // the sign-in facts confirmed OFF the loop first (B-360d: awaited, each ask bounded by the file door's deadline), then the sweep
      Promise.resolve().then(() => accounts.signinFactsSettled()).catch(() => null).then((settled) => {
        if (!timer) return;   // stopped while the facts were confirmed
        try { sweep({ since: settled && settled.since }); } catch (e) { log('[login-expiry] sweep failed:', e.message); }
        timer = setTimeout(tick, sweepMs);
        if (timer.unref) timer.unref();
      });
    }, BOOT_DELAY_MS);
    if (timer.unref) timer.unref();
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }

  return { sweep, start, stop, whenWritten, held: () => hold.held(), heldWords: () => hold.words(), readAgain: () => hold.again(), ledger: () => JSON.parse(JSON.stringify(ledger)), seen: () => JSON.parse(JSON.stringify(seen)), watchingSince: () => since, INBOX_KEY, WARN_STAGES };
}

module.exports = { create, itemTextFor, itemWordsFor, detailWordsFor, shortSessionHint, measureLoginSpan, INBOX_KEY, SWEEP_MS, RESOLVED_BY };
