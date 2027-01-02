'use strict';
/**
 * WHAT THE PERSON DOES WITH A TEAM (row B-5418; 主开发 r18278 / r18288, lane bl-design). ORCH: makes one, sets its limits, says who leads. src/routes/teams.js are its doors, for the person alone.
 *
 * A TEAM IS MADE WHOLE OR NOT AT ALL.
 *   A conversation that runs shall lead: the group, its limits and its lead are written in one turn of the hub.
 *   A NEW one shall lead: the group is written with the mark `making`, the page starts the lead by the same frame as any conversation, with the group and `leads`, and the moment its window stands it leads
 *   and the mark goes. The same start puts a new conversation at the head of a team that is made: with it goes who led as the page showed it, and the window that stands takes that one's place.
 *   A start that is refused before that leaves the mark, and the page takes the group away again. A page that died in between cannot: a group with the mark and without a lead goes at the
 *   next start of VibeSpace, or an hour later when another team is made.
 * WHO CAN LEAD: a CHAT that runs on this machine, whose program VibeSpace tells something and that takes a message while it runs. Else nothing it is told would reach it, and nobody would see why; and in a terminal a mode is
 * changed by a key that the hub never hears of, so what its members may do would be held against a mode of before.
 * WHAT A MEMBER MAY USE, and by whom: src/server/team-gives.js for the person's own page. A share is cut, a thing is kept from one member and is let to it again, a member shares nothing; and the page of a thing asks who has it by a place in a team.
 * THE CHART OF A TEAM, who deals with whom and who manages whom: src/server/team-chart.js.
 * WHAT A MEMBER MAY DO TO THE OTHERS: src/server/team-manage.js for the person's page. What it has from the lead's place is saved whole over what the page read, and what a member gave it is taken back one by one.
 * THE LIMITS ARE SAVED WHOLE, so over the ones the page read (src/list-stamp.js); and who leads is changed over the one the page showed.
 * Everything else of a team has its door already: its name, where it belongs and what it is about are the group's (PATCH /api/tasks/:id), and so is its end (DELETE).
 */
const TR = require('../team-record.js');
const KEPT = require('../team-asks-kept.js');
const STAMP = require('../list-stamp.js');
const GIVES = require('./team-gives.js');
const MANAGE = require('./team-manage.js');
const TELLS = require('./team-tells.js');
const CHART = require('./team-chart.js');
const RIGHTS = require('../team-rights.js');
const AT_ONCE = require('./team-at-once.js'), DAY = require('./team-day.js'), PAID = require('./team-pay.js');
const { sameConversation } = require('../task-membership.js');

const i18nKey = (s) => s;   // extraction marker (scripts/i18n-extract.mjs): the page words a refused start through t()
const GONE = i18nKey('The team that this conversation was to lead is not there any more, so nothing was started. Press again.');
const CANNOT = i18nKey('This conversation cannot lead a team, so nothing was started: a lead is a new chat on this machine, with an agent that takes messages while it runs.');
const TAKEN = i18nKey('Another conversation leads this team by now, so nothing was started. Look at the team’s page, then press again.');
const AWAY = i18nKey('This team is archived, so nothing was started. Bring it back first, then press again.');
const NOT_READY = i18nKey('VibeSpace is still starting, so the team could not be made. Try again in a moment.');

const TOO = i18nKey('Also removed for {names}, who had access through it.'), UNSURE = i18nKey('It can’t be determined right now whether others had access through it.'), STAYS = i18nKey('The access of {names} couldn’t be removed from the list. You can revoke it on the page of that resource.');
const CHANGED = i18nKey('Who may use {things} was changed.'), A_THING = i18nKey('{kind}: {name}'), THINGS_MOST = 3;
/** who else has a thing no more, as a line that each page says in its own language (src/lib/team-words.js lostWords says the same of a press on a page). `things`: [{ kind, name }] whose list it was, for a page that did not press: said first */
const takenToo = (names, unsure = false, stays = [], things = []) => {
  const quoted = (key, l) => ({ text: key.replace('{names}', () => l.map((n) => `“${n}”`).join(', ')), i18n: { key, params: { names: { list: l.map((n) => ({ quote: `“${n}”` })) } } } });
  const some = things.slice(0, THINGS_MOST), more = things.length - some.length, whose = { text: CHANGED.replace('{things}', () => `${some.map((x) => (x.name ? `${x.kind}: ${x.name}` : x.kind)).join(', ')}${more > 0 ? ` and ${more} more` : ''}`), i18n: { key: CHANGED, params: { things: { list: some.map((x) => (x.name ? { key: A_THING, params: { kind: { key: x.kind }, name: { quote: x.name } } } : { key: x.kind })), ...(more > 0 ? { more } : {}) } } } };
  const [first, ...then] = [...(some.length ? [whose] : []), ...(names.length ? [quoted(TOO, names)] : []), ...(unsure || !(names.length || stays.length) ? [{ text: UNSURE, i18n: { key: UNSURE } }] : []), ...(stays.length ? [quoted(STAYS, stays)] : [])];
  return { text: [first, ...then].map((x) => x.text).join(' '), i18n: { ...first.i18n, ...(then.length ? { then: then.map((x) => x.i18n) } : {}) } };
};

/** a team that is being made for longer than this has no page behind it any more */
const MAKING_MS = 3600 * 1000;
/** why a conversation cannot lead: the code for the page, and the sentence for whoever reads the answer */
const CANNOT_LEAD = Object.freeze({
  not_running: 'it does not run now: start it first',
  elsewhere: 'it runs on another machine, and a team works on this one',
  copy_waits: 'this copy of a conversation has no id of its own yet: send it one message first',
  in_terminal: 'it runs in a terminal, and only a chat leads: resume it as a chat first',
  not_told: 'its program is told nothing by VibeSpace',
  no_messages: 'its agent takes no message while it runs',
});

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** can a chat of it be told something while it runs? `caps`: src/backend-caps.js */
const hears = (caps) => ['cli-inbox', 'rpc-queue'].includes(caps.peerDelivery);

/** WHAT THIS HUB ANSWERS OF A TEAM beside its members and limits, a word a part: the page draws a part where its word is here, for a team that has nothing of it yet looks the same as a hub that does not know it */
const KNOWS = Object.freeze(['tasks', 'labels', 'values', 'many', 'money', 'intro', 'open', 'takein', 'ended', 'boxes', 'spent', 'pay', 'accounts', 'book']);

/**
 * @param {object} o
 * @param {() => object|null} o.tasks      the Task Group store (src/task-groups.js)
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object) => string|null} o.keyOf   a live conversation's key, null while it has no id
 * @param {(s: object) => boolean} o.copyWaits   a copy that shows its source's id still
 * @param {(agent: string) => { caps: object, told: boolean }} o.program   what an agent program takes, and does VibeSpace tell it anything
 * @param {() => string[]} o.programs   the agent programs a chat can be started with here
 * @param {(key: string) => string|null} o.nameOf    what the person calls a conversation, else null
 * @param {(key: string) => Promise<object|null>} o.rowOf   its row on the hub's list of conversations: the title its program gave it, its first words
 * @param {(team: string) => Promise<object[]>} o.wider     who runs in it and does more unasked than its lead may now, or may do more: `unknown` (src/server/team-acts.js)
 * @param {(team: string) => string[]} o.picked     …and in a mode that the person picked for it by hand · `yourModes(team)`: { key: that mode }, of those that do not run too
 * @param {(agent: string) => Promise<string|null>} o.accountOf   what kind the account is that the settings give a new conversation of that program: 'subscription' | 'billed' | 'beside' | null, not known | 'unread' | 'none' (src/server/team-acts.js accountType)
 * @param {(team: string) => Promise<string[]>} o.beside    who runs in it and asks before each step, for its lead's own check is not its program's
 * @param {(team: string) => void} o.tighten        …and is put under it
 * @param {() => boolean} o.open   may a person make a team here (src/team-record.js teamsOpen)
 * @param {(key: string, team: string) => void} o.bindWindow   a window with no id yet, by its name, is put into a group by the person (src/server/conversation-ops.js bindConversation): its start owes that add no more
 * @param {(key: string) => string|null} o.lastWindow   the window in which a conversation's last chat here has ended (src/server/conversation-ops.js lastChatOf)
 * @param {(said: { text: string, i18n: object }) => void} o.notice   a line for the open pages: who has a thing no more, because the person took somebody else off its list
 * @param {object} o.shares   what src/server/team-gives.js asks beside this: { grants, teams, answers, groupName, doors }
 */
function create({ shares = {}, tasks, sessions, keyOf, copyWaits = () => false, program, programs = () => [], nameOf = () => null, rowOf = async () => null, wider = async () => [], picked = () => [], yourModes = () => ({}), accountOf = () => null, beside = async () => [], tighten = () => { }, talk = () => null, evenings = () => [], stood = async () => ({ ok: false }), zone = () => 'UTC', bindWindow = () => { }, lastWindow = () => null, open = TR.teamsOpen, notice = () => { }, now = Date.now, log = () => { } } = {}) {
  const began = now();   // (this start of VibeSpace: what a page makes from here on has that page behind it)
  /** the store, or why nothing can be done to it now */
  const store = (act) => { const tk = tasks(); return !tk ? no('not_ready', 'the server is still starting: try again in a moment') : tk.isHeldUnread() ? no('TASK_GROUPS_UNREAD', tk.unreadRefusal(act)) : { ok: true, tk }; };
  /** …with the team `id` in it */
  const teamIn = (act, id) => { const h = store(act); if (!h.ok) return h; const team = h.tk.ledOf(id); return team ? { ok: true, tk: h.tk, team, raw: h.tk.get(id) } : no('no_team', 'that Task Group is no team, or it is not there any more'); };
  /** what the store refuses by a code is this act's answer; a fault of the program is none */
  const asked = (fn) => { try { return { ok: true, v: fn() }; } catch (e) { if (e && typeof e.code === 'string') return no(e.code, e.message, { ...(e.team ? { team: e.team } : {}), ...(e.teamId ? { teamId: e.teamId } : {}), ...(e.code === 'too_long' ? { field: e.field, max: e.max, chars: e.chars } : {}) }); throw e; } };
  const landed = async (tk) => ((await tk.persisted(null, { press: true })) ? {} : { notOnDisk: true });   // (every act here is a person's, on a page)

  // ── WHO CAN LEAD ──
  /** a conversation that runs here, by its key, by another spelling of it or by its window's name → { id, s, key } | null */
  const liveOf = (key) => { const k = String(key || ''); for (const [id, s] of sessions()) { const own = copyWaits(s) ? null : keyOf(s), name = own || `webui:${id}`; if (k === `webui:${id}` || (own && sameConversation(own, k))) return { id, s, key: name }; } return null; };
  const whyNot = (s) => { if (!s) return 'not_running'; if (s.host) return 'elsewhere'; if (copyWaits(s)) return 'copy_waits'; return whyNotAgent(s.backend || 'claude', s.mode); };
  const whyNotAgent = (agent, mode) => { const p = program(agent); return !p.told ? 'not_told' : mode !== 'chat' ? 'in_terminal' : hears(p.caps) ? null : 'no_messages'; };
  /** → { ok, key } | a refusal. `team`: the one it shall lead, null for a new one */
  function leader(tk, key, team = null) {
    const hit = liveOf(key), why = whyNot(hit && hit.s); if (why) return no('cannot_lead', `that conversation cannot lead: ${CANNOT_LEAD[why]}`, { reason: why });
    const other = tk.teamsWith(hit.key).find((id) => id !== team); if (other) return no('in_other_team', TR.REFUSALS.in_other_team.replace('{team}', () => String(tk.get(other).title)), { teamId: other, team: String(tk.get(other).title) });
    const b = hit.s._birthBind, owed = b ? asked(() => tk.oneTeamWith(team, b.groupIds || [b.groupId])) : null; return owed && !owed.ok ? owed : { ok: true, key: hit.key };   // (…or its start owes it to one: it has no id yet, and is on no list)
  }
  /** what kind of account the settings give a new conversation of each program */
  const paidBy = async () => Object.fromEntries(await Promise.all(programs().map(async (a) => [a, await accountOf(a)])));
  /** who runs here and may lead that team, or a new one, and why another may not: the page draws the choice from it; and of which programs a new lead can be, and a member, with the kind of account the settings give each */
  async function leaders(team = null) {
    const paid = await paidBy(), h = store('who may lead a team'); if (!h.ok) return h;
    const rows = [...sessions()].filter(([, s]) => s && !s._purpose && program(s.backend || 'claude').told).map(([id, s]) => { const key = (copyWaits(s) ? null : keyOf(s)) || `webui:${id}`, v = leader(h.tk, key, team); return { key, sessionId: id, name: s.name || null, agent: s.backend || 'claude', ...(v.ok ? {} : { reason: v.reason || v.code, ...(v.teamId ? { teamId: v.teamId, team: v.team } : {}) }) }; });
    return { ok: true, leaders: rows, agents: programs().map((id) => { const why = whyNotAgent(id, 'chat'); return { id, account: paid[id], ...(why ? { reason: why } : {}) }; }) };
  }

  // ── MAKING ONE ──
  /** the groups that were being made and have no page behind them any more go. `all`: at a start of VibeSpace, where no page of before is in the middle of one; a page of now may be, and its team stays */
  function clear({ all = false } = {}) {
    const h = store('a team that was never made whole'); if (!h.ok) return 0;
    const left = h.tk.teams({ all: true }).filter((id) => { const team = h.tk.ledOf(id); const at = Number(h.tk.get(id).createdAt) || 0; return team.making === true && !team.lead && (all ? at < began : now() - at > MAKING_MS); });
    let n = 0; for (const id of left) { try { h.tk.remove(id, { answer: () => { } }); n++; } catch (e) { log(`${id} was never made whole and stays for now (${(e && e.code) || 'an error'})`); } }
    if (n) log(`${n} team(s) that were never made whole are gone`);
    return n;
  }
  /** `lead`: the key of a conversation that runs; none: the page starts a new one, and the group waits for it */
  async function make({ title, objective, parents, limits, lead = null } = {}) {
    if (!open()) return no('teams_not_open', 'nobody makes a team in this version of VibeSpace: nothing was made');
    const h = store('a new team'); if (!h.ok) return h; const tk = h.tk;
    if (typeof title !== 'string' || !title.trim()) return no('title_missing', 'give the team a name');
    if (objective !== undefined && typeof objective !== 'string') return no('bad_args', 'what a team is about is a text');
    const plan = TR.limitsPlan(limits === undefined || limits === null ? {} : limits); if (!plan.ok) return plan;
    if (lead !== null && typeof lead !== 'string') return no('bad_args', 'lead is the key of the conversation that shall lead, or null for a new one');
    const who = lead === null ? null : leader(tk, lead); if (who && !who.ok) return who;
    clear();
    const made = asked(() => tk.createTeam({ title, ...(objective === undefined ? {} : { objective }), ...(parents === undefined ? {} : { parents }) }, { limits: plan.limits })); if (!made.ok) return made;
    const id = made.v.id;
    if (who) { const led = asked(() => tk.setTeamLead(id, who.key)); if (!led.ok) { tk.remove(id, { answer: () => { } }); return led; } log(`${id} was made, ${who.key} leads it`); }
    return { ok: true, team: id, lead: who ? who.key : null, ...(who ? {} : { making: true }), ...(await landed(tk)) };
  }
  /** does `from`, as a page read it, name the one that leads: the same key, or the window's name of one that has its own id since */
  const stillLeads = (from, was) => (from || null) === was || (!!from && !!was && (liveOf(from) || {}).key === was);
  /** A CHAT THAT LED AND WAS ENDED TO BE STARTED ANEW (`leadsAgain`: src/lib/folder-ask.js restartWithThem, one in which nothing was said). `from` names its window: has nobody else led since? By the id that it had as it ended; where it had none, nobody leads, and that window was the last to be put there */
  const headed = new Map();   // the group → the window that a start put at its head
  const ledTillNow = (id, from, was) => typeof from === 'string' && from.startsWith('webui:') && (was === null ? headed.get(id) === from : lastWindow(was) === from.slice('webui:'.length));
  /** a start that shall lead a team is judged before anything runs (src/ws-create.js): a new team, or one that is made and is led by `leadsFrom` as the page showed it → { ok } | a refusal, in the words of the page. One that is started anew was
   *  judged as it was opened, and has been ended for this start: nothing about its team refuses it. As its window stands it leads, or it does not, and the page says so (`begins`) */
  function mayStart(data, { person = false } = {}) {
    const say = (code, key) => ({ ok: false, code, message: key, i18n: { key } }), p = program(data.backend || 'claude');
    if (data.leadsAgain !== true) {
      const h = store('a new team'); if (!h.ok) return say(h.code, NOT_READY); const id = data.leads, team = typeof id === 'string' ? h.tk.ledOf(id) : null;
      if (team && h.tk.get(id).archived) return say('team_away', AWAY);
      if (!team || (team.making && team.lead) || !(Array.isArray(data.taskIds) && data.taskIds.includes(id))) return say('team_gone', GONE);
      if (!team.making && (data.leadsFrom === undefined || !stillLeads(data.leadsFrom, team.lead))) return say('lead_changed', TAKEN);
    }
    return person && data.mode === 'chat' && !data.hostId && !data.resume && !data.fork && p.told && hears(p.caps) ? { ok: true } : say('cannot_lead', CANNOT);
  }
  /** …and its window stands: it leads, before it has an id, by the window's name → { ok } | what the page says: the conversation runs and leads nobody. Who led may have been changed while it started: then it stays a member */
  function begins(id, webuiId, from, again = false) {
    const h = teamIn('a new team', id); if (!h.ok) return h; if (again && h.raw.archived) return no('team_away', 'that team is put away'); const fresh = h.team.making === true, was = h.team.lead;
    const key = `webui:${webuiId}`, r = asked(() => { bindWindow(key, id); if (!fresh && !stillLeads(from, was) && !(again && ledTillNow(id, from, was))) throw Object.assign(new Error('another one leads it by now'), { code: 'lead_changed' }); return h.tk.setTeamLead(id, key); });
    log(!r.ok ? `${key} runs and does not lead ${id}: ${r.why}` : fresh ? `${id} was made, the new conversation ${key} leads it` : `${id}: the new conversation ${key} leads it now, before it was ${was || 'nobody'}`);
    if (r.ok) headed.set(id, key); if (r.ok && !fresh) tighten(id); return r.ok ? { ok: true } : r;
  }
  /** a team that is still being made goes: its lead's start was refused. One that is whole ends by its Task Group's own door */
  async function drop(id) {
    const h = teamIn('a team that is being made', id); if (!h.ok) return h; if (h.team.making !== true || h.team.lead) return no('team_whole', 'that team is made: it ends where a Task Group is deleted');
    const err = await new Promise((done) => { const r = asked(() => h.tk.remove(id, { answer: (e) => done(e || null) })); if (!r.ok) done(Object.assign(new Error(r.why), { code: r.code })); });
    return err ? no(err.code || 'failed', err.message) : { ok: true };
  }

  // ── SETTING ONE THAT STANDS ──
  const stampOf = (team) => STAMP.stampOf(TR.limitsFacts(team.limits));
  /** a team's own page: what no list of conversations or groups tells it. `stamp`: of the limits as they stand, handed back with the next save of them; `more`: that member does more unasked than its lead may, until its next start ('unknown': its mode is not known here, so it may); `picked`: the person picked its mode by hand, and that stands; `modeYours`: which one that is, whether it runs or not: it can be given back to whoever leads; `terminal`: it runs in one; `accounts`: what kind the settings give, a program; `asks`: it asks before each step, for its lead's own check is not its program's; `told`: of the team's material it is told nothing by itself ('none'), or some rows ('some') */
  async function state(id) {
    if (!teamIn('a team', id).ok) return teamIn('a team', id); const [more, asks, accounts] = await Promise.all([wider(id), beside(id), paidBy()]), h = teamIn('a team', id); if (!h.ok) return h; const { raw, team } = h, here = Array.isArray(raw.sessions) ? raw.sessions : [], byHand = picked(id), yours = yourModes(id);
    const S = RIGHTS.standing(team, here), members = here.map((key) => { const m = team.members.find((r) => sameConversation(r.key, key)) || {}, hit = liveOf(key), wide = more.find((x) => x.key === key); return { key, name: (hit && hit.s.name) || nameOf(key) || null, lead: key === team.lead, runs: !!hit, ...(m.for ? { for: m.for } : {}), ...(m.by ? { by: m.by } : {}), ...(m.goneOn ? { goneOn: m.goneOn } : {}), ...(wide ? { more: wide.unknown ? 'unknown' : true } : {}), ...(byHand.includes(key) ? { picked: true } : {}), ...(yours[key] ? { modeYours: yours[key] } : {}), ...(hit && hit.s.mode === 'terminal' ? { terminal: true } : {}), ...(asks.includes(key) ? { asks: true } : {}), ...(TR.toldOf(raw.led, here, [key]) ? { told: TR.toldOf(raw.led, here, [key]).off ? 'none' : 'some' } : {}), ...(key === team.lead ? {} : { rights: managing.rowsFor(S, key) }) }; });
    return { ok: true, team: { id, title: raw.title, archived: !!raw.archived, ...(team.making ? { making: true } : {}), knows: KNOWS, ...((l) => (l.length ? { pays: l } : {}))((PAID.current() || { shown: () => [] }).shown(id)), lead: team.lead, limits: team.limits, stamp: stampOf(team), folders: team.folders, seen: team.seen.map(({ agent, folder, at }) => ({ agent, folder, at })), taken: TR.takesPlace(raw.led, here, (k) => !!liveOf(k)).length, accounts, members, ...((l) => (l.length ? { line: l } : {}))((AT_ONCE.current() || { lineOf: () => [] }).lineOf(id)), ...((D) => { const d = D ? D.shown(id) : null, l = D ? D.lineOf(id) : []; return { ...(d ? { day: d } : {}), ...(l.length ? { nextDay: l } : {}) }; })(DAY.current()) } };
  }
  /** `base`: the stamp of the limits the page read. Nobody who is there goes by it: it holds for what comes next */
  /** THE PERSON'S OWN WORDS FOR WHOEVER LEADS HERE (src/team-introduction.js): read, and written → { ok, own, at } */
  const introIs = (team) => ({ ok: true, own: team.intro ? team.intro.own : '', at: team.intro ? team.intro.at : 0 });
  function intro(id) { const tk = tasks(), team = tk && !tk.isHeldUnread() ? tk.ledOf(id) : null; return team ? introIs(team) : no(tk && !tk.isHeldUnread() ? 'no_team' : 'not_ready', 'that Task Group is no team, or the list is not read yet'); }
  async function setIntro(id, { own } = {}) { const was = intro(id); if (!was.ok) return was; if (typeof own !== 'string') return no('bad_args', 'the words are a text'); if (own.trim().length > TR.INTRO_MAX) return no('text_too_long', `at most ${TR.INTRO_MAX} characters`, { most: TR.INTRO_MAX }); const tk = tasks(); tk.writeLed(id, 'the words for whoever leads', (led) => TR.withIntro(led, own, Date.now())); return { ...introIs(tk.ledOf(id)), ...(await landed(tk)) }; }
  async function limits(id, { limits: next, base } = {}) {
    const h = teamIn('the limits of a team', id); if (!h.ok) return h; const plan = TR.limitsPlan(next); if (!plan.ok) return plan;
    const stands = stampOf(h.team), asks = STAMP.stampOf(TR.limitsFacts(plan.limits)); if (asks === stands) return { ok: true, limits: h.team.limits, stamp: stands };   // (the second press of one, or its answer was lost)
    const v = STAMP.baseVerdict({ base, now: stands, gives: () => ['limits'] }); if (!v.ok) return no(v.code, STAMP.WORDS[v.code], { limits: h.team.limits, stamp: stands });
    const r = asked(() => h.tk.writeLed(id, 'the limits of a team', (led) => TR.withLimits(led, plan.limits))); if (!r.ok) return r; log(`${id}: its limits were set`); tighten(id);
    return { ok: true, limits: plan.limits, stamp: asks, ...(await landed(h.tk)) };
  }
  /** `key`: who leads from now on, null: nobody. `from`: who led as the page showed it, so that of two devices the later one does not undo the first unseen */
  async function lead(id, { lead: key, from } = {}) {
    if (key !== null && (typeof key !== 'string' || !key)) return no('bad_args', 'say who leads, or null for nobody');
    const h = teamIn('who leads a team', id); if (!h.ok) return h; if (h.raw.archived) return no('team_away', 'that team is put away: bring it back first');
    const who = key === null ? { ok: true, key: null } : leader(h.tk, key, id); if (!who.ok) return who;
    const was = h.team.lead; if (was === who.key) return { ok: true, lead: was, was };
    if (from === undefined || !stillLeads(from, was)) return no(from === undefined ? STAMP.BASE_NEEDED : 'lead_changed', from === undefined ? 'nothing was changed: say with `from` who led as this was read' : 'who leads was changed elsewhere since: nothing was changed', { lead: was });
    const r = asked(() => h.tk.setTeamLead(id, who.key)); if (!r.ok) return r; headed.delete(id); log(`${id}: ${who.key || 'nobody'} leads it now, before it was ${was || 'nobody'}`); tighten(id);
    return { ok: true, lead: who.key, was, ...(await landed(h.tk)) };
  }

  /** A FOLDER THAT WAS ALLOWED IS TAKEN BACK, or, with `agent`, what stood in it for that program. Whoever works there goes on: the next opening asks again */
  async function takeBack(id, { folder, agent = null } = {}) {
    if (typeof folder !== 'string' || !folder || (agent !== null && typeof agent !== 'string')) return no('bad_args', 'say which folder, and of its settings for which agent program');
    const h = teamIn('what the person allowed a team', id); if (!h.ok) return h;
    const r = asked(() => h.tk.writeLed(id, 'what the person allowed a team', (led) => (agent === null ? TR.withoutFolder(led, folder) : TR.withoutSettings(led, agent, folder)))); if (!r.ok) return r;
    const { folders, seen } = h.tk.ledOf(id); log(`${id}: ${agent === null ? 'a folder' : 'the settings of a folder'} the person had allowed was taken back`); return { ok: true, folders, seen: seen.map((s) => ({ agent: s.agent, folder: s.folder, at: s.at })), ...(await landed(h.tk)) };
  }

  // ── WHAT A MEMBER MAY USE, AND WHAT IT MAY DO TO THE OTHERS ──
  /** the team `id` as the person's page asks about it, and which of it a key names */
  const place = (act, { stands = false } = {}) => ({ team: id, me = null }) => { const h = teamIn(act, id); if (!h.ok) return h; if (stands && h.raw.archived) return no('team_away', 'that team is put away: bring it back first'); const here = Array.isArray(h.raw.sessions) ? h.raw.sessions : []; return { ok: true, tk: h.tk, T: id, raw: h.raw, team: h.team, here, me: me === null ? null : here.find((k) => sameConversation(k, me)) || null }; };
  const memberOf = (w, key) => { const k = w.here.find((x) => sameConversation(x, String(key || ''))); return k ? { ok: true, key: k } : no('no_member', 'that conversation is not in this team'); };
  const nameNow = (key) => { const hit = liveOf(key); return (hit && hit.s.name) || nameOf(key) || null; };
  /** what is at hand of how one is called: of one that runs its own facts, the person's own name for it, and what the hub says of it elsewhere */
  const known = (key) => { const hit = liveOf(key), s = hit && hit.s; return { live: s ? { webuiName: s.name || null, nameExplicit: s._nameExplicit === true, cliTitle: s._cliTitle || null, cwd: s.cwd || null } : null, custom: nameOf(key) || '', said: nameNow(key) || '' }; };
  const called = (key) => nameNow(key) || key, own = GIVES.create({ ...shares, person: true, log, called, where: place('what a member of a team may use'), memberOf }), managing = MANAGE.create({ person: true, called, where: place('who may do what in a team', { stands: true }), memberOf, now, log }), telling = TELLS.create({ called, where: place('what a member is told by itself', { stands: true }), memberOf, now, log }), drawn = CHART.create({ where: place('the chart of a team'), talk, evenings, stood, zone, runs: (key) => !!liveOf(key), known, rowOf, now, log });
  /** `rights`: all that one has from the lead's place from now on, over the stamp the page read (`base`) */
  const setRights = async (id, { member, rights, base } = {}) => { if (typeof member !== 'string' || !member) return no('bad_args', 'say which member'); const r = managing.save({ member, rights, base }, { team: id }); return r.ok ? { ...r, ...(await landed(tasks())) } : r; };
  /** what one is told of the team's material by itself, with the rows to pick from; and saved, over the stamp the page read (`base`) */
  const told = (id, { member } = {}) => telling.look({ member }, { team: id });
  /** WHAT THE LEAD ANSWERED its members' programs (src/server/team-approvals.js), of all of them or of one, the newest first: who said it, yes or no, to what, and when */
  const answers = (id, { member } = {}) => { const w = place('what the lead of a team answered')({ team: id }); if (!w.ok) return w; const m = member === undefined ? { key: null } : memberOf(w, member); return m.ok === false ? m : { ok: true, answers: KEPT.saidFor(w.raw.led, m.key).map(({ mark: _, ...r }) => r) }; };
  const setTold = async (id, { member, choice, base } = {}) => { if (typeof member !== 'string' || !member || choice === undefined) return no('bad_args', 'say which member, and what it is told'); const r = telling.save({ member, choice, base }, { team: id }); return r.ok ? { ...r, ...(await landed(tasks())) } : r; };
  /** what the member `by` gave it of the right `act` goes */
  const cutRight = async (id, { member, act, by } = {}) => { if ([member, act, by].some((v) => typeof v !== 'string' || !v)) return no('bad_args', 'say which member, which right, and who gave it'); const r = managing.take({ member, what: `manage:${act}`, by }, { team: id }); return r.ok ? { ...r, ...(await landed(tasks())) } : r; };
  /** all that one of the team may use, and by whom; what is kept from it, and by whom (`key` null: whoever leads, or the person); what it lets others use */
  const uses = (id, { member } = {}) => { const h = teamIn('what a member of a team may use', id); if (!h.ok) return h; return (Array.isArray(h.raw.sessions) ? h.raw.sessions : []).some((k) => sameConversation(k, String(member || ''))) ? own.uses({}, { team: id, me: member }) : no('no_member', 'that conversation is not in this team'); };
  /** by what a member of a team may use what a door answers (src/server/team-gives.js waysOf); null for a conversation of no team */
  const ways = (key) => { const h = store('by what a conversation may use a thing'), id = h.ok ? h.tk.teamsWith(key)[0] : null, t = id ? teamIn('by what a conversation may use a thing', id) : null; return t && t.ok ? own.waysOf({ tk: t.tk, T: id, raw: t.raw, team: t.team, here: Array.isArray(t.raw.sessions) ? t.raw.sessions : [], me: null }, key) : null; };
  /** `act`: 'cut' what it has by a share, or by its place as the lead · 'keep' a thing from it, whoever shares it · 'let' it have that again · 'shares' / 'shares_nothing': may it let others use what it has */
  const USE_ACTS = { cut: (a, c) => own.take(a, c), keep: (a, c) => own.take({ ...a, not: true }, c), let: (a, c) => own.give(a, c), shares: ({ member }, c) => own.give({ member, sharing: true }, c), shares_nothing: ({ member }, c) => own.take({ member, 'no-sharing': true }, c) };
  async function setUse(id, { member, what = null, act } = {}) {
    if (typeof member !== 'string' || !member || (what !== null && typeof what !== 'string') || typeof act !== 'string' || !Object.hasOwn(USE_ACTS, act)) return no('bad_args', 'say which member, what, and what is to be done');
    const r = await USE_ACTS[act]({ member, ...(what === null ? {} : { what }) }, { team: id }); if (r.ok) log(`${id}: the person changed what a member may use (${act})`); return r.ok ? { ...r, ...(await landed(tasks())) } : r;
  }
  /** who has a thing by a place in a team, by name: for the page of that thing; and one of the places goes */
  const places = ({ door, resource } = {}) => { const h = store('who has it in a team'); if (!h.ok) return h; const r = own.places({ door, resource }); return r.ok ? { ok: true, places: r.places.map((p) => ({ ...p, title: (h.tk.get(p.team) || {}).title || p.team, ...(p.lead ? {} : { toName: nameNow(keyIn(h.tk, p.team, p.to)), fromName: nameNow(keyIn(h.tk, p.team, p.from)) }) })) } : r; };
  const keyIn = (tk, id, cid) => ((tk.get(id) || {}).sessions || []).find((k) => sameConversation(k, cid)) || cid;
  const cutPlace = async (what = {}) => { const h = store('taking a thing back from a place in a team'); if (!h.ok) return h; const r = await own.cutPlace(what); if (!r.ok || r.already) return r; log(`the person took ${what.door} from a place in a team`); const called = (k) => { const at = keyIn(tasks(), r.team, k); return nameNow(at) || at; }; return { ok: true, lost: r.lost.map(called), ...(r.unsure ? { unsure: true } : {}), ...(r.stays ? { stays: r.stays.map(called) } : {}) }; };

  /** a row of the grants changed (grants-store onChange): where the person took somebody off it, what hung on that one goes too, and the pages are told who has it no more (src/server/team-gives.js below) */
  const listChanged = own.below(({ lost, unsure, stays, things }) => { const called = ([team, k]) => { const at = keyIn(tasks(), team, k); return nameNow(at) || at; }; notice(takenToo(lost.map(called), unsure, stays.map(called), typeof shares.named === 'function' ? things.map((x) => shares.named(x)).filter(Boolean) : [])); });

  return { intro, setIntro, make, mayStart, begins, drop, clear, leaders, state, limits, lead, takeBack, uses, setUse, places, cutPlace, ways, listChanged, setRights, cutRight, told, setTold, answers, chart: drawn.chart };
}

module.exports = { create, takenToo, CANNOT_LEAD, MAKING_MS };
