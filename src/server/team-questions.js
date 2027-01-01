'use strict';
/**
 * A MEMBER'S QUESTION LIES WITH ITS LEAD, OR WITH THE PERSON (row B-5418). ORCH: whom it goes to says PURE src/team-question.js; the record is the item of For you it always was (src/user-todos.js `lies`), and nothing of it is kept here.
 *   put      asked by the two doors of an agent's question (src/agent-routes/status.js) before anything is written: with whom will it lie
 *   tell     …and behind it: whoever leads reads it as a message of that member (src/server/groups-engine.js sendToAgent), which has the pace, the ceiling on unasked turns, its log on the disk and the person's own page. An urgent one wakes it, once; any other
 *            waits for the turn it has anyway. A message that does not go out, or an urgent one that wakes nobody: the question is the person's, at once
 *   board    a waiting state with no question beside it is one, of its own words; the question that follows takes its place
 *   answer, pass   whoever leads answers it (the member is woken for that, unless --no-wake), or passes it on to the person, whose reply goes straight to the member
 *   closeWith   a member that whoever leads puts away takes its questions with it: closed unanswered, by that name and with that member. What only the person can answer is over with the program that asked
 *   sweep    what waits is looked at anew at each change of the session list and of the list of archived conversations, at a start of VibeSpace, and every half minute while something waits: the lead is gone, stands at its limit, rests for half an hour, has had it for two
 *            hours, or another one leads. It moves a card and starts no turn. A question of a member that the person archived is over, wherever it lay
 *   waiting  the questions that still wait for a conversation that leads, in words for the head of a turn it has anyway (src/agent-routes.js): put together at each, kept nowhere
 *            A lead that is away for a moment (a restart, another account) is not gone: that counts after two minutes (GRACE_MS)
 *   THE PERSON'S ANSWER IS TOLD TO WHOEVER LEADS TOO (`over`), at its next turn: it would lead on without knowing.
 */
const crypto = require('crypto');
const PT = require('../peer-text.js');
const TQ = require('../team-question.js');
const { hearing } = require('../wake-heard.js');
const { SAID_BYTES, bytesOf } = require('../team-approval-words.js');   // what one message of the groups hands over whole, in its lines: a longer one is folded and says where the rest stands, as ever
const RIGHTS = require('../team-rights.js');
const LAB = require('../team-labels.js');
const { normalizeStoppedBy } = require('../stopped-by.js');
const { turnOf } = require('./turn-facts.js');
const { sameConversation, conversationOf } = require('../task-membership.js');

const BOARD = 'team-board', FROM_NAME = 'VibeSpace teams', WAITS = Object.freeze(['blocked', 'needs-input']);
const LONG = Object.freeze(['lead_rests', 'not_answered']);   // (what has lasted long enough by itself: no second look)
const GRACE_MS = 2 * 60 * 1000, TICK_MS = 30 * 1000, UNTOLD_MS = 60 * 1000;
const no = (code, why, more = {}) => ({ ok: false, code, why, ...more });
const errWord = (e) => String((e && (e.code || e.name)) || 'an error');
const own = (key) => typeof key === 'string' && !!key && !key.startsWith('webui:');

/**
 * @param {object} o
 * @param {() => object|null} o.tasks       the Task Group store
 * @param {() => object|null} o.userTodos   For you
 * @param {() => object|null} o.statuses    the board (src/session-status.js)
 * @param {() => Iterable<[string, object]>} o.sessions   the live conversations
 * @param {(s: object, id: string) => string|null} o.keyOf  a live one's key
 * @param {(key: string) => string|null} o.nameOf   one that does not run, by its name
 * @param {(key: string) => boolean|null} o.putAway   did the person archive that conversation; null: nobody can say
 * @param {(what: object) => Promise<object>} o.send  a message from one agent to another (src/server/groups-engine.js sendToAgent, with the pace of its sender)
 * @param {object} o.deliver                the stash of an agent's next turn
 * @param {() => Promise} o.begun           once all that ran is back on the list: before that a lead that is not there says nothing
 */
function create({ tasks, userTodos, statuses, sessions, keyOf, nameOf = () => null, putAway = () => null, send, deliver = null, begun = () => Promise.resolve(), now = Date.now, log = () => { } }) {
  let ready = false, from = now(), timer = null;
  const worked = new Map(), odd = new Map(), busy = new Set();   // lead → when it was last seen at work · question → { why, at }: since when something is wrong · the ones an answer is on its way for
  const todos = () => { const u = userTodos(); return u && !u.isHeldUnread?.() ? u : null; };
  const store = () => { const tk = tasks(); return tk && !tk.isHeldUnread() ? tk : null; };
  const liveOf = (key) => { for (const [id, s] of sessions()) { const k = keyOf(s, id); if (k && sameConversation(k, key)) return { id, s }; } return null; };
  const nameNow = (key) => { const hit = liveOf(key); return (hit && hit.s.name) || nameOf(key) || key; };
  const line = (t, max = 300) => PT.toAgentText(String(t), { kind: 'line', max });
  /** the team a conversation is of now → { T, team, here } | null */
  function placeOf(key) { const tk = store(), T = tk && key ? tk.teamsWith(key)[0] : null; return T ? { T, team: teamFor(tk, T, key), here: tk.get(T).sessions || [] } : null; }
  /** THE TEAM AS IT IS FOR ONE OF IT: whoever leads that one is the nearest above it, the lead of its label before the team's (src/team-labels.js). A team without labels is as it was */
  function teamFor(tk, T, key) { const team = tk.ledOf(T); if (!team || !team.labels) return team; const here = tk.get(T).sessions || [], me = here.find((k) => sameConversation(k, key)), by = me && LAB.leadOver(LAB.treeOf(team, here, sameConversation), me); return by ? { ...team, lead: by } : team; }
  /** …and whoever leads it from any place above */
  const leadsIt = (T, by, key) => { const tk = store(), team = tk && tk.ledOf(T); if (!team) return false; if (team.lead && sameConversation(team.lead, by)) return true; if (!team.labels) return false; const here = tk.get(T).sessions || [], me = here.find((k) => sameConversation(k, key)); return !!me && LAB.leadsOver(LAB.treeOf(team, here, sameConversation), me).some((k) => sameConversation(k, by)); };
  /** what is known of whoever leads. A limit that stopped its last turn stands until its next one runs (src/stopped-by.js) */
  function leadFacts(key) {
    const hit = key ? liveOf(key) : null; if (!hit) return { runs: false };
    const by = normalizeStoppedBy(hit.s._stoppedBy); return { runs: true, terminal: hit.s.mode === 'terminal', limited: !!by && by.kind !== 'overload' && turnOf(hit.s) !== 'running' };
  }
  /** since when it has had no turn; null: it is in one. Never earlier than this VibeSpace knows */
  function restsSince(key) {
    const hit = liveOf(key), s = hit && hit.s; if (s && turnOf(s) === 'running') { worked.set(key, now()); return null; }
    return Math.max(from, worked.get(key) || 0, ...(s ? [s._turnOpenedAt, s._userInputAt, s._machineInputAt].map((t) => Number(t) || 0) : []));
  }

  /** WITH WHOM WILL IT LIE → null: the person's as ever | { lies } | { right: the key of whoever leads } */
  function put(key, { urgency = null, act = false } = {}) {
    const p = todos() ? placeOf(key) : null; if (!p) return null;   // (the list cannot be read: no question can be kept there, so nobody is said to wait for a lead)
    const v = TQ.goesTo({ ...p, asker: key, urgency, act, lead: leadFacts(p.team.lead) }); if (!v) return null;
    return v.right ? { right: v.lead } : { lies: { team: p.T, with: v.with, lead: v.lead, since: now(), ...(v.why ? { why: v.why } : {}) } };
  }
  const markOf = (item) => crypto.createHash('sha256').update(JSON.stringify([item.text, item.detail || '', item.options || []])).digest('hex').slice(0, 16);
  /** it is the person's from here on; what the board says of its member goes along */
  function toPerson(id, why) {
    const u = todos(), it = u && u.get(id); if (!it || !it.lies) return; const moved = u.setLies(id, { ...it.lies, with: 'person', why, since: now() });
    if (moved) { log(`${it.lies.team}: the question ${id} went to the person (${why})`); boardFollows(it.sessionKey); }
  }
  /** THE WORD ON THE BOARD GOES WHERE THE QUESTION GOES: with the person as soon as one open question of that member lies there */
  function boardFollows(key) {
    const st = statuses(), u = todos(), rec = st && st.get(key); if (!u || !rec || !TQ.withLead(rec)) return;
    const at = u.forSession([key]).find((i) => i.lies && i.lies.with === 'person'); if (at) st.setLies(key, { ...at.lies });
  }

  /** THE LEAD IS TOLD, in the words that stand, once: again only where they changed, or where it is urgent by now → { woke } */
  async function tell(id, right = null) {
    const u = todos(), it = u && u.get(id); if (!it || it.status !== 'open' || !own(it.sessionKey)) return { woke: false };
    if (right) { if (own(right)) await go({ key: it.sessionKey, to: right, text: TQ.byRight(it) }); return { woke: false }; }
    if (!TQ.withLead(it)) return { woke: false };
    const urgent = it.kind !== 'notice' && TQ.isUrgent(it.urgency), mark = markOf(it), t = it.lies.told; if (t && t.mark === mark && (t.urgent || !urgent)) return { woke: false };
    if (!own(it.lies.lead)) { toPerson(id, 'not_told'); return { woke: false }; }
    const text = TQ.toLead(it), r = await go({ key: it.sessionKey, to: it.lies.lead, text, wake: urgent, set: it.kind !== 'notice' && bytesOf(text) <= SAID_BYTES }), heard = urgent ? wokeBy(r) : !!r.ok;
    const is = todos() && todos().get(id); if (!is || is.status !== 'open' || !TQ.withLead(is)) return { woke: false };   // (answered, or moved on, while it was on its way)
    if (!heard) { log(`${is.lies.team}: whoever leads could not be told of ${id} (${r.code || 'nobody was woken'})`); toPerson(id, 'not_told'); return { woke: false }; }
    if (is.kind === 'notice') { todos().setStatus(id, 'done', 'agent'); return { woke: false }; }   // (nothing is due on it: it is over once it is told)
    todos().setLies(id, { ...is.lies, told: { at: now(), urgent, mark }, first: is.lies.first || now() }); arm(); return { woke: urgent };
  }
  /** did an urgent one reach somebody: a turn was begun for it, or is, by itself, as what holds its wake ends (src/wake-heard.js). That is waited for as an answer is: half an hour in which the lead has no turn, and it is the person's (`sweep`) */
  const wokeBy = (r) => hearing(r, now()).heard !== 'no';
  /** a message of `key` to another of the team. An @ in it calls nobody (`plain`) */
  async function go({ key, to, text, wake = false, set = false }) { try { return (await send({ from: conversationOf(key), to: conversationOf(to), text, wake, plain: true, ...(set ? { set: true } : {}) })) || no('failed', 'no answer'); } catch (e) { return no(errWord(e), 'the message groups gave no answer'); } }

  /** A QUESTION WAS FILED by the ask itself: the one that its board had put in its place is over, and whoever leads is told → { woke, item: as it stands now } */
  async function asked(item, to) {
    const u = todos(); if (!u || !to) return { woke: false, item };
    if (to.lies) closeBoard(item.sessionKey); const r = await tell(item.id, to.right || null); return { ...r, item: u.get(item.id) || item };
  }
  const closeBoard = (key) => { const u = todos(); if (u) for (const id of u.idsWhere((i) => i.sessionKey === key && i.itemKey === BOARD && i.status === 'open')) u.setStatus(id, 'done', 'agent'); };
  /** WHAT THE BOARD SAYS IS SET. `to`: what `put` said of it. → the item as it stands, or null: there is none */
  async function board(key, rec, to, { name = null, cwd = null } = {}) {
    const u = todos(); if (!u) return null; if (!rec || !WAITS.includes(rec.state) || !to || !to.lies) { closeBoard(key); return null; }
    if (to.lies.with !== 'lead') return null; const asksItself = u.forSession([key]).find((i) => i.lies && i.itemKey !== BOARD); if (asksItself) { boardFollows(key); return asksItself; }
    const had = u.forSession([key]).find((i) => i.itemKey === BOARD), words = rec.reason || (had && had.text); if (!words) return null;
    try { const it = u.add(key, { text: words, detail: rec.detail, urgency: rec.urgency || 'normal', by: 'agent', origin: 'agent', itemKey: BOARD, sessionName: name, cwd, lies: to.lies }); await tell(it.id); boardFollows(key); return u.get(it.id); }
    catch (e) { const cause = errWord(e); log(`what ${key} waits for could not be put to its lead (${cause})`); statuses()?.setLies(key, { ...to.lies, with: 'person', why: 'not_told' }); return null; }
  }

  // ── WHAT WHOEVER LEADS DOES WITH IT (src/server/team-acts.js has asked that it leads) ──
  const ofTeam = (u, T) => u.idsWhere((i) => i.lies && i.lies.team === T).map((id) => u.get(id));
  /** …and the open ones of its members that never lay with a lead: put before the person by a right, or before there was a lead to ask */
  function asksOf(T) {
    const u = todos(), tk = store(), t = u && tk ? tk.get(T) : null, lead = t && tk.ledOf(T) && tk.ledOf(T).lead; if (!t) return [];
    const here = (t.sessions || []).filter((k) => !sameConversation(k, lead)); return here.length ? u.forSession(here).filter((i) => !i.lies && TQ.inWords(i)) : [];
  }
  function find(T, word) {
    const u = todos(); if (!u) return no('not_ready', 'the list of questions is not read yet: nothing was done, ask again in a moment');
    const w = String(word || '').trim().replace(/^#/, '').toLowerCase(), all = ofTeam(u, T), hits = all.filter((i) => i.id === w), some = hits.length ? hits : w.length >= 6 ? all.filter((i) => i.id.startsWith(w)) : [];
    if (some.length > 1) return no('question_unclear', `"${line(word, 80)}" means ${some.length} questions: name one whole`);
    const other = some.length ? null : asksOf(T).find((i) => i.id === w); if (other) return no('with_the_user', `${other.id} was put before the user, and only the user answers it: nothing was done`);
    if (!some.length) { const open = all.filter((i) => i.status === 'open'); return no('no_question', `there is no question "${line(word, 80)}" in this team${open.length ? `: open are ${open.slice(0, 20).map((i) => i.id).join(', ')}` : ', and none is open'}`); }
    const it = some[0]; return it.status === 'open' ? { ok: true, u, it } : no('question_over', `${it.id} is over already: ${{ lead: 'it was answered from here', reply: 'the user answered it', user: 'the user closed it', agent: 'the member took it back' }[it.resolvedBy] || 'it was closed'}. Nothing was sent`);
  }
  const landed = async (u) => ((await u.persisted()) === false ? { notOnDisk: true } : {});
  const theirs = (T, me, it) => (leadsIt(T, me, it.sessionKey) ? null : no('no_right', `${it.id} is of a member that another one leads: nothing was sent`));
  async function answer(T, me, { question, text, quiet = false }) {
    const f = find(T, question); if (!f.ok) return f; const not = theirs(T, me, f.it); if (not) return not; const { u, it } = f, said = String(text || '').trim(); if (!said) return no('bad_args', 'the answer has no words in it: nothing was sent');
    if (busy.has(it.id)) return no('not_ready', 'an answer to it is on its way already: nothing was sent'); busy.add(it.id);
    try {
      const r = await go({ key: me, to: it.sessionKey, text: TQ.answered(it, said), wake: !quiet }); if (!r.ok) return no(String(r.code || 'failed').replace(/-/g, '_'), `the answer did not reach ${line(nameNow(it.sessionKey), 80)}: ${line(r.error || r.why || 'no reason was given', 500)}. The question stays open`);
      const done = u.resolveByLead(it.id, { by: me, name: nameNow(me), text: said }), first = (l) => Array.isArray(l) && l.length > 0; log(`${T}: ${me} answered ${it.id}`);
      return { ok: true, question: it.id, member: it.sessionKey, name: line(nameNow(it.sessionKey), 80), ...(first(r.woke) || first(r.queued) || first(r.later) || r.starting ? { woke: true } : {}), ...(done ? {} : { late: true }), ...(await landed(u)) };
    } finally { busy.delete(it.id); }
  }
  async function pass(T, me, { question, text = null }) {
    const f = find(T, question); if (!f.ok) return f; const not = theirs(T, me, f.it); if (not) return not; const { u, it } = f; if (busy.has(it.id)) return no('not_ready', 'an answer to it is on its way: nothing was done');
    const said = String(text || '').trim() || null, was = it.lies;
    if (was.with === 'person' && was.passed && (!said || said === was.passed.note)) return { ok: true, question: it.id, member: it.sessionKey, name: line(nameNow(it.sessionKey), 80), already: true };
    if (!u.setLies(it.id, { ...was, with: 'person', why: 'passed', since: was.with === 'person' ? was.since : now(), passed: { by: me, name: nameNow(me), at: now(), note: said } })) return no('question_over', `${it.id} is over already: nothing was done`);
    boardFollows(it.sessionKey); log(`${T}: ${me} passed ${it.id} on to the person`);
    const r = own(it.sessionKey) ? await go({ key: me, to: it.sessionKey, text: `Your question ${it.id} («${it.text.slice(0, 200)}») is before the user now. The answer comes to you from the user.` }) : no('no_id', '');
    return { ok: true, question: it.id, member: it.sessionKey, name: line(nameNow(it.sessionKey), 80), ...(r.ok ? {} : { untold: true }), ...(await landed(u)) };
  }
  /** what is open in the team, for `show`: whoever leads sees all of it, another one its own → [{ id, from, text, detail?, urgent?, at, with, why? }] */
  function open(T, me, leads) {
    const u = todos(); if (!u) return null;
    return [...ofTeam(u, T).filter((i) => i.status === 'open'), ...asksOf(T)].filter((i) => leads || sameConversation(i.sessionKey, me)).map(rowOf);
  }
  const rowOf = (i) => ({ id: i.id, from: i.sessionKey, text: line(i.text, 500), ...(i.detail ? { detail: PT.toAgentText(i.detail.slice(0, 2000), { kind: 'block' }) } : {}), ...(i.options ? { options: i.options.map((o) => line(o, 60)) } : {}), ...(TQ.isUrgent(i.urgency) ? { urgent: true } : {}), at: new Date(i.createdAt).toISOString(), with: i.lies ? i.lies.with : 'person', ...(i.lies && i.lies.why ? { why: i.lies.why } : {}) });

  /** A MEMBER THAT IS PUT AWAY TAKES ITS QUESTIONS WITH IT. The archive asks it behind the end of the program, for `ids`: what that conversation has open by then. What it asked in words is closed by the name of whoever leads, and told back in its words. What it did not
   *  ask in words (a permission, a sign-in, a card) is no lead's to answer, and is over with the program that asked: nothing is granted, and its door hears of the end as of any other. What a door will not have ended so, a running job's question, and one that an answer is on
   *  its way for stay open. `name`: what the member was called while it ran; else as it was called when it asked → { changed, decisions: stays the person's, questions: as `show` has them, cards } */
  function closeWith(T, me, key, ids, name = null) {
    const u = todos(), out = { changed: [], decisions: [], questions: [], cards: [] }; if (!u) return out;
    const its = ids.map((id) => u.get(id)).filter((i) => i && i.status === 'open' && !busy.has(i.id) && sameConversation(i.sessionKey, key)), asked = its.filter(TQ.inWords), rows = asked.map(rowOf);
    const shut = u.closeWithMember(asked.map((i) => i.id), { by: me, name: nameNow(me), member: name || asked.map((i) => i.sessionName).find(Boolean) || nameNow(key) }); out.questions = rows.filter((r) => shut.includes(r.id));
    for (const i of its) {
      if (TQ.inWords(i)) continue; let why = i.jobId ? 'a job asks it' : null; if (!why) { try { u.setStatus(i.id, 'done', 'ask-over'); } catch (e) { why = errWord(e); } }
      const is = u.get(i.id); if (is && is.status === 'open') { out.decisions.push(i.id); log(`${T}: ${i.id} stays open beside the end of its member (${why || 'its door keeps it'})`); } else out.cards.push({ id: i.id, text: line(i.text, 300) });
    }
    out.changed = [...shut, ...out.cards.map((c) => c.id)]; if (shut.length) log(`${T}: ${me} put ${key} away, and ${shut.length} open question${shut.length === 1 ? '' : 's'} with it`); return out;
  }
  const written = async () => { const u = todos(); return u ? landed(u) : {}; };

  /** THE PERSON ANSWERED ONE, OR IT WAS TAKEN BACK: whoever leads its member hears it at its next turn, at no cost. Of every question of a member, also one that a right put before the person */
  function over(item, { status, by } = {}) {
    if (!item || status === 'open' || item.kind === 'notice' || !(item.via === 'ask' || (item.lies && by !== 'agent')) || !['reply', 'user', 'agent'].includes(by) || (by === 'agent' && !(TQ.withLead(item) && item.lies.told))) return;
    const p = placeOf(item.sessionKey), lead = p && p.team.lead; if (!own(lead) || sameConversation(lead, item.sessionKey) || !deliver || typeof deliver.stashFor !== 'function') return;
    try { const st = deliver.stashFor(conversationOf(lead), { source: 'agent', kind: 'notification', fromName: FROM_NAME, ref: `${item.id}:over`, text: PT.toAgentText(TQ.overFor(item, nameNow(item.sessionKey), by), { kind: 'block' }) }); if (st && st.stored === false) log(`${p.T}: the end of ${item.id} waits for its lead in memory only (${st.why || 'not on disk'})`); }
    catch (e) { const cause = errWord(e); log(`${p.T}: the end of ${item.id} was not left for its lead (${cause})`); }
  }

  /** WHAT WAITS, LOOKED AT ANEW */
  function sweep() {
    const u = todos(), tk = store(); if (!ready || !u || !tk) return; const t = now(), waits = u.itemsWithLead(), moved = u.idsWhere((i) => i.status === 'open' && i.lies && i.lies.with === 'person').map((id) => u.get(id)).filter(TQ.inWords);   // (what a member only told them is theirs to read: no answer is due that could be over)
    for (const id of [...odd.keys()]) if (![...waits, ...moved].some((i) => i.id === id)) odd.delete(id);
    /** …and one of a member that the person archived: nobody waits for that answer any more, and an old member's question is what the person did not want to find. The record says that it ended with that */
    const ends = (it) => { odd.delete(it.id); if (!TQ.inWords(it)) u.resolveAnswered([it.id], 'ask-over'); else u.closeWithMember([it.id], { by: TQ.BY_USER, member: it.sessionName || nameNow(it.sessionKey) }); log(`${it.lies.team}: ${it.id} is over, for the person put its member away`); };
    for (const it of moved) { const had = odd.get(it.id); if (putAway(it.sessionKey) !== true) odd.delete(it.id); else if (!had) odd.set(it.id, { why: 'put_away', at: t }); else if (t - had.at >= TICK_MS) ends(it); }   // (half a minute on, however often somebody looks: what was archived by a slip and is back by then keeps its question)
    for (const it of waits) {
      if (busy.has(it.id)) continue; const T = it.lies.team, team = teamFor(tk, T, it.sessionKey), raw = team ? tk.get(T) : null, lead = team && team.lead;
      const v = TQ.movesOn({ lies: it.lies, team, away: !raw || !!raw.archived, here: (raw && raw.sessions) || [], asker: it.sessionKey, urgency: it.urgency, lead: leadFacts(lead), rests: lead ? restsSince(lead) : null, now: t });
      if (!v) { odd.delete(it.id); if (!it.lies.told && t - it.lies.since > UNTOLD_MS) tell(it.id).catch(() => { }); continue; }   // (a stop of VibeSpace between the filing and the message)
      if (v.lead) { odd.delete(it.id); u.setLies(it.id, { ...it.lies, lead: v.lead, since: t, told: null, first: TQ.askedSince(it.lies) }); log(`${T}: ${it.id} goes to whoever leads now`); tell(it.id).catch(() => { }); continue; }
      const had = odd.get(it.id); if (!LONG.includes(v.why) && (!had || had.why !== v.why)) { odd.set(it.id, { why: v.why, at: t }); continue; }
      if (v.why === 'left_team' && putAway(it.sessionKey) === true) { if (t - had.at >= TICK_MS) ends(it); continue; }
      if (LONG.includes(v.why) || t - had.at >= GRACE_MS) { odd.delete(it.id); toPerson(it.id, v.why); }
    }
    arm();
  }
  function arm() { const u = todos(); if (timer || !ready || !u || !(odd.size || u.itemsWithLead().length)) return; timer = setTimeout(() => { timer = null; sweep(); }, TICK_MS); timer.unref?.(); }
  const stop = () => { clearTimeout(timer); timer = null; };
  /** WHAT STILL WAITS FOR THE CONVERSATION `key`, where it leads, in words, or ''. Not what `beside` has already, the messages that ride the same turn, and not one that is only just being told. `short`: its one line, where there is no room for more */
  function waiting(key, { beside = '', short = false } = {}) {
    const u = todos(), tk = own(key) ? store() : null; if (!u || !tk) return ''; const t = now(), leads = (T, asker) => { const l = teamFor(tk, T, asker); return !!l && !!l.lead && sameConversation(l.lead, key); };
    const its = u.itemsWithLead().filter((i) => i.kind !== 'notice' && !busy.has(i.id) && leads(i.lies.team, i.sessionKey) && t - TQ.askedSince(i.lies) >= UNTOLD_MS && !beside.includes(i.id));
    return TQ.stillWaits(its.map((i) => ({ id: i.id, name: line(nameNow(i.sessionKey), 60), text: line(i.text, 160), at: TQ.askedSince(i.lies), urgent: TQ.isUrgent(i.urgency) })), t, { short });
  }
  Promise.resolve(begun()).then(() => { ready = true; from = now(); const u = userTodos(); if (u && u.isHeldUnread?.()) u.whenRead(sweep, 'the questions that lie with a lead'); else sweep(); }, () => { ready = true; });
  userTodos()?.onStatus?.(over);

  return { put, asked, board, answer, pass, open, closeWith, written, waiting, sweep, stop, leadFacts, go };   // (the last two: a member's request for a permission goes the same way, src/server/team-approvals.js)
}

/** what the two doors ask where nothing is wired (a suite, a hub that starts): every question is the person's, as ever */
const NONE = Object.freeze({ put: () => null, asked: async (item) => ({ woke: false, item }), board: async () => null, open: () => null, closeWith: () => ({ changed: [], decisions: [], questions: [], cards: [] }), written: async () => ({}), waiting: () => '', sweep: () => { } });
let installed = NONE;
const install = (one) => { installed = one || NONE; return installed; };
const current = () => installed;
module.exports = { create, install, current, WAITS, BOARD, GRACE_MS, TICK_MS };
