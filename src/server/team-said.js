'use strict';
/**
 * WHAT IS SAID IN A TEAM, FOR THE PERSON'S PAGE (the owner, 2026-12-31: «focus在需求对话本身而不用看具体的执行过程»; row B-5418). Three things, and no list of what was done goes along with any of them:
 *   page     the talk of the person with each of the team, by turns (PURE ../talk-said.js; read by ./private-rooms.js said, from the chat's list in memory or its file). A page of the whole team asks nobody's file: whoever is not loaded here is named in `rest`, and asked for by itself.
 *   among    what the members say to each other, of all their rooms in one, by time, with who came and who was put away. Read as nobody's reader: no mark of a member's moves by it. What the person writes or is told is no part of it, nor is any talk with somebody outside the team.
 *   write    the person's words, from the one box of the team, to whoever they name: typed in the chat of each of them by the road of every typed word (./private-rooms.js say), a stopped one started first as by a reply in For you. One that is put away or whose conversation is over gets nothing, and is named.
 *            ONE THAT ITS LEAD PUT ON HOLD gets what the person writes to it by its name, and that ends the hold; what goes to everybody passes it over (r19835).
 * A NEW WORD IS THERE AT ONCE. Each chat's own changes (`heard`) go into a running fold of it, and the pages that look at that team (`watch`, by their socket) are told the turn that changed, at most every TELL_MS. A team nobody looks at costs one look at a set.
 * WHAT THE PERSON SENT FROM HERE is remembered for a while (`sends`): it stands in the talk at once, though whoever it went to is only being started, and of one to several a page can say of whom no word of it is known yet; behind a restart it is told by the same words standing in several chats at the same time.
 */
const SAID = require('../talk-said.js');
const { nowIn } = require('./conv-now.js');   // what it does now: one reading for the lists of conversations and for the foot of a talk
const { turnOf, turnKnown } = require('./turn-facts.js');
const standsOf = (s) => require('./team-approvals.js').current().stands(s);
const { OWNER } = require('../channel-groups.js');
const BEGINS = require('./prompt-begins.js');
const { judgeImageBase64 } = require('../image-attach-rule.js');
const { imageLimitsOf } = require('../backend-caps.js');

const TELL_MS = 160, SENDS_MAX = 40, TAIL = 3, TAIL_MOST = 20, FOLD_MAX = 6000;   // the pages are told a chat's change at most so often · messages to several that are remembered · turns that go along with one change, at least and at most · cards of a chat a fold is begun from, or a few more: it begins where a turn does
const AMONG_AT_ONCE = 4, POSTS = 200, POSTS_PAGES = 5;

/** `talksOf(team)` → { ones, among, here } | null, and `readGroup`: a page of a group (./groups-engine.js) · `eventsOf(team, talks)` → [{ at, event: 'opened' | 'group', from, names, what? }]
 *  `speaks(team, cid)`: may that one speak to the person unasked? null: nobody can say now · `heldNow(key)`: is that conversation on hold in its team · `teamOf(cid)` · `privateRooms` · `cidOf(session)`: the conversation a chat is */
function create({ talksOf, eventsOf = () => [], readGroup, teamOf, privateRooms, cidOf, speaks = () => null, heldNow = (key) => require('./member-holds.js').heldNow(null, key), leftOpen = (cid) => require('./turn-log.js').leftOpen(cid), onLeft = (f) => require('./turn-log.js').onLeft(f), now = () => Date.now(), later = setTimeout, warn = () => {} }) {
  const rooms = (team) => (talksOf(team) || {}).ones || null, looks = new Map(), quiet = new Map(), folds = new WeakMap(), due = new Map(), sends = new Map(), born = now().toString(36); let made = 0;   // team → the sockets that look at it · session → its fold · session → its timer · team → what went to several

  /** WHAT ONE MARKED FOR THE PERSON THAT MAY NOT SPEAK TO THEM UNASKED (src/to-user.js) is told as whatever else it says last in such a turn. Of one that is put away nobody can say what it might do then */
  const allowed = (team, r, turns) => (turns.some((t) => t.said && t.said.to) && !r.archived && speaks(team, r.cid) === false ? turns.map((t) => (t.said && t.said.to ? { ...t, said: { ...t.said, to: undefined } } : t)) : turns);

  // ── the running fold of a chat ──
  function foldOf(session) {
    const n = session._normalizer, list = n.messages, whole = session._historyLoaded === true, had = folds.get(session), same = !!had && had.n === n && had.list === list && had.whole === whole; if (same && had.fold.n === cardsOf(n)) return had.fold;
    const from = SAID.startOf(list, list.length - FOLD_MAX), seen = BEGINS.listOf(session), fold = SAID.of(from ? seen.slice(from) : seen, typeof n.posOf === 'function' ? n.posOf(from) : from); folds.set(session, { n, list, whole, fold, src: same ? had.src : `${born}.${++made}`, told: same ? had.told : null }); return fold;   // (made anew where the list was: a rebuild, a card laid between two others, a chat nobody looked at meanwhile)
  }
  const srcOf = (session) => { foldOf(session); return folds.get(session).src; };   // under which names its turns go: another list has other cards, and a page that holds the former ones asks for them again
  /** THE NEWEST TURNS, for whoever looks: the last ones that run or ran, and each word that waits. Of a list that holds only what came since the hub began, a turn that was running then has no beginning: it is left out (`head`) */
  const headOf = (s, fold) => { if (loaded(s) && !inside(s._normalizer, fold)) return []; const first = SAID.headOf(fold); return loaded(s) ? first : [...first, ...fold.turns.filter((t) => t.headless && !first.includes(t))]; };   // (…and of such a list any turn that begins with no card of the person's: a word that waited as the hub began is run later, and stands in the file alone)
  /** …and so is a turn that a loaded list begins in the middle of: a long chat is opened with its newest part. (One that did begin with that list is asked for in the file as well, and comes as it is: private-rooms.js overPiece) */
  const inside = (n, fold) => n.recordsFromStart === false && fold.from <= (typeof n.posOf === 'function' ? n.posOf(0) : 0);
  /** does the turn without an end in the file run still? Where the chat works, and has begun no other since */
  const runsOn = (s, fold, works) => { const head = headOf(s, fold); return works && fold.turns.every((t) => t.apart || head.includes(t)); };
  /** …from the first on that is not as it was told last (`was`): several may begin within one TELL_MS, and the last words of the one before them belong there too */
  const formOf = (t) => [t.until, t.seen, t.typed.length, t.said ? `${t.said.at}.${t.said.text.length}.${t.said.text.slice(-24)}` : '', (t.mid || []).length, (t.asked || []).length, !!t.failed, !!t.stopped, !!t.half].join(), formsOf = (fold) => new Map(fold.turns.filter((t) => !t.apart).slice(-TAIL_MOST).map((t) => [t.id, formOf(t)]));
  function tailOf(s, fold, was = null) { const l = fold.turns, cut = headOf(s, fold), ran = l.map((t, n) => (t.apart ? -1 : n)).filter((n) => n >= 0), i = ran.slice(-TAIL_MOST).find((n) => (was && was.get(l[n].id) !== formOf(l[n])) || n >= ran.slice(-TAIL)[0]) || 0; return l.filter((t, n) => (n >= i || t.apart) && (t.mine || ((t.said || t.asked || t.failed) && !cut.includes(t)))); }
  /** …AND THE FILE BELOW THEM, for a chat whose history nobody read here (the usual state of a member that is talked with from here alone). A turn without an end in its file runs still, where the chat works and has begun no other since. What the fold has as well stands in place of the file's own (talk-said.js `joined`: with the lines that only the file has) */
  function overFile(s, fold, works, turns) {
    const runs = runsOn(s, fold, works); return SAID.laid(turns.map((t) => (t.noEnd && runs ? { ...t, until: null } : t)), tailOf(s, fold)).turns;
  }
  const works = (s) => !!s && turnKnown(s) && turnOf(s) !== 'idle';
  /** WHAT STANDS STILL FOR THE PERSON'S YES OR ANSWER, by the program's own cards: an approval, its question, a helper's. What its lead has is none of it (./team-approvals.js stands). No line of For you holds them at first, and in the chat they are cards of what is done: here each goes along whole (`patch`: which files, and what in them, where the question names none and the step's own card does), so it is answered where the talk stands */
  function asksOf(session, waiting) {
    return waiting.map((a) => { const m = a.msgId ? session._normalizer.messageIndex?.get(a.msgId) : null, p = a.kind === 'helper' ? a.ask || ((m && m.helperAsks) || []).find((x) => String(x.requestId) === String(a.requestId)) : m && m.permission, its = p && p.kind !== 'user_input' && m && Array.isArray(m.content) && m.content[0] && m.content[0].input; return p ? { id: String(a.requestId), at: a.at, kind: a.kind, card: a.msgId, idx: a.msgIndex, ...(a.label ? { label: a.label } : {}), ...(its && its.patch && !(p.input || {}).patch ? { patch: its.patch } : {}), permission: p } : null; }).filter(Boolean);
  }
  function nowOf(session, fold) { const on = works(session), { asks: waiting, lead } = standsOf(session), asks = asksOf(session, waiting); if (!on && fold.open) SAID.over(fold, (fold.turns[fold.turns.length - 1] || {}).seen || now(), now()); return { works: on, now: on && lead ? { does: 'lead', at: lead, since: lead } : nowIn(session, fold, { works: on, asks }), ...(asks.length ? { asks } : {}) }; }
  const cardsOf = (n) => (typeof n.posOf === 'function' ? n.posOf(n.messages.length) : n.messages.length);   // (a list may begin later than its chat: src/message-window.js posOf)
  const listed = (s) => !!(s && s._normalizer && Array.isArray(s._normalizer.messages)), loaded = (s) => listed(s) && s._historyLoaded === true;   // `listed`: its list goes on, though what came before may be in the file alone (after a start of the hub, or once it was let go of for memory)

  /** WHAT THE PERSON WROTE IN THE ROOM OF THE WHOLE TEAM, and what they were answered there (raw.words): no line of any chat of theirs, and part of what was said all the same → { room, from?: it was read back to there and no further (a room may hold more lines than one page reads), posts: [{ id, at, who: null, the person | its key, text, to? }] } since `after`, before `before` */
  async function postsOf(team, after, before) {
    const g = ((talksOf(team) || {}).among || []).find((x) => x.what === 'team'), posts = []; let top = Number(before) > 0 ? Number(before) : null, from = null; if (!g || !g.lastAt) return {};
    for (let i = 0; i < POSTS_PAGES; i++) {
      const r = await readGroup({ group: g.id, before: top, limit: POSTS }), l = r && r.ok ? r.records : [];
      for (const m of l) { const by = (m.author || {}).id; if (Number(m.at) >= after && (by === OWNER || (g.keys[by] && m.raw && m.raw.words)) && g.spans.some(([a, b]) => Number(m.at) >= a && Number(m.at) < b)) posts.push({ id: m.id, at: Number(m.at), who: by === OWNER ? null : g.keys[by], text: m.text || '', ...(by === OWNER ? { to: g.members.map((c) => g.keys[c]).filter(Boolean) } : {}), ...(m.clearedAt ? { cleared: true } : {}) }); }
      if (l.length < POSTS || Number(l[0].at) < after) break; top = Number(l[0].at); if (i === POSTS_PAGES - 1) from = top;
    }
    return { teamRoom: g.id, ...(from ? { from } : {}), posts: posts.sort((a, b) => a.at - b.at) };
  }

  /** → { ok, parts: [{ key, room, src?, turns, works, now, asks?, more, next?: how far back it was read, where the page before begins, unread? }], sends, rest?: the keys to ask for one by one, away?: …of whoever is archived, which change no more, the last opened first }, the lead's part with `teamRoom` and `posts` (postsOf) | a refusal */
  async function page({ team, key = null, before = null, limit = 60, by = null, press = false }) {
    const all = rooms(team); if (!all) return { ok: false, code: 'no_team', why: 'there is no such team' }; const mine = key ? all.filter((r) => r.key === key) : all; if (key && !mine.length) return { ok: false, code: 'no_member', why: 'that conversation is not of this team' };
    const parts = [], rest = [], away = [];   // (`away`: whoever is archived is asked for last. What it and the person said is a part of the talk as anybody's)
    for (const r of mine) {
      if (parts.length) await new Promise(setImmediate);   // (the first fold of a long chat takes some ms: of a team, one a turn of the loop)
      const s = privateRooms.liveOf(r.backend, r.cid); if (!key && (r.archived || !loaded(s))) { if (!r.archived) rest.push(r.key); else if (quiet.get(r.key) !== r.archived) away.push(r.key); continue; }
      if (listed(s)) nowOf(s, foldOf(s));   // (one that rests has its last turn over BEFORE it is read out: at the first look nothing has said so yet, and the page would wait for the end of it)
      const p = await privateRooms.said({ group: r.id, before, limit, by, press, foldOf }); if (!p) continue; const f = listed(s) ? foldOf(s) : null, n = f && nowOf(s, f), blind = !!s && !turnKnown(s), on = blind || (!!f && !before && loaded(s) && runsOn(s, f, n.works)), turns = SAID.leftIn((f && !before && !loaded(s) ? overFile(s, f, n.works, p.turns) : p.turns).map(({ noEnd, ...t }) => (noEnd && on ? { ...t, until: null } : t)), f && !before ? leftOpen(r.cid) : []);   // (`blind`: one in a terminal, whose turn nobody can see. Of its last one it is not said that it ended)
      if (r.archived && !before && !p.more && !p.unread && !turns.some((t) => t.mine || t.report || t.asked)) quiet.set(r.key, r.archived);   // (an archived one changes no more: whoever never said a word with the person is read once, and named to no page again. `quiet`: by when it was archived)
      const { from = -Infinity, ...theirs } = r.lead ? await postsOf(team, p.more && p.next ? p.next : -Infinity, before) : {}, next = Math.max(p.more && p.next ? p.next : -Infinity, from);
      parts.push({ key: r.key, room: r.id, turns: allowed(team, r, turns), more: p.more || from > -Infinity, ...(next > -Infinity ? { next } : {}), ...theirs, ...(p.unread ? { unread: p.unread } : {}), ...(f ? { src: srcOf(s), ...n } : { works: false, now: { does: 'rests', since: p.turns.length ? p.turns[p.turns.length - 1].until : null } }) });
    }
    return { ok: true, parts, sends: sends.get(team) || [], ...(rest.length ? { rest } : {}), ...(away.length ? { away: away.reverse() } : {}) };
  }

  // ── a new word ──
  function watch(ws, team, on) { let set = looks.get(team); if (!on) { set?.delete(ws); if (set && !set.size) looks.delete(team); return; } if (!set) looks.set(team, set = new Set()); if (set.has(ws)) return; set.add(ws); ws.once('close', () => watch(ws, team, false)); }
  function tell(team, msg) { const set = looks.get(team); if (!set) return; const text = JSON.stringify({ team, ...msg }); for (const ws of set) if (ws.readyState === 1) try { ws.send(text); } catch { /* (its close takes it off) */ } }
  /** one change of a chat's list, or of its turn (`op` null) */
  function heard(id, session, op) {
    if (!looks.size || !listed(session)) return; const cid = cidOf(session), team = cid && teamOf(cid); if (!team || !looks.has(team)) return;
    const had = folds.get(session); if (had && op && had.n === session._normalizer && had.list === had.n.messages) {
      if (op.op === 'create') { if (op.at === undefined && had.fold.n === cardsOf(had.n) - 1) SAID.take(had.fold, BEGINS.cardOf(session, op.message)); }   // (one laid between two others: the fold is made anew, for its count does not fit)
      else if (op.op === 'edit') { const c = had.n.messageIndex?.get(op.id); if (c && c.role === 'user') had.fold.n = -1; else if (c) SAID.mend(had.fold, c); } else if (op.op === 'move') had.fold.n = -1; else if (op.op === 'meta' && op.subtype === 'rewound') folds.delete(session);   // (a person's card that changed: it was read, taken back, run by itself. The fold is made anew under the same names)
    }
    if (!due.has(session)) { const t = later(() => { due.delete(session); try { told(session, team, cid); } catch (e) { warn(`[team-said] a new word was not told (${(e && (e.code || e.name)) || 'an error'})`); } }, TELL_MS); t?.unref?.(); due.set(session, t); }
  }
  function told(session, team, cid) { const r = (rooms(team) || []).find((x) => x.cid === cid); if (!r || !listed(session)) return; const src = srcOf(session), f = foldOf(session), n = nowOf(session, f), head = headOf(session, f), e = folds.get(session), anew = !n.works && head.length > 0 && (!e.anew || head.includes(f.turns.filter((t) => !t.apart).pop())); if (anew) e.anew = true; const was = e.told; e.told = formsOf(f); tell(team, { type: 'talk-said', key: r.key, src, turns: allowed(team, r, SAID.leftIn(tailOf(session, f, was), leftOpen(cid))), ...n, ...(anew ? { anew } : {}) }); }   // (`anew`: how that one ended stands in its file)
  /** a turn of this conversation is known to have been left open: whoever looks at it asks for its page again (by then the page may have been read: a start of the hub judges that some seconds later) */
  onLeft((cid) => { const team = looks.size ? teamOf(cid) : null, r = team && looks.has(team) ? (rooms(team) || []).find((x) => x.cid === cid) : null; if (r) tell(team, { type: 'talk-said', key: r.key, anew: true }); });

  /** …a picture of the person's in it */
  async function picture({ team, key, card = null, line = null, n = 0, by = null, press = false }) { const r = (rooms(team) || []).find((x) => x.key === key); return r ? privateRooms.pictureOf({ group: r.id, card, line, n, by, press }) : null; }

  // ── the person's words ──
  /** `to`: keys · `named`: which of them the person named by itself (left out: one alone is named, several are not) · `text`, `pictures`: [{ mediaType, data }] → { ok, id, sent: [keys], not: [{ key, code, error, i18n?, picture? }] } | a refusal: nobody got it */
  async function write({ team, to, named = null, text, pictures = [], by = null }) {
    const all = rooms(team); if (!all) return { ok: false, code: 'no_team', why: 'there is no such team' }; const want = [...new Set(Array.isArray(to) ? to : [])], asked = want.map((k) => all.find((r) => r.key === k)); if (!want.length || asked.some((r) => !r)) return { ok: false, code: 'no_member', why: 'one of those named is not of this team: nothing was sent' };
    const pics = (Array.isArray(pictures) ? pictures : []).filter((p) => p && /^image\/(png|jpeg|gif|webp)$/.test(p.mediaType) && typeof p.data === 'string' && p.data), words = typeof text === 'string' ? text.trim() : ''; if (!words && !pics.length) return { ok: false, code: 'what_missing', why: 'there is nothing to send' };
    const alone = Array.isArray(named) ? named : want.length === 1 ? want : [], who = asked.filter((r) => r.lead || alone.includes(r.key) || !heldNow(r.key)), not = asked.filter((r) => !who.includes(r)).map((r) => ({ key: r.key, code: 'held', error: 'it is on hold, and what goes to everybody does not end that' })), sent = [];   // (asked before anything is typed: a word of the person's in its chat ends its hold)
    // A PICTURE IS JUDGED BY THE PROGRAM IT GOES TO, and not by the one whose box it was put into: whoever's model does not take it is named, and gets nothing of it
    const refused = (r) => { const limits = imageLimitsOf(r.backend); let total = 0; for (const p of pics) { const v = judgeImageBase64(p.data, { total, limits }); if (!v.ok) return { code: v.code, size: v.size || 0, ...(v.width ? { width: v.width, height: v.height } : {}), limits }; total += v.b64; } return null; };
    for (const r of pics.length ? [...who] : []) { const picture = refused(r); if (picture) { who.splice(who.indexOf(r), 1); not.push({ key: r.key, code: 'picture', error: 'its program does not take that picture', picture }); } }
    if (!who.length) return { ok: false, code: 'not_sent', why: not[0].error, not };
    const at = now(), id = `s${at.toString(36)}`, send = { id, at, text: words, to: who.map((r) => r.key), off: [] }; { const l = [...(sends.get(team) || []), send].slice(-SENDS_MAX); sends.set(team, l); tell(team, { type: 'talk-sends', sends: l }); }
    await Promise.all(who.map(async (r, i) => { let a = null; try { a = await privateRooms.writeTo({ group: r.id, text: words, pictures: pics, by, msgId: `${at}-${id}-${i}` }); } catch (e) { warn(`[team-said] a message was not typed (${(e && (e.code || e.name)) || 'an error'})`); } if (a && a.ok) sent.push(r.key); else not.push({ key: r.key, code: (a && a.code) || 'failed', error: (a && a.error) || 'it was not sent', ...(a && a.i18n ? { i18n: a.i18n } : {}) }); }));
    if (not.length) { send.to = send.to.filter((k) => sent.includes(k)); send.off = not.map((x) => x.key); tell(team, { type: 'talk-sends', sends: sends.get(team) }); }
    return sent.length ? { ok: true, id, sent, not } : { ok: false, code: 'not_sent', why: not[0].error, not };
  }

  // ── among themselves ──
  const recordOf = (g, m) => ({ id: m.id, at: Number(m.at), kind: 'said', from: g.keys[(m.author || {}).id] || null, to: g.members.filter((c) => c !== (m.author || {}).id).map((c) => g.keys[c]).filter(Boolean), ...(g.what === 'pair' ? {} : g.what === 'team' ? { all: true } : { room: g.name }), text: m.text || '', ...(m.clearedAt ? { cleared: true } : {}) });
  /** THE NEWEST `limit` OF ALL THEIR ROOMS before `before`, the oldest first → { ok, records, more }. Rooms whose newest line is older than what the page holds already are not read */
  async function among({ team, before = null, limit = 100 }) {
    const talks = talksOf(team), list = talks && talks.among; if (!list) return { ok: false, code: 'no_team', why: 'there is no such team' }; const top = Number(before) > 0 ? Number(before) : Infinity, n = Math.max(1, Math.min(300, Number(limit) || 100)), got = eventsOf(team, talks).filter((e) => e.at < top).map((e, i) => ({ id: `e:${e.at}:${i}`, kind: 'event', ...e })); let more = false, unread = false;
    const waits = list.filter((g) => g.lastAt && g.spans.length).sort((a, b) => b.lastAt - a.lastAt), floorOf = () => (got.length < n ? -Infinity : got.map((r) => r.at).sort((a, b) => b - a)[n - 1]);
    while (waits.length) { const some = waits.splice(0, AMONG_AT_ONCE).filter((g) => g.lastAt >= floorOf()); if (!some.length) break;
      for (const [g, r] of await Promise.all(some.map(async (g) => [g, await readGroup({ group: g.id, before: top === Infinity ? null : top, limit: n })]))) { if (!r || !r.ok) { unread = true; continue; } if (r.records.length >= n) more = true; for (const m of r.records) if (g.keys[(m.author || {}).id] && !(m.raw && m.raw.words) && g.spans.some(([a, b]) => Number(m.at) >= a && Number(m.at) < b)) got.push(recordOf(g, m)); } }
    got.sort((a, b) => a.at - b.at); return { ok: true, records: got.slice(-n), more: more || got.length > n, ...(unread ? { unread: true } : {}) };
  }
  const it = { page, picture, among, write, watch, heard, foldOf, looked: () => looks.size > 0 }; up = it; return it;
}
let up = null;   // the one of this hub: a chat's changes are heard in ./conversation-ops.js heard, before anybody holds it

module.exports = { create, current: () => up, TELL_MS };
