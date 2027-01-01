'use strict';
/**
 * THE ACCESS FAMILY of the Channels engine (lane dc-channels-seams, 2026-10-05 — rv-channels-core C11): moved
 * VERBATIM out of channels-engine.js's one `create()` closure. Who may see and be woken by what: the policy and
 * the grain lists (filters, assignments, watchers, the ledger rows), an agent's REACH and its requests (access,
 * watch, the directory), the agent's reads (list / read / thread / status / search / around — the reach check
 * before the read), the access dialog's verbs (setGrain / setAccess / setWatchers / setAssignment / setFilter)
 * and the boot migrations of the grant shapes. Nothing here calls a vendor except through the engine's doors in
 * `engineCtx`. The access-gate census's producers (accessFor, the grain views) live here.
 */

const crypto = require('crypto');
const CN = require('../foryou-actions.js'); // PURE (lane chat-needs-you-card): THE For-you action registry — the agent's ONE line after a filing (the card in its chat + the tray)
const OF = require('./owner-facts.js'); // lane agent-context-owner-facts (B-7960): a time the owner or an agent reads is in the owner's zone, named
const caps = require('../channel-caps.js');
const F = require('../channel-filter.js');
const LS = require('../list-stamp.js');   // PURE (row B-708a): what a list saved whole is answered
const WS = require('../channel-watch-spec.js');   // lane agent-watch-parity: the agent's watch = the Notify dialog's grammar, judged by the same validators
const P = require('../channel-policy.js');
const ACL = require('../channel-acl.js');
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js');   // the book of decisions: what the hub puts back by itself is nobody's act
const GM = require('../grant-model.js');   // row B-5418: is this a place in a team?
const TA = require('../team-answer.js');   // …and whom an answer gives a chat to
const { tailReadAt, keptReads } = require('../channel-focus.js');   // B-574d's read mark
const { toAgentText: agentText } = require('../peer-text.js');
const { searchRowOf } = require('../channels/index.js');
const SR = require('../channel-search.js');
const Stretch = require('../channel-stretch.js');   // B-7169: what is missing between two messages, said at its spot
const { createAccessRow } = require('../new-session-spec.js');   // PURE: the ONE access row a tick of New Session writes
const { draftsOf, accountOfKey } = require('../channel-record.js');   // lane gmail-draft-not-a-message: the agent reads a draft apart, never as a message

/** THE FAMILY'S FACTORY — `engineCtx` is the engine's ONE context object (channels-engine.js, the composition root): every
 *  field this family reads is named in the destructure below (test-architecture §79 pins the list), and what it answers
 *  is merged back into the same object for the engine and the families created after it. */
/** lane channel-names-readable (the belt): the agent's list / search names an account whose sign-in cannot read people's
 *  profiles — a title or a search by a person's nickname / other name is the vendor's name only there. */
function namesNoteOf(labels) {
  return labels.length ? { namesNote: `note: people's names cannot be read on ${labels.map((l) => `"${l}"`).join(', ')} (its sign-in lacks the contact permission — the user can re-authorize the account), so a person shows by the vendor's name and a search by their nickname or other name finds nothing.` } : {};
}
/** lane channel-reauth-visible (userW inc-mvl9qdru-dlew): an account whose sign-in is DEAD is named by the agent's list / search /
 *  read — what it lists is what was stored before, nothing new arrives — never an empty answer it cannot explain. */
function signinNoteOf(labels) {
  if (!labels.length) return {};
  const names = labels.map((l) => `"${l}"`).join(', ');
  return { signinNote: `note: ${names}: sign-in expired — the owner must re-authorize ${labels.length > 1 ? 'them' : 'it'} in Channels (rail → Channels → the account's Reconnect); nothing new arrives from ${labels.length > 1 ? 'them' : 'it'} until then — what you read is what was stored before` };
}
const signinDead = (rec) => !!(rec && rec.signinDead && rec.enabled !== false);
function create(engineCtx) {
  const {
    agentTitle, agentId, INBOX_KEY, i18nKey, INBOX_SOURCE, RESOLVED_BY, RECONCILE_SECONDS, ESTIMATE_CAP, registry, liveSessions, log, now, userTodos,
    store, adapterRecords, adapterFor, tiers, agentShareRefusal, isWatched, laneOf, effectiveConvCaps, rawFactsOf, viewOf, agentCopy, humanNameOf,
    vendorNameOf, notify, known, withView, pageFacts, logUnread, NOT_A_THREAD, threadRead, vendorSearch, aroundFor, wakeTimers, clearWakeTimer, coalesceSeconds, ownRecordOf,
    pathBudgetVerdict, readsItself, askedApart,
    flushScope, flushPending,   // lane wake-approve-card r6: a held digest the owner releases goes out through the same flush
    judgedRoadFor,   // lane judged-watch-state: a judged rule's road, as its doors word it (the watch answer, --show, watches)
    CG,              // lane grants-unify: the channel doors' rows in THE grants store (src/server/channels-grants.js)
    keptRecordsFor,  // B-dbe2 r9003: the agent's read derives an old mail's text from its kept body (the engine's local road)
    wakeLook,        // row B-96a4: does a watcher that does not stand now wait for a Task Group's folder to be read
    readsHere,       // row B-96a4: which group lives, gives and leaves out here (the watchers' save says «not known yet» by it)
    walkRows,        // row B-9a2a: the engine's one budgeted walk over the index's rows (the start's look for open access requests)
    wakeWaits,       // round 893: does a held wake still go by itself
  } = engineCtx;
  // created AFTER this family: read through the context at call time
  const sendIdentityFor = (...a) => engineCtx.sendIdentityFor(...a);
  /** 主开发 r8831 (6): an access request's item no longer sends the person away — its last sentence says what Approve grants
   *  (that ONE conversation to that ONE agent conversation; the group defaults untouched) and names the two presses ON it. */
  const ACCESS_PRESSES_KEY = 'Approve (this session, this conversation) lets {agent} see this ONE conversation — nothing else; the group defaults are untouched. Deny tells the agent no. Both presses are on this item; its line opens the conversation.';
  const ACCESS_PRESSES = (agent) => ({ key: i18nKey(ACCESS_PRESSES_KEY), params: { agent: String(agent || '') } });
  const ACCESS_PRESSES_EN = (agent) => ACCESS_PRESSES_KEY.replace('{agent}', String(agent || ''));
  const proposalsFor = (...a) => engineCtx.proposalsFor(...a);
  const ownDrafts = (...a) => engineCtx.ownDrafts(...a);   // row B-8e40: whose a draft is NOW (channels-outbound), never the id it was filed under
  const agentProposalView = (...a) => engineCtx.agentProposalView(...a);
  /** Decision 9: external = review, internal = direct. The conversation's
   *  own policy (P3, `PUT …/policy`) wins; without one the adapter MODULE's
   *  declared default applies (the built-in Agents adapter declares
   *  `direct`); anything unreadable is review — fail closed (§9.1). */
  function policyFor(rec, en) {
    const own = en && en.policy && typeof en.policy === 'object' ? en.policy : null;
    const pc = rec ? (() => { try { return registry.capsOf(rec.kind); } catch { return null; } })() : null;   // design 012: the vendor's allowed modes
    // R4 (B-6acc): the ACCOUNT's own policy (`PUT /api/channels/adapters/:id
    // {policy}`) — what a NEW message composed on the account reads, and the
    // default of every conversation that sets none
    const acct = rec && rec.policy && typeof rec.policy === 'object' ? rec.policy : null;
    let dflt = null;
    try { dflt = registry.get(rec.kind).policyDefault || null; } catch {}
    // lane account-policy-door: `inherits` = what this grain reads WITHOUT its own value (a conversation: the
    // account's; the account: the vendor's default) — every door says where the value comes from
    // Slack «send directly» (主开发 r11355 D4): the ACCOUNT step reads the adapter's ACCOUNT list (Slack: review only), so an
    // account never reads direct there; the grain = 'account' when no conversation is named. `convModes` = what a conversation
    // of this account may be set to (the account picker's own sentence reads it)
    const grain = en ? 'conversation' : 'account';
    const dv = { mode: P.policyMode(dflt || 'review', pc, grain).mode, source: dflt ? 'adapter-default' : 'default' };
    const av = acct && acct.mode ? { mode: P.policyMode(acct, pc, 'account').mode, source: 'account' } : dv;
    const modes = P.policyModesOf(pc, grain), convModes = P.policyModesOf(pc, 'conversation');
    let pol;
    if (own && own.mode) pol = { mode: P.policyMode(own, pc).mode, source: 'conversation', declared: own.mode, modes, convModes, inherits: av };
    else if (acct && acct.mode) pol = { mode: av.mode, source: 'account', declared: acct.mode, modes, convModes, inherits: en ? null : dv };
    else pol = { mode: dv.mode, source: dv.source, declared: dflt || null, modes, convModes, inherits: null };
    // D2 / D3: the AUDIENCE rides on this ONE object (the conversation's kept caps), and a direct it holds reads review with its
    // source word — the picker, the delegation line, the status, the agent's list, the send cap and the verdict all read it
    return P.withAudience(pol, pc, en ? effectiveConvCaps(rec, en) : null);
  }
  function policyRequiresReview(rec, en) { return policyFor(rec, en).mode === 'review'; }
  /** The two READ-TIME facts `authority:'send'` is capped by (§7.3). */
  function authorityCapsFor(rec, en, t) {
    const c = registry.capsOf(rec.kind);
    const u = caps.offers(c, effectiveConvCaps(rec, en), 'send-as-user', t);
    const b = caps.offers(c, effectiveConvCaps(rec, en), 'send-as-bot', t);
    const offersSend = !!(u.offered || b.offered);
    const pf = policyFor(rec, en);   // (r11359 (b): the cap says why — the audience's case — and an unknown one keeps a grant)
    return { offersSend, sendWhy: offersSend ? null : (u.why || b.why || 'unknown'), policyRequiresReview: pf.mode === 'review', audienceWhy: pf.source === 'audience' ? pf.audienceWhy : null };
  }
  /** Heal an entry to the P2 shape (rows seeded before P2 carry none of it). */
  function healP2(en) {
    if (!en.stats || typeof en.stats !== 'object') en.stats = { hits7d: 0, msgs7d: 0 };
    if (!Array.isArray(en.stats.hits)) en.stats.hits = [];
    if (!Array.isArray(en.stats.wakes)) en.stats.wakes = [];
    if (!Array.isArray(en.stats.msgs)) en.stats.msgs = [];
    if (!Array.isArray(en.pending)) en.pending = [];
    if (!Number.isFinite(en.pendingElided)) en.pendingElided = 0;
    if (!en.pendingElidedBy || typeof en.pendingElidedBy !== 'object') en.pendingElidedBy = {};   // R4: per watcher (`kind:id`)
    if (!Array.isArray(en.reachEntries)) en.reachEntries = [];
    if (!Array.isArray(en.reachRequests)) en.reachRequests = [];   // P3 (§8): open/decided access requests
    return en;
  }
  function filtersOf(ix) { if (!ix.filters || typeof ix.filters !== 'object') ix.filters = {}; return ix.filters; }
  function rotationsOf(ix) { if (!ix.rotations || typeof ix.rotations !== 'object') ix.rotations = {}; return ix.rotations; }
  function filterFor(filterId) {
    if (!filterId) return null;
    const filters = store.index.table('filters');   // B-f32b: the one filter copied, never the index
    const f = filters && filters[filterId];
    return f ? JSON.parse(JSON.stringify(f)) : null;
  }
  /** A conversation's OWN grain as the compatibility reader expects it (the
   *  pre-split `assignment` shape: its first watcher, the authority of that
   *  principal's access row clamped by both caps, §7.3 (a)) — null when the
   *  conversation holds no row of its own. */
  function assignmentView(rec, en, t) {
    const g = convGrainOf(en);
    if (!g.access.length && !g.watchers.length) return null;
    const v = grainView(rec, g, t, { capsNow: authorityCapsFor(rec, en, t) });
    const lead = v.watchers[0] ? v.access.find((r) => pkOf(r.principal) === pkOf(v.watchers[0].principal)) : v.access[0];
    return { ...v, scope: { kind: 'conversation', id: en.key }, authority: lead ? lead.authority : 'draft', authorityStored: lead ? lead.authorityStored : 'draft', authorityClamped: !!(lead && lead.authorityClamped), authorityWhy: lead ? lead.authorityWhy : null, authorityWhyCap: lead ? lead.authorityWhyCap : null };
  }
  /** Pending hits by WATCHER (R4): every entry names the principal it waits
   *  for (`for`); an entry from before the split (no `for`) and the untagged
   *  elided count belong to the FIRST watcher in effect — the one that was
   *  the only assignment when it was held. `roads` = the roads its rows were parked on (`null` = a row from before
   *  the field) — the engine's `pendingRoadOf` reads it (lane boot-flush-next-turn). */
  function pendingOf(en, pk, eff) {
    const firstPk = eff && eff.watchers[0] ? pkOf(eff.watchers[0].watcher.principal) : null;
    // r6: a hit SET ASIDE for the owner's decision (`aside` — a held digest too old to deliver by itself) is no delivery's
    const mine = (p) => p && !p.aside && (p.for ? p.for === pk : pk === firstPk);
    const list = (Array.isArray(en && en.pending) ? en.pending : []).filter(mine);
    const elidedTagged = Number(en && en.pendingElidedBy && en.pendingElidedBy[pk]) || 0;
    const elidedUntagged = pk === firstPk ? (Number(en && en.pendingElided) || 0) : 0;
    const ats = list.map((p) => Number(p.at)).filter((x) => Number.isFinite(x) && x > 0);
    // r6: `oldest` = the oldest hit's parking time (a row with none ⇒ null: its age is unknown) — a held delivery says its age
    const oldest = ats.length === list.length && ats.length ? Math.min(...ats) : null;
    return { hits: list.map((p) => ({ record: p.record, why: p.why || [], ...(p.sent ? { sent: p.sent } : {}) })), ids: new Set(list.map((p) => p.record && p.record.id).filter(Boolean)), roads: [...new Set(list.map((p) => p.road || null))], elidedTagged, elidedUntagged, elided: elidedTagged + elidedUntagged, oldest };
  }
  /** Drop what one delivery CARRIED (and nothing else) from `pending`. */
  function clearCarried(e2, pk, eff, carried) {
    const firstPk = eff && eff.watchers[0] ? pkOf(eff.watchers[0].watcher.principal) : null;
    const mine = (p) => p && (p.for ? p.for === pk : pk === firstPk);
    e2.pending = e2.pending.filter((p) => !(mine(p) && p.record && carried.ids.has(p.record.id)));
    if (carried.elidedTagged) { if (!e2.pendingElidedBy || typeof e2.pendingElidedBy !== 'object') e2.pendingElidedBy = {}; e2.pendingElidedBy[pk] = Math.max(0, (Number(e2.pendingElidedBy[pk]) || 0) - carried.elidedTagged); if (!e2.pendingElidedBy[pk]) delete e2.pendingElidedBy[pk]; }
    if (carried.elidedUntagged) e2.pendingElided = Math.max(0, (Number(e2.pendingElided) || 0) - carried.elidedUntagged);
  }
  const elidedTotal = (en) => (Number(en && en.pendingElided) || 0) + Object.values((en && en.pendingElidedBy) || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  function statsView(en, t) {
    const s = (en && en.stats) || {};
    const wakes = Array.isArray(s.wakes) ? s.wakes : [];
    const okWakes = wakes.filter(F.wakeCounts);
    const last = wakes.length ? wakes[wakes.length - 1] : null;
    return {
      hits7d: F.countSince(s.hits, t, 7),
      msgs7d: F.countSince(s.msgs, t, 7),
      wakes24h: okWakes.filter((w) => Number(w.at) > t - 86400e3).length,
      wakes7d: okWakes.filter((w) => Number(w.at) > t - 7 * 86400e3).length,
      lastWake: last ? { at: last.at, n: last.n, ok: last.ok !== false || !!last.handedOverAt, ...(wakeWaits(last) ? { waits: true } : {}), lane: last.handedOverAt ? 'message' : last.lane || null, why: last.why || null, ...(Array.isArray(last.whys) && last.whys.length ? { whys: last.whys } : {}), cid: last.cid || null, refused: last.refused || null } : null,   // one handed over since is held no more, and went as a message of its own; `waits`: it goes by itself (the engine's one wakeWaits); `whys`: the rules it matched, for the editor's «Last wake»
      pending: (Array.isArray(en && en.pending) ? en.pending.length : 0) + elidedTotal(en),
      lastRefusal: s.lastRefusal || null,
    };
  }
  /** THE HONEST LATENCY CLAIM per lane (§19 P2): what "a wake arrives
   *  within …" truthfully means for THIS row right now. Structure; the
   *  editor words it. The poll number is the tick's own (hot, because an
   *  assigned conversation is hot). */
  function wakeLatencyFor(rec, en, lane, t) {
    const c = registry.capsOf(rec.kind);
    if (lane.via === 'scan') {
      const secs = lane.source && c.scanLatency ? Number(c.scanLatency[lane.source]) : null;
      return { lane: 'scan', source: lane.source || null, seconds: Number.isFinite(secs) ? secs : null, coalesceSeconds: 0, why: lane.source ? null : (lane.why || 'no-source') };
    }
    if (lane.via === 'push' && lane.carryContent) {
      const cs = coalesceSeconds();
      return { lane: 'push', seconds: Math.ceil(cs + (Number(c.pushAckBudgetMs) || 3000) / 1000), coalesceSeconds: cs, why: null };
    }
    const cad = caps.cadenceFor(c, lane, en, t, { tiers: tiers(), watched: isWatched(en && en.key, t) });
    if (cad.paused) return { lane: 'paused', seconds: null, coalesceSeconds: 0, why: 'paused' };
    if (lane.pollCadence === 'reconcile') return { lane: 'reconcile', seconds: cad.seconds || RECONCILE_SECONDS, coalesceSeconds: 0, why: null };
    // lane lark-search-poll: a CARRYING change feed — a message is found within one tick plus the overlap (an open window's 30 s is shorter)
    if (lane.pollCadence === 'feed') return { lane: 'feed', seconds: Math.min(Number(lane.feedSeconds) || cad.seconds || 90, cad.seconds || Infinity), coalesceSeconds: 0, why: null };
    return { lane: 'poll', seconds: cad.seconds || 30, tier: cad.tier, coalesceSeconds: 0, kick: lane.via === 'push', why: null };
  }

  // ── THE THREE GRAINS, TWO LISTS EACH (R4, 2026-09-27, design §7.3) ────
  // Every grain — the conversation (on its entry), a PATTERN (the conversations
  // a rule matches), the ACCOUNT — holds an ACCESS list (who may see and act,
  // with an authority) and a WATCHERS list (who is woken, and on what). Access
  // is the PREREQUISITE of notification (a watcher's principal must hold
  // access at the same grain; removing the access removes the watcher). Per
  // principal the finest grain that names it decides — PURE
  // (`F.effectiveGrants`). The account and pattern records live in index
  // tables; every WATCHER carries its OWN pace ledger (`stats.wakes`), so a
  // cap is per (principal, scope): one 40/day ledger per conversation of an
  // 800-thread account would be 32 000 wakes a day, and one ledger shared by
  // two watchers would let one starve the other.
  // lane grants-unify (2026-10-23): a grain's ACCESS list and WHO its notification wakes are rows of THE grants store
  // (CG — src/server/channels-grants.js); the index holder keeps the rest (the watcher settings and pace ledgers, a
  // rule's pattern). THE OVERLAY every reader below takes: the holder's own fields, `access` = the row's (each access
  // row carrying the row's `except` — `rowNames` / `principalApplies` judge through it), `watchers` = the holder's rows
  // the watch row LISTS, `except` / `watchExcept` = the two rows' left-out members. A pre-split holder's single
  // assignment (an account / rule record's top-level `principal`, a conversation's `assignment` — `legacy`) still
  // gives its WATCHER settings until 2026-09-channels-access-watchers lifts it; its ACCESS is the rows' alone.
  function overlay(holder, kind, id, legacy = undefined) {
    const res = CG.grainResource(kind, id);
    const access = CG.accessOf(res);
    // lane held-except-doors r2 (主开发's acceptance, BLOCKER): a row that holds only exceptions is a ROW — read like any
    // other (the account's last Task Group removed left {to: [], except: [m1]}: this read said «no grain», the dialog drew no
    // 除了 and every later Save was refused except_unnamed)
    if (!holder && !access.length && !CG.exceptOf(res).length && !CG.watchOf(res).except.length) return null;
    const h = holder ? { ...holder } : { adapterId: id, scope: { kind, id }, access: [], watchers: [] };
    const old = legacy !== undefined ? legacy : (holder && holder.principal ? holder : null);
    delete h.principal;
    h.access = access;
    const own = Array.isArray(holder && holder.watchers) ? holder.watchers : [];
    const lifted = old ? F.grainOf({}, old, { inherited: ['everyone:*'] }).watchers.filter((w) => !own.some((x) => x && pkOf(x.principal) === pkOf(w.principal))) : [];
    h.watchers = [...own, ...lifted].filter((w) => w && w.principal && CG.watchLists(res, w.principal));
    h.except = CG.exceptOf(res);
    h.watchExcept = CG.watchOf(res).except;
    h.grainRes = res;
    return h;
  }
  const rawPatternsOf = (adapterId) => Object.values(store.index.table('patternAssignments') || {}).filter((p) => p && p.adapterId === adapterId);
  // lane lg-group-parents (cure 3): the rules in effectiveGrants' order (oldest first, then id) — the rows above a conversation are
  // listed in the store's precedence (a rule's before the account's), the order the via judge's first-row-per-group reads
  const rankedPatternsOf = (adapterId) => F.rankPatterns(rawPatternsOf(adapterId));   // ONE ranker (cure 3's read): effectiveGrants' own
  function accountGrainOf(adapterId) { const tb = store.index.table('accountAssignments'); return overlay((tb && tb[adapterId]) || null, 'account', adapterId); }
  function patternsOf(adapterId) { return rawPatternsOf(adapterId).map((pa) => overlay(pa, 'pattern', pa.id)).filter(Boolean); }
  function patternById(id) { const tb = store.index.table('patternAssignments') || {}; return tb[id] ? overlay(tb[id], 'pattern', id) : null; }
  const pkOf = (p) => F.principalKey(p);
  /** A conversation's pre-split single assignment, with the pace ledger it
   *  used (`en.stats.wakes` minus the inherited grains' mirrors) — what the
   *  reader-side lift and the migration turn into one access + one watcher. */
  function legacyConvAssignment(en) {
    const a = en && en.assignment;
    if (!a || !a.principal) return null;
    const s = (en.stats && typeof en.stats === 'object') ? en.stats : {};
    return { ...a, stats: { wakes: (Array.isArray(s.wakes) ? s.wakes : []).filter((w) => w && (!w.grain || w.grain === 'conversation')), hits: Array.isArray(s.hits) ? s.hits.slice() : [], lastRefusal: s.lastRefusal || null } };
  }
  /** A conversation's OWN grain `{access, watchers}` (a pre-split entry read
   *  the same way — merged, never a fallback). */
  function convGrainOf(en) {
    if (!en) return { access: [], watchers: [], except: [], watchExcept: [] };
    const g = readGrainHolder(en.adapterId, 'conversation', en);   // lane wake-approve-card r5: THE one reader (below)
    return { access: g.access, watchers: g.watchers, except: g.except, watchExcept: g.watchExcept, grainRes: g.grainRes };
  }
  /** THE ONE READER OF A GRAIN (lane wake-approve-card, acceptance round 5 — 主开发: «"held" is a fact about what is STORED on
   *  the grain, read by the ONE reader the engine fires with»): the holder AS STORED (the overlay — its grants-store rows +
   *  the index holder's settings) through `F.grainAsFired`, with the access above it exactly as the firing path reads it
   *  (`effectiveFor` → `F.effectiveGrants`): an account with its account-scope grants, a rule with the account's access rows
   *  + those grants, a conversation with every grain above it. → `{access, watchers (in effect), fired (the same as a wake asks them), stored (every row, active
   *  or inert), inert, holder, except, watchExcept, grainRes}` (null = no holder). «held» (wakeHeldAt), the grain writer
   *  (setGrain), the dialogs' lists (grainView) and a scope digest's own watcher (storedWatcherFor) read here — never a
   *  narrower view that drops a row (round 4 read a rule without the account's access: a live wake read «not held», and a
   *  vsst_ pattern edit deleted it). */
  function readGrainHolder(adapterId, kind, h, { without = null } = {}) {
    if (!h) return null;
    // r6: `without` = {account: true} | {rule: id} — the same read with that grain's ACCESS left out (wakesBelow: does a row
    // live by it alone?)
    const skipAccount = !!(without && without.account), skipRule = (without && without.rule) || null;
    if (kind === 'conversation') {
      const o = overlay({ watchers: h.watchers }, 'conversation', h.key, legacyConvAssignment(h));   // lane grants-unify: the rows, never `en.access`
      return { ...F.grainAsFired('conversation', { access: o.access, watchers: o.watchers }, { above: convInheritedOf(h, { skipAccount, skipRule }) }), holder: h, except: o.except, watchExcept: o.watchExcept, grainRes: o.grainRes };
    }
    const above = { accountKeys: accountGrantKeys(adapterId, { skipAccess: skipAccount }), ...(kind === 'pattern' ? { account: skipAccount ? null : accountGrainOf(adapterId) } : {}) };
    return { ...F.grainAsFired(kind, h, above), holder: h, except: h.except || [], watchExcept: h.watchExcept || [], grainRes: h.grainRes };
  }
  /** The grain a route / a writer names (`{kind:'conversation', convId} | {kind:'account'} | {kind:'pattern', id}`), read. */
  function grainReadAt(adapterId, grain) {
    const kind = grain && grain.kind;
    if (kind === 'conversation') return readGrainHolder(adapterId, kind, store.index.peek(`${adapterId}/${grain.convId}`));
    if (kind === 'account') return readGrainHolder(adapterId, kind, accountGrainOf(adapterId));
    if (kind === 'pattern' && grain.id) { const h = patternById(grain.id); return h && h.adapterId === adapterId ? readGrainHolder(adapterId, kind, h) : null; }
    return null;
  }
  /** A BOOT READS WITHOUT COPYING (lane wake-approve-card r8 — the acceptance measured the three boot censuses at 15 → 227 ms
   *  over 3 000 conversations and 42 → 708 ms over 10 000: grainReadAt peeks — deep-copies — every row, then re-matches its
   *  inheritance, three walks over): THE one reader on a LIVE conversation row (`store.index.live()` — never a copy; the reader
   *  only reads), and only for a row that STORES a notification row (its own `watchers`, or a pre-split assignment's
   *  principal) — the same predicate: a conversation storing none has no row in effect and no orphan. → readGrainHolder's
   *  answer | null (nothing stored: nothing to read). */
  const storesWatchRows = (en) => !!(en && ((Array.isArray(en.watchers) && en.watchers.length) || (en.assignment && en.assignment.principal)));
  function grainReadLive(en) { return storesWatchRows(en) ? readGrainHolder(en.adapterId, 'conversation', en) : null; }
  /** An account / rule HOLDER (accountGrainOf / patternById / patternsOf — its overlay names its grants-store resource,
   *  `account:<id>` / `rule:<id>`) read through the one reader; a conversation's lists already read (convGrainOf) as they stand. */
  function heldRead(holder) {
    const m = /^(account|rule):(.+)$/.exec(String((holder && holder.grainRes) || ''));
    const kind = m ? (m[1] === 'account' ? 'account' : 'pattern') : null;
    const aid = kind === 'account' ? m[2] : kind ? holder.adapterId : null;
    return aid ? readGrainHolder(aid, kind, holder) : F.grainOf(holder);
  }
  /** lane channel-agent-watch W3 — ACCESS IS MAX OVER THE GRAIN AND ITS ANCESTORS: the principal keys a VISIBLE grant
   *  names (`grants`; `skipOwn` = leave out the conversation's own access-origin rows, which a write is replacing). */
  function visibleKeysOf(grants, { skipOwnScope = null } = {}) {
    const out = [];
    for (const g of Array.isArray(grants) ? grants : []) {
      if (!g || !g.principal || g.level !== 'visible') continue;
      if (skipOwnScope && g.scope && g.scope.kind === skipOwnScope.kind && g.scope.id === skipOwnScope.id && (g.origin === 'access' || g.origin === 'assignment')) continue;
      const p = GM.ofTeam(g.principal) ? (g.principal.key ? { kind: 'agent', id: g.principal.key } : null) : g.principal;   // (row B-5418: a share that cannot be worked out now is its member's all the same; whether it lets that one in is the verdict's)
      const k = p && pkOf(p.kind === 'everyone' ? { kind: 'everyone', id: '*' } : p);
      if (k) out.push(k);
    }
    return out;
  }
  /** B-1e96: the VISIBLE grants that reach a conversation as ROWS — the principal with its «仅本组», the row's own «除了», where
   *  it came from (the account / a grant here) — THE one shape the Notify… page (eligibleAboveView) and the server's judge read
   *  (convInheritedOf → the save; wakeEffOf → the wake's re-judge): a grant row is judged with the lineage on all three, never
   *  by own groups on the server while the page says yes. `skipOwnScope` as visibleKeysOf. */
  function visibleRowsOf(grants, { skipOwnScope = null } = {}, { waiting = false } = {}) {
    const out = [];
    for (const g of Array.isArray(grants) ? grants : []) {
      if (!g || !g.principal || g.level !== 'visible') continue;
      const p = !GM.ofTeam(g.principal) ? g.principal : waiting && g.principal.key ? { kind: 'agent', id: String(g.principal.key), name: null } : null; if (!p) continue;   // (row B-5418, `waiting`: a share that nobody can work out now is its member's here as well (visibleKeysOf): a notification that this one set on the chat stands on the list and waits, and no Save drops it)
      if (skipOwnScope && g.scope && g.scope.kind === skipOwnScope.kind && g.scope.id === skipOwnScope.id && (g.origin === 'access' || g.origin === 'assignment')) continue;
      if (!pkOf(p.kind === 'everyone' ? { kind: 'everyone', id: '*' } : p)) continue;
      out.push({ principal: { kind: p.kind, id: p.kind === 'everyone' ? '*' : p.id, name: p.name || null, ...(p.kind === 'group' && p.only === true ? { only: true } : {}) }, via: g.scope && g.scope.kind === 'adapter' ? 'account' : 'grant', except: Array.isArray(g.except) ? g.except : [] });   // the store's arrays, read only
    }
    return out;
  }
  /** The account-scope grants of one account, as keys (`skipAccess` = leave out the account grain's own access rows). */
  function accountGrantKeys(adapterId, { skipAccess = false } = {}) {
    const acct = accountScopeGrants(adapterId).filter((g) => !skipAccess || (g.origin !== 'access' && g.origin !== 'assignment'));
    return visibleKeysOf([...acct, ...teamGrantsAt(adapterId)]);
  }
  /** …AS THEY HOLD FOR ONE CHAT (row B-5418, 主开发 r18803): a share of the account reaches no chat of it that the lead keeps from whoever it is for, or from whoever passed it on, or that the person closed to one of them. `grants` =
   *  that chat's own reading (judgedGrantsOf: each share worked out for it); `A` = the walk's facts of the account. The account's one answer, the very same, wherever no share differs */
  function accountKeysFor(en, grants, A = null) {
    const at = A ? A.accountKeys : accountGrantKeys(en.adapterId); if (!CG.anyPlace()) return at;
    const shares = grants.filter((g) => g && g.origin === 'team' && g.scope && g.scope.kind === 'adapter'), here = new Set(visibleKeysOf(shares));
    return visibleKeysOf(teamGrantsAt(en.adapterId)).every((k) => here.has(k)) ? at : visibleKeysOf([...(A ? A.scope : accountScopeGrants(en.adapterId)), ...shares]);
  }
  /** …is there a share that is not every chat's here: one kept from somebody, or one that nobody can work out now? Then who hears of this chat is asked what it may read */
  const shareAsked = (en, grants = null) => CG.keptChat(en.key) || (CG.anyPlace() && (grants || teamGrantsOf(en)).some((g) => GM.ofTeam(g.principal)));
  /** …one for this very conversation, that nobody can work out now (a Task Group's folder is still being read)? What it would hear waits for that; so it does where the lead's place names nobody, for each that has a notification here (placedFor) */
  const shareUnjudged = (en, cid) => CG.anyPlace() && teamGrantsOf(en).some((g) => GM.ofTeam(g.principal) && String(g.principal.key || '') === String(cid));
  /** Who holds access ABOVE one conversation: the account grain's rows + its grants, every matching rule's rows, and
   *  every visible grant that reaches it (an approved request, a hand-written grant) — `skipOwn` leaves out the
   *  conversation's own access rows (a write replacing them judges by the NEW list). */
  function convInheritedOf(en, { skipOwn = false, skipAccount = false, skipRule = null, as = null } = {}) {
    // row B-88d0: `as` = the account or one rule above it as a write would leave it ({kind, id, pattern, rows}; no id: a new rule, no pattern: it is gone), read in place of what it holds
    const acct = as && as.kind === 'account' ? as : null, rule = as && as.kind === 'pattern' ? as : null;
    const acc = acct ? acct.rows : skipAccount ? [] : CG.accessOf(CG.RES.account(en.adapterId));
    const pats = [];
    const written = (pa) => !!rule && pa.id === rule.id, hit = (pattern) => !!pattern && F.matchConversation(pattern, convFacts(en)).hit;
    for (const pa of rankedPatternsOf(en.adapterId)) if (pa && pa.pattern && pa.id !== skipRule && hit(written(pa) ? rule.pattern : pa.pattern)) pats.push(...(written(pa) ? rule.rows : CG.accessOf(CG.RES.rule(pa.id))));
    if (rule && !rule.id && hit(rule.pattern)) pats.push(...rule.rows);   // a new one stands last
    if (acct) skipAccount = true; else if (rule) skipRule = rule.id;   // what that grain holds now is no part of the grants either
    const grants = visibleRowsOf(judgedGrantsOf(en, undefined, { skipAccount, skipRule }), skipOwn ? { skipOwnScope: { kind: 'conversation', id: en.key } } : {}, { waiting: true });   // B-1e96: ROWS (the lineage judged), as the page
    return [...pats, ...acc, ...grants];   // cure 3: the store's precedence — a matching rule's rows before the account's
  }
  /** Who holds access above a grain being WRITTEN (setGrain's watcher check): a conversation's ancestors, an account's
   *  own non-access grants, a rule's account. (`as` = convInheritedOf's) */
  function siteInheritedOf(site, as = null) {
    if (site.kind === 'conversation') return site.holder ? convInheritedOf(site.holder, { skipOwn: true, as }) : [];
    const aid = site.rec && site.rec.id;
    // B-1e96: the account's grants as ROWS here too (the lineage judged at an account / rule save, as at a conversation's)
    const acctRows = (skipAccess) => visibleRowsOf(judgedAccountGrants(aid).filter((g) => !skipAccess || (g.origin !== 'access' && g.origin !== 'assignment')), {}, { waiting: true });
    if (site.kind === 'account') return acctRows(true);
    if (as && as.kind === 'account') return [...as.rows, ...acctRows(true)];
    return [...CG.accessOf(CG.RES.account(aid)), ...acctRows(false)];
  }
  /** The facts a pattern matches over (PURE input). */
  function convFacts(en) { return { title: (en && en.title) || '', participants: (en && en.participants) || '', kind: (en && en.kind) || '', authors: (en && Array.isArray(en.authors)) ? en.authors : [] }; }
  /** WHO HAS ACCESS AND WHO WATCHES — the ONE answer for a conversation. */
  function effectiveFor(en, grants = null, pre = null) {   // B-fbd6 item 6: `grants` = this conversation's grants as the caller read them (the wake: one read)
    if (!en) return null;
    // lane hub-loop-stalls (主开发 r14753): `pre` = ONE WALK's facts of the row's ACCOUNT (accountFactsOf); answered from only when they are
    // this account's and the grants store has not moved since they were read — else, and for every caller that hands none, as always
    const A = factsFor(pre, en.adapterId), its = grants || judgedGrantsOf(en, undefined, A ? { pre: A } : undefined), accountKeys = accountKeysFor(en, its, A);
    if (!A) return F.effectiveGrants({ conversation: convGrainOf(en), patterns: patternsOf(en.adapterId), account: accountGrainOf(en.adapterId) }, convFacts(en), { grantKeys: visibleKeysOf(its), accountKeys });
    return F.effectiveGrants({ conversation: convGrainOf(en), patterns: A.patterns, account: A.account }, convFacts(en), { grantKeys: visibleKeysOf(its), accountKeys, pre: A.grants });
  }
  /** ONE WALK's FACTS OF AN ACCOUNT (lane hub-loop-stalls, 主开发 r14753 — the loop holds after a start): what effectiveFor and
   *  grantsOfConversation read for an ACCOUNT, the same for each of its conversations — its rules (raw, and overlaid through the grants
   *  store), its grain, its account-scope grants and their keys, and the account's half of effectiveGrants (F.grantsPre). Made by a
   *  walk's OWN function for that one synchronous walk (src/server/channels-engine.js viewCtx; the boot's pending flush), held by
   *  nothing that outlives it, and stamped with the grants store's generation: a set read after a grants write answers nothing.
   *  WHAT THE STAMP COVERS, AND WHAT IT DOES NOT (round 383 (8)): it moves on every write of a channel door of the grants store and
   *  on its rebind — the access, watch and reach rows. It does NOT move on a write of the rules' index (patternAssignments), of the
   *  account's holder (accountAssignments), or of the people memo (the own id): those are held by the walk's two conditions alone —
   *  one synchronous walk, and no callee of it writes them. So NO caller may keep these facts across an await on the stamp's word. */
  function accountFactsOf(adapterId) {
    const gen = CG.generation();
    const raw = rawPatternsOf(adapterId), scope = accountScopeGrants(adapterId), accountKeys = visibleKeysOf([...scope, ...teamGrantsAt(adapterId)]), account = accountGrainOf(adapterId);
    const patterns = raw.map((pa) => overlay(pa, 'pattern', pa.id)).filter(Boolean);
    return { adapterId, gen, raw, scope, accountKeys, account, patterns, grants: F.grantsPre({ patterns, account, accountKeys }) };
  }
  /** a walk's account facts, when they are THIS account's and still the grants store's generation — else null (compute as always) */
  function factsFor(pre, adapterId) { return pre && pre.adapterId === adapterId && pre.gen === CG.generation() ? pre : null; }
  /** The running agent conversations an ALL-AGENTS watcher fans out to (`[{cid, name}]`, the live roster now). */
  function fanTargets() {
    let live = [];
    try { live = liveSessions() || []; } catch (err) { log.warn(`[channels] liveSessions threw: ${(err && err.message) || err}`); }
    return live.filter((x) => x && x.cid).map((x) => ({ cid: String(x.cid), name: x.name || null, groups: Array.isArray(x.groups) ? x.groups.map(String) : [], inherited: Array.isArray(x.inherited) ? x.inherited.map(String) : (x.inherited === null ? null : []) }));   // lane lg-group-parents U3c: + the lineage
  }
  /** THE ANSWER EVERY WAKE PATH READS (lane everyone-principal): `effectiveFor` with every ALL-AGENTS watcher fanned
   *  out to one item per RUNNING conversation (F.fanOutWatchers — each its own key, pending, timers, scope chain and
   *  pace LEDGER: a cap of N is N wakes per conversation, never N shared and never uncapped). `base` = the answer as
   *  the views read it (one All row). Every view path keeps `effectiveFor`. TWO WISHES, EACH BY ITS NAME (主开发
   *  r16827; no position carries a meaning): `facts` (lane hub-loop-stalls, r14753) = ONE synchronous walk's facts of
   *  the row's account (accountFactsOf: the start's flush of what is pending), checked by factsFor, else read as always;
   *  `as(row)` (row B-96a4) = the lists to take for a member of the roster instead of its own, { own, above }, null =
   *  its own: the engine asks so how a read still to come may end (wakeLook). Never who is woken. */
  function wakeEffOf(en, { facts = null, as = null } = {}) {
    if (!en) return effectiveFor(en);
    const asRead = (list) => (as ? list.map((x) => { const end = as(x); return end ? { ...x, groups: end.own, inherited: end.above } : x; }) : list);
    const grants = judgedGrantsOf(en, undefined, { pre: facts });   // B-fbd6 item 6 (主开发 r4365): ONE read of the conversation's grants a wake — effectiveFor's keys and the via judge's rows
    const e0 = effectiveFor(en, grants, facts);
    if (!e0) return e0;
    // lane notify-rules-r2: a member session's watcher (`via` its group) is RE-JUDGED on every wake — a session that left
    // the group (or is not running: membership unknown) is not woken through it; its row stays, inert, until it is a member again
    const hasVia = e0.watchers.some((it) => it && it.watcher && it.watcher.via);
    const anyExcept = CG.hasAnyExcept() || shareAsked(en, grants);   // (row B-5418: a chat that some team's lead keeps from a member is an exception like any other)
    const members = hasVia || anyExcept ? asRead(membersNow()).map(keptAt(en)) : null;
    const grantRows = hasVia ? visibleRowsOf(grants) : null;
    const viaRows = hasVia ? [...e0.access, ...grantRows] : null;   // B-1e96: + the grant rows (after the grains' rows: the store's precedence) — the save judged them, so does the wake
    // B-fbd6 line 999's MUST (主开发 r4431): the stored row judged over every row (as the release); the RE-PICK over the rows the item's own save reads
    let e = hasVia ? { ...e0, watchers: e0.watchers.filter((it) => F.memberStill(it.watcher, members, { rows: viaRows, repickRows: F.repickRowsOf(it, e0.access, grantRows) })) } : e0;   // the chain's cure (D): the grain's access rows (a via row's «仅本组», the lineage)
    // lane grants-unify: with an exception anywhere, a NAMED watcher that is running is re-judged too (wakeAdmitOf: may it
    // still see this conversation) — one not running is judged when it runs (its held hits wait, never dropped here)
    const admitOf = new Map();
    const admit = (item) => { if (!admitOf.has(item)) admitOf.set(item, wakeAdmitOf(en, item)); return admitOf.get(item); };
    if (anyExcept) e = { ...e, watchers: e.watchers.filter((it) => { const p = it.watcher.principal; if (p.kind !== 'agent') return true; const m = members.find((x) => x.cid === String(p.id)); return !m || admit(it)(m.cid, m.groups, m.inherited); }) };   // lane lg-group-parents (the U3c read, BLOCKER 3): + the lineage
    const x = F.fanOutWatchers(e, asRead(fanTargets()), { filterOf: (w) => (w && w.mode === 'filtered' ? filterFor(w.filterId) : null), admit: (item, tg) => admit(item)(tg.cid, tg.groups, tg.inherited) });   // lane lg-group-parents (the U3c read, BLOCKER 2): + the lineage   // lane reply-to-sent: a group row's sent half per member
    return x === e && e === e0 ? e : { ...x, base: e0 };
  }
  /**
   * lane grants-unify — WHO ONE WAKE MAY REACH (every fan-out — an All agents row's per-conversation items, a Task
   * Group's per-member items, its round-robin — and a named watcher's re-judge): the WATCH row of the item's grain
   * admits the member through the watching principal (`except` honoured — a member the owner left out is never woken,
   * never billed), and, when a reach row deciding THIS conversation leaves anybody out, the member can still SEE it (a
   * member left out of its group's ACCESS is never woken with words it may not read). → `(cid, groups) => boolean`.
   */
  function wakeAdmitOf(en, item, { rec = null } = {}) {
    const res = !item || item.source === 'conversation' ? CG.RES.conversation(en.key) : item.source === 'account' ? CG.RES.account(en.adapterId) : CG.RES.rule(item.patternId);
    const root = item && item.fan && item.fan.root ? item.fan.root.principal : item && item.watcher ? item.watcher.principal : null;
    const rk = rec || adapterRecords().adapters.find((r) => r.id === en.adapterId) || null;
    let checkReach = null;
    const reachAsked = () => {
      if (checkReach === null) {
        const rules = rawPatternsOf(en.adapterId).filter((pa) => pa && pa.pattern && F.matchConversation(pa.pattern, convFacts(en)).hit).map((pa) => CG.RES.rule(pa.id));
        checkReach = !!rk && !msgAclAdapter(rk) && (CG.anyReachExcept([CG.RES.conversation(en.key), CG.RES.user(en.key), CG.RES.request(en.key), CG.RES.account(en.adapterId), CG.RES.accountUser(en.adapterId), ...rules]) || shareAsked(en));
      }
      return checkReach;
    };
    const at = keptAt(en);
    return (cid, groups = [], inherited = []) => {   // lane lg-group-parents U3c: + the member's lineage
      if (!root || !cid) return false;
      const its = at({ groups, inherited }), kept = its.groups !== groups || its.inherited !== inherited;   // row B-5418: kept from it here by its team's lead: no notification by the team, and may it still read here is asked
      if (root.kind !== 'agent' && !CG.wakeAdmits(res, root, { cid, ...its, ...require('./groups-hold.js').fact() })) return false;
      if (!kept && !reachAsked()) return true;
      try { return ACL.canSee(reachFor({ kind: 'agent', id: String(cid), name: null, groups, inheritedGroups: inherited, ...require('./groups-hold.js').fact(), msgLevelFor: () => 'none' }, rk, en).level); } catch { return false; }
    };
  }
  /** A grain's stored watcher for key `pk` — a fan-out key (`everyone:*><cid>`) answers the stored All row as that
   *  conversation's watcher while the conversation runs (null when it stopped: nobody waits for its hits). */
  function storedWatcherFor(holder, pk) {
    const list = holder ? heldRead(holder).watchers : [];   // r5: as the wake that found it reads it (the account's access included)
    const fan = F.fanOfKey(pk);
    if (!fan) return list.find((x) => pkOf(x.principal) === pk) || null;
    const root = list.find((x) => pkOf(x.principal) === fan.root);
    if (!root) return null;
    // a member that left its group (lane grants-unify: or that the owner LEFT OUT of this notification) waits for nothing
    const res = holder.grainRes || (holder.key ? CG.RES.conversation(holder.key) : null);
    const tg = res ? fanTargets().map(holder.key ? keptAt(holder) : (x) => x).find((x) => x.cid === fan.cid && CG.wakeAdmits(res, root.principal, { cid: x.cid, groups: x.groups, inherited: x.inherited, ...require('./groups-hold.js').fact() })) : null;   // lane lg-group-parents (the U3c read, BLOCKER 3)
    return tg ? F.fanWatcher(root, tg.cid, tg.name) : null;
  }
  /** Is THIS item the watcher of principal `pk`? */
  const itemIs = (item, pk) => !!item && pkOf((item.watcher || item.row).principal) === pk;
  /** A WATCHER's scope chain / scope timer key — per (grain, principal): the
   *  conversation grain has none (its conversation chain covers its ledger). */
  const scopeKeyOf = (item, rec) => (item.source === 'account' ? `acct:${rec.id}|${pkOf(item.watcher.principal)}` : item.source === 'pattern' ? `pat:${item.patternId}|${pkOf(item.watcher.principal)}` : null);
  /**
   * LIFT a stored grain to the two lists IN PLACE (inside `update()` only):
   * a record written before the split becomes one access row + one watcher
   * row; the account's origin-`assignment` grant is renamed `access`. The
   * migration does this to every row at boot; a write reaching a record the
   * migration has not seen yet (at an index read at the store's creation the engine starts before the runner; with the index read in
   * steps after the port opens, the landing's pass runs BEFORE the engine's start — r12632 R2) lifts
   * exactly that record first, so a ledger is never written to a copy.
   */
  function liftGrainInPlace(ix, holder, kind) {
    if (!holder) return holder;
    if (kind === 'conversation') {
      const legacy = legacyConvAssignment(holder);
      if (legacy || !Array.isArray(holder.access) || !Array.isArray(holder.watchers)) {
        const g = F.grainOf({ access: holder.access, watchers: holder.watchers }, legacy);
        holder.access = g.access; holder.watchers = g.watchers;
        if (legacy) {
          const pk = pkOf(legacy.principal);
          for (const p of Array.isArray(holder.pending) ? holder.pending : []) if (p && !p.for) p.for = pk;
          if (Number(holder.pendingElided) > 0) { if (!holder.pendingElidedBy || typeof holder.pendingElidedBy !== 'object') holder.pendingElidedBy = {}; holder.pendingElidedBy[pk] = (Number(holder.pendingElidedBy[pk]) || 0) + Number(holder.pendingElided); holder.pendingElided = 0; }
        }
        if ('assignment' in holder) delete holder.assignment;
        if (Array.isArray(holder.reachEntries)) for (const g2 of holder.reachEntries) if (g2 && g2.origin === 'assignment') g2.origin = 'access';
      }
      return holder;
    }
    const lifted = F.liftGrainRecord(holder);
    if (lifted.changed) {
      for (const k of Object.keys(holder)) delete holder[k];
      Object.assign(holder, lifted.rec);
      if (kind === 'account' && Array.isArray(ix.accountGrants)) for (const g2 of ix.accountGrants) if (g2 && g2.origin === 'assignment' && g2.scope && g2.scope.kind === 'adapter' && g2.scope.id === holder.adapterId) g2.origin = 'access';
    }
    if (!Array.isArray(holder.access)) holder.access = [];
    if (!Array.isArray(holder.watchers)) holder.watchers = [];
    return holder;
  }
  /** The LIVE watcher row an effective item names, inside `update()` — the
   *  one its pace ledger is written to (lifting a pre-split record first). */
  function watcherRef(ix, rec, en2, item) {
    const pk = pkOf(item.watcher.principal);
    // ALL AGENTS (lane everyone-principal): a fan-out target's ledger is ITS OWN — `stats.fan[<cid>]` of the stored
    // All row, returned as `{stats}` so every writer below (reserve / finalize / refusal / hits) lands there
    const fan = F.fanOfKey(pk);
    let holder = null;
    if (item.source === 'conversation') holder = en2 ? liftGrainInPlace(ix, en2, 'conversation') : null;
    else if (item.source === 'account') holder = liftGrainInPlace(ix, (ix.accountAssignments || {})[rec.id] || null, 'account');
    else holder = liftGrainInPlace(ix, (ix.patternAssignments || {})[item.patternId] || null, 'pattern');
    const w = holder && Array.isArray(holder.watchers) ? holder.watchers.find((x) => pkOf(x.principal) === (fan ? fan.root : pk)) : null;
    if (w && (!w.stats || typeof w.stats !== 'object')) w.stats = { wakes: [], hits: [] };
    if (!w || !fan) return w;
    if (!w.stats.fan || typeof w.stats.fan !== 'object') w.stats.fan = {};
    F.pruneFan(w.stats, now());
    const sub = w.stats.fan[fan.cid] && typeof w.stats.fan[fan.cid] === 'object' ? w.stats.fan[fan.cid] : (w.stats.fan[fan.cid] = { wakes: [], hits: [] });
    if (!Array.isArray(sub.wakes)) sub.wakes = [];
    if (!Array.isArray(sub.hits)) sub.hits = [];
    return { stats: sub, fanOf: w };
  }
  /** One watcher's ledger view (the card's "N wakes / 24 h"). */
  function ledgerView(s0, t) {
    const s = s0 || {};
    const okWakes = F.ledgerRowsOf(s).filter(F.wakeCounts);   // an All row: every conversation's ledger
    return { hits7d: F.countSince(s.hits, t, 7), wakes24h: okWakes.filter((w) => Number(w.at) > t - 86400e3).length, wakes7d: okWakes.filter((w) => Number(w.at) > t - 7 * 86400e3).length, lastRefusal: s.lastRefusal || null };
  }
  function accessRowView(row, capsNow = null) {
    const base = { principal: { kind: row.principal.kind, id: row.principal.id, name: row.principal.name || null, ...(row.principal.only === true ? { only: true } : {}) }, authority: row.authority, createdAt: row.createdAt || null, updatedAt: row.updatedAt || null };
    if (!capsNow) return base;
    const cl = F.effectiveAuthority(row, capsNow);
    return { ...base, authority: cl.authority, authorityStored: row.authority, authorityClamped: cl.clamped, authorityWhy: cl.why || null, authorityWhyCap: cl.whyCap || null };
  }
  function watcherView(w, t) {
    return {
      principal: { kind: w.principal.kind, id: w.principal.id, name: w.principal.name || null, ...(w.principal.only === true ? { only: true } : {}) },   // the chain's cure (C)
      notify: w.notify, mode: w.mode, filterId: w.filterId || null, filter: w.filterId ? filterFor(w.filterId) : null, digestMinutes: w.digestMinutes, dailyWakeCap: w.dailyWakeCap, receiptWake: !!w.receiptWake,
      createdAt: w.createdAt || null, updatedAt: w.updatedAt || null, estimateAtSet: w.estimateAtSet || null, stats: ledgerView(w.stats, t),
      // lane channel-agent-watch: the row's delivery + who wrote it ride the view — a dialog's whole-list save sends
      // them back unchanged (a view without them would turn an agent's next-turn row into the owner's wake row)
      ...(w.delivery ? { delivery: F.deliveryModeOf(w) } : {}), ...(w.origin === 'agent' ? { origin: 'agent' } : {}),
    };
  }
  /** row B-88b4: may a list have to say it of one that came by no group: an agent's own or a Task Group's, while anybody is left out anywhere, and it has no access row of its own in that
   *  grain (`res`). Asked first: for one that has, neither the roster nor the rows above are read (F.watchTold decides; the gate for an agent's write asks F.watchStands) */
  const mayBeLeftOut = (w, res) => !w.via && /^(agent|group)$/.test(w.principal.kind) && CG.hasAnyExcept() && !CG.accessOf(res).some((r) => pkOf(r.principal) === pkOf(w.principal));
  /** row B-88d0: how a notification of a grain stands now (F.watchStands). `g` = the grain as read, `site` = where it is ({kind, holder | rec}, as siteInheritedOf
   *  takes it). The roster and the rows above are read once a list, and only for one that came by a group; `roster` = the caller's, where it reads more than one list.
   *  `ask` F.watchVia: by which group */
  const standsAt = (site, g, roster = membersNow) => { let facts = null; return (w, ask = F.watchStands) => ask(w, g.access, w.via || ask === F.watchTold ? facts || (facts = { inherited: siteInheritedOf(site), members: roster().map(keptAt(siteThing(site))), except: g.except || [], lives: readsHere.lives }) : {}); };
  /** …so that no wake reaches it? An account's (a rule's) notification whose member is of its group may still be woken in a conversation below, and nothing is said of
   *  that one: a wake asks the FINEST row of a group, so where a grain below, or another rule, has a row of that group, does that one let its member in; and where no row
   *  here or above names that group it asks membership alone, so where any row below lets its member read. While its groups are still being read: may that read end so */
  const goneFrom = (site, g, roster = membersNow, stands = standsAt(site, g, roster), below = {}) => { let finer = null; return (w) => (!!w.via || mayBeLeftOut(w, g.grainRes)) && stands(w, F.watchTold) === 'gone' && !(site.kind !== 'conversation' && finerRowOf(site, g, w, roster, finer || (finer = finerRows(site, g, below)))); };
  /** …the same for an answer that is said as a fact (what a person's write did to a wake): of one its own grain leaves out the rooms alone decide, each as a wake asks it, never a rule's
   *  list taken by itself (the two may share no room, and which of them a room asks first is not told by the list). `every` = the rooms of the account that may differ (roomsToAsk), read once a pass (null: too many to look at). → true or
   *  false: woken now or not, however the read of its groups ends; 'away': its agent does not run, so nothing here wakes it now; null: not known (that read decides, or there are more rooms than are asked here) */
  const wokenFrom = (site, g, roster, rooms, every) => {
    const stands = standsAt(site, g, roster), rule = site.kind === 'pattern' ? g.holder.id : null; let its = null;
    return (w) => {
      if (!w.via && !mayBeLeftOut(w, g.grainRes)) return true;
      const how = stands(w, F.watchTold), cid = String(w.principal.id), m = w.via ? roster().find((x) => x.cid === cid) : F.ofRoster(roster(), cid);
      if (how !== 'gone') return how !== 'unknown' || !w.via ? true : m ? null : 'away';   // (one that came by no group is said to be woken wherever no list says that it is not)
      if (site.kind !== 'conversation' && !every()) return null;
      its = its || (site.kind === 'conversation' ? [] : every().filter((r) => !rule || r.rules.has(rule)));
      if (!its.length) return false;
      if (its.length > ROOMS_HELD_MAX) return null;
      const asked = its.map((r) => rooms(r.en)), rows = asked.flatMap((r) => r.rows);
      if (w.principal.kind === 'group') return F.allLeaveOut(rows, cid) ? false : null;
      if (!m) return rows.some((r) => r.principal && (r.principal.kind !== 'agent' || pkOf(r.principal) === pkOf(w.principal))) ? 'away' : false;
      // said as a fact, so each group that lets in or leaves out here is asked BOTH ways while it is read (what only waits for a read takes one that nobody leaves out as let in: GM.readEnds)
      const decide = [...[w.via, ...rows.map(F.groupOfRow)].filter(Boolean).filter((id) => !readsHere.lives || readsHere.lives(id)), ...rows.flatMap(F.outsOfRow)], ends = F.endsOf(m, decide, decide) || [];
      const wakes = ends.map((x) => asked.some((r) => r.stands(w, rule, x) !== 'gone'));
      return wakes.length && wakes.every((y) => y === wakes[0]) ? wakes[0] : null;
    };
  };
  /** the rooms of an account that have an access row of their own, by whichever of their three lists (what a person gave, wrote by hand, approved); of a rule: those it matches */
  function roomsWithRows(aid, rule) {
    const live = rule ? store.index.live() : {}, keys = new Set(CG.resourcesOf(CG.DOORS.reach, `conversation:${aid}/`).map((res) => res.slice('conversation:'.length).replace(/#(?:user|request)$/, '')));
    return [...keys].filter((key) => !rule || (live[key] && F.matchConversation(rule, convFacts(live[key])).hit));
  }
  /** row B-88d0: ONE ROOM AS A WAKE ASKS IT, as it stands, or as a write of the account's access would leave it (`as`: convInheritedOf's). By the wake's own functions over the
   *  lists a wake reads (wakeEffOf: effectiveGrants, memberStill, repickRowsOf; then wakeAdmitOf's question, may it read there, by the union of every row), never by a likeness
   *  of them: which row a room asks first turns on its own rows, on every rule it falls under and on what a person wrote by hand. `rows` = every row that lets anybody read
   *  there; `stands(w, rule, x)` = how the notification `w` of that rule (null: of the account) stands there for a member `x`, in watchStands' words; 'gone' = no wake; `has(w, rule)` =
   *  is it the one of its member that is asked there at all; `letsIn(x)` = do the rows of that room itself let the member read there (row B-88b4: for a notification not written yet). `facts` = the account's own, read once for one synchronous pass (accountFactsOf) */
  function roomAsRead(en, as = null, facts = null) {
    const aid = en.adapterId, A = factsFor(facts, aid), grants = judgedGrantsOf(en, undefined, { skipAccount: !!as, pre: A }), g = readGrainHolder(aid, 'conversation', en), account = A ? A.account : accountGrainOf(aid);
    const own = grants.filter((x) => !x.derived && !(x.scope && x.scope.kind === 'adapter')), rows = !as ? visibleRowsOf(grants) : [...visibleRowsOf(own), ...as.rows.map((r) => ({ principal: r.principal, via: 'account', except: r.except || [] })), ...visibleRowsOf(grants.filter((x) => !own.includes(x)))];
    const e = F.effectiveGrants({ conversation: { access: g.access, watchers: g.stored }, patterns: A ? A.patterns : patternsOf(aid), account: as ? { ...account, access: as.rows } : account }, convFacts(en), { grantKeys: visibleKeysOf(grants), accountKeys: as ? accountGrantKeys(aid, { skipAccess: true }) : accountKeysFor(en, grants, A) }), access = e ? e.access : [];
    const itemOf = (w, rule) => (e && e.watchers.find((i) => (rule ? i.source === 'pattern' && i.patternId === rule : i.source === 'account') && pkOf(i.watcher.principal) === pkOf(w.principal))) || null;
    const stands = (w, rule, x0) => {
      const it = itemOf(w, rule), x = keptAt(en)(x0);
      if (!it || !F.memberStill(it.watcher, [x], { rows: [...access, ...rows], repickRows: F.repickRowsOf(it, access, rows) }) || !F.letsRead(rows, x)) return 'gone';
      return it.watcher.via ? 'covered' : 'own';
    };
    return { rows, stands, has: (w, rule) => !!itemOf(w, rule), letsIn: (x) => !!F.letsRead(visibleRowsOf(own), x) };
  }
  /** …its rooms for ONE synchronous pass: the account's own facts are read once in it, and each room as it stands once, whichever of its lists asks */
  function roomReader(aid) {
    let facts = null; const read = new Map();
    return (en, as = null) => { facts = facts || accountFactsOf(aid); if (as) return roomAsRead(en, as, facts); if (!read.has(en.key)) read.set(en.key, roomAsRead(en, null, facts)); return read.get(en.key); };
  }
  /** …the rooms where a rule's notification (of the rules in `asking`) may be asked otherwise than at its rule: each with an access row or a notification of its own (that one stands
   *  before a rule's, and may fall silent with the write), and of the others one for each set of two rules or more it falls under that hold rows or notifications. The other rules
   *  are matched only where one of those matches. No `asking`: the account's own notification is asked too, and one rule is enough to stand before that one. The walk is one turn of
   *  the loop, so its bound stands before it begins: more than MATCHES_MAX (conversations times rules) → null, not known; where no such set of rules can be, those of the first kind alone are looked at */
  function roomsToAsk(aid, asking = null) {
    const holds = (pa) => pa.pattern && (pa.access.length > 0 || pa.watchers.length > 0), rules = F.rankPatterns(patternsOf(aid)).filter(holds), first = rules.filter((pa) => !asking || asking.has(pa.id)), meet = asking ? 2 : 1, own = new Set(roomsWithRows(aid)), seen = new Map();
    for (const en of storingConvs(aid)) own.add(en.key);
    if (asking && !first.length) return [];
    const live = store.index.live(), all = rules.length < meet ? [...own].map((key) => live[key]) : store.index.rowsOf(aid);
    if (all.length * rules.length > MATCHES_MAX) return null;
    for (const en of all) {
      if (!en) continue;
      const facts = convFacts(en), hit = (pa) => F.matchConversation(pa.pattern, facts).hit;
      if (asking && !first.some(hit)) continue;
      const its = rules.filter(hit).map((pa) => pa.id), key = own.has(en.key) ? en.key : its.length >= meet ? its.join('|') : null;
      if (key && !seen.has(key)) seen.set(key, { key, en, rules: new Set(its) });
    }
    return [...seen.values()];
  }
  /** what a wake may ask below such a grain: each other rule's access list, apart (whether the two share a room is not asked), and the rooms with an access row of their own (a
   *  rule's: those it matches), each as a wake asks it. Read once a list of notifications. A list is drawn at every broadcast: past ROOMS_ASKED_MAX such rooms none is read
   *  (`many`), and nothing is said of the notification; `rooms` = one pass's reader of them */
  const ROOMS_ASKED_MAX = 60, ROOMS_HELD_MAX = 400; const MATCHES_MAX = 50000;
  function finerRows(site, g, { rooms = roomReader(site.rec.id) } = {}) {
    const rule = site.kind === 'pattern' ? g.holder : null, aid = site.rec.id, live = store.index.live();
    const keys = roomsWithRows(aid, rule && rule.pattern);
    return { rule: rule && rule.id, site: [...g.access.map((r) => ({ principal: r.principal, except: g.except || [] })), ...siteInheritedOf(site)], many: keys.length > ROOMS_ASKED_MAX, lists: rawPatternsOf(aid).map((pa) => CG.RES.rule(pa.id)).filter((res) => res !== g.grainRes).map((res) => CG.accessOf(res)).filter((rows) => rows.length), rooms: (keys.length > ROOMS_ASKED_MAX ? [] : keys).map((key) => live[key]).filter(Boolean).map((en) => rooms(en)) };
  }
  function finerRowOf(site, g, w, roster, finer, fresh = false) {   // `fresh` (row B-88b4): `w` is not written yet, so no room has it: who may read there is asked
    if (w.principal.kind === 'group') return finer.many || !F.allLeaveOut([...finer.lists.flat(), ...finer.rooms.flatMap((r) => r.rows)], w.principal.id);   // may any row below let one of its members read
    const id = w.via ? String(w.via) : null, cid = String(w.principal.id), running = roster(), m = id ? running.find((x) => x.cid === cid) : F.ofRoster(running, cid);
    if (!m) return false;
    if (finer.many) return true;
    const at = keptAt(siteThing(site));
    const all = [...finer.site, ...finer.lists.flat(), ...finer.rooms.flatMap((r) => r.rows)], ends = F.endsOf(m, [id, ...all.map(F.groupOfRow)].filter(Boolean), all.flatMap(F.outsOfRow), readsHere.lives);
    // in a room both rules fall on, by the wake's own judge: the other rule's rows are taken to stand before this grain's (an older rule's do; of a newer one's too little is
    // said, never too much), and a re-pick is over this grain's (F.repickRowsOf)
    const byList = (rows, x0, x = at(x0)) => F.memberStill(w, [x], { rows: [...rows, ...finer.site], repickRows: finer.site }) && !!F.letsRead([...rows, ...finer.site], x);
    return !ends || ends.some((x) => (fresh ? finer.rooms.some((r) => r.letsIn(x)) : finer.rooms.some((r) => r.stands(w, finer.rule, x) !== 'gone')) || finer.lists.some((rows) => byList(rows, x)));
  }
  /** …in the words an agent reads about its own */
  const GONE = 'not delivered now — it was set through a Task Group that does not cover you here now — it fires again once that group covers you, or you have access of your own';
  const LEFT_OUT = 'not delivered now — you are left out of the access All agents have here — it fires again once you have access here again';   // row B-88b4
  const goneWords = (w) => (w.via ? GONE : LEFT_OUT);
  /** row B-ea06: that word for one entry of a conversation's answer (`effectiveFor`), for the lists and the cards: asked at the grain the entry stands at. `kept` =
   *  one build's own: a grain (an account's is one for all its conversations), its answer about each one it notifies (`said`) and the roster are read once in it */
  const rosterIn = (kept) => () => { if (!kept.has('roster')) kept.set('roster', membersNow()); return kept.get('roster'); };
  function goneHere(en, x, kept = new Map()) {
    const w = x && x.watcher, conv = !!x && x.source === 'conversation';
    if (!w) return false;
    const res = conv ? CG.RES.conversation(en.key) : x.source === 'account' ? CG.RES.account(en.adapterId) : CG.RES.rule(x.patternId);
    if (!w.via && !mayBeLeftOut(w, res)) return false;
    if (!kept.has(res)) {
      const g = conv ? readGrainHolder(en.adapterId, 'conversation', en) : grainReadAt(en.adapterId, { kind: x.source, id: x.patternId });
      kept.set(res, { gone: g ? goneFrom(conv ? { kind: 'conversation', holder: en } : { kind: x.source, rec: { id: en.adapterId } }, g, rosterIn(kept)) : () => false, said: new Map() });
    }
    const at = kept.get(res), pk = pkOf(w.principal);
    if (!at.said.has(pk)) at.said.set(pk, at.gone(w));
    return at.said.get(pk);
  }
  /** …and all of them now: `gone` = the place → whom it names there (goneAt); `asked` = a notification came by a group somewhere. The walk is over the places that notify
   *  somebody, never over the conversations. `breathe` = the caller's slice of the loop: a promise to wait for, or null = go on in this turn. A place that cannot be read
   *  keeps what was told of it last (`was`), and never ends the walk: the others are told */
  let goneUnread = 0;   // how many places it could not read, as the journal has it: said once, until the number changes (a look comes with every line of a group's log)
  async function goneNow(was, breathe) {
    const gone = new Map(), kept = new Map(); let asked = false, unread = 0, err = null;   // (the first of them)
    for (const res of CG.resourcesOf(CG.DOORS.watch)) {
      const wait = breathe(); if (wait) await wait;
      let its = null;
      try { its = goneAt(res, kept); } catch (e) { unread++; err = err || e; its = (was && was.get(res)) || null; }
      if (its) asked = true;
      if (its && its.length) gone.set(res, its);
    }
    if (unread !== goneUnread) { goneUnread = unread; if (unread) log.warn(`[channels] whom no wake reaches could not be read at ${unread} of the places that notify somebody (what was told of them last stands): ${(err && (err.code || err.name)) || 'an error'}`); }
    return { asked, gone };
  }
  /** whom one place notifies and no wake reaches now, by name, in one order; null = nobody it notifies came by a group, or may be left out (mayBeLeftOut) */
  function goneAt(res, kept = new Map()) {
    const [, kind, id] = /^(account|rule|conversation):(.+)$/.exec(res) || [], h = kind === 'conversation' ? store.index.live()[id] : kind === 'rule' ? patternById(id) : kind === 'account' ? accountGrainOf(id) : null;
    if (!h || !Array.isArray(h.watchers) || !h.watchers.some((w) => w && w.principal && (w.via || mayBeLeftOut(w, res)))) return null;
    const adapterId = kind === 'account' ? id : h.adapterId, at = kind === 'rule' ? 'pattern' : kind, g = readGrainHolder(adapterId, at, h), gone = goneFrom({ kind: at, holder: h, rec: { id: adapterId } }, g, rosterIn(kept));
    return g.watchers.filter(gone).map((w) => pkOf(w.principal)).sort();
  }
  /** …and which rooms move the answer of others: one with access rows of its own may let in whom the account's row, or a rule's, leaves out (finerRows), and where it does turns on the
   *  rules it falls under. Those, as one word; null = it has no such row, and moves no answer but its own */
  const rulesOver = (en) => (CG.conversationGrants(en.key).length ? patternsOf(en.adapterId).filter((pa) => pa.pattern && F.matchConversation(pa.pattern, convFacts(en)).hit).map((pa) => pa.id).sort().join() : null);
  /** a grain's notifications as a dialog draws them, that word on the ones it holds for (`leftOut`: by the access itself, no group in it). `via` = the group it came by, as kept (row B-88b4: the page's own
   *  look at a Save asks what the hub asks; what a page sends of it back is not read) */
  const watcherViews = (site, g, t, below) => { const gone = goneFrom(site, g, undefined, undefined, below); return g.watchers.map((w) => ({ ...watcherView(w, t), ...(w.via ? { via: w.via } : {}), ...(gone(w) ? { viaGone: true, ...(w.via ? {} : { leftOut: true }) } : {}) })); };
  /** lane channel-agent-watch W3: who may be notified on this conversation WITHOUT an access row of its own — access
   *  above it (the account, a matching rule) or a visible grant here (an approved request); one row per principal. */
  function eligibleAboveView(en) {
    const out = new Map();
    // cure 3 (b): the editor judges a Notify… save from the SAME rows the server does — a matching rule's before the account's
    // (the first row per principal is the one in effect), each with its own «除了» and «仅本组» (CG.accessOf's rows carry both)
    const add = (p, via, ex) => { const k = p && pkOf(p.kind === 'everyone' ? { kind: 'everyone', id: '*' } : p); if (k && !out.has(k)) out.set(k, { principal: { kind: p.kind, id: p.kind === 'everyone' ? '*' : p.id, name: p.name || null, ...(p.kind === 'group' && p.only === true ? { only: true } : {}) }, via, ...(Array.isArray(ex) ? { except: [...ex] } : {}) }); };
    for (const pa of rankedPatternsOf(en.adapterId)) if (pa && pa.pattern && F.matchConversation(pa.pattern, convFacts(en)).hit) for (const r of CG.accessOf(CG.RES.rule(pa.id))) add(r.principal, 'pattern', r.except);
    for (const r of CG.accessOf(CG.RES.account(en.adapterId))) add(r.principal, 'account', r.except);
    for (const r of visibleRowsOf(grantsOfConversation(en), { skipOwnScope: { kind: 'conversation', id: en.key } })) add(r.principal, r.via, r.except);   // B-1e96: THE one shape (the server's judge reads it too)
    return [...out.values()];
  }
  /** A grain's two lists as the card and the dialogs read them, + the FIRST
   *  watcher's (else the first access row's) fields flat beside them — the
   *  pre-split single-assignment shape a legacy reader expects. */
  function grainView(rec, holder, t = now(), { capsNow = null, rooms = undefined } = {}) {
    const g = heldRead(holder);   // r5: the lists a dialog draws = the lists setGrain stamps (the one reader)
    const access = g.access.map((r) => accessRowView(r, capsNow));
    const at = /^(account|rule):/.exec(String((holder && holder.grainRes) || ''));   // a conversation's own list is asked where its window is drawn (conversationView)
    const watchers = at ? watcherViews({ kind: at[1] === 'rule' ? 'pattern' : 'account', rec }, g, t, { rooms }) : g.watchers.map((w) => watcherView(w, t));
    const lead = watchers[0] || null;
    const leadAccess = lead ? access.find((r) => pkOf(r.principal) === pkOf(lead.principal)) : access[0] || null;
    const flat = lead ? { ...lead, authority: leadAccess ? leadAccess.authority : 'draft' } : (leadAccess ? { principal: leadAccess.principal, authority: leadAccess.authority, notify: null, mode: null, stats: ledgerView(null, t) } : {});
    return {
      ...flat,
      id: holder && holder.id ? holder.id : null, scope: (holder && holder.scope) || null,
      pattern: (holder && holder.pattern) || null, patternLabel: holder && holder.pattern ? F.patternSummary(holder.pattern) : null,
      createdAt: (holder && holder.createdAt) || null, updatedAt: (holder && holder.updatedAt) || null,
      access, watchers,
      except: [...((holder && holder.except) || [])], watchExcept: [...((holder && holder.watchExcept) || [])],   // lane grants-unify: the members left out
    };
  }
  /** The principal's reach on ONE conversation. The built-in Agents adapter
   *  answers with msg-acl through the ONE crosswalk (§12.3); every other
   *  adapter with channel-acl over the row's grants. */
  function reachFor(ctx, rec, en) {
    if (!ctx || ctx.kind === 'user') return { level: 'visible', via: 'user', grantId: null };
    let mod = null;
    try { mod = registry.get(rec.kind); } catch {}
    if (mod && mod.reach === 'msg-acl') {   // lane webhook-l1-server: the module DECLARES who answers its reach
      const lv = typeof ctx.msgLevelFor === 'function' ? ctx.msgLevelFor(en.id) : 'none';
      return { level: ACL.fromMsgLevel(lv), via: 'msg-acl', grantId: null };
    }
    const target = { key: en.key, adapterId: en.adapterId };
    const gen = CG.plainGeneration(en.key);   // ONE door call per conversation: -1 = a row of its own decides it
    if ((gen >= 0 || (gen === -2 && !CG.hasConversationRows(en.key) && !derivesFromRule(en))) && !ACL.keptHere(ctx, en.key) && !CG.keptChat(en.key)) return accountReachOf(ctx, en.adapterId, gen >= 0 ? gen : CG.generation());
    return ACL.effective(ctx, target, judgedGrantsOf(en, target));
  }
  // A CONVERSATION'S REACH IS A LOOKUP (lane grants-read-is-a-lookup, 主开发 2026-11-16 — the prompt hook's reach count walked
  // every conversation, each a grant read: one read a conversation, millions of normalisations a walk on the owner's hub). A conversation no
  // reach row of its own names and no rule's row derives a grant on reaches EXACTLY what its ACCOUNT's rows reach — `effective`
  // over the same grants (its own list and its derived list are empty) — so that answer is judged ONCE per (asker, account,
  // generation of the rows: CG.generation moves at every channel row's change) and every such conversation reads it. A
  // conversation a row of its own or a rule's row decides is judged the old way.
  const _acctReach = new WeakMap();   // ctx → { gen, id, groups, n, inh, inhN, by: Map(adapterId → {level, via, grantId}) }
  function accountReachOf(ctx, adapterId, gen) {
    const g = ctx.groups, n = Array.isArray(g) ? g.length : -1;
    const ih = ctx.inheritedGroups, ihN = Array.isArray(ih) ? ih.length : -1;   // lane lg-group-parents U3c: the lineage is in the memo's key too
    let m = _acctReach.get(ctx); const teams = CG.teamsAt();   // row B-5418: whoever leads a team may have changed with no row moved
    if (!m || m.gen !== gen || m.teams !== teams || m.id !== ctx.id || m.groups !== g || m.n !== n || m.inh !== ih || m.inhN !== ihN) { m = { gen, id: ctx.id, groups: g, n, inh: ih, inhN: ihN, teams, by: new Map() }; _acctReach.set(ctx, m); }
    let v = m.by.get(adapterId);
    if (!v) { const target = { key: '', adapterId }; v = ACL.effective(ctx, target, ACL.grantsForConversation(target, { accountGrants: judgedAccountGrants(adapterId) })); m.by.set(adapterId, v); }
    return { ...v };
  }
  /** L3 (lane grants-read-is-a-lookup, docs/kb-design-lessons.md §19's 250 ms): an ASYNC walk over the whole index gives the loop
   *  back every WALK_STEP conversations scanned — a count, never a clock. B-360d item 4 (主开发 r4325: under 50 ms a turn at the
   *  owner's size): 50 000 rows held about 75 ms a turn of a search's scan; 10 000 read 29–36 ms a turn on the hub box (主开发 r4520,
   *  row 875: over the 35 ms aim) — 5 000 now; the search's callers await it, so the loop is given back where they wait already. */
  const WALK_STEP = 5000;
  /** ONE WALK'S READER of reach (lane grants-read-is-a-lookup — L3: a walk over every conversation stays one bounded loop
   *  turn at the owner's order of sizes, about two hundred thousand): what is the same for the whole walk WHILE THE ROWS ARE — the conversations a row of their
   *  own names, whether a rule holds a row, each account's own answer — is judged once per generation of the rows, asked at
   *  every conversation (a walk that awaits reads a change at once), so a conversation costs the generation, a Set and a
   *  Map lookup; one a row decides (or an account whose module answers by msg-acl) is asked reachFor, as before. The walk's
   *  callers read the answer, never change it (one object per account, shared).
   *  WHEN A RULE HOLDS A REACH ROW (B-360d, 主开发 r1223 — one rule's access as a reach row sent EVERY conversation of EVERY
   *  account the row way: three resource keys built and probed twice, the rules re-read and filtered, per conversation: 500–740 ms
   *  a walk at the owner's order of sizes): the rules whose id holds a row are read ONCE PER ACCOUNT for one synchronous run (nothing
   *  inside a run writes the index's rules; a walk that awaits reads them again after the await). A conversation of an account
   *  none of them belongs to, or that none of them matches, reaches its ACCOUNT's answer — what reachFor answered it (its own
   *  list and its derived list are empty); one a rule matches is asked reachFor, as before. */
  function reachWalkOf(ctx) {
    if (!ctx || ctx.kind === 'user') return (rec, en) => reachFor(ctx, rec, en);
    let gen = NaN, teams = NaN, own = null, ruleIds = null, ruled = null;
    const acct = new Map(), msgAcl = new Map();
    // adapterId → the rules of that account whose id holds a reach row (derivesFromRule's own filter), for ONE synchronous run
    const ruledOf = (adapterId) => {
      if (!ruled) { const mine = ruled = new Map(); queueMicrotask(() => { if (ruled === mine) ruled = null; }); }
      let ps = ruled.get(adapterId);
      if (!ps) { ps = rawPatternsOf(adapterId).filter((pa) => pa && pa.pattern && ruleIds.has(String(pa.id))); ruled.set(adapterId, ps); }
      return ps;
    };
    return (rec, en) => {
      // A WALK KEEPS NOTHING ACROSS A CHANGE OF THE ROWS (主开发's G1 — a search awaits between accounts and gives the loop back
      // every WALK_STEP): each conversation asks the rows' generation, and a moved one re-reads what the walk keeps
      const g = CG.generation(), at = CG.teamsAt();
      if (g !== gen || at !== teams) { gen = g; teams = at; own = CG.ownConversationKeys(); ruleIds = CG.ruleIdsWithRows(); ruled = null; acct.clear(); }
      let m = msgAcl.get(rec.id);
      if (m === undefined) { m = msgAclAdapter(rec); msgAcl.set(rec.id, m); }
      if (m || own.has(en.key) || ACL.keptHere(ctx, en.key) || CG.keptChat(en.key)) return reachFor(ctx, rec, en);
      if (ruleIds.size) {
        const ps = ruledOf(en.adapterId);
        if (ps.length) { const facts = convFacts(en); for (const pa of ps) if (F.matchConversation(pa.pattern, facts).hit) return reachFor(ctx, rec, en); }
      }
      let v = acct.get(en.adapterId);
      if (!v) { v = accountReachOf(ctx, en.adapterId, gen); acct.set(en.adapterId, v); }
      return v;
    };
  }
  // B-360d item 4 (lane bl-loop-a, 主开发 r4317 / r4325): THE CHANNEL WALKS BY ACCOUNT. The agents' reach count, list and search
  // walked EVERY conversation of the index per ask (68–155 ms a call, the search's turn longer, at about 200 000 conversations).
  // KEEP NOTHING ACROSS ASKS: every ask reads the grants, the index's rows, the rules, the account records and the asker's groups
  // as they stand, so a grant taken away cuts at the very next ask by construction (no table of invalidations exists to miss one).
  // Each ask judges each ACCOUNT once; per conversation only its EXCEPTIONS: a conversation a row of its own names, one of the
  // msg-acl account, a row whose key and account disagree, and — on an account that has a rule holding a reach row whose grant CAN
  // apply to this asker — every row (the rule matched per row, as before). Every other conversation reaches exactly its ACCOUNT's
  // answer: reachWalkOf's own rule; and a rule whose grants never apply to the asker cannot change the asker's level anywhere
  // (ACL.effective is the highest level over the grants that apply — widen only). While the store's per-account map is void
  // (`keysKept` null: after a whole-map touch, its sliced build running) a road walks the release's way: slow and right.
  const hasOwnKey = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /** ONE ask's account view → (rec) → the account's answer for a conversation nothing else decides, or null when its rows are
   *  judged per row (the msg-acl account; an account a rule-with-a-row of which can apply to this asker) */
  function accountViewOf(ctx) {
    const gen = CG.generation(), ruleIds = CG.ruleIdsWithRows(), by = new Map();
    return (rec) => {
      let v = by.get(rec.id);
      if (v !== undefined) return v;
      if (msgAclAdapter(rec)) v = null;
      else {
        let applies = false;
        if (ruleIds.size) {
          for (const pa of rawPatternsOf(rec.id)) {
            if (!pa || !pa.pattern || !ruleIds.has(String(pa.id))) continue;
            if (judgedRuleGrants(pa, '').some((g) => ACL.principalApplies(ctx, g, { adapterId: rec.id }))) { applies = true; break; }
          }
        }
        v = applies ? null : accountReachOf(ctx, rec.id, gen);
        if (v && v.level !== 'hidden' && (ACL.keptKeys(ctx, rec.id).length || ((CG.keptChats(rec.id).length || ruleLeavesOut(rec.id)) && byShare(ctx, rec.id, v.level)))) v = null;   // row B-5418: a chat its team's lead keeps from it, or from whoever shares the account with it, is no row of the account's one answer; nor is one that a rule closes to it, where it has the account by a share
      }
      by.set(rec.id, v);
      return v;
    };
  }
  /** …does a rule of that account leave anybody out? It only ever closes what a share of the account opens (src/grant-held.js `nearer`), and which chats those are is asked of each */
  const ruleLeavesOut = (adapterId) => { const ids = CG.anyPlace() ? CG.ruleIdsWithRows() : new Set(); return !!ids.size && CG.anyReachExcept(rawPatternsOf(adapterId).filter((pa) => pa && pa.pattern && ids.has(String(pa.id))).map((pa) => CG.RES.rule(pa.id))); };
  /** …is it more than the person's own lines of that account give it? Then a share of the account does, or its place in a team */
  const byShare = (ctx, adapterId, level) => { const target = { key: '', adapterId }; return ACL.effective(ctx, target, ACL.grantsForConversation(target, { accountGrants: accountScopeGrants(adapterId) })).level !== level; };
  /** A directory that lists any kind of this account's conversations (channel-acl directoryListable: a dm by `singles`, the rest
   *  by `groups`) */
  function directoryListsAny(rec) {
    if (!rec || rec.enabled === false || msgAclAdapter(rec)) return false;
    return ACL.directoryListsSome(ACL.directoryOf(rec), dirClassOf(rec));   // 主开发 r8849: a 'single'-class account (mail) by its single-chats switch alone
  }
  /** 主开发 r8849: the account's DIRECTORY CLASS — the word its adapter DECLARES (caps.directoryClass; src/channel-acl.js), never its id or a kind. */
  function dirClassOf(rec) { let c = null; try { c = rec ? registry.capsOf(rec.kind) : null; } catch { c = null; } return ACL.directoryClassOf(c); }
  /** Does a RULE whose access is a reach row match this conversation (its derived grant then decides it with the rest)? */
  function derivesFromRule(en) {
    const ids = CG.ruleIdsWithRows();
    if (!ids.size) return false;
    for (const pa of rawPatternsOf(en.adapterId)) if (pa && pa.pattern && ids.has(String(pa.id)) && F.matchConversation(pa.pattern, convFacts(en)).hit) return true;
    return false;
  }
  /** EVERY grant that applies to ONE conversation (2026-09-26, §8): its own
   *  rows, the ACCOUNT-scope rows, and the rows a matching PATTERN's ACCESS
   *  list implies (R4: one per access row) — derived here at read time,
   *  never stored. A conversation's own access rows before the migration
   *  reached it (a legacy `assignment` with no reach row) grant too. */
  function grantsOfConversation(en, target = { key: en.key, adapterId: en.adapterId }, { skipAccount = false, skipRule = null, pre = null } = {}) {
    // lane grants-unify: every home is a row of the grants store (CG) — the conversation's own (its access, the owner's
    // hand-written rows, approved requests), the account's, a matching rule's (derived here, never stored) — each grant
    // carrying its row's `except`
    // lane hub-loop-stalls (r14753): the account's rules and account-scope grants from ONE walk's facts (factsFor), else read as always
    const A = factsFor(pre, en.adapterId);
    const derived = [];
    for (const pa of (A ? A.raw : rawPatternsOf(en.adapterId))) {
      if (!pa || !pa.pattern || pa.id === skipRule || !F.matchConversation(pa.pattern, convFacts(en)).hit) continue;   // r6: `skipRule` — read without that rule's access
      derived.push(...CG.ruleGrants(pa.id, en.key));
    }
    const acct = (A ? A.scope : accountScopeGrants(en.adapterId)).filter((g) => !skipAccount || (g.origin !== 'access' && g.origin !== 'assignment'));   // r6: `skipAccount` — without the account grain's access rows
    return ACL.grantsForConversation(target, { entries: CG.conversationGrants(en.key), accountGrants: acct, patternGrants: derived });
  }
  /** THE MEMBERSHIP CROSSWALK (lane notify-rules-r2): the live roster as `[{cid, groups}]` — the task groups each live
   *  session belongs to (server.js liveSessions: tasks.groupsForSession, the same crosswalk the group round-robin wakes
   *  over). A group's access reaches its member sessions as notification targets through it (F.memberVia / memberStill). */
  function membersNow() {
    try { return (liveSessions() || []).filter((x) => x && x.cid).map((x) => ({ cid: String(x.cid), groups: Array.isArray(x.groups) ? x.groups.map(String) : [], inherited: Array.isArray(x.inherited) ? x.inherited.map(String) : (x.inherited === null ? null : []), ...(x.groupsUnread === true ? { groupsUnread: true } : {}) })); } catch { return []; }   // lane lg-group-parents U3c: + the lineage; row B-96a4: + its whole list still being read
  }
  /** …AS ONE CHAT, OR ONE ACCOUNT, FINDS A MEMBER (row B-5418): a team whose lead keeps that one from it gives it nothing there (GM.groupsAt). `at` = { key, adapterId } → (x) → x, the very same where nothing is kept */
  const siteThing = (site) => (site.kind === 'conversation' ? site.holder || {} : { adapterId: (site.rec && site.rec.id) || (site.holder && site.holder.adapterId) || '' });
  function keptAt({ key = '', adapterId = '' } = {}) {
    const things = GM.channelThings({ key, adapterId });
    return (x) => { const groups = GM.groupsAt(x.groups, things), inherited = GM.groupsAt(x.inherited, things); return groups === x.groups && inherited === x.inherited ? x : { ...x, groups, inherited }; };
  }
  /** The groups a live session belongs to (a drafter's, for its receipt). */
  function groupsOfSession(cid) {
    try { const s = (liveSessions() || []).find((x) => x && x.cid === cid); return s && Array.isArray(s.groups) ? s.groups.slice() : []; } catch { return []; }
  }
  /** lane lg-group-parents U3c: the ancestors of those groups (the roster's `inherited`, from the ONE reader) — beside every
   *  `groups: groupsOfSession(cid)` a channel ctx is built with */
  function inheritedOfSession(cid) {
    try { const s = (liveSessions() || []).find((x) => x && x.cid === cid); return s && Array.isArray(s.inherited) ? s.inherited.slice() : (s && s.inherited === null ? null : []); } catch { return []; }
  }
  /** the chain's cure (E): a RUNNING conversation's own groups and their ancestors NOW (`{groups, inherited}`), null when it is
   *  not running — a principal stored earlier (an API proposal's) is judged with the live lineage while its conversation runs;
   *  restack 415: a roster row whose Task Groups are still being READ (B-43bc's `groupsUnread`) answers `groupsUnreadable` — never «in no group» */
  function liveGroupsOf(cid) {
    try { const s = (liveSessions() || []).find((x) => x && x.cid === String(cid)); return s ? { groups: Array.isArray(s.groups) ? s.groups.map(String) : [], inherited: Array.isArray(s.inherited) ? s.inherited.map(String) : (s.inherited === null ? null : []), ...(s.groupsUnread === true ? { groupsUnreadable: true } : {}) } : null; } catch { return null; }
  }
  function convFor(adapterId, convId) {
    const en = store.index.peek(`${adapterId}/${convId}`);   // B-f32b: a copy of THAT row, never of the index
    const rec = en ? adapterRecords().adapters.find((r) => r.id === adapterId) || null : null;
    return { en, rec };
  }
  /**
   * REACH RE-ASKED AFTER AN AWAIT (lane channel-threads verify r2, IDENTITY): every agent verb asks reach FIRST, and
   * one that awaited since (a vendor call — the thread walk, the refresh; a convCaps lookup before a draft; the store's
   * search) asks AGAIN before it answers or creates anything. The owner's revoke can land inside the await: the walk's
   * answer used to carry its count and the title, a reaction / reply draft was CREATED for an agent that no longer had
   * access (its answer quoting the target), and a search returned the revoked conversation's messages. `true` for the
   * user (the owner sees everything); a composed message's scope is the ACCOUNT (`convId` null).
   */
  function stillSees(ctx, adapterId, convId) {
    if (!ctx || ctx.kind !== 'agent') return true;
    try {
      if (convId === null || convId === undefined) return ACL.canSee(ACL.effective(ctx, { key: '', adapterId }, judgedAccountGrants(adapterId)).level);
      // the LIVE entry, read-only (verify r3, the event loop): `convFor` deep-clones the whole index (`snapshot()`), and
      // the stash gate asks this per waiting entry per read — a digest flood over 64 agents' full stashes spent 14 ms
      // per reaction event cloning an index whose sentBy ledger was 12 800 ids (80 ms → 57 s for 4 000 events)
      const en = store.index.live()[`${adapterId}/${convId}`] || null;
      const rec = en ? adapterRecords().adapters.find((r) => r.id === adapterId) || null : null;
      return !!(en && rec && rec.enabled !== false && ACL.canSee(reachFor(ctx, rec, en).level));
    } catch { return false; }
  }

  // ── AND WHAT A TEAM HANDS ON THERE (row B-5418): the verdicts' reading beside the lists'. A page that shows a list, or saves one, asks the ones above ──
  const NOTHING = Object.freeze([]), aboveOf = (adapterId) => [CG.RES.account(adapterId), CG.RES.accountUser(adapterId)], inAccount = (adapterId) => ({ kind: 'adapter', id: adapterId });
  /** the grains that reach ONE conversation, the nearest first: its own rows, the rules it falls under that hold a row, its account */
  function homesOf(en, { bare = false } = {}) {   // `bare`: the rules that hold no row by now as well
    const ids = CG.ruleIdsWithRows(), rules = ids.size || bare ? rankedPatternsOf(en.adapterId).filter((pa) => pa && pa.pattern && (bare || ids.has(String(pa.id))) && F.matchConversation(pa.pattern, convFacts(en)).hit).map((pa) => CG.RES.rule(pa.id)) : [];
    return [CG.RES.conversation(en.key), CG.RES.user(en.key), CG.RES.request(en.key), ...rules, ...aboveOf(en.adapterId)];
  }
  const grantsIn = (homes, key, adapterId) => homes.flatMap((res, i) => CG.teamGrants(res, /^account:/.test(res) ? inAccount(adapterId) : { kind: 'conversation', id: key }, homes.slice(i + 1), GM.channelThings({ key, adapterId }), homes.slice(0, i)));
  /** THE LEAD'S PLACE WHILE NO TASK GROUP CAN BE READ names nobody, and it may be anybody's then. It is laid down for each conversation that runs and that a notification stored there names as well: such a one is not taken for one that has no access, whose notification is asleep, and waits with
   *  what comes (shareUnjudged). It lets none of them in: to every judge that place is «not known now». Not on an account that judges each message by itself: nobody would ask of them whether they may read. NOR FOR ONE THAT DOES NOT RUN: nothing is known of it, so the filter of a wake lets it through (wakeEffOf), and one that led long ago, with its notification left there, would be woken with
   *  the words of this chat, and billed. `en`: the chat; none: the account */
  function placedFor(grants, adapterId, en = null) {
    const open = (g) => g.principal.kind === 'post' && !g.principal.key; if (!grants.some(open)) return grants;
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId); if (!rec || msgAclAdapter(rec)) return grants;
    const live = new Set(membersNow().map((x) => x.cid)), stored = [...(en ? [F.grainRowsOf({ watchers: en.watchers }, legacyConvAssignment(en))] : []), ...rawPatternsOf(adapterId).map((p) => F.grainRowsOf(p)), F.grainRowsOf(accountGrainOf(adapterId))], cids = new Set(stored.flatMap((r) => r.watchers).filter((w) => w.principal.kind === 'agent').map((w) => String(w.principal.id)).filter((id) => live.has(id)));
    return grants.flatMap((g) => (open(g) ? [g, ...[...cids].map((key) => ({ ...g, principal: { ...g.principal, key } }))] : [g]));
  }
  const teamGrantsOf = (en) => (CG.anyPlace() ? placedFor(grantsIn(homesOf(en), en.key, en.adapterId), en.adapterId, en) : NOTHING), teamGrantsAt = (adapterId) => (CG.anyPlace() ? placedFor(grantsIn(aboveOf(adapterId), '', adapterId), adapterId) : NOTHING);
  /** …every grant a VERDICT asks: of one conversation, of an account, of a rule on a conversation it matches, of a key whose line is not read */
  const judgedGrantsOf = (en, target, opts) => [...grantsOfConversation(en, target, opts), ...teamGrantsOf(en)], judgedAccountGrants = (adapterId) => [...accountScopeGrants(adapterId), ...teamGrantsAt(adapterId)];
  const judgedRuleGrants = (pa, key) => [...CG.ruleGrants(pa.id, key), ...CG.teamGrants(CG.RES.rule(pa.id), { kind: 'conversation', id: key }, aboveOf(pa.adapterId), GM.channelThings({ key, adapterId: pa.adapterId }), [CG.RES.conversation(key), CG.RES.user(key), CG.RES.request(key)])];
  /** (`en`: its line, where that is read: a rule that it falls under may leave out whom a share of this chat is for) */
  const judgedKeyGrants = (key, adapterId, en = null) => { const own = [CG.RES.conversation(key), CG.RES.user(key), CG.RES.request(key)], homes = en ? homesOf(en) : [...own, ...aboveOf(adapterId)], things = GM.channelThings({ key, adapterId }); return [...CG.conversationGrants(key), ...own.flatMap((res, i) => CG.teamGrants(res, { kind: 'conversation', id: key }, homes.slice(i + 1), things, homes.slice(0, i)))]; };
  /** MAY THIS ASKER SEND HERE WITH NOBODY ASKED: by a row of the lists in effect (`eff`, the finest grain's per principal) that names it, clamped by `caps` (none: as the row says). Else by what a team hands on, of the nearest grain
   *  that hands it anything; a line of its own by name in the lists stands before that, wider or narrower. `at`: the conversation, or the account of one not yet begun ({ adapterId }) */
  function maySendBy(ctx, eff, at, caps = null) {
    const sends = (r) => (caps ? F.effectiveAuthority(r, caps).authority : r.authority) === 'send', mine = (eff ? eff.access : []).map((x) => x.row).filter((r) => F.rowNames(r, ctx, at));
    if (mine.some(sends)) return true; if (!CG.anyPlace() || mine.some((r) => r.principal.kind === 'agent')) return false;
    return teamRowsFor(ctx, at).some(sends);
  }
  /** …the access rows a team hands this asker here: those of the nearest grain that hands it anything */
  function teamRowsFor(ctx, at) {
    const homes = !CG.anyPlace() ? [] : at.key ? homesOf(at) : aboveOf(at.adapterId);
    for (let i = 0; i < homes.length; i++) { const its = CG.teamAccess(homes[i], homes.slice(i + 1), GM.channelThings(at), homes.slice(0, i)).filter((r) => F.rowNames(r, ctx, at)); if (its.length) return its; }
    return [];
  }
  /** The ACCOUNT grain alone, as `effectiveGrants` answers it (a NEW
   *  conversation has no facts for a rule to match, so only the account's
   *  own rows apply to a composed message). */
  function effectiveForAccount(adapterId) { return F.effectiveGrants({ account: accountGrainOf(adapterId) }, {}, { accountKeys: accountGrantKeys(adapterId) }); }
  /** The account-scope grants (reach to the WHOLE account). */
  function accountScopeGrants(adapterId) { return CG.accountGrants(adapterId); }
  /** B-f37d C3 (主开发 r8393 (f)): may an agent reach a COLD key at all, WITHOUT its line — its account grain, any rule of the account
   *  (a rule's match needs the line), a grant row by the key. False = the uniform not-found at once: no wait, no read, no birth */
  function coldMayReach(ctx, rec, key) {
    if (!ctx || ctx.kind === 'user') return true;
    const target = { key, adapterId: rec.id }, may = (gs) => { const l = ACL.effective(ctx, target, gs).level; return ACL.canSee(l) || ACL.canRequest(l); };
    const lv = accountReachOf(ctx, rec.id, CG.generation()).level;
    if (ACL.canSee(lv) || ACL.canRequest(lv)) return true;
    if (CG.hasConversationRows(key) && may(ACL.grantsForConversation(target, { entries: judgedKeyGrants(key, rec.id) }))) return true;   // a grant by this key
    // r8418 (a): only a rule that CAN ADMIT this agent (its rows, were it to match) lets it past to the wait — any other rule does not
    const ids = CG.ruleIdsWithRows();
    for (const pa of rawPatternsOf(rec.id)) if (pa && pa.pattern && ids.has(String(pa.id)) && may(ACL.grantsForConversation(target, { patternGrants: judgedRuleGrants(pa, key) }))) return true;
    return false;
  }
  /** C3: the agent's reach judged on the COLD LINE, as on the row the promote would birth (account grain, rule grain over its
   *  title and participants, the grants asked by key) → may it see or request it */
  function coldReachOf(ctx, rec, key, convId, row) {
    if (!ctx || ctx.kind === 'user') return true;
    const en = { key, id: String(convId), adapterId: rec.id, vendorId: row.vendorId, kind: row.kind, title: row.title, participants: row.participants, named: true, lastAt: row.lastAt, access: [], watchers: [], reachEntries: [], filterId: null, policy: null };
    const lv = reachFor(ctx, rec, en).level;
    return ACL.canSee(lv) || ACL.canRequest(lv);
  }   // lane grants-unify: the account's rows
  /**
   * THE AGENT'S SEARCH (R4): the owner's search (`search`, off the event
   * loop, byte-capped) over every account the caller can see anything of —
   * each result filtered by REACH: a hit in a conversation the agent cannot
   * see is never SHOWN. Never a vendor call.
   * Lane channels-search-says-hidden (a field incident 2026-10-21 — an agent read «nothing» and reported the sync
   * broken): a hit the reach filtered is answered as EXISTENCE only (`hiddenMatch`, a boolean — the owner: a count
   * leaks too) in an account the caller reads or may request something of; an account it has no reach in at all stays
   * total (§8: hidden is not searchable). `saidKind` = the answer's KEY (PURE `SR.searchSaidKind`; the CLI words it with the caller's own `q`, never the server); `match` = how several words match.
   */
  async function searchFor(ctx, q, { adapterId = null, limit = 50, full = false, saved = null, from = null } = {}) {
    const query = String(q || '').trim();
    if (query.length < 2) return { ok: false, code: 'bad-request', error: 'a search needs at least 2 characters' };
    const n = Math.min(200, Math.max(1, Number(limit) || 50));
    if (full) return searchFullFor(ctx, query, { adapterId, limit: n, saved });
    // B-5ab4 STEP 4 (lane lg-providers, 主开发 r9495 / r9583): ONE SLICE AN ASK — the logs it may read, newest conversation first, at
    // most the slice's bytes or time across the accounts in their order, from `from` (the previous answer's opaque `next`); inside the
    // AGENTS' LANE (one slice hub-wide; an ask waited past its bound answers busy, by name — never hangs, never jumps the line); the
    // answer hands on `next` (null at the end). An engine with no lane (a harness of this module alone): the release's one capped pass.
    const SLN = (() => { try { return engineCtx.searchLane || null; } catch { return null; } })();
    const c = SLN && from ? SLN.cursorOf(String(from)) : null;
    if (SLN && from && (!c || !c.acct)) return { ok: false, code: 'bad-request', error: 'that search cursor is not one this hub handed on (or the hub restarted since) — search again without --from' };   // r10121 (3): a sealed cursor — a forged, altered or older process's one does not open
    // 主开发 r10021 R4: a cursor that fits nothing in THIS ask (its account removed or switched off, or another --account asked with it) is
    // refused by name — never answered «nothing is shared»
    if (SLN && c && c.acct && !adapterRecords().adapters.some((r) => r.id === c.acct && r.enabled !== false && (!adapterId || r.id === adapterId))) return { ok: false, code: 'bad-request', error: 'that search cursor belongs to an account this search does not read now (removed, switched off, or another --account) — search again without --from' };
    // the agents' lane is taken at the slice's FIRST store read (the reach walk before it runs as the release's, in its own turns)
    let release = null;
    const BUSY = { ok: false, code: 'search-busy', retryAfterSec: 2, error: "the search is busy — another agent's search is reading now; ask again in a moment" };
    const sliced = !!SLN;
    const budget = { bytes: sliced ? SLN.SLICE_BYTES : 0, until: sliced ? Date.now() + SLN.SLICE_MS : 0 };
    // r10021 R7: the slice's two seconds start when the lane is taken, never while it waits in the lane
    const lane = async () => { if (SLN && !release) { release = await SLN.agentSlot(); if (release) budget.until = Date.now() + SLN.SLICE_MS; } return !SLN || !!release; };
    try {
    let nextOut = null, unreadN = 0, begun = !c;
    // r10121: what the accounts this scan FINISHED said at their ends — the conversations that got new messages while it ran (null = not
    // known) and the logs rewritten under it; carried in the sealed cursor, said at the scan's end
    const carry = c && c.carry ? { d: c.carry.d, w: c.carry.w } : { d: 0, w: 0 };
    // 主开发 r10219 (5): a cursor is BOUND to the asker it was handed to — another's is refused by name (a count over one agent's reach
    // never rides into another's answer; its place never skips what this asker may read)
    const asker = ctx && ctx.kind === 'agent' ? `agent:${String(ctx.id || '')}` : String((ctx && ctx.kind) || 'user');
    if (SLN && c && c.asker !== asker) return { ok: false, code: 'bad-request', error: 'that search cursor was handed to another asker — search again without --from' };
    let covered = 0, accounts = 0;
    const results = [];
    const blind = [], dead = [];
    const hidden = { match: false, capped: false };
    let truncated = false;
    const reachOf = reachWalkOf(ctx);
    const hotOf = new Map();   // C4d's follow (r9321 F1): a hot hit → [account, conversation] (raw ids)
    // B-360d item 4: an account this asker can know nothing of is passed over without walking its rows; and the per-account map
    // is never built whole in this ask's turn — while it is void its sliced build runs and the search WAITS for it (slow and right)
    const view = ctx && ctx.kind === 'agent' ? accountViewOf(ctx) : null;
    let ownByAcct = null;
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false || (adapterId && rec.id !== adapterId)) continue;
      if (sliced && !begun) { if (rec.id !== c.acct) continue; begun = true; }   // step 4: the accounts before the cursor's were read
      const curHere = sliced && c && rec.id === c.acct ? c.cur : null;
      // the page's should (r10120): the account the cursor walks is no longer one this asker can read — said by name, never «nothing is shared»
      const LOST = { ok: false, code: 'bad-request', error: 'the account that search cursor walks is no longer one you can read — search again without --from' };
      if (view && searchKnowsNothing(ctx, rec, view, reachOf, () => ownByAcct || (ownByAcct = ownKeysByAccount()))) { if (sliced && c && rec.id === c.acct) return LOST; continue; }
      // kept (checked again in THIS run, after the await) ⇒ the account's kept keys, a SNAPSHOT of keys, each row read as the walk
      // reaches it (主开发 r4520: rowsOf copied every row of the account out of the index in one turn — 15–17 ms of the search's longest
      // turn at 173 306 rows); not kept ⇒ every row as before cut 1
      let rowsRead = null;
      if (view) { await keysKeptFor(rec.id); const k = store.index.keysKept(rec.id); rowsRead = k ? keptRows([...k.keys.keys(), ...k.odd.keys()]) : Object.values(store.index.live()); }
      // REACH FIRST, per conversation: what it may read (`visible`, the title through the belt — verify r1 F2) and what it
      // may NOT (`kept`, for the existence answer) — an account it neither reads nor may request anything of is skipped
      const visible = new Map(), kept = new Map();
      const counts = !msgAclAdapter(rec);
      let knows = false, scanned = 0;
      for (const en of rowsRead || store.index.rowsOf(rec.id)) {   // B-dfa4 cut 1: this account's rows (was every account's, once per account)
        if (++scanned % WALK_STEP === 0) await new Promise((r) => setImmediate(r));   // L3: the loop given back in bounded steps
        if (!en || en.adapterId !== rec.id) continue;
        const lv = reachOf(rec, en).level;
        if (ACL.canSee(lv)) { visible.set(en.id, agentTitle(en, en.id)); knows = true; }
        else if (counts) { kept.set(en.id, lv); knows = knows || ACL.canRequest(lv) || directoryLists(rec, en); }
      }
      if (!knows) { if (sliced && c && rec.id === c.acct) return LOST; continue; }
      // the slice spent: this account from its first log, next ask — r10021 R3: only past the reach walk, so the cursor never names
      // an account the asker cannot reach
      // the page's should (r10120): only once this ask has taken the lane (its clock starts there) — the reach walk never spends the slice
      if (sliced && !curHere && release && (budget.bytes <= 0 || Date.now() >= budget.until)) { nextOut = SLN.nextOf(null, rec.id, carry, asker); break; }
      accounts++;
      if (visible.size) {
        if (rec.namesReadable && rec.namesReadable.ok === false) blind.push(rec.label || rec.id);   // lane channel-names-readable
        if (signinDead(rec)) dead.push(rec.label || rec.id);   // lane channel-reauth-visible
        // only the VISIBLE conversations' logs are read for what it is shown
        if (!(await lane())) return BUSY;
        const r = sliced
          ? await store.searchSlice(rec.id, query, { limit: 200, maxBytes: Math.max(1, budget.bytes), sliceMs: Math.max(1, budget.until - Date.now()), convIds: [...visible.keys()], from: curHere })
          : await store.search(rec.id, query, { limit: 200, convIds: [...visible.keys()] });
        if (sliced) {
          budget.bytes -= r.scannedBytes || 0; unreadN += r.unread || 0; r.coverage = { scanned: r.files };
          if (r.next) nextOut = SLN.nextOf(r.next, rec.id, carry, asker);
          else if (r.arrived !== undefined) { carry.d = carry.d === null || r.arrived === null ? null : carry.d + r.arrived; carry.w += r.rewritten || 0; }   // this account's walk ENDED
        }
        truncated = truncated || !!r.truncated;
        covered += (r.coverage && r.coverage.scanned) || 0;   // design 010: what was searched — of what it can see only
        // verify r2 (IDENTITY): the search was an await — a conversation whose reach was removed meanwhile gives nothing.
        // B-360d item 4: asked of the conversations the answer names (≤ its limit), never of every visible one — an asker who
        // reads the biggest account asked it 173 000 times in one turn; the same conversations leave
        const gone = new Set();
        for (const x0 of r.results) { const cid = x0.convId; if (visible.has(cid) && !gone.has(cid) && !stillSees(ctx, rec.id, cid)) gone.add(cid); }
        for (const cid of gone) visible.delete(cid);
        for (const x0 of r.results) {
          if (!visible.has(x0.convId)) continue;
          const x = viewOf(rec, x0);   // lane channel-rich: the same read-time view (a bot's name, markup read)
          const ax = agentCopy(x);   // verify r3: judged on the way out; the 400-character cut leaves no dangling opener
          results.push({ key: agentId(`${rec.id}/${x.convId}`), adapterId: rec.id, adapter: rec.label || rec.id, convId: agentId(x.convId), title: visible.get(x.convId), at: x.at || null, author: ax.author || null, text: agentText(ax.text, { kind: 'block', max: 400 }), vendorId: agentId(x.vendorId || null), ...(x.kind === 'draft' ? { kind: 'draft' } : {}) });   // verify r3 F6: the key, the conversation id and the message id as line pieces
          hotOf.set(results[results.length - 1], [rec.id, x.convId]);   // C4d's follow (r9321 F1): the hit's own conversation, judged again after the older wait
          if (results.length >= n) break;
        }
      }
      // the conversations it may NOT read: searched for EXISTENCE only — nothing of a record is kept or counted (step 4: once a scan,
      // where the account's slices begin — the release's one capped pass)
      if (kept.size && !hidden.match && !curHere) {
        if (!(await lane())) return BUSY;
        const h = await store.search(rec.id, query, { limit: 1, convIds: [...kept.keys()] });
        hidden.capped = hidden.capped || !!(h.coverage && h.coverage.capped);
        // reach AGAIN after the await: a conversation the user shared meanwhile is no hidden match (it reads it now)
        hidden.match = h.results.some((x) => kept.has(String(x.convId)) && !stillSees(ctx, rec.id, String(x.convId)));
      }
      if (results.length >= n) { truncated = true; break; }
      if (nextOut) break;   // step 4: the slice ended inside this account
    }
    // step 4, r9583 (c): AT THE HITS' BOUND THE SCAN ENDS — nothing further is read, the answer says more exist (narrow the words)
    if (sliced && truncated) nextOut = null;
    if (release) release();   // step 4: the agents' lane is the MESSAGE scan's — given back before C4d's older search (its own share of its own line)
    // B-f37d C4d (主开发 r9216 line 6, r9231): OLDER MAIL — the agents' title search over the archive, after the stored messages; none
    // known to this agent (or no archive at all): no key, the release's answer byte for byte
    const older = results.length < n && !c ? await olderSearchFor(ctx, query, { adapterId, n: n - results.length, view, reachOf, ownBy: () => ownByAcct || (ownByAcct = ownKeysByAccount()) }) : null;
    if (older) {
      // C4d's follow (r9321 F1): REACH ANEW FOR THE HOT HITS TOO — the older wait can last tens of seconds; every hot hit is judged again
      // (once a conversation) and one withheld meanwhile gives nothing, as the release's gone-set does after its own await
      const still = new Map();
      for (let i = results.length - 1; i >= 0; i--) {
        const o = hotOf.get(results[i]);
        if (!o) continue;
        const k = `${o[0]}/${o[1]}`;
        if (!still.has(k)) still.set(k, stillSees(ctx, o[0], o[1]));
        if (!still.get(k)) results.splice(i, 1);
      }
      if (older.hiddenMatch) hidden.match = true;
      // REACH ANEW AFTER THE AWAIT (§65 A2): each older thread the scan found, judged by the asker's reach as it stands now — one withheld
      // meanwhile is the hidden yes and nothing more (r9231 (1))
      for (const { rec, en } of older.found) {
        if (results.length >= n) break;
        if (!ACL.canSee(reachFor(ctx, rec, en).level)) { hidden.match = true; continue; }
        results.push({ key: agentId(en.key), adapterId: rec.id, adapter: rec.label || rec.id, convId: agentId(en.id), title: agentTitle(en, en.id), at: en.lastAt || null, author: null, text: '', vendorId: null, older: true, match: 'title' });
      }
    }
    results.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
    // r15483 (3): each conversation whose message is in this page, and no other (an older thread found by its title handed none)
    stampAgentRead(results.map((x) => hotOf.get(x)).filter(Boolean).map(([a, c]) => `${a}/${c}`), ctx);
    const fullOffered = adapterRecords().adapters.some((r) => r.enabled !== false && (!adapterId || r.id === adapterId) && searchRowOf(registry.capsOf(r.kind)));
    const saidKind = SR.searchSaidKind({ hitsSeen: results.length, hiddenMatch: hidden.match, capped: hidden.capped && !hidden.match, accounts, more: !!(sliced && nextOut) });   // r10021 M2: never «nothing matches» while more remains   // lane search-no-group-log: a KEY, never the caller's query
    // step 4: the place to go on from (sealed), what this slice read; r10121 at the scan's END (no next, not cut at the hits' bound): the
    // conversations it may read that got new messages while it ran (newDuring; null = not known) and the logs rewritten under it
    const ended = sliced && !nextOut && !truncated ? { newDuring: carry.d, rewritten: carry.w } : {};
    const sl = sliced ? { next: nextOut, slice: { read: covered, unread: unreadN }, ...ended } : {};
    if (older) return { ok: true, results, truncated, covered, fullOffered, match: SR.STORE_MATCH, hiddenMatch: hidden.match, saidKind, ...namesNoteOf(blind), ...signinNoteOf(dead), ...sl, older: olderWords(older) };   // C4d: the release's reply + the older search's words
    return { ok: true, results, truncated, covered, fullOffered, match: SR.STORE_MATCH, hiddenMatch: hidden.match, saidKind, ...namesNoteOf(blind), ...signinNoteOf(dead), ...sl };
    } finally { if (release) release(); }   // step 4: the agents' lane given back on every road out
  }
  /** B-f37d C4d (主开发 r9216 line 6, r9231 (1) (2) (3)): THE AGENTS' SEARCH OVER OLDER MAIL — by title (an older thread carries no
   *  stored message), over the archived accounts this agent may know (knowsOlder: never decided from the hot rows alone; an account it
   *  can know nothing of is never read and never named), through C4b's scan with the agents' own share of the line. Each match is judged
   *  by the agent's reach over the one entry maker's entry, and AGAIN after the await (reach anew); a match it may not see sets the
   *  hidden yes and nothing more — never counted (r9231 (1)); the threads found are judged by the CALLER after this await (searchFor:
   *  reach anew). → null (no archive known: the release's answer) | {found: [{rec, en}], hiddenMatch,
   *  state: done | searching | busy | over | unread, code?, parts?, open?, notSearched: [labels of accounts it knows, not read yet]} */
  async function olderSearchFor(ctx, query, { adapterId, n, view, reachOf, ownBy }) {
    if (!view) return null;   // an agent's ask only
    let cd = null, CA = null;
    try { cd = engineCtx.coldDoors || null; CA = engineCtx.coldAgent || null; } catch { cd = null; }
    if (!cd || !CA) return null;
    const ruleMay = ruleMayOf(ctx), ids = [], notSearched = [];
    let grouped = null;
    const ownOf = (acct) => (grouped || (grouped = ownKeysGrouped())).get(acct) || [];   // C5 unit C: grouped once an ask
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false || (adapterId && rec.id !== adapterId) || !cd.has(rec)) continue;
      if (!knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { ownOf })) continue;   // r9231 (2): no read, no word
      const st = cd.coldState(rec);
      if (st.state === 'unread') cd.coldReady(rec);   // nobody asked yet: the search kicks the read (never awaited) — said as not searched
      const vk = st.verdict ? st.verdict.kind : null;
      if (st.state === 'ready' && vk !== 'held' && vk !== 'adoptable') ids.push(rec.id); else notSearched.push(rec.label || rec.id);
    }
    if (!ids.length && !notSearched.length) return null;
    const out = { found: [], hiddenMatch: false, state: 'done', notSearched };
    if (!ids.length) { out.state = 'unread'; return out; }
    const byId = new Map(adapterRecords().adapters.map((r) => [r.id, r]));
    const a = CA.searchColdAgent({ who: ctx.id, q: query, ids, n, seen: (rec, en) => ACL.canSee(reachOf(rec, en).level) });
    if (a.busy) return { ...out, state: 'busy', code: 'older-search-busy' };   // r9231 (3): the agents' share of the line is full — ask again
    const S = a.search;
    let t = null;
    await Promise.race([S.done, new Promise((z) => { t = setTimeout(z, 2 * CA.PERSON_MS + 10000); if (t.unref) t.unref(); })]);
    clearTimeout(t);
    if (!S.ended) return { ...out, state: 'searching', open: true };   // past its bound: said; the agent asks again
    const r = S.result;
    if (r.never) return { ...out, state: r.state, ...(r.state === 'busy' ? { code: 'older-search-busy' } : {}), open: true };
    out.hiddenMatch = !!S.hiddenMatch;
    for (const { acct, row } of r.rows) { const rec = byId.get(acct); if (rec && rec.enabled !== false) out.found.push({ rec, en: CA.coldEntryOf(rec, row) }); }   // judged by the caller's reach after this await
    const parts = Number(r.unread) || 0;
    out.state = r.failed ? 'unread' : r.state === 'over' ? 'over' : parts > 0 || notSearched.length ? 'unread' : r.state;
    if (parts || r.failed) out.parts = parts || 1;
    if (out.state !== 'done' || r.cut > -Infinity) out.open = true;
    return out;
  }
  /** C4d: the older search's answer as the CLI words it (a state, a closed code, the labels of the accounts not searched; never a count
   *  of hidden hits) */
  function olderWords(o) {
    return { state: o.state, searched: 'title', ...(o.code ? { code: o.code } : {}), ...(o.parts ? { parts: o.parts } : {}), ...(o.open ? { open: true } : {}), ...(o.notSearched && o.notSearched.length ? { notSearched: o.notSearched.slice(0, 8) } : {}) };
  }
  /** B-360d item 4: one account's kept keys (a snapshot, in rowsOf's order) as its rows, each read from the index as the walk reaches
   *  it — a key gone since is skipped, as rowsOf skips it */
  function* keptRows(keys) { const live = store.index.live(); for (const k of keys) { const en = live[k]; if (en) yield en; } }
  /** B-360d item 4: an async road's wait for ONE account's kept keys — the sliced build of a void map, awaited (bounded: a map
   *  voided again and again meanwhile ⇒ null after three waits, and then the release's road) → the kept keys or null */
  async function keysKeptFor(adapterId) {
    for (let i = 0; i < 3; i++) {
      const k = store.index.keysKept(adapterId);
      if (k || !store.index.keysStats().warming) return k;
      await store.index.keysReady();
    }
    return store.index.keysKept(adapterId);
  }
  /** B-360d item 4: the keys a row of their own names, by account (one ask's) */
  function ownKeysByAccount() {
    const live = store.index.live(), out = new Map();
    for (const key of CG.ownConversationKeys()) { const en = hasOwnKey(live, key) ? live[key] : null; if (!en) continue; const a = out.get(en.adapterId); if (a) a.push(en); else out.set(en.adapterId, [en]); }
    return out;
  }
  /** B-360d item 4: an account the search would walk only to learn it knows nothing there (its answer hides every row, no
   *  directory lists one, no row of its own opens one to this asker, no rule can) — the release's walk found `knows` false
   *  there and skipped it; this is that answer without the walk. The msg-acl account never counts (as the release). */
  function searchKnowsNothing(ctx, rec, view, reachOf, ownBy) {
    const v = view(rec);
    if (v === null || v.level !== 'hidden' || directoryListsAny(rec)) return false;
    for (const en of ownBy().get(rec.id) || []) {
      if (en.adapterId !== rec.id) continue;
      const lv = reachOf(rec, en).level;
      if (ACL.canSee(lv) || ACL.canRequest(lv) || directoryLists(rec, en)) return false;
    }
    return true;
  }
  /** The built-in Agents adapter answers reach with msg-acl (other sessions — `vibespace-msg`'s door): not a channel the
   *  user shares through Channels, so a search never answers that something matched in its conversations. */
  function msgAclAdapter(rec) { let mod = null; try { mod = registry.get(rec.kind); } catch {} return !!(mod && mod.reach === 'msg-acl'); }
  /**
   * THE AGENT'S `--full` (design 010 — the second tier, EXPLICIT): ONE page of ONE account's own search, refused by the
   * agents' share (`vendor-budget`, the wait) and by a floor of one per account per agent conversation per 20 s. The
   * vendor is asked over the account; every hit is then judged by the caller's REACH — after the await (`stillSees`) —
   * exactly like a local hit: one outside it is never shown. `truncated` speaks of the visible hits only (the agent's
   * own limit), never of the vendor's page or its token (V2). Snippets through the belt. Lane channels-search-says-hidden:
   * a hit in a STORED conversation it may not read is answered as EXISTENCE only (`hiddenMatch`); `saidKind` names which
   * answer the CLI words (what the vendor added beyond the `saved` hits the CLI printed first) — the server sends no query.
   */
  const agentHitAt = new Map();   // `${ctx.id}\0${adapter}\0${conv}\0${msg}` → the hit's instant (the `--around` read's)
  async function searchFullFor(ctx, query, { adapterId = null, limit = 50, saved = null } = {}) {
    if (query.length > SR.QUERY_MAX) return { ok: false, code: 'bad-request', error: `a search is at most ${SR.QUERY_MAX} characters` };
    const cand = [];
    const reachOf = reachWalkOf(ctx);
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false || (adapterId && rec.id !== adapterId) || !searchRowOf(registry.capsOf(rec.kind))) continue;
      const visible = new Map();
      let scanned = 0;
      for (const en of store.index.rowsOf(rec.id)) {   // B-dfa4 cut 1: this account's rows only
        if (++scanned % WALK_STEP === 0) await new Promise((r) => setImmediate(r));   // L3: the loop given back in bounded steps
        if (en && en.adapterId === rec.id && ACL.canSee(reachOf(rec, en).level)) visible.set(en.id, agentTitle(en, en.id));
      }
      if (visible.size) cand.push({ rec, visible });
    }
    if (!cand.length) return { ok: true, results: [], truncated: false, full: true, note: 'no account you can see offers its own search — the saved copy is all there is' };
    if (cand.length > 1) return { ok: false, code: 'bad-request', error: `--full asks ONE account's own search per call — add --account <id> (${cand.map((c) => agentId(c.rec.id, 80)).join(', ')})` };
    const { rec, visible } = cand[0];
    // lane vendor-search-memo: the owner's answer to the same words is read first (0 calls, no floor); a fresh one is
    // remembered for this conversation set (its hits were read for those only)
    // lane search-card-open (.233): the answer is also remembered per conversation it found (the owner's dialog opened
    // from this search's row reads it there) and under 'all' when this agent sees every conversation of the account
    const scope = SR.memoScope(visible.keys());
    let total = 0;
    for (const en of store.index.rowsOf(rec.id)) if (en && en.adapterId === rec.id) total++;
    const r = await vendorSearch(rec, query, { by: 'agent', ctx, shows: (cid) => visible.has(String(cid)), scope, covers: visible.size >= total });
    if (!r.ok) return { ok: false, code: r.code === 'search-floor' ? 'refresh-floor' : r.code === 'search-minute' ? 'vendor-budget' : r.code, error: r.error, ...(r.retryAfterSec ? { retryAfterSec: r.retryAfterSec } : {}) };
    const results = [];
    const handedOf = new Set();   // r15483 (3): the conversations a hit of this page belongs to
    // lane channels-search-says-hidden: did the vendor match in a STORED conversation the caller may not read — one it
    // answered, one the merge dropped as already stored (`storedIn`), one the adapter dropped unread by the `shows` hint
    // (`unshown`)? EXISTENCE only; a hit in a conversation never stored here is no conversation any door shares
    const live = store.index.live();
    const hid = !msgAclAdapter(rec) && [...r.hits.map((h) => h.convId), ...(r.storedIn || []).map((x) => x[0]), ...(r.unshown || []).map((x) => x[0])]
      .some((c) => { const cid = String(c); return !visible.has(cid) && !!live[`${rec.id}/${cid}`] && !stillSees(ctx, rec.id, cid); });
    for (const h of r.hits) {
      if (!visible.has(h.convId) || !stillSees(ctx, rec.id, h.convId)) continue;   // reach AFTER the await: never shown (counted above when stored)
      const k = `${ctx.id}\0${rec.id}\0${h.convId}\0${h.vendorId}`;
      agentHitAt.delete(k); agentHitAt.set(k, h.at);
      if (agentHitAt.size > 2000) agentHitAt.delete(agentHitAt.keys().next().value);
      handedOf.add(`${rec.id}/${h.convId}`);
      results.push({ key: agentId(`${rec.id}/${h.convId}`), adapterId: rec.id, adapter: rec.label || rec.id, convId: agentId(h.convId), title: visible.get(h.convId), at: h.at || null, author: null, text: agentText(h.snippet || '', { kind: 'block', max: 400 }), vendorId: agentId(h.vendorId || null), source: 'vendor' });
      if (results.length >= limit) break;
    }
    stampAgentRead(handedOf, ctx);
    const adds = searchRowOf(registry.capsOf(rec.kind)).adds;
    const saidKind = SR.searchSaidKind({ hitsSeen: results.length, hiddenMatch: hid, adds, saved });   // lane search-no-group-log: a KEY, never the caller's query
    // B-f37d C4d (主开发 r9231 (6)): --full asks the account's OWN search and shows the threads it holds; an OLDER thread (in the archive) is
    // never shown by it — said by name when the account has older mail (searched by title only, by the plain search), never silence
    let olderTitleOnly = false;
    try { const cd = engineCtx.coldDoors || null; olderTitleOnly = !!(cd && cd.has(rec)); } catch { olderTitleOnly = false; }
    return { ok: true, results, truncated: results.length >= limit, full: true, adapterId: rec.id, adds, hiddenMatch: hid, saidKind, memoScope: scope, ...(r.memo ? { remembered: { ageSec: Math.floor(r.memo.ageMs / 1000), lifeSec: Math.floor(r.memo.lifeMs / 1000) } } : {}), ...(olderTitleOnly ? { older: { searched: 'title-only' } } : {}) };   // F2: the CLI words its line by the row; `memoScope` = the card row's key (the route keeps it off the answer)
  }
  /** THE AGENT'S `read <conv> --around <msg>` (design 010): reach first (the uniform not-found), the message's instant
   *  from the log (a stored one) or from this agent's own `--full` answer, the agents' share, ONE `around` read (two
   *  requests), reach again after the await — the agent's copy, printed, never stored. */
  async function readAroundFor(ctx, adapterId, convId, msg, { signal = null } = {}) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec || rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    const vid = String(msg || '').slice(0, 512);
    const { record: own, unread } = await store.lookUpRecord(adapterId, convId, vid);   // the chain follow (r6748 (4)): a stored message at any depth
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();   // the reach again, after the lookup's await
    const at = own ? Number(own.at) : agentHitAt.get(`${ctx.id}\0${adapterId}\0${convId}\0${vid}`);
    if (!(Number(at) > 0) && unread) return logUnread(unread, 'nothing was read around it');   // B-54e3: a failed read is not «not there»
    if (!(Number(at) > 0)) return { ok: false, code: 'not-found', error: 'that message is not one you were shown — find it first: vibespace-channels search "words" --full' };
    const e = adapterFor(rec);
    const share = agentShareRefusal(rec, e);
    if (share) return share;
    // verify r1 F2: two vendor requests a call — the --full floor (one per account per agent conversation per 20 s); without
    // it a loop over the newest stored message was a refresh with no floor (the refresh floor's rule)
    if (!e.searchAgentAt) e.searchAgentAt = new Map();
    const aroundKey = `around:${ctx.id}`, aroundLast = e.searchAgentAt.get(aroundKey) || 0;
    if (aroundLast && now() - aroundLast < SR.AGENT_FLOOR_MS) { const s = Math.max(1, Math.ceil((aroundLast + SR.AGENT_FLOOR_MS - now()) / 1000)); return { ok: false, code: 'refresh-floor', error: `the messages around a found one were read on this account a moment ago — try again in ${s} s`, retryAfterSec: s }; }
    e.searchAgentAt.delete(aroundKey); e.searchAgentAt.set(aroundKey, now());
    if (e.searchAgentAt.size > 500) e.searchAgentAt.delete(e.searchAgentAt.keys().next().value);
    const r = await aroundFor(adapterId, convId, { vendorId: vid, at, by: 'agent' });
    if (!r.ok) return r.code === 'not-found' ? ACL.notFound() : { ok: false, code: r.code, error: r.error, ...(r.retryAfterSec ? { retryAfterSec: r.retryAfterSec } : {}) };
    const facts = await pageFacts(rec, convId, r.records, { by: 'agent' });   // B-54e3: waited for before the reach is asked again
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();
    if (askerLeft(signal)) return askerLeft(signal);
    const dv = draftsOf(facts.records);   // lane gmail-draft-not-a-message: the vendor's drafts too — after the messages, the binned ones counted
    if (dv.messages.length || dv.drafts.length) stampAgentRead([en.key], ctx);   // r15483 (3): the messages around one handed = a part of the conversation read
    return { ok: true, conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId), polledAt: laneOf(en).lastPollAt || null }, ...(dv.trashed ? { draftsTrashed: dv.trashed } : {}), records: withView(rec, [...dv.messages, ...dv.drafts], { convId, agent: true, ...facts }).map((x) => { const s = r.gaps.find((g) => g.before === String(x.vendorId)); return s ? { ...x, gapBefore: Stretch.agentLine(s) } : x; }), ...unplaced(facts), note: '(the messages around it on the vendor — not saved here)' };
  }

  // ── policy + reach (§8) ───────────────────────────────────────────────────
  async function setPolicy(adapterId, convId, mode, by = 'user') {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    if (mode !== null && !P.POLICY_MODES.includes(mode)) return { ok: false, code: 'bad-policy', error: `mode must be ${P.POLICY_MODES.join('|')} (or null to use the adapter's default)` };
    const prec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    if (mode !== null && prec && !P.policyModesOf(registry.capsOf(prec.kind)).includes(mode)) return { ok: false, code: 'bad-policy', why: 'mode-not-offered', error: `${vendorNameOf(prec)} does not allow the "${mode}" policy — every message on it waits for your approval` };
    // Slack «send directly» (主开发 r11359 (a)): a conversation KNOWN shared with another organization offers no direct — refused by
    // name with its clause; one whose audience is not known yet keeps the choice (it reads review until the audience is known)
    // r11934 F3: a GROUP direct message (its members not read one by one) is refused the same way — it would never send directly
    if (mode === 'direct' && prec) {
      const { en: en0 } = convFor(adapterId, convId); const pf0 = policyFor(prec, en0 || null);
      const h0 = P.audienceHold({ ...pf0, mode: 'direct', source: 'conversation' });
      if (h0 === 'shared') return { ok: false, code: 'bad-policy', why: 'audience-shared', error: 'this conversation includes people outside your workspace: every message waits for your approval — "send directly" is not offered here' };
      if (h0 === 'group') return { ok: false, code: 'bad-policy', why: 'audience-group', error: 'this is a group direct message: its members are not read one by one, so every message an agent drafts here waits for your approval — "send directly" is not offered here' };
    }
    const t = now();
    await store.index.update(() => { const e2 = store.index.entry(adapterId, convId, { create: false }); if (e2) e2.policy = mode === null ? null : { mode, by, at: t }; }, { durable: true });
    const told = store.audit({ kind: 'policy', op: 'set', scope: { kind: 'conversation', id: `${adapterId}/${convId}` }, mode, at: t, by });
    notify([convId]);
    const { en, rec } = convFor(adapterId, convId);
    const out = { ok: true, policy: policyFor(rec, en) };
    await told;   // B-574d (主开发 r15481 (7), r15483): asked where the act stood, its place in the file; waited for before the act is said — it never fails the act
    return out;
  }
  /** A USER-written grant (origin `user`), or `level:null` to remove the
   *  user's own row; the assignment's and a request's rows are other rows. */
  async function setReach(adapterId, convId, { principal, level }, by = 'user') {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const key = `${adapterId}/${convId}`;
    const t = now();
    const scope = { kind: 'conversation', id: key };
    const reach0 = wakeRowsNow(adapterId);   // r6: what this reach write revives is said
    // lane grants-unify: the owner's rows of a conversation are ONE row of the grants store (`conversation:<key>#user`),
    // written through its ONE writer — a refused write (an unreadable store) is said, nothing changed
    if (level === null || level === undefined) {
      const v = ACL.validateGrant({ principal, scope, level: 'hidden', origin: 'user' });
      if (!v.ok) return { ok: false, code: 'bad-grant', error: v.error };
      const w = CG.setLevel(CG.RES.user(key), v.grant.principal, null, { by });
      if (!w.ok) return { ok: false, code: w.code, error: w.error };
      const told = store.audit({ kind: 'acl', op: 'revoke', principal: v.grant.principal, scope, origin: 'user', at: t, by });
      notify([convId]);
      const out = { ok: true, reach: reachView(store.index.peek(key)) };
      await told;
      return out;
    }
    const v = ACL.validateGrant({ principal, scope, level, origin: 'user', at: t, by });
    if (!v.ok) return { ok: false, code: 'bad-grant', error: v.error };
    const w = await CG.landing(() => CG.setLevel(CG.RES.user(key), v.grant.principal, v.grant.level === 'hidden' ? null : v.grant.level, { at: t, by }));   // (B-574d: its line says «grant» of one that is on disk; a revoke stands at once, and its reply waits: answerAfterLanding)
    if (!w.ok) return { ok: false, code: w.code, error: w.error, ...(w.half ? { grantHalf: w.half } : {}) };
    const told = store.audit({ kind: 'acl', op: 'grant', principal: v.grant.principal, scope, level, origin: 'user', at: t, by });
    notify([convId]);
    const wakes = wakeReachDiff(adapterId, reach0);
    const out = { ok: true, reach: reachView(store.index.peek(key)), ...(wakes ? { wakes } : {}) };
    await told;
    return out;
  }
  /** row B-5418: where in its team the one who asks for access stands → { team, title, lead, place: the word a press says back } | null: in none, or not open. Asked of the request itself: a person may have hidden its item in For
   *  you, and the request stands all the same in the chat's access window and on the card's own page */
  const teamOfAsk = (r) => { const p = r.status === 'open' && r.principal && r.principal.kind === 'agent' && userTodos && typeof userTodos.teamAt === 'function' ? userTodos.teamAt(r.principal.id) : null; return p ? { ...p, place: TA.wordOf(p) } : null; };
  const withTeam = (r) => { const team = teamOfAsk(r); return team ? { ...r, team } : { ...r }; };
  function reachView(en) {
    if (!en) return null;
    const target = { key: en.key, adapterId: en.adapterId };
    // every row from all three homes, WITH its origin (and a derived row's pattern)
    return { entries: grantsOfConversation(en, target).map((g) => ({ ...g, id: ACL.grantId(g) })), requests: (en.reachRequests || []).map(withTeam) };
  }
  /** An agent's REQUEST for access to a `requestable` conversation (§8): one
   *  "For you" item with the stated reason; approving writes EXACTLY ONE
   *  `visible` grant for that (principal, scope). Hidden = uniform not-found. */
  async function request(ctx, adapterId, convId, why) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec || !ctx || ctx.kind !== 'agent') return ACL.notFound();
    const reach = reachFor(ctx, rec, en);
    // already allowed — no card (lane everyone-principal: an All-agents grant answers every agent's request here)
    if (ACL.canSee(reach.level)) return { ok: true, already: true, level: reach.level, via: reach.via || null };
    // lane channel-agent-watch W2: a conversation the account's directory lists to agents is requestable by its title
    if (!ACL.canRequest(reach.level) && !directoryLists(rec, en)) return ACL.notFound();
    const t = now();
    const reason = String(why || '').trim().slice(0, 500);
    if (!reason) return { ok: false, code: 'bad-request', error: 'a reason is required — the user reads it' };
    const open = (en.reachRequests || []).find((r) => r.status === 'open' && r.principal && r.principal.kind === 'agent' && r.principal.id === ctx.id);
    // lane wake-approve-card r3: the agent asks again while its request is open — a pointer the owner HID comes back to the tray
    if (open) return { ok: true, request: { ...open }, already: true, ...(resurface(open) ? { resurfaced: true } : {}) };
    const req = { id: `rq-${t.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, principal: { kind: 'agent', id: ctx.id, name: ctx.name || null }, scope: { kind: 'conversation', id: en.key }, why: reason, at: t, status: 'open', todoId: null, decidedAt: null };
    if (userTodos && typeof userTodos.add === 'function') {
      try {
        const title = String(humanNameOf(rec, en) || en.id).slice(0, 120);   // B-c127: the ladder
        const item = userTodos.add(INBOX_KEY, {
          origin: 'channels', // B-328d
          text: `${ctx.name || ctx.id} requests access to ${title}`,
          action: { type: 'channel-access-request', id: req.id, adapterId: en.adapterId, convId: en.id, key: en.key },   // r8831: answered ON the item (the request's id rides it); B-c127: its line opens the conversation
          about: ctx.sessionKey || null,   // lane chat-needs-you-card: the ASKING conversation — its chat draws the card
          detail: `Agent session ${ctx.name || ''} (${ctx.id}) asks to see ${rec.label || rec.id} · ${title}.\nReason: ${reason}\n\n${ACL.keptHere(ctx, en.key, en.adapterId) ? `${GM.KEPT_LINE}\n\n` : ''}${ACCESS_PRESSES_EN(ctx.name || ctx.id)}`,
          urgency: 'normal', by: 'agent', sessionName: 'Channels',
          i18n: {
            text: { key: i18nKey('{agent} requests access to {title}'), params: { agent: ctx.name || ctx.id, title } },
            detail: [
              { key: i18nKey('Agent session {name} ({id}) asks to see {adapter} · {title}.'), params: { name: ctx.name || '', id: ctx.id, adapter: rec.label || rec.id, title } },
              { key: i18nKey('Reason: {reason}'), params: { reason: String(reason) } },
              ACCESS_PRESSES(ctx.name || ctx.id),
            ],
            source: INBOX_SOURCE,
          },
        });
        if (item && item.id) req.todoId = item.id;
      } catch (e) { log.warn(`[channels] ${en.key}: could not file the reach request: ${(e && e.message) || e}`); }
    }
    await store.index.update(() => { const e2 = store.index.entry(adapterId, convId, { create: false }); if (!e2) return; healP2(e2); e2.reachRequests.push(req); if (e2.reachRequests.length > 50) e2.reachRequests.splice(0, e2.reachRequests.length - 50); }, { durable: true });
    store.auditLater({ kind: 'acl', op: 'request', principal: req.principal, scope: req.scope, why: reason, at: t, by: 'agent' });
    notify([convId]);
    return { ok: true, request: { ...req }, ...(req.todoId ? { filed: CN.filedLine('channel-access-request', req.id, OF.tray()) } : {}) };
  }
  /** A POINTER HIDES, NEVER DECIDES (lane wake-approve-card r3): an access request's item is a pointer to the Reach dialog —
   *  the owner's ✕ Hide (src/user-todos.js: 'dismissed', resolvedBy 'hidden') leaves the request open and decidable there,
   *  and the pointer COMES BACK while it is: at the next boot reconcile (reconcileAsks) or when the agent asks again —
   *  reopened as it was (its id, its words), never filed twice. → true when it came back. */
  function resurface(req) {
    if (!req || req.status !== 'open' || !req.todoId || !userTodos || typeof userTodos.get !== 'function') return false;
    try {
      const it = userTodos.get(req.todoId);
      if (!it || it.sessionKey !== INBOX_KEY || !CN.isHidden(it)) return false;
      userTodos.setStatus(req.todoId, 'open', 'system');
      return true;
    } catch { return false; }
  }
  /** `person` (lane wake-approve-card r2): the decide route asked THE person verdict first — the request records
   *  `decidedBy: 'person'` + the time, and its item carries the same mark (`resolvedFact`), the only record that may
   *  say «approved by you · 09:41»; any other caller's decision keeps its plain words. */
  /** B-3dc8 U2 (r6400 item 18 — the one read the one-card page asks): ONE reach (`rq-`) or wake (`wr-`) request as the owner sees
   *  it, by its id OR by the For-you item it filed (`todoId`: a reach request's item names no request id). Own entries only. A reach
   *  request answers ITS record's facts (fixed per id: only the status moves) and the conversation it binds (the title is a label, the
   *  key is the bound id); a wake request also answers its item's own word keys (the item is one per request — the app's card draws
   *  exactly those lines). `{kind:'many'}` = an item two open reach requests share (the item merges by conversation); `{kind:'held'}` =
   *  a held digest (its Deliver starts a billed turn: not this page's); null = none. */
  function requestView(id) {
    const key = String(id == null ? '' : id);
    if (!key) return null;
    const principal = (p) => (p ? { kind: p.kind || null, id: p.id || null, name: p.name || null } : null);
    const whereOf = (adapterId, convId) => {
      const { en, rec } = convId ? convFor(adapterId, convId) : { en: null, rec: adapterRecords().adapters.find((r) => r.id === adapterId) || null };
      return { adapterId, adapterLabel: (rec && (rec.label || rec.id)) || adapterId, convId: convId || null, key: convId ? `${adapterId}/${convId}` : null, title: convId ? String((rec && en && humanNameOf(rec, en)) || convId) : null };
    };
    const live = store.index.live(), reach = [];
    for (const k in live) { const x = live[k]; for (const r of (x && Array.isArray(x.reachRequests) ? x.reachRequests : [])) if (r && (r.id === key || r.todoId === key)) reach.push({ r, x }); }
    const direct = reach.find(({ r }) => r.id === key);
    const viaItem = reach.filter(({ r }) => r.todoId === key);
    if (!direct && viaItem.filter(({ r }) => r.status === 'open').length > 1) return { kind: 'many', todoId: key };
    const hit = direct || viaItem.find(({ r }) => r.status === 'open') || viaItem[viaItem.length - 1];
    if (hit) {
      const { r, x } = hit;
      const team = teamOfAsk(r);
      return { kind: 'reach', ...(team ? { team } : {}), id: r.id, status: r.status, principal: principal(r.principal), why: r.why || '', at: r.at || null, decidedAt: r.decidedAt || null, decidedBy: r.decidedBy || null, todoId: r.todoId || null, where: whereOf(x.adapterId, x.id) };
    }
    const w = (store.index.table('watchRequests') || []).find((q) => q && (q.id === key || q.todoId === key));
    if (!w) return null;
    if (w.kind === 'held') return { kind: 'held', id: w.id };
    const convId = w.scope && w.scope.kind === 'conversation' && typeof w.scope.id === 'string' ? w.scope.id.slice(String(w.adapterId).length + 1) : null;
    const it = w.todoId && userTodos && typeof userTodos.get === 'function' ? userTodos.get(w.todoId) : null;   // a held tray answers by its own name through the route
    const lines = it && it.i18n && it.i18n.text ? { text: it.i18n.text, detail: Array.isArray(it.i18n.detail) ? it.i18n.detail : [] } : null;
    return { kind: 'watch', id: w.id, status: w.status, principal: principal(w.principal), why: w.why || '', at: w.at || null, expiresAt: askEndOf(w), decidedAt: w.decidedAt || null, decidedBy: w.decidedBy || null, todoId: w.todoId || null, where: whereOf(w.adapterId, convId), watch: w.watch ? { ...w.watch } : null, lines };
  }
  const approving = new Set();   // B-574d: the requests whose approval is on its way to the disk
  async function decideRequest(requestId, approve, by = 'user', { person = false, pressed = null, to = null } = {}) {   // `to` (row B-5418): (the conversation that asked) => whom the right goes to (src/server/team-facts.js answerTo)
    // B-f32b: the scan reads the live rows; only the row holding the request is copied
    const live = store.index.live();
    let hit = null;
    for (const k in live) { const x = live[k]; if (x && (x.reachRequests || []).some((r) => r.id === requestId)) { hit = k; break; } }
    const en = hit ? store.index.peek(hit) : null;
    if (!en && (store.index.table('watchRequests') || []).some((r) => r && r.id === requestId)) return decideWatchRequest(requestId, approve, by, { person, pressed });
    if (!en) { settleItems(openItemsOf(requestId), 'gone'); return { ok: false, code: 'not-found', error: 'No such request' }; }   // r8831 (3): its item leaves, said «the request is gone»
    const req = en.reachRequests.find((r) => r.id === requestId);
    if (req.status !== 'open') { settleItems([req.todoId], req.status === 'approved' ? 'allowed' : 'denied'); return { ok: false, code: 'bad-state', error: `request already ${req.status}` }; }   // r8831 (3): decided elsewhere — its item takes that decision and leaves
    const t = now();
    let grant = null, applied = false, given = false;
    const whom = approve ? (to || ((key, name) => TA.given({ key, name, now: null })))(req.principal.id, req.principal.name) : null; if (whom && !whom.ok) return whom;   // …asked before anything is written: who leads its team moved since the card was drawn
    // lane grants-unify: the approval is ONE `visible` entry in the conversation's `#request` row of the grants store, written by its ONE
    // writer. B-574d: it is on disk BEFORE the request says «approved» (refused, or not on disk ⇒ the request stays open, to be answered
    // again); a second answer to the same request that comes meanwhile is told so (`approving`)
    if (approving.has(requestId)) return { ok: false, code: 'bad-state', error: 'request is being decided (in another window, a moment ago)' };
    approving.add(requestId);
    try {
    if (approve) {
      const v = ACL.validateGrant({ principal: req.principal, scope: req.scope, level: 'visible', origin: 'request', at: t, by });
      const w = v.ok ? await CG.landing(() => TRAIL.saying({ ask: req.todoId, how: 'card' }, () => CG.setLevel(CG.RES.request(en.key), v.grant.principal, 'visible', { at: t, by, whom: whom.to }))) : { ok: false, code: 'bad-grant', error: v.error };
      if (!w.ok) return { ok: false, code: w.code, error: w.error, ...(w.half ? { grantHalf: w.half } : {}) };
      grant = v.grant; given = w.changed === true;
    }
    await store.index.update(() => {
      const e2 = store.index.entry(en.adapterId, en.id, { create: false });
      if (!e2) return;
      healP2(e2);
      const r2 = e2.reachRequests.find((r) => r.id === requestId);
      // verify-r6 Q1: the status is asked AGAIN inside the write — two decisions in flight (Approve here, Deny in another
      // window) both passed the check above the await, and the later one overwrote the earlier: a card read "denied"
      // while the grant stood (a guard asked before an await is re-asked after it)
      if (!r2 || r2.status !== 'open') return;
      applied = true;
      r2.status = approve ? 'approved' : 'denied'; r2.decidedAt = t; r2.decidedBy = person ? 'person' : by;
    }, { durable: true });
    } finally { approving.delete(requestId); }
    if (!applied) {   // it went meanwhile (its conversation did, or newer requests put it off its list; a second answer is told so above): what this answer gave goes back, and its item leaves, said gone (主开发 r17882)
      if (given) WHO.as(WHO.hub('rolled-back'), () => CG.setLevel(CG.RES.request(en.key), grant.principal, null, { by, whom: whom.to }));
      settleItems([req.todoId], 'gone');
      return { ok: false, code: 'not-found', error: 'No such request' };
    }
    const told = store.audit({ kind: 'acl', op: approve ? 'grant' : 'deny', principal: req.principal, ...(whom && whom.to.kind === 'post' ? { place: GM.principalKey(whom.to) } : {}), scope: req.scope, level: approve ? 'visible' : null, origin: 'request', requestId, at: t, by });   // (row B-5418: `place`: who has it by that is whoever leads this team, and the principal is the one that asked)
    if (req.todoId && userTodos && typeof userTodos.get === 'function') {
      // r3: a pointer the owner HID takes the decision too (the record then says what was decided, never «hidden»)
      try { const it = userTodos.get(req.todoId); if (it && (it.status === 'open' || CN.isHidden(it)) && it.sessionKey === INBOX_KEY) userTodos.resolveAnswered([req.todoId], approve ? 'allowed' : 'denied', person ? { decidedBy: 'person', decidedAt: t } : null); } catch {}   // lane chat-needs-you-card: the card's record says which; r2: and whose (the person verdict's mark)
    }
    notify([en.id]);
    await told;
    return { ok: true, request: { ...req, status: approve ? 'approved' : 'denied' }, grant };
  }

  // ── lane channel-agent-watch (the owner, 2026-10-01): an agent's OWN watch + the directory ──────────────────
  /** W2: does this account's directory list THIS conversation to agents (its title, kind, age, member count — never a
   *  message, never a name)? PURE `ACL.directoryOf(rec)`: groups ON, single chats OFF unless the owner flipped them. */
  function directoryLists(rec, en) {
    if (!rec || !en || rec.enabled === false) return false;
    let mod = null; try { mod = registry.get(rec.kind); } catch {}
    if (mod && mod.reach === 'msg-acl') return false;   // the built-in Agents adapter answers reach with msg-acl (§12.3)
    return ACL.directoryListable(ACL.directoryOf(rec), en.kind, dirClassOf(rec));   // 主开发 r8849: a mail thread is of the single-chat class
  }
  /** The account's directory switches — the Edit dialog's `PUT {agentDirectory:{groups, singles}}`. */
  async function setAgentDirectory(adapterId, value) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: 'no such account' };
    const v = ACL.validateDirectory(value);
    if (!v.ok) return { ok: false, code: 'bad-request', error: v.error };
    await store.adapters.update(() => { rec.agentDirectory = v.directory; });
    const told = store.audit({ kind: 'acl', op: 'directory', adapterId, directory: v.directory, at: now(), by: 'user' });
    notify([]);
    await told;
    return { ok: true, agentDirectory: v.directory };
  }
  /** row B-88b4: while the grants cannot be read, nothing is known to stand: a list judged against that nothing would hear «no access», or «changed since», and an agent at its own watch that it
   *  is to ask for access it has. So a Save, a watch and an unwatch ask it first. (The index unread is refused before this, at the door) */
  const grantsUnread = () => ({ ok: false, code: 'grants-unread', error: 'who may use this and who is notified cannot be read now; nothing was written' });
  /** W1: what `watch <conv|account>` names, judged for THIS agent — reach FIRST (a hidden conversation is the uniform
   *  not-found; one it may only REQUEST is refused by name, pointing at `request`: a watch never grants reading). */
  function watchTargetOf(ctx, ref) {
    const r0 = String(ref || '').trim();
    if (!r0) return { ok: false, code: 'bad-request', error: 'name a conversation (<adapter>/<conversation id>, as `list` prints it) or an account (<adapter>)' };
    const i = r0.indexOf('/');
    if (i > 0) {
      const { en, rec } = convFor(r0.slice(0, i), r0.slice(i + 1));
      if (!en || !rec || rec.enabled === false) return ACL.notFound();
      const reach = reachFor(ctx, rec, en);
      if (!ACL.canSee(reach.level)) {
        if (ACL.canRequest(reach.level) || directoryLists(rec, en)) return { ok: false, code: 'no-access', error: `you cannot read ${r0} yet, so you cannot watch it — \`vibespace-channels request ${r0} "why"\` asks the user for access first (a watch never grants reading)` };
        return ACL.notFound();
      }
      return { ok: true, adapterId: rec.id, rec, en, key: en.key, title: humanNameOf(rec, en) || en.id, grain: { kind: 'conversation', convId: en.id }, grainNow: () => convGrainOf(store.index.peek(en.key)), raw: () => { const e2 = store.index.peek(en.key) || {}; const h = overlay({ watchers: e2.watchers }, 'conversation', en.key); return { access: h.access, watchers: h.watchers }; } };
    }
    const rec = adapterRecords().adapters.find((x) => x.id === r0);
    let mod = null; try { mod = rec ? registry.get(rec.kind) : null; } catch {}
    if (!rec || rec.enabled === false || (mod && mod.reach === 'msg-acl')) return ACL.notFound();
    const acctReach = ACL.effective(ctx, { key: '\u0000', adapterId: rec.id }, judgedAccountGrants(rec.id));
    const named = (effectiveForAccount(rec.id) || { access: [] }).access.some((x) => F.rowNames(x.row, ctx, { adapterId: rec.id }));
    if (!ACL.canSee(acctReach.level) && !named) {
      // the account is named in nothing this agent sees ⇒ the uniform not-found; else it is told what it lacks
      const reachOf = reachWalkOf(ctx);
      const seesSome = store.index.rowsOf(rec.id).some((en) => en && en.adapterId === rec.id && ACL.canSee(reachOf(rec, en).level));   // B-f32b: never a copy of the index; B-dfa4 cut 1: this account's rows only (rowsOf), never the whole map
      return seesSome ? { ok: false, code: 'no-access', error: `you do not have access to the whole account ${rec.id} — watch one conversation you can read (<adapter>/<conversation id>), or ask the user for the account` } : ACL.notFound();
    }
    return { ok: true, adapterId: rec.id, rec, en: null, key: null, title: rec.label || rec.id, grain: { kind: 'account' }, grainNow: () => grainReadAt(rec.id, { kind: 'account' }) || { access: [], watchers: [] }, raw: () => { const g = accountGrainOf(rec.id) || {}; return { access: g.access || [], watchers: g.watchers || [] }; } };
  }
  /**
   * W1 — `vibespace-channels watch <conv|account> [--mode next-turn|wake|digest] [rule flags | --spec json]` (lane
   * agent-watch-parity: the Notify dialog's whole grammar, src/channel-watch-spec.js): the agent's OWN notification on
   * a grain it can read. `next-turn` (free) is written at once — ONE row per (agent, grain) with `origin:'agent'`, never
   * over a row the user set for it (widen-only: the user's row stays, said); `wake` (a billed turn) is NOT the agent's
   * to grant — it files ONE request the user approves with one click (For you; the same decide route as an access
   * request), naming exactly what Approve writes (grain, mode, keywords, the daily cap it asks for).
   */
  async function agentWatch(ctx, ref, body = {}) {
    if (!ctx || ctx.kind !== 'agent' || !ctx.id) return ACL.notFound();
    if (CG.unread()) return grantsUnread();
    // lane agent-watch-parity: THE ONE GRAMMAR (src/channel-watch-spec.js) — the CLI's raw flags (`args`), a whole row
    // (`spec`) or the pre-parity body (delivery + keywords), judged by the Notify dialog's own validators; a refusal is
    // the validator's code + words (`badSpec` = the route's 400)
    const sp = WS.watchSpecOfBody(body);
    if (!sp.ok) return { ...sp, badSpec: true };
    const S = sp.spec;
    const d = S.delivery;
    const tg = watchTargetOf(ctx, ref);
    if (!tg.ok) return tg;
    const fl = { filter: S.filter || null, keywords: S.filter ? S.filter.rules.filter((x) => x.kind === 'keyword').map((x) => x.value) : [] };
    const principal = { kind: 'agent', id: ctx.id, name: ctx.name || null };
    const pk = pkOf(principal);
    const cur = tg.grainNow();
    const mine = cur.watchers.find((w) => pkOf(w.principal) === pk);
    if (mine && F.watchOriginOf(mine) === 'user') {
      return { ok: true, already: true, setBy: 'user', delivery: F.deliveryModeOf(mine), notify: mine.notify, target: tg.key || tg.adapterId,
        note: `the user already notifies you here (${F.deliveryModeOf(mine) === 'next-turn' ? 'on your next turn' : mine.notify === 'digest' ? 'a digest' : 'a wake'}) — that row is theirs; nothing was changed${goneFrom({ kind: tg.grain.kind, holder: tg.en, rec: { id: tg.adapterId } }, grainReadAt(tg.adapterId, tg.grain))(mine) ? `; it is ${goneWords(mine)}` : ''}` };   // row B-ea06
    }
    // verify r1 F1: the USER removed this agent's own row here (Notify…'s whole-list save) — the removal STICKS: a direct
    // re-registration is refused by name; a `wake` ask may still be filed (the user decides; their Approve lifts the mark)
    const scopeW = tg.key ? { kind: 'conversation', id: tg.key } : { kind: 'adapter', id: tg.adapterId };
    const blk = ownWatchBlockOf(scopeW, CG.grainResource(tg.key ? 'conversation' : 'account', tg.key || tg.adapterId), pk);   // r937 (a): the index's mark, else the record's
    if (blk && d !== 'wake') return { ok: false, code: 'removed-by-user', error: `the user removed your notification on ${tg.key ? agentId(tg.key) : tg.adapterId} (${OF.when(blk.at)}) — it is theirs to restore: ask them (vibespace-ask), or file a wake ask (--mode wake) they approve; re-registering it yourself is refused` };
    // verify r1 F2: a bound on the rows one agent may hold of its OWN across every grain, said with the count
    if (!(mine && F.watchOriginOf(mine) === 'agent') && agentWatchCount(pk) >= F.MAX_AGENT_WATCHES) return { ok: false, code: 'watch-limit', error: `you already hold ${F.MAX_AGENT_WATCHES} notifications of your own (the limit) — \`vibespace-channels unwatch <conv>\` frees one; the user can set more for you in Notify…` };
    const row = { principal, origin: 'agent', delivery: d, notify: S.notify, mode: S.mode, ...(fl.filter ? { filter: fl.filter } : {}), ...(S.notify === 'digest' ? { digestMinutes: S.digestMinutes } : {}), dailyWakeCap: Math.max(1, S.dailyWakeCap) };
    // lane judged-watch-state (B-f42e): THE AGENT IS TOLD AT THE DOOR — a judged rule (`--kind decision`, `--reply-to-sent
    // --infer`) is saved either way; the answer's last line names its road («live» or «will NOT run: why — starts when …»)
    const road = judgedRoadFor(fl.filter, { cid: ctx.id });
    // B-5740: a near-everything keyword is said, and the rule's words ride every answer that FILED it (a wake request too)
    const withRoad = (r0) => { const filed = r0 && r0.ok !== false && !r0.already; const r = filed ? { ...r0, ...(Array.isArray(sp.warnings) && sp.warnings.length ? { warnings: sp.warnings } : {}), ...(r0.what ? {} : { what: WS.watchWhatWords(row) }) } : r0; return road && r && r.ok !== false ? { ...r, judged: road.line, road: road.state } : r; };
    if (d === 'wake') return withRoad(await fileWatchRequest(ctx, tg, row, S.why));
    // its own row alone, in the place of the one it has (row B-88b4: it sent the whole list, and was refused for another agent's row, by that one's name)
    const r = await setGrain(tg.adapterId, tg.grain, { one: row }, { by: `agent:${ctx.id}` });
    if (!r || !r.ok) return r;
    await store.audit({ kind: 'acl', op: 'agent-watch', principal, scope: tg.key ? { kind: 'conversation', id: tg.key } : { kind: 'adapter', id: tg.adapterId }, delivery: d, keywords: fl.keywords, rules: fl.filter ? fl.filter.rules.map((x) => x.kind) : [], at: now(), by: 'agent' });
    return withRoad({ ok: true, set: true, delivery: d, target: tg.key ? agentId(tg.key) : tg.adapterId, title: tg.key ? agentTitle(tg.en, tg.en.id) : tg.title, keywords: fl.keywords, what: WS.watchWhatWords(row), how: WS.watchHowWords(row), replaced: !!mine });
  }
  /** lane agent-watch-parity: READ BACK — what notifies THIS agent. At one grain (`ref`, judged like `watch`: reach
   *  first) every row naming it — its own, and the user's for it, its group or all agents (theirs: read-only) — its open
   *  wake ask and the user's removal mark; with no `ref`, every grain where a row names it (a conversation only when it
   *  may read it), one entry each. Never another agent's row. */
  function agentWatchesFor(ctx, ref = null) {
    if (!ctx || ctx.kind !== 'agent' || !ctx.id) return ACL.notFound();
    const pk = pkOf({ kind: 'agent', id: ctx.id });
    const view = (w) => { const f = w.mode === 'filtered' ? (w.filter || (w.filterId ? filterFor(w.filterId) : null)) : null;
      const jr = judgedRoadFor(f, { cid: ctx.id });   // lane judged-watch-state: each judged row says its road
      return { ...(jr ? { judged: jr.line } : {}), setBy: F.watchOriginOf(w), as: w.principal.kind, ...(w.principal.kind === 'group' ? { group: w.principal.name || w.principal.id } : {}), ...(w.via ? { via: w.via } : {}),
        delivery: F.deliveryModeOf(w), notify: w.notify, mode: w.mode, filter: f ? { match: f.match, rules: f.rules } : null, digestMinutes: w.digestMinutes, dailyWakeCap: w.dailyWakeCap,
        how: WS.watchHowWords(w), what: WS.watchWhatWords(w, f), expiresAt: w.expiresAt || null }; };
    // r6 (主开发: the list read account and rule rows raw — an inert rule row listed as live, the inert room row gone): every
    // grain read by THE one reader (`g` = readGrainHolder / grainReadAt); its STORED rows listed, an inert one marked
    const INERT = { conversation: 'inert — no access to this conversation here or above it (its account, a rule) — it fires again only if a person grants it', account: 'inert — no access on the account — it fires again only if a person grants it', pattern: 'inert — no access on the rule or the account — it fires again only if a person grants it' };
    // row B-88d0: a row in effect is told as a wake asks it (`via` only where the group decides), and one no wake reaches is no live one
    const rowsOf = (g, site) => {
      if (!g) return [];
      const stands = standsAt(site, g), gone = goneFrom(site, g, membersNow, stands);
      return g.stored.filter((w) => w && w.principal && F.rowNames(w, ctx)).map((w) => {
        const on = g.watchers.includes(w), dead = !on ? INERT[site.kind] : gone(w) ? goneWords(w) : null;
        return { ...view(on && w.via ? { ...w, via: stands(w, F.watchVia) } : w), ...(dead ? { inert: dead } : {}) };
      });
    };
    const askView = (r) => ({ id: r.id, target: r.scope.kind === 'conversation' ? agentId(r.scope.id) : r.scope.id, how: WS.watchHowWords(r.watch), what: WS.watchWhatWords(r.watch), at: r.at, expiresAt: askEndOf(r) });   // r3: its end
    if (ref) {
      const tg = watchTargetOf(ctx, ref);
      if (!tg.ok) return tg;
      const scope = tg.key ? { kind: 'conversation', id: tg.key } : { kind: 'adapter', id: tg.adapterId };
      const ask = openWatchRequestsOf(pk).find((r) => r.scope && r.scope.kind === scope.kind && r.scope.id === scope.id);
      const blk = ownWatchBlockOf(scope, CG.grainResource(tg.key ? 'conversation' : 'account', tg.key || tg.adapterId), pk);   // r937 (a)
      return { ok: true, target: tg.key ? agentId(tg.key) : tg.adapterId, title: tg.key ? agentTitle(tg.en, tg.en.id) : tg.title, grain: tg.grain.kind, rows: rowsOf(grainReadAt(tg.adapterId, tg.grain), { kind: tg.grain.kind, holder: tg.en, rec: { id: tg.adapterId } }), request: ask ? askView(ask) : null, removedByUser: blk ? { at: blk.at } : null };
    }
    const out = [];
    const recs = new Map(adapterRecords().adapters.map((r) => [r.id, r]));
    for (const en of Object.values(store.index.live())) {   // B-f32b: read-only
      if (!en || !Array.isArray(en.watchers) || !en.watchers.some((w) => w && w.principal && F.rowNames(w, ctx))) continue;
      const rec = recs.get(en.adapterId);
      if (!rec || rec.enabled === false) continue;
      // r8 (the acceptance: r6 listed every conversation storing a row that names the agent — an inert «All agents» / group /
      // except row on a conversation it NEVER could read, with its id and filter words: an oracle): a conversation is listed
      // only when the agent may read it (the base's gate — the hidden-means-absent rule); its inert rows are marked there
      if (!ACL.canSee(reachFor(ctx, rec, en).level)) continue;
      for (const r of rowsOf(readGrainHolder(en.adapterId, 'conversation', en), { kind: 'conversation', holder: en })) out.push({ target: agentId(en.key), title: agentTitle(en, en.id), grain: 'conversation', ...r });
    }
    for (const adapterId of Object.keys(store.index.table('accountAssignments') || {})) {
      const rec = recs.get(adapterId);
      if (!rec || rec.enabled === false) continue;
      for (const r of rowsOf(grainReadAt(adapterId, { kind: 'account' }), { kind: 'account', rec }).filter((x) => !x.inert)) out.push({ target: adapterId, title: rec.label || adapterId, grain: 'account', ...r });   // lane grants-unify: the watchers the watch row lists — r6: the one reader; r8: an inert row here = no access on the account — not one it may read, not listed
    }
    for (const id of Object.keys(store.index.table('patternAssignments') || {})) {
      const g = patternById(id);
      const rec = g && recs.get(g.adapterId);
      if (!rec || rec.enabled === false) continue;
      for (const r of rowsOf(grainReadAt(g.adapterId, { kind: 'pattern', id }), { kind: 'pattern', rec }).filter((x) => !x.inert)) out.push({ target: null, adapterId: g.adapterId, title: `${rec.label || g.adapterId}: conversations matching ${F.patternSummary(g.pattern)}`, grain: 'pattern', ...r });   // r8: an inert rule row = no access on the rule or the account — not listed
    }
    return { ok: true, watches: out.slice(0, 200), more: Math.max(0, out.length - 200), requests: openWatchRequestsOf(pk).map(askView) };
  }
  /** W1: `unwatch` removes ONLY the agent's own row (`origin:'agent'`) at that grain — the user's rows are theirs. */
  async function agentUnwatch(ctx, ref) {
    if (!ctx || ctx.kind !== 'agent' || !ctx.id) return ACL.notFound();
    if (CG.unread()) return grantsUnread();
    const tg = watchTargetOf(ctx, ref);
    if (!tg.ok && tg.code !== 'no-access') return tg;
    const r0 = String(ref || '').trim();
    const i = r0.indexOf('/');
    const en0 = tg.ok ? tg.en : (i > 0 ? convFor(r0.slice(0, i), r0.slice(i + 1)).en : null);
    const raw = tg.ok ? tg.raw() : (() => { if (!en0) return { access: [], watchers: [] }; const h = overlay({ watchers: en0.watchers }, 'conversation', en0.key); return { access: h.access, watchers: h.watchers }; })();
    const pk = pkOf({ kind: 'agent', id: ctx.id });
    const own = raw.watchers.find((w) => w && pkOf(w.principal) === pk && F.watchOriginOf(w) === 'agent');
    if (!own) return { ok: false, code: 'not-watching', error: 'nothing of yours to remove here — `vibespace-channels status` lists what notifies you (a notification the user set is theirs to remove)' };
    const adapterId = tg.ok ? tg.adapterId : r0.slice(0, i);
    const grain = tg.ok ? tg.grain : { kind: 'conversation', convId: r0.slice(i + 1) };
    // r6: the removal NAMES the stored row (`drop` — its key), inert or not: the rows in effect alone never named an inert row,
    // which the writer then kept (removed:true, the row still stored, its slot held, the wake live again at a re-grant). Row B-88b4: and nothing else (the rest of the list was judged anew, and could refuse it)
    const r = await setGrain(adapterId, grain, { drop: [pk] }, { by: `agent:${ctx.id}` });
    if (!r || !r.ok) return r;
    await store.audit({ kind: 'acl', op: 'agent-unwatch', principal: { kind: 'agent', id: ctx.id }, scope: grain.kind === 'conversation' ? { kind: 'conversation', id: `${adapterId}/${grain.convId}` } : { kind: 'adapter', id: adapterId }, at: now(), by: 'agent' });
    return { ok: true, removed: true };
  }
  /** verify r1 F1: the mark the USER's removal of an agent's own watch leaves — `agentWatchBlocks[scope|principal] = {at, by}`;
   *  written by setGrain on a user's whole-list save that drops an origin-agent row, lifted by a row the user writes or
   *  approves for that agent at that grain. */
  const blockKey = (scope, pk) => `${scope.kind}:${scope.id}|${pk}`;
  function agentWatchBlockOf(scope, pk) { const b = store.index.table('agentWatchBlocks');   // B-f32b: the live table, read-only (no copy)
    const k = blockKey(scope, pk); return b && typeof b === 'object' && b[k] ? b[k] : null; }
  /** verify r1 F2: how many rows of its OWN (origin agent) one agent holds across every grain. */
  function agentWatchCount(pk) {
    let n = 0;   // B-f32b: the live rows and tables, read-only — no copy of the index (composed at the 2.369.202 integration)
    const count = (ws) => { for (const w of Array.isArray(ws) ? ws : []) if (w && pkOf(w.principal) === pk && F.watchOriginOf(w) === 'agent') n++; };
    for (const en of Object.values(store.index.live())) count(en && en.watchers);
    for (const tb of ['accountAssignments', 'patternAssignments']) for (const g of Object.values(store.index.table(tb) || {})) count(g && g.watchers);
    return n;
  }
  /** A WAKE ASK HAS A LIFETIME (lane wake-approve-card r3 — 主开发): its END = `expiresAt` (stamped at filing: the filing +
   *  WATCH_REQUEST_TTL_MS, 7 days), else — an ask filed before the lifetime — its filing + the same. An ask past its end is
   *  no longer waiting (the bound, `already`), whatever the sweep has written yet. */
  const askEndOf = (r) => (Number(r && r.expiresAt) > 0 ? Number(r.expiresAt) : Number(r && r.at) + F.WATCH_REQUEST_TTL_MS);
  const askLive = (r, t) => !!r && r.status === 'open' && askEndOf(r) > t;
  const askTarget = (r) => (r && r.scope && r.scope.kind === 'conversation' ? agentId(r.scope.id) : agentId(r && r.scope ? r.scope.id : ''));
  const DAY_MS = 24 * 60 * 60 * 1000;
  const inWords = (ms) => (ms >= DAY_MS ? `${Math.round(ms / DAY_MS)} d` : ms >= 3600e3 ? `${Math.round(ms / 3600e3)} h` : `${Math.max(1, Math.ceil(ms / 60e3))} min`);
  function openWatchRequestsOf(pk, t = now()) { return (store.index.table('watchRequests') || []).filter((r) => askLive(r, t) && r.kind !== 'held' && r.principal && pkOf(r.principal) === pk); }   // r6: a held digest's decision is the owner's, never one of the agent's asks
  /** W1: a WAKE watch is the user's money — ONE request with the frozen row, a For-you item whose Approve (the existing
   *  reach-request decide route) writes exactly it; a second ask while one is open is the same request. */
  async function fileWatchRequest(ctx, tg, row, why) {
    const t = now();
    const scope = tg.key ? { kind: 'conversation', id: tg.key } : { kind: 'adapter', id: tg.adapterId };
    const open = (store.index.table('watchRequests') || []).find((r) => askLive(r, t) && r.kind !== 'held' && r.principal && r.principal.id === ctx.id && r.scope && r.scope.kind === scope.kind && r.scope.id === scope.id);
    if (open) return { ok: true, proposed: true, already: true, request: { id: open.id, status: open.status, expiresAt: askEndOf(open) } };
    await expireWatchRequests(t);   // r3: an ask past its end leaves before this one is counted (the sweep's work, done now)
    // verify r1 F2: a bound on the wake asks one agent may have waiting, said with the count; the owner reads the totals
    const pkR = pkOf(row.principal);
    const waiting = openWatchRequestsOf(pkR, t);
    if (waiting.length >= F.MAX_OPEN_WATCH_REQUESTS) {
      // r3: the refusal names the OLDEST open ask and its end — the agent knows when it may ask again without the owner
      const oldest = waiting.reduce((a, b) => (Number(b.at) < Number(a.at) ? b : a));
      const end = askEndOf(oldest);
      return { ok: false, code: 'watch-request-limit', oldest: { id: oldest.id, target: askTarget(oldest), at: oldest.at, expiresAt: end },
        error: `${waiting.length} wake asks of yours are already waiting for the user — no more until they decide or one expires: the oldest, ${oldest.id} (for ${askTarget(oldest)}), expires unanswered ${OF.when(end)} (in ${inWords(end - t)}); --mode next-turn (free) needs no approval` };
    }
    const own = agentWatchCount(pkR);
    const reason = String(why || '').trim().slice(0, 500);
    const kws = row.filter ? row.filter.rules.map((x) => F.ruleWhy(x)) : [];   // lane agent-watch-parity: every rule kind in words (was: the keywords' values)
    const req = { id: `wr-${t.toString(36)}-${crypto.randomBytes(3).toString('hex')}`, kind: 'watch', principal: row.principal, scope, adapterId: tg.adapterId, grain: tg.grain, watch: row, why: reason, at: t, expiresAt: t + F.WATCH_REQUEST_TTL_MS, status: 'open', todoId: null, decidedAt: null };   // r3: its END (a wake ask has a lifetime)
    const ttlDays = Math.round(F.WATCH_REQUEST_TTL_MS / DAY_MS);
    if (userTodos && typeof userTodos.add === 'function') {
      try {
        const title = String(tg.title || tg.key || tg.adapterId).slice(0, 120);
        const where = tg.key ? title : `the whole account ${tg.rec.label || tg.adapterId}`;
        const what = kws.length ? `on messages with: ${kws.join(', ')}` : 'on every new message';
        const item = userTodos.add(INBOX_KEY, {
          origin: 'channels',
          text: `${ctx.name || ctx.id} asks to be woken by ${where}`,
          detail: `Approve writes: wake ${ctx.name || ctx.id} now (a billed turn) ${what} in ${where}, at most ${row.dailyWakeCap} wakes a day.${row.notify === 'digest' ? `\nAs a digest: one billed turn every ${row.digestMinutes} minutes at most.` : ''}${reason ? `\nReason: ${reason}` : ''}\nIt already has ${own} notifications of its own and ${waiting.length} wake asks waiting.\nDeny changes nothing. Without it, the agent can still ask for the news on its next turn (free).\nUnanswered, it expires in ${ttlDays} days — the agent can ask again.`,
          urgency: 'normal', by: 'agent', sessionName: 'Channels', action: { type: 'channel-watch-request', id: req.id },
          expiresAt: req.expiresAt,   // r3: the store's sweep ends it as `expired` (the hook below settles the request); the card says «expires in 7 d»
          about: ctx.sessionKey || null,   // lane chat-needs-you-card: the ASKING conversation — its chat draws the card
          i18n: {
            text: { key: i18nKey('{agent} asks to be woken by {where}'), params: { agent: ctx.name || ctx.id, where } },
            detail: [
              { key: kws.length ? i18nKey('Approve writes: wake {agent} now (a billed turn) on messages with: {words} — in {where}, at most {cap} wakes a day.') : i18nKey('Approve writes: wake {agent} now (a billed turn) on every new message in {where}, at most {cap} wakes a day.'), params: { agent: ctx.name || ctx.id, words: kws.join(', '), where, cap: row.dailyWakeCap } },
              ...(row.notify === 'digest' ? [{ key: i18nKey('As a digest: one billed turn every {n} minutes at most.'), params: { n: row.digestMinutes } }] : []),
              ...(reason ? [{ key: i18nKey('Reason: {reason}'), params: { reason } }] : []),
              // closure A3 / F5: what Deny does and when an unanswered ask ends are DECIDING facts — beside what Approve does
              { key: i18nKey('Deny changes nothing. Without it, the agent can still ask for the news on its next turn (free).') },
              { key: i18nKey('Unanswered, it expires in {n} days — the agent can ask again.'), params: { n: ttlDays } },
              // closure 2 (B2): the counts are said in the detail too (only when it has any) — every surface that draws the item
              // (the row, its chat card, the For-you window's pane, the needs strip, the vault band) draws it; this ask has no fold
              ...(own || waiting.length ? [{ key: i18nKey('It already has {n} notifications of its own and {m} wake asks waiting.'), params: { n: own, m: waiting.length } }] : []),
            ],
            source: INBOX_SOURCE,
          },
        });
        if (item && item.id) req.todoId = item.id;
      } catch (e) {
        // verify r1 F2: the tray's own cap (20 open Channels items) refused the item — nothing is filed (it shipped: the
        // request was stored open with no item the user could ever decide, and the agent was told the tray showed it)
        log.warn(`[channels] ${scope.id}: could not file the watch request: ${(e && e.message) || e}`);
        return { ok: false, code: 'tray-full', error: `the user's For-you tray cannot take another Channels item right now (${String((e && e.message) || e).slice(0, 90)}) — nothing was filed; ask again later, or use --mode next-turn (free, no approval)` };
      }
    }
    // the table keeps at most 100 requests: DECIDED ones go first, an open one is never dropped (verify r1 F2)
    await store.index.update((ix) => { const list = Array.isArray(ix.watchRequests) ? ix.watchRequests : (ix.watchRequests = []); list.push(req); while (list.length > 100) { const i = list.findIndex((r) => !(r && r.status === 'open')); if (i < 0) break; list.splice(i, 1); } }, { durable: true });
    store.auditLater({ kind: 'acl', op: 'watch-request', principal: req.principal, scope, delivery: 'wake', at: t, by: 'agent' });
    notify([]);
    return { ok: true, proposed: true, request: { id: req.id, status: 'open', expiresAt: req.expiresAt }, dailyWakeCap: row.dailyWakeCap, expiresAt: req.expiresAt, ...(req.todoId ? { filed: CN.filedLine('channel-watch-request', req.id, OF.tray()) } : {}) };
  }
  /** AN ASK PAST ITS END, ONE ANSWER (lane wake-approve-card r4 — 主开发: an Approve / Deny in the ≤ 60 s before the minute
   *  sweep answered HTTP 500 with words no page translated, after it «already decided»): either side of the sweep it is a
   *  409 `expired` (src/routes/channels.js answer3) naming its end — `expiredAt` (the page words it in the owner's language:
   *  «this request expired on <date> — the agent can ask again») and the English `error` for a CLI. */
  const expiredRefusal = (r) => { const end = askEndOf(r); return { ok: false, code: 'expired', expiredAt: end, error: `this request expired on ${OF.when(end)} — the agent can ask again` }; };
  /** Approve = EXACTLY the frozen row, written through `setGrain` (the access rule re-judged now); deny = nothing. */
  async function decideWatchRequest(requestId, approve, by = 'user', { person = false, pressed = null } = {}) {
    const req0 = (store.index.table('watchRequests') || []).find((r) => r && r.id === requestId);
    if (!req0) return { ok: false, code: 'not-found', error: 'No such request' };
    if (req0.status === 'expired') return expiredRefusal(req0);   // r4: after the sweep — the same answer as before it
    if (req0.status !== 'open') return { ok: false, code: 'bad-state', error: `request already ${req0.status}` };
    const t = now();
    // r3: an ask past its end is over even before the sweep wrote it — expired now, never approved late
    if (askEndOf(req0) <= t) { await expireWatchRequests(t); return expiredRefusal(req0); }
    if (req0.kind === 'held') return decideHeldMarked(req0, approve, by, { person, pressed });   // r6: a held digest — deliver / discard
    deciding.set(requestId, t);   // lane bl-msg B-ae13 r2: the asker's withdraw waits out a decision in flight (its watcher write awaits below)
    try { return await decideOpenWatch(requestId, req0, approve, by, person, t); } finally { deciding.delete(requestId); }   // the cure (主开发 09:24Z): the mark is released on EVERY exit (an early return held a withdraw off for 30 s)
  }
  /** B-574d: the watch that an approval wrote, once it is on the disk (its own row alone: `own`) → { ok } | `not_written` in the store's own words: it was taken back there, so the request stays open and its card with it, to be answered
   *  again. A watch that was there and is changed is not taken back: it stands as approved and is written by itself (`taken`), so that approval counts */
  async function watchLanded({ adapterId, grain }, pk) {
    const id = grain.kind === 'conversation' ? `${adapterId}/${grain.convId}` : grain.kind === 'account' ? adapterId : grain.id, r = await CG.landing(() => CG.store().asItStands(CG.DOORS.watch, CG.grainResource(grain.kind, id)), undefined, { own: true });
    if (!r.ok && r.grantHalf !== 'taken') return { ok: false, code: r.code, error: r.error, grantHalf: r.grantHalf };
    const stands = ((grainReadAt(adapterId, grain) || {}).watchers || []).some((x) => x && pkOf(x.principal) === pk);   // (refused by the disk before it was asked for: taken back already, with nothing on its way)
    return stands ? { ok: true } : CG.notGiven();
  }
  async function decideOpenWatch(requestId, req0, approve, by, person, t) {
    let undo = null;
    if (approve) {
      const pk = pkOf(req0.principal);
      const en1 = req0.grain && req0.grain.kind === 'conversation' ? store.index.peek(`${req0.adapterId}/${req0.grain.convId}`) : null;
      if (req0.grain && req0.grain.kind === 'conversation' && !en1) return { ok: false, code: 'not-found', error: 'that conversation is gone' };
      const g = grainReadAt(req0.adapterId, req0.grain) || { watchers: [] };   // r5: the one reader
      const had = g.watchers.find((x) => x && pkOf(x.principal) === pk) || null, rule = had && had.mode === 'filtered' && inlineFilterId(had.filterId) ? filterFor(had.filterId) : null;   // …with a rule of its own, which the write below replaces or lets go
      const mark = ownWatchBlockOf(req0.scope, CG.grainResource(req0.scope.kind === 'conversation' ? 'conversation' : 'account', req0.scope.id), pk);   // …and whether a person had taken its own away here, which that write lifts
      const w = await TRAIL.saying({ ask: req0.todoId, how: 'card' }, () => setGrain(req0.adapterId, req0.grain, { one: { ...req0.watch } }, { by }));   // row B-88b4: beside what stands, which can refuse neither it nor its taking back below
      if (!w || !w.ok) { deciding.delete(requestId); return w || { ok: false, code: 'error', error: 'the notification could not be written' }; }
      const there = await watchLanded(req0, pk); if (!there.ok) { deciding.delete(requestId); return there; }
      undo = had ? { one: { ...had, ...(rule ? { filter: filterBody(rule) } : {}) }, back: {} } : { drop: [pk], back: { mark } };
    }
    let applied = false;
    await store.index.update((ix) => { const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === requestId); if (!r2 || r2.status !== 'open') return; applied = true; r2.status = approve ? 'approved' : 'denied'; r2.decidedAt = t; r2.decidedBy = person ? 'person' : by; }, { durable: true });
    deciding.delete(requestId);
    if (!applied) {
      // the cure (主开发 09:24Z): the other order — the asker withdrew while this Allow wrote its watcher: the watch is taken back
      // (a live watch never stands on a request whose card says withdrawn, or denied in another window)
      const endedAs = ((store.index.table('watchRequests') || []).find((r) => r && r.id === requestId) || {}).status;
      if (undo && endedAs !== 'approved') { try { const u = await WHO.as(WHO.hub('rolled-back'), () => setGrain(req0.adapterId, req0.grain, undo, { by })); if (!u || !u.ok) throw new Error((u && (u.error || u.code)) || 'refused'); } catch (e) { log.warn(`[channels] ${requestId}: the Allow's watch could not be taken back after the request ended ${endedAs} (${(e && e.message) || e}) — a live watch may stand on it`); } }   // the shoulds: a take-back that fails is said
      return { ok: false, code: 'bad-state', error: 'request already decided (in another window, a moment ago)', ...(endedAs ? { state: endedAs } : {}) };
    }
    const told = store.audit({ kind: 'acl', op: approve ? 'watch-approve' : 'watch-deny', principal: req0.principal, scope: req0.scope, requestId, at: t, by });
    if (req0.todoId && userTodos && typeof userTodos.get === 'function') {
      try { const it = userTodos.get(req0.todoId); if (it && it.status === 'open' && it.sessionKey === INBOX_KEY) userTodos.resolveAnswered([req0.todoId], approve ? 'allowed' : 'denied', person ? { decidedBy: 'person', decidedAt: t } : null); } catch {}   // lane chat-needs-you-card: the card's record says which; r2: and whose (the person verdict's mark)
    }
    notify([]);
    await told;
    return { ok: true, request: { ...req0, status: approve ? 'approved' : 'denied' } };
  }
  /** A HELD DELIVERY NOBODY CLICKED SAYS ITS AGE OR ASKS (lane wake-approve-card r6 — 主开发: a boot on old data delivered every
   *  digest the old reader had held — hits possibly MONTHS old — with no click, labelled «3 messages in the last 60 min»). The
   *  boot scheduler's plan of ONE delivery (channels-engine scheduleBootPending: `{kind:'scope'|'conversation', rec, item, pk,
   *  convs:[{key, id, title, ids, elidedTagged, elidedUntagged}], oldest, n}`) whose oldest hit is older than F.HELD_AGE_WINDOWS
   *  of its window: its hits are SET ASIDE (`pending[].aside` = the request's id — pendingOf skips them, so no window carries
   *  them; their elided counts move onto the request) and ONE decision is filed — a `kind:'held'` request in the store the
   *  wake asks live in (one decide route — the person verdict —, one lifetime) and the For-you item `channel-held-digest`
   *  («12 messages for Worker held since 2026-07-14 — deliver or discard»). Deliver = the same flush, now, through the
   *  ladder (the spend authorizer charges it — test-spend-paths' channels row), with its true span; Discard = the hits
   *  dropped, nothing sent; unanswered for 7 days = discarded. A second boot's aged hits join the open request of the same
   *  (scope, watcher). */
  /** A COUNT IS WHAT THE ACTION WILL TOUCH (r8 — the acceptance: the set-aside hits stayed in the conversation's live `pending`,
   *  so new traffic's PENDING_CAP pushed them out first — the card said 30, Discard dropped 18, the next billed digest said
   *  «24 messages» with 12 discarded ones in it). Set-aside hits live OUTSIDE the live list: in the decision's OWN store, the
   *  request row (`held.convs[k].rows`, ≤ HELD_ROWS_MAX per conversation — an older one past it is counted in `elided`, never
   *  silently gone). No live eviction, prune or delivery reads it; the card's count is read from it (heldCountOf) when it is
   *  filed, re-worded when a second boot joins it, and answered by the press — Deliver puts exactly these back and flushes,
   *  Discard drops exactly these. A pending row an r6 hold marked `aside` in place (no release yet) is read the same way. */
  const HELD_ROWS_MAX = 30;
  const HELD_OPEN_CAP = 100;   // the held decisions the 'channels' tray key may hold open (the request table's own bound) — a fleet's digests each get their card (was: the per-key 20 left 6 of 26 with none, discarded unseen at 7 days)
  /** THE ONE WALKER of a held request's conversations (r10 — the acceptance: r9 skipped an entry that is not a record in
   *  releaseAside alone; heldWatched read `c.key` on it, so every grain write and agent watch on the account threw after its
   *  write was stored, and Deliver threw after it took effect). → the entries that ARE records (the live objects, in order);
   *  one that is not (a hand edit, a torn write) is skipped wherever the request is read, and SAID once in the journal. */
  const heldUnreadableSaid = new Set();
  function heldConvsOf(r2) {
    const all = r2 && r2.held && Array.isArray(r2.held.convs) ? r2.held.convs : [];
    const convs = all.filter((c) => c && typeof c === 'object');
    if (convs.length < all.length && r2.id && !heldUnreadableSaid.has(r2.id)) {
      heldUnreadableSaid.add(r2.id);
      log.warn(`[channels] ${r2.id}: ${all.length - convs.length} of its ${all.length} held conversation entries unreadable (not a record) — skipped wherever the request is read`);
    }
    return convs;
  }
  const heldCountOf = (r2) => heldConvsOf(r2).reduce((n, c) => n + (Array.isArray(c.rows) ? c.rows.length : Number(c.n) || 0) + (Number(c.elided) || 0), 0);
  /** r13 — `dropped` IS A FACT ABOUT ROWS, never the entry (the r12 acceptance, corr-probe-rehold.mjs: a later boot's hold joined a
   *  dropped entry by key and pushed NEW rows into it — the reach, the delivery and «in effect» skipped it, so its rows were
   *  counted as delivered, returned to pending and dropped unsaid): holdAside CLEARS the mark when it fills the entry again (the
   *  conversation is live: judged, delivered or dropped again like any other — the card's part counts only what is out now),
   *  and an entry is SPENT only while it is dropped AND holds nothing. r15: the earlier part is never LOST (the r13 acceptance,
   *  skep-r13-race.mjs leg 4: the ended record said 60 for a decision that discarded 90) — the re-hold moves it into
   *  `dropEarlier` (summed: heldDroppedSumOf), a re-drop adds it back into `dropped.n`; and an entry a press SENT while the
   *  request stays open for the rest (`sent` — the no-scope road, deliverPlanOf) is spent the same way. */
  const heldSpent = (c) => !!(c && (c.dropped || c.sent)) && !(Array.isArray(c.rows) && c.rows.length) && !(Number(c.elided) > 0);
  /** r15: EVERY row a held decision dropped over its life — the parts of conversations out now (`dropped.n`) and the earlier
   *  parts of conversations a later boot filled again (`dropEarlier`): the ended record's count is the SUM of its parts. */
  const heldDroppedSumOf = (r2) => heldConvsOf(r2).reduce((x, c) => x + (c.dropped && typeof c.dropped === 'object' ? Number(c.dropped.n) || 0 : 0) + (Number(c.dropEarlier) || 0), 0);
  const heldWho = (w) => (w.principal.kind === 'everyone' ? 'all agents' : String(w.principal.name || w.principal.id));
  /** B-ae8c: a principal as the JOURNAL names it — `all agents`, or its kind and id (never the name a person gave). */
  const principalRef = (p) => (p && p.kind === 'everyone' ? 'all agents' : `${(p && p.kind) || 'principal'} ${(p && p.id) || '?'}`);
  /** r12: the PART of a held decision dropped because its watcher is no longer woken there (dropHeld — each dropped
   *  conversation keeps `dropped {n, why, at}`) → `{n, k, of, why, agent}` | null; the card, the press's answer and the record say it. */
  const heldDroppedOf = (r2) => {
    const all = heldConvsOf(r2), gone = all.filter((c) => c.dropped && typeof c.dropped === 'object');
    if (!gone.length) return null;
    const last = gone.reduce((a, c) => (Number(c.dropped.at) >= Number(a.dropped.at) ? c : a));
    return { n: gone.reduce((x, c) => x + (Number(c.dropped.n) || 0), 0), k: gone.length, of: all.length, why: String(last.dropped.why), agent: heldWho({ principal: r2.principal || {} }) };
  };
  const heldDropLine = (d) => (d.why === 'not-covered' ? `the rule no longer covers ${d.k} of ${d.of} conversations — ${d.n} held messages dropped` : `${d.k} of ${d.of} conversations no longer wake ${d.agent} — ${d.n} held messages dropped`);
  // lane bl-msg B-84b4 (ruled B): rows a stop cut off INSIDE the send (the press's stamp was written) may already have reached the
  // agent — the card SAYS it, and the person decides: Deliver sends them knowingly, Discard drops them (the drop clause yields to it)
  const heldDoubtOf = (req) => { const d = req && req.held && req.held.inDoubt; return d && Number(d.n) > 0 ? Number(d.n) : 0; };
  const heldLine = (n, who, day, drop = null, doubt = 0) => (doubt ? `${n} messages for ${who} held since ${day} — ${doubt} of them may already have reached ${who}: VibeSpace restarted while delivering them — deliver again or discard`
    : `${n} messages for ${who} held since ${day} — deliver or discard${drop ? ` · ${heldDropLine(drop)}` : ''}`);
  const heldKey = (n, who, day, drop = null, doubt = 0) => (doubt ? { key: i18nKey('{n} messages for {agent} held since {date} — {d} of them may already have reached {agent}: VibeSpace restarted while delivering them — deliver again or discard'), params: { n, agent: who, date: day, d: doubt } } : !drop ? { key: i18nKey('{n} messages for {agent} held since {date} — deliver or discard'), params: { n, agent: who, date: day } }
    : { key: drop.why === 'not-covered' ? i18nKey('{n} messages for {agent} held since {date} — deliver or discard · the rule no longer covers {k} of {m} conversations — {d} held messages dropped') : i18nKey('{n} messages for {agent} held since {date} — deliver or discard · {k} of {m} conversations no longer wake {agent} — {d} held messages dropped'), params: { n, agent: who, date: day, k: drop.k, m: drop.of, d: drop.n } });
  /** THE HELD CARD, from its REQUEST ROW (r9 — the acceptance: a truncated user-todos.json started For you empty and the held
   *  decision lost its card, said nowhere): holdAside files it when it sets the hits aside; the boot reconcile files it AGAIN
   *  for an open held request whose item is gone (reconcileAsks). → the item id | null (no store). */
  function fileHeldCard(req, rec, { n = heldCountOf(req), convTitle = null } = {}) {
    if (!userTodos || typeof userTodos.add !== 'function' || !rec) return null;
    const h = req.held || {}, scope = req.scope || {};
    const who = heldWho({ principal: req.principal });
    const c0 = heldConvsOf(req)[0] || null;
    const title = convTitle || (c0 && c0.title) || (() => { const en = c0 ? store.index.peek(c0.key) : null; return en ? humanNameOf(rec, en) : 'a conversation'; })();   // the boot plan's name (THE ladder), else the ladder now — never the id
    const where = scope.kind === 'adapter' ? `the whole account ${rec.label || rec.id}` : scope.kind === 'pattern' ? `the rule ${F.patternSummary((patternById(h.patternId) || {}).pattern || { rules: [] })} (${rec.label || rec.id})` : `${title} (${rec.label || rec.id})`;
    const day = h.since ? OF.when(h.since) : 'an unknown date';   // the owner's zone, named (owner-facts — never a sliced ISO time)
    const ttlDays = Math.round(F.WATCH_REQUEST_TTL_MS / DAY_MS);
    const drop = heldDroppedOf(req);   // r12: a card filed again from its request row says what part was dropped
    const it = userTodos.add(INBOX_KEY, {
      origin: 'channels', by: 'system', sessionName: 'Channels', urgency: 'normal', openCap: HELD_OPEN_CAP,
      text: heldLine(n, who, day, drop, heldDoubtOf(req)),
      detail: `They were held for ${who} on ${where} while it could not be woken (a restart, its daily cap, nobody running) — the oldest from ${day}. A delivery that old is never sent by itself.\nDeliver sends them to ${who} now, as one block (a billed turn). Discard drops them — nothing is sent.\nUnanswered, it expires in ${ttlDays} days — they are discarded then.`,
      action: { type: 'channel-held-digest', id: req.id }, expiresAt: req.expiresAt,
      i18n: {
        text: heldKey(n, who, day, drop, heldDoubtOf(req)),
        detail: [
          { key: i18nKey('They were held for {agent} on {where} while it could not be woken (a restart, its daily cap, nobody running) — the oldest from {date}. A delivery that old is never sent by itself.'), params: { agent: who, where, date: day } },
          { key: i18nKey('Deliver sends them to {agent} now, as one block (a billed turn). Discard drops them — nothing is sent.'), params: { agent: who } },
          { key: i18nKey('Unanswered, it expires in {n} days — they are discarded then.'), params: { n: ttlDays } },
        ],
        source: INBOX_SOURCE,
      },
    });
    return it && it.id ? it.id : null;
  }
  async function holdAside(plan) {
    const t = now();
    const { rec, item, pk } = plan;
    const convs = Array.isArray(plan.convs) ? plan.convs : [];
    if (!rec || !item || !convs.length) return { ok: false, why: 'nothing' };
    const w = item.watcher;
    const scope = plan.kind === 'scope' ? (item.source === 'account' ? { kind: 'adapter', id: rec.id } : { kind: 'pattern', id: item.patternId }) : { kind: 'conversation', id: convs[0].key };
    const open = (store.index.table('watchRequests') || []).find((r) => r && r.kind === 'held' && (r.status === 'open' || (r.status === 'approved' && pressLeftOf(r))) && r.held && r.held.pk === pk && r.scope && r.scope.kind === scope.kind && r.scope.id === scope.id);   // r16: + a press a stop cut short — this boot reopens it (reconcilePressIn), never a twin beside its card
    const since = plan.unknown || !Number.isFinite(plan.oldest) ? null : plan.oldest;
    const who = heldWho(w);
    let req = null;
    if (!open) {
      const n = Number(plan.n) || 0;
      req = { id: `wr-${t.toString(36)}-${crypto.randomBytes(3).toString('hex')}`, kind: 'held', principal: w.principal, scope, adapterId: rec.id,
        grain: scope.kind === 'conversation' ? { kind: 'conversation', convId: convs[0].id } : scope.kind === 'adapter' ? { kind: 'account' } : { kind: 'pattern', id: item.patternId },
        held: { via: plan.kind === 'scope' ? 'scope' : 'conversation', pk, source: item.source, patternId: item.patternId || null, convs: [], n: 0, since }, why: '', at: t, expiresAt: t + F.WATCH_REQUEST_TTL_MS, status: 'open', todoId: null, decidedAt: null };
      try { req.todoId = fileHeldCard(req, rec, { n, convTitle: convs[0].title }); }
      catch (e) { log.warn(`[channels] ${scope.kind}:${scope.id}: the held digest's For-you item could not be filed (${(e && e.message) || e}) — nothing is set aside: its hits stay where they were, and the next boot asks again`); }
      if (!req.todoId) return { ok: false, why: 'unfiled' };   // r8: never set aside what the owner cannot see (was: discarded unseen at its 7 days)
    }
    let moved = 0;
    await store.index.update((ix) => {
      const reqs = Array.isArray(ix.watchRequests) ? ix.watchRequests : (ix.watchRequests = []);
      let r2 = open ? reqs.find((r) => r && r.id === open.id) : null;
      if (r2 && r2.status === 'approved') { const rp = reconcilePressIn(r2); if (rp) moved += rp.back; }   // r16: its released rows back first (all of them, not only this boot's plan)
      if (!r2) { reqs.push(req); r2 = req; while (reqs.length > 100) { const i = reqs.findIndex((r) => !(r && r.status === 'open')); if (i < 0) break; reqs.splice(i, 1); } }
      for (const c of convs) {
        const e2 = store.index.entry(rec.id, c.id, { create: false });
        if (!e2) continue;
        healP2(e2);
        const ids = new Set(c.ids || []);
        let was = heldConvsOf(r2).find((x) => x.key === c.key);
        if (!was) r2.held.convs.push(was = { key: c.key, id: c.id, title: String(c.title).slice(0, 120), n: 0, elided: 0, rows: [] });   // `title` = the boot plan's (THE name ladder: humanNameOf)
        if (!Array.isArray(was.rows)) was.rows = [];
        const take = (p) => p && !p.aside && p.record && ids.has(p.record.id) && (!p.for || p.for === pk);
        const rows = e2.pending.filter(take);
        e2.pending = e2.pending.filter((p) => !take(p));   // OUT of the live list — no eviction, prune or delivery sees them again
        let el = 0;
        if (c.elidedTagged && e2.pendingElidedBy && Number(e2.pendingElidedBy[pk]) > 0) { el += Number(e2.pendingElidedBy[pk]); delete e2.pendingElidedBy[pk]; }
        if (c.elidedUntagged && Number(e2.pendingElided) > 0) { el += Number(e2.pendingElided); e2.pendingElided = 0; }
        was.rows.push(...rows.map(({ aside, ...p }) => ({ ...p, for: pk })));
        if (was.rows.length > HELD_ROWS_MAX) { el += was.rows.length - HELD_ROWS_MAX; was.rows = was.rows.slice(-HELD_ROWS_MAX); }   // the oldest past the bound: counted, said
        was.elided += el; was.n = was.rows.length;
        if (was.dropped && rows.length + el > 0) { was.dropEarlier = (Number(was.dropEarlier) || 0) + (Number(was.dropped.n) || 0); delete was.dropped; }   // r13: `dropped` is a fact about ROWS — an entry a later boot fills again is live again (its earlier drop was said then); r15: its count kept (summed)
        if (was.sent && rows.length + el > 0) delete was.sent;   // r15: a conversation a partial press sent, filled again — live again
        moved += rows.length + el;
      }
      r2.held.n = heldCountOf(r2);
      if (since && (!r2.held.since || since < r2.held.since)) r2.held.since = since;
      req = r2;
    }, { durable: true });
    // a second boot JOINED an open decision: its card says the new count (THE request's store — heldCountOf)
    if (open && open.todoId && userTodos && typeof userTodos.reshapeItems === 'function') {
      const day2 = req.held.since ? OF.when(req.held.since) : 'an unknown date', drop = heldDroppedOf(req), line = heldLine(req.held.n, who, day2, drop, heldDoubtOf(req)), key = heldKey(req.held.n, who, day2, drop, heldDoubtOf(req));   // bl-msg B-84b4 r2: the boot's hold reshapes LAST — it says the doubt too
      try { userTodos.reshapeItems((it) => { if (it.id !== open.todoId || it.status !== 'open' || it.text === line) return false; it.text = line; if (it.i18n) it.i18n = { ...it.i18n, text: key }; return true; }); } catch {}
    }
    store.auditLater({ kind: 'watch', op: 'held-aside', principal: w.principal, scope, requestId: req.id, n: moved, since, at: t, by: 'system' });
    log.log(`[channels] ${scope.kind}:${scope.id}: ${moved} hit(s) for ${pk} held since ${since ? new Date(since).toISOString() : 'an unknown time'} — too old to deliver by itself; the owner decides (${req.id}, deliver / discard)`);
    notify([]);
    return { ok: true, requestId: req.id, n: moved };
  }
  /** A held request's hits back in play (`keep`: its rows into the live list, its elided counts restored) or dropped —
   *  inside an index update (`r2` = the live request row). Exactly the request's own store (+ an r6 in-place `aside` row).
   *  → how many hits it touched (= heldCountOf before). r12: `only` (a Set of keys) narrows it to those conversations —
   *  dropHeld's part; the unreadable entries are counted by the release of the whole. */
  function releaseAside(r2, keep, only = null) {
    const h = r2 && r2.held;
    if (!h) return 0;
    let n = 0, skipped = 0;
    const convs = heldConvsOf(r2);   // r10: THE one walker — an entry that is not a record is skipped and said there, counted here
    const entries = (Array.isArray(h.convs) ? h.convs.length : 0) - convs.length;
    for (const c of convs) {
      if (only && !only.has(c.key)) continue;
      const rows0 = Array.isArray(c.rows) ? c.rows : [];
      const rows = rows0.filter((p) => p && typeof p === 'object');   // r9: a row that is not one (a hand edit, a torn write) is skipped and SAID — never a throw that sticks the request 'approved'
      skipped += rows0.length - rows.length;
      const e2 = store.index.entry(r2.adapterId, c.id, { create: false });
      if (keep && e2) {
        healP2(e2);
        e2.pending.push(...rows.map((p) => ({ ...p, ...(p.road ? { road: p.road } : {}) })));   // each back on the road it was parked on (a row from before the field keeps none: the watch's mode reads it)
        for (const p of e2.pending) if (p && p.aside === r2.id) { delete p.aside; n++; }
        if (Number(c.elided) > 0) e2.pendingElidedBy[h.pk] = (Number(e2.pendingElidedBy[h.pk]) || 0) + Number(c.elided);
        n += rows.length + (Number(c.elided) || 0);
      } else if (!keep) {
        if (e2 && Array.isArray(e2.pending)) { const before = e2.pending.length; e2.pending = e2.pending.filter((p) => !(p && p.aside === r2.id)); n += before - e2.pending.length; }
        n += rows.length + (Number(c.elided) || 0);
      }
      c.n = 0; c.elided = 0; c.rows = [];   // the store is spent — the request keeps its decision, never the records
    }
    if (skipped) log.warn(`[channels] ${r2.id}: ${skipped} held row(s) unreadable (not a record) — skipped, the rest ${keep ? 'delivered' : 'discarded'}`);
    if (skipped + (only ? 0 : entries)) h.skipped = (Number(h.skipped) || 0) + skipped + (only ? 0 : entries);
    if (!only && entries > 0) h.convs = convs;   // r16: an unreadable entry is counted ONCE per request — the whole release takes it out with its count (the r15 acceptance, skep-midflight.mjs (B): a request a refused press reopened counted it again at every press — skipped 1, 2, 3 for one torn entry)
    return n;
  }
  /** THE OWNER'S DECISION on a held digest (the decide route — the person verdict): Deliver puts the request's hits back and
   *  flushes them NOW through the one flush (a billed turn: the ladder's spend authorizer; a refusal there — the daily cap,
   *  nobody live — keeps them pending for the next delivery, said); Discard drops them. Both touch exactly the card's count. */
  // B-44f3: the presses THIS process has in flight — the boot reconcile can run LATE (at For you's read, when it was held unread): a
  // press of this process then carries `held.inFlight` while it runs, and is never «a press a stop cut short»
  const pressing = new Set();
  async function decideHeldMarked(req0, approve, by, { person = false, pressed = null } = {}) { pressing.add(req0.id); try { return await decideHeld(req0, approve, by, { person, pressed }); } finally { pressing.delete(req0.id); } }
  async function decideHeld(req0, approve, by, { person = false, pressed = null } = {}) {
    const reqNow = () => (store.index.table('watchRequests') || []).find((r) => r && r.id === req0.id) || req0;
    if (approve) {
      // r10 — Deliver delivers only what CAN be: a rule that is GONE ends the decision as the prune would (said); a rule that
      // stands but cannot wake its watcher NOW (heldInEffect) keeps it open, its rows in the request (was: released into pending
      // for a fan-out target that had stopped — «they go with its next delivery», the card «delivered», the next prune dropped them)
      // r12 — by THE ONE REACH, per conversation (heldReachOf, the live prune's own fact): none left ⇒ the decision ends by
      // name (409 rule-gone); SOME out ⇒ those drop with their count (dropHeld — said on the card and in this answer), the rest
      // are delivered (was: r11 read the rule's pattern alone — 30 dropped while the account still woke Worker — and per
      // decision — «delivered 60» with 30 of them returned to pending, dropped unsaid at the next write)
      const reach = heldReachOf(req0);
      if (reach.out.length && !reach.kept.length) {
        const { why, words } = heldEndOf(reach.out[0].rule, reach.of);
        const n = await endHeld(req0, why, reach);
        notify([]);
        if (n !== null) return { ok: false, code: 'rule-gone', why, n, ...(reach.of > 1 ? { convs: reach.of } : {}), error: `${words} — ${n} messages discarded, nothing was sent` };
        return { ok: false, code: 'bad-state', error: 'request already decided (in another window, a moment ago)' };
      }
      if (reach.out.length) { await dropHeld(req0, reach); req0 = reqNow(); }
      if (!heldInEffect(req0)) {
        const p = req0.principal || {};
        const cid = String(p.target || (p.kind === 'agent' ? p.id : '') || '');
        const why = cid && !fanTargets().some((x) => x.cid === cid) ? 'not-running' : 'not-admitted';
        const who = p.member || (p.target && p.name) || heldWho({ principal: p });
        const n = heldCountOf(req0), dropped = heldDroppedOf(req0);
        const part = dropped ? ` · ${heldDropLine(dropped)}` : '';   // r13: the part this decision dropped (this press, or before) — said with it
        return { ok: false, code: 'not-in-effect', why, agent: who, n, ...(dropped ? { dropped } : {}), error: (why === 'not-running' ? `${who} is not running — the ${n} messages stay held: Deliver once it runs, or Discard them` : `${who} is not woken by this rule now (not in its group, or left out of it) — the ${n} messages stay held: Deliver once it is, or Discard them`) + part };
      }
    }
    const t = now();
    // r15 — THE PRESS'S PLAN before anything moves (deliverPlanOf — the r13 acceptance: with no scope road left the press sent ONE
    // conversation and answered «delivered 60», the other 30 in live pending with no card): the conversations its ONE block
    // carries are released; the rest never leave the request — the card stays open for them, said
    const rec = approve ? adapterRecords().adapters.find((r) => r.id === req0.adapterId) || null : null;
    const plan = !approve ? null : rec ? deliverPlanOf(rec, req0) : { carry: heldConvsOf(req0).filter((c) => !heldSpent(c)), rest: [], via: null };
    const carryKeys = plan ? new Set(plan.carry.map((c) => c.key)) : null;
    const only = plan && plan.rest.length ? carryKeys : null;   // r15: a press that releases the WHOLE request releases it as before (releaseAside counts its unreadable entries then — test-channel-agent-watch ⑧ (c)); only a partial press narrows
    let applied = false, touched = 0, skipped = 0, dropped = null, released = null, doubtWas = 0, told = null;
    await store.index.update((ix) => {
      const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === req0.id);
      if (!r2 || r2.status !== 'open') return;
      applied = true; r2.status = approve ? 'approved' : 'denied'; r2.decidedAt = t; r2.decidedBy = person ? 'person' : by;   // a press in flight is decided: a second press (another window) is refused, never a second block
      if (approve) released = heldIdsOf(r2, only);   // r15: exactly the rows this press puts back in play
      touched = releaseAside(r2, !!approve, only);
      if (approve) for (const c of heldConvsOf(r2)) if (carryKeys.has(c.key)) c.sent = { at: t };
      if (approve && touched) r2.held.inFlight = pressRecordOf(released, t);   // r16: the press in flight — a stop inside its block leaves it, the next boot reconciles by it
      if (r2.held.inDoubt) doubtWas = heldDoubtOf(r2);   // lane bl-msg B-84b4 r2: read here, CLEARED only when a send starts (`sending`) — a press refused before its send keeps the card's doubt
      r2.held.n = touched;   // the record keeps what the decision touched (r15: a Deliver's, what went — below)
      skipped = Number(r2.held.skipped) || 0;
      dropped = heldDroppedOf(r2);   // r12: the part dropped before it (its conversations' watcher no longer woken there) — said with it
    }, { durable: true });
    if (!applied) return { ok: false, code: 'bad-state', error: 'request already decided (in another window, a moment ago)' };
    const resolve = (fact) => { if (req0.todoId && userTodos && typeof userTodos.get === 'function') { try { const it = userTodos.get(req0.todoId); if (it && it.status === 'open') userTodos.resolveAnswered([req0.todoId], approve ? 'delivered' : 'discarded', { ...(person ? { decidedBy: 'person', decidedAt: t } : {}), ...fact, ...(dropped ? { dropped } : {}) }); } catch {} } };
    if (!approve) {
      told = store.audit({ kind: 'watch', op: 'held-discard', principal: req0.principal, scope: req0.scope, requestId: req0.id, n: touched, at: t, by });
      resolve({ n: touched });
    }
    // r15 — NEVER «delivered» FOR A ROW STILL PENDING: what this press released and nothing carried (the block refused — the daily
    // cap, nobody live —, or a conversation it could not read) comes back into THIS request; with the rest of its conversations
    // (the no-scope road) the request is OPEN again and its card says the count left. «n» = what went.
    // r16 — THE RE-HOLD IS WRITTEN UNDER THE BLOCK'S HOLD (the r15 acceptance, skep-w2-rehold.mjs: r15 wrote it after the block had
    // released its chains; a window flush queued on the account's chain read the same rows first and billed them while the card
    // took them back — billed again at the next Deliver): `settle` is the engine door's (billedWake) — it runs after the block's
    // section body, before any chain is released, so a row is on the card or in flight, never both. No block ran (no record, a
    // stop, a throw before the door) ⇒ it runs here, nothing having been in flight under a chain.
    let back = 0, reopened = false, still = 0, stillConvs = 0, settled = false;
    const settle = async (dl) => {
      if (settled) return;
      await store.index.update((ix) => {
        const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === req0.id);
        if (!r2 || r2.status !== 'approved' || !r2.held) return;
        back = reholdLeft(r2, released, !(dl && (dl.ok || dl.stashed)));
        if (dl && dl.ok && r2.held.inDoubt) delete r2.held.inDoubt;   // the cure of batch 10: the doubt leaves the record only when the delivery answered ok
        delete r2.held.inFlight;
        still = heldCountOf(r2);
        stillConvs = heldConvsOf(r2).filter((c) => !heldSpent(c) && heldCountOf({ held: { convs: [c] } }) > 0).length;
        if (still > 0) { reopened = true; r2.status = 'open'; r2.decidedAt = null; delete r2.decidedBy; r2.held.n = still; }
        else r2.held.n = touched - back;
      }, { durable: true });
      settled = true;
    };
    // lane bl-msg B-84b4 (ruled B): THE STAMP, durable, BEFORE the send (the engine calls it right before its ladder): a stop inside
    // the send leaves it, and the boot's re-hold says those rows may already have reached the agent
    const sending = async () => {
      await store.index.update((ix) => {
        const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === req0.id);
        if (r2 && r2.held && r2.held.inFlight && !r2.held.inFlight.sendingAt) r2.held.inFlight.sendingAt = now();   // the cure of batch 10: the doubt stays until a delivery ANSWERED ok (the settle)
      }, { durable: true });
    };
    let delivery = null;
    if (approve && touched && rec) { try { delivery = await deliverHeld(rec, req0, plan, settle, sending, pressed); } catch (e) { delivery = { ok: false, why: (e && e.message) || String(e) }; } }
    if (approve && !settled) { try { await settle(delivery); } catch (e) { log.warn(`[channels] ${req0.id}: the press's re-hold could not be written (${(e && e.message) || e}) — the next boot reconciles it`); } }
    const went = touched - back;
    if (approve) {
      told = store.audit({ kind: 'watch', op: 'held-deliver', principal: req0.principal, scope: req0.scope, requestId: req0.id, n: went, ...(reopened ? { stillHeld: still } : {}), at: t, by });
      if (!reopened) resolve({ n: went });
      else if (req0.todoId && userTodos && typeof userTodos.reshapeItems === 'function') {
        const rq = reqNow(), who = heldWho({ principal: rq.principal || {} }), day = rq.held.since ? OF.when(rq.held.since) : 'an unknown date', drop = heldDroppedOf(rq), dbt = heldDoubtOf(rq), line = heldLine(still, who, day, drop, dbt), key = heldKey(still, who, day, drop, dbt);   // the cure of batch 10: a press refused before its send reopens the card WITH its doubt
        try { userTodos.reshapeItems((it) => { if (it.id !== rq.todoId || it.status !== 'open' || it.text === line) return false; it.text = line; if (it.i18n) it.i18n = { ...it.i18n, text: key }; return true; }); } catch {}
      }
    }
    notify([]);
    const rq = reqNow();
    const held = rq.held ? { ...rq.held, convs: heldConvsOf(rq).map(({ rows, ...c }) => c) } : undefined;   // the answer never echoes the records
    const out = { ok: true, request: { ...rq, ...(held ? { held } : {}), status: reopened ? 'open' : approve ? 'approved' : 'denied' }, ...(skipped ? { skipped } : {}), ...(dropped ? { dropped } : {}) };   // r9: unreadable rows skipped — said; r12: the part dropped — said
    await told;   // B-574d (主开发 r15483): what the press did is in the audit file before it is answered
    if (!approve) return { ...out, discarded: touched };
    if (!touched && !reopened) return { ...out, delivered: false, n: 0, why: 'nothing-left', note: 'nothing was left to deliver — its conversations are gone' };
    const carried = delivery && delivery.ok && Number(delivery.n) > went ? { carried: Number(delivery.n) } : {};   // the same block took the watcher's newer hits too — said, never folded into «n»
    const refused = !delivery || delivery.ok ? {} : delivery.stashed ? { why: String(delivery.why || 'refused'), stashed: true, ...(delivery.byItself ? { byItself: true, note: 'not delivered yet — it goes by itself once what it waits for is over' } : { note: 'not delivered now — kept for its next turn' }) } : { why: String(delivery.why || 'refused'), note: 'not delivered now — the messages stay held on the card' };
    const doubtSaid = doubtWas && delivery && delivery.ok ? { inDoubt: doubtWas, doubtNote: `${doubtWas} of them may already have reached ${heldWho({ principal: req0.principal || {} })} before VibeSpace restarted — sent again as you chose` } : {};   // lane bl-msg B-84b4
    return { ...out, delivered: !!(delivery && delivery.ok) && went > 0, n: went, ...carried, ...refused, ...(reopened ? { stillHeld: still, stillHeldConvs: stillConvs } : {}), ...doubtSaid };
  }
  /** r16: THE PRESS IN FLIGHT, persisted on the request (`held.inFlight`) from the release until its re-hold is written under the
   *  block's hold — heldIdsOf's Map as rows (`{at, parts: [{key, ids, elided}]}`); `releasedOf` reads it back. A request 'approved'
   *  that still carries one at a boot was stopped inside its block (the r15 acceptance, skep-midflight.mjs (A)): reconcilePressIn. */
  const pressRecordOf = (released, t) => ({ at: t, parts: [...(released || new Map())].map(([key, v]) => ({ key, ids: [...v.ids], elided: Number(v.elided) || 0 })) });
  const releasedOf = (inf) => new Map((inf && Array.isArray(inf.parts) ? inf.parts : []).filter((c) => c && typeof c.key === 'string').map((c) => [c.key, { ids: new Set(Array.isArray(c.ids) ? c.ids : []), elided: Number(c.elided) || 0 }]));
  /** r16: a press cut short whose released rows are still in live pending (it reopens — a boot's hold joins it). */
  const pressLeftOf = (r) => !!(r && r.held && r.held.inFlight) && [...releasedOf(r.held.inFlight)].some(([key, v]) => { const e2 = store.index.peek(key); return !!(e2 && Array.isArray(e2.pending) && e2.pending.some((p) => p && !p.aside && p.record && v.ids.has(p.record.id))); });
  /** r16: inside an index update — a press a stop cut short (`r2` 'approved' with `held.inFlight`): its rows still in live pending
   *  come back (reholdLeft; nothing of a conversation whose rows are still there went, so its elided count comes back too) and the
   *  request is OPEN again — its own card, its own doors, never a twin; nothing left ⇒ the delivery is found done (the block cleared
   *  what it carried) and the request stays 'approved'. → `{back, went, still}` or null (no press in flight). */
  function reconcilePressIn(r2) {
    if (!r2 || r2.kind !== 'held' || r2.status !== 'approved' || !r2.held || !r2.held.inFlight) return null;
    const rel = releasedOf(r2.held.inFlight);
    const left = pressLeftOf(r2);
    const total = [...rel.values()].reduce((n, v) => n + v.ids.size + v.elided, 0);
    const back = reholdLeft(r2, rel, left);
    const stampAt = Number(r2.held.inFlight.sendingAt) || 0;   // lane bl-msg B-84b4: the stop came INSIDE the send — what came back may have gone
    delete r2.held.inFlight;
    const still = heldCountOf(r2);
    const inDoubt = stampAt && back > 0 ? back : 0;
    if (still > 0) { r2.status = 'open'; r2.decidedAt = null; delete r2.decidedBy; r2.held.n = still; if (inDoubt) r2.held.inDoubt = { n: inDoubt, at: stampAt }; }
    else r2.held.n = Math.max(0, total - back);
    return { back, went: Math.max(0, total - back), still, ...(inDoubt && still > 0 ? { inDoubt } : {}) };
  }
  /** r15: the record ids (and elided counts) a press releases, per conversation key → `Map(key → {ids, elided})` — the request's
   *  own rows and its r6 in-place `aside` rows; read BEFORE releaseAside empties them. */
  function heldIdsOf(r2, only) {
    const out = new Map();
    for (const c of heldConvsOf(r2)) {
      if (only && !only.has(c.key)) continue;
      const ids = new Set((Array.isArray(c.rows) ? c.rows : []).filter((p) => p && p.record && p.record.id).map((p) => p.record.id));
      const e2 = store.index.peek(c.key);
      for (const p of (e2 && Array.isArray(e2.pending) ? e2.pending : [])) if (p && p.aside === r2.id && p.record && p.record.id) ids.add(p.record.id);
      out.set(c.key, { ids, elided: Number(c.elided) || 0 });
    }
    return out;
  }
  /** r15: inside an index update — the rows a press released (`released`, heldIdsOf) that are STILL in their conversation's live
   *  pending go back into the request (its `sent` mark gone: the entry is live again); `nothingWent` (the block carried and stashed
   *  nothing) also takes back the elided count it put out. → how many hits came back. */
  function reholdLeft(r2, released, nothingWent) {
    const pk = r2.held.pk;
    let back = 0;
    for (const c of heldConvsOf(r2)) {
      const rel = released && released.get(c.key);
      if (!rel) continue;
      const e2 = store.index.entry(r2.adapterId, c.id, { create: false });
      if (!e2 || !Array.isArray(e2.pending)) continue;
      healP2(e2);
      const take = (p) => p && !p.aside && p.record && rel.ids.has(p.record.id) && (!p.for || p.for === pk);
      const rows = e2.pending.filter(take);
      let el = 0;
      if (nothingWent && rel.elided > 0 && e2.pendingElidedBy) { el = Math.min(rel.elided, Number(e2.pendingElidedBy[pk]) || 0); if (el) e2.pendingElidedBy[pk] = (Number(e2.pendingElidedBy[pk]) || 0) - el; }
      if (!rows.length && !el) continue;
      e2.pending = e2.pending.filter((p) => !take(p));
      c.rows = [...(Array.isArray(c.rows) ? c.rows : []), ...rows.map(({ aside, ...p }) => ({ ...p, for: pk }))];
      c.elided = (Number(c.elided) || 0) + el; c.n = c.rows.length;
      delete c.sent;
      back += rows.length + el;
    }
    return back;
  }
  /** DELIVER A HELD DECISION'S RELEASED ROWS — ONE PRESS, ONE BLOCK, ONE BILLED TURN (r12: on the road that wakes their watcher
   *  NOW; r13 — the r12 acceptance, corr-probe-multiroad.mjs: r12 sent one block PER ROAD, so one press became several billed
   *  turns while the card and the toast promised one). `deliverPlanOf` reads the press's plan BEFORE anything is released
   *  (r15): a conversation decision — its conversation (its own flush, any grain); a scope digest — ONE block, the held scope's
   *  when its watcher still stands, else the first account / rule grain that wakes one of its conversations now, carrying every
   *  one of them (flushScope's `also`) and HOLDING every chain it reads (r15 — the r13 acceptance, skep-r13-race.mjs: the
   *  block held only its own scope's chain, so a window flush on the account's chain or a conversation's own flush read the same
   *  rows during the ladder's await — the same held messages billed twice); no scope grain left (each conversation woken
   *  through its own row alone) — ONE conversation per press, the rest stay in the request and on the card (r15: r13 left
   *  them in live pending with the card closed «delivered 60»). → `{carry, rest, via}`. */
  function deliverPlanOf(rec, r) {
    const h = r.held || {};
    const convs = heldConvsOf(r).filter((c) => !heldSpent(c));
    if (h.via !== 'scope') return { carry: convs.slice(0, 1), rest: convs.slice(1), via: null };
    const items = convs.map((c) => { const eff = wakeEffOf(store.index.peek(c.key)); return eff ? eff.watchers.find((x) => itemIs(x, h.pk)) || null : null; });
    const own = storedWatcherFor(h.source === 'account' ? accountGrainOf(rec.id) : patternById(h.patternId), h.pk);
    const via = own ? { source: h.source, patternId: h.patternId || null } : (() => { const it = items.find((x) => x && x.source !== 'conversation'); return it ? { source: it.source, patternId: it.patternId || null } : null; })();
    if (via) return { carry: convs, rest: [], via };
    const k = items.findIndex(Boolean);   // r15: no scope road — ONE conversation per press, the rest stay on the card
    return k < 0 ? { carry: [], rest: convs, via: null } : { carry: [convs[k]], rest: convs.filter((_, i) => i !== k), via: null };
  }
  async function deliverHeld(rec, r, plan, settle = null, sending = null, pressed = null) {
    const h = r.held || {};
    if (!plan || !plan.carry.length) return { ok: false, why: 'nothing-pending' };
    if (plan.via) return flushScope(rec, plan.via.source, plan.via.patternId, h.pk, { also: new Set(plan.carry.map((c) => c.key)), settle, sending, pressed });   // r15: the block holds every road it reads (the engine's billedWake `roads`); r16: `settle` runs under that hold; bl-msg B-84b4: `sending` = the stamp before its send
    return flushPending(rec, plan.carry[0].id, { kind: 'boot', pk: h.pk, settle, sending, pressed });
  }
  // THE ITEM AND THE REQUEST ARE ONE STATE (lane wake-approve-card — exit-proxy verify-r2 ask-b's law, which the hub-act,
  // automation and vault asks keep). Acceptance round 2: a wake request's item is a DECISION ROW — the store lets it leave
  // 'open' only by the decide route above (allowed / denied) or by its END (`expired`); a generic close (✓ Mark done / ✕
  // Dismiss / «Mark all seen» / a reply) is refused there by name, and a decided item is never reopened (decision_final) —
  // so there is NO reopen branch here any more (round 1's sent a decided record back to «ask-over» while its watch stood).
  // What is left for this law: an item that ENDED without a decision (the store's expiry sweep) settles its request
  // `expired` — nothing written, the agent's two-open bound (MAX_OPEN_WATCH_REQUESTS) freed, «the agent can ask again».
  /** THE request `req` settled by its item's end (`status`, `by`) — `expired` (nothing written, the agent can ask again), any
   *  other close `denied`. The hook below, and the boot reconcile for an item that ended while nobody listened. */
  function settleFromItem(req, status, by) {
    const t = now();
    const ended = by === 'expired';
    return store.index.update((ix) => { const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === req.id); if (!r2 || r2.status !== 'open') return; r2.status = ended ? 'expired' : 'denied'; r2.decidedAt = t; r2.decidedBy = ended ? 'expired' : `item-${String(status)}-by-${String(by || 'user')}`; if (r2.kind === 'held') releaseAside(r2, false); })   // r6: a held digest nobody decided is discarded, never sent
      .then(() => { const line = { kind: 'acl', op: ended ? 'watch-expire' : 'watch-deny', principal: req.principal, scope: req.scope, requestId: req.id, at: t, by: ended ? 'system' : 'user', via: 'item' }; const told = ended ? store.auditLater(line) : store.audit(line); notify([]); return told; })
      .catch((e) => log.warn(`[channels] ${req.id}: its item left 'open' but the request could not be settled: ${(e && e.message) || e}`));
  }
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, { status, by } = {}) => {
      if (status === 'open') return;   // never a decided one (the store refuses it: decision_final)
      const req = it && it.id ? (store.index.table('watchRequests') || []).find((r) => r && r.todoId === it.id) : null;   // THE request this item is
      if (!req || req.status !== 'open') return;
      settleFromItem(req, status, by);
    });
  }
  /** A WAKE ASK HAS A LIFETIME (lane wake-approve-card r3): every OPEN wake ask past its end (askEndOf) EXPIRES — the
   *  request `expired` (decidedBy 'expired', nothing written: the agent can ask again, its two-open bound freed), audited
   *  `watch-expire` via 'lifetime', its item closed as expired (a decision row's END — «expired · the agent can ask again»).
   *  The engine runs it at boot (reconcileAsks) and on its minute sweep; an ask filed before the lifetime (no `expiresAt`, its
   *  item lasting) ends here too. Either road (this, or the store's sweep of the item through the hook) ends in the same
   *  state. → the ids expired. */
  /** lane bl-msg B-ae13 (fb-4d94c275a2): THE ASKER TAKES ITS OWN WAKE REQUEST BACK — only the agent that filed it (`watch`, the
   *  principal is that agent), only while it is OPEN; the request ends `withdrawn` (decidedBy 'agent', audited `watch-withdraw`) and
   *  its For-you item ends «withdrawn by the agent» (the row's own end — its approval stays the person's click). → {ok, request} | refusal. */
  const deciding = new Map();   // request id → when the person's decision started (a decision is seconds, never more)
  async function withdrawWatchRequest({ requestId, by = null, why = null } = {}) {
    const id = String(requestId || '');
    const busy = deciding.get(id);
    if (busy && now() - busy < 30e3) return { ok: false, code: 'not-withdrawable', error: `wake request ${id} is being decided by the user right now — read it again in a moment` };
    const mine = (r) => !!(r && r.kind === 'watch' && r.principal && r.principal.kind === 'agent' && by && by.kind === 'agent' && String(r.principal.id) === String(by.id));
    const r0 = (store.index.table('watchRequests') || []).find((r) => r && r.id === id);
    if (!mine(r0)) return { ok: false, code: 'not-found', error: `no wake request of yours with id ${id} — vibespace-channels watch --mode wake files one` };
    if (r0.status !== 'open') return { ok: false, code: 'not-withdrawable', error: `wake request ${id} is ${r0.status} — only an open one can be withdrawn`, state: r0.status };
    const t = now();
    let applied = false;
    await store.index.update((ix) => {
      const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === id);
      if (!mine(r2) || r2.status !== 'open') return;
      applied = true; r2.status = 'withdrawn'; r2.decidedAt = t; r2.decidedBy = 'agent';
    }, { durable: true });
    if (!applied) return { ok: false, code: 'not-withdrawable', error: `wake request ${id} was decided a moment ago (in another window)` };
    store.auditLater({ kind: 'acl', op: 'watch-withdraw', principal: r0.principal, scope: r0.scope, requestId: id, at: t, by: 'agent', ...(typeof why === 'string' && why.trim() ? { why: why.trim().slice(0, 200) } : {}) });
    if (r0.todoId && userTodos && typeof userTodos.resolveAnswered === 'function') { try { userTodos.resolveAnswered([r0.todoId], 'agent'); } catch { } }
    notify([]);
    return { ok: true, request: { id, status: 'withdrawn', decidedAt: t } };
  }
  async function expireWatchRequests(t = now()) {
    // B-44f3: For you held unread — an expiry would end the request and could not close its card (refused): it waits, and the boot
    // reconcile (run at the read) expires what is due then, card and all
    if (userTodos && typeof userTodos.isHeldUnread === 'function' && userTodos.isHeldUnread()) return [];
    const due = new Set((store.index.table('watchRequests') || []).filter((r) => r && r.status === 'open' && askEndOf(r) <= t).map((r) => r.id));
    if (!due.size) return [];
    const went = [];
    await store.index.update((ix) => { for (const r2 of Array.isArray(ix.watchRequests) ? ix.watchRequests : []) if (r2 && r2.status === 'open' && due.has(r2.id)) { r2.status = 'expired'; r2.decidedAt = t; r2.decidedBy = 'expired'; if (r2.kind === 'held') releaseAside(r2, false); went.push({ ...r2 }); } });   // r6: a held digest past its end is discarded
    for (const r of went) {
      store.auditLater({ kind: 'acl', op: 'watch-expire', principal: r.principal, scope: r.scope, requestId: r.id, at: t, by: 'system', via: 'lifetime' });
      if (r.todoId && userTodos && typeof userTodos.resolveAnswered === 'function') { try { userTodos.resolveAnswered([r.todoId], 'expired'); } catch { } }
    }
    if (went.length) notify([]);
    return went.map((r) => r.id);
  }
  /** THE BOOT RECONCILE of the asks this module filed (lane wake-approve-card r3 — the engine's start): ① every wake ask past
   *  its end expires; ② a wake ask whose item ended while nobody listened (the store's own expiry sweep runs as it loads,
   *  before this module subscribes) is settled as the hook would; ③ an OPEN access request whose pointer the owner hid comes
   *  back to the tray. r16: ⓪ first, the held decisions' presses a stop cut short and their cards (reconcilePresses).
   *  → {expired, settled, resurfaced, refiled, presses}. */
  async function reconcileAsks(t = now()) {
    // lane bl-msg B-ae13 r2: a WITHDRAWN wake request whose For-you card is still open (the stop came inside the tray's save) closes it
    for (const r of store.index.table('watchRequests') || []) {
      if (!r || r.status !== 'withdrawn' || !r.todoId || !userTodos || typeof userTodos.get !== 'function' || typeof userTodos.resolveAnswered !== 'function') continue;
      let it = null; try { it = userTodos.get(r.todoId); } catch { it = null; }
      if (it && it.status === 'open') { try { userTodos.resolveAnswered([r.todoId], 'agent'); } catch { } }
    }
    const presses = await reconcilePresses(t);
    const expired = await expireWatchRequests(t);
    let settled = 0, resurfaced = 0, refiled = 0, upgraded = 0;
    if (userTodos && typeof userTodos.get === 'function') {
      for (const r of (store.index.table('watchRequests') || []).filter((x) => x && x.status === 'open' && x.todoId)) {
        let it = null; try { it = userTodos.get(r.todoId); } catch { }
        if (it && it.status !== 'open') { await settleFromItem(r, it.status, it.resolvedBy); settled++; }
        if (!it && r.kind === 'held') {   // r9: its card is GONE (a For-you store set aside) — filed again from the request row, said
          let id = null;
          try { id = fileHeldCard(r, adapterRecords().adapters.find((x) => x.id === r.adapterId)); } catch (e) { log.warn(`[channels] ${r.id}: its held decision's card is gone and could not be filed again (${(e && e.message) || e})`); }
          if (id) {
            await store.index.update((ix) => { const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((x) => x && x.id === r.id); if (r2 && r2.status === 'open') r2.todoId = id; });
            refiled++;
            log.log(`[channels] ${r.id}: its held decision's card was gone (${r.todoId}) — filed again from the request row (${id})`);
          }
        }
      }
      const rows = await openRequestRows();   // row B-9a2a: ONE walk for both, in slices; each reads its rows as they stand now
      resurfaced = resurfacePointers(rows);
      upgraded = upgradePointers(rows);   // r8831: a pointer filed before the row is drawn again as the row
    }
    return { expired, settled, resurfaced, refiled, presses, upgraded };
  }
  /** r16 — NEVER A CARD WITHOUT A DOOR (the r15 acceptance, skep-midflight.mjs (A): a stop inside Deliver's block left the request
   *  'approved' with its card open — a press answered bad-state, ✓ / ✕ were refused, and the next boot held the same rows again in a
   *  NEW request beside it). At a boot (no block is in flight yet): ① a press a stop cut short (reconcilePressIn) — its rows still
   *  pending ⇒ the request reopens and its card says the count; the delivery found done ⇒ the card closes «delivered»; ② a request
   *  DECIDED whose card is still open (a stop between the two stores' writes) ⇒ the card takes the decision. → how many. */
  async function reconcilePresses(t = now()) {
    const ids = new Set((store.index.table('watchRequests') || []).filter((r) => r && r.kind === 'held' && (r.status === 'approved' || r.status === 'denied') && !pressing.has(r.id)).map((r) => r.id));   // B-44f3: never this process's own press in flight
    if (!ids.size) return 0;
    const out = [];
    await store.index.update((ix) => {
      for (const r2 of Array.isArray(ix.watchRequests) ? ix.watchRequests : []) {
        if (!r2 || !ids.has(r2.id)) continue;
        const res = reconcilePressIn(r2);
        out.push({ id: r2.id, res, status: r2.status, todoId: r2.todoId || null, n: r2.held ? Number(r2.held.n) || 0 : 0 });
      }
    });
    let n = 0;
    for (const o of out) {
      let it = null; try { it = o.todoId && userTodos && typeof userTodos.get === 'function' ? userTodos.get(o.todoId) : null; } catch { }
      if (o.res) {
        n++;
        store.auditLater({ kind: 'watch', op: 'held-press-reconciled', requestId: o.id, n: o.res.went, ...(o.res.still ? { stillHeld: o.res.still } : {}), ...(o.res.inDoubt ? { inDoubt: o.res.inDoubt } : {}), at: t, by: 'system' });
        if (o.res.inDoubt) log.log(`[channels] ${o.id}: the stop came inside the delivery's send — ${o.res.inDoubt} of the held message(s) may already have reached the agent; the card says so and the person decides`);   // lane bl-msg B-84b4
        log.log(`[channels] ${o.id}: a Deliver press was cut short by a stop — ${o.res.still ? `${o.res.still} held message(s) back on its card (open again)` : `its delivery was found done (${o.res.went})`}`);
      }
      if (!it || it.status !== 'open') continue;
      if (o.status === 'open') {
        const rq = (store.index.table('watchRequests') || []).find((r) => r && r.id === o.id);
        if (!rq || !rq.held || !userTodos || typeof userTodos.reshapeItems !== 'function') continue;
        const who = heldWho({ principal: rq.principal || {} }), day = rq.held.since ? OF.when(rq.held.since) : 'an unknown date', drop = heldDroppedOf(rq), dbt = heldDoubtOf(rq), line = heldLine(rq.held.n, who, day, drop, dbt), key = heldKey(rq.held.n, who, day, drop, dbt);
        try { userTodos.reshapeItems((x) => { if (x.id !== rq.todoId || x.status !== 'open' || x.text === line) return false; x.text = line; if (x.i18n) x.i18n = { ...x.i18n, text: key }; return true; }); } catch { }
        continue;
      }
      if (!o.res) n++;
      try { userTodos.resolveAnswered([o.todoId], o.status === 'approved' ? 'delivered' : 'discarded', { n: o.n }); } catch { }
    }
    if (n) notify([]);
    return n;
  }
  /** r8831 (3): the OPEN items of an access request (the new row's, by the request id its action carries) — what a press on a
   *  request gone from its conversation settles. */
  function openItemsOf(requestId) {
    if (!userTodos || typeof userTodos.openItems !== 'function') return [];
    try { return userTodos.openItems().filter((it) => it && it.sessionKey === INBOX_KEY && it.action && it.action.id === requestId && CN.isDecisionRow(it)).map((it) => it.id); } catch { return []; }   // the row's identity: its request's id (the registry's own read, no type branch)
  }
  /** r8831 (3): an access request's item(s) closed with `end` when a press finds its request decided or gone — never a press that does
   *  nothing while the item stands. An item already closed is left as it is (resolveAnswered skips it). */
  function settleItems(ids, end) {
    const live = (ids || []).filter(Boolean);
    if (!live.length || !userTodos || typeof userTodos.resolveAnswered !== 'function') return;
    try { userTodos.resolveAnswered(live, end); } catch (e) { log.warn(`[channels] ${live.join(', ')}: an access request's item could not be closed (${(e && e.message) || e})`); }
  }
  /** r8831: an OPEN access request whose item was filed BEFORE its own row (a pointer, `open-channel` — answered only in the Reach
   *  dialog) is drawn again AS the row: the request's id on its action, the words naming the two presses. The boot reconcile, after
   *  resurface (a hidden pointer of an open request is open again first). `keys` (row B-9a2a): the rows that hold one, found before. → how many were drawn again. */
  function upgradePointers(keys) {
    if (!userTodos || typeof userTodos.reshapeItems !== 'function') return 0;
    const byItem = new Map(), shared = new Set();
    for (const en of rowsAt(keys)) for (const r of (en && en.reachRequests) || []) if (r && r.status === 'open' && r.todoId) { const k = String(r.todoId); if (byItem.has(k)) shared.add(k); byItem.set(k, { r, en }); }
    for (const k of shared) byItem.delete(k);   // r8841: a pointer TWO open requests share (two askers of one name, filed before the row) stays the pointer — its read answers «many», door-only; never one request's row
    if (!byItem.size) return 0;
    try {
      return userTodos.reshapeItems((it) => {
        const hit = it && it.status === 'open' && it.sessionKey === INBOX_KEY && it.action ? byItem.get(String(it.id)) : null;   // THE request's own item (its todoId)
        if (!hit || it.action.id === hit.r.id) return false;   // drawn as the row already: its request's id on its action
        const agent = (hit.r.principal && (hit.r.principal.name || hit.r.principal.id)) || '';
        it.action = { type: 'channel-access-request', id: hit.r.id, adapterId: hit.en.adapterId, convId: hit.en.id, key: hit.en.key };
        if (typeof it.detail === 'string') { const cut = it.detail.lastIndexOf('\n\n'); it.detail = (cut >= 0 ? it.detail.slice(0, cut + 2) : '') + ACCESS_PRESSES_EN(agent); }
        if (it.i18n && Array.isArray(it.i18n.detail) && it.i18n.detail.length) it.i18n = { ...it.i18n, detail: [...it.i18n.detail.slice(0, -1), ACCESS_PRESSES(agent)] };
        return true;
      });
    } catch (e) { log.warn(`[channels] the access requests filed as pointers could not be drawn again as their row (${(e && e.message) || e})`); return 0; }
  }
  /** Every OPEN access request's hidden pointer back in For you (resurface) → how many came back. The boot reconcile, and
   *  the one-shot 2026-10-closed-access-pointers-hidden (src/server/migrations.js — after the engine started at an index read at the store's
   *  creation; BEFORE the engine's start with the index read in steps, its landing's pass — r12632 R2). `keys` (row B-9a2a): the rows
   *  that hold an open request, found before; without it every row is read, in this turn (the migration's, once a store). */
  function resurfacePointers(keys = null) {
    let n = 0;
    for (const en of keys ? rowsAt(keys) : Object.values(store.index.live())) for (const r of (en && en.reachRequests) || []) if (resurface(r)) n++;
    return n;
  }
  const rowsAt = (keys) => { const live = store.index.live(); return keys.map((k) => live[k]); };
  /** row B-9a2a (主开发 r17908 (c)): THE ROWS THAT HOLD AN OPEN ACCESS REQUEST, in the index's own order. The two passes above walked every conversation of
   *  the index each, both in the one turn the channels' start is, for the few that hold a request. One walk finds them, a big index's in
   *  slices with a turn of the loop between (walkRows); what they hold is read when it is acted on, never kept from the walk: a request decided meanwhile
   *  is let be. One filed meanwhile needs neither pass: its item is new, shown, and drawn as the row from the start. → their keys */
  async function openRequestRows() {
    const rows = store.index.rows(), found = [];
    await walkRows(Object.keys(rows), (k) => { const en = rows[k]; if (en && Array.isArray(en.reachRequests) && en.reachRequests.some((r) => r && r.status === 'open' && r.todoId)) found.push(k); }, 'open-requests');
    return engineCtx.stopped ? [] : found;
  }
  /** The For-you item ids of every OPEN access request (its pointer) — what the r4 migration may rewrite. */
  function openAccessPointers() {
    const out = [];
    for (const en of Object.values(store.index.live())) for (const r of (en && en.reachRequests) || []) if (r && r.status === 'open' && r.todoId) out.push(String(r.todoId));
    return out;
  }

  // ── the agent-facing reads (§11) — reach FIRST, uniform not-found ────────
  const LIST_FOR_MAX = 200;   // design 008 S6: an agent's `list` names the newest 200 it may see; the rest is found by search
  /** THE NEWEST `max` OF EACH KIND (readable / directory-listed), kept as the walk offers them — never every candidate in an array
   *  and never a sort of all of them (lane grants-read-is-a-lookup L3: an agent granted the owner's largest account sorted all of its
   *  rows to list 200). The order is the full sort's — `lastAt` newest first, a tie in walk order (Array.prototype.sort is stable)
   *  — and `dropped` counts what each kind left out, so listFor's `more` / `moreRequestable` are what they were. A heap per kind
   *  whose root is the kept row listed last: O(n log max). */
  function newestSelector(max, tieBefore = null) {
    const at = (x) => x.c.en.lastAt || 0;
    // a is listed before b; on a tie of `lastAt` the order the rows were offered in — or `tieBefore` (B-360d item 4: the walk by
    // account offers rows account by account, and breaks a tie by the rows' places in the index's own order, as the release's walk)
    const before = (a, b) => (at(a) !== at(b) ? at(a) > at(b) : tieBefore ? tieBefore(a.c, b.c) : a.i < b.i);
    const heaps = { visible: [], hidden: [] }, dropped = { visible: 0, hidden: 0 };
    let n = 0;
    const up = (h, k) => { while (k > 0) { const p = (k - 1) >> 1; if (!before(h[p], h[k])) break; [h[p], h[k]] = [h[k], h[p]]; k = p; } };
    const down = (h, k) => { for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < h.length && before(h[m], h[l])) m = l; if (r < h.length && before(h[m], h[r])) m = r; if (m === k) break; [h[m], h[k]] = [h[k], h[m]]; k = m; } };
    return {
      offer(c) {
        const kind = c.reach.level === 'hidden' ? 'hidden' : 'visible', h = heaps[kind], x = { c, i: n++ };
        if (h.length < max) { h.push(x); up(h, h.length - 1); return; }
        dropped[kind]++;
        if (!before(x, h[0])) return;   // listed after every kept row: it is the one left out
        h[0] = x; down(h, 0);           // the kept row listed last is left out instead
      },
      /** B-360d item 4: a row offer() would leave out at once (its kind's heap full, the row older than the one listed last) —
       *  counted as offer() counts it, with nothing built for it (the walk by account asks before it builds a candidate) */
      drops(level, lastAt) {
        const kind = level === 'hidden' ? 'hidden' : 'visible', h = heaps[kind];
        if (h.length < max || !(lastAt < at(h[0]))) return false;
        dropped[kind]++;
        return true;
      },
      /** B-360d item 4 (主开发 r4520): the `lastAt` a row of `kind` must reach to be kept once its heap is full (the row listed last's)
       *  — -Infinity while it is not; a row below it is dropped exactly as drops() drops it (the walk reads it again after each offer
       *  and adds what it dropped to `dropped`) */
      floor(kind) { const h = heaps[kind]; return h.length < max ? -Infinity : at(h[0]); },
      rows() { return [...heaps.visible, ...heaps.hidden].sort((a, b) => (before(a, b) ? -1 : 1)).map((x) => x.c); },
      dropped,
    };
  }
  /** Every conversation this principal may SEE or REQUEST — hidden ones are
   *  simply absent (no oracle). Never a message body.
   *  design 008 S6 (lane channels-followups): BOUNDED — the newest LIST_FOR_MAX (by `lastAt`) of what the caller may see,
   *  and with `all` the newest LIST_FOR_MAX of the directory titles it may request; the rest is COUNTED (`more`,
   *  `moreRequestable`) — a count of rows this caller could have been listed anyway, so a hidden conversation is never
   *  in it. Reach is asked of every row (the count needs it); only the listed rows are built. */
  function listFor(ctx, { all = false, before = null, beforeAt = null, afterAt = null, order = null } = {}) {
    const t = now();
    const recs = adapterRecords().adapters;
    const byId = new Map(recs.map((r) => [r.id, r]));
    const reachOf = reachWalkOf(ctx);
    // row B-5ab4 unit one (主开发 r6561): A PAGE AFTER A BOUNDARY — `before` = a conversation's key as the list printed it (the next
    // page lists what comes after it in the list's own order: newest first, a tie in the index's own order), or `beforeAt` = a
    // time in ms (only what was last active before it). A key this principal may not see is no boundary: the uniform not-found
    let after = null;
    if (before !== null && before !== undefined && String(before) !== '') {
      const bk = String(before).slice(0, 600), ben = Object.prototype.hasOwnProperty.call(store.index.live(), bk) ? store.index.live()[bk] : null, brec = ben && byId.get(ben.adapterId);
      if (!ben || !brec || brec.enabled === false) return ACL.notFound();
      const br = reachOf(brec, ben);
      if (br.level === 'hidden' && !(all && directoryLists(brec, ben))) return ACL.notFound();
      after = { L: ben.lastAt || 0, key: bk, met: false, strict: false };
    } else if (afterAt && Number.isFinite(Number(afterAt.lastAt))) {
      // B-f37d C4d: after an OLDER row's place (listColdFor resolved it): rows older than its time, a tie only after its key
      after = { L: Number(afterAt.lastAt), key: null, met: true, strict: false, tieKey: String(afterAt.key || '') };
    } else if (beforeAt !== null && beforeAt !== undefined && String(beforeAt) !== '') {
      const ms = Number(beforeAt);
      if (!(Number.isFinite(ms) && ms > 0)) return { ok: false, code: 'bad-request', error: '--before-at takes a time in ms' };
      after = { L: ms, key: null, met: true, strict: true };
    }
    // B-f37d C4d: `order: 'page'` (listColdFor's own ask) — a tie broken by KEY, the person's list's order (FO.pageOrder), so a page merged
    // with older rows has ONE total order its cursor is exact in; every other ask keeps the release's (the index's own order)
    const tie = order === 'page' ? keyBefore : null;
    let sel = ctx && ctx.kind === 'agent' ? newestSelector(LIST_FOR_MAX, placeBefore) : null;
    if (sel && tie) sel = newestSelector(LIST_FOR_MAX, tie);
    if (after) sel = null;   // row B-5ab4 unit one: a page after a boundary takes the release's walk below (its order is the one the boundary continues)
    if (!(sel && listByAccount(ctx, byId, all, reachOf, sel))) {   // B-360d item 4: by account — else (the map void, or a page after a boundary) the release's walk
      sel = newestSelector(LIST_FOR_MAX, tie);   // a fresh one: nothing was offered to the other (listByAccount offers only once the map is kept)
      for (const en of Object.values(store.index.live())) {   // B-f32b: read-only — the rows are read, never kept or changed
        if (after) {   // the boundary: never a row listed before it — a newer one, or a tie the walk met before the boundary's own row
          const at = en.lastAt || 0;
          if (after.key !== null && en.key === after.key) { after.met = true; continue; }
          if (after.tieKey !== undefined && (at > after.L || (at === after.L && !(String(en.key) > after.tieKey)))) continue;   // C4d: after a place in pageOrder (a tie by key)
          if (at > after.L || (at === after.L && (after.strict || !after.met))) continue;
        }
        const rec = byId.get(en.adapterId);
        if (!rec || rec.enabled === false) continue;
        const reach = reachOf(rec, en);
        if (reach.level === 'hidden' && !(all && directoryLists(rec, en))) continue;
        sel.offer({ en, rec, reach });
      }
    }
    const out = [];
    let more = 0, moreRequestable = 0, listed = 0, listedDir = 0;
    const kept = new Map();   // row B-ea06: goneHere's, for this one list
    for (const { en, rec, reach } of sel.rows()) {
      if (reach.level === 'hidden') {
        // lane channel-agent-watch W2: `list --all` — the account's directory names a conversation the agent may not
        // read: its TITLE (through the belt), kind, last activity and member COUNT, marked requestable; never a message,
        // never a participant's name
        if (listedDir >= LIST_FOR_MAX) { moreRequestable++; continue; }
        listedDir++;
        out.push(agentRowOf(ctx, rec, en, reach, t));
        continue;
      }
      if (listed >= LIST_FOR_MAX) { more++; continue; }
      listed++;
      out.push(agentRowOf(ctx, rec, en, reach, t, { kept }));
    }
    more += sel.dropped.visible; moreRequestable += sel.dropped.hidden;
    const seen = new Set(out.map((c) => c.adapterId));
    const blind = adapterRecords().adapters.filter((r) => seen.has(r.id) && r.namesReadable && r.namesReadable.ok === false).map((r) => r.label || r.id);
    const dead = adapterRecords().adapters.filter((r) => seen.has(r.id) && signinDead(r)).map((r) => r.label || r.id);   // lane channel-reauth-visible
    // row B-5ab4 unit one: the boundary of the next page — the last conversation listed, while more stand after it
    const lastListed = out.filter((c) => c.level !== 'requestable').pop();
    const nextOf = more > 0 && lastListed ? { next: lastListed.key } : {};
    if (blind.length || dead.length) return { ok: true, conversations: out, more, moreRequestable, max: LIST_FOR_MAX, ...nextOf, ...namesNoteOf(blind), ...signinNoteOf(dead), ...archiveNoteOf(ctx) };
    return { ok: true, conversations: out, more, moreRequestable, max: LIST_FOR_MAX, ...nextOf, ...archiveNoteOf(ctx) };
  }
  /** B-f37d C4d (主开发 r9231 (7)): ONE MAKER for a row of an agent's list — a hot row and an older one alike (the same fields, the
   *  title through the same belt; an older row adds `older: true`, its entry made by the engine's coldEntryOf). `reach.level` hidden =
   *  a directory row the agent may REQUEST (its title, kind, last activity and member count — never a message, never a name). */
  function agentRowOf(ctx, rec, en, reach, t, { older = false, kept } = {}) {
    const mark = older ? { older: true } : {};
    if (reach.level === 'hidden') {
      // lane channel-agent-watch W2: `list --all` — the account's directory names a conversation the agent may not
      // read: its TITLE (through the belt), kind, last activity and member COUNT, marked requestable; never a message,
      // never a participant's name
      const members = String(en.participants || '').split(',').map((x) => x.trim()).filter(Boolean).length;
      return { key: agentId(en.key), adapterId: en.adapterId, adapter: rec.label || rec.id, id: agentId(en.id), title: agentTitle(en, en.id), kind: en.kind, level: 'requestable', directory: true, lastAt: en.lastAt || null, members: members || null, ...mark };
    }
    {
      const c = registry.capsOf(rec.kind);
      const who = sendIdentityFor(rec, en, t);
      // R4: THE TWO FACTS SEPARATELY — the caller's access in effect here
      // (the finest grain naming it or its group; its authority clamped) and
      // whether a watcher of its wakes it
      const effL = effectiveFor(en);
      const acc = effL ? effL.access.filter((x) => F.rowNames(x.row, ctx, en)) : [];
      const wat = effL ? effL.watchers.filter((x) => F.rowNames(x.watcher, ctx, en)) : [];
      const sendsL = (acc.length || CG.anyPlace()) && maySendBy(ctx, effL, en, authorityCapsFor(rec, en, t));
      const byTeam = acc.length ? null : teamRowsFor(ctx, en)[0] || null;   // row B-5418: no line of a list, and it may write here all the same
      const authority = acc.length || byTeam ? (sendsL ? 'send' : 'draft') : null;
      return {
        key: agentId(en.key), adapterId: en.adapterId, adapter: rec.label || rec.id, id: agentId(en.id), title: agentTitle(en, en.id), kind: en.kind,   // verify r1 F2: the title through the belt; r3 F6: the key + id
        level: reach.level, unread: en.unread || 0, lastAt: en.lastAt || null, polledAt: laneOf(en).lastPollAt || null,
        canSend: !!who.as, sendWhy: who.why, sendAs: who.as, identityMarking: c.identityMarking,
        // lane account-policy-door: the effective mode AND where it comes from (account / conversation / vendor default)
        // r11897 S3 (a): a direct held for want of an audience, where the caller holds a send row, is read AT ITS NEXT REPLY and
        // may then go at once (`policyReadsAtSend`) — the list says so, never «the user approves» alone
        ...(() => { const pf = policyFor(rec, en); return { policy: pf.mode, policySource: pf.source, ...(pf.source === 'audience' ? { policyWhy: pf.audienceWhy } : {}), ...(pf.source === 'audience' && pf.audienceWhy === 'unknown' && maySendBy(ctx, effL, en) ? { policyReadsAtSend: true } : {}) }; })(),
        access: acc.length ? { authority, via: acc[0].source, as: acc[0].row.principal.kind } : byTeam ? { authority, via: 'team', as: byTeam.principal.kind } : null,
        watched: wat.length ? { notify: wat[0].watcher.notify, mode: wat[0].watcher.mode, via: wat[0].source, as: wat[0].watcher.principal.kind, delivery: F.deliveryModeOf(wat[0].watcher), setBy: F.watchOriginOf(wat[0].watcher), ...(goneHere(en, wat[0], kept) ? { gone: true } : {}) } : null,   // row B-ea06: `gone` = it is not delivered now
        // the pre-R4 names (a CLI older than this server reads them)
        assigned: acc.length > 0, assignedVia: acc.length ? acc[0].source : null, authority,
        // row B-8e40: null = not known just now, said also where none waits (whether something stands here is told to nobody); `awaitingUnshown` = how many more may be its own and are not shown to be. The CLI says both
        ...(() => { const own = ownDrafts(ctx, proposalsFor(en.key).filter((p) => p.state === 'awaiting-approval')); return own.unread ? { awaiting: null } : { awaiting: own.own.length, ...(own.unshown.length ? { awaitingUnshown: own.unshown.length } : {}) }; })(),
        ...mark,
      };
    }
  }
  /** B-f37d C4d (主开发 r9216 line 5, r9231 (2) (4) (5) (7)): THE AGENTS' LIST OVER OLDER MAIL — the person's list's order and cut.
   *  The archived accounts this agent may know (knowsOlder — an account it can know nothing of is never read and never named), each
   *  read for ONE page of cold lines after the cursor (the store's candidates from memory, the lines on the reader thread's keyed road,
   *  bounded as the person's read: PERSON_MS), each line judged by the agent's reach over the one entry maker's entry — read anew at
   *  every page, never carried in a cursor; THEN the hot page after the same cursor (taken after the read: a thread promoted meanwhile
   *  stands once, as its hot row), merged in FO.pageOrder (newest first, a tie by key) with the one row maker, agentRowOf (older: true).
   *  THE CUT (C4a's r8638): a page never passes a thread it did not try — every row at or below the newest live candidate this request
   *  did not read (the first beyond an account's page; every line of a read that failed or came late) leaves the page.
   *  NUMBERS (r9231 (4)): `more` / `moreRequestable` count only rows this agent was shown or may request; older threads not read are a
   *  plain mark (moreOlder), never the archive's count. THE NEXT PAGE (r9231 (5)): a shown row's key (hot or older); a page whose older
   *  lines were ALL withheld moves to a PLACE (older~account~segment~line: never an id, a title or a time of a withheld thread) and says
   *  so (stretchWithheld) — never the end. No archive known: listFor's answer, byte for byte. */
  const PLACE_RE = /^older~(.{1,200})~(\d{1,9})~(\d{1,9})$/;
  const JUDGE_SLICE = 400;   // C5 unit C (主开发 r9321): the agents' list judges at most this many older lines a turn (the store's PARSE_SLICE)
  const placeToken = (acct, p) => `older~${acct}~${p.seg}~${p.line}`;
  const PLACE_MOVED = { ok: false, code: 'older-place-moved', error: 'the older mail at that place can no longer be read: list again from the start' };   // r9321 F3
  // r9321 F2: a line read that FAILED behind a cursor is said as not read — the archive's own could-not-be-read (the retry class), by name
  const NOT_READ = { ok: false, code: 'archive-unreadable', error: 'the older mail of this account cannot be read now — ask again' };
  /** C4d: ONE page of an account's older lines by ord, bounded by the caller's deadline → {rows, unread} | null (failed or late) */
  const coldLinesOf = (rec, gen, ords) => store.cold.linesAt(rec.id, gen, ords).catch(() => null);
  /** C4d: THE CURSOR of an agent's page over older mail → {cur: {lastAt, key} | null} | {refusal}. A hot key: the release's own test (a
   *  row it may not see or request is no boundary: the uniform not-found); a SHOWN older row's key: its place from memory, its line read
   *  once to judge its reach ANEW (one it may not see now: the uniform not-found); a place: of an account it may know, its line read for
   *  its time and key (its segment no longer in the generation: 410, named; a read that failed: not read, named; a torn one passed); a
   *  time: strictly before it */
  async function coldCursorOf(ctx, K, all, before, beforeAt, reachOf, CA) {
    if (before !== null && before !== undefined && String(before) !== '') {
      const bk = String(before).slice(0, 600), live = store.index.live(), m = PLACE_RE.exec(bk);
      if (m) {
        const rec = K.find((r) => r.id === m[1]);
        if (!rec) return { refusal: ACL.notFound() };   // an account it may not know (now): nothing of it is said
        const at = store.cold.atPlace(rec.id, m[2], m[3]);
        if (!at) return { refusal: PLACE_MOVED };
        const rd = await coldLinesOf(rec, at.gen, [at.ord]);
        if (!rd || !rd.rows.length) {
          // r9321 F2 / F4: its segment found TORN (out of every page now) — the walk passes it: the place's time from memory, every key at
          // that time after it (a stretch's place is the last line its page tried, its tie run read whole); a read that failed: not read
          if (store.cold.tornSeg(rec.id, Number(m[2]))) {
            // C5's follow (主开发 r9483 required 7): INSIDE A LONG RUN «every key at that time» would jump the rest of the run — the place keeps
            // its spot by the order the reader keeps for the run (its key, never handed out); that order gone: the place moved, said so
            if (store.cold.runAt(rec.id, at.lastAt)) {
              const k = await store.cold.runKeyOf(rec.id, at.gen, at.lastAt, at.ord).catch(() => null);
              if (k) return { cur: { lastAt: Number(at.lastAt) || 0, key: k } };
              // r9640 (2): no live line is left at that run's time (its segments torn) — nothing of it is skipped by passing it whole
              return store.cold.runGone(rec.id, at.lastAt) ? { cur: { lastAt: Number(at.lastAt) || 0, key: '\uffff' } } : { refusal: PLACE_MOVED };
            }
            return { cur: { lastAt: Number(at.lastAt) || 0, key: '\uffff' } };
          }
          return { refusal: NOT_READ };
        }
        return { cur: { lastAt: Number(rd.rows[0].lastAt) || 0, key: String(rd.rows[0].key) } };
      }
      if (hasOwnKey(live, bk)) {
        const ben = live[bk], brec = adapterRecords().adapters.find((r) => r.id === ben.adapterId);
        if (!brec || brec.enabled === false) return { refusal: ACL.notFound() };
        if (reachOf(brec, ben).level === 'hidden' && !(all && directoryLists(brec, ben))) return { refusal: ACL.notFound() };
        return { cur: { lastAt: Number(ben.lastAt) || 0, key: bk } };
      }
      const rec = K.find((r) => bk.startsWith(r.id + '/'));
      const p = rec ? store.cold.placeOf(rec.id, bk.slice(rec.id.length + 1), { torn: true }) : null;
      // r9321 F4: a shown row whose segment was found torn since — the walk passes it (its own key, its time from memory)
      if (p && p.torn) return { cur: { lastAt: Number(p.lastAt) || 0, key: bk } };
      const at = p ? store.cold.atPlace(rec.id, p.seg, p.line) : null;
      if (!at) return { refusal: ACL.notFound() };
      const rd = await coldLinesOf(rec, at.gen, [at.ord]);
      const row = rd && rd.rows.length ? rd.rows[0] : null;
      if (!row) return store.cold.tornSeg(rec.id, p.seg) ? { cur: { lastAt: Number(at.lastAt) || 0, key: bk } } : { refusal: NOT_READ };   // r9321 F2: not read is said
      if (String(row.key) !== bk) return { refusal: ACL.notFound() };
      const en = CA.coldEntryOf(rec, row);
      if (!ACL.canSee(reachOf(rec, en).level) && !(all && directoryLists(rec, en))) return { refusal: ACL.notFound() };
      return { cur: { lastAt: Number(row.lastAt) || 0, key: bk } };
    }
    if (beforeAt !== null && beforeAt !== undefined && String(beforeAt) !== '') {
      const ms = Number(beforeAt);
      if (!(Number.isFinite(ms) && ms > 0)) return { refusal: { ok: false, code: 'bad-request', error: '--before-at takes a time in ms' } };
      return { cur: { lastAt: ms, key: '￿' } };   // strictly before the time: every key at it is passed
    }
    return { cur: null };
  }
  async function listColdFor(ctx, args = {}) {
    const { all = false, before = null, beforeAt = null } = args;
    const isPlace = before !== null && before !== undefined && PLACE_RE.test(String(before));
    const release = () => (isPlace ? ACL.notFound() : listFor(ctx, args));
    if (!ctx || ctx.kind !== 'agent') return release();
    let cd = null, CA = null;
    try { cd = engineCtx.coldDoors || null; CA = engineCtx.coldAgent || null; } catch { cd = null; }
    if (!cd || !CA) return release();
    const view = accountViewOf(ctx), reachOf = reachWalkOf(ctx), ruleMay = ruleMayOf(ctx);
    let ownByAcct = null;
    const ownBy = () => ownByAcct || (ownByAcct = ownKeysByAccount());
    let grouped = null;
    const ownOf = (acct) => (grouped || (grouped = ownKeysGrouped())).get(acct) || [];   // C5 unit C: grouped once an ask
    const K = [];
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false || !cd.has(rec)) continue;
      if (!knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all, ownOf })) continue;   // r9231 (2): never read, never named
      const st = cd.coldState(rec);
      if (st.state === 'unread') cd.coldReady(rec);
      const vk = st.verdict ? st.verdict.kind : null;
      if (st.state === 'ready' && vk !== 'held' && vk !== 'adoptable') K.push(rec);
    }
    if (!K.length) return release();
    const cc = await coldCursorOf(ctx, K, all, before, beforeAt, reachOf, CA);
    if (cc.refusal) return cc.refusal;
    const cur = cc.cur;
    // THE READ: each account's page of candidates after the cursor (memory), C4a's cut from the first candidate beyond it (the list is
    // tie-complete at its edge), the lines read at once on the reader thread under ONE deadline
    let cut = -Infinity;
    const reads = [];
    for (const rec of K) {
      const c = store.cold.candidates(rec.id, cur, LIST_FOR_MAX);
      if (!c || (!c.ords.length && !c.run)) continue;
      reads.push({ rec, c, r: null });
    }
    let t = null;
    // C5 unit B (ii): a long run's page FIRST (its order the reader's; after the cursor's key when the cursor stands at its time); more
    // after it: the rows below wait (the key cut); read to its end: the rows below read as ever
    const work = Promise.all(reads.map(async (x) => {
      let hopUnread = 0;
      for (let hop = 0; x.c.run; hop++) {
        x.runRes = await store.cold.runPage(x.rec.id, x.c.gen, x.c.run.at, cur && Number(cur.lastAt) === x.c.run.at ? cur.key : null, LIST_FOR_MAX).catch(() => null);
        if (!x.runRes) return;
        // C5's follow (主开发 r9483 must 2): a run read to its end with nothing of this account after it but the NEXT long run — that run's
        // first page in the same ask (an agent's page holds no cursor that says «from its first key»: an empty page would end the walk)
        if (x.runRes.more || x.runRes.rows.length || x.c.ords.length || !x.c.stop || !x.c.stop.run) break;
        if (hop >= 4) { x.hopCap = x.c.run.at; break; }   // r9640 (2): the bound reached — the page carries a place at this run, never an end
        const c2 = store.cold.candidates(x.rec.id, { lastAt: x.c.stop.at, key: '' }, LIST_FOR_MAX);
        if (!c2 || !c2.run) break;
        hopUnread += x.runRes.unread || 0;
        x.c = c2;
      }
      if (x.runRes && hopUnread) x.runRes = { ...x.runRes, unread: (x.runRes.unread || 0) + hopUnread };
      const take = x.runRes && x.runRes.more ? x.c.ords.filter((o) => o.lastAt > x.c.run.at) : x.c.ords;   // r9483: the cursor's tie above the run read; below it waits
      if (!take.length) { x.r = { rows: x.runRes ? x.runRes.rows : [], unread: x.runRes ? x.runRes.unread : 0 }; return; }
      const r = await coldLinesOf(x.rec, x.c.gen, take.map((o) => o.ord));
      x.r = r && x.runRes ? { rows: [...x.runRes.rows, ...r.rows], unread: r.unread + x.runRes.unread } : r;
    }));
    await Promise.race([work, new Promise((z) => { t = setTimeout(z, CA.PERSON_MS); if (t.unref) t.unref(); })]);
    clearTimeout(t);
    const done = reads.map((x) => x.r);   // what came in time — a read later than the deadline is not waited for
    const live = store.index.live(), vis = [], req = [], tried = [], kcuts = [];
    let unread = false, judged = 0;
    for (let k = 0; k < reads.length; k++) {   // C5 unit C (主开发 r9321): the lines judged in slices — JUDGE_SLICE a turn, a turn between
      const x = reads[k], r = done[k];
      if (!r) { unread = true; for (const o of x.c.ords) if (o.lastAt > cut) cut = o.lastAt; if (x.c.run && x.c.run.at > cut) cut = x.c.run.at; continue; }   // not read: nothing at or below its newest line passes
      if (x.runRes && x.runRes.more) kcuts.push({ at: x.c.run.at, key: x.runRes.lastKey, rec: x.rec });   // C5 unit B (ii): the key cut inside the run
      else if (x.c.stop && x.c.stop.at > cut) cut = x.c.stop.at;   // C5's follow (主开发 r9483 musts 1 and 2): the first time the candidates did not list
      if (r.unread) unread = true;   // a line that cannot be read now: left out (as the person's list), a mark — never a number
      for (const row of r.rows) {
        if (++judged % JUDGE_SLICE === 0) { if (CA.meter) CA.meter.judgeTurns++; await new Promise((z) => setImmediate(z)); }   // C5 unit C: a turn between slices
        if (CA.meter) CA.meter.judged++;
        if (!CA.afterCursor(row, cur)) continue;   // the cursor's tie run is read whole: the rows at or before it leave
        tried.push({ rec: x.rec, row });
        if (hasOwnKey(live, row.key)) continue;   // its hot row stands (the hot page below is taken after this read)
        const en = CA.coldEntryOf(x.rec, row), reach = reachOf(x.rec, en);
        if (ACL.canSee(reach.level)) vis.push({ rec: x.rec, en, reach });
        else if (reach.level !== 'hidden' || (all && directoryLists(x.rec, en))) req.push({ rec: x.rec, en, reach });   // the release's two requestable rows
        // r9231 (1): a withheld line leaves no trace
      }
    }
    // THE HOT PAGE after the same cursor, in the same order — taken AFTER the read
    const hot = listFor(ctx, cur ? { all, afterAt: cur, order: 'page' } : { all, order: 'page' });
    if (!hot || !hot.ok) return hot;
    { const liveNow = store.index.live(); for (const L of [vis, req]) { let w = 0; for (const c of L) if (!hasOwnKey(liveNow, c.en.key)) L[w++] = c; L.length = w; } }   // C5 unit C: a thread made hot while a slice gave the turn back — its hot row (the page just taken) stands, its older line leaves
    // C5 unit C's follow (主开发 r9765 (g)): THE GRANT WINDOW the slices open — every older row going on this page judged ONCE MORE after the
    // last slice (a page is small): its account still listed and on, its reach again; one hidden now leaves and is never counted
    {
      const reach2 = reachWalkOf(ctx), recs = new Map(adapterRecords().adapters.filter((r) => r.enabled !== false).map((r) => [r.id, r])), v2 = [], q2 = [];
      for (const c of [...vis, ...req]) { const rec = recs.get(c.rec.id); if (!rec) continue; const reach = reach2(rec, c.en); if (ACL.canSee(reach.level)) v2.push({ ...c, rec, reach }); else if (reach.level !== 'hidden' || (all && directoryLists(rec, c.en))) q2.push({ ...c, rec, reach }); }
      vis.length = 0; vis.push(...v2); req.length = 0; req.push(...q2);
    }
    if (!tried.length && cut === -Infinity && !kcuts.length && !unread) return { ...hot, archive: { listed: true } };   // nothing older after this cursor
    // THE MERGE in pageOrder; every row at or below the cut leaves the page (counted when the agent may see or request it)
    const t0 = now(), keyOfX = (x) => (x.row ? String(x.row.key) : String(x.c.en.key));
    const byOrder = (p, q) => CA.pageOrder({ lastAt: p.lastAt, key: keyOfX(p) }, { lastAt: q.lastAt, key: keyOfX(q) });
    const pick = (hots, colds) => {
      const xs = [...hots.map((row) => ({ lastAt: Number(row.lastAt) || 0, row })), ...colds.map((c) => ({ lastAt: Number(c.en.lastAt) || 0, c }))].sort(byOrder);
      const keep = [], left = [];
      const kk = (x) => kcuts.every((k) => x.lastAt > k.at || (x.lastAt === k.at && keyOfX(x) <= k.key));   // C5 unit B (ii): the key cuts
      for (const x of xs) (keep.length < LIST_FOR_MAX && x.lastAt > cut && kk(x) ? keep : left).push(x);
      return { keep, left };
    };
    const pv = pick(hot.conversations.filter((x) => x.level !== 'requestable'), vis);
    const pr = pick(hot.conversations.filter((x) => x.level === 'requestable'), req);
    const kept = new Map();   // row B-ea06: goneHere's, for this one page
    const build = (x) => x.row || agentRowOf(ctx, x.c.rec, x.c.en, x.c.reach, t0, { older: true, kept });
    const conversations = [...pv.keep, ...pr.keep].sort(byOrder).map(build);
    const more = (Number(hot.more) || 0) + pv.left.length, moreRequestable = (Number(hot.moreRequestable) || 0) + pr.left.length;
    const moreOlder = cut > -Infinity || kcuts.length > 0;
    const lastVis = pv.keep.length ? pv.keep[pv.keep.length - 1] : null;
    let next = null, stretchWithheld = false;
    if (lastVis && (more > 0 || moreOlder)) next = lastVis.row ? lastVis.row.key : agentId(lastVis.c.en.key);   // a SHOWN row's key
    else if (!lastVis && moreOlder) {
      // C4a's empty page (r8638): the cursor still MOVES — to the last line this read tried above every untried one (its tie run read
      // whole), handed as a PLACE: nothing of a withheld thread
      let low = null;
      for (const x of tried) if (x.row.lastAt > cut && kcuts.every((k) => x.row.lastAt > k.at || (x.row.lastAt === k.at && String(x.row.key) <= k.key)) && (!low || CA.pageOrder(x.row, low.row) > 0)) low = x;
      // C5's follow (主开发 r9483 required 6): a run page whose rows were ALL left out here (dead, or shadowed since its order) tried
      // nothing — the walk moves to the run page's last line (the earliest key cut), as a place too: the earlier of the two
      let k0 = null;
      for (const k of kcuts) if (k.key && (!k0 || CA.pageOrder({ lastAt: k.at, key: k.key }, { lastAt: k0.at, key: k0.key }) < 0)) k0 = k;
      let to = k0 && (!low || CA.pageOrder({ lastAt: k0.at, key: k0.key }, low.row) < 0) ? { acct: k0.rec.id, key: String(k0.key) } : low ? { acct: low.rec.id, key: String(low.row.key) } : null;
      let p = to ? store.cold.placeOf(to.acct, to.key.slice(to.acct.length + 1), { torn: true }) : null;
      // C5's second follow (主开发 r9640 (2)): A HOP BOUND IS NEVER AN END — nothing tried and no key cut, but an account stopped hopping
      // over long runs read to their end: the place of the last hopped run's last line (the next ask goes on from that run)
      if (!p) { const hx = reads.find((x) => x.hopCap != null); if (hx) { const tp = store.cold.runTailPlace(hx.rec.id, hx.hopCap); if (tp) { p = tp; to = { acct: hx.rec.id }; } } }
      if (p) { next = agentId(placeToken(to.acct, p)); stretchWithheld = true; }   // a line piece, as every key the list prints
    }
    const { next: _n, archive: _a, ...rest } = hot;
    return { ...rest, conversations, more, moreRequestable, ...(moreOlder ? { moreOlder: true } : {}), ...(next ? { next } : {}), ...(stretchWithheld ? { stretchWithheld: true } : {}), archive: { listed: true, ...(moreOlder ? { more: true } : {}), ...(unread ? { unread: true } : {}) } };
  }
  /** B-f37d C4a: may a RULE of this principal fit a thread of this account (its pattern rows with grants that apply) — a mark, never a
   *  number (C4d lifts it out of archiveNoteOf: the older search and list ask it too) */
  function ruleMayOf(ctx, ruleIds = CG.ruleIdsWithRows()) {
    return (rec) => { if (!ruleIds.size) return false; for (const pa of rawPatternsOf(rec.id)) if (pa && pa.pattern && ruleIds.has(String(pa.id)) && judgedRuleGrants(pa, '').some((g) => ACL.principalApplies(ctx, g, { adapterId: rec.id }))) return true; return false; };
  }
  /** B-f37d C4d (主开发 r9231 (2)): MAY THIS AGENT KNOW ANYTHING OF AN ACCOUNT's OLDER MAIL — the hot rule's own test first (its view of
   *  the account, the directory, an own row of a HOT thread it may see or request: searchKnowsNothing), then an own row of an OLDER
   *  thread (its copy live in the archive, from memory) it may see or request, then a rule that may fit an older thread. Never decided
   *  from the hot rows alone. An account it can know nothing of gets NO cold read and no word of ours names it. `all: false` (a plain
   *  list): the LIST's own hot rule first (listByAccount's — the account's directory counts only with --all) */
  /** C5 unit C (主开发 r9321): the asker's own conversation keys BY ACCOUNT, built once an ask (each account then reads its own only) */
  function ownKeysGrouped() {
    const by = new Map();
    // r9765 (b), r9879 (4): grouped by the LONGEST known account id that prefixes the key (an id may hold a slash), never by the first
    const ids = new Set(adapterRecords().adapters.map((r) => String(r.id)));
    for (const key of CG.ownConversationKeys()) { if (typeof key !== 'string') continue; const acct = accountOfKey(key, ids); if (!acct) continue; const l = by.get(acct); if (l) l.push(key); else by.set(acct, [key]); }
    return by;
  }
  function knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all = true, ownOf = null } = {}) {
    if (all ? !searchKnowsNothing(ctx, rec, view, reachOf, ownBy) : listKnows(rec, view, reachOf, ownBy)) return true;
    for (const key of (ownOf ? ownOf(rec.id) : CG.ownConversationKeys())) {   // C5 unit C: this account's own keys only, grouped once an ask
      if (typeof key !== 'string' || !key.startsWith(rec.id + '/')) continue;
      const id = key.slice(rec.id.length + 1), pr = store.cold.probe(rec.id, id);
      if (!pr || !pr.live) continue;
      const lv = reachFor(ctx, rec, { key, adapterId: rec.id, id }).level;
      if (ACL.canSee(lv) || ACL.canRequest(lv)) return true;
    }
    return ruleMay(rec);
  }
  /** C4d: a plain list's hot rule (listByAccount's, no directory): the account's answer lets it see or request, a rule's row can apply
   *  (the view null), or a row of its own opens a hot thread to it */
  function listKnows(rec, view, reachOf, ownBy) {
    const v = view(rec);
    if (v === null || v.level !== 'hidden') return true;
    for (const en of ownBy().get(rec.id) || []) if (en.adapterId === rec.id && reachOf(rec, en).level !== 'hidden') return true;
    return false;
  }
  /** B-f37d C4a (主开发 r8567 / r8585 line 9): THE AGENTS' LIST STAYS HOT (its rows, more and next are the release's: no boundary is ever a
   *  cold key) and SAYS THE ARCHIVE APART — a number (the live older threads) only over accounts whose ACCOUNT grain lets this principal
   *  see; an archived account it reaches by a rule only (or one not read yet): a plain mark, no number; no reach, or no archive: no key
   *  at all (the answer is the release's, byte for byte). Never a read: the store's kept counts. */
  function archiveNoteOf(ctx) {
    if (!ctx || ctx.kind === 'user') return {};
    let cd = null;
    try { cd = engineCtx.coldDoors || null; } catch { cd = null; }
    if (!cd) return {};
    const gen = CG.generation(), ruleIds = CG.ruleIdsWithRows();
    const ruleMay = ruleMayOf(ctx, ruleIds);
    let rows = 0, counted = false, marked = false, own = null;
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false || !cd.has(rec)) continue;
      const lv = accountReachOf(ctx, rec.id, gen).level;
      if (ACL.canSee(lv)) {
        const st = cd.coldState(rec);
        if (st.state === 'unread') cd.coldReady(rec);   // r8627: nobody asked yet — the list kicks the read (never awaited), so «being read» is true
        const vk = st.verdict ? st.verdict.kind : null;
        const k = st.state === 'ready' && vk !== 'held' && vk !== 'adoptable' ? store.cold.counts(rec.id) : null;   // the counts' own predicate
        if (k && !(ruleLeavesOut(rec.id) && byShare(ctx, rec.id, lv))) {   // (row B-5418: a rule closes some of them to whoever has the account by a share, and which is not told without their lines: no number)
          // B-f37d C4b (C4a's round, should 1): a thread a conversation-grain row of its own WITHHOLDS from this principal, whose copy is
          // live in the archive (the store's memory: no read), is not in the number — it counts only what the agent may see
          if (!own) own = ownKeysGrouped();   // C5 unit C: the own keys grouped by account once an ask
          let withheld = 0;
          for (const key of new Set([...(own.get(rec.id) || []), ...ACL.keptKeys(ctx, rec.id), ...CG.keptChats(rec.id)])) {
            if (typeof key !== 'string' || !key.startsWith(rec.id + '/')) continue;
            const id = key.slice(rec.id.length + 1), pr = store.cold.probe(rec.id, id);
            if (pr && pr.live && !ACL.canSee(reachFor(ctx, rec, { key, adapterId: rec.id, id }).level)) withheld++;
          }
          rows += Math.max(0, k.live - withheld); counted = true;
        } else marked = true;
      } else if (ruleMay(rec)) marked = true;
    }
    return counted ? { archive: { rows, listed: false } } : marked ? { archive: { listed: false, counted: false } } : {};
  }
  /** B-360d item 4: THE LIST's TIE ORDER for the walk by account — a tie of `lastAt` broken by the rows' PLACES in the index's
   *  own order (the store keeps each kept key's place: channel-store keysKept), as the release's walk over every row broke it */
  const placeBefore = (a, b) => a.place < b.place;
  const keyBefore = (a, b) => String(a.en.key) < String(b.en.key);   // B-f37d C4d: FO.pageOrder's tie (listFor's `order: 'page'`)
  /** B-360d item 4: the list's candidates BY ACCOUNT → true when offered, false (nothing offered) while the per-account map is void */
  function listByAccount(ctx, byId, all, reachOf, sel) {
    const kept = new Map();
    for (const rec of byId.values()) { if (!rec || rec.enabled === false) continue; const k = store.index.keysKept(rec.id); if (!k) return false; kept.set(rec.id, k); }
    const live = store.index.live(), own = CG.ownConversationKeys(), view = accountViewOf(ctx);
    const rowOf = (key) => (hasOwnKey(live, key) ? live[key] : null);
    // a slot is always there for a row the walk offers (every kept key has one); MAX_SAFE_INTEGER is the order of a row it never met
    const offer = (rec, en, reach, key, slot) => { if (reach.level === 'hidden' && !(all && directoryLists(rec, en))) return; sel.offer({ en, rec, reach, key, place: slot ? slot.place : Number.MAX_SAFE_INTEGER }); };
    let odd = null;
    for (const k of kept.values()) { odd = k.odd; break; }
    if (odd) for (const [key, slot] of odd) { const en = rowOf(key), rec = en && byId.get(en.adapterId); if (rec && rec.enabled !== false) offer(rec, en, reachOf(rec, en), key, slot); }
    let ownByAcct = null;   // adapterId → the keys a row of their own names (built once, when an account needs only those)
    const oddN = odd ? odd.size : 0, ownN = own.size;
    for (const [id, k] of kept) {
      const rec = byId.get(id), v = view(rec), places = k.keys;
      if (v === null) {   // a rule's row can apply to the asker here, or the msg-acl account: every row by the release's reader
        for (const [key, slot] of places) {
          if (oddN && odd.has(key)) continue;
          const en = live[key];
          if (en && en.adapterId === id) offer(rec, en, reachOf(rec, en), key, slot);
        }
        continue;
      }
      if (v.level !== 'hidden' || (all && directoryListsAny(rec))) {   // ONE answer for every row no row of its own names
        // THE HOT LOOP (every row of a big account, 主开发 r4520: the box read its one turn at 55 ms): the row's two kept facts (its
        // slot: lastAt, a single chat) decide it — directoryLists' own test with the account's switches read once, and a row below
        // the selector's floor dropped as drops() drops it — so a row is read from the index only when it can be listed; a row of
        // its own is judged by the release's reader. A kept key is always a row of the map (keysKept: never inside an update).
        const dir = all && !msgAclAdapter(rec) ? ACL.directoryOf(rec) : null;
        const dirDm = !!dir && dir.singles === true, dirGroups = !!dir && dir.groups === true, dirSingle = !!dir && dirClassOf(rec) === 'single';   // 主开发 r8849: every row of a 'single'-class account by its single-chats switch
        const hiddenV = v.level === 'hidden', kind = hiddenV ? 'hidden' : 'visible';
        let floor = sel.floor(kind), below = 0;
        places.forEach((slot, key) => {
          if (oddN && odd.has(key)) return;
          if (ownN && own.has(key)) { const en = live[key]; if (en && en.adapterId === id) { offer(rec, en, reachOf(rec, en), key, slot); floor = sel.floor(kind); } return; }
          if (hiddenV && !((dirSingle || slot.dm) ? dirDm : dirGroups)) return;
          if (slot.at < floor) { below++; return; }
          const en = live[key];
          if (!en || en.adapterId !== id) return;
          sel.offer({ en, rec, reach: v, key, place: slot.place });
          floor = sel.floor(kind);
        });
        sel.dropped[kind] += below;
        continue;
      }
      // its answer hides every row and it lists no directory: only the rows a row of their own names can be offered
      if (!ownByAcct) { ownByAcct = new Map(); for (const key of own) { const en = rowOf(key); if (en) { const a = ownByAcct.get(en.adapterId); if (a) a.push(key); else ownByAcct.set(en.adapterId, [key]); } } }
      for (const key of ownByAcct.get(id) || []) { if (oddN && odd.has(key)) continue; const en = rowOf(key); if (en && en.adapterId === id) offer(rec, en, reachOf(rec, en), key, places.get(key)); }   // its slot
    }
    return true;
  }
  /** THE REACH THE HOOK TEACHES ON (lane channels-teach, a fleet user's incident 2026-10-18: a session whose four
   *  accounts were all granted to everyone never learned `vibespace-channels` and read data/channels/ with python).
   *  listFor's own walk and filters, COUNTED — nothing is built: `read` = some conversation `list` would show that the
   *  principal may READ; `request` = only rows it may ASK for (its `requestable` reach, or a title `list --all` shows
   *  from an account directory). Stops at the first readable row: an account granted to everyone is one reachFor; no
   *  reach at all is one reachFor per conversation (2 000 rows: the cost is in the report). An adapter whose module
   *  answers reach with msg-acl (the built-in Agents adapter — other sessions, `vibespace-msg`'s door) is not a channel
   *  the user connected: it never counts. → 'read' | 'request' | null. */
  function reachCountFor(ctx) {
    const recs = new Map();
    for (const r of adapterRecords().adapters) {
      if (!r || r.enabled === false) continue;
      let mod = null; try { mod = registry.get(r.kind); } catch {}
      if (mod && mod.reach === 'msg-acl') continue;
      recs.set(r.id, r);
    }
    if (!recs.size) return null;
    const byAccount = ctx && ctx.kind === 'agent' ? reachCountByAccount(ctx, recs) : undefined;   // B-360d item 4
    if (byAccount !== undefined) return byAccount;
    let request = false;
    const reachOf = reachWalkOf(ctx);
    const live = store.index.live();   // B-f32b: read-only, as listFor; walked by key — the first readable row ends it
    for (const k in live) {
      const en = live[k];
      const rec = en && recs.get(en.adapterId);
      if (!rec) continue;
      const lv = reachOf(rec, en).level;
      if (ACL.canSee(lv)) return 'read';
      if (!request && (ACL.canRequest(lv) || directoryLists(rec, en))) request = true;
    }
    return request ? 'request' : null;
  }
  /** B-360d item 4: the reach count BY ACCOUNT (the answer is a word, never an order: any readable row ⇒ 'read', else any
   *  requestable or directory-listed row ⇒ 'request') → the word, or undefined while the per-account map is void (the release's walk) */
  function reachCountByAccount(ctx, recs) {
    const kept = new Map();
    for (const id of recs.keys()) { const k = store.index.keysKept(id); if (!k) return undefined; kept.set(id, k); }
    const live = store.index.live(), own = CG.ownConversationKeys(), view = accountViewOf(ctx), reachOf = reachWalkOf(ctx);
    let request = false;
    const judge = (rec, en) => {
      const lv = reachOf(rec, en).level;
      if (ACL.canSee(lv)) return true;
      if (!request && (ACL.canRequest(lv) || directoryLists(rec, en))) request = true;
      return false;
    };
    const rowOf = (key) => (hasOwnKey(live, key) ? live[key] : null);
    let odd = null;
    for (const k of kept.values()) { odd = k.odd; break; }
    // the exceptions, each by the release's reader: the rows whose key and account disagree, the rows a row of their own names
    if (odd) for (const key of odd.keys()) { const en = rowOf(key), rec = en && recs.get(en.adapterId); if (rec && judge(rec, en)) return 'read'; }
    for (const key of own) { if (odd && odd.has(key)) continue; const en = rowOf(key), rec = en && recs.get(en.adapterId); if (rec && judge(rec, en)) return 'read'; }
    for (const [id, k] of kept) {
      const rec = recs.get(id), v = view(rec);
      if (v === null) {   // a rule-with-a-row of this account can apply to the asker: every row by the release's reader
        for (const key of k.keys.keys()) { if (own.has(key)) continue; const en = rowOf(key); if (en && en.adapterId === id && judge(rec, en)) return 'read'; }
        continue;
      }
      // the account's answer reaches every row of it no row of its own names: is there one?
      let plain = false;
      for (const key of k.keys.keys()) { if (own.has(key)) continue; const en = rowOf(key); if (en && en.adapterId === id) { plain = true; break; } }
      if (!plain) continue;
      if (ACL.canSee(v.level)) return 'read';
      if (request) continue;
      if (ACL.canRequest(v.level)) { request = true; continue; }
      if (directoryListsAny(rec)) {
        for (const key of k.keys.keys()) { if (own.has(key)) continue; const en = rowOf(key); if (en && en.adapterId === id && directoryLists(rec, en)) { request = true; break; } }
      }
    }
    return request ? 'request' : null;
  }
  /** lane channel-reauth-visible: THE HOOK'S DEAD SIGN-INS — the labels (≤ 3, each ≤ 60 characters) of the accounts whose
   *  sign-in is dead and that hold a conversation this principal may READ (listFor's reach, walked only for a dead
   *  account — none dead ⇒ one pass over the records, no index walk). */
  function signinExpiredFor(ctx) {
    const dead = adapterRecords().adapters.filter((r) => signinDead(r) && !msgAclAdapter(r));
    if (!dead.length) return [];
    const out = [];
    const reachOf = reachWalkOf(ctx);
    const live = store.index.live();
    for (const rec of dead) {
      // B-360d item 4: the hook asks this at every prompt now — the account's kept keys read in place (never a copy of every row);
      // while the per-account map is void (never built whole here), the walk over every row as before B-dfa4 cut 1: slow and right
      const kept = store.index.keysKept(rec.id);
      const rows = kept ? (function* () { for (const k of kept.keys.keys()) yield live[k]; for (const k of kept.odd.keys()) yield live[k]; })() : Object.values(live);
      for (const en of rows) {   // B-dfa4 cut 1: the dead account's own rows
        if (!en || en.adapterId !== rec.id || en.unlistedAt) continue;
        if (ACL.canSee(reachOf(rec, en).level)) { out.push(String(rec.label || rec.id).slice(0, 60)); break; }
      }
      if (out.length >= 3) break;
    }
    return out;
  }
  /** row B-5ab4 unit one (主开发 r6561): AN AGENT PAGES BACKWARDS THROUGH EVERYTHING STORED — read OFF THE LOOP
   *  (store.readPageAsync), with a boundary: `before` = a stored message's id (as the read prints it), or `beforeAt` = a time in
   *  ms; still at most 200 records a call (50 by default). The answer adds `older` (how many records are stored before this page)
   *  and `nextBefore` (the id to ask the next page with, while older ones stand). The grants are asked before the read and again
   *  after its await; a page of older records never moves the «read up to» stamp (only the read of the tail does). Every
   *  record's text toward the agent takes the one belt (withView). */
  async function readForAsync(ctx, adapterId, convId, { limit = 50, since = null, before = null, beforeAt = null, signal = null } = {}) {
    const c0 = convFor(adapterId, convId);
    if (!c0.en || !c0.rec || c0.rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, c0.rec, c0.en).level)) return ACL.notFound();
    const n = Math.min(200, Math.max(1, Number(limit) || 50));
    const msg = before !== null && before !== undefined && String(before) !== '' ? String(before).slice(0, 512) : null;
    const at = msg === null && beforeAt !== null && beforeAt !== undefined && String(beforeAt) !== '' ? Number(beforeAt) : null;
    if (at !== null && !(Number.isFinite(at) && at > 0)) return { ok: false, code: 'bad-request', error: '--before-at takes a time in ms' };
    let pg = null, unread = false, busy = null;
    try { pg = await store.readPageAsync(adapterId, convId, askedApart(adapterId, convId, { limit: n, before: at, beforeMsg: msg, signal })); } catch (e) { if (e && (e.code === 'EPAGESBUSY' || e.code === 'EGONE')) busy = e; else unread = true; }
    // B-dbe2 THE KEPT BODY (主开发 r9001 / r9003): the page's old mails derived from their kept bodies (the engine's local road — no vendor
    // call); the grants are asked again below, after this await too
    // r9135 (3) (4): only the mails this read gives (its `since`, as the reply filters below), the newest first; the read's end ends it
    if (pg && Array.isArray(pg.records) && typeof keptRecordsFor === 'function') pg.records = await keptRecordsFor(adapterId, convId, pg.records, { since, signal });
    // B-54e3: where the page's messages stand and their side lines, waited for BEFORE the grants are asked again
    const facts = pg && Array.isArray(pg.records) ? await pageFacts(c0.rec, convId, pg.records, { by: 'agent' }) : null;
    const c = convFor(adapterId, convId);   // the grants again, after the await — before EVERY reply, «unreadable» too (follow r6617 R5)
    if (!c.en || !c.rec || c.rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, c.rec, c.en).level)) return ACL.notFound();
    if (askerLeft(signal)) return askerLeft(signal);
    if (unread) return { ok: false, code: 'unreadable', error: 'the stored messages of this conversation could not be read right now' };
    if (busy) return { ok: false, code: busy.code === 'EGONE' ? 'gone' : 'pages-busy', error: busy.message };   // row B-5ab4 unit 2b: the walk queue's bound, by name
    if (!pg.found) return { ok: false, code: 'before-not-found', error: 'no stored message with that id in this conversation (--before takes a message id as the read printed it, --before-at a time in ms)' };
    const r = readReply(ctx, c.en, c.rec, adapterId, convId, facts.records, facts, since, msg === null && at === null);
    const oldest = pg.records.length ? pg.records[0] : null;
    // row B-5ab4 unit 2b (主开发 r6700): the next page's boundary is a PLACE — the page's first line's byte offset beside its id — so a
    // walk by the printed lines cannot repeat on an id stored twice (src/channel-store.js idBoundaryOf)
    const place = oldest && oldest.vendorId && pg.firstAt >= 0 && pg.records.length && pg.records[0] === oldest ? `${String(oldest.vendorId)}#p${pg.firstAt.toString(36)}` : (oldest && oldest.vendorId ? String(oldest.vendorId) : '');
    return { ...r, older: pg.older, ...(pg.older > 0 && place ? { nextBefore: agentId(place, 512) } : {}) };
  }
  /** THE ASKER LEFT WHILE ITS ANSWER WAITED (a command ends at its own bound, B-54e3): nothing is handed, so nothing is marked as read by it. */
  const askerLeft = (signal) => (signal && signal.aborted ? { ok: false, code: 'gone', error: 'the page\'s caller is gone' } : null);
  /** An agent's page whose places or side lines could not be told says so, a line each (B-54e3) — never a thread reply that looks like a plain
   *  message, nor the first words of one that was edited since. */
  const unplaced = (facts) => {
    const said = facts ? [
      facts.unknown ? '(where these messages stand — plain, a quoted reply, in a thread — could not be read just now; read again in a moment)' : '',
      facts.unsided ? '(the reactions, edits and recalls of these messages could not be read just now: a text may be older than its last edit; read again in a moment)' : '',
    ].filter(Boolean) : [];
    return said.length ? { placesNote: said.join('\n') } : {};
  };
  /** the ONE answer of a read (readForAsync): the records through the belt, the drafts apart, the conversation's facts; `facts` = what
   *  they are drawn with (the engine's pageFacts); `stamp` = a read of the tail (the agent has now seen up to the newest record) */
  function readReply(ctx, en, rec, adapterId, convId, records, facts, since, stamp) {
    // the read is of the TAIL: whatever `since` filters out, the agent has now seen up to the newest record
    const upTo = records.reduce((m, x) => Math.max(m, Number(x && x.at) || 0), 0);   // the newest time the page holds (row B-5ab4 unit one follow, r6617 R1: a page in stored order may end on an older-dated line; readFor's sorted page: its last record, as before)
    if (since !== null && Number.isFinite(Number(since))) records = records.filter((r) => Number(r.at) > Number(since));
    // lane gmail-draft-not-a-message (fb-9aa1d3bd1e): the account's unsent DRAFTS come after the messages (`kind: 'draft'` — the
    // CLI marks each one), a draft in the Trash is only counted, a draft a later save or send replaced is not served
    const dv = draftsOf(records);
    records = [...dv.messages, ...dv.drafts];
    // R3 (§23): the first screen lists a conversation an agent just read — stamped AFTER the reach check
    // (a hidden read never stamps: the same uniform not-found, no trace), off the answer's path
    // B-574d's read mark (主开发 r15483 (3)): the newest page moves the reader's line; a page of older messages is a PART (the line stays)
    if (stamp) stampAgentRead([en.key], ctx, upTo);
    else if (records.length) stampAgentRead([en.key], ctx);
    // §25: an agent reads `text` — the render tree is for the eye only (never a second copy of the body in its context)
    // lane channel-threads (§5.1 / §6.4): the agent's copy — no tree, the place as words, reactions WITHOUT `by`
    // lane webhook-l3-cli-pair: a webhook path's callers ride the read (who a reply can go to — never a key)
    let callers = null;
    try { const ad = adapterFor(rec); callers = ad && ad.adapter && typeof ad.adapter.callersOf === 'function' ? ad.adapter.callersOf(convId) : null; } catch { callers = null; }
    // verify r1 #13 (int248 r2): a conversation's WAKE BUDGET reaches the agent too (design §6) — ONE header line "path <slug>:
    // N / M wakes this hour (K held)" and, on a record still held (pending), a one-line notice; the caller still hears nothing
    const bv = typeof pathBudgetVerdict === 'function' ? pathBudgetVerdict(rec, convId, en, now()) : { ok: true };
    const heldIds = new Set((Array.isArray(en.pending) ? en.pending : []).map((p) => p && p.record && (typeof p.record === 'string' ? p.record : p.record.id)).filter((x) => typeof x === 'string'));
    const budget = bv.lim ? { used: bv.used, lim: bv.lim, held: heldIds.size, spent: !bv.ok, text: agentId(`path ${convId}: ${bv.used} / ${bv.lim} wakes this hour (${heldIds.size} held)`, 300) } : null;
    const spots = Stretch.spots(en, { on: readsItself(rec, en) }), gapAt = new Map(spots.map((s) => [s.before, Stretch.agentLine(s)]));   // B-7169: message id → the words that stand right before it
    const last = dv.messages.length - 1, end = last < 0 ? null : Stretch.spotAfter(spots, { at: records[last].at, id: records[last].vendorId });   // …and behind the last one, where the page ends inside what is missing
    const heldText = agentId(bv.ok ? 'held — it rides the next wake' : `held — ${bv.why}; it rides the next wake`, 300);
    return { ok: true, conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId), polledAt: laneOf(en).lastPollAt || null }, ...(Array.isArray(callers) ? { callers: callers.map((c) => ({ id: agentId(c.id, 40), name: agentId(c.name, 80), kind: c.kind, delivery: c.delivery, lastCallAt: c.lastCallAt, generation: c.generation })) } : {}), ...(budget ? { budget } : {}), ...unplaced(facts), ...(dv.trashed ? { draftsTrashed: dv.trashed } : {}), ...signinNoteOf(signinDead(rec) ? [rec.label || rec.id] : []), records: withView(rec, records, { convId, agent: true, ...facts }).map((r) => (r && heldIds.has(String(r.id)) ? { ...r, heldText } : r)).map((r, i) => (gapAt.has(String(records[i].vendorId)) ? { ...r, gapBefore: gapAt.get(String(records[i].vendorId)) } : r)).map((r, i) => (end && i === last ? { ...r, gapAfter: Stretch.agentLine(end) } : r)) };   // verify r1 F2: the title through the belt; r3 F6: the key + id
  }
  /**
   * STAMP AN AGENT'S READ (R3 §23 — the owner: "某个agent刚刚读取了的"): `en.
   * agentReads` = one row per principal `{id, kind, name, at, upTo, lineAt?}`
   * (the newest AGENT_READS_MAX principals, the newest read of the page among them: `keptReads`), persisted through the index's ONE
   * door (the debounced flush) and said in ONE PARTIAL broadcast of the rows it
   * moved. Fire-and-forget: the answer never waits for it, a failed write is logged.
   *
   * EVERY DOOR THAT HANDS A CONVERSATION'S CONTENT TO AN AGENT CALLS IT (主开发 r15483 (3)), once the content is handed, never on a
   * refusal: the newest page and an older one (readReply), around a message, a thread, a search (each conversation with a message
   * in the page it handed, no other), an attachment (its route, at the open file: `handed`), a watch's delivery (channels-engine).
   * `upTo` = the newest record of the TAIL the agent read, and only the newest page moves that line. Null = a PART: the row keeps the
   * line and `lineAt`, when it was read (0 = this agent never read the tail; a row with no `lineAt` IS a read of the tail) — `touchView`
   * says the two apart. The same read again inside AGENT_READ_RESTAMP_MS is not news: no write, no broadcast (a read loop is no
   * broadcast loop).
   */
  const AGENT_READS_MAX = 5;
  const AGENT_READ_RESTAMP_MS = 60e3;
  /** `ctx`'s next row on `en`, or null when it is not news */
  function agentReadRow(en, ctx, upTo, t) {
    const mine = (Array.isArray(en.agentReads) ? en.agentReads : []).find((r) => r && r.id === String(ctx.id)) || null;
    const at = Number(mine && mine.at) || 0, lineAt = mine ? tailReadAt(mine) : 0;
    const row = { id: String(ctx.id), kind: ctx.kind || 'agent', name: ctx.name ? String(ctx.name).slice(0, 80) : null, at: t };
    if (upTo === null) return mine && t - at < AGENT_READ_RESTAMP_MS ? null : { ...row, upTo: Number(mine && mine.upTo) || 0, lineAt };
    const line = Number(upTo) || 0;
    return mine && Number(mine.upTo) === line && t - lineAt < AGENT_READ_RESTAMP_MS ? null : { ...row, upTo: line };
  }
  /** the mark never fails its caller: said in one line, by its code */
  const unmarkedRead = (n, err) => log.warn(`[channels] an agent's read of ${n} conversation(s) was not marked: ${(err && (err.code || err.name)) || 'error'}`);
  function stampAgentRead(keys, ctx, upTo = null) {
    if (!ctx || !ctx.id) return;
    let n = 0;
    try {   // BY CONSTRUCTION (主开发 r15673 (4)): a wake has gone and is billed, a page is handed — the first step stands inside its own guard, as the write does
      const t = now(), named = [...new Set(keys)];
      n = named.length;
      const due = named.filter((k) => { const en = store.index.peek(k); return !!en && !!agentReadRow(en, ctx, upTo, t); });
      if (!due.length) return;
      n = due.length;
      const wrote = [];
      Promise.resolve(store.index.update(() => {
        for (const key of due) {
          const i = key.indexOf('/');
          const en = store.index.entry(key.slice(0, i), key.slice(i + 1), { create: false });
          const row = en ? agentReadRow(en, ctx, upTo, t) : null;   // judged again in the write's own turn: another read of it may have landed
          if (!row) continue;
          en.agentReads = keptReads([row, ...(Array.isArray(en.agentReads) ? en.agentReads : []).filter((r) => r && r.id !== row.id)], AGENT_READS_MAX);
          wrote.push(key);
        }
      // the broadcast keeps its own guard (channels-engine notify), so this catch is the write's: what it says was not marked, was not
      })).then(() => { if (wrote.length && !engineCtx.stopped) notify(wrote); }).catch((err) => unmarkedRead(n, err));
    } catch (err) { unmarkedRead(n, err); }
  }
  /**
   * THE AGENT'S THREAD READ (spec §5.1, `GET /api/agent/channels/read?conv=&thread=<msg>`): reach first (the uniform
   * not-found), then the LOCAL fold of that thread — an agent NEVER triggers a thread walk (a vendor call) from a
   * read: a `separate` listing never walked answers `walked:false` and says so; `refresh --thread` is the only door
   * (its floor + the agent's share + the budget). The agent's copy: no tree, the place as words, no `by`.
   */
  async function readThreadFor(ctx, adapterId, convId, msg, { limit = 50, signal = null } = {}) {
    const { en, rec } = convFor(adapterId, convId);
    if (!en || !rec || rec.enabled === false) return ACL.notFound();
    if (!ACL.canSee(reachFor(ctx, rec, en).level)) return ACL.notFound();
    const r = await threadRead(adapterId, convId, msg, { limit, agent: true });
    if (!stillSees(ctx, adapterId, convId)) return ACL.notFound();   // the reach again, after its waits (B-54e3)
    if (askerLeft(signal)) return askerLeft(signal);
    if (!r || !r.ok) return r && (r.code === 'not-supported' || r.code === 'places-unread') ? r : ACL.notFound();
    const th = r.thread || {};
    const recs = r.records || [];
    const spots = Array.isArray(r.gaps) ? r.gaps : [], end = spots.find((s) => s.later), later = end ? Stretch.agentLine(end) : null;   // B-24f6: its later replies are not all here yet
    const gapAt = new Map(spots.filter((s) => !s.later).map((s) => [s.before, Stretch.agentLine(s)]));   // B-7169: …or some between two of them
    if (recs.length) stampAgentRead([en.key], ctx);   // r15483 (3): a thread's messages handed = a part of the conversation read
    return {
      ok: true,
      conversation: { key: agentId(en.key), adapterId, id: agentId(convId), title: agentTitle(en, convId), polledAt: laneOf(en).lastPollAt || null },   // verify r2 F4: the thread READ's title (printed by `read --thread`) through the belt — r1 F2 took the thread REFRESH's; r3 F6: the key + id
      thread: { key: agentId(th.key || null), count: Number(th.count) || 0, lastAt: th.lastAt || null, walked: !!th.walked },   // verify r3 F6: the thread key (printed on the head line) as a line piece
      records: recs.map((x, i) => ({ ...x, ...(gapAt.has(String(x.vendorId)) ? { gapBefore: gapAt.get(String(x.vendorId)) } : {}), ...(later && i === recs.length - 1 ? { gapAfter: later } : {}) })), ...unplaced(r),
      ...(r.code === 'not-a-thread' ? { note: `(${NOT_A_THREAD})` } : spots.length ? (later ? { note: later } : {}) : th.walked ? {} : { note: '(thread not loaded here — the user\'s window loads it; ask again after)' }),
    };
  }
  /** lane account-policy-door: `status <adapter>/<conversation>` = the conversation's EFFECTIVE sending policy and
   *  WHERE it comes from (an agent cannot change it — the owner's doors do); one it cannot see = null (the uniform
   *  not-found of `statusFor`). */
  function convStatusFor(ctx, key) {
    const k = String(key || ''), i = k.indexOf('/');
    if (i <= 0) return null;
    const { en, rec } = convFor(k.slice(0, i), k.slice(i + 1));
    if (!en || !rec || rec.enabled === false || !ACL.canSee(reachFor(ctx, rec, en).level)) return null;
    const pf = policyFor(rec, en);
    return { ok: true, conversation: { key: agentId(en.key), adapterId: en.adapterId, adapter: rec.label || rec.id, title: agentTitle(en, en.id), policy: { mode: pf.mode, source: pf.source, ...(pf.source === 'audience' ? { audienceWhy: pf.audienceWhy } : {}) } } };
  }
  /** The caller's OWN proposals (its conversation's, by what it is called now: row B-8e40), newest first — what `status` and `proposals` read. `note` = what that leaves out, in one line, else none */
  const ownProposals = (ctx) => { const w = ownDrafts(ctx, proposalsFor()), note = engineCtx.draftsNoteOf(w); return { mine: w.own, note: note ? { note } : {} }; };
  /** Own proposals only — somebody else's id is the same uniform not-found. */
  function statusFor(ctx, proposalId = null) {
    const { mine, note } = ownProposals(ctx);
    if (proposalId) {
      const p = mine.find((x) => x.id === proposalId);
      const cv = p ? null : convStatusFor(ctx, proposalId);
      if (cv) return cv;
      if (!p) return engineCtx.notShownOwn(engineCtx.whoseDraft(ctx, proposalsFor().find((x) => x.id === proposalId) || null)) || { ok: false, code: 'not-found', error: 'no such proposal (not found, or not yours)' };
      return { ok: true, proposal: agentProposalView(ctx, p) };
    }
    return { ok: true, proposals: mine.slice(0, 50).map((p) => agentProposalView(ctx, p)), ...note };
  }
  /**
   * lane channels-proposals-recall (agent feedback fb-a91218a6bf: a reply's output cut short lost its proposal id, and
   * nothing listed the pending ones for `withdraw` / `--replaces`): THIS conversation's own proposals as ONE list — the set
   * `status` reads — one row each: id · kind (reply / compose / reaction / recall) · the conversation · a one-line summary
   * · the state · when it was filed. Default = what still awaits the user (what `withdraw` / `--replaces` can take back);
   * `all` = every state. Each row is the drafter's view (`agentProposalView`): a conversation the agent no longer sees
   * keeps its fate only (no title, no summary). The summary is PEER TEXT (a draft the user edited is the user's words; a
   * recall quotes the user's message): through the belt, one line, bounded. The newest PROPOSALS_LIST_MAX, then `more`.
   */
  const PROPOSALS_LIST_MAX = 100;
  const PROPOSALS_PENDING = Object.freeze(['proposed', 'awaiting-approval']);
  const proposalKindOf = (p) => (p.kind === 'reaction' || p.kind === 'recall' ? p.kind : p.compose ? 'compose' : 'reply');
  function proposalSummaryOf(v) {
    if (v.accessRemoved || v.accessUnread) return null;
    if (v.kind === 'reaction' && v.reaction) return `${v.reaction.op === 'remove' ? 'remove the reaction' : 'react'} ${v.reaction.glyph || `:${v.reaction.key}:`} on ${v.reaction.msg}`;
    if (v.kind === 'recall' && v.recall) return `take back the user's message ${v.recall.msg}${v.recall.quote && v.recall.quote.text ? `: "${v.recall.quote.text}"` : ''}`;
    const first = String(v.text || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
    const n = Array.isArray(v.attachments) ? v.attachments.length : 0;
    return `${v.compose ? `to ${(v.compose.to || []).join(', ')} — ${v.compose.subject || ''}: ` : ''}${first || (n ? '(only its files)' : '')}${n ? ` (+${n} file${n === 1 ? '' : 's'})` : ''}`;
  }
  function proposalsListFor(ctx, { all = false } = {}) {
    const { mine, note } = ownProposals(ctx);
    const pending = mine.filter((p) => PROPOSALS_PENDING.includes(p.state));
    const rows = all ? mine : pending;
    const out = rows.slice(0, PROPOSALS_LIST_MAX).map((p) => {
      const v = agentProposalView(ctx, p);
      const s = proposalSummaryOf(v);
      return {
        id: v.id, kind: proposalKindOf(p), state: v.state, at: v.at || null, updatedAt: v.updatedAt || null,
        conversation: `${v.adapterId}/${v.convId || '(new)'}`, title: v.title ? agentText(v.title, { kind: 'line', max: 120 }) : null,
        summary: s ? agentText(s, { kind: 'line', max: 160 }) : null,
        ...(v.accessRemoved ? { accessRemoved: true } : {}), ...(v.accessUnread ? { accessUnread: true, note: v.note } : {}), ...(v.replaces ? { replaces: v.replaces } : {}), ...(v.replacedBy ? { replacedBy: v.replacedBy } : {}),
      };
    });
    return { ok: true, all: !!all, proposals: out, more: Math.max(0, rows.length - out.length), awaiting: pending.length, total: mine.length, max: PROPOSALS_LIST_MAX, ...note };
  }

  // ── the verbs ─────────────────────────────────────────────────────────────
  // R4 (2026-09-27): TWO OPERATIONS PER GRAIN, ACCESS FIRST. `setAccess`
  // writes a grain's ACCESS list (who may see and act, with an authority),
  // `setWatchers` its WATCHERS list (who is woken, and on what). A watcher's
  // principal must hold access at the same grain — refused by name
  // otherwise (`watcher-needs-access`); removing a principal's access removes
  // its watcher in the same write. `setGrain` writes both (and a rule's
  // pattern) in ONE index update. The pre-split single-assignment verbs
  // (`setAssignment` / `setScopeAssignment`) are the COMPATIBILITY WRITE:
  // one principal ⇒ one access row + one watcher row, replacing both lists.
  // Reach follows access: one visible grant per access row (origin
  // `access`) — a conversation's on its entry, the account's in
  // `accountGrants`, a rule's derived at read time — and a removed row takes
  // exactly its own grant with it, never a hand-written one.
  /** Where a grain lives + the two caps `authority:'send'` is checked
   *  against there. `grain` = `{kind:'conversation', convId}` |
   *  `{kind:'account'}` | `{kind:'pattern', id?}` (no id = a NEW rule). */
  function grainSite(adapterId, grain, t = now()) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    const kind = grain && grain.kind;
    if (kind === 'conversation') {
      if (!rec || !known(adapterId, grain.convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
      const key = `${adapterId}/${grain.convId}`;
      const en = store.index.peek(key);
      return { ok: true, rec, kind, key, id: key, convId: grain.convId, caps: authorityCapsFor(rec, en, t), holder: en, scope: { kind: 'conversation', id: key } };
    }
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    const c = registry.capsOf(rec.kind);
    const scopeCaps = { offersSend: (c.sendAs || []).length > 0, sendWhy: (c.sendAs || []).length ? null : 'read-only-adapter', policyRequiresReview: policyRequiresReview(rec, null) };
    if (kind === 'account') return { ok: true, rec, kind, id: adapterId, caps: scopeCaps, holder: accountGrainOf(adapterId), scope: { kind: 'adapter', id: adapterId } };
    if (kind === 'pattern') {
      if (grain.id) {
        const pa = patternById(grain.id);
        if (!pa || pa.adapterId !== adapterId) return { ok: false, code: 'not-found', error: 'no such rule' };
        return { ok: true, rec, kind, id: pa.id, caps: scopeCaps, holder: pa, scope: { kind: 'pattern', id: pa.id } };
      }
      const id = `pa-${t.toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
      return { ok: true, rec, kind, id, caps: scopeCaps, holder: null, isNew: true, scope: { kind: 'pattern', id } };
    }
    return { ok: false, code: 'bad-request', error: 'grain.kind must be conversation|account|pattern' };
  }
  /** The id a watcher's INLINE filter is stored under — minted BEFORE the
   *  validator runs (the 2026-09-26 hotfix: a filtered row carrying its
   *  filter was refused for the very id this request supplies). One per
   *  (grain, principal); a watcher kept by the same principal keeps its id. */
  function inlineFilterIdFor(site, pk, prevWatcher) {
    // r1040: only an INLINE id (one with the bar) is reused — a conversation's own filter (`f-<key>`, its own route) is never written
    // over by a watcher's inline body, nor carried by the record
    if (prevWatcher && prevWatcher.filterId && /^f-/.test(prevWatcher.filterId) && /\|/.test(prevWatcher.filterId)) return prevWatcher.filterId;
    return site.kind === 'conversation' ? `f-${site.key}|${pk}` : `f-${site.kind}-${site.id}|${pk}`;
  }
  const estimateOf = (e, t) => (e && typeof e === 'object' ? { matchedPerDay: Number(e.matchedPerDay) || 0, totalPerDay: Number(e.totalPerDay) || 0, windowDays: Number(e.windowDays) || 7, sampled: !!e.sampled, truncated: !!e.truncated, conversations: Number(e.conversations) || 0, at: t } : null);
  const wakesIn = (list) => (Array.isArray(list) ? list : []).filter((w) => w && typeof w === 'object' && F.deliveryModeOf(w) === 'wake');
  const NOT_HELD = Object.freeze({ held: false, rows: 0, inert: 0, why: null });
  /** r6: ONE stored wake row, said — who it wakes, where it is stored, in effect or inert. → {grain, id, principal, who, where,
   *  inert, words, agentWords} (`words`: «Worker's wake on «Ops» is inert until a person re-grants» — the person's answer).
   *  r8 (A REFUSAL TO AN AGENT CARRIES PEER TEXT ONLY THROUGH THE ONE BELT — the acceptance: the wake gate's 403 quoted the
   *  RAW peer-written conversation title, newlines kept, to a vsst_ caller): `agentWords` = the same sentence with the
   *  conversation's name (a peer's words — THE name ladder) and the principal's name each a LINE piece of the belt
   *  (agentWakeWords — a test-peer-text-census row); the wake gate's refusal (src/routes/channels.js wakeRefused — a caller
   *  that is never the person) says only these. */
  /** THE ONE ACCESS NORMALISER (r9): a write's access list → the rows it STORES (F.validateAccess → cleanPrincipal: a group's
   *  `target` dropped, an id cut at 256; null = []) — setGrain stores with it and the wake gate (wakesBelow) judges with it. */
  const accessVerdict = (list, caps = {}) => F.validateAccess(list === null ? [] : list, caps);
  /** row B-88d0: why a write is refused for one that sleeps, in the words of its row */
  const ASKS_PERSON = 'this write could wake it again, and only the person may do that, on the page';
  const agentWakeWords = (who, where, kind, state) => `${agentText(who, { kind: 'line', max: 120 })}'s wake on «${kind === 'conversation' ? agentText(where, { kind: 'line', max: 80 }) : where}» ${state}`;
  function wakeRowView(adapterId, kind, id, holder, w, inert, how = null) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId) || null;
    const where = kind === 'conversation' ? String((holder && humanNameOf(rec, holder)) || id).slice(0, 80)   // THE name ladder
      : kind === 'pattern' ? `the rule ${F.patternSummary(holder && holder.pattern)}`.slice(0, 100) : `the whole account ${(rec && rec.label) || adapterId}`;
    const who = w.principal.kind === 'everyone' ? 'all agents' : String(w.principal.name || w.principal.id);
    const state = how || (inert ? 'is inert until a person re-grants' : 'lives by this access');
    return { grain: kind, id, principal: pkOf(w.principal), who, where, inert: !!inert, words: `${who}'s wake on «${where}» ${state}`, agentWords: agentWakeWords(who, where, kind, state) };
  }
  /** The conversations of an account that store a notification row (a legacy assignment too) — the rows below its grains. */
  const storingConvs = (adapterId) => store.index.rowsOf(adapterId).filter((en) => en && en.adapterId === adapterId && ((Array.isArray(en.watchers) && en.watchers.length) || (en.assignment && en.assignment.principal)));
  /** EVERY DOOR THAT CAN RE-ACTIVATE AN INERT ROW IS A WAKE DOOR (lane wake-approve-card r6 — 主开发: the r5 promise held only at
   *  the room's reach door: a bare curl / vsst_ `PUT …/adapters/A/access` re-adding Worker made the inert room wake live, and so
   *  did a bare `POST …/patterns {title, access:[Worker]}`). The STORED wake rows BELOW a grain whose state that grain's ACCESS
   *  decides, read by the one reader: the ACCOUNT → every wake row of its rules and conversations that is inert (a grant on the
   *  account makes it live) or lives by the account's access rows (a removal there stops it); a RULE → the same over the
   *  conversations its pattern matches; a rule's NEW match (`pattern` proposed — a new rule, a pattern edit) → the inert rows
   *  there its access (+ the proposed `access`) would make live. Row B-88d0: a row in effect that a wake does not count now
   *  (`asleep`: its member left the group it came by, is left out, or does not run) is held when a wake would count it over
   *  the rows this write leaves; a rule's, too, where it sleeps in a room only (`inRoom`: that room as a wake asks it). `leaves` = what the write says of its grain's access: its lists ({access, except,
   *  removeExcept}, absent: as it stands; {}: it touches none), `none`: the grain's access goes with it; not said, or a list
   *  the writer would refuse: every such row is held. → [wakeRowView]. */
  function wakesBelow(adapterId, grain, { pattern = null, access = null, except, leaves = null } = {}) {
    const kind = grain && grain.kind;
    if (kind !== 'account' && kind !== 'pattern') return [];
    const covers = (rows) => { const keys = F.eligibleKeys({ access: Array.isArray(rows) ? rows : [] }); return (w) => F.eligibleFor(keys, w.principal, w); };
    // r9 (the acceptance's BLOCKER — r8 keyed the RAW body: a group row with a `target` folded into its key, `group:g-x>zz`,
    // so the gate read «covers nothing» while the write stored the cleaned `group:g-x` and an inert billed wake went live
    // with no click): the gate judges the rows the write will STORE — accessVerdict, setGrain's own normaliser. A list the
    // write would refuse proposes nothing provable ⇒ fail-closed (null).
    const av = Array.isArray(access) ? accessVerdict(access) : null;
    const stored = !av ? [] : av.ok ? av.access : null;
    const out = [];
    // a row the grain's access decides: INERT now (a grant there makes it live) or live now and NOT in effect without that
    // access (`wo` — the same read with it left out: a removal there stops it); a row that lives by another grant is not held
    const rowsOf = (gk, id, g, wo, pick) => {
      if (!g) return;
      const alive = new Set((wo ? wo.watchers : []).map((x) => pkOf(x.principal))), site = { kind: gk, id, holder: g.holder, rec: { id: adapterId } }, stands = standsAt(site, g, roster), wakes = wakens(site, g);
      for (const w of wakesIn(g.stored)) {
        const inert = !g.watchers.includes(w), asleep = !inert && !F.COUNTED_STANDS.includes(stands(w)), itself = asleep && wakes(w), inRoom = !inert && !itself && gk === 'pattern' && !!w.via ? inRooms(id, w) : false;
        if (pick(w, inert, !alive.has(pkOf(w.principal)), itself || !!inRoom)) out.push(wakeRowView(adapterId, gk, id, g.holder, w, inert || asleep || !!inRoom, inRoom === 'many' ? `was not looked at in each conversation of its rule, for there are too many. In one of them ${ASKS_PERSON}` : asleep ? `wakes nobody now: its agent does not run, or no access here is known to cover it. T${ASKS_PERSON.slice(1)}` : inRoom ? `wakes nobody now where a conversation's own access, or another rule's, leaves its agent out. There ${ASKS_PERSON}` : null));
      }
    };
    // row B-88d0: this grain as it stands and as the write would leave it, by the writer's own rule (CG.accessAfter)
    const pa = kind === 'pattern' && grain.id ? patternById(grain.id) : null, pv = pattern ? F.validatePattern(pattern) : null, moved = pv && pv.ok ? pv.pattern : null, list = membersNow(), roster = () => list;
    const id = kind === 'account' ? adapterId : grain.id || null, res = kind === 'account' ? CG.RES.account(id) : CG.RES.rule(id || '#new'), own = CG.accessOf(res), said = leaves && leaves.access !== undefined ? accessVerdict(leaves.access) : null;
    const was = { kind, id, pattern: pa ? pa.pattern : null, rows: own }, then = !leaves || (said && !said.ok) ? null : leaves.none ? { ...was, pattern: null, rows: [] } : { ...was, pattern: moved || was.pattern, rows: CG.accessAfter(res, { ...leaves, access: said ? said.access : own }) };
    // …and does it wake one that sleeps there (F.wouldWake)
    const kept = new Map(), wakens = (site, g) => {
      let over = null;
      return (w) => {
        if (!then) return true;
        const [before, after] = over || (over = [siteInheritedOf(site, was), siteInheritedOf(site, then)]);
        return F.wouldWake(w, g.access, { was: before, then: after, except: g.except || [], members: list, lives: readsHere.lives, kept });
      };
    };
    // …or one that sleeps in a room of its rule only: each room is asked by the wake's own functions, over its lists as they are and as the write leaves the account's (roomAsRead);
    // a write that leaves the account's rows, as they concern this agent, as they are moves none (F.sameFor, before any room is listed). More rooms than are looked at, or than
    // ROOMS_HELD_MAX of them for one rule: it may ('many'), and it is held
    let rooms; const readRoom = roomReader(adapterId);
    const inRooms = (rule, w) => {
      if (then && F.sameFor(w, was.rows, then.rows)) return false;
      if (rooms === undefined) rooms = roomsToAsk(adapterId, new Set(patternsOf(adapterId).filter((p) => p.watchers.some((x) => x && x.via)).map((p) => p.id)));
      const its = rooms && rooms.filter((r) => r.rules.has(rule));
      return !its || its.length > ROOMS_HELD_MAX ? 'many' : its.some((r) => {
        const now0 = readRoom(r.en), m = list.find((x) => x.cid === String(w.principal.id));
        if (!then) return !!m && now0.stands(w, rule, m) === 'gone';
        const after = r.after || (r.after = readRoom(r.en, then));
        return F.wouldWake(w, [], { was: now0.rows, then: after.rows, members: list, lives: readsHere.lives, kept, at: `${rule} ${r.key}`, stands: { was: (x) => now0.stands(w, rule, x), then: (x) => after.stands(w, rule, x), turned: now0.has(w, rule) !== after.has(w, rule) } });
      });
    };
    if (kind === 'account') {
      // r8 (the acceptance: one inert conversation wake for Worker made a bare account write that only ADDED a third agent
      // 403): a write that names the account's whole NEW access list (`access` — the access route) holds a row only when it
      // can change that row's reach — an inert row its list would make live, a live one it would stop (the list no longer
      // covers its principal). A write that does not say its list, or that changes the account's exceptions, stays
      // fail-closed: every row whose state the account's access decides
      const next = Array.isArray(access) && except === undefined && stored ? covers(stored) : null;
      const pick = (w, inert, solely, wakes) => wakes || (next ? (inert && next(w)) || (solely && !inert && !next(w)) : inert || solely);
      for (const pa of rawPatternsOf(adapterId)) { const h = patternById(pa.id); rowsOf('pattern', pa.id, readGrainHolder(adapterId, 'pattern', h), readGrainHolder(adapterId, 'pattern', h, { without: { account: true } }), pick); }
      for (const en of storingConvs(adapterId)) rowsOf('conversation', en.id, readGrainHolder(adapterId, 'conversation', en), readGrainHolder(adapterId, 'conversation', en, { without: { account: true } }), pick);
      return out;
    }
    if (grain.id && (!pa || pa.adapterId !== adapterId)) return [];
    const would = stored ? covers([...own, ...stored]) : () => true;
    for (const en of storingConvs(adapterId)) {
      const facts = convFacts(en);
      const now0 = !!(pa && pa.pattern && F.matchConversation(pa.pattern, facts).hit);
      const hits = !!(moved && F.matchConversation(moved, facts).hit);
      if (!now0 && !hits) continue;
      // matched now: an inert row (a grant on the rule makes it live) or one that lives by the rule alone; a NEW match (a new
      // rule, a moved pattern): an inert row its access (+ the proposed) would make live
      rowsOf('conversation', en.id, readGrainHolder(adapterId, 'conversation', en), pa ? readGrainHolder(adapterId, 'conversation', en, { without: { rule: pa.id } }) : null,
        (w, inert, solely, wakes) => wakes || (now0 && (inert || solely)) || (hits && inert && would(w)));
    }
    return out;
  }
  const namesOf = (rows) => rows.slice(0, 3).map((x) => x.words).join('; ') + (rows.length > 3 ? `; and ${rows.length - 3} more` : '');
  const agentNamesOf = (rows) => rows.slice(0, 3).map((x) => x.agentWords).join('; ') + (rows.length > 3 ? `; and ${rows.length - 3} more` : '');   // r8: the belted words (a refusal to a caller that is not the person)
  /** r5: the wake rows stored ON a grain (active or inert) — and a conversation's filter a wake row names. */
  function ownWakes(adapterId, grain) {
    const kind = grain && grain.kind;
    const g = grainReadAt(adapterId, grain);
    if (!g) return NOT_HELD;
    const own = wakesIn(g.stored);
    if (own.length) {
      const views = own.map((w) => wakeRowView(adapterId, kind, kind === 'conversation' ? grain.convId : kind === 'pattern' ? grain.id : adapterId, g.holder, w, !g.watchers.includes(w), g.watchers.includes(w) ? 'is stored here' : null));
      return { held: true, rows: own.length, inert: wakesIn(g.inert).length, why: 'watchers', names: namesOf(views), agentNames: agentNamesOf(views) };
    }
    if (kind === 'conversation' && g.holder.filterId && wakeNamesFilter(adapterId, g.holder.filterId)) return { held: true, rows: 1, inert: 0, why: 'filter', names: 'a wake fires on this conversation\'s saved filter', agentNames: 'a wake fires on this conversation\'s saved filter' };
    return NOT_HELD;
  }
  /** THE GRAIN HOLDS A WAKE (lane wake-approve-card, acceptance round 4 — 主开发: «the person verdict guards every write that
   *  CHANGES WHAT A WAKE FIRES ON, not only the write that creates one»). A grain holds a wake when a notification row stored
   *  ON it delivers as a wake (F.deliveryModeOf: a row that never said reads wake; a digest is a paced wake): every list,
   *  rule and exception written there shapes what that wake fires on or whom it reaches — its access and `except` (who may
   *  see it), its watchers and `watchExcept` (who is woken), a rule's `pattern` (which conversations), an assignment (both
   *  lists), a removal (the wake itself). A conversation's saved filter is held too while ANY wake row names it (a filtered
   *  row's `filterId`). The route asks this BEFORE the write, for EVERY grain it writes, whatever the body says; held ⇒ THE
   *  person verdict (src/routes/channels.js wakeRefused). A grain with no wake stays the agent's to edit.
   *  r5 (主开发: «"held" is a fact about what is STORED on the grain, read by the ONE reader the engine fires with»): the
   *  grain is read by `readGrainHolder` (F.grainAsFired — the access above it included) and EVERY wake row stored on it
   *  counts, active or INERT (its principal's access gone: a write that gives it back — a reach, an access row — makes it
   *  live, so it is a wake write). A webhook PATH (`{kind:'path', convId: slug}`; null = a path not made yet) is a wake grain
   *  too: its options and callers decide which events its conversation gets and its facts (title, participants, kind) are
   *  what a rule matches — held when its conversation holds a wake, or the account, or any rule of the account does (its
   *  own rows: KEPT FAIL-CLOSED in r6 — every path verb rewrites the facts a rule matches over, so whether a rule reaches a
   *  path is decided by the write itself; the refusal names the rule).
   *  r6 (主开发: «every door that can re-activate an inert row is a wake door»): the account and a rule hold the stored wake
   *  rows BELOW them whose state their access decides (wakesBelow — `proposed` = the write's pattern / access: a NEW rule holds
   *  what its access would make live); `{kind:'adapter'}` = any wake row stored anywhere on the account (its on / off switch).
   *  → {held, rows, inert, why, names} (`why` 'watchers' | 'filter' | 'below' | 'account' | 'rule' | 'adapter' | null;
   *  `names` = the rows in words, for the refusal). */
  function wakeHeldAt(adapterId, grain, proposed = {}) {
    const kind = grain && grain.kind;
    if (kind === 'path') {
      const above = [{ kind: 'account' }, ...rawPatternsOf(adapterId).map((pa) => ({ kind: 'pattern', id: pa.id }))];
      for (const g of [...(grain.convId ? [{ kind: 'conversation', convId: grain.convId }] : []), ...above]) {
        const h = ownWakes(adapterId, g);
        if (!h.held) continue;
        if (g.kind === 'conversation') return h;
        if (g.kind === 'account') return { ...h, why: 'account', names: `held by the account's own wake (${h.names}) — edit it on the page`, agentNames: `held by the account's own wake (${h.agentNames}) — edit it on the page` };
        const pa = patternById(g.id);
        const ruleWords = `held by the rule ${pa ? F.patternSummary(pa.pattern) : g.id} — a wake on this account; every path verb rewrites the facts a rule matches, so edit it on the page`;
        return { ...h, why: 'rule', rule: { id: g.id, summary: pa ? F.patternSummary(pa.pattern) : g.id }, names: ruleWords, agentNames: ruleWords };
      }
      return NOT_HELD;
    }
    if (kind === 'adapter') {
      for (const g of [{ kind: 'account' }, ...rawPatternsOf(adapterId).map((pa) => ({ kind: 'pattern', id: pa.id }))]) { const h = ownWakes(adapterId, g); if (h.held) return { ...h, why: 'adapter' }; }
      for (const en of storingConvs(adapterId)) { const h = ownWakes(adapterId, { kind: 'conversation', convId: en.id }); if (h.held) return { ...h, why: 'adapter' }; }
      return NOT_HELD;
    }
    const own = kind === 'pattern' && !grain.id ? NOT_HELD : ownWakes(adapterId, grain);
    if (own.held) return own;
    const below = wakesBelow(adapterId, grain, proposed || {});
    if (below.length) return { held: true, rows: below.length, inert: below.filter((x) => x.inert).length, why: 'below', names: namesOf(below), agentNames: agentNamesOf(below) };
    return NOT_HELD;
  }
  /** r6: every stored wake row of an account and whether it is in effect NOW (the one reader) — a write's before / after. */
  function wakeRowsNow(adapterId) {
    const m = new Map(), list = membersNow(), roster = () => list, rooms = roomReader(adapterId); let its; const every = () => (its === undefined ? (its = roomsToAsk(adapterId)) : its);
    const add = (kind, id, g) => { if (!g) return; const woken = wokenFrom({ kind, holder: g.holder, rec: { id: adapterId } }, g, roster, rooms, every); for (const w of wakesIn(g.stored)) m.set(`${g.grainRes || kind + ':' + id}|${pkOf(w.principal)}`, { kind, id, holder: g.holder, w, live: g.watchers.includes(w) && woken(w) }); };   // row B-88d0: one no wake reaches is no live one; what wokenFrom does not know stays as it says it
    add('account', adapterId, grainReadAt(adapterId, { kind: 'account' }));
    for (const pa of rawPatternsOf(adapterId)) add('pattern', pa.id, grainReadAt(adapterId, { kind: 'pattern', id: pa.id }));
    for (const en of storingConvs(adapterId)) add('conversation', en.id, readGrainHolder(adapterId, 'conversation', en));
    return m;
  }
  /** r6: what a write did to the wakes stored BEFORE it — the rows it made live again (`reactivated`: a person re-granted) and
   *  the rows it left inert (`madeInert`) — said in the answer, never silent. Rows the write itself added are not counted. */
  function wakeReachDiff(adapterId, before) {
    const after = wakeRowsNow(adapterId);
    const reactivated = [], madeInert = [];
    for (const [k, b] of before) {
      const a = after.get(k);
      if (!a || !(a.live === true ? b.live === false : a.live === false && (b.live === true || b.live === 'away'))) continue;   // «live again» of a known change alone; one whose agent is away is inert now where nothing covers it any more; what is not known: nothing is said
      // r9: the answer carries the BELTED words only — the caller may be no person (a bare write the gate let through)
      const v = wakeRowView(adapterId, a.kind, a.id, a.holder, a.w, !a.live, a.live ? 'is live again' : 'is inert now');
      (a.live ? reactivated : madeInert).push({ grain: v.grain, id: v.id, principal: v.principal, inert: v.inert, words: v.agentWords, agentWords: v.agentWords });
    }
    if (!reactivated.length && !madeInert.length) return null;
    return { reactivated, madeInert, said: [reactivated.length ? `this write re-activated ${reactivated.length} wake${reactivated.length === 1 ? '' : 's'} (a billed turn each time it fires): ${namesOf(reactivated)}` : '', madeInert.length ? `${madeInert.length} wake${madeInert.length === 1 ? '' : 's'} left inert: ${namesOf(madeInert)}` : ''].filter(Boolean).join(' · ') };
  }
  /** Does a wake row stored on any grain of this account (active or inert — the one reader) wake on filter `fid`? */
  function wakeNamesFilter(adapterId, fid) {
    const names = (g) => !!g && wakesIn(g.stored).some((w) => w.mode === 'filtered' && w.filterId === fid);
    if (names(grainReadAt(adapterId, { kind: 'account' })) || rawPatternsOf(adapterId).some((pa) => names(grainReadAt(adapterId, { kind: 'pattern', id: pa.id })))) return true;
    for (const x of store.index.rowsOf(adapterId)) {   // B-dfa4 cut 1: this account's rows only
      if (!x || x.adapterId !== adapterId) continue;
      const mentions = (Array.isArray(x.watchers) && x.watchers.some((w) => w && w.filterId === fid)) || (x.assignment && x.assignment.filterId === fid);
      if (mentions && names(readGrainHolder(adapterId, 'conversation', x))) return true;
    }
    return false;
  }
  /**
   * WRITE ONE GRAIN — `patch` = `{access?, watchers?, pattern?}` (an absent
   * key keeps the stored list). Validates the ACCESS list, then every
   * watcher against the resulting access (a watcher whose principal lost its
   * access goes with it), mints inline filter ids first, applies the diff by
   * principal in ONE index update (a kept row keeps its createdAt, its
   * estimate and — a watcher — its pace ledger), writes / removes exactly the
   * reach rows the access diff names, audits every change, clears the wake
   * windows of the watchers that changed, prunes pending hits nobody waits
   * for any more, broadcasts.
   * lane lg-group-parents (B-526c): THE ACT IS APPLIED WHEN ITS GRANTS ROWS LAND — they carry what the index's copy holds (each
   * watcher's settings and its inline filter's body, a rule's account and pattern, the agents' blocks), on disk
   * before the answer (grants-store.js answerAfterLanding: not on disk ⇒ «not saved», and which half stands); the index's copy is applied in memory and written at the index's pace (a stop inside that pace: the
   * boot completes it from the rows — completeGrainActs). A value past the record's bounds is not carried: that act alone
   * waits for the index's disk, as every act did before.
   */
  async function setGrain(adapterId, grain, patch = {}, { by = 'user' } = {}) {
    const t = now();
    const site = grainSite(adapterId, grain, t);
    if (!site.ok) return site;
    if (CG.unread()) return grantsUnread();
    const { rec, kind } = site;
    const reach0 = wakeRowsNow(adapterId);   // r6: the stored wake rows in effect BEFORE — the answer says what this write revived
    // lane grants-unify: the lists as the rows hold them (+ the two rows' left-out members — part of the stamp)
    // lane wake-approve-card r5: read by THE one reader (readGrainHolder: the access above the grain included, as the wake
    // reads it — round 4 read the holder with its own access only: it dropped a rule's watcher whose access is the account's,
    // and this write then deleted the owner's live wake); its INERT rows (stored, not in effect now) are kept by every write
    // that does not name them
    const rd = readGrainHolder(adapterId, kind, site.holder);
    // r1040: THE ACT's STAMP — max(the clock, the grain's newest stamp + 1) over the index's rows (active and inert, a rule's record)
    // AND the record's own (its watch entries, a `cleared` mark, a rule's record): monotonic whatever the clock did — a watch removed
    // and set again inside the pace, an inert row set again, two acts in one millisecond
    const resG = CG.grainResource(kind, kind === 'conversation' ? site.key : site.id);
    const recW = CG.rowOf('channel-watch', resG), recR = kind === 'pattern' ? CG.rowOf('channel-reach', resG) : null;
    const lastOf = (x) => Number(x && (x.updatedAt || x.createdAt)) || 0;
    const recordLast = Math.max(0, ...(recW.to || []).map((e) => Number(e && e.at) || 0), Number(recW.cleared) || 0, Number(recW.rule && recW.rule.at) || 0, Number(recR && recR.rule && recR.rule.at) || 0);
    const stamp = Math.max(t, Math.max(recordLast, ...(rd ? [...rd.stored, ...rd.inert] : []).map(lastOf), kind === 'pattern' ? lastOf(site.holder) : 0) + 1);
    const cur = rd ? { access: rd.access, watchers: rd.watchers, except: rd.except || [], watchExcept: rd.watchExcept || [], pattern: kind === 'pattern' ? site.holder.pattern : null } : { access: [], watchers: [], except: [], watchExcept: [] };
    const p = patch && typeof patch === 'object' ? patch : {};
    for (const f of ['except', 'watchExcept']) if (p[f] !== undefined && p[f] !== null && !Array.isArray(p[f])) return { ok: false, code: 'bad-request', error: `${f} must be a list of the conversations / Task Groups left out` };
    // mirror-193: a dialog's whole-list write carries the STAMP of the lists it drew (`base`); a grain that moved
    // since — a route write its copy had not heard of, another window, an approval — is refused BY NAME and
    // nothing is written (never a newer grant silently replaced). No base (undefined) = the hub's own writer and an agent's watch;
    // null = a body that says none: judged below by what it would give (row B-708a).
    const bv = F.grainBaseVerdict(cur, p.base);
    if (!bv.ok) return bv;
    // the rule itself (a NEW rule needs one; an edit may change it)
    let pattern = site.holder && site.holder.pattern ? site.holder.pattern : null;
    if (kind === 'pattern' && (p.pattern !== undefined || site.isNew)) {
      const pv = F.validatePattern(p.pattern);
      if (!pv.ok) return { ok: false, code: 'bad-pattern', error: pv.error, why: pv.code, rule: pv.kind || null };
      pattern = pv.pattern;
    }
    // ① ACCESS
    let access = cur.access;
    if (p.access !== undefined) {
      const va = accessVerdict(p.access, site.caps);
      if (va.code === 'too-many-rows') CG.store().isFull?.({ door: CG.DOORS.reach, resource: resG });   // (row B-2484: refused here, before the store hears of it)
      if (!va.ok) return { ok: false, code: va.code, error: va.error, ...(va.why ? { why: va.why } : {}), ...(va.principal ? { principal: va.principal } : {}), ...(va.index !== undefined ? { index: va.index } : {}), ...(va.max ? { max: va.max } : {}) };
      const prevA = new Map(cur.access.map((r) => [pkOf(r.principal), r]));
      access = va.access.map((r) => { const pr = prevA.get(pkOf(r.principal)); const same = pr && pr.authority === r.authority; return { ...r, createdAt: pr ? (pr.createdAt || t) : t, updatedAt: same ? (pr.updatedAt || pr.createdAt || t) : t, createdBy: pr ? (pr.createdBy || (/^start\b/.test(by) ? 'user' : by)) : by }; });   // (row B-2484: a start's word names the program of the one it ticks, and is never laid on somebody else's entry, whoever wrote that)
    }
    if (kind === 'pattern' && site.isNew && !access.length) return { ok: false, code: 'bad-access', error: 'a new rule needs at least one agent or group with access', why: 'principal' };
    const granted = new Set(access.map((r) => pkOf(r.principal)));
    // ② WATCHERS — against THIS grain's resulting access
    const prevW = new Map(cur.watchers.map((w) => [pkOf(w.principal), w]));
    let watchers;
    const filterWrites = [];   // [{id, filter, est}]
    // row B-88b4: `one` = a single notification laid beside those that stand (an agent's own watch, an Approve, its taking back): that one alone is judged and written. What stands beside it is
    // no part of the write, so it can refuse nothing, and no refusal names it to the agent that asked. It is itself a notification written now, asked for the access of today, whatever its agent had
    // here before; `back` = what stood before an Approve whose asker had withdrawn it, laid again as it was (or, with `drop`, nothing did): nothing is asked of that one, and no person takes anything away by it (`back.mark`: where one had, before, that stands again with its date)
    if (p.watchers !== undefined || p.one) {
      const inList = p.one ? [p.one] : Array.isArray(p.watchers) ? p.watchers : (p.watchers === null ? [] : p.watchers);
      if (!Array.isArray(inList)) return { ok: false, code: 'bad-watcher', error: 'watchers must be a list', why: 'not-an-object' };
      // mint each inline filter's id first, then validate (hotfix order)
      const minted = inList.map((w0) => {
        const w = w0 && typeof w0 === 'object' ? w0 : w0;
        if (!w || typeof w !== 'object') return w;
        const pk = pkOf(w.principal);
        if (w.filter && w.mode === 'filtered' && pk) return { ...w, filterId: inlineFilterIdFor(site, pk, prevW.get(pk)) };
        return w;
      });
      // lane webhook-l1-server: a conversation with a per-path wake budget defaults an 'all' row to a digest
      const allNotify = site.kind === 'conversation' && site.holder && site.holder.options && Number(site.holder.options.wakesPerHour) > 0 ? 'digest' : null;
      const finerBelow = (w) => { const s = { kind, holder: site.holder, rec }, g = { ...rd, holder: { ...site.holder, pattern }, access, except: Array.isArray(p.except) ? p.except : cur.except }; return finerRowOf(s, g, w, membersNow, finerRows(s, g), true); };   // row B-88b4: may a room below, or another rule, let that one in (the lists' question, over the access as this write leaves it)
      const vw = F.validateWatchers(minted, access, { inherited: siteInheritedOf(site), members: membersNow().map(keptAt(siteThing(site))), allNotify, except: Array.isArray(p.except) ? p.except : cur.except, lives: readsHere.lives, was: p.one ? (p.back ? [p.one] : []) : cur.watchers, finer: kind === 'conversation' ? null : finerBelow });   // the chain's cure (D): + the access list's «除了»; row B-88b4: + what stands   // lane channel-agent-watch W3: access here OR above; notify-rules-r2: or a member of a group that holds it
      if (!vw.ok) return { ok: false, code: vw.code, error: vw.error, ...(vw.why ? { why: vw.why } : {}), ...(vw.principal ? { principal: vw.principal } : {}), ...(vw.index !== undefined ? { index: vw.index } : {}), ...(vw.max ? { max: vw.max } : {}) };
      watchers = [];
      for (let i = 0; i < vw.watchers.length; i++) {
        const w = vw.watchers[i];
        const src = minted[i] || {};
        const pk = pkOf(w.principal);
        if (w.mode === 'filtered') {
          if (src.filter) {
            const fv = F.validateFilter(src.filter);
            if (!fv.ok) return { ok: false, code: 'bad-filter', error: fv.error, why: fv.code, rule: fv.kind || null, principal: w.principal };
            filterWrites.push({ id: w.filterId, filter: fv.filter, est: estimateOf(src.estimateAtSet, t) });
          } else if (!filterFor(w.filterId) && !p.back) return { ok: false, code: 'no-such-filter', error: `filter ${w.filterId} does not exist — save the filter first (or send it inline as \`filter\`)`, principal: w.principal };
        }
        const pw = prevW.get(pk);
        watchers.push({ ...w, createdAt: pw ? (pw.createdAt || t) : t, updatedAt: stamp, createdBy: pw ? (pw.createdBy || by) : by, estimateAtSet: estimateOf(src.estimateAtSet, t) || (pw ? pw.estimateAtSet || null : null), stats: pw && pw.stats ? pw.stats : { wakes: [], hits: [] } });
      }
      if (p.one) { const beside = cur.watchers.filter((w) => !watchers.some((x) => pkOf(x.principal) === pkOf(w.principal))); if (beside.length >= F.MAX_WATCHER_ROWS) return { ok: false, code: 'too-many-rows', error: `a grain holds at most ${F.MAX_WATCHER_ROWS} watchers`, max: F.MAX_WATCHER_ROWS }; watchers = [...beside, ...watchers]; }
    } else {
      // access removed ⇒ its watcher goes too (notification needs access) — unless access ABOVE this grain still holds it (W3)
      const keep = F.eligibleKeys({ access, inherited: siteInheritedOf(site) });
      watchers = cur.watchers.filter((w) => F.eligibleFor(keep, w.principal, w));
    }
    const dropPk = new Set((Array.isArray(p.drop) ? p.drop : []).map(String));
    if (dropPk.size) watchers = watchers.filter((w) => !dropPk.has(pkOf(w.principal)));
    const beforeA = new Set(cur.access.map((r) => pkOf(r.principal)));
    const beforeW = new Set(cur.watchers.map((w) => pkOf(w.principal)));
    const removedA = cur.access.filter((r) => !granted.has(pkOf(r.principal)));
    const addedA = access.filter((r) => !beforeA.has(pkOf(r.principal)));
    const changedW = new Set([...beforeW].filter((pk) => { const nw = watchers.find((w) => pkOf(w.principal) === pk); const ow = prevW.get(pk); return !nw || JSON.stringify({ ...nw, stats: null, updatedAt: null }) !== JSON.stringify({ ...ow, stats: null, updatedAt: null }); }));
    const oldFilterIds = cur.watchers.map((w) => w.filterId).filter(Boolean);
    // r5: a stored row this write does not name stays as it was (inert); a list naming its principal replaces it; the
    // grain CLEARED (an assignment removed: `clear`) takes them too
    // r6 (主开发: «a removal names the STORED row it removes»): `drop` = the principal keys whose STORED row this write removes,
    // inert or not — the agent's own unwatch names its row so (it wrote the rows in effect, its inert row stayed: removed:true,
    // still stored, its slot held, the billed wake live again at the next re-grant)
    const inertKept = p.clear === true ? [] : (rd ? rd.inert : []).filter((w) => !dropPk.has(pkOf(w.principal)) && !watchers.some((nw) => pkOf(nw.principal) === pkOf(w.principal)));
    const droppedInert = p.clear === true ? (rd ? rd.inert : []) : (rd ? rd.inert : []).filter((w) => dropPk.has(pkOf(w.principal)));
    const stored = [...watchers, ...inertKept];
    const empty = !access.length && !stored.length;
    // verify r1 F1: a user's whole-list write that DROPS an agent's own row leaves a mark that agent cannot write over
    // (its `watch` there is refused by name); a row the user writes or approves for that agent here lifts it
    const byUser = !/^agent:/.test(String(by));
    const mark = p.back ? p.back.mark || null : { at: t, by };
    const droppedAgent = byUser && mark && (p.watchers !== undefined || dropPk.size) ? cur.watchers.filter((w) => F.watchOriginOf(w) === 'agent' && !watchers.some((nw) => pkOf(nw.principal) === pkOf(w.principal))) : [];
    const liftBlocks = byUser ? watchers.map((w) => pkOf(w.principal)) : [];
    // lane grants-unify: THE ROWS FIRST — the grain's access row (who may see / act, with the members left out) and its
    // watch row (who its notification may wake) through the ONE writer, all or nothing; a refusal writes nothing
    // anywhere (the index's watcher settings follow only landed rows). An agent's own watch never edits the owner's
    // exceptions (they ride as stored).
    const res = CG.grainResource(kind, kind === 'conversation' ? site.key : site.id);
    // lane lg-group-parents (B-526c): what the rows carry — every inline filter body a stored watcher names (the one this write
    // mints, else the index's), the agents' blocks at this grain as they stand after this write, a rule's record
    const bodies = new Map(filterWrites.map((fw) => [fw.id, fw.filter]));
    addCarriedBodies(bodies, stored);   // r2933: the ONE rule (inline ids only) — the start's heal goes through it too
    const blocksAfter = scopeBlocksOf(site.scope, res);   // r937 (a): the index's and the record's
    for (const pk of liftBlocks) blocksAfter.delete(pk);
    for (const w of droppedAgent) blocksAfter.set(pkOf(w.principal), { at: mark.at, by: mark.by });
    const ruleStamp = kind === 'pattern' ? stamp : t;   // r937 (b) / r1040: the rule record's stamp is the act's
    const carry = { clearedAt: stamp, bodies, blocks: [...blocksAfter].map(([key, v]) => ({ key, ...(v && Number(v.at) > 0 ? { at: Number(v.at) } : {}), ...(v && typeof v.by === 'string' && v.by ? { by: v.by } : {}) })), ...(kind === 'pattern' && pattern ? { rule: { adapterId, pattern, at: ruleStamp } } : {}) };
    // lane held-except-doors: + the exceptions the person's Save NAMES as taken away (one left out unnamed ⇒ except_unnamed);
    // r2: a row this write keeps the stored list of and gives a member BY ITSELF lifts that member's own exception, named
    // (`lift` — the owner's writes always; an agent's own only where no Task Group / All agents entry makes it live)
    if ((p.base === null || bv.unsaid) && !site.isNew) {   // row B-708a: a body that does not say which lists it was read from may take away and gives nothing (a new rule is read from none)
      const old = [...cur.watchers, ...(rd ? rd.inert : [])], after = (f) => (byUser && p[f] !== undefined ? p[f] || [] : undefined);
      const gives = [...(kind === 'pattern' && JSON.stringify(pattern) !== JSON.stringify((site.holder || {}).pattern) ? ['another rule'] : []), ...CG.grainGives(res, { access, watchers: stored, bodies, lift: byUser ? 'always' : 'dormant', except: after('except'), watchExcept: after('watchExcept') }, { access: cur.access, watchers: old, bodies: addCarriedBodies(new Map(), old) })];
      if (gives.length) return { ok: false, code: LS.BASE_NEEDED, error: LS.WORDS[LS.BASE_NEEDED], gives };
    }
    const wr = CG.setGrainRows(res, { ...carry, access, watchers: stored, lift: byUser ? 'always' : 'dormant', ...(byUser && p.except !== undefined ? { except: p.except || [] } : {}), ...(byUser && p.watchExcept !== undefined ? { watchExcept: p.watchExcept || [] } : {}), ...(byUser && Array.isArray(p.removeExcept) ? { removeExcept: p.removeExcept } : {}), ...(byUser && Array.isArray(p.watchRemoveExcept) ? { watchRemoveExcept: p.watchRemoveExcept } : {}) }, by);
    // an agent's own row where the user LEFT IT OUT (beside a Task Group / All agents entry) never lifts the user's exception — refused in the agent's words
    if (!wr.ok && !byUser && wr.code === 'except_conflicts') return { ok: false, code: 'excepted', error: 'the user left you out of this grant here (an exception on the Task Group / All agents row) — only the user can lift it, in Channels (Grant access… / Notify…)' };
    if (!wr.ok) return { ok: false, code: wr.code, error: wr.error };
    const writeIndex = (ix) => {
      if (droppedAgent.length || liftBlocks.length) { const b = ix.agentWatchBlocks && typeof ix.agentWatchBlocks === 'object' ? ix.agentWatchBlocks : (ix.agentWatchBlocks = {}); for (const w of droppedAgent) b[blockKey(site.scope, pkOf(w.principal))] = { at: mark.at, by: mark.by }; for (const pk of liftBlocks) delete b[blockKey(site.scope, pk)]; }
      let holder;
      if (kind === 'conversation') {
        holder = store.index.entry(adapterId, site.convId, { create: false });
        if (!holder) return;
        healP2(holder);
        liftGrainInPlace(ix, holder, 'conversation');
        holder.watchers = stored;   // lane grants-unify: the settings + ledgers; WHO (access, reach, the watch row) is the grants store's
      } else {
        const tbName = kind === 'account' ? 'accountAssignments' : 'patternAssignments';
        const tb = ix[tbName] || (ix[tbName] = {});
        if (empty && kind === 'account') { delete tb[site.id]; holder = null; }
        else {
          holder = tb[site.id] ? liftGrainInPlace(ix, tb[site.id], kind) : (tb[site.id] = { adapterId, scope: { kind, id: site.id }, createdAt: t, createdBy: by });
          holder.adapterId = adapterId; holder.scope = { kind, id: site.id }; holder.updatedAt = kind === 'pattern' ? ruleStamp : t;
          if (kind === 'pattern') { holder.id = site.id; holder.pattern = pattern; }
          holder.watchers = stored;   // lane grants-unify: the access list and the account's reach are the grants store's rows
        }
      }
      for (const fw of filterWrites) { const fp = filtersOf(ix)[fw.id] || null; filtersOf(ix)[fw.id] = { id: fw.id, ...fw.filter, createdAt: fp ? fp.createdAt : t, updatedAt: t, estimateAtSet: fw.est || (fp ? fp.estimateAtSet : null) || null }; }
      // a filter this grain minted and nothing references any more goes
      for (const fid of oldFilterIds) if (/\|/.test(fid) || /^f-(account|pattern)-/.test(fid)) { if (!filterReferenced(ix, fid)) delete filtersOf(ix)[fid]; }
    };
    // lane lg-group-parents (B-526c): the act is on disk in the grants rows — the index's copy is applied now and written at its
    // pace (the boot completes it after a stop); only a value the rows could not carry (`short`) waits for the index's disk
    // r937 MUST 1: a conversation the disk's index does not list yet (its row born inside the pace) — that act keeps the index's
    // durable write before its answer: its journal line carries the conversation's row whole, so a stop never leaves an act whose
    // row the boot's completion cannot find (the save waits only in that window: a conversation the hub met moments ago)
    const unlandedRow = kind === 'conversation' && typeof store.index.landed === 'function' && !store.index.landed(site.key);
    if ((wr.short && wr.short.length) || unlandedRow) await store.index.update(writeIndex, { durable: true });
    else await store.index.update(writeIndex);
    // every changed watcher's wake windows (its held hits stay pending — the
    // new shape delivers them, or the prune below drops the orphans)
    for (const pk of [...changedW, ...droppedInert.map((w) => pkOf(w.principal))]) { clearWakeTimer(kind === 'conversation' ? `${site.key}|${pk}` : `scope:${kind === 'account' ? 'acct' : 'pat'}:${site.id}|${pk}`); }
    await prunePending(adapterId, kind === 'conversation' ? site.key : null);
    const told = [];
    for (const r of removedA) told.push(auditGrant('revoke', r.principal, site, t, by));
    for (const r of addedA) told.push(auditGrant('grant', r.principal, site, t, by));
    for (const pk of changedW) { const nw = watchers.find((w) => pkOf(w.principal) === pk); told.push(store.audit({ kind: 'watch', op: nw ? 'set' : 'unset', principal: (nw || prevW.get(pk)).principal, scope: site.scope, notify: nw ? nw.notify : null, at: t, by })); }
    for (const w of watchers) if (!beforeW.has(pkOf(w.principal))) { told.push(store.audit({ kind: 'watch', op: 'set', principal: w.principal, scope: site.scope, notify: w.notify, at: t, by })); }
    for (const w of droppedInert) { told.push(store.audit({ kind: 'watch', op: 'unset', principal: w.principal, scope: site.scope, notify: w.notify, inert: true, at: t, by })); }
    if (kind === 'conversation') notify([site.convId]); else notify([], { full: true });
    const wakes = wakeReachDiff(adapterId, reach0);   // r6: a person's re-grant that makes inert wakes live is SAID (and audited)
    if (wakes) told.push(store.audit({ kind: 'watch', op: 'reach', scope: site.scope, reactivated: wakes.reactivated.map((x) => `${x.principal}@${x.grain}:${x.id}`), madeInert: wakes.madeInert.map((x) => `${x.principal}@${x.grain}:${x.id}`), at: t, by }));
    const out = { ok: true, ...grainAnswer(rec, site, t), ...(wakes ? { wakes } : {}) };
    await Promise.all(told);   // B-574d (主开发 r15483): the lines stand before the person hears «saved» — owed by name when the disk takes none, the act stands on its own rows
    return out;
  }
  /** lane lg-group-parents (B-526c): an inline filter's id (minted per grain + principal — the same test the grain's own GC reads),
   *  a stored filter's BODY (what validateFilter answers), the agents' blocks at one grain as they stand (pk → {at, by}). */
  const inlineFilterId = (fid) => /\|/.test(fid);   // r1040: the bar marks an inline id — the only bodies the record carries
  /** r2933 (line 575's must) — THE INLINE FILTER BODIES A GRAIN's ROWS CARRY: the save's ONE rule, the start's heal through it too
   *  (never a copy): only an INLINE id's body (the bar) — never a conversation's own filter, which its route edits in the index
   *  alone (a carried copy of it would be put back over the person's later edit at every start). → `bodies` (filled). */
  function addCarriedBodies(bodies, watchers) {
    for (const w of watchers || []) if (w && w.mode === 'filtered' && w.filterId && !bodies.has(w.filterId) && inlineFilterId(w.filterId)) { const f0 = filterFor(w.filterId); if (f0) bodies.set(w.filterId, filterBody(f0)); }
    return bodies;
  }
  const filterBody = (f) => ({ name: f.name || null, match: f.match, rules: f.rules });
  /** The agents' blocks at ONE grain as they stand (pk → {at, by}): the index's table at that scope — a key split at its LAST «|»
   *  (a scope id may hold one: never a sibling scope's key) — AND (r937 (a)) the record's own on the grain's watch row, so neither
   *  a boot's order nor a write served before its completion can lose the person's removal. */
  function scopeBlocksOf(scope, res = null) {
    const b = store.index.table('agentWatchBlocks'), want = `${scope.kind}:${scope.id}`, out = new Map();
    if (b && typeof b === 'object') for (const k of Object.keys(b)) { const i = k.lastIndexOf('|'); if (i > 0 && k.slice(0, i) === want) out.set(k.slice(i + 1), b[k]); }
    for (const x of (res ? CG.rowOf('channel-watch', res).blocks : null) || []) if (!out.has(x.key)) out.set(x.key, { at: x.at || null, by: x.by || 'user' });
    return out;
  }
  /** r937 (a): the person's removal of an agent's own watch at ONE grain — the index's mark, else the record's (never the start order). */
  const ownWatchBlockOf = (scope, res, pk) => agentWatchBlockOf(scope, pk) || (((res ? CG.rowOf('channel-watch', res).blocks : null) || []).find((x) => x.key === pk) || null);
  /* r937 (b) / r1040 — «OLDER» NEVER TRUSTS A CLOCK THAT STEPPED BACK: every grain write stamps its rows with ONE stamp, max(the
     clock, the grain's newest stamp + 1) over the index's rows AND the record's own (setGrain `stamp`) — monotonic per grain, so the
     newer act's stamp is always the greater, whatever the wall clock did; the boot's completion compares those stamps (an index row
     changed outside a grain write, its stamp kept — a migration, an old row's census — is never «corrected» back). An inline filter
     body, which only a grain write writes, is judged by content. */
  /**
   * lane lg-group-parents (B-526c) — THE BOOT COMPLETES A GRAIN WRITE THE STOP CUT SHORT. setGrain's durable half is the grants
   * rows (on disk before the answer); its index copy is written at the index's pace — a stop inside it leaves the rows
   * ahead of the index. Once both are read and before the first pass, every row that CARRIES (a watch entry's settings, a rule's
   * record, the agents' blocks, a `cleared` mark) is read against the index — by each row's MONOTONIC stamp (r937 (b) / r1040: one stamp an act, setGrain `stamp`):
   * a watcher it lacks or holds older, a rule record it lacks or holds with an older pattern; an inline filter it lacks or holds
   * with another body (content — only a grain write writes one); the scope's blocks made the record's (added, and lifted where the record lists none — r937 round lens 2 (c)); an
   * index watcher the row no longer lists REMOVED (a row a removal emptied is kept `cleared` for exactly this — r937 MUST 2).
   * ALL of it in ONE paced update, said in the journal ONCE. A second boot finds nothing. An older record (an entry with no
   * settings, a row with no record) is left exactly as it reads; WHO stays the rows'. A row it cannot complete (its account gone,
   * a conversation the index no longer lists) is said ONCE per version of that row (the index's `grainSkipsSaid` — r937 (c)).
   * → {completed: [words], skipped: [words], newSkips: {resource: stamp}}.
   */
  function grainActsOwed(apply, ix = null, only = null) {   // `only`: the rows of these resources alone (row B-96a4: a deleted group's); null = every row
    const done = [], skipped = [], newSkips = {};
    const accounts = new Set(adapterRecords().adapters.map((r) => r.id));
    const tableOf = (name) => (apply ? (ix[name] && typeof ix[name] === 'object' ? ix[name] : (ix[name] = {})) : (store.index.table(name) || {}));
    const said = store.index.table('grainSkipsSaid') || {};
    const rows = CG.rowsCarrying();
    const ruleOf = new Map(rows.filter((r) => r.rule).map((r) => [r.resource, r.rule])), rulesRead = new Set();
    const stampOf = (row) => Math.max(Number(row.cleared) || 0, ...row.to.map((e) => Number(e.at) || 0), ...((row.rule && [Number(row.rule.at) || 0]) || []));
    const skip = (row, words) => { const st = stampOf(row); if (said[row.resource] === st) return; skipped.push(words); newSkips[row.resource] = st; };
    for (const row of rows) {
      if (only && !only.has(row.resource)) continue;
      const m = /^(account|rule|conversation):(.+)$/.exec(row.resource);
      if (!m) continue;
      const kind = m[1] === 'rule' ? 'pattern' : m[1];
      let aid, convId = null;
      const id = m[2];
      if (kind === 'account') aid = id;
      else if (kind === 'pattern') aid = (ruleOf.get(row.resource) || {}).adapterId || ((store.index.table('patternAssignments') || {})[id] || {}).adapterId;
      else { aid = [...accounts].find((a) => id.startsWith(`${a}/`)); convId = aid ? id.slice(aid.length + 1) : null; }
      if (!aid || !accounts.has(aid)) { skip(row, `${row.resource}: its account is not here`); continue; }
      const scope = kind === 'conversation' ? { kind: 'conversation', id } : kind === 'account' ? { kind: 'adapter', id: aid } : { kind: 'pattern', id };
      const owe = [];
      // the holder: a conversation's index row (never made here — r937 MUST 1: a grain write on a conversation the disk's index did
      // not list kept its durable write, so its row is on disk), the account's record, a rule's record (made from its carried record)
      let holder = null;
      if (kind === 'conversation') holder = apply ? store.index.entry(aid, convId, { create: false }) : (store.index.live()[`${aid}/${convId}`] || null);   // the dry run reads the live row (a boot reads without copying)
      else holder = tableOf(kind === 'account' ? 'accountAssignments' : 'patternAssignments')[id] || null;
      const rec = kind === 'pattern' ? ruleOf.get(row.resource) || null : null;
      if (row.door === DOORS_REACH && !(kind === 'pattern' && rec)) continue;
      if (kind === 'pattern' && rec && !rulesRead.has(id)) {
        rulesRead.add(id);   // a rule's record rides both of its rows: read once
        const pv = F.validatePattern(rec.pattern);
        if (!pv.ok) { skip(row, `rule ${id}: its carried pattern does not read (${pv.code})`); continue; }
        if (!holder) {
          owe.push(`rule ${id} (its record)`);
          if (apply) { holder = tableOf('patternAssignments')[id] = { adapterId: aid, scope: { kind: 'pattern', id }, id, pattern: pv.pattern, createdAt: rec.at || now(), createdBy: 'user', updatedAt: rec.at || now(), watchers: [] }; }
        } else if (Number(rec.at) > Number(holder.updatedAt || 0) && JSON.stringify(holder.pattern) !== JSON.stringify(pv.pattern)) {
          owe.push(`rule ${id} (its pattern)`);
          if (apply) { liftGrainInPlace(ix, holder, 'pattern'); holder.pattern = pv.pattern; holder.updatedAt = rec.at || holder.updatedAt; }
        }
      }
      if (row.door === DOORS_WATCH) {
        const entries = row.to.filter((e) => e.notify === 'wake' || e.notify === 'digest');
        if (!holder && kind === 'conversation') { if (entries.length || (row.blocks && row.blocks.length)) skip(row, `${row.resource}: the index lists no such conversation`); }
        else {
          if (!holder && kind === 'account' && (entries.length || (row.blocks && row.blocks.length))) {
            owe.push(`account ${aid} (its record)`);
            if (apply) holder = tableOf('accountAssignments')[aid] = { adapterId: aid, scope: { kind: 'account', id: aid }, createdAt: now(), createdBy: 'user', updatedAt: now(), watchers: [] };
          }
          if (holder && apply) { if (kind === 'conversation') { healP2(holder); liftGrainInPlace(ix, holder, 'conversation'); } else liftGrainInPlace(ix, holder, kind); if (!Array.isArray(holder.watchers)) holder.watchers = []; }
          const filters = tableOf('filters'), blocks = tableOf('agentWatchBlocks');
          for (const e of entries) {
            const ws = holder && Array.isArray(holder.watchers) ? holder.watchers : [];
            const pk = pkOf(GM_toChannel(e));
            const i = ws.findIndex((w) => w && pkOf(w.principal) === pk);
            const prev = i >= 0 ? ws[i] : null;
            if (!prev || Number(e.at) > Number(prev.updatedAt || prev.createdAt || 0)) {   // r937 (b): by the row's monotonic stamp
              owe.push(`${pk} on ${row.resource} (${prev ? 'its settings' : 'its watcher'})`);
              if (apply && holder) { const nw = CG.watcherOfEntry(e, prev); if (i >= 0) ws[i] = nw; else ws.push(nw); }
            }
            if (e.mode === 'filtered' && e.filterId && e.filter) {
              const f0 = filters[e.filterId];
              if (!f0 || JSON.stringify(filterBody(f0)) !== JSON.stringify(e.filter)) {
                const fv = F.validateFilter(e.filter);
                if (!fv.ok) { skip(row, `filter ${e.filterId}: its carried body does not read (${fv.code})`); continue; }
                owe.push(`filter ${e.filterId}`);
                if (apply) filters[e.filterId] = { id: e.filterId, ...fv.filter, createdAt: f0 ? f0.createdAt : e.at, updatedAt: e.at, estimateAtSet: f0 ? f0.estimateAtSet || null : null };
              }
            }
          }
          // a row that CARRIES was written by a grain write of this release, which lists EVERY row the grain stores (inert ones too)
          // and the grain's whole set of blocks: an index watcher it does not list was REMOVED by that act (the person's Save, an
          // agent's own unwatch; a row it emptied is kept `cleared`) — it goes; the scope's blocks become the record's
          if (holder && Array.isArray(holder.watchers)) {
            const listed = new Set(row.to.map((e) => pkOf(GM_toChannel(e))));
            const gone = holder.watchers.filter((w) => w && w.principal && !listed.has(pkOf(w.principal)));
            for (const w of gone) owe.push(`${pkOf(w.principal)} on ${row.resource} (removed)`);
            if (apply && gone.length) holder.watchers = holder.watchers.filter((w) => !gone.includes(w));
          }
          const want = new Map((row.blocks || []).map((b) => [b.key, b]));
          for (const [pk, b] of want) {
            if (blocks[blockKey(scope, pk)]) continue;
            owe.push(`${pk}'s own watch on ${row.resource} (its block)`);
            if (apply) blocks[blockKey(scope, pk)] = { at: b.at || now(), by: b.by || 'user' };
          }
          // r1040: THE COMPLETION NEVER LIFTS WHAT THE RECORD DID NOT CARRY — only a row that carried the grain's blocks (its list,
          // [] included) lifts; a row written short (blocks past the bound, a key it cannot read) or an older one lifts nothing
          for (const pk of Array.isArray(row.blocks) ? scopeBlocksOf(scope).keys() : []) {
            if (want.has(pk)) continue;
            owe.push(`${pk}'s own watch on ${row.resource} (its block lifted)`);
            if (apply) delete blocks[blockKey(scope, pk)];
          }
        }
      }
      done.push(...owe);
    }
    return { completed: done, skipped, newSkips };
  }
  const DOORS_WATCH = 'channel-watch', DOORS_REACH = 'channel-reach';   // the doors' names (CG is the context's — read at call time only)
  const GM_toChannel = (e) => ({ kind: e.kind === 'conversation' ? 'agent' : e.kind, id: e.kind === 'conversation' ? e.key : e.kind === 'everyone' ? '*' : e.id });
  /** THE BOOT's ONE walk of the owed parts (r937 (e)): the engine's start reads it, then hands the same answer to the completion. */
  const grainActsOwedNow = (only = null) => { try { return grainActsOwed(false, null, only); } catch { return { completed: [], skipped: [], newSkips: {} }; } };   // never a throw into the start
  async function completeGrainActs(owed = grainActsOwedNow()) {
    if (owed.skipped.length) log.warn(`[channels] ${owed.why ? 'a Task Group\'s delete' : 'boot'}: ${owed.skipped.length} carried grain record(s) not completed (said once a version): ${owed.skipped.slice(0, 5).join(' · ')}${owed.skipped.length > 5 ? ` · and ${owed.skipped.length - 5} more` : ''}`);
    const skips = Object.keys(owed.newSkips || {}).length;
    if (!owed.completed.length && !skips) return { completed: [], skipped: owed.skipped };
    let got = null;
    await store.index.update((ix) => {
      got = owed.completed.length ? grainActsOwed(true, ix, owed.only || null) : { completed: [], skipped: [] };
      if (skips) { const t2 = ix.grainSkipsSaid && typeof ix.grainSkipsSaid === 'object' ? ix.grainSkipsSaid : (ix.grainSkipsSaid = {}); Object.assign(t2, owed.newSkips); }
    });
    const n = got.completed.length;
    if (!n) return { completed: [], skipped: owed.skipped };
    log.log(`[channels] ${owed.why ? `a Task Group's delete: ${n} part${n === 1 ? '' : 's'} of the channel index followed the grants record` : `boot: completed ${n} part${n === 1 ? '' : 's'} of the Access dialog's acts the stop cut short (on disk in the grants record, not yet in the channel index)`}: ${got.completed.slice(0, 8).join(' · ')}${n > 8 ? ` · and ${n - 8} more` : ''}`);
    store.auditLater({ kind: 'watch', op: 'complete', parts: got.completed.slice(0, 50), at: now(), by: owed.why ? 'user' : 'boot', ...(owed.why ? { why: owed.why } : {}) });
    notify([], { full: true });
    return { completed: got.completed, skipped: owed.skipped };
  }
  /** row B-96a4 (主开发 r15843 / r15860): A DELETED TASK GROUP LEFT THE CHANNELS' GRANTS ROWS — through the grants store's one writer, no grain
   *  write of this file (src/server/task-groups-wiring.js followGroupDeletes tells it). Its rows are ahead of the index as after a stop, so
   *  the boot's own completion, over those rows ALONE (what another act owes on other rows is its own, or the next start's: round 513), takes the
   *  index's copies of its watchers; then what was kept «for the next turn» of a member only the group
   *  brought is let go, at the accounts those rows are of (`resources`), with the digest windows open for it (`groups` = the deleted
   *  groups' ids; a member's own window is keyed `group:<id>>member`, src/channel-filter.js principalKey) and the inline filters its
   *  watchers alone had; the open Channels windows read again either way. */
  async function groupDeleted(resources = [], groups = []) {
    const only = new Set(resources.map(String)), r = await completeGrainActs({ ...grainActsOwedNow(only), only, why: 'group-deleted' }), its = groups.map((id) => `|${pkOf({ kind: 'group', id })}`);
    for (const key of [...wakeTimers.keys()]) if (its.some((e) => key.endsWith(e) || key.includes(`${e}>`))) clearWakeTimer(key);
    const alone = Object.keys(store.index.table('filters') || {}).filter((fid) => /^f-/.test(fid) && its.some((e) => fid.endsWith(e)));
    if (alone.length) await store.index.update((ix) => { for (const fid of alone) if (!filterReferenced(ix, fid)) delete filtersOf(ix)[fid]; });
    const ids = adapterRecords().adapters.map((x) => x.id), touched = new Set();
    for (const res of resources) {
      const m = /^(account|rule|conversation):(.+?)(?:#(?:request|user))?$/.exec(String(res));
      const aid = !m ? null : m[1] === 'account' ? m[2] : m[1] === 'rule' ? (patternById(m[2]) || {}).adapterId : ids.find((a) => m[2].startsWith(`${a}/`));
      if (aid && ids.includes(aid)) touched.add(aid);
    }
    for (const aid of touched) await prunePending(aid);
    if (!r.completed.length) notify([], { full: true });
    return r;
  }
  /**
   * r2541 (a) / r2548, cured by r2933 — THE HEAL AT A START: a grants row written by an EARLIER release — an ordinary upgrade (no
   * release before this block carries these fields: every watch and rule row arrives without them) or a return to it (its row model
   * keeps six fields: the entry's WHO, never its settings, never the row's `rule` / `blocks`) — takes what this release's own SAVE
   * would carry for it from the channel index's copy, BY THE SAVE's OWN RULES (addCarriedBodies: inline bodies only; CG.carriedOf:
   * every bound), WHO as the row has it, ALL IN ONE WRITE (r3020: every row's change built first, then ONE setMany — a row the store
   * refuses is set aside and said once and the rest handed again at once; one that cannot carry stays as it is, said once). A healed row carries: the next start finds it whole. A row and a copy that DISAGREE are never
   * guessed — THE LATER STAMP OF THE ACT WINS: an entry later than its index watcher is kept as written (its act's settings are not
   * in the index); a carrying row later than the index is the completion's (run first). A watcher the row names that has no
   * settings in the index (one another door added; one whose save a stop cut short before a return) stays bare — nothing invented.
   * A reach row's entries stamp ACCESS grants, never its rule's pattern: a short reach row says nothing of the pattern, so its rule
   * is taken from the index's record (no disagreement to judge). Each «kept» line is said ONCE per version of its row (the index's
   * `grainSkipsSaid`, keyed `heal|door|resource`, its value the row's names and stamps: a second return with another bare entry is
   * said again) — that ledger is never pruned, bounded by the rows. The engine's start waits while its index is held, so the heal
   * never reads an unread index. → {healed: [words], none: [words], later: [words], cannot: [words]}.
   */
  async function healGrainRows() {
    let rows = [];
    try { rows = CG.rowsShort(); } catch { rows = []; }
    const out = { healed: [], none: [], later: [], cannot: [] };
    if (!rows.length) return out;
    const accounts = new Set(adapterRecords().adapters.map((r) => r.id));
    const said = store.index.table('grainSkipsSaid') || {}, newSaid = {};
    const pas = store.index.table('patternAssignments') || {}, aas = store.index.table('accountAssignments') || {};
    const sigOf = (row) => `${Math.max(0, ...row.to.map((e) => Number(e.at) || 0))}|${row.to.map((e) => pkOf(GM_toChannel(e))).sort().join(',')}`;
    // the holder's watchers AS ITS READERS SEE THEM — a pre-split (legacy) record lifted, never reshaped here (a pure read)
    const watchersOf = (holder, kind) => {
      try {
        if (kind === 'conversation') { const legacy = legacyConvAssignment(holder); if (legacy || !Array.isArray(holder.access) || !Array.isArray(holder.watchers)) return F.grainOf({ access: holder.access, watchers: holder.watchers }, legacy).watchers || []; return holder.watchers; }
        const l = F.liftGrainRecord(holder);
        return l && l.rec && Array.isArray(l.rec.watchers) ? l.rec.watchers : (Array.isArray(holder.watchers) ? holder.watchers : []);
      } catch { return Array.isArray(holder.watchers) ? holder.watchers : []; }
    };
    const queue = [], batch = new Map();   // r3020: every row's change, then ONE write
    for (const row of rows) {
      const m = /^(account|rule|conversation):(.+)$/.exec(row.resource);
      if (!m) continue;
      const kind = m[1] === 'rule' ? 'pattern' : m[1], id = m[2];
      let holder = null, scope = null;
      if (kind === 'account') { holder = aas[id] || null; scope = { kind: 'adapter', id }; }
      else if (kind === 'pattern') { holder = pas[id] || null; scope = { kind: 'pattern', id }; }
      else { const aid = [...accounts].find((a) => id.startsWith(`${a}/`)); holder = aid ? store.index.live()[id] || null : null; scope = { kind: 'conversation', id }; }
      const tell = (list, words) => { const key = `heal|${row.door}|${row.resource}`, sig = sigOf(row); if (said[key] === sig) return; list.push(words); newSaid[key] = sig; };
      if (!holder) {   // the channel index holds no copy of this grain: nothing to take — the row stays as written
        if (row.door === DOORS_WATCH) for (const e of row.to) tell(out.none, `${pkOf(GM_toChannel(e))} on ${row.resource} (the channel index holds no copy of this grain)`);
        else if (kind === 'pattern') tell(out.none, `rule ${id} (the channel index holds no copy of its record)`);
        continue;
      }
      const ruleRec = kind === 'pattern' && holder.pattern && holder.adapterId ? { adapterId: holder.adapterId, pattern: holder.pattern, ...(Number(holder.updatedAt) > 0 ? { at: Number(holder.updatedAt) } : {}) } : undefined;
      if (row.door === DOORS_REACH) {
        if (!ruleRec) continue;
        const c = CG.carriedOf(row.resource, { rule: ruleRec });
        if (!c.rule) { tell(out.cannot, `rule ${id} (its pattern is past what a row carries — the row stays as the save itself writes it)`); continue; }
        queue.push({ change: { door: DOORS_REACH, resource: row.resource, to: row.to, except: row.except, rule: c.rule }, healed: `rule ${id} (its record, on its reach row)`, refused: (why) => tell(out.cannot, `rule ${id} (the grants store refused its reach row: ${why})`) });
        continue;
      }
      const ws = watchersOf(holder, kind), take = new Map();
      for (const e of row.to) {
        const pk = pkOf(GM_toChannel(e));
        const w = ws.find((x) => x && x.principal && pkOf(x.principal) === pk) || null;
        if (!w || typeof w.notify !== 'string') { tell(out.none, `${pk} on ${row.resource} (no settings for it in the channel index)`); continue; }
        if ((Number(e.at) || 0) > (Number(w.updatedAt || w.createdAt) || 0)) { tell(out.later, `${pk} on ${row.resource} (the record's act is later than the index's copy)`); continue; }
        take.set(pk, w);
      }
      if (!take.size) continue;
      const blocks = [...scopeBlocksOf(scope)].map(([key, v]) => ({ key, ...(v && Number(v.at) > 0 ? { at: Number(v.at) } : {}), ...(v && typeof v.by === 'string' && v.by ? { by: v.by } : {}) }));
      const c = CG.carriedOf(row.resource, { rule: ruleRec, blocks, bodies: addCarriedBodies(new Map(), [...take.values()]), batch });
      const short = [...c.short];
      let n = 0;
      const to = row.to.map((e) => {
        const w = take.get(pkOf(GM_toChannel(e)));
        if (!w) return e;
        const ne = CG.entryOfWatch(w, c.bodies && w.mode === 'filtered' && w.filterId ? c.bodies.get(w.filterId) || null : null, short);
        if (!ne || typeof ne.notify !== 'string') return e;   // not carried whole (as the save writes it short): the entry stays as it reads
        n++;
        return ne;
      });
      if (!n) {   // r3020 (small): a filter id past its bound is named as that
        // r3194 (2): the filter id judged by the model's ONE rule — the save's own builder, asked once more without the id: carried
        // whole then ⇒ the id is what the row cannot carry
        const idPast = [...take.values()].every((w) => { if (!(w && w.mode === 'filtered' && w.filterId)) return false; const bare = CG.entryOfWatch({ ...w, filterId: null }, null, []); return !!(bare && typeof bare.notify === 'string'); });
        tell(out.cannot, `${row.resource} (${idPast ? "its watchers' filter id is past what a row carries" : 'what its watchers carry is past what a row carries'} — the row stays as the save itself writes it)`);
        continue;
      }
      batch.set(row.resource, to.reduce((t, e) => t + (e && e.filter ? Buffer.byteLength(JSON.stringify(e.filter), 'utf8') : 0), 0));   // r3020: the bodies this one write carries (the index does not see them yet)
      const notCarried = short.map((k) => (k === 'bodies' ? 'the inline filter bodies (past their total bound)' : k === 'blocks' ? "the agents' blocks" : k === 'rule' ? "the rule's record" : `${k}'s settings`));
      queue.push({ change: { door: DOORS_WATCH, resource: row.resource, to, except: row.except, ...(c.blocks ? { blocks: c.blocks } : {}), ...(c.rule ? { rule: c.rule } : {}) },
        healed: `${row.resource} (${n} watcher${n === 1 ? '' : 's'}' settings${c.blocks && c.blocks.length ? `, ${c.blocks.length} block${c.blocks.length === 1 ? '' : 's'}` : ''}${c.rule ? ', its rule' : ''}${notCarried.length ? ` — not carried, as the save would not carry them either: ${notCarried.join(', ')}` : ''})`,
        refused: (why) => tell(out.cannot, `${row.resource} (the grants store refused the row: ${why})`) });
    }
    // r3020 — THE HEAL COSTS ONE WRITE WHEN NOTHING IS REFUSED: every row's change is built first (above) and handed to ONE setMany;
    // a refusal names its row, which is set aside and said once, and the rest are handed again at once (no yield between: a save
    // never lands between two of these writes) — a refusal at the store's check writes nothing, so a refused row costs no write
    if (queue.length) {
      const w = CG.healRows(queue.map((q) => q.change));
      const key = (d, r) => `${d}\u0000${r}`, landed = new Set((w.changed || []).map((x) => key(x.door, x.resource))), refused = new Map((w.refused || []).map((x) => [key(x.door, x.resource), x]));
      for (const q of queue) {
        const k = key(q.change.door, q.change.resource);
        if (refused.has(k)) { const x = refused.get(k); q.refused((x && (x.code || x.error)) || 'refused'); }
        else if (landed.has(k)) out.healed.push(q.healed);   // r3194 (1): «now carries» said only of a row the store CHANGED
      }
    }
    const list = (xs) => `${xs.slice(0, 8).join(' · ')}${xs.length > 8 ? ` · and ${xs.length - 8} more` : ''}`;
    if (out.healed.length) log.log(`[channels] boot: ${out.healed.length} grants row${out.healed.length === 1 ? '' : 's'} written by an earlier release now carr${out.healed.length === 1 ? 'ies' : 'y'} what the channel index holds for ${out.healed.length === 1 ? 'it' : 'them'} (an upgrade, or a return to that release): ${list(out.healed)}`);
    if (out.none.length) log.log(`[channels] boot: ${out.none.length} grants entr${out.none.length === 1 ? 'y keeps' : 'ies keep'} no settings — the channel index holds none to carry (said once): ${list(out.none)}`);
    if (out.later.length) log.log(`[channels] boot: ${out.later.length} grants entr${out.later.length === 1 ? 'y is' : 'ies are'} kept as written — the record's act is later than the index's copy (said once): ${list(out.later)}`);
    if (out.cannot.length) log.warn(`[channels] boot: ${out.cannot.length} grants row${out.cannot.length === 1 ? '' : 's'} not given what ${out.cannot.length === 1 ? 'it carries' : 'they carry'} (said once; the others were): ${list(out.cannot)}`);
    if (Object.keys(newSaid).length) await store.index.update((ix) => { const t2 = ix.grainSkipsSaid && typeof ix.grainSkipsSaid === 'object' ? ix.grainSkipsSaid : (ix.grainSkipsSaid = {}); Object.assign(t2, newSaid); });
    if (out.healed.length) notify([], { full: true });
    return out;
  }
  // B-574d: an act's lines stand here as it is pressed; where the grants store could not put its rows on disk it took back what they gave (grants-store.js takeBack), and the log says that too
  CG?.onNotSaved?.(({ door, resource, by }) => { notify([], { full: true }); return store.audit({ kind: 'acl', op: 'not-saved', door, resource, at: now(), by }); });
  function auditGrant(op, principal, site, t, by) {
    return store.audit({ kind: 'acl', op, principal, scope: site.scope, level: op === 'grant' ? 'visible' : null, origin: 'access', at: t, by });
  }
  /** Does any watcher, conversation filter or rule still name `fid`? Called inside an update with its view `ix`.
   *  B-f37d A3 (主开发 r6646 / r6705): A CHECK THAT ONLY READS DOES NOT MARK THE MAP TOUCHED — the rows are read through the
   *  store's read-only `rows()` (reaching `ix.conversations` through the view made the act's write a WHOLE one, and its
   *  durable answer waited on it); the two rule tables are top-level ones, read through the view as before. */
  function filterReferenced(ix, fid) {
    for (const en of Object.values(store.index.rows() || {})) {
      if (!en) continue;
      if (en.filterId === fid) return true;
      if ((Array.isArray(en.watchers) ? en.watchers : []).some((w) => w && w.filterId === fid)) return true;
      if (en.assignment && en.assignment.filterId === fid) return true;
    }
    for (const tbName of ['accountAssignments', 'patternAssignments']) for (const g of Object.values(ix[tbName] || {})) if (g && ((g.filterId === fid) || (Array.isArray(g.watchers) && g.watchers.some((w) => w && w.filterId === fid)))) return true;
    return false;
  }
  /** A HELD DECISION ENDS WITH ITS RULE (r9 — the acceptance: the set-aside rows sat in the request, outside the prune; after
   *  the rule was removed the card still said 30, Deliver pushed 30 rows into pending for nobody, toasted «they go with its next
   *  delivery» and recorded «delivered»). r10 — 主开发: «"in effect" and "exists" are two facts, read apart» (the acceptance: r9
   *  pruned on «not in effect now», so an All-agents target that merely STOPPED, or a group member not running, lost the owner's
   *  pending decision at the next unrelated write — by anyone, an agent's own next-turn watch included — with the words «the
   *  rule … was removed» while the rule stood). TWO READS:
   *   - heldRuleOf — does the RULE still EXIST: the grain the hits were held on (`held.source`: the account / the rule / the
   *     held conversation's own grain) read AS STORED through THE one reader (readGrainHolder — every row, active or inert; no
   *     roster, no membership, no clock). 'removed' = the grain is gone or no stored row names the watcher (a fan-out item's
   *     ROOT — `everyone:*`, `group:<gid>`; a member's via-row names the agent itself); 'no-access' = its row is stored but
   *     INERT (the grant it lived by was revoked); 'stands' otherwise.
   *   - heldInEffect — can it wake its watcher NOW (the reads the flush takes: storedWatcherFor for a scope digest, wakeEffOf
   *     for a conversation's) — a stopped target, a member not running or out of its group, one left out: not now.
   *  Only a rule that is gone ends the decision (pruneHeld / Deliver); one merely not in effect keeps it open with its rows —
   *  Deliver says why it cannot now, Discard still drops them.
   *  r11 — a rule's REACH is a fact of the rule (主开发: «one fact, one road»).
   *  r12 — THE ONE REACH, PER CONVERSATION (the r11 acceptance: r11 read the held RULE's pattern alone — Worker, watching
   *  through the rule AND the account, lost 30 held messages at the rule's edit while his live hits stayed and a new message
   *  woke him; and per DECISION — a digest over two conversations, the rule narrowed to one, answered «delivered 60», the
   *  other 30 returned to pending and dropped unsaid at the next write): heldReachOf asks, for EACH held conversation, the
   *  live prune's own question — is this watcher still woken here through ANY grain (effectiveFor = effectiveGrants, the
   *  reading wakeEffOf starts from; the roster it adds after — who runs, who is in its group now — is «in effect», read
   *  apart: heldInEffect). heldRuleOf is now the HELD GRAIN's own fact only (for the conversation grain, that
   *  conversation's row) — it names WHY an out-of-reach conversation ended ('not-covered' while the grain stands). */
  function heldRuleOf(r, en = null) {
    const h = (r && r.held) || {};
    const fan = F.fanOfKey(h.pk);
    const root = fan ? fan.root : h.pk;
    const names = (rows) => (Array.isArray(rows) ? rows : []).some((w) => w && pkOf(w.principal) === root);
    const judge = (g) => (!g ? 'removed' : names(g.watchers) ? 'stands' : names(g.stored) ? 'no-access' : 'removed');
    if (h.source === 'account') return judge(readGrainHolder(r.adapterId, 'account', accountGrainOf(r.adapterId)));
    if (h.source === 'pattern') { const pa = h.patternId ? patternById(h.patternId) : null; return judge(pa && pa.adapterId === r.adapterId ? readGrainHolder(r.adapterId, 'pattern', pa) : null); }
    return judge(readGrainHolder(r.adapterId, 'conversation', en));   // a conversation's own row
  }
  /** THE ONE REACH of a held decision, per conversation (r12) → `{kept, out: [{c, rule}], of}`: `kept` = the held
   *  conversations whose watcher (a fan-out item's ROOT) the conversation still wakes through ANY grain — exactly the
   *  watchers whose live hits the prune keeps (effectiveFor, wakeEffOf's first line); `out` = the ones it no longer does,
   *  each with the held grain's fact ('removed' | 'no-access', else 'not-covered'); a conversation the index cannot read is
   *  judged by the held grain alone (never out of reach while it stands); one dropped that holds nothing now is spent (heldSpent —
   *  r13: a dropped entry a later boot re-held is judged again). */
  function heldReachOf(r) {
    const h = (r && r.held) || {};
    const fan = F.fanOfKey(h.pk);
    const root = fan ? fan.root : h.pk;
    const convs = heldConvsOf(r);
    if (!convs.length) { const rule = heldRuleOf(r, null); return { kept: [], out: rule === 'stands' ? [] : [{ c: null, rule }], of: 0 }; }   // no readable entry: the held grain's fact alone (r10)
    const kept = [], out = [];
    for (const c of convs) {
      if (heldSpent(c)) continue;   // r13: a dropped entry that holds rows again is judged again
      const en = store.index.peek(c.key);
      const rule = heldRuleOf(r, en);
      const eff = en ? effectiveFor(en) : null;
      const woken = en ? !!eff && eff.watchers.some((x) => pkOf(x.watcher.principal) === root) : rule === 'stands';   // THE reach: any grain
      if (woken) kept.push(c);
      else out.push({ c, rule: rule === 'stands' ? 'not-covered' : rule });
    }
    return { kept, out, of: convs.length };
  }
  function heldInEffect(r) {
    const h = (r && r.held) || {};
    // r12: a conversation still held (never one dropped) whose watcher a wake reaches NOW through any grain — deliverHeld takes that road
    const wokenNow = () => heldConvsOf(r).some((c) => { if (heldSpent(c)) return false; const eff = wakeEffOf(store.index.peek(c.key)); return !!eff && eff.watchers.some((x) => itemIs(x, h.pk)); });
    if (h.via === 'scope') return !!storedWatcherFor(h.source === 'account' ? accountGrainOf(r.adapterId) : patternById(h.patternId), h.pk) || wokenNow();
    return wokenNow();
  }
  /** Why a held decision ENDS, by its rule's fact (heldRuleOf) — the record's `why` and the words an API answer says (the
   *  client words the `why` itself: foryou-actions settledWords, user-todos-row, the press toast). */
  const HELD_END = Object.freeze({
    removed: Object.freeze({ why: 'watch-removed', words: 'the rule they were held for was removed' }),
    'no-access': Object.freeze({ why: 'access-removed', words: 'the access they were held under was removed' }),
    'not-covered': Object.freeze({ why: 'not-covered', words: 'the rule no longer covers this conversation' }),   // r11: out of the rule's reach
  });
  const heldEndOf = (rule, of = 1) => (rule === 'not-covered' && of > 1 ? { why: 'not-covered', words: `the rule no longer covers its ${of} conversations` } : HELD_END[rule] || HELD_END.removed);   // r12: a digest's every conversation
  /** ONE held decision ENDED by the system because its watcher is woken by NONE of its conversations any more (`why`
   *  'watch-removed' | 'access-removed' | r11 'not-covered'): its rows dropped (releaseAside), the request `denied` by `why`,
   *  the card «… — N messages discarded» (no person mark: nobody decided; r12: N counts a part dropped before, and a digest
   *  over several conversations says how many — `convs`). → the hits it discarded, with a part dropped before | null (it was
   *  no longer open). */
  async function endHeld(r0, why, reach = null) {
    const t = now();
    let touched = null, before = 0;
    await store.index.update((ix) => {
      const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === r0.id);
      if (!r2 || r2.status !== 'open') return;
      r2.status = 'denied'; r2.decidedAt = t; r2.decidedBy = why;
      before = heldDroppedSumOf(r2);   // r15: every part dropped before — a re-held conversation's earlier part included
      touched = releaseAside(r2, false);
      r2.held.n = touched;
    });
    if (touched === null) return null;
    const of = reach && reach.of > 1 ? reach.of : 0;
    store.auditLater({ kind: 'watch', op: 'held-discard', principal: r0.principal, scope: r0.scope, requestId: r0.id, n: touched, at: t, by: 'system', why });
    const what = why === 'access-removed' ? 'the access its watcher lived by' : why === 'not-covered' ? 'the rule\'s reach over its conversation' : 'the rule';
    if (r0.todoId && userTodos && typeof userTodos.get === 'function') {
      try { const it = userTodos.get(r0.todoId); if (it && it.status === 'open') userTodos.resolveAnswered([r0.todoId], 'discarded', { n: touched + before, why, ...(of ? { convs: of } : {}) }); } catch (e) { log.warn(`[channels] ${r0.id}: ${what} is gone and its ${touched} held hit(s) were discarded, but the card could not be closed (${(e && e.message) || e})`); }
    }
    log.log(`[channels] ${r0.id}: ${what} its ${touched} held hit(s) waited for (${(r0.held && r0.held.pk) || '?'}) is gone — discarded, the card says so`);
    return touched + before;   // r12: the decision's whole count (a part dropped before it was said then, and is said again here)
  }
  /** PART of a held decision ends (r12 — THE ONE REACH, per conversation): the conversations its watcher is no longer woken
   *  by (heldReachOf `out`) drop THEIR rows by name, each keeping `dropped {n, why, at}` (spent — never judged again); the
   *  rest stay held, the request open; the card says the new count AND the part («30 messages … — deliver or discard · the
   *  rule no longer covers 1 of 2 conversations — 30 held messages dropped»), audited and journaled. → the hits dropped | null. */
  async function dropHeld(r0, reach) {
    const t = now();
    const ruleOf = new Map(reach.out.map((o) => [o.c.key, o.rule]));
    let n = null, req = null;
    await store.index.update((ix) => {
      const r2 = (Array.isArray(ix.watchRequests) ? ix.watchRequests : []).find((r) => r && r.id === r0.id);
      if (!r2 || r2.status !== 'open') return;
      n = 0;
      for (const c of heldConvsOf(r2)) {
        if (!ruleOf.has(c.key) || heldSpent(c)) continue;
        const k = releaseAside(r2, false, new Set([c.key]));
        c.dropped = { n: (Number(c.dropEarlier) || 0) + k, why: heldEndOf(ruleOf.get(c.key)).why, at: t };   // r13: a re-dropped entry adds up — r15: its earlier part (dropEarlier) back in its count
        delete c.dropEarlier;
        n += k;
      }
      r2.held.n = heldCountOf(r2);
      req = r2;
    });
    if (n === null || !req) return null;
    const drop = heldDroppedOf(req), who = heldWho({ principal: req.principal || {} });
    store.auditLater({ kind: 'watch', op: 'held-discard', principal: r0.principal, scope: r0.scope, requestId: r0.id, n, at: t, by: 'system', why: drop.why, part: { convs: reach.out.map((o) => o.c.key), of: reach.of } });
    if (req.todoId && userTodos && typeof userTodos.reshapeItems === 'function') {
      const day = req.held.since ? OF.when(req.held.since) : 'an unknown date', line = heldLine(req.held.n, who, day, drop, heldDoubtOf(req)), key = heldKey(req.held.n, who, day, drop, heldDoubtOf(req));   // bl-msg B-84b4 r2
      try { userTodos.reshapeItems((it) => { if (it.id !== req.todoId || it.status !== 'open' || it.text === line) return false; it.text = line; if (it.i18n) it.i18n = { ...it.i18n, text: key }; return true; }); } catch {}
    }
    // B-ae8c (r11934): the journal names the watcher by its kind and id (its name is a person's word: the card keeps it)
    log.log(`[channels] ${r0.id}: ${principalRef(req.principal)} is no longer woken by ${reach.out.length} of its ${reach.of} held conversation(s) (${reach.out.map((o) => `${o.c.key} ${o.rule}`).join(', ')}) — their ${n} held hit(s) dropped, the other ${req.held.n} stay held; the card says so`);
    return n;
  }
  async function pruneHeld(adapterId) {
    const gone = [], part = [];
    for (const r of store.index.table('watchRequests') || []) {
      if (!(r && r.kind === 'held' && r.status === 'open' && r.adapterId === adapterId)) continue;
      const reach = heldReachOf(r);
      if (reach.out.length) (reach.kept.length ? part : gone).push({ r, reach });
    }
    for (const g of gone) await endHeld(g.r, heldEndOf(g.reach.out[0].rule).why, g.reach);
    for (const p of part) await dropHeld(p.r, p.reach);
    if (gone.length || part.length) notify([]);
  }
  /** Pending hits wait for a WATCHER; one no watcher in effect names any more
   *  (it was removed, or its principal lost access) would sit in the count
   *  for ever — dropped here, after a grain changed. `onlyKey` narrows the
   *  scan to one conversation (the conversation grain). */
  async function prunePending(adapterId, onlyKey = null) {
    await pruneHeld(adapterId);
    const drop = [];
    // B-43bc: a hit held for a member whose Task Groups are still being READ is not «gone»: its watcher left the live list only because the
    // answer is not read yet: kept until a pass judges it on a read answer. row B-96a4: by the engine's one question (wakeLook): its row
    // still stands, and that read may let it through; or its hits were kept for that read and it is away, for less than a day
    for (const en of store.index.rowsOf(adapterId)) {   // B-dfa4 cut 1: this account's rows only
      if (!en || en.adapterId !== adapterId || (onlyKey && en.key !== onlyKey)) continue;
      const hasTagged = Array.isArray(en.pending) && en.pending.some((x) => x && x.for);
      const hasElided = en.pendingElidedBy && Object.keys(en.pendingElidedBy).length;
      const hasUntagged = (Array.isArray(en.pending) && en.pending.some((x) => x && !x.for)) || Number(en.pendingElided) > 0;
      if (!hasTagged && !hasElided && !hasUntagged) continue;
      const eff = wakeEffOf(en);   // a fan-out target's hits wait only while its conversation runs
      const live = new Set(eff ? eff.watchers.map((x) => pkOf(x.watcher.principal)) : []), look = wakeLook(en, eff);
      const gone = new Set([...(en.pending || []).map((x) => x && x.for).filter(Boolean), ...Object.keys(en.pendingElidedBy || {})].filter((pk) => !live.has(pk) && !look.keeps(pk)));
      if (gone.size || (hasUntagged && !live.size)) drop.push({ key: en.key, gone, untagged: hasUntagged && !live.size });
    }
    if (!drop.length) return;
    await store.index.update(() => {
      const rows = store.index.rows();   // B-dfa4 cut 2 cure: read-only, a touch per row changed (reaching ix.conversations was a whole-map touch: every kept index rebuilt)
      for (const d of drop) {
        const e2 = rows[d.key];
        if (!e2) continue;
        store.index.touch(d.key);
        healP2(e2);
        e2.pending = e2.pending.filter((x) => !(x && ((x.for && d.gone.has(x.for)) || (!x.for && d.untagged))));
        for (const pk of d.gone) delete e2.pendingElidedBy[pk];
        if (d.untagged) e2.pendingElided = 0;
      }
    });
  }
  /** What every grain verb answers: the grain's two lists as the dialogs read
   *  them (+ `assignment`, the pre-split summary a legacy caller reads). */
  function grainAnswer(rec, site, t) {
    if (site.kind === 'conversation') {
      const en = store.index.peek(site.key);
      const g = convGrainOf(en);
      const capsNow = authorityCapsFor(rec, en, t);
      return { grain: { kind: 'conversation', id: site.key }, access: g.access.map((r) => accessRowView(r, capsNow)), watchers: watcherViews({ kind: 'conversation', holder: en }, g, t), except: [...(g.except || [])], watchExcept: [...(g.watchExcept || [])], assignment: assignmentView(rec, en, t) };
    }
    const holder = site.kind === 'account' ? accountGrainOf(rec.id) : patternById(site.id);
    const v = holder ? grainView(rec, holder, t) : null;
    return { grain: { kind: site.kind, id: site.id }, access: v ? v.access : [], watchers: v ? v.watchers : [], except: v ? v.except : [], watchExcept: v ? v.watchExcept : [], assignment: v };
  }
  /** GRANT ACCESS — the first operation: a grain's whole ACCESS list. */
  /** row B-604a: ONE CONVERSATION'S OWN ROW AMONG AN ACCOUNT'S, as its start ticked it (src/server/start-ticks.js), read here and written in this very turn: what the list holds of anybody else stands as it is, and nobody's list
   *  from before comes back with it. One that a person left out of that account stays left out, but where a person gives it now (`over`) → { ok, already? } | a refusal by its code. `accountStands` → of each of `cids`, by one reading, { given, left }: does it stand there, and did a person leave that one out; null: the grants, or that account's own row, cannot be read now (no row is read then, which is no word that somebody took it back) */
  const ownRowsOf = (adapterId, cids) => { const site = grainSite(adapterId, { kind: 'account' }); if (!site.ok) return site; const rd = readGrainHolder(adapterId, 'account', site.holder), access = rd ? rd.access : [], out = (rd && rd.except) || [], agents = (l) => new Set(l.filter((p) => p && p.kind === 'agent').map((p) => String(p.id))), there = agents(access.map((r) => r.principal)), left = new Set([...agents(out), ...out.filter((e) => e && e.kind === 'conversation').map((e) => String(e.key))]); return { ok: true, access, of: cids.map((c) => ({ given: there.has(String(c)), left: left.has(String(c)) })) }; };
  const accessUnread = (adapterId) => { if (CG.unread()) return true; const r = CG.rowOf(CG.DOORS.reach, CG.RES.account(adapterId)); return !!(r.unreadable || r.unknown); };
  const accountStands = (adapterId, cids) => { if (accessUnread(adapterId)) return null; const at = ownRowsOf(adapterId, cids); return at.ok ? at.of : cids.map(() => ({ given: false, left: false })); };
  async function giveAccount(adapterId, cid, { by = 'user', over = false } = {}) {
    if (accessUnread(adapterId)) return { ok: false, code: 'store_unreadable', error: 'who may use that account cannot be read now; nothing was written' };
    const at = ownRowsOf(adapterId, [cid]); if (!at.ok) return at; const [is] = at.of;
    if (is.given) return { ok: true, already: true };
    if (is.left && !over) return { ok: false, code: 'left_out', error: 'a person left this conversation out of that account' };
    return setGrain(adapterId, { kind: 'account' }, { access: [...at.access.map(({ principal, authority }) => ({ principal, authority })), createAccessRow(cid)] }, { by });   // (each principal whole, a group's «this group only» with it)
  }
  function setAccess(adapterId, grain, list, opts = {}) { return setGrain(adapterId, grain, { access: list, ...(opts && opts.base !== undefined ? { base: opts.base } : {}), ...(opts && opts.except !== undefined ? { except: opts.except } : {}), ...(opts && Array.isArray(opts.removeExcept) ? { removeExcept: opts.removeExcept } : {}) }, opts); }   // lane grants-unify: + «除了» (the access row's members left out)
  /** NOTIFY — the second operation: a grain's whole WATCHERS list; every
   *  principal must already hold access there. */
  function setWatchers(adapterId, grain, list, opts = {}) { return setGrain(adapterId, grain, { watchers: list, ...(opts && opts.base !== undefined ? { base: opts.base } : {}), ...(opts && opts.except !== undefined ? { watchExcept: opts.except } : {}), ...(opts && Array.isArray(opts.removeExcept) ? { watchRemoveExcept: opts.removeExcept } : {}) }, opts); }   // lane grants-unify: + «除了» (the watch row's members left out)
  /** REMOVE a rule (its access rows, its watchers, its derived reach). */
  async function removePattern(adapterId, id, { by = 'user' } = {}) {
    const pa = patternById(id);
    if (!pa || pa.adapterId !== adapterId) return { ok: false, code: 'not-found', error: 'no such rule' };
    const t = now();
    const r0 = readGrainHolder(adapterId, 'pattern', pa);   // r5: every row stored on the rule (the one reader), active or inert
    const g = { access: r0.access, watchers: r0.stored };
    const wr = await CG.landing(() => CG.removeRule(id, { by }));   // lane grants-unify: its access row and its watch row, through the ONE writer (B-574d: off the disk before the rule goes)
    if (!wr.ok) return { ok: false, code: wr.code, error: wr.half ? 'the rule was not removed: the storage did not write it (it is slow or failing). Its access and its notifications are taken away here already — remove the rule again to finish' : wr.error, ...(wr.half ? { grantHalf: wr.half, grantKept: 'rule' } : {}) };
    await store.index.update((ix) => { const tb = ix.patternAssignments || {}; const fids = g.watchers.map((w) => w.filterId).filter(Boolean); delete tb[id]; for (const fid of fids) if (/^f-pattern-/.test(fid) && !filterReferenced(ix, fid)) delete filtersOf(ix)[fid]; }, { durable: true });
    for (const w of g.watchers) clearWakeTimer(`scope:pat:${id}|${pkOf(w.principal)}`);
    await prunePending(adapterId);
    const told = g.access.map((r) => auditGrant('revoke', r.principal, { scope: { kind: 'pattern', id } }, t, by));
    notify([], { full: true });
    await Promise.all(told);
    return { ok: true, removed: true, id };
  }

  /** THE COMPATIBILITY WRITE (conversation grain): `{…assignment}` ⇒ ONE
   *  access row + ONE watcher row for its principal, replacing both lists;
   *  `null` clears both. Validated by the pre-split validator (its defaults
   *  and refusals are unchanged). `base`: setGrain's own. */
  async function setAssignment(adapterId, convId, input, { base = undefined } = {}) {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    if (input === null) return setGrain(adapterId, { kind: 'conversation', convId }, { access: [], watchers: [], clear: true, base });   // r5: every row, an inert one too
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    const t = now();
    const key = `${adapterId}/${convId}`;
    const en = store.index.peek(key);
    const b = input && typeof input === 'object' ? input : {};
    const cur = convGrainOf(en);
    const prevW = cur.watchers.find((w) => b.principal && pkOf(w.principal) === pkOf(b.principal));
    const inlineFilterId = b.filter && b.mode === 'filtered' && pkOf(b.principal) ? inlineFilterIdFor({ kind: 'conversation', key }, pkOf(b.principal), prevW) : null;
    const v = F.validateAssignment({ ...b, ...(inlineFilterId ? { filterId: inlineFilterId } : {}) }, authorityCapsFor(rec, en, t));
    if (!v.ok) return { ok: false, code: v.code || 'bad-assignment', error: v.error, ...(v.code ? {} : { why: v.why || null }) };
    if (v.assignment.mode === 'filtered' && !inlineFilterId && !filterFor(v.assignment.filterId)) return { ok: false, code: 'no-such-filter', error: `filter ${v.assignment.filterId} does not exist — save the filter first` };
    const sp = F.splitAssignment(v.assignment);
    return setGrain(adapterId, { kind: 'conversation', convId }, { access: [sp.access], watchers: [{ ...sp.watcher, ...(inlineFilterId ? { filter: b.filter } : {}), estimateAtSet: b.estimateAtSet || null }], base });
  }

  /** THE COMPATIBILITY WRITE (account / rule grains): the pre-split single
   *  assignment ⇒ one access row + one watcher row (the rule's `pattern`
   *  rides along); `null` clears the account's lists / removes the rule.
   *  The inline filter's id is minted before the validator (the 2026-09-26
   *  hotfix), and a refusal carries the validator's closed code. */
  async function setScopeAssignment(adapterId, scope, input, { base = undefined } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    const kind = scope && scope.kind;
    if (kind !== 'account' && kind !== 'pattern') return { ok: false, code: 'bad-assignment', error: 'scope.kind must be account|pattern (a conversation is assigned on its own route)' };
    if (input === null) return kind === 'account' ? setGrain(adapterId, { kind: 'account' }, { access: [], watchers: [], clear: true, base }) : (scope.id ? removePattern(adapterId, scope.id) : { ok: false, code: 'not-found', error: 'no such rule' });
    const b = input && typeof input === 'object' ? input : {};
    const t = now();
    const site = grainSite(adapterId, kind === 'account' ? { kind } : { kind, id: scope.id || null }, t);
    if (!site.ok) return site;
    const cur = readGrainHolder(adapterId, kind, site.holder) || { stored: [] };   // r5: the one reader — every stored row (its filter id is kept)
    const prevW = cur.stored.find((w) => b.principal && pkOf(w.principal) === pkOf(b.principal));
    const inlineFilterId = b.filter && b.mode === 'filtered' && pkOf(b.principal) ? inlineFilterIdFor(site, pkOf(b.principal), prevW) : null;
    const v = F.validateAssignment({ ...b, ...(inlineFilterId ? { filterId: inlineFilterId } : {}), scope: { kind, id: site.id } }, site.caps);
    if (!v.ok) return { ok: false, code: v.code || 'bad-assignment', error: v.error, ...(v.code ? {} : { why: v.why || null }) };
    if (v.assignment.mode === 'filtered' && !inlineFilterId && !filterFor(v.assignment.filterId)) return { ok: false, code: 'no-such-filter', error: 'a filtered assignment needs its filter (send `filter` with the assignment)' };
    const sp = F.splitAssignment(v.assignment);
    const r = await setGrain(adapterId, kind === 'account' ? { kind } : { kind, id: site.isNew ? null : site.id }, { access: [sp.access], watchers: [{ ...sp.watcher, ...(inlineFilterId ? { filter: b.filter } : {}), estimateAtSet: b.estimateAtSet || null }], base, ...(kind === 'pattern' ? { pattern: b.pattern } : {}) });
    if (r && r.ok && r.assignment && kind === 'pattern') r.assignment = { ...r.assignment, scope: { kind: 'pattern', id: r.grain.id } };
    return r;
  }

  /** Every grain naming this agent (itself or one of its groups) on every
   *  account — what `vibespace-channels status` prints: the grain, the
   *  access authority, and the watcher (or none — access only). */
  // B-dfa4 (主开发 r5450, hold (i): 1.1–1.3 s on the owner's hub): what accessFor READ, counted — the cure's proof is the count
  const accessStats = { calls: 0, rows: 0, grains: 0 };
  function accessFor(ctx) {
    const out = [];
    const t = now();
    accessStats.calls++;
    // B-dfa4 (r5450, hold (i)): A CONVERSATION's GRAIN IS READ ONLY WHEN A ROW OF ITS OWN NAMES IT. The list form of an agent's
    // `vibespace-channels status` read EVERY conversation of EVERY account through its whole grain (the account's rules matched
    // twice, every grant above it) only to ask whether that grain holds access rows. A grain's access rows are the grain's own
    // (overlay: CG.accessOf of the conversation's resource — a legacy assignment lifts watchers only); the rows above it judge
    // only its watchers. So a conversation no row of the grants door names (its kept own-keys set, read once a call) has no
    // conversation-grain access to report and its grain is never read; a named one is read as before. PARITY: no answer changes.
    const own = CG.ownConversationKeys();
    for (const rec of adapterRecords().adapters) {
      if (rec.enabled === false) continue;
      const label = rec.label || rec.id;
      const push = (grain, g, extra = {}, key = '') => {
        for (const r of g.access) {
          if (!F.rowNames(r, ctx, { key, adapterId: rec.id })) continue;
          const w = g.watchers.find((x) => pkOf(x.principal) === pkOf(r.principal)) || null;
          // the chain's cure (B): a group row this conversation is NOT a member of reached it through its lineage — said so, never «as a member»;
          // the cure's cure: the MODEL's mark (rowNames' verdict), never the lineage re-derived here from ctx.groups
          const viaParent = r.principal.kind === 'group' && (F.rowVerdict(r, ctx) || {}).inherited === true;
          out.push({ adapterId: rec.id, adapter: label, grain, ...extra, via: r.principal.kind, ...(viaParent ? { inherited: true } : {}), as: { kind: r.principal.kind, id: r.principal.id, name: r.principal.name || null }, authority: r.authority, watched: w ? { notify: w.notify, mode: w.mode, digestMinutes: w.digestMinutes, dailyWakeCap: w.dailyWakeCap, receiptWake: !!w.receiptWake, ...(w.delivery ? { delivery: F.deliveryModeOf(w) } : {}), wakes24h: ledgerView(w.stats, t).wakes24h } : null });   // row B-ea06: + how it is told
        }
      };
      const team = (grain, homes, g, extra = {}, key = '') => { const rows = CG.anyPlace(CG.DOORS.reach, homes[0]) ? CG.teamAccess(homes[0], homes.slice(1), GM.channelThings({ key, adapterId: rec.id })) : []; if (rows.length) push(grain, { access: rows, watchers: g ? g.watchers : [] }, { ...extra, team: true }, key); };   // row B-5418: …and what its team hands on there
      const acct = accountGrainOf(rec.id);
      if (acct) push('account', heldRead(acct));
      team('account', aboveOf(rec.id), acct && heldRead(acct));
      for (const pa of patternsOf(rec.id)) { const g = heldRead(pa), said = { patternId: pa.id, rule: F.patternSummary(pa.pattern) }; push('pattern', g, said); team('pattern', [CG.RES.rule(pa.id), ...aboveOf(rec.id)], g, said); }
      for (const en of store.index.rowsOf(rec.id)) { accessStats.rows++; if (en && en.adapterId === rec.id && own.has(en.key)) { accessStats.grains++; const g = convGrainOf(en), said = () => ({ key: agentId(en.key), title: agentTitle(en, en.id) }); if (g.access.length) push('conversation', g, said(), en.key); if (CG.anyPlace(CG.DOORS.reach, CG.RES.conversation(en.key))) team('conversation', homesOf(en), g, said(), en.key); } }   // verify r3 F6: the key as a line piece; verify r2 F4: the seventh title answer (`vibespace-channels status` prints it before the next row) through the belt
    }
    return { ok: true, access: out };
  }
  /** What accessFor read since the start, counted (B-dfa4 r5450 hold (i): the cure's proof is the count). */
  function accessForStats() { return { ...accessStats }; }

  /**
   * THE HONEST ESTIMATE OVER A SCOPE (§7.3, before saving): the conversations
   * a watcher of this grain would be woken by — for a rule, the ones it
   * matches; with `principal` (R4), minus the ones where that principal is
   * watched at a FINER grain (its own watcher on the conversation, or — for
   * the account — on a rule that matches it) — their logs read with a bound
   * per conversation and in total — `sampled` whenever a bound was hit or
   * not every conversation was covered — then folded through notify and the
   * daily cap.
   */
  function estimateScope(adapterId, scope, { filter = null, pattern = null, notify: how = 'wake', digestMinutes = F.DEFAULT_DIGEST_MINUTES, dailyWakeCap = F.DEFAULT_DAILY_WAKE_CAP, principal = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    let f = null;
    if (filter !== null && filter !== undefined) { const v = F.validateFilter(filter); if (!v.ok) return { ok: false, code: 'bad-filter', error: v.error, why: v.code, rule: v.kind || null }; f = v.filter; }
    let pat = null;
    if (scope && scope.kind === 'pattern') { const pv = F.validatePattern(pattern); if (!pv.ok) return { ok: false, code: 'bad-pattern', error: pv.error, why: pv.code, rule: pv.kind || null }; pat = pv.pattern; }
    const pk = principal ? pkOf(principal) : null;
    const finer = (en) => {
      if (!pk) return false;
      if (convGrainOf(en).watchers.some((w) => pkOf(w.principal) === pk)) return true;
      if (scope && scope.kind === 'account') return patternsOf(adapterId).some((pa) => heldRead(pa).watchers.some((w) => pkOf(w.principal) === pk) && F.matchConversation(pa.pattern, convFacts(en)).hit);
      return false;
    };
    const convs = store.index.rowsOf(adapterId).filter((en) => en && en.adapterId === adapterId && !en.unlistedAt && !finer(en) && (!pat || F.matchConversation(pat, convFacts(en)).hit))
      .sort((a, b) => (Number(b.lastAt) || 0) - (Number(a.lastAt) || 0));
    const PER_CONV = 400, MAX_CONVS = 200, TOTAL = 20000;
    const recs = [];
    let covered = 0, capHit = false;
    for (const en of convs.slice(0, MAX_CONVS)) {
      if (recs.length >= TOTAL) { capHit = true; break; }
      const r = store.readTail(adapterId, en.id, { limit: PER_CONV });
      if (r.length >= PER_CONV) capHit = true;
      recs.push(...r);
      covered++;
    }
    const est = F.estimate(f, recs, { now: now(), capHit, ctx: { subjectOf: (r) => rawFactsOf(rec, r).subject } });
    return { ok: true, estimate: { ...est, conversations: convs.length, covered, sampled: !!(est.sampled || covered < convs.length) }, expectedWakesPerDay: F.expectedWakesPerDay({ notify: how, digestMinutes, matchedPerDay: est.matchedPerDay, dailyWakeCap }) };
  }

  /** B-a09e — A MIGRATION'S INDEX WRITE SETTLES ON DISK: the index's ordering write (`durable()`: the writer writes it now; true once
   *  it landed). Not landed (held past the writer's bound, or failed and still owed) ⇒ the write REJECTS: the stepped migration is
   *  a failed run, not recorded, and runs again next boot (each is idempotent) — never recorded over bytes the disk does not hold. */
  const indexOnDisk = () => store.index.durable().then((ok) => { if (!ok) throw new Error('index.json is not on disk yet (the storage held or refused the write): the migration runs again next boot'); });

  /**
   * THE MIGRATION (`2026-09-channels-aggregated-im`, run through
   * src/server/migrations.js): a conversation the owner TRACKED keeps being
   * polled fast — `refresh.every = 30` (by 'migration', visible and editable
   * in its "Refresh every ▸"); a conversation never ingested gets its backlog
   * READ (`readAt` = now) so the upgrade does not open on thousands of
   * unread; the `tracked` field is removed everywhere; every account gets
   * `linkedAt` (unread counts start there). Assignments are untouched.
   * Idempotent: a second run finds nothing tracked and stamps nothing.
   */
  function migrateAggregated() {
    const t = now();
    // A BLOCKED store refuses every write: the migration FAILS by name (the
    // shared runner then retries it next boot) instead of recording a success
    // whose every edit was refused (lane R2 verify, 2026-09-26).
    const blocked = store.index.blocked() || store.adapters.blocked();
    if (blocked) throw new Error(`the channels store refuses writes (${blocked}) — retried next boot`);
    // THE PLAN IS COMPUTED NOW, from the live index (read-only), because the
    // runner is synchronous and the door below runs its function a microtask
    // later: a report filled inside it was logged as zeros on every instance.
    // The door then applies exactly this plan (re-checked per row).
    const plan = [];
    for (const en of Object.values(store.index.live())) {
      if (!en) continue;
      const hot = en.tracked === true && !en.refresh;
      const read = !en.anchor && !(Number(en.readAt) > 0);
      const clear = 'tracked' in en;
      if (hot || read || clear) plan.push({ key: en.key, hot, read, clear });
    }
    const linkPlan = adapterRecords().adapters.filter((rec) => !(Number(rec.linkedAt) > 0)).map((rec) => rec.id);
    const report = { hot: plan.filter((p) => p.hot).map((p) => p.key), readStamped: plan.filter((p) => p.read).length, cleared: plan.filter((p) => p.clear).length, linked: linkPlan.slice() };
    const idx = plan.length ? store.index.update((ix) => {
      for (const p of plan) {
        const en = ix.conversations[p.key];
        if (!en) continue;
        if (p.hot && !en.refresh) en.refresh = { every: 30, by: 'migration', at: t };
        if (p.read && !(Number(en.readAt) > 0)) en.readAt = t;
        if (p.clear) delete en.tracked;
      }
    }).then(indexOnDisk) : Promise.resolve();   // B-a09e: the write settles once the index holding the plan is ON DISK (the migration records itself then)
    const ad = linkPlan.length ? store.adapters.update(() => {
      for (const rec of adapterRecords().adapters) if (linkPlan.includes(rec.id) && !(Number(rec.linkedAt) > 0)) rec.linkedAt = t;
    }) : Promise.resolve();
    return { ...report, write: Promise.all([idx, ad]) };
  }

  /**
   * THE MIGRATION (`2026-09-channels-access-watchers`, run through
   * src/server/migrations.js — R4, 2026-09-27): every pre-split single
   * assignment becomes ONE access row + ONE watcher row for its principal —
   * a conversation's `assignment` (its pace ledger = the conversation's own
   * wakes, the inherited grains' mirrors excluded), an account / rule
   * record's top-level `principal` (its `stats` ride on the watcher); every
   * grant with origin `assignment` becomes origin `access`; pending hits held
   * before the split (no `for`) are tagged with the watcher they were held
   * for (the first in effect — the only assignment there was). The engine
   * STARTS before the runner: every reader lifts a pre-split record the same
   * way (`F.grainOf`, merged), and a write reaching one lifts it in place
   * first — so the order only decides WHEN the bytes change, never what a
   * reader sees. Idempotent: a second run finds nothing to lift.
   */
  /** lane grants-unify: THIS pass predates the grants store — it judges the RAW records the way the pre-unify reader did
   *  (the grains' own lists, the conversation's reach rows, the account's grants; a pre-split record lifted). */
  function legacyEffectiveFor(en) {
    const tbA = store.index.table('accountAssignments') || {};
    const acctG = (store.index.table('accountGrants') || []).filter((g) => g && g.scope && g.scope.kind === 'adapter' && g.scope.id === en.adapterId);
    return F.effectiveGrants({ conversation: F.grainOf({ access: en.access, watchers: en.watchers }, legacyConvAssignment(en)), patterns: rawPatternsOf(en.adapterId), account: tbA[en.adapterId] || null }, convFacts(en), { grantKeys: visibleKeysOf([...(en.reachEntries || []), ...acctG]), accountKeys: visibleKeysOf(acctG) });
  }
  function migrateGrants() {
    const blocked = store.index.blocked();
    if (blocked) throw new Error(`the channels store refuses writes (${blocked}) — retried next boot`);
    // THE PLAN IS COMPUTED NOW from the live index (the runner is synchronous;
    // the door below runs a microtask later) — these counts ARE the rows it changes
    const convs = [];
    for (const en of Object.values(store.index.live())) {
      if (!en) continue;
      const legacy = !!(en.assignment && en.assignment.principal);
      const assignmentKey = 'assignment' in en;
      const grants = (Array.isArray(en.reachEntries) ? en.reachEntries : []).filter((g) => g && g.origin === 'assignment').length;
      const untagged = (Array.isArray(en.pending) ? en.pending : []).filter((p) => p && !p.for).length + (Number(en.pendingElided) > 0 ? 1 : 0);
      let tagPk = null;
      if (untagged && !legacy) { const eff = legacyEffectiveFor(en); tagPk = eff && eff.watchers[0] ? pkOf(eff.watchers[0].watcher.principal) : null; }
      if (legacy || assignmentKey || grants || (untagged && tagPk)) convs.push({ key: en.key, legacy, grants, untagged: untagged && (legacy || tagPk) ? untagged : 0, tagPk });
    }
    const accts = Object.entries(store.index.table('accountAssignments') || {}).filter(([, g]) => g && g.principal).map(([id]) => id);
    const pats = Object.entries(store.index.table('patternAssignments') || {}).filter(([, g]) => g && g.principal).map(([id]) => id);
    const acctGrants = (store.index.table('accountGrants') || []).filter((g) => g && g.origin === 'assignment').length;
    const report = { conversations: convs.filter((c) => c.legacy).length, accounts: accts.length, patterns: pats.length, grantsRenamed: convs.reduce((n, c) => n + c.grants, 0) + acctGrants, pendingTagged: convs.reduce((n, c) => n + c.untagged, 0) };
    const any = convs.length || accts.length || pats.length || acctGrants;
    const write = any ? store.index.update((ix) => {
      for (const c of convs) {
        const e2 = ix.conversations[c.key];
        if (!e2) continue;
        liftGrainInPlace(ix, e2, 'conversation');
        if (c.tagPk) {
          for (const p of Array.isArray(e2.pending) ? e2.pending : []) if (p && !p.for) p.for = c.tagPk;
          if (Number(e2.pendingElided) > 0) { if (!e2.pendingElidedBy || typeof e2.pendingElidedBy !== 'object') e2.pendingElidedBy = {}; e2.pendingElidedBy[c.tagPk] = (Number(e2.pendingElidedBy[c.tagPk]) || 0) + Number(e2.pendingElided); e2.pendingElided = 0; }
        }
        if (Array.isArray(e2.reachEntries)) for (const g of e2.reachEntries) if (g && g.origin === 'assignment') g.origin = 'access';
      }
      for (const id of accts) { const g = (ix.accountAssignments || {})[id]; if (g) liftGrainInPlace(ix, g, 'account'); }
      for (const id of pats) { const g = (ix.patternAssignments || {})[id]; if (g) liftGrainInPlace(ix, g, 'pattern'); }
      for (const g of Array.isArray(ix.accountGrants) ? ix.accountGrants : []) if (g && g.origin === 'assignment') g.origin = 'access';
    }).then(indexOnDisk) : Promise.resolve();   // B-a09e: settles once the lifted index is ON DISK (the migration records itself then)
    return { ...report, write };
  }

  /** SAVE this conversation's filter (`null` clears it — refused by name while
   *  a filtered assignment still points at it). One filter per conversation
   *  in v1, keyed so a later phase may share one across rows. */
  async function setFilter(adapterId, convId, input, { estimate: est = null } = {}) {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    const key = `${adapterId}/${convId}`;
    const t = now();
    const en = store.index.peek(key);
    if (input === null) {
      if (en.filterId && convGrainOf(en).watchers.some((w) => w.mode === 'filtered' && w.filterId === en.filterId)) return { ok: false, code: 'filter-in-use', error: 'this filter is what a notification wakes on — switch that notification to all messages or remove it first' };
      await store.index.update((ix) => { const e2 = store.index.entry(adapterId, convId, { create: false }); if (!e2) return; const fid = e2.filterId; e2.filterId = null; if (fid && !Object.values(store.index.rows()).some((x) => x.filterId === fid)) delete filtersOf(ix)[fid]; }, { durable: true });   // B-f37d A3: the rows read through rows() (read-only), never the view's whole map
      notify([convId]);
      return { ok: true, filter: null };
    }
    const v = F.validateFilter(input);
    if (!v.ok) return { ok: false, code: 'bad-filter', error: v.error };
    const id = en.filterId || `f-${key}`;
    let saved = null;
    await store.index.update((ix) => {
      const e2 = store.index.entry(adapterId, convId, { create: false });
      if (!e2) return;
      const prev = filtersOf(ix)[id] || null;
      saved = { id, ...v.filter, createdAt: prev ? prev.createdAt : t, updatedAt: t, estimateAtSet: est && typeof est === 'object' ? { matchedPerDay: Number(est.matchedPerDay) || 0, totalPerDay: Number(est.totalPerDay) || 0, windowDays: Number(est.windowDays) || 7, sampled: !!est.sampled, truncated: !!est.truncated, at: t } : (prev ? prev.estimateAtSet : null) || null };
      filtersOf(ix)[id] = saved;
      e2.filterId = id;
    }, { durable: true });
    notify([convId]);
    return { ok: true, filter: saved };
  }

  /** ESTIMATE a filter over THIS conversation's stored history (§7.1 / §10.2):
   *  runs SERVER-SIDE; the client never receives the corpus. `null` estimates
   *  "all messages". Honest about the reader's cap. */
  /**
   * THE RULE PREVIEW (lane notify-rules-r2, owner inc-muxt96t5-pk42: "通知里我不是让你实现 preview 匹配到的消息吗？"): ONE
   * keyword or regex rule (judged exactly as a save judges it — a refused regex answers its refusal, nothing runs) over
   * the LOCAL logs of the grain's conversations (store.search: newest first, ≤ PREVIEW_LIMIT kept, ≤ PREVIEW_BYTES read,
   * ZERO vendor calls) → the newest hits as `{convId, title, author, at, before, match, after}` (the matched span cut
   * out of the folded text — the dialog marks it with textContent only) + `matched` (N inside the bytes read).
   */
  const PREVIEW_LIMIT = 10, PREVIEW_BYTES = 16 * 1024 * 1024, PREVIEW_CONTEXT = 80;
  async function previewRule(adapterId, scope, { rule = null, convId = null, pattern = null } = {}) {
    const rec = adapterRecords().adapters.find((r) => r.id === adapterId);
    if (!rec) return { ok: false, code: 'not-found', error: `no such account '${adapterId}'` };
    const r0 = rule && typeof rule === 'object' ? rule : null;
    if (!r0 || (r0.kind !== 'keyword' && r0.kind !== 'regex')) return { ok: false, code: 'bad-rule', error: 'preview takes ONE keyword or regex rule', why: 'preview-kind' };
    const v = F.validateRule(r0);
    if (!v.ok) return { ok: false, code: 'bad-rule', error: v.error, why: v.code, rule: v.kind || null, ...(v.piece ? { piece: v.piece } : {}), ...(v.max ? { max: v.max } : {}) };
    const kind = scope && scope.kind;
    let convIds;
    if (kind === 'conversation') {
      const en = store.index.peek(`${adapterId}/${convId}`);
      if (!en) return { ok: false, code: 'not-found', error: `no such conversation '${convId}'` };
      convIds = [String(convId)];
    } else {
      let pat = null;
      if (kind === 'pattern') { const pv = F.validatePattern(pattern); if (!pv.ok) return { ok: false, code: 'bad-pattern', error: pv.error, why: pv.code, rule: pv.kind || null }; pat = pv.pattern; }
      else if (kind !== 'account') return { ok: false, code: 'bad-request', error: 'scope.kind must be conversation|account|pattern' };
      convIds = store.index.rowsOf(adapterId).filter((en) => en && en.adapterId === adapterId && !en.unlistedAt && (!pat || F.matchConversation(pat, convFacts(en)).hit)).map((en) => String(en.id));
    }
    const filter = { match: 'any', rules: [v.rule] };
    const own = ownRecordOf(rec);   // int229 (× channel-self-unread): the owner's own message never wakes a watcher — never a preview match
    // the keyword's own bytes are the raw pre-check (a JSON line carries them as written unless they need escaping)
    const q = v.rule.kind === 'keyword' && !/["\\\u0000-\u001f]/.test(v.rule.value) ? v.rule.value : '';
    const found = convIds.length ? await store.search(adapterId, q, { limit: PREVIEW_LIMIT, maxBytes: PREVIEW_BYTES, convIds, match: (x) => !own(x) && F.matchRecord(filter, x).hit }) : { results: [], matched: 0, truncated: false, coverage: { scanned: 0, total: 0, capped: false, oldestAt: null } };
    const hits = found.results.map((x) => {
      const text = F.regexText(x.text);
      let span = null;
      if (v.rule.kind === 'regex') span = F.regexSpan(v.rule.value, x.text);
      else { const i = text.toLowerCase().indexOf(v.rule.value.toLowerCase()); if (i >= 0) span = [i, i + v.rule.value.length]; }
      const [s, e] = span || [0, 0];
      const from = Math.max(0, s - PREVIEW_CONTEXT), to = Math.min(text.length, e + PREVIEW_CONTEXT);
      const en = store.index.peek(`${adapterId}/${x.convId}`);
      return { convId: String(x.convId || ''), title: (en && en.title) || null, author: (x.author && (x.author.name || x.author.id)) || null, at: Number(x.at) || null,
        before: (from > 0 ? '…' : '') + text.slice(from, s).replace(/\s+/g, ' '), match: text.slice(s, e).replace(/\s+/g, ' ').slice(0, 200), after: text.slice(e, to).replace(/\s+/g, ' ') + (to < text.length ? '…' : '') };
    });
    return { ok: true, rule: v.rule, hits, shown: hits.length, matched: found.matched || 0, truncated: !!found.truncated, coverage: found.coverage || null, conversations: convIds.length };
  }
  function estimateFilter(adapterId, convId, input) {
    if (!known(adapterId, convId)) return { ok: false, code: 'not-found', error: 'No such conversation' };
    let filter = null;
    if (input !== null && input !== undefined) {
      const v = F.validateFilter(input);
      if (!v.ok) return { ok: false, code: 'bad-filter', error: v.error };
      filter = v.filter;
    }
    const recs = store.readTail(adapterId, convId, { limit: ESTIMATE_CAP });
    const acct = adapterRecords().adapters.find((a) => a.id === adapterId) || null;
    const e = F.estimate(filter, recs, { now: now(), capHit: recs.length >= ESTIMATE_CAP, ctx: { subjectOf: (r) => rawFactsOf(acct, r).subject } });
    return { ok: true, estimate: e };
  }

  /**
   * «WHAT IT MAY USE» (Session Properties, unit what-it-may-use) — the channel doors for ONE conversation, read off the
   * PREPARED rows (CG's per-door index, rebuilt only when a channel row changes) and the grains' own lists: never a walk of
   * the channel conversations, never a rule evaluated per conversation (the owner's hub paid 420 s a day for that once — the
   * cure of 2.369.406). THE DOOR'S OWN CHECKS, entry by entry (cure r1 — 主开发 MUST 1 + 2): an access list's rows as
   * CG.accessOf hands them (each entry its own 「除了」) through channel-filter `rowNames`; a conversation's reach grants
   * (its access, the owner's rows, approved requests — CG.conversationGrants, each with its LEVEL) through channel-acl
   * `principalApplies`, a hit that may only REQUEST (`canRequest`) being its own answer (`request: true`), never «may see»;
   * a notification through CG.watchAdmitsFor (the fan-out's `wakeAdmits`); the raw-API tier through `effectiveApi`. Nothing
   * admits ⇒ CG.refusalOf says WHY (a 「除了」, unknown groups, a row this release cannot read) — it never admits.
   * `facts` = { cid, groupIds, groupsUnreadable } (the channel door names a conversation by its own id).
   * → { accounts: [new-session-model accountRows' row + `state` granted | own | team | none | excepted | unknown, `own`],
   *     answers: [may-use-model answer rows under each account (`parent`)] }
   */
  /** row B-5418: ONE CHAT, OR AN ACCOUNT, AS A THING THAT ONE OF A TEAM LETS ANOTHER USE (src/server/team-gives.js) → { name, homes: the rows by which one may have it, the nearest first, things: the names it is kept from a member by }, or null: there is no
   *  such chat or account (a rule is none). Whether anybody may see it is not asked here */
  function thingNow(res) {
    const m = /^(?:account:([^#]+)|conversation:([^/#]+)\/([^#]+))$/.exec(String(res)), rec = m ? (adapterRecords().adapters || []).find((r) => r.id === (m[1] || m[2])) : null; if (!rec) return null;
    if (m[1]) return { name: String(rec.label || rec.id), homes: aboveOf(rec.id), things: GM.channelThings({ adapterId: rec.id }) };
    const key = `${m[2]}/${m[3]}`, en = store.index.live()[key] || null; return en ? { name: String(humanNameOf(rec, en) || m[3]), homes: homesOf(en, { bare: true }), things: GM.channelThings({ key, adapterId: rec.id }) } : null;
  }
  function mayUseFor(facts = {}) {
    const cid = String(facts.cid || (facts.conversationKeys || [])[0] || '');   // row B-f7b2: one with no id of its own is asked by its page's name, as the channel door asks it
    const groups = (facts.groupIds || []).map(String), inh = (facts.inheritedGroupIds || []).map(String);   // lane lg-group-parents: + the lineage
    const ctx = { kind: 'agent', id: cid, groups, inheritedGroups: inh, ...(facts.groupsUnreadable ? { groupsUnreadable: true } : {}), ...(facts.forkOf ? { forkOf: String(facts.forkOf) } : {}) };   // THE channel door's asker (channel-acl / channel-filter) — the facts' hold rides it (the follow's census: an unread list is never «in no group»)
    const RF = { conversationKey: cid, groupIds: groups, inheritedGroupIds: inh, groupsUnreadable: !!facts.groupsUnreadable, forkOf: facts.forkOf || null };
    const VIA = { agent: 'conversation', group: 'group', everyone: 'everyone' };
    const best = (ps) => ps.find((p) => p.kind === 'agent') || ps.find((p) => p.kind === 'group') || ps[0];
    const okOf = (ps, extra = {}) => { const b = best(ps); return { ok: true, via: VIA[b.kind] || 'unknown', ...(b.kind === 'group' ? { groupId: String(b.id) } : {}), ...extra }; };
    const refusal = (v) => (v.code === 'excepted' ? { ok: false, code: 'excepted', ...(v.entry ? { except: v.entry } : {}) } : { ok: false, code: v.code });
    const listed = (v) => v.ok || v.code === 'excepted' || v.code === 'groups_unreadable' || v.code === 'unknown_shape';
    /** an access list (account / rule / one conversation): its rows the door names this conversation by */
    const accessNamed = (res, at, wider = null) => (cid ? [...CG.accessOf(res), ...(wider ? CG.teamAccess(res, wider, GM.channelThings(at)) : [])].filter((r) => F.rowNames(r, ctx, at)) : []);
    const authorityOf = (rows) => (rows.some((r) => r.authority === 'send') ? 'send' : 'draft');
    const declOf = (a) => { try { return registry.get(a.kind); } catch { return null; } };   // the module's DECLARED facts (adapterView's)
    const recs = (adapterRecords().adapters || []).filter((a) => a && a.id);
    const recById = new Map(recs.map((a) => [String(a.id), a]));
    const live = store.index.live();
    const accounts = [];
    for (const a of recs) {
      const decl = declOf(a);
      if ((decl && decl.listed === false) || ((decl && decl.reach) || 'grants') !== 'grants') continue;   // the form's own account list: listed, reach by grants (the declared facts — never a builtin branch, §88)
      const res = CG.RES.account(a.id);
      const at = { adapterId: a.id }, listedFor = accessNamed(res, at), named = listedFor.length ? listedFor : accessNamed(res, at, []);   // (row B-5418: by its place in a team, only where no line of the list lets it in)
      const ps = listedFor.map((r) => r.principal);
      const groupIds = ps.filter((p) => p.kind === 'group').map((p) => String(p.id));
      const everyone = ps.some((p) => p.kind === 'everyone');
      const own = ps.some((p) => p.kind === 'agent');
      const granted = everyone || groupIds.length > 0;
      const why = named.length ? null : CG.refusalOf(CG.DOORS.reach, res, RF, GM.channelThings(at));
      accounts.push({ id: String(a.id), kind: a.kind || '', vendor: a.vendor || a.kind || '', label: a.label || a.id, enabled: a.enabled !== false,
        granted, own, authority: named.length ? authorityOf(named) : null, everyone, groups: groupIds, except: granted ? CG.exceptBare(res) : [],
        state: granted ? 'granted' : own ? 'own' : named.length ? 'team' : why.code === 'excepted' ? 'excepted' : why.code === 'groups_unreadable' || why.code === 'unknown_shape' ? 'unknown' : 'none',
        ...(why && why.code === 'excepted' && why.entry ? { exceptedBy: why.entry } : {}) });
    }
    const answers = [];
    const nameOfConv = (adapterId, convId) => { const rec = recById.get(String(adapterId)); const en = live[`${adapterId}/${convId}`]; try { return (rec && en && humanNameOf(rec, en)) || String(convId); } catch { return String(convId); } };
    const grainOf = (res) => {   // a grain resource → { parent (its account), name }
      let m = /^account:([^#]+)$/.exec(res);
      if (m) { const rec = recById.get(m[1]); return { parent: `account:${m[1]}`, name: rec ? String(rec.label || rec.id) : m[1], kind: 'account' }; }
      m = /^rule:(.+)$/.exec(res);
      if (m) { const pa = patternById(m[1]); return { parent: pa ? `account:${pa.adapterId}` : '', name: String((pa && (pa.name || pa.label)) || m[1]), kind: 'rule' }; }
      m = /^conversation:([^/#]+)\/([^#]+)(?:#(user|request))?$/.exec(res);
      if (m) return { parent: `account:${m[1]}`, name: nameOfConv(m[1], m[2]), kind: 'conversation', key: `${m[1]}/${m[2]}` };
      return null;
    };
    // the rules (their access lists) and the single conversations (their reach grants, each with its level)
    const convKeys = new Map();
    for (const res of CG.resourcesOf(CG.DOORS.reach)) {
      const g = grainOf(res);
      if (!g || g.kind === 'account') continue;
      if (g.kind === 'conversation') { if (!convKeys.has(g.key)) convKeys.set(g.key, g); continue; }
      const its = String(g.parent).slice('account:'.length), at = { adapterId: its }, named = accessNamed(res, at, its ? aboveOf(its) : []);
      const v = named.length ? okOf(named.map((r) => r.principal), { detail: { authority: authorityOf(named) } }) : refusal(CG.refusalOf(CG.DOORS.reach, res, RF, GM.channelThings(at)));
      if (listed(v)) answers.push({ door: 'channel-reach', resource: res, name: g.name, parent: g.parent, ...v });
    }
    for (const [key, g] of convKeys) {
      const its = String(g.parent).slice('account:'.length), at = { key, adapterId: its }, shared = cid && [CG.RES.conversation(key), CG.RES.user(key), CG.RES.request(key)].some((r) => CG.anyPlace(CG.DOORS.reach, r)), en = shared ? live[key] || null : null, hits = cid ? judgedKeyGrants(key, its, en).filter((x) => ACL.principalApplies(ctx, x, at)) : [];
      const sees = hits.filter((x) => ACL.canSee(x.level)), asks = hits.filter((x) => ACL.canRequest(x.level));
      const named = accessNamed(CG.RES.conversation(key), at, en ? homesOf(en).slice(1) : aboveOf(its));
      let v;
      if (sees.length) v = okOf(sees.map((x) => x.principal), named.length ? { detail: { authority: authorityOf(named) } } : {});
      else if (asks.length) v = okOf(asks.map((x) => x.principal), { request: true });   // MUST 2: it may only ASK — said as that, never «may see»
      else {
        const why = [CG.RES.conversation(key), CG.RES.user(key), CG.RES.request(key)].map((r) => CG.refusalOf(CG.DOORS.reach, r, RF, GM.channelThings(at)));
        v = refusal(why.find((x) => x.code === 'groups_unreadable') || why.find((x) => x.code === 'excepted') || why.find((x) => x.code === 'unknown_shape') || why[0]);
      }
      if (listed(v)) answers.push({ door: 'channel-reach', resource: `conversation:${key}`, name: g.name, parent: g.parent, ...v });
    }
    // the notifications that wake it (a grain's watch row — the fan-out's own question; one with no id of its own, a copy or one just begun, stands in no roster, so none does: row B-f7b2)
    const goneIn = new Map();   // row B-ea06: the roster, once for this list
    for (const res of CG.resourcesOf(CG.DOORS.watch)) {
      const g = grainOf(res);
      if (!g) continue;
      const v0 = facts.cid ? CG.watchAdmitsFor(res, { cid, groups, inherited: inh, groupsUnreadable: RF.groupsUnreadable }) : { ok: false, code: 'not_granted' };
      const v = v0.ok ? { ok: true, via: v0.via, ...(v0.groupId ? { groupId: v0.groupId } : {}) } : refusal(v0);
      const gone = v.ok && v.via === 'conversation' && (goneAt(res, goneIn) || []).includes(pkOf({ kind: 'agent', id: cid }));   // row B-ea06: set for it by name, and no wake reaches it now
      if (listed(v)) answers.push({ door: 'channel-watch', resource: res, name: g.name, parent: g.parent, ...v, detail: { grain: g.kind, ...(gone ? { gone: true } : {}) } });
    }
    // the raw-API tier (channel-acl effectiveApi: the widest tier a grant that admits it holds)
    const api = CG.judgedApi();
    for (const cred of [...new Set(api.map((x) => x && x.scope && x.scope.id).filter(Boolean))]) {
      if (!cid) break;
      const e = ACL.effectiveApi(ctx, cred, api);
      if (!e || e.tier === 'none') continue;
      const win = api.find((x) => x && ACL.grantId(x) === e.grantId);
      const rec = recById.get(String(cred));
      answers.push({ door: 'channel-api', resource: String(cred), name: rec ? String(rec.label || rec.id) : String(cred), parent: rec ? `account:${cred}` : '',
        ...(win ? okOf([win.principal]) : { ok: false, code: 'unknown_shape' }), detail: { tier: e.tier, perDay: e.perDay } });
    }
    return { accounts, answers };
  }

  return {
    coldMayReach, coldReachOf,   // B-f37d C3: the agents' reach on a cold key
    mayUseFor,   // unit what-it-may-use
    thingNow,   // row B-5418
    policyFor, policyRequiresReview, authorityCapsFor, healP2, rotationsOf, filterFor, assignmentView, pendingOf, clearCarried, elidedTotal,
    statsView, wakeLatencyFor, accountGrainOf, patternsOf, patternById, pkOf, legacyConvAssignment, convGrainOf, convFacts, effectiveFor, accountFactsOf, fanTargets,
    wakeEffOf, storedWatcherFor, itemIs, scopeKeyOf, watcherRef, accessRowView, watcherViews, roomReader, goneHere, goneNow, goneAt, rulesOver, eligibleAboveView, grainView, reachFor, reachWalkOf, groupsOfSession, inheritedOfSession, liveGroupsOf,
    convFor, stillSees, effectiveForAccount, accountScopeGrants, judgedAccountGrants, maySendBy, searchFor, readAroundFor, setPolicy, setReach, reachView, request, requestView, decideRequest,
    directoryLists, setAgentDirectory, agentWatch, agentUnwatch, agentWatchesFor, listFor, listColdFor, reachCountFor, signinExpiredFor, readForAsync, readThreadFor, stampAgentRead, statusFor, proposalsListFor, setGrain, setAccess, giveAccount, accountStands, setWatchers,
    removePattern, setAssignment, setScopeAssignment, accessFor, accessForStats, estimateScope, migrateAggregated, migrateGrants, setFilter, estimateFilter,
    previewRule, membersNow, wakeAdmitOf, shareUnjudged, expireWatchRequests, withdrawWatchRequest, reconcileAsks, completeGrainActs, groupDeleted, healGrainRows, grainActsOwedNow, agentWatchCount, wakeHeldAt, grainReadAt, grainReadLive, heldRead, resurfacePointers, openAccessPointers, holdAside,
  };
}

module.exports = { create };
