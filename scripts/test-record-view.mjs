#!/usr/bin/env node
// test-record-view.mjs — FAST (in-process, the two real threads over scratch files; no hub, no real CLI): THE HISTORY OF A CONVERSATION THAT HAS ENDED, SHOWN FROM ITS RECORD (src/server/record-view.js, src/transcript-service.js `recorded`; row B-333c).
//   ① the same cards at the same places as the road that reads the source: the screen, each page, the map, the search; the hub's own cards among them, and the word whose copy it is
//   ② where there is none, or it is not there in time, or the program gives its own or will, or it runs: as before; a run that is still owed is kept first, and stands in it
//   ③ a list keeps its places: what the hub learns later moves nothing; a record that was made anew, or a conversation that was deleted, is told «moved»
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (rel) => path.join(REPO, rel), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-view'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const V = require(at('src/server/record-view.js')), REC = require(at('src/server/conversation-record.js')), ST = require(at('src/server/own-lines-store.js')), HD = require(at('src/server/journal-head.js')), N = require(at('src/normalizers.js')), F = require(at('src/record-form.js')), OC = require(at('src/opencode-serve.js')), H = require(at('src/harnesses')), T = require(at('src/transcript-service.js')), OWN = require(at('src/own-lines.js'));
const MC = mutantCopies('record-view', REPO), copy = (from, to, tag) => MC.load('src/server/record-view.js', anchored(fs.readFileSync(at('src/server/record-view.js'), 'utf8'), from, to, tag), tag);
const DATA = path.join(DIR, 'data'), BUF = path.join(DATA, 'session-buffers'); fs.mkdirSync(BUF, { recursive: true }); let nth = 0;
/** a window ran it, and has ended */
const run = async (conv, recs, program = 'opencode') => { const id = `sess-1-${++nth}`; fs.writeFileSync(path.join(BUF, `${id}.buf`), recs.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(BUF, `${id}.json`), J({ pid: 1, mode: 'chat', backend: program, sessionId: conv, cwd: '/w', sessionName: 'a talk' })); const r = await ST.keepWindow(BUF, id); for (const f of fs.readdirSync(BUF)) if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(BUF, f)); return r; };
const own = REC.create({ dataDir: DATA, buffersDir: BUF, place: () => ({ dir: path.join(DIR, 'db') }), settle: (w) => ST.settled(BUF, w.program, w.conv, () => false), isGone: (id) => gone.has(id), log: (l) => lines.push(l) }), gone = new Set(), lines = []; REC.install(own);
const service = (state) => { OC.facts = () => ({ state: () => state, reasonUnavailable: () => 'off', helpersOf: () => [], readConversation: async () => { throw Object.assign(new Error('its service is off'), { code: 'stopped' }); } }); }; service({ ready: false });
const when = (r) => Date.parse(r.ts); let CARDS = []; N.setBrowserCardSource((q) => (q && q.conversationId === 'ses' ? CARDS : []));
/** the road that reads the source, as the window's own handler goes it */
const before = async (conv, sid) => { const s = { backend: 'opencode', backendSessionId: conv, buffer: '', cwd: '/w' }, sm = new OC.OpencodeServeSessionMessages(s, undefined, { buffersDir: BUF, facts: OC.facts(), ...HD.readerWords(H.get('opencode').store, s, undefined, { buffersDir: BUF }) }); await sm.prepare(); const mm = N.createMessageManager('opencode', sid, { threadId: conv }); await N.convertWithCards(mm, sm.raw(), N.browserCardsFor({ conversationId: conv }), { artifacts: N.artifactDeriveOpts({ backend: 'opencode', cwd: '/w' }) }); return { mm, sm }; };
/** a card without its name: the two roads name a card by two things */
const plain = (c) => F.plain(Object.fromEntries(Object.entries(c).filter(([k, v]) => v != null && !['id', 'rev', 'srcLine'].includes(k) && !k.startsWith('_')))), sameAs = (a, b) => (a.length !== b.length ? { of: [a.length, b.length] } : ((i) => (i < 0 ? null : { at: i, got: plain(a[i]).slice(0, 300), want: plain(b[i]).slice(0, 300) }))(a.findIndex((c, i) => plain(c) !== plain(b[i]))));
const svc = T.createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: () => ({ raw: () => [], rawAsync: async () => { } }) }), ref = (conv) => ({ backend: 'opencode', sessionId: conv, cwd: '/w' });

console.log('① THE SAME AS BEFORE');
const TALK = talk(5, 160); TALK.splice(60, 0, ...[1, 2].map((k) => ({ ts: TALK[59].ts, type: 'acp', kind: 'update', update: { sessionUpdate: 'tool_call', toolCallId: `w-${k}`, kind: 'edit', title: 'write', status: 'completed', content: [{ type: 'diff', path: `/w/page-${k}.html`, oldText: null, newText: 'x' }] } }))); TALK.forEach((r, i) => { TALK[i] = { ...r, n: `abcdefgh.${i + 1}` }; });
CARDS = [[60, 'start', 1], [300, 'end', 1], [301, 'start', 2]].map(([i, phase, k]) => ({ session: `bs-0000000${k}`, phase, at: when(TALK[i]) + 1 })); await run('ses', TALK);
{
  const { mm, sm } = await before('ses', 'v-1'), a = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-1' }, new Map(), { waitMs: 20000 }), want = mm.tailWindow(), off = a && sameAs(a.messages, want);
  ok(a && V.isMark(a.mark) && a.total === mm.total && a.total > 400 && !off && J(a.chatStatus) === J(sm.chatStatus()), `the newest screen of ${mm.total} cards, and what is said over the chat`, { off, total: a && a.total, want: mm.total, status: a && a.chatStatus, was: sm.chatStatus() });
  const all = await svc.page(ref('ses'), { offset: 0, limit: 100000, rs: a.mark, sid: 'v-1' }), offA = sameAs(all.messages, mm.messages), kinds = all.messages.filter((m) => m.noticeKind).map((m) => m.noticeKind);
  ok(!offA && all.total === mm.total && kinds.filter((k) => k === 'browser-session').length === 3 && kinds.filter((k) => k === 'artifact').length === 2 && kinds.at(-1) === 'own-lines' && all.messages.at(-1).content[0].says.code === 'own-lines', 'every card of it at its place: what was made, a browser\'s, and behind them all the word whose copy it is', { offA, kinds });
  const spots = [[0, 50], [97, 50], [mm.total - 4, 50]], pages = await Promise.all(spots.map(([o, l]) => svc.page(ref('ses'), { offset: String(o), limit: String(l), rs: a.mark, sid: 'v-1' }))); ok(spots.every(([o, l], i) => !sameAs(pages[i].messages, mm.slice(o, l))), 'each page of it', pages.map((p) => p.messages.length));
  const map = await svc.turnmap(ref('ses'), { rs: a.mark, sid: 'v-1' }), found = await svc.searchIndexed(ref('ses'), 'question 1', { rs: a.mark, sid: 'v-1' }), hits = mm.search('question 1'); ok(J(map.turns) === J(mm.turnMap()) && J(found.matches.map((m) => [m.index, m.preview])) === J(hits.map((m) => [m.index, m.preview])) && hits.length > 5, 'its map and its search', { turns: map.turns.length, hits: found.matches.length });
  const inChat = await svc.searchPage(ref('ses'), null, 'question 1', { rs: a.mark, sid: 'v-1' }); ok(inChat.hits.length === hits.length && inChat.hits.every((h) => all.messages[h.index].id === h.id), 'the search in the chat finds the card it names, by the name the window has', inChat.hits[0]);
  const small = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-2', opts: { minText: 0 } }, new Map(), { waitMs: 20000 }); ok(small.messages.length === 50 && small.mark !== a.mark, 'a window that nobody looks at is given the shorter screen, and has a list of its own', small.messages.length);
}

{
  // lines of it are in no file: the word at their place, and the last card says that some could not be kept
  const T2 = talk(17, 40).map((r, i) => ({ ...r, n: `defghijk.${i + 1}` })).filter((_, i) => i < 60 || i > 66); await run('torn', T2); const { mm } = await before('torn', 'v-9'), a = await V.view({ backend: 'opencode', conv: 'torn', sid: 'v-9' }, new Map(), { waitMs: 20000 }), all = await svc.page(ref('torn'), { offset: 0, limit: 100000, rs: a.mark, sid: 'v-9' }), says = all.messages.map((m) => (m.content[0] || {}).says).filter(Boolean);
  ok(!sameAs(all.messages, mm.messages) && says.some((x) => x.code === 'own-lines-missing' && x.n === '7') && says.at(-1).code === 'own-lines' && says.at(-1).part === true, 'one that has a hole: the word at its place, and said at the end too, as on the other road', { off: sameAs(all.messages, mm.messages), says });
}

console.log('② AS BEFORE WHERE IT CANNOT');
{
  const ask = (o = {}, act = new Map(), w = 20000) => V.view({ backend: 'opencode', conv: 'ses', sid: 'v-3', ...o }, act, { waitMs: w }), none = [await ask({ conv: 'nobody' }), await ask({ host: 'm1' }), await ask({ backend: 'claude' }), await ask({}, new Map([['s', { backend: 'opencode', backendSessionId: 'ses' }]])), await ask({ sid: null })]; ok(none.every((x) => x === null), 'nothing is kept of it, another machine\'s, a program with a file of its own, one that runs in a window now', none);
  service({ ready: true }); const gives = await ask(); service({ ready: false, reads: '2.7.0' }); const reads = await ask(); service({ ready: false }); service({ ready: false, installed: true, autostart: true }); const starts = await ask(); service({ ready: false, installed: true, autostart: true, parked: true }); const parked = await ask(); service({ ready: false }); ok(gives === null && reads === null && starts === null && parked !== null && (await ask()) !== null, 'OpenCode while its service gives the conversation, or is switched on and only has to be asked: its own', { starts: !!starts, parked: !!parked });
  // the answerer is busy with somebody else's: the other road draws the window
  REC.install({ make: async () => ({ made: 1 }), tell: () => new Promise(() => { }) }); const busy = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-3' }, new Map(), { waitMs: 50, viewMs: 50 }); REC.install(own); ok(busy === null, 'where it never answers nobody waits for it', busy);
  // a second window of it ended with the hub, and nothing of that is kept yet
  const RUN1 = talk(23, 12), RUN2 = [{ ts: '2027-01-03T00:00:00.000Z', type: 'acp', kind: 'session', sessionId: 'owed', how: 'load' }, { ts: '2027-01-03T00:00:01.000Z', type: 'acp', kind: 'user', msgId: 'z', content: [{ type: 'text', text: 'the last question' }] }, { ts: '2027-01-03T00:00:02.000Z', type: 'acp', kind: 'prompt_end', promptId: 'z', stopReason: 'end_turn' }].map((r, i) => ({ ...r, n: `cdefghij.${i + 1}` })); await run('owed', RUN1);
  fs.writeFileSync(path.join(BUF, 'sess-2-1.buf'), RUN2.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(BUF, 'sess-2-1.json'), J({ pid: 1, mode: 'chat', backend: 'opencode', sessionId: 'owed', cwd: '/w', sessionName: '' })); const owed = await ask({ conv: 'owed' }); ok(owed && J(owed.messages).includes('the last question'), 'what its last window said is not kept yet, for the hub ended with it: it is kept first, and stands in what is shown', owed && owed.total);
  await run('slow', talk(9, 30)); const slow = await ask({ conv: 'slow' }, new Map(), 0), later = await ask({ conv: 'slow' }); ok(slow === null && later && later.total > 50, 'the first time it is made nobody waits: the window is drawn as before, and the next one from the record', { slow, later: later && later.total });
  await run('p_1', talk(7, 20), 'plain'); ok(await V.view({ backend: 'plain', conv: 'p_1', sid: 'v-4' }, new Map()) === null, 'a program nobody knows here has none', null);
}

console.log('③ A LIST KEEPS ITS PLACES');
{
  const a = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-5' }, new Map(), { waitMs: 20000 }), at5 = async () => (await svc.page(ref('ses'), { offset: 250, limit: 5, rs: a.mark, sid: 'v-5' })), one = await at5(); CARDS = [{ session: 'bs-00000009', phase: 'start', at: when(TALK[5]) }, ...CARDS]; const two = await at5(), b = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-6' }, new Map(), { waitMs: 20000 });
  const NOW = copy('laid: v.laid, ...(v.drawn', "laid: v.laid.filter((x) => !x.card.noticeKind || x.card.noticeKind !== 'browser-session'), ...(v.drawn", 'without what stood among them'), n = await NOW.view({ backend: 'opencode', conv: 'ses', sid: 'v-5' }, new Map(), { waitMs: 20000 }), red = await NOW.ask(n.mark, 'ses', 'page', { offset: 250, limit: 5 }); ok(J(red.messages) !== J((await V.ask(b.mark, 'ses', 'page', { offset: 250, limit: 5 })).messages), 'RED (the hub\'s cards are not counted in a page): it brings others than the places it was asked for', null);
  ok(J(one) === J(two) && b.total === a.total + 1, 'a card that the hub learns of later moves nothing in a window that is open; the next window has it', { a: a.total, b: b.total });
  const again = TALK.filter((r) => r.kind === 'user' || (r.kind === 'update' && /^(?:agent_message|agent_thought|tool_call)/.test(r.update.sessionUpdate))).map((r) => (r.kind === 'user' ? { ts: r.ts, type: 'acp', kind: 'update', replay: true, update: { sessionUpdate: 'user_message_chunk', messageId: `u-${r.msgId}`, content: r.content[0] } } : { ...r, replay: true }));
  await run('ses', [...again, { ts: '2027-01-03T00:00:00.000Z', type: 'acp', kind: 'session', sessionId: 'ses', how: 'load' }, { ts: '2027-01-03T00:00:01.000Z', type: 'acp', kind: 'user', msgId: 'z', content: [{ type: 'text', text: 'once more' }] }, { ts: '2027-01-03T00:00:02.000Z', type: 'acp', kind: 'prompt_end', promptId: 'z', stopReason: 'end_turn' }].map((r, i) => ({ ...r, n: `bcdefghi.${i + 1}` })));
  const still = await at5(), c = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-7' }, new Map(), { waitMs: 20000 }), moved = await at5(), { mm } = await before('ses', 'v-7'); ok(J(still) === J(one) && c && !sameAs(c.messages, mm.tailWindow()) && moved.refused === 'resident-moved' && !moved.messages.length, 'it went on in another window: the record is made anew, and the older window is told that its list has moved', { c: c && sameAs(c.messages, mm.tailWindow()), moved });
  { const lost = await svc.searchPage(ref('ses'), null, 'question 1', { rs: a.mark, sid: 'v-5' }), known = await svc.searchPage(ref('ses'), null, 'question 1', { rs: c.mark, sid: 'v-7' }); ok(lost.refused === 'resident-moved' && !lost.hits.length && !known.refused && known.hits.length > 5, 'a search in the older window is told the same, and never that there is nothing', { lost, known: known.hits.length }); }
  gone.add('ses'); const dead = await svc.turnmap(ref('ses'), { rs: c.mark, sid: 'v-7' }), nothing = await V.view({ backend: 'opencode', conv: 'ses', sid: 'v-8' }, new Map(), { waitMs: 20000 }); ok(dead.refused === 'resident-moved' && nothing === null && (await svc.page(ref('other'), { offset: 0, limit: 5, rs: c.mark })).refused === 'resident-moved', 'one that was deleted is shown from nowhere; and a list\'s name opens no other conversation', { dead });
  ok(!lines.length, 'and nothing of all this was a fault', lines);
}
await own.stop();
report();
