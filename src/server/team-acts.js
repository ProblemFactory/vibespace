'use strict';
/**
 * WHAT AN AGENT DOES IN ITS TEAM (row B-5418; 主开发 r18278 / r18288, lane bl-design). ORCH: it judges, and hands the act to the verb that does it for everybody else.
 *
 * There is no key. Whoever asks is a conversation of the team, and may what its record says (PURE src/team-rights.js). Then the person's limits are asked (PURE src/team-opening.js) and the ceiling:
 * a member does without asking at most what its lead may (PURE src/team-ceiling.js). The act itself is the one of src/server/conversation-ops.js, with every gate it has: an end obeys the verdict of the
 * list, an archive waits for the open questions, a resume goes through the hub's one line.
 *   ASKED AT THE CALL AND AGAIN BEHIND EACH WAIT. The person may take a member out, choose another lead, set the limits lower or put the team away while a folder is looked up.
 *   THE TASK GROUPS HELD UNREAD: nobody can say who is in what, so every act is refused by that name. Never «no team».
 *   THE LEAD MAY DO LESS THAN BEFORE (`tighten`): a member that runs and does more unasked is put under it at once, where its program takes that while it runs; else it is named (`wider`) until its next start.
 *   THE STARTS NOBODY ASKED FOR (`atStart`): a wake, and a person's reply in For you. A member comes back at most in what its lead may do now; a mode that the person picked for it by hand stands.
 *   WHAT THE PERSON IS ASKED FOR, ONCE (src/server/team-asks.js): a folder that is not the lead's, and the settings that a folder brings along where somebody of another program in the team can change them unasked. The
 *   act is refused then, by a name that says so, and whoever asked hears the answer.
 * It writes the team's record through the store's one writer and keeps nothing itself but the openings that are under way.
 */
const TR = require('../team-record.js');
const MATERIAL = require('../team-material.js');
const RIGHTS = require('../team-rights.js');
const OPENING = require('../team-opening.js');
const CEILING = require('../team-ceiling.js');
const TOLD = require('../team-told.js');
const { sameConversation, conversationOf } = require('../task-membership.js');
const { toolAllowlistCaps } = require('../backend-caps.js');
const { PLAN } = require('../saved-mode.js');
const { handOwed } = require('../stated-picks.js');
const { OWNER } = require('../channel-groups.js');
const { onItsWay, handOnItsWay } = require('./input-road.js');
const GIVES = require('./team-gives.js');
const TRAIL = require('./trail.js'), WHO = require('./who-acts.js'), TT = require('../trail-team.js'), { K } = require('../trail.js');   // the book of decisions: a member runs in a mode of at most its lead's; and by which right it was opened, changed, put on hold, ended
const MODES = require('./mode-notes.js');
const MANAGE = require('./team-manage.js');
const TELLS = require('./team-tells.js');
const HOLD = require('./team-hold.js');
const SPENT = require('./team-spent.js');
const QUESTIONS = require('./team-questions.js');
const APPROVALS = require('./team-approvals.js');
const TREE = require('../team-tree.js');
const { nameOf: nameOfTask } = require('../team-task-book.js');
const WORK = require('./team-tasks.js');
const LABELS = require('./team-labels.js');
const VALUES = require('./team-values.js');
const { ASK_BACK, FOLLOW, MODES_OF, isLayer, valueSaid } = require('../team-values.js');
const { MODES: VAL_MODES } = require('../team-tree.js');

const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const agentOf = (key) => String(key || '').slice(0, Math.max(0, String(key || '').indexOf(':')));
/** the shortest piece of an id that names a conversation by itself */
const ID_PIECE = 6;
/** a folder that is not there, by what the disk says; anything else is no answer about it */
const GONE = ['ENOENT', 'ENOTDIR'];
const LEAD_IN_TERMINAL = 'this team is led by a conversation in a terminal, and VibeSpace does not hear in which permission mode it is there, so nothing is opened, changed or ended by it. The person opens it as a chat, or lets a chat lead';
/** a page of `history`: how many lines where none are said, how many at most, and how many characters of them; and how many rooms its list names */
const LINES = Object.freeze({ usual: 30, most: 100, size: 40000 }), ROOMS_MAX = 60;
/** how often a mode that was pressed is looked for (`took`) */
const TOOK_STEP_MS = 100;

/**
 * @param {object} o
 * @param {() => object|null} o.tasks        the Task Group store (src/task-groups.js)
 * @param {object} o.verbs                   conversation-ops' verbs: conversations.open / .end / .archive / .resume / .rename
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object, id: string) => string|null} o.keyOf  a live conversation's key, null while it has no id
 * @param {(agent: string) => object} o.agentFacts  what is known of an agent program → { chat, model, rows, takesOf(model), fixedOf(model), accountId, accountType(id): awaited }
 * @param {(p: string) => Promise<string|null>} o.realpath  off the hub's loop, bounded
 * @param {() => Promise<boolean>} o.fence   did Codex's sandbox answer that it works on this machine (src/server/cli-env.js)
 * @param {(key: string) => Promise<object|null>} o.kept    an ended conversation's kept facts (src/resume-line.js keptFacts)
 * @param {(key: string, s: object|null) => boolean} o.letGo   the mode that the person picked for it by hand is its saved one no more; false: that could not be written
 * @param {(key: string) => object} o.picks  what is saved for its next start → { mode, byHand, tools, beneath: the mode beside a plan that stands, model, effort }; a list that cannot be read throws
 * @param {(key: string) => string|null} o.nameOf  an ended conversation's name
 * @param {(id: string) => object|null} o.rowOf    a live conversation's row of facts (src/server/conversation-facts.js)
 * @param {(frame: object) => Promise<object>} o.press   a model, an effort, a mode or a stop on one that runs (src/ws-handler.js hubPress) → { ok: true } | a refusal
 * @param {(s: object) => string|null} o.modelOf     the model a live conversation was last told to run on
 * @param {(agent: string, folder: string) => Promise<object|null>} o.lineOf   what a folder's own files set for that program (src/server/team-line-read.js); null: nothing that VibeSpace reads
 * @param {(webuiId: string) => object|null} o.folderOf   what of its folder a chat was opened without (src/server/asks-said.js folderOf)
 * @param {(what: object) => object} o.ask   the person is asked for a folder, or for the settings in one (src/server/team-asks.js) → a refusal that says how that stands
 * @param {string} o.dataDir   where the hub keeps its data: the words of an agent are masked before they are kept, by the secrets it knows (src/agent-output-belt.js)
 * @param {(what: object) => Promise<object>} o.say   a line to the person in a group of the team (src/server/groups-engine.js report), which asks for the right in the very write
 * @param {() => object|null} o.rooms   what was said in the team: { roomsFor(by), pageFor({ by, room, before, limit, most }) } (src/server/groups-engine.js, src/server/private-rooms.js), null while they are not up
 * @param {() => object} o.questions   the questions of its members (src/server/team-questions.js)
 * @param {() => object|null} o.work       the tasks of the teams (src/server/team-tasks.js)
 * @param {object} o.shares   what src/server/team-gives.js asks beside this: { grants, teams, answers, groupName, doors }, for what one lets another use
 * @param {(team: object[]) => Promise<object>} o.room   what room the accounts of these conversations have left, out of what the hub keeps (src/server/spend-room-read.js)
 * @param {(ms: number) => string} o.when     a time as an agent reads it, on the owner's clock (src/server/owner-facts.js when)
 * @param {(text: string) => string} o.block    …and what somebody said, in its own lines
 * @param {(text: string, max: number) => string} o.belt    a word of the person's or of another agent, as an agent may be told it
 * @param {() => object|null} o.turnLog   who or what began each turn, over the ledger of its requests (src/server/turn-log.js)
 * @param {() => object|null} o.holds   the one keeper of who is on hold (src/server/member-holds.js) · `zoneMin`, `keepsStill`, `note`: as src/server/team-hold.js takes them · `zone`: the owner's zone by its name (src/server/team-spent.js)
 * @param {number} o.tookMs   how long a running program may take to answer that it runs in another mode now (`took`)
 */
function create({ tasks, verbs, sessions, keyOf, agentFacts, pays = () => require('./team-pay.js').current(), programs = () => require('../harnesses').chatHarnessIds(), realpath, fence = async () => false, kept = async () => null, picks = () => ({}), letGo = () => true, nameOf = () => null, rowOf = () => null, press = async () => no('not_ready', 'the hub is still starting: nothing was changed'), modelOf = (s) => s._pickedModel || s._spawnModel || null, lineOf = async () => null, folderOf = () => null, talk = () => null, dataDir = undefined, named = () => null, say = async () => no('not_ready', 'the message groups are not up yet: nothing was sent'), ask = () => no('not_ready', 'the hub is still starting: nothing was done'), rooms = () => null, questions = () => QUESTIONS.current(), work = () => WORK.current(), shares = {}, room: roomOf = async () => no('not_ready', 'the hub is still starting: ask again in a moment'), when = (ms) => require('./owner-facts.js').when(ms), belt = (t) => String(t), block = (t) => String(t), holds = () => null, turnLog = () => require('./turn-log.js').installed(), zoneMin = () => 0, zone = () => require('./owner-facts.js').zone().zone, keepsStill = () => false, tell = () => false, note = () => { }, tookMs = 4000, log = () => { } } = {}) {
  const mask = (text) => require('../agent-output-belt.js').maskForSink(text, { dataDir, message: true });   // agent-output-sinks: BEFORE it lands
  let fenced = false;   // (the machine's answer, read again before each time the steps are)
  const askFence = async () => { fenced = (await fence()) === true; };
  /** the openings under way, from the verdict to the start's end: { T, webuiId } */
  const coming = new Set();
  const liveOf = (key) => { for (const [id, s] of sessions()) { const k = keyOf(s, id); if (k && sameConversation(k, key)) return { id, s, key: k }; } return null; };
  const nameNow = (key) => { const hit = liveOf(key); return (hit && hit.s.name) || nameOf(key) || null; };
  const called = (key) => { const n = nameNow(key); return n ? `"${belt(n, 80)}"` : key; };

  /** ONLY A CHAT LEADS. In a terminal a mode is changed by a key that VibeSpace never hears of, so what such a lead may do now is not known, and its members would be held to what it was started in */
  const inTerminal = (key, f = null) => { const hit = key ? liveOf(key) : null; return hit ? hit.s.mode === 'terminal' : !!f && f.mode === 'terminal'; };   // (`f`: of one that ended, what is kept of it)

  // ── WHO ASKS, IN WHICH TEAM, AND MAY IT ──
  /** → { ok, tk, T, raw, team, here, me } | a refusal. `T`: the team an earlier look found, or null */
  function where(caller, T = null) {
    if (!caller || !caller.sessionKey) return no('not_in_team', 'this conversation has no id yet: send it one message first');
    if (caller.forkPending) return no('not_in_team', 'this copy of a conversation has no id of its own yet, so it is in no team: send it one message first');
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('TASK_GROUPS_UNREAD', tk ? tk.unreadRefusal('an act in a team') : 'the Task Groups are not read yet: nothing was done, ask again in a moment');
    const id = tk.teamsWith(caller.sessionKey).find((x) => !T || x === T) || null; if (!id) return no('not_in_team', `this conversation is in no team that is at work. ${TR.teamsOpen() ? 'The person puts it into one, or makes one that it leads' : 'Nobody makes a team in this version of VibeSpace, so there is nothing to ask the person for'}`);
    const raw = tk.get(id), team = tk.ledOf(id), here = Array.isArray(raw.sessions) ? raw.sessions : [];
    return { ok: true, tk, T: id, raw, team, here, me: here.find((k) => sameConversation(k, caller.sessionKey)) };
  }
  /** …THE PERSON, ON THE PAGE OF THE TEAM: as nobody of it (`me` null), and asked for no right */
  function youIn(T) { const tk = tasks(); if (!tk || tk.isHeldUnread()) return no('not_ready', 'the Task Groups are not read yet: nothing was done, ask again in a moment'); const team = tk.ledOf(T); if (!team) return no('no_team', 'that Task Group is no team'); const raw = tk.get(T); return raw.archived ? no('team_put_away', 'this team is put away: bring it back first') : { ok: true, tk, T, raw, team, here: Array.isArray(raw.sessions) ? raw.sessions : [], me: null }; }
  /** …and may it do `act` to that member. `on`: its key, as an earlier look found it */
  function allowed(caller, act, { on = null, T = null } = {}) {
    const w = where(caller, T); if (!w.ok) return w; if ((w.me === w.team.lead || ['open', 'set'].includes(act)) && inTerminal(w.team.lead)) return no('lead_in_terminal', LEAD_IN_TERMINAL);
    const v = RIGHTS.may(w.team, w.here, { act, by: w.me, on }); return v.ok ? w : v.code === 'no_right' && v.ask ? { ...v, why: `${v.why}, ${called(v.ask)}` } : v;
  }
  /** WHICH MEMBER A WORD MEANS: its id or a piece of it that names one alone, or its name → { ok, key } | a refusal with who is here */
  function memberOf(w, word) {
    const t = String(word || '').trim(); if (!t) return no('member_missing', `say which member: ${listed(w)}`);
    const exact = w.here.filter((k) => k === t || sameConversation(k, t)); if (exact.length) return { ok: true, key: exact[0] };
    const byWindow = [...sessions()].find(([id, s]) => (id === t || `webui:${id}` === t) && keyOf(s, id)); if (byWindow) { const k = w.here.find((x) => sameConversation(x, keyOf(byWindow[1], byWindow[0]))); if (k) return { ok: true, key: k }; }
    const low = t.toLowerCase(), named = w.here.filter((k) => String(nameNow(k) || '').trim().toLowerCase() === low), hits = named.length ? named : t.length >= ID_PIECE ? w.here.filter((k) => conversationOf(k).startsWith(low)) : [];
    if (hits.length === 1) return { ok: true, key: hits[0] };
    if (hits.length) return no('member_unclear', `"${belt(t, 80)}" means ${hits.length} of this team (${hits.join(', ')}): name one by its id`);
    const soon = owes(w.T).find(({ s }) => String(s.name || '').trim().toLowerCase() === low); if (soon) return no('member_starting', `"${belt(t, 80)}" has just been opened and has no id yet: ask again in a moment`);
    return no('no_member', `nobody in this team is called "${belt(t, 80)}": ${listed(w)}`);
  }
  const listed = (w) => { const m = w.here.filter((k) => k !== w.team.lead); return m.length ? `its members are ${m.slice(0, 20).map((k) => `${called(k)} (${k})`).join(', ')}${m.length > 20 ? `, and ${m.length - 20} more` : ''}` : 'it has no members yet'; };

  // ── THE LABELS (src/server/team-labels.js) ──
  const labels = LABELS.create({ tasks, called: (key) => belt(nameNow(key) || key, 80), mask, log });
  /** what each layer sets (src/server/team-values.js), and its mode as one more step that holds whoever stands there */
  const values = VALUES.create({ tasks, liveOf, facts: agentFacts, programs, modelOf, saved: (key) => { try { const p = picks(key) || {}; return { model: p.model || null, effort: p.effort || null }; } catch { return null; } }, press, modeBack: (T, key, why) => modeBack(T, key, why), mask, log });
  /** …of Claude's own modes by their order there, in which a plan is the least (what it lets run is not all in Accept edits, and it is less all the same: src/team-ceiling.js says so of that one place): such a word adds no step. `word`: the mode that is asked about, null: none was named */
  const layerSteps = (L, agent = null, word = null) => (!L.mode || (agent === MODES_OF && word && VAL_MODES.includes(word) && VAL_MODES.indexOf(word) <= VAL_MODES.indexOf(L.mode.v)) ? [] : [CEILING.stepOf({ agent: MODES_OF, mode: L.mode.v, bound: true })].filter(Boolean));
  /** …and the verdict of a mode under both: the lead's as ever, then the layer's, each with its own words */
  function modeUnder(o, L) { const c = CEILING.ceiling(o), more = layerSteps(L, o.agent, o.want); if (!c.ok || !more.length) return c; const x = CEILING.ceiling({ ...o, bounds: [...o.bounds, ...more] }); return x.ok ? x : no('beyond', `${L.mode.at} has the permission mode at ${L.mode.v}, and nobody gives more than that${x.would ? `. The widest that fits: "${x.would}"` : ''}`, { bound: L.mode.v, would: x.would }); }
  /** whom one leads, and who leads it: the lead of its label, else the team's */
  const standsAt = (w, key = w.me) => (w.team.labels && labels.placeOf(w.T, key)) || { leads: key === w.team.lead ? 'team' : null, over: [], by: key === w.team.lead ? null : w.team.lead, chain: [], label: null };
  /** WHO BROUGHT ONE IN LOOKS AFTER IT (主开发 r20096): it gives it its work and is reported to, as long as it is in the team itself (an archive takes it out of it) and may open members there, so whom a former lead opened is led by whoever leads now. → its key, or null: whoever leads */
  const openerOf = (team, here, key, by = (team.members.find((m) => sameConversation(m.key, key)) || {}).by) => { const k = by ? here.find((x) => sameConversation(x, by)) : null; return k && k !== team.lead && !sameConversation(k, key) && RIGHTS.standing(team, here).has(k, 'open') ? k : null; };
  /** whom one reports to: the lead of a label above it goes before whoever opened it, and whoever leads a label itself hangs on no opener */
  const upOf = (w, place = standsAt(w)) => (place.leads || (place.by && place.by !== w.team.lead) ? null : openerOf(w.team, w.here, w.me)) || place.by;
  const labelSaid = (l) => l && { id: l.id, name: belt(l.name, 60), ...(l.for ? { for: belt(l.for, 300) } : {}), ...(l.up ? { up: belt(l.up, 60) } : {}), ...(l.lead ? { lead: l.lead, leadName: belt(nameNow(l.lead) || l.lead, 80) } : {}), ...(l.away ? { away: true } : {}), ...(l.depth ? { depth: l.depth } : {}), ...(l.members ? { members: l.members } : {}) };
  async function label({ act = '', label: word = null, name = '', for: about = null, under, lead, into = null, why = '' } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; let who; if (lead !== undefined && !/^none$/i.test(lead)) { const m = memberOf(w, lead); if (!m.ok) return m; who = m.key; } else if (lead !== undefined) who = null; if (act === 'lead' && who === undefined) return no('member_missing', `say who leads it, or none: ${listed(w)}`);
    const r = await labels.act(w.T, w.me, act, { label: word, name, for: about, ...(under === undefined ? {} : { up: /^none$/i.test(under) ? null : under }), ...(who === undefined ? {} : { lead: who }), into, why }); return r.ok ? { ...r, act, label: labelSaid(r.label), ...(r.into ? { into: labelSaid(r.into) } : {}) } : r;
  }
  async function move({ members = '', to = '', why = '' } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; if (!String(to).trim()) return no('label_missing', 'say where to: --to "<label>", or --to none'); const keys = []; for (const x of Array.isArray(members) ? members : [members]) { const m = memberOf(w, x); if (!m.ok) return m; keys.push(m.key); }
    const r = await labels.move(w.T, w.me, { keys, to: /^none$/i.test(String(to).trim()) ? null : to, why }); return r.ok ? { ...r, label: labelSaid(r.label) } : r;
  }

  // ── WHAT ONE LETS ANOTHER USE ──
  /** what one had by others of its team goes along with a chat that was cleared (src/server/team-gives.js followOver) */
  const sharesFollow = GIVES.followOver({ tasks, grants: shares.grants, doors: shares.doors, log });
  const { uses, mayAsk, lets, ...things } = GIVES.create({ ...shares, where, memberOf, called, belt }), manage = MANAGE.create({ where, memberOf, called, log }), tells = TELLS.create({ where, memberOf, called, belt, log });
  /** …and what it lets another one DO (src/server/team-manage.js): the same two words, with `manage:<right>`. Over whom, and may it pass that on, is said of a right alone */
  const hands = (verb) => async (ask = {}, caller) => {
    if (!MANAGE.isManage(ask.what)) return ask.over !== undefined || ask.pass ? no('bad_args', '--over and --pass are said of a right to manage: manage:<right>') : onDisk(await TRAIL.saying(reason(ask.why), () => things[verb](ask, caller)));   // (a «not for this one» and a «shares nothing» are words of the same record)
    return ask.not || ask.sharing || ask['no-sharing'] ? no('bad_args', '--not, --sharing and --no-sharing are said of what a member uses: a right to manage is given with give, and taken back with take') : onDisk(TRAIL.saying(reason(ask.why), () => manage[verb](ask, caller)));
  };
  /** …and the answer says so where the record did not reach the disk */
  const onDisk = async (r) => (!r.ok || r.notOnDisk || (await tasks().persisted()) ? r : { ...r, notOnDisk: true });   // (one that was given already may wait for the disk still)
  const give = hands('give'), take = hands('take');

  /** the rights by which one of the team gives another one its mode, for the book of decisions: never more than the mode of its own, and the lead's */
  const modesOver = (w) => [...new Set([w.me, w.team.lead].filter(Boolean).map((k) => K.mode(conversationOf(k))))];
  /** …and by which right it acts there at all: as whoever leads, or by the rows that give it `act` (over that member) */
  const mayBy = (w, act, on = null) => TT.usedFor(w.team, w.here, w.T, w.me, act, { on });
  /** …and why, in the words of whoever does it: one line, masked as all words of an agent (`--why`) */
  const reason = (t) => { const s = mask(String(t || '')).replace(/\s+/g, ' ').trim().slice(0, 300); return s ? { why: s } : {}; };
  /** a verb done to a member by the right `act`, with that right beside all that it changes */
  const byRight = (act, fn, { why = true } = {}) => (ask = {}, caller, ...rest) => { const w = where(caller), m = w.ok && ask.member ? memberOf(w, ask.member) : null; return m && m.ok ? TRAIL.saying({ under: mayBy(w, act, m.key), ...(why ? reason(ask.why) : {}) }, () => fn(ask, caller, ...rest)) : fn(ask, caller, ...rest); };

  // ── HOW MANY ──
  /** the conversations that were opened in this team and are not on its list yet: they have no id so far, and the hub owes them that place */
  const owes = (T) => { const out = []; for (const [id, s] of sessions()) { const b = s && s._birthBind; if (b && (Array.isArray(b.groupIds) ? b.groupIds : [b.groupId]).includes(T)) { const k = keyOf(s, id), on = k && tasks().ledOf(T) && (tasks().get(T).sessions || []).some((x) => sameConversation(x, k)); if (!on) out.push({ id, s }); } } return out; };
  const taken = (w) => TR.takesPlace(w.raw.led, w.here, (k) => !!liveOf(k)).length + owes(w.T).length + [...coming].filter((c) => c.T === w.T && !c.webuiId).length;

  // ── WHAT ONE MAY DO UNASKED ──
  /** the steps that hold for a conversation now: of its record while it runs; of one that ended, the mode it ran in and the one saved for its next start. null: not known */
  async function stepsNow(key) {
    await askFence(); const hit = liveOf(key); if (hit) return CEILING.stepsOfSession(hit.s, { fence: fenced });
    const f = await kept(key), agent = agentOf(key); if (!f || f.kept === false || f.mode === 'terminal' || typeof f.permission !== 'string') return null;
    const p = picks(key) || {}, out = [CEILING.stepOf({ agent, mode: f.permission, pick: p.tools || null, fence: fenced, bound: true }), ...(p.mode ? [CEILING.stepOf({ agent, mode: p.mode, pick: p.tools || null, fence: fenced, bound: true })] : [])];
    return out.every(Boolean) ? out : null;
  }
  /** the mode that the person picked for it by hand, '' = none: on its way to the program, saved, or owed still by the window it runs in */
  const byHandOf = (key, hit = liveOf(key)) => (hit ? handOnItsWay(hit.s) : '') || (picks(key) || {}).byHand || (hit ? handOwed(hit.s) : '') || '';
  /** …and what stood before a plan that its agent went into BY ITSELF, once the program names the plan as the run's mode, as it does at the next message (`_beforePlan`, src/server/conversation-ops.js planBegan) → that mode; null: a press put it there, or nobody knows it */
  const beneathOf = (b) => (b && !b.laid && typeof b.mode === 'string' && b.mode && b.mode !== PLAN ? b.mode : null);
  /** A LEAD THAT IS IN PLAN is at a piece of work, and behind it its mode is what it was (`over`, below) → the steps of that one, [] where nobody knows it; null: it is in no plan. One that ended says it by its record; one that
   *  was started in its plan was in none before, and the mode saved beneath it is the one it goes on in */
  async function behindPlan(lead) {
    const hit = liveOf(lead), f = hit ? null : await kept(lead).catch(() => null); if (!(hit ? CEILING.inPlan(hit.s) : f && f.permission === PLAN)) return null;
    const itself = !!hit && hit.s._permissionMode !== PLAN, b = hit ? hit.s._beforePlan : f.beforePlan, was = (itself ? hit.s._permissionMode : (b && typeof b.mode === 'string' && b.mode) || (picks(lead) || {}).beneath) || null;   // (it went into it by itself: the run's own mode stands all the while)
    return (was && was !== PLAN && CEILING.stepsOfSession({ backend: agentOf(lead), _permissionMode: was, _toolPick: hit ? hit.s._toolPick : f.tools }, { fence: fenced })) || [];
  }
  /** the bounds of an opening and of a change: the lead's, and whoever acts. What it may do NOW: while it plans, by a press or by itself, that is a plan, whatever its mode lets run beside it, and whoever is opened then begins in no more */
  async function boundsFor(w, near = null) {
    const nowOf = async (key) => { const all = await stepsNow(key), hit = liveOf(key); return all && hit && CEILING.inPlan(hit.s) ? [CEILING.stepOf({ agent: agentOf(key), mode: PLAN, fence: fenced, bound: true })] : all; };
    const all = await Promise.all([...new Set([w.team.lead, w.me || near].filter(Boolean))].map(nowOf));
    return all.length && all.every(Boolean) ? all.flat() : null;
  }

  // ── WHAT A FOLDER BRINGS ALONG ──
  /** THE SETTINGS IN THAT FOLDER, FOR THIS PROGRAM, WHERE SOMEBODY OF ANOTHER ONE IN THE TEAM CAN CHANGE THEM WITH NOBODY ASKED → { line, others } | null: nothing to ask. Each program guards its own files alone (Codex's manual keeps
   *  `.codex` read-only and names no `.claude`; Claude's the other way round), so a team of one program is asked nothing; nor is one whose lead does everything unasked, unless its members shall ask before each step. Whoever is stopped
   *  counts too: it was there. `bounds`: the lead's steps. In which folder the others work is not looked at: that asks once more than it must, at the most */
  async function brings(T, agent, folder, bounds) {
    const tk = tasks(), team = tk.ledOf(T); if (!team || (team.limits.alone === 'lead' && !!bounds && bounds.every((s) => s && s.free.includes('all')))) return null;
    const there = [...(tk.get(T).sessions || []).filter((key) => agentOf(key) !== agent).map(async (key) => { const s = await stepsNow(key).catch(() => null); return !s || s.some((x) => x.free.length) ? agentOf(key) : null; }), ...owes(T).map(({ s }) => s.backend || 'claude').filter((a) => a !== agent)];
    const others = [...new Set((await Promise.all(there)).filter(Boolean))]; if (!others.length) return null;
    const line = await lineOf(agent, folder); return line && (line.how !== 'read' || line.is) ? { line, others } : null;
  }
  /** …and may it be opened with them: null | a refusal, and the person was asked. Judged behind the last wait, over the record as it stands */
  function settled(T, agent, found, by) {
    if (!found) return null; const { line, others } = found, team = tasks().ledOf(T);
    if (line.how !== 'read') return no('settings_unread', `${belt(line.file || line.folder, 300)} could not be read (${belt(line.why, 200)}). ${others.join(', ')} in this team can change what stands there without asking, so ${agent} is not started in that folder until it can be read`);
    return TR.sawSettings(team, agent, line.folder, line.is) ? null : ask({ T, team: tasks().get(T).title, by, what: 'settings', folder: line.folder, agent, line, others });
  }

  // ── THE ACTS ──
  /** WHAT A MEMBER IS FOR, AS ITS LEAD SAYS IT, in one line. It goes to the disk and onto every page of the person's, so a secret in it is masked here, before any of that: the one entry of these words */
  const partOf = (said) => mask(String(said == null ? '' : said).replace(/\s+/g, ' ').trim());
  /** `reach` of the verbs: who may do `act` to that member, asked again as they ask, which may be behind a wait of theirs. No `scopes`: they are a key's, and a refusal that hears of an empty list says which verb the owner shall add to it */
  const ctxOf = (caller, w, act, on, more = {}) => ({ caller: { ...caller, groups: [w.T], teamTitle: w.raw.title }, keyId: null, team: w.T, reach: () => { const a = allowed(caller, act, { on, T: w.T }); return a.ok ? { ok: true, by: 'opener' } : a; }, ...more });
  /** DID ITS PROGRAM TAKE THAT MODE? It says so a moment after the press (src/server/press-road.js pressMode) → 'runs' | 'refused' | 'waits': no word yet, it takes it later or not at all */
  async function took(s, mode) {
    let asked = false, gone = 0;
    for (let t = 0; ; t += TOOK_STEP_MS) {
      if (s._permissionMode === mode) return 'runs'; const waits = [...(s._pendingModeReqs || new Map()).values()].some((p) => p.mode === mode) || onItsWay(s, 'mode').includes(mode); if (waits) asked = true; else if (asked || ++gone > 1) return 'refused';   // (no note of it, twice: it never went)
      if (t >= tookMs) return 'waits'; await new Promise((r) => setTimeout(r, Math.min(TOOK_STEP_MS, tookMs)));
    }
  }

  async function open({ name, for: line, task: n = null, label: under = null, cwd = null, agent = null, model = null, effort = null, mode = null, account = null } = {}, caller, you = null) {   // `you`: { T, by, near } of the person's own press (openByYou)
    const named1 = { model, effort, mode };   // (as they were said: what the label gives takes their place further down)
    const may1 = (T = null) => (you ? youIn(you.T) : allowed(caller, 'open', T ? { T } : {})), who = () => (you ? TREE.YOU : w.me); let w = may1(); if (!w.ok) return w;
    const at0 = labels.forNew(w.T, who(), under, true); if (!at0.ok) return at0; if (n !== null) { const T = work(); if (!T) return noTasks(); const x = await T.taskFor(w.T, w.me, n); if (!x.ok) return x; if (line === null || line === undefined) line = x.name; }   // (what one is here for, where nobody said it: the first line of its task)
    const words = partOf(line), me1 = you ? you.near(w, at0.lid) : w.me; if (!you && !String(name || '').trim()) return no('name_missing', 'give the new member a name');
    if (!words) return no('for_missing', 'say with --for, in one line, what this member is for: the person reads it on the team\'s page, and the member is told it as its part');
    if (words.length > TR.WORDS_MAX) return no('for_too_long', `--for is one line of at most ${TR.WORDS_MAX} characters`);
    // …where the lead works: while it does not run, by what is kept of its end, for its members go on, and one with this right opens others then. What is not said is as it is for whoever ASKS: its own program, and its own folder
    const led = w.team.lead || (you && me1), lead = led ? liveOf(led) : null, was = lead || !led ? null : await kept(led).catch(() => null), home = lead ? lead.s.cwd : (was && !was.hostId && was.cwd) || null, program = agent || (me1 ? agentOf(me1) : programs()[0]), F = agentFacts(program);
    if (!F || !F.chat) return no('agent_unknown', `"${belt(program, 40)}" is no agent program that VibeSpace can open in a chat here`);
    // (a path that is not whole would be looked up in VibeSpace's own folder: it is refused here, before anything reads it)
    if (cwd !== null && !String(cwd).startsWith('/')) return no('bad_cwd', `--cwd is a full path, one that begins with "/", and "${belt(cwd, 300)}" is none: nothing was opened. Left out, the member works where you do`);
    const at = cwd || (me1 && (liveOf(me1) || {}).s?.cwd) || home || ''; if (you && !at) return no('no_folder', 'nobody of this team works in a folder that is known here: open its first one by hand, in the folder it shall work in'); let real = null, unread = null; try { real = await realpath(at); } catch (e) { if (!GONE.includes(e && e.code)) unread = String((e && e.code) || 'no answer'); }
    if (!real) return no('bad_cwd', unread ? `the folder ${belt(at, 300)} could not be read now (${belt(unread, 40)}), so nothing was opened: ask again in a moment, or name another` : `the folder ${belt(at, 300)} could not be found: name one that is there, by its full path`);
    const homeReal = home ? await realpath(home).catch(() => null) : null, found = you ? null : await brings(w.T, program, real, await boundsFor(w));
    const G = agentFacts(program) || F, paid = await G.accountType(account || G.accountId);   // (behind the look into the folder: the person may have set another account meanwhile)
    // …everything that was looked up may have taken a while: who may, in which mode the lead is, how many and what the person allows are asked again over what stands now, and from here to the create nothing waits. The create itself
    // does (the program's place, its settings, the account): a lead that may do less by then is met behind it, by `tighten`
    w = may1(w.T); if (!w.ok) return w; const leadsNear = !!you && !!me1 && !!standsAt(w, me1).leads, bounds = await boundsFor(w, leadsNear ? me1 : null); w = may1(w.T); if (!w.ok) return w;
    if (!account && (agentFacts(program) || G).accountId !== G.accountId) return no('not_ready', 'the account that the settings give was changed at this moment: nothing was opened, ask again');
    const place = labels.forNew(w.T, who(), under, true); if (!place.ok) return place; const lid = place.lid, L = values.layer(w.T, { lid });   // (behind every wait: that label may have gone, another one leads it, or it says less)
    const lay = L.models || L.effort ? OPENING.layerFits({ agent: program, model, effort, layer: L, rows: G.rows, takesOf: G.takesOf, fixedOf: G.fixedOf, runsOn: G.model || null }) : { ok: true, model, effort }; if (!lay.ok) return lay; model = lay.model || null; effort = lay.effort || null;
    const runsOn = model || G.model || null, v = OPENING.opening({ limits: w.team.limits, agent: program, model: runsOn, effort, account: { named: !!account, type: paid, pool: !!G.isPool && G.isPool(account || G.accountId), pays: payOf(w.T, program, you ? null : me1) }, members: taken(w), rows: G.rows, takes: G.takesOf(runsOn), fixed: G.fixedOf(runsOn) });
    if (!v.ok) return OPENING.withDoor(v, w.T, program);   // (…with the address of the setting that said no)
    const noLead = !!you && !w.team.lead && !leadsNear, c = noLead && w.team.limits.alone !== 'ask' && !L.mode ? { ok: true, word: null, mode: null, pick: null } : modeUnder({ agent: program, want: mode, bounds: noLead ? [L.mode ? CEILING.stepOf({ agent: MODES_OF, mode: L.mode.v, bound: true }) : CEILING.ASK] : bounds, alone: w.team.limits.alone, fence: fenced }, L); if (!c.ok) return c;   // (the person opens one in a team that nobody leads: in the mode that their settings give, or that its label lets it)
    // …the person is asked last, for what no other limit stands against, and for both at once. (Where another one leads by now the folder of the one before is nobody's leave)
    const by = { key: w.me, name: w.me ? nameNow(w.me) : null }, asked = you ? [] : [OPENING.folderFits({ cwd: real, home: sameConversation(w.team.lead, led) ? homeReal : null, allowed: w.team.folders, free: !!bounds && bounds.every((s) => s.free.includes('all')) }) ? null : ask({ T: w.T, team: w.raw.title, by, what: 'folder', folder: real }), settled(w.T, program, found, by)].filter(Boolean);
    if (asked.length) return { ...asked[0], ...(asked[1] ? { why: `${asked[0].why}. Beside that: ${asked[1].why}`, also: asked[1].code } : {}) };
    const mine = { T: w.T, webuiId: null }, on = account || G.accountId || ''; coming.add(mine); let stays = false;   // (`on`: the account that was judged. The create reads the settings once more, behind waits of its own, and starts nobody on another one)
    try {
      const r = await TRAIL.saying({ under: [...modesOver(w), ...mayBy(w, 'open')] }, () => verbs['conversations.open']({ cwd: real, backend: program, mode: 'chat', ...(name ? { name: String(name).trim() } : {}), ...(model ? { model } : {}), ...(v.effort ? { effort: v.effort } : {}), ...(c.mode ? { permission: c.mode } : {}), task: w.T, ...(account ? { pool: account } : {}) },
        ctxOf(caller, w, 'open', null, { ...(you ? { press: you.by } : {}), says: { for: words, ...(c.word ? { mode: c.word } : {}), ...(lid ? { lid } : {}), ...(you ? {} : { picks: { ...(named1.model ? { model } : {}), ...(named1.effort && v.effort ? { effort: v.effort } : {}), ...(named1.mode && claudeWord(c.word) ? { mode: c.word } : {}) } }) /* (what was named is picked for it, as with `set`; what its label gave it is no pick) */ }, pick: c.pick, modeNamed: false, mayFolder: !!found, judgedOn: on === 'subscription' ? '' : on, opened: (id) => { mine.webuiId = id; }, keeps: () => { stays = true; }, over: () => { coming.delete(mine); } })));
      if (!r || !r.ok) return r || no('failed', 'the opening gave no answer');
      log(`${w.T}: ${w.me || 'the person'} opened ${r.sessionKey || `webui:${r.sessionId}`} (${program}, ${c.word})`);
      const given = n === null ? null : await work().act(w.T, w.me, 'give', { ids: n, to: r.sessionKey || `webui:${r.sessionId}`, wake: true });   // (it is open by now: a task that could not be given is said, and the member stands)
      const left = folderOf(r.sessionId);   // row B-d4c0: nobody has said yes to what its folder brings
      return { ok: true, sessionId: r.sessionId, sessionKey: r.sessionKey || null, pending: !!r.pending, ...(given ? (given.ok ? { task: String(n), ...(given.told && given.told.woke ? { woke: true } : {}), ...(given.told && given.told.untold ? { untold: given.told.untold } : {}) } : { task: String(n), taskNot: given.why }) : {}), ...(left ? { folder: left } : {}), name: String(name || '').trim(), agent: program, cwd: real, model: runsOn, effort: v.effort || null, mode: c.word, ...(lid ? { label: belt((labels.shown(w.T) || []).find((l) => l.id === lid)?.name || '', 60) } : {}), ...(c.picked ? { modePicked: true } : {}), ...(v.effortPicked ? { effortPicked: true } : {}), ...(r.notOnDisk ? { notOnDisk: true } : {}) };
    } finally { if (!stays) coming.delete(mine); }
  }

  /** THE PERSON OPENS ONE, with what it shall do first (the team's page, «Open a new one»): in the program and the folder of whoever leads there, in the widest mode that one lets its members have, under what the label and the person's limits say. `text` is its first task, and reaches it as words typed in its chat (`says`).
   *  Nobody is asked anything, for it is the person who presses; and no name is given to it, so it is called after what it does, as any chat. → { ok, key, name, task } ; a task that could not be given is said, and the chat stands */
  async function openByYou(T, { label: lid = null, text = '' } = {}, { by = 'human:local', says = null } = {}) {
    const first = nameOfTask(text); if (!first) return no('text_missing', 'say what it shall do first'); if (!work()) return noTasks(); const fits = await work().mayNew(T, { text, lid }); if (!fits.ok) return fits;   // (first: behind it a chat stands, and what the person wrote would be nowhere)
    const near = (w, at) => { const l = at && (labels.shown(T) || []).find((x) => x.id === at); return (l && l.lead) || w.team.lead || w.here.find((k) => liveOf(k)) || w.here[0] || null; };
    const r = await open({ for: first.slice(0, TR.WORDS_MAX), label: lid === null ? 'none' : lid }, { sessionKey: null, name: 'the user' }, { T, by, near }); if (!r.ok) return r;
    const w = youIn(T), key = r.sessionKey && w.ok && w.here.some((k) => sameConversation(k, r.sessionKey)) ? r.sessionKey : null, t = await work().act(T, TREE.YOU, 'new', { text, ...(key ? { to: key } : { lid, why: `it is for "${belt(first, 60)}", which the user opened just now` }), says });
    return { ok: true, key: key || `webui:${r.sessionId}`, sessionId: r.sessionId, name: belt(first, 60), ...(r.label ? { label: r.label } : {}), ...(t.ok ? { task: t.id, ...(key ? {} : { taskWaits: true }), ...(t.told && t.told.untold ? { untold: t.told.untold } : {}) } : { taskNot: t.why }), ...(r.folder ? { folder: r.folder } : {}), ...(r.notOnDisk ? { notOnDisk: true } : {}) };
  }

  /** THE PERSON PUTS ONE THAT IS THERE INTO THE TEAM: onto its list, under that label. It goes on with its work, and keeps what the person picked for it (src/server/team-values.js cameIn) */
  async function takeInByYou(T, { member = '', label: lid = null, why = '' } = {}) {
    const w = youIn(T); if (!w.ok) return w; const key = typeof member === 'string' && /^[a-z][a-z0-9-]*:[^:]/.test(member) ? member : null; if (!key) return no('bad_args', 'say which conversation, by its key'); if (w.here.some((k) => sameConversation(k, key))) return no('in_it_already', `${called(key)} is in this team already`);
    const other = tasks().teamsWith(key)[0]; if (other) return no('in_another_team', `${belt(nameNow(key) || key, 80)} is in another team, and one conversation is in one team`); const place = labels.forNew(T, TREE.YOU, lid === null ? 'none' : lid, true); if (!place.ok) return place;
    if (taken(w) >= w.team.limits.most) return OPENING.withDoor(no('team_full', `you allow at most ${w.team.limits.most} members in this team, and ${taken(w)} are there: archive one first, or set more`), T, agentOf(key));
    try { TRAIL.saying(reason(why), () => w.tk.bind(T, key)); }   // (what comes with that, its picks and its mode: `cameIn`)
    catch (e) { return no((e && e.code) || 'failed', String((e && e.message) || 'it could not be put there').slice(0, 300)); }
    const moved = place.lid ? await labels.move(T, TREE.YOU, { keys: [key], to: place.lid, why }) : { ok: true }; return { ok: true, key, name: belt(nameNow(key) || key, 80), ...(moved.ok ? (moved.label ? { label: belt(moved.label.name, 60) } : {}) : { labelNot: moved.why }), ...((await w.tk.persisted()) ? {} : { notOnDisk: true }) };
  }

  /** the member a verb is about, for whoever may do `act` to it → { ok, w, key } | a refusal */
  function target(caller, word, act) {
    const w = where(caller); if (!w.ok) return w;
    const m = memberOf(w, word); if (!m.ok) return m;
    const a = allowed(caller, act, { on: m.key, T: w.T }); return a.ok ? { ok: true, w: a, key: m.key } : a;
  }

  async function stop({ member, turn = false, force = false } = {}, caller) {
    const t = target(caller, member, 'end'); if (!t.ok) return t;
    const hit = liveOf(t.key); if (!hit) return no('not_running', `${called(t.key)} does not run: there is nothing to stop`);
    if (turn) { const r = await press({ type: 'interrupt', sessionId: hit.id }); return r.ok ? { ok: true, target: t.key, turn: true } : r; }
    const r = await verbs['conversations.end']({ target: hit.id, ...(force ? { force: true } : {}) }, ctxOf(caller, t.w, 'end', t.key)); if (r && r.ok) log(`${t.w.T}: ${t.w.me} stopped ${t.key}`);
    return owesAnswer(r, t.w, t.key);
  }

  /** …and one that is put off (piece 3 of spending; src/server/team-hold.js): it starts nothing by itself until its hour, until `resume`, or until the user writes to it */
  /** WHAT THE TEAM SPENT, by member, by what began it, by task, account, model and day (piece 5 of spending; src/server/team-spent.js) */
  const sums = SPENT.create({ where, memberOf, nameOf: (key) => belt(nameNow(key) || key, 80), conversationOf, logOf: turnLog, accountWord: (id) => (roomOf.accountWord ? roomOf.accountWord(id) : { id }), belt, when, zone, log });
  const held = HOLD.create({ target, liveOf, called, belt, mask, holds, roomOf, when, zoneMin, keepsStill, tell, note, book: (T, line) => { const tk = tasks(); if (tk) tk.addProgress(T, line); }, leadOf: (T) => { const l = tasks() && tasks().ledOf(T); return (l && l.lead) || null; }, conversationOf, log });

  async function resume({ member } = {}, caller) {
    const t = target(caller, member, 'end'); if (!t.ok) return t; const T = t.w.T, off = await held.lifted(t); if (off && off !== true) return off; const lifted = off ? { lifted: true } : {};
    if (liveOf(t.key)) return { ok: true, already: true, sessionKey: t.key, ...lifted };
    let ran = null;
    const judge = async ({ ranIn, saved, hostId = null, cwd = null }) => { const a = allowed(caller, 'end', { on: t.key, T }); if (!a.ok) return a; const r = await started(t.key, { ranIn, saved, hostId, cwd, T, by: a.me }), is = allowed(caller, 'end', { on: t.key, T }); return is.ok ? r : is; };   // (…and once more behind what was read for it: a right that was taken back meanwhile starts nobody)
    const r = await verbs['conversations.resume']({ target: t.key }, ctxOf(caller, t.w, 'end', t.key, {
      reopenMode: async (f) => (ran = await judge(f)),
      // its turn in the hub's line has come, and minutes may have passed
      still: async (f) => { const now = await judge({ ...f, hostId: null }); return !now.ok ? now : ran && now.mode === ran.mode && JSON.stringify(now.pick) === JSON.stringify(ran.pick) ? null : no('mode_moved', 'it would come back in another permission mode than when this was asked for: ask again'); },
    })), left = r && r.ok && r.sessionId ? folderOf(r.sessionId) : null; return left ? { ...r, folder: left, ...lifted } : r && off ? { ...r, ...lifted } : r;
  }

  /** `with-questions`: what it has open is closed with it, unanswered (src/server/team-questions.js closeWith), which whoever leads may say and nobody else, asked again as it is done; the answer says what it was, also where the archive itself came no further */
  async function archive({ member, force = false, 'with-questions': along = false } = {}, caller) {
    const t = target(caller, member, 'end'); if (!t.ok) return t; const may = along ? asLead(caller) : t; if (!may.ok) return may;
    const had = work() && work().standing(t.w.T, t.key), left = had ? [...had.hand, ...had.line].map(taskSaid) : [];   // (what it has goes back to whoever leads, as it leaves the team)
    const shut = { questions: [], cards: [] }, name = nameNow(t.key), closeAsks = (ids) => { const c = asLead(caller).ok ? questions().closeWith(t.w.T, t.w.me, t.key, ids, name) : { changed: [], decisions: [], questions: [], cards: [] }; shut.questions.push(...c.questions); shut.cards.push(...c.cards); return c; };
    const r = await verbs['conversations.archive']({ target: t.key, ...(force ? { force: true } : {}), ...(along ? { resolveAsks: true } : {}) }, ctxOf(caller, t.w, 'end', t.key, along ? { closeAsks } : {})); if (r && r.ok) log(`${t.w.T}: ${t.w.me} archived ${t.key}`);
    const closed = { ...(shut.questions.length ? { questions: shut.questions } : {}), ...(shut.cards.length ? { cards: shut.cards } : {}) };
    return { ...owesAnswer(r, t.w, t.key, along ? null : conversationOf(t.key)), ...closed, ...(r && r.ok && left.length ? { left } : {}), ...(Object.keys(closed).length ? await questions().written() : {}) };
  }

  /** WHAT IS SAID OF A MEMBER, WHAT IT IS TOLD BY ITSELF, AND WHAT IT RUNS IN. The words are one right, the team's material another (src/server/team-tells.js), the model, the effort and the mode a third. All that was asked for is judged before any of it is done, and once more before each part: a change waits
   *  for what was typed before it, and the person may have taken the right back meanwhile. What waits for nothing goes first: the choice of the material, or a later one of the person's would be written over by the older word. Where a later part fails, `did` names what stands. `waits`: its program has not said yet that it runs in that mode, so the team's record does not
   *  name it: if it takes it later, its own record says so, and that is what its next start goes by (comesBackIn) */
  /** WHAT A LAYER SETS: `--label <label>`, or `--team` for the whole team. «follow» takes back what was said there from the same place */
  async function setLayer({ label, model, models, effort, mode, context, below, many, day, why = '' }, caller) {
    const w = allowed0(caller); if (!w.ok) return w; const bad = (x) => no('bad_args', `${x}: nothing was set`), put = {}, back = (v) => String(v).trim().toLowerCase() === FOLLOW; if (model !== null) return bad('a layer has --models, and the first of them is what a new one gets; one conversation has --model');
    if (mode !== null) put.mode = back(mode) ? null : mode; if (effort !== null) put.effort = back(effort) ? null : effort; if (models !== null) put.models = back(models) ? null : models.split(',').map((m) => m.trim()).filter(Boolean);
    if (below !== null) { const b = String(below).trim().toLowerCase(); if (!['yes', 'no', FOLLOW].includes(b)) return bad('--below is yes, no or follow'); put.below = b === FOLLOW ? null : b === 'yes'; }
    if (day !== null) { const n = String(day).trim().toLowerCase().replace(/\s*%$/, ''); if (!/^(\d{1,3}(\.\d+)?|none)$/.test(n) && n !== FOLLOW) return bad('--day is percent of a week of all accounts, as 5 or 2.5, none or follow'); put.money = n === FOLLOW ? null : n === 'none' ? 'none' : Number(n); }
    if (many !== null) { const n = String(many).trim().toLowerCase(); if (!/^(\d{1,3}|none)$/.test(n) && n !== FOLLOW) return bad('--many is a whole number up to 999, none or follow'); put.many = n === FOLLOW ? null : n === 'none' ? 'none' : Number(n); }
    if (context !== null) { if (back(context)) put.told = null; else { const m = tells.meant(w, context); if (!m.ok) return m; put.told = !m.choice ? 'all' : m.choice.off ? 'off' : m.choice.only; } }
    const r = await values.set(w.T, w.me, { label, values: put, why }); return r.ok ? { ...r, label: r.label ? belt(r.label.name, 60) : null, said: r.said.map((x) => ({ k: x.k, v: x.v === null ? null : belt(valueSaid(x.k, x.v), 300), holds: x.holds === null ? null : belt(valueSaid(x.k, x.holds), 300) })), ...(r.moved ? { moved: r.moved.map((m) => ({ ...m, name: belt(nameNow(m.key) || m.key, 80) })) } : {}) } : r;
  }
  /** …by whoever leads, in a chat: a layer's mode hangs on what its lead may do itself */
  const allowed0 = (caller) => { const w = where(caller); return !w.ok || !inTerminal(w.team.lead) ? w : no('lead_in_terminal', LEAD_IN_TERMINAL); };
  /** A LAYER'S MODES ARE CALLED AS CLAUDE CALLS THEM (src/team-tree.js MODES): a pick by another program's word stands in the member's row alone */
  const claudeWord = (w) => (VAL_MODES.includes(w) ? w : null);
  /** WHAT WAS PICKED FOR ONE IS TAKEN BACK («follow»): it has again what its layer says, or what it ran in before. What else was said with it is done first */
  async function setBack({ member, follows, rest, why }, caller) {
    const but = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, follows.includes(k) ? null : v])); let did = {}; if (Object.values(but).some((v) => v !== null)) { const r = await set({ member, ...but, why }, caller); if (!r.ok) return r; did = r; }
    const t = target(caller, member, 'set'); if (!t.ok) return t; const { key } = t, T = t.w.T, hit = liveOf(key); for (const k of follows) { const own = values.ownOf(T, key, k); if (own && own.by === 'you') return no('set_by_person', `the person picked the ${k === 'mode' ? 'permission mode' : k} of ${called(key)}, and that stands. ${ASK_BACK}`); if (!own && k !== 'mode') return no('nothing_set', `no ${k} was picked for ${called(key)} alone: it follows its label, or the whole team, already`); }
    if (follows.includes('mode')) { const bounds = await boundsFor(t.w), c = modeUnder({ agent: agentOf(key), want: null, bounds, alone: t.w.team.limits.alone, fence: fenced }, values.layer(T, { key })); if (!c.ok) return c; const r = await set({ member, mode: c.word, why }, caller); if (!r.ok) return r; did = { ...did, ...r }; }
    const w = allowed(caller, 'set', { on: key, T }); if (!w.ok) return w; const back = values.pick(T, w.me, key, Object.fromEntries(follows.map((k) => [k, null])), { under: mayBy(w, 'set', key), why }); if (!back.ok) return back; const moved = (await values.follow(T)).find((m) => sameConversation(m.key, key)) || {};
    return { ...did, ok: true, target: key, follows, ...(moved.model ? { model: moved.model } : {}), ...(moved.effort !== undefined ? { effort: moved.effort || 'default' } : {}), ...(!hit && follows.some((k) => k !== 'mode') ? { next: true } : {}), ...((await w.tk.persisted()) ? {} : { notOnDisk: true }) };
  }
  async function set({ member = '', for: line = null, name = null, model = null, effort = null, mode = null, context = null, label = null, team = false, models = null, below = null, many = null, day = null, why = '' } = {}, caller) {
    if (label !== null || team) return member ? no('bad_args', 'a layer and a member are set each by itself: nothing was set') : label !== null && team ? no('bad_args', '--label and --team are two layers: say one') : line !== null || name !== null ? no('bad_args', 'a label is named, and said what it is for, with: vibespace-team label rename') : setLayer({ label, model, models, effort, mode, context, below, many, day, why }, caller);
    if (models !== null || below !== null || many !== null || day !== null) return no('bad_args', '--models, --many, --day and --below are of a layer: say --label <label> or --team with them'); const follows = Object.entries({ model, effort, mode }).filter(([, v]) => v !== null && String(v).trim().toLowerCase() === FOLLOW).map(([k]) => k); if (follows.length) return setBack({ member, follows, rest: { for: line, name, model, effort, mode, context }, why }, caller);
    const words = line === null ? null : partOf(line), says = line !== null || name !== null, runs = !!(model || effort || mode); if (!says && !runs && context === null) return no('nothing_to_set', 'say what to change: --for, --name, --model, --effort, --mode or --context');
    if (words === '') return no('for_missing', 'what a member is for is one line with words in it'); if (words && words.length > TR.WORDS_MAX) return no('for_too_long', `--for is one line of at most ${TR.WORDS_MAX} characters`);
    if (name !== null && !String(name).trim()) return no('name_missing', 'a name is at least one character');
    const acts = [says && 'words', runs && 'set', context !== null && 'context'].filter(Boolean), first = target(caller, member, acts[0]); if (!first.ok) return first; const key = first.key, T = first.w.T, agent = agentOf(key);
    const still = () => { const all = acts.map((act) => allowed(caller, act, { on: key, T })); return all.find((a) => !a.ok) || all[0]; };
    let w = still(); if (!w.ok) return w; const material = context === null ? null : tells.meant(w, context); if (material && !material.ok) return material;
    const bounds = mode ? await boundsFor(w) : null; w = still(); if (!w.ok) return w;
    const hit = liveOf(key), did = {}, part = (r) => ({ ...r, ...(Object.keys(did).length ? { did, why: `${r.why}. What was done before that stands` } : {}) });
    if (!hit && (model || effort || name !== null)) return no('not_running', `${called(key)} does not run, and its ${name !== null ? 'name' : model ? 'model' : 'effort'} is changed only while it does: bring it back first`);
    // …the mode
    const byPerson = () => { const byHand = byHandOf(key, hit); return byHand ? no('set_by_person', `the person picked the permission mode of ${called(key)} by hand (${byHand}), and that stands. ${ASK_BACK}`) : null; };
    let c = null; if (mode) {
      const p = byPerson(); if (p) return p;
      c = modeUnder({ agent, want: mode, bounds, alone: w.team.limits.alone, fence: fenced }, values.layer(T, { key })); if (!c.ok) return c;
      if (hit && c.pick && JSON.stringify(c.pick) !== JSON.stringify(hit.s._toolPick || null)) return no('mode_at_start', `"${c.word}" is taken only as ${called(key)} starts: stop it, set the mode, bring it back`);
    }
    // …the model and the effort, by the person's limits; a model that the person locked in its window stands, as the mode does
    const picked = () => { const k = Object.entries({ model, effort }).filter(([, v]) => v).map(([x]) => x).find((x) => (values.ownOf(T, key, x) || {}).by === 'you'); return k ? no('set_by_person', `the person picked the ${k} of ${called(key)}, and that stands. ${ASK_BACK}`) : null; };
    const locked = () => (!model || hit.s._modelLocked !== true ? picked() : no('set_by_person', `the person locked the model of ${called(key)} in its window${hit.s._lockedModel ? ` (${belt(hit.s._lockedModel, 80)})` : ''}, and that stands. ${ASK_BACK}`)); const lock = locked(); if (lock) return part(lock);
    const F = model || effort ? agentFacts(agent) : null, runsOn = F && (model || modelOf(hit.s)), takes = F && F.takesOf(runsOn), fixed = F && F.fixedOf(runsOn), asked = F && (effort || hit.s._effort || null);
    const fits = () => { const L = F ? values.layer(T, { key }) : {}, lay = F && ((model && L.models) || (effort && L.effort)) ? OPENING.layerFits({ agent, model, effort, layer: { ...(model && L.models ? { models: L.models } : {}), ...(L.effort ? { effort: L.effort } : {}) }, rows: F.rows, takesOf: F.takesOf, fixedOf: F.fixedOf, runsOn }) : { ok: true }; return lay.ok ? fits0() : lay; };
    const fits0 = () => (!F ? { ok: true } : model ? OPENING.opening({ limits: w.team.limits, agent, model, effort: asked, rows: F.rows, takes, fixed }) : OPENING.effortFits(TR.agentLimits(w.team.limits, agent), agent, asked, { takes, fixed }));
    let v = fits(); if (!v.ok) return OPENING.withDoor(v, w.T, agent); const again = () => { w = still(); if (!w.ok) return w; v = fits(); return v.ok ? locked() : v; };   // (…and the person may have locked it since)
    // …it may have waited behind a message, and its lead may do less by then, or the person picked one there
    const holds = async () => { const n = still(); if (!n.ok) return n; const b = await boundsFor(n), m = still(); if (!m.ok) return m; const x = modeUnder({ agent, want: mode, bounds: b, alone: m.team.limits.alone, fence: fenced }, values.layer(T, { key })); return byPerson() || (!x.ok ? x : x.mode !== c.mode ? no('mode_moved', 'it would run in another permission mode than when this was asked for: ask again') : null); };
    if (material) did.context = tells.choose(w, key, material);
    if (mode) {
      if (hit) { const r = await TRAIL.saying({ under: [...modesOver(w), ...mayBy(w, 'set', key)] }, () => press({ type: 'set-permission-mode', sessionId: hit.id, mode: c.mode }, { holds })), how = r.ok ? await took(hit.s, c.mode) : null; if (!r.ok) return part(r); if (how === 'waits') did.waits = true;
        if (how === 'refused') return part(no('mode_not_taken', `the program of ${called(key)} did not take "${c.word}": it goes on ${hit.s._permissionMode ? `in "${hit.s._permissionMode}"` : 'in the mode it was in'}, as before. Stop it, set the mode, bring it back`));
        const n = still(); if (!n.ok) { did.mode = c.word; return { ...n, did, why: `the mode was changed, and the team's record does not say so. Then: ${n.why}` }; } w = n; }   // (its program took a while: the right may be gone by now, or the member)
      let ran = null; if (!hit) { const f = await kept(key).catch(() => null), n = still(); if (!n.ok) return part(n); w = n; ran = ranAs(f); }
      if (!did.waits) w.tk.writeLed(T, 'a member\'s permission mode', (led) => TR.withMember(led, key, { mode: c.word }, Date.now()));
      if (!hit) MODES.noteNext(conversationOf(key), c.mode, { ran, under: [...modesOver(w), ...mayBy(w, 'set', key)] });   // (it does not run, so no program says yes to it: whoever gives it that mode is said here, once the record has it)
      did.mode = c.word; if (!hit) did.next = true;
    }
    if (F) { const n = again(); if (n) return part(n); }
    const was = F ? { ...(model && runsOn !== null && modelOf(hit.s) ? { model: modelOf(hit.s) } : {}), ...(effort ? { effort: hit.s._effort || '' } : {}) } : {};   // (what it runs in until now: it comes back with «follow»)
    if (model) { const r = await press({ type: 'set-model', sessionId: hit.id, model }, { holds: () => again() }); if (!r.ok) return part(r); did.model = model; const n = again(); if (n) return part(n); }
    const level = v.effort || null; if (level && level !== (hit.s._effort || null)) { const r = await press({ type: 'set-effort', sessionId: hit.id, effort: level }, { holds: () => again() }); if (!r.ok) return part(r); did.effort = level; } else if (effort) did.effort = effort;
    if (did.model || did.effort || did.mode) { const own = Object.fromEntries(['mode', 'model', 'effort'].filter((k) => did[k] && { mode, model, effort }[k]).map((k) => [k, k === 'mode' ? claudeWord(did.mode) : did[k]]).filter(([, v]) => v)); if (Object.keys(own).length) values.pick(T, w.me, key, own, { under: mayBy(w, 'set', key), why, was }); }
    if (says) { w = still(); if (!w.ok) return part(w); }
    if (words) { w.tk.writeLed(T, 'the words about a member', (led) => TR.withMember(led, key, { for: words }, Date.now())); did.for = words; }
    if (name !== null) { const r = (await verbs['conversations.rename']({ target: hit.id, name }, ctxOf(caller, w, 'words', key))) || no('failed', 'the rename gave no answer'); if (!r.ok) return part(r); did.name = r.name; }
    const landed = mode || words || material ? await w.tk.persisted() : true; return { ok: true, target: key, ...did, ...(landed ? {} : { notOnDisk: true }) };
  }

  /** DOES THE MODE THAT THE TEAM GAVE ONE COUNT FOR ITS NEXT START: given after that run had ended, or while it ran and its program did not take it (`modeStill`), as long as that run stayed in the one it was in */
  const countsNext = (row, ended, ran) => row.modeAt >= ended || (!!row.modeStill && row.modeStill === (ran || 'default'));
  /** in which mode one ran last, by what is kept of its end → null: nobody knows, or it ran in a terminal */
  const ranAs = (f) => (f && f.mode !== 'terminal' && typeof f.permission === 'string' ? f.permission : null);
  /** THE PERSON GIVES A PERMISSION MODE THAT THEY PICKED FOR ONE BY HAND BACK TO WHOEVER LEADS (主开发 r20059): it goes on at once in the one that the team had given it, else in the widest that its lead and its label let it, and that is nobody's pick by hand. One that does not run, or whose sandbox goes with a start
   *  alone, has it from its next start on */
  async function modeBack(T, key, why = '') {   // (nobody leads: its label says how far, and where that says nothing it asks before each step)
    const own = values.ownOf(T, key, 'mode'), theirs = !!own && own.by === TREE.YOU; if (!theirs && !byHandOf(key)) return no('nothing_set', `the person picked no permission mode for ${called(key)}: that is the word of whoever leads already`); await askFence();
    const w0 = youIn(T), led = w0.ok ? await boundsFor(w0) : null, w = youIn(T); if (!w.ok) return w; const agent = agentOf(key), L0 = values.layer(T, { key }), bounds = w.team.lead ? led : L0.mode ? [CEILING.stepOf({ agent: MODES_OF, mode: L0.mode.v, bound: true })] : [CEILING.ASK], had = (w.team.members.find((m) => sameConversation(m.key, key)) || {}).mode || null, under1 = (want) => modeUnder({ agent, want, bounds, alone: w.team.limits.alone, fence: fenced }, values.layer(T, { key }));
    let c = had ? under1(had) : null; if (!c || !c.ok) c = under1(null); if (!c.ok) return c; const f = await kept(key).catch(() => null), hit = liveOf(key), now = !!hit && !(c.pick && JSON.stringify(c.pick) !== JSON.stringify(hit.s._toolPick || null));
    if (letGo(key, hit && hit.s) === false) return no('not_saved', 'that the person gives it back could not be saved just now: nothing was changed, press again'); const under = w.team.lead ? [K.mode(conversationOf(w.team.lead))] : [];
    let how = null; if (now) { const r = await TRAIL.saying({ ...reason(why), under }, () => press({ type: 'set-permission-mode', sessionId: hit.id, mode: c.mode })); how = r.ok ? await took(hit.s, c.mode) : 'refused'; } const runsOn1 = how === 'refused';   // (that it is given back stands by now: its program did not take it, or the press did not go, so it has that mode from its next start on, as one that does not run)
    if (!now || runsOn1) MODES.noteNext(conversationOf(key), c.mode, { ran: runsOn1 ? hit.s._permissionMode || null : ranAs(f), under });
    w.tk.writeLed(T, 'a member\'s permission mode', (led) => TR.withMember(led, key, { mode: c.word, ...(runsOn1 ? { modeStill: hit.s._permissionMode || 'default' } : {}) }, Date.now())); if (theirs) values.pick(T, TREE.YOU, key, { mode: null }, { why }); return { ok: true, mode: c.word, ...(now && !runsOn1 ? {} : { next: true }), ...(runsOn1 ? { runsIn: hit.s._permissionMode || 'default' } : how === 'waits' ? { waits: true } : {}), ...((await w.tk.persisted()) ? {} : { notOnDisk: true }) };
  }
  /** SOMETHING FOR THE PERSON, said in the room of the whole team or in a group of its members. The right to speak first is judged where the line is written; whom the person wrote to may answer without it */
  async function report({ to = null, text = '', files = [] } = {}, caller) {
    const w = where(caller); if (!w.ok) return w;
    if (!String(to || '').trim()) return no('bad_args', 'say where: "team" is the room of the whole team, "user" the user alone, or a group of its members by its id or its name (vibespace-msg groups)');
    if (!String(text).trim()) return no('bad_args', 'the report has no words in it: nothing was sent');
    const hit = liveOf(w.me), r = await theirs(() => say({ from: conversationOf(w.me), to, text, files, host: caller.job ? null : (hit && hit.s.host) || null /* a job runs on the hub's own machine, wherever its conversation is (./job-where.js) */, ...(caller.job ? { job: caller.job } : {}) }));
    return r.ok ? { ok: true, group: { id: r.group.id, name: belt(r.group.name, 200), ...(r.group.team ? { team: true } : r.group.alone ? { alone: true } : {}) }, at: r.message.at, ...(r.brought ? { brought: true } : {}), ...(files.length ? { files: files.length } : {}), ...((r.masked || []).length ? { masked: r.masked.length } : {}) } : theirNo(r);
  }
  /** …asked of them: while a file of theirs is not read they throw that by name, and it is a refusal like any other */
  const theirs = async (ask) => { try { return (await ask()) || {}; } catch (e) { if (e && e.paused) return { ok: false, code: e.code, error: e.message }; throw e; } };
  /** A MEMBER'S QUESTION, ANSWERED OR PASSED ON TO THE PERSON (src/server/team-questions.js). Whoever leads does it, and nobody by a right: it is the lead's own word that the member waits for. A lead in a terminal may, for nothing of a mode hangs on it */
  const asLead = (caller) => { const w = where(caller); return !w.ok || w.me === w.team.lead || standsAt(w).leads ? w :   // (…of its own people alone: src/server/team-questions.js asks whose the question is)
    no(w.team.lead ? 'no_right' : 'nobody_leads', w.team.lead ? `the questions of a member are its lead's to answer: ${called(w.team.lead)}` : 'nobody leads this team now: its questions are before the person', { ask: w.team.lead }); };
  const ofProgram = (question) => /^\s*#?perm-/i.test(String(question)), idIn = (question) => String(question).trim().replace(/^#/, '');   // (what a member's program waits for, and no question that it filed itself: src/server/team-approvals.js)
  async function answer({ question = '', text = '', 'no-wake': quiet = false } = {}, caller) { const w = asLead(caller); return !w.ok ? w : ofProgram(question) ? APPROVALS.current().answer(w.T, w.me, { question: idIn(question), text, answers: true }) : questions().answer(w.T, w.me, { question, text, quiet }); }
  async function pass({ question = '', text = null } = {}, caller) { const w = asLead(caller); return !w.ok ? w : ofProgram(question) ? APPROVALS.current().pass(w.T, w.me, { question: idIn(question), text }) : questions().pass(w.T, w.me, { question, text }); }
  /** A STEP THAT A MEMBER'S PROGRAM ASKS ABOUT, allowed this once or not. Whoever leads says it for what it would do itself with nobody asked: the rule is src/team-approval.js's, judged anew here and now */
  const permit = (yes) => async ({ question = '', text = null } = {}, caller) => { const w = asLead(caller); return !w.ok ? w : ofProgram(question) ? APPROVALS.current().answer(w.T, w.me, { question: idIn(question), yes, text }) : no('bad_args', 'say which request: its id begins with perm- (vibespace-team show has them)'); }, allow = permit(true), deny = permit(false);
  /** …and what keeps a member from being ended or put away: a question of it that lies with whoever leads, by its id and the command that answers it. Its words are not in the sentence: a refusal stays in a conversation after the member's chat is cleared */
  function owesAnswer(r, w, key, away = null) {
    if (!r || r.ok || !['asks_open', 'subject_busy'].includes(r.code)) return r; const all = questions().open(w.T, key, false) || [], its = all.filter((q) => q.with === 'lead'), ways = [];
    if (its.length) ways.push(`${its.length === 1 ? 'A question of it waits' : `${its.length} questions of it wait`} for whoever leads: ${its.map((q) => q.id).join(', ')} (vibespace-team show has the words). Answer it first: vibespace-team answer ${its[0].id} "..."`); else if (all.length) ways.push('vibespace-team show has the words');
    if (away && r.code === 'asks_open') ways.push(`${w.me === w.team.lead ? 'Or' : 'Whoever leads may'} put it away with what it has open: vibespace-team archive ${away} --with-questions. That closes it unanswered, with the lead's name on the record, and says what it was`);   // (`away`: how it is named there)
    return ways.length ? { ...r, why: [r.why, ...ways].join('. ') } : r;
  }
  // ── WORDS (src/team-introduction.js names them) ──
  /** TO WHOEVER LEADS NEXT ABOVE (`up`; of the team's lead that is the user), TO A MEMBER, OR TO ALL UNDER A LABEL. It is the message that `vibespace-msg send` would be, by the same road: read at the next turn there, and a turn now with `wake` */
  async function say1({ to = '', text = '', wake = false } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const word = String(to).trim(); if (!word) return no('bad_args', 'say to whom: up, a member, or a label'); if (!String(text).trim()) return no('text_missing', 'there are no words in it: nothing was sent'); const T = work(); if (!T) return noTasks();
    if (/^(up|user)$/i.test(word)) { const up = /^user$/i.test(word) ? null : upOf(w); if (!up) { const r = await report({ to: 'user', text }, caller); return r.ok ? { ...r, toUser: true } : r; } const r = await T.tell(w.me, up, mask(text), { wake }); return said1([up], [r], wake); }
    const m = memberOf(w, word), l = m.ok ? null : (labels.shown(w.T) || []).find((x) => x.name.toLowerCase() === word.toLowerCase() || x.id === word); if (!m.ok && !l) return m; if (m.ok && sameConversation(m.key, w.me)) return no('on_oneself', 'nobody writes to itself: vibespace-team note "…" keeps words for your next turns');
    const keys = m.ok ? [m.key] : w.here.filter((k) => !sameConversation(k, w.me) && labels.isUnder(w.T, (labels.placeOf(w.T, k) || { label: null }).label?.id, l.id)); if (!keys.length) return no('nobody_there', `nobody but you stands under "${belt(l.name, 60)}": nothing was sent`); const out = []; for (const k of keys.slice(0, 50)) out.push(await T.tell(w.me, k, mask(text), { wake })); return said1(keys, out, wake);
  }
  const said1 = (keys, out, wake) => { const row = (k, r) => ({ key: k, name: belt(nameNow(k) || k, 80), ...(r.woke ? { woke: true } : {}), ...(r.untold ? { untold: r.untold } : {}) }), its = out.map((r, i) => row(keys[i], r)); return its.every((x) => x.untold) ? no('not_sent', its[0].untold) : { ok: true, to: its, ...(wake ? { wake: true } : {}) }; };
  /** A WORD FOR ONESELF (src/server/team-tasks.js note): `show` has it until it is done */
  async function noteDown({ text = '', done = null } = {}, caller) { const w = where(caller); if (!w.ok) return w; const T = work(); if (!T) return noTasks(); const r = await T.note(w.T, w.me, { text, done }); return r.ok ? { ...r, notes: notesSaid(r.notes), ...(text ? { kept: true } : done !== null ? { done: String(done) } : {}) } : r; }
  const notesSaid = (l) => l.map((x) => ({ n: x.n, text: block(x.text), at: new Date(x.at).toISOString() }));
  /** WHO MAY DO WHAT: to a member, under a label, or in the team as a whole → each act with who has it, and by what */
  function who({ on = '' } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const word = String(on).trim(), m = word ? memberOf(w, word) : null, l = m && !m.ok ? (labels.shown(w.T) || []).find((x) => x.name.toLowerCase() === word.toLowerCase() || x.id === word) : null; if (m && !m.ok && !l) return m; const S = RIGHTS.standing(w.team, w.here), acts = Object.keys(RIGHTS.DOES);
    const as = (k) => { const P = standsAt(w, k); return P.leads === 'team' ? { leads: 'team' } : P.leads ? { leads: belt(P.leads.name, 60) } : {}; }, row = (k, byLead) => ({ key: k, name: belt(nameNow(k) || k, 80), ...(byLead ? as(k) : {}) }), inIt = l ? w.here.filter((k) => labels.isUnder(w.T, (labels.placeOf(w.T, k) || { label: null }).label?.id, l.id)) : [];
    const may = (act, k) => { const h = S.has(k, act); return !!h && (m && m.ok ? (TR.TO_NOBODY.includes(act) ? false : h.over.includes(m.key)) : l ? (TR.TO_NOBODY.includes(act) ? act === 'open' && !!standsAt(w, k).leads && (standsAt(w, k).leads === 'team' || labels.isUnder(w.T, l.id, standsAt(w, k).leads.id)) : inIt.some((x) => h.over.includes(x))) : true); };
    return { ok: true, on: m && m.ok ? belt(nameNow(m.key) || m.key, 80) : l ? belt(l.name, 60) : null, ...(l ? { label: true } : {}), acts: acts.map((act) => ({ act, who: w.here.filter((k) => may(act, k)).map((k) => row(k, !!standsAt(w, k).leads && (!S.rowsOf(k).some((r) => r.act === act) || standsAt(w, k).leads === 'team'))) })).filter((x) => x.who.length || !TR.TO_NOBODY.includes(x.act)) };
  }
  /** ONE THAT EXISTS OUTSIDE THE TEAM SHALL COME INTO IT: the person is asked (src/server/team-asks.js), and with one press it is a member. `named`: a conversation that whoever asks can write to, and no other one (src/server/groups-engine.js resolveTarget) */
  async function takeIn({ conversation = '', label: under = null, why = '' } = {}, caller) {
    let w = allowed(caller, 'open'); if (!w.ok) return w; const word = String(conversation).trim(); if (!word) return no('bad_args', 'say which conversation, by its name or its id: vibespace-msg peers lists those that you can write to'); const place = labels.forNew(w.T, w.me, under, true); if (!place.ok) return place;
    const t = named(word, conversationOf(w.me)) || {}, hit = t.ok && t.kind === 'agent' ? [...sessions()].map(([id, s]) => keyOf(s, id)).find((k) => k && conversationOf(k) === t.cid) : null, key = hit || null; if (!key) return no('no_such_conversation', `there is no running conversation "${belt(word, 80)}" that you can write to: vibespace-msg peers lists them`);
    if (w.here.some((k) => sameConversation(k, key))) return no('in_it_already', `${called(key)} is in this team already`); const other = tasks().teamsWith(key)[0]; if (other) return no('in_another_team', `${belt(nameNow(key) || key, 80)} is in another team, and one conversation is in one team`);
    if (taken(w) >= w.team.limits.most) return OPENING.withDoor(no('team_full', `the person allows at most ${w.team.limits.most} members in this team, and ${taken(w)} are there: archive one first`), w.T, agentOf(key));
    return ask({ T: w.T, team: w.raw.title, by: { key: w.me, name: nameNow(w.me) }, what: 'member', member: key, memberName: nameNow(key) || '', memberIs: ((h) => ({ agent: agentOf(key), cwd: (h && h.s.cwd) || '' }))(liveOf(key)), lid: place.lid, labelName: place.lid ? ((labels.shown(w.T) || []).find((x) => x.id === place.lid) || {}).name || '' : '', why: reason(why).why || '' });
  }
  // ── ITS TASKS (src/server/team-tasks.js) ──
  /** what is told of a task to an agent: its words by whoever wrote them, in their own lines */
  const taskSaid = (x) => ({ id: x.id, name: belt(x.name, 120), ...(x.state ? { state: x.state } : {}), ...(x.since ? { since: new Date(x.since).toISOString() } : {}), ...(x.by ? { by: belt(x.by, 80) } : {}), ...(x.till ? { till: belt(x.till, 80) } : {}) });
  /** the right of this team to spend by use, as it stands (src/server/team-pay.js) → null: nobody gave it, or nobody counts here */
  const payOf = (T, agent, by) => { const P = pays(); return P ? P.mayOpen(T, agent, by) : null; };
  const noTasks = () => no('not_ready', 'the tasks of the teams are not up yet: nothing was done, ask again in a moment');
  /** `act`: what is done with them. A lead in a terminal may, for nothing of a mode hangs on it */
  async function task({ act = '', tasks: ids = '', to: word = null, text = '', why = '', till = '', row = null, wake = false } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const T = work(); if (!T) return noTasks(); if (act === 'in') return no('bad_args', 'what came of a task is handed in with: vibespace-team hand-in <n> "<what came of it>"');
    let to = null, lid = null; if (word !== null) { const m = memberOf(w, word), l = m.ok || !['new', 'give'].includes(act) ? null : (labels.shown(w.T) || []).find((x) => x.name.toLowerCase() === String(word).trim().toLowerCase() || x.id === word); if (!m.ok && !l) return m; if (l) lid = l.id; else to = m.key; }   // (to a label: its lead gives it out)
    if (['give', 'add', 'off'].includes(act) && !to && !lid) return no('member_missing', `say which member: ${listed(w)}`); if (row !== null && !/^[\w-]{1,40}$/.test(row)) return no('bad_args', 'a row of the backlog is named by its id');
    return said(await T.act(w.T, w.me, act, { ids, to, lid, text, why, till, row, wake }));
  }
  async function handIn({ tasks: ids = '', text = '' } = {}, caller) { const w = where(caller); if (!w.ok) return w; const T = work(); return T ? said(await T.act(w.T, w.me, 'in', { ids, text })) : noTasks(); }
  const said = (r) => (!r.ok ? r : { ...r, tasks: r.tasks.map(taskSaid), ...(r.next ? { next: taskSaid(r.next) } : {}), ...(r.judge && r.judge.key ? { judge: { key: r.judge.key, name: belt(r.judge.name || r.judge.key, 80) } } : {}) });
  /** WHAT CAME OF THEM, whole, several in one look: everybody of the team reads them, and that needs no right */
  async function why({ tasks: ids = '' } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const T = work(); if (!T) return noTasks(); const r = await T.why(w.T, ids); if (!r.ok) return r; const still = where(caller, w.T); if (!still.ok) return still;   // (behind the reading: it may be of the team no more)
    const who = (p) => (!p ? null : p.you ? 'the user' : p.key === w.me ? 'you' : belt(p.name || p.key, 80));
    return { ok: true, tasks: r.tasks.map((x) => ({ id: x.task.id, state: x.task.later ? 'later' : x.task.state, since: new Date(x.task.since).toISOString(), with: x.task.by.map(who), ...(x.task.waits ? { judge: who(x.task.waits) } : {}), ...(x.task.left ? { left: who(x.task.left) } : {}), ...(x.task.back ? { back: x.task.back } : {}), ...(x.task.till ? { till: belt(x.task.till, 80) } : {}), ...(x.task.row ? { row: x.task.row } : {}), text: block(x.text), ...(x.result ? { result: block(x.result) } : {}), ...(x.before ? { before: x.before.map((y) => ({ text: block(y.text), who: belt((y.who && (nameNow(y.who.key) || y.who.name)) || 'somebody', 80) })) } : {}), ...(x.said ? { said: block(x.said.text) } : {}),
      course: x.life.map((y) => ({ at: new Date(y.at).toISOString(), is: y.s, ...(y.why ? { why: y.why } : {}), who: who(y.who), ...(y.from ? { from: who(y.from) } : {}), ...(y.word ? { word: block(y.word) } : {}) })) })) };
  }
  /** …and for `show`: what each of them has in hand, and what lies with whoever asks. A team without a task says nothing of any */
  function tasksShown(w, only) {
    const T = work(), mine = T && T.standing(w.T, w.me); if (!mine) return {}; const l = (x) => x.map(taskSaid), some = Object.fromEntries(Object.entries(mine).filter(([, x]) => x.length).map(([k, x]) => [k, l(x)]));
    return { ...(only ? {} : { tasks: some }), handOf: (key) => { const s = T.standing(w.T, key); return s && (s.hand.length || s.line.length) ? { task: { ...(s.hand.length ? { hand: l(s.hand) } : {}), ...(s.line.length ? { line: s.line.length } : {}) } } : {}; } };
  }

  /** a refusal of the message groups, as this door says one */
  const theirNo = (r) => no(String(r.code || 'failed').replace(/-/g, '_'), belt(r.error || 'the message groups gave no reason', 700));

  /** WHAT WAS SAID IN THE TEAM, READ BACK: whoever leads reads every room of it, a member those it is in (src/team-room.js readable). Without `room` the rooms are named; with one, a page of it, the newest or the one before `before`. A room is "team", "user" (what the user and whoever asks say alone), a member (what the user and
   *  that one say alone), or a group by its id or name */
  async function history({ room = null, before = null, limit = null } = {}, caller) {
    const w = where(caller); if (!w.ok) return w; const by = conversationOf(w.me), doors = rooms(), word = String(room || '').trim(); if (!doors) return no('not_ready', 'the message groups are not up yet: nothing was read, ask again in a moment');
    const n = limit === null ? LINES.usual : /^\d{1,3}$/.test(limit) ? Number(limit) : 0; if (n < 1 || n > LINES.most) return no('bad_args', `limit is a number from 1 to ${LINES.most}: nothing was read`);
    const top = before === null ? null : /^\d{12,14}$/.test(before) ? Number(before) : Date.parse(before); if (top !== null && !(top > 0)) return no('bad_args', 'before is the time that the page behind it names (2026-12-27T06:30:00.000Z): nothing was read');
    const all = await theirs(() => doors.roomsFor(by)); if (!all.ok) return theirNo(all); const said = (r) => ({ id: r.id, what: r.what, name: belt(r.name, 200), ...(r.of === by ? { own: true } : {}), ...(['pair', 'group'].includes(r.what) ? { members: r.members.map((m) => belt(m, 80)) } : {}), ...(r.archived ? { archived: true } : {}), ...(r.what === 'user' ? {} : { last: new Date(r.last).toISOString() }) });
    if (!word) return top !== null || limit !== null ? no('bad_args', 'say which room: nothing was read') : { ok: true, every: all.leads, rooms: all.rooms.slice(0, ROOMS_MAX).map(said), ...(all.rooms.length > ROOMS_MAX ? { more: all.rooms.length - ROOMS_MAX } : {}) };
    const low = word.toLowerCase(), id = low.slice(low.indexOf(':') + 1), named = all.rooms.filter((r) => String(r.name).trim().toLowerCase() === low || (r.of && (r.of === id || (id.length >= ID_PIECE && r.of.startsWith(id)))));
    const one = all.rooms.find((r) => r.id === low || (low === 'team' ? r.what === 'team' : low === 'user' && r.of === by)), hits = one ? [one] : named.filter((r) => !r.archived).length ? named.filter((r) => !r.archived) : named;
    if (!hits.length) return no('no_room', `there is no room "${belt(word, 80)}" that you may read: ${all.leads ? '' : 'whoever leads the team reads every one, a member those it is in. '}vibespace-team history names them`);
    if (hits.length > 1) return no('room_unclear', `"${belt(word, 80)}" means ${hits.length} rooms (${hits.map((r) => `${r.id}: ${r.what === 'user' ? 'with the user alone' : `a ${r.what}`}`).join(', ')}): name one by its id`);
    const p = await theirs(() => doors.pageFor({ by, room: hits[0].id, before: top, limit: n, most: LINES.size })), now = where(caller, w.T); if (!now.ok) return now; if (!p.ok) return theirNo(p);   // (a chat's record is read over a wait: whoever asks may be out of the team by then)
    const line = (r) => { const raw = r.raw || {}, person = !!r.author && r.author.id === OWNER; return { at: new Date(r.at).toISOString(), ...(person ? { user: true } : { from: belt((r.author && (r.author.name || r.author.id)) || 'unknown', 200) }), ...((raw.kind || 'message') === 'message' ? {} : { kind: raw.kind }), ...(raw.words ? { said: 'last-words' } : raw.marked ? { said: 'to-user' } : raw.report ? { said: 'to-user', ...(raw.job ? { job: belt(raw.job, 40) } : {}) } : {}), text: block(r.text || ''),
      ...(raw.quote ? { quote: block(String(raw.quote)) } : {}), ...(raw.pictures ? { pictures: raw.pictures } : {}), ...((raw.filePaths || []).length ? { files: raw.filePaths.map((f) => belt(f, 1100)) } : {}), ...(raw.cut ? { cut: true } : {}), ...(raw.stopped ? { stopped: true } : {}) }; };
    return { ok: true, room: said(p.room), lines: p.records.map(line), more: !!p.more, ...(p.more && p.next ? { next: new Date(p.next).toISOString() } : {}), ...(p.unread ? { unread: p.unread } : {}) };
  }

  /** HOW MUCH THEY WROTE TO EACH OTHER in the last seven days (src/team-talk.js), for whoever may see the counts: the lead of everybody, another of the members its right is over, each with all whom that one wrote to → { talk: [{ a, b,
   *  direct, named, handed, group, last }] }, the most first; { talk: null }: it cannot be read now; nothing at all without the right */
  function counts(w, only, S) {
    const h = S.has(w.me, 'counts'); if (!h) return {};
    const at = (id) => w.here.find((k) => sameConversation(k, id)) || null, sees = (k) => w.me === w.team.lead || h.over.includes(k); let rows = null;
    try { rows = talk(w.T, (id) => !!at(id)); } catch (e) { const cause = (e && e.code) || 'no code'; log(`${w.T}: how much its members wrote to each other could not be read (${cause})`); }
    return { talk: rows && rows.map((r) => ({ a: at(r.a), b: at(r.b), direct: r.direct, named: r.named, handed: r.handed, group: r.group, last: new Date(r.last).toISOString() })).filter((r) => (only ? [r.a, r.b].includes(only) : true) && (sees(r.a) || sees(r.b))) };
  }

  /** what one may do → [{ act, over: [keys], pass: true | [keys] }]: `pass` where it may pass that on, over all of those or over these; an act done to nobody has no `over` */
  const mayOf = (w, key, S) => RIGHTS.rightsOf(w.team, w.here, key, S).map((r) => { const pass = r.pass === true || (Array.isArray(r.pass) && r.over.length && r.over.every((k) => r.pass.includes(k))) ? true : Array.isArray(r.pass) ? r.over.filter((k) => r.pass.includes(k)) : false; return { act: r.act, ...(TR.TO_NOBODY.includes(r.act) ? {} : { over: r.over }), ...(pass === true || (pass && pass.length) ? { pass } : {}) }; });
  /** WHO IS HERE, WHAT EACH IS FOR AND DOES, WHO MAY DO WHAT, AND WHAT THE PERSON ALLOWS. Every member may ask */
  function show({ member = null } = {}, caller, { agents = [] } = {}) {
    const w = where(caller); if (!w.ok) return w; const only = member ? memberOf(w, member) : null; if (only && !only.ok) return only;
    const S = RIGHTS.standing(w.team, w.here), said = new Map(w.team.members.map((m) => [conversationOf(m.key), m])), chooses = S.has(w.me, 'context'); let rowsHere = null; const material = () => (rowsHere ||= w.tk.materialOf(w.T));
    const H = holds(), onHold = (key) => { const h = H && H.heldNow(null, key); return h && h.T === w.T ? { held: { until: h.until ? { at: new Date(h.until).toISOString(), said: when(h.until) } : null, why: belt(h.why || '', 300), since: new Date(h.at).toISOString(), ...(h.by ? { by: h.by } : {}) } } : {}; }, LINE = require('./team-at-once.js').current(), queue = LINE ? LINE.lineOf(w.T) : [], waitsFor = (key) => { const i = queue.findIndex((k) => sameConversation(k, key)); return i < 0 ? {} : { inLine: i + 1 }; }, DAY = require('./team-day.js').current(), tomorrow = DAY ? DAY.lineOf(w.T) : [], usedUp = (key) => (tomorrow.some((k) => sameConversation(k, key)) ? { nextDay: true } : {});
    const asked = questions().open(w.T, w.me, true) || [], waits = (key, n) => (n > 0 && [...asked, ...wants].filter((q) => q.with === 'lead' && sameConversation(q.from, key)).length >= n ? 'waits for its lead' : 'waits for the person'), place = standsAt(w), up = upOf(w, place), tags = labels.shown(w.T), notes = work() ? work().notesOf(w.T, w.me) : [], sets = values.shownAt(w.T), mine = values.layer(w.T, { key: w.me }), setsSaid = (l) => l.map(([k, v]) => [k, belt(v, 300)]), its = asked.filter((q) => (w.me === w.team.lead || sameConversation(q.from, w.me) || place.over.some((k) => sameConversation(k, q.from))) && (!only || sameConversation(q.from, only.key)));   // (with whom each waits, everybody sees; the words of a question whoever leads, and the one who asked)
    const wants = APPROVALS.current().open(w.T, w.me, true), steps = wants.filter((q) => (w.me === w.team.lead || sameConversation(q.from, w.me) || place.over.some((k) => sameConversation(k, q.from))) && (!only || sameConversation(q.from, only.key)));   // …and what its program stands still for
    const { handOf = () => ({}), ...work1 } = tasksShown(w, only);
    const rowFor = (key) => {
      const m = said.get(conversationOf(key)) || null, hit = liveOf(key), r = hit ? rowOf(hit.id) : null, lead = key === w.team.lead;
      return { key, name: belt(nameNow(key) || key, 80), role: lead ? 'lead' : 'member', ...(key === w.me ? { you: true } : {}), agent: agentOf(key), ...(tags ? ((l) => (l ? { label: belt(l.name, 60), ...(l.lead === key ? { leadsLabel: true } : {}) } : {}))(tags.find((l) => l.members.includes(key))) : {}), ...(m && m.for ? { for: belt(m.for, TR.WORDS_MAX) } : {}), state: !hit ? 'stopped' : !(r && r.asks > 0) && wants.some((q) => q.with === 'lead' && sameConversation(q.from, key)) ? 'waits for its lead' : r && r.asks > 0 ? waits(key, r.asks) : r && r.turn === 'running' ? 'works' : r && r.turn === 'waiting' ? 'waits for the person' : r && r.turn ? 'idle' : 'runs',
        ...(hit ? { cwd: hit.s.cwd ? belt(hit.s.cwd, 300) : null, model: hit.s._servedModel || modelOf(hit.s), effort: hit.s._effort || null, mode: hit.s._permissionMode || null } : m && m.mode ? { mode: m.mode } : {}), ...(m && m.by ? { openedBy: m.by } : {}), ...(m && m.goneOn ? { goneOn: m.goneOn } : {}), ...onHold(key), ...waitsFor(key), ...usedUp(key), ...handOf(key), ...(lead ? {} : { ...tells.shown(w, key, material), managedBy: RIGHTS.whoMay(w.team, w.here, 'end', key, S), may: mayOf(w, key, S) }) };
    };
    const rows = (only ? [only.key] : [...w.here].sort((a, b) => (a === w.team.lead ? -1 : b === w.team.lead ? 1 : 0))).map(rowFor), soon = only ? [] : owes(w.T).map(({ id, s }) => ({ key: `webui:${id}`, name: belt(s.name || '', 80), role: 'member', state: 'starting' }));
    return { ok: true, team: { id: w.T, title: belt(w.raw.title, 200), lead: w.team.lead, limits: OPENING.limitsSaid(w.team.limits, agents), most: w.team.limits.most, taken: taken(w) }, you: { role: w.me === S.lead ? 'lead' : 'member', ...(place.leads && place.leads !== 'team' ? { leads: belt(place.leads.name, 60) } : {}), ...(up && up !== S.lead ? { by: up } : {}), may: mayOf(w, w.me, S), ...(notes.length ? { notes: notesSaid(notes) } : {}), ...(Object.keys(mine).length ? { layer: Object.entries(mine).map(([k, x]) => ({ k, v: belt(valueSaid(k, x.v), 300), at: belt(x.at, 80) })) } : {}) }, ...(tags && !only ? { labels: tags.map((l) => ({ ...labelSaid(l), ...(sets[l.id] ? { sets: setsSaid(sets[l.id]) } : {}) })) } : {}), ...(sets.team && !only ? { sets: setsSaid(sets.team) } : {}), ...(chooses && !only ? { context: material().map((r) => ({ row: belt(r.path, 300), ...(r.note ? { note: belt(r.note, 200) } : {}), ...(r.from ? { from: belt(r.from.title, 80) } : {}) })) } : {}), members: [...rows, ...soon], ...work1, ...(its.length ? { questions: its } : {}), ...(steps.length ? { steps } : {}), ...counts(w, only && only.key, S) };
  }

  /** WHAT ROOM THE TEAM'S ACCOUNTS HAVE LEFT, and how long it lasts (src/spend-room.js). Every member may ask, and nobody is asked for it: it is what the hub keeps. An account's name, its figures and who used what are for whoever may
   *  end somebody on it or change what that one runs in; another one hears whether its own account serves the model that it runs, until when not, or that nobody knows. Who is not named is in a sum or a number: the rest of the team, whatever else runs here, what was used elsewhere.
   *  (LABELS come in here: a row's `by` is one a member; the label of each and who leads it go beside, and the lowest one that leads all of them on that account is the one that `decides`) */
  async function room(ask = {}, caller) {
    const w0 = where(caller); if (!w0.ok) return w0; const heldKey = (key) => { const H = holds(); return !!(H && H.heldNow(null, key)); };
    const goes = new Map(w0.team.members.filter((m) => m.goneOn).map((m) => [conversationOf(m.key), m.goneOn])), now = (key) => { let k = key; for (let i = 0; i < 20 && goes.has(conversationOf(k)); i++) k = goes.get(conversationOf(k)); return w0.here.find((x) => sameConversation(x, k)) || key; };
    const cids = new Map(); for (const key of [...w0.here, ...w0.team.members.map((m) => m.key)]) { const k = now(key); cids.set(k, [...new Set([...(cids.get(k) || []), conversationOf(key)])]); }   // (a chat that was cleared: what the one before used is its own still)
    const r = await roomOf([...cids].map(([key, list]) => ({ key, cids: list, s: (liveOf(key) || {}).s || null, ...(heldKey(key) ? { held: true } : {}) }))); if (!r.ok) return no(r.code, r.why);
    const w = where(caller, w0.T); if (!w.ok) return w; const S = RIGHTS.standing(w.team, w.here), me = w.me, acts = ['end', 'set'].flatMap((a) => (S.has(me, a) || {}).over || []), sees = (key) => me === S.lead || acts.includes(key);   // (behind the wait: it may be of the team no more)
    const one = (n) => Math.round(n * 10) / 10, time = (ms) => (ms ? { at: new Date(ms).toISOString(), said: when(ms) } : null), iso = (ms) => (ms ? new Date(ms).toISOString() : null), called1 = (key) => belt(nameNow(key) || key, 80), seen = (l) => l.filter((k) => k === me || sees(k)), names = (l) => seen(l).map((k) => (k === me ? 'you' : called1(k)));
    const word = (x) => ({ id: x.id, ...(x.name ? { name: belt(x.name, 80) } : x.unknown ? { unknown: true } : { program: x.program, ...(x.plan ? { plan: belt(x.plan, 40) } : {}), ...(x.on ? { on: belt(x.on, 80) } : {}), ...(x.own ? { own: true } : {}) }) });
    const who = (key) => { const hit = liveOf(key), f = hit ? rowOf(hit.id) : null, by = hit && hit.s._turnBy; return { key, name: called1(key), ...(key === me ? { you: true } : {}), ...(hit ? {} : { stopped: true }), ...(heldKey(key) ? { held: true } : {}), ...(f && f.asks > 0 ? { asks: true } : {}), ...(f && f.continue && f.continue.armed && !f.continue.watch ? { goesOn: true } : {}), ...(by && by.by === 'person' && by.at ? { user: iso(by.at) } : {}) }; };
    const weekSaid = (x) => ({ ...(x.name ? { model: belt(x.name, 80) } : {}), left: x.left === null ? null : one(x.left), new: time(x.reset), read: iso(x.readAt), known: x.known, tight: x.band === 'tight', ...(x.since ? { since: time(x.since) } : {}), ...(x.shut ? { shut: true } : x.known === true ? { used: one(x.used), whole: one(x.whole), lasts: Number.isFinite(x.lasts) ? one(x.lasts) : null, ...(x.once ? { once: true } : {}), ...(x.stopped ? { stopped: one(x.stopped) } : {}), ...(x.band === 'tight' ? { must: one(x.over) } : {}) } : {}), ...(x.stoppedIn ? { stoppedIn: true } : {}), ...('had' in x ? { had: one(x.had) } : {}), ...(x.limit ? { limit: time(x.limit) } : {}),
      on: seen(x.on).filter((k) => k !== me).length, ...(x.on.includes(me) ? { you: true } : {}), ...(x.counted ? { counted: x.counted.map(word) } : {}), ...(x.unread ? { unread: x.unread.map(word) } : {}), ...(x.undated ? { undated: x.undated.map(word) } : {}), ...(x.old ? { old: x.old.map((o) => ({ ...word(o.word), read: iso(o.at), ...('had' in o ? { had: one(o.had) } : {}) })) } : {}) });
    const whole = new Map(r.rows.filter((x) => x.members.some((k) => w.here.includes(k) && sees(k))).map((x) => [x.id, word(x.word)]));   // (the rows that are told in full: of no other one is a word said)
    const rowSaid = (x) => {
      const its = x.members.filter((k) => w.here.includes(k)), mine = x.each[me]; if (!whole.has(x.id)) return !its.includes(me) ? [] : [{ yours: true, ...(x.state === 'paid' ? { serves: true, paid: true } : { serves: mine.serves, ...(mine.serves === false && mine.until ? { until: time(mine.until) } : {}), ...(mine.serves === false && x.serve ? { model: true } : {}) }) }];
      const sum = (f) => { const l = (x.by || []).filter(f); return l.length ? one(l.reduce((n, b) => n + b.n, 0)) : null; }, named = (b) => !!b.key && w.here.includes(b.key) && (b.key === me || sees(b.key)), team = sum((b) => b.key && !named(b)), here = sum((b) => !b.key), others = its.length - seen(its).length;
      return [{ ...word(x.word), ...(x.pool ? { pool: true, accounts: x.accounts, serve: x.serve } : {}), state: x.state, ...(x.until ? { until: time(x.until) } : {}), members: seen(its).map(who), ...(others ? { others } : {}), ...(x.out.length ? { out: x.out.map((o) => ({ ...word(o.word), why: belt(o.why, 200) })) } : {}), ...(x.stuck ? { stuck: x.stuck.map((s) => ({ model: s.model ? belt(s.model, 80) : null, ...(s.until ? { until: time(s.until) } : {}), on: names(s.on) })) } : {}),
        ...(x.after ? { after: { how: x.after.how, ...(x.after.word ? word(x.after.word) : {}) } } : {}), ...(x.also && whole.has(x.also) ? { also: whole.get(x.also) } : {}), ...(x.blind && names(x.blind).length ? { blind: names(x.blind) } : {}), ...(x.heldUnread ? { heldUnread: true } : {}),
        weeks: x.weeks.map(weekSaid), ...(x.by ? { by: x.by.filter(named).map((b) => ({ ...who(b.key), n: one(b.n) })), ...(team === null ? {} : { team }), ...(here === null ? {} : { here }), ...(x.parts ? { parts: true } : { elsewhere: one(x.elsewhere) }) } : x.by === null ? { by: null } : {}), ...(x.away ? { away: x.away.map((n) => belt(n, 80)) } : {}) }];
    };
    return { ok: true, at: new Date(r.at).toISOString(), decides: S.lead ? (me === S.lead ? { you: true } : { key: S.lead, name: called1(S.lead) }) : null, rows: r.rows.flatMap(rowSaid), ...((l) => (l.length ? { pays: l } : {}))(((P) => (P ? P.shown(w.T) : []))(pays()).filter((p) => !p.ended && (p.to === 'team' || sees(p.to) || p.to === me)).map((p) => ({ ...(p.to === 'team' ? { team: true } : p.to === me ? { you: true } : { name: called1(p.to) }), most: p.most, is: p.is, ...(p.paid === null ? {} : { paid: p.paid }), ...(p.till === 'never' ? {} : { until: time(p.till) }), ...((l) => (l.length ? { except: l } : {}))((p.except || []).filter((x) => x.key === me || sees(x.key)).map((x) => (x.key === me ? 'you' : called1(x.key)))) }))), ...(r.unpaid.some(sees) ? { unpaid: r.unpaid.filter(sees).map(called1) } : {}) };
  }

  /** WHAT CONVERSATION `s` OF WINDOW `id` IS TOLD OF ITS PLACE, as it stands now (src/team-told.js) → { mark, text }, or null: the Task Groups are not read, so nobody can say. One that was opened a moment ago hears it before it has an id:
   *  its start owes it that place, with the words. A copy that waits for its first message has no place, whatever its source has */
  function told(s, id) {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return null;
    const mine = [keyOf(s, id), `webui:${id}`].filter(Boolean), is = (key) => mine.some((k) => sameConversation(key, k)), on = mine.flatMap((k) => tk.teamsWith(k))[0] || null, b = on ? null : s._birthBind;
    const T = on || (b && (Array.isArray(b.groupIds) ? b.groupIds : [b.groupId]).find((g) => tk.ledOf(g) && !tk.get(g).archived)) || null; if (!T) return TOLD.NONE;
    const raw = tk.get(T), team = tk.ledOf(T), leads = !!team.lead && is(team.lead), me1 = (raw.sessions || []).find(is), at1 = team.labels && me1 && !leads ? labels.placeOf(T, me1) : null, above1 = at1 && at1.by && at1.by !== team.lead ? at1.by : null /* (the lead of a label) */, by1 = leads || above1 || (at1 && at1.leads) ? null : openerOf(team, raw.sessions || [], me1 || mine[0], on ? undefined : b.by && b.by.says && b.by.says.by), over1 = above1 || by1 || team.lead, may1 = leads || !on ? [] : RIGHTS.rightsOf(team, raw.sessions || [], me1).map((r) => r.act), opens = leads || !!(at1 && at1.leads) || may1.includes('open'), line = on ? (team.members.find((m) => is(m.key)) || {}).for : b.by && b.by.says && b.by.says.for;
    const agents = opens ? [...new Set(TR.limitsFacts(team.limits).map(([a]) => a))].filter((a) => Object.hasOwn(team.limits.agents, a)) : [];   // (of the others there is nothing to say: all is allowed)
    return TOLD.told({ id: T, title: belt(raw.title, 200), leads, own: team.intro ? block(team.intro.own) : '', lead: over1 ? { key: over1, name: belt(nameNow(over1) || over1, 80) } : null, ...(by1 ? { opener: { top: team.lead ? belt(nameNow(team.lead) || team.lead, 80) : null } } : {}), ...(at1 && (at1.label || at1.leads) ? { label: { ...(at1.label ? { name: belt(at1.label.name, 60) } : {}), ...(at1.leads ? { leads: belt(at1.leads.name, 60) } : {}), ...(at1.of ? { of: belt(at1.of, 60) } : {}), ...(above1 && team.lead ? { top: belt(nameNow(team.lead) || team.lead, 80) } : {}) } } : {}), line: line ? belt(line, TR.WORDS_MAX) : null, material: on && !leads ? MATERIAL.standing(TR.toldOf(raw.led, raw.sessions, mine), () => tk.materialOf(T)) : null, above: leads ? tk.speaksIn(team.lead).map((g) => ({ id: g, title: belt(tk.get(g).title, 80) })) : [], allowed: opens ? OPENING.limitsSaid(team.limits, agents) : [], may: may1, terminal: s.mode === 'terminal' });
  }

  // ── A MEMBER IS STARTED AND NOBODY PRESSED ──
  /** …may it come back, and in which mode. `cwd`: its folder; `by`: who asked, else whoever leads is told; `askedBy`: who of the team wrote the message that wakes it; `pressed`: the person starts it from its own window and sees what it does, so nothing is asked of its folder */
  async function started(key, { cwd = null, by = null, askedBy = [], pressed = false, ...o }) {
    const { T } = o, asked = by ? [by] : askedBy, led = pressed || o.hostId ? null : tasks().ledOf(T), agent = agentOf(key); if (led && !TR.agentLimits(led.limits, agent).on) return ((r) => (by ? OPENING.withDoor(r, T, agent) : r))(no('agent_off', `the person does not allow ${agent} in this team any more: only the person starts that member`));
    const found = led && cwd ? await brings(T, agent, cwd, led.lead ? await stepsNow(led.lead).catch(() => null) : null) : null;
    const r = await comesBackIn(key, { ...o, asked, verb: !!by }); if (!r.ok || !found) return r; const who = by || tasks().ledOf(T).lead || key; return settled(T, agent, found, { key: who, name: nameNow(who) }) || r;
  }
  /** in which mode it comes back → { ok, mode, word, pick?, less?, byHand? } | a refusal (src/team-opening.js START_CODES). `ranIn`: the mode it ran in; `saved`: the one saved for its next start.
   *  A MODE THAT THE PERSON PICKED BY HAND STANDS, AND NOBODY OF THE TEAM CARRIES IT ON: where others of it ask for the start (`asked`: who), it is held against what the lead may do now, and by the `verb` against what they may as
   *  well; whoever only wrote what wakes it is not weighed beside the lead. It fits, and the member comes back as it was; or it does more, and the person alone starts it: never lowered in silence. By the person's own press, a reply, and a wake that nobody of the team wrote, it comes back in it */
  async function comesBackIn(key, { ranIn = null, saved = null, hostId = null, T, asked = [], verb = false }) {
    if (hostId) return no('team_here_only', 'it was last seen on another machine, and a team runs on VibeSpace\'s own machine alone: nothing was started');
    const p = picks(key) || {}; if (p.byHand && !asked.length) return { ok: true, mode: saved || p.byHand, byHand: true };
    await askFence(); const tk = tasks(), agent = agentOf(key), lead = (tk.ledOf(T) || {}).lead || null, [leads, plan, f, its] = await Promise.all([lead ? stepsNow(lead) : null, lead ? behindPlan(lead) : null, kept(key).catch(() => null), lead && !liveOf(lead) ? kept(lead).catch(() => null) : null]), team = tk.ledOf(T);
    if (!team || (team.lead || null) !== lead) return no('not_ready', 'who leads its team changed at this moment: ask again');
    if (its && its.unread) return no('not_ready', 'the record of whoever leads its team could not be read just now, so what it may do without asking is not known: ask again in a moment');
    if (lead && inTerminal(lead, its)) return no('lead_in_terminal', LEAD_IN_TERMINAL);
    if (p.byHand) {
      const mode = saved || p.byHand, own = CEILING.stepOf({ agent, mode, pick: p.tools || (f && f.tools) || null, fence: fenced }), who = await Promise.all((verb ? asked : []).filter((k) => k !== lead).map(stepsNow)), held = !lead ? [] : !leads || (plan && !plan.length) ? null : plan || leads, all = held && who.every(Boolean) ? [...held, ...who.flat()] : null;
      if (!all) return no('mode_not_known', 'in which permission mode the lead of this team runs, or whoever asks for this, is not known now, so nothing is started that might do more than it may: ask again, or the person starts it');
      const asks = team.limits.alone !== 'ask' || CEILING.stays(own, [CEILING.ASK]), fits = asks && (!all.length || CEILING.stays(own, all));   // (nobody leads: the person's pick stands, under the person's own «each asks» alone)
      return fits ? { ok: true, mode, word: mode, byHand: true } : no('set_by_person', `the person picked the permission mode of ${called(key)} by hand ("${mode}"), and in it that member does more without asking than ${!asks ? 'the person allows in this team, where a member asks before each step' : verb ? 'you may have it do' : 'its lead may'}: only the person starts it. Nothing was started`);
    }
    const step = (word) => (CEILING.startOf(agent, word, fenced) || {}).step || null, was = saved === PLAN ? PLAN : ranIn, pick = p.tools || (f && f.tools) || null, behind = was === PLAN && saved !== PLAN && team.limits.alone !== 'ask' ? beneathOf(f && f.beforePlan) : null, ranStep = typeof was === 'string' ? CEILING.stepOf({ agent, mode: behind || was, pick, fence: fenced }) : null;   // (a plan that stands beside its saved mode: every start is in it, row B-4e07. One that it had gone into by itself it comes back in, judged by the mode behind it: memberSteps, below)
    // THE WORD OF THE TEAM COUNTS where it was given after that run had ended, or where it names the very mode of it; else the run says it: a mode that was changed in its window since is the later word
    const row = team.members.find((m) => sameConversation(m.key, key)) || {}, ended = (f && (f.closedAt || f.stoppedAt)) || 0, word = row.mode && (countsNext(row, ended, ranIn) || (CEILING.startOf(agent, row.mode, fenced) || {}).mode === was) ? row.mode : null;
    const own = word ? step(word) : ranStep, ownAlone = own ? [own] : null, more = layerSteps(values.layer(T, { key }), agent, word || was), its0 = !lead ? ownAlone : !plan ? leads : plan.length || own ? [...plan, ...(ownAlone || [])] : null, bounds = its0 && more.length ? [...its0, ...more] : its0, alone = team.limits.alone;   // (nobody leads, or the lead is in Plan: nobody widens it, and nobody lowers it for that)
    // …the sandbox and the approval go with the mode they were judged with. The tools that a person ticked for a Claude conversation are the person's, and ride as they are saved: nothing is said of them here
    const sandboxed = (toolAllowlistCaps(agent) || {}).kind === 'sandbox', as = (c, more = {}) => ({ ok: true, mode: c.mode, word: c.word, ...(sandboxed ? { pick: c.pick || null } : {}), ...more });
    if (!word && was && CEILING.stays(ranStep, bounds, alone)) return as({ mode: was, word: was, pick });
    const ask = (want, all) => CEILING.ceiling({ agent, want, bounds: all, alone, fence: fenced }), under = own && bounds ? [...bounds, own] : bounds, c = word ? ask(word, bounds) : ask(null, under); if (c.ok) return as(c, word ? {} : { less: true });
    if (!word || !['mode_too_wide', 'mode_unknown'].includes(c.code)) return c;
    const less = ask(null, under); return less.ok ? as(less, { less: true }) : less;   // the lead may do less by now: the widest that fits under both
  }
  // ── THE LEAD MAY DO LESS NOW ──
  /** in which mode a member was put by `tighten`, so that it is asked once: a program that does not take it goes on, and stays named until its next start */
  const putIn = new WeakMap();
  /** by what a MEMBER is held: one whose agent went into a plan by itself is at a piece of work, and behind it stands the mode of its run, as for a lead (behindPlan): inside that turn, and from its next message on (beneathOf). It keeps that plan, and is judged
   *  by what comes after it. Under the person's «each asks before each step» a plan counts as what it is: commands run in it that Claude alone has judged. (Of a program that was started with no mode picked, the plan it names is all that is known) */
  const memberSteps = (s, alone) => {
    const as = (x) => CEILING.stepsOfSession(x, { fence: fenced }), was = alone === 'ask' || !CEILING.inPlan(s) ? null : s._permissionMode === PLAN ? beneathOf(s._beforePlan) : s._permissionMode;
    return (was && as(Object.assign(Object.create(s), { _permissionMode: was, _modeSaid: (s._modeSaid || {}).turn ? { turn: s._modeSaid.turn } : null }))) || as(s);
  };
  /** WHO RUNS IN THIS TEAM AND DOES MORE UNASKED THAN ITS LEAD MAY NOW → [{ key, id, s, to }]; `to`: the widest that fits, null where none does. A mode that the person picked by hand for a member stands. A lead that
   *  does not run, or whose mode is not known, says nothing new; nor does one in Plan, by a press or by itself: that is a piece of work, and behind it its mode is what it was. The person's «each asks before each step» holds without a lead.
   *  A MEMBER WHOSE OWN MODE NOBODY KNOWS (one in a terminal, or one that was started with none named) counts as doing more, as everything here that is not known: `unknown`, and nothing is pressed */
  function over(T) {
    const tk = tasks(), team = tk.ledOf(T), raw = team ? tk.get(T) : null; if (!team || raw.archived) return [];
    const lead = team.lead ? liveOf(team.lead) : null, alone = team.limits.alone, leads = lead && !CEILING.inPlan(lead.s) ? CEILING.stepsOfSession(lead.s, { fence: fenced }) : null, bounds0 = leads || (alone === 'ask' ? [CEILING.ASK] : null); if (!bounds0 && !(team.values || []).some((v) => v.k === 'mode')) return [];
    const its = values.layers(T);
    // …whoever was opened in it and has no id yet is one of them: its lead may have changed between the verdict and its start
    return [...(raw.sessions || []).map((key) => [key, liveOf(key)]), ...owes(T).map((m) => [`webui:${m.id}`, m])].filter(([key]) => key !== team.lead).flatMap(([key, hit]) => {
      const L = hit ? its({ key }) : {}, bounds = [...(bounds0 || []), ...(hit ? layerSteps(L, hit.s.backend || 'claude', hit.s._permissionMode || 'default') : [])]; if (!hit || !bounds.length) return []; const own = memberSteps(hit.s, alone); if (own && own.every((s) => CEILING.stays(s, bounds, alone))) return [];
      if (byHandOf(key, hit)) return []; if (!own) return [{ key, id: hit.id, s: hit.s, to: null, unknown: true }];
      const c = CEILING.ceiling({ agent: hit.s.backend || 'claude', bounds: [...bounds, ...own], alone, fence: fenced }); return [{ key, id: hit.id, s: hit.s, to: c.ok ? c : null, layer: !bounds0 || own.every((s) => CEILING.stays(s, bounds0, alone)) /* (its lead lets it: its label does not) */ ? (L.mode || {}).k || true : false }];
    });
  }
  /** …named, for the team's page → [{ key, unknown? }] */
  async function wider(T) { const tk = tasks(); if (!tk || tk.isHeldUnread()) return []; await askFence(); return over(T).map((m) => ({ key: m.key, ...(m.unknown ? { unknown: true } : {}) })); }
  /** …and who runs here in a mode that the person picked for it by hand: that stands, whatever its lead may do */
  function picked(T) { const tk = tasks(), team = tk && !tk.isHeldUnread() ? tk.ledOf(T) : null; return team ? (tk.get(T).sessions || []).filter((key) => { const hit = key === team.lead ? null : liveOf(key); return !!hit && !!byHandOf(key, hit); }) : []; }
  /** …and of everybody, also of one that does not run and whose next start is in it: which mode that is, by the word of its own program → { key: mode } (what the page gives back to whoever leads: modeBack) */
  function yourModes(T) {
    const tk = tasks(), team = tk && !tk.isHeldUnread() ? tk.ledOf(T) : null, out = {}; if (!team) return out;
    for (const key of tk.get(T).sessions || []) { if (key === team.lead) continue; const own = values.ownOf(T, key, 'mode'); let mode = ''; try { mode = byHandOf(key); } catch { /* the saved list cannot be read: nobody is said to have picked it there */ } mode = mode || (own && own.by === TREE.YOU ? own.v : ''); if (mode) out[key] = mode; } return out;
  }
  /** …and who asks before each step for the one reason that its lead's own check is not its program's. Not where the person said that each member asks, or picked its mode by hand */
  async function beside(T) {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return []; await askFence();
    const team = tk.ledOf(T), lead = team && team.lead && team.limits.alone === 'lead' ? liveOf(team.lead) : null, bounds = lead ? CEILING.stepsOfSession(lead.s, { fence: fenced }) : null; if (!bounds) return [];
    return (tk.get(T).sessions || []).filter((key) => { const hit = key === team.lead ? null : liveOf(key), own = hit && !byHandOf(key, hit) ? CEILING.stepsOfSession(hit.s, { fence: fenced }) : null; return !!own && CEILING.asksBeside(own, bounds); });
  }
  /** WHAT THE PERSON PICKED ON THE PAGE OF THE TEAM IS THEIR WORD UNTIL THEY PICK ANOTHER MODE IN ITS WINDOW, or the plan that they put it in is over: the row of before would go on saying the old one. What it is by now is known without a row (`yourModes`, and the line of that mode in the book) */
  function settleModes(T) {
    const tk = tasks(), team = tk.ledOf(T); for (const m of (team && team.members) || []) { const hit = m.modeStill && liveOf(m.key); if (hit && hit.s._permissionMode && hit.s._permissionMode !== m.modeStill) tk.writeLed(T, 'a member\'s permission mode', (led) => TR.withMember(led, m.key, { mode: m.mode }, m.modeAt)); }   // (it runs in another one by now: what it stayed in says nothing of its next start any more)
    if (!team || !(team.values || []).some((v) => v.k === 'mode' && v.place === TREE.YOU && !isLayer(v.at))) return;
    for (const key of tk.get(T).sessions || []) {
      const own = values.ownOf(T, key, 'mode'); if (!own || own.by !== TREE.YOU) continue; let hand = ''; try { hand = byHandOf(key); } catch { continue; } const agent = agentOf(key), c = agent === MODES_OF ? { mode: own.v } : CEILING.ceiling({ agent, want: null, bounds: [CEILING.stepOf({ agent: MODES_OF, mode: own.v, bound: true })] });   // (as src/server/team-values.js setOne pressed it)
      if (c.mode !== hand) WHO.as(WHO.hub('mode-in-window'), () => values.pick(T, TREE.YOU, key, { mode: null }), 'team');
    }
  }
  /** …and the open pages of the team hear that it is another one: a mode that is picked in a window is in no row of the team, so no change of its record would tell them */
  const toldModes = new Map();
  function modesTold(T) { const is = JSON.stringify(yourModes(T)), was = toldModes.get(T) || '{}'; toldModes.set(T, is); if (is !== was) tasks().touched(T); }
  /** …and put under it. Asked at every change of the session list, of a mode that a person picked, of who leads and of the limits; `T`: that team alone → [{ key, mode }] */
  async function tighten(T = null) {
    const tk = tasks(); if (!tk || tk.isHeldUnread() || !(T ? tk.ledOf(T) : tk.teams().length)) return [];
    await askFence(); const done = [];
    for (const id of T ? [T] : tk.teams()) {
      settleModes(id); modesTold(id); const now = over(id); for (const key of tk.get(id).sessions || []) { const hit = liveOf(key); if (hit && !now.some((m) => m.key === key)) putIn.delete(hit.s); }
      for (const m of now) {
        if (!m.to || putIn.get(m.s) === m.to.word || (m.to.pick && JSON.stringify(m.to.pick) !== JSON.stringify(m.s._toolPick || null))) continue;   // (a sandbox and an approval go with a start alone)
        putIn.set(m.s, m.to.word); const led = (tk.ledOf(id) || {}).lead, r = await WHO.as(WHO.hub(m.layer ? 'team-layer' : 'team-ceiling'), () => TRAIL.saying({ under: m.layer ? (m.layer === true ? [] : [m.layer]) : led ? [K.mode(conversationOf(led))] : [] }, () => press({ type: 'set-permission-mode', sessionId: m.id, mode: m.to.mode })), 'team'); if (!r.ok) { putIn.delete(m.s); continue; }
        done.push({ key: m.key, mode: m.to.word }); log(`${id}: ${m.key} runs in "${m.to.word}" from here on: it did more without asking than ${m.layer ? 'its label lets it' : 'its lead may'}`);
      }
    }
    return done;
  }

  /** `key` is started by a wake (`askedBy`: the conversations that wrote what wakes it, of this team or not) or by a person's reply (src/server/inbox-reopen.js teamStart) → null: it is of no team, and starts as it always did | { ok, mode, pick?, byHand? } | a refusal */
  async function atStart(key, { ranIn = null, saved = null, hostId = null, cwd = null, pressed = false, ofTeam = false, askedBy = [] } = {}) {
    const tk = tasks(); if (!tk || tk.isHeldUnread()) return ofTeam ? no('not_ready', 'the Task Groups are not read yet, and this conversation was opened in a team') : null;   // (主开发 r16842 C1: a store that cannot be read holds nobody it is not about)
    const T = tk.teamsWith(key)[0] || null, led = T ? tk.ledOf(T).lead : null;
    if (T) return led && sameConversation(led, key) ? null : started(key, { ranIn, saved, hostId, cwd, pressed, T, askedBy: (tk.get(T).sessions || []).filter((k) => !sameConversation(k, key) && askedBy.some((a) => sameConversation(k, a))) });
    // taken out of its team, or its team is put away: an ordinary conversation, and it was never opened with the instance's own settings. So it goes on in what it ran in
    return !ofTeam || saved ? null : typeof ranIn === 'string' ? { ok: true, mode: ranIn } : no('mode_not_known', 'it was opened in a team, and the mode it ran in is not known');
  }
  /** `key` IS STARTED BY NOBODY'S PRESS AND GOES ON WITH WHAT IT RAN IN: an account pool starts it again, or goes on with it on another account, or a key resumes it (src/server/inbox-reopen.js). What its team set for its next start once that run had ended holds there too, where it is
   *  THE NARROWER OF THE TWO (主开发 r19963) → { mode, pick? }, or null: it starts as it was about to. A wider word waits: whoever leads it brings it back in that, or a person. One whose mode the person picked by hand is not the team's to change. `mode`: in which it would start; null: nobody knows,
   *  which counts as doing more, as everywhere here */
  async function narrowed(key, { mode = null } = {}) {
    const tk = tasks(), T = tk && !tk.isHeldUnread() ? tk.teamsWith(key)[0] : null, led = T ? tk.ledOf(T).lead : null; if (!T || (led && sameConversation(led, key))) return null;
    const p = picks(key) || {}; if (p.byHand) return null; await askFence(); const agent = agentOf(key), f = await kept(key).catch(() => null), row = ((tk.ledOf(T) || {}).members || []).find((m) => sameConversation(m.key, key)) || {}, ended = (f && (f.closedAt || f.stoppedAt)) || 0;   // (when that run ended is not known: the word of the team counts, as in comesBackIn. Nothing is ever widened by it, so at the worst it asks once more than it has to)
    const word = row.mode && countsNext(row, ended, typeof mode === 'string' ? mode : f && f.permission) ? CEILING.startOf(agent, row.mode, fenced) : null; if (!word || !word.step) return null;
    const own = typeof mode === 'string' ? CEILING.stepOf({ agent, mode, pick: p.tools || (f && f.tools) || null, fence: fenced }) : null; if (own && CEILING.stays(own, [word.step])) return null;
    const both = own && !CEILING.stays(word.step, [own]) ? CEILING.ceiling({ agent, bounds: [word.step, own], fence: fenced }) : null, to = both && both.ok ? both : word;   // (two modes of which neither is within the other: the widest that fits under both)
    return { mode: to.mode, ...((toolAllowlistCaps(agent) || {}).kind === 'sandbox' ? { pick: to.pick || null } : {}) };
  }

  /** SOMEBODY CAME INTO A TEAM, by whichever road (src/task-groups.js onCameIn): what the person had picked for it stands, and it does no more by itself than its lead and its label let it, from now on and not from the next change of the list of sessions. A moment later, for the label comes behind the list */
  const cameIn = (T, keys, how) => { values.cameIn(T, keys, how); setImmediate(() => { tighten(T).catch((e) => log(`${T}: the mode of one that came into it could not be looked at (${(e && e.code) || 'an error'})`)); }); };
  return { cameIn, nameOf: nameNow, say: say1, note: noteDown, who, 'take-in': takeIn, label, move, labels, values, follow: (T = null) => values.follow(T), show, open, openByYou, takeInByYou, set, stop: byRight('end', stop), hold: byRight('end', held.hold, { why: false } /* (its `why` is a field of the hold itself) */), holdEnded: held.ended, holdRunsOn: held.runsOn, resume: byRight('end', resume), archive: byRight('end', archive), task, 'hand-in': handIn, why, report, answer, pass, allow, deny, history, uses, mayAsk, lets, room, spent: sums.spent, give, take, sharesFollow, told, atStart, narrowed, wider, beside, tighten, picked, yourModes, stepsNow, taken: (T) => { const tk = tasks(), raw = tk.get(T); return taken({ T, raw, here: Array.isArray(raw.sessions) ? raw.sessions : [] }); } };
}

/** WHAT IS KNOWN OF AN AGENT PROGRAM, as the limits ask it → (agent) => { chat, model, rows, takesOf(model), fixedOf(model), accountId, accountType(id): awaited, isPool(id) } | null: no such program. `defaults(agent)`: what an opening
 *  that names none runs on ({ accountId, model }); `catalog(agent)`: its models as the menus read them, null while they are not read; `readOwn(file)`: what the JSON of a file of the program itself holds, off the loop, null where it is not there */
const factsOver = ({ accounts, defaults, catalog, readOwn = async () => { throw new Error('not read here'); } }) => (agent) => {
  const H = require('../harnesses'), EV = require('../effort-verdict.js'); if (!H.has(agent)) return null;
  const h = H.get(agent), ui = h.ui, rows = catalog(agent), d = defaults(agent) || {};
  const effortOf = (model) => EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model: model || '', row: (rows || []).find((r) => r.id === model) || null });
  /** how a start is paid by what the program will find: on its own sign-in on this machine, or on an account's (`at` = its folder), and beside either in the person's own settings of it (`creds.ownPays`); a subscription where it knows no other. 'none': no sign-in of its own is seen here; 'unread': the files could not be read now, which says nothing of who pays. A file that no second look reads either (it is no JSON, too large, closed to the hub) is one of which nobody can say it */
  const pays = async (read = readOwn, at = null) => { if (!h.creds) return null; if (typeof h.creds.ownPays !== 'function') return 'subscription'; try { return (await h.creds.ownPays(read, process.env, at)) || null; } catch (e) { return e instanceof SyntaxError || (e && (e.size || ['EACCES', 'EPERM', 'EISDIR'].includes(e.code))) ? null : 'unread'; } };
  /** 'subscription' | 'billed' | 'beside': billed by what stands beside every account | null: not known | 'unread' | 'none'. No id: the settings give no account, so it is the program's own sign-in. A pool is a subscription where all of its accounts are, and none that is paid by use stands in for them.
   *  FIRST WHOSE AN ACCOUNT IS: the store of accounts says it, and the program's own by the same road (src/accounts.js firstPartyProviderOf). A model provider's own record is paid by its key. While the accounts or the list of providers are not read, nobody says who pays.
   *  THEN, OF ONE THAT IS THE PROGRAM'S OWN, WHAT ITS SIGN-IN IS (`pays`): a record calls every sign-in a subscription, and one may be billed by use, or be a key; and a key or a cloud in the person's settings pays whatever account is picked. Each file is read once an ask, those of a pool beside one another */
  const accountType = async (id) => {
    const A = accounts(); if (h.creds && A && A.held()) return 'unread'; if (!id) return pays(); const a = A && A.get(id); if (!a && !(A && A.memberProviderOf(id))) return null; if (!A.providersRead()) return 'unread';
    const own = A.firstPartyProviderOf(agent).id, said = (x) => { const r = A.get(x), p = A.memberProviderOf(x); return !p || p.known === false ? null : (!r || A._acctType(r) === 'subscription') && p.id === own ? 'subscription' : 'billed'; };
    const pool = !!a && A._acctType(a) === 'pooled', who = pool ? A.poolMembership(id) : [id], all = [...who.map(said), ...(pool ? A.fallbackListRowsOf(id) : []).filter((f) => f.fits !== false).map((f) => (f.known === false ? null : 'billed'))];
    if (all.includes('billed')) return 'billed'; if (!all.length || all.includes(null)) return null;
    const seen = new Map(), once = (file) => { if (!seen.has(file)) seen.set(file, readOwn(file)); return seen.get(file); }, there = await Promise.all(who.map((x) => pays(once, A._acctDir(agent, x))));
    for (const k of ['beside', 'billed', 'unread', null]) if (there.includes(k)) return k; return 'subscription';
  };
  return { chat: H.chatHarnessIds().includes(agent), model: d.model || null, rows, accountId: d.accountId || null, accountType, isPool: (id) => { const A = accounts(), a = A && id ? A.get(id) : null; return !!a && A._acctType(a) === 'pooled'; }, fixedOf: (model) => { const v = effortOf(model); return v.kind === 'fixed' ? v.fixed : null; }, takesOf: (model) => { const v = effortOf(model); return v.kind === 'none' ? [] : v.kind === 'fixed' ? [v.fixed] : v.offer; } };
};

module.exports = { create, factsOver };
