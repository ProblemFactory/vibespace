#!/usr/bin/env node
// test-team-rooms — A TEAM'S TALK WINDOW, WHAT CAN BE JUDGED WITHOUT A PAGE (row B-5418, 主开发 r18284 / r18288, lane bl-design; src/lib/team-rooms.js, team-feed.js, and what sidebar-team.js and chat-input.js do with them).
//   ① which rooms the person sees, in which order, and which stand apart · ② how much is new, and the room that is asked for
//      what somebody typed in a room and did not send keeps the room in the list; one of the team that has no room there is met in its own chat
//   ③ a page of a private talk that is read anew: what stood above it stays, nothing stands twice, no hole, words that were cleared stay away · ④ what was just written stands until the page has it
//   ⑤ whom a line calls, as the box says it, against what the hub's own rule counts · ⑥ who is writing
//   ⑦ the page's one feed: asked once, a broadcast is newer than an answer that is on its way, asked again after the connection was down
//   ⑧ the press on a card opens the talk, and where it stays what it was · ⑨ at whose box it is said that the lead reads along · ⑩ every sentence of these windows in each language
// Run: node scripts/test-team-rooms.mjs   (the window itself: test-team-rooms-chrome)
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { dictEntries } from './i18n-extract.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), href = (f) => pathToFileURL(f).href;
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('team-rooms', REPO);
const ROOMS = 'src/lib/team-rooms.js', FEED = 'src/lib/team-feed.js', SIDE = 'src/lib/sidebar-team.js';
const without = async (f, from, to, name) => import(href(MK.write(f, anchored(text(f), from, to, name), name, { esm: true })));
const TR = await import(href(path.join(REPO, ROOMS))), VIEW = await import(href(path.join(REPO, 'src/lib/channel-groups-view.js')));

const [L, A, B, C, OUT] = ['a', 'b', 'c', 'd', 'e'].map((x) => `${x.repeat(8)}-0000-4000-8000-000000000000`), key = (c) => `claude:${c}`;
const team = { id: 'T-1', title: 'Harbour works', sessions: [L, A, B].map((c) => key(c)), led: { lead: key(L), members: [L, A, B].map((c) => ({ key: key(c) })) } }, m = (c, more = {}) => ({ member: c, name: `name-${c[0]}`, notify: 'next-turn', live: true, ...more });
const g = (id, more = {}) => ({ id, name: id, members: [L, A, B].map((c) => m(c)), unread: 0, createdAt: 1, lastAt: 1, lastText: '', archivedAt: null, ...more });
const small = (id, c, more = {}) => g(id, { alone: 'T-1', members: [m(c, { notify: 'mute' })], ...more });
const world = () => ({
  groups: [g('few-old', { of: 'T-1', person: true, lastAt: 5, unread: 2 }), g('outside', { members: [L, OUT].map((c) => m(c)), unread: 9 }), g('few-new', { of: 'T-1', person: true, lastAt: 8 }), g('whole', { team: 'T-1', unread: 1 }), g('without-me', { of: 'T-1', person: false, unread: 4, lastAt: 3 }),
    g('pair', { of: 'T-1', pair: [L, A], members: [m(L), m(A)], person: false, lastAt: 7 }), g('pair-before', { pair: [L, B], members: [m(L), m(B)], lastAt: 6 }), g('pair-left', { of: 'T-1', pair: [L, C], members: [m(L), m(C)], person: false, lastAt: 2 }), g('pair-out', { pair: [L, OUT], members: [m(L), m(OUT)] }), g('put-away', { of: 'T-1', person: true, archivedAt: 9, unread: 3, lastAt: 9 }), g('other-team', { team: 'T-2' })],
  alone: [small('one-b', B, { unread: 5 }), small('one-gone', C, { archivedAt: 4, lastText: 'the last of it', unread: 7 }), small('one-lead', L), small('one-a', A), small('one-mute', OUT, { archivedAt: 4 }), small('one-elsewhere', A, { alone: 'T-2' })],
});

console.log('① which rooms, in which order');
{
  const r = TR.roomsOf(world(), team), ids = (l) => l.map((x) => x.id);
  ok(same(ids(r.rooms), ['whole', 'one-lead', 'one-a', 'one-b', 'one-gone', 'few-new', 'few-old']), 'the whole team, the lead, each member in the team\'s own order, one that has left where it had said something, then the small groups, the newest first', ids(r.rooms));
  ok(same(ids(r.others), ['put-away', 'without-me', 'pair', 'pair-before', 'pair-left']) && r.others.filter((x) => x.out).map((x) => x.id).join() === 'without-me,pair,pair-before,pair-left', 'apart from them the groups the person is not in, those of two members, each once, and the ones that are put away', r.others.map((x) => [x.id, x.kind, x.out, x.away]));
  const twice = ids((await without(ROOMS, '!g.team && !two(g) && g.of === team.id', '!g.team && g.of === team.id', 'a-pair-is-a-small-group-too')).roomsOf(world(), team).others); ok(twice.filter((x) => x === 'pair').length === 2, 'RED (a pair counts as a small group as well): it stands in the list twice', twice);
  ok(r.rooms[1].lead && !r.rooms[2].lead && r.rooms[2].cid === A && r.rooms[4].away && same(TR.roomsOf({}, team), { rooms: [], others: [] }) && same(TR.roomsOf(world(), { id: 'T-1' }), { rooms: [], others: [] }), 'each says whose it is; before anything is read there is none, nor for a Task Group that is no team');
  const swapped = TR.roomsOf(world(), { ...team, led: { ...team.led, lead: key(B) } }); ok(same(ids(swapped.rooms).slice(0, 4), ['whole', 'one-b', 'one-lead', 'one-a']), 'another leads: its room comes first', ids(swapped.rooms));
  const R = await without(ROOMS, '(g.of === team.id || g.members.every((m) => here.has(m.member)))', 'true', 'any-pair-of-any-member'); ok(ids(R.roomsOf(world(), team).others).includes('pair-out'), 'RED (it is not asked who is in it): what the lead says to somebody outside stands among the team\'s');
  const R2 = await without(ROOMS, 'filter((r) => !r.away || r.group.lastText)', 'filter(() => true)', 'every-room-there-ever-was'); ok(ids(R2.roomsOf(world(), team).rooms).includes('one-mute'), 'RED (an empty room of one that left stays): the list fills with rooms where nothing ever was');
}

console.log('② how much is new, and the room asked for');
{
  const r = TR.roomsOf(world(), team); ok(TR.newsOf(r) === 8, 'what stands on the lead\'s card: the rooms the person is in, nothing of one that is put away and nothing of a group the person is not in', TR.newsOf(r));
  const at = (w) => (TR.roomBy(r, w) || {}).id; ok(at('all') === 'whole' && at(A) === 'one-a' && at(key(B)) === 'one-b' && at('few-old') === 'few-old' && at('pair') === 'pair' && at(OUT) === undefined && at('') === undefined, 'asked for as everybody\'s, by a conversation, by its key, or by a group\'s id', ['all', A, key(B), 'few-old', OUT].map(at));
  const R = await without(ROOMS, 'n + (r.away ? 0 : r.news)', 'n + r.news', 'what-is-put-away-calls'); ok(R.newsOf(r) === 15, 'RED (what is put away counts too): the card calls for lines of a member that has left', R.newsOf(r));
  // whom a press asked for has no room: a chat that was cleared (its room went along with the window), a team that is put away
  const went = world(); went.alone = went.alone.filter((x) => x.id !== 'one-b'); const put = world(); put.alone = put.alone.map((x) => ({ ...x, archivedAt: 9 })); const own = (M, d, w, t = team) => M.chatInstead(d, t, w), instead = (M) => [own(M, went, B), own(M, went, key(B)), own(M, put, A), own(M, put, L)];
  ok(same(instead(TR), [B, B, A, L].map(key)) && own(TR, { ...went }, OUT) === null && own(TR, went, OUT, { ...team, sessions: [key(OUT)] }) === key(OUT), 'whoever is of the team and has no room there is met in its own chat, asked for by its conversation or its key', instead(TR));
  ok([own(TR, world(), B), own(TR, went, 'all'), own(TR, went, 'few-old'), own(TR, went, 'a-group-just-made'), own(TR, went, ''), own(TR, null, B), own(TR, went, B, null)].every((x) => x === null) && own(TR, put, C, { ...team, sessions: [key(C)] }) === null, 'and the talk is opened as ever where the room is there, for a group, for one of no team, and before the rooms are read');
  const RC = await without(ROOMS, 'roomBy(roomsOf(data, team), want)', 'true', 'the-first-room-does'); ok(instead(RC).every((x) => x === null), 'RED (nobody asks whether the room is there): the talk opens in the first room there is, everybody\'s');
  const TALKS = text('src/lib/team-talk.js'), PAGE = text('src/lib/team-window.js'); ok(/if \(!laid && chatOnly\(room\)\) return null; const had = /.test(TALKS) && /if \(g && data && asked\) \{ const one = asked; asked = null; if \(chatOnly\(one\)\)/.test(TALKS) && /\(chatOnly\(ids\[0\]\) \|\| go\(ids\[0\], \{ hand: true \}\)\)/.test(TALKS) && TALKS.includes('room: spec.room, laid: true }') && /if \(!to && !at\) root\.classList\.remove\('in-room'\);[^\n]*\n\s+if \(!to \? !at : to\.id !== at\) go\(/.test(TALKS) && /talks = \(m\) => [^;]+ && hasRoom\(m\.key\), hasRoom = /.test(PAGE), 'the window asks that before it moves, once the rooms are read where they were not yet, and as somebody is chosen in it; a layout that brings it back opens no chat; the chart offers the talk only where the room is; where nobody asked for the room that is opened, a phone shows the list');
  // the words of somebody who is still writing when the member leaves
  const before = TR.roomsOf(world(), team), one = before.rooms.find((x) => x.id === 'one-b'), its = before.others.find((x) => x.id === 'pair'), left = world(); left.alone = left.alone.map((x) => (x.id === 'one-b' ? { ...x, archivedAt: 9 } : x)); left.groups = left.groups.filter((x) => x.id !== 'pair');
  const bare = TR.roomsOf(left, team), stays = TR.withTyped(bare, [one, its, before.rooms[0]]), row = stays.rooms.at(-1); ok(!bare.rooms.some((x) => x.id === 'one-b') && row.id === 'one-b' && row.away && row.news === 0 && row.cid === B && stays.others[0].id === 'pair' && stays.rooms.length === bare.rooms.length + 1 && TR.roomBy(stays, 'one-b') === row, 'a member leaves, its room was empty: with something typed in it the room stays, put away; one that is in the list stands once', stays.rooms.map((x) => [x.id, x.away, x.news]));
  ok(TR.withTyped(bare, []) === bare && TR.withTyped(bare, [bare.rooms[0]]) === bare, 'where nothing is typed the list is as it is');
  const R3 = await without(ROOMS, 'if (!gone.length) return list;', 'return list;', 'typed-words-go-with-the-room'); ok(!R3.withTyped(bare, [one]).rooms.some((x) => x.id === 'one-b'), 'RED (it is not asked what is typed): the room goes, and the words in it');
}

console.log('③ a page that is read anew');
{
  const rec = (at, more = {}) => ({ id: `r-${at}`, at, text: `line ${at}`, raw: {}, ...more }), page = (from, to, more = true) => ({ records: Array.from({ length: to - from + 1 }, (_, i) => rec(from + i)), more, next: from }), ats = (h) => h.records.map((r) => r.at).join(' ');
  const first = TR.joined(null, page(6, 9)), older = TR.above(first, page(3, 5)); ok(ats(older) === '3 4 5 6 7 8 9' && older.next === 3 && older.more, 'an older page goes above what stands', older);
  const next = TR.joined(older, { ...page(7, 11), records: page(7, 11).records.filter((r) => r.at !== 8) }); ok(ats(next) === '3 4 5 6 7 9 10 11' && next.next === 3 && next.more, 'read anew: what the page holds is the page\'s, a line that is gone from it is gone, and what is older stays as it stood', next);
  ok(ats(TR.joined(older, page(20, 24))) === '20 21 22 23 24' && ats(TR.joined(older, page(1, 2, false))) === '1 2', 'so much was said meanwhile that the two do not meet: the older ones go, for a hole would look like none; and a page that is all there is stands alone');
  const two = { records: [rec(4, { id: 'x' }), rec(5)], more: false, next: null }; ok(ats(TR.above({ records: [rec(5), rec(6)], more: true, next: 5 }, two)) === '4 5 6', 'a line that both pages bring stands once');
  const said = (at, more = {}) => ({ ...rec(at), vendorId: `gx-${at}`, ...more }), now = said(4, { text: '', clearedAt: 1 }), cleared = new Map([['gx-4', now]]), late = { records: [said(3), said(4)], more: false, next: null };
  const shown = TR.withCleared(late, cleared); ok(shown.records[1] === now && shown.records[0] === late.records[0] && shown.next === null && TR.withCleared(late, new Map()) === late, 'words that were cleared: a page that was on its way when they went shows the line as it is now, and every other as it came', shown);
  const R = await without(ROOMS, 'floor === -Infinity || last < floor', 'floor === -Infinity', 'a-hole'); ok(ats(R.joined(older, page(20, 24))) === '3 4 5 6 7 8 9 20 21 22 23 24', 'RED (it is not asked whether they meet): nine lines and then twenty, as if nothing had been said between');
}

{
  const one = { group: small('one-b', B), away: false }, on = { ...one, group: small('one-b', C) }, stand = (P, r, s = 'live', t = false) => P.standOf(r, s, t), P = await without(ROOMS, 'r.group.members[0]?.member || null, ', '', 'by-its-lines-alone');
  ok(stand(TR, one) === stand(TR, { ...one }) && stand(TR, one) !== stand(TR, on) && [stand(TR, one, 'stopped'), stand(TR, one, 'live', true), stand(TR, { ...one, away: true }), stand(TR, { ...one, group: small('one-b', B, { lastAt: 2 }) }), stand(TR, null)].every((x) => x !== stand(TR, one)) && stand(P, one) === stand(P, on) && text('src/lib/team-private-room.js').includes('const seen = () => standOf(room(), state(), runs());'),
    'an open private room whose chat goes on under another id, or whose window was cleared, is read anew, and so it is as its turn begins or ends, as it stops, is put away or gets a line. RED (by its lines alone): it goes on showing the chat of before', { one: stand(TR, one), on: stand(TR, on) });
}

console.log('④ what was just written');
{
  const said = (at, words, more = {}) => ({ at, text: words, raw: { chat: true, ...more } }), sent = [{ at: 1000, text: 'the pumps' }, { at: 2000, text: 'the pumps' }, { at: 3000, text: 'the crane' }], left = (M, recs) => M.waiting(sent, recs).map((s) => s.at).join(' ');
  ok(left(TR, []) === '1000 2000 3000' && left(TR, [said(1500, 'the pumps')]) === '2000 3000' && left(TR, [said(1500, 'the pumps'), said(2500, 'the pumps'), said(3100, 'the crane')]) === '', 'each stands until the page has a line for it; the same words twice are two lines', left(TR, [said(1500, 'the pumps')]));
  ok(left(TR, [said(1500, 'the pumps', { words: true })]) === '1000 2000 3000' && TR.waiting([{ at: 900000, text: 'the pumps' }], [said(1500, 'the pumps')]).length === 1, 'neither an agent\'s words nor a line of long ago is it');
  const R = await without(ROOMS, '!used.has(r) && r.at', 'r.at', 'one-line-for-all'); ok(left(R, [said(1500, 'the pumps')]) === '3000', 'RED (a line is taken twice): the second one vanishes before it is there');
}

console.log('⑤ whom a line calls');
{
  const room = g('whole', { team: 'T-1', taker: L }), says = (group, words) => { const c = TR.callsFor(group, VIEW.wakePreview(group, words)); return `${c.how} ${c.names.join('+')}${c.off.length ? ` starts ${c.off.join('+')}` : ''}`.trim(); };
  ok(says(room, 'the quay is flooded') === 'taker name-a' && says(room, '') === 'taker name-a' && says(room, 'pumps at nine, @name-b') === 'named name-b' && says(room, '@name-a @name-b @name-c all of you') === 'all name-a+name-b+name-c', 'nobody named: whoever takes it, said before a word is written; one by name; all of them', ['x', '@name-b x'].map((w) => says(room, w)));
  const off = g('whole', { team: 'T-1', taker: L, members: [m(L, { live: false }), m(A, { live: false }), m(B)] }); ok(says(off, 'x') === 'taker name-a starts name-a' && says(off, '@name-b @name-c x') === 'named name-b+name-c starts name-b' && says(g('whole', { taker: null }), 'x') === 'nobody', 'whoever of them is stopped starts with it; where nobody takes it that is said');
  const each = (...more) => g('few', { of: 'T-1', taker: L, members: [m(L), m(A, { notify: 'always', ...more[0] }), m(B)] }); ok(says(each(), '') === 'named name-a+name-b' && says(each({ live: false }), 'x') === 'named name-a+name-b starts name-b' && says(each(), '@name-c x') === 'named name-c+name-b' && says(g('few', { taker: null, members: [m(L), m(A, { notify: 'always' })] }), 'x') === 'named name-b', 'one that hears every message is called by each line, whoever is named', ['', '@name-c x'].map((w) => says(each(), w)));
  const R4 = await without(ROOMS, "who = [...first, ...all.filter((m) => m.notify === 'always' && !first.includes(m))];", 'who = first;', 'who-hears-all-is-kept-quiet'), silent = R4.callsFor(each(), VIEW.wakePreview(each(), 'x')); ok(silent.names.join() === 'name-a' && VIEW.wakePreview(each(), 'x').length === 2, 'RED (it is not asked who hears every message): the box names one, and two are called', silent);
  const inT = TR.callsFor(g('whole', { team: 'T-1', taker: L, members: [m(L, { terminal: true }), m(A, { terminal: true }), m(B)] }), []); ok(same(inT.terminal, ['name-a']) && same(TR.callsFor(room, []).terminal, []), 'whoever of them runs in a terminal is named before the line goes, for what it says last stays there; who is not called is not', inT);
  const R = await without(ROOMS, "off: who.filter((m) => !m.live)", 'off: all.filter((m) => !m.live)', 'everybody-starts'); const c = R.callsFor(off, VIEW.wakePreview(off, 'x')); ok(c.off.length === 2, 'RED (it is not asked who is called): the box announces a start that does not come', c);
}

console.log('⑥ who is writing');
{
  const runs = (...on) => (c) => on.includes(c), asked = g('whole', { members: [m(L, { asked: [{ at: 1, took: 2 }] }), m(A, { asked: [{ at: 1 }] }), m(B, { asked: [{ at: 1, took: 2, end: 'silent' }] })] }), at = (kind, group, on) => TR.writing({ kind, group }, on).join('+');
  ok(at('all', asked, runs(L, A, B)) === 'name-a' && at('all', asked, runs()) === '' && at('one', small('one-a', A), runs(A)) === 'name-b' && at('one', small('one-a', A), runs(L)) === '', 'in a group whoever took the person\'s line in and is at its turn; in a private room its one member, while its turn runs', at('all', asked, runs(L, A, B)));
}

console.log('⑦ the page\'s one feed');
{
  const stand = (f = text(FEED), name = 'stand-in') => import(href(MK.write(FEED, anchored(f, "import { fetchJson } from './utils.js';", 'const fetchJson = (...a) => globalThis.__feed(...a);', name), name, { esm: true })));
  const page = () => { const on = { msg: [], up: [] }, asks = []; globalThis.__feed = (u) => new Promise((done) => asks.push({ u, done })); return { app: { ws: { onGlobal: (f) => on.msg.push(f), onStateChange: (f) => on.up.push(f) } }, asks, cast: (x) => on.msg.forEach((f) => f(x)), up: (x) => on.up.forEach((f) => f(x)) }; }, turn = () => new Promise((done) => setImmediate(done)), said = (id) => ({ type: 'channel-groups-updated', groups: [{ id }], alone: [] });
  const F = await stand(), p = page(), one = F.teamFeed(p.app), two = F.teamFeed(p.app); let told = 0; one.on(() => { told++; }); ok(one === two && p.asks.length === 1 && p.asks[0].u === '/api/channel-groups' && one.now() === null, 'the first that wants it asks, the second hears the same');
  p.cast(said('newer')); p.asks[0].done({ ok: true, groups: [{ id: 'older' }], alone: [] }); await turn(); ok(one.now().groups[0].id === 'newer' && told === 1, 'the hub says something while the answer is on its way: that is the newer one', one.now());
  p.up(false); p.up(true); ok(p.asks.length === 2, 'the connection was down and is back: asked again'); p.asks[1].done(null); await turn(); ok(one.now().groups[0].id === 'newer' && !!one.no(), 'an answer that did not come leaves what stands, and says that there was none');
  p.cast({ type: 'channel-groups-updated', cleared: [] }); p.cast({ type: 'tasks-updated' }); ok(one.now().groups[0].id === 'newer' && !!one.no(), 'no other word of the hub\'s touches it'); const end = new AbortController(); let late = 0; one.on(() => { late++; }, end.signal); end.abort(); p.cast(said('z')); ok(late === 0 && !one.no(), 'a window that is closed hears nothing more');
  // an answer seen in a member's own chat is seen in its room
  const was = globalThis.document, at2 = async (Mod, { at: where = 'win-b', what = 'pointerdown', answered = true } = {}) => {
    const on = {}, box = (id) => ({ contains: (t) => t === id }); globalThis.document = { addEventListener: (k, f) => { on[k] = f; } }; const q = page(), rows = { 'win-b': 'w-b', 'win-x': 'w-x' }; Object.assign(q.app, { wm: { activeWindowId: 'win-b', windows: new Map([['win-b', { content: box('win-b') }], ['win-x', { content: box('win-x') }], ['win-old', { content: box('win-old'), _openSpec: { backendSessionId: A } }]]) }, sessions: new Map([['win-b', { sessionId: 'w-b' }], ['win-x', { sessionId: 'w-x' }], ['win-old', { sessionId: 'view-1' }]]), sidebar: { _allSessions: Object.values(rows).map((id) => ({ webuiId: id, status: 'live' })), _memberKey: (s) => (s.webuiId === 'w-b' ? key(A) : key(OUT)) } });
    Mod.teamFeed(q.app); const say2 = (is) => q.cast({ type: 'channel-groups-updated', groups: [], alone: [{ id: 'one-a', alone: 'T-1', unread: is ? 1 : 0, ...(is ? { answered: true } : {}), members: [m(A)] }, { id: 'one-l', alone: 'T-1', unread: 3, answered: true, members: [m(L)] }] }); const sent = []; globalThis.__feed = (u, o) => new Promise((done) => { sent.push({ u, chat: JSON.parse(o.body).chat, done }); }); say2(answered); const act = () => on[what]?.({ target: where }); act(); act(); const once = sent.map((x) => `${x.u} ${x.chat}`); sent.forEach((x) => x.done({ ok: true })); await turn(); say2(false); act(); globalThis.document = was; return [once, sent.length - once.length];
  }, READ = '/api/channel-groups/one-a/read true', seen = [await at2(F), await at2(F, { at: 'win-old', what: 'keydown' }), await at2(F, { what: 'wheel' }), await at2(F, { at: 'win-x' }), await at2(F, { at: 'a card beside it' }), await at2(F, { answered: false })];
  ok(same(seen, [[[READ], 0], [[READ], 0], [[READ], 0], [[], 0], [[], 0], [[], 0]]), 'a press, a key or the wheel in the own chat of a member is a look at its answer, told to the hub once; also in its history once it has stopped. Not in another chat, not beside it though that chat stands in front, and not where it only reported', seen);
  const near = await at2(await stand(anchored(text(FEED), '!w?.content?.contains(e.target)', 'wid !== app.wm.activeWindowId', 'whatever-is-in-front'), 'whatever-is-in-front-copy'), { at: 'a card beside it' }); ok(near[0].length === 1, 'RED (the window in front is asked, not where the press was): a press anywhere on the page, with that chat minimized, takes the number away', near);
  const R = await stand(anchored(text(FEED), 'turn++; no = null; data', 'no = null; data', 'an-old-answer-wins'), 'an-old-answer-wins-copy'), q = page(), f = R.teamFeed(q.app); q.cast(said('newer')); q.asks[0].done({ ok: true, groups: [{ id: 'older' }], alone: [] }); await turn(); ok(f.now().groups[0].id === 'older', 'RED (the answer is not asked for its turn): a line that had come goes again');
}

console.log('⑧ the press on a card, ⑨ the word at a box');
{
  const S = await import(href(path.join(REPO, SIDE))), side = (Mod = S, { does = 'focus', teams = [team] } = {}) => { class Bar { } Mod.installSidebarTeam(Bar); const b = new Bar(); b.opens = []; b.app = { openTeamTalk: (id, o) => b.opens.push(`${id} ${o.room}`), settings: { get: () => does } }; b._tasks = teams; b._memberKey = (s) => s.k; b._allSessions = [L, A, OUT].map((c) => ({ webuiId: `w-${c[0]}`, k: key(c) })); return b; };
  const press = (b, s, room) => { const card = { onclick: () => b.opens.push('as ever'), title: 'x' }; b._cardTalks(card, s, 'T-1', room); card.onclick(); return b.opens.pop(); }, chat = { status: 'live', webuiMode: 'chat' }, term = { status: 'live', webuiMode: 'terminal' }, b = side();
  ok(press(b, chat, 'all') === 'T-1 all' && press(b, chat, key(A)) === `T-1 ${key(A)}` && press(b, { status: 'stopped' }, key(A)) === `T-1 ${key(A)}` && press(b, term, 'all') === 'T-1 all', 'the lead\'s opens the room of all, a member\'s its own, whether it runs or not');
  ok([[term, key(A)], [{ status: 'tmux' }, key(A)], [{ status: 'external' }, key(A)], [chat, 'webui:w-9']].every(([s, r]) => press(b, s, r) === 'as ever') && press(side(S, { does: 'expand' }), chat, 'all') === 'as ever', 'it stays the ordinary press for one in a terminal, for one without an id of its own yet, and where the person chose in Settings what a press does');
  const at = (sid, y = b) => y._teamAtBox(sid); ok(at('w-a').lead === true && at('w-b').lead === false && at('w-e') === null && at('w-none') === null && at('w-b', side(S, { teams: [{ ...team, archived: true }] })) === null && at('w-b', side(S, { teams: [{ id: 'T-1' }] })) === null, 'it is said at the box of a team\'s member and of its lead, and of nobody else\'s'); const GONE = { teams: [{ ...team, sessions: [key(L), key(B)] }] }, R9 = await without(SIDE, '(g.sessions || []).some((k) => sameConversation(k, key))', '[g.led.lead, ...(g.led.members || []).map((m) => m.key)].some((k) => k && sameConversation(k, key))', 'the-record-is-asked'); ok(at('w-b', side(S, GONE)) === null && at('w-b', side(R9, GONE)) !== null, 'nor at that of one that was taken out, whose row the record keeps. RED (the record is asked): its press leads to a room that it has no more'); at('w-b').open(); ok(b.opens.pop() === `T-1 ${key(A)}`, '…with the press that leads to that member\'s room');
  const R = await without(SIDE, "|| (this.app.settings?.get('sessionCard.clickBehavior') ?? 'focus') !== 'focus'", '', 'the-setting-is-not-asked'); ok(press(side(R, { does: 'expand' }), chat, 'all') === 'T-1 all', 'RED (the setting is not asked): the person chose that a press unfolds the card, and a window opens');
}

console.log('⑩ in each language');
{
  const keys = [...new Set([FEED, 'src/lib/team-talk.js', 'src/lib/team-private-room.js'].flatMap((f) => [...text(f).matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((x) => x[1].replace(/\\(.)/g, '$1'))))], dicts = ['zh', 'ja'].map((l) => new Set(dictEntries(text(`src/lib/i18n-${l}.js`)).map((e) => (Array.isArray(e) ? e[0] : e.key))));
  const miss = keys.filter((k) => !dicts.every((d) => d.has(k))); ok(keys.length > 30 && !miss.length, 'every sentence of these windows has its words', { n: keys.length, miss });
}
report();
