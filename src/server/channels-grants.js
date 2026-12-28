'use strict';
/**
 * THE CHANNEL DOORS' ROWS — ORCH (lane grants-unify, 2026-10-23). Who may SEE a channel conversation (and act there:
 * the access row's `authority`), who a grain's notification may WAKE, and who holds a raw-API tier are rows of THE
 * grants store (src/server/grants-store.js), judged by THE model (src/grant-model.js `admits`) — the channel index keeps
 * only what is not a grant: a grain's watcher SETTINGS and pace ledgers, a rule's pattern, the requests' history.
 *
 *   door            resource                                    `to` entries carry
 *   channel-reach   account:<adapterId>                         the account grain's ACCESS list (`authority`)
 *                   rule:<patternId>                            a rule's ACCESS list (`authority`)
 *                   conversation:<adapterId>/<convId>           one conversation's ACCESS list (`authority`)
 *                   conversation:<key>#user                     the owner's hand-written reach rows (`level`)
 *                   conversation:<key>#request                  approved requests (`level` visible)
 *                   account:<adapterId>#user                    an account-scope row of another origin (pre-unify only)
 *   channel-watch   the grain's resource (as the three above)   WHO that grain's notification wakes — and, lane
 *                                                               lg-group-parents B-526c, each watcher's SETTINGS (the
 *                                                               index keeps its own copy + the pace ledgers, keyed by
 *                                                               principal; an older record's entry is the bare principal)
 *   + a rule's two rows carry `rule` {adapterId, pattern}, the watch row `blocks` (the agents whose own watch the person
 *     removed there) — B-526c: a grain write's DURABLE half is these rows (before the answer: grants-store.js answerAfterLanding); the index's
 *     copy follows at its pace and the boot completes an act the stop cut short (channels-access completeGrainActs)
 *   channel-api     <credential>  (an account id | mount:<id>)  the raw-API `tier` (+ `perDay`)
 *
 * A row's `except` = the members of its Task Groups / of All agents LEFT OUT («除了»): a left-out member gets nothing
 * through THAT row (its own row elsewhere still counts — rows add). The readers here hand the channel models their old
 * spellings (channel-acl grants `{principal, scope, level, origin}`, channel-filter access rows `{principal,
 * authority}`) with the row's `except` riding each one — channel-acl `principalApplies` and channel-filter `rowNames`
 * judge through `admits`, so a left-out member is refused there and nowhere else is a membership test written.
 *
 * READS ARE CHEAP: one normalized index per door, rebuilt only when the store changes a channel row (`onChange`) — the
 * reach walk asks per conversation. An unreadable store ⇒ every row reads as none (`unreadable`) — fail closed.
 * Gate: scripts/test-grants-store.mjs (the channel leg), test-channel-acl, test-channels-engine.
 */
const GM = require('../grant-model.js'); // PURE: THE grant model
const GS = require('./grants-store.js'); // ORCH: THE store (the instance's installed one, or one per data dir)
const ACL = require('../channel-acl.js'); // PURE: the judge of a raw-API tier
const { BUDGET_DEFAULT } = require('../channel-api.js'); // PURE: the number of calls of a row that names none
const GSV = require('../grant-save.js'), { rowStamp } = GSV; // PURE (row B-708a): a row saved over what its page read

const DOORS = Object.freeze({ reach: 'channel-reach', watch: 'channel-watch', api: 'channel-api' });
const API_TIER_ORDER = Object.freeze(['none', 'read', 'write-ask', 'write-auto', 'write-all']);   // r5931 M5: a tier LOWERED ends the conversation's hour (the grant model's own order)
/** lane lg-group-parents (B-526c r937 (d)): the inline filter bodies the record carries, ALL watch rows together — past it a write
 *  carries none of its own and waits for the index's disk. The record's worst size: this + each entry's settings (~0.3 KB × the
 *  entries) — the grants file is written whole at every grant write of every door. */
const CARRY_BODIES_MAX = 256 * 1024;
const CHANNEL_DOORS = Object.freeze(Object.values(DOORS));
/** The resource grammar (one place). */
const RES = Object.freeze({
  account: (adapterId) => `account:${adapterId}`,
  accountUser: (adapterId) => `account:${adapterId}#user`,
  rule: (patternId) => `rule:${patternId}`,
  conversation: (key) => `conversation:${key}`,
  user: (key) => `conversation:${key}#user`,
  request: (key) => `conversation:${key}#request`,
});
/** A grain (`kind` account | pattern | conversation, its id — the adapter id, the rule id, the conversation key) → its resource. */
function grainResource(kind, id) {
  if (kind === 'account') return RES.account(id);
  if (kind === 'pattern') return RES.rule(id);
  return RES.conversation(id);
}
const EMPTY = Object.freeze({ to: Object.freeze([]), except: Object.freeze([]) });
/** A row's `except` rides only its Task Group / All agents entries — «除了» leaves members OUT of a group (or of All
 *  agents); a principal the row names by itself is never «left out» of itself. */
const exceptFor = (e, except) => (e.kind === 'group' || e.kind === 'everyone' ? except : []);
const UNREADABLE = Object.freeze({ to: Object.freeze([]), except: Object.freeze([]), unreadable: true });
const NO_GRANTS = Object.freeze([]);

function create({ grants = null, dataDir = null, now = () => Date.now() } = {}) {
  // the store a door handed none resolves ONCE per install (lane grants-read-is-a-lookup: every read asked forDir — its
  // path.resolve was the hub's top held frame); a getter (`grants` a function) is asked at every read, as before
  let resolved = null, resolvedAt = -1;
  const storeOf = () => {
    const h = typeof grants === 'function' ? grants() : grants;
    if (h) return h;
    const g = typeof GS.installGeneration === 'function' ? GS.installGeneration() : -2;
    if (resolved && resolvedAt === g && g !== -2) return resolved;
    resolved = dataDir ? GS.forDir(dataDir) : GS.store(); resolvedAt = g;
    return resolved;
  };
  let bound = null, unsub = null, gen = 0, notSaved = null;   // `notSaved`: who hears that a write of these doors did not reach the disk (onNotSaved)
  const cache = new Map();          // door → {unreadable, rows: Map(resource → {to, except, unknown?})}
  const views = new WeakMap();      // a cached row → its channel-spelling views (built once per row per change)
  const S = () => {
    const s = storeOf();
    if (s !== bound) {
      if (unsub) { try { unsub(); } catch { } }
      cache.clear(); bound = s; gen++;
      unsub = s && typeof s.onChange === 'function' ? s.onChange(({ door, resource, by, why }) => { if (!CHANNEL_DOORS.includes(door)) return; cache.delete(door); gen++; heldNow = null; if (why === 'not-landed' && notSaved) notSaved({ door, resource, by }); }) : null;
    }
    return s;
  };
  /** r3059 — THE GRANTS UNREAD (a read-only fact): the store is not there or says it could not read its file. Access stays
   *  refused (every row reads as none); a REMOVER or a sweep that judges by these rows asks this first and removes, ends and
   *  withdraws NOTHING while it is true (unknown is never «no one granted»). */
  function unread() {
    const s = S();
    if (!s) return true;
    try { const h = typeof s.health === 'function' ? s.health() : null; return !!(h && h.readable === false); } catch { return true; }
  }
  function doorIndex(door, s = S()) {
    let ix = cache.get(door);
    if (ix) return ix;
    ix = { unreadable: !s, rows: new Map() };
    for (const r of s ? s.rowsOfDoor(door) : []) {
      if (!r || r.unreadable || r.to === null) { ix.unreadable = true; continue; }
      const n = GM.normRow(r);
      ix.rows.set(String(r.resource), Object.freeze(n.ok ? { to: Object.freeze(n.row.to), except: Object.freeze(n.row.except), ...(n.row.rule ? { rule: n.row.rule } : {}), ...(n.row.blocks ? { blocks: n.row.blocks } : {}), ...(n.row.cleared ? { cleared: n.row.cleared } : {}) } : { to: Object.freeze([]), except: Object.freeze([]), unknown: true, why: n.why }));   // B-526c: + what the row carries
    }
    cache.set(door, ix);
    return ix;
  }
  /** ONE row as read: `{to, except}` (none ⇒ empty; an unreadable store ⇒ `unreadable`; a row this release cannot read
   *  ⇒ `unknown` — both grant nothing). */
  function rowOf(door, res) {
    const ix = doorIndex(door);
    if (ix.unreadable) return UNREADABLE;
    return ix.rows.get(String(res)) || EMPTY;
  }
  /** Every resource of a door with a row (`prefix` narrows: `conversation:<adapterId>/`). */
  function resourcesOf(door, prefix = '') {
    const ix = doorIndex(door);
    return [...ix.rows.keys()].filter((k) => k.startsWith(prefix));
  }
  /** THE GENERATION of the channel doors' rows: it moves whenever an index is dropped (a channel row changed, the store
   *  rebound) — a reader that keeps an answer derived from the rows keeps it for ONE generation (lane grants-read-is-a-lookup). */
  function generation() { S(); return gen; }
  /** ONE call per conversation of a walk: the rows' generation when NO reach row of its own names this conversation and no
   *  rule holds a reach row (its reach is then its account's — channels-access reachFor), -2 when some rule holds one (the
   *  caller asks the rules), -1 when a row of its own decides it. */
  function plainGeneration(key) {
    const ix = doorIndex(DOORS.reach);
    if (!ix.unreadable && (ix.rows.has(RES.conversation(key)) || ix.rows.has(RES.user(key)) || ix.rows.has(RES.request(key)))) return -1;
    return ruleIdsOf(ix).size ? -2 : gen;
  }
  const ruleIdsOf = (ix) => ix.ruleIds || (ix.ruleIds = new Set([...ix.rows.keys()].filter((k) => k.startsWith('rule:')).map((k) => k.slice(5))));
  /** Does a reach row of ITS OWN name this conversation (its access, the owner's rows, an approved request)? A conversation
   *  none names, and no rule's row derives, reaches exactly what its ACCOUNT's rows reach (channels-access reachFor). */
  function hasConversationRows(key) {
    const ix = doorIndex(DOORS.reach);
    if (ix.unreadable) return false;
    return ix.rows.has(RES.conversation(key)) || ix.rows.has(RES.user(key)) || ix.rows.has(RES.request(key));
  }
  /** The rule ids a reach row holds — only these derive a grant on a matching conversation (kept on the door's index). */
  function ruleIdsWithRows() { return ruleIdsOf(doorIndex(DOORS.reach)); }
  /** The conversation keys a reach row of their OWN names (kept on the door's index — a walk asks it once). */
  function ownConversationKeys() {
    const ix = doorIndex(DOORS.reach);
    if (!ix.ownKeys) ix.ownKeys = new Set([...ix.rows.keys()].filter((k) => k.startsWith('conversation:')).map((k) => k.slice('conversation:'.length).replace(/#(user|request)$/, '')));
    return ix.ownKeys;
  }
  const viewOf = (row, what, build) => {
    let v = views.get(row);
    if (!v) { v = {}; views.set(row, v); }
    if (!(what in v)) v[what] = build();
    return v[what];
  };

  // ── WHAT A TEAM HANDS ON (row B-5418, 主开发 r18278 (4)) ───────────────────
  // A row may name a place in a team: whoever leads it, and one whom another member lets use the thing too. The index and every reader below hold the row AS STORED, where such a place lets nobody in: they are the pages' and
  // the writers'. Who that is NOW is asked of the store at each verdict (its heldRows), kept for ONE synchronous run and no longer: who leads changes with no change of a row, so the generation says nothing of it. A team that
  // changes, or a row, INSIDE such a run ends it at once (`teamsMoved`, first in the engine's membershipChanged): what is judged behind the change is judged by it.
  const placedOf = (door) => { const ix = doorIndex(door); return ix.placed || (ix.placed = new Set([...ix.rows].filter(([, r]) => r.to.some(GM.ofTeam)).map(([res]) => res))); };
  /** is there a row of this door that names a place in a team (`res`: this one)? None, and nothing below is asked */
  const anyPlace = (door = DOORS.reach, res = null) => (res === null ? placedOf(door).size > 0 : placedOf(door).has(String(res)));
  let heldNow = null; const KEPT = Symbol('kept');
  const inRun = () => { if (!heldNow) { const mine = heldNow = new Map(); queueMicrotask(() => { if (heldNow === mine) heldNow = null; }); } return heldNow; };
  let teamsGen = 0; const teamsMoved = () => { heldNow = null; teamsGen++; };
  /** …and whoever keeps an answer beyond such a run (one asker's, of an account: channels-access.js) goes by this beside the rows' generation: another one leads, and no row moved */
  const teamsAt = () => teamsGen;
  /** WHAT SOME TEAM'S LEAD KEEPS FROM ONE OF IT, as the store says it, read once a run. Where nobody shares anything there is nothing to ask */
  const keptNow = () => { const m = inRun(); if (!m.has(KEPT)) { const s = S(); m.set(KEPT, s && typeof s.keptInTeams === 'function' ? s.keptInTeams() : new Set()); } return m.get(KEPT); };
  /** …this chat? For one that is, the account's one answer is not its own: a share of the account is judged for it by its name */
  const keptChat = (key) => anyPlace() && keptNow().has(GM.thingOf(DOORS.reach, RES.conversation(key)));
  /** …the chats of one account */
  const keptChats = (adapterId) => { const at = GM.thingOf(DOORS.reach, RES.conversation(`${adapterId}/`)), head = at.length - `${adapterId}/`.length; return anyPlace() ? [...keptNow()].filter((x) => x.startsWith(at)).map((x) => x.slice(head)) : []; };
  /** …the entries that stand in row `res` today by such a place, each by name. One that nobody can work out now stays a place: the channel's judge says «not known now» of it. `wider` = the grains this one lies in, the nearest
   *  first (a rule's, the account's): whoever shares one chat may have it by one of them. `things` = WHAT IS ASKED ABOUT (GM.channelThings: the chat and its account): a share of the account gives a member no chat that is kept from
   *  it, and none that is kept from whoever shares it. Only those that somebody is kept from count, so a walk over every chat asks a row once.
   *  `nearer` = the grains of that chat that are nearer than this one: whom the person left out of one of them no share of this one reaches. Only those that leave somebody out count, for the same reason, and one that this release cannot read: it may leave out anybody */
  function inTeams(door, res, wider = [], things = [], nearer = []) {
    if (!anyPlace(door, res)) return NO_GRANTS;
    const m = inRun(), its = things.length && keptNow().size ? things.filter((x) => keptNow().has(GM.thingOf(x.door, x.resource))) : [], closer = nearer.filter((r) => rowOf(door, r).except.length || rowOf(door, r).unknown);
    const k = [door, res, ...wider, '', ...its.map((x) => x.resource), '', ...closer].join('\u0000'); let v = m.get(k);
    if (!v) m.set(k, v = S().heldRows(door, String(res), wider, its, closer).flatMap((r) => r.to).filter((e) => GM.ofTeam(e) || (e.worked && e.worked.team)).map((e) => ({ e, principal: GM.toChannelPrincipal(e) || { ...GM.bareOf(e), ...(e.kind === 'post' && e.key ? { key: String(e.key) } : {}) } })));   // (the lead's place, undecided: who leads now is said beside it)
    return v;
  }
  /** …as reach grants of `scope`, in the shape of grantsOf (`origin` 'team': no line of a list, so nothing that replaces or removes a line touches it) */
  const teamGrants = (res, scope, wider, things, nearer) => inTeams(DOORS.reach, res, wider, things, nearer).map(({ e, principal }) => ({ principal, scope, level: e.level === 'requestable' ? 'requestable' : 'visible', origin: 'team', at: e.at || null, by: e.by || null, except: [] }));
  /** …as access rows, in the shape of accessOf: may it send with nobody asked */
  const teamAccess = (res, wider, things, nearer) => inTeams(DOORS.reach, res, wider, things, nearer).map(({ e, principal }) => ({ principal, authority: e.authority === 'send' ? 'send' : 'draft', createdAt: e.at || null, updatedAt: e.at || null, createdBy: e.by || null, except: [] }));
  /** …as the raw-API rows of one credential, in the shape of apiGrants: whoever is kept from the account gets no raw road to it by a share either */
  const teamApi = (cred) => inTeams(DOORS.api, cred, [], GM.channelThings({ adapterId: String(cred) })).filter(({ e }) => e.tier).map(({ e, principal }) => ({ principal, scope: { kind: 'adapter', id: String(cred) }, level: 'hidden', origin: 'team', api: e.tier, ...(e.perDay ? { perDay: e.perDay } : {}), at: e.at || null, by: e.by || null, except: [] }));
  /** …does the credential's list name a place in a team, one of these tiers (none said: any)? Then who may do what there changes with the team, and what was allowed for good by it is judged with every change of one */
  const apiPlaced = (cred, tiers = null) => rowOf(DOORS.api, cred).to.some((e) => GM.ofTeam(e) && (!tiers || tiers.includes(e.tier)));
  /** every raw-API row a verdict asks: the lists', and what the teams hand on (one credential's, or all) */
  const judgedApi = (cred = null) => [...apiGrants(), ...(cred === null ? [...placedOf(DOORS.api)] : [String(cred)]).flatMap(teamApi)];

  // ── the channel spellings ──────────────────────────────────────────────────
  /** A grain's ACCESS list as channel-filter reads it: `[{principal, authority, createdAt, updatedAt, createdBy, except}]`
   *  — `except` (the row's left-out members, the model's spelling) on every row: `rowNames` judges through it. */
  function accessOf(res) {
    const r = rowOf(DOORS.reach, res);
    return viewOf(r, 'access', () => accessRowsOf(r));
  }
  const accessRowsOf = (r) => r.to.map((e) => ({
    principal: GM.toChannelPrincipal(e), authority: e.authority === 'send' ? 'send' : 'draft',
    createdAt: e.at || null, updatedAt: e.at || null, createdBy: e.by || null, except: exceptFor(e, r.except),
  })).filter((x) => x.principal);
  /** row B-88d0: …that list as a person's write would leave it: the changes the writer itself makes (grainChanges, below; a «仅本组» it is silent on stays: GM.onlyCarried), and
   *  nothing is written. `access` = the rows it stores, `except` = the exceptions it says; absent, each stays */
  function accessAfter(res, { access = accessOf(res), ...said } = {}) { const ch = grainChanges(res, { ...said, access, lift: 'always' })[0]; return accessRowsOf({ to: GM.onlyCarried(rowOf(DOORS.reach, res), ch.to).to || ch.to, except: ch.except }); }
  /** The left-out members of a grain's access row (the model's spelling). */
  function exceptOf(res) { return rowOf(DOORS.reach, res).except; }
  /** channel-acl grants of ONE row: `{principal, scope, level, origin, at, by, except}` (+ `pattern`/`derived` for a rule's). */
  // lane lg-group-parents (the U3c read, BLOCKER 1): a reach / API grant's principal keeps «仅本组» (`only`) — rebuilt bare it
  // read a «仅本组» group grant as «含子组» once the lineage is fed
  function grantsOf(res, { scope, origin, level = null }) {
    const r = rowOf(DOORS.reach, res);
    if (!r.to.length) return NO_GRANTS;   // no row (or an empty one): nothing to view — never a view kept per conversation key on the shared EMPTY row
    return viewOf(r, `g|${scope.kind}:${scope.id}|${origin}`, () => r.to.map((e) => {
      const principal = GM.toChannelPrincipal(e);
      if (!principal) return null;
      const lv = level || (e.level === 'requestable' ? 'requestable' : 'visible');
      return { principal: { kind: principal.kind, id: principal.id, name: principal.kind === 'everyone' ? null : (principal.name || null), ...(principal.only === true ? { only: true } : {}) }, scope: { ...scope }, level: lv, origin, at: e.at || null, by: e.by || null, except: exceptFor(e, r.except) };
    }).filter(Boolean));
  }
  /** The reach grants a conversation's OWN rows hold: its access (origin access), the owner's (user), approvals (request). */
  function conversationGrants(key) {
    const scope = { kind: 'conversation', id: key };
    return [...grantsOf(RES.conversation(key), { scope, origin: 'access', level: 'visible' }), ...grantsOf(RES.user(key), { scope, origin: 'user' }), ...grantsOf(RES.request(key), { scope, origin: 'request', level: 'visible' })];
  }
  /** The account-scope grants of one account: its grain's access (origin access) + any pre-unify row of another origin. */
  function accountGrants(adapterId) {
    const scope = { kind: 'adapter', id: adapterId };
    return [...grantsOf(RES.account(adapterId), { scope, origin: 'access', level: 'visible' }), ...grantsOf(RES.accountUser(adapterId), { scope, origin: 'user' })];
  }
  /** A rule's access as the DERIVED grant on ONE matching conversation (channel-acl `patternGrant`'s shape + `except`). */
  function ruleGrants(patternId, key) {
    return grantsOf(RES.rule(patternId), { scope: { kind: 'conversation', id: key }, origin: 'access', level: 'visible' }).map((g) => ({ ...g, pattern: String(patternId), derived: true }));
  }
  /** The raw-API tier rows (channel-acl's api row shape: origin api, level hidden, `api` the tier) of every credential. */
  function apiGrants() {
    const ix = doorIndex(DOORS.api);
    if (ix.unreadable) return [];
    const out = [];
    for (const [cred, r] of ix.rows) out.push(...viewOf(r, `api|${cred}`, () => apiRowsOf(cred, r)));
    return out;
  }
  const apiRowsOf = (cred, r) => r.to.map((e) => {
    const principal = GM.toChannelPrincipal(e);
    if (!principal || !e.tier) return null;
    return { principal: { kind: principal.kind, id: principal.id, name: principal.kind === 'everyone' ? null : (principal.name || null), ...(principal.only === true ? { only: true } : {}) }, scope: { kind: 'adapter', id: cred }, level: 'hidden', origin: 'api', api: e.tier, ...(e.perDay ? { perDay: e.perDay } : {}), at: e.at || null, by: e.by || null, except: exceptFor(e, r.except) };
  }).filter(Boolean);
  /** The stamp of a credential's row as it stands: what a page that shows it hands back with its Save (row B-708a) */
  const apiStampOf = (cred) => { const s = S(); return rowStamp((s ? s.rowsFor(DOORS.api, String(cred)) : [])[0] || null); };
  /** What a row of the raw API lets an asker do, by the judge of the calls itself → [its tier's rank, its calls a day] */
  const apiJudge = (row) => {
    const rows = row ? apiRowsOf(row.resource, row) : [];
    return (f) => { const v = ACL.effectiveApi({ kind: 'agent', id: f.conversationKey, groups: f.groupIds || [], inheritedGroups: f.inheritedGroupIds || [] }, row ? row.resource : '', rows), n = ACL.API_RANK[v.tier]; return [n, n ? v.perDay || BUDGET_DEFAULT.perDay : 0]; };
  };
  /** The WATCH row of a grain: `{to, except}` — who its notification may wake (a watcher row of the index whose
   *  principal it does not list wakes nobody; `except` = the members of a watching Task Group / All agents left out). */
  function watchOf(res) { return rowOf(DOORS.watch, res); }
  const pkOf = (p) => GM.principalKey(GM.fromChannelPrincipal(p));
  /** Does the watch row list this principal (channel spelling)? */
  function watchLists(res, principal) {
    const r = watchOf(res), k = pkOf(principal);
    return !!k && r.to.some((e) => GM.principalKey(e) === k);
  }
  /**
   * May a member be WOKEN through a watching principal of this grain — THE question every fan-out asks (an All agents
   * row's per-conversation items, a Task Group's round-robin and its per-member items): `admits` over the watch row's
   * entry for THAT principal alone (its `except` kept) with the member's facts. A conversation principal answers for
   * itself. → boolean.
   */
  function wakeAdmits(res, principal, { cid, groups = [], inherited = [], groupsUnreadable = false } = {}) {   // lane lg-group-parents U3c: + the member's lineage (every caller hands it — the U3c read, BLOCKER 3)
    const e = GM.fromChannelPrincipal(principal);
    if (!e || !cid) return false;
    const r = watchOf(res);
    const k = GM.principalKey(e);
    const own = r.to.filter((x) => GM.principalKey(x) === k);
    if (!own.length) return false;
    return GM.admits([{ door: DOORS.watch, resource: String(res), to: own, except: exceptFor(own[0], r.except) }], { conversationKey: String(cid), groupIds: groups, inheritedGroupIds: Array.isArray(inherited) ? inherited : [], ...(groupsUnreadable === true || inherited === null ? { groupsUnreadable: true } : {}) }).ok;   // THE STORE HELD UNREAD (lane bl-windows): the caller hands the hold (a fact) — the groups UNKNOWN
  }
  /** «WHAT IT MAY USE» (unit what-it-may-use, cure r1 — 主开发 MUST 1): WHY nothing of a grain admits one conversation, judged
   *  ENTRY BY ENTRY exactly as the door gives them (each entry its OWN 「除了」 — exceptFor: a group's / everyone's carries the
   *  row's, a conversation's own entry none), THE model over each one-entry row — used only to SAY why (the admission itself
   *  is the door's own check in channels-access mayUseFor: rowNames / principalApplies / wakeAdmits). `facts` = {conversationKey,
   *  groupIds, groupsUnreadable}. → {code: unknown_shape | groups_unreadable | excepted (+ entry, bare) | not_granted} */
  function refusalOf(door, res, facts, things = null) {   // `things`: the chat and the account it is of (row B-5418)
    const r = rowOf(door, res);
    if (r.unknown || r.unreadable) return { ok: false, code: 'unknown_shape' };
    let excepted = null, unreadable = false, kept = null;
    for (const e of r.to) {
      const v = GM.admits([{ door, resource: String(res), to: [e], except: exceptFor(e, r.except) }], facts, things);
      if (v.ok) continue;
      if (v.code === 'groups_unreadable') unreadable = true;
      else if (v.code === 'excepted' && !excepted) excepted = v.entry ? GM.bareOf(v.entry) : null;
      else if (v.kept) kept = GM.bareOf(v.kept);
    }
    if (unreadable) return { ok: false, code: 'groups_unreadable' };
    if (excepted) return { ok: false, code: 'excepted', entry: excepted };
    return { ok: false, code: 'not_granted', ...(kept ? { kept } : {}) };
  }
  /** Does a grain's notification wake ONE conversation — the fan-out's own question (`wakeAdmits`) asked for each watching
   *  principal of the row (unit what-it-may-use)? → {ok:true, via, groupId?} | the refusal (refusalOf). */
  function watchAdmitsFor(res, { cid = '', groups = [], inherited = [], groupsUnreadable = false } = {}) {   // lane lg-group-parents: + the lineage   // the follow-owed read: the hold rides the admit too (the may-use lister says what the fan-out does)
    for (const e of watchOf(res).to) {
      const p = GM.toChannelPrincipal(e);
      if (p && wakeAdmits(res, p, { cid, groups, inherited, groupsUnreadable })) return { ok: true, via: e.kind, ...(e.kind === 'group' ? { groupId: String(e.id) } : {}) };
    }
    return refusalOf(DOORS.watch, res, { conversationKey: String(cid || ''), groupIds: groups, inheritedGroupIds: Array.isArray(inherited) ? inherited : [], groupsUnreadable: !!groupsUnreadable || inherited === null });
  }
  /** A grain's 「除了」 in bare principals (what the form draws under a granted account). */
  function exceptBare(res) { return rowOf(DOORS.reach, res).except.map((e) => GM.bareOf(e)).filter(Boolean); }
  /** Any exception on the rows that decide one conversation's reach (the wake path re-asks reach only then). */
  function anyReachExcept(resList) { return resList.some((res) => rowOf(DOORS.reach, res).except.length > 0); }
  /** Does any channel row leave anybody out at all? (One flag per door index — without one, no wake path re-asks.) */
  function hasAnyExcept() {
    return [DOORS.reach, DOORS.watch].some((door) => {
      const ix = doorIndex(door);
      if (ix.anyExcept === undefined) ix.anyExcept = [...ix.rows.values()].some((r) => r.except.length > 0);
      return ix.anyExcept;
    });
  }
  /** row B-96a4: the Task Groups that some access or notification row of a channel gives to, and those that one leaves out, kept for one generation of the
   *  rows: to be of one of the first can open something, to be of one of the second can close it, so a folder of theirs that is still being read may be what
   *  a delivery waits for (GM.readEnds) */
  let namedNow = null;
  function groupsNamed() {
    const at = generation(), rows = () => [DOORS.reach, DOORS.watch].flatMap((door) => [...doorIndex(door).rows.values()]), of = (list) => list.filter((e) => e && e.kind === 'group').map((e) => String(e.id));
    if (!namedNow || namedNow.at !== at) namedNow = { at, given: new Set(rows().flatMap((r) => of(r.to))), leftOut: new Set(rows().flatMap((r) => of(r.except))) };
    return namedNow;
  }
  const groupsGiven = () => groupsNamed().given, groupsLeftOut = () => groupsNamed().leftOut;

  // ── the writes (THE ONE WRITER underneath — grants.set / setMany) ─────────────────────────────────────────────
  const entryOfAccess = (r) => {
    const p = GM.fromChannelPrincipal(r && r.principal);
    if (!p) return null;
    return { ...p, authority: r.authority === 'send' ? 'send' : 'draft', ...(Number(r.createdAt) ? { at: Number(r.createdAt) } : {}), ...(typeof r.createdBy === 'string' && r.createdBy ? { by: r.createdBy.slice(0, 64) } : {}) };
  };
  const entryOfLevel = (g, whom = null) => {   // `whom`: a principal in the grants' own words, where the channels have none for it (a place in a team, row B-5418)
    const p = whom || GM.fromChannelPrincipal(g && g.principal);
    if (!p || !['visible', 'requestable'].includes(g.level)) return null;
    return { ...p, level: g.level, ...(Number(g.at) ? { at: Number(g.at) } : {}), ...(typeof g.by === 'string' && g.by ? { by: g.by.slice(0, 64) } : {}) };
  };
  const entryOfApi = (g) => {
    const p = GM.fromChannelPrincipal(g && g.principal);
    if (!p || !GM.ENTRY_FIELDS['channel-api'].tier.includes(g.api)) return null;
    return { ...p, tier: g.api, ...(Number(g.perDay) > 0 ? { perDay: Math.min(100000, Math.floor(Number(g.perDay))) } : {}), ...(Number(g.at) ? { at: Number(g.at) } : {}) };
  };
  /** lane lg-group-parents (B-526c): ONE watcher row → its watch-row ENTRY carrying the watcher's SETTINGS (GM.ENTRY_FIELDS
   *  ['channel-watch']; `body` = its inline filter's body, when it names one). A watcher the record cannot carry whole (a value
   *  past the model's bounds — a filter body over GM.BLOB_MAX, a filter id over 512 characters) is the BARE principal, its
   *  key named in `short` (that act waits for the index's disk — setGrain). → the entry | null (no principal). */
  const entryOfWatch = (w, body, short) => {
    const p = GM.fromChannelPrincipal(w && w.principal);
    if (!p) return null;
    const e = { ...p, notify: w.notify === 'digest' ? 'digest' : 'wake', mode: w.mode === 'filtered' ? 'filtered' : 'all' };
    if (w.digestMinutes !== undefined && w.digestMinutes !== null) e.digestMinutes = w.digestMinutes;
    if (w.dailyWakeCap !== undefined && w.dailyWakeCap !== null) e.dailyWakeCap = w.dailyWakeCap;
    if (w.receiptWake === true) e.receiptWake = true;
    if (w.delivery !== undefined && w.delivery !== null) e.delivery = w.delivery;
    if (w.origin === 'agent') e.origin = 'agent';
    if (w.via) e.via = w.via;
    if (w.filterId) e.filterId = w.filterId;
    if (body) e.filter = body;
    const at = Number(w.updatedAt || w.createdAt);
    if (at > 0) e.at = at;
    if (typeof w.createdBy === 'string' && w.createdBy) e.by = w.createdBy.slice(0, 64);
    if (GM.normEntry(e, DOORS.watch)) return e;
    if (short) short.push(GM.principalKey(p));
    return p;
  };
  /** lane lg-group-parents (B-526c): a CARRIED watch entry → the index's watcher row it stands for (the settings; `prev` = the
   *  index's own row of that principal, whose created-at, estimate and pace ledger are kept). null = the entry carries none
   *  (an older record: the index's row is the only settings). */
  function watcherOfEntry(e, prev = null) {
    if (!e || (e.notify !== 'wake' && e.notify !== 'digest')) return null;
    const principal = GM.toChannelPrincipal(e);
    if (!principal) return null;
    const at = Number(e.at) || null;
    return {
      principal, notify: e.notify, mode: e.mode === 'filtered' ? 'filtered' : 'all', filterId: e.filterId || null,
      ...(e.digestMinutes !== undefined ? { digestMinutes: e.digestMinutes } : {}), ...(e.dailyWakeCap !== undefined ? { dailyWakeCap: e.dailyWakeCap } : {}),
      receiptWake: e.receiptWake === true, ...(e.delivery ? { delivery: e.delivery } : {}), ...(e.origin === 'agent' ? { origin: 'agent' } : {}), ...(e.via ? { via: e.via } : {}),
      createdAt: prev && prev.createdAt ? prev.createdAt : at, updatedAt: at, createdBy: prev && prev.createdBy ? prev.createdBy : (e.by || 'user'),
      estimateAtSet: prev ? prev.estimateAtSet || null : null, stats: prev && prev.stats ? prev.stats : { wakes: [], hits: [] },
    };
  }
  const exceptEntries = (list) => (Array.isArray(list) ? list.map((x) => (x && (x.kind === 'agent' || x.kind === 'everyone') ? GM.fromChannelPrincipal(x) : GM.bareOf(x))).map((x) => x || { kind: 'invalid' }) : []);
  /** The changes ONE grain write makes — its access row and its watch row (`except` / `watchExcept` = the lists to keep:
   *  absent ⇒ the stored ones). lane held-except-doors: a row with no Task Group / All agents left KEEPS its exceptions (they
   *  hold again when one is given back — a write never drops an exception it did not name); `removeExcept` /
   *  `watchRemoveExcept` name the ones the person's Save takes away. r2 (主开发's acceptance, MAJOR — the compat assignment,
   *  an agent's own watch and the owner's Approve put a member on the row BY ITSELF over its kept exception ⇒
   *  except_conflicts, a 500): a write that keeps the stored list (`except` absent) and gives a member its OWN entry LIFTS
   *  that member's own exception BY NAME (`lift`: 'always' — the owner's writes —, 'dormant' — an agent's own: only where
   *  no Task Group / All agents entry is on the row, a live exception is the owner's to lift —, false); a list the caller
   *  sent is never edited here (a member both given and left out there ⇒ except_conflicts, the caller's contradiction). */
  function grainChanges(res, { access = null, watchers = null, except = undefined, watchExcept = undefined, removeExcept = [], watchRemoveExcept = [], lift = false, bodies = null, rule = undefined, blocks = undefined, clearedAt = null, short = null } = {}) {   // lane lg-group-parents B-526c: + the carried settings (`bodies` = filter id → an inline filter's body), `rule`, `blocks`; `short` collects what could not be carried
    const rowOfChange = (door, to, stored, given, named) => {
      let ex = given === undefined ? stored : exceptEntries(given);
      const rx = Array.isArray(named) ? [...named] : [];
      if (given === undefined && (lift === 'always' || (lift === 'dormant' && !to.some((e) => e.kind === 'group' || e.kind === 'everyone')))) {
        const own = new Set(to.map((e) => GM.principalKey(e)));
        const up = ex.filter((e) => own.has(GM.principalKey(e)));
        if (up.length) { ex = ex.filter((e) => !own.has(GM.principalKey(e))); rx.push(...up.map((e) => GM.principalKey(e))); }
      }
      return { door, resource: res, to, except: ex, removeExcept: rx };
    };
    const out = [];
    const ruleOf = (ch) => (rule ? { ...ch, rule } : ch);   // B-526c: a rule's record rides both of its rows
    if (access) out.push(ruleOf(rowOfChange(DOORS.reach, access.map(entryOfAccess).filter(Boolean), [...exceptOf(res)], except, removeExcept)));
    if (watchers) {
      const bodyOf = (w) => (bodies && w && w.mode === 'filtered' && w.filterId && bodies.get(w.filterId)) || null;
      const ch = ruleOf(rowOfChange(DOORS.watch, watchers.map((w) => entryOfWatch(w, bodyOf(w), short)).filter(Boolean), [...watchOf(res).except], watchExcept, watchRemoveExcept));   // B-526c: each entry its watcher's settings
      // r937 MUST 2: a write that EMPTIES a stored watch row keeps it, stamped `cleared` — the boot can then redo the removal its
      // index copy may not have landed (a row deleted from the record is a removal no boot can read back)
      const emptied = !ch.to.length && clearedAt && doorIndex(DOORS.watch).rows.has(String(res));
      // r1040: a row already cleared and still empty keeps its FIRST stamp (no record write, audit line or broadcast for nothing)
      const was = doorIndex(DOORS.watch).rows.get(String(res));
      const clearedStamp = was && was.cleared && !was.to.length ? was.cleared : clearedAt;
      out.push({ ...ch, ...(Array.isArray(blocks) ? { blocks } : {}), ...(emptied ? { cleared: clearedStamp } : {}) });   // r1040: the carried blocks list, [] included
    }
    return out;
  }
  /** WHAT WOULD THIS SAVE OF A GRAIN GIVE that does not stand (row B-708a) → by name, [] = nothing. `lists`: what is saved, `was`: what stands ({ access, watchers, bodies }), both turned into
   *  rows by the one writer. Access: whom the row lets in, «send» over «draft». Who is notified: its settings have no order here, so one that is not as it stands counts as given. */
  function grainGives(res, lists, was) {
    const rows = (l) => Object.fromEntries(grainChanges(res, l).map(({ door, resource, to, except }) => [door, { door, resource, to, except }])), a = rows(was), b = rows(lists);
    const said = (door) => ({ ...b[door], to: GM.onlyCarried(a[door], b[door].to).to || b[door].to });   // «this group only» that a body is silent on stays (the one writer's rule): it is judged so
    const more = (door, tag, judge) => (b[door] ? GSV.rowGives(a[door], said(door), judge).map((who) => `${tag} ${who}`) : []);
    return [...more(DOORS.reach, 'access', GSV.ranked((e) => (e.authority === 'send' ? 2 : 1))), ...more(DOORS.watch, 'notify', GSV.unlike(a[DOORS.watch]))];
  }
  /** ONE grain's rows, written together (all or nothing). → the store's answer; lane lg-group-parents B-526c: + `short` = the
   *  watchers (principal keys) and `rule` the record could not carry whole — the caller's act then waits for the index's disk. */
  /** r2933 (line 575's must) — WHAT A GRAIN's ROWS CARRY, BY THE SAVE's OWN BOUNDS: ONE rule for setGrain's write and the start's
   *  heal (never a second copy of it): the rule's record (past its bound ⇒ not carried, short 'rule'), the agents' blocks (a list
   *  the record cannot carry ⇒ short 'blocks'), the inline filter bodies (past the TOTAL bound over every other watch row's ⇒
   *  none, short 'bodies'). → {rule, blocks, bodies, short} */
  function carriedOf(res, lists = {}) {
    const short = [];
    const rule = lists && lists.rule !== undefined && lists.rule !== null ? (GM.rowFieldsOf(DOORS.reach, res, { rule: lists.rule }).fields.rule || null) : undefined;
    if (rule === null) short.push('rule');
    // r937: the agents' blocks the record cannot carry (past LIST_MAX, a key it cannot read) are not carried — that act waits for
    // the index's disk (never a refusal of the person's whole save)
    let blocks = lists && Array.isArray(lists.blocks) ? lists.blocks : undefined;
    if (blocks && GM.rowFieldsOf(DOORS.watch, res, { blocks }).bad) { blocks = undefined; short.push('blocks'); }
    // r937 (d): THE RECORD'S CARRIED BODIES HAVE A TOTAL BOUND (CARRY_BODIES_MAX, every watch row's inline filter bodies together):
    // past it this write carries none of its bodies and waits for the index's disk, as a body over its own bound does
    let bodies = lists && lists.bodies instanceof Map ? lists.bodies : null;
    if (bodies && bodies.size) {
      let total = 0;
      // r3020: `batch` = the bodies the rows ahead of this one in the SAME write carry (the heal's one setMany — the index does not see
      // them yet): those rows are counted by what they will carry, never by what the index still holds for them
      const batch = lists && lists.batch instanceof Map ? lists.batch : null;
      for (const [r2, row] of doorIndex(DOORS.watch).rows) if (r2 !== String(res) && !(batch && batch.has(r2))) for (const e of row.to) if (e && e.filter) total += Buffer.byteLength(JSON.stringify(e.filter), 'utf8');
      if (batch) for (const [r2, n] of batch) if (r2 !== String(res)) total += Number(n) || 0;
      for (const b of bodies.values()) total += Buffer.byteLength(JSON.stringify(b), 'utf8');
      if (total > CARRY_BODIES_MAX) { bodies = null; short.push('bodies'); }
    }
    return { rule: rule || undefined, blocks, bodies, short };
  }
  function setGrainRows(res, lists, by) {
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    const { rule, blocks, bodies, short } = carriedOf(res, lists);
    const ch = grainChanges(res, { ...lists, bodies, blocks, rule, short });
    const r = ch.length ? s.setMany(ch, by) : { ok: true, changed: [] };
    return r && r.ok ? { ...r, short } : r;
  }
  /** lane lg-group-parents (B-526c): every channel row that CARRIES something the boot's completion reads — a watch row with a
   *  watcher's settings or the agents' blocks, a rule's row with its record. → [{door, resource, to, rule?, blocks?}] (the
   *  normalized index; an unreadable store ⇒ none — nothing is completed from a record that cannot be read). */
  function rowsCarrying() {
    const out = [];
    for (const door of [DOORS.watch, DOORS.reach]) {
      const ix = doorIndex(door);
      if (ix.unreadable) return [];
      for (const [resource, r] of ix.rows) {
        if (r.unknown) continue;
        const settings = door === DOORS.watch && r.to.some((e) => e.notify === 'wake' || e.notify === 'digest');
        if (settings || r.rule || r.blocks || r.cleared) out.push({ door, resource, to: r.to, ...(r.rule ? { rule: r.rule } : {}), ...(r.blocks ? { blocks: r.blocks } : {}), ...(r.cleared ? { cleared: r.cleared } : {}) });
      }
    }
    return out;
  }
  /** r2541 (a) / r2548 — THE HEAL's READ: every channel row an OLDER release rewrote WITHOUT what this release carries (its row model
   *  kept the entry, dropped the settings and the row's fields): a watch row with entries none of which holds settings and no
   *  `blocks` field (nor `cleared`), a rule's reach row with no `rule`. → [{door, resource, to, except}] (an unreadable store ⇒ none). */
  function rowsShort() {
    const out = [];
    for (const door of [DOORS.watch, DOORS.reach]) {
      const ix = doorIndex(door);
      if (ix.unreadable) return [];
      for (const [resource, r] of ix.rows) {
        if (r.unknown) continue;
        if (door === DOORS.watch && r.to.length && !r.blocks && !r.cleared && !r.to.some((e) => typeof e.notify === 'string')) out.push({ door, resource, to: r.to, except: r.except });
        if (door === DOORS.reach && resource.startsWith('rule:') && !r.rule) out.push({ door, resource, to: r.to, except: r.except });
      }
    }
    return out;
  }
  /** THE HEAL's WRITE (r3020 — THE HEAL COSTS ONE WRITE WHEN NOTHING IS REFUSED): every whole row (`{door, resource, to, except,
   *  rule?, blocks?}`, WHO as stored) in ONE setMany through the ONE writer. A refusal names its row (the store's check, before
   *  anything is written): that row is set aside and the rest are handed again AT ONCE — no yield between, so no save lands between
   *  two of these writes (r2933 (2): a refused row is that row's alone, the others land). A refusal that names no row (the store
   *  unreadable, its write refused) refuses every row left. The rows' own `at` / `by` become the heal's («boot»); their entries
   *  keep theirs. → {ok, changed: [{door, resource}], refused: [{door, resource, code, error}]} */
  function healRows(changes, by = 'boot') {
    const s = S();
    let left = (Array.isArray(changes) ? changes : []).map((c) => ({ removeExcept: [], ...c }));
    const refused = [];
    const refuseAll = (r) => { for (const c of left) refused.push({ door: c.door, resource: c.resource, code: (r && r.code) || 'refused', error: (r && r.error) || 'refused' }); return { ok: false, changed: [], refused }; };
    if (!s) return refuseAll({ code: 'store_unreadable', error: 'the grants store is not available — nothing was written' });
    while (left.length) {
      const r = s.setMany(left, by);
      if (r && r.ok) return { ok: true, changed: r.changed || [], refused };
      const i = r && r.door !== undefined ? left.findIndex((c) => c.door === r.door && String(c.resource) === String(r.resource)) : -1;
      if (i < 0) return refuseAll(r);
      refused.push({ door: left[i].door, resource: left[i].resource, code: r.code || 'refused', error: r.error || 'refused' });
      left = left.filter((_, j) => j !== i);
    }
    return { ok: true, changed: [], refused };
  }
  /** One principal's row in a conversation's `#user` / `#request` row (null level ⇒ removed). */
  function setLevel(res, principal, level, { at = null, by = 'user', whom = null } = {}) {   // `whom` (row B-5418): who gets it, where that is the place in a team of the conversation `principal` that asked
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    const r = rowOf(DOORS.reach, res);
    if (r.unreadable || r.unknown) return { ok: false, code: 'store_unreadable', error: 'this conversation\'s reach rows cannot be read — nothing was written' };
    const own = pkOf(principal), k = whom ? GM.principalKey(whom) : own;
    const rest = r.to.filter((e) => GM.principalKey(e) !== k);
    const add = level ? entryOfLevel({ principal, level, at, by }, whom) : null;
    const up = add ? r.except.filter((e) => [k, own].includes(GM.principalKey(e))) : [];   // lane held-except-doors r2: granted by itself ⇒ its own exception lifted, by name
    return s.set(DOORS.reach, res, { to: add ? [...rest, add] : rest, except: r.except.filter((e) => !up.includes(e)), removeExcept: up.map((e) => GM.principalKey(e)), ...(whom && !add ? { removePlaces: [k] } : {}) }, by);
  }
  /** A credential's whole tier list (`rows` in channel-acl's api shape). lane held-except-doors: the exceptions are kept with
   *  no Task Group / All agents left (they hold again when one is given back); `removeExcept` names the ones the Save takes away. */
  function setApiRows(cred, rows, { except = undefined, removeExcept = [], by = 'user', base = undefined } = {}) {   // `base`: a page's Save (row B-708a; src/server/grants-store.js `set`)
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    if ((Array.isArray(rows) ? rows : []).some((g) => g && g.windows !== undefined)) return { ok: false, code: 'window_one_door', error: 'a tier save carries no hour window — it is written by its own door only' };   // r5809
    // r5809: a tier save KEEPS each stored hour window as it is (its own door alone writes one); an entry that is a window only (its
    // tier comes another way) stays. r5931 M5 / (f): TAKING ACCESS AWAY ENDS THE HOUR in the same act — a conversation whose own tier
    // this save removes or lowers loses its windows, and a window-only entry loses them when the save removes or lowers any other entry
    // (its tier came that way); an ended window leaves at every write of its row
    const storedTo = rowOf(DOORS.api, cred).to, t0 = now();
    const rank = (e) => API_TIER_ORDER.indexOf((e && e.tier) || 'none');
    const nextTo = (Array.isArray(rows) ? rows : []).map(entryOfApi).filter(Boolean);
    const nextOf = new Map(nextTo.map((e) => [GM.principalKey(e), e]));
    const shrank = (e) => { const n = nextOf.get(GM.principalKey(e)); return !!(e && e.tier) && (!n || rank(n) < rank(e)); };
    // r5982 (a): an exception ADDED takes access away too (a Task Group's or All agents' member left out) — the window-only entries end
    const storedEx = new Set(rowOf(DOORS.api, cred).except.map((e) => GM.principalKey(e)));
    const exceptGrew = except !== undefined && exceptEntries(except).some((e) => !storedEx.has(GM.principalKey(e)));
    const othersShrank = exceptGrew || storedTo.some((e) => !GM.ofTeam(e) && !(Array.isArray(e.windows) && e.windows.length && !e.tier) && shrank(e));   // (row B-5418: a place in a team is never on the page's list, and stays on this one: nobody's access went)
    const kept = new Map(storedTo.filter((e) => e && Array.isArray(e.windows) && e.windows.length).map((e) => [GM.principalKey(e), e])
      .map(([k, e]) => [k, { e, windows: (e.tier ? shrank(e) : othersShrank) ? [] : e.windows.filter((w) => Number(w.until) > t0) }]));
    const to = nextTo.map((e) => { const k = GM.principalKey(e), w = kept.get(k); if (!w) return e; kept.delete(k); return w.windows.length ? { ...e, windows: w.windows } : e; });
    for (const w of kept.values()) if (w.windows.length) to.push({ ...GM.bareOf(w.e), windows: w.windows });
    const ex = except === undefined ? [...rowOf(DOORS.api, cred).except] : exceptEntries(except);
    return s.set(DOORS.api, String(cred), { to, except: ex, removeExcept: Array.isArray(removeExcept) ? removeExcept : [], base }, by, { judge: apiJudge });
  }
  /** r5809 (lane bl-proposals): THE HOUR WINDOW's ONE DOOR — `fn(entry)` (src/channel-api-window.js open / close, over the
   *  conversation's OWN channel-api entry as stored, a bare one when it has none) answers {ok, entry, window?}; the entry is written back,
   *  every other entry and the row's exceptions as stored, through the grants store's window door. An entry left with no tier and no
   *  window leaves the row. → {ok, window} | a refusal by name. */
  function setApiWindow(cred, principal, fn, { by = 'user' } = {}) {
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    const pe = GM.fromChannelPrincipal(principal);
    if (!pe || pe.kind !== 'conversation') return { ok: false, code: 'window_not_conversation', error: 'an hour window is a conversation\'s own' };
    const [stored] = s.rowsFor(DOORS.api, String(cred));
    const to = stored && Array.isArray(stored.to) ? stored.to.map((e) => ({ ...e })) : [];
    const k = GM.principalKey(pe), i = to.findIndex((e) => GM.principalKey(e) === k);
    const r = fn(i >= 0 ? to[i] : { ...pe });
    if (!r || !r.ok) return r || { ok: false, code: 'window_refused', error: 'the window could not be written' };
    const next = r.entry, empty = !next.tier && !(Array.isArray(next.windows) && next.windows.length);
    if (i >= 0) { if (empty) to.splice(i, 1); else to[i] = next; } else if (!empty) to.push(next);
    // r5931 (f): every ENDED window of the row leaves at this write (each entry's), and an entry left with nothing leaves the row
    const t0 = now();
    for (let j = to.length - 1; j >= 0; j--) {
      const e = to[j];
      if (!Array.isArray(e.windows)) continue;
      const live = e.windows.filter((w) => Number(w.until) > t0);
      if (live.length === e.windows.length) continue;
      if (live.length) to[j] = { ...e, windows: live };
      else { const { windows, ...rest } = e; if (rest.tier) to[j] = rest; else to.splice(j, 1); }
    }
    const w = s.set(DOORS.api, String(cred), { to, except: stored && Array.isArray(stored.except) ? stored.except : [] }, by, { windowDoor: true });
    return w.ok ? { ok: true, window: r.window || null } : w;
  }
  /** r5809: every hour window of the raw-API rows (the owner's view, the API access dialog's «Allowed for an hour»): {cred, conv, cls, until, at}. */
  function apiWindows() {
    const ix = doorIndex(DOORS.api);
    if (ix.unreadable) return [];
    const out = [];
    for (const [cred, r] of ix.rows) for (const e of r.to) if (e && e.kind === 'conversation' && Array.isArray(e.windows)) for (const w of e.windows) out.push({ cred, conv: e.key, cls: w.cls, until: w.until, at: w.at });
    return out;
  }
  /** r5809: the conversation's own entry of a credential's raw-API row (its windows the call road asks live), or null. */
  function apiEntryOf(cred, principal) {
    const pe = GM.fromChannelPrincipal(principal);
    if (!pe || pe.kind !== 'conversation') return null;
    const k = GM.principalKey(pe);
    return rowOf(DOORS.api, String(cred)).to.find((e) => GM.principalKey(e) === k) || null;
  }
  /** lane held-except-doors r2: the exceptions as STORED (the store's own row — one this release cannot read included, which
   *  the normalized index reads as none) — what a removal names. */
  const storedExcept = (s, door, res) => { const [r] = s.rowsFor(door, res); return r && Array.isArray(r.except) ? r.except : []; };
  /** Every channel row of one account (its grains, its conversations' rows, its rules) — an account removed. */
  function removeAccount(adapterId, { patternIds = [], by = 'user' } = {}) {
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    const list = [];
    // 主开发 r13977 K1 (round 316): A REMOVED ACCOUNT KEEPS NO GRANT OF ANY KIND — its raw-API tier row goes WHOLE (its tiers, its hour
    // windows, its exceptions), as its reach and watch rows do: that row is keyed by the account's id, and the next record to carry the
    // same id (a take-back, or the bare kind reused by another mailbox) must never inherit a tier the person never gave it
    { const [api] = s.rowsFor(DOORS.api, String(adapterId)); if (api) list.push({ door: DOORS.api, resource: String(adapterId), to: [], except: [], removePlaces: true, removeExcept: storedExcept(s, DOORS.api, String(adapterId)) }); }
    for (const door of [DOORS.reach, DOORS.watch]) {
      for (const res of [RES.account(adapterId), RES.accountUser(adapterId), ...patternIds.map(RES.rule), ...resourcesOf(door, `conversation:${adapterId}/`)]) if (doorIndex(door).rows.has(res)) list.push({ door, resource: res, to: [], except: [], removePlaces: true, removeExcept: storedExcept(s, door, res) });   // lane held-except-doors: the account is gone — its exceptions go by name
    }
    return list.length ? s.setMany(list, by) : { ok: true, changed: [] };
  }
  /** A rule removed: its access row and its watch row. */
  function removeRule(patternId, { by = 'user' } = {}) {
    const s = S();
    if (!s) return { ok: false, code: 'store_unreadable', error: 'the grants store is not available — nothing was written' };
    const res = RES.rule(patternId);
    const list = [DOORS.reach, DOORS.watch].filter((d) => doorIndex(d).rows.has(res)).map((door) => ({ door, resource: res, to: [], except: [], removePlaces: true, removeExcept: storedExcept(s, door, res) }));   // lane held-except-doors: the rule is gone — by name
    return list.length ? s.setMany(list, by) : { ok: true, changed: [] };
  }

  return {
    DOORS, RES, grainResource, rowOf, resourcesOf, refusalOf, watchAdmitsFor, exceptBare, generation, plainGeneration, hasConversationRows, ruleIdsWithRows, ownConversationKeys, accessOf, exceptOf, conversationGrants, accountGrants, ruleGrants, apiGrants, anyPlace, teamsMoved, teamsAt, keptChat, keptChats, apiPlaced, teamGrants, teamAccess, judgedApi, apiStampOf, watchOf,
    watchLists, wakeAdmits, anyReachExcept, hasAnyExcept, groupsGiven, groupsLeftOut, accessAfter, grainChanges, grainGives, setGrainRows, setLevel, setApiRows, setApiWindow, apiWindows, apiEntryOf, removeAccount, removeRule, store: S, landing: (fn, then, how) => GS.landing(S(), fn, then, how), onNotSaved: (fn) => { notSaved = fn; },
    notGiven: () => ({ ok: false, code: 'not_written', error: GS.NOT_SAVED.given, grantHalf: 'given' }),   // B-574d: what a door answers for a right that the disk did not take and that is taken back already
    close: () => { if (bound && typeof bound.landNow === 'function') bound.landNow('grants.json, the channels engine stops'); },   // B-574d: a stopped engine leaves no row of its doors in the air (its own files land in its store's close)
    entryOfWatch, watcherOfEntry, rowsCarrying, CARRY_BODIES_MAX,   // lane lg-group-parents B-526c
    rowsShort, healRows, carriedOf,   // r2541 (a) / r2933 / r3020: the heal at a start, by the save's own bounds, in one write
    unread,   // r3059: the grants unread — the wall every remover asks
  };
}

/**
 * THE MIGRATION'S MAPPER (2026-10-grants-unify) — the channel index as it stands (PURE over the doc; `F` = channel-filter
 * for the legacy grain read — a pre-split record's single assignment lifted the way every pre-unify reader lifted it)
 * → the rows. A conversation's access-origin reach rows mirror its access list (the access list is the source); its
 * user / request rows map one-to-one (a `hidden` row grants nothing and is not carried); the account grants of origin
 * access mirror the account grain; any other origin at account scope → `account:<id>#user`. → `{rows, unknown}`.
 */
function rowsOfChannelIndex(doc, { F } = {}) {
  const ix = doc && typeof doc === 'object' ? doc : {};
  const rows = [], unknown = [];
  const push = (door, resource, to, except = []) => { if (to.length) rows.push({ door, resource, to, except }); };
  const acc = (access) => GM.fromChannelAccess(access).to;
  const watch = (watchers) => GM.fromChannelWatchers(watchers).to;
  const legacyConv = (en) => (en && en.assignment && en.assignment.principal ? en.assignment : null);
  for (const [id, g] of Object.entries(ix.accountAssignments || {})) {
    if (!g) continue;
    const gr = F.grainOf(g);
    push('channel-reach', RES.account(id), acc(gr.access));
    push('channel-watch', RES.account(id), watch(F.grainOf(g, undefined, { inherited: ['everyone:*'] }).watchers));   // every watcher listed: access still decides who is in effect
  }
  for (const [id, pa] of Object.entries(ix.patternAssignments || {})) {
    if (!pa) continue;
    const gr = F.grainOf(pa);
    push('channel-reach', RES.rule(id), acc(gr.access));
    push('channel-watch', RES.rule(id), watch(F.grainOf(pa, undefined, { inherited: ['everyone:*'] }).watchers));
  }
  for (const [key, en] of Object.entries(ix.conversations || {})) {
    if (!en) continue;
    const gr = F.grainOf({ access: en.access, watchers: en.watchers }, legacyConv(en), { inherited: ['everyone:*'] });
    push('channel-reach', RES.conversation(key), acc(gr.access));
    push('channel-watch', RES.conversation(key), watch(gr.watchers));
    // a row on a conversation's own list reached THAT conversation (the pre-unify reader asked each conversation's list) —
    // an account-scoped one kept there included: carried as that conversation's (never widened to the account)
    const mine = (x) => x && x.scope && ((x.scope.kind === 'conversation' && x.scope.id === key) || (x.scope.kind === 'adapter' && x.scope.id === en.adapterId));
    const own = (Array.isArray(en.reachEntries) ? en.reachEntries : []).filter(mine);
    push('channel-reach', RES.user(key), GM.fromChannelRows(own.filter((x) => x.origin !== 'request' && x.origin !== 'access' && x.origin !== 'assignment')).to);
    push('channel-reach', RES.request(key), GM.fromChannelRows(own.filter((x) => x.origin === 'request')).to);
    for (const x of Array.isArray(en.reachEntries) ? en.reachEntries : []) if (x && !mine(x)) unknown.push({ where: `conversation ${key}`, why: 'a reach row scoped to another conversation or account' });
  }
  const byAcct = new Map();
  for (const g of Array.isArray(ix.accountGrants) ? ix.accountGrants : []) {
    if (!g || !g.scope || g.scope.kind !== 'adapter') { unknown.push({ where: 'accountGrants', why: 'not an account-scope row' }); continue; }
    if (g.origin === 'access' || g.origin === 'assignment') continue;   // the account grain's access list is the source
    if (!byAcct.has(g.scope.id)) byAcct.set(g.scope.id, []);
    byAcct.get(g.scope.id).push(g);
  }
  for (const [id, list] of byAcct) push('channel-reach', RES.accountUser(id), GM.fromChannelRows(list).to);
  const byCred = new Map();
  for (const g of Array.isArray(ix.apiGrants) ? ix.apiGrants : []) {
    if (!g || !g.scope || !g.scope.id) { unknown.push({ where: 'apiGrants', why: 'a row with no credential' }); continue; }
    if (!byCred.has(g.scope.id)) byCred.set(g.scope.id, []);
    byCred.get(g.scope.id).push(g);
  }
  for (const [cred, list] of byCred) push('channel-api', String(cred), GM.fromChannelApiRows(list).to);
  return { rows, unknown };
}

module.exports = { create, rowsOfChannelIndex, grainResource, RES, DOORS, CHANNEL_DOORS };
