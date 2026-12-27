'use strict';
/**
 * AGENT REACH — PURE (imports only src/msg-acl.js, PURE → PURE, for the
 * ordering discipline and the widen-only law, and src/grant-model.js — THE
 * one admission, lane grants-unify; nothing else). The rows themselves are
 * rows of the grants store (src/server/channels-grants.js hands them here in
 * this module's grant shape, each with its row's `except`).
 * docs/design-communication-panel.zh.md §8, §11, decision 16.
 *
 *  level : 'hidden' < 'requestable' < 'visible'
 *  grant : { principal:{kind:'agent'|'group'|'everyone', id}, scope:{kind:'conversation'|'adapter', id},
 *            level, origin:'user'|'access'|'request' (| legacy 'assignment'), at, by }
 *
 *  · EVERYTHING DEFAULTS TO `hidden`. There is no "inherit from the platform":
 *    a platform's own ACL says what a USER may see, never what an AGENT may.
 *  · An agent INHERITS its groups and may be WIDENED individually; the
 *    effective level is the MAX over every applicable grant. Narrowing one
 *    member below its group is impossible BY CONSTRUCTION — the same rule as
 *    msg-acl's override, for the same reason: a widen-only model can be
 *    reasoned about, a mixed one cannot. (lane grants-unify: a member can be
 *    LEFT OUT of one group row — that row's `except` — which removes it from
 *    the set the row names; it never pushes it below its OWN rows.)
 *  · `requestable` is the middle: the agent may file a request; approving it
 *    writes EXACTLY ONE `visible` grant for (that principal, that scope) and
 *    touches no group default.
 *  · `hidden` is total: not listed, not searchable, not addressable — an id
 *    obtained elsewhere gets the SAME uniform error as a nonexistent one.
 *  · `origin` is the ONE reason the machine ever deletes a grant: removing
 *    an ACCESS row (R4, 2026-09-27 — the owner's "Grant access…", the first
 *    of the two operations) removes only its own `access` row; a request
 *    approval is distinguishable from a hand-written grant; the panel can
 *    say WHY a principal sees something. `assignment` is the pre-R4 name of
 *    `access` — still honoured as a row, renamed by the migration.
 *
 *  · ALL AGENTS (lane everyone-principal, 2026-10-02): `{kind:'everyone', id:'*'}`
 *    is a principal like any other — ONE row per (everyone, scope, origin),
 *    applying to EVERY agent conversation, now and later. It joins the MAX:
 *    an agent's own row (or its group's) never narrows it below All, and
 *    removing the All row leaves every specific row exactly as it was (they
 *    are separate rows, never folded into it). `via:'everyone'` names it.
 *
 *  THE BUILT-IN AGENTS ADAPTER answers reach with msg-acl, not with this
 *  module (§12.3 — that question already has an answer inside); `fromMsgLevel`
 *  is the ONE crosswalk from that ladder onto this one.
 */
const msgAcl = require('./msg-acl.js');
const GM = require('./grant-model.js'); // PURE → PURE: THE grant model (lane grants-unify — a row names a principal through `admits`)

const LEVELS = Object.freeze(['hidden', 'requestable', 'visible']);
const RANK = Object.freeze({ hidden: 0, requestable: 1, visible: 2 });
const GRANT_ORIGINS = Object.freeze(['user', 'access', 'request', 'assignment', 'api']);
/** THE RAW API TIER (B-2198, docs/design-channel-raw-api.md): a SEPARATE axis on the same row shape — `api` on a row
 *  of origin `api` (level `hidden`: it widens no reach), scope = the credential (an account id, or `mount:<id>`).
 *  Widen-only like the levels: the effective tier is the MAX over every applicable row. Default `none`. */
const API_TIERS = Object.freeze(['none', 'read', 'write-ask', 'write-auto', 'write-all']);
const API_RANK = Object.freeze({ none: 0, read: 1, 'write-ask': 2, 'write-auto': 3, 'write-all': 4 });
/** 完全信任 (`write-all`) names ONE principal the owner fully trusts — one agent (a conversation), never a group (its
 *  members join by cwd, so a group row reaches conversations nobody named — tier-verify M1) and never every agent: any
 *  other row is refused here (`write_all_named_only`), and one already stored (a hand edit, an old import) answers as
 *  write-auto at most. */
const API_NAMED_ONLY = 'write-all';
const PRINCIPAL_KINDS = Object.freeze(['agent', 'group', 'everyone']);
/** THE everyone principal's ONE id (the picker's `EVERYONE_ID`; every list model spells it so). */
const EVERYONE_ID = '*';
const SCOPE_KINDS = Object.freeze(['conversation', 'adapter']);
// The two ladders share a SHAPE (three ranked levels, MAX-combined, widen
// only); asserting it at load is what keeps the crosswalk below honest.
if (msgAcl.LEVELS.length !== 3 || !msgAcl.RANK || msgAcl.RANK[msgAcl.LEVELS[2]] !== 2) throw new Error('channel-acl: msg-acl no longer has the three-rung ladder this module mirrors');

/** THE uniform not-found: a hidden conversation and a nonexistent one give
 *  byte-identical answers (no existence oracle). */
const NOT_FOUND_TEXT = 'no such conversation (not found, or not visible to you) — `vibespace-channels list` shows your reach';
function notFound() { return { ok: false, code: 'not-found', error: NOT_FOUND_TEXT }; }
/** lane channels-proposals-recall: the same uniform answer for a verb that ACTS on a conversation (`recall`), said as
 *  what it is — not visible to the caller — with the door the USER opens (an agent stops filing feedback for a grant
 *  only the user gives). Byte-identical for a conversation outside the caller's reach and one that does not exist. */
const NOT_VISIBLE_TEXT = 'not visible to you — no such conversation, or one outside the reach the user granted you; the user grants reach in Channels (the account\'s ⋯ → Reach & policy…); where `vibespace-channels list --all` shows it as requestable, `vibespace-channels request <conv> "why"` asks';
function notVisible() { return { ok: false, code: 'not-visible', error: NOT_VISIBLE_TEXT }; }

const normLevel = (v) => (RANK[v] !== undefined ? v : 'hidden');
const canSee = (lv) => RANK[normLevel(lv)] >= RANK.visible;
const canRequest = (lv) => normLevel(lv) === 'requestable';
/** Widen-only combine (msg-acl's `bump`, spelled once here). */
const widen = (best, lv) => (RANK[normLevel(lv)] > RANK[normLevel(best)] ? normLevel(lv) : normLevel(best));

/** msg-acl's answer about an AGENT CONVERSATION, on this ladder. `visible`
 *  and `messageable` both mean "may see"; whether anything may be SENT is a
 *  separate axis (assignment authority × convCaps), never a reach level. */
function fromMsgLevel(msgLevel) {
  return msgAcl.canSee(msgLevel) ? 'visible' : 'hidden';
}

/** A stable id for one (principal, scope, origin) row — the unit of add/remove. */
function grantId(g) {
  return `${g.principal.kind}:${g.principal.id}|${g.scope.kind}:${g.scope.id}|${g.origin}`;
}

function validateGrant(input = {}) {
  const g = input && typeof input === 'object' ? input : {};
  const p = g.principal && typeof g.principal === 'object' ? g.principal : null;
  if (!p || !PRINCIPAL_KINDS.includes(p.kind)) return { ok: false, error: `principal.kind must be ${PRINCIPAL_KINDS.join('|')}` };
  // the everyone principal has ONE id: whatever the caller sent, it is stored as '*'
  const pid = p.kind === 'everyone' ? EVERYONE_ID : String(p.id || '').trim();
  if (!pid) return { ok: false, error: 'principal.id is required' };
  const s = g.scope && typeof g.scope === 'object' ? g.scope : null;
  if (!s || !SCOPE_KINDS.includes(s.kind)) return { ok: false, error: `scope.kind must be ${SCOPE_KINDS.join('|')}` };
  const sid = String(s.id || '').trim();
  if (!sid) return { ok: false, error: 'scope.id is required' };
  if (!LEVELS.includes(g.level)) return { ok: false, error: `level must be ${LEVELS.join('|')}` };
  if (!GRANT_ORIGINS.includes(g.origin)) return { ok: false, error: `origin must be ${GRANT_ORIGINS.join('|')} — every grant says who wrote it` };
  const grant = {
    principal: { kind: p.kind, id: pid.slice(0, 256), name: p.kind === 'everyone' ? null : (p.name ? String(p.name).slice(0, 200) : null), ...(p.kind === 'group' && typeof p.only === 'boolean' ? { only: p.only } : {}) },   // the chain's cure (C): + «仅本组»
    scope: { kind: s.kind, id: sid.slice(0, 512) },
    level: g.level, origin: g.origin,
    at: Number.isFinite(Number(g.at)) ? Number(g.at) : null,
    by: g.by ? String(g.by).slice(0, 64) : null,
    ...(g.api !== undefined && API_TIERS.includes(g.api) ? { api: g.api } : {}),
    ...(g.api !== undefined && API_TIERS.includes(g.api) && Number(g.perDay) > 0 ? { perDay: Math.min(100000, Math.floor(Number(g.perDay))) } : {}),
  };
  if (g.api !== undefined && !API_TIERS.includes(g.api)) return { ok: false, error: `api must be ${API_TIERS.join('|')}` };
  if (g.api === API_NAMED_ONLY && p.kind !== 'agent') return { ok: false, error: 'write_all_named_only: api write-all (Full trust) names ONE agent or conversation — a group or All agents go up to write-auto' };
  return { ok: true, grant, id: grantId(grant) };
}

/** Does a grant name THIS principal (itself, one of its groups, or every agent)? lane grants-unify: THE model's
 *  `admits` over the grant's principal alone, minus the grant row's `except` (the members of its Task Group / of All
 *  agents the owner LEFT OUT — a left-out member is not named by this row; its own row still counts, rows add).
 *  `target` ({ key, adapterId }): what is asked for, where the grant is a wider thing's (row B-5418: the lead of a team may keep one chat from a member, and the account's row would let it in). */
function principalApplies(ctx, grant, target = null) { return applies(ctx, grant, thingsFor(ctx, target)).ok; }
const NAMES_NOBODY = Object.freeze({ ok: false, code: 'not_granted' });
/** the same with the model's own verdict (its code): `groups_unreadable` = this row could not be judged yet, never «does not name it» */
function applies(ctx, grant, things = null) {
  const p = grant && grant.principal;
  if (!p || !ctx || ctx.kind !== 'agent' || !ctx.id) return NAMES_NOBODY;
  const n = preparedOf(grant, p);
  if (!n) return NAMES_NOBODY;
  return GM.admits([n], factsFor(ctx), things || []);
}
/** …named only for an asker some team keeps anything from: a walk asks this once a chat */
const thingsFor = (ctx, target) => (target && ctx && ctx.kind === 'agent' && ctx.id && GM.keptAny(factsFor(ctx)) ? GM.channelThings(target) : null);
/** THE CHATS OF ONE ACCOUNT THAT THE LEAD OF A TEAM KEEPS from this asker (row B-5418) → their keys. For each of them the account's one answer is not its own, as for one a row of its own names */
const keptKeys = (ctx, adapterId) => (ctx && ctx.kind === 'agent' && ctx.id ? GM.keptUnder(factsFor(ctx), 'channel-reach', `conversation:${adapterId}/`).map((r) => r.slice('conversation:'.length)) : []);
const keptHere = (ctx, key, adapterId = '') => !!(ctx && ctx.kind === 'agent' && ctx.id) && GM.notForThis(factsFor(ctx), GM.channelThings({ key, adapterId }));
// A CHECK IS A LOOKUP (lane grants-read-is-a-lookup, 主开发 2026-11-16 — the hub's reach walk re-normalised every grant at every
// check: ~2.5 M normalisations a walk): the grant's one-entry row is normalised ONCE per PRINCIPAL object (the channel door
// hands the same objects until its store changes — a rule's derived grant is a fresh copy that carries the same principal and
// the same `except`) and the asker's facts ONCE per ctx object; each memo is re-made the moment the fields it was made from
// are not the same values any more (a principal, an `except` or a ctx a caller changed in place is judged afresh).
const _prepared = new WeakMap();   // principal → { x, xn, kind, id, name, n }
function preparedOf(grant, p) {
  const x = grant.except, xn = Array.isArray(x) ? x.length : -1, m = _prepared.get(p);
  if (m && m.x === x && m.xn === xn && m.kind === p.kind && m.id === p.id && m.name === p.name && m.only === p.only) return m.n;   // lane lg-group-parents: «仅本组» is in the memo's key
  const e = GM.ofTeam(p) ? p : GM.fromChannelPrincipal(p);   // (row B-5418: a place in a team that cannot be worked out now, for which the model says «not known»)
  const n = e ? GM.prepareRow({ door: 'channel-reach', resource: '-', to: [e], except: Array.isArray(x) ? x : [] }) : null;
  _prepared.set(p, { x, xn, kind: p.kind, id: p.id, name: p.name, only: p.only, n });
  return n;
}
const _facts = new WeakMap();      // ctx → its facts as the model last prepared them (the model answers them again while they are the same)
const NO_GROUPS = Object.freeze([]);
// THE TASK GROUPS STORE HELD UNREAD (lane bl-windows): while the hub cannot read task-groups.json every agent's groups are
// UNKNOWN, never «in no group» (a row «All agents, except Task Group G» would admit G's members) — a FACT the hub's principal
// carries (`groupsUnreadable`, src/server/groups-hold.js); this pure judge reads only its arguments
function factsFor(ctx) {
  const held = ctx.groupsUnreadable === true || ctx.inheritedGroups === null;   // lane lg-group-parents (the restack's cure): + a lineage that could not be read (null) is unknown by name
  const F = GM.prepareFacts({ conversationKey: String(ctx.id), groupIds: Array.isArray(ctx.groups) ? ctx.groups : NO_GROUPS, inheritedGroupIds: Array.isArray(ctx.inheritedGroups) ? ctx.inheritedGroups : NO_GROUPS, ...(held ? { groupsUnreadable: true } : {}), forkOf: ctx.forkOf || null }, _facts.get(ctx));   // forkOf (row B-f7b2): what a copy that waits is a copy of
  _facts.set(ctx, F);
  return F;
}
/** Does a grant's scope cover THIS target (`{key, adapterId}`)? */
function scopeApplies(scope, target) {
  if (!scope || !target) return false;
  if (scope.kind === 'conversation') return scope.id === target.key;
  if (scope.kind === 'adapter') return scope.id === target.adapterId;
  return false;
}

/**
 * THE accessor. MAX over every applicable grant; `via` says whether the
 * winning row named the agent, its group, or nothing (the default).
 *  @param ctx    {kind:'agent', id, groups:[gid…]}
 *  @param target {key:'adapterId/convId', adapterId}
 */
function effective(ctx, target, grants) {
  let level = 'hidden', via = 'default', winner = null;
  const things = thingsFor(ctx, target);
  for (const g of Array.isArray(grants) ? grants : []) {
    if (!g || !applies(ctx, g, things).ok || !scopeApplies(g.scope, target)) continue;
    const lv = normLevel(g.level);
    // widen only: a row can raise the answer, never lower it
    if (winner === null || RANK[lv] > RANK[level]) { level = widen(level, lv); via = g.principal.kind === 'agent' ? 'agent' : g.principal.kind === 'everyone' ? 'everyone' : 'group'; winner = g; }
  }
  return { level, via, grantId: winner ? grantId(winner) : null };
}

/** THE API TIER of a principal on ONE credential: MAX over the rows naming it (itself, its groups, everyone). `waits` (row
 *  B-96a4) = the tier of a row that would give MORE and could not be judged yet (a Task Group's folder unread): the tier said is not the last word. */
function effectiveApi(ctx, cred, grants) {
  let tier = 'none', winner = null, waits = 'none'; const its = thingsFor(ctx, { adapterId: String(cred) }), things = its && [{ door: 'channel-api', resource: String(cred) }, ...its];   // (row B-5418: kept from an account, it has no raw road to it)
  for (const g of Array.isArray(grants) ? grants : []) {
    if (!g || !API_TIERS.includes(g.api) || !g.scope || g.scope.kind !== 'adapter' || g.scope.id !== cred) continue;
    const v = applies(ctx, g, things);
    if (!v.ok && v.code !== 'groups_unreadable') continue;
    const api = g.api === API_NAMED_ONLY && g.principal.kind !== 'agent' ? 'write-auto' : g.api;   // only a NAMED agent holds Full trust
    if (!v.ok) { if (API_RANK[api] > API_RANK[waits]) waits = api; continue; }
    if (API_RANK[api] > API_RANK[tier]) { tier = api; winner = g; }   // widen only
  }
  return { tier, grantId: winner ? grantId(winner) : null, perDay: winner && Number(winner.perDay) > 0 ? Number(winner.perDay) : null, ...(API_RANK[waits] > API_RANK[tier] ? { waits } : {}) };
}

/** Add or replace the ONE row for (principal, scope, origin); other origins untouched. */
function applyGrant(grants, grant) {
  const v = validateGrant(grant);
  if (!v.ok) throw new Error(`channel-acl.applyGrant: ${v.error}`);
  const rest = (Array.isArray(grants) ? grants : []).filter((g) => g && grantId(g) !== v.id);
  return [...rest, v.grant];
}
/** Remove the ONE row for (principal, scope, origin). A row of another origin
 *  on the same pair is a DIFFERENT row and stays. */
function removeGrant(grants, { principal, scope, origin }) {
  const id = grantId({ principal, scope, origin });
  return (Array.isArray(grants) ? grants : []).filter((g) => g && grantId(g) !== id);
}
/** Approve a request: EXACTLY ONE `visible` grant with origin `request`. */
function approveRequest(grants, { principal, scope, at, by = 'user' }) {
  const grant = { principal, scope, level: 'visible', origin: 'request', at, by };
  return { grants: applyGrant(grants, grant), grant: validateGrant(grant).grant };
}

/** THE ACCOUNT GRANT an ACCESS row on the whole account implies (§7.3, R4):
 *  ONE `scope:{kind:'adapter', id:<adapterId>}` row PER PRINCIPAL, origin
 *  `access` — the adapter id IS the account id, so two accounts of one kind
 *  never mix, and removing that principal's access removes exactly its row
 *  (`removeGrant` by principal + origin). */
function accountGrant({ principal, adapterId, at = null, by = 'user' } = {}) {
  const v = validateGrant({ principal, scope: { kind: 'adapter', id: adapterId }, level: 'visible', origin: 'access', at, by });
  if (!v.ok) throw new Error(`channel-acl.accountGrant: ${v.error}`);
  return v.grant;
}
/** THE GRANT a rule's ACCESS row implies on ONE matching conversation —
 *  DERIVED at read time and never stored (so editing or removing the rule
 *  takes effect at once, with no rows to clean up); it names its pattern. */
function patternGrant({ principal, key, patternId }) {
  const v = validateGrant({ principal, scope: { kind: 'conversation', id: key }, level: 'visible', origin: 'access' });
  if (!v.ok) throw new Error(`channel-acl.patternGrant: ${v.error}`);
  return { ...v.grant, pattern: String(patternId || '') || null, derived: true };
}
/** EVERY grant that applies to ONE conversation, from its three homes: the
 *  entry's own rows, the account-scope rows, and the derived pattern rows.
 *  `effective()` MAXes over the result (widen only) — nothing else changes. */
function grantsForConversation(target, { entries = [], accountGrants = [], patternGrants = [] } = {}) {
  const out = [];
  for (const g of [...(entries || []), ...(accountGrants || []), ...(patternGrants || [])]) if (g && scopeApplies(g.scope, target)) out.push(g);
  return out;
}

/** The rows that apply to ONE target, for the panel ("why does X see this"). */
function grantsFor(target, grants) {
  return (Array.isArray(grants) ? grants : []).filter((g) => g && scopeApplies(g.scope, target)).map((g) => ({ ...g, id: grantId(g) }));
}

/**
 * THE DIRECTORY (lane channel-agent-watch W2 — the owner, 2026-10-01: "如果agent没权限他怎么知道申请啥？"). Per ACCOUNT,
 * may an agent see the LIST of conversations it cannot read — their titles, kind, last activity and member count,
 * never a message, never a participant's name — so `request <conv>` can name one? Two switches: group chats (default
 * ON) and single chats (default OFF — a one-to-one chat's title is usually a person's name). A conversation it lists
 * is REQUESTABLE; the request itself is the same as ever (approving it grants that ONE agent that ONE conversation).
 */
const DIRECTORY_DEFAULT = Object.freeze({ groups: true, singles: false });
function directoryOf(rec) {
  const d = rec && rec.agentDirectory && typeof rec.agentDirectory === 'object' ? rec.agentDirectory : {};
  return { groups: typeof d.groups === 'boolean' ? d.groups : DIRECTORY_DEFAULT.groups, singles: typeof d.singles === 'boolean' ? d.singles : DIRECTORY_DEFAULT.singles };
}
function validateDirectory(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, error: 'agentDirectory must be {groups: true|false, singles: true|false}' };
  for (const k of Object.keys(v)) if (k !== 'groups' && k !== 'singles') return { ok: false, error: `agentDirectory has no field "${String(k).slice(0, 40)}" (groups, singles)` };
  for (const k of ['groups', 'singles']) if (v[k] !== undefined && typeof v[k] !== 'boolean') return { ok: false, error: `agentDirectory.${k} must be true or false` };
  return { ok: true, directory: directoryOf({ agentDirectory: v }) };
}
/** THE DIRECTORY CLASS an adapter DECLARES in its registry row (caps.directoryClass — 主开发 r8849, the owner's ruling of 2026-12-04:
 *  «邮件默认当作单聊吧»): 'kind' = each conversation by its kind (a single chat ⇒ the single-chats switch, a group / thread ⇒ the
 *  group switch); 'single' = EVERY conversation of the account is of the single-chat class (mail: no contact list, every
 *  thread a private exchange with particular people). The engine reads the declared word, never an adapter's id or a kind. */
const directoryClassOf = (caps) => (caps && caps.directoryClass === 'single' ? 'single' : 'kind');   // the registry validates the word (src/channels/index.js DIRECTORY_CLASSES)
/** Does the directory list a conversation of this kind on an account of this class? A single chat (`dm`), or any conversation
 *  of a 'single'-class account ⇒ `singles`; a group / thread of a 'kind'-class account ⇒ `groups`. */
function directoryListable(dir, kind, cls = 'kind') { const d = dir || DIRECTORY_DEFAULT; return cls === 'single' || kind === 'dm' ? d.singles === true : d.groups === true; }
/** Does the directory list ANY conversation of an account of this class (a 'single'-class account: its single-chats switch alone)? */
function directoryListsSome(dir, cls = 'kind') { const d = dir || DIRECTORY_DEFAULT; return cls === 'single' ? d.singles === true : d.groups === true || d.singles === true; }

module.exports = {
  DIRECTORY_DEFAULT, directoryOf, validateDirectory, directoryListable, directoryClassOf, directoryListsSome,
  LEVELS, RANK, GRANT_ORIGINS, PRINCIPAL_KINDS, EVERYONE_ID, SCOPE_KINDS, NOT_FOUND_TEXT, NOT_VISIBLE_TEXT,
  notFound, notVisible, canSee, canRequest, widen, fromMsgLevel, grantId, validateGrant, principalApplies, keptKeys, keptHere, scopeApplies,
  effective, applyGrant, removeGrant, approveRequest, grantsFor,
  API_TIERS, API_RANK, API_NAMED_ONLY, effectiveApi,
  accountGrant, patternGrant, grantsForConversation,
};
