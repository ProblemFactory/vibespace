'use strict';
/**
 * WHERE THE PERSON'S TALK WITH ONE MEMBER OF A TEAM IS READ FROM (row B-5418, 主开发 r18284 / r18288: the owner's yes; lane bl-design). The rules, and one page of it: PURE src/private-room.js. Nothing is kept here: each page is read anew, and the list of the rooms reads none.
 *
 * TWO SOURCES, THE NEWER FIRST. The chat's own list in memory, where one runs here and is loaded: all four programs fill it, on whatever machine. What stands above it, or all of it where the chat is stopped, comes from its file by the roads of the older pages (src/transcript-service.js):
 * the map of its turns (the transcript pool's, off this loop, kept and extended), then the one line of each turn and the last lines before its end. A program that keeps no file here is asked for its list, as a window of such a chat is, and so is a machine whose agent
 * calls the file short (it gives no map of it then): from its end, a piece at a time, until the page is full. Never a whole list for one page.
 * ONLY WHAT IS THE TEAM'S (`spans`, by src/team-room.js): from the hour the member came into the team, and nothing of a time when it was of another or the team was put away, for whoever reads it. Its own chat has all of it.
 * WHAT THE PERSON TOOK BACK (a rewind) is not shown: the chat's list knows it, and of a file here its own rows are asked (src/server/card-lines.js takenBack; of a Codex file they say it to no page).
 * THE EARLIER CONVERSATIONS of a chat that was cleared belong to it (`ids`, the newest first): one is read only up to where the window went on without it (it may have been taken up again since, as a conversation of its own), and below the oldest line the newer ones hold, for a program may have taken what was said before along into the new file.
 * READ BY WHOM. The person, by its group (`read`). And the team's own conversations (`pageFor`): the lead each of them, a member its own, which is the message groups' word (src/server/groups-engine.js roomsFor), asked again when the page is read, for a chat's record takes a while.
 * WHAT CANNOT BE READ IS SAID (`unread`): 'machine' = the machine it is on does not answer, 'not-looked' = nobody pressed and that machine's Hub automation holds such looks back (row B-0577), 'no-file' = its record is not there any more, 'unreadable'. What else is at hand, a copy that may be old among it, is shown beside it.
 * WHAT THE PERSON WRITES THERE (`say`) IS TYPED IN THE CHAT ITSELF, so it is the same whether it was written here or there: the one way a person's words go in (src/server/user-input.js), by that chat's own Enter. Whoever is stopped is started first, by the road
 * of a reply in For you: what its team lets be started is asked there and nowhere else. Whoever is being stopped at that moment is waited for, and then started. Where nothing was typed it is said why, and the words stay with the page.
 */
const ROOM = require('../private-room.js');
const SAID = require('../talk-said.js');
const { fits } = require('../team-room.js');
const { clipped } = require('../room-owed.js');
const { OWNER } = require('../channel-groups.js');
const { WHY } = require('./room-starts.js');
const { addressableId } = require('../claude-lock-capture.js');
const { NOT_LOOKED } = require('../transcript-service.js');
const { transcriptFoldsAsync } = require('../adapters/codex.js');
const { bornHere, takenBack } = require('./card-lines.js');
const { capsOf } = require('../backend-caps.js');
const BEGINS = require('./prompt-begins.js');

const LOOKED_MAX = 3;          // rows of the map read for each turn that is asked for: some of them are commands, which are no talk
const MARKS_MAX = 1000;        // …and as many as this in all, those among them that somebody else began, which are looked at for what was marked for the person
const AT_ONCE = 6;             // …so many of them at a time: over a link one after the other is a wait a person sees
const PIECE = 400;             // cards of a list asked for at a time
const FOLD_PIECE = 4000;       // cards folded at a time for what stands above a chat's running fold: some ms, and the loop has its turn between two of them
const PIECES_MAX = 8;          // …and as many times for one page: a chat in which the person typed nothing for long is no reason to read all of it at once. The page says that there is more

const END_WAIT = 20_000;       // ms that a word waits for the end of the one it is for: a slow machine takes some seconds for it
const AFTER_END = 250;         // …and then as long for what that end was for to be written down (an archive's mark, a start under another account)

const i18nKey = (s) => s;      // the extraction marker (scripts/i18n-extract.mjs): the page words it with t()
const NOT_STARTED = i18nKey('{name} was not started, so nothing was sent.'), NOT_STARTED_FOR = i18nKey('{name} was not started, so nothing was sent: {why}');
const IN_TERMINAL = i18nKey('{name} runs in a terminal: write to it there. Nothing was sent.'), ON_ITS_WAY = i18nKey('This is being sent already.'), STILL_ENDS = i18nKey('{name} is still being stopped. Nothing was sent.');
/** a read that brought nothing: did nobody look, or could it not be read? */
const causeOf = (x) => ([x, x.refused].some((y) => y && (y.readerCause === NOT_LOOKED || y.hostFetchCause === NOT_LOOKED)) ? NOT_LOOKED : 'unreadable');
const no = (code, error, i18n = null) => ({ ok: false, code, error, ...(i18n ? { i18n } : {}) });

/** `aloneAt(ref)` → { id, backend, member, name, spans: [[from, to], …], archived, ended: the conversation is put away, ids: [[conversation id, until], …] the newest first } | null and `read(…)`: the message groups' (src/server/groups-engine.js), `roomsFor(by)` and `roomPage(…)` too · `sessions()`: the live ones · `placeOf(backend, conversation id)` → { cwd, host } | null, of one that ended
 *  · `speaks(conversation id)`: may it speak to the person unasked? null: nobody can say now · `typeIn()` → the sender of what a person types, `reopen(item, { by })`: the road of a reply in For you · `seen(group)`: the person has seen what stands there: who writes there has */
function create({ aloneAt, readGroup, roomsFor = null, roomPage = null, transcripts, sessions, placeOf = async () => null, typeIn = () => null, reopen = null, seen = () => {}, leftOpen = (cid) => require('./turn-log.js').leftOpen(cid), speaks = () => null, textMax = 16 * 1024, warn = () => {}, now = () => Date.now(), sleep = (ms) => new Promise((r) => { setTimeout(r, ms).unref?.(); }) } = {}) {
  // (by the id it may be called by: a copy that has no conversation of its own yet still shows its source's, and is not that one)
  const theirs = (backend, cid) => [...sessions()].filter(([, s]) => s && !s.isTmuxView && (s.backend || 'claude') === backend && addressableId(s) === cid), liveOf = (backend, cid) => (theirs(backend, cid)[0] || [])[1] || null;
  const failed = (cid, e) => { warn(`[private-room] what was said in ${String(cid).slice(0, 8)} could not be read (${(e && (e.code || e.name)) || 'an error'})`); return { turns: [], first: Infinity, floor: -Infinity, unread: 'unreadable' }; };
  const oldest = (list) => list.reduce((a, x) => { const at = Number(x && x.ts); return at > 0 && at < a ? at : a; }, Infinity);
  const cut = (t) => { const own = clipped(t.text, textMax), said = t.said && clipped(t.said.text, textMax); return { ...t, ...own, said: said ? { ...t.said, ...said } : null }; };

  /** WHAT IT MARKED FOR THE PERSON at the end of a turn that somebody else began (../to-user.js) is a message to them on the page of the talk (../talk-said.js isFor), so it stands in what is read of it here as well, as a line of its own → that line | null. One that may not speak to them unasked marks nothing (`marks`: asked once a page) */
  const markedOf = (t) => (SAID.isFor(t) && !t.said.writes ? { marked: true, at: t.said.at, card: null, text: '', said: t.said, until: t.until || Infinity } : null);
  /** the newest `limit` turns of some cards, `open` at their time and before `before` → { turns: the newest first, first: the oldest time the source holds, floor } */
  function ofCards(cards, { open, before, limit, late = false, marks = false }) {
    const own = ROOM.turnsOf(cards, { late }), all = (marks ? [...own, ...SAID.of(cards, 0, Infinity).turns.map(markedOf).filter(Boolean)].sort((a, b) => a.at - b.at) : own).filter((t) => open(t.at) && t.at < before).reverse(), turns = all.slice(0, limit);
    return { turns, first: oldest(cards), floor: all.length > limit ? turns[turns.length - 1].at : -Infinity };
  }
  /** …of the list of a chat that runs here: from its end, and no further back than the page needs, or than the talk is the team's (`since`: a member that came with a long chat behind it has few turns in it) */
  function ofLive(cards, q) {
    for (let n = PIECE; ; n *= 4) {
      const all = n >= cards.length, piece = all ? cards : cards.slice(-n), got = ofCards(piece, q), before = () => { const head = piece.find((c) => Number(c && c.ts) > 0); return !!head && Number(head.ts) < q.since; };
      if (all || got.floor > -Infinity || before()) return got;
    }
  }
  /** WHAT EVERY READ OF A FILE BEGINS WITH: which file, its map of turns, the lines between two of its places, and which of them the person took back → { turns: […] , … } where it cannot be read or keeps no file, else { rows, total, slab, stands, far } */
  async function fileOf(ref) {
    const g = await transcripts.gapInfo(ref, { always: true, press: ref.press }), far = causeOf(g) === NOT_LOOKED ? NOT_LOOKED : g.hostFetchError ? 'machine' : null, none = (unread) => ({ no: { turns: [], first: Infinity, floor: -Infinity, unread } });
    if (g.refused || g.unreadable) return none(causeOf(g)); if (!g.fp && far) return none(far); if (!g.fp || !g.gap) return { list: true };
    const rows = await transcripts.fullTurnmap(ref, g.fp, g.gap, { talk: true }), slab = (a, b) => transcripts.gapSlab(ref, g.fp, a, b, g.gap.parts);
    let cuts = null; const asked = () => (cuts = cuts || (ref.host ? Promise.resolve(false) : transcriptFoldsAsync(g.fp, ref.backend, { kind: 'cutsIn', from: 0 }, null).then((x) => (x.rows || []).some((r) => r.rewound && !r.side), () => true)));   // (a file in which nothing was ever taken back is asked that once, not for each line)
    const stands = async (line, cards) => (await asked() ? (await takenBack({ fp: g.fp, backend: ref.backend, from: line, to: line + 1, cards })).cards : cards);
    return { rows, total: g.gap.totalLines, slab, stands, far };
  }
  /** THE TURNS OF THE TALK IN A FILE, in the form of PURE ../talk-said.js: also those that somebody else began, for what they said last is told to the person */
  async function saidInFile(ref, q) {
    const g = await fileOf(ref); if (g.no) return g.no; if (g.list) return saidInList(ref, q);
    const found = SAID.turnsIn(g.rows, { total: g.total, since: q.since, before: q.before }).filter((t) => q.open(t.at)); let unread = g.far;
    const one = async (t) => {
      const typed = []; for (const l of t.typed) { const cards = await g.slab(l, l + 1); if (!cards.length) unread = ref.host ? 'machine' : 'unreadable'; const line = (await g.stands(l, cards)).map((c) => [c, ROOM.typedOn(c)]).find(([, x]) => x); if (line) typed.push({ at: Number(line[0].ts) || t.at, card: null, line: l, ...line[1], ...SAID.quoteOf(line[1]) }); }
      if (t.mine && !typed.length) return null; const tail = {}, said = await lastIn(g, t.mine ? t.typed[t.typed.length - 1] : t.line, t.ends, tail), stopped = t.stopped || SAID.stoppedIn(tail.cards), failed = stopped ? null : SAID.whyIn(tail.cards, said);
      if (!t.mine && !said && !failed) return null; const done = Math.max(0, ...(tail.cards || []).map((c) => Number(c.ts) || 0).filter((x) => x <= t.until), said ? Number(said.at) || 0 : 0, failed ? Number(failed.at) || 0 : 0);   // (when it was through: in the file a turn ends where the next one begins, be it a day later)
      return { id: `l${t.line}`, at: t.at, line: t.line, mine: t.mine, ...(done > t.at ? { ended: done } : {}), typed, said: said ? { ...said, card: null, at: said.at || t.at } : null, until: t.until === Infinity ? Math.max(said ? said.at : t.at, failed ? failed.at : 0) : t.until, steps: null, ...(stopped ? { stopped: true } : {}), ...(failed ? { failed } : said && !stopped && t.until !== Infinity && !tail.before && SAID.halfIn(tail.cards) ? { half: true } : {}), ...(t.until === Infinity ? { noEnd: true } : {}) };   // (`noEnd`: its end is not in the file; whether it runs still the file does not know, whoever asked does)
    };
    const got = await walk(found, q, one); return { ...got, first: oldest(g.rows), ...(unread ? { unread } : {}) };
  }
  /** the last words behind the line `after`, looked for at each of `ends`. `tail`, where it is asked for: `cards` = those right before the last of `ends`, where a program says why a turn ended (one more look where the words stood `before` a reminder) */
  async function lastIn(g, after, ends, tail = null) {
    const over = ends[ends.length - 1], look = async (a, b) => { const cards = await g.slab(a, b); if (tail && b === over) tail.cards = cards; return cards; };
    for (const end of ends) { for (const [a, b] of ROOM.looksFor(after, end)) { const said = ROOM.wordsIn(await look(a, b)); if (said) { if (tail && end !== over) tail.before = true; const [w] = tail && !tail.cards ? ROOM.looksFor(end, over) : []; if (w) await look(...w); return said; } } after = end; } return null;
  }
  /** …of a program that keeps no file here: its list, from its end */
  const saidInList = (ref, q) => fromList(ref, q, (cards, from) => turnsHere(SAID.of(cards, from, Infinity), q, cards)), ofList = (ref, q) => fromList(ref, q, (cards) => ofCards(cards, q));
  /** the newest `limit` turns of a fold, the newest first. By their time: a word that waited a while stands in the list behind turns that began after it was typed, and a page says by its floor that all from there on is in it */
  function turnsHere(s, { open, before, limit }, cards) { const all = s.turns.filter((t) => open(t.at) && t.at < before && (t.mine || t.said || t.asked || t.failed)).reverse(), floor = all.length > limit ? all.map((t) => t.at).sort((a, b) => b - a)[limit - 1] : -Infinity; return { turns: all.filter((t) => t.at >= floor), first: oldest(cards), floor }; }
  /** …OF A CHAT THAT IS LOADED HERE. The hub's running fold keeps its newest part alone (so many turns, out of so many cards: from `from` on), and what stands above that is in the same list: it is folded now, a piece at a time, from where the page is asked for and no further up than it needs. It is not asked of the file:
   *  a program may keep none here, a machine may be away, and two sources would have to be laid together. A piece begins where a turn begins and goes on to where one does, so none of its turns is cut */
  async function turnsLoaded(n, fold, q) {
    const own = turnsHere({ turns: fold.turns.filter((t) => t.idx >= fold.from) }, q, n.messages), base = typeof n.posOf === 'function' ? n.posOf(0) : 0; let hi = fold.from - base, floor = own.floor; if (floor > -Infinity || !(hi > 0)) return own;
    const cards = n.messages.slice(), turns = [...own.turns]; while (hi > 0 && Number(cards[hi - 1].ts) >= q.before) hi--;   // (as the list stands now: it may change while this goes on)
    while (hi > 0 && floor === -Infinity && !(Number(cards[hi - 1].ts) < q.since)) {
      if (turns.length >= q.limit) { floor = turns[turns.length - 1].at; break; } await new Promise(setImmediate);
      const lo = SAID.startOf(cards, hi - FOLD_PIECE), piece = SAID.of(cards.slice(lo, SAID.nextOf(cards, hi) + 1), base + lo, Infinity), top = base + hi, more = turnsHere({ turns: piece.turns.filter((t) => t.idx < top) }, { ...q, limit: q.limit - turns.length }, cards); turns.push(...more.turns); floor = more.floor; hi = lo;
    }
    return { ...own, turns, floor };
  }
  /** the turns `found`, read some at a time by `one`, till there are enough of them → { turns, floor: the oldest that was looked at, where there are more } */
  async function walk(found, q, one) {
    const turns = [], ofOthers = (t) => q.marks === true && t.mine === false; let i = 0, n = 0; while (i < found.length && turns.length < q.limit && n < q.limit * LOOKED_MAX && i < MARKS_MAX) for (const t of await Promise.all(found.slice(i, i + AT_ONCE).map(one))) if (turns.length < q.limit) { if (!ofOthers(found[i])) n++; i++; if (t) turns.push(t); }   // (a turn that somebody else began is looked at for its mark alone: a lead has dozens of them between two words of the person's, and a page that counted them held six lines of fifty)
    return { turns, floor: i < found.length ? found[i - 1].at : -Infinity };
  }
  async function ofFile(ref, q) {
    const g = await fileOf(ref); if (g.no) return g.no; if (g.list) return ofList(ref, q);
    const span = { total: g.total, since: q.since, before: q.before }, others = q.marks ? SAID.turnsIn(g.rows, span).filter((t) => !t.mine) : [], found = [...ROOM.stretches(g.rows, span), ...others].filter((t) => q.open(t.at)).sort((a, b) => b.at - a.at); let unread = g.far;
    const one = async (t) => {
      if (t.mine === false) { const said = await lastIn(g, t.line, t.ends); return markedOf({ ...t, typed: [], said: said ? { ...said, card: null, at: said.at || t.at } : null }); }
      const line = await g.stands(t.line, await g.slab(t.line, t.line + 1)), own = line.map(ROOM.typedOn).find(Boolean); if (!line.length) unread = ref.host ? 'machine' : 'unreadable'; if (!own) return null;
      const tail = {}, said = await lastIn(g, t.line, t.ends, tail), stopped = t.stopped || SAID.stoppedIn(tail.cards); return { at: t.at, card: null, ...own, said: said ? { ...said, card: null, at: said.at || t.at } : null, until: t.until, ...(stopped ? { stopped: true } : {}) };
    };
    const got = await walk(found, q, one); return { ...got, first: oldest(g.rows), ...(unread ? { unread } : {}) };
  }
  async function fromList(ref, q, turnsOf) {
    const ask = (o) => transcripts.page({ ...ref, floorWord: true }, o), end = await ask({}), lost = end.refused || end.notLoaded ? causeOf(end) : null; if (end.refused || !end.total) return { turns: [], first: Infinity, floor: -Infinity, unread: lost || 'no-file' };
    let cards = end.messages, from = end.total - cards.length, unread = lost, n = 0;
    if (from > 0 && oldest(cards) >= q.before) {   // a page further back begins where its time stands in the list: found by halves, never by reading all that came after it
      let lo = 0, hi = from; while (lo < hi) { const mid = (lo + hi) >> 1, p = await ask({ offset: mid, limit: 1 }); if (p.refused || !p.messages.length) { unread = 'unreadable'; break; } if (Number(p.messages[0].ts) >= q.before) hi = mid; else lo = mid + 1; }
      if (!unread) { from = Math.min(from, lo + PIECE); cards = []; }
    }
    let got = turnsOf(cards, from);
    while (from > 0 && got.floor === -Infinity && got.first >= q.since && n++ < PIECES_MAX) {
      const size = Math.min(PIECE, from), p = await ask({ offset: from - size, limit: size }); if (p.refused || !p.messages.length) { unread = 'unreadable'; break; }
      cards = [...p.messages, ...cards]; from -= size; got = turnsOf(cards, from);
    }
    if (n > PIECES_MAX && Number.isFinite(got.first)) got.floor = got.first + 1;   // (whatever has that very instant may stand in the next piece too)
    return { ...got, ...(unread ? { unread } : {}) };
  }
  /** …of one conversation */
  async function ofOne(backend, cid, q0, { by, press }) {
    const q = { ...q0, late: capsOf(backend).peerDelivery === 'cli-inbox' };
    const s = liveOf(backend, cid); if (s && s._rebuildPromise) try { await s._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
    let own = { turns: [], first: Infinity, floor: -Infinity };
    if (s && s._historyLoaded === true && s._normalizer && Array.isArray(s._normalizer.messages)) { own = ofLive(BEGINS.listOf(s), q); if (own.floor > -Infinity || bornHere(s)) return own; if (own.turns.length >= q.limit) return { ...own, floor: own.turns[own.turns.length - 1].at }; }
    try {
      const place = s ? { cwd: s.cwd, host: s.host } : (await placeOf(backend, cid)) || {}, ref = { backend, sessionId: cid, cwd: place.cwd || '', host: place.host && place.host !== 'local' ? place.host : null, by, press, memo: {} };
      const rest = await ofFile(ref, { ...q, before: Math.min(q.before, own.first), limit: q.limit - own.turns.length }); return { ...rest, turns: [...own.turns, ...ROOM.above(own.turns, rest.turns)], first: Math.min(own.first, rest.first), ...(rest.unread === 'no-file' && s ? { unread: null } : {}) }; }   // (one that runs and has no record yet: nothing was said there before)
    catch (e) { return { ...failed(cid, e), turns: own.turns, first: own.first }; }
  }

  /** ONE PAGE of the room of `group` (`by`: whose act it is on another machine; `press`: the person asks for it now, so that machine is asked anew), the oldest first: `limit` lines of its reports and half as many turns, `before` = the page before's `next` → { ok, group, records, more, next, unread? } | the groups' own refusal | null: it is no such room */
  async function read({ group, before = null, limit = 50, by = null, press = false } = {}) {
    const room = aloneAt(group); if (!room) return null;
    const top = Number(before) > 0 ? Number(before) : Infinity, n = Math.max(2, Math.min(2 * ROOM.TURNS_MAX, Number(limit) || 50)), r = await readGroup({ by: OWNER, group: room.id, before: top === Infinity ? null : top, limit: n }); if (!r.ok) return r;
    const open = (at) => room.spans.some(([a, b]) => at >= a && at < b), last = room.spans[room.spans.length - 1], q = { open, since: last ? room.spans[0][0] : Infinity, before: last ? Math.min(top, last[1]) : 0, limit: Math.ceil(n / 2), marks: !(!room.archived && speaks(room.member) === false) }, turns = [], unread = new Set(); let floor = -Infinity;
    for (const [i, [cid, until]] of (last ? room.ids : []).entries()) {
      q.before = Math.min(q.before, until); const x = await ofOne(room.backend, cid, { ...q, limit: q.limit - turns.length }, { by, press }); turns.push(...x.turns); if (x.unread) unread.add(x.unread); if (x.floor > -Infinity) { floor = x.floor; break; }
      q.before = Math.min(q.before, x.first); if (i < room.ids.length - 1 && turns.length >= q.limit) { floor = turns[turns.length - 1].at; break; }
    }
    const p = ROOM.page({ turns: { list: turns.map((t) => cut(t.said && !open(t.said.at) ? { ...t, said: null } : t)), floor }, reports: { list: r.records, floor: r.records.length >= n ? r.records[0].at : -Infinity }, before: top, person: { id: OWNER, name: 'User', isSelf: true, isBot: false }, member: { id: room.member, name: room.name, isSelf: false, isBot: false } });
    return { ok: true, group: r.group, ...p, ...(unread.size ? { unread: [...unread][0] } : {}) };
  }
  /** ONE PAGE OF THE TALK WITH ONE MEMBER, as the page draws it (../talk-said.js): each turn with what the person typed in it, its last words, and whether the person began it. `foldOf(session)`: the hub's running fold of a chat that is loaded here (./team-said.js) → { ok, turns: the oldest first, more, unread? } | null: it is no such room */
  async function said({ group, before = null, limit = 60, by = null, press = false, foldOf = (s) => SAID.of(BEGINS.listOf(s)) } = {}) {
    const room = aloneAt(group); if (!room) return null; const top = Number(before) > 0 ? Number(before) : Infinity, spans = room.spans, last = spans[spans.length - 1], turns = [], unread = new Set(); let floor = -Infinity, left = false; if (!last) return { ok: true, turns: [], more: false };
    const q = { open: (at) => spans.some(([a, b]) => at >= a && at < b), since: spans[0][0], before: Math.min(top, last[1]), limit: Math.max(1, Math.min(200, Number(limit) || 60)) };
    for (const [cid, until] of room.ids) {
      if (until < q.before) q.before = until; const want = { ...q, limit: q.limit - turns.length }, s = liveOf(room.backend, cid); if (want.limit <= 0) { floor = turns[turns.length - 1].at; break; } if (s && s._rebuildPromise) try { await s._rebuildPromise; } catch { /* (what the list holds then is what is read) */ }
      let own = { turns: [], first: Infinity, floor: -Infinity }, whole = false; if (s && s._historyLoaded === true && s._normalizer && Array.isArray(s._normalizer.messages)) { own = await turnsLoaded(s._normalizer, foldOf(s), want); whole = bornHere(s) || own.floor > -Infinity || own.first < q.since; } turns.push(...own.turns);
      if (own.floor > -Infinity) { floor = own.floor; break; }
      const full = turns.length >= q.limit, seam = own.turns.length > 0 || left;   // (`left`: the oldest that is held so far came out of a list that goes back to before a clear, so its file is this one)
      if (!whole && (!full || (seam && headless(turns[turns.length - 1])))) try {
        const place = s ? { cwd: s.cwd, host: s.host } : (await placeOf(room.backend, cid)) || {}, ref = { backend: room.backend, sessionId: cid, cwd: place.cwd || '', host: place.host && place.host !== 'local' ? place.host : null, by, press, memo: {} };
        const rest = await saidInFile(ref, { ...want, before: Math.min(q.before, own.first), limit: Math.max(1, want.limit - own.turns.length) }), met = seam && overPiece(turns, rest.turns);
        if (full && !met) { floor = turns[turns.length - 1].at; break; } turns.push(...(met ? rest.turns : aboveSaid(own.turns, rest.turns))); if (rest.unread && !(rest.unread === 'no-file' && s)) unread.add(rest.unread); if (rest.floor > -Infinity) { floor = rest.floor; break; } own.first = Math.min(own.first, rest.first);
      } catch (e) { failed(cid, e); unread.add('unreadable'); } else if (!whole) { floor = turns[turns.length - 1].at; break; }
      q.before = Math.min(q.before, own.first); left = own.turns.length > 0 && (s._normalizer.messages[0] || {}).beforeClear === true;
    }
    // …with what it told the person by itself: the lines of its small group, as far back as the turns go
    const told = await readGroup({ by: OWNER, group: room.id, before: top === Infinity ? null : top, limit: q.limit }), reports = told && told.ok ? told.records.filter((r) => (r.author || {}).id === room.member && Number(r.at) >= floor && q.open(Number(r.at))).map(SAID.reportOf) : [];
    if (told && told.ok && told.records.length >= q.limit && !(floor > Number(told.records[0].at))) floor = Math.max(floor, Number(told.records[0].at)); turns.push(...reports); turns.sort((a, b) => b.at - a.at);
    const lefts = room.ids.flatMap(([cid]) => leftOpen(cid)).filter((l) => l.at < top - 2e3).sort((a, b) => a.at - b.at);   // (the turn at which this page ends is the page's behind it)
    const cutOf = (x) => ({ ...x, ...clipped(x.text, textMax) }); return { ok: true, turns: SAID.leftIn(turns.filter((t) => t.at >= floor), lefts).map((t) => ({ ...t, typed: t.typed.map(cutOf), said: t.said ? cutOf(t.said) : null })).reverse(), more: floor > -Infinity, ...(floor > -Infinity ? { next: floor } : {}), ...(unread.size ? { unread: [...unread][0] } : {}) };
  }
  /** ONE PICTURE that the person sent in it: of the card `card` in the chat's list, or of the line `line` of its file, the `n`-th → { mediaType, data } in base64 | null. The browser asks for it by itself as the talk is drawn: what the hub has of that chat is read in nobody's name, and its machine is asked only where that has no such line and a person's window shows it (`press`) */
  async function pictureOf({ group, card = null, line = null, n = 0, by = null, press = false }) {
    const room = aloneAt(group); if (!room) return null; const from = (cards) => { const c = (cards || []).find((x) => ROOM.typedOn(x)), b = c && room.spans.some(([a, z]) => Number(c.ts) >= a && Number(c.ts) < z) ? c.content.filter((x) => x && x.type === 'image')[n] : null; return b && b.data ? { mediaType: b.mediaType || 'image/png', data: b.data } : null; };
    for (const [cid] of room.ids) { const s = liveOf(room.backend, cid); if (card !== null) { const c = s && s._normalizer && s._normalizer.messageIndex?.get(card); if (c) return from([c]); continue; }
      const place = s ? { cwd: s.cwd, host: s.host } : (await placeOf(room.backend, cid)) || {}, host = place.host && place.host !== 'local' ? place.host : null, look = async (who) => { const g = await fileOf({ backend: room.backend, sessionId: cid, cwd: place.cwd || '', host, ...who, memo: {} }).catch(() => null); return g && g.slab ? from(await g.slab(line, line + 1)) : null; };
      const got = await look({ by: null, press: false }) || (host && press ? await look({ by, press: true }) : null); if (got) return got; }
    return null;
  }
  /** A LIST MAY BEGIN INSIDE A TURN (its chat was opened with its newest part). What it has of that one looks like a turn that nobody asked for, and a line that the person typed into it like the beginning of another: the file has it whole */
  const headless = (t) => !!t && !t.apart && !t.by && (!t.mine || !!t.into);
  /** …so where the newest turn of the file above the list, the first of `rest`, goes on behind the place at which the oldest of `turns` begins, that piece gives way to it, and what was typed into it takes the lines before its own from there (../talk-said.js joined). Both lists are changed → did they meet? By what the file says, and never by the list's form: a turn that did begin with the list stays */
  function overPiece(turns, rest) {
    const w = rest[0], piece = turns[turns.length - 1]; if (!w || !headless(piece) || !(w.noEnd === true || w.until === null || w.until > piece.at)) return false; if (!piece.mine) turns.pop();
    const next = turns[turns.length - 1], one = next && next.into ? SAID.joined(SAID.twinOf([w], next), next) : next; if (one !== next) { turns[turns.length - 1] = one; rest.shift(); } return !piece.mine || one !== next;
  }
  /** (the file may stamp the line this hub has a little earlier: ./private-room.js above) */
  const aboveSaid = (own, rest) => { const first = own[own.length - 1]; if (!first) return rest; const words = (t) => (t.typed[0] || t.said || {}).text; const i = rest.findIndex((t) => t.mine === first.mine && words(t) === words(first) && Math.abs(t.at - first.at) < 10 * 60e3); return i < 0 ? rest : rest.slice(i + 1); };
  /** A PAGE OF ANY ROOM OF A TEAM for the conversation `by` of it, `limit` lines at most and as many as `most` characters hold → { ok, room, records, more, next, unread? } | a refusal */
  async function pageFor({ by, room, before = null, limit = 50, most = Infinity } = {}) {
    const r = roomsFor(by), x = r.ok ? r.rooms.find((y) => y.id === room) : null; if (!x || x.what !== 'user') return roomPage({ by, room, before, limit, most });
    const p = await read({ group: room, before, limit, by: `agent:${by}` }), now = roomsFor(by); if (!now.ok) return now; const is = now.rooms.find((y) => y.id === room); if (!p || !p.ok || !is) return p && !p.ok ? p : roomPage({ by, room, before, limit, most });
    const stands = p.records.filter((m) => is.spans.some(([a, b]) => Number(m.at) >= a && Number(m.at) < b));   // (…and what is not for it by now, for that member was taken out meanwhile)
    const records = fits(stands.slice(-Math.max(1, limit)), most), less = records.length < stands.length; return { ok: true, room: x, records, more: p.more || less, next: less ? records[0].at : p.next, ...(p.unread ? { unread: p.unread } : {}) };
  }
  /** WHAT THE PERSON WRITES IN THE ROOM of `group`. `by`: whose act a start is → { ok, msgId, started?, aside?: it is a command, which is no talk and is not shown there } | a refusal: nothing was typed | null: it is no such room */
  const going = new Set();       // (the same words pressed again while they wait for a start or for the disk are one message)
  async function say({ group, text, pictures = [], by = null, msgId = null } = {}) {
    const room = aloneAt(group), words = typeof text === 'string' ? text.trim() : '', it = room && `${room.id}|${words}|${pictures.length}`; if (!room) return null;
    if (!words && !pictures.length) return no('bad-request', 'there is nothing to send'); if (room.archived || room.ended) return no('archived', 'it is archived: nothing was sent'); if (going.has(it)) return no('on-its-way', 'this is being sent already', { key: ON_ITS_WAY });
    going.add(it); try { const is = await ended(room, group); if (is === STILL_ENDS) return no('still-ending', 'it is still being stopped: nothing was sent', { key: STILL_ENDS, params: { name: room.name } }); return !is ? no('archived', 'it is archived: nothing was sent') : await typed(is, words, by, { pictures, msgId }); } finally { going.delete(it); }
  }
  /** IT IS BEING STOPPED AT THIS MOMENT (`_ending`, the promise of that end): a word for it waits until that is over and then starts it, as one written a second later does. What the end was for is asked again behind it: put away meanwhile, it is not started.
   *  One that is being moved to another account is left to its own refusal. → the room as it is then | null: put away | STILL_ENDS: no end within END_WAIT */
  async function ended(room, group) {
    const ends = () => (theirs(room.backend, room.member).find(([, x]) => x._ending && !x._moveHold) || [])[1]; let s = ends(); if (!s) return room;
    const most = sleep(END_WAIT).then(() => STILL_ENDS); for (; s; s = ends()) { if (await Promise.race([Promise.resolve(s._ending).then(() => null, () => null), most]) === STILL_ENDS) return STILL_ENDS; await sleep(AFTER_END); }
    const is = aloneAt(group); return is && !is.archived && !is.ended ? is : null;
  }
  async function typed(room, words, by, { pictures = [], msgId: given = null } = {}) {
    const sendUserInput = typeIn(), its = theirs(room.backend, room.member); if (typeof sendUserInput !== 'function') return no('not-ready', 'this server is still starting: nothing was sent, try again in a moment');
    let [at, s] = its.find(([, x]) => x.mode === 'chat') || its[0] || [null, null], started = false; if (s && s.mode !== 'chat') return no('in-terminal', 'it runs in a terminal, where it is written to: nothing was sent', { key: IN_TERMINAL, params: { name: room.name } });
    if (!s) {
      const place = (await placeOf(room.backend, room.member)) || {}, r = reopen ? await reopen({ sessionKey: `${room.backend}:${room.member}`, sessionName: room.name || '', cwd: place.cwd || '', hostId: place.host || undefined }, { by }) : null;
      if (!r || !r.ok) { const why = String((r && r.why) || 'no conversation can be started here yet'), known = r && WHY[r.code] ? { key: WHY[r.code] } : (r && r.i18n) || null; return no('not-started', `it was not started, so nothing was sent: ${why}`, known ? { key: NOT_STARTED, params: { name: room.name }, then: [known] } : { key: NOT_STARTED_FOR, params: { name: room.name, why: why.slice(0, 300) } }); }
      at = r.sessionId; started = true;
    }
    const msgId = given || `${now()}-room`, goes = pictures.length ? JSON.stringify({ type: 'user', message: { role: 'user', content: [...pictures.map((p) => ({ type: 'image', source: { type: 'base64', media_type: p.mediaType, data: p.data } })), ...(words ? [{ type: 'text', text: words }] : [])] } }) : words;   // (pictures go in as the chat's own box sends them)
    const landing = typeof sendUserInput.landing === 'function' ? sendUserInput.landing(at, goes, { msgId, door: 'enter' }) : null; if (landing) await landing;   // (a long one is written to a file first)
    const r = sendUserInput(at, goes, { msgId, origin: 'room', door: 'enter' }); if (!r || !r.ok) return { ...no('not-sent', (r && r.error) || 'nothing was sent', (r && r.i18n) || null), ...(started ? { started } : {}) };
    seen(room.id); return { ok: true, msgId: r.msgId || msgId, ...(started ? { started } : {}), ...(ROOM.isTalk(words) ? {} : { aside: true }) };
  }
  return { read, pageFor, said, pictureOf, say, writeTo: say, liveOf };
}

/** where a chat that ended worked last: by its kept record, else by the hub's list of conversations */
const placeOver = ({ kept, row }) => async (backend, cid) => { const key = `${backend}:${cid}`, k = await kept(key), f = k ? require('./resume-line.js').keptFacts(k) : null; if (f && f.cwd) return { cwd: f.cwd, host: f.hostId || null }; const r = await row(key); return r ? { cwd: r.cwd || '', host: r.hostId || r.host || null } : null; };

module.exports = { create, placeOver };
