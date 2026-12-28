'use strict';
/**
 * WHAT ONE OF A TEAM LETS ANOTHER ONE USE, AND WHAT IT TAKES BACK (row B-5418; the owner's word on teams, 主开发 r18278, lane bl-design). ORCH: it asks who may (PURE src/team-rights.js), says what each has and
 * from whom, and writes the one row that the act is about. src/server/team-acts.js hands it whoever asks, and the member that a word means.
 *
 *   EVERYBODY MAY LET THE OTHERS USE WHAT IT MAY USE ITSELF; nobody is asked. A share is one entry of the very row the person's own words stand in ({ kind: 'member', team, key, from }), and whom it lets in is worked
 *     out at each verdict (src/grant-held.js): it goes with whoever gave it, and never says more than that one has. So nothing is judged here: the row as it would be is held before the one judge, and is written
 *     when the member is let in by it. What nobody can say now is refused by that name, never as a «no».
 *   AN AUTOMATION KEY IS PASSED ON BY WHOEVER LEADS ALONE (主开发 r18473; grant-model BY_LEAD): another one of the team is told so by name, and the judge holds it besides (src/grant-held.js).
 *   «NOT FOR THIS ONE» (`take --not`) is a word of the team's record (src/team-record.js notFor): the lead's, or that of a member with the right to `give` over that one. It stands before every share and before what the team has by
 *     its Task Groups. What the person gave the member by its own name stands before it, and the answer says so. Whoever set it lifts it, and the lead lifts any: by `give`.
 *   THE PERSON DOES THE SAME ON THE TEAM'S PAGE (`person`, made by src/server/team-press.js): no right is asked, whatever is shared may be cut, also what the lead has by its place, and its «not for this one» is the word that a
 *     lead's is (`by` null). It gives nothing here: a thing is given at its own list, or by the answer to an ask. `places` and `cutPlace` are for the page of a thing: who has it by a place in a team.
 *   A THING IS NAMED `<door>:<id>`, as the grants have it (`uses` lists them), or by its name where that names one alone.
 *   NOT SHARED: a rule of a channel account (it is a way to give many chats: one chat, or the account, is a thing), a login that a conversation stored itself, a key it may use once, an hour in which any run goes, what the person
 *     gave to this one alone.
 */
const GM = require('../grant-model.js');
const TR = require('../team-record.js');
const RIGHTS = require('../team-rights.js');
const BL = require('../browser-login.js');
const AK = require('../automation-keys.js');
const U = require('../vault-use-grant.js');
const GS = require('./grants-store.js');
const { sameConversation, conversationOf } = require('../task-membership.js');
const { keyFromSessionKey } = GM;
const VB = require('../vault-blocked.js');

const REACH = 'channel-reach', LOGIN = 'browser-login', KEY = 'automation-key-use', VAULT = 'vault-use';
/** the most things that one answer lists */
const LIST_MAX = 300;
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const wordOf = (x) => `${x.door}:${x.id}`;
/** what is asked before an act of the person: is that one of the team, no more */
const THE_PERSON = { may: () => ({ ok: true }), shares: (team, here, { on }) => (here.includes(on) ? { ok: true, all: true } : no('no_member', 'that conversation is not in this team')) };
const NEVER = 'Taking over a browser or a desktop, a passkey, a two-step code and a single command that was allowed are never shared: whoever needs one asks the user itself';

/**
 * @param {object} o
 * @param {(caller: object, T?: string|null) => object} o.where       who asks, in which team (src/server/team-acts.js)
 * @param {(w: object, word: string) => object} o.memberOf            which member a word means
 * @param {(key: string) => string} o.called                          a member's name, as an agent may be told it
 * @param {(text: string, max: number) => string} o.belt              a word of the person's or of a vendor's, as an agent may be told it
 * @param {() => object|null} o.grants    the one store of the grants (src/server/grants-store.js)
 * @param {() => object} o.teams          who is of a team and what it is, now (src/server/team-facts.js placesOver); it throws while the Task Groups are not read
 * @param {(facts: object) => { answers: object[], accounts: object[] }} o.answers   what every door says of a conversation (src/server/may-use.js answersOf)
 * @param {(id: string) => string} [o.groupName]
 * @param {boolean} [o.person]   it is the person's own page that asks: `where` answers for the team that is named, its `me` the member whose list is wanted, or null
 * @param {() => object|null} [o.vault]   the vault's engine: it tells the user what waits for it
 * @param {object} o.doors   { channels(): { thingNow(resource) }, vault(): { rowsOf(id), share(id, place, entries), revoke(id, principal) }, connections(): { get(id) }, keyOfGrant(grantId) }
 */
function create({ where, memberOf, called, belt = (t) => String(t), grants = () => null, teams, answers = () => ({ answers: [], accounts: [] }), groupName = () => '', doors = {}, vault = () => null, person = false, now = () => Date.now() } = {}) {
  const RULE = person ? THE_PERSON : RIGHTS;
  const door = (name) => { const d = typeof doors[name] === 'function' ? doors[name]() : null; if (!d) throw Object.assign(new Error('the hub is still starting: nothing was done, ask again in a moment'), { paused: true }); return d; };
  /** what a door says while a file of its own is not read (it throws that by name), and while nobody can say who is in what: a refusal like any other */
  const waits = (e) => !!e && (e.paused === true || e.code === 'TASK_GROUPS_UNREAD');
  const guarded = (fn) => { try { return fn(); } catch (e) { if (waits(e)) return no(['TASK_GROUPS_UNREAD', 'vault_locked'].includes(e.code) ? e.code : 'not_ready', belt(e.message, 700)); throw e; } };

  /** the one store, where its rows can be read. While they cannot be, nobody is said to have nothing */
  const listed = () => { const g = grants(), h = typeof g.health === 'function' ? g.health() : null; if (h && !h.readable) throw Object.assign(new Error('who may use what cannot be read right now: nothing was changed, ask again in a moment'), { paused: true }); return g; };

  /** a member's name by itself, where no sentence is around it */
  const nameNow = (key) => called(key).replace(/^"([^]*)"$/, '$1');

  // ── WHO IS HERE, AS THE JUDGES KNOW THEM ──
  /** → { of(key): that member, factsOf(key): what the doors are asked about it, leads(member), keyOf(conversation): its key on the list } */
  function roster(w) {
    const t = teams(), team = t.of(w.T), at = (key) => (key && team ? team.members.find((m) => m.keys.includes(conversationOf(key))) : null) || null;
    const factsOf = (key) => { const m = at(key), s = m && m.on ? m.on.s : null, f = m ? t.facts(w.T, m) : { conversationKeys: [], groupIds: [], inheritedGroupIds: [] }; return { sessionKeys: [key], ...f, cid: conversationOf(key), browserKey: (s && s._browserKey) || '', remote: !!(s && (s.host || s.hostId)), noAgent: false, key }; };
    const leads = (m) => !!m && !!(team && team.lead) && m.keys.includes(team.lead);
    return { of: at, factsOf, leads, keyOf: (cid) => w.here.find((k) => { const m = at(k); return !!m && m.keys.includes(cid); }) || null };
  }

  // ── A THING, AND THE ROWS IT STANDS IN ──
  /** the vault's row of an entry, its marks looked at; while they cannot be, nobody can say who may use it */
  const vaultRows = (id) => { const rows = door('vault').rowsOf(id), shut = rows.find((r) => r.unverifiedLocked || r.unverifiedMarks); if (shut) throw Object.assign(new Error(shut.unverifiedLocked ? 'who may use what is in the vault is known once it is open' : 'who may use what is in the vault cannot be read right now: ask again in a moment'), { paused: true, ...(shut.unverifiedLocked ? { code: 'vault_locked' } : {}) }); return rows; };
  const keyRows = (keyId) => grants().rowsOfDoor(KEY).map((r) => String(r.resource)).filter((id) => doors.keyOfGrant(id) === keyId);
  /** → { homes: the rows by which one may have it, the nearest first (`apart`: no one of them lies in the next), things: the names under which it is kept from a member }, or null: there is no such thing */
  function partsOf(x) {
    if (x.door === REACH) return door('channels').thingNow(x.id);
    if (x.door === LOGIN) { const i = x.id.lastIndexOf('#'), homes = BL.grantResources(x.id.slice(0, i), x.id.slice(i + 1)); return { homes, things: BL.thingsOf(homes) }; }
    if (x.door === KEY) return { homes: keyRows(x.id), things: AK.keyThing(x.id), apart: true };
    return { homes: [x.id], things: [{ door: x.door, resource: x.id }, ...(x.door === 'channel-api' ? GM.channelThings({ adapterId: x.id }) : [])] };
  }
  /** its rows as they hold today; `instead` = { resource, row }: with that one row as it would be */
  function today(x, p, instead = null) {
    const g = grants(), of = (h, i) => { const wider = p.apart ? [] : p.homes.slice(i + 1); if (x.door === VAULT) return g.heldFrom(instead ? [instead.row] : vaultRows(h), { meet: U.meetShare });
      return instead && instead.resource === h ? g.heldFrom([instead.row], { wider: () => wider.flatMap((v, j) => g.heldRows(x.door, v, wider.slice(j + 1), p.things)), parts: p.things }) : g.heldRows(x.door, h, wider, p.things); };
    return [...new Set([...p.homes, ...(instead ? [instead.resource] : [])])].flatMap(of);
  }
  const lives = (s) => s.kind !== 'window' && (s.until === null || s.until > now());
  /** does an entry let one use the thing, or only ask for it, or not any more */
  const opens = (x, e) => (x.door === VAULT ? U.scopesOf(e).some(lives) : x.door === REACH ? e.level !== 'requestable' : x.door === 'channel-api' ? !!e.tier && e.tier !== 'none' : true);
  /** HAS IT THAT, AND BY WHAT? The one judge over the rows of today → { ok, entries } | { ok: false, code } */
  function has(x, p, facts, instead = null) {
    const v = GM.admits(today(x, p, instead), facts, p.things), entries = v.ok ? v.hits.map((h) => h.entry).filter((e) => opens(x, e)) : [];
    return entries.length ? { ok: true, entries } : { ok: false, code: v.ok ? 'not_granted' : v.code };
  }
  /** by whom an entry stands: the person's word for that one, a Task Group, everyone, the lead's place, or another one of the team */
  const sourceOf = (e, r) => (e.worked && e.worked.post ? { by: 'lead' } : e.worked && e.worked.from ? { by: 'member', key: r.keyOf(e.worked.from) || e.worked.from } : e.kind === 'group' ? { by: 'group', id: String(e.id), name: belt(groupName(String(e.id)) || String(e.id), 200) } : e.kind === 'everyone' ? { by: 'everyone' } : { by: 'user' });
  const sourcesOf = (x, p, facts, r, h = has(x, p, facts)) => { const out = []; for (const s of (h.entries || []).map((e) => sourceOf(e, r))) if (!out.some((y) => y.by === s.by && y.key === s.key && y.id === s.id)) out.push({ ...s, ...(s.key ? { name: nameNow(s.key) } : {}) }); return out; };

  /** what an answer of a door is about, as a thing: null for what is none that anybody hands on */
  function thingOf(a) {
    const d = a.detail || {}; if (!GM.TEAM_DOORS.includes(a.door) || a.resource === '*') return null;
    if (a.door === LOGIN) return { door: LOGIN, id: `${d.origin}#${d.user}`, name: a.name, ...(a.via === 'own' ? { own: true } : {}) };
    if (a.door === KEY) return { door: KEY, id: String(d.keyId), name: a.name, rows: d.mode === 'always' ? [String(a.resource)] : [] };
    return { door: a.door, id: String(a.resource), name: a.name, ...(d.authority ? { sends: d.authority === 'send' } : {}), ...(d.until ? { until: d.until } : {}), ...(/^rule:/.test(a.resource) ? { rule: true } : {}) };
  }
  /** ALL THAT ONE MAY USE, by the doors' own lists → { things: [thing], dark: [{ door, code }] }: `dark`, what no door can say now */
  function listOf(facts) {
    const { answers: said = [], accounts = [] } = answers(facts), by = new Map(), dark = new Map(), put = (x) => { const at = by.get(wordOf(x)); if (!at) by.set(wordOf(x), x); else if (x.rows) at.rows = [...at.rows, ...x.rows]; };
    for (const a of said) {
      if (a.ok !== true) { if (GM.TEAM_DOORS.includes(a.door) && (a.resource === '*' || !['excepted', 'not_open', 'fork_pending'].includes(a.code))) dark.set(a.door, a.code); continue; }
      const x = a.request ? null : thingOf(a); if (x) put(x);
    }
    for (const a of accounts) if (['granted', 'own', 'team'].includes(a.state)) put({ door: REACH, id: `account:${a.id}`, name: a.label, sends: a.authority === 'send' });
    for (const row of grants().rowsOfDoor('connection')) { const x = { door: 'connection', id: String(row.resource) }; if (has(x, partsOf(x), facts).ok) put({ ...x, name: (door('connections').get(x.id) || {}).label || x.id }); }
    return { things: [...by.values()], dark: [...dark].map(([d, code]) => ({ door: d, code })) };
  }
  /** the shares of this team that stand in the rows, as they are stored → [{ x, row, e }]; `kind` 'post': what whoever leads it has by that. `x` = the thing by its one name, `row` = the row it stands in: what was allowed to an ask of a chat stands in a row of its own (`…#request`) */
  function sharesOf(T, kind = 'member') {
    const g = listed(), out = [];
    for (const d of GM.TEAM_DOORS) for (const row of g.rowsOfDoor(d)) for (const e of Array.isArray(row.to) ? row.to : []) if (e.kind === kind && e.team === T) { const id = d === KEY ? doors.keyOfGrant(String(row.resource)) : GM.thingOf(d, row.resource).slice(d.length + 1); if (id) out.push({ x: { door: d, id }, row: String(row.resource), e }); }
    return out;
  }
  /** WHICH THING A WORD MEANS, among `list` → { ok, x } | a refusal by name. One chat of an account may be named though only the account is listed (`asked`): whoever asks looks whether it is there for it, before it is called by its name */
  function meant(word, list) {
    const t = String(word || '').trim(), low = t.toLowerCase(); if (!t) return no('what_missing', 'say what: vibespace-team show --use lists it, each thing with the word it is named by');
    if (/^manage\b/.test(low)) return no('manage_by_user', 'who may do what to whom in this team is the user\'s to say, on the team\'s page: here is only what one may use');
    const tests = [(x) => wordOf(x) === t, (x) => x.id === t || x.id === `account:${t}` || x.id === `conversation:${t}`, (x) => String(x.name || '').trim().toLowerCase() === low];
    for (const test of tests) { const hits = list.filter(test); if (hits.length === 1) return { ok: true, x: hits[0] }; if (hits.length) return no('what_unclear', `"${belt(t, 200)}" means ${hits.length} things (${hits.slice(0, 12).map((x) => belt(wordOf(x), 300)).join(', ')}): name one by its word`); }
    const chat = /^(?:channel-reach:)?(?:conversation:)?([^/#\s:]+\/[^#\s]+)$/.exec(t);
    return chat ? { ok: true, x: { door: REACH, id: `conversation:${chat[1]}`, asked: true } } : none(t);
  }
  /** the same words for what there is not and for what one may not see */
  const none = (t) => no('no_such_thing', `there is no "${belt(String(t).trim(), 200)}" that you may use: vibespace-team show --use lists it, and one lets others use only what it has. ${NEVER}`);
  const nameOf = (x) => (x.name && x.name !== x.id ? `"${belt(x.name, 200)}" (${belt(wordOf(x), 300)})` : belt(wordOf(x), 300));
  /** the lead's word, or a member's, that keeps it from `to` → [{ row, here: it names this very thing }] */
  const keptOf = (w, to, p, x) => w.team.notFor.filter((r) => r.shares === undefined && sameConversation(r.key, to)).map((row) => ({ row, here: !row.all && GM.thingOf(row.door, row.resource) === GM.thingOf(x.door, x.id) })).filter(({ row, here }) => here || row.all || p.things.some((t) => GM.thingOf(t.door, t.resource) === GM.thingOf(row.door, row.resource)));
  const byWhom = (w, by) => (!by ? 'its lead' : sameConversation(by, w.me) ? 'you' : called(by));

  /** BY WHAT ONE MAY USE WHAT A DOOR ANSWERS, for the list of one conversation (src/server/may-use.js viewFor) → (answer) => { by, … } as sourceOf says it: the person's own word first, then a Task Group's, then its place in the team; null
   *  where none of the team's things is meant, or nobody can say it now */
  const waysOf = (w, key) => {
    const r = roster(w), facts = r.factsOf(key), first = ['user', 'group', 'everyone', 'lead', 'member'];
    return (a) => { try { const x = thingOf(a), p = !x || x.own ? null : x.rule ? { homes: [x.id], things: [] } : partsOf(x); return p ? sourcesOf(x, p, facts, r).sort((m, n) => first.indexOf(m.by) - first.indexOf(n.by))[0] || null : null; } catch (e) { if (waits(e)) return null; throw e; } };
  };

  /** the facts of one of the team without the words that keep things from it */
  const bare = (facts) => { const of = (l) => { const g = GM.splitGroups(l); return [...g.living, ...g.out.map(GM.markOut), ...g.reading.map(GM.markReading)]; }; return { ...facts, groupIds: of(facts.groupIds), inheritedGroupIds: of(facts.inheritedGroupIds) }; };
  /** WOULD IT HAVE THAT, were it not kept from it: by a Task Group, or by a share that stands on the list for it? Its own list names what is kept from it only then. What else there is it is not told by this road */
  const wouldHave = (x, facts, shares, who) => { try { const p = partsOf(x); return !!p && (shares.some(({ x: y, e }) => y.door === x.door && [...p.homes, x.id].includes(y.id) && !!who && who.keys.includes(e.key)) || has(x, p, facts).ok); } catch (e) { if (waits(e)) return false; throw e; } };

  // ── THE THREE VERBS ──
  /** WHAT ONE MAY USE, AND FROM WHOM IT HAS THAT. Oneself, or a member that whoever asks may give rights to; the lead: everybody */
  const uses = ({ member = null } = {}, caller) => guarded(() => {
    const w = where(caller); if (!w.ok) return w; const m = member ? memberOf(w, member) : { ok: true, key: w.me }; if (!m.ok) return m;
    if (m.key !== w.me) { const v = RULE.shares(w.team, w.here, { by: w.me, on: m.key }); if (!v.ok) return v; if (!v.all) return no('no_right', 'what another one may use is told to whoever leads the team: ask your lead', { ask: w.team.lead }); }
    const r = roster(w), facts = r.factsOf(m.key), l = listOf(facts), gave = sharesOf(w.T), names = new Map(l.things.map((x) => [wordOf(x), x.name])), nameFor = (x) => { const n = names.get(wordOf(x)); return n ? { name: belt(n, 200) } : {}; };
    const things = l.things.slice(0, LIST_MAX).map((x) => {
      const p = x.own ? null : x.rule ? { homes: [x.id], things: [] } : partsOf(x), h = p ? has(x, p, facts) : {}, from = p ? sourcesOf(x, p, facts, r, h) : [];
      return { what: belt(wordOf(x), 700), name: belt(x.name || x.id, 200), ...(x.own ? { own: true } : { from }), ...(x.sends ? { sends: true } : {}), ...(x.until ? { until: new Date(x.until).toISOString() } : {}), ...(x.rule ? { rule: true } : from.length && !from.some((s) => s.by === 'everyone') && !passes(x, h.entries, r.leads(r.of(m.key))).length ? { alone: true } : {}) };
    });
    const mine = person || m.key === w.team.lead || w.me !== m.key ? null : bare(facts), kept = w.team.notFor.filter((n) => n.shares === undefined && sameConversation(n.key, m.key) && (!mine || n.all || wouldHave({ door: n.door, id: n.resource }, mine, gave, r.of(m.key)))).map((n) => ({ ...(n.all ? { all: true } : { what: belt(`${n.door}:${n.resource}`, 700) }), by: byWhom(w, n.by), ...(person ? { key: n.by } : {}) })), who = r.of(m.key);
    return { ok: true, member: { key: m.key, name: nameNow(m.key), ...(m.key === w.me ? { you: true } : {}), role: m.key === w.team.lead ? 'lead' : 'member' }, things, ...(l.things.length > LIST_MAX ? { more: l.things.length - LIST_MAX } : {}), kept, shares: !who || who.shares !== false,
      gave: gave.filter(({ e }) => who && who.keys.includes(e.from)).map(({ x, e }) => ({ what: belt(wordOf(x), 700), ...nameFor(x), to: r.keyOf(e.key) || e.key, toName: nameNow(r.keyOf(e.key) || e.key) })), unknown: l.dark };
  });
  /** the entries among these that whoever has them may hand on: not what is for this one alone, nor what a Task Group holds for its own members alone; of the vault, not an hour in which any run goes (`opens`); a key's by whoever leads alone */
  const passes = (x, entries, leads) => ((x.door === KEY && !(x.rows || []).length) || (GM.BY_LEAD.includes(x.door) && !leads) ? [] : entries.filter((e) => !e.keeps && (e.kind === 'conversation' || (e.kind === 'group' && !e.only))));

  /** ONE LETS ANOTHER ONE USE IT. A word that kept it from that member is lifted first, by whoever set it or by the lead */
  const give = ({ member, what = null, sharing = false } = {}, caller) => guarded(() => {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const leads = person || w.me === w.team.lead, its = (row) => leads || (!!row.by && sameConversation(row.by, w.me));
    if (sharing) {
      if (what) return no('bad_args', 'give <member> --sharing names no thing: that member may let others use what it has again');
      const row = w.team.notFor.find((r) => r.shares === false && sameConversation(r.key, m.key)); if (row && !its(row)) return no('kept_from', `${byWhom(w, row.by)} said that ${called(m.key)} lets nobody use what it has: whoever said so takes that back, or the lead`, { ask: w.team.lead });
      return says(w, m.key, 'what a member may share', (led) => TR.withoutNot(led, m.key, { shares: false }), { sharing: true });
    }
    const v = RULE.shares(w.team, w.here, { by: w.me, on: m.key }); if (!v.ok) return v;
    // a word may mean what the giver may use, and what it may let that member have again though it has it no more itself
    let r = roster(w); const facts = r.factsOf(w.me), l = person ? { things: [], dark: [] } : listOf(facts), said = w.team.notFor.filter((n) => n.door && sameConversation(n.key, m.key) && its(n)).map((n) => ({ door: n.door, id: n.resource })).filter((x) => !l.things.some((y) => wordOf(y) === wordOf(x)));
    const hit = meant(what, [...l.things, ...said]), dark = (n) => (n.code === 'no_such_thing' && l.dark.length ? { ...n, why: `${n.why}. ${darkWords(l.dark)}` } : n); if (!hit.ok) return dark(hit);
    let { x } = hit; if (x.rule) return no('not_shared', `${nameOf(x)} is a rule by which the user gives many chats: name one chat (<account>/<chat>), or the account`);
    if (x.own) return no('not_shared', `${nameOf(x)} was stored by this conversation itself, and such a login is its own: the user gives it to another one`);
    // what the giver has. A chat that it may not see is not there for it
    const p = partsOf(x), mine = p && !person ? has(x, p, facts) : { ok: false, code: 'not_granted' };
    const gone = !mine.ok && said.includes(x); if (!mine.ok && !gone) { if (mine.code === 'groups_unreadable') return no('not_ready', 'who is in what cannot be told right now, so what you may use is not known: ask again in a moment'); return dark(none(what)); }
    if (x.asked) x = { ...x, name: p.name };
    // what is kept from that member
    const at = p || { homes: [x.id], things: [{ door: x.door, resource: x.id }] }, kept = keptOf(w, m.key, at, x), lift = kept.find((k) => k.here), other = person ? null : kept.find((k) => !k.here || !its(k.row));
    if (other) return no('kept_from', other.row.all ? `the team's record has a line about ${called(m.key)} that cannot be read, so nothing of the team's reaches it: the user looks at it on the team's page` : other.here ? `${byWhom(w, other.row.by)} keeps that from ${called(m.key)}: whoever said so lets it have it again, or the lead` : `${byWhom(w, other.row.by)} keeps ${belt(`${other.row.door}:${other.row.resource}`, 300)} from ${called(m.key)}, and this is a part of it: let it have that first`, { ask: w.team.lead });
    if (lift) { w.tk.writeLed(w.T, 'what a member may use', (led) => TR.withoutNot(led, m.key, { door: lift.row.door, resource: lift.row.resource })); r = roster(w); }
    const done = (more) => ({ ok: true, member: m.key, name: nameNow(m.key), what: belt(wordOf(x), 700), thing: belt(x.name || x.id, 200), ...(lift ? { lifted: true } : {}), ...more }), theirs = r.factsOf(m.key), had = stillOf(x, at, theirs, r);
    if (gone) return done({ from: had, why: 'you may not use it yourself' });
    /** …a share that cannot be: a refusal, and where a word was lifted that stands and is said */
    const cannot = (code, why, more) => (lift ? done({ from: had, why }) : no(code, why, more));
    if (!had) return cannot('not_ready', 'who may use it cannot be told right now: ask again in a moment');
    if (had.some((s) => s.by !== 'member' || s.key === w.me)) return done({ already: true, from: had });
    const me = r.of(w.me), to = r.of(m.key), on = passes(x, mine.entries, r.leads(me));
    if (GM.BY_LEAD.includes(x.door) && !r.leads(me)) return cannot('by_lead', `${nameOf(x)} is an automation key: only whoever leads the team lets another one use it. Ask your lead, or the user`, { ask: w.team.lead });
    if (me.shares === false) return cannot('no_sharing', 'whoever leads this team, or a member with that right, said that you let nobody else use what you have: ask your lead', { ask: w.team.lead });
    if (!on.length) return cannot('yours_alone', `${nameOf(x)} was given to this conversation alone: the user lets another one use it`);
    // the row as it would be, before the one judge; and written as it was judged
    const place = { kind: 'member', team: w.T, key: to.key, from: me.key }, resource = x.door === KEY ? x.rows[0] : p.homes[0], [row] = x.door === VAULT ? vaultRows(resource) : grants().rowsFor(x.door, resource); if (row && !Array.isArray(row.to)) return cannot('not_ready', `the list of ${nameOf(x)} cannot be read now: nothing was given`);
    const e = x.door === VAULT ? U.scopedMember(place, U.mergedScopes(on, now())) : { ...place, ...GM.widestOf(x.door, on) }, next = { except: [], ...(row || {}), door: x.door, resource, to: [...((row && row.to) || []).filter((y) => GM.principalKey(y) !== GM.principalKey(place)), e] }, would = has(x, p, theirs, { resource, row: next });
    if (!would.ok) return would.code === 'excepted' ? cannot('left_out', `the user left ${called(m.key)} out of ${nameOf(x)}: only the user lets it in`) : would.code === 'groups_unreadable' ? cannot('not_ready', 'who is in what cannot be told right now: ask again in a moment') : cannot('yours_alone', `${nameOf(x)} cannot be handed on as you have it: the user lets another one use it`);
    const again = lift && (() => w.tk.writeLed(w.T, 'what a member may use', (led) => TR.withNot(led, m.key, { door: lift.row.door, resource: lift.row.resource }, { by: lift.row.by, at: lift.row.at })));   // (nothing was given: the word that kept it from that member stands as before)
    return landed(() => (x.door === VAULT ? door('vault').share(resource, e, { by: 'team' }) : grants().set(x.door, resource, { to: next.to, except: next.except }, 'team')), () => done({ from: [...had, { by: 'member', key: w.me, name: nameNow(w.me) }] }), `${nameOf(x)} was not given`, again);
  });
  /** …behind the disk: the answer of a write that did not go through is that nothing was given. `back` lays again what was lifted for it; where that cannot be, it is said */
  const landed = (write, then, what, back = null) => { const said = (v) => { if (v && v.ok) return then(); let still = null; if (back) try { back(); } catch { still = ' That it was kept from that member is lifted all the same: say it again with take --not'; } return no(v && v.code === 'vault_locked' ? 'vault_locked' : (v && v.code) || 'not_written', `${what}: ${belt((v && v.error) || 'the list could not be written', 600)}${still ? `.${still}` : ''}`, still ? { lifted: true } : {}); }, r = GS.landing(grants(), write); return r && typeof r.then === 'function' ? r.then(said) : said(r); };
  /** one word into the team's record, by the right to `give` over that member */
  const says = (w, key, act, fn, more) => { const v = RULE.may(w.team, w.here, { act: 'give', by: w.me, on: key }); if (!v.ok) return v; const wrote = w.tk.writeLed(w.T, act, fn); return { ok: true, member: key, name: nameNow(key), ...more, ...(wrote ? {} : { already: true }) }; };
  const darkWords = (dark) => `What cannot be told now: ${dark.map((d) => `${d.door} (${d.code === 'vault_locked' ? 'the vault is locked' : 'it could not be read'})`).join(', ')}`;

  /** …AND TAKES IT BACK: its own shares, or every one by the right to `give` over that member (the lead has it). `not`: not for this one, whoever gives it. `noSharing`: it lets nobody else use what it has */
  const take = ({ member, what = null, not = false, 'no-sharing': noSharing = false } = {}, caller) => guarded(() => {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const by = w.me === w.team.lead ? null : w.me, at = now(), isFull = TR.notsFull(w.team);
    if (noSharing) return what || not ? no('bad_args', 'take <member> --no-sharing names no thing: that member lets nobody else use what it has') : isFull ? full() : says(w, m.key, 'what a member may share', (led) => TR.withNot(led, m.key, { shares: false }, { by, at }), { sharing: false });
    const v = RULE.shares(w.team, w.here, { by: w.me, on: m.key }); if (!v.ok) return v;
    if (not) { const a = RULE.may(w.team, w.here, { act: 'give', by: w.me, on: m.key }); if (!a.ok) return a; }
    const r = roster(w), to = r.of(m.key), me = r.of(w.me), its = r.factsOf(m.key), mine = [...sharesOf(w.T).filter(({ e }) => to.keys.includes(e.key) && (v.all || me.keys.includes(e.from))), ...(person && m.key === w.team.lead ? sharesOf(w.T, 'post') : [])];
    // the things a word may mean: what it was given here; and, for whoever may keep things from it, all that it has or the asker has. What one gave is known to it by name: as its own list has it, or as the thing is called where it has that no more itself
    const own = person ? { things: [], dark: [] } : listOf(r.factsOf(w.me)), names = new Map(own.things.map((x) => [wordOf(x), x.name])), called1 = (x) => names.get(wordOf(x)) || (x.door === REACH ? (partsOf(x) || {}).name : x.door === 'connection' ? (door('connections').get(x.id) || {}).label : null);
    const list = new Map(); for (const x of [...(v.all ? [...listOf(its).things, ...own.things] : []), ...mine.map((s) => { const n = called1(s.x); return n ? { ...s.x, name: n } : s.x; })]) if (!list.has(wordOf(x))) list.set(wordOf(x), x);
    const hit = meant(what, [...list.values()]), nothing = () => no('nothing_to_take', `you gave ${called(m.key)} no "${belt(String(what).trim(), 200)}": one takes back what it gave itself, and the lead anything${own.dark.length && mine.length ? `. ${darkWords(own.dark)}: name it by its word, as vibespace-team show --use says what you let use` : ''}`, { ask: w.team.lead }); if (!hit.ok) return hit.code === 'no_such_thing' && !v.all ? nothing() : hit;
    let { x } = hit; if (x.rule) return no('not_shared', `${nameOf(x)} is a rule by which the user gives many chats: name one chat (<account>/<chat>), or the account`);
    const there = partsOf(x), p = there || { homes: [x.id], things: [{ door: x.door, resource: x.id }] };
    if (x.asked) { if (!v.all) return nothing(); if (!there || (!has(x, p, its).ok && (person || !has(x, p, r.factsOf(w.me)).ok))) return none(what); x = { ...x, name: p.name }; }
    const done = (more) => { const l = roster(w); return { ok: true, member: m.key, name: nameNow(m.key), what: belt(wordOf(x), 700), thing: belt(x.name || x.id, 200), ...more, still: stillOf(x, p, l.factsOf(m.key), l) }; };
    if (not) {
      if (isFull && !keptOf(w, m.key, p, x).some((k) => k.here)) return full();
      const wrote = w.tk.writeLed(w.T, 'what a member may use', (led) => TR.withNot(led, m.key, { door: x.door, resource: x.id }, { by, at })); return done({ not: true, ...(wrote ? {} : { already: true }) });
    }
    const gone = mine.filter((s) => wordOf(s.x) === wordOf(x));
    if (!gone.length) { const from = sourcesOf(x, p, its, r), wide = sharesOf(w.T).find((s) => s.x.door === x.door && s.x.id !== x.id && p.homes.includes(s.row) && to.keys.includes(s.e.key)); return no('nothing_to_take', from.length && wide && from.some((s) => s.by === 'member') ? `${called(m.key)} may use ${nameOf(x)} as a part of ${belt(wordOf(wide.x), 300)}, which ${fromWords(from)}: take that back, or take --not keeps this one from it` : from.length ? `${called(m.key)} may use ${nameOf(x)}, and no share gives it that: ${fromWords(from)}. take --not keeps from it what the team has` : `${called(m.key)} may not use ${nameOf(x)}: there is nothing to take`, { from }); }
    return landed(() => { let last = { ok: true }; for (const s of gone) { last = without(x.door, s.row, GM.principalKey(s.e)); if (!last.ok) break; } return last; }, () => done({ took: gone.filter(({ e }) => e.from).map(({ e }) => r.keyOf(e.from) || e.from).map((k) => ({ key: k, name: nameNow(k) })) }), `${nameOf(x)} was not taken back`);
  });
  /** one place out of one row, by its name */
  const without = (d, row, k) => { const by = person ? 'user' : 'team'; if (d === VAULT) return door('vault').revoke(row, k, { by }); const [was] = grants().rowsFor(d, row); return !was || !Array.isArray(was.to) ? { ok: false, code: 'not_ready', error: 'its list cannot be read now' } : grants().set(d, row, { to: was.to.filter((y) => GM.principalKey(y) !== k), except: was.except, removePlaces: [k] }, by); };
  /** by whom a member has a thing all the same, behind an act that is done: null where nobody can say now */
  const stillOf = (x, p, facts, r) => { try { return sourcesOf(x, p, facts, r); } catch (e) { if (waits(e)) return null; throw e; } };
  const full = () => no('list_full', 'the team\'s record holds as many such words as it can: nothing was written. What was said of members that left goes first: the user clears it on the team\'s page');
  /** by whom it is had, in words */
  const fromWords = (from) => from.map((s) => (s.by === 'user' ? 'the user gave it that by name' : s.by === 'lead' ? 'it has that as whoever leads' : s.by === 'everyone' ? 'everyone has it' : s.by === 'group' ? `it has that by the Task Group "${s.name}"` : `"${s.name}" lets it use it`)).join('; ');

  // ── THE PAGE OF A THING ──
  /** the rows of that thing: a key has one for each of its grants; of a chat and of an account, what the person set one by one and what was asked for stand beside its list */
  const rowsOf = (d, id) => (d === KEY ? keyRows(id) : d === REACH && !/#(?:user|request)$/.test(id) ? [id, `${id}#user`, `${id}#request`] : [id]);
  /** WHO HAS IT BY A PLACE IN A TEAM: what no page of a thing draws among its own lines. `resource`: a row of that door; of the keys, the key (each of its grants has a row) → { ok, places: [{ place, team, lead: true } | { place, team, to, from, holds }] } */
  const places = ({ door: d, resource } = {}) => guarded(() => {
    if (!GM.TEAM_DOORS.includes(d) || typeof resource !== 'string' || !resource || resource.length > 700) return no('bad_args', 'say which thing');
    const g = listed(), x = { door: d, id: resource }, rows = rowsOf(d, resource).flatMap((id) => g.rowsFor(d, id)), out = [];
    for (const e of rows.flatMap((r) => (Array.isArray(r.to) ? r.to : [])).filter(GM.ofTeam)) if (!out.some((o) => o.place === GM.principalKey(e))) out.push({ place: GM.principalKey(e), team: e.team, ...(e.kind === 'post' ? { lead: true, ...(e.keeps ? { alone: true } : {}) } : { to: e.key, from: e.from }) });
    if (!out.length) return { ok: true, places: [] };
    // A SHARE HOLDS WHILE IT STANDS IN THE LIST OF TODAY, as every judge reads it: both of the team, its giver has the thing and may pass it on, and nobody keeps it from whom it is for. null: nobody can say now, for it stands there undecided
    let held = null; const p = partsOf(x) || { homes: [resource], things: [{ door: d, resource }] }, now1 = () => held || (held = today(x, p).flatMap((r) => (Array.isArray(r.to) ? r.to : []))), holds = (o) => {
      try { const r = roster({ T: o.team, here: [] }), from = r.of(o.from), to = r.of(o.to); if (!from || !to) return false; const its = now1().filter((e) => to.keys.includes(e.key)); return its.some((e) => e.worked && e.worked.team === o.team && from.keys.includes(e.worked.from) && opens(x, e)) ? true : its.some((e) => e.kind === 'member' && e.team === o.team && from.keys.includes(e.from)) ? null : false; } catch (e) { if (waits(e)) return null; throw e; }
    };
    return { ok: true, places: out.map((o) => (o.lead ? o : { ...o, holds: holds(o) })) };
  });
  /** …and one of them goes */
  const cutPlace = ({ door: d, resource, place } = {}) => guarded(() => {
    if (!GM.TEAM_DOORS.includes(d) || typeof resource !== 'string' || !resource || typeof place !== 'string' || !/^(?:post|member):/.test(place)) return no('bad_args', 'say which thing, and which of the places');
    const g = listed(), rows = rowsOf(d, resource).filter((id) => g.rowsFor(d, id).some((r) => Array.isArray(r.to) && r.to.some((e) => GM.principalKey(e) === place))); if (!rows.length) return { ok: true, already: true };
    return landed(() => { let last = { ok: true }; for (const id of rows) { last = without(d, id, place); if (!last.ok) break; } return last; }, () => ({ ok: true }), 'it was not taken back');
  });

  /** A SHUT VAULT, TOWARD AN AGENT: the user is told who waits for it, and the agent that the user knows (src/vault-blocked.js). Where the user could not be told, the door's own words stand. The person's page words it by the code */
  const lockTold = (r, caller) => {
    if (person || !r || r.code !== 'vault_locked') return r;
    try { const v = vault(), w = where(caller); v.blocked(VB.actorOf(nameNow(w.me)), VB.wait('team-share')); } catch { return r; }
    return { ...r, why: VB.agentWords('nothing was changed: who may use what is in it changes after a person unlocks it on this instance\'s page') };
  };
  const told = (fn) => (ask, caller) => { const r = fn(ask, caller); return r && typeof r.then === 'function' ? r.then((v) => lockTold(v, caller)) : lockTold(r, caller); };

  return { uses, give: told(give), take: told(take), places, cutPlace, waysOf };
}

/** A CHAT OF THE TEAM WAS CLEARED, AND WHAT IT HAS BY OTHERS OF IT, AND LETS THEM USE, GOES ALONG WITH ITS PLACE (主开发 r18288: a member's rows and rights go with the window). The team's record says what has not followed yet, one row a clear (src/task-groups.js sharesOwed); each share that names the old one, as the one who has it or as the one who gave it, goes
 *  by the new one's name in the turn that the place goes, and the record is told once that is on the disk. It is a MOVE in the store (grants-store moveShares) and no right given beside one taken, for a write that fails would leave neither. The vault's own list can only be written: there the new one comes in first, and the old one goes once that is on the disk.
 *  What lies in the vault waits for it to be opened, and is alone by then: whatever the old one is given since, opened again, is its own. Cleared once more it has two rows, and the earlier one goes first: what waits in the vault is of
 *  the first clear. TWO CHATS OF ONE TEAM cleared at a time have their steps in the vault one behind the other: between the two of them its row holds both names, and the other clear would carry the old one along. A store that cannot be read is no store without a share: it is owed still. A thing that the person gave to the old one by its name goes along with no window (row B-8656), so a share of it lets nobody in until the new one has it → follow({ opened }): `opened`, the vault was just now → a promise: what could be done is done, as far as the disk */
function followOver({ tasks, grants = () => null, doors = {}, log = () => {} }) {
  const under = new Map(), shut = new Map(), said = new Set(), inVault = new Map(); let opens = 0;
  /** `fn` behind what is under way in the vault for that team; at once where nothing is */
  const behindOthers = (team, fn) => {
    const before = inVault.get(team), r = before ? before.then(fn) : fn(); if (!r || typeof r.then !== 'function') return r;
    const end = r.then(() => { }, () => { }).then(() => { if (inVault.get(team) === end) inVault.delete(team); }); inVault.set(team, end); return r;
  };
  /** one of them. `behind`: the parts of an earlier one that are owed still, for which this one waits → the parts that are owed of this one */
  const one = ({ team, from, to, owed }, behind) => {
    const g = grants(), at = `${team}|${from}|${to}`, f = keyFromSessionKey(from) || String(from), t = keyFromSessionKey(to) || String(to), names = (e) => e.kind === 'member' && e.team === team && (e.key === f || e.from === f), on = (k) => (k === f ? t : k);
    const later = (code) => { const no = `${at} ${code}`; if (!said.has(no)) { said.add(no); log(`${team}: what a cleared chat had by others of its team has not all followed it yet (${code || 'no code'}): asked again at the next change of the session list`); } };
    const whole = owed !== 'vault', unread = () => { const h = typeof g.health === 'function' ? g.health() : null; return !!h && !h.readable; }; if (unread()) { later('store_unread'); return ['open', 'vault']; }
    const waits = behind.has('vault') || shut.get(at) === opens; if (waits && (!whole || behind.has('open'))) return whole ? ['open', 'vault'] : ['vault'];
    const rowsAt = (d) => g.rowsOfDoor(d).filter((r) => Array.isArray(r.to) && r.to.some(names));
    /** the entries of a row of the vault's that name the old one, and what each is from now on: none where the one who gave it and the one who has it are the same by then, or where it stands there already */
    const goes = (to) => { const here = new Set(to.filter((e) => !names(e)).map(GM.principalKey)); return to.filter(names).map((e) => { const n = { ...e, key: on(e.key), from: on(e.from) }, k = GM.principalKey(n), no = n.key === n.from || here.has(k); here.add(k); return { was: GM.principalKey(e), now: no ? null : n }; }); };
    const all = (list, put) => { for (const x of list) { const w = put(x); if (!w || !w.ok) return w || { ok: false, code: 'failed' }; } return { ok: true }; };
    const open = !whole ? { ok: true } : behind.has('open') ? { ok: false } : GS.landing(g, () => g.moveShares(team, f, t, 'team'));
    // (by the row whose marks hold: a member that the vault never marked is not marked for it here)
    const vaulted = (act) => GS.landing(g, () => (unread() ? { ok: false, code: 'store_unread' } : all(rowsAt(VAULT), ({ resource }) => {
      const v = typeof doors.vault === 'function' ? doors.vault() : null, [row] = v ? v.rowsOf(resource) : []; if (!v || (row && row.unverifiedLocked)) return { ok: false, code: 'vault_locked' }; if (row && row.unverifiedMarks) return { ok: false, code: 'marks_unread' };
      return all(goes((row && row.to) || []), (x) => act(v, resource, x));
    })));
    const gone = [], comes = () => vaulted((v, resource, x) => { gone.push(`${resource}\0${x.was}`); return x.now ? v.share(resource, U.scopedMember({ kind: 'member', team, key: x.now.key, from: x.now.from }, U.scopesOf(x.now)), { by: 'team' }) : { ok: true }; });
    const leaves = (r) => (r && r.ok && gone.length ? vaulted((v, resource, x) => (gone.includes(`${resource}\0${x.was}`) ? v.revoke(resource, x.was, { by: 'team' }) : { ok: true })) : r), sealed = waits ? { ok: false } : behindOthers(team, () => { const first = comes(); return first && typeof first.then === 'function' ? first.then(leaves) : leaves(first); }), asked = opens;
    return Promise.all([open, sealed]).then(([a, b]) => {
      if (a.ok && (b.ok || whole)) tasks().sharesFollowed(team, { from, to }, b.ok ? null : 'vault');
      if (b.code === 'vault_locked') shut.set(at, asked); const no = !a.ok ? a : b; if (!no.ok && no.code !== 'vault_locked' && !(no === b ? waits : behind.has('open'))) later(no.code);
      return [...(a.ok ? [] : ['open']), ...(b.ok ? [] : ['vault'])];
    });
  };
  /** all that is owed of one conversation, the earliest first, by the record as it stands at each step: the one it is owed to may be cleared meanwhile */
  const line = async (team, from) => {
    const done = new Set(), behind = new Set();
    for (;;) {
      const x = tasks().sharesOwed().find((o) => o.team === team && o.from === from && !done.has(o.to)); if (!x) return; done.add(x.to);
      const left = one(x, behind); for (const p of Array.isArray(left) ? left : await left) behind.add(p);
    }
  };
  /** …one at a time, and once more where it was asked for again meanwhile */
  const turn = (team, from) => {
    const at = `${team}|${from}`, now = under.get(at); if (now) { now.again = true; return now.done; } const it = { again: false }; under.set(at, it);
    it.done = (async () => { try { do { it.again = false; await line(team, from); } while (it.again); } catch (e) { log(`${team}: what a cleared chat had by others of its team has not followed it (${(e && (e.code || e.name)) || 'an error'})`); } finally { under.delete(at); } })(); return it.done;
  };
  return async ({ opened = false } = {}) => {
    if (opened) opens++; const tk = tasks(); if (!tk || tk.isHeldUnread() || !grants()) return;
    await Promise.all([...new Map(tk.sharesOwed().map((x) => [`${x.team}|${x.from}`, x])).values()].map((x) => turn(x.team, x.from)));
  };
}

module.exports = { create, followOver, LIST_MAX };
