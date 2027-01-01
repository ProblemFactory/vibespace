'use strict';
/**
 * WHAT A TEAM ASKS THE PERSON FOR, ONCE (row B-5418; 主开发 r18278 / r18279, lane bl-design). ORCH.
 *   folder    a member shall work in a folder that is not the lead's own and that nobody allowed yet (src/team-opening.js folderFits)
 *   settings  the folder brings settings of its own to the program that is opened there, and somebody of ANOTHER program in the team can change those files with nobody asked (src/server/team-line-read.js)
 *   member    a conversation that exists outside the team shall come into it (`vibespace-team take-in`): with one press it is a member, goes on with its work, and keeps what the person picked for it
 * One card each in For you, filed under the conversation that asked, so its chat draws it too. A second ask for the same thing meets the card that is open. THE ANSWER IS THE PERSON'S (src/routes/teams.js). «Allow» is
 * written into the team's record and not asked again: a folder for good, settings as they stood when the card was drawn. «Deny» holds for an hour, then the same may be asked anew. Whoever asked is told at its next turn, at
 * no cost: a press starts no turn. The card is the only record of an open ask, so a restart of VibeSpace loses none.
 */
const crypto = require('crypto');
const PT = require('../peer-text.js');
const SB = require('./stored-by.js');
const TR = require('../team-record.js');
const CN = require('../foryou-actions.js');
const OF = require('./owner-facts.js');
const TRAIL = require('./trail.js');   // the book of decisions: which card it answered
const { sameConversation } = require('../task-membership.js');
const errWord = (e) => String((e && (e.code || e.name)) || 'an error');

/** `i18nKey` = the extractor's marker for a declared human-visible string */
const i18nKey = (s) => s;
/** what the page says to the answer. A press starts no turn, so the one who asked may stand still until somebody writes to it: that is said to a yes as well, for a person waits for what comes of it */
const SAY = Object.freeze({ folder: i18nKey('Allowed. You are not asked about this folder again. The agent hears it at its next turn: write to it if it waits.'), settings: i18nKey('Allowed. You are asked again if these settings change. The agent hears it at its next turn: write to it if it waits.'), member: i18nKey('It is a member of the team now, and goes on as it was. The agent hears it at its next turn.'), denied: i18nKey('Not allowed. The agent is told at its next turn.') });
const TYPE = 'team-ask', FROM_NAME = 'VibeSpace teams';   // src/notification-senders.js lists it (the stash's sender prefix law)
const SAID_NO_MS = 60 * 60 * 1000;
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
/** WHAT AN AGENT NAMED, AS A PERSON READS IT: one clean line. A folder may be called by a name with a line break in it, or with a mark that turns the text round. What is written down on a yes is the path itself */
const clean = (v, max = 600) => PT.toAgentText(String(v), { kind: 'line', max });
const fill = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] !== undefined ? String(l.params[k]) : m));

/** the card of an ask → its lines as { key, params } */
function wordsOf({ what, folder: path, team, agent, line, others, memberName = '', memberIs = null, labelName = '', why = '' }) {
  if (what === 'member') return { text: { key: i18nKey('Wants to take “{name}” into the team {team}'), params: { name: clean(memberName, 120), team } },
    detail: [...(memberIs && memberIs.cwd ? [{ key: i18nKey('{agent}, in {folder}'), params: { agent: memberIs.agent, folder: clean(memberIs.cwd) } }] : []), ...(why ? [{ key: i18nKey('Why: {why}'), params: { why: clean(why, 300) } }] : []), ...(labelName ? [{ key: i18nKey('It would stand under the label “{label}”.'), params: { label: clean(labelName, 80) } }] : []), { key: i18nKey('It goes on with its work, and what you picked for it yourself stays. For the rest it follows what is set for the team and its label. From then on whoever leads the team may give it work, change its settings, stop it and put it away.') }] };
  const folder = clean(path);
  const T = { key: i18nKey('Team: {team}'), params: { team } };
  if (what === 'folder') return { text: { key: i18nKey('Wants to open members in {folder}'), params: { folder } }, detail: [T, { key: i18nKey('The lead does not work in this folder itself. If you allow it, members may work there and in every folder inside it, and you are not asked again.') }] };
  return { text: { key: i18nKey('Wants to open {agent} in {folder}, which has settings of its own'), params: { agent, folder } },
    detail: [T, ...(line.rules ? [{ key: i18nKey('Rules there that are never asked about: {n}'), params: { n: line.rules } }] : []), ...(line.names.length ? [{ key: i18nKey('Also set there: {names}'), params: { names: clean(line.names.join(', ')) } }] : []),
      ...line.files.map((file) => ({ key: i18nKey('File: {file}'), params: { file: clean(file) } })), { key: i18nKey('Another agent of this team can change these files without asking you: {others}. You are asked again if they change.'), params: { others } }] };
}

/**
 * @param {object} o
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {() => object|null} o.userTodos   For you
 * @param {object} o.deliver                the stash of an agent's next turn (src/server/deliver.js stashFor)
 * @param {(list: object[]) => object[]} o.namesNow   what a conversation is called now (src/server/groups-hold.js)
 * @param {(agent: string) => string} o.labelOf       a program by the name a person knows
 */
function create({ tasks, userTodos, deliver = null, namesNow = null, labelOf = (a) => a, now = Date.now, log = () => { } } = {}) {
  const idOf = ({ T, what, folder, agent = '', is = '' }) => `team-${crypto.createHash('sha256').update(JSON.stringify([T, what, folder, agent, is])).digest('hex').slice(0, 24)}`;
  const mine = (it) => !!it && !!it.action && it.action.type === TYPE;
  const todos = () => { const u = userTodos(); return u && !u.isHeldUnread?.() ? u : null; };

  /** ASK FOR IT, or say how the ask for it stands → always a refusal of what was wanted: { ok: false, code, why, asked: 'now' | 'open' | 'refused' | 'not' }.
   *  `by`: { key, name } the conversation it is filed under; `line`, `others`: of settings (src/server/team-line-read.js, and the programs that can change them) */
  function ask({ T, team, by, what, folder = '', agent = '', line = null, others = [], member = '', memberName = '', memberIs = null, lid = null, labelName = '', why: because = '' }) {
    const askId = idOf({ T, what, folder: what === 'member' ? member : folder, agent, is: line ? line.is : '' }), u = todos(), at = PT.toAgentText(String(folder), { kind: 'line', max: 300 });
    const why = what === 'member' ? `only the person takes a conversation into a team` : what === 'folder' ? `${at} is not the lead's own folder nor below it, and the person has not allowed it for this team` : `${at} has settings of its own that give ${labelOf(agent)} more than this team does, and ${others.map(labelOf).join(', ')} in this team can change them without asking`;
    const say = (asked, then) => no(what === 'member' ? 'person_asked' : what === 'folder' ? 'folder_not_allowed' : 'settings_not_allowed', `${why}. ${then}`, { ...(what === 'member' ? { member } : { folder }), asked, ...(asked === 'not' ? {} : { askId }) });
    if (!u) return say('not', 'The person could not be asked now, for the list For you is not read yet: ask again in a moment');
    const of = u.idsWhere((it) => mine(it) && it.action.askId === askId).map((id) => u.get(id)), open = of.find((it) => it.status === 'open'), refused = of.find((it) => it.resolvedBy === 'denied' && now() - (it.resolvedAt || 0) < SAID_NO_MS);
    if (open) return say('open', 'The person was asked and has not answered yet. You are told at your next turn: do not ask again before that');
    if (refused) return say('refused', 'The person said no to it within the last hour, so it is not asked again now. Work where the team may, or say in your own words what it is needed for');
    const w = wordsOf({ memberName, memberIs: memberIs && { ...memberIs, agent: labelOf(memberIs.agent) }, labelName, why: because, what, folder, team: String(team || '').slice(0, 200), agent: labelOf(agent), line, others: others.map(labelOf).join(', ') });
    try {
      const it = u.add(by.key, { origin: 'agent', by: 'agent', kind: 'action', urgency: 'high', sessionName: by.name || null, text: fill(w.text), detail: w.detail.map(fill).join('\n'), i18n: w, action: { type: TYPE, askId, team: T, what, ...(what === 'member' ? { member, asked: now(), ...(lid ? { lid } : {}) } : { folder }), ...(agent ? { agent } : {}), ...(line ? { is: line.is } : {}) } });
      log(`${T}: ${by.key} asks the person for ${what === 'member' ? 'a conversation to come into it' : what === 'folder' ? 'a folder' : `the settings of a folder (${agent})`}`);
      return say('now', `${CN.filedLine(TYPE, it.id, OF.tray())}. You are told the answer at your next turn${what === 'member' ? '' : ': ask again then'}`);
    } catch (e) { const cause = errWord(e); log(`${T}: the person could not be asked (${cause})`); return say('not', 'The person could not be asked now: ask again in a moment'); }
  }

  /** whoever asked hears it at its next turn (the stash, never a wake), by what that conversation is called now */
  function tell(it, text) {
    const key = String(it.sessionKey || ''), cid = key.slice(key.indexOf(':') + 1); if (!cid || !deliver || typeof deliver.stashFor !== 'function') return;
    const filed = { id: cid, at: Number(it.createdAt) || 0 }, to = SB.leftFor(SB.doersNow(namesNow, [filed])[0], filed, now());
    try {
      const st = deliver.stashFor(to.conv, { ...to.stands, source: 'agent', kind: 'notification', fromName: FROM_NAME, ref: `${it.id}:answer`, text: PT.toAgentText(text) });
      if (st && st.stored === false) log(`${it.action.team}: the answer waits for ${key} in memory only (${st.why || 'not on disk'})`);
    } catch (e) { const cause = errWord(e); log(`${it.action.team}: the answer was not left for ${key} (${cause})`); }
  }
  const close = (it, end, person = false) => { const u = todos(); if (u) u.resolveAnswered([it.id], end, person ? { decidedBy: 'person', decidedAt: now() } : null); };
  /** the conversation that was asked for, as it is called now: its id may have changed since (one that cannot be told apart is the one that was named) */
  const memberNow = (a) => { const i = a.member.indexOf(':'), is = SB.doersNow(namesNow, [{ id: a.member.slice(i + 1), at: a.asked || 0 }])[0]; return is && is.id ? `${a.member.slice(0, i)}:${is.id}` : a.member; };
  /** is what it asks for still a question: its team is there and at work, and nobody allowed it meanwhile */
  const stands = (it) => {
    const tk = tasks(), a = it.action; if (!tk || tk.isHeldUnread()) return true;
    const team = tk.ledOf(a.team), raw = team ? tk.get(a.team) : null; if (!team || raw.archived) return false;
    if (a.what === 'member') { const m = memberNow(a); return !(raw.sessions || []).some((k) => sameConversation(k, m)) && !tk.teamsWith(m).length; }
    return a.what === 'folder' ? !team.folders.includes(a.folder) : !TR.sawSettings(team, a.agent, a.folder, a.is);
  };

  /** …and that one comes in: on the group's list, under the label it was asked for where that stands still. Its program is told nothing now: it hears its place with its next turn (src/team-told.js) */
  function takesIn(tk, a) { const now1 = memberNow(a); tk.bind(a.team, now1); const team = tk.ledOf(a.team); if (a.lid && (team.labels || []).some((l) => l.id === a.lid && !l.away)) tk.writeLed(a.team, 'who stands under which label', (led) => TR.withUnder(led, now1, a.lid, now())); }
  /** THE PERSON'S ANSWER (the caller has judged that it is one) → { ok, outcome, say } | { ok: false, code } */
  async function answer(askId, choice) {
    if (!['allow', 'deny'].includes(choice)) return no('bad_answer', 'the answer is allow or deny');
    const u = todos(), tk = tasks(); if (!u || !tk || tk.isHeldUnread()) return no('not_ready', 'VibeSpace is still reading its lists: nothing was changed, press again in a moment');
    const it = u.idsWhere((i) => mine(i) && i.action.askId === askId && i.status === 'open').map((id) => u.get(id))[0]; if (!it) return no('ask_unknown', 'that question is not open any more');
    const a = it.action; if (!stands(it)) { close(it, 'ask-over'); return no('ask_unknown', 'that question is not open any more'); }
    const isMember = a.what === 'member', isFolder = a.what === 'folder', what = isMember ? 'that conversation is a member now: vibespace-team show has it' : isFolder ? `members may work in ${a.folder}` : `${labelOf(a.agent)} may be opened in ${a.folder} with the settings that stood there`;
    if (choice === 'allow') {
      try { TRAIL.saying({ how: 'card', ask: it.id }, () => isMember ? takesIn(tk, a) : tk.writeLed(a.team, 'what the person allowed a team', (led) => (isFolder ? TR.withFolder(led, a.folder) : TR.withSettings(led, { agent: a.agent, folder: a.folder, is: a.is }, now())))); }
      catch (e) { const cause = errWord(e); log(`${a.team}: an answer was not written (${cause})`); return no((e && e.code) || 'failed', 'it could not be written down: nothing was changed, press again'); }
    }
    close(it, choice === 'allow' ? 'allowed' : 'denied', true); log(`${a.team}: the person ${choice === 'allow' ? 'allowed' : 'refused'} ${isMember ? 'a conversation in the team' : isFolder ? 'a folder' : 'the settings of a folder'}`);
    tell(it, choice === 'allow' ? `The person allowed it: ${what}.${isMember ? '' : ' Ask for the member again.'}` : `The person said no: ${isMember ? 'that conversation stays outside the team. Open one of your own if the work needs it' : isFolder ? `no member works in ${a.folder}` : `${labelOf(a.agent)} is not opened in ${a.folder} as its settings stand`}.${isMember ? '' : ' Work where the team may.'}`);
    const kept = choice !== 'allow' || await tk.persisted(null, { press: true });   // (the card is closed by then: of two devices the first press is the answer. Not on the disk yet: what was allowed stands and is written by itself, and `notOnDisk` has the page say that a restart before it undoes it)
    return { ok: true, outcome: choice === 'allow' ? 'allowed' : 'denied', say: { key: choice !== 'allow' ? SAY.denied : isMember ? SAY.member : isFolder ? SAY.folder : SAY.settings }, ...(kept ? {} : { notOnDisk: true }) };
  }

  /** a card whose question is none any more goes: its team ended or was put away, or it was allowed on another road. Asked with each change of the session list */
  function sweep() { const u = todos(); if (!u) return; for (const id of u.idsWhere((it) => mine(it) && it.status === 'open' && !stands(it))) close(u.get(id), 'ask-over'); }

  return { ask, answer, sweep };
}

module.exports = { create, TYPE, FROM_NAME, SAID_NO_MS };
