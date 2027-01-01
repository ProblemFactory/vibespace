'use strict';
/**
 * THE TURN LOG — ORCH, THE ONE WRITER of `data/usage-history/turns-<month>.ndjson` (design «what was spent», section 1): a line as a turn
 * starts, saying what started it, and one at its end. The words of a line, the book folded from them and the sums: PURE src/turn-lines.js.
 *
 * WHO TELLS IT. The start and the end: the conversation's own stream — a Claude chat's by its one opener (src/server/session-brain.js, both
 * feeds), Codex's and the ACP programs' by their readers (src/server/stdout), a terminal's by its prompt and stop hooks (src/agent-routes.js).
 * WHO started it: the program's record says the KIND (a person's stamp, a message of another conversation, a helper that ended…) and names a
 * sender by a NAME alone; the SEND DOORS say who that was: `sent()` at each of them, before the frame goes, with the sender's id. The two are
 * matched by the message's id or by its words (kept in memory for that, never written). No match: the kind and the name stand, with no id. A send
 * that only WAITS is never taken for what began a turn: a turn that nothing names is a goal's round, or «unknown».
 *
 * THE CLOCK is the program's own, as in the ledger: `said()` hears the stamp of each of its records. A turn begins at its first one and ends at its
 * last, so lines that reach the hub hours late (a dead bridge, a computer that slept) and a machine whose clock is off put nobody's turn on another.
 *
 * WHAT IS KEPT OF A CONVERSATION is this hub life's memory alone (a WeakMap, no field on the session): the turn that is open, the last one, the
 * sends not met yet, the helpers its turns launched. A hub that starts knows none of it, so it says `up`, and what was open is «unknown» from
 * the last moment the log has to the next opening it sees (the rule of session-brain noteTurnAttach). A re-attach inside one hub life begins an
 * «unknown» stretch by a line of its own, at the last thing that was heard.
 *
 * WHO WRITES INTO A RUNNING TURN is noted under it (`joined`), and pays nothing for it: the turn is its opener's. The doors know that words go into it, the program's word tells it of words that waited.
 *
 * A TURN THAT RAN AS ITS HUB OR ITS PROGRAM WENT. In the log of a hub that went it has no end, whatever became of it: the program may have ended it while nobody listened. So the next hub asks whoever is there again (`back`: its
 * conversation is taken up; `goneBefore`: its program was found gone) and says it: it runs on, and has its end when it ends; it is over, unseen; or it was LEFT OPEN, its program went in the middle of it. That last one, and a program
 * that goes by itself while this hub looks on (`gone`, `itself`), is what `leftOpen` tells. Nothing is said where nobody can know: a machine that does not answer, a terminal (a stop there says nothing), what a hub before this rule left.
 *
 * A line is held until its conversation's id, its opener and its first record are known, at the latest until the turn's end. It goes through THE ONE APPENDER (src/device-audit.js journal, the store writer's thread): nothing here waits for a disk.
 */
const fs = require('fs');
const path = require('path');
const L = require('../turn-lines.js');
const { sameConversation } = require('../task-membership.js');
const { turnOf, turnKnown, unread } = require('./turn-facts.js');
const { readWhole } = require('../read-exact.js');
const HEARD = require('./heard-marks.js');   // what was said while no hub listened is heard as a chat is taken up
const { eachLine } = require('../ndjson-lines.js');
const { daysOf } = require('../zone-days.js');

const CAUSES_MAX = 30, HELPERS_MAX = 300, PLACES_MAX = 60, CAUSE_KEEP_MS = 24 * 3600e3, HEAD = 160, LONG = 40, JOIN_MS = 10e3;   // JOIN_MS: a post that did not go is known by then
const GOAL_DOOR = 'set-goal', REVIEW_DOOR = 'review-start';   // the ids of the two doors that ask for a turn and send no message (src/ws-handler.js)
const LEFT_BACK_MS = 7 * L.DAY_MS, TAIL = 256 * 1024, LEFT_MAX = 50, GONE_MS = 5000;   // how far back a start reads what was left open, in pieces of so many bytes, and how many such turns of one conversation are kept · a program that was found gone is judged so much later: another one may have the conversation
const LOOK_BACK_MS = 35 * L.DAY_MS;   // how far before an ask's beginning a turn may have started, or a helper's file have begun

/** THE ONE PLACE THAT SAYS WHERE A TURN STANDS, asked as it starts and frozen in its line: `label` { id, name } of the team it works under,
 *  `under` the keys of the book of decisions its conversation was opened by, `pay` the key of the right a paid account is used by. They are
 *  EMPTY until the team by labels and that book stand: whoever builds them answers here (`wire({ placeOf })`, called in server.js), and
 *  nowhere else. A turn that carries on another one never asks: it takes that turn's place. */
const PLACE_OF = (sid, session) => ({ label: null, under: null, pay: null });   // eslint-disable-line no-unused-vars

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const REMINDER = 'stop-nudge', RUNS_ALONE = /^\/(?:compact|review)\b/;   // VibeSpace's own reminder turn · the commands of a Codex chat that are a turn with no message in it
/** does a goal run there, so that its program begins turns of its own? */
const goalRuns = (s) => !!s._goal && /^(?:active)?$/i.test(s._goalStatus || '');
/** has its program, or its wrapper, said since the hub began whether a turn runs there? A start puts «none» down before anybody has spoken, and that is no word of theirs */
const spoke = (s) => s._turnStateSeen === true || s._turnTold === true, runsThere = (s) => turnOf(s) !== 'idle' && !unread(s);
const sidOf = (s) => (s && (s.claudeSessionId || s.backendSessionId)) || null;

/**
 * @param {string} o.dir          data/usage-history
 * @param {(sid: string, session: object, at: number) => object|null} [o.taskOf]   the task a conversation holds now: { id, name, group } · { id: 'several' } · null
 * @param {(a: string, b: string) => boolean} [o.sameTeam]   are two conversations of one team?
 * @param {(text: string) => string} [o.mask]   a name as it may be kept (the secrets the hub knows, masked)
 */
function create({ dir, placeOf = PLACE_OF, taskOf = () => null, sameTeam = () => false, mask = (t) => t, usageHistory = null, writer = null, now = () => Date.now(), later = setTimeout, onLeft = tellLeft, log = (m) => console.warn(m) }) {
  const W = () => writer || require('../store-writer.js').storeWriter();
  const queues = new Map(), bornAt = now(), life = bornAt.toString(36);
  const lefts = new Map(), firstHere = new Map(); let found = null, reading = null;   // conversation → its turns that were left open · …→ when its first turn in this life began · what the hubs before left
  const takenUp = new Map(), went = new WeakMap(), due = new Map();   // conversation → the chats that a start took up again (two cards may stand for one: the second is taken off) · …one that is gone since: by itself? · conversations whose program was found gone, not judged yet
  const mem = new WeakMap(), openNow = new Set();   // session → what this hub life knows of it · the conversations with an open turn (their lines may not be written yet)
  let n = 0, faults = 0;
  const newId = () => `${life}-${(++n).toString(36)}`;
  const safe = (v, d) => { try { const r = v(); return r === undefined ? d : r; } catch (e) { fault(e); return d; } };
  function fault(e) { if (faults++ === 0) log(`[turn-log] a turn was not noted as it should be (${(e && (e.code || e.name)) || 'an error'}) — said once, counted after that`); }

  function queueOf(month) {
    if (queues.has(month)) return queues.get(month);
    const file = path.join(dir, L.fileOf(month));
    /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
    function askTurns(o) { return W().dirty(file, { name: 'usage-turns.write', ...o }); }
    const q = require('../device-audit.js').journal({ file, bound: Infinity, ask: askTurns, durable: () => W().durable(file), log, unread: 'wait', atStop: 'again' });
    queues.set(month, q);
    return q;
  }
  const put = (line, before = '', month = line.at) => { queueOf(L.monthOf(month)).append(before + JSON.stringify(line) + '\n', { keep: true }); };

  const memOf = (s) => { let m = mem.get(s); if (!m) mem.set(s, m = { open: null, before: null, over: null, last: null, stopped: null, goal: null, due: null, tells: false, off: null, causes: [], helpers: new Map(), places: new Map(), names: new Map() }); return m; };
  /** NOW, BY THE CLOCK OF THE PROGRAM'S MACHINE: the hub's, less how far behind it the freshest record came. Only for what no record of its own dates */
  const here = (m) => now() - ((m && m.off) || 0);
  /** MASKED WHOLE, then cut (src/turn-lines.js starter): a key that was cut first is no longer known for one */
  const named = (b) => (b && b.name ? { ...b, name: safe(() => String(mask(String(b.name))), null) } : b);

  /** a sender as a door knows it → what a line says: another conversation is a `member` of one's team or `outside` it, as of now */
  const whoIs = (by, sid) => L.starter(named(!by || by.kind !== 'agent' ? by : { ...by, kind: by.id && sid && safe(() => sameTeam(String(by.id), sid), false) === true ? 'member' : 'outside' }));
  /** A SEND DOOR, BEFORE ITS FRAME GOES: `by` { kind, id, name } (kind 'agent' = another conversation: member or outside is found here), `w` the
   *  door's own word (a spend reason), `text` the words that go, `name` as the program is told it, `msgId` the frame's id (or the door's own, for a
   *  goal and a review: the latest one stands), `rides` it joins the turn that runs (`joins`: it does if one runs, else it begins one), `typed` a person's words. → a function for a send that did not go */
  function sent(session, { by = null, w = null, text = null, name = null, msgId = null, rides = false, joins = false, typed = false } = {}) {
    if (!session || typeof session !== 'object') return () => { };
    try {
      const m = memOf(session), full = norm(text), at = now(), o = m.open && !m.open.term && (rides || joins) ? m.open : null;
      const c = { by: whoIs(by, sidOf(session)), w, name: name ? String(name) : null, msgId: msgId ? String(msgId) : null, rides: rides || (joins && !!o), typed, at, head: full.slice(0, HEAD), tail: full.slice(-HEAD), whole: full.length <= HEAD };
      if (o) o.joins.push({ c, at: here(m) });
      m.causes = m.causes.filter((x) => at - x.at < CAUSE_KEEP_MS && (!c.msgId || x.msgId !== c.msgId)).concat(c).slice(-CAUSES_MAX);
      return () => { m.causes = m.causes.filter((x) => x !== c); if (o) o.joins = o.joins.filter((j) => j.c !== c); };
    } catch (e) { fault(e); return () => { }; }
  }
  /** …the words of a long one by how they begin AND how they end: what a group sends begins with the group, its id and the time, and says who wrote behind that */
  const same = (c, words) => !!c.head && !!words && (c.whole ? words === c.head || (c.head.length >= LONG && words.includes(c.head)) : words.includes(c.head) && words.includes(c.tail));
  const isCommand = (c) => c.head.startsWith('/'), ofId = (m, id) => m.causes.find((c) => c.msgId === String(id)) || null;
  const taken = (m, c) => { if (c) m.causes = m.causes.filter((x) => x !== c); return c; };
  /** the noted send an opener is: a command's own record by the command, anything else by its words, or by its sender's name. The oldest of several;
   *  those that are in the same words went with it. What a person typed is told by its stamp or its id, never by its words alone («continue») */
  function meet(m, text, name = null) {
    const words = norm(text), cmd = L.commandIn(text);
    if (cmd) { const its = m.causes.filter((c) => L.sameCommand(cmd, c.head, c.whole)); return taken(m, its.find((c) => L.sameCommand(cmd, c.head, c.whole) === 2) || (its.length === 1 ? its[0] : null)); }
    const list = m.causes.filter((c) => !c.typed), hit = list.find((c) => same(c, words)) || (name && list.find((c) => c.name === name)) || null;
    if (hit) m.causes = m.causes.filter((c) => c !== hit && !same(c, words));
    return hit;
  }

  /** the open turn's line, once both its conversation and its opener are known; written again only where it says something else */
  function write(session, m, force = false) {
    const o = m.open; if (!o || (o.held && !force)) return;
    if (!o.sid) o.sid = sidOf(session);
    if (!o.by && !force) return;
    if (!o.sid) return;
    const by = o.by || { kind: 'unknown', id: null, name: null }, carries = L.CARRIES.includes(by.kind);
    if (!o.place) {
      const from = carries && o.of ? m.places.get(o.of) : null;
      o.place = from || (by.kind === 'unknown' ? null : { ...safe(() => placeOf(o.sid, session), null), task: safe(() => taskOf(o.sid, session, o.at), null) });
      if (o.place) { m.places.set(o.t, o.place); if (m.places.size > PLACES_MAX) m.places.delete(m.places.keys().next().value); }
    }
    const text = JSON.stringify(L.startLine({ t: o.t, sid: o.sid, at: o.at, by, of: o.of, h: o.h, w: o.w, place: o.place }));
    if (o.said === text) return;
    o.said = text; put(JSON.parse(text)); if (!o.term) goesOn(o);
  }

  /** A TURN STARTED: `at` its own record's stamp (none: its first stamped record says it), `sid` where the program names the conversation itself, `turn`
   *  the program's own id of it, `late` it came out of a backlog. One that was open is over: its program began anew */
  function opened(session, { at = null, sid = null, turn = null, late = false } = {}) {
    if (!session || typeof session !== 'object') return;
    try {
      const m = memOf(session), own = Number.isFinite(at);
      if (late && own && ((m.open && at <= m.open.at) || (m.last && at < m.last.at))) return;   // (a backlog that brings again what was told; the next one may begin in the very ms the last one ended)
      if (m.open) close(session, m, m.open.term ? 'done' : 'cut'); overUnseen(m);
      const o = begin(session, m, { at: own ? at : here(m), own, sid, turn }), due = m.due; o.held = !own; m.due = null;
      if (due && (!due.turn || due.turn === o.turn)) set(session, m, { ...due.c.by, w: due.c.w });
    } catch (e) { fault(e); }
  }
  function begin(session, m, { at, own, sid = null, turn = null }) {   // `own`: `at` is a stamp of its program's · `till`: its last one yet · `held`: its line waits for its first record
    openNow.add(session); if (!goalRuns(session)) taken(m, ofId(m, GOAL_DOOR));   // (a goal that never had a round is nobody's mark on a later one)
    return m.open = { t: newId(), turn: turn ? String(turn) : null, sid: sid || sidOf(session), at, own, till: own ? at : null, held: false, came: now(), goal: goalRuns(session), joins: [], by: null, of: null, h: null, w: null, waits: null, place: null, said: null, term: false };
  }
  /** A RECORD OF ITS PROGRAM came, by the record's own stamp (`at`; null: it has none). Told once for each, behind what the record itself says of a turn */
  function said(session, at = null) {
    try {
      if (!session || typeof session !== 'object') return;
      const m = memOf(session), o = m.open, own = Number.isFinite(at), first = !!o && own && !o.own;
      if (own) m.off = m.off === null ? now() - at : Math.min(m.off, now() - at);
      if (!o) return;
      if (first) { o.own = true; o.at = m.last && m.last.own ? Math.max(at, m.last.at + 1) : at; }   // (never before the turn in front of it ended: words that waited are stamped as they were typed)
      if (own) o.till = Math.max(o.till === null ? o.at : o.till, at);
      if (o.held || first) { o.held = false; write(session, m); }
      if (o.joins.length) joined(o, now() - JOIN_MS);
    } catch (e) { fault(e); }
  }
  /** WHO WROTE INTO THE TURN THAT RUNS, a line each, behind the turn's own; `before`: only what went by then */
  function joined(o, before = Infinity) {
    if (!o.said) return; const due = o.joins.filter((j) => j.c.at <= before); if (!due.length) return;
    o.joins = o.joins.filter((j) => !due.includes(j)); for (const j of due) put(L.joinedLine({ t: o.t, at: Math.max(j.at, o.at), by: j.c.by, w: j.c.w }));
  }
  /** …AND WHAT OPENED IT: `v` as message-manager turnOpenerOf says it ({ by, name?, kind?, task? }), `text` the opener's words */
  function told(session, v, { text = null } = {}) {
    try {
      const m = session && mem.get(session), o = m && m.open; if (!o || !v) return;
      if (v.by === 'person') m.causes = m.causes.filter((c) => !c.typed || isCommand(c));   // (a command is not stamped: it waits for its own record)
      const c = v.by === 'task' || v.by === 'person' ? null : meet(m, text, v.name || null);
      set(session, m, L.openerIs(v, { sent: c, goal: o.goal && !norm(text) }), { h: v.by === 'task' ? v.task || null : null });   // (a turn that began with words nobody signed is no goal's next round)
    } catch (e) { fault(e); }
  }
  function set(session, m, { w = null, ...by }, { h = null } = {}) {
    const o = m.open;
    if (o.by && by.kind === 'unknown' && o.by.kind !== 'unknown') return;   // a kept answer is never taken back by «not known»
    o.by = named(by); o.w = w; o.h = h; o.place = null;
    o.of = by.kind === 'helper' ? (h ? m.helpers.get(String(h)) || null : null) : by.kind === 'goal' ? m.goal : by.kind === 'continue' && m.last ? m.stopped || m.last.t : null;   // (a goal's round: the goal's own turn before it, whoever wrote in between · a continue: the turn that the limit stopped, not one that was refused behind it)
    write(session, m);
  }
  /** THE PROGRAM SAYS WHICH MESSAGE A TURN BEGAN WITH, by its frame's id (Codex `user_turn`, an ACP `prompt_start`). One it gave the frame itself is told
   *  by its record (`names`), before this or after it. `began` false: the message joined a turn that ran, or is a command, whose turn holds none */
  function carried(session, msgId, { turn = null, began = true } = {}) {
    try {
      const m = session && mem.get(session), o = m && m.open; if (!m || !msgId) return;
      m.tells = true;
      const id = String(msgId), c = ofId(m, id) || m.names.get(id) || null;
      if (!began && !(c && RUNS_ALONE.test(c.head))) { taken(m, c); if (c && !c.rides && o) o.joins.push({ c, at: here(m) }); return; }   // (it had waited: now it is in it)
      if (!o || o.by || (turn && o.turn && String(turn) !== o.turn)) return;
      if (c) set(session, m, { ...taken(m, c).by, w: c.w }); else o.waits = id;
    } catch (e) { fault(e); }
  }
  /** WHAT BEGAN A TURN THAT HOLDS NO MESSAGE, in its program's own word: `by` (VibeSpace's reminder), or the door that asked for it, by that door's own
   *  id (a review). `turn` the program's id of it; one that is not open yet takes it as it opens */
  function begun(session, { turn = null, by = null, w = null, msgId = null } = {}) {
    try {
      if (!session || typeof session !== 'object') return;
      const m = memOf(session), o = m.open, c = by ? { by, w } : taken(m, ofId(m, msgId)); if (!c) return;
      const id = turn ? String(turn) : null; if (id) m.tells = true;
      if (o && !o.by && (!id || !o.turn || id === o.turn)) set(session, m, { ...c.by, w: c.w }); else if (id || !o) m.due = { turn: id, c };   // (with no id of its turn it is the open one's, or the next one's where none is; one that is open and known has its opener)
    } catch (e) { fault(e); }
  }
  /** …OR WHAT WAS ASKED FOR THERE BEGINS NO TURN HERE: a goal that was cleared, a review that was refused or runs in a conversation of its own */
  function dropped(session, msgId) { try { const m = session && mem.get(session); if (!m) return; taken(m, ofId(m, msgId)); if (m.due && m.due.c.msgId === String(msgId)) m.due = null; } catch (e) { fault(e); } }
  /** the record of a frame a program gave an id of its own (`webui_queue_id`): whose words it carries */
  function names(session, id, { name = null, text = null } = {}) {
    try {
      if (!session || !id) return; const m = memOf(session), c = meet(m, text, name); if (!c) return;
      m.names.set(String(id), c); if (m.names.size > CAUSES_MAX) m.names.delete(m.names.keys().next().value);
      if (m.open && !m.open.by && m.open.waits === String(id)) set(session, m, { ...c.by, w: c.w });
    } catch (e) { fault(e); }
  }
  /** a turn launched a helper: its requests, and the turn its end begins, are that turn's */
  function launched(session, h) {
    try {
      const m = session && mem.get(session), o = m && m.open; if (!o || !h || m.helpers.has(String(h))) return;
      m.helpers.set(String(h), o.t); if (m.helpers.size > HELPERS_MAX) m.helpers.delete(m.helpers.keys().next().value);
      put(L.helperLine({ h, t: o.t, at: here(m) }));
    } catch (e) { fault(e); }
  }
  /** A GOAL'S ROUND: a goal ran as the turn opened, and its program named no message for it. The first one is whose set the goal. (`tells`: this program does
   *  name them; of one that does not, a message that waits may be it) → was it one? */
  function round(session, m) {
    const o = m.open; if (!o.goal || o.waits || !(m.tells || !m.causes.some((c) => !c.rides && c.msgId !== GOAL_DOOR))) return false;
    const c = ofId(m, GOAL_DOOR), its = c && c.at <= o.came ? taken(m, c) : null;
    set(session, m, its ? { ...its.by, w: its.w } : L.openerIs(null, { goal: true })); return true;
  }
  /** its program's own answer began, and whoever wrote stands in front of that: a goal's round is told now, not at its end hours later */
  function answers(session) { try { const m = session && mem.get(session); if (m && m.open && !m.open.by) round(session, m); } catch (e) { fault(e); } }
  function close(session, m, end, at = null, left = false) {   // `at`: the stamp of its own end record; none: its last record's · `left`: its program went in the middle of it
    const o = m.open;
    if (!o.by && !round(session, m)) set(session, m, L.openerIs(null));   // its program never said what opened it
    const runs = goalRuns(session), goals = o.by.kind === 'goal' || o.w === L.GOAL || (!!o.of && o.of === m.goal) || !o.goal;   // (…or the agent set itself one in this turn)
    m.goal = !runs ? null : goals ? o.t : m.goal;
    if (!runs) taken(m, ofId(m, GOAL_DOOR));
    write(session, m, true); joined(o);
    const till = Math.max(o.at, at !== null ? at : o.till !== null ? o.till : here(m));
    if (o.said) put(L.endLine({ t: o.t, at: till, end, left })); if (left && o.said) note(o.sid, { at: o.at, till: now() });
    m.stopped = end === 'refused' ? m.stopped || o.t : null;   // the first of a row that was refused: what is said behind it was refused too, and a continue takes up the piece
    m.last = { t: o.t, at: till, own: o.own, term: o.term, said: !!o.said }; m.open = null; openNow.delete(session);
  }
  /** THE TURN IS OVER: `end` done · refused · cut; `at` its record's stamp, `turn` its program's id of the turn that ended */
  function ended(session, end = 'done', { at = null, turn = null } = {}) {
    try {
      const meanwhile = !!session && HEARD.meanwhile.has(session), m = session && (meanwhile ? memOf(session) : mem.get(session)), own = Number.isFinite(at) ? at : null; if (!m) return;
      if (m.open) { if (!turn || !m.open.turn || String(turn) === m.open.turn) close(session, m, end, own); return; }
      if (m.before) { put(L.endLine({ t: m.before.t, at: now(), end })); m.before = null; return; }   // (it ran on over a start of the hub. By the hub's clock: behind the gap, where no request is counted for it)
      if (meanwhile && !m.last && !m.over) m.over = { end, at: own };   // (the first end that is heard of what was said while no hub ran: that of the turn that ran as the hub before went, told by `settle`)
      const t = own === null ? here(m) : own;
      if (m.last && m.last.term && m.last.said && t > m.last.at) { m.last.at = t; put(L.endLine({ t: m.last.t, at: t, end })); }   // a terminal's stop hook held it back once: it ended now
    } catch (e) { fault(e); }
  }
  /** A CONVERSATION WAS JOINED IN THE MIDDLE (its bridge died and is there again): from the last thing that was heard of it nobody knows whose turn runs,
   *  until the next opening */
  function lost(session) {
    try {
      const m = session && mem.get(session); if (!m || !m.open || m.open.term) return;
      close(session, m, 'cut');
      const o = begin(session, m, { at: m.last.at + 1, own: m.last.own }); o.by = { kind: 'unknown', id: null, name: null }; o.w = 'attach'; write(session, m);
    } catch (e) { fault(e); }
  }
  /** the conversation is over: what ran was cut. `itself`: nobody asked for that, its program went in the middle of a turn */
  function gone(session, { itself = false } = {}) {
    try {
      if (!session) return; went.set(session, itself); const sid = String(sidOf(session)), others = takenUp.get(sid); if (others && others.delete(session) && !others.size) takenUp.delete(sid);
      const m = mem.get(session); if (!m) return; let b = m.before; m.before = null; const other = b && others ? [...others].at(-1) : null;
      if (other && !memOf(other).open && !memOf(other).before) { memOf(other).before = b; b = null; }   // (a second card of a conversation that goes on in the other one: its turn is that one's)
      if (m.open) return close(session, m, 'cut', null, itself && !m.open.term);
      if (b && !b.ran && !runsThere(session)) { m.before = b; return overUnseen(m); }   // (nobody ever said whether it still ran: that it was cut is not known)
      if (b) { put(L.endLine({ t: b.t, at: now(), end: 'cut', left: itself })); if (itself) note(b.sid, { at: b.at, till: now() }); }
    } catch (e) { fault(e); }
  }

  // ── what was left open ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  const note = (sid, x) => { const l = lefts.get(sid) || []; l.push(x); lefts.set(sid, l.slice(-LEFT_MAX)); onLeft(sid); };
  /** a turn of this life stands in the log: its conversation goes on, behind whatever was left open of it */
  function goesOn(o) { if (!firstHere.has(o.sid) || firstHere.get(o.sid).t === o.t) firstHere.set(o.sid, { t: o.t, at: o.at }); const x = (lefts.get(o.sid) || []).at(-1); if (x && (x.next === undefined || x.by === o.t)) { x.next = o.at; x.by = o.t; } }
  const overUnseen = (m) => { if (m.before) put(L.endLine({ t: m.before.t, at: now(), end: 'done', unseen: true, seen: m.before.seen })); m.before = null; };
  /** the log from its end, a week at most, off the loop: once a life, at the first question */
  const looked = () => (found = found || (async () => {
    const B = L.lookBack({ life, bornAt, since: bornAt - LEFT_BACK_MS }); let bytes = 0, on = true;
    try {
      for (const month of [...new Set([L.monthOf(bornAt), L.monthOf(bornAt - LEFT_BACK_MS)])]) {
        let fh; try { fh = await fs.promises.open(path.join(dir, L.fileOf(month)), 'r'); } catch (e) { if (e && e.code === 'ENOENT') continue; throw e; }
        try {
          let rest = Buffer.alloc(0);
          for (let at = (await fh.stat()).size; at > 0 && on;) {
            const n = Math.min(TAIL, at), b = Buffer.allocUnsafe(n); at -= n; await readWhole(fh, b, 0, n, at, 'the turn log'); bytes += n;
            const all = rest.length ? Buffer.concat([b, rest]) : b, nl = at > 0 ? all.indexOf(10) : -1; if (at > 0 && nl < 0) { rest = all; continue; } rest = at > 0 ? Buffer.from(all.subarray(0, nl)) : Buffer.alloc(0);
            const lines = all.toString('utf8', nl + 1).split('\n'); for (let i = lines.length - 1; i >= 0 && on; i--) if (lines[i]) on = B.take(lines[i]);
          }
        } finally { await fh.close().catch(fault); }
        if (!on) break;
      }
    } catch (e) { fault(e); return { open: new Map(), settles: false, seen: 0, bytes }; }   // (what cannot be read is not known, and nothing is said)
    const r = B.answer(); for (const [sid, l] of r.left) { const here2 = firstHere.get(sid), own = lefts.get(sid) || [], x = l.at(-1); if (here2 && x.next === undefined) Object.assign(x, { next: here2.at, by: here2.t }); lefts.set(sid, [...l, ...own].slice(-LEFT_MAX)); onLeft(sid); }
    return { ...r, bytes };
  })());
  /** what became of the turn of `sid` that the hub before this one saw run, by whoever is there again: `session`, or null: its program is gone */
  const settle = (sid, session) => { if (sid) reading = looked().then((r) => (session ? HEARD.onceHeard(session, () => judge(r, sid, session)) : judge(r, sid, null))).catch(fault); };
  function judge(r, sid, session) {
    const x = r.open.get(String(sid)); if (!x || (!session && takenUp.has(String(sid)))) return; r.open.delete(String(sid)); const say = (more) => put(L.endLine({ t: x.t, at: now(), seen: Math.max(x.at, r.seen), ...more }));
    const o = session && memOf(session).over; if (o) return say({ end: o.end, ...(o.at === null ? {} : { seen: Math.max(x.at, Math.min(o.at, now())) }) });   // (its program said how, and when: till then it ran, and this hub has heard it)
    if (firstHere.has(x.sid)) return say({ end: 'done', unseen: true });
    if (session && went.has(session)) { const other = [...(takenUp.get(String(sid)) || [])].at(-1); if (!other && !went.get(session)) return say({ end: 'cut' }); session = other || null; }   // (it went before this was asked)
    if (session && (runsThere(session) || !spoke(session))) { memOf(session).before = { t: x.t, sid: x.sid, at: x.at, seen: Math.max(x.at, r.seen), ran: runsThere(session) }; return put(x, '', now()); }   // (said anew: the next hub finds it among the lines of this one. `ran`: that it runs is known; where nobody has said so yet it may, and its own end, or its next turn, tells)
    if (session) return say({ end: 'done', unseen: true });
    if (r.settles) { say({ end: 'cut', left: true }); note(x.sid, { at: x.at, till: now() }); }
  }
  /** a conversation is taken up again by a start of the hub, and its state is read */
  const back = (session) => { const sid = session && (turnKnown(session) || unread(session)) ? sidOf(session) : null;   // (a chat of which nobody can say yet whether a turn runs: its own word, or its next turn, will)
    if (sid) { const k = String(sid); if (!takenUp.has(k)) takenUp.set(k, new Set()); takenUp.get(k).add(session); settle(sid, session); } };
  /** …or its program was found gone */
  const goneBefore = (sid) => { if (!sid || due.has(String(sid))) return; const t = later(() => { due.delete(String(sid)); settle(sid, null); }, GONE_MS); t?.unref?.(); due.set(String(sid), t); };
  /** THE TURNS OF A CONVERSATION THAT WERE LEFT OPEN, from memory: [{ at: when it began, till: when that was known, next?: when its next turn began }], the oldest first. The first question of a life reads the log, and has its answer a moment later */
  const leftOpen = (sid) => { void looked(); return (lefts.get(String(sid)) || []).map(({ at, till, next }) => ({ at, till, ...(next === undefined ? {} : { next }) })); };
  /** all that was asked so far is settled → { bytes: how much of the log was read } */
  const settled = async () => { for (const [sid, t] of due) { clearTimeout(t); settle(sid, null); } due.clear(); const r = await looked(); await reading; return { bytes: r.bytes }; };

  /** its id changed and it goes on (a clear, a copy at a resume): what it did until now goes on with it in the sums of a member */
  function moved(session, was, to) { try { if (was && to && was !== to) put(L.movedLine({ was: String(was), now: String(to), at: here(session && mem.get(session)) })); } catch (e) { fault(e); } }
  /** a terminal's prompt went, or its turn ended: typed or woken there, not told apart */
  function terminal(session, phase) { if (phase === 'end') return ended(session, 'done'); opened(session); const m = mem.get(session); if (m && m.open) { m.open.term = true; m.open.held = false; told(session, { by: 'terminal' }); } }

  // ── reading ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  /** the lines this process has not written, or not yet: what is queued, and the open turns as they stand */
  function owed() {
    const out = [...queues.values()].flatMap((q) => q.pending()).map((t) => { try { return JSON.parse(t); } catch { return null; } }).filter(Boolean);
    for (const s of openNow) { const o = mem.get(s) && mem.get(s).open; if (o && !o.said && (o.sid || sidOf(s))) out.push(L.startLine({ t: o.t, sid: o.sid || sidOf(s), at: o.at, by: o.by, of: o.of, h: o.h, w: o.w, place: o.place })); if (o) for (const j of o.joins) out.push(L.joinedLine({ t: o.t, at: Math.max(j.at, o.at), by: j.c.by, w: j.c.w })); }
    return out;
  }
  /** THE BOOK of the log from `since` on (and far enough before it), read off the loop. A month that cannot be read throws: a sum without it would lie */
  async function book(since) {
    const B = new L.Book(), from = L.monthOf(since - LOOK_BACK_MS);
    let files = []; try { files = await fs.promises.readdir(dir); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; }
    const months = files.map((f) => (L.FILE_RE.exec(f) || [])[1]).filter(Boolean).sort();
    for (const m of months.filter((x) => x >= from)) {
      const fh = await fs.promises.open(path.join(dir, L.fileOf(m)), 'r');   // (in reads of a bounded size: a busy hub's month is some hundred MiB, and the one question held all of it at once)
      try { await eachLine(fh, (buf, at, nl) => { let l = null; try { l = JSON.parse(buf.toString('utf8', at, nl)); } catch { l = null; } B.take(l); }); } finally { await fh.close().catch((e) => log(`[turn-log] the month ${m}: its file handle did not close (${(e && e.code) || 'error'})`)); }   // (a torn last line is no line)
    }
    for (const l of owed()) B.take(l);
    if (months.length && months[0] < from) B.born = -Infinity;   // the log is older than what was read of it
    return B;
  }
  /** THE SUMS (the later verb and page ask this; no route yet): every request of the ledger in [since, until], once, by its first cause →
   *  { since, until, bookedUpTo, total, afterLimit, notKnown, by: { <cut>: rows } }. `by` from src/turn-lines.js CUTS; `only(row, place, book)`
   *  leaves out what is not asked for. The total is the ledger's own over that time, to the token. `memberOf(row)`: whose a request is, for the cut `member`, by whoever asks · `zone`: whose days (src/zone-days.js, as the Usage window cuts them) */
  async function spent({ since, until = now(), by = ['starter'], only = null, memberOf = null, cell = null, zone = 'UTC' } = {}) {
    if (!usageHistory) throw Object.assign(new Error('the usage ledger is not wired'), { code: 'not_ready' });
    const bad = by.filter((c) => !L.CUTS.includes(c)); if (bad.length) throw Object.assign(new Error(`no such cut: ${bad.join(', ')} (one of ${L.CUTS.join(', ')})`), { code: 'bad_args' });
    const B = await book(since), first = await firsts(B, since, until);
    let S = null; const days = daysOf(zone), dayOf = (ts) => days.at(ts).day;
    await usageHistory.eachRow(since, until, { begin: () => { S = L.sums(B, { by, only, memberOf, cell, dayOf, first: new Map(first), price: (row) => usageHistory._priced(row) }); }, row: (r) => S.take(r) });
    return { since, until, bookedUpTo: usageHistory.bookedUpTo(), ...S.answer() };
  }
  /** when a helper's file began, for one that ran before `since` already and whose launch the log did not see: looked for further back only while
   *  the oldest part read still holds one of them */
  async function firsts(B, since, until) {
    const wanted = new Set(), known = (r) => B.helpers.has(String(r.agent).replace(/^agent-/, ''));
    await usageHistory.eachRow(since, until, { begin: () => wanted.clear(), row: (r) => { if (r.agent && !known(r)) wanted.add(L.agentKey(r)); } });
    let first = new Map();
    for (let days = wanted.size ? 2 : 0; days; ) {
      const at = since - days * L.DAY_MS; let oldest = Infinity;
      await usageHistory.eachRow(at, since - 1, { begin: () => { first = new Map(); oldest = Infinity; }, row: (r) => { const k = r.agent ? L.agentKey(r) : null; if (k && wanted.has(k)) { if (!first.has(k)) first.set(k, r.ts); oldest = Math.min(oldest, first.get(k)); } } });
      if (!(oldest < at + L.DAY_MS) || days * L.DAY_MS >= LOOK_BACK_MS) break;
      days = Math.min(days * 4, LOOK_BACK_MS / L.DAY_MS);
    }
    return first;
  }

  put(L.hubLine('up', bornAt, { settles: true }), '\n');   // (behind a line end of its own: where the one before it ended in the middle of a line, this one would be lost with that half, and the gap between the two with it)
  /** DID THE PERSON TYPE THE TURN THAT RUNS THERE, or something into it → true | false | null: no turn is open, or nobody has said yet who began it */
  function typed(session) { const m = session && mem.get(session), o = m && m.open; if (!o) return null; const is = (by) => !!by && by.kind === 'person'; return is(o.by) || o.joins.some((j) => is(j.c.by)) ? true : o.by ? false : null; }
  return {
    ledger: () => usageHistory, typed, sent, opened, said, told, carried, begun, dropped, answers, names, launched, ended, lost, gone, back, goneBefore, leftOpen, settled, moved, terminal, book, spent,
    /** the hub ends: the last moment it saw. The open turns stay open in the log: the next hub's `up` ends what it cannot know */
    stop() { try { for (const s of openNow) { const m = mem.get(s); write(s, m, true); if (m.open) joined(m.open); } put(L.hubLine('down', now())); } catch (e) { fault(e); } },
    faults: () => faults,
  };
}

/** THE HUB'S LOG, beside its ledger (server.js). The task of a turn = what its conversation has in hand in its team (src/server/team-tasks.js); one that has none there: the one open row it has claimed, «several» where it is more than one: a
 *  door hands no task with its words yet. `placeOf` is given by nobody yet (PLACE_OF: empty) */
function wire({ dataDir, usageHistory, getTasks = () => null, placeOf = PLACE_OF }) {
  const tasks = () => { try { return getTasks(); } catch { return null; } }, keyOf = (sid, s) => `${(s && s.backend) || 'claude'}:${sid}`;
  const teams = (id) => { const tk = tasks(); return tk ? tk.teamsWith(id) : []; }, mask = (t) => require('../agent-output-belt.js').maskForSink(t, { dataDir, message: true });
  return install(create({
    dir: path.join(dataDir, 'usage-history'), usageHistory,
    // the label of its team that the conversation stands under as the turn begins (src/team-labels.js): the turn stays there, wherever it is moved later
    placeOf: placeOf === PLACE_OF ? (sid, s) => { const key = keyOf(sid, s), T = teams(key)[0], team = T && tasks().ledOf(T), m = team && team.labels && team.members.find((r) => r.lid && sameConversation(r.key, key)), l = m && team.labels.find((x) => x.id === m.lid && !x.away); return { label: l ? { id: l.id, name: String(mask(l.name)).slice(0, L.NAME_MAX) } : null, under: null, pay: null }; } : placeOf,
    mask,
    sameTeam: (a, b) => { const of = teams(b); return of.length > 0 && teams(a).some((x) => of.includes(x)); },
    taskOf: (sid, s) => { const T = require('./team-tasks.js').current(), own = T ? T.taskOf(keyOf(sid, s)) : null; if (own) return own.name ? { ...own, name: String(mask(own.name)).slice(0, L.NAME_MAX) } : own; const tk = tasks(), l = tk ? tk.claimsOf(keyOf(sid, s)) : []; return l.length === 1 ? { id: l[0].id, group: l[0].group, name: String(mask(String(l[0].text || ''))).slice(0, L.NAME_MAX) } : l.length ? { id: 'several' } : null; },
  }));
}

// WHAT A PROGRAM'S OPENER RECORD SAYS BEYOND ITS VERDICT, kept beside the verdict object and never on it (session-brain keeps verdicts, never records)
const read = new WeakMap();
/** `v` was read off `rec` (src/message-manager.js turnOpenerOf): its words, its sender's whole name, and the helper whose end it tells */
function heard(v, rec) {
  if (!v || !rec || typeof rec !== 'object') return v;
  const c = rec.message && rec.message.content, text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (b && typeof b.text === 'string' ? b.text : '')).join('\n') : '';
  const name = v.name && v.name.length >= L.NAME_MAX ? require('../message-manager.js').peerOriginOf(rec.origin, text).name : null;   // (the verdict's own was cut: read whole again, to be masked before it is)
  read.set(v, { text: text.length > 20000 ? `${text.slice(0, 19000)} ${text.slice(-1000)}` : text, ...(name ? { name } : {}), task: v.by === 'task' ? require('../conversation-facts.js').noticeOf(text).task || null : null });
  return v;
}
const factsOf = (v) => (v && typeof v === 'object' && read.get(v)) || null;

let one = null; const hearers = new Set();
/** whoever shows such turns (./team-said.js) hears of each as it is known: `f(conversation id)` */
const onLeft = (f) => { hearers.add(f); }, tellLeft = (sid) => { for (const f of hearers) try { f(sid); } catch (e) { console.warn(`[turn-log] a turn that was left open was not told (${(e && (e.code || e.name)) || 'an error'})`); } };
/** the hub's one log, made once beside its ledger; a suite that installs none has none, and every call below is then nothing */
function install(log) { one = log || null; return one; }
const installed = () => one;
const call = (name) => (...a) => (one ? one[name](...a) : undefined);
/** the opener's verdict, with what its record said */
function told(session, v) { if (!one) return; const f = factsOf(v) || {}; one.told(session, { ...v, ...(f.name ? { name: f.name } : {}), ...(f.task ? { task: f.task } : {}) }, f); }
/** how a turn ended, off a Claude `result`: a person's or VibeSpace's stop cuts it; a limit, an overload or a refused model refuses it */
function endOf(msg) {
  if (!msg || (typeof msg.terminal_reason === 'string' && msg.terminal_reason.startsWith('aborted')) || msg.subtype === 'error_during_execution') return 'cut';
  if (msg.is_error !== true) return 'done';
  const st = Number(msg.api_error_status), t = String(msg.result || '');
  return [401, 403, 429, 529].includes(st) || /You've (?:reached|hit) your .{0,40}limit|overloaded/i.test(t) || require('../harnesses/model-refusals.js').claudeRefusalOf(msg) ? 'refused' : 'cut';
}
/** …off the end records of Codex and of an ACP program (src/server/stdout) */
const codexEnd = (type, refused) => (type === 'task_complete' ? 'done' : type === 'task_failed' && refused ? 'refused' : 'cut');
const acpEnd = (reason) => (reason === 'cancelled' || reason === 'error' ? 'cut' : reason === 'refusal' ? 'refused' : 'done');

module.exports = {
  create, wire, install, installed, PLACE_OF, heard, told, endOf, codexEnd, acpEnd, REMINDER, REVIEW_DOOR, GOAL_DOOR,
  /** the two doors of a page that ask for a turn and send no message (src/ws-handler.js): the turn is the person's */
  goalSet: (session, goal) => module.exports.sent(session, { by: { kind: 'person' }, typed: true, w: L.GOAL, msgId: GOAL_DOOR, text: `/goal ${goal}` }),
  reviewAsked: (session) => module.exports.sent(session, { by: { kind: 'person' }, typed: true, w: 'review', msgId: REVIEW_DOOR, text: '/review' }),
  /** a send door: nothing where no log runs; → a function for a send that did not go */
  sent: (session, what) => (one ? one.sent(session, what) : () => { }),
  opened: call('opened'), said: call('said'), carried: call('carried'), begun: call('begun'), dropped: call('dropped'), answers: call('answers'), names: call('names'), launched: call('launched'), ended: call('ended'), lost: call('lost'), gone: call('gone'), back: call('back'), goneBefore: call('goneBefore'), leftOpen: (sid) => (one ? one.leftOpen(sid) : []), onLeft, moved: call('moved'), terminal: call('terminal'), stop: call('stop'),
};
