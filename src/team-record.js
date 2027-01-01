'use strict';
// THE TEAM'S RECORD (row B-5418; 主开发 r18278 / r18279, lane bl-design). PURE.
//
// A team is ONE Task Group with one more field, `led`: who leads it, what the person allows it, and what is said of each member. There is no key and no second group behind it.
//   lead      the conversation that leads, by the name the group's list has for it, or null: nobody
//   limits    the person's: `most` members, `alone` (how far a member may go by itself), and a row an agent program (agentRow)
//   members   one row a member: `for` (the lead's words, a line a person reads), `by` (who opened it; null: the person put it in), `mode` (the last permission mode an agent
//             of the team gave it, `modeAt`; `modeStill`: its program did not take it, and its run stayed in that one: it counts for the next start all the same), `at` (when it came in; 0: nobody wrote that down), `outAt` (when the archive took it out, kept where it was brought back from there and is not in the team again), and `goneOn`: its window was cleared and goes on as that conversation (`goneAt`: since when), which has its place now.
//             `told`: what it is told of the team's material by itself (src/team-material.js): { off: true }, nothing, or { only: [rows] }, these; not there: all of it
//   manage    rows of who may do what to whom: src/team-rights.js reads them, src/server/team-manage.js writes them, one row a member, right and giver. `over`: the whole team, or a list of names in which `own`
//             stands for whom that member opens itself. `by`: who gave it; null: it was given from the lead's place, by whoever led then or by the person, and stays when another leads. It goes when that
//             member, or whoever gave it, leaves the team: coming back gives nothing back
//   notFor    what a member does not get, though its team has it: { key, door, resource } («not for this one»: one thing, by the name the grants have for it) and { key, shares: false } (it lets nobody else use what it has).
//             `by`: the member who said so by a right to give; null: it was said from the lead's place. It takes nothing away that the person gave that member by its own name (src/grant-model.js), and nothing from who leads
//   follows   a cleared chat's shares that have not gone along yet, one row a clear, the earliest first: { from, to, owed, at }, `owed` = 'all' of them, or what lies in the 'vault' (it waits to be opened). src/server/team-gives.js followOver pays them
//   folders   the folders the person allowed when somebody of the team asked for them
//   seen      the settings that stood in a folder when the person allowed a program to be opened there: [{ agent, folder, is, at }], `is` = their mark (src/team-line.js). Others standing there are asked about anew
//   asks      what waits for a yes, what a lead answered and what the person refused (src/team-asks-kept.js): this computer's own, in no answer of `read` and in no export
//   making    true from the first write of a new team until its lead is there
// WHO IS IN IT is the group's own list (`sessions`) and nothing here. A row of one who is not on that list describes nobody, and a lead who is not on it leads nobody.
// The field is not called `team`: a hub of 2.369.462 takes a group with `team` for the hidden second group of its day and refuses or hides it. It passes over `led`.
//
// WHAT CANNOT BE READ COUNTS FOR LESS, NEVER FOR MORE. A field that is not there has its usual value; one that is there and is not of its form allows nothing.
// A WRITER CHANGES WHAT IT NAMES. The rest stays as it stands, also what a newer hub wrote beside it. Every function here answers a new record and leaves its argument alone, or
// answers that very argument where nothing changes, so a caller knows by `===` that there is nothing to write.
const { sameConversation, conversationOf } = require('./task-membership.js');
const ASKS = require('./team-asks-kept.js');
const VALUES = require('./team-values.js');   // PURE: what each layer sets, and what was picked for one (`values`)
const PAY = require('./team-pay.js');   // PURE: who may spend by use, how much and till when (`pays`)
const LAB = require('./team-labels.js');   // PURE: the labels of a team, and who stands under which (`labels`, and `lid` on a member's row)

/** ARE TEAMS OPEN TO PEOPLE (主开发 r18771): yes, since their last part is there. This is the one place that says so, and one word here closes them again: then nobody makes a team, the hub refuses it by name (src/server/team-press.js make)
 *  and does not tell the page (GET /api/tasks `teamsOpen`), which draws none of its doors to a new one. A team that stands is whole either way. No setting says it */
const OPEN = true;
const teamsOpen = () => OPEN;

const MOST = Object.freeze({ least: 1, most: 50, usual: 5 });
const ROWS_MAX = 400, NOTS_MAX = 400, TOLD_MAX = 400, LIST_MAX = 40, WORDS_MAX = 300, FOLDERS_MAX = 200, SEEN_MAX = 200;
/** how far a member may go by itself: as far as its lead, or no step without the person */
const ALONE = Object.freeze(['lead', 'ask']);
/** the highest effort a member may run at; no word = no such bound. The strictest stands last */
const EFFORTS = Object.freeze(['high', 'medium']);
/** the accounts an opening may name: only what the person's settings give it anyway, the subscriptions, or also those that bill by use */
const ACCOUNTS = Object.freeze(['default', 'subscription', 'billed']);
/** the two lists of models an agent has, one of them in force: all but `not`, or none but `only`. Each keeps its entries while the other is in force */
const MODELS_BY = Object.freeze(['not', 'only']);
/** the rights to manage, each given by itself */
const ACTS = Object.freeze(['open', 'end', 'set', 'give', 'context', 'words', 'counts', 'report', 'ask']);
/** the ones that are done to nobody: one has them or not, and `over` says nothing there. `ask`: its questions go to the person; without it they go to whoever leads (src/team-question.js) */
const TO_NOBODY = Object.freeze(['open', 'report', 'ask']);
/** in a row's `over`: whom that member opened itself */
const OWN = 'own';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const keyOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200;
const agentOk = (v) => /^[a-z][a-z0-9-]{0,39}$/.test(String(v));
/** a model by the name its program's own menu has it by: a provider's may hold «@», «+», «~» or a bracket */
const modelOk = (v) => typeof v === 'string' && /^[\w@~][\w.:/ @+~,=()[\]-]{0,119}$/.test(v);
const folderOk = (v) => typeof v === 'string' && v.startsWith('/') && v.length <= 4096;
const listOk = (v) => Array.isArray(v) && v.length <= LIST_MAX && v.every(modelOk);
const wholeMost = (v) => Number.isInteger(v) && v >= MOST.least && v <= MOST.most;
/** one of `words`; `usual` where nothing is said, `strict` where what is said is none of them */
const word = (v, words, usual, strict) => (v === undefined || v === null ? usual : words.includes(v) ? v : strict);
const line = (v, max = WORDS_MAX) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);

/** is this group a team? A `led` that cannot be read is a team that nobody leads, never an ordinary group */
const isTeam = (t) => !!t && typeof t === 'object' && t.led !== undefined && t.led !== null;

/** WHAT ONE AGENT PROGRAM MAY BE USED FOR. No row: all of it (so an agent that VibeSpace learns later is in). A list in force that cannot be read: nothing of it */
function agentRow(raw) {
  if (raw !== undefined && !isObj(raw)) return { on: false, by: 'only', not: [], only: [], effort: EFFORTS[EFFORTS.length - 1], accounts: 'subscription' };
  const r = raw || {}, by = word(r.by, MODELS_BY, 'not', 'only'), has = (l) => (listOk(r[l]) ? [...new Set(r[l])] : []);
  return { on: (r.on === undefined || r.on === true) && (r[by] === undefined || listOk(r[by])), by, not: has('not'), only: has('only'), effort: word(r.effort, EFFORTS, null, EFFORTS[EFFORTS.length - 1]), accounts: word(r.accounts, ACCOUNTS, 'default', 'subscription') };
}
/** THE LIMITS AS THEY HOLD → { most, alone, agents: { program: its row } }. Limits that cannot be read, or a table of programs that cannot: nobody more is opened (most 0) */
function limitsOf(raw) {
  const l = isObj(raw) ? raw : {}, torn = (raw !== undefined && !isObj(raw)) || (l.agents !== undefined && !isObj(l.agents));
  return { most: torn ? 0 : l.most === undefined ? MOST.usual : wholeMost(l.most) ? l.most : 0, alone: word(l.alone, ALONE, 'lead', 'ask'), agents: Object.fromEntries(Object.entries(isObj(l.agents) ? l.agents : {}).filter(([a]) => agentOk(a)).map(([a, r]) => [a, agentRow(r)])) };
}
/** the row of one program, of limits as limitsOf answers them */
const agentLimits = (limits, agent) => (Object.prototype.hasOwnProperty.call(limits.agents, agent) ? limits.agents[agent] : agentRow());

/** LIMITS AS A FORM SENDS THEM: taken as they were said or refused by the name of what is wrong, never set right in silence → { ok, limits } | { ok: false, code, why } */
function limitsPlan(raw) {
  const no = (why) => ({ ok: false, code: 'bad_args', why }), stray = (o, known) => Object.keys(o).find((k) => !known.includes(k));
  if (!isObj(raw)) return no('the limits of a team are most, alone and agents');
  const odd = stray(raw, ['most', 'alone', 'agents']); if (odd) return no(`"${odd.slice(0, 40)}" is no limit of a team`);
  if (raw.most !== undefined && !wholeMost(raw.most)) return no(`most is a whole number from ${MOST.least} to ${MOST.most}`);
  if (raw.alone !== undefined && !ALONE.includes(raw.alone)) return no(`alone is one of ${ALONE.join(', ')}`);
  if (raw.agents !== undefined && !isObj(raw.agents)) return no('agents names each agent program with its row');
  for (const [a, r] of Object.entries(raw.agents || {})) {
    if (!agentOk(a) || !isObj(r)) return no(`"${a.slice(0, 40)}" is no agent program with its row`);
    const extra = stray(r, ['on', 'by', 'not', 'only', 'effort', 'accounts']); if (extra) return no(`${a}: "${extra.slice(0, 40)}" is no limit of an agent program`);
    if (r.on !== undefined && typeof r.on !== 'boolean') return no(`${a}: on is true or false`);
    if (r.by !== undefined && !MODELS_BY.includes(r.by)) return no(`${a}: by is one of ${MODELS_BY.join(', ')}`);
    for (const l of MODELS_BY) { const odd = Array.isArray(r[l]) ? r[l].find((m) => !modelOk(m)) : undefined; if (odd !== undefined) return { ok: false, code: 'bad_model', model: String(odd).slice(0, 80), why: `${a}: ${JSON.stringify(String(odd).slice(0, 80))} is no name of a model that a team's list can hold` }; }
    for (const l of MODELS_BY) if (r[l] !== undefined && !listOk(r[l])) return no(`${a}: ${l} is a list of at most ${LIST_MAX} models`);
    if (r.effort !== undefined && r.effort !== null && !EFFORTS.includes(r.effort)) return no(`${a}: effort is one of ${EFFORTS.join(', ')}, or null for no such bound`);
    if (r.accounts !== undefined && !ACCOUNTS.includes(r.accounts)) return no(`${a}: accounts is one of ${ACCOUNTS.join(', ')}`);
  }
  return { ok: true, limits: limitsOf(raw) };
}

/** THE LIMITS AS FACTS, one a line, for the stamp of a save (src/list-stamp.js). A row that says no more than no row is none */
const limitsFacts = (limits) => [['most', String(limits.most)], ['alone', limits.alone], ...Object.entries(limits.agents).filter(([, r]) => JSON.stringify(r) !== JSON.stringify(agentRow())).flatMap(([a, r]) => [...['on', 'by', 'effort', 'accounts'].map((k) => [a, k, String(r[k])]), ...MODELS_BY.flatMap((l) => r[l].map((m) => [a, l, m]))])];

const nameOk = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
/** what one is told by itself, of its row's `told` → null: all of it | { off: true } | { only: [rows, by their keys] }. One that cannot be read tells nothing */
function toldRow(v) { if (v === undefined || v === null) return null; return isObj(v) && v.off === undefined && Array.isArray(v.only) && v.only.length <= TOLD_MAX && v.only.every((k) => nameOk(k, 5000)) ? { only: [...new Set(v.only)] } : { off: true }; }
/** A MEMBER IS ON HOLD (piece 3 of spending): from the end of its turn nothing starts there that the person did not type, until `until` (null: until somebody lifts it). `id`: this hold's own name, by which what waits for its end is found (src/server/spend-guard.js), whatever the
 *  conversation's id becomes. `how`: what ends it, 'reset' (the week of its account), 'time' or 'resume' (nothing but a word). `goal`: the goal its program was following, set aside for as long (`words` null: the program keeps it itself), given back at the end.
 *  → { id, until, how, by, why, at, goal? } | null: there is none. One that cannot be read holds nobody, for nobody could end it */
const HOLD_ENDS = Object.freeze(['reset', 'time', 'resume']), GOAL_MAX = 10000;
const goalRow = (g) => (isObj(g) && (g.words === null || (typeof g.words === 'string' && g.words.trim() && g.words.length <= GOAL_MAX)) ? { words: g.words, at: Number(g.at) || 0 } : null);
function heldRow(v) {
  if (!isObj(v) || typeof v.id !== 'string' || !/^hold-[a-z0-9]{8,40}$/.test(v.id) || !HOLD_ENDS.includes(v.how)) return null;
  const until = Number(v.until) > 0 ? Number(v.until) : null; if ((until === null) !== (v.how === 'resume')) return null;
  return { id: v.id, until, how: v.how, by: keyOk(v.by) ? v.by : null, why: line(v.why), at: Number(v.at) || 0, ...(goalRow(v.goal) ? { goal: goalRow(v.goal) } : {}) };
}
/** what one ran in before the team made it another: { model?, effort? }, '' as its program begins. It comes back where its layer lets it, and is gone as soon as it has */
const easedRow = (v) => { const o = isObj(v) ? { ...(modelOk(v.model) ? { model: v.model } : {}), ...(typeof v.effort === 'string' && /^[a-z]{0,20}$/.test(v.effort) ? { effort: v.effort } : {}) } : {}; return Object.keys(o).length ? o : null; };
/** a row of `members` as it holds, or null: it names nobody */
/** the times that one was in the team before, each with its end (`stays` of its row): { from: 0 where nobody knows when it came in, till } */
const STAYS_MAX = 20, staysOf = (r) => (Array.isArray(r && r.stays) ? r.stays : []).filter((s) => isObj(s) && Number(s.till) > (Number(s.from) || 0) && (Number(s.from) || 0) >= 0).map((s) => ({ from: Number(s.from) || 0, till: Number(s.till) })).slice(-STAYS_MAX);
const memberRow = (r) => (isObj(r) && keyOk(r.key) ? { key: r.key, for: line(r.for), by: keyOk(r.by) ? r.by : null, ...(keyOk(r.hadBy) ? { hadBy: r.hadBy } : {}), mode: typeof r.mode === 'string' && r.mode ? r.mode.slice(0, 40) : null, modeAt: Number(r.modeAt) || 0, ...(typeof r.modeStill === 'string' && r.modeStill ? { modeStill: r.modeStill.slice(0, 40) } : {}), at: Number(r.at) || 0, ...(Number(r.outAt) > 0 ? { outAt: Number(r.outAt) } : {}), ...(staysOf(r).length ? { stays: staysOf(r) } : {}), ...(keyOk(r.lid) ? { lid: r.lid } : {}), ...(toldRow(r.told) ? { told: toldRow(r.told) } : {}), ...(heldRow(r.held) ? { held: heldRow(r.held) } : {}), ...(easedRow(r.eased) ? { eased: easedRow(r.eased) } : {}), ...(keyOk(r.goneOn) ? { goneOn: r.goneOn, goneAt: Number(r.goneAt) || 0 } : {}) } : null);
/** a row of `follows` as it holds, or null: what `from` had by others of the team, and let them use, is owed to `to`, whole ('all') or what lies in the vault alone */
const followRow = (r) => (isObj(r) && keyOk(r.from) && keyOk(r.to) && !sameConversation(r.from, r.to) && ['all', 'vault'].includes(r.owed) ? { from: r.from, to: r.to, owed: r.owed, at: Number(r.at) || 0 } : null);
/** a row of `manage` as it holds, or null. `over`: the whole `team`, or a list of names, OWN among them. One that cannot be read gives nothing */
function manageRow(r) {
  if (!isObj(r) || !keyOk(r.to) || !(r.by === null || keyOk(r.by)) || !ACTS.includes(r.act)) return null;
  const over = r.over === 'team' ? r.over : r.over === OWN ? [OWN] : Array.isArray(r.over) ? [...new Set(r.over.filter(keyOk))] : null;
  return over ? { to: r.to, act: r.act, over, pass: r.pass === true, by: r.by, at: Number(r.at) || 0 } : null;
}
/** a row of `notFor` as it holds, or null: it names nobody. One whose thing cannot be read keeps EVERYTHING of the team's from that member (`all`), for nobody knows what it was */
function notRow(r) {
  if (!isObj(r) || !keyOk(r.key)) return null;
  const said = { key: r.key, by: keyOk(r.by) ? r.by : null, at: Number(r.at) || 0 };
  return r.shares === false && r.door === undefined ? { ...said, shares: false } : nameOk(r.door, 40) && nameOk(r.resource, 700) && r.shares === undefined ? { ...said, door: r.door, resource: r.resource } : { ...said, all: true };
}
/** a row of `seen` as it holds, or null: it allows nothing */
const seenRow = (r) => (isObj(r) && agentOk(r.agent) && folderOk(r.folder) && typeof r.is === 'string' && r.is ? { agent: r.agent, folder: r.folder, is: r.is, at: Number(r.at) || 0 } : null);
const rows = (v, one) => (Array.isArray(v) ? v.map(one).filter(Boolean) : []);
const onList = (sessions, key) => Array.isArray(sessions) && sessions.some((s) => sameConversation(s, key));
/** THE RECORD AS IT HOLDS. `sessions`: the group's own list. The rows of members are all of them, of those who left too (`isIn` says who is here) */
function read(raw, sessions = []) {
  const r = isObj(raw) ? raw : {};
  return { lead: keyOk(r.lead) && onList(sessions, r.lead) ? r.lead : null, ...(introRow(r.intro) ? { intro: introRow(r.intro) } : {}), limits: limitsOf(isObj(raw) ? r.limits : null), ...(Array.isArray(r.labels) && r.labels.length ? { labels: LAB.rows(r.labels) } : {}), ...(Array.isArray(r.values) && r.values.length ? { values: VALUES.rows(r.values) } : {}), ...(Array.isArray(r.pays) && r.pays.length ? { pays: PAY.rows(r.pays) } : {}), members: rows(r.members, memberRow), manage: rows(r.manage, manageRow), notFor: rows(r.notFor, notRow), follows: rows(r.follows, followRow), folders: Array.isArray(r.folders) ? r.folders.filter(folderOk) : [], seen: rows(r.seen, seenRow), ...(r.making === true ? { making: true } : {}) };
}

/** WHAT THIS TEAM KEEPS FROM ONE OF IT, by any of the names it goes by (`keys`) → [{ door, resource } | null: everything]. Asked at every judgment of a live member, so it reads these rows alone. Whoever leads is kept from nothing; a list that is no list keeps everything */
function thingsKept(raw, sessions, keys) {
  const l = isObj(raw) ? raw.notFor : undefined, is = (k) => keys.some((x) => x && sameConversation(k, x)); if (l === undefined || l === null || (Array.isArray(l) && !l.length)) return [];
  if (keyOk(raw.lead) && onList(sessions, raw.lead) && is(raw.lead)) return [];
  return Array.isArray(l) ? rows(l, notRow).filter((r) => r.shares === undefined && is(r.key)).map((r) => (r.all ? null : { door: r.door, resource: r.resource })) : [null];
}
/** …and may it let the others use what it has itself? Yes, until somebody who may says no */
const mayShare = (raw, key) => { const l = isObj(raw) ? raw.notFor : undefined; return l === undefined || l === null || (Array.isArray(l) && !rows(l, notRow).some((r) => (r.shares === false || r.all) && sameConversation(r.key, key))); };
/** WHAT ONE OF THIS TEAM IS TOLD OF ITS MATERIAL BY ITSELF, by any of the names it goes by (`keys`) → null: all of it | { off } | { only }. Asked at every turn of every member, so it reads these rows alone. Whoever leads is told all of it */
function toldOf(raw, sessions, keys) {
  const l = isObj(raw) && Array.isArray(raw.members) ? raw.members : [], is = (k) => keyOk(k) && keys.some((x) => x && sameConversation(k, x)), r = l.find((m) => isObj(m) && m.told !== undefined && is(m.key));
  return !r || (is(raw.lead) && onList(sessions, raw.lead)) ? null : toldRow(r.told);
}
/** …chosen for one: `choice` = null, { off: true } or { only: [rows] } */
function withTold(raw, key, choice, at = 0) {
  const next = toldRow(choice), list = over(raw).members, had = Array.isArray(list) ? list.find((r) => isObj(r) && keyOk(r.key) && sameConversation(r.key, key)) : null; if (!keyOk(key) || JSON.stringify(toldRow(had && had.told)) === JSON.stringify(next)) return raw;
  const led = had ? raw : withMember(raw, key, {}, at); return { ...over(led), members: led.members.map((r) => { if (!isObj(r) || !keyOk(r.key) || !sameConversation(r.key, key)) return r; const { told: _, ...rest } = r; return next ? { ...rest, told: next } : rest; }) };
}
/** THE HOLD ON ONE OF THIS TEAM, by any of the names it goes by (`keys`) → { key, …heldRow } | null. Asked before every turn that nobody typed, so it reads these rows alone. One whose hour has passed holds no more, whether or not its end has been said yet; whoever leads is held by nobody */
function heldOf(raw, sessions, keys, now = 0) {
  const l = isObj(raw) && Array.isArray(raw.members) ? raw.members : [], is = (k) => keyOk(k) && keys.some((x) => x && sameConversation(k, x)), r = l.find((m) => isObj(m) && m.held !== undefined && is(m.key)), h = r && heldRow(r.held);
  return !h || (h.until !== null && now >= h.until) || !onList(sessions, r.key) || (is(raw.lead) && onList(sessions, raw.lead)) ? null : { key: r.key, ...h };
}
/** …and by a page, over every Task Group it has: does a team hold this conversation now */
const heldIn = (groups, cid, now = 0) => (Array.isArray(groups) ? groups : []).some((g) => g && g.led && !g.archived && !!heldOf(g.led, g.sessions, [cid], now));
/** every hold that stands in the record, its hour passed or not → [{ key, …heldRow }] */
const holds = (raw) => rows(over(raw).members, memberRow).filter((r) => r.held).map((r) => ({ key: r.key, ...r.held }));
/** WHAT THE LEAD WAS TOLD OF THE ROOM THAT IS LEFT, without asking (src/server/team-room-watch.js): `room` = { to: whom it was said to, rows: { an account's key: { step, reset, at } }, open: the keys of the line that was last put there for the lead to read, woke: when a turn was last begun for it, whoever led then } → the same, whole | null. This computer's own: it is in no answer of `read`, and goes with no export */
const ROOM_STEPS = Object.freeze(['tight', 'low', 'gone', 'paid']), ROOM_MOST = 60;
function roomSaid(raw) {
  const r = isObj(raw) && isObj(raw.room) ? raw.room : null; if (!r || !keyOk(r.to)) return null;
  const ok = Object.entries(isObj(r.rows) ? r.rows : {}).filter(([k, x]) => k.length <= 200 && isObj(x) && ROOM_STEPS.includes(x.step) && Number(x.at) > 0).sort((a, b) => Number(b[1].at) - Number(a[1].at)).slice(0, ROOM_MOST);
  return { to: r.to, rows: Object.fromEntries(ok.map(([k, x]) => [k, { step: x.step, reset: Number(x.reset) > 0 ? Number(x.reset) : 0, at: Number(x.at) }])), open: (Array.isArray(r.open) ? r.open : []).filter((k) => typeof k === 'string' && k.length <= 200).slice(0, ROOM_MOST), woke: Number(r.woke) > 0 ? Number(r.woke) : 0 };
}
/** …written anew; the very same record where nothing in it is another */
function withRoomSaid(raw, said) { const next = roomSaid({ room: said }), had = roomSaid(raw); return !next || JSON.stringify(next) === JSON.stringify(had) ? raw : { ...over(raw), room: next }; }
/** …put on one (over the one that stands), or taken off (`held` null) */
function withHeld(raw, key, held, at = 0) {
  const next = held === null ? null : heldRow(held), list = over(raw).members, had = Array.isArray(list) ? list.find((r) => isObj(r) && keyOk(r.key) && sameConversation(r.key, key)) : null; if (!keyOk(key) || (held !== null && !next) || JSON.stringify(heldRow(had && had.held)) === JSON.stringify(next)) return raw;
  const led = had ? raw : withMember(raw, key, {}, at); return { ...over(led), members: led.members.map((r) => { if (!isObj(r) || !keyOk(r.key) || !sameConversation(r.key, key)) return r; const { held: _, ...rest } = r; return next ? { ...rest, held: next } : rest; }) };
}
/** …as facts, one a line, for the stamp of a save (src/list-stamp.js) */
const pathIn = (k) => String(k).replace(/^[@^][^:]*:/, ''), FROM_ROOT = /^(?:\/|~(?:\/|$)|[a-z][a-z0-9+.-]*:)/i;
/** WHICH ROWS OF A TABLE A CHOICE OF ROWS MEANS NOW, by their keys (`rows`: [{ k, path }]). A key says from which table its row comes: one that moved between the team's own and that of a group above it, or of one it names, has another
 *  key there, and is known by its path. A path that hangs on the folder of its own group (README.md) is another file there, and is not */
function keysOf(choice, rows) {
  if (!choice || choice.off) return []; const here = new Set(rows.map((r) => r.k)), out = new Set();
  for (const k of choice.only) { const path = pathIn(k), moved = here.has(k) || !FROM_ROOT.test(path) ? null : rows.find((r) => r.path === path); if (here.has(k) || moved) out.add(moved ? moved.k : k); } return [...out];
}
const toldFacts = (choice) => (!choice ? [] : choice.off ? [['off']] : [['only'], ...choice.only.map((k) => ['row', k])]);
/** a new team's record: nobody leads it yet. `limits`: as limitsPlan answered them */
const fresh = ({ limits = null, making = true } = {}) => ({ lead: null, ...(limits ? { limits } : {}), members: [], ...(making ? { making: true } : {}) });
const over = (raw) => (isObj(raw) ? raw : {});
/** a list of `manage` in which no row names those that `out` says yes to; a row that named nobody else goes. OWN and the whole team name nobody */
function manageWithout(list, out) {
  let moved = false; const next = list.flatMap((r) => { if (!isObj(r) || !Array.isArray(r.over) || !r.over.some((k) => k !== OWN && keyOk(k) && out(k))) return [r]; moved = true; const left = r.over.filter((k) => k === OWN || !keyOk(k) || !out(k)); return left.length ? [{ ...r, over: left }] : []; });
  return moved ? next : list;
}
/** who leads from now on, or nobody (null). What it was given before goes: whoever led and leads no more has what the next lead gives, not what stood there once. So does what was kept from it, and a choice of what it is told: the lead has all the team has. Nobody acts on whoever leads, so no row names it either: once it is a member again nobody has a right over it by a word of before */
function withLead(raw, key) {
  if ((over(raw).lead || null) === (key || null) && isObj(raw)) return raw;
  const mine = (f) => (r) => isObj(r) && keyOk(r[f]) && !!key && sameConversation(r[f], key), without = (list, f) => { const l = over(raw)[list]; return Array.isArray(l) && l.some(mine(f)) ? { [list]: l.filter((r) => !mine(f)(r)) } : {}; };
  const its = without('manage', 'to').manage || over(raw).manage, free = key && Array.isArray(its) ? manageWithout(its, (k) => sameConversation(k, key)) : its;
  const led = { ...over(raw), lead: key || null, ...(free !== over(raw).manage ? { manage: free } : {}), ...without('notFor', 'key') }; return key ? withTold(led, key, null) : led;
}
const withLimits = (raw, limits) => ({ ...over(raw), limits });
/** THE PERSON'S OWN WORDS FOR WHOEVER LEADS HERE, the last of what it is told as it begins to lead (src/team-introduction.js): { own, at }. None: '' */
const INTRO_MAX = 4000, introRow = (v) => (isObj(v) && typeof v.own === 'string' && v.own.trim() ? { own: v.own.trim().slice(0, INTRO_MAX), at: Number(v.at) || 0 } : null);
function withIntro(raw, own, at = 0) { const row = introRow({ own, at }), had = introRow(over(raw).intro); if (row ? had && had.own === row.own : !over(raw).intro) return raw; const { intro: _, ...rest } = over(raw); return row ? { ...rest, intro: row } : rest; }
/** the team is whole: its lead is there */
const whole = (raw) => { if (!over(raw).making) return raw; const { making: _, ...rest } = raw; return rest; };
/** a folder the person allowed; the oldest goes where there are too many, and is asked for again */
const withFolder = (raw, folder) => { const had = Array.isArray(over(raw).folders) ? raw.folders : []; return !folderOk(folder) || had.includes(folder) ? raw : { ...over(raw), folders: [...had, folder].slice(-FOLDERS_MAX) }; };
/** …and taken back: whoever is there goes on, and the next opening asks again */
const withoutFolder = (raw, folder) => (Array.isArray(over(raw).folders) && raw.folders.includes(folder) ? { ...raw, folders: raw.folders.filter((f) => f !== folder) } : raw);
/** WHAT THE PERSON ALLOWED OF A FOLDER'S OWN SETTINGS: that program, there, with what stood there then (`is`). One row a program and folder: the later one goes over the one before */
const isSeen = (agent, folder) => (r) => isObj(r) && r.agent === agent && r.folder === folder;
const sawSettings = (team, agent, folder, is) => team.seen.some((r) => isSeen(agent, folder)(r) && r.is === is);
function withSettings(raw, { agent, folder, is }, at = 0) { const row = seenRow({ agent, folder, is, at }), had = Array.isArray(over(raw).seen) ? raw.seen : []; return !row || had.some((r) => isSeen(agent, folder)(r) && r.is === is) ? raw : { ...over(raw), seen: [...had.filter((r) => !isSeen(agent, folder)(r)), row].slice(-SEEN_MAX) }; }
const withoutSettings = (raw, agent, folder) => (Array.isArray(over(raw).seen) && raw.seen.some(isSeen(agent, folder)) ? { ...raw, seen: raw.seen.filter((r) => !isSeen(agent, folder)(r)) } : raw);
/** …and what was picked for it alone as it was opened, by whoever opened it (src/team-values.js `own`): { model?, effort?, mode? } */
const withPicks = (raw, key, picks, by, at = 0) => Object.entries(picks || {}).reduce((l, [k, v]) => (keyOk(by) && v ? VALUES.withValue(l, { at: key, k, place: 'own', v, by, set: at }, sameConversation) : l), raw);
/** what is said of a member: `patch` over the row that stands, or a new one. `came`: it comes into the team now, so a new row says so; else it was there before and nobody knows since when */
function withMember(raw, key, patch = {}, at = 0, { came = false } = {}) {
  if (!keyOk(key)) return raw;
  const list = Array.isArray(over(raw).members) ? raw.members : [], i = list.findIndex((r) => isObj(r) && keyOk(r.key) && sameConversation(r.key, key)), had = i < 0 ? { key, at: came ? at : 0 } : list[i];
  const next = { ...had, ...Object.fromEntries(Object.entries(patch).filter(([k]) => ['for', 'by', 'mode', 'goneOn', ...(patch.lid ? ['lid'] : [])].includes(k)).map(([k, v]) => [k, k === 'for' ? line(v) : v || null])), ...(patch.mode ? { modeAt: at, modeStill: patch.modeStill || undefined } : {}), ...(patch.goneOn ? { goneAt: at } : {}) };
  if (i >= 0 && Object.keys(next).every((k) => next[k] === had[k])) return raw;
  return { ...over(raw), members: i < 0 ? [...list, next] : list.map((r, j) => (j === i ? next : r)) };
}

/** WHEN THE ARCHIVE TOOK IT OUT, kept as it is brought back from there: its mark goes then (src/task-groups.js _liftUnarchived), and what it did in the team would be nobody's */
function withOut(raw, key, at) { if (!keyOk(key) || !(at > 0)) return raw; const next = withMember(raw, key, {}, 0); return { ...next, members: next.members.map((r) => (isObj(r) && keyOk(r.key) && sameConversation(r.key, key) ? { ...r, outAt: at } : r)) }; }
/** IT COMES INTO THE TEAM AGAIN at `at`, having left it at `till` (0: nobody wrote down when): what it did in between is not the team's, so the time before is kept with its end (`stays`, the latest of them) and a new one begins. Without this its first
 *  coming in stood and its leaving was forgotten, and all it did by itself meanwhile was the team's */
function cameBack(raw, key, { till = 0, at = 0 } = {}) {
  if (!keyOk(key) || !(at > 0)) return raw; const next = withMember(raw, key, {}, 0), from = (r) => Number(r.at) || 0;
  return { ...over(next), members: next.members.map((r) => { if (!(isObj(r) && keyOk(r.key) && sameConversation(r.key, key))) return r; const { outAt: _, stays: __, ...rest } = r, l = [...staysOf(r), ...(till > from(r) ? [{ from: from(r), till }] : [])].slice(-STAYS_MAX); return { ...rest, at, ...(l.length ? { stays: l } : {}) }; }) };
}

/** …what it ran in before the team made it another, or none of it any more (null) */
function withEased(raw, key, eased) {
  const l = Array.isArray(over(raw).members) ? raw.members : [], i = l.findIndex((r) => isObj(r) && keyOk(r.key) && sameConversation(r.key, key)); if (i < 0) return eased && keyOk(key) ? { ...over(raw), members: [...l, { key, at: 0, eased }] } : raw; if (!eased && l[i].eased === undefined) return raw;
  return { ...raw, members: l.map((r, j) => { if (j !== i) return r; const { eased: _, ...rest } = r; return eased ? { ...rest, eased } : rest; }) };
}
/** WHAT ONE IS TOLD BY ITSELF HERE: what was chosen for it, and no more than its layer is told (src/team-values.js `told`) → as toldOf */
function toldHere(raw, sessions, keys) {
  const own = toldOf(raw, sessions, keys); if (!isObj(raw) || !Array.isArray(raw.values) || !Array.isArray(sessions)) return own; const team = read(raw, sessions), key = sessions.find((s) => keys.some((k) => k && sameConversation(s, k))); if (!key || (team.lead && sameConversation(key, team.lead))) return own;
  const tree = LAB.treeOf(team, sessions, sameConversation), at = VALUES.atLayer(tree, LAB.lidOf(tree, key), 'told'); if (!at || at.v === 'all' || (own && own.off)) return own; return at.v === 'off' ? { off: true } : { only: own ? own.only.filter((x) => at.v.includes(x)) : [...at.v] };
}
/** …under which label it stands, or under none (null) */
function withUnder(raw, key, lid, at = 0) {
  if (lid) return withMember(raw, key, { lid }, at); const l = over(raw).members, is = (r) => isObj(r) && keyOk(r.key) && r.lid !== undefined && sameConversation(r.key, key); if (!Array.isArray(l) || !l.some(is)) return raw;
  return { ...raw, members: l.map((r) => { if (!is(r)) return r; const { lid: _, ...rest } = r; return rest; }) };
}

/** «NOT FOR THIS ONE», and «it shares nothing»: `what` = { door, resource } or { shares: false }. One row a member and thing; said again from the lead's place (`by` null) over a member's word, it is the lead's. At most so many: past that nothing is written (the caller says so), and none goes for a new one */
const sameNot = (r, key, what) => isObj(r) && keyOk(r.key) && sameConversation(r.key, key) && (what.shares === false ? r.shares === false : r.door === what.door && r.resource === what.resource);
const notsFull = (raw) => Array.isArray(over(raw).notFor) && raw.notFor.length >= NOTS_MAX;
function withNot(raw, key, what, { by = null, at = 0 } = {}) {
  const row = keyOk(key) ? notRow({ key, by, at, ...what }) : null, list = Array.isArray(over(raw).notFor) ? raw.notFor : []; if (!row || row.all) return raw;
  const i = list.findIndex((r) => sameNot(r, key, what)); if (i < 0) return notsFull(raw) ? raw : { ...over(raw), notFor: [...list, row] };
  return row.by === null && list[i].by ? { ...raw, notFor: list.map((r, j) => (j === i ? { ...r, by: null, at } : r)) } : raw;
}
const withoutNot = (raw, key, what) => (Array.isArray(over(raw).notFor) && raw.notFor.some((r) => sameNot(r, key, what)) ? { ...raw, notFor: raw.notFor.filter((r) => !sameNot(r, key, what)) } : raw);

/** A RIGHT TO MANAGE IS GIVEN: `row` = { to, act, over, pass, by }, as src/team-rights.js mayPass let it through. One row a member, right and giver: said again it adds to what stands there, for giving takes nothing away. Where there
 *  is no room for it (manageRoom), and where «may be passed on» would come to hold over somebody it was not said of (passClash), nothing is written, and the caller says so */
const MANAGE_MAX = 800;
const sameRight = (r, { to, act, by }) => isObj(r) && keyOk(r.to) && sameConversation(r.to, to) && r.act === act && (by === null ? r.by === null : keyOk(r.by) && sameConversation(r.by, by));
/** is there room for these rows: the ones that stand already take none */
const manageRoom = (raw, rows) => { const list = Array.isArray(over(raw).manage) ? raw.manage : [], more = rows.filter((row) => !list.some((r) => sameRight(r, row))).length; return !more || list.length + more <= MANAGE_MAX; };
const names = (list) => list.filter((k, i) => list.findIndex((x) => x === k || (x !== OWN && k !== OWN && sameConversation(x, k))) === i);
const within = (a, b) => b === 'team' || (a !== 'team' && a.every((k) => b.some((x) => x === k || (x !== OWN && k !== OWN && sameConversation(x, k)))));
/** the row that stands and says otherwise whether it goes on, over somebody the other one does not name; null: they go together */
function passClash(raw, row) { const r = (Array.isArray(over(raw).manage) ? raw.manage : []).find((x) => sameRight(x, row)), had = r ? manageRow(r) : null; return !had || had.pass === !!row.pass || (row.pass ? within(had.over, row.over) : within(row.over, had.over)) ? null : had; }
function withManage(raw, row, at = 0) {
  if (passClash(raw, row)) return raw;
  const next = manageRow({ ...row, at }), list = Array.isArray(over(raw).manage) ? raw.manage : [], i = next ? list.findIndex((r) => sameRight(r, next)) : -1; if (!next) return raw;
  const had = i < 0 ? null : manageRow(list[i]); if (!had) return i < 0 && !manageRoom(raw, [next]) ? raw : { ...over(raw), manage: i < 0 ? [...list, next] : list.map((r, j) => (j === i ? next : r)) };
  const wide = had.over === 'team' || next.over === 'team' ? 'team' : names([...had.over, ...next.over]), pass = had.pass || next.pass; if (pass === had.pass && (wide === had.over || (wide !== 'team' && wide.length === had.over.length))) return raw;
  return { ...raw, manage: list.map((r, j) => (j === i ? { ...r, over: wide, pass, at } : r)) };
}
/** …AND TAKEN BACK from `to`: the rows of that right that `mine(by)` says yes to. `from`: over these alone, by name, where a row names them; `pass`: it keeps the right and passes it on no more */
function withoutManage(raw, { to, act, mine = () => true, from = null, pass = false }, at = 0) {
  const list = Array.isArray(over(raw).manage) ? raw.manage : [], out = (k) => from.some((x) => x === k || (x !== OWN && k !== OWN && sameConversation(x, k))); let moved = false;
  const next = list.flatMap((r) => {
    if (!isObj(r) || !keyOk(r.to) || !sameConversation(r.to, to) || r.act !== act || !(r.by === null || keyOk(r.by)) || !mine(r.by)) return [r];
    if (pass) { if (r.pass !== true) return [r]; moved = true; return [{ ...r, pass: false, at }]; } if (!from) { moved = true; return []; }
    if (!Array.isArray(r.over) || !r.over.some(out)) return [r]; moved = true; const left = r.over.filter((k) => !out(k)); return left.length ? [{ ...r, over: left, at }] : [];
  });
  return moved ? { ...raw, manage: next } : raw;
}
/** WHAT ONE HAS FROM THE LEAD'S PLACE, SAVED WHOLE from the person's form: those rows of `to` go and `rows` ({ act, over, pass }) stand; what a member gave it stays */
function withRights(raw, to, rows, at = 0) {
  const list = Array.isArray(over(raw).manage) ? raw.manage : [], placed = (r) => isObj(r) && r.by === null && keyOk(r.to) && sameConversation(r.to, to);
  return { ...over(raw), manage: [...list.filter((r) => !placed(r)), ...rows.map((r) => manageRow({ to, by: null, at, ...r })).filter(Boolean)] };
}
/** …as facts, one a line, for the stamp of that save (src/list-stamp.js) */
const rightsFacts = (rows) => rows.flatMap((r) => [[r.act, r.pass ? 'pass' : 'has'], ...(r.over === 'team' ? [[r.act, 'over', 'team']] : r.over.map((k) => [r.act, 'over', k]))]);

/** WHERE A ROW NAMES A CONVERSATION. Whoever adds a list of rows adds it here: an id that changes would else leave its old name standing in it */
const NAMED = Object.freeze({ members: ['key', 'by', 'hadBy', 'goneOn'], manage: ['to', 'by', 'over'], notFor: ['key', 'by'], follows: ['from', 'to'], labels: ['lead', 'by'], values: ['at', 'by'], pays: ['to', 'held', 'cut'] });
/** A CONVERSATION'S ID CHANGED: every place of the record that names it. Two rows of one member become one: the later one, with what the other alone says */
function renamed(raw, from, to) {
  if (!isObj(raw) || !from || !to || from === to) return raw;
  const is = (v) => (Array.isArray(v) ? v.some((x) => x === from) : v === from), now = (v) => (Array.isArray(v) ? [...new Set(v.map((x) => (x === from ? to : x)))] : v === from ? to : v);
  let next = raw.lead === from ? { ...raw, lead: to } : raw; if (isObj(next.room) && next.room.to === from) next = { ...next, room: { ...next.room, to } }; next = ASKS.renamed(next, from, to);
  if (Array.isArray(raw.pays)) { const was = JSON.stringify(raw.pays), pays = raw.pays.map((r) => PAY.renamedIn(r, from, to)); if (JSON.stringify(pays) !== was) { next = { ...next, pays }; raw = { ...raw, pays }; } }
  for (const [field, names] of Object.entries(NAMED)) {
    const list = raw[field]; if (!Array.isArray(list) || !list.some((r) => isObj(r) && names.some((n) => is(r[n])))) continue;
    let out = list.map((r) => (isObj(r) ? { ...r, ...Object.fromEntries(names.filter((n) => r[n] !== undefined).map((n) => [n, now(r[n])])) } : r));
    if (field === 'members') out = out.map((r) => (isObj(r) && isObj(r.held) && r.held.by === from ? { ...r, held: { ...r.held, by: to } } : r));   // (whoever put it on hold)
    if (field === 'members') { const mine = out.filter((r) => isObj(r) && r.key === to).sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0)); if (mine.length > 1) { const l = mine.flatMap(staysOf).sort((a, b) => a.till - b.till).slice(-STAYS_MAX), one = Object.assign({}, ...mine.map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null && v !== ''))), l.length ? { stays: l } : {}), first = out.findIndex((r) => mine.includes(r)); out = out.filter((r, i) => i === first || !mine.includes(r)).map((r) => (mine.includes(r) ? one : r)); } }
    if (field === 'notFor') { const one = []; for (const r of out) { const at = isObj(r) && r.key === to ? one.findIndex((x) => sameNot(x, to, r)) : -1; if (at < 0) one.push(r); else if (!r.by) one[at] = r; } out = one; }   // (one thing is said of it once, and the lead's word stays)
    if (field === 'values') out = VALUES.once(out);   // (one value of one conversation is picked once, the later word)
    if (field === 'follows') out = out.filter((r) => !isObj(r) || r.from !== r.to);
    next = { ...next, [field]: out };
  }
  return next;
}
/** A THING GOES BY ANOTHER NAME (a window that was started again has a new number: src/server/window-targets-engine.js): what is kept from a member is kept from it under the new one */
function thingRenamed(raw, door, from, to) {
  const l = over(raw).notFor, is = (r) => isObj(r) && r.door === door && r.resource === from; if (!Array.isArray(l) || !l.some(is)) return raw;
  const next = []; for (const r of l) { const n = is(r) ? { ...r, resource: to } : r, at = keyOk(n && n.key) && n.door === door && n.resource === to ? next.findIndex((x) => sameNot(x, n.key, n)) : -1; if (at < 0) next.push(n); else if (!n.by) next[at] = n; }
  return { ...raw, notFor: next };
}
/** WHOSE SHARES GO WITH THOSE WHO LEAVE (`keys`), at one door: their own, but for what is still owed to one that stays (it was cleared, and its window's next one has its place); and what is owed to one of them by the name it had before */
function sharesLeft(raw, keys, door) {
  const due = rows(over(raw).follows, followRow).filter((d) => d.owed === 'all' || door === 'vault-use'), gone = (k) => keys.some((x) => sameConversation(x, k));
  return [...new Set([...keys.filter((k) => !due.some((d) => sameConversation(d.from, k) && !gone(d.to))), ...due.filter((d) => gone(d.to)).map((d) => d.from)])];
}
/** …and one such debt is paid (`owed` null), or all of it but that */
function followed(raw, from, to, owed = null) {
  const l = over(raw).follows, is = (r) => { const d = followRow(r); return !!d && sameConversation(d.from, from) && sameConversation(d.to, to) && d.owed !== owed; }; if (!Array.isArray(l) || !l.some(is)) return raw;
  const next = l.flatMap((r) => (!is(r) ? [r] : owed ? [{ ...r, owed }] : [])), { follows: _, ...rest } = raw; return next.length ? { ...raw, follows: next } : rest;
}
/** A CHAT WAS CLEARED (主开发 r18288): its window goes on as the conversation `to`, and the place in the team goes along: who leads, the row, the rights and what hangs on them. Whoever clears a chat wants a
 *  fresh head and not a team without a lead. The old conversation stays on the list as an ordinary member; `goneOn` says where its place went, so it takes none of the places there are while it does not run.
 *  What the grants say of it follows by a row of its own (`follows`): opened again and cleared once more, the old one has two of them, each with whom it is owed to. What was owed to it goes on to the new one */
function movedOn(raw, from, to, at = 0) {
  if (!isObj(raw) || !keyOk(from) || !keyOk(to) || from === to) return raw;
  const had = rows(raw.members, memberRow).find((r) => sameConversation(r.key, from)), here = raw.lead && sameConversation(raw.lead, from) ? raw.lead : had ? had.key : from;
  const kept = Array.isArray(raw.notFor) ? raw.notFor.filter((r) => isObj(r) && keyOk(r.key) && sameConversation(r.key, here)) : [], { follows, ...rest } = raw, along = renamed(rest, here, to);   // (what it does not get, and what it is told, is said of both: the old one, brought back, has no more than before)
  const next = withTold(withMember(kept.length ? { ...along, notFor: [...along.notFor, ...kept] } : along, from, { for: had ? had.for : '', goneOn: to }, at), from, had && had.told, at), due = rows(follows, followRow).map((d) => (sameConversation(d.to, here) ? { ...d, to } : d)).filter((d) => !sameConversation(d.from, d.to));
  return { ...ASKS.movedOn(next.members.some((r) => isObj(r) && r.key === to && r.goneOn) ? withMember(next, to, { goneOn: null }) : next, raw, here), follows: [...due, { from: here, to, owed: 'all', at }] };   // (one that had given its place away before has one again)
}
/** …what its members wait for a yes to, for a page (src/team-asks-kept.js forPage) → {} | { asks } */
const asksShown = (raw) => { const a = ASKS.forPage(raw); return a ? { asks: a } : {}; };
/** A CONVERSATION IS PUT AWAY WHILE ITS PROGRAM STILL RUNS: it stays on the list until that ends, and manages nobody from now on; what it had given goes with it */
const managesNoMore = (raw, key) => { const list = over(raw).manage, its = (r) => isObj(r) && [r.to, r.by].some((k) => keyOk(k) && sameConversation(k, key)); return Array.isArray(list) && list.some(its) ? { ...raw, manage: list.filter((r) => !its(r)) } : raw; };
/** WHO TAKES A PLACE: `sessions` = the group's list; `runs(key)` = does it run now. The lead takes none; one whose place went on with its window takes one only while it runs → [key] */
const takesPlace = (raw, sessions, runs = () => false) => { const r = read(raw, sessions), gone = new Set(r.members.filter((m) => m.goneOn).map((m) => conversationOf(m.key))); return (Array.isArray(sessions) ? sessions : []).filter((k) => !(r.lead && sameConversation(k, r.lead)) && (!gone.has(conversationOf(k)) || runs(k))); };
/** WHAT HOLDS AT EVERY WRITE OF THE GROUPS, whichever road it takes: whoever left the list leads no more and manages nobody, what it had given to manage is gone, and no row names it, so that coming back gives nothing back, to it or over it; and the rows have an end: past it
 *  those who left go first, the oldest of them, and never one that is here */
function kept(raw, sessions) {
  if (!isObj(raw)) return raw;
  let next = raw; if (raw.lead !== undefined && raw.lead !== null && !(keyOk(raw.lead) && onList(sessions, raw.lead))) next = { ...next, lead: null };
  const stays = (r) => !isObj(r) || !keyOk(r.to) || (onList(sessions, r.to) && (!keyOk(r.by) || LAB.isPlace(r.by) || onList(sessions, r.by)));   // (what was given from the lead's place at a label stands while that label does: LAB.kept)
  if (Array.isArray(raw.manage) && !raw.manage.every(stays)) next = { ...next, manage: raw.manage.filter(stays) };
  // …and what one that left keeps from another is the lead's word from then on: nobody is told to ask somebody who is not here
  const theirs = (r) => isObj(r) && keyOk(r.by) && !onList(sessions, r.by); if (Array.isArray(raw.notFor) && raw.notFor.some(theirs)) next = { ...next, notFor: raw.notFor.map((r) => (theirs(r) ? { ...r, by: null } : r)) };
  if (Array.isArray(next.manage) && next.manage.some((r) => isObj(r) && Array.isArray(r.over) && r.over.length)) { const here = new Set((Array.isArray(sessions) ? sessions : []).map((k) => conversationOf(k) || k)), named = manageWithout(next.manage, (k) => !here.has(conversationOf(k) || k)); if (named !== next.manage) next = { ...next, manage: named }; }
  // …nor is it one that somebody «opened itself»: whoever brings it back does that. While it is away its row says who had opened it (`hadBy`): that one may still read what it spent (src/team-people.js), and it gives nobody anything
  const own = (r) => isObj(r) && keyOk(r.key) && keyOk(r.by) && !onList(sessions, r.key), back = (r) => isObj(r) && r.hadBy !== undefined && keyOk(r.key) && onList(sessions, r.key), home = ({ hadBy: _, ...r }) => r;
  if (Array.isArray(raw.members) && raw.members.some((r) => own(r) || back(r))) next = { ...next, members: raw.members.map((r) => (own(r) ? { ...r, by: null, hadBy: r.by } : back(r) ? home(r) : r)) };
  // …whoever left is on hold no more, nor is whoever leads (nobody could end it there), and coming back, or leading no more, brings no old hold along; one that somebody put on who has left since stays, and is nobody's
  const free = (r) => isObj(r) && r.held !== undefined && (!keyOk(r.key) || !onList(sessions, r.key) || (keyOk(next.lead) && sameConversation(r.key, next.lead))), alone = (r) => isObj(r) && isObj(r.held) && keyOk(r.held.by) && !onList(sessions, r.held.by);
  if (Array.isArray(next.members) && next.members.some((r) => free(r) || alone(r))) next = { ...next, members: next.members.map((r) => { if (free(r)) { const { held: _, ...rest } = r; return rest; } return alone(r) ? { ...r, held: { ...r.held, by: null } } : r; }) };
  const list = Array.isArray(next.members) ? next.members : [], many = list.length - ROWS_MAX;
  if (many > 0) { const gone = new Set(list.filter((r) => !isObj(r) || !keyOk(r.key) || !onList(sessions, r.key)).sort((a, b) => (Number(a && a.at) || 0) - (Number(b && b.at) || 0)).slice(0, many)); if (gone.size) next = { ...next, members: list.filter((r) => !gone.has(r)) }; }
  if (notsFull(next)) { const here = next.notFor.filter((r) => isObj(r) && keyOk(r.key) && onList(sessions, r.key)); if (here.length < next.notFor.length) next = { ...next, notFor: here }; }   // (what was said of those who left, once the list is full)
  const here = Array.isArray(sessions) ? sessions : []; return ASKS.kept(PAY.kept(VALUES.kept(LAB.kept(next, here, sameConversation), here, sameConversation), here, sameConversation), (k) => onList(sessions, k));
}
/** A RECORD OF ANOTHER INSTANCE (a backup a person brings in): the names and the limits come along. The folders do not, nor what stood in them: a path may be another thing here, so it is asked for. NOR DOES REAL MONEY (`pays`, and «also the accounts billed by use» of an older record): nobody pressed for it here; the team that stands here (`stood`) keeps what the person gave it, whom that holds, and what was spent of it */
const fromOutside = (raw, stood = null) => { const { folders: _, seen: ___, making: __, follows: ____, pays: ______, ...r } = PAY.noOld(read(raw, [over(raw).lead].filter(keyOk))), pays = Array.isArray(over(stood).pays) ? stood.pays : []; return { ...r, ...(pays.length ? { pays } : {}), members: r.members.map(({ held: _____, ...m }) => m) }; };   // (nor is anybody on hold here for what another instance had left)

/**
 * THE TEAMS OF 2.369.462, WHOSE HALF HAD NO PAGE (src/server/migrations.js 2026-12-team-record): a hidden second group M (`team: { of, key }`) held the one who leads, and a key in the
 * vault gave the right. → { led: { group id: its record }, gone: [the ids of the hidden groups], above: { group id: [the teams it stood under] } }, nothing written: a team is nobody's parent.
 *   `keys`    data/automation-keys.json as it stands: { keys, opened }, null where there is none     `known`: the agent programs of this VibeSpace
 * Whoever led leads on only where the team's key still stood: one that the person took back gives nothing now either. A team that was never made whole becomes an ordinary group.
 * What the key allowed is what the limits allow, or less.
 */
function fromOld(tasks, keys, { known = [] } = {}) {
  const out = { led: {}, gone: [], above: {} }, all = isObj(keys) && Array.isArray(keys.keys) ? keys.keys.filter(isObj) : [], opened = isObj(keys) && Array.isArray(keys.opened) ? keys.opened.filter(isObj) : [];
  for (const [id, m] of Object.entries(tasks)) {
    if (!isObj(m) || !m.team) continue;
    out.gone.push(id);
    const T = isObj(m.team) && keyOk(m.team.of) && Object.prototype.hasOwnProperty.call(tasks, m.team.of) ? tasks[m.team.of] : null; if (!isObj(T) || T.team || isTeam(T) || m.team.making) continue;
    const here = Array.isArray(T.sessions) ? T.sessions : [], named = (bare) => (bare ? here.find((k) => conversationOf(k) === bare) || null : null), mine = new Set(all.filter((k) => k.team === T.id).map((k) => k.id));
    const key = all.find((k) => k.id === m.team.key && k.team === T.id && !k.revokedAt), led = key && Array.isArray(m.sessions) && m.sessions.length === 1 && onList(here, m.sessions[0]) ? m.sessions[0] : null, L = key && isObj(key.limits) ? key.limits : {};
    let rec = withLead(fresh({ making: false }), led);
    for (const o of opened) { const k = mine.has(o.keyId) ? named(o.conversationId) : null; if (k && k !== led) rec = withMember(rec, k, { by: named(o.asker) }, Number(o.at) || 0, { came: true }); }
    if (key) {
      const only = Array.isArray(L.models) ? L.models.filter((x) => x !== 'default' && modelOk(x)).slice(0, LIST_MAX) : null, accounts = L.accounts === 'any' ? 'billed' : Array.isArray(L.accounts) && L.accounts.every((a) => a === 'subscription') ? 'subscription' : 'default';
      const agents = Object.fromEntries([...new Set([...known, ...(Array.isArray(L.agents) ? L.agents : [])])].filter(agentOk).map((a) => [a, { on: !Array.isArray(L.agents) || L.agents.includes(a), ...(only ? { by: 'only', only } : {}), accounts }]));
      rec = withLimits(rec, limitsOf({ ...(wholeMost(L.running) ? { most: L.running } : {}), agents }));
      for (const f of Array.isArray(L.cwdRoots) ? L.cwdRoots : []) rec = withFolder(rec, f);
    }
    out.led[T.id] = rec;
  }
  for (const [id, t] of Object.entries(tasks)) { const up = isObj(t) && Array.isArray(t.parents) && !out.gone.includes(id) ? t.parents.filter((p) => typeof p === 'string' && Object.hasOwn(out.led, p)) : []; if (up.length) out.above[id] = up; }
  return out;
}

/** does any group stand here that is such a hidden one */
const hasOld = (tasks) => Object.values(tasks).some((t) => isObj(t) && !!t.team);
/** the groups with what fromOld answered laid into them */
const laid = (tasks, { led, gone, above = {} }, at) => Object.fromEntries(Object.entries(tasks).filter(([id]) => !gone.includes(id)).map(([id, t]) => [id, led[id] || above[id] ? { ...t, ...(led[id] ? { led: led[id] } : {}), ...(above[id] ? { parents: t.parents.filter((p) => !above[id].includes(p)) } : {}), updatedAt: at } : t]));

/** what is refused of a team by name. `{team}` = its title, as it may be told */
const REFUSALS = Object.freeze({
  no_team: '«{team}» is no team',
  team_member: 'that conversation is of the team «{team}»: whoever may in that team acts on it, with vibespace-team, and the person. No key does',
  team_open: '{team} is a team: whoever may in it opens its members, with vibespace-team, and the person puts a conversation in. No key does',
  led_by_person_only: '«{team}» is a team: who is in it, how it is set and what it is told is no other agent\'s to change. The person does it on the team\'s page, and its lead with vibespace-team',
  in_other_team: 'that conversation is of the team «{team}», and a conversation is of one team alone: take it out of there first',
  members_elsewhere: '«{team}» stays where it is: some of its conversations are of another team by now, and a conversation is of one team alone. Take them out of here, or out of there, first',
  team_no_parent: '«{team}» is a team: nothing is put under it. Put the team into a Task Group instead',
});

module.exports = { asksShown, withIntro, INTRO_MAX, withEased, toldHere, roomSaid, withRoomSaid, MOST, ALONE, EFFORTS, ACCOUNTS, MODELS_BY, ACTS, TO_NOBODY, OWN, ROWS_MAX, WORDS_MAX, NAMED, REFUSALS, teamsOpen, NOTS_MAX, MANAGE_MAX, isTeam, read, toldRow, toldOf, withTold, keysOf, toldFacts, thingsKept, mayShare, notsFull, withNot, withoutNot, manageRoom, passClash, withManage, withoutManage, withUnder, withRights, rightsFacts, manageRow, agentRow, agentLimits, limitsOf, limitsPlan, limitsFacts, fresh, withLead, withLimits, whole, withFolder, withoutFolder, sawSettings, withSettings, withoutSettings, withMember, withPicks, withOut, cameBack, HOLD_ENDS, GOAL_MAX, heldRow, heldOf, heldIn, holds, withHeld, renamed, thingRenamed, sharesLeft, followed, movedOn, managesNoMore, takesPlace, kept, fromOutside, fromOld, hasOld, laid };
