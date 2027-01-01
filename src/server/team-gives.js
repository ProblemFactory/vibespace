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
 *   NOT SHARED: a rule of a channel account (it is a way to give many chats: one chat, or the account, is a thing), a login or an entry of the vault that a conversation stored itself, a key it may use once, an hour in which any run
 *     goes, what the person gave to this one alone, and what somebody has through another Task Group: the person chose that one's members (主开发 r18803).
 *   WHO ELSE LOSES IT IS SAID, by whoever takes a thing back (`lost`): a share stands while its giver has the thing, so what hung on the one that is cut goes in that moment. Where the PERSON takes a thing back such shares leave
 *     the lists with it, so nothing wakes by itself where the thing is given anew; an act of the team's leaves them, as they stand for one that has the thing again.
 *   THE BOOK OF DECISIONS HAS IT WITH THE RIGHT IT LEANS ON (src/trail.js `under`): a share, the entries by which its giver has the thing; one taken back by whoever gave it, that share; what falls with something that was taken
 *     away, what it hung on, and it is VibeSpace's act (`share-fell`). By the right to `give` over a member: no line says yet who gave that right, so it leans on nothing.
 */
const GM = require('../grant-model.js');
const HELD = require('../grant-held.js');
const TR = require('../team-record.js');
const RIGHTS = require('../team-rights.js');
const BL = require('../browser-login.js');
const AK = require('../automation-keys.js');
const U = require('../vault-use-grant.js');
const GS = require('./grants-store.js');
const TRAIL = require('./trail.js'), WHO = require('./who-acts.js'), TT = require('../trail-team.js'), { K } = require('../trail.js');   // the book of decisions: by which right one of a team gives, and takes back
const { sameConversation, conversationOf } = require('../task-membership.js');
const { keyFromSessionKey } = GM;
const VB = require('../vault-blocked.js');
const VR = require('../vault-run.js');
const VI = require('../vault-inventory.js');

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
function create({ where, memberOf, called, belt = (t) => String(t), grants = () => null, teams, answers = () => ({ answers: [], accounts: [] }), groupName = () => '', doors = {}, vault = () => null, person = false, now = () => Date.now(), log = () => { } } = {}) {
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
  /** → { of(key): that member, factsOf(key): what the doors are asked about it, leads(member), led: whoever leads, keyOf(conversation): its key on the list } */
  function roster(w) {
    const t = teams({ away: w.away === true }), team = t.of(w.T), at = (key) => (key && team ? team.members.find((m) => m.keys.includes(conversationOf(key))) : null) || null;
    const factsOf = (key) => { const m = at(key), s = m && m.on ? m.on.s : null, f = m ? t.facts(w.T, m) : { conversationKeys: [], groupIds: [], inheritedGroupIds: [] }; return { sessionKeys: [key], ...f, cid: conversationOf(key), browserKey: (s && s._browserKey) || '', remote: !!(s && (s.host || s.hostId)), noAgent: false, key }; };
    const leads = (m) => !!m && !!(team && team.lead) && m.keys.includes(team.lead);
    return { of: at, factsOf, leads, led: (team && team.members.find(leads)) || null, keyOf: (cid) => w.here.find((k) => { const m = at(k); return !!m && m.keys.includes(cid); }) || null };
  }

  // ── A THING, AND THE ROWS IT STANDS IN ──
  /** the vault's row of an entry, its marks looked at; while they cannot be, nobody can say who may use it */
  const vaultRows = (id) => { const rows = door('vault').rowsOf(id), shut = rows.find((r) => r.unverifiedLocked || r.unverifiedMarks); if (shut) throw Object.assign(new Error(shut.unverifiedLocked ? 'who may use what is in the vault is known once it is open' : 'who may use what is in the vault cannot be read right now: ask again in a moment'), { paused: true, ...(shut.unverifiedLocked ? { code: 'vault_locked' } : {}) }); return rows; };
  /** the grants by which a key is had for good: one that was for a single call opens nothing for anybody any more, and stands on record */
  const keyRows = (keyId) => grants().rowsOfDoor(KEY).map((r) => String(r.resource)).filter((id) => doors.keyOfGrant(id, { lasting: true }) === keyId);
  /** → { homes: the rows by which one may have it, the nearest first (`apart`: no one of them lies in the next), things: the names under which it is kept from a member }, or null: there is no such thing */
  function partsOf(x) {
    if (x.door === REACH) return door('channels').thingNow(x.id);
    if (x.door === LOGIN) { const i = x.id.lastIndexOf('#'), homes = BL.grantResources(x.id.slice(0, i), x.id.slice(i + 1)); return { homes, things: BL.thingsOf(homes) }; }
    if (x.door === KEY) return { homes: keyRows(x.id), things: AK.keyThing(x.id), apart: true };
    return { homes: [x.id], things: [{ door: x.door, resource: x.id }, ...(x.door === 'channel-api' ? GM.channelThings({ adapterId: x.id }) : [])] };
  }
  /** its rows as they hold today; `instead` = { resource, row }: with that one row as it would be; `how.over` = (resource) => its rows as they stood before a change, null: it did not change: as they held then; `how.wordless`: without what the team keeps from one of it */
  function today(x, p, instead = null, how = {}) {
    const g = grants(), of = (h, i) => { const wider = p.apart ? [] : p.homes.slice(i + 1), nearer = p.apart ? [] : p.homes.slice(0, i); if (x.door === VAULT) return g.heldFrom(instead ? [instead.row] : (how.over && how.over(h)) || vaultRows(h), { meet: U.meetShare, wordless: how.wordless });
      return instead && instead.resource === h ? g.heldFrom([instead.row], { wider: () => wider.flatMap((v, j) => g.heldRows(x.door, v, wider.slice(j + 1), p.things, [...nearer, h, ...wider.slice(0, j)])), nearer: () => nearer.flatMap((v) => g.rowsFor(x.door, v)), parts: p.things }) : g.heldRows(x.door, h, wider, p.things, nearer, how); };
    return [...new Set([...p.homes, ...(instead ? [instead.resource] : [])])].flatMap(of);
  }
  const lives = (s) => s.kind !== 'window' && (s.until === null || s.until > now());
  /** does an entry let one use the thing, or only ask for it, or not any more */
  const opens = (x, e) => (x.door === VAULT ? U.scopesOf(e).some(lives) : x.door === REACH ? e.level !== 'requestable' : x.door === 'channel-api' ? !!e.tier && e.tier !== 'none' : true);
  /** HAS IT THAT, AND BY WHAT? The one judge over the rows of today → { ok, entries, hits: each with its row } | { ok: false, code } */
  function has(x, p, facts, instead = null) {
    const v = GM.admits(today(x, p, instead), facts, p.things), hits = v.ok ? v.hits.filter((h) => opens(x, h.entry)) : [];
    return hits.length ? { ok: true, entries: hits.map((h) => h.entry), hits } : { ok: false, code: v.ok ? 'not_granted' : v.code };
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
  function sharesOf(T, kind = 'member', { over = null, door: only = null } = {}) {   // `over`: as `today` has it, with `rows` (those of its door as they stood) and `keyOf` (a grant of a key that may be gone by now); `door`: of that one alone
    const g = listed(), out = [];
    for (const d of only ? [only] : GM.TEAM_DOORS) for (const row of over && over.door === d ? over.rows(g.rowsOfDoor(d)) : g.rowsOfDoor(d)) for (const e of Array.isArray(row.to) ? row.to : []) if (e.kind === kind && e.team === T) { const id = d === KEY ? (over && over.keyOf(String(row.resource))) || doors.keyOfGrant(String(row.resource)) : GM.thingOf(d, row.resource).slice(d.length + 1); if (id) out.push({ x: { door: d, id }, row: String(row.resource), e }); }
    return out;
  }
  /** WHICH THING A WORD MEANS, among `list` → { ok, x } | a refusal by name. One chat of an account may be named though only the account is listed (`asked`): whoever asks looks whether it is there for it, before it is called by its name */
  function meant(word, list) {
    const t = String(word || '').trim(), low = t.toLowerCase(); if (!t) return no('what_missing', 'say what: vibespace-team show --use lists it, each thing with the word it is named by');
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

  /** WOULD IT HAVE THAT, were it not kept from it: by a Task Group, or by a share that stands on the list for it? Its own list names what is kept from it only then. What else there is it is not told by this road */
  const wouldHave = (x, facts, shares, who) => { try { const p = partsOf(x); return !!p && (shares.some(({ x: y, e }) => y.door === x.door && [...p.homes, x.id].includes(y.id) && !!who && who.keys.includes(e.key)) || has(x, p, facts).ok); } catch (e) { if (waits(e)) return false; throw e; } };

  /** the Task Groups whose things each of the team has: the team's own, and those above it */
  const wholeOf = (w) => { try { const g = w.tk.grantGroupsOf([w.T]); return new Set(GM.livingOf([...g.ids, ...g.inherited])); } catch { return new Set([w.T]); } };

  // ── THE THREE VERBS ──
  /** WHOSE RIGHTS MAY WHOEVER ASKS SEE: its own, or those of a member that it may give rights to; the lead: everybody's → { ok, w, key } | a refusal. (src/server/why.js asks it too: where a right comes from is told to whom the right itself is) */
  const mayAsk = ({ member = null } = {}, caller) => {
    const w = where(caller); if (!w.ok) return w; const m = member ? memberOf(w, member) : { ok: true, key: w.me }; if (!m.ok) return m;
    if (m.key !== w.me) { const v = RULE.shares(w.team, w.here, { by: w.me, on: m.key }); if (!v.ok) return v; if (!v.all) return no('no_right', 'what another one may use is told to whoever leads the team: ask your lead', { ask: w.team.lead }); }
    return { ok: true, w, key: m.key };
  };
  /** BY WHICH ENTRIES somebody has the thing that a word means (src/server/why.js; `facts`: what the doors know it by) → { ok, x, name, own?, homes: the rows by which one may have it, hits: [{ row, entry }], none where it may not use it, code, things: the names under which it is kept from a member, kept: the
   *  team keeps it from this one } | a refusal by name. A word that names the door and the thing is taken as it stands, for one asks after what it has no more as well */
  const lets = (word, facts) => guarded(() => {
    const l = listOf(facts), hit = meant(word, l.things), is = /^([a-z-]+):(.+)$/.exec(String(word || '').trim()), spelt = !hit.ok && hit.code === 'no_such_thing' && is && GM.TEAM_DOORS.includes(is[1]) ? { door: is[1], id: is[2] } : null; if (!hit.ok && !spelt) return { ...hit, ...(l.dark.length ? { dark: l.dark } : {}) };
    const x = spelt || hit.x; if (x.own) return { ok: true, x, name: x.name, own: true, homes: [], hits: [] };
    const p = x.rule ? { homes: [x.id], things: [] } : partsOf(x), h = p ? has(x, p, facts) : { code: 'no_such_thing' }, things = (p && p.things) || []; return { ok: true, x, name: x.name || (p && p.name) || '', homes: (p && p.homes) || [x.id], hits: h.hits || [], things, ...(h.ok ? {} : { code: h.code, kept: GM.notForThis(facts, things) }) };
  });
  /** WHAT ONE MAY USE, AND FROM WHOM IT HAS THAT. Oneself, or a member that whoever asks may give rights to; the lead: everybody */
  const uses = ({ member = null } = {}, caller) => guarded(() => {
    const m = mayAsk({ member }, caller); if (!m.ok) return m; const { w } = m;
    const r = roster(w), facts = r.factsOf(m.key), l = listOf(facts), gave = sharesOf(w.T), whole = wholeOf(w), names = new Map(l.things.map((x) => [wordOf(x), x.name])), nameFor = (x) => { const n = names.get(wordOf(x)); return n ? { name: belt(n, 200) } : {}; };
    const things = l.things.slice(0, LIST_MAX).map((x) => {
      const p = x.own ? null : x.rule ? { homes: [x.id], things: [] } : partsOf(x), h = p ? has(x, p, facts) : {}, from = p ? sourcesOf(x, p, facts, r, h) : [];
      return { what: belt(wordOf(x), 700), name: belt(x.name || x.id, 200), ...(x.own ? { own: true } : { from }), ...(x.sends ? { sends: true } : {}), ...(x.until ? { until: new Date(x.until).toISOString() } : {}), ...(x.rule ? { rule: true } : from.length && !from.some((s) => s.by === 'everyone' || (s.by === 'group' && whole.has(s.id))) && !passes(x, h.entries, r.leads(r.of(m.key)), w.T).length ? { alone: true } : {}) };
    });
    const mine = person || m.key === w.team.lead || w.me !== m.key ? null : HELD.unkept(facts), kept = w.team.notFor.filter((n) => n.shares === undefined && sameConversation(n.key, m.key) && (!mine || n.all || wouldHave({ door: n.door, id: n.resource }, mine, gave, r.of(m.key)))).map((n) => ({ ...(n.all ? { all: true } : { what: belt(`${n.door}:${n.resource}`, 700) }), by: byWhom(w, n.by), ...(person ? { key: n.by } : {}) })), who = r.of(m.key);
    return { ok: true, member: { key: m.key, name: nameNow(m.key), ...(m.key === w.me ? { you: true } : {}), role: m.key === w.team.lead ? 'lead' : 'member' }, things, ...(l.things.length > LIST_MAX ? { more: l.things.length - LIST_MAX } : {}), kept, shares: !who || who.shares !== false,
      gave: gave.filter(({ e }) => who && who.keys.includes(e.from)).map(({ x, e }) => ({ what: belt(wordOf(x), 700), ...nameFor(x), to: r.keyOf(e.key) || e.key, toName: nameNow(r.keyOf(e.key) || e.key) })), unknown: l.dark };
  });
  /** an entry of the vault that an agent stored itself. What a card or a request let that one do with it was said of its own value, and opens it for nobody else (src/vault-use-grant.js sharedScope) → the entry with what does, or null */
  const forOthers = (x, e) => { if (x.door !== VAULT || !VR.agentScopeOf(VI.parseRef(x.id))) return e; const its = U.scopesOf(e).filter((s) => lives(s) && U.sharedScope(s)); return its.length ? U.scopedMember(e, its) : null; };
  /** the entries among these that whoever has them may hand on in the team `T`: not what is for this one alone, nor what it has through another Task Group (src/grant-held.js handsOn); of the vault, not an hour in which any run goes (`opens`); a key's by whoever leads alone */
  const passes = (x, entries, leads, T) => ((x.door === KEY && !(x.rows || []).length) || (GM.BY_LEAD.includes(x.door) && !leads) ? [] : entries.filter((e) => HELD.handsOn(e, T)).map((e) => forOthers(x, e)).filter(Boolean));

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
    if (lift) { word(w, m.key, 'what a member may use', (led) => TR.withoutNot(led, m.key, { door: lift.row.door, resource: lift.row.resource })); r = roster(w); }
    const done = (more) => ({ ok: true, member: m.key, name: nameNow(m.key), what: belt(wordOf(x), 700), thing: belt(x.name || x.id, 200), ...(lift ? { lifted: true } : {}), ...more }), theirs = r.factsOf(m.key), had = stillOf(x, at, theirs, r);
    if (gone) return done({ from: had, why: 'you may not use it yourself' });
    /** …a share that cannot be: a refusal, and where a word was lifted that stands and is said */
    const cannot = (code, why, more) => (lift ? done({ from: had, why }) : no(code, why, more));
    if (!had) return cannot('not_ready', 'who may use it cannot be told right now: ask again in a moment');
    if (had.some((s) => s.by !== 'member' || s.key === w.me)) return done({ already: true, from: had });
    const me = r.of(w.me), to = r.of(m.key), on = passes(x, mine.entries, r.leads(me), w.T);
    if (GM.BY_LEAD.includes(x.door) && !r.leads(me)) return cannot('by_lead', `${nameOf(x)} is an automation key: only whoever leads the team lets another one use it. Ask your lead, or the user`, { ask: w.team.lead });
    if (me.shares === false) return cannot('no_sharing', 'whoever leads this team, or a member with that right, said that you let nobody else use what you have: ask your lead', { ask: w.team.lead });
    if (!on.length) {
      if (has(x, p, theirs).code === 'excepted') return cannot('left_out', leftOut(m, x));
      const other = mine.entries.find((e) => e.kind === 'group' || (e.worked && e.worked.team && e.worked.team !== w.T)), own = mine.entries.some((e) => HELD.handsOn(e, w.T));
      if (other) return cannot('other_group', `${nameOf(x)} is yours through another Task Group, "${belt(groupName(String(other.id || other.worked.team)) || String(other.id || other.worked.team), 200)}", and the user chose who is in that one: the user gives it to ${called(m.key)}`);
      return own && x.door === VAULT ? cannot('not_shared', `${nameOf(x)} was stored by this conversation itself, and what it was allowed to do with it is its own: the user gives it to another one`) : cannot('yours_alone', `${nameOf(x)} was given to this conversation alone: the user lets another one use it`);
    }
    // the row as it would be, before the one judge; and written as it was judged
    const by = x.door === KEY ? mine.hits.find((h) => passes(x, [h.entry], true, w.T).length) : null;   // (a key: the grant by which it may be passed on, where one of several is for the lead alone)
    const place = { kind: 'member', team: w.T, key: to.key, from: me.key }, resource = by ? String(by.row.resource) : x.door === KEY ? x.rows[0] : p.homes[0], [row] = x.door === VAULT ? vaultRows(resource) : grants().rowsFor(x.door, resource); if (row && !Array.isArray(row.to)) return cannot('not_ready', `the list of ${nameOf(x)} cannot be read now: nothing was given`);
    const e = x.door === VAULT ? U.scopedMember(place, U.mergedScopes(on, now())) : { ...place, ...GM.widestOf(x.door, on) }, next = { except: [], ...(row || {}), door: x.door, resource, to: [...((row && row.to) || []).filter((y) => GM.principalKey(y) !== GM.principalKey(place)), e] }, would = has(x, p, theirs, { resource, row: next });
    if (!would.ok) return would.code === 'excepted' ? cannot('left_out', leftOut(m, x)) : would.code === 'groups_unreadable' ? cannot('not_ready', 'who is in what cannot be told right now: ask again in a moment') : cannot('yours_alone', `${nameOf(x)} cannot be handed on as you have it: the user lets another one use it`);
    const again = lift && (() => WHO.as(WHO.hub('rolled-back'), () => w.tk.writeLed(w.T, 'what a member may use', (led) => TR.withNot(led, m.key, { door: lift.row.door, resource: lift.row.resource }, { by: lift.row.by, at: lift.row.at }))));   // (nothing was given: the word that kept it from that member stands as before)
    // (the rights it hands on: of what lets the giver in, what it may pass on)
    const under = mine.hits.filter((h) => passes(x, [h.entry], r.leads(me), w.T).length).map(K.hit);
    return landed(() => TRAIL.saying({ under }, () => (x.door === VAULT ? door('vault').share(resource, e, { by: 'team' }) : grants().set(x.door, resource, { to: next.to, except: next.except }, 'team'))), () => done({ from: [...had, { by: 'member', key: w.me, name: nameNow(w.me) }], ...(on.some((y) => y.tier === 'write-all') ? { less: true } : {}) }), `${nameOf(x)} was not given`, again);
  });
  const leftOut = (m, x) => `the user left ${called(m.key)} out of ${nameOf(x)}: only the user lets it in`;
  /** …behind the disk: the answer of a write that did not go through is that nothing was given. `back` lays again what was lifted for it; where that cannot be, it is said */
  const landed = (write, then, what, back = null) => { const said = (v) => { if (v && v.ok) return then(); let still = null; if (back) try { back(); } catch { still = ' That it was kept from that member is lifted all the same: say it again with take --not'; } return no(v && v.code === 'vault_locked' ? 'vault_locked' : (v && v.code) || 'not_written', `${what}: ${belt((v && v.error) || 'the list could not be written', 600)}${still ? `.${still}` : ''}`, still ? { lifted: true } : {}); }, r = GS.landing(grants(), write); return r && typeof r.then === 'function' ? r.then(said) : said(r); };
  /** …written, with the right to `give` beside it for the book of decisions (the person leans on none) */
  const word = (w, key, act, fn) => TRAIL.saying({ under: TT.usedFor(w.team, w.here, w.T, w.me, 'give', { on: key }) }, () => w.tk.writeLed(w.T, act, fn));
  /** one word into the team's record, by the right to `give` over that member */
  const says = (w, key, act, fn, more) => { const v = RULE.may(w.team, w.here, { act: 'give', by: w.me, on: key }); if (!v.ok) return v; const wrote = word(w, key, act, fn); return { ok: true, member: key, name: nameNow(key), ...more, ...(wrote ? {} : { already: true }) }; };
  const darkWords = (dark) => `What cannot be told now: ${dark.map((d) => `${d.door} (${d.code === 'vault_locked' ? 'the vault is locked' : 'it could not be read'})`).join(', ')}`;

  /** …AND TAKES IT BACK: its own shares, or every one by the right to `give` over that member (the lead has it). `not`: not for this one, whoever gives it. `noSharing`: it lets nobody else use what it has */
  const take = ({ member, what = null, not = false, 'no-sharing': noSharing = false } = {}, caller) => guarded(() => {
    const w = where(caller); if (!w.ok) return w; const m = memberOf(w, member); if (!m.ok) return m; const by = w.me === w.team.lead ? null : w.me, at = now(), isFull = TR.notsFull(w.team);
    if (noSharing) {
      if (what || not) return no('bad_args', 'take <member> --no-sharing names no thing: that member lets nobody else use what it has'); if (isFull) return full();
      const cuts = sharedBy(w, m.key), r = says(w, m.key, 'what a member may share', (led) => TR.withNot(led, m.key, { shares: false }, { by, at }), { sharing: false }); if (!r.ok) return r; for (const c of cuts) c.look(); return { ...r, ...whoElse(cuts, m.key, roster(w)) };
    }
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
      const cut = cutter(w.T, x, p, [], { wide: true }), wrote = word(w, m.key, 'what a member may use', (led) => TR.withNot(led, m.key, { door: x.door, resource: x.id }, { by, at })), raw = rawOf(x, roster(w).factsOf(m.key)); cut.look(); return done({ not: true, ...(wrote ? {} : { already: true }), ...(raw ? { raw } : {}), ...whoElse([cut], m.key, r) });
    }
    const gone = mine.filter((s) => wordOf(s.x) === wordOf(x));
    if (!gone.length) { const from = sourcesOf(x, p, its, r), wide = sharesOf(w.T).find((s) => s.x.door === x.door && s.x.id !== x.id && p.homes.includes(s.row) && to.keys.includes(s.e.key)); return no('nothing_to_take', from.length && wide && from.some((s) => s.by === 'member') ? `${called(m.key)} may use ${nameOf(x)} as a part of ${belt(wordOf(wide.x), 300)}, which ${fromWords(from)}: take that back, or take --not keeps this one from it` : from.length ? `${called(m.key)} may use ${nameOf(x)}, and no share gives it that: ${fromWords(from)}. take --not keeps from it what the team has` : `${called(m.key)} may not use ${nameOf(x)}: there is nothing to take`, { from }); }
    const cut = cutter(w.T, x, p, gone, { clears: person, mine: (e) => !person && me.keys.includes(e.from) });
    return landed(cut.go, () => { const stays = cut.stays().map((k) => r.keyOf(k) || k).map((k) => ({ key: k, name: nameNow(k) })); return done({ took: gone.filter((s) => s.e.from && cut.went(s)).map(({ e }) => r.keyOf(e.from) || e.from).map((k) => ({ key: k, name: nameNow(k) })), ...whoElse([cut], m.key, r), ...(stays.length ? { stays } : {}) }); }, `${nameOf(x)} was not taken back`);
  });
  /** ONE CHAT IS KEPT FROM IT, AND IT HAS THE RAW API OF THE ACCOUNT: that road knows no single chat (主开发 r18799), so the answer says it → that thing's word, or null */
  const rawOf = (x, facts) => { const at = x.door === REACH ? /^conversation:([^/]+)\//.exec(x.id) : null, y = at && { door: 'channel-api', id: at[1] }; if (!y) return null; try { return has(y, partsOf(y), facts).ok ? belt(wordOf(y), 300) : null; } catch (e) { if (waits(e)) return null; throw e; } };
  /** the shares of the team `T` that hang on the lists of this thing: of it, and of the parts of it (one chat of the account, one login of the site) → [{ x, row, e, q: that thing's rows, holds }], each as it holds now (`how`: as `today` has it).
   *  `wide`: for an act that changes no list, but says who has THIS thing no more: also the shares of a wider thing that this one is part of, each by what it lets one use here (`x` is this one then) */
  function hanging(T, x, p, how = {}, wide = false) {
    const at = new Map(), itself = wordOf(x), see = (y) => { if (wordOf(y) === itself || (wide && p.homes.includes(y.id))) return { x, q: p, holds: standing(x, p, how) }; const q = partsOf(y); return q && q.homes.includes(x.id) ? { x: y, q, holds: standing(y, q, how) } : null; };
    return sharesOf(T, 'member', { over: how.over || null, door: x.door }).flatMap((s) => { const k = wordOf(s.x); if (!at.has(k)) at.set(k, see(s.x)); const a = at.get(k); return a ? [{ ...s, x: a.x, q: a.q, holds: a.holds(s.e) }] : []; });
  }
  /** THE PERSON'S OWN PRESS TAKES THE PLACES IN A TEAM ALONG WITH THE NAMES, in the one write: a key that nobody has for good any more, and an exit that is open to nobody (src/exit-reach.js). Whoever had it by a share is named there too */
  const WHOLE = [KEY, 'exit'];
  let cutting = 0;   // (this module takes something off a list itself: that is no list that the person changed elsewhere, `below`)
  /** `gone` ([{ row, e }]) OUT OF THE LISTS OF ONE THING, and who has lost it by that besides whom it was taken from → { go(): the write, look(): what another act did is looked at, clear(): …and what hung on it goes, lost(): their names in the rows, unsure(): of somebody it cannot be told now, stays(): whose
   *  place a list did not let go, went(one of `gone`): did that one go }. What hung on it holds no more in that moment; the person takes that out of the lists too (`clears`), in the same write. SO DOES WHAT HAD SLEPT UNDER A WORD OF THE TEAM: a share that would have hung on it were it not kept from somebody, or if that one shared what it has, or were its team not put away. It was
   *  nobody's, so nobody is named for it; it would wake weeks later. A share that went out of the list by the write itself (WHOLE) is one that fell; any other thing whose row is gone is gone itself. `over`: the lists as they stood before that other act, where it is done already, and `then()`: as they stood less the names that it took off, by which what falls is judged: the same act may have left somebody out besides, or made an entry say less, and that clears nothing; `wide`: as `hanging` has it */
  function cutter(T, x, p, gone, { over = null, then = null, clears = false, wide = false, mine = () => false, hung = null } = {}) {   // `mine(entry)`: a share of whoever acts · `hung`: the keys that went, where another act took them (the book of decisions)
    const name = (s) => `${s.row}\0${GM.principalKey(s.e)}`, cut = new Set(gone.map(name)), dark = (e) => { if (!waits(e)) throw e; dim = true; }; let dim = false, fell = [], stuck = [];
    const stands = (how) => { try { const its = hanging(T, x, p, how, wide).filter((s) => !cut.has(name(s))); if (its.some((s) => s.holds === null)) dim = true; return its; } catch (e) { dark(e); return null; } }, held = (wordless) => (stands({ over, wordless }) || []).filter((s) => s.holds === true), had = held(false), slept = clears ? held(true) : [];
    /** …of these, the ones that hold no more; `left`: they stand in the list still */
    const falls = (those, wordless) => { const is = those.length ? stands({ over: then && then(), wordless }) : null, by = new Map((is || []).map((s) => [name(s), s.holds])); return is ? those.filter((s) => !by.has(name(s)) || by.get(name(s)) === false).map((s) => ({ ...s, left: by.has(name(s)) })).filter((s) => s.left || WHOLE.includes(x.door)) : []; };
    /** each out of its list; one that a list does not let go holds up none of the others → what the first of those said, or null */
    const keyOf1 = (s) => K.grant(x.door, s.row, GM.principalKey(s.e)), out = (list, under = (s) => (mine(s.e) ? [keyOf1(s)] : [])) => { let no1 = null; cutting++; try { for (const s of list) { const r = TRAIL.saying({ under: under(s) }, () => without(x.door, s.row, GM.principalKey(s.e))); if (!r.ok) { stuck.push(s); no1 = no1 || r; } } } finally { cutting--; } return no1; };
    const look = () => { fell = falls(had, false); }, fallen = (list) => WHO.as(WHO.hub('share-fell'), () => out(list, () => hung || gone.map(keyOf1))), clear = () => { look(); return fallen([...new Map([...fell, ...falls(slept, true)].filter((s) => s.left).map((s) => [name(s), s])).values()]); };
    return {
      go: () => { const r = out(gone); if (r && stuck.length === gone.length) return r; if (clears) clear(); else look(); return { ok: true }; }, look, clear, unsure: () => dim, went: (s) => !stuck.some((y) => name(y) === name(s)), stays: () => { let led = null; try { led = (roster({ T, here: [] }).led || {}).key; } catch (e) { dark(e); } return [...new Set(stuck.map((s) => s.e.key || led).filter(Boolean))]; },
      lost: () => { const whom = new Map(); try { const t = roster({ T, here: [] }); for (const s of fell) { const m = t.of(s.e.key), h = m ? has(s.x, s.q, t.factsOf(s.e.key)) : { ok: true }; if (h.code === 'groups_unreadable') dim = true; else if (!h.ok) whom.set(m.key, s.e.key); } } catch (e) { dark(e); } return [...whom.values()]; },
    };
  }
  /** …of all that a member lets others use, a thing each: of them and of the parts of them */
  function sharedBy(w, key) {
    const who = roster(w).of(key), its = new Map(sharesOf(w.T).filter(({ e }) => !!who && who.keys.includes(e.from)).map(({ x }) => [wordOf(x), x]));
    return [...its.values()].map((x) => { let p = null; try { p = partsOf(x); } catch (e) { if (!waits(e)) throw e; } return cutter(w.T, x, p || { homes: [x.id], things: [{ door: x.door, resource: x.id }] }, []); });
  }
  /** WHO ELSE HAS IT NO MORE by these acts, each once, but for `but`; `unsure`: of somebody nobody can say it now */
  const whoElse = (cuts, but, r) => { const lost = [...new Set(cuts.flatMap((c) => c.lost()).map((k) => r.keyOf(k) || k))].filter((k) => k !== but).map((k) => ({ key: k, name: nameNow(k) })); return { lost, ...(cuts.some((c) => c.unsure()) ? { unsure: true } : {}) }; };
  /** one place out of one row, by its name */
  const without = (d, row, k) => { const by = person ? 'user' : 'team'; if (d === VAULT) return door('vault').revoke(row, k, { by }); const [was] = grants().rowsFor(d, row); return !was || !Array.isArray(was.to) ? { ok: false, code: 'not_ready', error: 'its list cannot be read now' } : grants().set(d, row, { to: was.to.filter((y) => GM.principalKey(y) !== k), except: was.except, removePlaces: [k] }, by); };
  /** by whom a member has a thing all the same, behind an act that is done: null where nobody can say now */
  const stillOf = (x, p, facts, r) => { try { return sourcesOf(x, p, facts, r); } catch (e) { if (waits(e)) return null; throw e; } };
  const full = () => no('list_full', 'the team\'s record holds as many such words as it can: nothing was written. What was said of members that left goes first: the user clears it on the team\'s page');
  /** by whom it is had, in words */
  const fromWords = (from) => from.map((s) => (s.by === 'user' ? 'the user gave it that by name' : s.by === 'lead' ? 'it has that as whoever leads' : s.by === 'everyone' ? 'everyone has it' : s.by === 'group' ? `it has that by the Task Group "${s.name}"` : `"${s.name}" lets it use it`)).join('; ');

  /** DOES A PLACE OF A TEAM LET ANYBODY IN NOW? By the list of today, as every judge reads it. A share: both are of the team, its giver has the thing and may pass it on, and nobody keeps it from whom it is for. The lead's: somebody leads, and what that one
   *  got by it has not ended → (entry) => true | false | null: nobody can say now, for it stands there undecided. One reading for all that are asked of that thing */
  function standing(x, p, how = {}) {
    let list = null; const all = () => list || (list = today(x, p, null, how).flatMap((r) => (Array.isArray(r.to) ? r.to : [])));
    return (e) => {
      try {
        const r = roster({ T: e.team, here: [], away: how.wordless === true }), lead = e.kind === 'post', to = lead ? r.led : r.of(e.key), from = lead ? null : r.of(e.from); if (!to || (!lead && !from)) return false;
        if (all().some((y) => y.worked && y.worked.team === e.team && to.keys.includes(y.key) && (lead ? y.worked.post === true : from.keys.includes(y.worked.from)) && opens(x, y))) return true;
        return all().some((y) => y.kind === e.kind && y.team === e.team && (lead || (to.keys.includes(y.key) && from.keys.includes(y.from)))) ? null : false;
      } catch (err) { if (waits(err)) return null; throw err; }
    };
  }

  // ── A LIST THAT THE PERSON CHANGED ELSEWHERE ──
  /** WHAT HUNG ON SOMEBODY WHOM THE PERSON TOOK OFF A LIST GOES TOO (主开发 r18854), by whichever page that was, a Save or one press: nobody expects it back weeks later, when that one is given the thing anew. Heard of the one store at each change of a row
   *  (grants-store onChange); `tell({ lost: [[team, who]], unsure, stays: [[team, who]], things })` once for all that one act changed: of which things that is to be said, who has it no more by that besides, each once (it is one conversation, whatever its name), and whose place a list did not let go. What cannot be told then (the Task Groups are being read) stays in the list as it is, and is said. The words of a team,
   *  «not for this one» and «lets nobody use what it has», are pairs with a way back, and change no list. Nor does an entry that says less than it did, or somebody who is left out from now on, also in the very act that takes another one off: the shares are held by what stands, and say less with it. OF A TEAM THAT IS PUT AWAY nobody has anything by it, so nobody is named; what hung on that one goes all the same, or it would wake as the team is brought back.
   *  AN ACCOUNT THAT GOES takes the list of each of its chats with it, one write a chat, and the shares that stood there go with their lists: only what a share that STILL stands hangs on is looked at (of a key and of a machine's exit also one that went, WHOLE) */
  function below(tell) {
    let due = null; const keys = (r) => new Set((r && Array.isArray(r.to) ? r.to : []).map(GM.principalKey));
    /** somebody is on it no more */
    const took = (was, row) => { const now2 = keys(row); return [...keys(was)].some((k) => !now2.has(k)); };
    const idOf = (d, res) => (d === KEY ? doors.keyOfGrant(res) : GM.thingOf(d, res).slice(d.length + 1));
    function run() {
      const all = due, lost = [], stays = [], things = new Map(), put = (list, T, k) => { if (!list.some(([t, l]) => t === T && l === k)) list.push([T, k]); }; let unsure = false; due = null;
      for (const [d, at] of all) {
        const view = (rows) => Object.assign((r) => (rows.has(String(r)) ? [rows.get(String(r))] : null), { door: d, rows: (now2) => [...now2.filter((r) => !rows.has(String(r.resource))), ...rows.values()], keyOf: (r) => at.ids.get(r) || null }), over = view(at.was);
        const then = () => view(new Map([...at.was].map(([r, was]) => { const is = keys(grants().rowsFor(d, r)[0]); return [r, { ...was, to: was.to.filter((e) => is.has(GM.principalKey(e))) }]; })));
        // the shares to look at, by team: the things they are of, each with the lists that it hangs on
        const its = new Map(), homes = new Map(), part = (x) => { try { return partsOf(x); } catch (e) { if (!waits(e)) throw e; return null; } }, on = (y) => { if (!homes.has(y)) homes.set(y, new Set([y, ...((part({ door: d, id: y }) || {}).homes || [])])); return homes.get(y); };
        const stand = grants().rowsOfDoor(d); for (const r of WHOLE.includes(d) ? over.rows(stand) : stand) for (const e of Array.isArray(r.to) ? r.to : []) if (e.kind === 'member') { const y = over.keyOf(String(r.resource)) || idOf(d, String(r.resource)); if (y) its.set(e.team, (its.get(e.team) || new Set()).add(y)); }
        for (const [T, of] of its) for (const id of new Set(at.ids.values())) {
          if (![...of].some((y) => on(y).has(id))) continue;
          const x = { door: d, id }, mine = [...at.ids].filter(([, i]) => i === id).map(([r]) => r), p = part(x);
          const cut = cutter(T, x, p ? { ...p, homes: [...new Set([...p.homes, ...mine])] } : { homes: mine, things: [{ door: d, resource: id }] }, [], { over, then, clears: true, hung: [...at.was].flatMap(([row, was]) => { const is = keys(grants().rowsFor(d, row)[0]); return [...keys(was)].filter((k) => k && !is.has(k)).map((k) => K.grant(d, row, k)); }) }), r = cut.clear(); if (r) log(`${T}: what hung on somebody who was taken off a list stays in it (${r.code || 'no code'})`);
          const fell = cut.lost(), stuck = cut.stays(), dim = cut.unsure(); for (const k of fell) put(lost, T, k); for (const k of stuck) put(stays, T, k); unsure = unsure || dim; if (fell.length || stuck.length || dim) things.set(wordOf(x), x);
        }
      }
      if (lost.length || unsure || stays.length) tell({ lost, unsure, stays, things: [...things.values()] });
    }
    return (c) => {
      if (cutting || !c || c.why || !c.was || !GM.TEAM_DOORS.includes(c.door) || !/^(?:user|owner)\b/.test(String(c.by)) || !took(c.was, c.row)) return; const res = String(c.resource), id = idOf(c.door, res); if (!id) return;
      if (!due) { due = new Map(); queueMicrotask(() => { try { run(); } catch (e) { log(`what hung on somebody who was taken off a list was not looked at (${(e && (e.code || e.name)) || 'an error'})`); } }); }
      const at = due.get(c.door) || due.set(c.door, { was: new Map(), ids: new Map() }).get(c.door); if (!at.was.has(res)) at.was.set(res, c.was); at.ids.set(res, id);
    };
  }

  // ── THE PAGE OF A THING ──
  /** the rows of that thing: a key has one for each of its grants for good; of a chat and of an account, what the person set one by one and what was asked for stand beside its list */
  const rowsOf = (d, id) => (d === KEY ? keyRows(id) : d === REACH && !/#(?:user|request)$/.test(id) ? [id, `${id}#user`, `${id}#request`] : [id]);
  /** WHO HAS IT BY A PLACE IN A TEAM: what no page of a thing draws among its own lines. `resource`: a row of that door; of the keys, the key (each of its grants has a row) → { ok, places: [{ place, team, lead: true, alone?, until?, reach?, holds } | { place, team, to, from, holds }] }. `holds`: does it let anybody in now (`standing`) · `until`: when the last of what the lead has by it ends, of an entry of the vault ·
   *  `reach`: how far a key goes by it ('opened' | 'groups' | 'instance') */
  const places = ({ door: d, resource } = {}) => guarded(() => {
    if (!GM.TEAM_DOORS.includes(d) || typeof resource !== 'string' || !resource || resource.length > 700) return no('bad_args', 'say which thing');
    const g = listed(), x = { door: d, id: resource }, rows = rowsOf(d, resource).flatMap((id) => g.rowsFor(d, id)), out = [];
    const all = rows.flatMap((r) => (Array.isArray(r.to) ? r.to : []).filter(GM.ofTeam).map((e) => ({ e, place: GM.principalKey(e), row: String(r.resource) }))); if (!all.length) return { ok: true, places: [] };
    const p = partsOf(x) || { homes: [resource], things: [{ door: d, resource }] }, holds = standing(x, p), ends = (es) => { const at = d === VAULT ? es.flatMap((e) => U.scopesOf(e).map((s) => s.until)) : []; return at.length && at.every((u) => u !== null) ? { until: Math.max(...at) } : {}; };
    const reach = (its) => (d === KEY ? { reach: AK.reachKind(AK.widestReach(its.map((y) => AK.reachOfRow(g.rowsFor('automation-key-reach', y.row)[0])))) } : {});
    for (const place of new Set(all.map((y) => y.place))) { const its = all.filter((y) => y.place === place), [{ e }] = its; out.push({ place, team: e.team, ...(e.kind === 'post' ? { lead: true, ...(its.every((y) => y.e.keeps) ? { alone: true } : {}), ...ends(its.map((y) => y.e)), ...reach(its) } : { to: e.key, from: e.from }), holds: holds(e) }); }
    return { ok: true, places: out };
  });
  /** …and one of them goes → { ok, team, lost: who has it no more by that besides, as the rows name them, unsure?: of somebody it cannot be told now, stays?: whose place a list did not let go } */
  const cutPlace = ({ door: d, resource, place } = {}) => guarded(() => {
    if (!GM.TEAM_DOORS.includes(d) || typeof resource !== 'string' || !resource || typeof place !== 'string' || !/^(?:post|member):/.test(place)) return no('bad_args', 'say which thing, and which of the places');
    const g = listed(), rows = rowsOf(d, resource).filter((id) => g.rowsFor(d, id).some((r) => Array.isArray(r.to) && r.to.some((e) => GM.principalKey(e) === place))); if (!rows.length) return { ok: true, already: true };
    const x = { door: d, id: resource }, gone = rows.flatMap((row) => g.rowsFor(d, row)[0].to.filter((e) => GM.principalKey(e) === place).map((e) => ({ row, e }))), T = gone[0].e.team, cut = cutter(T, x, partsOf(x) || { homes: [resource], things: [{ door: d, resource }] }, gone, { clears: person });
    return landed(cut.go, () => { const lost = cut.lost().filter((k) => k !== gone[0].e.key), stays = cut.stays(); return { ok: true, team: T, lost, ...(cut.unsure() ? { unsure: true } : {}), ...(stays.length ? { stays } : {}) }; }, 'it was not taken back');
  });

  /** A SHUT VAULT, TOWARD AN AGENT: the user is told who waits for it, and the agent that the user knows (src/vault-blocked.js). Where the user could not be told, the door's own words stand. The person's page words it by the code */
  const lockTold = (r, caller) => {
    if (person || !r || r.code !== 'vault_locked') return r;
    try { const v = vault(), w = where(caller); v.blocked(VB.actorOf(nameNow(w.me)), VB.wait('team-share')); } catch { return r; }
    return { ...r, why: VB.agentWords('nothing was changed: who may use what is in it changes after a person unlocks it on this instance\'s page') };
  };
  const told = (fn) => (ask, caller) => { const r = fn(ask, caller); return r && typeof r.then === 'function' ? r.then((v) => lockTold(v, caller)) : lockTold(r, caller); };

  return { uses, mayAsk: (ask, caller) => guarded(() => mayAsk(ask, caller)), lets, give: told(give), take: told(take), places, cutPlace, waysOf, below };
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
    const vaulted = (act) => GS.landing(g, () => WHO.as(WHO.hub('clear'), () => (unread() ? { ok: false, code: 'store_unread' } : all(rowsAt(VAULT), ({ resource }) => {
      const v = typeof doors.vault === 'function' ? doors.vault() : null, [row] = v ? v.rowsOf(resource) : []; if (!v || (row && row.unverifiedLocked)) return { ok: false, code: 'vault_locked' }; if (row && row.unverifiedMarks) return { ok: false, code: 'marks_unread' };
      return all(goes((row && row.to) || []), (x) => TRAIL.saying({ under: [K.grant(VAULT, resource, x.was)] }, () => act(v, resource, x)));
    }))));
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
