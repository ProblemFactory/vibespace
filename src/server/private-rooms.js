'use strict';
/**
 * WHERE THE PERSON'S TALK WITH ONE MEMBER OF A TEAM IS READ FROM (row B-5418, 主开发 r18284 / r18288: the owner's yes; lane bl-design). The rules, and one page of it: PURE src/private-room.js. Nothing is kept here: each page is read anew, and the list of the rooms reads none.
 *
 * TWO SOURCES, THE NEWER FIRST. The chat's own list in memory, where one runs here and is loaded: all four programs fill it, on whatever machine. What stands above it, or all of it where the chat is stopped, comes from its file by the roads of the older pages (src/transcript-service.js):
 * the map of its turns (the transcript pool's, off this loop, kept and extended), then the one line of each turn and the last lines before its end. A program that keeps no file here is asked for its list, as a window of such a chat is, and so is a machine whose agent
 * calls the file short (it gives no map of it then): from its end, a piece at a time, until the page is full. Never a whole list for one page.
 * THE EARLIER CONVERSATIONS of a chat that was cleared belong to it (`ids`, the newest first): one is read only up to where the window went on without it (it may have been taken up again since, as a conversation of its own), and below the oldest line the newer ones hold, for a program may have taken what was said before along into the new file.
 * READ BY WHOM. The person, by its group (`read`). And the team's own conversations (`pageFor`): the lead each of them, a member its own, which is the message groups' word (src/server/groups-engine.js roomsFor), asked again when the page is read, for a chat's record takes a while.
 * WHAT CANNOT BE READ IS SAID (`unread`): 'machine' = the machine it is on does not answer, 'not-looked' = nobody pressed and that machine's Hub automation holds such looks back (row B-0577), 'no-file' = its record is not there any more, 'unreadable'. What else is at hand, a copy that may be old among it, is shown beside it.
 */
const ROOM = require('../private-room.js');
const { fits } = require('../team-room.js');
const { clipped } = require('../room-owed.js');
const { bornHere } = require('./card-lines.js');
const { OWNER } = require('../channel-groups.js');
const { NOT_LOOKED } = require('../transcript-service.js');

const LOOKED_MAX = 3;          // rows of the map read for each turn that is asked for: some of them are commands, which are no talk
const AT_ONCE = 6;             // …so many of them at a time: over a link one after the other is a wait a person sees
const PIECE = 400;             // cards of a list asked for at a time

/** a read that brought nothing: did nobody look, or could it not be read? */
const causeOf = (x) => ([x, x.refused].some((y) => y && (y.readerCause === NOT_LOOKED || y.hostFetchCause === NOT_LOOKED)) ? NOT_LOOKED : 'unreadable');
/** `aloneAt(ref)` → { id, backend, member, name, since, ids: [[conversation id, until], …] the newest first } | null and `read(…)`: the message groups' (src/server/groups-engine.js), `roomsFor(by)` and `roomPage(…)` too · `sessions()`: the live ones · `placeOf(backend, conversation id)` → { cwd, host } | null, of one that ended */
function create({ aloneAt, readGroup, roomsFor = null, roomPage = null, transcripts, sessions, placeOf = async () => null, textMax = 16 * 1024, warn = () => {} } = {}) {
  const liveOf = (backend, cid) => { for (const s of sessions().values()) if (s && (s.backend || 'claude') === backend && (s.backendSessionId || s.claudeSessionId) === cid) return s; return null; };
  const failed = (cid, e) => { warn(`[private-room] what was said in ${String(cid).slice(0, 8)} could not be read (${(e && (e.code || e.name)) || 'an error'})`); return { turns: [], first: Infinity, floor: -Infinity, unread: 'unreadable' }; };
  const oldest = (list) => list.reduce((a, x) => { const at = Number(x && x.ts); return at > 0 && at < a ? at : a; }, Infinity);
  const cut = (t) => { const own = clipped(t.text, textMax), said = t.said && clipped(t.said.text, textMax); return { ...t, ...own, said: said ? { ...t.said, ...said } : null }; };

  /** the newest `limit` turns of some cards, between the two times → { turns: the newest first, first: the oldest time the source holds, floor } */
  function ofCards(cards, { since, before, limit }) {
    const all = ROOM.turnsOf(cards).filter((t) => t.at >= since && t.at < before).reverse(), turns = all.slice(0, limit);
    return { turns, first: oldest(cards), floor: all.length > limit ? turns[turns.length - 1].at : -Infinity };
  }
  async function ofFile(ref, q) {
    const g = await transcripts.gapInfo(ref, { always: true, press: ref.press }), far = causeOf(g) === NOT_LOOKED ? NOT_LOOKED : g.hostFetchError ? 'machine' : null;
    if (g.refused || g.unreadable) return { turns: [], first: Infinity, floor: -Infinity, unread: causeOf(g) };
    if (!g.fp && far) return { turns: [], first: Infinity, floor: -Infinity, unread: far };
    if (!g.fp || !g.gap) return ofList(ref, q);
    const rows = await transcripts.fullTurnmap(ref, g.fp, g.gap), found = ROOM.stretches(rows, { total: g.gap.totalLines, since: q.since, before: q.before }), slab = (a, b) => transcripts.gapSlab(ref, g.fp, a, b, g.gap.parts), turns = [];
    let i = 0, unread = far;
    const one = async (t) => {
      const line = await slab(t.line, t.line + 1), own = line.map(ROOM.typedOn).find(Boolean); if (!line.length) unread = ref.host ? 'machine' : 'unreadable'; if (!own) return null;
      let said = null, after = t.line;
      for (const end of t.ends) { for (const [a, b] of ROOM.looksFor(after, end)) { said = ROOM.wordsIn(await slab(a, b)); if (said) break; } if (said) break; after = end; }
      return { at: t.at, card: null, ...own, said: said ? { ...said, card: null, at: said.at || t.at } : null, until: t.until, ...(t.stopped ? { stopped: true } : {}) };
    };
    while (i < found.length && turns.length < q.limit && i < q.limit * LOOKED_MAX) for (const t of await Promise.all(found.slice(i, i + AT_ONCE).map(one))) if (turns.length < q.limit) { i++; if (t) turns.push(t); }
    return { turns, first: oldest(rows), floor: i < found.length ? found[i - 1].at : -Infinity, ...(unread ? { unread } : {}) };
  }
  async function ofList(ref, q) {
    const ask = (o) => transcripts.page({ ...ref, floorWord: true }, o), end = await ask({}), lost = end.refused || end.notLoaded ? causeOf(end) : null; if (end.refused || !end.total) return { turns: [], first: Infinity, floor: -Infinity, unread: lost || 'no-file' };
    let cards = end.messages, from = end.total - cards.length, got = ofCards(cards, q), unread = lost;
    while (from > 0 && got.floor === -Infinity && got.first >= q.since) {
      const n = Math.min(PIECE, from), p = await ask({ offset: from - n, limit: n }); if (p.refused || !p.messages.length) { unread = 'unreadable'; break; }
      cards = [...p.messages, ...cards]; from -= n; got = ofCards(cards, q);
    }
    return { ...got, ...(unread ? { unread } : {}) };
  }
  /** …of one conversation */
  async function ofOne(backend, cid, q, { by, press }) {
    const s = liveOf(backend, cid); if (s && s._rebuildPromise) try { await s._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
    let own = { turns: [], first: Infinity, floor: -Infinity };
    if (s && s._historyLoaded === true && s._normalizer && Array.isArray(s._normalizer.messages)) { own = ofCards(s._normalizer.messages, q); if (own.floor > -Infinity || bornHere(s)) return own; if (own.turns.length >= q.limit) return { ...own, floor: own.turns[own.turns.length - 1].at }; }
    try {
      const place = s ? { cwd: s.cwd, host: s.host } : (await placeOf(backend, cid)) || {}, ref = { backend, sessionId: cid, cwd: place.cwd || '', host: place.host && place.host !== 'local' ? place.host : null, by, press, memo: {} };
      const rest = await ofFile(ref, { ...q, before: Math.min(q.before, own.first), limit: q.limit - own.turns.length }); return { ...rest, turns: [...own.turns, ...ROOM.above(own.turns, rest.turns)], first: Math.min(own.first, rest.first), ...(rest.unread === 'no-file' && s ? { unread: null } : {}) }; }   // (one that runs and has no record yet: nothing was said there before)
    catch (e) { return { ...failed(cid, e), turns: own.turns, first: own.first }; }
  }

  /** ONE PAGE of the room of `group` (`by`: whose act it is on another machine; `press`: the person asks for it now, so that machine is asked anew), the oldest first: `limit` lines of its reports and half as many turns, `before` = the page before's `next` → { ok, group, records, more, next, unread? } | the groups' own refusal | null: it is no such room */
  async function read({ group, before = null, limit = 50, by = null, press = false } = {}) {
    const room = aloneAt(group); if (!room) return null;
    const top = Number(before) > 0 ? Number(before) : Infinity, n = Math.max(2, Math.min(2 * ROOM.TURNS_MAX, Number(limit) || 50)), r = await readGroup({ by: OWNER, group: room.id, before: top === Infinity ? null : top, limit: n }); if (!r.ok) return r;
    const q = { since: room.since, before: top, limit: Math.ceil(n / 2) }, turns = [], unread = new Set(); let floor = -Infinity;
    for (const [i, [cid, until]] of room.ids.entries()) {
      q.before = Math.min(q.before, until); const x = await ofOne(room.backend, cid, { ...q, limit: q.limit - turns.length }, { by, press }); turns.push(...x.turns); if (x.unread) unread.add(x.unread); if (x.floor > -Infinity) { floor = x.floor; break; }
      q.before = Math.min(q.before, x.first); if (i < room.ids.length - 1 && turns.length >= q.limit) { floor = turns[turns.length - 1].at; break; }
    }
    const p = ROOM.page({ turns: { list: turns.map(cut), floor }, reports: { list: r.records, floor: r.records.length >= n ? r.records[0].at : -Infinity }, before: top, person: { id: OWNER, name: 'User', isSelf: true, isBot: false }, member: { id: room.member, name: room.name, isSelf: false, isBot: false } });
    return { ok: true, group: r.group, ...p, ...(unread.size ? { unread: [...unread][0] } : {}) };
  }
  /** A PAGE OF ANY ROOM OF A TEAM for the conversation `by` of it, `limit` lines at most and as many as `most` characters hold → { ok, room, records, more, next, unread? } | a refusal */
  async function pageFor({ by, room, before = null, limit = 50, most = Infinity } = {}) {
    const r = roomsFor(by), x = r.ok ? r.rooms.find((y) => y.id === room) : null; if (!x || x.what !== 'user') return roomPage({ by, room, before, limit, most });
    const p = await read({ group: room, before, limit, by: `agent:${by}` }), now = roomsFor(by); if (!now.ok) return now; if (!p || !p.ok || !now.rooms.some((y) => y.id === room)) return p && !p.ok ? p : roomPage({ by, room, before, limit, most });
    const records = fits(p.records.slice(-Math.max(1, limit)), most), less = records.length < p.records.length; return { ok: true, room: x, records, more: p.more || less, next: less ? records[0].at : p.next, ...(p.unread ? { unread: p.unread } : {}) };
  }
  return { read, pageFor };
}

/** where a chat that ended worked last: by its kept record, else by the hub's list of conversations */
const placeOver = ({ kept, row }) => async (backend, cid) => { const key = `${backend}:${cid}`, k = await kept(key), f = k ? require('./resume-line.js').keptFacts(k) : null; if (f && f.cwd) return { cwd: f.cwd, host: f.hostId || null }; const r = await row(key); return r ? { cwd: r.cwd || '', host: r.hostId || r.host || null } : null; };

module.exports = { create, placeOver };
